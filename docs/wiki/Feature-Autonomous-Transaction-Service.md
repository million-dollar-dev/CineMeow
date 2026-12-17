# Feature: Autonomous Transaction Service (Financial Ledger, Audit & Reconciliation)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000020 |
| **Category** | Financial Ledger / Event-Driven Microservice / New Service |
| **Target Services** | `transaction-service` (New), `payment-service`, `booking-service`, `api-gateway`, `frontend/admin-frontend`, `frontend/client-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Prerequisites** | `CM-000012`, `CM-000013`, `CM-000014` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng mới **Autonomous Microservice `transaction-service`** (độc lập hoàn toàn khỏi `core/core-app`, chạy trên cổng riêng `:8088` với database PostgreSQL riêng `cinemeow_transaction`) đóng vai trò **System of Record (Sổ cái giao dịch & Kiểm toán tài chính)** của toàn hệ thống CineMeow.

### 1.2 Architectural Boundary: `payment-service` vs `transaction-service`
Để tránh trùng lặp trách nhiệm giữa hai service tài chính, ranh giới được tách bạch rõ ràng theo mô hình **Gateway Execution vs. Financial Ledger**:

| Khía cạnh | `payment-service` (`:8086`) | `transaction-service` (`:8088`) |
| :--- | :--- | :--- |
| **Vai trò cốt lõi** | **Payment Gateway Adapter** | **Financial Ledger, Audit & Analytics** |
| **Trách nhiệm chính** | Tạo URL thanh toán (VNPay, PayPal, MoMo...), verify chữ ký HMAC/IPN Webhook, ghi Outbox event (`CM-000014`). | Tiêu thụ event bất đồng bộ từ Kafka, ghi sổ cái giao dịch bất biến, lưu timeline chi tiết, xử lý/theo dõi hoàn tiền (`REFUND`), đối soát (Reconciliation) & thống kê doanh thu. |
| **Tính chất dữ liệu** | Tối giản phục vụ checkout live ([`Payment.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/entity/Payment.java)). | Đầy đủ snapshot đơn hàng/khách hàng, phí cổng (`fee`), thực nhận (`net_amount`), timeline từng bước, log đối soát, phục vụ tra cứu dài hạn & xuất báo cáo. |

### 1.3 Background & Current System Gap
1. **Thiếu nguồn dữ liệu thật cho Admin Portal:** Trang [`TransactionManagementPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/TransactionManagementPage.jsx) cùng [`transactionConstants.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/constants/transactionConstants.js) và [`mockTransactions.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/mock/mockTransactions.js) đã thiết kế đầy đủ UI quản lý giao dịch (lọc theo cổng, loại `PAYMENT`/`REFUND`/`TOPUP`, timeline 4 bước, modal chi tiết, modal hoàn tiền, thẻ thống kê doanh thu, xuất CSV), nhưng hiện vẫn đang đọc từ `MOCK_TRANSACTIONS` và `localStorage`.
2. **Dữ liệu hiện tại quá mỏng:** [`Payment.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/entity/Payment.java) chỉ có 6 trường cơ bản (`id`, `bookingId`, `amount`, `method`, `status`, `createdAt`), không lưu `txnCode`, `gatewayRef`, `fee`, `netAmount`, `responseCode`, `ipAddress`, timeline xử lý hay liên kết hoàn tiền.
3. **Không thể để trong `core/` (`core-app`):** Dữ liệu giao dịch tài chính đòi hỏi **Database Isolation**, bảo mật kiểm toán (Append-only Ledger), khả năng scale độc lập với `core-app` và không được phép gián đoạn khi deploy các module nội dung/danh mục (`movie`, `cinema`, `content`).

---

## 2. Goals & Success Metrics

- **Độc lập về kiến trúc & dữ liệu:** `transaction-service` chạy như một Spring Boot service độc lập tại root [`pom.xml`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/pom.xml) (port `8088`, prefix `/transaction`, database `cinemeow_transaction`), định tuyến qua `api-gateway` tại `/api/v1/transaction/**`.
- **Event-Driven & Zero Data Loss:** Lắng nghe Kafka events (`payment.events`, `booking.events`) với cơ chế **Idempotent Consumer** (`processed_events`) để không bao giờ ghi trùng giao dịch khi Kafka retry.
- **Immutable Ledger & Auditability:** Giao dịch tài chính không bị ghi đè mất dấu vết; mọi giao dịch hoàn tiền (`REFUND`) sinh bản ghi mới tham chiếu tới `parent_transaction_id` và ghi nhận đầy đủ lịch sử từng bước trong `transaction_timelines`.
- **Hỗ trợ đầy đủ UI & Đối soát:** Cung cấp API phân trang, filter đa chiều, KPI summary (`grossAmount`, `totalFee`, `netAmount`, `successCount`), hoàn tiền và **Reconciliation Batch** đối chiếu lệch trạng thái giữa Payment và Booking.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tạo Autonomous Spring Boot module `transaction-service` (port `8088`, DB `cinemeow_transaction`, Flyway migration).<br>• Đăng ký `transaction-service` vào root `pom.xml` và `GatewayRoutesConfig` (`/api/v1/transaction/**`).<br>• Kafka Consumers (`PaymentTransactionConsumer`, `BookingTransactionConsumer`) kèm bảng `processed_events` chống xử lý trùng.<br>• Hệ thống bảng dữ liệu giao dịch: `transactions`, `transaction_timelines`, `refund_records`, `reconciliation_batches`, `processed_events`.<br>• Admin APIs: Tìm kiếm/lọc đa tiêu chí, xem chi tiết + timeline, KPI thống kê doanh thu, khởi tạo yêu cầu hoàn tiền, chạy đối soát & xuất CSV.<br>• Client APIs: Xem lịch sử giao dịch cá nhân theo `userId` từ JWT.<br>• Tích hợp API thật vào `admin-frontend/TransactionManagementPage.jsx` và trang lịch sử giao dịch của `client-frontend`. | • Tự gọi trực tiếp API cổng VNPay/PayPal để tạo link thanh toán (thuộc trách nhiệm `payment-service`).<br>• Ví điện tử nội bộ có số dư nạp rút phức tạp theo thời gian thực (chỉ chuẩn bị enum `TOPUP` sẵn sàng cho phase sau).<br>• Tích hợp phần mềm kế toán bên thứ ba (MISA, SAP). |

---

## 4. Architecture & Technical Design

### 4.1 Vị trí Service trong Kiến trúc CineMeow

```text
CineMeow/
├── pom.xml                        (+ <module>transaction-service</module>)
├── api-gateway/                   (port 8888 -> route /api/v1/transaction/** -> http://localhost:8088)
├── auth-service/                  (port 8080)
├── booking-service/               (port 8085 -> produce booking.events)
├── payment-service/               (port 8086 -> produce payment.events via Outbox CM-000014)
├── notification-service/          (port 8087)
├── transaction-service/           (NEW AUTONOMOUS SERVICE - port 8088, DB: cinemeow_transaction)
│   ├── pom.xml
│   └── src/main/
│       ├── resources/
│       │   ├── application.yaml
│       │   └── db/migration/V1__create_transaction_ledger_tables.sql
│       └── java/com/cinemeow/transaction_service/
│           ├── config/            (KafkaConsumerConfig, SecurityConfig, OpenApiConfig)
│           ├── consumer/          (PaymentEventConsumer, BookingEventConsumer)
│           ├── controller/        (TransactionController, AdminTransactionController, ReconciliationController)
│           ├── dto/
│           ├── entity/            (Transaction, TransactionTimeline, RefundRecord, ReconciliationBatch, ProcessedEvent)
│           ├── enums/             (TransactionType, TransactionStatus, PaymentGateway, RefundStatus, ReconciliationStatus)
│           ├── mapper/
│           ├── repository/
│           ├── scheduler/         (DailyReconciliationScheduler)
│           └── service/
└── core/                          (port 8090 - không chứa dữ liệu giao dịch tài chính)
```

### 4.2 Luồng dữ liệu Event-Driven (CQRS / Financial Ledger)

```mermaid
sequenceDiagram
    autonumber
    participant Client
    participant PS as payment-service (:8086)
    participant Kafka as Kafka (payment.events / booking.events)
    participant TS as transaction-service (:8088)
    participant TDB as PostgreSQL (cinemeow_transaction)
    participant Admin as Admin Portal

    Client->>PS: Tạo thanh toán / Callback IPN
    PS->>Kafka: Publish PaymentInitiated / PaymentSucceeded / PaymentFailed (Outbox CM-000014)

    Kafka-->>TS: Consume Event (eventId, txnRef, bookingId, amount, fee, gateway...)
    TS->>TDB: Kiểm tra processed_events (eventId)
    alt Chưa từng xử lý
        TS->>TDB: UPSERT/INSERT transactions + INSERT transaction_timelines
        TS->>TDB: INSERT processed_events (eventId)
    else Đã xử lý (Duplicate / Retry)
        TS-->>Kafka: Commit Offset (Idempotent Skip)
    end

    Admin->>TS: GET /api/v1/transaction/admin/transactions & /summary
    TS->>TDB: Query trực tiếp trên Snapshot + Index (không gọi chéo sang booking/core)
    TS-->>Admin: Danh sách giao dịch, timeline, KPI doanh thu & dữ liệu đối soát
```

---

### 4.3 Database Schema (Flyway `V1__create_transaction_ledger_tables.sql`)

#### Bảng tổng quan các bảng cần thêm (`cinemeow_transaction`)
| STT | Tên bảng | Loại bảng | Khóa chính (PK) | Khóa ngoại (FK) & Liên kết | Indexes chính | Mục đích & Vai trò nghiệp vụ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `transactions` | Core Ledger | `id` (`VARCHAR(36)`) | `parent_transaction_id` $\rightarrow$ `transactions(id)` (self-FK) | `UNIQUE(txn_code)`, `idx_txn_booking_id`, `idx_txn_user_created`, `idx_txn_status_gateway_created`, `idx_txn_gateway_ref` | Bảng trung tâm lưu toàn bộ giao dịch (`PAYMENT`, `REFUND`, `TOPUP`), số tiền gộp/phí/thực nhận, cổng thanh toán và snapshot khách hàng/đơn hàng để truy vấn siêu nhanh. |
| 2 | `transaction_timelines` | Audit Trail (1-N) | `id` (`VARCHAR(36)`) | `transaction_id` $\rightarrow$ `transactions(id) ON DELETE CASCADE` | `idx_timeline_txn_occurred` | Lưu từng mốc sự kiện của một giao dịch (khởi tạo, chuyển hướng cổng, nhận IPN, quyết toán, hoàn tiền) phục vụ `TransactionDetailModal`. |
| 3 | `refund_records` | Refund Workflow | `id` (`VARCHAR(36)`) | `original_transaction_id` $\rightarrow$ `transactions(id)`, `refund_transaction_id` $\rightarrow$ `transactions(id)` | `UNIQUE(refund_code)`, `idx_refund_status` | Quản lý vòng đời yêu cầu hoàn tiền (`REQUESTED` $\rightarrow$ `PROCESSING` $\rightarrow$ `COMPLETED`/`REJECTED`), lý do, người duyệt Admin và tham chiếu về giao dịch gốc. |
| 4 | `reconciliation_batches` | Audit / Batch | `id` (`VARCHAR(36)`) | — | `UNIQUE(batch_date, gateway)` | Lưu kết quả các phiên đối soát định kỳ (hoặc chạy tay) giữa sổ cái nội bộ với cổng thanh toán / booking, phát hiện giao dịch lệch (`mismatch_count`). |
| 5 | `processed_events` | Idempotency | `event_id` (`VARCHAR(64)`) | — | `PRIMARY KEY (event_id)`, `idx_processed_at` | Chống xử lý lặp Kafka message (Idempotent Consumer) cho các topic `payment.events`, `booking.events`. |

#### Chi tiết cấu trúc từng bảng

##### 1. Bảng `transactions` (Sổ cái giao dịch)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh duy nhất của bản ghi giao dịch (UUID). |
| `txn_code` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | Mã giao dịch nội bộ dễ đọc hiển thị UI (VD: `TXN-20261217-001`). |
| `parent_transaction_id` | `VARCHAR(36)` | `NULL`, `FK -> transactions(id)` | Giao dịch gốc (chỉ có giá trị khi `type = 'REFUND'` để truy vết giao dịch `PAYMENT` ban đầu). |
| `payment_id` | `VARCHAR(36)` | `NULL` | ID tham chiếu sang bảng `payment` của `payment-service`. |
| `booking_id` | `VARCHAR(36)` | `NULL` | ID đơn đặt vé từ `booking-service`. |
| `order_code` | `VARCHAR(60)` | `NULL` | Mã đơn hàng hiển thị cho khách (VD: `CM-ORD-88219`). |
| `ticket_code` | `VARCHAR(60)` | `NULL` | Mã vé điện tử sau khi phát hành thành công (VD: `TK-92019-MEOW`). |
| `user_id` | `VARCHAR(36)` | `NULL` | ID người dùng thực hiện giao dịch (phục vụ lọc lịch sử giao dịch của User). |
| `type` | `VARCHAR(20)` | `NOT NULL` | Phân loại giao dịch (`PAYMENT`, `REFUND`, `TOPUP`). |
| `gateway` | `VARCHAR(30)` | `NOT NULL` | Kênh/Cổng thanh toán (`VNPAY`, `PAYPAL`, `MOMO`, `ZALOPAY`, `SHOPEEPAY`, `VIETQR`, `VISA_MASTER`, `CASH`). |
| `gateway_ref` | `VARCHAR(120)` | `NULL` | Mã tham chiếu do cổng thanh toán trả về (`vnp_TransactionNo`, `capture_id`, `MOMO...`). |
| `bank_code` | `VARCHAR(50)` | `NULL` | Mã ngân hàng / ví nguồn (VD: `NCB`, `VIETCOMBANK`, `MOMOAPP`). |
| `currency` | `VARCHAR(10)` | `NOT NULL`, `DEFAULT 'VND'` | Đơn vị tiền tệ (`VND`, `USD`). |
| `amount` | `NUMERIC(18,2)` | `NOT NULL` | Số tiền gộp của giao dịch. |
| `fee` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Phí giao dịch cổng thanh toán thu (Gateway MDR fee). |
| `net_amount` | `NUMERIC(18,2)` | `NOT NULL` | Số tiền thực nhận sau khi trừ phí (`amount - fee`). |
| `status` | `VARCHAR(20)` | `NOT NULL` | Trạng thái giao dịch (`PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`, `CANCELLED`). |
| `response_code` | `VARCHAR(50)` | `NULL` | Mã phản hồi từ cổng (VD: `00`, `24`, `COMPLETED`). |
| `response_message` | `VARCHAR(500)` | `NULL` | Thông điệp chi tiết kết quả giao dịch hoặc nguyên nhân thất bại. |
| `ip_address` | `VARCHAR(45)` | `NULL` | Địa chỉ IP khách hàng lúc khởi tạo giao dịch (IPv4/IPv6). |
| `customer_name` | `VARCHAR(150)` | `NULL` | Snapshot tên khách hàng tại thời điểm giao dịch. |
| `customer_phone` | `VARCHAR(30)` | `NULL` | Snapshot số điện thoại khách hàng. |
| `customer_email` | `VARCHAR(255)` | `NULL` | Snapshot email khách hàng. |
| `customer_tier` | `VARCHAR(30)` | `NULL` | Snapshot hạng thành viên (`STANDARD`, `GOLD`, `DIAMOND`). |
| `membership_code` | `VARCHAR(50)` | `NULL` | Snapshot mã thẻ thành viên (VD: `MEM-99201`). |
| `movie_title` | `VARCHAR(255)` | `NULL` | Snapshot tên phim (giúp Admin tìm & lọc mà không cần gọi sang `movie-service`). |
| `cinema_name` | `VARCHAR(255)` | `NULL` | Snapshot tên rạp chiếu (giúp lọc doanh thu theo rạp nhanh). |
| `raw_payload` | `TEXT` | `NULL` | Lưu JSON payload thô từ Webhook/Event để phục vụ kiểm toán kỹ thuật khi có khiếu nại. |
| `reconciled` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Cờ đánh dấu giao dịch đã được đối soát khớp với sổ cái/cổng. |
| `reconciled_at` | `TIMESTAMP` | `NULL` | Thời điểm hoàn tất đối soát giao dịch này. |
| `completed_at` | `TIMESTAMP` | `NULL` | Thời điểm giao dịch chốt trạng thái cuối (`SUCCESS` / `FAILED` / `REFUNDED`). |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm khởi tạo giao dịch. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật bản ghi gần nhất. |

##### 2. Bảng `transaction_timelines` (Dòng thời gian chi tiết giao dịch)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh duy nhất của mốc timeline. |
| `transaction_id` | `VARCHAR(36)` | `NOT NULL`, `FK -> transactions(id) ON DELETE CASCADE` | Tham chiếu giao dịch sở hữu dòng thời gian này. |
| `title` | `VARCHAR(200)` | `NOT NULL` | Tiêu đề bước xử lý (VD: *"Khởi tạo giao dịch"*, *"Nhận Webhook IPN từ cổng"*). |
| `description` | `VARCHAR(1000)` | `NULL` | Mô tả chi tiết diễn biến ở bước đó. |
| `status` | `VARCHAR(20)` | `NOT NULL` | Trạng thái tại mốc thời gian (`PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`, `CANCELLED`). |
| `source_service` | `VARCHAR(60)` | `NULL` | Service phát sinh sự kiện (`payment-service`, `booking-service`, `transaction-service`). |
| `occurred_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm thực tế sự kiện diễn ra (lấy từ event timestamp). |

##### 3. Bảng `refund_records` (Hồ sơ & quy trình hoàn tiền)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh hồ sơ hoàn tiền. |
| `refund_code` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | Mã phiếu hoàn tiền (VD: `RFD-20261217-001`). |
| `original_transaction_id` | `VARCHAR(36)` | `NOT NULL`, `FK -> transactions(id)` | Giao dịch thanh toán gốc cần hoàn tiền. |
| `refund_transaction_id` | `VARCHAR(36)` | `NULL`, `FK -> transactions(id)` | Giao dịch loại `REFUND` sinh ra tương ứng trong bảng `transactions`. |
| `refund_amount` | `NUMERIC(18,2)` | `NOT NULL` | Số tiền hoàn (hỗ trợ hoàn toàn phần hoặc một phần theo chính sách hủy vé). |
| `reason` | `VARCHAR(500)` | `NOT NULL` | Lý do hoàn tiền (VD: *"Khách hủy trước 24h"*, *"Sự cố suất chiếu"*). |
| `status` | `VARCHAR(30)` | `NOT NULL`, `DEFAULT 'REQUESTED'` | Trạng thái phiếu hoàn (`REQUESTED`, `APPROVED`, `PROCESSING`, `COMPLETED`, `REJECTED`). |
| `requested_by` | `VARCHAR(100)` | `NULL` | ID/Email người yêu cầu hoàn tiền (User hoặc CSKH). |
| `approved_by` | `VARCHAR(100)` | `NULL` | ID/Email Admin phê duyệt hoàn tiền. |
| `gateway_refund_ref` | `VARCHAR(120)` | `NULL` | Mã giao dịch hoàn tiền từ cổng thanh toán (nếu có). |
| `processed_at` | `TIMESTAMP` | `NULL` | Thời điểm hoàn tiền thành công. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo phiếu yêu cầu hoàn tiền. |

##### 4. Bảng `reconciliation_batches` (Phiên đối soát giao dịch)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh phiên đối soát. |
| `batch_date` | `DATE` | `NOT NULL` | Ngày nghiệp vụ được đối soát. |
| `gateway` | `VARCHAR(30)` | `NOT NULL` | Cổng được đối soát (`VNPAY`, `PAYPAL`, `MOMO`, `ALL`, ...). |
| `total_count` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Tổng số giao dịch kiểm tra trong phiên. |
| `matched_count` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số giao dịch khớp hoàn toàn giữa Transaction Ledger & Payment/Booking. |
| `mismatch_count` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số giao dịch lệch trạng thái hoặc lệch số tiền cần Admin xử lý thủ công. |
| `total_gross_amount` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng tiền gộp các giao dịch khớp trong phiên. |
| `total_net_amount` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng tiền thực nhận sau phí trong phiên. |
| `status` | `VARCHAR(30)` | `NOT NULL` | Trạng thái phiên (`RUNNING`, `MATCHED`, `DISCREPANCY_FOUND`, `RESOLVED`). |
| `notes` | `TEXT` | `NULL` | Ghi chú chi tiết danh sách `txn_code` bị lệch (nếu có). |
| `executed_by` | `VARCHAR(100)` | `NULL` | `SCHEDULER` hoặc ID Admin kích hoạt chạy đối soát. |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm bắt đầu chạy đối soát. |

##### 5. Bảng `processed_events` (Chống xử lý trùng Kafka Event)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `event_id` | `VARCHAR(64)` | `PRIMARY KEY` | UUID duy nhất của Kafka event (Idempotency Key). |
| `topic` | `VARCHAR(100)` | `NOT NULL` | Tên topic Kafka đã nhận (`payment.events`, `booking.events`). |
| `event_type` | `VARCHAR(80)` | `NOT NULL` | Loại sự kiện (`PAYMENT_INITIATED`, `PAYMENT_SUCCEEDED`, `BOOKING_CANCELLED`, ...). |
| `processed_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm consumer ghi nhận đã xử lý xong event. |

#### DDL Script (`V1__create_transaction_ledger_tables.sql`)
```sql
CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    txn_code VARCHAR(50) NOT NULL UNIQUE,
    parent_transaction_id VARCHAR(36) REFERENCES transactions(id),
    payment_id VARCHAR(36),
    booking_id VARCHAR(36),
    order_code VARCHAR(60),
    ticket_code VARCHAR(60),
    user_id VARCHAR(36),
    type VARCHAR(20) NOT NULL,
    gateway VARCHAR(30) NOT NULL,
    gateway_ref VARCHAR(120),
    bank_code VARCHAR(50),
    currency VARCHAR(10) NOT NULL DEFAULT 'VND',
    amount NUMERIC(18, 2) NOT NULL,
    fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    net_amount NUMERIC(18, 2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    response_code VARCHAR(50),
    response_message VARCHAR(500),
    ip_address VARCHAR(45),
    customer_name VARCHAR(150),
    customer_phone VARCHAR(30),
    customer_email VARCHAR(255),
    customer_tier VARCHAR(30),
    membership_code VARCHAR(50),
    movie_title VARCHAR(255),
    cinema_name VARCHAR(255),
    raw_payload TEXT,
    reconciled BOOLEAN NOT NULL DEFAULT FALSE,
    reconciled_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_txn_booking_id ON transactions (booking_id);
CREATE INDEX IF NOT EXISTS idx_txn_user_created ON transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_txn_status_gateway_created ON transactions (status, gateway, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_txn_gateway_ref ON transactions (gateway_ref);

CREATE TABLE IF NOT EXISTS transaction_timelines (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    transaction_id VARCHAR(36) NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(1000),
    status VARCHAR(20) NOT NULL,
    source_service VARCHAR(60),
    occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_timeline_txn_occurred ON transaction_timelines (transaction_id, occurred_at ASC);

CREATE TABLE IF NOT EXISTS refund_records (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    refund_code VARCHAR(50) NOT NULL UNIQUE,
    original_transaction_id VARCHAR(36) NOT NULL REFERENCES transactions(id),
    refund_transaction_id VARCHAR(36) REFERENCES transactions(id),
    refund_amount NUMERIC(18, 2) NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    requested_by VARCHAR(100),
    approved_by VARCHAR(100),
    gateway_refund_ref VARCHAR(120),
    processed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_refund_status ON refund_records (status, created_at DESC);

CREATE TABLE IF NOT EXISTS reconciliation_batches (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    batch_date DATE NOT NULL,
    gateway VARCHAR(30) NOT NULL,
    total_count INTEGER NOT NULL DEFAULT 0,
    matched_count INTEGER NOT NULL DEFAULT 0,
    mismatch_count INTEGER NOT NULL DEFAULT 0,
    total_gross_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    total_net_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL,
    notes TEXT,
    executed_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (batch_date, gateway)
);

CREATE TABLE IF NOT EXISTS processed_events (
    event_id VARCHAR(64) PRIMARY KEY,
    topic VARCHAR(100) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_processed_at ON processed_events (processed_at);
```

### 4.4 Vòng đời trạng thái Giao dịch (Transaction State Machine)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Khởi tạo thanh toán (PaymentInitiatedEvent)
    PENDING --> SUCCESS : IPN/Webhook báo thành công (PaymentSucceededEvent)
    PENDING --> FAILED : Cổng từ chối / Hết hạn giữ ghế (PaymentFailedEvent)
    PENDING --> CANCELLED : Khách hàng hủy thanh toán
    SUCCESS --> REFUNDED : Hoàn tiền thành công (tạo thêm bản ghi REFUND)
```

### 4.5 API Contracts (`/api/v1/transaction`)

#### A. Client APIs (Authenticated User)
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/transactions/my` | User | Lấy danh sách lịch sử giao dịch của user hiện tại (lấy `userId` từ JWT, phân trang, lọc theo trạng thái). |
| `GET` | `/transactions/my/{txnCode}` | User | Xem chi tiết giao dịch và timeline của bản thân (verify ownership). |

#### B. Admin Ledger, Refund & Reconciliation APIs
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/transactions` | Admin | Danh sách giao dịch đa điều kiện (`keyword`, `status`, `gateway`, `type`, `fromDate`, `toDate`, `sort`, phân trang). |
| `GET` | `/admin/transactions/summary` | Admin | Trả KPI thống kê cho `StatCard` (tổng doanh thu gộp, tổng phí cổng, thực nhận, tỷ lệ thành công, số giao dịch chờ xử lý/hoàn tiền). |
| `GET` | `/admin/transactions/{id}` | Admin | Chi tiết giao dịch kèm mảng `timeline` đầy đủ và thông tin phiếu hoàn tiền (nếu có). |
| `POST` | `/admin/transactions/{id}/refund` | Admin | Khởi tạo & phê duyệt hoàn tiền từ `RefundTransactionModal` (kiểm tra trạng thái `SUCCESS`, sinh `refund_records` + giao dịch loại `REFUND` + cập nhật trạng thái `REFUNDED`, bắn event thông báo). |
| `GET` | `/admin/transactions/export` | Admin | Xuất báo cáo CSV/Excel theo bộ lọc đang chọn trên `TransactionManagementPage`. |
| `POST` | `/admin/reconciliations/run` | Admin | Chạy đối soát thủ công cho ngày/cổng cụ thể (so sánh sổ cái với dữ liệu từ `payment-service` / `booking-service`). |
| `GET` | `/admin/reconciliations` | Admin | Xem danh sách các phiên đối soát & các giao dịch phát hiện sai lệch. |

---

## 5. Implementation Roadmap

### Phase 1: Khởi tạo Autonomous Service & Routing
- [ ] Tạo thư mục/module `transaction-service/` ở root và khai báo `<module>transaction-service</module>` trong [`pom.xml`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/pom.xml).
- [ ] Cấu hình `application.yaml` (port `8088`, context-path `/transaction`, datasource `cinemeow_transaction`) và Flyway `V1__create_transaction_ledger_tables.sql`.
- [ ] Bổ sung route `transaction-service` (`/api/v1/transaction/**`) vào [`GatewayRoutesConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/api-gateway/src/main/java/com/cinemeow/api_gateway/config/GatewayRoutesConfig.java).

### Phase 2: Kafka Consumers, Ledger Core & Idempotency
- [ ] Xây dựng Entities, Repositories (`JpaSpecificationExecutor` cho lọc đa chiều) và MapStruct Mappers.
- [ ] Implement `PaymentEventConsumer` & `BookingEventConsumer` (gắn với Outbox event từ `CM-000014` và `CM-000012`) dùng `processed_events` đảm bảo Idempotency.
- [ ] Xây dựng `TransactionCodeGenerator` (`TXN-yyyyMMdd-xxx`), `FeeCalculator` theo cổng thanh toán và logic tạo timeline tự động.

### Phase 3: Admin/Client REST APIs, Refund & Reconciliation
- [ ] Implement `TransactionController`, `AdminTransactionController`, `ReconciliationController`.
- [ ] Implement nghiệp vụ Hoàn tiền (`RefundService`) với ràng buộc atomic (không cho hoàn tiền 2 lần trên cùng 1 giao dịch `SUCCESS` bằng Optimistic Locking `@Version` hoặc `UPDATE ... WHERE status = 'SUCCESS'`).
- [ ] Implement `DailyReconciliationScheduler` chạy lúc 02:00 sáng hàng ngày và Unit/Integration Tests (Testcontainers PostgreSQL + Kafka).

### Phase 4: Frontend Integration (`admin-frontend` & `client-frontend`)
- [ ] Tạo RTK Query `transactionApi.js` thay thế `MOCK_TRANSACTIONS` và `localStorage` trong [`TransactionManagementPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/TransactionManagementPage.jsx).
- [ ] Kết nối `TransactionDetailModal.jsx` và `RefundTransactionModal.jsx` với API thật.
- [ ] Bổ sung tab/trang Lịch sử giao dịch trên `client-frontend` Profile Portal.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Kafka gửi lặp cùng một event thanh toán gây ghi 2 giao dịch giống nhau | High | Dùng bảng `processed_events` (`event_id` PK) kiểm tra trong **cùng transaction DB** khi ghi `transactions` và đặt `UNIQUE` constraint hợp lý. |
| Race condition khi 2 Admin bấm hoàn tiền cùng lúc cho 1 giao dịch | High | Bắt buộc check trạng thái và khóa cập nhật nguyên tử (`status = 'SUCCESS'` $\rightarrow$ `'REFUNDED'`, hoặc dùng Optimistic Lock `@Version`) trước khi sinh `refund_records`. |
| Event `PaymentSucceeded` đến trước `PaymentInitiated` (Out-of-order giữa các event không cùng partition key) | Medium | Luôn đặt **Kafka Partition Key = `bookingId`** từ phía Producer (`CM-000014`) để đảm bảo thứ tự, đồng thời thiết kế Consumer hỗ trợ **Upsert** nếu chưa thấy bản ghi khởi tạo. |
| Bảng `transactions` phình to sau nhiều năm làm chậm query báo cáo Admin | Medium | Đánh composite index `(status, gateway, created_at DESC)`, bắt buộc giới hạn khoảng ngày (`fromDate`/`toDate`) trên Admin API và sẵn sàng partition theo tháng/năm về sau. |

---

## 7. Definition of Done (DoD)

- [ ] `transaction-service` build thành công trong root `mvn clean compile`, chạy độc lập trên cổng `8088` và truy cập được qua `api-gateway` (`/api/v1/transaction/**`).
- [ ] Database `cinemeow_transaction` khởi tạo sạch bằng Flyway `V1__create_transaction_ledger_tables.sql`.
- [ ] Khi thực hiện đặt vé + thanh toán, `transaction-service` tự động tiêu thụ Kafka event từ `payment-service` / `booking-service` và lưu đầy đủ `transactions` + `transaction_timelines` (đảm bảo idempotent khi replay event).
- [ ] [`TransactionManagementPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/TransactionManagementPage.jsx) hiển thị dữ liệu thật từ API, lọc/tìm kiếm/KPI/chi tiết/hoàn tiền/export CSV hoạt động đầy đủ không còn dùng mock data.
- [ ] Unit tests & Integration tests cho Idempotent Consumer và Atomic Refund pass 100%.
- [ ] Cập nhật trạng thái `CM-000020` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
