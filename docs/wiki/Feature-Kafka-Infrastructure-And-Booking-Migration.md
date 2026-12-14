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
- **Về thiết kế Event-Driven (Phương án B - 1-hop Domain Event chuẩn Production):**
  - Tách biệt hoàn toàn **Event DTO Contract** (`BookingConfirmedEvent`) khỏi JPA Entity.
  - Đảm bảo thứ tự xử lý theo `bookingId` bằng **Message Key Partitioning** (`key = bookingId`).
  - Sinh `qrToken` và `qrCodeUrl` ngay trong `confirmBooking()` trước khi phát `BookingConfirmedEvent`, tránh hoàn toàn Race Condition thiếu QR và không tự bắn Kafka cho chính mình (`booking-service` $\rightarrow$ `booking-service`).

---

## 3. Scope

| In Scope | Out of Scope (Deferred to CM-000013..15) |
| :--- | :--- |
| • Hỗ trợ cấu hình Docker `docker-compose.kafka.yml` (hoặc dùng Kafka container sẵn có `localhost:9092`).<br>• Thêm `spring-kafka` vào `booking-service` và `notification-service`.<br>• Chuẩn hóa Event Contract: `BookingConfirmedEvent` (đã chứa sẵn `qrCodeUrl` & thông tin vé).<br>• Tạo Kafka Topic `booking.confirmed` (`3 partitions`) qua `TopicBuilder`.<br>• Sinh `qrToken` & `qrCodeUrl` đồng bộ nhẹ ngay trong `confirmBooking()`, sau đó bắn 1 event `BookingConfirmedEvent` lên Kafka.<br>• Chuyển `EmailConsumer` (`notification-service`) sang `@KafkaListener`.<br>• **Gỡ bỏ hoàn toàn RabbitMQ** (`spring-boot-starter-amqp`, `RabbitMQConfig.java`, `QrProcessingConsumer.java`, `spring.rabbitmq.*`, `RabbitTemplate`) khỏi toàn bộ hệ thống. | • Non-blocking Retry Topics & Dead Letter Topic (DLT) $\rightarrow$ **CM-000013**.<br>• Idempotent Consumer & Manual Acknowledgment $\rightarrow$ **CM-000013**.<br>• Chuyển `PaymentFacade` sang Kafka + Outbox Pattern + Consumer bên `booking-service` $\rightarrow$ **CM-000014**.<br>• Multi-consumer Analytics, Offset Replay & Booking Expiration $\rightarrow$ **CM-000015**. |

---

## 4. Architecture & Technical Design

### 4.1 Event Choreography Flow (Phương án B: 1-Hop Domain Event Gọn Nhẹ)

> **Quyết định kiến trúc:** Vì `QrServiceImpl` hiện chỉ ký JWT + render PNG trong RAM (~5–10ms, không upload S3/I/O chậm), `booking-service` không cần tự bắn message qua Kafka cho chính mình (`QrProcessingConsumer`), mà sinh `qrToken` & `qrCodeUrl` ngay khi xác nhận `PAID` rồi phát 1 Domain Event duy nhất `BookingConfirmedEvent` chứa đầy đủ thông tin vé + QR.

```mermaid
sequenceDiagram
    autonumber
    participant BS as booking-service (Service)
    participant DB as Booking DB
    participant K as Kafka Topic: booking.confirmed
    participant NS as notification-service (EmailConsumer)

    BS->>BS: Cập nhật Booking status = PAID & Sinh qrToken, qrCodeUrl
    BS->>DB: Lưu Booking (đầy đủ status=PAID, qrToken, qrCodeUrl)
    BS->>K: Publish BookingConfirmedEvent (key = bookingId, kèm qrCodeUrl & chi tiết vé)
    K-->>NS: Consume (group = notification-email-group)
    NS->>NS: Render template & gọi BrevoClient gửi Email có đủ QR Code
```

### 4.2 Kafka Topic Topology Design

| Topic Name | Partitions | Replication | Message Key | Producer | Consumer Group |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `booking.confirmed` | `3` | `1` (local) | `bookingId` | `booking-service` | `notification-email-group` |

> [!TIP]
> **Tại sao chọn 3 Partitions và Key = `bookingId`?**
> - Tất cả event của cùng một đơn đặt vé (`bookingId`) luôn rơi vào **cùng 1 partition**, đảm bảo thứ tự xử lý tuyệt đối (Ordering Guarantee).
> - Cho phép mở rộng tối đa 3 instances của `notification-service` đọc song song mà không tranh chấp cùng một message.

### 4.3 Event Contract Specification: `BookingConfirmedEvent` (Topic: `booking.confirmed`)
```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "bookingId": "bkg-12345",
  "userId": "usr-001",
  "showtimeId": "sht-789",
  "recipientEmail": "khachhang@gmail.com",
  "recipientName": "Nguyen Van A",
  "movieTitle": "Avatar: Dòng Chảy Của Nước",
  "cinemaName": "CineMeow Landmark 81",
  "roomName": "Phòng 01 - IMAX",
  "posterPath": "https://...",
  "startTime": "2026-12-12T19:30:00",
  "seatLabels": "H1, H2",
  "finalPrice": 320000,
  "qrCodeUrl": "data:image/png;base64,...",
  "occurredAt": "2026-12-12T10:15:30"
}
```

### 4.4 Affected Components & Configuration
- **Infrastructure:**
  - Dùng container Kafka sẵn có (`my-kafka` trên `localhost:9092`) hoặc `docker-compose.kafka.yml` (`apache/kafka` KRaft mode + Kafka UI).
- **`booking-service`:**
  - `pom.xml`: Thêm dependency `org.springframework.kafka:spring-kafka` và `spring-kafka-test`; **xóa `spring-boot-starter-amqp`**.
  - `application.yaml`: Thêm `spring.kafka.bootstrap-servers`; **xóa block `spring.rabbitmq`**.
  - `config/KafkaConfig.java`: Khai báo `NewTopic` cho `booking.confirmed`, `ProducerFactory<String, Object>`, `KafkaTemplate<String, Object>` (và sẵn `ConsumerFactory` chuẩn bị cho `payment.events` ở `CM-000014`); **xóa `config/RabbitMQConfig.java`**.
  - `event/BookingConfirmedEvent.java`: Tạo Domain Event DTO.
  - `BookingServiceImpl.java`: Xóa `RabbitTemplate`, trong `confirmBooking` sinh `qrToken` & `qrCodeUrl`, lưu `Booking`, sau đó bắn `BookingConfirmedEvent` qua `KafkaTemplate.send("booking.confirmed", booking.getId(), event)`.
  - `consumer/QrProcessingConsumer.java`: **Xóa file** (không còn dùng vì đã gộp bước sinh QR nhẹ vào `confirmBooking()`).
- **`notification-service`:**
  - `pom.xml`: Thêm dependency `org.springframework.kafka:spring-kafka` và `spring-kafka-test`; **xóa `spring-boot-starter-amqp`**.
  - `application.yaml` & `application-local.yaml`: Thêm `spring.kafka.bootstrap-servers`; **xóa block `spring.rabbitmq`**.
  - `config/KafkaConfig.java`: Cấu hình `ConsumerFactory` (`groupId = "email-notification-group"`, `auto-offset-reset = "earliest"`, `spring.json.use.type.headers = false`, `spring.json.value.default.type = "com.cinemeow.notification_service.event.BookingConfirmedEvent"`); **xóa `config/RabbitMQConfig.java`**.
  - `event/BookingConfirmedEvent.java`: Tạo Event DTO tương ứng phía consumer.
  - `EmailConsumer.java`: Chuyển sang `@KafkaListener(topics = "booking.confirmed", groupId = "email-notification-group")`, xóa toàn bộ import `org.springframework.amqp.*`.

> [!IMPORTANT]
> **Kinh nghiệm thực chiến công ty (`Type Headers` Trap):**
> Khi `booking-service` và `notification-service` là 2 repo/service độc lập không dùng chung module DTO, nếu bật `JsonSerializer` mặc định của Spring Kafka, header `__TypeId__` sẽ mang package `com.cinemeow.booking_service.event.BookingConfirmedEvent`. Khi `notification-service` deserialize sang package `com.cinemeow.notification_service.event.BookingConfirmedEvent` sẽ ném `ClassNotFoundException`!
> **Cách xử lý chuẩn:** Tắt type headers ở producer (`spring.json.add.type.headers=false`) và chỉ định `spring.json.value.default.type` ở consumer (hoặc dùng Type Mapping tokens).

---

## 5. Implementation Roadmap

### Phase 1: Infrastructure Setup
- [ ] Khởi chạy container Kafka (`localhost:9092`) và kiểm tra bằng Kafka CLI / Kafka UI.

### Phase 2: Producer & Topic Configuration (`booking-service`)
- [ ] Thêm `spring-kafka` vào `booking-service/pom.xml` và cấu hình `application.yaml`.
- [ ] Tạo `BookingConfirmedEvent`.
- [ ] Tạo `KafkaConfig.java` định nghĩa `NewTopic` `booking.confirmed` với 3 partitions và `KafkaTemplate`.
- [ ] Cập nhật `BookingServiceImpl.confirmBooking` sinh QR ngay và publish `BookingConfirmedEvent`.

### Phase 3: Consumer Migration (`notification-service`)
- [ ] Thêm `spring-kafka` vào `notification-service/pom.xml` và cấu hình `KafkaConfig.java` / `application.yaml`.
- [ ] Tạo `BookingConfirmedEvent` tương ứng và cập nhật `EmailConsumer` dùng `@KafkaListener`.

### Phase 4: Remove RabbitMQ Completely
- [ ] Xóa `RabbitMQConfig.java` và `QrProcessingConsumer.java` trong `booking-service`.
- [ ] Xóa `RabbitMQConfig.java` trong `notification-service`.
- [ ] Gỡ `spring-boot-starter-amqp` khỏi `pom.xml` và xóa `spring.rabbitmq` khỏi `application*.yaml` ở cả 2 services.

### Phase 5: Verification & Testing
- [ ] Viết Unit / EmbeddedKafka test (`@EmbeddedKafka`) cho producer và consumer.
- [ ] Test End-to-End qua Kafka CLI / Kafka UI: Quan sát message key, partition distribution, offset tăng và email nhận được chứa đủ `qrCodeUrl`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lỗi `ClassNotFoundException` do `__TypeId__` header khác package giữa `booking-service` và `notification-service` | High | Tắt `add.type.headers=false` phía Producer và cấu hình `value.default.type` phía Consumer. |
| Gửi message Kafka trước khi DB transaction `confirmBooking` commit xong (Consumer đọc DB thấy `PENDING_PAYMENT`) | High | Sử dụng `TransactionSynchronizationManager` hoặc `@TransactionalEventListener(phase = AFTER_COMMIT)` (nền tảng cho Outbox Pattern ở CM-000014). |
| Local không cài được `spring-kafka` do network hoặc version conflict | Low | Kế thừa phiên bản chuẩn từ `spring-boot-starter-parent:3.5.3` (không hardcode version thủ công). |

---

## 7. Definition of Done (DoD)

- [ ] Kết nối Kafka container (`localhost:9092`) hoạt động ổn định, topic `booking.confirmed` có 3 partitions.
- [ ] `booking-service` và `notification-service` giao tiếp thành công qua Kafka topic `booking.confirmed`.
- [ ] Email gửi ra chứa đầy đủ `qrCodeUrl` hợp lệ (không còn bị `null` do race condition).
- [ ] Không còn bất kỳ class, cấu hình, hoặc dependency `spring-boot-starter-amqp` (RabbitMQ) nào trong toàn bộ hệ thống.
- [ ] Viết ít nhất 1 test tích hợp dùng `@EmbeddedKafka` pass 100%.
- [ ] Cập nhật trạng thái `CM-000012` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
