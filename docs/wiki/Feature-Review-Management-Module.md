# Feature: Module Quản Lý Đánh Giá & Bình Luận Phim (Review Service Module)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000018 |
| **Category** | Core Business Domain / Content & Moderation / New Module |
| **Target Services** | `core/review-service` (New), `core/core-app`, `api-gateway`, `booking-service`, `frontend/client-frontend`, `frontend/admin-frontend` |
| **Status** | 🟡 In Progress (Implemented & Unit Tested; Pending Live E2E Runtime) |
| **Priority** | P1 - High |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng mới sub-module **`core/review-service`** trong khối `core` (theo chuẩn kiến trúc Multi-Module Maven của `CM-000001`) để quản lý toàn bộ vòng đời đánh giá phim (**Movie Reviews & Ratings**) từ phía khách hàng và công cụ kiểm duyệt/quản trị (**Review Moderation & Analytics**) cho Admin.

### 1.2 Background & Current System Gap
Hiện tại trên giao diện `frontend/client-frontend`, các màn hình đánh giá đã được xây dựng hoàn chỉnh về mặt UI/UX:
- [`ReviewPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/pages/ReviewPage.jsx): Trang cộng đồng đánh giá, lọc theo danh mục, tìm kiếm, bảng xếp hạng Hall of Fame.
- [`MovieReviewPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/pages/MovieReviewPage.jsx) & [`ReviewList.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/components/MovieDetail/ReviewList.jsx): Hiển thị danh sách đánh giá theo từng phim, chấm điểm thang `1–10`, gắn preset tags (`Đáng tiền vé`, `Kỹ xảo mãn nhãn`, ...), nút thích (Like), badge **Đã mua vé (`verifiedTicket`)**.
- [`WriteReviewModal.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/components/Review/WriteReviewModal.jsx): Modal viết review kèm thông báo *"Bài viết của bạn đang được kiểm duyệt và sẽ xuất hiện sớm trên CineMeow"*.

Tuy nhiên, toàn bộ dữ liệu trên đều đang dùng **mock data tĩnh (`reviewData.js`)** và chưa có Backend module, Database schema, API Gateway route hay màn hình quản lý Review cho Admin.

---

## 2. Goals & Success Metrics

- **Về kiến trúc module:**
  - Tích hợp `core/review-service` vào `core/pom.xml` và `core/core-app/pom.xml`, chạy chung trong tiến trình `core-app` (`:8090`) với prefix `/review/**` và route qua `api-gateway` (`/api/v1/review/**`).
- **Về nghiệp vụ & chất lượng dữ liệu:**
  - **1 User – 1 Review per Movie:** Mỗi người dùng chỉ được tạo 1 bài đánh giá cho mỗi bộ phim (có thể chỉnh sửa bài viết của chính mình), ngăn chặn spam điểm ảo.
  - **Verified Ticket Badge (`verifiedTicket`):** Tự động đối chiếu với `booking-service` để gắn nhãn *"Đã xem tại rạp"* nếu người dùng thực sự đã mua vé (`PAID` / `COMPLETED`) cho bộ phim đó.
  - **Quy trình kiểm duyệt (Moderation Workflow):** Hỗ trợ trạng thái `PENDING` $\rightarrow$ `APPROVED` / `REJECTED` / `HIDDEN` (hoặc auto-approve kết hợp bộ lọc từ khóa nhạy cảm).
  - **Hiệu năng truy vấn điểm trung bình:** Cache hoặc lưu tổng hợp thống kê rating (`averageScore`, `totalReviews`) để truy vấn danh sách phim và chi tiết phim đạt độ trễ $< 20\text{ ms}$ (Redis Cache + Evict khi có review mới được duyệt).

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tạo Maven module mới `core/review-service` (`entity`, `enums`, `dto`, `mapper`, `repository`, `service`, `controller`).<br>• Flyway migration `V6__create_reviews_table.sql` (bảng `reviews`, `review_tags`, `review_likes`, `movie_rating_summaries`).<br>• Định tuyến qua `CoreWebMvcConfig` (`/review`) và `GatewayRoutesConfig` (`/api/v1/review/**`).<br>• Client APIs: Tạo/Sửa/Xóa review của bản thân, xem danh sách review đã duyệt theo phim (phân trang, lọc theo sao/verified), Like/Unlike review, thống kê tổng quan điểm phim.<br>• Admin APIs: Tìm kiếm/lọc toàn bộ review, Duyệt (`APPROVE`), Từ chối (`REJECT`), Ẩn (`HIDE`), Xóa, và xem thống kê báo cáo vi phạm.<br>• Tích hợp `reviewService.js` vào `client-frontend` và tạo trang Quản lý Review trong `admin-frontend`. | • Hệ thống AI/NLP tự động phát hiện toxic comment phức tạp (chỉ dùng keyword filter cơ bản ở Phase 1).<br>• Bình luận lồng nhau nhiều cấp (Nested replies / Comment threads trên mỗi review — Phase sau).<br>• Tặng điểm thưởng Loyalty tự động khi viết review. |

---

## 4. Architecture & Technical Design

### 4.1 Vị trí Module trong Kiến trúc CineMeow

```text
CineMeow/
├── api-gateway/           (--> route /api/v1/review/** -> http://localhost:8090)
├── booking-service/       (--> Internal API/check user đã mua vé xem phim hay chưa)
└── core/
    ├── pom.xml            (+ <module>review-service</module>)
    ├── common/            (+ ErrorCode: REVIEW_NOT_EXISTED, REVIEW_ALREADY_EXISTS, ...)
    ├── core-app/          (+ dependency review-service, CoreWebMvcConfig prefix "/review", Flyway V6)
    ├── movie-service/
    ├── cinema-service/
    ├── profile-service/
    ├── promotion-service/
    ├── showtime-service/
    └── review-service/    (NEW MODULE)
        ├── pom.xml
        └── src/main/java/com/cinemeow/review_service/
            ├── config/
            ├── controller/
            │   ├── ReviewController.java          (/reviews/** - Client & Public)
            │   └── AdminReviewController.java     (/admin/reviews/** - Admin Moderation)
            ├── dto/
            │   ├── request/
            │   └── response/
            ├── entity/
            │   ├── Review.java
            │   ├── ReviewLike.java
            │   └── MovieRatingSummary.java
            ├── enums/
            │   └── ReviewStatus.java              (PENDING, APPROVED, REJECTED, HIDDEN)
            ├── mapper/
            ├── repository/
            └── service/
```

### 4.2 Database Schema (Flyway `V6__create_reviews_table.sql`)

```sql
-- 1. Bảng lưu chi tiết đánh giá phim
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    movie_id VARCHAR(36) NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL,
    reviewer_name VARCHAR(150) NOT NULL,
    reviewer_avatar VARCHAR(500),
    rating NUMERIC(3, 1) NOT NULL CHECK (rating >= 1.0 AND rating <= 10.0),
    title VARCHAR(255),
    content TEXT NOT NULL,
    verified_ticket BOOLEAN NOT NULL DEFAULT FALSE,
    likes_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING | APPROVED | REJECTED | HIDDEN
    moderation_note VARCHAR(500),
    moderated_by VARCHAR(36),
    moderated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reviews_user_movie UNIQUE (user_id, movie_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_movie_status ON reviews (movie_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews (status, created_at DESC);

-- 2. Bảng tags cảm nhận của bài đánh giá (VD: "Đáng tiền vé", "Kỹ xảo mãn nhãn")
CREATE TABLE IF NOT EXISTS review_tags (
    review_id VARCHAR(36) NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    PRIMARY KEY (review_id, tag)
);

-- 3. Bảng theo dõi lượt thích (1 User chỉ like 1 Review tối đa 1 lần)
CREATE TABLE IF NOT EXISTS review_likes (
    review_id VARCHAR(36) NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (review_id, user_id)
);

-- 4. Bảng tổng hợp điểm đánh giá theo phim (tối ưu read-heavy)
CREATE TABLE IF NOT EXISTS movie_rating_summaries (
    movie_id VARCHAR(36) PRIMARY KEY REFERENCES movies(id) ON DELETE CASCADE,
    average_rating NUMERIC(3, 1) NOT NULL DEFAULT 0.0,
    total_reviews INTEGER NOT NULL DEFAULT 0,
    verified_reviews_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 4.3 Review Moderation State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : User gửi review mới
    PENDING --> APPROVED : Admin duyệt (hoặc Auto-approve nếu hợp lệ & không từ cấm)
    PENDING --> REJECTED : Admin từ chối (spam / ngôn từ không phù hợp)
    APPROVED --> HIDDEN : Admin ẩn bài viết sau báo cáo vi phạm
    HIDDEN --> APPROVED : Admin khôi phục hiển thị
    APPROVED --> PENDING : User chỉnh sửa nội dung (cần duyệt lại)
```

### 4.4 API Contracts

#### A. Client & Public APIs (`/api/v1/review/reviews`)
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/reviews/movies/{movieId}` | Public | Lấy danh sách review `APPROVED` của phim (phân trang, sort `newest`/`highest`/`most_liked`, filter `verifiedOnly`, `minRating`). |
| `GET` | `/reviews/movies/{movieId}/summary` | Public | Lấy điểm trung bình (`averageRating`), tổng số lượt đánh giá và phân bổ điểm (`1..10`). |
| `GET` | `/reviews/highlights` | Public | Lấy danh sách phim nổi bật / được đánh giá cao phục vụ `ReviewPage.jsx`. |
| `POST` | `/reviews` | User | Tạo bài đánh giá mới cho một bộ phim (kiểm tra `uq_reviews_user_movie` & check vé `verifiedTicket`). |
| `PUT` | `/reviews/{reviewId}` | Owner | Chỉnh sửa nội dung/điểm đánh giá của chính mình. |
| `DELETE` | `/reviews/{reviewId}` | Owner | Xóa bài đánh giá của chính mình (tính lại summary nếu đang `APPROVED`). |
| `POST` | `/reviews/{reviewId}/like` | User | Toggle Like / Unlike bài đánh giá (atomic update `likes_count`). |

#### Example Request: `POST /api/v1/review/reviews`
```json
{
  "movieId": "mov-uuid-001",
  "rating": 9.5,
  "title": "Hình ảnh và âm thanh IMAX quá xuất sắc",
  "content": "Trải nghiệm cực kỳ mãn nhãn, phần âm thanh sống động...",
  "tags": ["Đáng tiền vé", "Kỹ xảo mãn nhãn"]
}
```

#### B. Admin Management APIs (`/api/v1/review/admin/reviews`)
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/reviews` | Admin | Danh sách tất cả reviews kèm filter (`status`, `movieId`, `verifiedTicket`, `keyword`, `minRating`, `maxRating`). |
| `PATCH` | `/admin/reviews/{reviewId}/moderate` | Admin | Duyệt / Từ chối / Ẩn review kèm `moderationNote`; tự động tính lại `movie_rating_summaries` & xóa cache. |
| `DELETE` | `/admin/reviews/{reviewId}` | Admin | Xóa vĩnh viễn review vi phạm nghiêm trọng. |
| `GET` | `/admin/reviews/stats` | Admin | Thống kê nhanh: tổng số review chờ duyệt (`PENDING`), tỷ lệ verified, top phim bị report/nhiều đánh giá. |

### 4.5 Key Technical Decisions
1. **Tách `core/review-service` khỏi `core/movie-service`:** Giữ `movie-service` gọn nhẹ tập trung vào danh mục phim & thể loại; `review-service` quản lý bình luận, tương tác (like), kiểm duyệt và bảng tổng hợp điểm riêng, đúng nguyên tắc Single Responsibility & Modular Monolith (`CM-000001`).
2. **Xác thực `verifiedTicket` liên service (`booking-service`):**
   - `booking-service` cung cấp endpoint nội bộ (ví dụ `GET /bookings/internal/has-watched?userId=...&movieId=...` hoặc qua `showtime_id` thuộc `movieId`) để `review-service` xác minh khi tạo review.
   - Nếu `booking-service` tạm thời không phản hồi, degrade an toàn về `verifiedTicket = false` (không chặn user viết review).
3. **Đồng bộ `MovieRatingSummary` & Redis Cache:**
   - Chỉ các review ở trạng thái `APPROVED` mới được cộng vào `average_rating` và `total_reviews`.
   - Mọi thay đổi trạng thái (`PENDING -> APPROVED`, `APPROVED -> HIDDEN/DELETED`) đều tính lại summary trong cùng transaction DB và `@CacheEvict(value = "movie_rating_summary", key = "#movieId")`.

---

## 5. Implementation Roadmap

### Phase 1: Maven Module & Database Schema
- [x] Tạo module `core/review-service` (`pom.xml`, package `com.cinemeow.review_service`) và đăng ký vào `core/pom.xml`, `core/core-app/pom.xml`.
- [x] Bổ sung path prefix `/review` vào `CoreWebMvcConfig.java` và route `/api/v1/review/**` vào `GatewayRoutesConfig.java`.
- [x] Viết Flyway migration `V6__create_reviews_table.sql` trong `core/core-app`.
- [x] Bổ sung các mã lỗi review (`REVIEW_NOT_EXISTED`, `REVIEW_ALREADY_EXISTS`, `REVIEW_UNAUTHORIZED`, `REVIEW_INVALID_STATUS`) vào `core/common/ErrorCode.java`.

### Phase 2: Backend Core Logic & Moderation
- [x] Xây dựng Entities (`Review`, `ReviewLike`, `MovieRatingSummary`), Repositories (kèm `JpaSpecificationExecutor` cho Admin search/filter), MapStruct Mappers.
- [x] Implement `ReviewServiceImpl` (CRUD, Toggle Like, Tính lại `MovieRatingSummary`, `ProfanityFilter`, Redis Cache).
- [x] Tích hợp kiểm tra `verifiedTicket` từ `booking-service` (`GET /bookings/internal/has-watched` qua `RestClient` với timeout 1.5s & fallback an toàn).
- [x] Xây dựng `ReviewController` và `AdminReviewController` kèm validation & Swagger annotations.

### Phase 3: Unit & Integration Testing
- [x] Viết Unit Tests (`ReviewServiceImplTest`) cho: chặn duplicate review, tính toán chính xác `averageRating` khi duyệt/ẩn/xóa, kiểm duyệt trạng thái, toggle like idempotent, kiểm tra từ khóa nhạy cảm.

### Phase 4: Frontend Integration (`client-frontend` & `admin-frontend`)
- [x] Tạo `frontend/client-frontend/src/services/reviewService.js` (RTK Query) và tích hợp API vào `ReviewPage.jsx`, `MovieReviewPage.jsx`, `ReviewList.jsx`, `ReviewItem.jsx`, `ReviewCard.jsx`, `ReviewHeroSpotlight.jsx`, `WriteReviewModal.jsx`.
- [x] Tạo `frontend/admin-frontend/src/services/reviewService.js` và màn hình `ReviewManagementPage.jsx` (KPI `StatCard`, bộ lọc trạng thái/verified, nút Duyệt / Từ chối / Ẩn / Khôi phục / Xóa, modal chi tiết & ghi chú kiểm duyệt).
- [x] Cập nhật danh sách API Review & Moderation vào `docs/CineMeow_API_Collection.json`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Spam review rác hoặc ngôn từ độc hại hiển thị ngay lên trang phim | High | Mặc định review mới vào trạng thái `PENDING` (chờ Admin duyệt) hoặc lọc keyword cấm trước khi cho hiển thị; giới hạn mỗi user chỉ viết 1 review/phim (`uq_reviews_user_movie`). |
| Sai lệch `likes_count` hoặc `average_rating` khi nhiều request Like/Duyệt đồng thời | Medium | Dùng bảng `review_likes` với khóa chính `(review_id, user_id)` chống like trùng và câu lệnh SQL atomic `UPDATE` / recalculate trực tiếp từ các review `APPROVED`. |
| Phải gọi chéo sang `booking-service` để check `verifiedTicket` làm chậm API `POST /reviews` | Low | Thiết lập timeout ngắn (1–2s) với fallback an toàn `verifiedTicket = false` nếu `booking-service` không khả dụng. |

---

## 7. Definition of Done (DoD)

- [ ] Module `core/review-service` build và chạy chung thành công trong `core-app` (`:8090`), truy cập được qua `api-gateway` (`/api/v1/review/**`).
- [ ] Migration `V6__create_reviews_table.sql` thực thi sạch trên `cinemeow_core`.
- [ ] Client tạo, sửa, xóa, like review và xem điểm trung bình chính xác; mỗi user chỉ viết được tối đa 1 review cho 1 phim.
- [ ] Admin tìm kiếm, lọc và thực hiện Duyệt / Từ chối / Ẩn review trên Admin Portal; điểm trung bình phim cập nhật tức thì theo trạng thái `APPROVED`.
- [ ] Unit tests cho `ReviewServiceImpl` đạt coverage $\ge 80\%$.
- [ ] Cập nhật trạng thái `CM-000018` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
