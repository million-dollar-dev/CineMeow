# Feature: Centralized Dynamic App Settings & Event-Driven Hot Reload (`core/setting-service`)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000022 |
| **Category** | Core Configuration / Runtime Settings / Event-Driven Hot Reload |
| **Target Services** | `core/setting-service` (New), `core/core-app`, `api-gateway`, `booking-service`, `payment-service`, `notification-service`, `frontend/admin-frontend`, `frontend/client-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium |
| **Prerequisites** | `CM-000001`, `CM-000012` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng giải pháp cấu hình hệ thống động (**Dynamic Business Settings**) từ Admin Portal theo mô hình **Hybrid (Centralized Store + Redis + Kafka Broadcast Local Cache)**:
- Tạo sub-module **`core/setting-service`** trong khối `core/` làm nguồn lưu trữ trung tâm (Source of Truth) và lưu vết kiểm toán (Audit Log).
- Phân phối thay đổi cấu hình tức thì qua **Redis + Kafka Event (`system.settings.updated`)** tới các Autonomous Services (`booking-service`, `payment-service`, `notification-service`, `api-gateway`) để áp dụng **Hot Reload trong RAM (`< 0.1ms`) mà không cần restart service và không gọi REST chéo lúc đặt vé**.

### 1.2 Architectural Choice: Vì sao chọn `core/setting-service` + Event-Driven Cache?
| Phương án | Đánh giá | Quyết định |
| :--- | :--- | :---: |
| **Từng service tự làm DB config riêng** | Phân mảnh API (Admin Form 5 tab phải gọi 5 nơi), dễ lưu nửa vời, không nhất quán với các tham số dùng chéo nhiều service (`seatHoldTimeoutMinutes`, `cancellationFeePercent`, `maintenanceMode`). | ❌ Không chọn |
| **Tách thành standalone `config-service` mới** | Thêm 1 JVM + 1 PostgreSQL DB chỉ để giữ vài chục dòng cấu hình nhỏ gây dư thừa tài nguyên (Microservice Sprawl). | ❌ Không chọn |
| **`core/setting-service` + Redis + Kafka Hot-Reload Cache** | Cấu hình là dữ liệu Master nhẹ, ít ghi, đọc nhiều — khớp hoàn toàn với `core-app`. Các service ngoài giữ bản snapshot trong RAM qua Kafka + Redis nên vừa tập trung quản trị, vừa độc lập runtime 100%. | ✅ **Được chọn** |

### 1.3 Background & Current System Gap
Hiện tại trang [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx) và [`settingsConstants.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/constants/settingsConstants.js) đã xây dựng hoàn chỉnh giao diện 5 tab cấu hình (`booking`, `payment`, `loyalty`, `notifications`, `general`), hỗ trợ Lưu, Khôi phục mặc định, Xuất/Nhập JSON. Tuy nhiên:
1. Toàn bộ cấu hình mới chỉ lưu cục bộ trong `localStorage` của trình duyệt Admin (`cinemeow_admin_app_settings`), hoàn toàn **không có tác dụng lên Backend hay Client Portal**.
2. Các tham số vận hành như thời gian giữ ghế (`seatHoldTimeoutMinutes`), số vé tối đa (`maxTicketsPerOrder`), thuế VAT (`vatRatePercent`), phí hủy vé (`cancellationFeePercent`), bật/tắt cổng thanh toán hay chế độ bảo trì (`maintenanceMode`) hiện đang bị hardcode trong code hoặc YAML tĩnh.

---

## 2. Goals & Success Metrics

- **Quản trị tập trung 1 nơi (Single Source of Truth):** Toàn bộ 5 nhóm cấu hình trên [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx) được lưu trữ có kiểm soát phiên bản (`version` Optimistic Locking) và nhật ký thay đổi (`app_setting_audit_logs`).
- **Hot Reload dưới 1 giây:** Khi Admin bấm **Lưu cấu hình**, `booking-service`, `payment-service`, `notification-service` và `api-gateway` tự động cập nhật snapshot trong bộ nhớ mà không cần restart container.
- **Zero Runtime Dependency:** Luồng đặt vé / thanh toán đọc cấu hình trực tiếp từ `AtomicReference<AppSettingsSnapshot>` trong RAM, **không bao giờ gọi HTTP sang `core-app`**.
- **Public Bootstrap an toàn:** `client-frontend` đọc được các cấu hình public (trạng thái bảo trì, banner thông báo, cổng thanh toán đang bật, số vé tối đa) mà không lộ tham số nội bộ.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tạo sub-module `core/setting-service` và tích hợp vào `core/pom.xml`, `core/core-app` (`/setting/**`), `GatewayRoutesConfig` (`/api/v1/setting/**`).<br>• Flyway migration `V8__create_app_settings_table.sql` (seed sẵn `DEFAULT_APP_SETTINGS` cho 5 namespace: `booking`, `payment`, `loyalty`, `notifications`, `general`).<br>• Schema validation theo từng section & Optimistic Locking (`version`) chống ghi đè khi 2 Admin sửa cùng lúc.<br>• Cơ chế đồng bộ **Redis (`cinemeow:settings:*`) + Kafka topic `system.settings.updated`** tới `booking-service`, `payment-service`, `notification-service`, `api-gateway`.<br>• Filter kiểm tra `maintenanceMode` tại `api-gateway` (tự động miễn trừ luồng `/authentication/**`, `/setting/**` và Admin APIs).<br>• Tích hợp RTK Query `settingApi.js` vào [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx) và `client-frontend` bootstrap. | • Cấu hình hạ tầng khởi động (`SPRING_DATASOURCE_URL`, mật khẩu DB, Kafka broker) — vẫn quản lý qua Env Vars / Docker.<br>• A/B Testing Feature Flags phân nhánh phức tạp theo từng phân khúc User (Cohort Targeting).<br>• Quản lý khóa bí mật (Secrets) cổng thanh toán như `vnp_HashSecret`, `paypal_client_secret` (giữ trong Secret Manager / Env Vars, không lưu DB cấu hình UI). |

---

## 4. Architecture & Technical Design

### 4.1 Vị trí Module & Phân phối Cache trong Hệ thống

```text
CineMeow/
├── api-gateway/              (+ MaintenanceModeFilter + SettingsCacheConsumer)
├── booking-service/          (+ BookingSettingsHolder: giữ seatHoldTimeoutMinutes, maxTicketsPerOrder, preventSingleOrphanSeat...)
├── payment-service/          (+ PaymentSettingsHolder: giữ enabled gateways, vatRatePercent, paymentTimeoutSeconds...)
├── notification-service/     (+ NotificationSettingsHolder: giữ sendEmailTicket, sendSmsZnsNotification, reminderBeforeMinutes...)
└── core/
    ├── pom.xml               (+ <module>setting-service</module>)
    ├── core-app/             (+ CoreWebMvcConfig prefix "/setting", Flyway V8)
    ├── showtime-service/     (đọc cleaningBufferMinutes từ cùng DB/SettingsService trong core-app)
    ├── profile-service/      (đọc loyalty earnPointRate, pointRedeemValue từ cùng core-app)
    └── setting-service/      (NEW CORE SUB-MODULE)
        └── src/main/java/com/cinemeow/setting_service/
            ├── controller/   (PublicSettingsController, AdminSettingsController)
            ├── entity/       (AppSetting, AppSettingAuditLog)
            ├── enums/        (SettingSection: BOOKING, PAYMENT, LOYALTY, NOTIFICATIONS, GENERAL)
            ├── validator/    (SettingPayloadValidator)
            ├── publisher/    (SettingsEventPublisher -> Redis + Kafka)
            └── service/      (AppSettingServiceImpl)
```

### 4.2 Luồng Lưu & Hot-Reload Cấu hình (Centralized Store $\rightarrow$ Local Cache)

```mermaid
sequenceDiagram
    autonumber
    participant Admin as Admin Portal (SettingsPage)
    participant SS as core/setting-service (:8090)
    participant CoreDB as PostgreSQL (cinemeow_core)
    participant Redis as Redis Cache
    participant Kafka as Kafka (system.settings.updated)
    participant Services as booking / payment / notification / gateway

    Admin->>SS: PUT /api/v1/setting/admin/settings/{section} (payload, expectedVersion)
    SS->>SS: Validate giới hạn nghiệp vụ (VD: seatHold 5..15p, VAT 0..20%)
    SS->>CoreDB: Kiểm tra version -> UPDATE app_settings & INSERT app_setting_audit_logs
    SS->>Redis: SET cinemeow:settings:{section} = JSON (kèm version)
    SS->>Kafka: Publish SettingsUpdatedEvent (section, version, payloadJson, updatedBy)
    SS-->>Admin: 200 OK (cập nhật version mới)

    Kafka-->>Services: Broadcast tới mỗi service (Consumer Group riêng theo từng service)
    Services->>Services: AtomicReference.set(newSnapshot) trong RAM (< 0.1ms)
```

> [!TIP]
> **Bootstrapping khi service mới khởi động (Cold Start):** Lúc `booking-service` hoặc `api-gateway` vừa bật lên trước khi có Kafka event mới, hàm `@PostConstruct` (hoặc `ApplicationReadyEvent`) đọc snapshot từ Redis key `cinemeow:settings:*` (hoặc gọi 1 lần `/setting/internal/bootstrap` với fallback về giá trị mặc định an toàn trong code nếu Redis trống).

---

### 4.3 Database Schema (Flyway `V8__create_app_settings_table.sql`)

> [!NOTE]
> Thứ tự migration `V8` tiếp nối `V5` hiện tại (`V5__add_showtime_exclusion_constraint.sql`), `V6` (`CM-000018` `review-service`) và `V7` (`CM-000019` `content-service`). Nếu triển khai trước các feature kia, điều chỉnh số phiên bản tuần tự theo lịch sử `flyway_schema_history`.

#### Bảng tổng quan các bảng cần thêm (`cinemeow_core`)
| STT | Tên bảng | Loại bảng | Khóa chính (PK) | Khóa ngoại (FK) & Ràng buộc | Indexes chính | Mục đích & Vai trò nghiệp vụ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `app_settings` | Master Configuration | `section_key` (`VARCHAR(50)`) | Optimistic Lock `version` (`BIGINT`) | `PRIMARY KEY (section_key)` | Lưu toàn bộ cấu hình runtime chia theo 5 nhóm (`BOOKING`, `PAYMENT`, `LOYALTY`, `NOTIFICATIONS`, `GENERAL`) dưới dạng `JSONB` linh hoạt và dễ mở rộng field mới. |
| 2 | `app_setting_audit_logs` | Audit Trail (Append-only) | `id` (`VARCHAR(36)`) | `section_key` $\rightarrow$ `app_settings(section_key)` | `idx_setting_audit_sec_time` | Ghi nhận lịch sử thay đổi cấu hình (ai sửa, sửa lúc nào, JSON trước và sau khi sửa), hỗ trợ Admin tra soát và Rollback về phiên bản trước. |

#### Chi tiết cấu trúc từng bảng

##### 1. Bảng `app_settings` (Cấu hình động toàn hệ thống)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `section_key` | `VARCHAR(50)` | `PRIMARY KEY` | Tên phân hệ cấu hình (`BOOKING`, `PAYMENT`, `LOYALTY`, `NOTIFICATIONS`, `GENERAL`). |
| `display_name` | `VARCHAR(150)` | `NOT NULL` | Tên hiển thị tiếng Việt tương ứng tab trên [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx). |
| `config_json` | `JSONB` | `NOT NULL` | Payload JSON chứa các tham số chi tiết của phân hệ (khớp cấu trúc `DEFAULT_APP_SETTINGS`). |
| `default_json` | `JSONB` | `NOT NULL` | Snapshot JSON mặc định ban đầu để phục vụ nút *"Khôi phục mặc định"*. |
| `version` | `BIGINT` | `NOT NULL`, `DEFAULT 1` | Số phiên bản (`@Version`) tăng dần mỗi lần lưu, chống 2 Admin ghi đè cấu hình của nhau và giúp consumer phát hiện bản mới hơn. |
| `updated_by` | `VARCHAR(120)` | `NULL` | Email / ID Admin thực hiện cập nhật gần nhất. |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. |

##### 2. Bảng `app_setting_audit_logs` (Nhật ký thay đổi & Rollback)
| Tên cột | Kiểu dữ liệu | Ràng buộc / Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Định danh bản ghi log kiểm toán. |
| `section_key` | `VARCHAR(50)` | `NOT NULL`, `FK -> app_settings(section_key)` | Phân hệ cấu hình bị thay đổi. |
| `action_type` | `VARCHAR(30)` | `NOT NULL` | Loại thao tác (`UPDATE`, `RESET_DEFAULT`, `IMPORT_JSON`, `ROLLBACK`). |
| `previous_json` | `JSONB` | `NULL` | Giá trị cấu hình trước khi thay đổi. |
| `new_json` | `JSONB` | `NOT NULL` | Giá trị cấu hình mới sau khi thay đổi. |
| `from_version` | `BIGINT` | `NOT NULL` | Phiên bản trước khi sửa. |
| `to_version` | `BIGINT` | `NOT NULL` | Phiên bản mới sau khi sửa. |
| `changed_by` | `VARCHAR(120)` | `NOT NULL` | Email / ID Admin thực hiện thao tác. |
| `reason` | `VARCHAR(500)` | `NULL` | Ghi chú lý do thay đổi (nếu Admin nhập). |
| `changed_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Thời điểm thực hiện thay đổi. |

#### DDL Script (`V8__create_app_settings_table.sql`)
```sql
CREATE TABLE IF NOT EXISTS app_settings (
    section_key VARCHAR(50) PRIMARY KEY,
    display_name VARCHAR(150) NOT NULL,
    config_json JSONB NOT NULL,
    default_json JSONB NOT NULL,
    version BIGINT NOT NULL DEFAULT 1,
    updated_by VARCHAR(120),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_setting_audit_logs (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    section_key VARCHAR(50) NOT NULL REFERENCES app_settings(section_key),
    action_type VARCHAR(30) NOT NULL,
    previous_json JSONB,
    new_json JSONB NOT NULL,
    from_version BIGINT NOT NULL,
    to_version BIGINT NOT NULL,
    changed_by VARCHAR(120) NOT NULL,
    reason VARCHAR(500),
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_setting_audit_sec_time
    ON app_setting_audit_logs (section_key, changed_at DESC);

-- Seed 5 section mặc định khớp với DEFAULT_APP_SETTINGS trên admin-frontend
INSERT INTO app_settings (section_key, display_name, config_json, default_json, updated_by)
VALUES
('BOOKING', 'Đặt vé & Giữ ghế',
 '{"seatHoldTimeoutMinutes":10,"maxTicketsPerOrder":8,"stopBookingBeforeShowtimeMinutes":15,"cleaningBufferMinutes":20,"preventSingleOrphanSeat":true,"enableComboUpsell":true,"allowTicketTransfer":false}'::jsonb,
 '{"seatHoldTimeoutMinutes":10,"maxTicketsPerOrder":8,"stopBookingBeforeShowtimeMinutes":15,"cleaningBufferMinutes":20,"preventSingleOrphanSeat":true,"enableComboUpsell":true,"allowTicketTransfer":false}'::jsonb,
 'SYSTEM_SEED'),
('PAYMENT', 'Cổng thanh toán & Tài chính',
 '{"gateways":[{"code":"VNPAY","name":"VNPay-QR / Thẻ ATM","enabled":true,"feePercent":0,"isSandbox":false},{"code":"MOMO","name":"Ví điện tử MoMo","enabled":true,"feePercent":0,"isSandbox":false},{"code":"ZALOPAY","name":"Ví điện tử ZaloPay","enabled":true,"feePercent":0,"isSandbox":false},{"code":"VISA_MC","name":"Thẻ Quốc tế (Visa / Master / JCB)","enabled":true,"feePercent":1.5,"isSandbox":false},{"code":"CINEPOINT","name":"Ví điểm thưởng CinePoint","enabled":true,"feePercent":0,"isSandbox":false}],"autoRefundOnFailure":true,"vatRatePercent":8,"enableEInvoice":true,"paymentTimeoutSeconds":300}'::jsonb,
 '{"gateways":[{"code":"VNPAY","name":"VNPay-QR / Thẻ ATM","enabled":true,"feePercent":0,"isSandbox":false},{"code":"MOMO","name":"Ví điện tử MoMo","enabled":true,"feePercent":0,"isSandbox":false},{"code":"ZALOPAY","name":"Ví điện tử ZaloPay","enabled":true,"feePercent":0,"isSandbox":false},{"code":"VISA_MC","name":"Thẻ Quốc tế (Visa / Master / JCB)","enabled":true,"feePercent":1.5,"isSandbox":false},{"code":"CINEPOINT","name":"Ví điểm thưởng CinePoint","enabled":true,"feePercent":0,"isSandbox":false}],"autoRefundOnFailure":true,"vatRatePercent":8,"enableEInvoice":true,"paymentTimeoutSeconds":300}'::jsonb,
 'SYSTEM_SEED'),
('LOYALTY', 'Thành viên & Tích điểm',
 '{"enableLoyaltyProgram":true,"earnPointRate":5.0,"pointRedeemValue":1000,"maxPointRedeemPercent":50,"welcomePoints":20,"pointExpiryDays":365,"autoTierUpgrade":true}'::jsonb,
 '{"enableLoyaltyProgram":true,"earnPointRate":5.0,"pointRedeemValue":1000,"maxPointRedeemPercent":50,"welcomePoints":20,"pointExpiryDays":365,"autoTierUpgrade":true}'::jsonb,
 'SYSTEM_SEED'),
('NOTIFICATIONS', 'Vé điện tử & Thông báo',
 '{"enableQrTicket":true,"dynamicQrIntervalSeconds":30,"sendEmailTicket":true,"sendSmsZnsNotification":true,"reminderBeforeMinutes":60,"allowTicketCancellation":true,"cancellationCutoffMinutes":120,"cancellationFeePercent":20}'::jsonb,
 '{"enableQrTicket":true,"dynamicQrIntervalSeconds":30,"sendEmailTicket":true,"sendSmsZnsNotification":true,"reminderBeforeMinutes":60,"allowTicketCancellation":true,"cancellationCutoffMinutes":120,"cancellationFeePercent":20}'::jsonb,
 'SYSTEM_SEED'),
('GENERAL', 'Nhận diện & Vận hành',
 '{"appName":"CineMeow Cinema Platform","hotline":"1900 6868","supportEmail":"support@cinemeow.vn","termsUrl":"https://cinemeow.vn/dieu-khoan-su-dung","maintenanceMode":false,"maintenanceMessage":"Hệ thống CineMeow đang được bảo trì nâng cấp định kỳ để nâng cao trải nghiệm. Vui lòng quay lại sau ít phút!","broadcastAlertEnabled":false,"broadcastAlertMessage":"Ưu đãi bom tấn tháng này: Giảm 20% toàn bộ combo bắp nước khi đặt vé online qua ứng dụng CineMeow!"}'::jsonb,
 '{"appName":"CineMeow Cinema Platform","hotline":"1900 6868","supportEmail":"support@cinemeow.vn","termsUrl":"https://cinemeow.vn/dieu-khoan-su-dung","maintenanceMode":false,"maintenanceMessage":"Hệ thống CineMeow đang được bảo trì nâng cấp định kỳ để nâng cao trải nghiệm. Vui lòng quay lại sau ít phút!","broadcastAlertEnabled":false,"broadcastAlertMessage":"Ưu đãi bom tấn tháng này: Giảm 20% toàn bộ combo bắp nước khi đặt vé online qua ứng dụng CineMeow!"}'::jsonb,
 'SYSTEM_SEED')
ON CONFLICT (section_key) DO NOTHING;
```

### 4.4 API Contracts (`/api/v1/setting`)

#### A. Client & Gateway Public APIs
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/settings/public` | Public | Trả về DTO cấu hình công khai an toàn cho `client-frontend` (`maintenanceMode`, `maintenanceMessage`, `broadcastAlert*`, `appName`, `hotline`, `supportEmail`, `maxTicketsPerOrder`, `seatHoldTimeoutMinutes`, `enabledGateways`). Cache trên Redis TTL 60s (evict ngay khi Admin cập nhật). |
| `GET` | `/internal/bootstrap` | Internal | Endpoint fallback cho các microservice khi mới khởi động nếu Redis chưa có snapshot. |

#### B. Admin CMS APIs
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/settings` | Admin | Lấy toàn bộ 5 section cấu hình hiện tại (kèm `version`, `updatedBy`, `updatedAt`). |
| `PUT` | `/admin/settings` | Admin | Lưu đồng bộ toàn bộ 5 section từ nút **"Lưu cấu hình"** trên `SettingsPage.jsx` (trong 1 transaction DB, validate từng section, ghi Redis & bắn Kafka event). |
| `PUT` | `/admin/settings/{sectionKey}` | Admin | Cập nhật riêng 1 section (`BOOKING`, `PAYMENT`, ...). |
| `POST` | `/admin/settings/reset-defaults` | Admin | Khôi phục toàn bộ cấu hình về `default_json` và đồng bộ lại Redis/Kafka. |
| `POST` | `/admin/settings/import` | Admin | Nạp cấu hình từ file JSON (validate chặt schema trước khi ghi DB). |
| `GET` | `/admin/settings/audit-logs` | Admin | Xem lịch sử thay đổi cấu hình (phân trang, lọc theo `sectionKey`). |
| `POST` | `/admin/settings/rollback/{auditLogId}` | Admin | Khôi phục lại cấu hình về `previous_json` của một bản ghi audit cụ thể. |

---

## 5. Implementation Roadmap

### Phase 1: Core Module & Flyway Schema
- [ ] Tạo module `core/setting-service` và khai báo vào `core/pom.xml`, `core/core-app/pom.xml`.
- [ ] Thêm prefix `/setting` vào `CoreWebMvcConfig.java` và route `/api/v1/setting/**` vào [`GatewayRoutesConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/api-gateway/src/main/java/com/cinemeow/api_gateway/config/GatewayRoutesConfig.java).
- [ ] Viết Flyway `V8__create_app_settings_table.sql` (kèm seed data mặc định).

### Phase 2: Backend CRUD, Validation & Kafka/Redis Broadcaster
- [ ] Xây dựng `AppSetting` (JPA `@Version`), `AppSettingAuditLog`, `SettingPayloadValidator` (kiểm tra biên giá trị cho 5 section) và `AppSettingServiceImpl`.
- [ ] Tích hợp `RedisTemplate` (`cinemeow:settings:*`) và Kafka Publisher bắn `SettingsUpdatedEvent` lên topic `system.settings.updated`.

### Phase 3: Hot-Reload Holders tại Các Autonomous Services
- [ ] Thêm `BookingSettingsHolder` trong `booking-service` (áp dụng `seatHoldTimeoutMinutes`, `maxTicketsPerOrder`, `preventSingleOrphanSeat`, `cancellationFeePercent`).
- [ ] Thêm `PaymentSettingsHolder` trong `payment-service` (kiểm tra cổng thanh toán đang `enabled`, `paymentTimeoutSeconds`, `vatRatePercent`).
- [ ] Thêm `NotificationSettingsHolder` trong `notification-service` (kiểm tra `sendEmailTicket`, `sendSmsZnsNotification`, `reminderBeforeMinutes`).
- [ ] Thêm `MaintenanceModeGlobalFilter` trong `api-gateway` (trả `503 Service Unavailable` kèm `maintenanceMessage` khi `maintenanceMode = true`, luôn whitelist `/api/v1/authentication/**`, `/api/v1/setting/**`, và các endpoint Admin).

### Phase 4: Frontend Integration (`admin-frontend` & `client-frontend`)
- [ ] Tạo `settingApi.js` kết nối [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx) thay thế `localStorage` (Lưu, Reset Defaults, Import JSON, thêm drawer xem Audit Log & Rollback).
- [ ] Tích hợp `/api/v1/setting/settings/public` tại App Bootstrap của `client-frontend` để tự động hiển thị Banner thông báo hoặc trang Bảo trì khi Admin bật cờ.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Admin bật `maintenanceMode = true` rồi tự khóa luôn quyền đăng nhập hoặc màn hình tắt bảo trì trên Admin Portal | High | `MaintenanceModeGlobalFilter` tại `api-gateway` bắt buộc **whitelist** các route `/api/v1/authentication/**`, `/api/v1/setting/admin/**` và toàn bộ endpoint Admin có JWT `ROLE_ADMIN`. |
| Kafka event đến trễ hoặc mất thứ tự giữa 2 lần Admin bấm Lưu liên tiếp | Medium | Gắn trường `version` tăng đơn điệu vào `SettingsUpdatedEvent`; consumer tại mỗi service chỉ ghi đè `AtomicReference` nếu `event.version > currentSnapshot.version`. |
| Hai Admin cùng mở `SettingsPage` và bấm Lưu ghi đè cấu hình của nhau | Medium | Sử dụng JPA `@Version` (Optimistic Locking) trả về `409 Conflict` yêu cầu reload nếu cấu hình trên server đã bị Admin khác cập nhật. |
| Service mới boot khi Redis bị xóa trắng (`FLUSHALL`) | Low | Cơ chế 2 lớp fallback: Đọc Redis $\rightarrow$ nếu miss thì gọi 1 lần `/setting/internal/bootstrap` $\rightarrow$ nếu vẫn lỗi mạng thì dùng hằng số mặc định an toàn trong code. |

---

## 7. Definition of Done (DoD)

- [ ] `core/setting-service` chạy ổn định trong `core-app` (`:8090`) và truy cập qua `api-gateway` (`/api/v1/setting/**`).
- [ ] Thay đổi `seatHoldTimeoutMinutes` hoặc bật/tắt cổng thanh toán trên [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx) có hiệu lực ngay ở `booking-service` / `payment-service` trong `< 1s` không cần restart.
- [ ] Bật `maintenanceMode` chặn request khách hàng bằng `503` nhưng Admin vẫn truy cập tắt được chế độ bảo trì.
- [ ] Mọi thay đổi đều ghi vào `app_setting_audit_logs` và rollback thành công về phiên bản trước.
- [ ] Unit tests & Integration tests cho validator, optimistic locking và Kafka hot-reload pass 100%.
- [ ] Cập nhật trạng thái `CM-000022` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
