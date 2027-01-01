# Chuyên Đề: Lộ Trình Chinh Phục Concurrency (Từ Cơ Bản Đến Nâng Cao Trong CineMeow)

| Metadata | Details |
| :--- | :--- |
| **Track ID** | TRACK-CONCURRENCY-01 |
| **Category** | Core Engineering / High Concurrency / Distributed Systems |
| **Target Services** | `booking-service`, `core/promotion-service`, `auth-service`, `core-app` |
| **Status** | 🟢 Active Learning Track |
| **Prerequisites** | Java 21+, Spring Data JPA, PostgreSQL, Redis, RabbitMQ |
| **Author / Lead** | Backend Core Team |

---

## 1. Tổng Quan & Triết Lý Học Concurrency

Trong các hệ thống phân tán và ứng dụng thương mại điện tử / đặt vé giải trí như **CineMeow**, bài toán xử lý tranh chấp đồng thời (**Concurrency**) là thước đo cao nhất về độ vững vàng kỹ thuật:
- **Tài nguyên hữu hạn:** Phòng chiếu có số lượng ghế hữu hạn; mã giảm giá (voucher flash-sale) có số lượt sử dụng hữu hạn.
- **Không dung thứ sai số:** Nghiêm cấm tuyệt đối tình trạng bán trùng ghế (**Double Booking**) hoặc cấp vượt quá hạn mức voucher (**Over-Redemption**).
- **Tranh chấp cực đại (High Contention):** Khi mở bán phim bom tấn, hàng nghìn yêu cầu đổ về trong cùng một giây để tranh nhau một số lượng nhỏ ghế VIP hoặc ghế Sweetbox.

Lộ trình này được thiết kế theo mô hình **4 Cấp độ phòng thủ (4 Defense Tiers)** từ sâu trong bộ nhớ tiến trình (JVM) ra đến mạng phân tán (Distributed Multi-node).

```
┌────────────────────────────────────────────────────────────────────────┐
│ LEVEL 1: Trong bộ nhớ JVM (Single Process Concurrency)                 │
│ Race Condition, Critical Section, Atomic Variables, ReentrantLock     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ LEVEL 2: Cấp độ Cơ sở dữ liệu (Database-Level Concurrency)             │
│ Optimistic Lock (@Version), Pessimistic Lock (SELECT FOR UPDATE)       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ LEVEL 3: Cấp độ Phân tán Đa Instance (Distributed Concurrency)         │
│ Redis Distributed Lock (Redisson), TTL & Watchdog, Idempotency Keys    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ LEVEL 4: Kiến trúc Hướng sự kiện (Event-Driven / Queue Linearization)  │
│ Single Writer Principle, RabbitMQ FIFO Serialization, Outbox Pattern   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Chi Tiết 4 Cấp Độ & Bài Toán Thực Hành CineMeow

---

### LEVEL 1: Trong Bộ Nhớ JVM (In-Process Concurrency)

#### 1.1 Khái niệm & Kiến thức cốt lõi
- **Race Condition & Critical Section:** Hiện tượng nhiều luồng cùng truy cập và thay đổi một trạng thái dùng chung (Shared State) dẫn đến kết quả phụ thuộc vào thứ tự thực thi của CPU.
- **Java Memory Model (JMM):** Hiểu rõ sự khác biệt giữa bộ nhớ đệm CPU (L1/L2 Cache) và bộ nhớ chính (RAM).
- **Từ khóa `volatile`:** Ngăn CPU Cache dữ liệu và chỉ thị tái sắp xếp (Instruction Reordering), đảm bảo tính hiển thị (Visibility) tức thì giữa các luồng.
- **Thao tác Nguyên tử (Atomic Operations & CAS):** Cơ chế phần cứng *Compare-And-Swap* (`AtomicInteger`, `AtomicLong`, `LongAdder`) giúp tăng giảm biến mà không cần khóa luồng (Non-blocking).
- **Khóa Tường Minh (Explicit Locks):** `ReentrantLock`, `ReentrantReadWriteLock` (cho phép nhiều luồng đọc đồng thời, chỉ khóa khi ghi).

#### 1.2 Bài toán thực hành tại CineMeow
> **Bài thực hành 1.1:** **Bộ đếm lượng truy cập Webapp (Real-time User Visit Counter) & Rate Limiter trong bộ nhớ**
> - **Đặc tả chi tiết:** [`analytics-service`](../../analytics-service/pom.xml) — xem [CM-000028: Webapp Visit Monitoring & In-Memory Concurrency Lab](../wiki/Feature-Webapp-Visit-Monitoring-Concurrency)
> - **Vấn đề:** Khi 1,000 người dùng cùng truy cập vào `client-frontend` (gọi endpoint tracking `POST /visits/track`) trong cùng 1 giây, biến đếm `int totalVisits` hay `HashMap` thông thường sẽ bị **Lost Update** hoặc `ConcurrentModificationException` (thực tế 1,000 lượt nhưng đếm chỉ được ~300).
> - **Nhiệm vụ:**
>   1. Xây dựng component `WebappVisitMetrics` dùng `LongAdder` đếm tổng lượt truy cập toàn app và `ConcurrentHashMap<String, LongAdder>` (`computeIfAbsent`) đếm số lần truy cập theo từng `userId` / `sessionId`.
>   2. Xây dựng bộ lọc chống F5 liên tiếp (cooldown window) & Token Bucket Rate Limiter bằng `Semaphore` hoặc `ReentrantLock` chặn spam quá 20 req/s theo IP/user.
>   3. Định kỳ flush delta (`.sumThenReset()`) xuống bảng thống kê riêng (`webapp_daily_visits` / `webapp_user_visits`), không ghi trực tiếp vào bảng `user_profiles`.
>   4. Viết Unit Test với `ExecutorService` (50 threads chạy đồng thời) chứng minh bộ đếm đạt độ chính xác 100% và Rate Limiter từ chối đúng ngưỡng.

---

### LEVEL 2: Cấp Độ Cơ Sở Dữ Liệu (Database-Level Concurrency)

#### 2.1 Khái niệm & Kiến thức cốt lõi
- **Giới hạn của JVM Lock:** Khi chạy 2 hoặc nhiều Pods `booking-service` đằng sau Load Balancer, `synchronized` hay `ReentrantLock` hoàn toàn mất tác dụng vì các tiến trình chạy trên các JVM độc lập.
- **Mức độ cô lập giao dịch (Transaction Isolation Levels):**
  - `READ COMMITTED` (mặc định PostgreSQL): Chống Dirty Read.
  - `REPEATABLE READ`: Chống Non-repeatable Read.
  - `SERIALIZABLE`: Mức cao nhất, loại bỏ hoàn toàn Phantom Read nhưng chi phí cực lớn.
- **Khóa lạc quan (Optimistic Locking):**
  - Thêm `@Version int version` vào Entity JPA.
  - Kiểm tra `version` tại thời điểm `UPDATE`. Nếu có người sửa trước, ném `OptimisticLockingFailureException`.
  - Phù hợp: Môi trường ít tranh chấp, đọc nhiều hơn ghi.
- **Khóa bi quan (Pessimistic Locking):**
  - Sử dụng `@Lock(LockModeType.PESSIMISTIC_WRITE)` $\rightarrow$ Sinh câu lệnh `SELECT ... FOR UPDATE`.
  - Database khóa vật lý dòng dữ liệu. Mọi luồng khác cố gắng đọc hoặc sửa dòng này đều bị ép chờ (Block) cho đến khi transaction đầu tiên Commit hoặc Rollback.
  - Phù hợp: Tranh chấp khốc liệt (Ghế VIP, Flash Sale Voucher).

#### 2.2 Bài toán thực hành tại CineMeow
> **Bài thực hành 2.1:** **Chống Double-Booking Ghế & Over-Redemption Voucher bằng Pessimistic Lock**
> - **Mã nguồn liên quan:** `booking-service` ([BookingServiceImpl.java](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/booking-service/src/main/java/com/cinemeow/booking_service/service/impl/BookingServiceImpl.java)), `core/promotion-service`.
> - **Nhiệm vụ:**
>   1. Thiết lập `@Lock(LockModeType.PESSIMISTIC_WRITE)` khi truy vấn bảng `BookedSeat` và `Voucher`.
>   2. Viết Integration Test giả lập **20 luồng đồng thời** tranh giành 1 chiếc ghế duy nhất `H1`.
>   3. Xác thực: Đúng 1 luồng tạo đơn thành công, 19 luồng còn lại nhận lỗi nghiệp vụ `SEAT_NOT_AVAILABLE (10045)`.

---

### LEVEL 3: Khóa Phân Tán Đa Instance (Distributed Concurrency với Redis)

#### 3.1 Khái niệm & Kiến thức cốt lõi
- **Tại sao cần Distributed Lock ngoài Database?**
  - Khóa bi quan Database giữ kết nối kết nối hồ chứa (Connection Pool HikariCP) trong suốt quá trình xử lý. Nếu gọi API bên thứ ba (VNPay, Momo) mất 2-3 giây, hồ chứa kết nối sẽ cạn kiệt, làm sập toàn bộ ứng dụng!
- **Nguyên lý Redis Lock:**
  - `SET lock:seat:H1 "user_123" NX PX 600000` (Chỉ set nếu chưa tồn tại, TTL 10 phút).
- **Vấn đề giải phóng khóa an toàn:** Phải dùng **Redis Lua Script** để đảm bảo kiểm tra Token sở hữu và Xóa khóa diễn ra nguyên tử (tránh việc Thread A nhỡ tay xóa khóa của Thread B khi hết hạn).
- **Redisson & Redlock:** Thư viện chuẩn công nghiệp với cơ chế **Watchdog** tự động gia hạn khóa nếu luồng đang xử lý tác vụ dài hạn chưa xong.
- **Idempotency (Tính bất biến):** Cơ chế sử dụng Header `Idempotency-Key` (UUID) lưu vào Redis để chặn khách hàng bấm đúp nút "Thanh toán".

#### 3.2 Bài toán thực hành tại CineMeow
> **Bài thực hành 3.1:** **Cơ chế Giữ Ghế Tạm Thời 10 Phút (Atomic 10-Minute Seat Hold) bằng Redisson**
> - **Phân hệ:** `booking-service` & `Redis`.
> - **Nhiệm vụ:**
>   1. Tích hợp thư viện `redisson-spring-boot-starter`.
>   2. Viết service giữ ghế: `RLock lock = redissonClient.getLock("lock:showtime:" + showtimeId + ":seat:" + seatId);`
>   3. Cấp giữ chỗ 10 phút. Nếu sau 10 phút khách không thanh toán, khóa tự biến mất mà không cần can thiệp DB.
>   4. Chống thanh toán lặp với `Idempotency-Key` tại API thanh toán.

---

### LEVEL 4: Hướng Sự Kiện & Chuỗi Hóa Hàng Đợi (Queue Linearization & High Throughput)

#### 4.1 Khái niệm & Kiến thức cốt lõi
- **Single-Writer Principle:** Khi có 50,000 req/s đổ dồn vào 1 phòng chỉ có 100 ghế, việc để 50,000 luồng tranh chấp Lock sẽ làm CPU đạt 100% và nghẽn mạng.
- **Giải pháp:** Đẩy toàn bộ yêu cầu vào **Message Queue (RabbitMQ FIFO Queue)**. Một Consumer duy nhất rút từng tin nhắn ra xử lý tuần tự (Serial Execution) trong vài mili-giây.
- **Transactional Outbox Pattern:** Đảm bảo tính nhất quán tuyệt đối giữa việc ghi Database và bắn Message lên Queue (không sợ mất message khi đứt mạng giữa chừng).
- **Dead-Letter / Delayed Exchanges:** Tự động nhả ghế hoặc hoàn voucher sau đúng 10 phút thông qua hàng đợi hẹn giờ của RabbitMQ.

#### 4.2 Bài toán thực hành tại CineMeow
> **Bài thực hành 4.1:** **Flash-Sale 100 Vé 0Đ Bằng RabbitMQ FIFO Queue & Outbox Pattern**
> - **Phân hệ:** `booking-service` $\rightarrow$ `RabbitMQ` $\rightarrow$ `notification-service`.
> - **Nhiệm vụ:**
>   1. Tạo bảng `outbox_events` trong PostgreSQL.
>   2. Khách hàng gửi yêu cầu săn vé $\rightarrow$ Đẩy vào Queue $\rightarrow$ Consumer xử lý trừ vé tuần tự trong RAM/Redis.
>   3. Xây dựng Delayed Queue nhả ghế tự động sau 10 phút nếu trạng thái đơn vẫn là `PENDING_PAYMENT`.

---

## 3. Kế Hoạch Triển Khai Thực Hành Từng Bước (Action Plan)

| Giai đoạn | Bài toán thực hành | Công nghệ / Kỹ thuật | Trạng thái |
| :---: | :--- | :--- | :---: |
| **P-01** | **Chống trùng lịch phòng chiếu** ([CM-000007](../wiki/Feature-Postgres-Exclusion-Constraint-Showtime)) | PostgreSQL GiST Exclusion Constraint | 🟢 Live |
| **P-02** | **Ràng buộc nguyên tử ghế đôi Sweetbox** ([CM-000008](../wiki/Feature-Sweetbox-Atomic-Seat-Constraint)) | Pair Consistency Validation | 🟢 Live |
| **P-03** | **Chống Double-Booking Ghế bằng Pessimistic Lock** (CM-000010) | `@Lock(PESSIMISTIC_WRITE)` + 20-thread Test | 🔵 Planned |
| **P-04** | **Trừ số lượng Voucher Flash-Sale bằng Optimistic Lock** | `@Version` + Retry Mechanism | 🔵 Planned |
| **P-05** | **Khóa giữ ghế 10 phút đa instance bằng Redisson** (CM-000011) | Redisson Distributed Lock + TTL Watchdog | 🔵 Planned |
| **P-06** | **Xử lý đơn hàng tuần tự tải cao bằng RabbitMQ** | FIFO Queue + Transactional Outbox | 🔵 Planned |

---

## 4. Tài Liệu Tham Khảo Kỹ Thuật

- *Java Concurrency in Practice* - Brian Goetz.
- *Designing Data-Intensive Applications* (Chương 7: Transactions & Concurrency Control) - Martin Kleppmann.
- *PostgreSQL Documentation:* Chapter 13 - Concurrency Control (MVCC, Explicit Locking).
- *Redisson Documentation:* Distributed locks and Synchronizers.
