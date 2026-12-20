# Feature: Refactor Hệ Thống Form Email & Chuẩn Hóa Email Template Engine

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000023 |
| **Category** | Refactoring / UI-UX Communication / Notification Architecture |
| **Target Services** | `notification-service`, `booking-service`, `auth-service` |
| **Status** | 🟢 Live |
| **Priority** | P1 - High |
| **Related / Prerequisite For** | `CM-000017` (Pluggable Notification Strategy & Failover) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Tái cấu trúc toàn bộ hệ thống form email của CineMeow trong `notification-service` theo chuẩn **Modular Thymeleaf Fragments + Email-Client-Safe HTML Table Layout + Typed Template Registry**, khắc phục triệt để các lỗi hiển thị, định dạng dữ liệu thô và trùng lặp mã nguồn hiện tại — đồng thời tạo nền tảng dữ liệu sạch cho `CM-000017` (`RenderedEmailPayload`).

### 1.2 Background & Current System Flaws
Qua kiểm tra mã nguồn hiện tại trong `notification-service`, [`EmailConsumer.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/consumer/EmailConsumer.java), [`UserServiceImpl.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/auth-service/src/main/java/com/cinemeow/auth_service/service/impl/UserServiceImpl.java), [`confirm-booking.html`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/resources/templates/confirm-booking.html) và [`register-confirmation.html`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/resources/templates/register-confirmation.html), hệ thống đang tồn tại 5 vấn đề lớn:

1. **Email Client Compatibility yếu (Gmail / Outlook / Mobile):**
   - `register-confirmation.html` dùng thẻ `<div>` kết hợp `<style>` CSS classes thay vì bố cục HTML `<table>` + inline CSS; nhiều email client (Gmail App, Outlook Desktop) sẽ strip thẻ `<style>` làm vỡ layout và mất style nút bấm.
   - `confirm-booking.html` thiếu hidden **Preheader Text**, dùng các thuộc tính CSS ít tương thích trên Outlook (`object-fit`, `rgba`), thiếu fallback font an toàn.
2. **Trùng lặp Brand Header / Footer & Thông tin liên hệ không đồng nhất:**
   - Hai template tự copy-paste phần logo, support box và footer riêng; thông tin copyright vẫn là `© 2025`, hotline `1900 1001` lệch với `1900 6868` ở Admin Settings.
3. **Lỗi định dạng dữ liệu (Raw Data Rendering):**
   - [`EmailConsumer.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/consumer/EmailConsumer.java) truyền thẳng `event.finalPrice()` (`double` $\rightarrow$ hiển thị `160000.0` thay vì `160.000 ₫`) và `event.startTime()` (`LocalDateTime` $\rightarrow$ hiển thị `2026-12-20T19:30` thay vì `19:30 • Chủ Nhật, 20/12/2026`).
   - Tiêu đề mail booking đặt cứng tiếng Anh `"Booking Confirmation"` trong khi nội dung mail là tiếng Việt.
4. **Thiếu thông tin nghiệp vụ quan trọng trong form Email:**
   - `confirm-booking.html` chưa hiển thị `bookingId` (mã đặt vé tra cứu tại quầy), danh sách combo bắp nước (`fnbItems`), lời chào tên khách hàng (`recipientName`).
   - `register-confirmation.html` chưa hiển thị tên người dùng, thời hạn hiệu lực link (`24 giờ`), và URL text dự phòng khi nút bấm bị chặn.
5. **Magic String & Thiếu Template Test/Preview:**
   - Các service gọi `templateName("confirm-booking")` hoặc `"register-confirmation"` bằng chuỗi cứng rời rạc; chưa có Unit Test kiểm tra render Thymeleaf hay route preview nhanh trên trình duyệt local.

---

## 2. Goals & Success Metrics

- **Đồng bộ Brand Identity (Dark Cinema Theme):** Toàn bộ form email kế thừa từ 1 Base Layout Fragment dùng chung (`emailHeader`, `emailFooter`, `emailHeading`, `ctaButton`), đồng bộ logo mèo (`Header.jsx` client-frontend), bảng màu `#010101` / `#07070b` / `#121218` / `#16161A` / Violet `#7F5AF0` / Emerald `#34D399`, và font stack tương thích tiếng Việt (`Segoe UI`, `-apple-system`, `Roboto`).
- **Tối giản nội dung & Anti-Slop:** Cắt bỏ câu chào sáo rỗng và hướng dẫn dài dòng, tập trung trực tiếp vào thông tin cốt lõi của từng giao dịch.
- **Vé điện tử `confirm-booking` đồng bộ `TicketCard.jsx`:** Thiết kế 2 phần mô phỏng cuống vé rạp chiếu phim (thân vé trái chứa poster, badge `CineMeow Ticket`, `#bookingCode`, lưới suất chiếu/ghế/bắp nước/tổng tiền; cuống vé phải tách bằng đường nét đứt kèm badge `✓ Đã Thanh Toán`, QR check-in và `CineMeow E-Pass`).
- **100% Email-Client-Safe Layout:** Dùng bảng `<table>` lồng nhau chuẩn `max-width: 680px`, inline CSS cho cấu trúc chính, `@media` cho mobile stacking và hỗ trợ Preheader Text.
- **Formatting & Locale chuẩn Việt Nam:** Format tiền tệ (`#,##0 ₫`), ngày giờ chiếu (`HH:mm — CN, dd/MM/yyyy` theo locale `vi-VN`), chuẩn hóa subject mặc định theo từng `EmailTemplateType`.
- **Zero Magic Strings & Automated Rendering Tests:** Quản lý danh sách template bằng enum `EmailTemplateType`, bổ sung unit tests render toàn bộ 5 template + formatters và Endpoint Preview local (`/email/preview/{templateKey}`).

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Refactor kiến trúc template Thymeleaf sang mô hình **Shared Layout & Fragments** (`templates/fragments/email-layout.html`).<br>• Định nghĩa `EmailTemplateType` enum + `EmailDataFormatter` (chuẩn hóa tiền tệ VND, ngày giờ `vi-VN`, subject mặc định, fallback giá trị null).<br>• Refactor 2 form hiện có:<br>  1. `booking-confirmed.html` (thay/nâng cấp `confirm-booking.html`: bổ sung mã vé, tên khách, ngày giờ đẹp, giá VND, combo F&B, QR check-in, hướng dẫn vào rạp).<br>  2. `register-confirmation.html` (viết lại hoàn toàn bằng `<table>` + inline CSS, thêm tên user, thời hạn 24h, link text dự phòng).<br>• Thiết kế sẵn 3 form email chuẩn mới dùng chung Base Layout:<br>  3. `booking-refunded.html` (thông báo hủy vé / hoàn tiền cho `CM-000015`, `CM-000020`).<br>  4. `showtime-reminder.html` (nhắc lịch chiếu trước 60 phút cho `CM-000022`).<br>  5. `password-reset.html` (email OTP / đặt lại mật khẩu cho `auth-service`).<br>• Bổ sung `EmailTemplatePreviewController` (chỉ bật ở `@Profile({"local", "dev"})`).<br>• Viết Unit Tests verify Thymeleaf render toàn bộ 5 template + formatters. | • Thay đổi nhà cung cấp gửi email (`Brevo` $\rightarrow$ `SMTP`/`Mock`) — thuộc phạm vi **`CM-000017`**.<br>• Trình kéo-thả chỉnh sửa HTML Email trên Admin Portal DB (Phase sau).<br>• Gửi tin nhắn Zalo ZNS / SMS. |

---

## 4. Architecture & Technical Design

### 4.1 Cấu trúc Thư mục Template & Service Mới (`notification-service`)

```text
notification-service/src/main/
├── java/com/cinemeow/notification_service/
│   ├── controller/
│   │   ├── EmailController.java
│   │   └── EmailPreviewController.java          (@Profile({"local", "dev"}) xem thử form trên browser)
│   ├── enums/
│   │   └── EmailTemplateType.java               (Quản lý key, file path, default subject)
│   ├── helper/
│   │   └── EmailFormatUtils.java                (Format tiền VND, ngày giờ vi-VN, mask/fallback)
│   └── service/
│       ├── TemplateService.java
│       └── impl/TemplateServiceImpl.java        (Inject brand defaults, render Thymeleaf an toàn)
└── resources/templates/
    ├── fragments/
    │   └── email-layout.html                    (Base Header, Footer, Support Box, Button, Preheader)
    ├── confirm-booking.html                     (Refactored Booking E-Ticket Template)
    ├── register-confirmation.html               (Refactored Account Verification Template)
    ├── booking-refunded.html                    (New: Cancellation & Refund Receipt)
    ├── showtime-reminder.html                   (New: 60-min Pre-Showtime Reminder)
    └── password-reset.html                      (New: OTP / Password Reset Security Mail)
```

> [!IMPORTANT]
> **Giữ tương thích ngược tên file / template key:** Vẫn giữ tên key `"confirm-booking"` và `"register-confirmation"` (ánh xạ qua `EmailTemplateType`) để `auth-service` (`UserServiceImpl`) và `EmailConsumer` không bị gãy contract khi chưa cập nhật đồng thời.

### 4.2 Chuẩn hóa `EmailTemplateType` & Shared Brand Context

```java
@Getter
@RequiredArgsConstructor
public enum EmailTemplateType {
    CONFIRM_BOOKING("confirm-booking", "confirm-booking", "Vé điện tử CineMeow - Đặt vé thành công"),
    REGISTER_CONFIRMATION("register-confirmation", "register-confirmation", "Xác nhận kích hoạt tài khoản - CineMeow"),
    BOOKING_REFUNDED("booking-refunded", "booking-refunded", "Thông báo hủy vé & hoàn tiền - CineMeow"),
    SHOWTIME_REMINDER("showtime-reminder", "showtime-reminder", "Nhắc lịch chiếu phim sắp bắt đầu - CineMeow"),
    PASSWORD_RESET("password-reset", "password-reset", "Yêu cầu đặt lại mật khẩu - CineMeow");

    private final String templateKey;
    private final String templatePath;
    private final String defaultSubject;
}
```

### 4.3 Luồng Render Chuẩn Hóa (Template Engine $\rightarrow$ `CM-000017` Dispatcher)

```mermaid
flowchart LR
    Caller["EmailConsumer / REST API"] -->|"SendMailRequest\n(templateName, data, subject?)"| TS["TemplateServiceImpl"]
    TS -->|"1. Resolve Enum"| Enum["EmailTemplateType"]
    TS -->|"2. Format VND / Date / Brand Defaults"| Fmt["EmailFormatUtils\n+ Brand Properties"]
    Fmt -->|"3. Process Fragment + Body"| Thymeleaf["Thymeleaf TemplateEngine"]
    Thymeleaf -->|"HTML String (Email-Client Safe)"| Out["EmailService / CM-000017 Dispatcher"]
```

### 4.4 Bảng Đối Chiếu Biến Dữ Liệu (Template Variables Contract)

| Template Key | Biến bắt buộc | Biến tùy chọn / Tự động bổ sung |
| :--- | :--- | :--- |
| `confirm-booking` | `movieTitle`, `cinemaName`, `roomName`, `startTimeFormatted`, `seats`, `totalPriceFormatted`, `qrCodeUrl` | `bookingCode`, `recipientName`, `posterPath`, `fnbItems` (list `{name, quantity, priceFormatted}`), `discountFormatted` |
| `register-confirmation` | `verificationUrl` | `recipientName`, `expiresHours` (mặc định `24`) |
| `booking-refunded` | `bookingCode`, `movieTitle`, `refundAmountFormatted`, `refundReason` | `recipientName`, `gatewayName`, `processedAtFormatted` |
| `showtime-reminder` | `movieTitle`, `cinemaName`, `roomName`, `startTimeFormatted`, `seats` | `bookingCode`, `qrCodeUrl`, `posterPath`, `cinemaAddress` |
| `password-reset` | `otpCode` hoặc `resetUrl` | `recipientName`, `expiresMinutes` (mặc định `15`) |

*Mọi template tự động nhận biến thương hiệu chung từ `TemplateServiceImpl` (`brandName`, `brandHotline`, `brandEmail`, `brandWebsite`, `currentYear`) cấu hình qua `application.yaml`.*

---

## 5. Implementation Roadmap

### Phase 1: Shared Layout, Enum & Formatter
- [x] Tạo `EmailTemplateType` enum, `EmailBrandProperties` và `EmailFormatUtils` (format số sang `160.000 ₫`, format `LocalDateTime` sang `19:30 — CN, 20/12/2026`).
- [x] Bổ sung cấu hình `app.mail.brand.*` (`name`, `hotline`, `support-email`, `website-url`, `website-label`, `my-tickets-url`, `transactions-url`) vào `notification-service/src/main/resources/application.yaml` và `application-local.yaml`.
- [x] Cập nhật `TemplateServiceImpl` tự động resolve `EmailTemplateType`, inject biến brand chung, hỗ trợ auto-format biến và trả subject mặc định nếu request không truyền.

### Phase 2: Refactor Existing Forms & Build New Forms
- [x] Xây dựng `templates/fragments/email-layout.html` bằng HTML `<table>` chuẩn tương thích Gmail / Outlook / Mobile (header đồng bộ `Header.jsx`, heading gọn, CTA button, footer tối giản, hidden preheader).
- [x] Refactor `confirm-booking.html` mô phỏng component `TicketCard.jsx` của client (2 phần thân vé + cuống vé nét đứt có badge `✓ Đã Thanh Toán`, QR check-in, `CineMeow E-Pass`, hỗ trợ poster fallback & danh sách bắp nước).
- [x] Refactor `register-confirmation.html` sang `<table>` + inline CSS, bổ sung tên người dùng, thời hạn 24h và link text dự phòng.
- [x] Tạo 3 template mới (`booking-refunded.html`, `showtime-reminder.html`, `password-reset.html`) kế thừa `email-layout.html`.

### Phase 3: Consumer Updates, Preview & Testing
- [x] Cập nhật [`EmailConsumer.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/consumer/EmailConsumer.java) dùng `EmailTemplateType.CONFIRM_BOOKING`, truyền `bookingCode`, `recipientName`, formatted `startTimeFormatted` & `totalPriceFormatted`, và subject tiếng Việt chuẩn.
- [x] Tạo `EmailPreviewController` (`@Profile({"local", "dev"})` -> `GET /email/preview/{templateKey}`) trả về `text/html` mẫu để kiểm tra trực quan giao diện từng form email trên trình duyệt.
- [x] Viết Unit Tests (`TemplateServiceImplTest`, `EmailFormatUtilsTest`, `EmailConsumerTest`) render toàn bộ 5 template với Thymeleaf (kèm các case dữ liệu thiếu/null như `posterPath = null`, không có F&B).

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lộ endpoint `EmailPreviewController` ở môi trường Production | Medium | Gắn chặt `@Profile({"local", "dev"})` trên controller để Bean không được khởi tạo trên staging/production. |
| Email client (Outlook/Gmail) cắt bỏ CSS `<style>` làm xấu nút bấm hoặc layout | High | Đặt toàn bộ layout, padding, background, border-radius và màu nút trực tiếp qua HTML `<table>` + `style="..."` inline; chỉ giữ `@media` để responsive mobile. |
| Caller cũ truyền `totalPrice` hoặc `startTime` chưa format (tương thích ngược) | Low | `TemplateServiceImpl` hỗ trợ tự động detect & bổ sung `totalPriceFormatted` / `startTimeFormatted` nếu caller truyền raw `Number` / `LocalDateTime`. |

---

## 7. Definition of Done (DoD)

- [x] Toàn bộ 5 template trong `notification-service/src/main/resources/templates/` sử dụng chung `fragments/email-layout.html` với HTML `<table>` + inline CSS chuẩn.
- [x] Email đặt vé (`confirm-booking`) hiển thị chuẩn xác tiền VND (`160.000 ₫`), ngày giờ Việt Nam, mã vé, QR code và tùy chọn F&B theo bố cục `TicketCard.jsx`.
- [x] Email đăng ký (`register-confirmation`) hiển thị chuẩn xác trên nền tảng webmail/mobile, có thời hạn 24h và link dự phòng.
- [x] `EmailPreviewController` hoạt động ở profile `local`/`dev`, xem được toàn bộ 5 form email trên trình duyệt.
- [x] Unit tests cho `TemplateServiceImpl`, `EmailFormatUtils` & `EmailConsumer` pass 100%, sẵn sàng chuyển sang triển khai **`CM-000017`**.
- [x] Cập nhật trạng thái `CM-000023` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
