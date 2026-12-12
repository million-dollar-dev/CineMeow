# Feature: Kafka Infrastructure & Core Event-Driven Booking Confirmation (Migration from RabbitMQ)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000012 |
| **Category** | Architecture / Messaging Migration / Event-Driven |
| **Target Services** | `booking-service`, `notification-service`, Infrastructure (`docker-compose`) |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Chuyển đổi luồng xử lý bất đồng bộ sau khi xác nhận đặt vé từ **RabbitMQ (AMQP)** sang **Apache Kafka** giữa `booking-service` và `notification-service`, đồng thời khắc phục triệt để các hạn chế thiết kế của hệ thống hiện tại.

### 1.2 Background & Current System Limitations
Qua phân tích mã nguồn hiện tại trong [`BookingServiceImpl.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/booking-service/src/main/java/com/cinemeow/booking_service/service/impl/BookingServiceImpl.java), [`QrProcessingConsumer.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/booking-service/src/main/java/com/cinemeow/booking_service/consumer/QrProcessingConsumer.java) và [`EmailConsumer.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/consumer/EmailConsumer.java), tồn tại 3 vấn đề kỹ thuật lớn cần giải quyết khi chuyển sang Kafka:
1. **Race Condition giữa QR Code và Email xác nhận:** Trong `confirmBooking(String bookingId)`, `BookingServiceImpl` bắn message `qr.process` xong lập tức gọi `sendEmailConfirm(bookingId)`. Lúc này `QrProcessingConsumer` chưa kịp sinh `qrToken` / `qrCodeUrl` và lưu DB, dẫn tới email gửi cho khách thường bị thiếu `qrCodeUrl` (`null`).
2. **Gửi JPA `@Entity` trực tiếp qua Message Broker:** `BookingServiceImpl` đang gửi trực tiếp entity `Booking` qua `RabbitTemplate`. Việc serialize `@Entity` (chứa `@OneToMany`, Hibernate Proxy, cấu trúc DB) dễ gây lỗi `LazyInitializationException`, rò rỉ schema nội bộ và gãy compatibility khi đổi schema.
3. **Thiếu kiến thức & trải nghiệm vận hành Kafka thực tế:** Cần làm quen với mô hình **Topic – Partition – Offset – Consumer Group**, KRaft mode (không cần ZooKeeper) và công cụ giám sát Kafka UI.

---

## 2. Goals & Learning Objectives (Mục tiêu luyện tập Kafka)

- **Về hạ tầng:** Dựng được cụm **Apache Kafka (KRaft mode)** + **Kafka UI** bằng Docker Compose để quan sát trực quan Topics, Partitions, Messages và Consumer Lag.
- **Về Spring Kafka:** Làm chủ `spring-kafka` trên Spring Boot 3.5.3: `NewTopic`, `KafkaTemplate`, `ProducerFactory`, `ConsumerFactory`, `@KafkaListener`, `JsonSerializer` / `JsonDeserializer`.
- **Về thiết kế Event-Driven:**
  - Tách biệt hoàn toàn **Event DTO Contract** (`BookingConfirmedEvent`, `TicketQrGeneratedEvent`) khỏi JPA Entity.
  - Đảm bảo thứ tự xử lý theo `bookingId` bằng **Message Key Partitioning** (`key = bookingId`).
  - Loại bỏ triệt để Race Condition sinh QR trước khi gửi Email.

---

## 3. Scope

| In Scope | Out of Scope (Deferred to CM-000013..15) |
| :--- | :--- |
| • Dựng `docker-compose.kafka.yml` (Kafka KRaft + Kafka UI).<br>• Thêm `spring-kafka` vào `booking-service` và `notification-service` (chạy song song hoặc thay thế config RabbitMQ theo feature flag/profile).<br>• Chuẩn hóa Event Contracts: `BookingConfirmedEvent`, `TicketQrGeneratedEvent`.<br>• Tạo Kafka Topics (`booking.confirmed`, `booking.qr-generated`) qua `TopicBuilder`.<br>• Chuyển `QrProcessingConsumer` và `EmailConsumer` sang `@KafkaListener`.<br>• Sửa chuỗi sự kiện tuần tự: Booking PAID $\rightarrow$ Sinh QR $\rightarrow$ Gửi Email. | • Non-blocking Retry Topics & Dead Letter Topic (DLT) $\rightarrow$ **CM-000013**.<br>• Idempotent Consumer & Manual Acknowledgment $\rightarrow$ **CM-000013**.<br>• Chuyển `PaymentFacade` sang Kafka + Outbox Pattern $\rightarrow$ **CM-000014**.<br>• Multi-consumer Analytics & gỡ bỏ hoàn toàn RabbitMQ $\rightarrow$ **CM-000015**. |

---

## 4. Architecture & Technical Design

### 4.1 Event Choreography Flow (Khắc phục Race Condition)

```mermaid
sequenceDiagram
    autonumber
    participant BS as booking-service (Service)
    participant K1 as Topic: booking.confirmed
    participant QR as booking-service (QrConsumer)
    participant K2 as Topic: booking.qr-generated
    participant NS as notification-service (EmailConsumer)

    BS->>BS: Cập nhật Booking status = PAID
    BS->>K1: Publish BookingConfirmedEvent (key = bookingId)
    K1-->>QR: Consume (group = booking-qr-group)
    QR->>QR: Tạo qrToken & qrCodeUrl, lưu Booking
    QR->>K2: Publish TicketQrGeneratedEvent (kèm đầy đủ qrCodeUrl & thông tin vé)
    K2-->>NS: Consume (group = notification-email-group)
    NS->>NS: Render template & gọi BrevoClient gửi Email có đủ QR Code
```

### 4.2 Kafka Topic Topology Design

| Topic Name | Partitions | Replication | Message Key | Producer | Consumer Group |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `booking.confirmed` | `3` | `1` (local) | `bookingId` | `booking-service` | `booking-qr-group` |
| `booking.qr-generated` | `3` | `1` (local) | `bookingId` | `booking-service` | `notification-email-group` |

> [!TIP]
> **Tại sao chọn 3 Partitions và Key = `bookingId`?**
> - Tất cả event của cùng một đơn đặt vé (`bookingId`) luôn rơi vào **cùng 1 partition**, đảm bảo thứ tự xử lý tuyệt đối (Ordering Guarantee).
> - Cho phép mở rộng tối đa 3 instances của `notification-service` đọc song song mà không tranh chấp cùng một message.

### 4.3 Event Contract Specifications

#### A. `BookingConfirmedEvent` (Topic: `booking.confirmed`)
```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "bookingId": "bkg-12345",
  "userId": "usr-001",
  "showtimeId": "sht-789",
  "occurredAt": "2026-12-12T10:15:30"
}
```

#### B. `TicketQrGeneratedEvent` (Topic: `booking.qr-generated`)
```json
{
  "eventId": "7f9c24e1-8b3a-4d1c-9e2a-112233445566",
  "bookingId": "bkg-12345",
  "recipientEmail": "khachhang@gmail.com",
  "recipientName": "Nguyen Van A",
  "movieTitle": "Avatar: Dòng Chảy Của Nước",
  "cinemaName": "CineMeow Landmark 81",
  "roomName": "Phòng 01 - IMAX",
  "posterPath": "https://...",
  "startTime": "2026-12-12T19:30:00",
  "seatLabels": "H1, H2",
  "finalPrice": 320000,
  "qrCodeUrl": "https://.../qr.png",
  "occurredAt": "2026-12-12T10:15:31"
}
```

### 4.4 Affected Components & Configuration
- **Infrastructure (`docker-compose.kafka.yml`):**
  - Image: `apache/kafka:3.9.0` (KRaft mode, `KAFKA_PROCESS_ROLES=broker,controller`, listeners `PLAINTEXT://localhost:9092`).
  - Image: `provectuslabs/kafka-ui:latest` chạy ở port `8088` kết nối tới broker nội bộ.
- **`booking-service`:**
  - `pom.xml`: Thêm dependency `org.springframework.kafka:spring-kafka`.
  - `config/KafkaConfig.java`: Khai báo `NewTopic` cho `booking.confirmed` và `booking.qr-generated`.
  - `event/`: Tạo DTO `BookingConfirmedEvent`, `TicketQrGeneratedEvent`.
  - `BookingServiceImpl.java`: Trong `confirmBooking`, chỉ bắn `BookingConfirmedEvent` qua `KafkaTemplate.send("booking.confirmed", booking.getId(), event)`.
  - `QrProcessingConsumer.java`: Chuyển sang `@KafkaListener(topics = "booking.confirmed", groupId = "booking-qr-group")`; sau khi lưu `qrToken` & `qrCodeUrl`, build và publish `TicketQrGeneratedEvent`.
- **`notification-service`:**
  - `pom.xml`: Thêm dependency `org.springframework.kafka:spring-kafka`.
  - `application.yaml`: Cấu hình `spring.kafka.bootstrap-servers: localhost:9092`, `spring.kafka.consumer.auto-offset-reset: earliest`, trusted packages hoặc type mapping (`spring.json.use.type.headers: false` để tránh phụ thuộc tên package giữa 2 microservices!).
  - `EmailConsumer.java`: Chuyển sang `@KafkaListener(topics = "booking.qr-generated", groupId = "notification-email-group")`.

> [!IMPORTANT]
> **Kinh nghiệm thực chiến công ty (`Type Headers` Trap):**
> Khi `booking-service` và `notification-service` là 2 repo/service độc lập không dùng chung module DTO, nếu bật `JsonSerializer` mặc định của Spring Kafka, header `__TypeId__` sẽ mang package `com.cinemeow.booking_service.event.TicketQrGeneratedEvent`. Khi `notification-service` deserialize sang package `com.cinemeow.notification_service.event.TicketQrGeneratedEvent` sẽ ném `ClassNotFoundException`!
> **Cách xử lý chuẩn:** Tắt type headers ở producer (`spring.kafka.producer.properties.spring.json.add.type.headers=false`) và chỉ định `spring.json.value.default.type` ở consumer (hoặc dùng Type Mapping tokens).

---

## 5. Implementation Roadmap

### Phase 1: Infrastructure Setup
- [ ] Tạo `docker-compose.kafka.yml` ở thư mục gốc với Kafka KRaft + Kafka UI.
- [ ] Khởi chạy Docker, truy cập Kafka UI kiểm tra cluster healthy.

### Phase 2: Producer & Topic Configuration (`booking-service`)
- [ ] Thêm `spring-kafka` vào `booking-service/pom.xml` và cấu hình `application.yaml`.
- [ ] Tạo `BookingConfirmedEvent` và `TicketQrGeneratedEvent`.
- [ ] Tạo `KafkaConfig.java` định nghĩa `NewTopic` với 3 partitions.
- [ ] Cập nhật `BookingServiceImpl.confirmBooking` và `QrProcessingConsumer`.

### Phase 3: Consumer Migration (`notification-service`)
- [ ] Thêm `spring-kafka` vào `notification-service/pom.xml` và cấu hình `application.yaml` (xử lý JSON deserialization không phụ thuộc package name).
- [ ] Tạo `TicketQrGeneratedEvent` tương ứng và cập nhật `EmailConsumer` dùng `@KafkaListener`.

### Phase 4: Verification & Testing
- [ ] Viết Unit / EmbeddedKafka test (`@EmbeddedKafka`) cho producer và consumer.
- [ ] Test End-to-End qua Kafka UI: Quan sát message key, partition distribution, offset tăng và email nhận được chứa đủ `qrCodeUrl`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lỗi `ClassNotFoundException` do `__TypeId__` header khác package giữa `booking-service` và `notification-service` | High | Tắt `add.type.headers=false` phía Producer và cấu hình `value.default.type` phía Consumer. |
| Gửi message Kafka trước khi DB transaction `confirmBooking` commit xong (Consumer đọc DB thấy `PENDING_PAYMENT`) | High | Sử dụng `TransactionSynchronizationManager` hoặc `@TransactionalEventListener(phase = AFTER_COMMIT)` (nền tảng cho Outbox Pattern ở CM-000014). |
| Local không cài được `spring-kafka` do network hoặc version conflict | Low | Kế thừa phiên bản chuẩn từ `spring-boot-starter-parent:3.5.3` (không hardcode version thủ công). |

---

## 7. Definition of Done (DoD)

- [ ] `docker-compose.kafka.yml` chạy ổn định, xem được topics và messages trên Kafka UI.
- [ ] `booking-service` và `notification-service` giao tiếp thành công qua Kafka topics `booking.confirmed` và `booking.qr-generated`.
- [ ] Email gửi ra chứa đầy đủ `qrCodeUrl` hợp lệ (không còn bị `null` do race condition).
- [ ] Viết ít nhất 1 test tích hợp dùng `@EmbeddedKafka` pass 100%.
- [ ] Cập nhật trạng thái `CM-000012` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
