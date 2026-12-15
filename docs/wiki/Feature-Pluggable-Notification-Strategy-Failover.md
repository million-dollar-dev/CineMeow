# Feature: Pluggable Notification Strategy Pattern & Email Provider Failover

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000017 |
| **Category** | Architecture / Design Pattern / Resilience & Multi-Channel |
| **Target Services** | `notification-service` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Tái cấu trúc `notification-service` bằng **Strategy Pattern 2 tầng** kết hợp **Automatic Provider Failover**, cho phép:
1. Tách rời hoàn toàn nghiệp vụ dựng nội dung thông báo (Thymeleaf template rendering) khỏi nhà cung cấp gửi tin cụ thể (`BrevoClient`, SMTP, Mock, Zalo ZNS, Web Push...).
2. Chuyển đổi nhà cung cấp Email bằng cấu hình (Zero Code Change) và tự động dự phòng (**Failover**) khi nhà cung cấp chính gặp sự cố.

### 1.2 Background & Real-World Problem
Từ sự cố thực tế trong quá trình tích hợp Kafka (`CM-000012`), khi quan sát [`EmailServiceImpl.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/service/impl/EmailServiceImpl.java):
1. **Tight Coupling với Brevo:** `EmailServiceImpl` gọi trực tiếp `BrevoClient` và build DTO đặc thù `BrevoEmailRequest`. Nếu tài khoản Brevo hết quota miễn phí, bị khóa/hết hạn API key (`401`), hoặc API Brevo bảo trì (`503`), toàn bộ luồng gửi vé xác nhận sẽ thất bại.
2. **Nuốt mất nguyên nhân lỗi:** Khối `catch (FeignException exception)` ném thẳng `AppException(ErrorCode.CANNOT_SEND_MAIL)` mà không log HTTP status hay response body từ Brevo, gây khó khăn khi debug.
3. **Khó kiểm thử Local/CI & mở rộng kênh mới:** Khi test Kafka flow trên máy local hoặc trong CI/CD không muốn gửi email thật ra ngoài hay phụ thuộc API key bên thứ 3; đồng thời khó cắm thêm kênh mới như SMS, Zalo ZNS hay In-App Push Notification.

---

## 2. Goals & Success Metrics

- **Mục tiêu kiến trúc:**
  - Áp dụng **Open/Closed Principle (OCP):** Thêm nhà cung cấp Email mới (SendGrid, AWS SES, Gmail SMTP) hoặc kênh mới (SMS, Zalo ZNS) chỉ cần tạo 1 class mới implement Strategy Interface mà **không sửa code `EmailServiceImpl`**.
  - Áp dụng **Spring Bean Auto-Discovery** (`List<EmailProviderStrategy>`) thay cho `switch-case` cứng.
  - Chuẩn hóa payload nội bộ `RenderedEmailPayload`, không để các provider khác phụ thuộc vào `BrevoEmailRequest`.
- **Mục tiêu độ tin cậy (Resilience):**
  - Tự động failover từ `brevo` $\rightarrow$ `smtp` (hoặc `mock` ở profile `local`/`test`) trong $< 50\text{ ms}$ khi provider chính lỗi kết nối/auth/quota.
  - Giảm tỷ lệ lỗi gửi vé xuống gần 0% khi kết hợp cùng Retry Topic & DLT ở `CM-000013`.

---

## 3. Scope

| In Scope | Out of Scope |
| :--- | :--- |
| • Tách tầng `EmailProviderStrategy` với 3 implementations: `BrevoEmailProvider`, `SmtpEmailProvider` (`JavaMailSender`), và `MockEmailProvider` (console log).<br>• Xây dựng `EmailProviderDispatcher` hỗ trợ chọn `primary-provider` và danh sách `fallback-providers` theo thứ tự ưu tiên qua `application.yaml`.<br>• Khai báo tầng `NotificationChannelStrategy` + `NotificationChannelType` (`EMAIL`, `SMS`, `ZALO_ZNS`, `PUSH`) làm nền tảng mở rộng đa kênh.<br>• Bổ sung logging chi tiết HTTP status & response body khi provider gặp lỗi.<br>• Viết Unit Test kiểm chứng failover khi Brevo ném lỗi. | • Tích hợp API thật của nhà mạng SMS / Zalo OA ZNS (chỉ tạo interface contract + stub sẵn sàng mở rộng).<br>• Quản lý cấu hình provider động trên giao diện Admin Portal DB (Phase sau). |

---

## 4. Architecture & Technical Design

### 4.1 Kiến trúc Strategy 2 Tầng (Channel & Provider)

```mermaid
flowchart TD
    Kafka["Kafka: booking.confirmed\n(EmailConsumer)"] --> Service["NotificationService / EmailServiceImpl"]
    REST["REST: POST /email/send\n(EmailController)"] --> Service

    Service -->|"1. Chọn Kênh (NotificationChannelStrategy)"| ChEmail["EmailChannelStrategy"]
    Service -.->|"Mở rộng sau"| ChZalo["ZaloZnsChannelStrategy / SmsStrategy"]

    ChEmail -->|"2. Render HTML bằng TemplateService"| Dispatcher["EmailProviderDispatcher\n(Primary + Fallback Chain)"]

    Dispatcher -->|"Ưu tiên 1"| P1["BrevoEmailProvider\n(BrevoClient API)"]
    Dispatcher -->|"Fallback nếu P1 lỗi"| P2["SmtpEmailProvider\n(Spring JavaMailSender / Gmail)"]
    Dispatcher -->|"Profile dev / test"| P3["MockEmailProvider\n(Log HTML & QR URL)"]
```

### 4.2 Chuẩn hóa Domain Payload & Strategy Interfaces

#### A. `RenderedEmailPayload` (Tách khỏi `BrevoEmailRequest`)
```java
@Builder
public record RenderedEmailPayload(
        String senderName,
        String senderEmail,
        String recipientName,
        String recipientEmail,
        String subject,
        String htmlContent
) {}
```

#### B. `EmailProviderStrategy`
```java
public interface EmailProviderStrategy {
    String providerName(); // "brevo" | "smtp" | "mock"
    EmailResponse send(RenderedEmailPayload payload);
}
```

#### C. `NotificationChannelStrategy` (Mở rộng đa kênh)
```java
public enum NotificationChannelType {
    EMAIL, SMS, ZALO_ZNS, PUSH
}

public interface NotificationChannelStrategy {
    NotificationChannelType channelType();
    void dispatch(SendMailRequest request);
}
```

### 4.3 Luồng Điều Phối & Failover (`EmailProviderDispatcher`)

1. Đọc danh sách thứ tự ưu tiên từ cấu hình: `[primaryProvider] + fallbackProviders` (loại bỏ trùng lặp).
2. Lặp qua từng provider:
   - Tìm bean có `providerName()` khớp trong `Map<String, EmailProviderStrategy>` (được Spring inject tự động).
   - Gọi `provider.send(payload)`. Nếu thành công $\rightarrow$ trả về `EmailResponse` ngay.
   - Nếu gặp `FeignException` / `MailException` / `RuntimeException`: log chi tiết `[Provider={}] failed: status={}, msg={}` và chuyển sang provider dự phòng tiếp theo.
3. Nếu **tất cả** providers trong chuỗi đều thất bại $\rightarrow$ ném `AppException(ErrorCode.CANNOT_SEND_MAIL)` để Kafka Consumer (`CM-000013`) kích hoạt Retry Topic / DLT.

> [!NOTE]
> **Lưu ý khi dùng Gmail / Email Client với QR Base64:**
> `SmtpEmailProvider` sử dụng `MimeMessageHelper` (multipart HTML) có thể hỗ trợ chuyển `data:image/png;base64,...` thành **inline CID attachment** (`cid:ticket-qr`) để ảnh QR hiển thị đầy đủ trên Gmail và Outlook thay vì bị chặn `data:` URI!

### 4.4 Cấu hình `application.yaml` & `application-local.yaml`

```yaml
app:
  notification:
    email:
      primary-provider: ${MAIL_PRIMARY_PROVIDER:brevo}
      fallback-providers: ${MAIL_FALLBACK_PROVIDERS:smtp}

spring:
  mail:
    host: ${SMTP_HOST:smtp.gmail.com}
    port: ${SMTP_PORT:587}
    username: ${SMTP_USERNAME:}
    password: ${SMTP_PASSWORD:}
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true
```

Trong `application-local.yaml`, người phát triển có thể đặt `primary-provider: mock` (hoặc `smtp`) để test luồng Kafka không cần API key Brevo.

---

## 5. Implementation Roadmap

### Phase 1: Dependencies & Configuration
- [ ] Thêm `spring-boot-starter-mail` vào `notification-service/pom.xml`.
- [ ] Bổ sung cấu hình `app.notification.email.*` và `spring.mail.*` vào `application.yaml` / `application-local.yaml`.

### Phase 2: Strategy Contracts & Email Providers
- [ ] Tạo `RenderedEmailPayload` và interface `EmailProviderStrategy`.
- [ ] Tạo `BrevoEmailProvider` (chuyển logic gọi `BrevoClient` từ `EmailServiceImpl` sang, bổ sung log `exception.status()` & `exception.contentUTF8()`).
- [ ] Tạo `SmtpEmailProvider` sử dụng `JavaMailSender` + `MimeMessageHelper` (chỉ active hoặc skip an toàn nếu chưa cấu hình `spring.mail.username`).
- [ ] Tạo `MockEmailProvider` log tóm tắt email gửi đi phục vụ dev/test.

### Phase 3: Dispatcher, Multi-Channel Abstraction & Refactor Service
- [ ] Tạo `EmailProviderDispatcher` quản lý chuỗi `primary-provider` $\rightarrow$ `fallback-providers`.
- [ ] Tạo `NotificationChannelType` và `NotificationChannelStrategy` + `EmailChannelStrategy`.
- [ ] Refactor `EmailServiceImpl` chỉ làm nhiệm vụ render template và gọi `EmailProviderDispatcher`.

### Phase 4: Unit & Failover Testing
- [ ] Viết Unit Test kiểm chứng:
  - Khi `brevo` thành công $\rightarrow$ không gọi `smtp`.
  - Khi `brevo` ném lỗi `401`/`503` $\rightarrow$ tự động failover sang `smtp` và trả kết quả thành công.
  - Khi cả chuỗi đều thất bại $\rightarrow$ ném `AppException(ErrorCode.CANNOT_SEND_MAIL)`.
  - Profile `mock` hoạt động độc lập không cần mạng/API key.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lỗi `BeanCreationException` khi chưa cấu hình `spring.mail.host` lúc chạy `SmtpEmailProvider` | Medium | Inject `ObjectProvider<JavaMailSender>` (thay vì inject trực tiếp) hoặc dùng `@ConditionalOnProperty` để app vẫn boot bình thường khi chỉ bật `brevo` hoặc `mock`. |
| Vô tình fallback gửi trùng email nếu provider chính bị **timeout sau khi đã gửi thành công** phía server nhà cung cấp | Medium | Chỉ fallback tự động với các lỗi xác thực/từ chối rõ ràng (`401`, `403`, `429`, `ConnectException`), hoặc cấu hình timeout hợp lý và log rõ để tránh spam. |
| Lỗi không gửi được khi chạy bằng `mock` trên production do quên đổi biến môi trường | High | Giá trị mặc định trong `application.yaml` luôn là `brevo` + fallback `smtp`; `mock` chỉ cấu hình qua profile `local`/`test`. |

---

## 7. Definition of Done (DoD)

- [ ] `EmailServiceImpl` không còn gọi trực tiếp `BrevoClient`.
- [ ] Có ít nhất 3 `EmailProviderStrategy` (`brevo`, `smtp`, `mock`) hoạt động qua cấu hình `application.yaml`.
- [ ] Đã có tầng abstraction `NotificationChannelStrategy` sẵn sàng cho SMS / Zalo ZNS / Push.
- [ ] Lỗi từ Brevo được log đầy đủ HTTP status và response body.
- [ ] Unit tests cho `EmailProviderDispatcher` (primary success, failover success, all-fail) pass 100%.
- [ ] Cập nhật trạng thái `CM-000017` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
