# Feature: Admin Monitor Hub & Live Kafka Control Room (`CM-000024`)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000024 |
| **Category** | Observability / Admin Portal / Event-Driven Visualization |
| **Target Services** | `frontend/admin-frontend`, `notification-service`, `booking-service`, `api-gateway` |
| **Status** | 🟡 In Progress (Phase 1 UI Done, Phase 2 Backend Pending) |
| **Priority** | P2 - Medium |
| **Related Features** | `CM-000002` (Admin UI/UX), `CM-000012` (Kafka Migration), `CM-000017` (Email Strategy) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Bổ sung nhóm chức năng **Monitor (Giám sát hệ thống)** vào thanh Sidebar của **CineMeow Admin Portal**, với trang con đầu tiên là **Kafka Control Room** (`/monitor/kafka`). Màn hình này giúp quản trị viên và kỹ sư vận hành:
1. Quan sát trực quan luồng xử lý event Kafka theo kiến trúc **4 vùng (`Producer` $\rightarrow$ `Message Key/Value` $\rightarrow$ `Topic & Brokers` $\rightarrow$ `Multi-Consumer Groups`)**.
2. Tinh chỉnh các thông số runtime (`Pause/Resume`, `Concurrency`, `Email Provider`, `Key Strategy`, `Producer Burst`) và theo dõi ngay phản ứng của **Kafka thật** (`Offset`, `LAG`, `ISR`, `Leader Broker`, tốc độ tiêu thụ) ngay trên một màn hình đồng bộ với **Unified Admin Light Design System** (`CM-000002`).

### 1.2 Background & Motivation
- Khi hệ thống chuyển sang Event-Driven Architecture với Kafka (`CM-000012`, `CM-000017`) và chuẩn bị mở rộng thêm `analytics-service` (`CM-000021`), `transaction-service` (`CM-000020`), việc theo dõi `LAG` hay kiểm tra hiệu năng hiện chỉ thực hiện qua CLI (`kafka-consumer-groups`) rời rạc.
- Đưa **Kafka Control Room** vào Admin Portal giúp:
  - Chuyển đổi nhanh `EmailProviderStrategy` (`mock` / `smtp` / `brevo`) hoặc tạm dừng Consumer lúc debug mà không cần sửa YAML hay restart service.
  - Có sẵn 2 chế độ vận hành: **Live Cluster Mode** (đọc & điều khiển Kafka Broker thật trên hệ thống) và **Sandbox Simulator Mode** (mô phỏng các kịch bản Multi-Broker Failover / Slow-motion `0.1x` không cần dựng 3 broker vật lý ở local).

---

## 2. Goals & Design Principles

- **UI đồng bộ tuyệt đối với Admin Portal (`CM-000002`):**
  - Sử dụng bảng màu **Unified Admin Light Palette** (`#F8FAFC` background, `#FFFFFF` card, `#E2E8F0` border, `#0F172A` text, `#6366F1`/`#7F5AF0` Violet-Indigo accent, `#10B981` Emerald, `#F59E0B` Amber, `#EF4444` Rose) trong [`index.css`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/index.css).
  - Bố cục **2 cột trong 1 màn hình** (Sidebar trái chứa Scenario Selector & 3 Tab thông số; Sân khấu phải chứa KPI, Broker Health, Sơ đồ SVG 4 vùng và Live Event Trace) kèm `min-w-0` + `overflow-x-auto` chống tràn layout.
- **Navigation mở rộng đa module Monitor:**
  - Mục **`Monitor`** trên [`Sidebar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Sidebar.jsx) hỗ trợ submenu có thể thu gọn/mở rộng (hiện có submenu **`Kafka Control Room`**, sẵn sàng gắn thêm *Service Health*, *DLT Inspector* sau này).
- **Zero Impact lên luồng đặt vé thật:**
  - Các thao tác gây nhiễu/test tải (`Burst`, `Fault Injection`, `Delay`) được bảo vệ bằng `@Profile({"local", "dev"})` ở backend; trên môi trường Production chỉ cho phép xem telemetry read-only hoặc điều chỉnh an toàn qua quyền Admin.

---

## 3. Scope

| Component | In Scope | Out of Scope |
| :--- | :--- | :--- |
| **`frontend/admin-frontend`** | • Thêm mục **`Monitor`** có submenu **`Kafka Control Room`** (`/monitor/kafka`) vào [`Sidebar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Sidebar.jsx) (hỗ trợ cả trạng thái sidebar Expanded & Collapsed).<br>• Cập nhật route `/monitor/kafka` trong [`main.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/main.jsx) và `pageMeta` trong [`Topbar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Topbar.jsx).<br>• Xây dựng `KafkaControlRoomPage.jsx` + các component con (`KafkaPipelineCanvas`, `KafkaControlSidebar`, `KafkaTelemetryStrip`) đồng bộ theme Admin Light, hỗ trợ **Live Mode** (SSE) & **Sandbox Mode** (`0.1x–2x` slow-mo, 13 kịch bản). | • Kéo-thả thiết kế topology tự do kiểu IDE (không cần thiết cho luồng cố định của CineMeow).<br>• Quản lý CRUD Topic/ACL toàn diện như Conduktor Platform. |
| **`notification-service`** | • `KafkaMonitorService`: dùng Kafka `AdminClient` (`describeCluster`, `describeTopics`, `listConsumerGroupOffsets`, `listOffsets`) lấy trạng thái Broker, Leader, ISR, Offset và `LAG`.<br>• `KafkaMonitorController`: SSE stream (`/monitor/kafka/stream`), snapshot, và runtime control qua `KafkaListenerEndpointRegistry` (`pause`, `resume`, `concurrency`, chuyển provider `mock`/`smtp`/`brevo`). | • Lưu lịch sử telemetry dài hạn xuống DB (chỉ giữ Ring Buffer in-memory). |
| **`booking-service`** | • Endpoint test `@Profile({"local", "dev"})` (`POST /monitor/kafka/burst`) cho phép bắn event mẫu (`bookingId` hash hoặc `fixedKey`) qua `KafkaTemplate` để kiểm tra tải/partitioning mà không tạo rác bảng `bookings`. | • Thay đổi luồng `confirmBooking` production. |

---

## 4. Architecture & UI/UX Design

### 4.1 Điều hướng Sidebar (`Monitor` & Submenu)

Trong [`Sidebar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Sidebar.jsx), bổ sung cấu trúc item hỗ trợ `children` (submenu):

```text
Hệ thống / Vận hành
├── ...
└── 📡 Monitor                       (Item cha - hỗ trợ toggle mở/đóng)
     └── ⚡ Kafka Control Room       (/monitor/kafka)
     └── (Dự phòng: DLT / Health)    (Mở rộng sau)
```

- **Khi Sidebar mở rộng (`expanded = true`):** Click mục **`Monitor`** để sổ/thu danh sách submenu có đường dẫn dọc tinh tế (`border-l border-slate-200 ml-5 pl-3`), tự động mở sẵn nếu URL hiện tại bắt đầu bằng `/monitor`.
- **Khi Sidebar thu gọn (`expanded = false`):** Click/hover vào icon **`Monitor`** hiển thị MUI `Menu` / `Popover` danh sách submenu bên phải icon.

### 4.2 Luồng Telemetry & Runtime Control (Live Mode)

```mermaid
flowchart LR
    AdminUI["Admin Portal\n/monitor/kafka"] -->|"1. SSE Subscribe\nGET /api/v1/notification/monitor/kafka/stream"| GW["API Gateway :8080"]
    AdminUI -->|"2. Runtime Control\n(Pause / Concurrency / Provider)"| GW
    AdminUI -->|"3. Test Burst (dev/local)\nPOST /api/v1/booking/monitor/kafka/burst"| GW

    GW --> NotifMon["notification-service\nKafkaMonitorController"]
    GW --> BookMon["booking-service\nKafkaBurstController"]

    NotifMon -->|"AdminClient (1s poll)"| Broker["Kafka Broker :9092\n(booking.confirmed)"]
    NotifMon -->|"KafkaListenerEndpointRegistry\n+ NotificationMailProperties"| Consumer["EmailConsumer &\nEmailProviderDispatcher"]
    BookMon -->|"KafkaTemplate.send(key, event)"| Broker
```

### 4.3 API Contracts

#### A. `notification-service` (`/notification/monitor/kafka`)
| Method | Endpoint | Access | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/monitor/kafka/snapshot` | Admin | Trả về thông tin cluster brokers, partitions (`leader`, `replicas`, `isr`, `endOffset`, `committedOffset`, `lag`), concurrency, state (`RUNNING`/`PAUSED`), active provider và telemetry gần nhất. |
| `GET` | `/monitor/kafka/stream` | Admin | Kết nối **SSE (`text/event-stream`)** đẩy snapshot mỗi 1 giây và các trace event ngay khi consumer xử lý xong/lỗi. |
| `POST` | `/monitor/kafka/consumer/pause` | Admin | Tạm dừng listener `email-notification-group` qua `KafkaListenerEndpointRegistry`. |
| `POST` | `/monitor/kafka/consumer/resume` | Admin | Tiếp tục tiêu thụ message trên `email-notification-group`. |
| `PUT` | `/monitor/kafka/consumer/concurrency` | Admin | Điều chỉnh `concurrency` (`1..6`) động trên `ConcurrentMessageListenerContainer`. |
| `PUT` | `/monitor/kafka/provider` | Admin | Đổi active `EmailProviderStrategy` (`mock` \| `smtp` \| `brevo`) runtime trong `NotificationMailProperties`. |
| `PUT` | `/monitor/kafka/test-behavior` | `@Profile({"local","dev"})` | Đặt `simulatedDelayMs` (`0..1000`) và `failNextCount` phục vụ demo nghẽn `LAG` & lỗi partition. |

#### B. `booking-service` (`/booking/monitor/kafka` — `@Profile({"local", "dev"})`)
| Method | Endpoint | Access | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/monitor/kafka/burst` | `@Profile({"local","dev"})` | Bắn `count` (`1..200`) event mẫu `BookingConfirmedEvent` lên topic `booking.confirmed` với `keyMode` = `BOOKING_ID` hoặc `FIXED_KEY` để test phân bố partition & load. |

### 4.4 Bố cục & Đồng bộ Giao diện (`KafkaControlRoomPage.jsx`)

- **Top Action Bar (White Card):** Tiêu đề `Kafka Control Room`, chuyển chế độ **`Live Cluster`** vs **`Sandbox Simulator`**, nút `Run / Stop` (trong Sandbox) / `Refresh`, `+1 Event`, `+Burst 15`, bộ chọn tốc độ **`Speed (0.1x – 2x)`** cho Sandbox.
- **2-Column Workspace (`grid-cols-1 lg:grid-cols-12` với `min-w-0`):**
  - **Cột trái (`lg:col-span-4`):**
    - Card **Kịch bản mô phỏng** (13 kịch bản phân nhóm trong Sandbox + giải thích).
    - Card **3 Tab thông số**: `1. Producer` | `2. Broker` | `3. Consumers`.
    - Card **Fault & Resilience**: `Gây lỗi 1 Message` + `DLT Guard`.
  - **Cột phải (`lg:col-span-8`):**
    - Hàng **5 KPI Cards** (`Produced`, `Notify Sent`, `Analytics BI`, `Txn Ledger`, `Rejected`) theo style `StatCard` (slate text + pastel status pills).
    - Card **Live Architecture SVG (`viewBox="0 0 960 430"`)**: thanh trạng thái Broker (`B0..B2`), sơ đồ **4 vùng (`Producer` $\rightarrow$ `Message Key/Value` $\rightarrow$ `Topic & Partitions` $\rightarrow$ `Multi-Consumer Groups`)** dùng bảng màu Admin Light (`#FFFFFF`, `#F8FAFC`, `#E2E8F0`, `#6366F1`, `#10B981`, `#F59E0B`, `#EF4444`).
    - Card **Live Event Trace** (3 dòng log mới nhất).

---

## 5. Implementation Roadmap

### 5.1 Phase 1: Admin Sidebar (`Monitor` Submenu) & Interactive UI (`frontend/admin-frontend` Only)

#### 5.1.1 Điều hướng Sidebar, Route & Topbar
- [x] Refactor [`Sidebar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Sidebar.jsx) bổ sung mục **`Monitor`** có submenu **`Kafka Control Room`** (`/monitor/kafka`), hoạt động mượt ở cả chế độ mở rộng (inline accordion) và thu gọn (MUI Popover/Menu).
- [x] Đăng ký route `/monitor/kafka` trong [`main.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/main.jsx) và tiêu đề/subtitle trong `pageMeta` của [`Topbar.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/components/Topbar.jsx).

#### 5.1.2 Trang `KafkaControlRoomPage` (Unified Admin Light UI + Sandbox Engine)
- [x] Xây dựng `src/pages/KafkaControlRoomPage.jsx` và các component con (`KafkaPipelineCanvas.jsx`, `KafkaControlSidebar.jsx`, `KafkaTelemetryStrip.jsx`) theo **Unified Admin Light Palette** (`#F8FAFC` / `#FFFFFF` / `#E2E8F0` / `#6366F1`–`#7F5AF0`).
- [x] Tích hợp đầy đủ **Interactive Sandbox Simulator**: nút `Run / Stop`, `+1 Step`, `+Burst 15`, `Reset`, bộ chỉnh tốc độ `Speed (0.1x–2x)`, 13 kịch bản phân nhóm, 3 tab thông số (`1. Producer`, `2. Broker`, `3. Consumers`), Broker Kill/Recover, và sơ đồ 4 vùng (`Producer` $\rightarrow$ `Message Key/Value` $\rightarrow$ `Topic & Partitions` $\rightarrow$ `Fan-out Consumer Groups`) không tràn khung (`min-w-0` + `overflow-x-auto`).
- [x] Đặt sẵn bộ chuyển chế độ `[Sandbox Simulator | Live Cluster]` (ở Phase 1 chế độ `Live Cluster` hiển thị trạng thái chờ kết nối API Phase 2 rõ ràng, không làm lỗi trang).

#### 5.1.3 Kiểm thử Phase 1
- [x] Chạy `npm run build` và `npm run lint` trong `frontend/admin-frontend` đảm bảo không có lỗi build/ESLint.

---

### 5.2 Phase 2: Backend Telemetry, Control APIs & Live Cluster Integration

#### 5.2.1 Backend APIs (`notification-service` & `booking-service`)
- [ ] Thêm `KafkaMonitorController` & `KafkaMonitorService` (`AdminClient`, `KafkaListenerEndpointRegistry`, `SseEmitter`, Ring Buffer trace log) vào `notification-service`.
- [ ] Thêm hook telemetry nhẹ & test behavior (`simulatedDelayMs`, `failNextCount` ở `@Profile({"local", "dev"})`) vào `EmailConsumer` / `MockEmailProvider`.
- [ ] Thêm `KafkaMonitorController` (`POST /monitor/kafka/burst`) vào `booking-service` với `@Profile({"local", "dev"})`.

#### 5.2.2 Nối Live Cluster Mode vào `admin-frontend`
- [ ] Tạo `src/services/kafkaMonitorService.js` (RTK Query + `EventSource` SSE helper đi qua `api-gateway`).
- [ ] Kích hoạt tab **`Live Cluster`** trên `KafkaControlRoomPage.jsx` hiển thị real-time `Offset`, `LAG`, `ISR`, `Leader`, telemetry và điều khiển `Pause/Resume`, `Concurrency`, đổi `Provider`, bắn `Burst` lên Kafka thật.

#### 5.2.3 Kiểm thử Phase 2 & Hoàn tất
- [ ] Viết Unit Tests cho `KafkaMonitorService` (`notification-service`) & burst controller (`booking-service`).
- [ ] Test end-to-end Admin Portal $\rightarrow$ API Gateway $\rightarrow$ Kafka thật trên local và cập nhật `CM-000024` sang `🟢 Live` trong `docs/wiki/Feature-Index.md`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Gọi `POST /monitor/kafka/burst` hoặc inject error nhầm trên môi trường Production | High | Gắn `@Profile({"local", "dev"})` lên toàn bộ endpoint sinh tải giả và fault injection; Production chỉ giữ telemetry read-only + Admin auth. |
| Nhiều tab Admin mở SSE cùng lúc gây nghẽn `AdminClient` polling | Medium | Chia sẻ chung 1 `@Scheduled` snapshot emitter trong `KafkaMonitorService` để broadcast ra tất cả `SseEmitter` đang mở thay vì mỗi client tự poll Kafka riêng. |
| Đổi `concurrency` runtime trên `ConcurrentMessageListenerContainer` gây gián đoạn nhẹ khi rebalance | Low | Stop -> `setConcurrency(n)` -> Start tuần tự có log rõ ràng và disable nút đổi concurrency trong lúc container đang chuyển trạng thái. |

---

## 7. Definition of Done (DoD)

### DoD Phase 1 (UI Only)
- [x] Thanh Sidebar Admin có mục **`Monitor`** kèm submenu **`Kafka Control Room`** hoạt động chuẩn ở cả chế độ mở rộng và thu gọn.
- [x] Giao diện trang `/monitor/kafka` đồng bộ hoàn toàn với **Admin Light Palette** (`#F8FAFC` / `#FFFFFF` / Violet-Indigo), không tràn khung ở desktop & mobile.
- [x] **Sandbox Simulator Mode** hoạt động trơn tru (`0.1x–2x`, 13 kịch bản, `+1 Step`, `+Burst`, 4-zone SVG, Kill Broker, Fan-out Groups) và `npm run build` / `npm run lint` pass 100%.

### DoD Phase 2 (Backend & Live Integration)
- [ ] Backend APIs đọc được Broker/Partition/Offset/LAG thật qua `AdminClient` + SSE và điều khiển runtime (`Pause/Resume`, `Concurrency`, đổi `Provider`, `Burst` dev/local).
- [ ] Chế độ **Live Cluster** trên Admin Portal hoạt động đồng bộ end-to-end qua `api-gateway`; unit tests backend pass 100%.
- [ ] Cập nhật trạng thái `CM-000024` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
