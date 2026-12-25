# Feature: Pluggable Notification Strategy Pattern & Email Provider Failover

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000017 |
| **Category** | Architecture / Design Pattern / Resilience & Multi-Channel |
| **Target Services** | `notification-service` |
| **Status** | 🟡 In Progress (Phase 1 Done, Phase 2 Pending) |
| **Priority** | P1 - High |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Tái cấu trúc `notification-service` với **Email Provider Strategy (1 tầng)** theo lộ trình **2 Phase tách biệt rõ ràng**:
1. **Phase 1 — Strategy Pattern Integration (1 tầng):** Tách rời hoàn toàn nghiệp vụ dựng nội dung thông báo (`TemplateService`) khỏi nhà cung cấp gửi email cụ thể (`BrevoClient`, `JavaMailSender`, `Mock`), cho phép chuyển đổi nhà cung cấp Email bằng cấu hình (`brevo` / `smtp` / `mock`) mà không sửa code nghiệp vụ. *(Chưa tích hợp tầng đa kênh SMS/Zalo/Push ở giai đoạn này để giữ kiến trúc gọn nhẹ.)*
2. **Phase 2 — Automatic Provider Failover:** Nâng cấp bộ điều phối từ chọn 1 provider đơn lẻ sang chuỗi **Primary + Fallback Chain** kèm phân loại lỗi an toàn để tự động chuyển sang nhà cung cấp dự phòng khi provider chính gặp sự cố (`401`, `403`, `429`, `5xx`, `ConnectException`).

### 1.2 Background & Real-World Problem
Từ sự cố thực tế trong quá trình tích hợp Kafka (`CM-000012`), khi quan sát [`EmailServiceImpl.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/notification-service/src/main/java/com/cinemeow/notification_service/service/impl/EmailServiceImpl.java):
1. **Tight Coupling với Brevo:** `EmailServiceImpl` gọi trực tiếp `BrevoClient` và build DTO đặc thù `BrevoEmailRequest`. Nếu tài khoản Brevo hết quota miễn phí, bị khóa/hết hạn API key (`401`), hoặc API Brevo bảo trì (`503`), toàn bộ luồng gửi vé xác nhận sẽ thất bại.
2. **Nuốt mất nguyên nhân lỗi:** Khối `catch (FeignException exception)` ném thẳng `AppException(ErrorCode.CANNOT_SEND_MAIL)` mà không log HTTP status hay response body từ Brevo, gây khó khăn khi debug.
3. **Khó kiểm thử Local/CI & mở rộng kênh mới:** Khi test Kafka flow trên máy local hoặc trong CI/CD không muốn gửi email thật ra ngoài hay phụ thuộc API key bên thứ 3; đồng thời khó cắm thêm kênh mới như SMS, Zalo ZNS hay In-App Push Notification.

---

## 2. Goals & Success Metrics

- **Mục tiêu kiến trúc:**
  - Áp dụng **Open/Closed Principle (OCP):** Thêm nhà cung cấp Email mới (SendGrid, AWS SES, Gmail SMTP) chỉ cần tạo 1 class mới implement `EmailProviderStrategy` mà **không sửa code `EmailServiceImpl` hay `EmailProviderDispatcher`**.
  - Áp dụng **Spring Bean Auto-Discovery** (`List<EmailProviderStrategy>`) thay cho `switch-case` cứng.
  - Chuẩn hóa payload nội bộ `RenderedEmailPayload`, không để các provider khác phụ thuộc vào `BrevoEmailRequest`.
- **Mục tiêu độ tin cậy (Resilience):**
  - Tự động failover từ `brevo` $\rightarrow$ `smtp` (hoặc `mock` ở profile `local`/`test`) trong $< 50\text{ ms}$ khi provider chính lỗi kết nối/auth/quota.
  - Giảm tỷ lệ lỗi gửi vé xuống gần 0% khi kết hợp cùng Retry Topic & DLT ở `CM-000013`.

---

## 3. Scope (Chia theo 2 Phase)

| Phase | In Scope | Out of Scope |
| :--- | :--- | :--- |
| **Phase 1: Strategy Pattern (1 tầng)** | • Thêm `spring-boot-starter-mail` và chuẩn hóa `RenderedEmailPayload`.<br>• Tạo `EmailProviderStrategy` với 3 implementations: `BrevoEmailProvider`, `SmtpEmailProvider` (`JavaMailSender`), `MockEmailProvider`.<br>• Bộ chọn `EmailProviderDispatcher` (chế độ single active provider theo `primary-provider`) + refactor `EmailServiceImpl` & log chi tiết lỗi `FeignException`.<br>• Unit tests kiểm chứng chọn đúng strategy theo cấu hình. | • Tự động fallback sang provider khác khi gửi lỗi (làm ở Phase 2).<br>• Tầng đa kênh (`NotificationChannelStrategy` cho SMS / Zalo OA ZNS / Push) — giữ 1 tầng Email Strategy cho gọn. |
| **Phase 2: Automatic Failover** | • Nâng cấp `EmailProviderDispatcher` chạy chuỗi `primary-provider` $\rightarrow$ `fallback-providers` theo thứ tự ưu tiên.<br>• Phân loại lỗi được phép failover (`401`, `403`, `429`, `5xx`, `ConnectException`) để tránh gửi trùng email.<br>• Hỗ trợ cấu hình bật/tắt failover & inline CID attachment QR cho `SmtpEmailProvider`.<br>• Unit tests & giả lập sự cố kiểm chứng failover thành công và trường hợp toàn chuỗi đều lỗi. | • Retry Topic & Dead Letter Topic trên Kafka (thuộc `CM-000013`).<br>• Quản lý cấu hình provider động trên Admin Portal DB (`CM-000022`). |

---

## 4. Architecture & Technical Design

### 4.1 Kiến trúc Email Provider Strategy (1 Tầng) & Tiến hóa qua 2 Phase

```mermaid
flowchart TD
    Kafka["Kafka: booking.confirmed\n(EmailConsumer)"] --> Service["EmailServiceImpl"]
    REST["REST: POST /email/send\n(EmailController)"] --> Service

    Service -->|"1. Render HTML bằng TemplateService (CM-000023)\n2. Build RenderedEmailPayload"| Dispatcher["EmailProviderDispatcher\nPhase 1: Chọn Primary Provider\nPhase 2: Primary -> Fallback Chain"]

    Dispatcher -->|"Provider: brevo"| P1["BrevoEmailProvider\n(BrevoClient API)"]
    Dispatcher -->|"Provider: smtp (hoặc Fallback Phase 2)"| P2["SmtpEmailProvider\n(Spring JavaMailSender / Mailpit)"]
    Dispatcher -->|"Provider: mock (Dev / Stress Test)"| P3["MockEmailProvider\n(Log tóm tắt email & QR URL)"]
```

#### A. Class Diagram (Cấu trúc Code Phase 1)

```mermaid
classDiagram
    class EmailConsumer {
        +consumeBookingConfirmed(BookingConfirmedEvent) void
    }

    class EmailController {
        +sendMail(SendMailRequest) BaseResponse~EmailResponse~
    }

    class EmailService {
        <<interface>>
        +sendMail(SendMailRequest) EmailResponse
    }

    class EmailServiceImpl {
        -TemplateService templateService
        -EmailProviderDispatcher emailProviderDispatcher
        -String senderName
        -String senderEmail
        +sendMail(SendMailRequest) EmailResponse
    }

    class TemplateService {
        <<interface>>
        +resolveSubject(String, String) String
        +buildEmailTemplate(String, Map) String
    }

    class RenderedEmailPayload {
        <<record>>
        +String senderName
        +String senderEmail
        +String recipientName
        +String recipientEmail
        +String subject
        +String htmlContent
    }

    class NotificationMailProperties {
        -String primaryProvider
    }

    class EmailProviderDispatcher {
        -Map~String, EmailProviderStrategy~ strategies
        -NotificationMailProperties mailProperties
        +dispatch(RenderedEmailPayload) EmailResponse
    }

    class EmailProviderStrategy {
        <<interface>>
        +providerName() String
        +send(RenderedEmailPayload) EmailResponse
    }

    class BrevoEmailProvider {
        -BrevoClient brevoClient
        -String apiKey
        +providerName() String
        +send(RenderedEmailPayload) EmailResponse
    }

    class SmtpEmailProvider {
        -ObjectProvider~JavaMailSender~ mailSenderProvider
        +providerName() String
        +send(RenderedEmailPayload) EmailResponse
    }

    class MockEmailProvider {
        +providerName() String
        +send(RenderedEmailPayload) EmailResponse
    }

    class BrevoClient {
        <<FeignClient>>
        +sendMail(String apiKey, BrevoEmailRequest) EmailResponse
    }

    class JavaMailSender {
        <<Spring Mail>>
        +createMimeMessage() MimeMessage
        +send(MimeMessage) void
    }

    EmailConsumer --> EmailService
    EmailController --> EmailService
    EmailService <|.. EmailServiceImpl
    EmailServiceImpl --> TemplateService : render HTML
    EmailServiceImpl ..> RenderedEmailPayload : creates
    EmailServiceImpl --> EmailProviderDispatcher : delegates
    EmailProviderDispatcher --> NotificationMailProperties : reads primaryProvider
    EmailProviderDispatcher o--> EmailProviderStrategy : auto-discovers Map
    EmailProviderStrategy <|.. BrevoEmailProvider : "brevo"
    EmailProviderStrategy <|.. SmtpEmailProvider : "smtp"
    EmailProviderStrategy <|.. MockEmailProvider : "mock"
    BrevoEmailProvider --> BrevoClient : HTTP API
    SmtpEmailProvider --> JavaMailSender : SMTP
```

#### B. Sequence Diagram (Luồng chạy thực tế Phase 1)

```mermaid
sequenceDiagram
    autonumber
    participant Caller as EmailConsumer / EmailController
    participant Svc as EmailServiceImpl
    participant Tpl as TemplateService
    participant Disp as EmailProviderDispatcher
    participant Props as NotificationMailProperties
    participant Strat as Selected EmailProviderStrategy

    Caller->>Svc: sendMail(SendMailRequest)
    Svc->>Tpl: resolveSubject(templateName, subject)
    Tpl-->>Svc: resolvedSubject
    Svc->>Tpl: buildEmailTemplate(templateName, templateData)
    Tpl-->>Svc: htmlContent
    Note over Svc: Đóng gói RenderedEmailPayload<br/>(độc lập khỏi BrevoEmailRequest)
    Svc->>Disp: dispatch(payload)
    Disp->>Props: getPrimaryProvider()
    Props-->>Disp: "brevo" | "smtp" | "mock"
    Disp->>Disp: strategies.get(normalizedKey)
    alt Không tìm thấy strategy khớp
        Disp-->>Svc: throws AppException(CANNOT_SEND_MAIL)
    else Tìm thấy strategy hợp lệ
        Disp->>Strat: send(payload)
        Strat-->>Disp: EmailResponse
        Disp-->>Svc: EmailResponse
        Svc-->>Caller: EmailResponse
    end
```

### 4.2 Chuẩn hóa Domain Payload & Strategy Contract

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

### 4.3 Luồng Điều Phối qua 2 Phase (`EmailProviderDispatcher`)

#### Ở Phase 1 (Strategy Pattern thuần)
1. `EmailProviderDispatcher` nhận `Map<String, EmailProviderStrategy>` do Spring tự động inject từ tất cả bean implement `EmailProviderStrategy`.
2. Đọc `app.notification.email.primary-provider` (`brevo`, `smtp`, hoặc `mock`), lấy đúng bean tương ứng và gọi `provider.send(payload)`.
3. Nếu provider gặp lỗi (`FeignException`, `MailException`), log đầy đủ `[Provider={}] failed: status={}, body={}, msg={}` rồi ném `AppException(ErrorCode.CANNOT_SEND_MAIL)`.
4. Lợi ích đạt được ngay từ Phase 1: có thể đổi sang `mock` hoặc `smtp` (Mailpit) để chạy **load test Kafka** hoặc gửi qua Gmail SMTP mà không cần sửa code.

#### Ở Phase 2 (Automatic Provider Failover)
1. Mở rộng `EmailProviderDispatcher` xây dựng chuỗi ưu tiên: `[primaryProvider] + fallbackProviders` (loại bỏ trùng lặp và bỏ qua nếu `failover-enabled=false`).
2. Lặp qua từng provider trong chuỗi:
   - Gọi `provider.send(payload)`. Nếu thành công $\rightarrow$ trả về `EmailResponse` ngay.
   - Nếu thất bại, kiểm tra bộ phân loại lỗi `isFailoverEligible(exception)`: chỉ tự động chuyển sang provider kế tiếp với các lỗi từ chối/kết nối rõ ràng (`401`, `403`, `429`, `5xx`, `ConnectException`, `MailSendException` kết nối) để tránh gửi trùng email nếu gặp read-timeout sau khi nhà cung cấp đã tiếp nhận mail.
   - Log cảnh báo failover và thử provider dự phòng tiếp theo.
3. Nếu **tất cả** providers trong chuỗi đều thất bại (hoặc gặp lỗi không hợp lệ để failover như sai định dạng email `400`) $\rightarrow$ ném `AppException(ErrorCode.CANNOT_SEND_MAIL)` để Kafka Consumer (`CM-000013`) kích hoạt Retry Topic / DLT.

> [!NOTE]
> **Lưu ý khi dùng Gmail / Email Client với QR Base64:**
> `SmtpEmailProvider` sử dụng `MimeMessageHelper` (multipart HTML) có thể hỗ trợ chuyển `data:image/png;base64,...` thành **inline CID attachment** (`cid:ticket-qr`) để ảnh QR hiển thị đầy đủ trên Gmail và Outlook thay vì bị chặn `data:` URI!

### 4.4 Cấu hình `application.yaml` & `application-local.yaml`

```yaml
app:
  notification:
    email:
      # Phase 1: Chọn 1 provider hoạt động chính (mặc định mock khi dev/test local; đặt brevo hoặc smtp khi chạy thật)
      primary-provider: ${MAIL_PRIMARY_PROVIDER:mock}
      # Phase 2: Tự động chuyển sang danh sách dự phòng khi primary gặp sự cố
      failover-enabled: ${MAIL_FAILOVER_ENABLED:true}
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

Trong `application-local.yaml`, người phát triển có thể đặt `primary-provider: mock` (hoặc `smtp` trỏ về Mailpit local) để test luồng Kafka và stress test không cần API key Brevo.

---

## 5. Implementation Roadmap

### 5.1 Phase 1: Tích hợp Email Provider Strategy (1 Tầng)

#### 5.1.1 Dependencies & Cấu hình nền
- [x] Thêm `spring-boot-starter-mail` vào `notification-service/pom.xml`.
- [x] Bổ sung cấu hình `app.notification.email.primary-provider` và `spring.mail.*` vào `application.yaml` / `application-local.yaml`.

#### 5.1.2 Domain Payload & Strategy Contract
- [x] Tạo `RenderedEmailPayload` tách rời khỏi `BrevoEmailRequest`.
- [x] Tạo interface `EmailProviderStrategy` (`providerName()`, `send(RenderedEmailPayload)`).

#### 5.1.3 Triển khai các Email Providers
- [x] Tạo `BrevoEmailProvider` (chuyển logic gọi `BrevoClient` từ `EmailServiceImpl`, bổ sung log đầy đủ `exception.status()` và `exception.contentUTF8()`).
- [x] Tạo `SmtpEmailProvider` sử dụng `ObjectProvider<JavaMailSender>` + `MimeMessageHelper` (không làm lỗi startup nếu chưa cấu hình SMTP).
- [x] Tạo `MockEmailProvider` log tóm tắt email/subject/recipient phục vụ dev local và stress test Kafka.

#### 5.1.4 Dispatcher (Single Strategy) & Refactor Service
- [x] Tạo `EmailProviderDispatcher` chọn đúng 1 provider active theo `app.notification.email.primary-provider`.
- [x] Refactor `EmailServiceImpl` chỉ render HTML qua `TemplateService` (`CM-000023`) và đẩy `RenderedEmailPayload` qua `EmailProviderDispatcher`.

#### 5.1.5 Kiểm thử Phase 1
- [x] Viết Unit Tests kiểm chứng chọn đúng `brevo` / `smtp` / `mock` theo cấu hình và log lỗi rõ ràng khi provider gặp sự cố.

---

### 5.2 Phase 2: Automatic Provider Failover (Fallback Chain & Fault Resilience)

#### 5.2.1 Cấu hình Failover & Danh sách dự phòng
- [ ] Bổ sung `failover-enabled` và `fallback-providers` vào class cấu hình mail (`NotificationMailProperties`) và `application.yaml`.

#### 5.2.2 Fallback Chain & Bộ phân loại lỗi
- [ ] Nâng cấp `EmailProviderDispatcher` duyệt chuỗi `[primary-provider] -> fallback-providers` (loại bỏ trùng lặp, tôn trọng cờ `failover-enabled`).
- [ ] Cài đặt `isFailoverEligible(exception)`: chỉ failover với `401` / `403` / `429` / `5xx` / `ConnectException`, tránh fallback gây gửi trùng hoặc che lỗi dữ liệu `400`.

#### 5.2.3 Hardening `SmtpEmailProvider` (QR Inline CID)
- [ ] Xử lý chuyển ảnh QR `data:image/...` base64 thành inline CID attachment (`cid:ticket-qr`) trong `MimeMessageHelper` để hiển thị chuẩn trên Gmail/Outlook.

#### 5.2.4 Kiểm thử Phase 2 (Failover Scenarios)
- [ ] Case `brevo` thành công $\rightarrow$ trả kết quả ngay, không gọi `smtp`.
- [ ] Case `brevo` lỗi `401` / `503` / `ConnectException` $\rightarrow$ tự động failover sang `smtp` và gửi thành công.
- [ ] Case lỗi dữ liệu `400 Bad Request` $\rightarrow$ không failover sai mục đích.
- [ ] Case toàn bộ chuỗi providers thất bại $\rightarrow$ ném `AppException(ErrorCode.CANNOT_SEND_MAIL)`.

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Lỗi `BeanCreationException` khi chưa cấu hình `spring.mail.host` lúc chạy `SmtpEmailProvider` | Medium | Inject `ObjectProvider<JavaMailSender>` (thay vì inject trực tiếp) hoặc dùng `@ConditionalOnProperty` để app vẫn boot bình thường khi chỉ bật `brevo` hoặc `mock`. |
| Vô tình fallback gửi trùng email nếu provider chính bị **timeout sau khi đã gửi thành công** phía server nhà cung cấp | Medium | Chỉ fallback tự động với các lỗi xác thực/từ chối rõ ràng (`401`, `403`, `429`, `ConnectException`), hoặc cấu hình timeout hợp lý và log rõ để tránh spam. |
| Lỗi không gửi được khi chạy bằng `mock` trên production do quên đổi biến môi trường | High | Giá trị mặc định trong `application.yaml` luôn là `brevo` + fallback `smtp`; `mock` chỉ cấu hình qua profile `local`/`test`. |

---

## 7. Definition of Done (DoD)

### DoD Phase 1 (Strategy Pattern 1 Tầng)
- [x] `EmailServiceImpl` không còn gọi trực tiếp `BrevoClient`, chỉ render template (`CM-000023`) và đẩy `RenderedEmailPayload` qua `EmailProviderDispatcher`.
- [x] Có ít nhất 3 `EmailProviderStrategy` (`brevo`, `smtp`, `mock`) chuyển đổi được ngay qua cấu hình `app.notification.email.primary-provider`.
- [x] Lỗi từ Brevo được log đầy đủ HTTP status và response body; unit tests Phase 1 pass 100%.

### DoD Phase 2 (Automatic Failover)
- [ ] `EmailProviderDispatcher` tự động duyệt chuỗi `primary-provider` $\rightarrow$ `fallback-providers` khi gặp lỗi hợp lệ để failover (`401`, `403`, `429`, `5xx`, `ConnectException`).
- [ ] Có cờ `failover-enabled` và phân loại lỗi để tránh spam/gửi trùng email.
- [ ] Unit tests cho failover (primary success, failover success, non-retryable error, all-fail) pass 100%.
- [ ] Cập nhật trạng thái `CM-000017` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
