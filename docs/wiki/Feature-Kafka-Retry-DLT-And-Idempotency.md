# Feature: Kafka Resilience — Non-Blocking Retry Topics, Dead Letter Topic (DLT) & Idempotent Consumer

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000013 |
| **Category** | Architecture / Fault Tolerance / Messaging Reliability |
| **Target Services** | `booking-service`, `notification-service` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Prerequisites** | `CM-000012` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Trang bị cơ chế chịu lỗi (Fault Tolerance) và chống trùng lặp (Idempotency) chuẩn Production cho các Kafka Consumers trong **CineMeow**, giải quyết các tình huống lỗi thực tế thường gặp nhất khi vận hành Kafka tại doanh nghiệp.

### 1.2 Background & Real-World Problem
Trong hệ thống Kafka ở công ty, việc lắng nghe message không chỉ dừng ở `@KafkaListener`. Hai thảm họa kinh điển thường xảy ra nếu thiếu kiểm soát lỗi:
1. **Poison Pill Message & Blocking Retry Loop:**
   - Trong [`EmailServiceImpl.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/service/impl/EmailServiceImpl.java), nếu API của Brevo (`BrevoClient`) bị timeout tạm thời (503) hoặc message bị sai format JSON:
   - Mặc định Spring Kafka sẽ retry ngay tại partition đó (Blocking Retry) hoặc bỏ qua (mất email của khách). Nếu chặn vô hạn tại chỗ, **toàn bộ các message phía sau trong cùng partition bị kẹt cứng**, Consumer Lag tăng vọt!
2. **Duplicate Processing (At-Least-Once Semantics):**
   - Kafka đảm bảo **At-Least-Once Delivery**. Khi Consumer xử lý xong (ví dụ đã gọi Brevo gửi email cho khách) nhưng chưa kịp commit offset thì pod bị restart hoặc Consumer Group rebalance $\rightarrow$ Message được đọc lại lần 2 $\rightarrow$ **Khách nhận 2 email xác nhận / QR được tạo lại 2 lần!**

---

## 2. Goals & Learning Objectives (Kỹ năng Kafka thực chiến)

- **Hiểu sâu Offset Management:** Phân biệt `enable-auto-commit` vs `AckMode.MANUAL_IMMEDIATE` (`Acknowledgment.acknowledge()`).
- **Xử lý Deserialization Error (Poison Pill):** Cấu hình `ErrorHandlingDeserializer` để không làm crash thread consumer khi gặp JSON lỗi.
- **Non-Blocking Retry & DLT:** Thành thạo `@RetryableTopic` của Spring Kafka với kiến trúc Retry Topics (`-retry-0`, `-retry-1`, `-retry-2`) và Dead Letter Topic (`-dlt`) kèm `@DltHandler`.
- **Idempotent Consumer:** Thiết kế bảng/cache `processed_events` (`eventId`) để xử lý lặp an toàn 100%.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Cấu hình `ErrorHandlingDeserializer` cho Consumer.<br>• Triển khai `@RetryableTopic` + Exponential Backoff + `@DltHandler` cho `EmailConsumer` và `QrProcessingConsumer`.<br>• Phân loại Exception: Retryable (`FeignException`, transient I/O) vs Non-Retryable (`SerializationException`, `IllegalArgumentException`, `BookingNotExisted`).<br>• Triển khai Idempotent Consumer lưu `processed_events` (DB trong `booking-service` & Redis/DB trong `notification-service`).<br>• Chuyển sang `AckMode.MANUAL_IMMEDIATE`. | • Transactional Outbox Pattern phía Producer $\rightarrow$ **CM-000014**.<br>• Giao diện Admin replay DLT messages thủ công (Phase sau). |

---

## 4. Architecture & Technical Design

### 4.1 Non-Blocking Retry & Dead Letter Topic Topology

```mermaid
flowchart LR
    T["Topic Chính\nbooking.qr-generated"] -->|1. Consume Fail| R0["Retry Topic 0\n...-retry-0 (delay 5s)"]
    R0 -->|2. Fail| R1["Retry Topic 1\n...-retry-1 (delay 15s)"]
    R1 -->|3. Fail| R2["Retry Topic 2\n...-retry-2 (delay 60s)"]
    R2 -->|4. Max Attempts Exhausted| DLT["Dead Letter Topic\n...-dlt"]
    DLT --> Handler["@DltHandler\nLog Alert / Lưu Failed Event"]
```

- **Ưu điểm vượt trội:** Khi message của User A gặp lỗi tạm thời, nó được đẩy sang `...-retry-0` và commit offset ở topic chính ngay lập tức. Message của User B, C phía sau trong cùng partition **vẫn được gửi email bình thường không bị block!**

### 4.2 Cấu hình `@RetryableTopic` tại `EmailConsumer`

```java
@RetryableTopic(
    attempts = "4", // 1 lần đầu + 3 lần retry
    backoff = @Backoff(delay = 5000, multiplier = 3.0, maxDelay = 60000),
    autoCreateTopics = "true",
    dltStrategy = DltStrategy.FAIL_ON_ERROR,
    exclude = {IllegalArgumentException.class, NullPointerException.class}
)
@KafkaListener(topics = "booking.qr-generated", groupId = "notification-email-group")
public void consumeQrGenerated(
        TicketQrGeneratedEvent event,
        @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
        Acknowledgment ack) {
    // 1. Check Idempotency
    // 2. Gọi emailService.sendMail(...)
    // 3. Đánh dấu đã xử lý & ack.acknowledge()
}

@DltHandler
public void handleDlt(
        TicketQrGeneratedEvent event,
        @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
        @Header(KafkaHeaders.EXCEPTION_MESSAGE) String errorMessage) {
    log.error("[Kafka-DLT] Failed permanently on topic {}: bookingId={}, error={}",
            topic, event.getBookingId(), errorMessage);
    // Lưu thông tin lỗi để Alert/Replay
}
```

### 4.3 Idempotent Consumer Design

#### A. Tại `booking-service` (PostgreSQL `processed_events`)
Tạo bảng `processed_events` trong database của `booking-service`:
```sql
CREATE TABLE processed_events (
    event_id VARCHAR(64) PRIMARY KEY,
    consumer_group VARCHAR(100) NOT NULL,
    topic VARCHAR(150) NOT NULL,
    processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```
Khi `QrProcessingConsumer` nhận event:
1. Thực hiện trong 1 `@Transactional`: kiểm tra `existsByEventId(event.getEventId())` (hoặc `INSERT ... ON CONFLICT DO NOTHING`).
2. Nếu đã tồn tại $\rightarrow$ Log skip, gọi `ack.acknowledge()` và return ngay.
3. Nếu chưa tồn tại $\rightarrow$ Sinh QR, lưu `Booking`, ghi nhận `eventId` vào `processed_events`.

#### B. Tại `notification-service` (Redis Deduplication hoặc H2/PostgreSQL)
Vì `notification-service` hiện không sử dụng RDBMS (`pom.xml` không có JPA/PostgreSQL), sử dụng **Redis `SETNX`** với TTL 7 ngày:
- Key: `kafka:idempotent:notification-email-group:{eventId}`
- Trước khi gửi mail: Kiểm tra key đã tồn tại và có giá trị `"COMPLETED"` chưa.
- Nếu chưa $\rightarrow$ `SET ... "IN_PROGRESS" NX EX 300`, gửi email thành công $\rightarrow$ cập nhật `"COMPLETED"` TTL 7 ngày $\rightarrow$ `ack.acknowledge()`.
- Nếu gửi mail ném Exception $\rightarrow$ Xóa key `"IN_PROGRESS"` để lần Retry tiếp theo vẫn chạy lại được!

### 4.4 ErrorHandlingDeserializer (Chống Poison Pill)
Cấu hình Consumer Factory để khi nhận JSON hỏng (không parse được):
- `spring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.ErrorHandlingDeserializer`
- `spring.kafka.consumer.properties.spring.deserializer.value.delegate.class=org.springframework.kafka.support.serializer.JsonDeserializer`
- Không retry các lỗi `DeserializationException`, đẩy thẳng vào DLT để giữ consumer luôn sống.

---

## 5. Implementation Roadmap

### Phase 1: Manual Ack & ErrorHandlingDeserializer
- [ ] Cấu hình `AckMode.MANUAL_IMMEDIATE` trong `KafkaListenerContainerFactory` ở cả `booking-service` và `notification-service`.
- [ ] Cấu hình `ErrorHandlingDeserializer` chống crash khi có Poison Pill message.

### Phase 2: Retry Topics & DLT
- [ ] Áp dụng `@RetryableTopic` và `@DltHandler` cho `EmailConsumer` (`notification-service`).
- [ ] Áp dụng `@RetryableTopic` và `@DltHandler` cho `QrProcessingConsumer` (`booking-service`).
- [ ] Phân loại rõ danh sách Exception được phép retry (`AppException` khi Brevo lỗi 5xx / timeout) và không retry (dữ liệu invalid).

### Phase 3: Idempotent Consumer
- [ ] Tạo entity & repository `ProcessedEvent` trong `booking-service`.
- [ ] Tích hợp cơ chế chống trùng lặp cho `EmailConsumer` (tránh gửi đúp email khi replay/rebalance).

### Phase 4: Resilience Testing
- [ ] Viết test `@EmbeddedKafka` giả lập BrevoClient lỗi 2 lần đầu và thành công ở lần retry thứ 3.
- [ ] Viết test giả lập lỗi 4 lần liên tiếp $\rightarrow$ verify message rơi đúng vào topic `booking.qr-generated-dlt` và `@DltHandler` được gọi.
- [ ] Viết test gửi trùng `eventId` 2 lần $\rightarrow$ verify `emailService.sendMail()` chỉ được gọi **đúng 1 lần**.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lỗi `Non-Blocking Retry` làm đảo lộn thứ tự xử lý (Out-of-Order) giữa các message của cùng 1 entity | Medium | Với luồng gửi email độc lập, thứ tự giữa các booking không ảnh hưởng; với trạng thái booking cần giữ thứ tự thì cân nhắc Blocking Retry giới hạn 2 lần trước khi qua DLT. |
| Nhiều retry topics tự sinh làm rối Kafka UI | Low | Đặt naming convention thống nhất (`-retry-`, `-dlt`) và cấu hình retention ngắn (ví dụ 24h) cho retry topics. |
| Redis tạm thời ngắt kết nối làm check idempotency thất bại | Medium | Có cơ chế fallback hoặc fail-fast an toàn thay vì bỏ qua ack khiến mất message. |

---

## 7. Definition of Done (DoD)

- [ ] Consumer sử dụng `AckMode.MANUAL_IMMEDIATE` và `ErrorHandlingDeserializer`.
- [ ] Khi `BrevoClient` lỗi tạm thời, message tự động đi qua `-retry-0` $\rightarrow$ `-retry-1` và gửi mail thành công mà không block partition chính.
- [ ] Khi vượt quá số lần retry hoặc gặp Poison Pill, message vào DLT và kích hoạt `@DltHandler`.
- [ ] Gửi trùng lặp cùng một `eventId` nhiều lần chỉ tạo ra đúng 1 side-effect (1 QR / 1 Email).
- [ ] Unit/Integration tests với `@EmbeddedKafka` đạt pass 100%.
- [ ] Cập nhật trạng thái `CM-000013` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
