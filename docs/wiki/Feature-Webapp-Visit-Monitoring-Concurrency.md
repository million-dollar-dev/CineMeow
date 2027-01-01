# Feature: Webapp Visit Monitoring & In-Memory Concurrency Lab (Level 1)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000028 |
| **Category** | Real-Time Traffic Monitoring / In-Process Concurrency Lab (Level 1) |
| **Target Services** | `analytics-service` (`:8089`), `api-gateway` (`:8888`) |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium (Learning & Core Engineering Practice) |
| **Prerequisites** | `CM-000021` (Scaffold `analytics-service`), `TRACK-CONCURRENCY-01` (Level 1) |
| **Related Docs** | [ROADMAP_CONCURRENCY_MASTERY.md](../roadmap/ROADMAP_CONCURRENCY_MASTERY.md), [Feature-Autonomous-Analytics-Service.md](./Feature-Autonomous-Analytics-Service.md) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Thiết kế và triển khai feature **Giám sát số lượng người dùng truy cập Webapp (Real-time Webapp Visit Monitoring)** trực tiếp bên trong module rỗng [`analytics-service`](../../analytics-service/pom.xml) (port `8089`, context-path `/analytics`).

Feature này đóng vai trò kép:
1. **Giá trị hệ thống:** Đo lường lưu lượng truy cập thực tế vào CineMeow (tổng lượt truy cập, lượt theo từng user/session, top trang được xem, số hit bị lọc F5 spam và số request bị chặn do vượt ngưỡng Rate Limit) mà **không làm nghẽn** các bảng OLTP như `user_profiles` hay `movies`.
2. **Bài lab thực hành Concurrency Level 1:** Thực hành trực tiếp các cơ chế đồng thời trong bộ nhớ JVM (**In-Process Concurrency**) theo lộ trình [`ROADMAP_CONCURRENCY_MASTERY.md`](../roadmap/ROADMAP_CONCURRENCY_MASTERY.md): `LongAdder`, `ConcurrentHashMap`, atomic `computeIfAbsent` / `compute`, `ReentrantLock` / `Semaphore`, `sumThenReset()` delta flush và Stress Test đa luồng bằng `ExecutorService` + `CountDownLatch`.

### 1.2 Architectural Boundary (Tại sao đặt trong `analytics-service`?)
| Câu hỏi thiết kế | Quyết định kiến trúc | Lý do kỹ thuật |
| :--- | :--- | :--- |
| Lưu lượt truy cập webapp vào `user_profiles` (`core/profile`)? | ❌ **Không** | Tránh biến bảng thông tin cá nhân ít ghi thành điểm nghẽn `UPDATE` liên tục mỗi lần user mở trang. |
| Cập nhật trực tiếp DB mỗi HTTP request `track`? | ❌ **Không** | Nếu có 1,000 req/s đổ vào, ghi thẳng PostgreSQL mỗi request sẽ làm cạn HikariCP pool và tạo lock contention trên 1 dòng tổng hợp. |
| Đếm trên RAM trong `analytics-service` rồi flush định kỳ? | ✅ **Có** | Thao tác `LongAdder.increment()` mất vài nano-giây (non-blocking), chịu tải cao trong JVM, sau đó mới gom delta flush xuống bộ nhớ snapshot / bảng thống kê riêng. |

---

## 2. Concurrency Challenges & Learning Objectives (Bài 1)

Khi triển khai feature này, bạn sẽ trực tiếp đối mặt và giải quyết **4 bài toán Concurrency kinh điển** ở Level 1:

### 2.1 Lost Update & Contention trên biến đếm toàn cục
- **Vấn đề ngây thơ (Naive):** Dùng `private long totalVisits = 0; totalVisits++;`. Thao tác `++` gồm 3 bước (Read $\rightarrow$ Modify $\rightarrow$ Write), không nguyên tử $\rightarrow$ 10,000 request đồng thời sẽ chỉ đếm được khoảng 3,000–7,000 lượt.
- **Giải pháp chuẩn:**
  - Dùng `LongAdder` cho biến đếm có **tần suất ghi cực cao (high write contention)**: `lifetimeVisits`, `pendingVisitsDelta`, `rawHits`, `deduplicatedHits`, `rejectedRateLimitHits`.
  - Hiểu sự khác biệt với `AtomicLong`: `AtomicLong` dùng một biến CAS duy nhất (luồng tranh chấp nhau spin retry); `LongAdder` phân tán thành nhiều cell nội bộ theo thread/CPU và chỉ cộng gộp khi gọi `.sum()` hoặc `.sumThenReset()`.

### 2.2 Race Condition khi khởi tạo Map theo `visitorKey` / `pagePath`
- **Vấn đề ngây thơ (Check-then-Act):**
  ```java
  // ❌ KHÔNG AN TOÀN kể cả với ConcurrentHashMap nếu viết kiểu 2 bước tách rời
  if (!visitsByUser.containsKey(key)) {
      visitsByUser.put(key, new LongAdder());
  }
  visitsByUser.get(key).increment();
  ```
  Hai luồng cùng kiểm tra `!containsKey` tại `t=0` sẽ cùng `put` và ghi đè bộ đếm của nhau.
- **Giải pháp chuẩn:** Dùng thao tác nguyên tử một bước:
  ```java
  visitsByVisitor.computeIfAbsent(visitorKey, k -> new LongAdder()).increment();
  ```

### 2.3 Check-Then-Act trong bộ lọc chống spam F5 (Cooldown Window)
- **Bài toán:** Nếu cùng một `visitorKey` bấm F5 liên tiếp 10 lần trong vòng `10 giây` trên cùng `pagePath`, chỉ tính **1 lượt truy cập hợp lệ**, 9 lần còn lại đánh dấu là `counted = false` (deduplicated).
- **Bẫy Concurrency:** Nếu đọc `lastSeen = map.get(key)`, tự `if (now - lastSeen >= cooldown)` rồi mới `map.put(key, now)`, 20 thread bắn đồng thời ở cùng mili-giây sẽ **cả 20 thread đều vượt qua `if`**!
- **Giải pháp chuẩn:** Dùng `ConcurrentHashMap.compute(cooldownKey, (k, lastTs) -> ...)` hoặc `AtomicBoolean accepted = new AtomicBoolean(false)` bên trong lambda `compute` để kiểm tra và cập nhật mốc thời gian **trong một bước khóa bucket nguyên tử**.

### 2.4 Rate Limiter bảo vệ endpoint (`ReentrantLock` / `Semaphore`)
- **Bài toán:** Chặn spam bot hoặc script flood quá `20 req/s` trên mỗi `visitorKey`/IP, trả về HTTP `429 Too Many Requests`.
- **Thực hành 2 cách tiếp cận:**
  1. **Token Bucket theo từng key** dùng `ConcurrentHashMap<String, TokenBucket>` với `ReentrantLock` cục bộ bên trong mỗi bucket (chỉ khóa từng IP, không khóa toàn hệ thống).
  2. **Bulkhead / Concurrency Cap** dùng `Semaphore` giới hạn tối đa số luồng đồng thời được phép đi vào pha xử lý nặng (nếu dùng trong bài benchmark so sánh).

---

## 3. Scope & Two-Phase Evolution

Để bám sát trạng thái **empty scaffold** hiện tại của [`analytics-service`](../../analytics-service/pom.xml) (chưa cấu hình PostgreSQL / Flyway), feature được chia làm 2 giai đoạn rõ ràng:

| Giai đoạn | Phạm vi | DB / Hạ tầng | Mục tiêu chính |
| :--- | :--- | :--- | :--- |
| **Phase 1 (Lab Level 1 - Hiện tại)** | Toàn bộ tracking, cooldown F5, Token Bucket Rate Limiter, `LongAdder` + `ConcurrentHashMap`, Snapshot & Flush vào **In-Memory Snapshot Store**, JUnit Stress Test đa luồng. | Không cần DB (Pure JVM) | Nắm vững 100% In-Process Concurrency & chạy test chứng minh 0 sai số ngay lập tức. |
| **Phase 2 (Tích hợp Persistence - Sau Level 1)** | Thêm JPA + Flyway tạo bảng `webapp_daily_visits` và `webapp_user_visits` trong `cinemeow_analytics`; `@Scheduled` flush delta định kỳ (VD: mỗi 10s–30s). | PostgreSQL (`cinemeow_analytics`) | Thực hành kết nối In-Memory Buffer $\rightarrow$ Batch Upsert DB an toàn (`sumThenReset()`). |

---

## 4. Architecture & Component Design (Phase 1)

### 4.1 Package Layout trong `analytics-service`

```text
analytics-service/src/main/java/com/cinemeow/analytics_service/
├── AnalyticsServiceApplication.java          (Existing)
├── config/
│   ├── OpenAPIConfig.java                    (Existing)
│   └── VisitMonitorProperties.java           (New - cấu hình cooldownSeconds, rateLimitPerSecond, flushIntervalMs)
├── controller/
│   └── VisitTrackingController.java          (New - @RequestMapping("/visits"))
├── dto/
│   ├── request/
│   │   └── TrackVisitRequest.java            (visitorId/sessionId, userId, pagePath, referrer)
│   └── response/
│       ├── TrackVisitResponse.java           (counted, deduplicated, currentVisitorVisits, trackedAt)
│       ├── VisitFlushBatchResponse.java      (batchId, flushedDelta, flushedAt, totalBatches)
│       └── VisitMetricsResponse.java         (lifetimeVisits, pendingVisitsDelta, rawHits, deduplicatedHits, rejectedRateLimitHits, uniqueVisitors, topPages, recentFlushes)
├── exception/
│   ├── RateLimitExceededException.java       (New - HTTP 429)
│   └── GlobalExceptionHandler.java           (New - chuẩn hóa payload lỗi 400 / 429)
└── service/
    ├── VisitRateLimiter.java                 (New - Token Bucket với ReentrantLock / Semaphore option)
    ├── WebappVisitMetricsService.java        (New - LongAdder, ConcurrentHashMap, atomic cooldown, sumThenReset)
    └── InMemoryVisitFlushStore.java          (New - Lưu lịch sử flush với ReentrantReadWriteLock / CopyOnWrite)
```

### 4.2 Luồng xử lý Request & Concurrency Boundaries

```mermaid
flowchart TD
    Req["Client / Stress Test\nPOST /api/v1/analytics/visits/track"] --> GW["API Gateway (:8888)\nstripPrefix(2)"]
    GW --> Ctrl["VisitTrackingController\n(/analytics/visits/track)"]
    Ctrl --> RL{"1. VisitRateLimiter\nReentrantLock Token Bucket\n(<= 20 req/s / key)"}
    RL -->|"Vượt ngưỡng"| Rej["rejectedRateLimitHits.increment()\nReturn HTTP 429"]
    RL -->|"Cho phép"| Raw["rawHits.increment()"]
    Raw --> CD{"2. Anti-F5 Cooldown\nConcurrentHashMap.compute()\n(10s / visitor+page)"}
    CD -->|"Trong cooldown"| Dedup["deduplicatedHits.increment()\nReturn counted=false"]
    CD -->|"Hợp lệ"| Count["3. Atomic Counters\nlifetimeVisits.increment()\npendingVisitsDelta.increment()\nvisitsByVisitor.computeIfAbsent().increment()\nvisitsByPage.computeIfAbsent().increment()"]
    Count --> Resp["Return HTTP 200\ncounted=true"]

    Flush["@Scheduled hoặc POST /visits/flush"] --> Drain["delta = pendingVisitsDelta.sumThenReset()"]
    Drain -->|"delta > 0"| Store["InMemoryVisitFlushStore\n(Phase 2: DB Batch Upsert)"]
```

### 4.3 Giải thích cơ chế Flush an toàn với `sumThenReset()`
Một câu hỏi quan trọng khi học concurrency là: *"Nếu giữa lúc đang flush số liệu xuống DB mà có thread khác vẫn đang gọi `track()` tăng bộ đếm thì sao?"*

- ❌ **Sai lầm:** Gọi `long val = pending.sum(); pending.reset();` $\rightarrow$ Mọi lượt truy cập xảy ra **giữa dòng `.sum()` và `.reset()` sẽ bị xóa mất vĩnh viễn**!
- ✅ **Đúng chuẩn:** Dùng `long delta = pendingVisitsDelta.sumThenReset();`. Tuy nhiên cần lưu ý bản chất của `LongAdder.sumThenReset()` trong JDK:
  - Nó đọc và reset từng cell tuần tự; trong lúc đang quét, nếu luồng khác tăng vào cell vừa reset thì lượng tăng đó được giữ lại cho chu kỳ flush **kế tiếp**, còn cell chưa quét sẽ được lấy vào chu kỳ **hiện tại**. Tổng qua các đợt flush luôn bảo toàn (`không mất một lượt nào`) khi dùng chung với một batch lock nếu muốn snapshot nhất quán tuyệt đối giữa tổng và map chi tiết.
  - Nếu cần flush **đồng bộ cả tổng lẫn từng visitor/page** không lệch nhau giữa các field, có thể dùng kỹ thuật **Double Buffering (hoán đổi reference `AtomicReference<Bucket>` sang bucket mới rồi mới đọc bucket cũ)** — đây là bài nâng cao rất hay để thử sau khi nắm `sumThenReset()`.

---

## 5. API Specification

Tất cả endpoint đi qua API Gateway tại `/api/v1/analytics/**` (hoặc gọi trực tiếp tới service qua `http://localhost:8089/analytics/**` nhờ `GatewayRoutesConfig` đã `stripPrefix(2)`).

### 5.1 `POST /api/v1/analytics/visits/track`
Ghi nhận một lượt truy cập trang từ user hoặc khách vãng lai.

- **Request Body (`TrackVisitRequest`):**
  ```json
  {
    "visitorKey": "sess-9f2a1c",
    "userId": "user-101",
    "pagePath": "/movies/inception-imax",
    "referrer": "https://google.com"
  }
  ```
  - Nếu `visitorKey` rỗng, backend fallback theo `userId` hoặc địa chỉ IP (`HttpServletRequest.getRemoteAddr()`).
  - `pagePath` bắt buộc (`@NotBlank`), chuẩn hóa bỏ query string dư thừa nếu cần.
- **Response `200 OK` (Hợp lệ / Hoặc bị gộp bởi F5 Cooldown):**
  ```json
  {
    "code": 200,
    "data": {
      "visitorKey": "sess-9f2a1c",
      "pagePath": "/movies/inception-imax",
      "counted": true,
      "deduplicated": false,
      "visitorTotalVisits": 3,
      "trackedAt": "2027-01-01T12:45:00"
    }
  }
  ```
- **Response `429 Too Many Requests` (Vượt ngưỡng Rate Limit):**
  ```json
  {
    "code": 429,
    "error": "RATE_LIMIT_EXCEEDED",
    "message": "Too many visit tracking requests. Please slow down."
  }
  ```

### 5.2 `GET /api/v1/analytics/visits/metrics`
Lấy ảnh chụp (real-time snapshot) các bộ đếm đồng thời hiện tại trong JVM.

- **Response `200 OK`:**
  ```json
  {
    "code": 200,
    "data": {
      "lifetimeVisits": 10420,
      "pendingVisitsDelta": 120,
      "rawHits": 11250,
      "deduplicatedHits": 830,
      "rejectedRateLimitHits": 45,
      "uniqueVisitors": 1840,
      "topPages": [
        { "pagePath": "/", "visits": 5120 },
        { "pagePath": "/movies/dune-part-two", "visits": 2340 }
      ],
      "recentFlushes": [
        { "batchId": 12, "flushedDelta": 300, "flushedAt": "2027-01-01T12:44:30" }
      ]
    }
  }
  ```

### 5.3 `POST /api/v1/analytics/visits/flush`
Kích hoạt xả delta thủ công (`sumThenReset()`) để kiểm thử quá trình gom dữ liệu định kỳ.

- **Response `200 OK`:**
  ```json
  {
    "code": 200,
    "data": {
      "batchId": 13,
      "flushedDelta": 120,
      "flushedAt": "2027-01-01T12:45:10",
      "totalFlushedLifetime": 10420
    }
  }
  ```

### 5.4 `POST /api/v1/analytics/visits/reset` *(Dev/Lab Only)*
Đưa toàn bộ bộ đếm in-memory về `0` để chuẩn bị chạy lại kịch bản Stress Test mới (nên giới hạn profile `dev`/`local` hoặc gắn cảnh báo).

---

## 6. Future Persistence Design (Phase 2 — Khi thêm DB)

> [!NOTE]
> Phần này **chưa cần tạo ngay ở bài thực hành Level 1** để giữ `analytics-service` nhẹ và thuần JVM. Sau khi hoàn thành bài 1, bạn có thể thêm PostgreSQL + Flyway vào `analytics-service` theo thiết kế bên dưới.

| Bảng (`cinemeow_analytics`) | Khóa chính / Unique | Vai trò |
| :--- | :--- | :--- |
| `webapp_daily_visits` | `visit_date` (`DATE` PK) | Tổng lượt truy cập toàn app theo từng ngày, số visitor duy nhất ước lượng, cập nhật bằng `INSERT ... ON CONFLICT (visit_date) DO UPDATE SET total_visits = total_visits + EXCLUDED.delta`. |
| `webapp_user_visits` | `UNIQUE(visit_date, visitor_key)` | Tổng lượt truy cập theo từng `user_id` / `visitor_key` mỗi ngày, dùng batch upsert từ `pendingByVisitor` khi flush. |

---

## 7. Concurrency Verification & Stress Test Plan

Mọi implementation ở Phase 1 chỉ được coi là hoàn thành khi vượt qua **4 kịch bản test đa luồng tự động** trong `analytics-service/src/test/java/`:

| STT | Kịch bản test | Cách giả lập (`ExecutorService` + `CountDownLatch`) | Tiêu chí Pass (Assertions) |
| :---: | :--- | :--- | :--- |
| 1 | **10,000 Concurrent Unique Visits (Zero Lost Update)** | 50 threads đồng loạt xuất phát qua `CountDownLatch(1)`, mỗi thread gửi 200 lượt với `visitorKey` khác nhau (hoặc tắt cooldown trong unit test cấu hình). | `lifetimeVisits == 10_000` (sai số = 0). Có thể kèm test chứng minh bản `unsafeCounter++` bị sai số để tự quan sát thực tế. |
| 2 | **Anti-F5 Cooldown Race Condition** | 20 threads bắn cùng 1 lúc với cùng `visitorKey = "u1"` và `pagePath = "/"` (cooldown `10s`). | Đúng `1` thread nhận `counted = true`, `19` threads nhận `counted = false`; `deduplicatedHits == 19`, `lifetimeVisits == 1`. |
| 3 | **Token Bucket Rate Limiter (`ReentrantLock`)** | 1 thread hoặc burst 30 requests liên tiếp trong `< 100ms` cùng 1 `visitorKey` với hạn mức `20 req/s`. | Đúng `20` requests được chấp nhận, `10` requests bị từ chối với `RateLimitExceededException` (`429`); `rejectedRateLimitHits == 10`. |
| 4 | **Concurrent Track + Flush (`sumThenReset`)** | 20 threads liên tục gọi `track()` (tổng 4,000 lượt) song song với 1 thread gọi `flush()` 10 lần liên tiếp. | Tổng `sum(flushedDelta)` qua tất cả batch + `pendingVisitsDelta` còn lại `== lifetimeVisits == 4_000` (không rớt bất kỳ lượt nào khi flush). |

---

## 8. Implementation Checklist

- [ ] **Step 1:** Thêm `VisitMonitorProperties` (`cooldownSeconds`, `rateLimitPerSecond`, `maxBucketIdleMinutes`) vào `analytics-service`.
- [ ] **Step 2:** Implement `VisitRateLimiter` dùng `ConcurrentHashMap` + `ReentrantLock` theo từng bucket IP/visitorKey (kèm cơ chế dọn bucket cũ tránh memory leak).
- [ ] **Step 3:** Implement `WebappVisitMetricsService` với `LongAdder`, `ConcurrentHashMap<String, LongAdder>`, atomic cooldown (`compute`), và `InMemoryVisitFlushStore` (`ReentrantReadWriteLock` hoặc `CopyOnWriteArrayList`).
- [ ] **Step 4:** Implement `VisitTrackingController` (`/visits/track`, `/visits/metrics`, `/visits/flush`, `/visits/reset`) và `GlobalExceptionHandler` (`429 Too Many Requests`).
- [ ] **Step 5:** Viết bộ JUnit 5 Concurrency Test Suite cho cả 4 kịch bản ở Mục 7 và chạy `.\mvnw.cmd -pl analytics-service test` pass 100%.
- [ ] **Step 6:** Thử nghiệm tải thực tế qua Swagger UI (`http://localhost:8089/analytics/swagger-ui`) hoặc Gateway (`http://localhost:8888/api/v1/analytics/visits/metrics`).
