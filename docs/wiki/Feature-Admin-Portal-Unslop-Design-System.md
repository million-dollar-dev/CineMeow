# Feature: Admin Portal Anti-Slop UI Refactoring (`design-taste-frontend --app`)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000025 |
| **Category** | UI/UX Anti-Slop / Design System / Frontend Craft |
| **Target Modules** | `frontend/admin-frontend` |
| **Status** | 🟢 Live (Bước 1–8 Done) |
| **Priority** | P2 - Medium |
| **Related Features** | `CM-000002` (Admin UI/UX), `CM-000024` (Kafka Control Room) |
| **Reference Skill** | [design-taste-frontend (`--app`)](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/.agent/skills/design-taste-frontend/references/app-screens.md) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Chuẩn hóa và tái cấu trúc toàn bộ giao diện **CineMeow Admin Portal** (`frontend/admin-frontend`) theo chuẩn mực thiết kế **App Screen Anti-Slop (`tasteskill v2 --app`)**, loại bỏ hoàn toàn các chi tiết trang trí rập khuôn ("AI-generated dashboard slop") mà không làm mất tính năng, dữ liệu hay luồng nghiệp vụ hiện có.

### 1.2 Background & Current UI Slop Audit
Qua rà soát mã nguồn hiện tại trong [`StatCard.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/OverviewStats/StatCard.jsx), [`Sidebar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Sidebar.jsx), [`Topbar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Topbar.jsx), [`muiConfig.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/configs/muiConfig.js) và các trang quản lý, hệ thống đang tồn tại các dấu hiệu "AI slop" điển hình:
1. **KPI Tiles trang trí quá đà:** `StatCard.jsx` sử dụng dải nền linear-gradient sặc sỡ toàn card kết hợp icon phóng đại xoay mờ ở góc phải — làm loãng sự chú ý khỏi con số thực tế.
2. **Bề mặt nặng Shadow thay cho phân tách sắc nét:** Nhiều card và button lạm dụng `box-shadow` dày thay vì đường viền `1px` hoặc bước chuyển sắc độ nền nhẹ.
3. **Navigation quá nổi bật:** Sidebar dùng nhiều hiệu ứng bóng đổ, ring và icon box màu đậm khiến thanh điều hướng cạnh tranh thị giác với dữ liệu chính trên màn hình.
4. **Mật độ & Căn lề Bảng chưa chuẩn dữ liệu vận hành:** Một số bảng chưa căn phải đồng nhất cho cột số/tiền tệ (`tabular-nums`), tiêu đề/subtitle trang đôi chỗ còn mô tả dài dòng, và một số màn hình chưa đưa thao tác chính + hàng dữ liệu đầu tiên lên khung `1440×900`.

---

## 2. Anti-Slop Design Principles (`--app` House Rules)

Toàn bộ quá trình refactor tuân thủ **8 nguyên tắc cốt lõi** từ [`app-screens.md`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/.agent/skills/design-taste-frontend/references/app-screens.md):

1. **Colour goes on data, not chrome:** Màu thương hiệu (`#6366F1` / `#7F5AF0`) và màu trạng thái (`#10B981`, `#F59E0B`, `#EF4444`) chỉ đặt lên dữ liệu quan trọng, biểu đồ chính hoặc nút hành động trọng tâm; phần khung UI giữ trung tính sạch.
2. **KPIs are type, not tiles:** Loại bỏ card gradient rực rỡ và icon trong ô tròn màu; KPI thể hiện bằng typography rõ kích thước, đơn vị, và so sánh tăng/giảm mang ý nghĩa nghiệp vụ.
3. **Surfaces are flat:** Tách vùng bằng đường viền `1px` (`#E2E8F0`) hoặc chuyển tông nhẹ (`#F8FAFC` / `#FFFFFF`), bỏ shadow dày.
4. **No hero header:** Giữ tiêu đề màn hình gọn (`16px–24px`), đi thẳng vào câu hỏi và thao tác chính của màn hình ngay trong viewport `1440×900`.
5. **Charts carry almost no chrome:** Gridline mảnh/tối giản, 1 màu chủ đạo cho chuỗi dữ liệu chính, không nhét legend thừa khi chỉ có 1 series.
6. **Navigation recedes:** Mục active trên `Sidebar.jsx` dùng nền xám nhạt/viền trái hoặc đổi màu chữ gọn gàng, nhường sân khấu cho nội dung vận hành.
7. **Tables are rules and alignment:** Không zebra striping nặng, không dải header màu đậm; cột số/tiền tệ/số lượng căn phải và dùng `tabular-nums`.
8. **Honest data states & Domain identity:** Giá trị `0` hiển thị rõ `0`, thiếu dữ liệu dùng gạch ngang xám (`—`); giữ bản sắc rạp chiếu phim CineMeow (poster phim thật, tên chi nhánh rạp, thuật ngữ chuyên ngành *"Suất chiếu"*, *"Ghế đôi Sweetbox"*, *"Chờ đối soát"*).

---

## 3. Scope & Execution Strategy

Chiến dịch unslop được chia thành **8 bước (Wave) tuần tự từ gốc đến ngọn** trong `frontend/admin-frontend` (không thay đổi backend APIs hay business logic):

```mermaid
flowchart LR
    W1["Bước 1\nDirection & Audit"] --> W2["Bước 2\nApp Shell\n(Sidebar, Topbar, CSS)"]
    W2 --> W3["Bước 3\nShared Primitives\n(StatCard, Filter, Modal)"]
    W3 --> W4["Bước 4\nDashboard & Auth"]
    W4 --> W5["Bước 5\nVận hành Điện ảnh"]
    W5 --> W6["Bước 6\nBán vé & Dịch vụ"]
    W6 --> W7["Bước 7\nHệ thống & Monitor"]
    W7 --> W8["Bước 8\ninspect.mjs --app\n& Build Verification"]
```

---

## 4. Target Files Inventory (`frontend/admin-frontend`)

| Nhóm / Wave | File mục tiêu | Trọng tâm chỉnh sửa |
| :--- | :--- | :--- |
| **App Shell** | `src/index.css`, `src/configs/muiConfig.js`, `src/pages/ProtectedLayout.jsx`, `src/components/Sidebar.jsx`, `src/components/Topbar.jsx` | Chuẩn hóa bảng màu phẳng, border `1px`, tiết chế navigation active state, gọn hóa header/topbar. |
| **Shared Components** | `src/components/OverviewStats/StatCard.jsx`, `src/components/common/FilterToolbar/*`, `src/components/AdminModalLayout.jsx`, `src/components/StatusChip.jsx`, `src/components/BooleanChip.jsx`, `src/components/MovieManagement/TableSkeleton.jsx` | Biến `StatCard` thành KPI typography phẳng (bỏ gradient + watermark icon); chuẩn hóa filter bar, chip trạng thái và modal layout. |
| **Overview & Auth** | `src/pages/DashboardPage.jsx`, `src/pages/AuthPage.jsx` | Tối giản chrome biểu đồ, đưa số liệu doanh thu/vé thực & bảng/luồng chính lên màn hình đầu (`1440×900`). |
| **Vận hành Điện ảnh** | `src/pages/MovieManagementPage.jsx`, `ReviewManagementPage.jsx`, `ShowtimePage.jsx`, `CinemaManagementPage.jsx`, `BrandManagementPage.jsx` + các modal con | Hiển thị thumbnail/poster phim gọn, timeline suất chiếu sạch, căn lề chuẩn bảng và phân biệt rõ thao tác duyệt/sửa. |
| **Bán vé & Dịch vụ** | `src/pages/BookingManagementPage.jsx`, `TransactionManagementPage.jsx`, `PricingManagementPage.jsx`, `FnBManagementPage.jsx`, `PromotionManagementPage.jsx` + các modal con | Căn phải cột tiền tệ (`tabular-nums`), làm rõ mã giao dịch/trạng thái thanh toán và đơn giản hóa badge thừa. |
| **Hệ thống & Monitor** | `src/pages/AccountManagementPage.jsx`, `NotificationManagementPage.jsx`, `KafkaControlRoomPage.jsx`, `SettingsPage.jsx` | Đồng bộ mật độ controls, bề mặt phẳng 1px và màu dữ liệu với phần còn lại của Admin Portal. |

---

## 5. Implementation Roadmap (8 Sequential Waves)

### 5.1 Bước 1 — Design Direction & Baseline Audit (`--app`)
- [x] Chạy `draw.mjs --app` xác định style **`framed-sheet`** (`seed 1975902403`, light): Tinted L-frame (`#f5f7fb`, `Sidebar` + `48px Topbar` không vạch ngăn giữa) + White operational sheet (`1px` border `#e8eaec`, `16px` radius, `0` shadow), màu nhấn chủ đạo **xanh dương** (`#1d5fbf` / `#174ca0`) và font `IBM Plex Sans` / `IBM Plex Mono`.
- [x] Chạy `lint.mjs --app frontend/admin-frontend/src` (111 files) và đọc audit các shared components: ghi nhận baseline **`835 FAIL` / `340 WARN`** (`136` gradient, `605` violet/indigo chrome, `60` micro-label, `33` emoji trong UI, `1` gradient-text, `113` shadow, `30` backdrop-blur, `29` animate-pulse).

### 5.2 Bước 2 — Unslop App Shell & Theme Tokens
- [x] Cập nhật `src/index.css`, `index.html` & `src/configs/muiConfig.js` theo chuẩn `framed-sheet` (IBM Plex Sans/Mono, khung `#f5f7fb` / `#ffffff`, viền `1px` `#e8eaec`, màu chủ đạo xanh dương `#1d5fbf`, bỏ gradient/violet/shadow).
- [x] Refactor `Sidebar.jsx`, `Topbar.jsx` và `ProtectedLayout.jsx` theo L-frame (`228px` sidebar + `48px` topbar không vạch ngăn, white sheet bo `16px` inset `8px`, giữ nguyên submenu `Monitor -> Kafka Control Room` và responsive drawer trên mobile).

### 5.3 Bước 3 — Unslop Shared Components
- [x] Giữ nguyên thiết kế gốc của `StatCard.jsx` theo yêu cầu giữ lại KPI gradient card hiện tại.
- [x] Chuẩn hóa `FilterToolbar/*` (underline tabs `2px` `#1d5fbf`, `32px` controls), `AdminModalLayout.jsx` (bỏ gradient stripe/shadow, nút `#1d5fbf`), `StatusChip.jsx`, `BooleanChip.jsx`, `TableSkeleton.jsx`.

### 5.4 Bước 4 — Unslop Dashboard & Auth (`DashboardPage`, `AuthPage`)
- [x] Refactor `DashboardPage.jsx` theo `framed-sheet` (`1px` card border `#e8eaec`, tab gạch chân `#1d5fbf`, chart 1 màu `#1d5fbf`/`#1e7b4f` bỏ `<linearGradient>`/shadow, `tabular-nums`, giữ nguyên `<StatCard>`).
- [x] Refactor `AuthPage.jsx` giữ nguyên nền hình học `auth-geometry.jpg` rõ nét kết hợp card đăng nhập phẳng (`border-[#e8eaec]`) và màu chủ đạo `#1d5fbf`.

### 5.5 Bước 5 — Unslop Nhóm Vận hành Điện ảnh
- [x] Unslop `MovieManagementPage.jsx`, `ReviewManagementPage.jsx`, `ShowtimePage.jsx`, `CinemaManagementPage.jsx`, `BrandManagementPage.jsx` và các modal liên quan.

### 5.6 Bước 6 — Unslop Nhóm Bán vé, Giao dịch & Dịch vụ
- [x] Unslop `BookingManagementPage.jsx`, `TransactionManagementPage.jsx`, `PricingManagementPage.jsx`, `FnBManagementPage.jsx`, `PromotionManagementPage.jsx` và các modal liên quan.

### 5.7 Bước 7 — Unslop Nhóm Hệ thống & Monitor
- [x] Unslop `AccountManagementPage.jsx`, `NotificationManagementPage.jsx`, `KafkaControlRoomPage.jsx`, `SettingsPage.jsx`.

### 5.8 Bước 8 — Real-Browser Inspection (`inspect.mjs --app`) & Verification
- [x] Chạy `node .agent/skills/design-taste-frontend/scripts/inspect.mjs --app` trên `admin-frontend` đang chạy (yêu cầu Node 22+ và Chrome/Edge) để rà soát screenshot ở desktop (`1440×900`) và mobile (`360px`).
- [x] Thực hiện look-and-fix mọi lỗi tương phản, tràn chữ hoặc lệch lưới từ kết quả inspect.
- [x] Chạy `npm run build` và `npm run lint` pass 100%, cập nhật trạng thái `CM-000025` sang `🟢 Live` trong `docs/wiki/Feature-Index.md`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Sửa hàng loạt UI làm gãy binding state, RTK Query hoặc sự kiện modal hiện có | Medium | Chia nhỏ thành 8 wave nguyên tử; giữ nguyên toàn bộ props/handlers/services và chạy `npm run build` + `eslint` sau mỗi wave. |
| Phong cách thiết kế giữa các wave sau bị lệch với các wave đầu | Medium | Khóa chặt bộ CSS tokens, component `StatCard`, `FilterToolbar` và `StatusChip` ngay ở Bước 1–3 trước khi đụng từng trang. |
| Giảm ornament quá mức làm giao diện trông trống rỗng ("thin UI") | Low | Tuân thủ rule của `app-screens.md`: giữ đầy đủ thông tin nghiệp vụ (thumbnail poster, mã booking, suất chiếu, action 1-click) và đưa hàng dữ liệu đầu lên ngay trong khung nhìn `1440×900`. |

---

## 7. Definition of Done (DoD)

- [x] Toàn bộ `App Shell`, `Shared Components` và 17 trang quản lý trong `frontend/admin-frontend` được refactor đồng bộ theo chuẩn `design-taste-frontend --app`.
- [x] Không còn card shadow nặng hay navigation chrome lòe loẹt (giữ nguyên `<StatCard>` theo quyết định sản phẩm ở Bước 3); toàn bộ bảng căn phải cột số với `tabular-nums`.
- [x] Kết quả chạy `inspect.mjs --app` (Node 24 + headless Chrome CDP trên cả route công khai và sau đăng nhập), `npm run build` và `npm run lint` đều đạt, không lỗi tràn ngang trên desktop (`1440px`) và mobile (`360px`).
- [x] Trạng thái `CM-000025` trong `docs/wiki/Feature-Index.md` được cập nhật `🟢 Live`.
