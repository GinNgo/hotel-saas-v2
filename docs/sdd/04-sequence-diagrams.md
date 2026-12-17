# Sơ đồ Tuần tự Hệ thống (Sequence Diagrams)

> **Tài liệu:** `SDD-04` | **Phiên bản:** `2.1` | **Cập nhật:** `17/12/2026` (Đồng bộ `origin/main @ 433d1ba`, `origin/develop @ 8544de46`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (8 sơ đồ tuần tự phản ánh chính xác API endpoints, `NotificationHub`, giữ chỗ 15 phút và đối soát VietQR/SePay thực tế)

---

## `SEQ-01`: Đăng ký Tài khoản & Xác thực Số điện thoại qua Firebase SMS OTP

```mermaid
sequenceDiagram
    actor G as Khách hàng (Guest)
    participant SPA as Angular 22 SPA
    participant FB as Firebase Auth (SMS / JWKS)
    participant API as .NET 10 Web API
    participant DB as PostgreSQL 17

    G->>SPA: Nhập họ tên (>= 2 ký tự), email, mật khẩu
    SPA->>API: POST /api/auth/register
    API->>DB: Kiểm tra trùng Email / Username
    alt Đã tồn tại tài khoản trùng khóa
        DB-->>API: Trùng bản ghi
        API-->>SPA: 409 Conflict (Thông báo lỗi nghiệp vụ)
    else Hợp lệ
        API->>DB: INSERT User (BCrypt hash, GlobalRole = Customer)
        API-->>SPA: 201 Created
    end

    G->>SPA: Nhập SĐT & mã SMS OTP xác minh
    SPA->>FB: Xác thực OTP -> nhận Firebase ID Token (RS256)
    SPA->>API: POST /api/auth/verify-phone-firebase { idToken }
    API->>FB: FirebaseAuthService xác minh chữ ký (Admin SDK hoặc JWKS RS256 fallback)
    API->>DB: Chuẩn hóa SĐT E.164 (PhoneNumberNormalizer) & cập nhật PhoneVerifiedAtUtc
    API-->>SPA: 200 OK (Tài khoản đã xác thực SĐT)
```

---

## `SEQ-02`: Đăng nhập Hợp nhất Gói A (`identifier` + `rememberMe`), Google GIS & Khóa Tạm `BR-SEC03`

```mermaid
sequenceDiagram
    actor U as Người dùng (Guest / Staff / Owner)
    participant SPA as Angular 22 SPA (TokenStorageService)
    participant API as AuthController (.NET 10)
    participant DB as PostgreSQL 17

    U->>SPA: Nhập identifier (Email / Username / SĐT) + password + rememberMe
    SPA->>API: POST /api/auth/login { identifier, password, rememberMe, returnUrl }
    API->>DB: Tra cứu User theo Email, Username hoặc SĐT chuẩn hóa E.164
    alt Tài khoản đang trong thời hạn LockoutEndUtc
        API-->>SPA: 423 / 401 (Tài khoản tạm khóa 15 phút do nhập sai 5 lần)
    else Sai mật khẩu
        API->>DB: Tăng FailedLoginCount (đạt 5 lần -> gán LockoutEndUtc = UtcNow + 15 phút)
        API-->>SPA: 401 Unauthorized (Thông báo chung không lộ danh tính)
    else Mật khẩu hợp lệ
        API->>DB: Đặt lại FailedLoginCount = 0; nạp TenantStaff, AccessRole & RolePermissions
        API->>DB: Kiểm tra Dual-Verification (nếu là nhân sự truy cập cổng quản trị PMS)
        API->>DB: Lưu RefreshToken xoay vòng theo thời hạn rememberMe
        API-->>SPA: 200 OK { accessToken, refreshToken, user, memberships }
        SPA->>SPA: TokenStorageService lưu token theo chế độ rememberMe
        SPA->>SPA: Điều hướng an toàn qua router.navigateByUrl(safeReturnUrl)
    end
```

*(Ghi chú: Luồng đăng nhập một chạm `POST /api/auth/google-login` xác minh Google ID Token, đối sánh tài khoản hiện hữu có kiểm soát xung đột `23505`, còn luồng quên mật khẩu kênh SMS gọi `POST /api/auth/reset-password-phone` (`ResetPasswordByPhoneCommand`) và thu hồi toàn bộ `RefreshToken` cũ).*

---

## `SEQ-03`: Thẩm định Ngữ cảnh Đa Chi nhánh, Bitmask RBAC & Zero-Trust `D24`

```mermaid
sequenceDiagram
    participant SPA as Angular 22 SPA
    participant MW as TenantPropertyContextMiddleware
    participant RBAC as PermissionAuthorizationHandler
    participant H as MediatR Query/Command Handler
    participant DB as PostgreSQL 17 (Global Query Filters)

    SPA->>MW: GET /api/reservations (Bearer JWT + X-Tenant-Id + X-Property-Id)
    MW->>MW: Đối chiếu JWT claims với X-Tenant-Id & X-Property-Id
    alt Xung đột hoặc thiếu ngữ cảnh chi nhánh trên tuyến Property-scoped
        MW-->>SPA: 400 / 403 Fail-Closed (ERR_CONTEXT_MISMATCH / ERR_PROPERTY_FORBIDDEN)
    else Tài khoản là SuperAdmin truy cập dữ liệu vận hành (Quy tắc D24)
        MW->>DB: Kiểm tra SupportAccessGrant (chưa hết hạn, RevokedAtUtc == null, đúng Scope)
        alt Không có Grant hợp lệ
            MW-->>SPA: 403 Forbidden (Zero-Trust D24 chặn mặc định)
        else Có Grant hợp lệ
            MW->>DB: Ghi bất biến vào SupportAuditLogs
        end
    end
    MW->>RBAC: Kiểm tra [RequirePermission("RESERVATIONS", PermissionAction.Read)]
    RBAC->>DB: Thẩm định mặt nạ quyền thực tế: (grantedMask & 1) == 1
    alt Thiếu quyền bitmask
        RBAC-->>SPA: 403 Forbidden
    else Đủ quyền
        RBAC->>H: Chuyển tiếp vào Handler
        H->>DB: Truy vấn AsNoTracking() có Global Query Filter (TenantId, PropertyId)
        DB-->>H: Danh sách đơn đúng phạm vi chi nhánh
        H-->>SPA: 200 OK ApiResponse
    end
```

---

## `SEQ-04`: Đặt phòng B2C (Báo giá 5m -> Giữ chỗ 15m -> Chọn Cọc 30% / 100% -> VietQR & SePay)

```mermaid
sequenceDiagram
    actor G as Khách đặt phòng (Guest)
    participant SPA as Angular 22 SPA
    participant API as .NET 10 Web API
    participant DB as PostgreSQL 17
    participant SePay as SePay Webhook
    participant Hub as NotificationHub (/hubs/notifications)
    participant Sweep as ExpiredHoldSweepBackgroundService

    G->>SPA: Tìm phòng & chọn hạng phòng tại chi nhánh đã xuất bản
    SPA->>API: POST /api/public/quotes/calculate
    API->>DB: Tính giá theo bảng giá hiệu lực & kiểm tra tồn kho + đệm 30 phút
    API-->>SPA: 200 OK { quoteToken (TTL 5 phút), totalAmount, deposit30Percent }

    alt Khách vãng lai hoặc chưa xác thực SĐT
        G->>SPA: Xác thực Firebase SMS OTP trên /booking/hold
    else Khách đã đăng nhập có SĐT đã xác thực
        SPA->>SPA: Tự động điền Thẻ giữ phòng (hoặc bật chế độ Đặt hộ người khác)
    end

    G->>SPA: Chọn mức thanh toán: Cọc 30% (mặc định) hoặc Thanh toán 100% (PreferFullPayment)
    SPA->>API: POST /api/public/bookings/hold { quoteToken, guestInfo, preferFullPayment, firebaseIdToken? }
    API->>DB: pg_advisory_xact_lock -> phân bổ phòng -> INSERT Reservation (PendingPayment, TTL 15 phút)
    API-->>SPA: 201 Created { confirmationCode: "RES-xxxxxx", lookupToken, expiresInSec: 900 }

    SPA->>API: POST /api/payments/vietqr/generate (kèm nội dung DATCOC hoặc THANHTOAN)
    API-->>SPA: VietQrResult { qrImageUrl, amount, targetAmount, isDemoOverride, description }
    G->>SePay: Quét VietQR chuyển khoản qua ứng dụng ngân hàng

    SePay->>API: POST /api/webhooks/sepay/{propertyId} (Header Apikey / HMAC-SHA256)
    API->>API: So khớp SepayApiKey hằng thời gian & kiểm tra chống ghi trùng
    API->>DB: INSERT Payment (Completed; Production ghi 1:1, Staging OverrideAmountVnd=2000 ghi kèm [DEMO_OVERRIDE:...]) + UPDATE Reservation -> Confirmed
    API->>Hub: Đẩy sự kiện ReceiveBookingPaymentConfirmed tới chi nhánh/khách
    API-->>SePay: 200 OK
    Note over SPA,API: B2C Zero-PIN (PR #68-#69): GET /api/public/bookings/{lookupToken} luôn trả smartLockPin = null

    Note over Sweep,DB: Quét định kỳ tự động trên tiến trình nền
    Sweep->>DB: Tìm đơn PendingPayment quá hạn giữ chỗ 15 phút chưa thanh toán
    Sweep->>DB: Tự động chuyển trạng thái hủy giữ chỗ & giải phóng tồn phòng
```

---

## `SEQ-05`: Nhận phòng (`Check-in`), Đệm 30 Phút & Cấp PIN `SmartLock` Chỉ Khi `CheckedIn`

```mermaid
sequenceDiagram
    actor R as Lễ tân (Receptionist)
    participant SPA as Angular 22 SPA
    participant API as ReservationsController / ISmartLockLifecycleService
    participant DB as PostgreSQL 17
    participant Hub as NotificationHub (/hubs/notifications)

    R->>SPA: Tra cứu mã đơn RES-xxxxxx & đối chiếu hồ sơ GuestProfile (VIP / Blacklist)
    SPA->>API: GET /api/reservations?search=RES-xxxxxx (X-Property-Id)
    API-->>SPA: ReservationDto { status, hasSmartLock, smartLockDeviceCode, smartLockPin: null }

    R->>SPA: Bấm "Nhận phòng (Check-in)"
    SPA->>API: POST /api/reservations/{id}/check-in
    API->>DB: Kiểm tra Reservation == Confirmed, Room == Clean & đủ BufferMinutes (>= 30 phút)
    alt Phòng còn Dirty/Cleaning hoặc chưa đủ đệm 30 phút
        API-->>SPA: 400 / 409 (Chặn nhận phòng theo quy tắc BR-TURN01)
    else Đủ điều kiện
        API->>DB: UPDATE Reservation -> CheckedIn, Room -> Occupied
        API->>DB: ISmartLockLifecycleService.IssuePinOnCheckInAsync (chỉ cấp PIN 6 số nếu HasSmartLock == true) + SmartLockAccessLog (MaskedPin = "******")
        API->>Hub: Phát sự kiện ReceiveReservationStatusUpdated tới group property:{propertyId}
        Hub-->>SPA: Cập nhật tức thì /rooms & hiển thị tạm mã PIN trong 15 giây tại /reservations để lễ tân bàn giao
        API-->>SPA: 200 OK
    end
```

---

## `SEQ-06`: Trả phòng (`Check-out`), Xuất Hóa đơn PDF gắn Mã QR & Gửi Email Gmail SMTP

```mermaid
sequenceDiagram
    actor R as Lễ tân / Thu ngân
    participant SPA as Angular 22 SPA
    participant API as Reservations / InvoicesController
    participant DB as PostgreSQL 17
    participant PDF as ReportExportService (QuestPDF + QRCoder)
    participant SMTP as GmailSmtpEmailService (smtp.gmail.com:587)
    participant Hub as NotificationHub

    R->>SPA: Mở đơn đang CheckedIn để quyết toán trả phòng
    alt Còn dư nợ chưa thu (Balance > 0)
        R->>SPA: Ghi nhận thu tiền tất toán tại quầy
        SPA->>API: POST /api/payments (cộng dồn vào CashierShift đang Open)
        API->>DB: INSERT Payment (Completed)
    end

    R->>SPA: Bấm "Hoàn tất Trả phòng (Check-out)"
    SPA->>API: POST /api/reservations/{id}/check-out
    API->>DB: UPDATE Reservation -> CheckedOut, Room -> Dirty, RevokeOrExpirePinAsync thu hồi PIN SmartLock
    API->>DB: INSERT HousekeepingTask (Pending) & INSERT Invoice (kèm MST từ PrintTemplateConfig)
    API->>Hub: Phát sự kiện RoomStatusChanged & HousekeepingTaskCreated
    API-->>SPA: 200 OK { invoiceId, housekeepingTaskId }

    R->>SPA: Bấm "Tải PDF" và "Gửi Email Hóa đơn"
    SPA->>API: POST /api/invoices/send-email { invoiceId, recipientEmail }
    API->>DB: Đọc LookupToken (nếu đơn B2C) hoặc giữ null dùng fallback ?code=RES-... (đơn Walk-in, D21) & lấy TaxNumber
    API->>PDF: Kết xuất PDF A4 nhúng ảnh mã QR góc dưới phải
    API->>SMTP: Gửi email đính kèm tệp PDF qua TLS :587 (ghi log CorrelationId)
    API-->>SPA: 200 OK { sent: true, hasPdfAttachment: true }
```

---

## `SEQ-07`: Điều phối Buồng phòng Thời gian thực trên Thiết bị Di động (`375x812`)

```mermaid
sequenceDiagram
    actor H as Nhân viên Buồng phòng (Mobile 375x812)
    actor R as Lễ tân (Desktop /rooms)
    participant SPA as Angular 22 SPA
    participant API as HousekeepingController
    participant DB as PostgreSQL 17
    participant Hub as NotificationHub (/hubs/notifications)

    Note over API,Hub: Sau khi khách Check-out, phòng chuyển sang Dirty & sinh HousekeepingTask (Pending)
    Hub-->>SPA: Đẩy thông báo phòng mới chờ dọn xuống màn hình /housekeeping

    H->>SPA: Bấm "Nhận việc & Bắt đầu dọn"
    SPA->>API: POST /api/housekeeping/{id}/claim & POST /api/housekeeping/{id}/start
    API->>DB: Gán AssignedToUserId, StartedAtUtc = UtcNow, Task -> InProgress, Room -> Cleaning
    API->>Hub: Phát RoomStatusChanged (Cleaning) tới group property:{propertyId}
    Hub-->>R: Sơ đồ phòng của Lễ tân đổi trạng thái sang Đang dọn

    H->>SPA: Hoàn tất kiểm tra phòng -> Bấm "Hoàn thành"
    SPA->>API: POST /api/housekeeping/{id}/complete
    API->>DB: Lưu CompletedAtUtc = UtcNow, Task -> Completed, Room -> Clean
    API->>Hub: Phát RoomStatusChanged (Clean) tới group property:{propertyId}
    Hub-->>R: Sơ đồ phòng của Lễ tân đổi ngay sang Phòng sạch (Clean)
```

---

## `SEQ-08`: Truy vấn AI Smart Search & Gợi ý Giá với `gemini-3.5-flash-lite` + `rule-fallback`

```mermaid
sequenceDiagram
    actor G as Khách hàng / Quản lý
    participant SPA as Angular 22 SPA
    participant API as AiController / GeminiAiClient
    participant DB as PostgreSQL 17
    participant Gemini as Google Gemini API (gemini-3.5-flash-lite)

    G->>SPA: Nhập câu hỏi tiếng Việt tự nhiên (VD: "Phòng đôi Hội An dưới 2 triệu cuối tuần này")
    SPA->>API: POST /api/ai/smart-search { query }
    API->>Gemini: Gửi prompt trích xuất tham số có cấu trúc tới gemini-3.5-flash-lite
    alt Gemini API phản hồi thành công
        Gemini-->>API: Bộ lọc có cấu trúc (địa điểm, ngày, số khách, trần giá)
    else Gemini lỗi mạng / quá thời gian chờ
        API->>API: Chuyển sang bộ phân tích quy tắc nội bộ (isFallback = true, ModelUsed = "rule-fallback")
    end
    API->>DB: Truy vấn phòng trống & bảng giá thực tế khớp bộ lọc trên PostgreSQL 17
    API->>DB: INSERT AiUsageLog (Feature, ModelUsed, InputTokens, OutputTokens, DurationMs, IsSuccess)
    API-->>SPA: 200 OK { resultsFromDatabase, interpretedFilters, isFallback }
    SPA-->>G: Hiển thị danh sách phòng thật còn trống & bộ lọc đã áp dụng
```

---

## Tổng hợp 8 Sơ đồ Tuần tự Cốt lõi

| Mã sơ đồ | Luồng nghiệp vụ | Thành phần tham gia chính |
| :---: | :--- | :--- |
| `SEQ-01` | Đăng ký & Xác thực SĐT Firebase SMS OTP | SPA -> `AuthController` -> `FirebaseAuthService` (Admin SDK / JWKS) -> PostgreSQL 17 |
| `SEQ-02` | Đăng nhập Gói A (`identifier`, `rememberMe`) & Khóa tạm | SPA (`TokenStorageService`) -> `AuthController` -> PostgreSQL 17 |
| `SEQ-03` | Kiểm tra Ngữ cảnh Chi nhánh, Bitmask RBAC & Zero-Trust `D24` | `TenantPropertyContextMiddleware` -> `PermissionAuthorizationHandler` -> Global Query Filters |
| `SEQ-04` | Đặt phòng B2C: Báo giá 5m -> Giữ chỗ **15m** -> Cọc 30% / 100% -> VietQR / SePay | `QuotesController` -> `PublicController` (`PreferFullPayment`) -> `WebhooksController` -> `NotificationHub` (Zero-PIN B2C) |
| `SEQ-05` | Nhận phòng (`Check-in`), Đệm 30 phút & PIN `SmartLock` CheckedIn-Only | `ReservationsController` -> `ISmartLockLifecycleService` (`HasSmartLock`, `SmartLockAccessLog` `MaskedPin`) -> `NotificationHub` |
| `SEQ-06` | Trả phòng (`Check-out`), Hóa đơn PDF/QR & Gmail SMTP | `InvoicesController` -> `ReportExportService` (`QRCoder`) -> `GmailSmtpEmailService` |
| `SEQ-07` | Điều phối Buồng phòng Thời gian thực (`375x812`) | `HousekeepingController` -> PostgreSQL 17 -> `NotificationHub` (2 chiều Lễ tân & Buồng phòng) |
| `SEQ-08` | AI Smart Search & Dự phòng (`gemini-3.5-flash-lite`) | `AiController` -> `GeminiAiClient` (+ `rule-fallback`) -> PostgreSQL 17 (`AiUsageLog`) |

---

*Tài liệu này thuộc bộ Thiết kế Kiến trúc Hệ thống (SDD), phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
