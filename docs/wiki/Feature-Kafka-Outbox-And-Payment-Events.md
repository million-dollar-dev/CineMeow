# Feature: Event-Driven Payment Choreography & Transactional Outbox Pattern with Kafka

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000014 |
| **Category** | Distributed Transactions / Data Consistency / Event-Driven |
| **Target Services** | `payment-service`, `booking-service` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Prerequisites** | `CM-000012`, `CM-000013` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Tách rời sự phụ thuộc đồng bộ giữa `payment-service` và `booking-service` bằng **Apache Kafka**, đồng thời giải quyết bài toán kinh điển **Dual-Write Problem** thông qua **Transactional Outbox Pattern**.

### 1.2 Background & Current System Flaws
Trong [`PaymentFacade.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/facade/PaymentFacade.java) hiện tại:
```java
paymentRepository.updateStatusByBookingId(response.getBookingId(), response.isSuccess() ? "SUCCESS" : "FAILED");
if (response.isSuccess())
    bookingClient.confirmBooking(response.getBookingId()); // Gọi REST OpenFeign đồng bộ!
```
Cách làm này tồn tại 2 rủi ro chí mạng trong hệ thống Microservices thực tế:
1. **Tight Coupling & Cascading Failure:** Khi Webhook/IPN từ VNPay/PayPal gọi về, nếu `booking-service` đang restart hoặc bị timeout, lệnh `bookingClient.confirmBooking()` sẽ fail $\rightarrow$ Thanh toán đã `SUCCESS` trong DB nhưng đơn đặt vé vẫn kẹt ở `PENDING_PAYMENT` (**Zombie Payment**)!
2. **Bài toán Dual-Write (Ghi DB + Bắn Kafka không nguyên tử):** Nếu ta thay OpenFeign bằng `kafkaTemplate.send()`, điều gì xảy ra nếu:
   - `paymentRepository.updateStatusByBookingId(...)` đã commit vào PostgreSQL, nhưng ngay dòng tiếp theo mạng tới Kafka Broker bị đứt (hoặc app crash) $\rightarrow$ **Không bao giờ có event được bắn đi!**
   - Hoặc `kafkaTemplate.send()` bắn đi trước khi DB commit, transaction DB bị rollback $\rightarrow$ **`booking-service` xác nhận vé thành công dù tiền chưa ghi nhận!**

---

## 2. Goals & Learning Objectives (Kỹ năng Kafka + Distributed Data)

- Hiểu rõ tại sao không thể dùng 2PC / `@Transactional` gộp chung PostgreSQL và Kafka Broker trong thực tế.
- Nắm vững và tự code hoàn chỉnh **Transactional Outbox Pattern** (Lưu DB + Outbox Table trong cùng 1 ACID Transaction + Polling Publisher / Relay).
- Biết cách chuyển đổi **Sync REST (`OpenFeign`) $\rightarrow$ Async Choreography (`Kafka Events`)** cho luồng Payment Callback (IPN).
- Thực hành **Kafka Producer Acknowledgments (`acks=all`)** và **`enable.idempotence=true`** ở tầng Producer để không mất dữ liệu và chống duplicate từ phía broker.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Thêm `spring-kafka` vào `payment-service`.<br>• Thiết kế bảng `outbox_events` trong DB của `payment-service` (và tùy chọn ở `booking-service`).<br>• Xây dựng `OutboxRelayScheduler` định kỳ quét event `PENDING` gửi lên Kafka (`payment.succeeded`, `payment.failed`) và đánh dấu `SENT`.<br>• Tạo `PaymentEventConsumer` trong `booking-service` lắng nghe kết quả thanh toán để xác nhận (`PAID`) hoặc hủy đơn (`CANCELLED` / nhả ghế).<br>• Cấu hình Producer bền vững: `acks=all`, `enable.idempotence=true`, `retries=3`. | • Debezium CDC (Change Data Capture) đọc PostgreSQL WAL log (có thể nâng cấp ở phase sau thay cho Polling Relay).<br>• Auto-refund về cổng VNPay/PayPal khi đơn hết hạn trước khi thanh toán. |

---

## 4. Architecture & Technical Design

### 4.1 Transactional Outbox Flow

```mermaid
sequenceDiagram
    autonumber
    participant GW as VNPay / PayPal IPN
    participant PF as payment-service (PaymentFacade)
    participant PDB as PostgreSQL (payment DB)
    participant Relay as OutboxRelayScheduler
    participant Kafka as Kafka Topic: payment.events
    participant BC as booking-service (PaymentConsumer)

    GW->>PF: Payment Callback (SUCCESS / FAILED)
    rect rgb(30, 41, 59)
        Note over PF, PDB: Trong CÙNG 1 ACID @Transactional
        PF->>PDB: UPDATE payments SET status = 'SUCCESS'
        PF->>PDB: INSERT INTO outbox_events (event_type='PAYMENT_SUCCEEDED', status='PENDING')
    end
    PF-->>GW: Trả HTTP 200 OK cho VNPay/PayPal ngay lập tức (< 50ms)

    loop Outbox Relay (mỗi 500ms - 1s)
        Relay->>PDB: SELECT * FROM outbox_events WHERE status = 'PENDING' FOR UPDATE SKIP LOCKED
        Relay->>Kafka: Send PaymentResultEvent (acks=all, key=bookingId)
        Kafka-->>Relay: Broker Ack OK
        Relay->>PDB: UPDATE outbox_events SET status = 'SENT', sent_at = NOW()
    end

    Kafka-->>BC: Consume PaymentResultEvent (group = booking-payment-group)
    BC->>BC: Check Idempotency (CM-000013) -> Confirm Booking (PAID) hoặc Cancel Booking
```

### 4.2 Database Schema: `outbox_events`

```sql
CREATE TABLE outbox_events (
    id VARCHAR(36) PRIMARY KEY,
    aggregate_type VARCHAR(50) NOT NULL,   -- e.g., 'PAYMENT'
    aggregate_id VARCHAR(64) NOT NULL,     -- bookingId (dùng làm Kafka Message Key)
    event_type VARCHAR(100) NOT NULL,      -- 'PAYMENT_SUCCEEDED' | 'PAYMENT_FAILED'
    topic VARCHAR(150) NOT NULL,           -- 'payment.events'
    payload TEXT NOT NULL,                 -- JSON serialized event
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'SENT' | 'FAILED'
    retry_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP
);

CREATE INDEX idx_outbox_pending ON outbox_events (status, created_at) WHERE status = 'PENDING';
```

> [!TIP]
> **Tại sao dùng `FOR UPDATE SKIP LOCKED` khi chạy nhiều instance `payment-service`?**
> Nếu hệ thống chạy 2 Pods `payment-service`, cả 2 Pod cùng chạy `OutboxRelayScheduler`. Sử dụng `FOR UPDATE SKIP LOCKED` trong PostgreSQL giúp Pod 1 khóa lô 50 dòng đầu tiên, Pod 2 tự động bỏ qua các dòng đang bị khóa đó và lấy lô tiếp theo $\rightarrow$ **Không bao giờ đọc trùng nhau và không bị block lẫn nhau!**

### 4.3 Event Contract: `PaymentResultEvent` (Topic: `payment.events`)

```json
{
  "eventId": "evt-99887766",
  "bookingId": "bkg-12345",
  "paymentId": "pay-67890",
  "paymentMethod": "VNPAY",
  "amount": 320000,
  "status": "SUCCEEDED",
  "occurredAt": "2026-12-12T10:15:29"
}
```

### 4.4 Reliable Producer Configuration (`payment-service`)
```yaml
spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      acks: all
      retries: 3
      properties:
        enable.idempotence: true
        max.in.flight.requests.per.connection: 5
```

---

## 5. Implementation Roadmap

### Phase 1: Outbox Infrastructure (`payment-service`)
- [ ] Thêm `spring-kafka` vào `payment-service/pom.xml` và cấu hình reliable producer (`acks=all`, `enable.idempotence=true`).
- [ ] Tạo entity `OutboxEvent`, repository `OutboxEventRepository` (với query `FOR UPDATE SKIP LOCKED`).
- [ ] Tạo `OutboxRelayScheduler` sử dụng `KafkaTemplate.send(...).get()` (chờ broker xác nhận trước khi đánh dấu `SENT`).

### Phase 2: Decouple `PaymentFacade`
- [ ] Bọc `PaymentFacade.handleCallback` trong `@Transactional`: cập nhật `Payment` và ghi `OutboxEvent` thay vì gọi `bookingClient.confirmBooking()` đồng bộ.
- [ ] Xử lý cả 2 nhánh `PAYMENT_SUCCEEDED` và `PAYMENT_FAILED`.

### Phase 3: Booking Consumer Integration (`booking-service`)
- [ ] Tạo topic `payment.events` (3 partitions).
- [ ] Tạo `PaymentEventConsumer` lắng nghe `payment.events` với `@RetryableTopic` + Idempotency check (kế thừa từ `CM-000013`):
  - `SUCCEEDED` $\rightarrow$ gọi `bookingService.confirmBooking(bookingId)`.
  - `FAILED` $\rightarrow$ cập nhật trạng thái booking sang `CANCELLED` để giải phóng ghế ngay lập tức.

### Phase 4: Failure & Consistency Testing
- [ ] Test kịch bản tắt Kafka Broker khi VNPay gọi IPN: Payment DB vẫn lưu `SUCCESS` + `OutboxEvent(PENDING)`. Sau khi bật lại Kafka Broker, `OutboxRelayScheduler` tự động đẩy event và `booking-service` tự động chuyển sang `PAID` (Zero Data Loss).

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Bảng `outbox_events` phình to theo thời gian | Low | Bổ sung cleanup job định kỳ xóa các bản ghi `SENT` cũ hơn 7 ngày. |
| Outbox Relay gửi event thành công lên Kafka nhưng crash ngay trước khi kịp update DB thành `SENT` | Medium | Consumer ở `booking-service` đã được bảo vệ bởi **Idempotent Consumer (`CM-000013`)** nên gửi lại lần 2 hoàn toàn an toàn. |
| Polling interval quá nhanh gây tải cho DB | Low | Dùng batch size (ví dụ 50 records/lần), interval `1000ms` và Partial Index trên `status = 'PENDING'`. |

---

## 7. Definition of Done (DoD)

- [ ] `PaymentFacade` không còn phụ thuộc lời gọi REST đồng bộ `bookingClient.confirmBooking()` trong luồng callback.
- [ ] `OutboxEvent` được lưu cùng transaction với bảng `payments`.
- [ ] Khi ngắt Kafka tạm thời rồi bật lại, hệ thống tự động đồng bộ trạng thái `PAID` cho booking mà không mất giao dịch.
- [ ] `PAYMENT_FAILED` tự động hủy booking giúp giải phóng ghế nhanh cho khách hàng khác.
- [ ] Cập nhật trạng thái `CM-000014` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
