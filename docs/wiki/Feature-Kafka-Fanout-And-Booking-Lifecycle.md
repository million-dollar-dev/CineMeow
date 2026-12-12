# Feature: Kafka Multi-Consumer Fan-Out, Booking Expiration & RabbitMQ Decommission

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000015 |
| **Category** | Architecture / Pub-Sub Fan-Out / Technical Debt Cleanup |
| **Target Services** | `booking-service`, `notification-service`, `core/showtime-service` (optional WebSocket sync) |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium |
| **Prerequisites** | `CM-000012`, `CM-000013`, `CM-000014` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Hoàn tất quá trình chuyển đổi 100% từ RabbitMQ sang Kafka bằng cách:
1. Khai thác sức mạnh cốt lõi làm nên tên tuổi của **Apache Kafka** (khác biệt hoàn toàn với RabbitMQ): **Multi-Consumer Group Fan-Out** (nhiều nhóm consumer độc lập cùng đọc một log stream sự kiện cho nhiều mục đích khác nhau mà không làm mất message của nhau) và **Event Replay**.
2. Xử lý luồng hết hạn giữ chỗ (`booking.expired`) theo hướng sự kiện.
3. Gỡ bỏ hoàn toàn mã nguồn, cấu hình và dependency của RabbitMQ (`spring-boot-starter-amqp`, `RabbitMQConfig.java`).

### 1.2 Why This Completes Your Kafka Learning Curve
Ở RabbitMQ, một message nằm trong Queue sau khi được 1 consumer `ACK` là biến mất. Để phân phát cho nhiều nghiệp vụ khác nhau (gửi mail + thống kê doanh thu + audit log), bạn phải cấu hình nhiều Queue bind vào Exchange.
Ở **Kafka**, topic là một **Append-Only Distributed Log** lưu trữ sự kiện theo thời gian (retention):
- Bạn chỉ cần xuất bản 1 lần vào topic `booking.lifecycle.events`.
- **Consumer Group A (`notification-group`):** Đọc để gửi Email / SMS / Push Notification.
- **Consumer Group B (`analytics-group`):** Đọc để tổng hợp doanh thu phim theo ngày / thống kê số vé bán ra theo thời gian thực.
- **Consumer Group C (`audit-group`):** Đọc để lưu lịch sử thay đổi trạng thái đơn đặt vé hoặc **Replay lại từ offset 0** để tính lại số liệu báo cáo khi cần!

---

## 2. Goals & Learning Objectives

- Thực hành thiết kế **Multi-Consumer Group Fan-Out** trên cùng 1 Kafka Topic.
- Hiểu rõ cách hoạt động của **Consumer Lag**, **Offset Reset** (`kafka-consumer-groups --reset-offsets --to-earliest`), và **Log Retention**.
- Thực hành xử lý **Booking Expiration / Seat Release Event** bất đồng bộ (chuẩn bị nền tảng đồng bộ sơ đồ ghế Real-time qua WebSocket).
- Dọn sạch toàn bộ di sản RabbitMQ khỏi codebase (`booking-service`, `notification-service`).

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tạo topic hợp nhất `booking.lifecycle.events` (hoặc tái sử dụng `booking.qr-generated`) với 2+ Consumer Groups độc lập.<br>• Xây dựng **Real-time Ticket & Revenue Analytics Consumer** (`booking-analytics-group`) thống kê số vé & doanh thu theo phim/suất chiếu.<br>• Xây dựng Scheduled Job quét các booking `PENDING_PAYMENT` quá hạn 10 phút $\rightarrow$ chuyển `EXPIRED` và bắn event `BookingExpiredEvent` lên Kafka.<br>• Gỡ bỏ `spring-boot-starter-amqp`, `RabbitMQConfig.java`, `spring.rabbitmq` properties khỏi `booking-service` và `notification-service`.<br>• Cập nhật tài liệu kiến trúc `Feature-Ticket-Booking-Workflow.md` & `Home.md`. | • Triển khai Kafka Streams / KSQLDB phức tạp (có thể tự mở rộng thêm).<br>• Tích hợp Confluent Schema Registry (Avro/Protobuf). |

---

## 4. Architecture & Technical Design

### 4.1 Multi-Consumer Group Fan-Out Architecture

```mermaid
flowchart LR
    BS["booking-service\n(Producer)"] -->|Publish Event| Topic["Kafka Topic\nbooking.lifecycle.events\n(3 Partitions, Retention 7d)"]

    Topic -->|Group: notification-email-group\nOffset = 105| G1["notification-service\nGửi Email Vé / Thông báo hết hạn"]
    Topic -->|Group: booking-analytics-group\nOffset = 105| G2["booking-service (Analytics)\nThống kê Vé & Doanh thu Phim"]
    Topic -->|Group: booking-audit-group\nOffset = 105| G3["Audit / Log Service\nLưu lịch sử kiểm toán & Replay"]
```

### 4.2 Booking Expiration Flow (Giải phóng ghế quá 10 phút)

```mermaid
sequenceDiagram
    autonumber
    participant Cron as BookingExpirationScheduler
    participant DB as Booking DB
    participant Kafka as Kafka (booking.lifecycle.events)
    participant Analytics as AnalyticsConsumer
    participant Notif as notification-service

    loop Mỗi 60 giây
        Cron->>DB: SELECT * FROM booking WHERE status = 'PENDING_PAYMENT' AND created_at < NOW() - 10m
        Cron->>DB: UPDATE status = 'EXPIRED'
        Cron->>Kafka: Publish BookingExpiredEvent (bookingId, showtimeId, seatIds)
    end
    Kafka-->>Notif: (Optional) Gửi thông báo đơn giữ chỗ đã hết hạn
    Kafka-->>Analytics: Ghi nhận tỷ lệ bỏ giỏ hàng (Cart Abandonment Rate)
```

### 4.3 Thực hành Kafka CLI Operations (Bài tập bắt buộc)
Trong quá trình thực hành feature này, bạn sẽ thao tác trực tiếp với Kafka CLI trong container:
1. Kiểm tra danh sách topic & số partition:
   ```bash
   kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic booking.lifecycle.events
   ```
2. Theo dõi **Consumer Lag** của từng group:
   ```bash
   kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group booking-analytics-group
   ```
3. Thực hành **Event Replay** (Reset offset của `booking-analytics-group` về đầu để tái tính toán toàn bộ thống kê doanh thu):
   ```bash
   kafka-consumer-groups.sh --bootstrap-server localhost:9092 --group booking-analytics-group --topic booking.lifecycle.events --reset-offsets --to-earliest --execute
   ```

### 4.4 Danh sách RabbitMQ Legacy cần dọn dẹp (Decommission Checklist)
- **`booking-service`:**
  - Xóa `spring-boot-starter-amqp` khỏi `booking-service/pom.xml`.
  - Xóa `config/RabbitMQConfig.java`.
  - Xóa cấu hình `spring.rabbitmq` trong `booking-service/src/main/resources/application.yaml`.
  - Xóa toàn bộ `RabbitTemplate` import và usage trong `BookingServiceImpl.java` và `QrProcessingConsumer.java`.
- **`notification-service`:**
  - Xóa `spring-boot-starter-amqp` khỏi `notification-service/pom.xml`.
  - Xóa `config/RabbitMQConfig.java`.
  - Xóa cấu hình `spring.rabbitmq` trong `application.yaml` và `application-local.yaml`.
  - Xóa import `org.springframework.amqp.*` trong `EmailConsumer.java`.

---

## 5. Implementation Roadmap

### Phase 1: Multi-Consumer Analytics & Lifecycle Events
- [ ] Tạo topic `booking.lifecycle.events` (`BOOKING_PAID`, `BOOKING_EXPIRED`, `BOOKING_CANCELLED`).
- [ ] Tạo bảng/entity `MovieBookingStatistics` (hoặc Redis hash) và `BookingAnalyticsConsumer` dùng `groupId = "booking-analytics-group"`.
- [ ] Tạo `BookingExpirationScheduler` quét các đơn `PENDING_PAYMENT` quá 10 phút, chuyển `EXPIRED` và publish `BookingExpiredEvent`.

### Phase 2: Kafka CLI & Replay Lab
- [ ] Chạy thử đặt nhiều vé, kiểm tra dữ liệu trong `MovieBookingStatistics`.
- [ ] Xóa dữ liệu bảng thống kê, dùng `kafka-consumer-groups --reset-offsets --to-earliest` để replay toàn bộ events và chứng minh số liệu thống kê được khôi phục chính xác 100%.

### Phase 3: RabbitMQ Decommission
- [ ] Gỡ bỏ toàn bộ dependency, config và annotations của RabbitMQ trong `booking-service` và `notification-service`.
- [ ] Compile và chạy toàn bộ test suite (`./mvnw.cmd test-compile` / `test`) xác nhận không còn tham chiếu AMQP nào.
- [ ] Cập nhật `Feature-Ticket-Booking-Workflow.md` thay RabbitMQ thành Apache Kafka.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Gỡ bỏ RabbitMQ quá sớm khi các flow mới chưa chạy ổn định | Medium | Chỉ thực hiện Phase 3 sau khi `CM-000012`, `CM-000013` và `CM-000014` đã được test End-to-End thành công. |
| Khi Replay offset trên `booking-analytics-group`, có thể làm cộng dồn sai số liệu nếu không reset/idempotent | High | Áp dụng cơ chế Idempotent (`eventId`) hoặc rebuild từ bảng thống kê sạch khi thực hiện Replay. |

---

## 7. Definition of Done (DoD)

- [ ] Có ít nhất 2 Consumer Groups độc lập cùng đọc từ 1 Kafka topic mà không ảnh hưởng lẫn nhau.
- [ ] Thực hành thành công bài tập **Event Replay** khôi phục dữ liệu thống kê từ offset `0`.
- [ ] Đơn `PENDING_PAYMENT` quá 10 phút tự động chuyển `EXPIRED` và phát event lên Kafka.
- [ ] Không còn bất kỳ class, config, hoặc dependency `spring-boot-starter-amqp` nào trong codebase.
- [ ] Cập nhật trạng thái `CM-000015` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
