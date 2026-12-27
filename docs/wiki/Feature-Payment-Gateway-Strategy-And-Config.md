# Feature: Pluggable Payment Gateway Strategy Pattern & Dynamic Gateway Configuration

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000026 |
| **Category** | Architecture / Design Pattern / Payment Infrastructure |
| **Target Services** | `payment-service`, `core/setting-service`, `frontend/admin-frontend`, `frontend/client-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Prerequisites** | `CM-000022` (Phase 2) |
| **Related Features** | `CM-000014` (Payment Outbox & Events), `CM-000017` (Notification Strategy Pattern) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Chuẩn hóa kiến trúc chọn và cấu hình phương thức thanh toán trong `payment-service` theo mô hình **2 lớp tách bạch**:
1. **Execution Layer — Strategy Pattern (`PaymentGatewayStrategy` + Registry):** Tự động khám phá và điều phối đúng thuật toán tích hợp của từng cổng thanh toán (`VNPAY`, `PAYPAL`, và mở rộng cho `MOMO`, `ZALOPAY`, `CINEPOINT`) theo **Open/Closed Principle**, loại bỏ hoàn toàn `switch-case` cứng.
2. **Policy & Configuration Layer — Gateway Guard & Environment Resolver (`CM-000022`):** Tách trạng thái bật/tắt (`enabled`), chế độ `Sandbox / Live` (`isSandbox`), thời gian chờ thanh toán (`paymentTimeoutSeconds`) và thông số hiển thị ra lớp cấu hình động, bơm vào Strategy khi thực thi thay vì mô hình hóa cấu hình thành các class Strategy riêng biệt.

### 1.2 Design Decision: Dùng Strategy Pattern ở đâu — và KHÔNG dùng ở đâu?

| Bài toán | Dùng Strategy Pattern? | Lý do kiến trúc |
| :--- | :---: | :--- |
| **Khởi tạo giao dịch, ký checksum, verify IPN/callback, refund theo từng cổng** (`VNPAY`, `PAYPAL`, `MOMO`, `ZALOPAY`) | ✅ **Nên dùng** | Mỗi cổng là một họ thuật toán và giao thức khác nhau (VNPay dùng HMAC-SHA512 query string; PayPal dùng REST OAuth2 `APIContext`; MoMo dùng JSON signature SHA256). |
| **Bật / tắt cổng thanh toán từ Admin Settings** (`enabled: true/false`) | ❌ **Không dùng** | Đây là **Policy / Availability Guard** đứng trước khi gọi Strategy, kết hợp với API public để `client-frontend` ẩn/khóa cổng bị tắt. |
| **Chuyển đổi chế độ `Sandbox / Live`** (`isSandbox: true/false`) | ❌ **Không dùng** | Không tạo `VNPaySandboxStrategy` và `VNPayLiveStrategy` (tránh nhân đôi code). Thuật toán ký giống nhau, chỉ khác **bộ cấu hình endpoint & credentials** (`PaymentEnvironment`). |
| **Auto-failover sang cổng khác khi cổng được chọn lỗi** (như Email ở `CM-000017`) | ❌ **Cấm tuyệt đối** | Email failover gửi qua Brevo hay SMTP đều tới hộp thư người dùng. Ngược lại, thanh toán gắn với **ví, thẻ, đơn vị tiền tệ (`VND` vs `USD`) và màn hình QR/redirect** do người dùng tự chọn — hệ thống không được phép tự ý chuyển từ VNPay sang PayPal. |

### 1.3 Background & Current Codebase Gaps
Khi đối chiếu trực tiếp mã nguồn `payment-service` và `admin-frontend`:
1. **Hardcode điều phối trong [`PaymentServiceFactory.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/factory/PaymentServiceFactory.java):** Mặc dù đã có interface [`PaymentService.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/service/PaymentService.java), factory vẫn inject trực tiếp từng bean (`VNPayService`, `PayPalService`), dùng `switch (method)` trong `getService(...)` và `if (params.containsKey(...))` trong `identifyGateway(...)`. Thêm cổng mới phải sửa cả `Factory` lẫn `PaymentController`.
2. **Định cấu hình tĩnh 1 môi trường trong [`VNPayService.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/service/impl/VNPayService.java) & `PaypalConfig.java`:** Các tham số như `tmnCode`, `initPaymentPrefixUrl`, `paymentTimeout`, `APIContext` đang bind cứng bằng `@Value` cho một cặp Sandbox/Live duy nhất tại thời điểm khởi động, chưa hỗ trợ bật/tắt động hay chuyển `isSandbox` từ Admin [`SettingsPage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/SettingsPage.jsx).
3. **Chưa có endpoint truy vấn phương thức khả dụng & lệch danh mục cổng:** [`PaymentController.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/controller/PaymentController.java) chưa có `GET /payments/methods` cho `client-frontend`; đồng thời [`PaymentMethod.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/enums/PaymentMethod.java) mới có `VNPAY`, `PAYPAL`, trong khi [`settingsConstants.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/constants/settingsConstants.js) định nghĩa `vnpay`, `momo`, `zalopay`, `credit_card`, `cinepoint`.

---

## 2. Goals & Success Metrics

- **Open/Closed Principle (OCP) thực thụ:** Bổ sung cổng thanh toán mới (`MOMO`, `ZALOPAY`, `STRIPE`...) chỉ cần thêm 1 `@Service` bean implement `PaymentGatewayStrategy` và cấu hình YAML — **không sửa `PaymentGatewayRegistry` hay `PaymentFacade`**.
- **An toàn luồng tiền & bảo mật secrets:**
  - Tuyệt đối không auto-failover chéo giữa các cổng thanh toán.
  - Không lưu `hashSecret`, `clientSecret`, `privateKey` trong Database hay gửi qua Kafka của `CM-000022`; Database chỉ giữ cờ điều khiển (`enabled`, `isSandbox`, `feePercent`, `paymentTimeoutSeconds`, `displayOrder`).
- **Hiệu năng kiểm tra cấu hình `< 0.1 ms`:** `PaymentFacade` đọc trạng thái bật/tắt và chế độ môi trường từ `AtomicReference<PaymentRuntimeSettings>` trong RAM (đồng bộ qua Redis + Kafka từ `CM-000022`), không gọi HTTP chéo sang `core-app`.
- **Đồng bộ Client $\leftrightarrow$ Admin $\leftrightarrow$ Backend:** Khi Admin tắt một cổng trên `SettingsPage`, Client Checkout tự động ẩn/khóa cổng đó, và Backend chủ động trả mã lỗi rõ ràng (`403` / `400` Gateway Disabled) nếu có request gọi trực tiếp.

---

## 3. Scope (Chia theo 2 Phase)

| Phase | In Scope | Out of Scope |
| :--- | :--- | :--- |
| **Phase 1: Registry-Based Strategy Refactoring (`payment-service`)** | • Tiến hóa `PaymentService` thành `PaymentGatewayStrategy` (hoặc giữ interface chuẩn hóa thêm `method()` & `supportsCallback(Map)`).<br>• Thay `PaymentServiceFactory` hardcode bằng `PaymentGatewayRegistry` tự động thu thập `List<PaymentGatewayStrategy>` vào `EnumMap<PaymentMethod, PaymentGatewayStrategy>`.<br>• Chặn lỗi khởi động sớm (fail-fast) nếu có 2 bean đăng ký trùng `PaymentMethod`.<br>• Chuẩn hóa endpoint callback theo từng cổng + hỗ trợ fallback `identifyGateway` bằng `supportsCallback`.<br>• Bổ sung `GET /payments/methods` trả danh sách cổng từ cấu hình tĩnh/YAML ban đầu.<br>• Unit tests kiểm chứng Registry lookup, `identifyGateway`, và phát hiện trùng key. | • Hot-reload động từ Admin UI DB & Kafka (`CM-000022` — thực hiện ở Phase 2).<br>• Tích hợp SDK thật của MoMo / ZaloPay / CinePoint (chỉ tạo hợp đồng mở rộng sẵn sàng cắm vào).<br>• Outbox & Kafka payment events (`CM-000014`). |
| **Phase 2: Dynamic Gateway Config, Guard & Sandbox/Live Resolver** | • Thêm `PaymentSettingsHolder` (lắng nghe `system.settings.updated` + bootstrap Redis theo `CM-000022`).<br>• Thêm `GatewayAvailabilityGuard` trong `PaymentFacade.createPayment(...)` và `PaymentSettingsController` đọc `enabled`, `paymentTimeoutSeconds`, `feePercent`.<br>• Tái cấu trúc cấu hình VNPay/PayPal sang dạng **Dual Profile (`sandbox` + `live` credentials trong YAML/Secret)** để `VNPayService` / `PayPalService` chọn đúng `GatewayCredentialProfile` theo cờ `isSandbox`.<br>• Đồng bộ danh mục `PaymentMethod` với [`settingsConstants.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/constants/settingsConstants.js) trên Admin & Client Checkout. | • Quản lý hoàn tiền kế toán chi tiết (`CM-000020`).<br>• Tự động định tuyến phí giao dịch thông minh giữa nhiều PSP cùng một loại thẻ (Smart Acquirer Routing). |

---

## 4. Architecture & Technical Design

### 4.1 Kiến trúc tổng thể: Guard + Registry + Strategy + Config Resolver

```mermaid
flowchart TD
    Client["Client Checkout / Booking Service"] -->|"POST /payments/create"| Facade["PaymentFacade"]
    Client -->|"GET /payments/methods"| QueryCtrl["PaymentController"]

    Admin["Admin SettingsPage (CM-000022)"] -->|"system.settings.updated\n(enabled, isSandbox, timeout)"| Holder["PaymentSettingsHolder\n(AtomicReference Snapshot in RAM)"]

    Holder --> QueryCtrl
    Facade -->|"1. Kiểm tra enabled & timeout"| Guard["GatewayAvailabilityGuard"]
    Guard -->|"2. Nếu disabled -> throw GATEWAY_DISABLED"| Err["AppException (400/403)"]
    Guard -->|"3. Lookup theo PaymentMethod"| Registry["PaymentGatewayRegistry\n(EnumMap&lt;PaymentMethod, PaymentGatewayStrategy&gt;)"]

    Registry -->|"VNPAY"| S1["VNPayGatewayStrategy\n(VNPayService)"]
    Registry -->|"PAYPAL"| S2["PayPalGatewayStrategy\n(PayPalService)"]
    Registry -->|"MOMO / ZALOPAY (Mở rộng OCP)"| S3["FutureGatewayStrategy"]

    Holder -.->|"Chọn profile sandbox vs live\nvà timeoutSeconds"| Cred["PaymentGatewayProperties\n(YAML / Env Secrets: sandbox & live)"]
    Cred --> S1
    Cred --> S2
```

#### A. Class Diagram (Cấu trúc Refactor Phase 1 & Phase 2)

```mermaid
classDiagram
    class PaymentFacade {
        -PaymentGatewayRegistry registry
        -GatewayAvailabilityGuard availabilityGuard
        -PaymentRepository paymentRepository
        -BookingClient bookingClient
        -TxService txService
        +createPayment(InitPaymentRequest) InitPaymentResponse
        +handleCallback(PaymentMethod, Map~String, String~) PaymentCallbackResponse
        +handleCallback(Map~String, String~) PaymentCallbackResponse
    }

    class GatewayAvailabilityGuard {
        -PaymentSettingsHolder settingsHolder
        +assertEnabled(PaymentMethod) GatewayPolicySnapshot
        +resolveTimeoutMinutes(PaymentMethod) int
        +isSandbox(PaymentMethod) boolean
    }

    class PaymentGatewayRegistry {
        -Map~PaymentMethod, PaymentGatewayStrategy~ strategies
        +getStrategy(PaymentMethod) PaymentGatewayStrategy
        +identifyGateway(Map~String, String~) PaymentMethod
        +registeredMethods() Set~PaymentMethod~
    }

    class PaymentGatewayStrategy {
        <<interface>>
        +method() PaymentMethod
        +supportsCallback(Map~String, String~) boolean
        +createPayment(InitPaymentRequest, GatewayExecutionContext) InitPaymentResponse
        +handleCallback(Map~String, String~, GatewayExecutionContext) PaymentCallbackResponse
    }

    class GatewayExecutionContext {
        <<record>>
        +boolean sandbox
        +int timeoutSeconds
        +BigDecimal feePercent
    }

    class VNPayService {
        -VNPayProperties properties
        -CryptoService cryptoService
        +method() PaymentMethod
        +supportsCallback(Map~String, String~) boolean
        +createPayment(InitPaymentRequest, GatewayExecutionContext) InitPaymentResponse
        +handleCallback(Map~String, String~, GatewayExecutionContext) PaymentCallbackResponse
    }

    class PayPalService {
        -PayPalProperties properties
        +method() PaymentMethod
        +supportsCallback(Map~String, String~) boolean
        +createPayment(InitPaymentRequest, GatewayExecutionContext) InitPaymentResponse
        +handleCallback(Map~String, String~, GatewayExecutionContext) PaymentCallbackResponse
    }

    PaymentFacade --> PaymentGatewayRegistry
    PaymentFacade --> GatewayAvailabilityGuard
    PaymentGatewayRegistry o-- PaymentGatewayStrategy
    PaymentGatewayStrategy <|.. VNPayService
    PaymentGatewayStrategy <|.. PayPalService
    PaymentGatewayStrategy ..> GatewayExecutionContext
```

---

### 4.2 Luồng Tạo Thanh Toán & Đổi Chế Độ Sandbox / Live (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    participant Client as client-frontend / booking-service
    participant Facade as PaymentFacade
    participant Guard as GatewayAvailabilityGuard
    participant Registry as PaymentGatewayRegistry
    participant Strategy as VNPayService (Strategy)
    participant Props as VNPayProperties (Sandbox & Live Secrets)

    Client->>Facade: createPayment(method=VNPAY, bookingId, amount)
    Facade->>Guard: buildContext(VNPAY)
    alt Cổng đang bị Admin tắt (enabled == false)
        Guard-->>Client: 4xx AppException (PAYMENT_GATEWAY_DISABLED)
    else Cổng đang bật
        Guard-->>Facade: GatewayExecutionContext(sandbox=true, timeoutSeconds=300, feePercent=0)
        Facade->>Registry: getStrategy(VNPAY)
        Registry-->>Facade: VNPayService
        Facade->>Strategy: createPayment(request, ctx)
        Strategy->>Props: resolveProfile(ctx.sandbox()) -> trả Sandbox TmnCode & Secret
        Strategy->>Strategy: Ký HMAC-SHA512 & tính expireDate theo ctx.timeoutSeconds()
        Strategy-->>Facade: InitPaymentResponse(paymentUrl, gateway="VNPAY")
        Facade->>Facade: Lưu Payment(status="PENDING") & gọi BookingClient.updatePayment(...)
        Facade-->>Client: 200 OK (paymentUrl)
    end
```

---

### 4.3 Chi tiết Design Rules cho từng thành phần

1. **`PaymentGatewayRegistry` (thay thế `PaymentServiceFactory`):**
   - Inject `List<PaymentGatewayStrategy> strategyList` qua constructor.
   - Build `EnumMap<PaymentMethod, PaymentGatewayStrategy>` (bắt buộc không cho phép trùng khóa: nếu có 2 implementation cùng trả về `VNPAY`, ném `IllegalStateException` ngay lúc startup).
   - `identifyGateway(Map<String, String> params)` duyệt `strategies.values()` và gọi `strategy.supportsCallback(params)` thay vì hardcode `vnp_TxnRef` hay `PayerID` trong Factory.
   - Giữ lại ưu tiên cho controller biết rõ cổng khi callback có endpoint riêng (`/vnpay/ipn`, `/paypal/callback`), đồng thời vẫn giữ `identifyGateway(params)` cho các webhook tổng quát hoặc legacy route.

2. **`GatewayExecutionContext` (Ranh giới sạch giữa Config và Strategy):**
   - `PaymentGatewayStrategy` **không** inject `PaymentSettingsHolder` trực tiếp vào từng cổng (tránh mọi implementation tự đọc cache rải rác).
   - Thay vào đó, `PaymentFacade` / `GatewayAvailabilityGuard` dựng một bản chụp bất biến `GatewayExecutionContext(sandbox, timeoutSeconds, feePercent)` truyền vào Strategy trong mỗi lần xử lý giao dịch.
   - Việc unit test `VNPayService` / `PayPalService` trở nên cực kỳ đơn giản: chỉ cần truyền `new GatewayExecutionContext(true, 300, BigDecimal.ZERO)` mà không phải mock Redis hay Kafka.

3. **Quản lý `Sandbox / Live` an toàn với Secrets:**
   - **Rule bảo mật quan trọng:** API Key, `tmnCode`, `hashSecret`, PayPal `clientId` & `clientSecret` **không bao giờ lưu trong Database hay truyền qua Kafka**.
   - Trong `application.yaml` / Docker Secrets, mỗi cổng khai báo sẵn 2 profile tĩnh:
     - `payment.vnpay.sandbox.*` và `payment.vnpay.live.*`
     - `payment.paypal.sandbox.*` và `payment.paypal.live.*`
   - Khi Admin bật/tắt switch `Sandbox Test` ↔ `Production Live` trên `SettingsPage`, hệ thống chỉ đồng bộ cờ boolean `isSandbox` (`true`/`false`).
   - Tại runtime, Strategy đọc `isSandbox` từ `GatewayExecutionContext` để chọn cặp `Sandbox` hoặc `Live` credentials tương ứng (và chặn bằng exception nếu Admin bật `Live` nhưng profile `live` chưa được cấu hình credentials!).

---

## 5. Configuration, Enum Sync & API Contracts

### 5.1 Cấu trúc Configuration YAML (`payment-service/src/main/resources/application.yaml`)

```yaml
payment:
  gateways:
    vnpay:
      enabled: true
      sandbox: true
      default-timeout-seconds: 300
      sandbox-credentials:
        tmn-code: ${VNPAY_SANDBOX_TMN_CODE:}
        hash-secret: ${VNPAY_SANDBOX_SECRET:}
        init-payment-url: https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
        return-url: ${VNPAY_SANDBOX_RETURN_URL:http://localhost:5174/payment-result}
      live-credentials:
        tmn-code: ${VNPAY_LIVE_TMN_CODE:}
        hash-secret: ${VNPAY_LIVE_SECRET:}
        init-payment-url: https://pay.vnpay.vn/vpcpay.html
        return-url: ${VNPAY_LIVE_RETURN_URL:}
    paypal:
      enabled: true
      sandbox: true
      sandbox-credentials:
        client-id: ${PAYPAL_SANDBOX_CLIENT_ID:}
        client-secret: ${PAYPAL_SANDBOX_CLIENT_SECRET:}
        mode: sandbox
      live-credentials:
        client-id: ${PAYPAL_LIVE_CLIENT_ID:}
        client-secret: ${PAYPAL_LIVE_CLIENT_SECRET:}
        mode: live
```

### 5.2 Đồng bộ `PaymentMethod` Enum với Admin Settings (`settingsConstants.js`)

| `PaymentMethod` Enum | Mã UI (`settingsConstants.js`) | Trạng thái hỗ trợ Strategy | Ghi chú tích hợp |
| :--- | :--- | :---: | :--- |
| `VNPAY` | `vnpay` (`VNPAY`) | ✅ Phase 1 | Đã có [`VNPayService.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/service/impl/VNPayService.java) |
| `PAYPAL` | `paypal` (`PAYPAL`) | ✅ Phase 1 | Đã có [`PayPalService.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/service/impl/PayPalService.java) (bổ sung vào `settingsConstants.js` hoặc gộp nhóm Quốc tế) |
| `MOMO` | `momo` (`MOMO`) | 🔵 Mở rộng sau | Chỉ cần thêm `@Service MoMoGatewayStrategy`, Registry tự nhận |
| `ZALOPAY` | `zalopay` (`ZALOPAY`) | 🔵 Mở rộng sau | Chỉ cần thêm `@Service ZaloPayGatewayStrategy`, Registry tự nhận |
| `CINEPOINT` | `cinepoint` (`CINEPOINT`) | 🔵 Mở rộng sau | Phối hợp `core/profile-service` trừ điểm hội viên (`CM-000022` loyalty rules) |

> [!NOTE]
> Tại Phase 1, nếu Admin cấu hình bật `MOMO` / `ZALOPAY` trong UI nhưng Backend chưa có implementation `PaymentGatewayStrategy` tương ứng, endpoint `GET /payments/methods` sẽ kiểm tra chéo **cả `enabled == true` lẫn `registry.supports(method)`** trước khi trả về cho Client, đảm bảo Client không bao giờ hiển thị cổng chưa cài đặt Strategy.

### 5.3 Public API Endpoint mới (`PaymentController`)

| Method | Path | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/payments/methods` | Public / Client | Trả danh sách các phương thức thanh toán **đang bật (`enabled=true`) VÀ đã có Strategy đăng ký trong `PaymentGatewayRegistry`** (`code`, `name`, `badge`, `feePercent`, `sandbox`), kèm `paymentTimeoutSeconds` chung. |

#### Sample Response `GET /api/v1/payment/payments/methods`
```json
{
  "status": "Success",
  "code": 1000,
  "data": {
    "paymentTimeoutSeconds": 300,
    "methods": [
      {
        "method": "VNPAY",
        "name": "VNPay-QR / Thẻ ATM",
        "badge": "Phổ biến nhất",
        "feePercent": 0,
        "sandbox": true
      },
      {
        "method": "PAYPAL",
        "name": "PayPal Express Checkout",
        "badge": "Quốc tế",
        "feePercent": 1.5,
        "sandbox": true
      }
    ]
  }
}
```

---

## 6. Failure Modes, Security & Edge Cases

1. **Tắt cổng thanh toán khi có giao dịch đang `PENDING`:**
   - **Rule:** `GatewayAvailabilityGuard` chỉ chặn **`createPayment(...)`** (khởi tạo đơn mới). Luồng **`handleCallback(...)`** (IPN/webhook hoàn tất cho đơn đã mở trước đó vài phút) **vẫn phải được xử lý bình thường** để không làm mất tiền của khách vừa thanh toán xong đúng lúc Admin tắt cổng.
2. **Đổi chế độ `Sandbox` $\leftrightarrow$ `Live` khi đang có đơn `PENDING`:**
   - Nếu có thể, lưu cờ `sandbox` (`boolean`) vào entity `Payment` lúc khởi tạo (`PENDING`) để khi IPN/callback trả về vẫn dùng đúng cặp `Secret`/`APIContext` lúc tạo giao dịch để verify chữ ký, tránh verify chữ ký Sandbox bằng Secret Live và ngược lại.
3. **Thiếu credentials cho môi trường `Live`:**
   - Khi `ctx.sandbox() == false` mà `live-credentials` rỗng, Strategy phải fail rõ ràng với `ErrorCode.PAYMENT_GATEWAY_MISCONFIGURED` và log cảnh báo `ERROR` (không fallback ngầm về Sandbox vì cực kỳ nguy hiểm trên Production!).
4. **Trùng cấu hình Callback:**
   - Ưu tiên truyền trực tiếp `PaymentMethod` từ endpoint riêng (`/vnpay/ipn` $\rightarrow$ `PaymentMethod.VNPAY`, `/paypal/callback` $\rightarrow$ `PaymentMethod.PAYPAL`), dùng `identifyGateway(params)` chỉ làm phương án phụ cho unified callback.

---

## 7. Implementation Roadmap & Verification Plan

### Phase 1: Refactor Strategy & Registry trong `payment-service` (Không phụ thuộc DB mới)
- [ ] Chuẩn hóa [`PaymentService.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/service/PaymentService.java) (hoặc đổi tên thành `PaymentGatewayStrategy`) bổ sung `PaymentMethod method()`, `boolean supportsCallback(Map<String, String> params)` và `GatewayExecutionContext`.
- [ ] Thay `switch` cứng trong [`PaymentServiceFactory.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/factory/PaymentServiceFactory.java) bằng `PaymentGatewayRegistry` dùng `List<PaymentGatewayStrategy>` $\rightarrow$ `EnumMap` với duplicate guard.
- [ ] Tạo `GatewayAvailabilityGuard` + `PaymentGatewayProperties` đọc cấu hình mặc định từ `application.yaml` (fallback an toàn khi chưa triển khai `CM-000022`).
- [ ] Bổ sung `GET /payments/methods` trong [`PaymentController.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/controller/PaymentController.java) và truyền rõ `PaymentMethod` vào `PaymentFacade.handleCallback(...)`.
- [ ] Viết Unit Tests cho `PaymentGatewayRegistry`, `GatewayAvailabilityGuard`, `VNPayService`, `PayPalService`.

### Phase 2: Dynamic Hot Reload (`CM-000022`) & Multi-Profile Credentials
- [ ] Tạo `PaymentSettingsHolder` (`AtomicReference<PaymentSettingsSnapshot>`) trong `payment-service`: đọc Redis lúc khởi động (`@PostConstruct`) và lắng nghe Kafka `system.settings.updated` (section `PAYMENT`).
- [ ] Mở rộng `VNPayProperties` & `PayPalConfig` sang dual-profile (`sandbox-credentials` vs `live-credentials`); lưu cờ `sandbox` trên entity [`Payment.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/payment-service/src/main/java/com/cinemeow/payment_service/entity/Payment.java) để verify callback đúng môi trường lúc tạo.
- [ ] Đồng bộ danh mục cổng giữa [`settingsConstants.js`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/constants/settingsConstants.js) (`PAYPAL`, `VNPAY`, `MOMO`, `ZALOPAY`, `CINEPOINT`) và `client-frontend` màn hình checkout.
- [ ] Kiểm thử end-to-end: Admin tắt `VNPAY` hoặc chuyển `Sandbox` $\rightarrow$ Client checkout cập nhật ngay qua `GET /payments/methods` và `POST /payments/create` áp dụng tức thì không cần restart `payment-service`.
