# Feature: Autonomous Analytics Service (Event-Driven BI & Revenue Dashboard)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000021 |
| **Category** | Business Intelligence / CQRS Read-Model / New Service |
| **Target Services** | `analytics-service` (New), `booking-service`, `payment-service`, `transaction-service`, `showtime-service`, `api-gateway`, `frontend/admin-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium |
| **Prerequisites** | `CM-000012`, `CM-000014`, `CM-000015`, `CM-000020` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng mới **Autonomous Microservice `analytics-service`** (tách biệt hoàn toàn khỏi `core/core-app`, chạy trên cổng `:8089` với database riêng `cinemeow_analytics`) đóng vai trò **CQRS Read-Model & Business Intelligence (BI)** chuyên tổng hợp doanh thu, doanh số vé/bắp nước, tỷ lệ lấp đầy phòng chiếu và hiệu suất phim/rạp theo thời gian thực.

### 1.2 Architectural Boundary: `core/` vs `transaction-service` vs `analytics-service`
| Thành phần | Vai trò cốt lõi | Tính chất tải & Dữ liệu |
| :--- | :--- | :--- |
| **`core/` (`core-app` `:8090`)** | Master Data & Catalog (Phim, Rạp, Suất chiếu, Khuyến mãi, Review, Bài viết). | **OLTP Read-Heavy**, yêu cầu độ trễ cực thấp cho khách hàng đặt vé; không chạy query thống kê OLAP nặng. |
| **`transaction-service` (`:8088`)** | **Financial Ledger & Audit** (Sổ cái từng giao dịch, hoàn tiền, đối soát). | Độ chính xác kế toán tuyệt đối từng giao dịch chi tiết. |
| **`analytics-service` (`:8089`)** | **CQRS Read-Model & BI Metrics** (Doanh thu gộp/thuần, vé bán ra, tỷ lệ lấp đầy ghế, Top phim, biểu đồ xu hướng). | **OLAP / Pre-aggregated Counters**, lắng nghe Kafka Fan-out (`CM-000015`) để cộng dồn sẵn, phục vụ Dashboard tải `< 20ms`. |

### 1.3 Background & Current System Gap
Hiện tại trang [`DashboardPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/DashboardPage.jsx) trên `admin-frontend` đã thiết kế đầy đủ các biểu đồ & bảng giám sát vận hành nhưng **phần lớn số liệu vẫn đang hardcode**:
- Biểu đồ xu hướng doanh thu & số vé theo khung thời gian (`today`, `week`, `month`, `year` dùng `chartDataSets`).
- Biểu đồ tỷ trọng theo định dạng chiếu (`formatBreakdownData`: IMAX Laser, 2D Digital, 3D Atmos, VIP Suite).
- Bảng xếp hạng Top phim (`topMoviesFallback` kết hợp dữ liệu phim tĩnh về doanh thu/tỷ lệ lấp đầy).
- Bảng phòng chiếu đang vận hành (`liveScreeningRooms`: số ghế đã đặt / tổng số ghế).
- Các chỉ số nguồn này nằm rải rác ở nhiều service (`booking-service`, `payment-service`, `showtime-service`), không thể dùng một câu SQL `JOIN` chéo DB để tính trực tiếp mà không gây nghẽn hệ thống.

---

## 2. Goals & Success Metrics

- **Tách hoàn toàn tải OLAP khỏi OLTP:** Truy vấn biểu đồ và KPI trên Admin Portal chỉ đọc từ các bảng **Pre-aggregated Read-Model** trong `cinemeow_analytics` + Redis Cache, không chạm tới `cinemeow_core`, `cinemeow_booking` hay `cinemeow_payment`.
- **Event-Driven Incremental Aggregation:** Mỗi khi có vé xác nhận (`booking.confirmed`), hoàn tiền/hủy vé (`booking.cancelled`, `transaction.refunded`) hoặc tạo suất chiếu mới (`showtime.created`), `analytics-service` tự động cộng/trừ tăng giảm (**Idempotent**) theo múi giờ `Asia/Ho_Chi_Minh`.
- **Thay thế 100% Mock Data trên `DashboardPage.jsx`:** Cung cấp đầy đủ API cho 4 KPI `StatCard`, biểu đồ doanh thu/vé theo timeframe, phân bổ định dạng phòng chiếu, Top Movies và trạng thái lấp đầy phòng chiếu trực tiếp.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Khởi tạo module `analytics-service/` tại root [`pom.xml`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/pom.xml) (port `8089`, prefix `/analytics`, DB `cinemeow_analytics`).<br>• Thêm route `/api/v1/analytics/**` vào [`GatewayRoutesConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/api-gateway/src/main/java/com/cinemeow/api_gateway/config/GatewayRoutesConfig.java).<br>• Kafka Consumers (Consumer Group riêng `analytics-group` để fan-out song song với `notification-service` và `transaction-service`).<br>• Flyway schema `V1__create_analytics_read_models.sql` gồm 5 bảng tổng hợp & idempotency.<br>• Admin Analytics APIs: Overview KPIs (kèm % tăng trưởng so với kỳ trước), Revenue/Ticket Trend Chart, Format Breakdown, Top Movies, Live Screening Occupancy, Export báo cáo.<br>• Redis Cache (`30s - 60s` TTL) cho các truy vấn Dashboard tần suất cao.<br>• Tích hợp `analyticsApi.js` vào [`DashboardPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/DashboardPage.jsx). | • Lưu chi tiết từng dòng giao dịch ngân hàng hay xử lý hoàn tiền (thuộc `transaction-service` `CM-000020`).<br>• AI/ML dự báo doanh thu tương lai nâng cao (chỉ hỗ trợ so sánh kỳ trước và thống kê lịch sử).<br>• Công cụ BI kéo thả tự do (Metabase/Superset). |

---

## 4. Architecture & Technical Design

### 4.1 Vị trí Service trong Kiến trúc CineMeow

```text
CineMeow/
├── pom.xml                        (+ <module>analytics-service</module>)
├── api-gateway/                   (port 8888 -> route /api/v1/analytics/** -> http://localhost:8089)
├── booking-service/               (port 8085 -> produce booking.events)
├── payment-service/               (port 8086 -> produce payment.events)
├── transaction-service/           (port 8088 -> produce transaction.refunded)
├── analytics-service/             (NEW AUTONOMOUS SERVICE - port 8089, DB: cinemeow_analytics)
│   ├── pom.xml
│   └── src/main/
│       ├── resources/
│       │   ├── application.yaml
│       │   └── db/migration/V1__create_analytics_read_models.sql
│       └── java/com/cinemeow/analytics_service/
│           ├── config/            (KafkaConsumerConfig, RedisConfig, SecurityConfig)
│           ├── consumer/          (BookingAnalyticsConsumer, RefundAnalyticsConsumer, ShowtimeAnalyticsConsumer)
│           ├── controller/        (AdminAnalyticsController)
│           ├── dto/
│           ├── entity/            (HourlySalesMetric, MovieDailyMetric, FormatDailyMetric, ShowtimeOccupancySnapshot, ProcessedAnalyticsEvent)
│           ├── enums/             (AnalyticsTimeframe, RoomFormat)
│           ├── repository/
│           └── service/           (AnalyticsAggregationService, DashboardQueryService)
└── core/                          (port 8090 - showtime-service produce showtime.created/updated)
```

### 4.2 Luồng tổng hợp dữ liệu Real-Time (Kafka Fan-Out $\rightarrow$ CQRS Read-Model)

```mermaid
flowchart LR
    BS["booking-service (:8085)"] -->|"booking.confirmed / cancelled"| K["Apache Kafka Topics"]
    TS["transaction-service (:8088)"] -->|"transaction.refunded"| K
    SS["core/showtime-service (:8090)"] -->|"showtime.scheduled"| K

    K -->|"Consumer Group: analytics-group"| AC["analytics-service (:8089)"]
    AC -->|"1. Check & Insert event_id"| PE[("processed_analytics_events")]
    AC -->|"2. Atomic Upsert (+ / -)"| DB[("cinemeow_analytics\nPre-aggregated Tables")]
    Admin["Admin Portal (DashboardPage)"] -->|"GET /api/v1/analytics/..."| RC[("Redis Cache\nTTL 30s-60s")]
    RC -->|"Cache Miss"| DB
```

---

### 4.3 Database Schema (Flyway `V1__create_analytics_read_models.sql`)

#### Bảng tổng quan các bảng cần thêm (`cinemeow_analytics`)
| STT | Tên bảng | Loại bảng | Khóa chính (PK) | Natural / Unique Key | Indexes chính | Mục đích & Vai trò nghiệp vụ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `hourly_sales_metrics` | Pre-aggregated Fact | `id` (`VARCHAR(36)`) | `UNIQUE(metric_date, metric_hour, cinema_id)` | `idx_hourly_date_cinema` | Lưu doanh thu vé, doanh thu F&B, tiền hoàn, số đơn và số vé theo từng giờ & từng rạp; gộp nhanh cho biểu đồ `today`/`week`/`month`/`year` và KPI so sánh kỳ trước. |
| 2 | `movie_daily_metrics` | Pre-aggregated Fact | `id` (`VARCHAR(36)`) | `UNIQUE(metric_date, movie_id, cinema_id)` | `idx_movie_metric_date_rev` | Thống kê doanh thu, số vé bán và tổng ghế suất chiếu theo từng bộ phim mỗi ngày để xếp hạng Top Movies Leaderboard và tính tỷ lệ lấp đầy theo phim. |
| 3 | `format_daily_metrics` | Pre-aggregated Fact | `id` (`VARCHAR(36)`) | `UNIQUE(metric_date, room_format, cinema_id)` | `idx_format_metric_date` | Thống kê doanh thu và số vé theo định dạng phòng chiếu (`IMAX_LASER`, `2D_DIGITAL`, `3D_ATMOS`, `VIP_SUITE`, `SCREENX`) phục vụ PieChart cơ cấu doanh thu. |
| 4 | `showtime_occupancy_snapshots` | Live Read-Model | `showtime_id` (`VARCHAR(36)`) | `PRIMARY KEY (showtime_id)` | `idx_showtime_snap_time`, `idx_showtime_snap_cinema` | Lưu snapshot sức chứa (`total_seats`) và số ghế đã đặt (`booked_seats`) của từng suất chiếu để hiển thị tiến độ lấp đầy phòng chiếu trực tiếp trên Dashboard. |
| 5 | `processed_analytics_events` | Idempotency | `event_id` (`VARCHAR(64)`) | `PRIMARY KEY (event_id)` | `idx_analytics_processed_at` | Đảm bảo mỗi Kafka event chỉ được cộng/trừ đúng 1 lần vào các bảng tổng hợp, tránh lệch số liệu khi consumer retry. |

#### Chi tiết cấu trúc từng bảng

##### 1. Bảng `hourly_sales_metrics` (Số liệu doanh thu & vé theo giờ / rạp)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh bản ghi bucket thống kê. |
| `metric_date` | `DATE` | `NOT NULL` | Ngày thống kê theo múi giờ `Asia/Ho_Chi_Minh`. |
| `metric_hour` | `SMALLINT` | `NOT NULL` | Giờ trong ngày (`0` đến `23`), dùng để vẽ biểu đồ theo khung giờ (`today`) hoặc `SUM` thành ngày/tuần/tháng/quý. |
| `cinema_id` | `VARCHAR(36)` | `NOT NULL` | ID rạp chiếu (hỗ trợ lọc theo từng cụm rạp trên `DashboardPage`). |
| `cinema_name` | `VARCHAR(200)` | `NULL` | Snapshot tên rạp để hiển thị báo cáo nhanh. |
| `ticket_revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng doanh thu tiền vé trong bucket giờ/rạp. |
| `fnb_revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng doanh thu bắp nước / combo F&B. |
| `refund_amount` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng số tiền bị hoàn / hủy phát sinh trong bucket. |
| `net_revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Doanh thu thuần (`ticket_revenue + fnb_revenue - refund_amount`). |
| `tickets_sold` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số lượng vé (ghế) thực bán (tăng khi confirm, giảm khi cancel/refund). |
| `orders_count` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Tổng số đơn đặt vé thành công. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật số liệu gần nhất. |

##### 2. Bảng `movie_daily_metrics` (Hiệu suất doanh thu & vé theo phim)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh bản ghi thống kê phim theo ngày/rạp. |
| `metric_date` | `DATE` | `NOT NULL` | Ngày thống kê. |
| `movie_id` | `VARCHAR(36)` | `NOT NULL` | ID bộ phim (từ `movie-service`). |
| `movie_title` | `VARCHAR(255)` | `NOT NULL` | Snapshot tên phim. |
| `genres` | `VARCHAR(255)` | `NULL` | Snapshot thể loại phim hiển thị dưới tên phim trên Top Movies. |
| `poster_url` | `VARCHAR(500)` | `NULL` | Snapshot poster phim. |
| `cinema_id` | `VARCHAR(36)` | `NOT NULL` | ID rạp chiếu (phục vụ lọc Top phim theo cụm rạp). |
| `revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Tổng doanh thu thuần của phim trong ngày/rạp. |
| `tickets_sold` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số vé đã bán của phim. |
| `total_seats_offered` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Tổng số ghế mở bán của các suất chiếu phim đó (để tính `occupancy = tickets_sold / total_seats_offered * 100`). |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. |

##### 3. Bảng `format_daily_metrics` (Phân bổ doanh thu theo định dạng chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh bản ghi thống kê định dạng. |
| `metric_date` | `DATE` | `NOT NULL` | Ngày thống kê. |
| `room_format` | `VARCHAR(50)` | `NOT NULL` | Định dạng phòng chiếu (`IMAX_LASER`, `2D_DIGITAL`, `3D_ATMOS`, `VIP_SUITE`, `SCREENX`). |
| `cinema_id` | `VARCHAR(36)` | `NOT NULL` | ID rạp chiếu. |
| `revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Doanh thu theo định dạng phòng chiếu. |
| `tickets_sold` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số vé bán ra theo định dạng. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. |

##### 4. Bảng `showtime_occupancy_snapshots` (Giám sát lấp đầy suất chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `showtime_id` | `VARCHAR(36)` | `PRIMARY KEY` | ID suất chiếu (từ `showtime-service`). |
| `cinema_id` | `VARCHAR(36)` | `NOT NULL` | ID rạp chiếu. |
| `cinema_name` | `VARCHAR(200)` | `NULL` | Tên rạp chiếu. |
| `room_name` | `VARCHAR(150)` | `NOT NULL` | Tên phòng chiếu (VD: *"Phòng IMAX Laser (P.01)"*). |
| `room_format` | `VARCHAR(50)` | `NOT NULL` | Định dạng phòng (`IMAX Laser 3D`, `ScreenX 270°`, `2D Digital`, ...). |
| `movie_id` | `VARCHAR(36)` | `NOT NULL` | ID phim đang/sắp chiếu. |
| `movie_title` | `VARCHAR(255)` | `NOT NULL` | Tên phim. |
| `start_time` | `TIMESTAMP` | `NOT NULL` | Giờ bắt đầu suất chiếu. |
| `end_time` | `TIMESTAMP` | `NOT NULL` | Giờ kết thúc suất chiếu (dùng để phân loại *Đang chiếu* / *Sắp chiếu* / *Đã chiếu*). |
| `total_seats` | `INTEGER` | `NOT NULL` | Tổng số ghế hoạt động của phòng chiếu. |
| `booked_seats` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Số ghế đã bán (cộng khi confirm, trừ khi cancel/refund). |
| `revenue` | `NUMERIC(18,2)` | `NOT NULL`, `DEFAULT 0` | Doanh thu của suất chiếu đó. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. |

##### 5. Bảng `processed_analytics_events` (Chống cộng/trừ trùng Kafka Event)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `event_id` | `VARCHAR(64)` | `PRIMARY KEY` | UUID duy nhất của Kafka event (Idempotency Key). |
| `topic` | `VARCHAR(100)` | `NOT NULL` | Tên topic Kafka nguồn (`booking.confirmed`, `transaction.refunded`, `showtime.scheduled`). |
| `event_type` | `VARCHAR(80)` | `NOT NULL` | Loại sự kiện nghiệp vụ. |
| `processed_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm sự kiện đã được áp dụng vào các bảng read-model. |

#### DDL Script (`V1__create_analytics_read_models.sql`)
```sql
CREATE TABLE IF NOT EXISTS hourly_sales_metrics (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    metric_date DATE NOT NULL,
    metric_hour SMALLINT NOT NULL CHECK (metric_hour >= 0 AND metric_hour <= 23),
    cinema_id VARCHAR(36) NOT NULL,
    cinema_name VARCHAR(200),
    ticket_revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    fnb_revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    refund_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    net_revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    tickets_sold INTEGER NOT NULL DEFAULT 0,
    orders_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (metric_date, metric_hour, cinema_id)
);

CREATE INDEX IF NOT EXISTS idx_hourly_date_cinema ON hourly_sales_metrics (metric_date, cinema_id);

CREATE TABLE IF NOT EXISTS movie_daily_metrics (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    metric_date DATE NOT NULL,
    movie_id VARCHAR(36) NOT NULL,
    movie_title VARCHAR(255) NOT NULL,
    genres VARCHAR(255),
    poster_url VARCHAR(500),
    cinema_id VARCHAR(36) NOT NULL,
    revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    tickets_sold INTEGER NOT NULL DEFAULT 0,
    total_seats_offered INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (metric_date, movie_id, cinema_id)
);

CREATE INDEX IF NOT EXISTS idx_movie_metric_date_rev ON movie_daily_metrics (metric_date, revenue DESC);

CREATE TABLE IF NOT EXISTS format_daily_metrics (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    metric_date DATE NOT NULL,
    room_format VARCHAR(50) NOT NULL,
    cinema_id VARCHAR(36) NOT NULL,
    revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    tickets_sold INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (metric_date, room_format, cinema_id)
);

CREATE INDEX IF NOT EXISTS idx_format_metric_date ON format_daily_metrics (metric_date, cinema_id);

CREATE TABLE IF NOT EXISTS showtime_occupancy_snapshots (
    showtime_id VARCHAR(36) PRIMARY KEY,
    cinema_id VARCHAR(36) NOT NULL,
    cinema_name VARCHAR(200),
    room_name VARCHAR(150) NOT NULL,
    room_format VARCHAR(50) NOT NULL,
    movie_id VARCHAR(36) NOT NULL,
    movie_title VARCHAR(255) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    total_seats INTEGER NOT NULL,
    booked_seats INTEGER NOT NULL DEFAULT 0,
    revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_showtime_snap_time ON showtime_occupancy_snapshots (start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_showtime_snap_cinema ON showtime_occupancy_snapshots (cinema_id, start_time);

CREATE TABLE IF NOT EXISTS processed_analytics_events (
    event_id VARCHAR(64) PRIMARY KEY,
    topic VARCHAR(100) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_processed_at ON processed_analytics_events (processed_at);
```

### 4.4 API Contracts (`/api/v1/analytics`)

Tất cả endpoint phục vụ Admin Portal (`ROLE_ADMIN` / `ROLE_MANAGER`) và hỗ trợ các tham số lọc chung `timeframe` (`TODAY`, `WEEK`, `MONTH`, `YEAR`, hoặc `fromDate`/`toDate`) và `cinemaId` (`ALL` hoặc ID cụm rạp):

| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/overview` | Admin | Trả 4 chỉ số KPI tổng quan (`netRevenue`, `ticketsSold`, `occupancyRate`, `activeShowtimes`) kèm % tăng trưởng so với kỳ trước cho `StatCard`. |
| `GET` | `/admin/revenue-trend` | Admin | Trả chuỗi dữ liệu biểu đồ (`label`, `ticketRevenue`, `fnbRevenue`, `netRevenue`, `tickets`) theo giờ / thứ trong tuần / tuần trong tháng / quý trong năm. |
| `GET` | `/admin/format-breakdown` | Admin | Trả tỷ trọng % và doanh thu theo định dạng phòng chiếu (`IMAX Laser`, `2D Digital`, `3D Atmos`, `VIP Suite`, ...) cho PieChart. |
| `GET` | `/admin/top-movies` | Admin | Top N phim có doanh thu cao nhất kèm `ticketsSold`, `occupancyRate`, `posterUrl`, `genres`. |
| `GET` | `/admin/live-showtimes` | Admin | Danh sách phòng/suất chiếu đang chiếu hoặc sắp chiếu kèm `bookedSeats / totalSeats` theo thời gian thực. |
| `GET` | `/admin/export` | Admin | Xuất báo cáo tổng hợp doanh thu & hiệu suất theo ngày/phim/rạp ra file CSV/Excel. |

---

## 5. Implementation Roadmap

### Phase 1: Khởi tạo Autonomous Service & Routing
- [ ] Tạo module `analytics-service/` tại root và khai báo `<module>analytics-service</module>` trong [`pom.xml`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/pom.xml).
- [ ] Cấu hình `application.yaml` (port `8089`, context-path `/analytics`, datasource `cinemeow_analytics`) và Flyway `V1__create_analytics_read_models.sql`.
- [ ] Bổ sung route `analytics-service` (`/api/v1/analytics/**`) vào [`GatewayRoutesConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/api-gateway/src/main/java/com/cinemeow/api_gateway/config/GatewayRoutesConfig.java).

### Phase 2: Kafka Event Enrichments & Idempotent Aggregation
- [ ] Đảm bảo `BookingConfirmedEvent` / `BookingCancelledEvent` (`CM-000012`) và `ShowtimeScheduledEvent` mang đủ metadata (`cinemaId`, `cinemaName`, `movieId`, `movieTitle`, `roomFormat`, `ticketAmount`, `fnbAmount`, `seatCount`, `totalSeats`) để `analytics-service` **không phải gọi REST ngược về `core/` khi đang consume**.
- [ ] Xây dựng `AnalyticsAggregationService` dùng PostgreSQL `INSERT ... ON CONFLICT DO UPDATE` nguyên tử kết hợp kiểm tra `processed_analytics_events`.
- [ ] Implement `BookingAnalyticsConsumer`, `RefundAnalyticsConsumer`, `ShowtimeAnalyticsConsumer` với Consumer Group `analytics-group`.

### Phase 3: Dashboard Query APIs & Redis Caching
- [ ] Implement `DashboardQueryService` và `AdminAnalyticsController` hỗ trợ tính toán so sánh tăng trưởng với kỳ trước (`previousPeriodDeltaPercent`).
- [ ] Tích hợp Redis Cache (`@Cacheable` TTL `30s - 60s` theo khóa `cinemaId:timeframe`) và Unit/Integration Tests cho luồng cộng/trừ khi confirm + refund + idempotent replay.

### Phase 4: Admin Frontend Integration
- [ ] Tạo RTK Query `analyticsApi.js` và thay thế toàn bộ mock data (`chartDataSets`, `formatBreakdownData`, `topMoviesFallback`, `liveScreeningRooms`, `stats`) trong [`DashboardPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/DashboardPage.jsx).

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Cộng dồn sai hoặc nhân đôi doanh thu khi Kafka retry message | High | Dùng bảng `processed_analytics_events` (`event_id` PK) trong cùng DB transaction với câu lệnh `INSERT ... ON CONFLICT DO UPDATE` cộng dồn số liệu. |
| Lệch ngày thống kê quanh mốc 00:00 do khác biệt UTC và giờ Việt Nam | Medium | Chuẩn hóa chuyển đổi toàn bộ timestamp sự kiện về `ZoneId.of("Asia/Ho_Chi_Minh")` trước khi tách `metric_date` và `metric_hour`. |
| Xung đột ghi (Row Lock Contention) khi nhiều partition cập nhật cùng bucket `(metric_date, metric_hour, cinema_id)` | Medium | Đặt **Kafka Partition Key = `cinemaId`** hoặc dùng câu lệnh atomic upsert gọn nhẹ không giữ transaction mở lâu. |
| Dữ liệu lịch sử cũ trước khi `analytics-service` ra đời bị trống | Low | Viết một script/command **Backfill / Replay** một lần từ `booking-service` / `transaction-service` (hoặc replay Kafka topic từ offset `0` theo `CM-000015`). |

---

## 7. Definition of Done (DoD)

- [ ] `analytics-service` build sạch trong root `mvn clean compile`, chạy độc lập trên cổng `8089` và truy cập qua `api-gateway` (`/api/v1/analytics/**`).
- [ ] Flyway `V1__create_analytics_read_models.sql` tạo sạch 5 bảng trên `cinemeow_analytics`.
- [ ] Khi có giao dịch đặt vé thành công hoặc hoàn tiền, số liệu doanh thu thuần, vé bán, tỷ lệ lấp đầy phòng chiếu và Top phim cập nhật tự động (idempotent khi replay event).
- [ ] [`DashboardPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/DashboardPage.jsx) hiển thị dữ liệu thật 100% cho toàn bộ `StatCard`, biểu đồ xu hướng, PieChart định dạng, Top Movies và Live Screening Rooms.
- [ ] Unit tests & Integration tests cho atomic upsert, timezone bucketing, và idempotent consumer pass 100%.
- [ ] Cập nhật trạng thái `CM-000021` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
