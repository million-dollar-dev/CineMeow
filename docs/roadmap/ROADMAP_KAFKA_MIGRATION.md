# Lộ Trình Thực Hành Chuyển Đổi RabbitMQ Sang Apache Kafka (CineMeow Kafka Mastery Track)

| Metadata | Details |
| :--- | :--- |
| **Track ID** | TRACK-KAFKA-01 |
| **Category** | Event-Driven Architecture / Apache Kafka / Microservices |
| **Target Services** | `booking-service`, `notification-service`, `payment-service` |
| **Status** | 🔵 Planned |
| **Goal** | Làm chủ Apache Kafka từ cơ bản đến chuẩn Production thông qua việc chuyển đổi toàn bộ hệ thống messaging của CineMeow từ RabbitMQ sang Kafka. |

---

## 1. Tại Sao Chuyển Từ RabbitMQ Sang Kafka Trong CineMeow?

Hiện tại trong CineMeow, RabbitMQ đang được sử dụng đơn giản cho 2 tác vụ trong `booking-service` và `notification-service`:
1. `booking.exchange` (`qr.process`) $\rightarrow$ `qr.processing.queue`: Sinh mã QR sau khi thanh toán.
2. `notification.exchange` (`email.send`) $\rightarrow$ `email.sending.queue`: Gửi email xác nhận đặt vé qua Brevo.

Tuy nhiên, kiến trúc hiện tại đang gặp các vấn đề thực tế:
- **Race Condition:** Gửi email ngay lập tức trước khi `QrProcessingConsumer` kịp sinh và lưu `qrCodeUrl`.
- **Gửi JPA Entity qua mạng:** `BookingServiceImpl` gửi cả entity `Booking` qua AMQP (nguy cơ `LazyInitializationException`).
- **Gọi đồng bộ dễ lỗi dây chuyền:** `payment-service` gọi `bookingClient.confirmBooking()` qua OpenFeign đồng bộ ngay trong Webhook IPN.

Việc chia nhỏ quá trình di cư sang **Apache Kafka** thành **4 Feature Specs tăng dần độ khó** giúp bạn vừa làm chủ toàn bộ kiến thức Kafka dùng ở công ty, vừa nâng cấp kiến trúc CineMeow lên chuẩn Production.

---

## 2. So Sánh Tư Duy: RabbitMQ vs Apache Kafka

| Khía cạnh | RabbitMQ (Hiện tại) | Apache Kafka (Mục tiêu) |
| :--- | :--- | :--- |
| **Mô hình cốt lõi** | Smart Broker / Dumb Consumer (Push model) | Dumb Broker / Smart Consumer (Pull model, Append-only Log) |
| **Định tuyến** | Exchange $\rightarrow$ Routing Key $\rightarrow$ Queue | Topic $\rightarrow$ Partitions (Ordering theo Message Key) |
| **Lưu trữ Message** | Xóa khỏi Queue ngay sau khi Consumer ACK | Giữ nguyên trong Log theo Retention (7 ngày), hỗ trợ **Replay** |
| **Scale & Fan-out** | Cần tạo nhiều Queue riêng nếu muốn nhiều service cùng đọc | Nhiều **Consumer Group** độc lập đọc cùng 1 Topic không ảnh hưởng nhau |
| **Xử lý lỗi** | Dead Letter Exchange (DLX) | **Non-Blocking Retry Topics** (`@RetryableTopic`) + **DLT** |

---

## 3. Lộ Trình 4 Features Thực Hành Tuần Tự

```mermaid
flowchart TD
    F1["CM-000012: Kafka Infra & Core Booking Migration\n(KRaft, Kafka UI, Topic, Producer/Consumer, Ordering Key, Fix Race Condition)"]
    F2["CM-000013: Resilience, Retry Topics, DLT & Idempotency\n(Manual Ack, Poison Pill, @RetryableTopic, @DltHandler, Dedup)"]
    F3["CM-000014: Payment Choreography & Transactional Outbox\n(Decouple PaymentFacade, Outbox Table, SKIP LOCKED, acks=all)"]
    F4["CM-000015: Multi-Consumer Fan-Out, Expiration & Cleanup\n(Analytics Group, Offset Replay CLI, Seat Expiration, Xóa RabbitMQ)"]

    F1 --> F2 --> F3 --> F4
```

### Bảng Theo Dõi Tiến Độ

| Thứ tự | Feature ID | Tên Feature | Kiến thức Kafka trọng tâm | Trạng thái | Tài liệu chi tiết |
| :---: | :---: | :--- | :--- | :---: | :--- |
| **1** | **CM-000012** | Kafka Infrastructure & Core Booking Migration | Docker KRaft, Kafka UI, `KafkaTemplate`, `@KafkaListener`, Partitions, Key Ordering, JSON Header Trap | 🔵 Planned | [Feature Spec](../wiki/Feature-Kafka-Infrastructure-And-Booking-Migration.md) |
| **2** | **CM-000013** | Kafka Retry Topics, DLT & Idempotent Consumer | `AckMode.MANUAL_IMMEDIATE`, `ErrorHandlingDeserializer`, `@RetryableTopic`, `@DltHandler`, Idempotency | 🔵 Planned | [Feature Spec](../wiki/Feature-Kafka-Retry-DLT-And-Idempotency.md) |
| **3** | **CM-000014** | Payment Choreography & Transactional Outbox | Dual-Write Problem, Transactional Outbox (`SKIP LOCKED`), `acks=all`, `enable.idempotence=true` | 🔵 Planned | [Feature Spec](../wiki/Feature-Kafka-Outbox-And-Payment-Events.md) |
| **4** | **CM-000015** | Multi-Consumer Fan-Out & RabbitMQ Cleanup | Multiple Consumer Groups, Consumer Lag, Offset Replay CLI, Lifecycle Events, Decommission AMQP | 🔵 Planned | [Feature Spec](../wiki/Feature-Kafka-Fanout-And-Booking-Lifecycle.md) |

---

## 4. Hướng Dẫn Bắt Đầu Luyện Tập

1. **Bước 1 — Nắm kiến trúc:** Đọc kỹ đặc tả `CM-000012` để hiểu sự khác biệt khi tách Event DTO khỏi JPA Entity và cách định tuyến theo `bookingId`.
2. **Bước 2 — Implement từng Feature theo thứ tự:** Chỉ chuyển sang feature tiếp theo khi bạn đã tự tay verify được test case và quan sát message trên **Kafka UI** ở feature hiện tại.
3. **Bước 3 — Kiểm tra thực chiến qua CLI:** Đặc biệt ở `CM-000013` và `CM-000015`, hãy cố tình ngắt mạng Brevo / tắt Kafka Broker / reset offset bằng `kafka-consumer-groups.sh` để hiểu tận gốc cách Kafka vận hành trong sự cố thực tế tại doanh nghiệp.
