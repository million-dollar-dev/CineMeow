# Feature: Module Quản Lý Nội Dung & Tạp Chí Điện Ảnh (Content / Article Service Module)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000019 |
| **Category** | Core Business Domain / Editorial CMS / New Module |
| **Target Services** | `core/content-service` (New), `core/core-app`, `api-gateway`, `frontend/client-frontend`, `frontend/admin-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng mới sub-module **`core/content-service`** trong khối `core` (theo chuẩn kiến trúc Multi-Module Maven của `CM-000001`) để quản lý toàn bộ hệ thống bài báo, chuyên mục tạp chí điện ảnh, đánh giá chuyên gia, bảng xếp hạng *"Top phim cháy vé trong tháng"*, tin tức Hollywood và đăng ký nhận bản tin (Newsletter) của CineMeow.

### 1.2 Background & Current System Gap
Hiện tại trên `frontend/client-frontend`, toàn bộ giao diện đọc báo & tạp chí điện ảnh đã được thiết kế hoàn chỉnh:
- [`AllBlogPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/pages/AllBlogPage.jsx) & [`MovieBlogSection.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/components/MovieBlogSection.jsx): Hiển thị bài viết tiêu điểm (`isFeatured`), bài xu hướng (`isTrending`), lọc theo chuyên mục (`cinema`, `movie`, `synthetic`, `netflix`), tìm kiếm và form đăng ký Newsletter.
- [`BlogDetailPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/pages/BlogDetailPage.jsx): Hiển thị bài viết chi tiết kèm mục lục tự động (`tableOfContents`), thông tin tác giả (`author`), thời gian đọc (`readTime`), lượt xem (`views`), thẻ chủ đề (`tag`, `badgeColor`), chia sẻ liên kết và bài viết liên quan.

Tuy nhiên, toàn bộ nội dung hiện đang dùng **dữ liệu tĩnh cứng trong [`blogData.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/client-frontend/src/data/blogData.js)**:
1. Biên tập viên / Admin không thể viết bài mới, cập nhật tin Hollywood hay danh sách Top 10 phim bán chạy hàng tháng mà không sửa code Frontend.
2. Không lưu được lượt xem thực tế (`viewsCount`), không hỗ trợ lên lịch xuất bản bài viết (`SCHEDULED`), và chưa gắn được liên kết trực tiếp tới các phim trong `movie-service` để chuyển đổi người đọc thành người đặt vé (Conversion).

---

## 2. Goals & Success Metrics

- **Về kiến trúc module:**
  - Tích hợp `core/content-service` vào `core/pom.xml` và `core/core-app/pom.xml`, chạy chung trong tiến trình `core-app` (`:8090`) với prefix `/content/**` và route qua `api-gateway` (`/api/v1/content/**`).
- **Về tính năng CMS & SEO:**
  - Hỗ trợ **SEO Slug** duy nhất (VD: `/blogs/cinema/top-10-bom-tan-chieu-rap-2026`).
  - Hỗ trợ vòng đời xuất bản bài viết (**Editorial Workflow:** `DRAFT` $\rightarrow$ `SCHEDULED` $\rightarrow$ `PUBLISHED` $\rightarrow$ `ARCHIVED`).
  - Hỗ trợ gắn kết **Related Movies** (`article_movies`): Chèn trực tiếp thẻ phim đang chiếu (kèm nút *"Đặt vé ngay"*) vào các bài viết *"Top 10 phim cháy vé"* hoặc *"Đánh giá chuyên gia"*.
  - Tự động tính `readTimeMinutes` và bóc tách `tableOfContents` từ nội dung bài viết.
- **Về hiệu năng & Concurrency:**
  - Đếm lượt xem (`viewsCount`) bằng **Redis Atomic Counter (`INCR`)** và đồng bộ định kỳ xuống PostgreSQL (Batch Flush mỗi 5 phút) để tránh ghi DB liên tục khi bài hot có hàng nghìn lượt đọc đồng thời.
  - Cache danh sách bài viết nổi bật / trending trên Redis.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tạo Maven module mới `core/content-service` (`entity`, `enums`, `dto`, `mapper`, `repository`, `service`, `controller`).<br>• Flyway migration `V7__create_content_articles_table.sql` (bảng `article_categories`, `articles`, `article_movies`, `newsletter_subscribers`).<br>• Định tuyến qua `CoreWebMvcConfig` (`/content`) và `GatewayRoutesConfig` (`/api/v1/content/**`).<br>• Client APIs: Danh sách bài viết theo chuyên mục, bài nổi bật (`featured`), bài xu hướng (`trending`), tìm kiếm, chi tiết bài theo `slug` hoặc `id`, tăng lượt xem, đăng ký Newsletter.<br>• Admin CMS APIs: CRUD chuyên mục & bài viết, xuất bản/lưu trữ/hẹn giờ đăng bài, gắn cờ `isFeatured`/`isTrending`, liên kết phim vào bài viết.<br>• Tích hợp `contentService.js` vào `client-frontend` và xây dựng trang CMS Quản lý Bài viết (`ArticleManagementPage`) trên `admin-frontend`. | • Hệ thống upload ảnh lên AWS S3 / Cloudinary (sử dụng URL ảnh hoặc tái sử dụng service upload chung nếu bổ sung sau).<br>• Rich-text WYSIWYG nâng cao với chỉnh sửa cộng tác thời gian thực (dùng Markdown / HTML editor tiêu chuẩn).<br>• Hệ thống bình luận trực tiếp dưới bài báo (Phase sau). |

---

## 4. Architecture & Technical Design

### 4.1 Vị trí Module trong Kiến trúc CineMeow

```text
CineMeow/
├── api-gateway/           (--> route /api/v1/content/** -> http://localhost:8090)
└── core/
    ├── pom.xml            (+ <module>content-service</module>)
    ├── common/            (+ ErrorCode: ARTICLE_NOT_EXISTED, ARTICLE_SLUG_EXISTED, CATEGORY_NOT_EXISTED)
    ├── core-app/          (+ dependency content-service, CoreWebMvcConfig prefix "/content", Flyway V7)
    ├── movie-service/     (tham chiếu FK movies.id cho bài viết liên kết phim)
    └── content-service/   (NEW MODULE)
        ├── pom.xml
        └── src/main/java/com/cinemeow/content_service/
            ├── controller/
            │   ├── ArticleController.java           (/articles/**, /categories/**, /newsletter/**)
            │   └── AdminArticleController.java      (/admin/articles/**, /admin/categories/**)
            ├── dto/
            ├── entity/
            │   ├── ArticleCategory.java
            │   ├── Article.java
            │   └── NewsletterSubscriber.java
            ├── enums/
            │   ├── ArticleStatus.java               (DRAFT, SCHEDULED, PUBLISHED, ARCHIVED)
            │   └── ArticleType.java                 (EXPERT_REVIEW, TOP_CHART, HOLLYWOOD_NEWS, CINEMA_TECH, GUIDE)
            ├── mapper/
            ├── repository/
            ├── scheduler/
            │   ├── ArticlePublishScheduler.java     (Tự động publish bài SCHEDULED khi tới giờ)
            │   └── ArticleViewSyncScheduler.java    (Flush lượt xem từ Redis về PostgreSQL)
            └── service/
```

### 4.2 Database Schema (Flyway `V7__create_content_articles_table.sql`)

#### Bảng tổng quan các bảng cần thêm
| STT | Tên bảng | Loại bảng | Khóa chính (PK) | Khóa ngoại (FK) & Liên kết | Indexes chính | Mục đích & Vai trò nghiệp vụ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `article_categories` | Master / Lookup | `id` (`VARCHAR(36)`) | — | `UNIQUE(slug)` | Lưu danh mục chuyên mục tạp chí (`cinema`, `movie`, `synthetic`, `netflix`, `expert-review`, ...), phục vụ lọc bài & sắp xếp thứ tự tab trên UI. |
| 2 | `articles` | Core Entity | `id` (`VARCHAR(36)`) | `category_id` $\rightarrow$ `article_categories(id)` | `UNIQUE(slug)`, `idx_articles_status_pub`, `idx_articles_category_status`, `idx_articles_featured_trending` | Lưu toàn bộ nội dung bài báo (đánh giá chuyên gia, top 10 phim cháy vé, tin Hollywood...), metadata tác giả, SEO slug, trạng thái xuất bản và bộ đếm lượt xem. |
| 3 | `article_movies` | Join Table (N-N) | `(article_id, movie_id)` | `article_id` $\rightarrow$ `articles(id)`, `movie_id` $\rightarrow$ `movies(id)` | `PRIMARY KEY (article_id, movie_id)` | Gắn kết bài viết với danh sách phim thực tế trong `movie-service` theo thứ tự (`sort_order`), giúp hiển thị card *"Đặt vé ngay"* ngay trong bài Top Box Office / Review. |
| 4 | `newsletter_subscribers` | Subscription | `id` (`VARCHAR(36)`) | — | `UNIQUE(email)` | Lưu danh sách email đăng ký nhận bản tin điện ảnh định kỳ từ form Newsletter trên `AllBlogPage.jsx`. |

#### Chi tiết cấu trúc từng bảng

##### 1. Bảng `article_categories` (Chuyên mục bài báo)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh duy nhất của chuyên mục (UUID). |
| `slug` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` | Đường dẫn URL thân thiện SEO (VD: `cinema`, `movie`, `synthetic`, `netflix`). |
| `name` | `VARCHAR(150)` | `NOT NULL` | Tên hiển thị chuyên mục (VD: *"Góc Điện Ảnh"*, *"Top Phim Hay"*). |
| `icon` | `VARCHAR(20)` | `NULL` | Icon emoji hoặc mã icon hiển thị trên tab lọc danh mục. |
| `description` | `VARCHAR(500)` | `NULL` | Mô tả ngắn cho trang chuyên mục và thẻ meta SEO. |
| `display_order` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Thứ tự sắp xếp chuyên mục trên thanh điều hướng Client. |
| `active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Bật/tắt hiển thị chuyên mục mà không cần xóa dữ liệu. |

##### 2. Bảng `articles` (Bài viết & Tạp chí điện ảnh)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh duy nhất của bài viết (UUID). |
| `slug` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE` | Slug chuẩn SEO duy nhất cho đường dẫn `/blogs/{category}/{slug}`. |
| `category_id` | `VARCHAR(36)` | `NOT NULL`, `FK -> article_categories(id)` | Chuyên mục chính mà bài viết thuộc về. |
| `article_type` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'HOLLYWOOD_NEWS'` | Phân loại nghiệp vụ (`EXPERT_REVIEW`, `TOP_CHART`, `HOLLYWOOD_NEWS`, `CINEMA_TECH`, `GUIDE`). |
| `title` | `VARCHAR(300)` | `NOT NULL` | Tiêu đề bài báo. |
| `excerpt` | `VARCHAR(1000)` | `NOT NULL` | Đoạn tóm tắt ngắn hiển thị ở thẻ card danh sách bài viết (`BlogCard`, `MainCard`). |
| `content` | `TEXT` | `NOT NULL` | Nội dung chi tiết bài viết (Markdown hoặc HTML đã sanitize). |
| `cover_url` | `VARCHAR(500)` | `NULL` | URL ảnh bìa (Hero / Thumbnail) của bài viết. |
| `tag` | `VARCHAR(100)` | `NULL` | Nhãn nổi bật trên card (VD: `TIÊU ĐIỂM`, `CHUYÊN GIA`, `TOP BOX OFFICE`). |
| `badge_color` | `VARCHAR(30)` | `DEFAULT 'violet'` | Mã màu badge trên UI (`violet`, `amber`, `rose`, `emerald`, ...). |
| `author_id` | `VARCHAR(36)` | `NULL` | ID tài khoản biên tập viên/Admin tạo bài (tham chiếu logic tới Identity). |
| `author_name` | `VARCHAR(150)` | `NOT NULL` | Tên bút danh tác giả/chuyên gia hiển thị công khai. |
| `author_avatar` | `VARCHAR(500)` | `NULL` | URL ảnh đại diện của tác giả. |
| `author_role` | `VARCHAR(150)` | `NULL` | Chức danh tác giả (VD: *"Nhà phê bình phim"*, *"Biên tập viên Hollywood"*). |
| `read_time_minutes` | `INTEGER` | `NOT NULL`, `DEFAULT 5` | Thời gian đọc ước tính (phút), tự động tính từ độ dài `content`. |
| `views_count` | `BIGINT` | `NOT NULL`, `DEFAULT 0` | Tổng lượt đọc bài viết (được sync định kỳ từ Redis counter). |
| `is_featured` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Cờ đánh dấu bài tiêu điểm hiển thị ở Spotlight Hero. |
| `is_trending` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Cờ đánh dấu bài xu hướng hiển thị ở khu vực Trending. |
| `table_of_contents` | `TEXT` | `NULL` | Chuỗi JSON chứa danh sách các đề mục (`id`, `title`, `level`) phục vụ `BlogDetailPage.jsx`. |
| `status` | `VARCHAR(30)` | `NOT NULL`, `DEFAULT 'DRAFT'` | Trạng thái vòng đời bài viết (`DRAFT`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED`). |
| `published_at` | `TIMESTAMP` | `NULL` | Thời điểm xuất bản thực tế hoặc thời gian hẹn giờ đăng (với `SCHEDULED`). |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm chỉnh sửa gần nhất. |

##### 3. Bảng `article_movies` (Liên kết bài viết với phim đang chiếu)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `article_id` | `VARCHAR(36)` | `PK`, `NOT NULL`, `FK -> articles(id) ON DELETE CASCADE` | ID bài viết chứa danh sách phim gợi ý / bảng xếp hạng. |
| `movie_id` | `VARCHAR(36)` | `PK`, `NOT NULL`, `FK -> movies(id) ON DELETE CASCADE` | ID bộ phim trong `movie-service` để lấy poster, lịch chiếu & nút đặt vé. |
| `sort_order` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Thứ tự xếp hạng phim trong bài (VD: Top 1 $\rightarrow$ Top 10 phim cháy vé). |

##### 4. Bảng `newsletter_subscribers` (Đăng ký nhận bản tin điện ảnh)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh duy nhất của bản ghi đăng ký (UUID). |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE` | Email người dùng đăng ký nhận bản tin hàng tuần (xử lý idempotent). |
| `active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Trạng thái còn nhận tin (`FALSE` khi người dùng hủy đăng ký / unsubscribe). |
| `subscribed_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm người dùng đăng ký nhận bản tin. |

#### DDL Script (`V7__create_content_articles_table.sql`)
```sql
-- 1. Chuyên mục bài báo (Khớp với BLOG_CATEGORIES trên client-frontend)
CREATE TABLE IF NOT EXISTS article_categories (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    slug VARCHAR(100) NOT NULL UNIQUE,      -- VD: 'cinema', 'movie', 'synthetic', 'netflix', 'expert-review'
    name VARCHAR(150) NOT NULL,
    icon VARCHAR(20),
    description VARCHAR(500),
    display_order INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. Bảng bài viết / tạp chí điện ảnh
CREATE TABLE IF NOT EXISTS articles (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    slug VARCHAR(255) NOT NULL UNIQUE,
    category_id VARCHAR(36) NOT NULL REFERENCES article_categories(id),
    article_type VARCHAR(50) NOT NULL DEFAULT 'HOLLYWOOD_NEWS', -- EXPERT_REVIEW | TOP_CHART | HOLLYWOOD_NEWS | CINEMA_TECH
    title VARCHAR(300) NOT NULL,
    excerpt VARCHAR(1000) NOT NULL,
    content TEXT NOT NULL,
    cover_url VARCHAR(500),
    tag VARCHAR(100),                       -- VD: "TIÊU ĐIỂM", "CHUYÊN GIA", "HOLLYWOOD", "TOP BOX OFFICE"
    badge_color VARCHAR(30) DEFAULT 'violet',
    author_id VARCHAR(36),
    author_name VARCHAR(150) NOT NULL,
    author_avatar VARCHAR(500),
    author_role VARCHAR(150),
    read_time_minutes INTEGER NOT NULL DEFAULT 5,
    views_count BIGINT NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_trending BOOLEAN NOT NULL DEFAULT FALSE,
    table_of_contents TEXT,                 -- JSON array các đề mục bài viết
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT | SCHEDULED | PUBLISHED | ARCHIVED
    published_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_articles_status_pub ON articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category_status ON articles (category_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_featured_trending ON articles (is_featured, is_trending) WHERE status = 'PUBLISHED';

-- 3. Liên kết bài báo với các bộ phim được nhắc tới (VD: Top 10 phim cháy vé -> gắn nút Đặt vé ngay)
CREATE TABLE IF NOT EXISTS article_movies (
    article_id VARCHAR(36) NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    movie_id VARCHAR(36) NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (article_id, movie_id)
);

-- 4. Danh sách đăng ký nhận bản tin điện ảnh (Newsletter từ AllBlogPage.jsx)
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    email VARCHAR(255) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 4.3 Editorial Publishing Lifecycle (Vòng đời Bài báo)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Biên tập viên soạn thảo bài mới
    DRAFT --> PUBLISHED : Xuất bản ngay (set published_at = NOW)
    DRAFT --> SCHEDULED : Hẹn giờ xuất bản (published_at > NOW)
    SCHEDULED --> PUBLISHED : Scheduler kích hoạt khi đến giờ
    PUBLISHED --> ARCHIVED : Gỡ / Lưu trữ bài cũ
    ARCHIVED --> DRAFT : Khôi phục để biên tập lại
```

### 4.4 API Contracts

#### A. Client & Public APIs (`/api/v1/content`)
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/categories` | Public | Lấy danh sách chuyên mục đang hoạt động (`cinema`, `movie`, `synthetic`, `netflix`, ...). |
| `GET` | `/articles` | Public | Lấy danh sách bài viết `PUBLISHED` (hỗ trợ filter `categorySlug`, `articleType`, `keyword`, `isFeatured`, `isTrending`, phân trang). |
| `GET` | `/articles/trending` | Public | Lấy top bài viết xu hướng / nhiều lượt xem nhất (từ Redis cache). |
| `GET` | `/articles/{slugOrId}` | Public | Xem chi tiết bài viết (kèm `tableOfContents`, danh sách `relatedMovies` để đặt vé nhanh, và tự động tăng view qua Redis). |
| `POST` | `/newsletter/subscribe` | Public | Đăng ký nhận bản tin điện ảnh hàng tuần (Idempotent theo email). |

#### B. Admin CMS APIs (`/api/v1/content/admin`)
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/articles` | Admin | Danh sách toàn bộ bài viết (gồm cả `DRAFT`, `SCHEDULED`, `ARCHIVED`) kèm bộ lọc. |
| `POST` | `/admin/articles` | Admin | Tạo bài báo mới (hỗ trợ gắn danh sách `relatedMovieIds`, tự sinh `slug` nếu để trống & tính `readTimeMinutes`). |
| `PUT` | `/admin/articles/{id}` | Admin | Cập nhật nội dung, chuyên mục, `isFeatured`, `isTrending`, `relatedMovieIds`. |
| `PATCH` | `/admin/articles/{id}/status` | Admin | Chuyển trạng thái (`PUBLISH`, `SCHEDULE`, `ARCHIVE`, `DRAFT`). |
| `DELETE` | `/admin/articles/{id}` | Admin | Xóa bài viết. |
| `POST` / `PUT` / `DELETE` | `/admin/categories/**` | Admin | Quản lý chuyên mục bài báo. |

### 4.5 Key Technical Decisions
1. **Tách `core/content-service` khỏi `core/review-service` (`CM-000018`):**
   - `review-service` xử lý **User-Generated Content (UGC)** (đánh giá 1–10 sao của khán giả, kiểm duyệt spam, verified ticket).
   - `content-service` xử lý **Editorial CMS Content** (bài báo dài của chuyên gia, tin Hollywood, bảng xếp hạng Top 10, SEO slug, hẹn giờ xuất bản). Hai domain tách biệt rõ ràng về schema, phân quyền và vòng đời.
2. **Đếm lượt xem bất đồng bộ qua Redis (`INCR` + Batch Sync):**
   - Mỗi lần client mở `GET /articles/{slugOrId}`, backend chỉ gọi `redisTemplate.opsForValue().increment("article:views:" + articleId)` (tốn $< 1\text{ ms}$, không lock hàng trong PostgreSQL).
   - `ArticleViewSyncScheduler` chạy định kỳ mỗi 5 phút đọc delta lượt xem từ Redis cộng dồn vào cột `articles.views_count`.
3. **Liên kết chéo với `movie-service` (`article_movies`):**
   - Cho phép bài viết *"Top 10 phim cháy vé tháng 12"* đính kèm danh sách `movieId` thật, hiển thị thẻ phim + link sang trang đặt vé ngay trong bài viết.

---

## 5. Implementation Roadmap

### Phase 1: Maven Module & Database Schema
- [ ] Tạo module `core/content-service` và đăng ký vào `core/pom.xml`, `core/core-app/pom.xml`.
- [ ] Bổ sung path prefix `/content` vào `CoreWebMvcConfig.java` và route `/api/v1/content/**` vào `GatewayRoutesConfig.java`.
- [ ] Viết Flyway migration `V7__create_content_articles_table.sql` (kèm seed sẵn các chuyên mục `BLOG_CATEGORIES` từ `blogData.js`).
- [ ] Bổ sung mã lỗi vào `core/common/ErrorCode.java`.

### Phase 2: Backend Core CMS, Schedulers & Redis Caching
- [ ] Xây dựng Entities (`ArticleCategory`, `Article`, `NewsletterSubscriber`), Repositories (`JpaSpecificationExecutor`), MapStruct Mappers.
- [ ] Xây dựng `SlugGenerator` & `ReadTimeCalculator` (tự động tạo slug tiếng Việt không dấu chuẩn SEO và tính số phút đọc).
- [ ] Implement `ArticleServiceImpl` + Redis Cache (`@Cacheable` / `@CacheEvict`) và bộ đếm view Redis (`ArticleViewSyncScheduler`) + hẹn giờ đăng bài (`ArticlePublishScheduler`).
- [ ] Xây dựng `ArticleController`, `AdminArticleController` và Unit Tests cho slug, lifecycle state transitions, và sync view count.

### Phase 3: Frontend Integration (`client-frontend` & `admin-frontend`)
- [ ] Tạo `frontend/client-frontend/src/services/contentService.js` (RTK Query) thay thế mock data ở `AllBlogPage.jsx`, `BlogDetailPage.jsx`, `MovieBlogSection.jsx`.
- [ ] Tạo trang Quản lý Bài viết & Chuyên mục trên `admin-frontend` (bộ lọc trạng thái, trình soạn thảo nội dung, chọn phim liên kết, nút Xuất bản / Hẹn giờ / Lưu trữ).

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Trùng lặp `slug` khi 2 bài viết có tiêu đề giống nhau | Medium | Tự động kiểm tra `existsBySlug` và nối thêm suffix ngắn (VD: `-2`, `-abc123`) khi sinh slug từ tiêu đề tiếng Việt. |
| Mất đồng bộ lượt xem nếu Redis restart trước khi kịp flush xuống PostgreSQL | Low | Chấp nhận sai số nhỏ cho số liệu view hoặc bật Redis AOF persistence; dùng `GETDEL` (hoặc trừ đúng giá trị đã đọc) khi sync để không đếm lặp hay mất delta mới. |
| XSS khi render nội dung bài viết HTML trên `BlogDetailPage.jsx` | High | Khuyến khích lưu dạng **Markdown** (render bằng `react-markdown`) hoặc sanitize HTML ở cả Backend (OWASP Java HTML Sanitizer) và Frontend (`DOMPurify`). |

---

## 7. Definition of Done (DoD)

- [ ] Module `core/content-service` build và chạy ổn định trong `core-app` (`:8090`), truy cập được qua `api-gateway` (`/api/v1/content/**`).
- [ ] Flyway migration `V7__create_content_articles_table.sql` thực thi sạch trên `cinemeow_core`.
- [ ] Client đọc được danh sách bài viết theo chuyên mục, bài nổi bật/xu hướng, chi tiết bài theo `slug`, phim liên quan và đăng ký Newsletter thành công.
- [ ] Admin tạo, chỉnh sửa, hẹn giờ đăng (`SCHEDULED` $\rightarrow$ `PUBLISHED`), ẩn/lưu trữ bài viết và gắn phim liên kết trên Admin Portal.
- [ ] Unit tests cho `ArticleServiceImpl` và các schedulers pass 100%.
- [ ] Cập nhật trạng thái `CM-000019` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
