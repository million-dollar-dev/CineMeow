# Feature: Unified Standard HTTP Status & Error Handling Refactoring

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000029 |
| **Category** | Cross-Cutting Architecture / REST Standards / Refactoring |
| **Target Services** | `core/common`, `auth-service`, `booking-service`, `payment-service`, `notification-service`, `analytics-service`, `transaction-service`, `api-gateway`, `frontend/client-frontend`, `frontend/admin-frontend` |
| **Status** | 🟢 Live |
| **Priority** | P1 - High |
| **Prerequisites** | `CM-000001` |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview & Decision

### 1.1 Quyết định kiến trúc: Chỉ dùng Chuẩn HTTP Status Code (Bỏ Business Status Code)
Thay vì duy trì các mã số nghiệp vụ tự đặt rời rạc hoặc chồng chéo (`1000`, `1001`, `1004`, `10045`, `4041`, `9999`...), toàn bộ hệ thống **CineMeow** sẽ chuẩn hóa về **duy nhất chuẩn HTTP Status Code quốc tế (RFC 9110 / Spring `HttpStatus`)**:

- **Loại bỏ hoàn toàn `int code` nghiệp vụ tự quy ước** ra khỏi `ErrorCode` enum ở mọi microservice (`core/common`, `auth-service`, `booking-service`, `payment-service`, `notification-service`...).
- **HTTP Status Code ở tầng Response Header là nguồn chân lý duy nhất (Single Source of Truth)**: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `429`, `500`, `502`, `503`.
- Trong JSON body (`BaseResponse<T>`), trường `code` (nếu giữ lại cho đồng bộ log/client) phản ánh **chính xác giá trị số của HTTP Status** (`200`, `400`, `401`, `403`, `404`, `409`, `429`, `500`...) thay cho mã `1000` / `9999` / `10045`; kèm tùy chọn trường `error` là tên hằng số enum (`"SEAT_SINGLE_GAP_VIOLATED"`, `"SHOWTIME_OVERLAPPED"`) khi cần Frontend xử lý rẽ nhánh UI đặc thù mà không phải bảo trì bảng mã số.

### 1.2 Audit các lỗi sai chuẩn HTTP hiện tại trong codebase
Qua kiểm tra thực tế 5 module (`core/common`, `auth-service`, `booking-service`, `payment-service`, `notification-service`) và frontend:

1. **Lẫn lộn `401 Unauthorized`, `403 Forbidden` và `400 Bad Request`:**
   - Cả 5 file `ErrorCode.java` đều khai báo `UNAUTHENTICATED(403, "Access denied", HttpStatus.UNAUTHORIZED)` (mã `403` nhưng HTTP trả `401`, message lại ghi `"Access denied"`).
   - Cả 5 `GlobalExceptionHandler.java` import nhầm **`java.nio.file.AccessDeniedException`** thay vì `org.springframework.security.access.AccessDeniedException`.
   - `handlingAccessDenied` ở `auth-service`, `booking-service`, `payment-service`, `notification-service` đang trả **`ResponseEntity.badRequest()` (HTTP `400`)**, còn ở `core/common` lại trả **`HttpStatus.UNAUTHORIZED` (HTTP `401`)** — đều sai chuẩn (đúng phải là **`403 Forbidden`**).
2. **Trùng lặp và rối loạn mã business code:**
   - `1001` dùng chung cho hơn 10 lỗi khác nhau (`INVALID_KEY`, `USER_NOT_EXISTED`, `BRAND_NOT_EXISTED`, `CANNOT_SEND_MAIL`, `TICKET_PRICE_NOT_EXISTED`...).
   - `10045` dùng chung cho cả `404` (`SEAT_NOT_EXISTED`, `SHOWTIME_NOT_EXISTED`, `FNB_ITEM_NOT_EXISTED`) lẫn `400` (`SEAT_NOT_AVAILABLE`, `SEAT_NOT_LOCKED`).
3. **Sai HTTP Status cho bản chất lỗi:**
   - `payment-service`: `BOOKING_NOT_FOUND(4041, "Booking is not found", HttpStatus.BAD_REQUEST)` trả `400` thay vì `404 NOT_FOUND`.
   - `DataIntegrityViolationException`: chỉ `core/common` bắt; `booking-service`, `auth-service`, `payment-service` để rơi vào `Exception.class` thành **`500 Internal Server Error`** và rò rỉ raw `exception.getMessage()`.
   - `HttpMessageNotReadableException` / `MethodArgumentTypeMismatchException`: chưa được bắt ở `GlobalExceptionHandler` $\rightarrow$ bị biến thành `500` thay vì `400 Bad Request`.
4. **Hành vi `GlobalExceptionHandler` & message thiếu đồng nhất:**
   - `auth-service`, `payment-service`, `notification-service` bỏ qua custom message truyền qua `AppException(errorCode, message)`.
   - Tồn tại lỗi chính tả và trộn ngôn ngữ: `"VnPay singing failure"`, `"Seat not lock"`, `"Send email fail"`, trộn Anh–Việt trong `core/common`.
5. **Ràng buộc ở Frontend:**
   - Tất cả service RTK Query (`client-frontend` & `admin-frontend`) hiện chỉ đọc `response.data` trong `transformResponse` và bắt `result.error.status === 401` ở `rootApi.js`.
   - Điểm duy nhất đang phụ thuộc magic number là [`BookingPage.jsx`](../../frontend/client-frontend/src/pages/BookingPage.jsx) (`errorCode === 1088 || errorCode === 1090`).

---

## 2. Chuẩn HTTP Status Code Cho Hệ Thống CineMeow

### 2.1 Nhóm `2xx` — Success
| HTTP Status | Spring `HttpStatus` | Ý nghĩa & Áp dụng tại CineMeow |
| :---: | :--- | :--- |
| **`200`** | `HttpStatus.OK` | Request thành công (GET lấy dữ liệu, PUT/PATCH cập nhật có trả body, POST action tính toán/đếm/search). |
| **`201`** | `HttpStatus.CREATED` | Tạo mới tài nguyên thành công (khuyến nghị cho `POST /bookings`, `POST /movies`, `POST /reviews`...). |
| **`204`** | `HttpStatus.NO_CONTENT` | Xóa tài nguyên (`DELETE`) hoặc cập nhật `void` không cần response body. |

### 2.2 Nhóm `4xx` — Client Errors
| HTTP Status | Spring `HttpStatus` | Ý nghĩa chuẩn REST | Áp dụng cụ thể tại CineMeow |
| :---: | :--- | :--- | :--- |
| **`400`** | `HttpStatus.BAD_REQUEST` | Request sai cú pháp, thiếu/sai `@Valid`, hoặc vi phạm rule đầu vào nghiệp vụ. | `VALIDATION_ERROR`, `PARSE_ERROR`, `INVALID_SEAT`, `SHOWTIME_NOT_AVAILABLE`, `QR_INVALID`, `SEAT_SINGLE_GAP_VIOLATED`, `SEAT_COUPLE_PAIR_INCOMPLETE`, `ACTIVE_CODE_INVALID`, `ROOM_CAPACITY_EXCEED`, `INVALID_PAYMENT_REQUEST`, `REVIEW_INVALID_STATUS`. |
| **`401`** | `HttpStatus.UNAUTHORIZED` | Chưa đăng nhập hoặc thông tin xác thực không hợp lệ / hết hạn. | `UNAUTHENTICATED`, `INVALID_JWT`, `REFRESH_TOKEN_INVALID` *(kích hoạt auto-refresh token trên `rootApi.js`)*. |
| **`403`** | `HttpStatus.FORBIDDEN` | Đã xác thực nhưng không có quyền thực hiện hành động / sở hữu tài nguyên. | `ACCESS_DENIED` (`Spring AccessDeniedException`), `REVIEW_UNAUTHORIZED`. |
| **`404`** | `HttpStatus.NOT_FOUND` | Tài nguyên đích không tồn tại trong DB. | `USER_NOT_EXISTED`, `ROLE_NOT_EXISTED`, `PERMISSION_NOT_EXISTED`, `TOKEN_NOT_FOUND`, `PROFILE_NOT_FOUND`, `MOVIE_NOT_FOUND`, `GENRE_NOT_FOUND`, `BRAND_NOT_EXISTED`, `CINEMA_NOT_EXISTED`, `ROOM_NOT_EXISTED`, `SEAT_NOT_EXISTED`, `FNB_ITEM_NOT_EXISTED`, `SHOWTIME_NOT_EXISTED`, `PROMOTION_NOT_EXISTED`, `REVIEW_NOT_EXISTED`, `BOOKING_NOT_EXISTED`, `TICKET_PRICE_NOT_EXISTED`, `BOOKING_NOT_FOUND` (`payment`). |
| **`405`** | `HttpStatus.METHOD_NOT_ALLOWED` | HTTP method hoặc phương thức không được hỗ trợ trên endpoint/resource. | `PAYMENT_METHOD_NOT_ALLOWED` *(hoặc chuyển về `400` nếu kiểm tra payload `paymentMethod` JSON)*. |
| **`409`** | `HttpStatus.CONFLICT` | Xung đột trạng thái hiện tại của tài nguyên, trùng lặp unique key, hoặc tranh chấp đồng thời. | `SHOWTIME_OVERLAPPED`, `REVIEW_ALREADY_EXISTS`, `SEAT_NOT_AVAILABLE` (ghế đã bị người khác đặt/giữ), `SEAT_NOT_LOCKED`, Duplicate key từ `DataIntegrityViolationException`. |
| **`429`** | `HttpStatus.TOO_MANY_REQUESTS` | Vượt quá giới hạn tần suất request. | `RATE_LIMIT_EXCEEDED` (Rate Limiter của `analytics-service` `CM-000028` hoặc API Gateway). |

### 2.3 Nhóm `5xx` — Server & Downstream Errors
| HTTP Status | Spring `HttpStatus` | Ý nghĩa chuẩn REST | Áp dụng cụ thể tại CineMeow |
| :---: | :--- | :--- | :--- |
| **`500`** | `HttpStatus.INTERNAL_SERVER_ERROR` | Lỗi nội bộ không mong muốn hoặc lỗi hạ tầng nội tại của service. | `UNCATEGORIZED_EXCEPTION`, `QR_GENERATION_FAILED`, `VNPAY_SIGNING_FAILED`, `PAYMENT_UNKNOWN_ERROR`. |
| **`502`** | `HttpStatus.BAD_GATEWAY` | Dịch vụ trung gian/bên thứ ba (VNPay, PayPal, SMTP) trả lỗi hoặc phản hồi không hợp lệ. | `VNPAY_PAYMENT_FAILED`, `PAYPAL_PAYMENT_FAILED`, `CANNOT_SEND_MAIL`. |
| **`503`** | `HttpStatus.SERVICE_UNAVAILABLE` | Service đích tạm thời quá tải hoặc đang bảo trì/circuit-breaker mở. | Lỗi kết nối liên service / downstream timeout. |

---

## 3. Cấu Trúc Code & JSON Chuẩn (Không Còn Business Status Code)

### 3.1 Cấu trúc `BaseErrorCode` & `ErrorCode` mới
Loại bỏ trường `int code`. Mỗi `ErrorCode` chỉ cần **2 thuộc tính**: `HttpStatus status` và `String message` (kèm tên enum tự thân qua `name()` nếu cần log/debug):

```java
public interface BaseErrorCode {
    HttpStatus getStatus();
    String getMessage();
    String name(); // Tự có ở mọi Java enum
}
```

Ví dụ `ErrorCode` sau refactor:
```java
@Getter
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public enum ErrorCode implements BaseErrorCode {
    UNCATEGORIZED_EXCEPTION(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected internal error occurred"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication is required"),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "You do not have permission to access this resource"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Validation failed"),
    PARSE_ERROR(HttpStatus.BAD_REQUEST, "Malformed request payload"),
    DATA_INTEGRITY_VIOLATION(HttpStatus.CONFLICT, "Data integrity violation"),
    BOOKING_NOT_EXISTED(HttpStatus.NOT_FOUND, "Booking not found"),
    SEAT_NOT_AVAILABLE(HttpStatus.CONFLICT, "Selected seat is already reserved or booked"),
    SEAT_SINGLE_GAP_VIOLATED(HttpStatus.BAD_REQUEST, "Cannot leave a single isolated empty seat"),
    SEAT_COUPLE_PAIR_INCOMPLETE(HttpStatus.BAD_REQUEST, "Couple seats must be selected together as a pair"),
    ;

    HttpStatus status;
    String message;
}
```

### 3.2 Chuẩn hóa `BaseResponse<T>` theo HTTP Status
`BaseResponse<T>` bỏ default `code = 1000`. Khi phản hồi:
- `code` (nếu giữ lại cho nhất quán schema JSON hiện tại) **luôn bằng `HttpStatus.value()`** (`200`, `400`, `401`, `403`, `404`, `409`, `429`, `500`, `502`).
- Thêm field `String error;` (`@JsonInclude(NON_NULL)`) **chỉ xuất hiện khi lỗi** (chứa `errorCode.name()`, ví dụ `"SEAT_SINGLE_GAP_VIOLATED"`), giúp Frontend hoặc QA phân biệt chi tiết hai lỗi cùng HTTP `400`/`409` mà **không cần bất kỳ con số business code nào**.

```json
// Success — HTTP 200 OK
{
  "status": "Success",
  "code": 200,
  "data": { ... },
  "timestamp": "2027-01-01T13:05:00.000+0700"
}

// Validation Error — HTTP 400 Bad Request
{
  "status": "Error",
  "code": 400,
  "error": "VALIDATION_ERROR",
  "message": "Validation failed",
  "data": {
    "email": "must be a well-formed email address"
  },
  "timestamp": "2027-01-01T13:05:00.000+0700"
}

// Business Rule Error — HTTP 400 Bad Request / HTTP 409 Conflict
{
  "status": "Error",
  "code": 400,
  "error": "SEAT_SINGLE_GAP_VIOLATED",
  "message": "Cannot leave a single isolated empty seat",
  "timestamp": "2027-01-01T13:05:00.000+0700"
}
```

> [!TIP]
> Nếu về sau muốn tiến tới chuẩn Spring Boot 3 thuần túy hơn nữa (không dùng wrapper `BaseResponse` cho lỗi), cấu trúc trên chuyển đổi sang **RFC 9457 `ProblemDetail`** rất dễ vì chỉ dùng HTTP Status + string identifier. Giữ `BaseResponse<T>` với `code = httpStatus.value()` giúp **0% rủi ro gãy `transformResponse: (res) => res.data`** đang dùng ở cả `client-frontend` và `admin-frontend`.

---

## 4. Bảng Mapping Đưa Toàn Bộ Service Về Chuẩn HTTP

| Service | Error Enum | HTTP Status Cũ | HTTP Status Chuẩn Mới | Message Chuẩn (English) |
| :--- | :--- | :---: | :---: | :--- |
| **All** | `UNCATEGORIZED_EXCEPTION` | `500` (`code: 9999`) | **`500 INTERNAL_SERVER_ERROR`** | `"An unexpected internal error occurred"` |
| **All** | `UNAUTHENTICATED` | `401` (`code: 403`) | **`401 UNAUTHORIZED`** | `"Authentication is required"` |
| **All** | `ACCESS_DENIED` *(Mới)* | `400` / `401` (`nio AccessDenied`) | **`403 FORBIDDEN`** | `"You do not have permission to access this resource"` |
| **All** | `VALIDATION_ERROR` | `400` (`code: 400/1002`) | **`400 BAD_REQUEST`** | `"Validation failed"` |
| **All** | `PARSE_ERROR` | `500` / `400` | **`400 BAD_REQUEST`** | `"Malformed request payload"` |
| **All** | `DATA_INTEGRITY_VIOLATION` | `500` / `400` | **`409 CONFLICT`** *(duplicate)* / **`400 BAD_REQUEST`** | `"Data integrity violation"` |
| `auth` | `INVALID_JWT`, `REFRESH_TOKEN_INVALID` | `401` / `400` | **`401 UNAUTHORIZED`** | `"Invalid or expired token"` |
| `auth` | `USER_NOT_EXISTED`, `ROLE_NOT_EXISTED`, `PERMISSION_NOT_EXISTED`, `TOKEN_NOT_FOUND` | `404` | **`404 NOT_FOUND`** | `"<Resource> not found"` |
| `auth` | `ACTIVE_CODE_INVALID` | `400` | **`400 BAD_REQUEST`** | `"Activation link has expired or already been used"` |
| `core` | `MOVIE_NOT_FOUND`, `GENRE_NOT_FOUND`, `PROFILE_NOT_FOUND`, `BRAND_NOT_EXISTED`, `CINEMA_NOT_EXISTED`, `ROOM_NOT_EXISTED`, `SEAT_NOT_EXISTED`, `FNB_ITEM_NOT_EXISTED`, `SHOWTIME_NOT_EXISTED`, `PROMOTION_NOT_EXISTED`, `REVIEW_NOT_EXISTED` | `404` | **`404 NOT_FOUND`** | `"<Resource> not found"` |
| `core` | `SHOWTIME_OVERLAPPED`, `REVIEW_ALREADY_EXISTS` | `409` | **`409 CONFLICT`** | Chuẩn hóa tiếng Anh đồng nhất |
| `core` | `REVIEW_UNAUTHORIZED` | `403` | **`403 FORBIDDEN`** | `"You are not allowed to modify or delete this review"` |
| `core` | `ROOM_CAPACITY_EXCEED`, `SEAT_UPDATE_FAILED`, `REVIEW_INVALID_STATUS` | `400` | **`400 BAD_REQUEST`** | Chuẩn hóa tiếng Anh đồng nhất |
| `booking` | `BOOKING_NOT_EXISTED`, `TICKET_PRICE_NOT_EXISTED`, `SEAT_NOT_EXISTED` | `404` | **`404 NOT_FOUND`** | `"<Resource> not found"` |
| `booking` | `INVALID_SEAT`, `SHOWTIME_NOT_AVAILABLE`, `QR_INVALID`, `SEAT_SINGLE_GAP_VIOLATED`, `SEAT_COUPLE_PAIR_INCOMPLETE` | `400` | **`400 BAD_REQUEST`** | Giữ message rõ ràng, sửa typo nếu có |
| `booking` | `SEAT_NOT_AVAILABLE`, `SEAT_NOT_LOCKED` | `400` | **`409 CONFLICT`** | `"Seat is already reserved or booked"` / `"Seat hold expired"` |
| `booking` | `QR_GENERATION_FAILED` | `500` | **`500 INTERNAL_SERVER_ERROR`** | `"Failed to generate QR code"` |
| `payment` | `BOOKING_NOT_FOUND` | **`400`** *(Sai!)* | **`404 NOT_FOUND`** | `"Booking not found"` |
| `payment` | `INVALID_PAYMENT_REQUEST` | `400` | **`400 BAD_REQUEST`** | `"Invalid payment request"` |
| `payment` | `PAYMENT_METHOD_NOT_ALLOWED` | `405` | **`400 BAD_REQUEST`** *(hoặc `405`)* | `"Payment method is not supported"` |
| `payment` | `VNPAY_SIGNING_FAILED`, `PAYMENT_UNKNOWN_ERROR` | `400` / `500` | **`500 INTERNAL_SERVER_ERROR`** | `"VNPay signature generation failed"` |
| `payment` | `VNPAY_PAYMENT_FAILED`, `PAYPAL_PAYMENT_FAILED` | `400` | **`502 BAD_GATEWAY`** | `"Payment gateway processing failed"` |
| `notification` | `CANNOT_SEND_MAIL` | `400` | **`502 BAD_GATEWAY`** | `"Failed to send email notification"` |
| `analytics` | `RATE_LIMIT_EXCEEDED` (`CM-000028`) | — | **`429 TOO_MANY_REQUESTS`** | `"Too many requests. Please slow down."` |

---

## 5. Chuẩn Hóa `GlobalExceptionHandler` Trên Toàn Bộ Services

Mỗi service vẫn giữ `GlobalExceptionHandler` riêng (để độc lập build/deploy), nhưng phải triển khai đồng bộ đúng 6 handler chuẩn sau:

1. **`AppException`** $\rightarrow$ `ResponseEntity.status(errorCode.getStatus())` với `code = errorCode.getStatus().value()`, `error = errorCode.name()`, ưu tiên `exception.getMessage()` nếu được truyền custom.
2. **`MethodArgumentNotValidException`** $\rightarrow$ **`400 Bad Request`**, `error = "VALIDATION_ERROR"`, `message = "Validation failed"`, `data = Map<field, message>`.
3. **`HttpMessageNotReadableException` & `MethodArgumentTypeMismatchException`** $\rightarrow$ **`400 Bad Request`**, `error = "PARSE_ERROR"`.
4. **`org.springframework.security.access.AccessDeniedException`** $\rightarrow$ **`403 Forbidden`**, `error = "ACCESS_DENIED"` *(tuyệt đối sửa import nhầm `java.nio.file.AccessDeniedException`!)*.
5. **`DataIntegrityViolationException`** $\rightarrow$ **`409 Conflict`** nếu là unique/exclusion violation (như `exclude_overlapping_showtimes`, `uq_reviews_user_movie`), **`400 Bad Request`** với các constraint còn lại.
6. **`Exception.class` (Fallback)** $\rightarrow$ **`500 Internal Server Error`**, `error = "UNCATEGORIZED_EXCEPTION"`, log đầy đủ stacktrace ở server, không leak raw SQL/internal message ở production.

---

## 6. Đồng Bộ Frontend (`client-frontend` & `admin-frontend`)

```mermaid
flowchart LR
    BE["Backend Response\nHTTP Status + error enum name"] -->|"HTTP 200 / 201"| Data["RTK Query\nresponse.data"]
    BE -->|"HTTP 401"| Refresh["rootApi.js\nRefresh Access Token"]
    BE -->|"HTTP 403"| Forbidden["Toast / Redirect\nAccess Denied"]
    BE -->|"HTTP 400 / 409\nerror: SEAT_SINGLE_GAP_VIOLATED"| BookingUI["BookingPage.jsx\nHighlight Seat & Reload Map"]
```

- **Tại [`BookingPage.jsx`](../../frontend/client-frontend/src/pages/BookingPage.jsx) (dòng 435–439):**
  - Bỏ kiểm tra magic number `1088` / `1090`.
  - Đổi sang kiểm tra theo `backendError?.status` và `backendError?.data?.error`:
    ```js
    const httpStatus = backendError?.status;
    const errorKey = backendError?.data?.error;
    const isSeatRuleError =
        errorKey === "SEAT_SINGLE_GAP_VIOLATED" ||
        errorKey === "SEAT_COUPLE_PAIR_INCOMPLETE" ||
        errorKey === "SEAT_NOT_AVAILABLE" ||
        ((httpStatus === 400 || httpStatus === 409) && errorMessage?.toLowerCase()?.includes("seat"));
    ```
- **Tại [`rootApi.js`](../../frontend/admin-frontend/src/services/rootApi.js) & [`rootApi.js`](../../frontend/client-frontend/src/services/rootApi.js):**
  - Giữ nguyên bắt `result.error.status === 401` để refresh token (nay sẽ hoạt động chính xác hơn vì `UNAUTHENTICATED` và `INVALID_JWT` đều trả đúng `401`, còn thiếu quyền trả `403` không gây refresh token nhầm).

---

## 7. Implementation Roadmap (3 Phases)

- [x] **Phase 1 — Chuẩn hóa `BaseResponse`, `BaseErrorCode` & `GlobalExceptionHandler`:**
  - Cập nhật `BaseResponse`: `code` mặc định `200` (`HttpStatus.OK.value()`), thêm `error` (nullable).
  - Bỏ `int code` khỏi `ErrorCode` ở `core/common`, `auth-service`, `booking-service`, `payment-service`, `notification-service`; thay bằng `HttpStatusCode statusCode`.
  - Sửa `java.nio.file.AccessDeniedException` $\rightarrow$ `org.springframework.security.access.AccessDeniedException` (trả `403`) ở `auth-service`, tách `UNAUTHENTICATED` (`401`) vs `ACCESS_DENIED` (`403`), và loại bỏ `java.nio.file.AccessDeniedException` handler nhầm ở các service không dùng Spring Security.
- [x] **Phase 2 — Sửa đúng HTTP Status cho từng nghiệp vụ:**
  - Fix `BOOKING_NOT_FOUND` (`payment-service`) sang `404`; các lỗi `SEAT_NOT_AVAILABLE`, `SEAT_NOT_LOCKED`, `SHOWTIME_OVERLAPPED`, `REVIEW_ALREADY_EXISTS` dùng `409`; lỗi gateway thanh toán/mail dùng `502`; thêm handler `HttpMessageNotReadableException` (`400`) và `DataIntegrityViolationException` (`409`/`400`) trên mọi service có DB.
  - Chuẩn hóa message tiếng Anh sạch sẽ, sửa toàn bộ lỗi chính tả.
- [x] **Phase 3 — Đồng bộ Frontend & Verification:**
  - Cập nhật `BookingPage.jsx` dùng `error` string + HTTP status `400`/`409` thay `1088`/`1090`.
  - Bổ sung unit test `GlobalExceptionHandlerTest` (`core/common`, `auth-service`), chạy compile 16/16 module, unit test và build `client-frontend` pass.
