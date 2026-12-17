# 🌐 API Design & Endpoint Catalog

> **Tài liệu:** SDD-06 | **Phiên bản:** 2.3 (Week 10 Final Baseline Sync) | **Cập nhật:** 2026-12-17
> **Git Baseline:** `origin/main @ 433d1ba` (`origin/develop @ 8544de46` — ASP.NET Core / .NET 10 WebApi)
> **Trạng thái kiểm kê thực tế (`backend/src/HotelSaas.WebApi/Controllers/*.cs`):**
> - **Đã triển khai đầy đủ (`[Implemented]`):** **34** file controller (**33** concrete API controllers + **1** abstract `BaseApiController.cs`), **215** HTTP action methods, **225** `[Http*]` route bindings (10 actions có alias route/HTTP verb), **4** minimal endpoints (`/health`, `/health/live`, `/health/ready`, `/metrics`), và **1** SignalR Hub (`/hubs/notifications`).
> **Rubric mapping:** TC2.1 (thiết kế giải pháp)

---

## 1. API Convention

| Quy tắc | Chi tiết thực tế (`origin/main @ 433d1ba`) |
|---|---|
| Base URL | `/api/` *(lưu ý: bản nháp v1.0 từng ghi `/api/v1/`, mã nguồn thực tế map trực tiếp `/api/`)* |
| URL format | `kebab-case` (ví dụ: `/api/room-types`, `/api/auth/switch-context`, `/api/audit-logs`) |
| JSON format | `camelCase` |
| Auth header | `Authorization: Bearer <JWT_ACCESS_TOKEN>` |
| Tenant context | Tự động giải mã từ JWT claim hoặc header `X-Tenant-Id` (Fail-Closed qua `TenantPropertyContextMiddleware`) |
| Property context | Từ JWT claim hoặc header `X-Property-Id` (**bắt buộc** cho API `IPropertyScopedEntity`; fail-closed nếu thiếu/sai phạm vi) |
| Support Grant | Header `X-Support-Grant-Id` khi Platform Staff truy cập chẩn đoán theo `SupportAccessGrant` |
| SePay Webhook Auth | Constant-time `Apikey` hoặc chữ ký `HMAC-SHA256` (so khớp khóa toàn cục `Payment:Sepay:ApiKey` hoặc khóa riêng chi nhánh `PrintTemplateConfig.SepayApiKey`) |
| Pagination | `?page=1&pageSize=20` |
| Date format | ISO 8601 UTC (`2026-12-05T14:00:00Z`) và `DateOnly` theo múi giờ nghiệp vụ `Asia/Ho_Chi_Minh` |
| Response wrapper | `ApiResponse<T>`: `{ "success": true, "data": ..., "message": "..." }` |
| Error format | `{ "success": false, "errorCode": "ERR_...", "message": "...", "errors": {} }` |
| Bitmask RBAC | `Read=1`, `Create=2`, `Update=4`, `Delete=8`, `Approve=16`, `Export=32`, `Manage=64` |

---

## 2. Tổng Hợp Đầy Đủ 34 File Controllers (33 Concrete + 1 Abstract Base — 100% `[Implemented]`)

| # | Controller File | Base Route | `[Http*]` Routes | Actions | Trạng thái |
|:---:|---|---|:---:|:---:|---|
| — | `BaseApiController.cs` | `api/[controller]` *(abstract)* | 0 | 0 | `[Implemented]` |
| 1 | `AuthController.cs` | `/api/auth` | 21 | 21 | `[Implemented]` |
| 2 | `TenantsController.cs` | `/api/tenants` | 5 | 5 | `[Implemented]` |
| 3 | `PropertiesController.cs` | `/api/properties` | 5 | 5 | `[Implemented]` |
| 4 | `RoomTypesController.cs` | `/api/room-types` | 8 | 8 | `[Implemented]` |
| 5 | `RoomsController.cs` | `/api/rooms` | 6 | 6 | `[Implemented]` |
| 6 | `QuotesController.cs` | `/api/quotes` | 1 | 1 | `[Implemented]` |
| 7 | `ReservationsController.cs` | `/api/reservations` | 15 | 15 | `[Implemented]` |
| 8 | `PaymentsController.cs` | `/api/payments` *(+ `/api/public/payments/*`)* | 17 | 13 | `[Implemented]` |
| 9 | `WebhooksController.cs` | `/api/webhooks` | 3 | 2 | `[Implemented]` |
| 10 | `InvoicesController.cs` | `/api/invoices` | 5 | 5 | `[Implemented]` |
| 11 | `PrintDocumentsController.cs` | `/api/print` | 5 | 5 | `[Implemented]` |
| 12 | `HousekeepingController.cs` | `/api/housekeeping` | 7 | 7 | `[Implemented]` |
| 13 | `GuestsController.cs` | `/api/guests` | 4 | 3 | `[Implemented]` |
| 14 | `GuestPortalController.cs` | `/api/guest` | 10 | 10 | `[Implemented]` |
| 15 | `PromotionsController.cs` | `/api/promotions` | 4 | 4 | `[Implemented]` |
| 16 | `ReviewsController.cs` | `/api/reviews` | 3 | 3 | `[Implemented]` |
| 17 | `ReportsController.cs` | `/api/reports` | 9 | 9 | `[Implemented]` |
| 18 | `AiController.cs` | `/api/ai` | 6 | 6 | `[Implemented]` |
| 19 | `NotificationsController.cs` | `/api/notifications` | 7 | 5 | `[Implemented]` |
| 20 | `StaffController.cs` | `/api/staff` | 10 | 10 | `[Implemented]` |
| 21 | `SubscriptionsController.cs` | `/api/subscriptions` | 8 | 7 | `[Implemented]` |
| 22 | `AuditLogsController.cs` | `/api/audit-logs` | 3 | 3 | `[Implemented]` |
| 23 | `LocationsController.cs` | `/api/locations` | 5 | 5 | `[Implemented]` |
| 24 | `PublicController.cs` | `/api/public` | 19 | 18 | `[Implemented]` |
| 25 | `PlatformOverviewController.cs` | `/api` | 4 | 4 | `[Implemented]` |
| 26 | `PlatformTenantsController.cs` | `/api/platform` | 6 | 6 | `[Implemented]` |
| 27 | `PlatformUsersController.cs` | `/api/platform/users` | 4 | 4 | `[Implemented]` |
| 28 | `PlatformObservabilityController.cs` | `/api/platform/observability` | 3 | 3 | `[Implemented]` |
| 29 | `AdminBannersController.cs` | `/api/admin/banners` *(+ `/api/banners/active`)* | 5 | 5 | `[Implemented]` |
| 30 | `AdminContractsController.cs` | `/api/admin/contracts` | 4 | 4 | `[Implemented]` |
| 31 | `AdminPlansController.cs` | `/api/admin/plans` | 5 | 5 | `[Implemented]` |
| 32 | `CashierShiftsController.cs` | `/api/cashier-shifts` | 4 | 4 | `[Implemented]` |
| 33 | `SmartLocksController.cs` | `/api/smart-locks` | 4 | 4 | `[Implemented]` |
| **Tổng đã triển khai** | **34 files (33 concrete + 1 base)** | — | **225** | **215** | **`[Implemented]`** |

---

## 3. Endpoint Catalog Chi Tiết (33 Concrete Controllers Đã Triển Khai)

### 3.1. Authentication & Context — `AuthController` (`/api/auth`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Đăng ký tài khoản khách hàng mới |
| POST / GET | `/api/auth/confirm-email` | AllowAnonymous | Xác nhận email qua token (2 action riêng cho POST & GET) |
| POST | `/api/auth/resend-confirmation` | AllowAnonymous | Gửi lại email xác nhận tài khoản |
| POST | `/api/auth/partner-register` | AllowAnonymous | Đăng ký đối tác khách sạn (tạo `Tenant` + `Property` + Owner) |
| POST | `/api/auth/login` | Public | Đăng nhập Gói A hợp nhất 1 ô `identifier` (Email / Username / SĐT chuẩn hóa E.164), hỗ trợ `rememberMe` TTL & khóa brute-force `BR-SEC03` (`FailedLoginCount` / `LockoutEndUtc`) |
| POST | `/api/auth/google-login` | AllowAnonymous | Đăng nhập bằng Google Identity Services (GIS) ID Token, xử lý an toàn xung đột đồng thời `23505` |
| POST | `/api/auth/social-login` | AllowAnonymous | Endpoint kế thừa **đã vô hiệu hóa vĩnh viễn** (`503 SOCIAL_LOGIN_DISABLED`) |
| POST | `/api/auth/verify-phone-firebase` | AllowAnonymous | Xác thực / liên kết số điện thoại qua Firebase Phone OTP (Admin SDK + dự phòng chữ ký RS256 JWKS) |
| POST | `/api/auth/refresh-token` | Public | Làm mới JWT Access Token bằng Refresh Token rotation |
| POST | `/api/auth/revoke-token` | Authenticated | Thu hồi Refresh Token hiện tại (đăng xuất) |
| POST | `/api/auth/switch-context` | Authenticated | Đổi ngữ cảnh chi nhánh (`PropertyId`) → cấp JWT mới kèm bitmask quyền |
| GET | `/api/auth/me/memberships` | Authenticated | Danh sách doanh nghiệp / chi nhánh người dùng được phép truy cập |
| PATCH | `/api/auth/me/display-name` | Authenticated | Cập nhật tên hiển thị của người dùng hiện tại (`>= 2` ký tự, Gói A Auth) |
| POST | `/api/auth/forgot-password` | AllowAnonymous | Gửi yêu cầu đặt lại mật khẩu qua Email |
| POST | `/api/auth/reset-password` | AllowAnonymous | Đặt lại mật khẩu bằng mã khôi phục Email |
| POST | `/api/auth/reset-password-phone` | AllowAnonymous | Đặt lại mật khẩu qua xác thực Firebase SMS OTP (`ResetPasswordByPhoneCommand`) |
| POST | `/api/auth/change-password` | Authenticated | Đổi mật khẩu tài khoản đang đăng nhập |
| GET | `/api/auth/social-accounts` | Authenticated | Xem danh sách tài khoản OAuth đã liên kết |
| POST | `/api/auth/social-accounts/link` | Authenticated | Liên kết thêm nhà cung cấp đăng nhập |
| DELETE | `/api/auth/social-accounts/{provider}` | Authenticated | Gỡ liên kết nhà cung cấp đăng nhập |

### 3.2. Tenant & Support Access Grants — `TenantsController` (`/api/tenants`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/tenants/current/support-grants` | `SUBSCRIPTIONS:Read` | Danh sách `SupportAccessGrant` của Tenant hiện tại |
| GET | `/api/tenants/current/support-grants/audit-logs` | `SUBSCRIPTIONS:Read` | Nhật ký `SupportAuditLog` các thao tác hỗ trợ |
| GET | `/api/tenants/current/support-users` | `SUBSCRIPTIONS:Read` | Danh sách tài khoản Platform Support trong Allowlist |
| POST | `/api/tenants/current/support-grants` | `SUBSCRIPTIONS:Update` | Cấp quyền hỗ trợ kỹ thuật có thời hạn (`READ_ONLY` / `DIAGNOSTIC`) |
| POST | `/api/tenants/current/support-grants/{grantId:guid}/revoke` | `SUBSCRIPTIONS:Update` | Thu hồi quyền hỗ trợ ngay lập tức |

### 3.3. Properties — `PropertiesController` (`/api/properties`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/properties` | `PROPERTIES:Read` | Danh sách chi nhánh thuộc Tenant hiện tại |
| POST | `/api/properties` | `PROPERTIES:Create` | Tạo chi nhánh mới |
| PUT | `/api/properties/{id:guid}` | `PROPERTIES:Update` | Cập nhật thông tin chi nhánh (địa chỉ, tọa độ, khu du lịch, giờ check-in/out) |
| GET | `/api/properties/{id:guid}/policies` | `PROPERTIES:Read` | Lấy chính sách phụ thu (`PropertySurchargePolicy`) |
| PUT | `/api/properties/{id:guid}/policies` | `PROPERTIES:Update` | Cập nhật chính sách check-in sớm / check-out muộn & buffer |

### 3.4. Room Types & Versioned Rates — `RoomTypesController` (`/api/room-types`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/room-types` | `ROOM_TYPES:Create` | Tạo hạng phòng mới (Property-scoped) |
| GET | `/api/room-types` | `ROOM_TYPES:Read` | Danh sách hạng phòng |
| GET | `/api/room-types/{id:guid}` | `ROOM_TYPES:Read` | Chi tiết hạng phòng |
| PUT | `/api/room-types/{id:guid}` | `ROOM_TYPES:Update` | Cập nhật hạng phòng |
| DELETE | `/api/room-types/{id:guid}` | `ROOM_TYPES:Delete` | Xóa hạng phòng |
| GET | `/api/room-types/{id:guid}/rates` | `ROOM_TYPES:Read` | Bảng giá phiên bản (`RoomTypeRate`) đang hoạt động |
| GET | `/api/room-types/{id:guid}/rates/history` | `ROOM_TYPES:Read` | Lịch sử kiểm toán giá (`RoomTypeRateAudit`, hỗ trợ 4-case rate splitting) |
| POST | `/api/room-types/{id:guid}/rates` | `ROOM_TYPES:Update` | Tạo phiên bản giá mới (theo giờ đầu, giờ thêm, theo đêm) |

### 3.5. Rooms — `RoomsController` (`/api/rooms`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/rooms` | `ROOMS:Create` | Tạo phòng vật lý mới |
| GET | `/api/rooms` | `ROOMS:Read` | Danh sách phòng & trạng thái |
| GET | `/api/rooms/{id:guid}` | `ROOMS:Read` | Chi tiết phòng |
| PUT | `/api/rooms/{id:guid}` | `ROOMS:Update` | Cập nhật thông tin phòng |
| DELETE | `/api/rooms/{id:guid}` | `ROOMS:Delete` | Vô hiệu hóa / xóa phòng |
| PATCH | `/api/rooms/{id:guid}/status` | `ROOMS:Update` hoặc `HOUSEKEEPING:Update` | Chuyển trạng thái phòng (`Clean`/`Dirty`/`Cleaning`/`Occupied`/`OutOfService`) |

### 3.6. Quotes — `QuotesController` (`/api/quotes`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/quotes/calculate` | Authenticated | Tính báo giá chi tiết (giá giờ/đêm, phụ thu, thuế, phí dịch vụ, mã giảm giá, điểm loyalty) |

### 3.7. Reservations & SmartLock PIN — `ReservationsController` (`/api/reservations`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/reservations` | `RESERVATIONS:Create` | Tạo đặt phòng nội bộ / walk-in |
| GET | `/api/reservations` | `RESERVATIONS:Read` | Danh sách booking (lọc theo trạng thái, ngày, từ khóa; `ReservationDto` trả `HasSmartLock`, `SmartLockDeviceCode`, chỉ có `SmartLockPin` khi `CheckedIn`) |
| GET | `/api/reservations/{id:guid}` | `RESERVATIONS:Read` | Chi tiết booking (kèm `HasSmartLock`, `SmartLockDeviceCode`) |
| GET | `/api/reservations/availability` | `RESERVATIONS:Read` | Kiểm tra phòng trống theo khoảng thời gian |
| POST | `/api/reservations/{id:guid}/check-in` | `CHECK_IN_OUT:Update` | Nhận phòng (`CheckedIn`) + kích hoạt PIN SmartLock 6 số qua `ISmartLockLifecycleService.IssuePinOnCheckInAsync` (chỉ khi `HasSmartLock == true`) |
| POST | `/api/reservations/{id:guid}/check-out` | `CHECK_IN_OUT:Update` | Trả phòng (`CheckedOut`), tạo task buồng phòng, thu hồi PIN qua `RevokeOrExpirePinAsync` |
| POST | `/api/reservations/{id:guid}/no-show` | `CHECK_IN_OUT:Update` | Đánh dấu khách không đến (`NoShow`) và thu hồi PIN nếu có |
| GET | `/api/reservations/{id:guid}/cancellation-preview` | `RESERVATIONS:Read` | Xem trước phí hủy & số tiền hoàn |
| POST | `/api/reservations/{id:guid}/cancel` | `RESERVATIONS:Update` | Hủy booking theo chính sách và thu hồi PIN qua `RevokeOrExpirePinAsync` |
| GET | `/api/reservations/{id:guid}/folio` | `RESERVATIONS:Read` | Xem folio chi tiết chi phí & thanh toán |
| POST | `/api/reservations/{id:guid}/confirm` | `RESERVATIONS:Update` + `PAYMENTS:Create` | Xác nhận booking & ghi nhận thanh toán |
| POST | `/api/reservations/{id:guid}/folio/items` | `RESERVATIONS:Update` + `PAYMENTS:Create` | Thêm phụ phí folio (minibar, giặt ủi, ...) |
| POST | `/api/reservations/sweep-expired-holds` | `RESERVATIONS:Update` | Quét giải phóng hold quá hạn |
| POST | `/api/reservations/{id:guid}/smart-lock/regenerate` | `CHECK_IN_OUT:Update` | Cấp lại mã PIN SmartLock cho booking |
| POST | `/api/reservations/{id:guid}/smart-lock/revoke` | `CHECK_IN_OUT:Update` | Thu hồi mã PIN SmartLock |

### 3.8. Payments, Refunds (D23) & VietQR/VNPay — `PaymentsController` (`/api/payments`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/payments` | `PAYMENTS:Create` | Ghi nhận thanh toán tại quầy (Cash / BankTransfer / ...) |
| GET | `/api/payments` | `PAYMENTS:Read` | Lịch sử giao dịch thanh toán |
| GET | `/api/payments/refunds` | `PAYMENTS:Read` | Danh sách yêu cầu hoàn tiền |
| GET | `/api/payments/refunds/{id:guid}` | `PAYMENTS:Read` | Chi tiết yêu cầu hoàn tiền |
| POST | `/api/payments/refunds/{id:guid}/approve` | `PAYMENTS:Approve` | Duyệt hoàn tiền (theo D23: chỉ Manager/Owner, không cấp cho Accountant) |
| POST | `/api/payments/refunds/{id:guid}/reject` | `PAYMENTS:Approve` | Từ chối yêu cầu hoàn tiền |
| POST | `/api/payments/refunds/{id:guid}/confirm-payout` | `PAYMENTS:Approve` | Xác nhận đã chi trả hoàn tiền |
| GET | `/api/payments/summary` | `PAYMENTS:Read` | Tổng hợp thu chi |
| GET | `/api/payments/shift-report` | `PAYMENTS:Read` | Báo cáo thu ngân tính động theo khung giờ |
| POST | `/api/payments/vnpay/create-url` *(alias `/api/public/payments/vnpay/create-url`)* | AllowAnonymous | Tạo URL thanh toán VNPay |
| GET | `/api/payments/vnpay-ipn` *(alias `/api/public/payments/vnpay/ipn`)* | AllowAnonymous | Webhook IPN xác nhận VNPay |
| GET | `/api/payments/vnpay-return` *(alias `/api/public/payments/vnpay/return`)* | AllowAnonymous | Return URL tương thích VNPay |
| POST | `/api/payments/vietqr/generate` *(alias `/api/public/payments/vietqr/generate`)* | AllowAnonymous | Sinh ảnh / payload mã VietQR SePay (`VietQrResult` gồm `Amount`, `TargetAmount`, `IsDemoOverride`, `Description` hỗ trợ cọc `30%` `DATCOC` hoặc toàn bộ `100%` `THANHTOAN`, `OverrideAmountVnd` ở Staging) |

### 3.9. Webhooks (SePay VietQR) — `WebhooksController` (`/api/webhooks`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/webhooks/sepay` | AllowAnonymous + `Apikey` / `HMAC-SHA256` | Nhận biến động số dư SePay (khóa toàn cục hoặc đối soát chi nhánh), quy đổi cọc `30%` (`DATCOC`/`DATPHONG`) hoặc `100%` (`THANHTOAN`/`PreferFullPayment`) khi bật `Payment:Sepay:OverrideAmountVnd` ở Staging (`[DEMO_OVERRIDE:{actual}->{credited}]` trên `TransactionRef`); Production ghi nhận `1:1`; trả `200 OK` sau xác thực, `401` nếu thiếu/sai khóa |
| POST | `/api/webhooks/sepay/{propertyId:guid}` | AllowAnonymous + `Apikey` / `HMAC-SHA256` | Nhận webhook SePay gắn định danh chi nhánh (`PrintTemplateConfig.SepayApiKey`) với cùng cơ chế đối soát `30%` / `100%` |
| POST | `/api/webhooks/sepay/simulate` | AllowAnonymous *(Dev only)* | Giả lập webhook SePay cho local dev; trả **`404 Not Found`** ở Staging/Production |

### 3.10. Invoices & Email PDF — `InvoicesController` (`/api/invoices`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/invoices` | `INVOICES:Read` | Danh sách sổ cái hóa đơn (`InvoiceLedger`) |
| GET | `/api/invoices/{id:guid}` | `INVOICES:Read` | Chi tiết hóa đơn & danh mục `InvoiceItem` |
| GET | `/api/invoices/ar-summary` | `INVOICES:Read` | Tổng hợp công nợ phải thu (AR) theo tháng |
| POST | `/api/invoices/issue` | `INVOICES:Create` | Phát hành hóa đơn chính thức / VAT từ reservation |
| POST | `/api/invoices/send-email` | Authenticated *(owner hoặc staff được phân quyền kiểm tra trong handler)* | Gửi / gửi lại email hóa đơn đính kèm **PDF** (`QRCoder` + SMTP Gmail) |

### 3.11. Print Documents & Template Config — `PrintDocumentsController` (`/api/print`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/print/invoice/{reservationId:guid}` | AllowAnonymous *(xác thực ngữ cảnh/token trong handler)* | Dữ liệu in hóa đơn A4 cho `<app-invoice-print-modal>` |
| GET | `/api/print/voucher/{confirmationCode}` | AllowAnonymous | Dữ liệu in phiếu xác nhận đặt phòng |
| GET | `/api/print/contract/{contractId:guid}` | Authenticated | Dữ liệu in hợp đồng pháp lý SaaS (`PlatformLegalOptions`) |
| GET | `/api/print/template-config` | `SETTINGS:Read` | Lấy cấu hình mẫu in, tài khoản VietQR & trạng thái `SepayApiKey` |
| PUT | `/api/print/template-config` | `SETTINGS:Update` | Lưu cấu hình mẫu in & `PrintTemplateConfig.SepayApiKey` per-property |

### 3.12. Housekeeping — `HousekeepingController` (`/api/housekeeping`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/housekeeping` | `HOUSEKEEPING:Read` | Danh sách công việc buồng phòng |
| GET | `/api/housekeeping/staff` | `HOUSEKEEPING:Read` | Danh sách nhân sự có thể giao việc |
| POST | `/api/housekeeping` | `HOUSEKEEPING:Create` | Tạo task dọn phòng thủ công |
| POST | `/api/housekeeping/{id:guid}/assign` | `HOUSEKEEPING:Update` | Giao task cho nhân viên buồng phòng |
| POST | `/api/housekeeping/{id:guid}/claim` | `HOUSEKEEPING:Update` | Housekeeper tự nhận task |
| POST | `/api/housekeeping/{id:guid}/start` | `HOUSEKEEPING:Update` | Bắt đầu dọn phòng (`InProgress`) |
| POST | `/api/housekeeping/{id:guid}/complete` | `HOUSEKEEPING:Update` | Hoàn tất dọn phòng + đẩy cảnh báo SignalR |

### 3.13. Guest CRM (Staff) — `GuestsController` (`/api/guests`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/guests` | `GUESTS:Read` (1) | Danh bạ khách hàng chuỗi/chi nhánh (hỗ trợ cả khách thiếu SĐT) |
| GET | `/api/guests/history` | `GUESTS:Read` (1) | Lịch sử lưu trú của khách |
| PUT | `/api/guests/notes` *(alias `PUT /api/guests/profile`)* | `GUESTS:Update` (4) | Upsert hồ sơ khách hàng vào bảng `GuestProfile` (CCCD/Passport, `IdType`, `Nationality`, `DateOfBirth`, ghi chú, cờ `IsVip`, `IsBlacklisted`) |

### 3.14. Guest Portal (B2C Self-Service) — `GuestPortalController` (`/api/guest`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/guest/me` | Authenticated | Thông tin cơ bản tài khoản khách |
| PATCH | `/api/guest/me` | Authenticated | Cập nhật hồ sơ khách |
| GET | `/api/guest/bookings` | Authenticated | Lịch sử đặt phòng phân trang |
| GET | `/api/guest/bookings/{id:guid}` | Authenticated | Chi tiết đơn đặt phòng của khách |
| GET | `/api/guest/profile` | Authenticated | Hồ sơ tổng hợp (loyalty, VAT, thông tin cá nhân) |
| PUT | `/api/guest/vat-profile` | Authenticated | Cập nhật thông tin xuất hóa đơn VAT công ty |
| GET | `/api/guest/loyalty-ledger` | Authenticated | Sổ cái điểm thưởng `LoyaltyPointTransaction` |
| POST | `/api/guest/memberships/enroll` | Authenticated | Đăng ký thành viên `GuestLoyaltyMembership` |
| GET | `/api/guest/invoices` | Authenticated | Danh sách hóa đơn cá nhân |
| GET | `/api/guest/invoices/{invoiceOrReservationId:guid}/print` | Authenticated | Dữ liệu xem/in hóa đơn cá nhân |

### 3.15. Promotions & Reviews — `PromotionsController` & `ReviewsController`

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/promotions` | `PROMOTIONS:Read` | Danh sách khuyến mãi |
| POST | `/api/promotions` | `PROMOTIONS:Create` | Tạo mã khuyến mãi |
| PUT | `/api/promotions/{id:guid}` | `PROMOTIONS:Update` | Cập nhật khuyến mãi |
| PATCH | `/api/promotions/{id:guid}/toggle` | `PROMOTIONS:Update` | Bật/tắt mã khuyến mãi |
| GET | `/api/reviews` | `REVIEWS:Read` | Danh sách đánh giá khách hàng |
| POST | `/api/reviews/{id:guid}/reply` | `REVIEWS:Update` | Phản hồi đánh giá từ khách sạn |
| PATCH | `/api/reviews/{id:guid}/visibility` | `REVIEWS:Update` | Ẩn/hiện đánh giá công khai |

### 3.16. Reports & Export — `ReportsController` (`/api/reports`)

*(Toàn controller gắn `[Authorize]` + `[RequirePermission("REPORTS", 1)]`.)*

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/reports/group-analytics` | `REPORTS:Read` | Phân tích tổng hợp đa chi nhánh (Owner HQ) |
| GET | `/api/reports/revenue-summary` | `REPORTS:Read` | Doanh thu thuần tổng hợp bằng SQL `GroupBy` |
| GET | `/api/reports/ai-summary` | `REPORTS:Read` | Tóm tắt nhận định doanh thu bằng AI (`gemini-3.5-flash-lite` / `rule-fallback`) |
| GET | `/api/reports/pms-kpi` | `REPORTS:Read` | Chỉ số KPI PMS (Occupancy, ADR, RevPAR, ...) |
| GET | `/api/reports/room-types` | `REPORTS:Read` | Doanh thu & công suất theo hạng phòng |
| GET | `/api/reports/export-csv` | `REPORTS:Read` | Xuất báo cáo CSV |
| GET | `/api/reports/export-excel` | `REPORTS:Read` | Xuất báo cáo Excel |
| GET | `/api/reports/export-pdf` | `REPORTS:Read` | Xuất báo cáo PDF |
| GET | `/api/reports/reservations/{reservationId:guid}/invoice.pdf` | `REPORTS:Read` | Xuất file PDF hóa đơn kèm mã QR (`QRCoder` từ `LookupToken` hoặc fallback `?code=RES-...` & `TaxNumber` cho đơn Walk-in) |

### 3.17. AI Features (`gemini-3.5-flash-lite`) — `AiController` (`/api/ai`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| POST | `/api/ai/concierge` | AllowAnonymous | Trợ lý AI tư vấn khách sạn / đặt phòng (3-Stage Grounding trên dữ liệu DB thật) |
| GET | `/api/ai/usage-status` | Authenticated | Hạn mức & trạng thái sử dụng AI |
| GET | `/api/ai/dynamic-pricing/recommendations` | `AI_FEATURES:Read` | Lấy đề xuất giá động theo công suất & nhu cầu |
| POST | `/api/ai/dynamic-pricing/apply` | `AI_FEATURES:Update` | Áp dụng đề xuất giá động sau khi quản lý xác nhận (ghi `RoomTypeRateAudit`) |
| POST | `/api/ai/smart-search` | AllowAnonymous | Tìm kiếm thông minh ngôn ngữ tự nhiên (`gemini-3.5-flash-lite` hoặc `rule-fallback`) |
| POST | `/api/ai/chat` | AllowAnonymous | Chat AI ngữ cảnh bản đồ & phòng trống |

### 3.18. Notifications — `NotificationsController` (`/api/notifications`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/notifications` | Authenticated | Danh sách thông báo phân trang |
| GET | `/api/notifications/unread-count` | Authenticated | Số lượng thông báo chưa đọc |
| PATCH / POST | `/api/notifications/{id:guid}/read` | Authenticated | Đánh dấu 1 thông báo đã đọc |
| POST / PATCH | `/api/notifications/read-all` | Authenticated | Đánh dấu tất cả đã đọc |
| DELETE | `/api/notifications/{id:guid}` | Authenticated | Xóa thông báo |

### 3.19. Staff & RBAC Roles — `StaffController` (`/api/staff`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/staff` | `STAFF:Read` (1) | Danh sách nhân sự & chi nhánh được gán |
| POST | `/api/staff` | `STAFF:Create` (2) | Tạo / thêm nhân sự mới |
| PUT | `/api/staff/{id:guid}` | `STAFF:Update` (4) | Cập nhật vai trò, chi nhánh, trạng thái nhân sự |
| DELETE | `/api/staff/{id:guid}` | `STAFF:Delete` (8) | Gỡ / vô hiệu hóa nhân sự |
| GET | `/api/staff/roles` | Authenticated | Danh sách vai trò gọn cho dropdown |
| GET | `/api/staff/permissions/functions` | `ROLES:Read` | Danh mục `PermissionFunction` & `SupportedActionMask` |
| GET | `/api/staff/roles/detailed` | `ROLES:Read` | Danh sách vai trò kèm ma trận bitmask |
| POST | `/api/staff/roles` | `ROLES:Create` | Tạo vai trò tùy chỉnh |
| PUT | `/api/staff/roles/{id:guid}` | `ROLES:Update` | Cập nhật vai trò & bitmask quyền |
| DELETE | `/api/staff/roles/{id:guid}` | `ROLES:Delete` | Xóa vai trò tùy chỉnh |

### 3.20. SaaS Subscriptions — `SubscriptionsController` (`/api/subscriptions`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/subscriptions/current` | `SUBSCRIPTIONS:Read` | Gói SaaS hiện tại của Tenant |
| GET | `/api/subscriptions/plans` | AllowAnonymous | Danh sách gói dịch vụ đang mở bán |
| POST | `/api/subscriptions/upgrade` | `SUBSCRIPTIONS:Update` | Yêu cầu nâng cấp / gia hạn gói SaaS |
| GET | `/api/subscriptions/payments/{paymentId:guid}/vietqr` | `SUBSCRIPTIONS:Read` | Sinh mã VietQR thanh toán gói SaaS |
| POST | `/api/subscriptions/payments/{paymentId:guid}/confirm` | `SUBSCRIPTIONS:Update` | Xác nhận thanh toán gói SaaS |
| POST | `/api/subscriptions/vnpay-return` | `SUBSCRIPTIONS:Update` | Xác minh VNPay return cho gói SaaS |
| GET / POST | `/api/subscriptions/vnpay-ipn` | AllowAnonymous | Webhook IPN VNPay cho gói SaaS |

### 3.21. Audit Logs — `AuditLogsController` (`/api/audit-logs`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/audit-logs` | `AUDIT_LOGS:Read` | Danh sách nhật ký kiểm toán theo Tenant / Property |
| GET | `/api/audit-logs/{id:guid}` | `AUDIT_LOGS:Read` | Chi tiết diff `OldValues` / `NewValues` |
| POST | `/api/audit-logs/events` | Authenticated | Ghi nhận sự kiện audit client được chuẩn hóa |

### 3.22. Locations (34 Tỉnh/Thành 2 Cấp) — `LocationsController` (`/api/locations`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/locations/provinces` | AllowAnonymous | Danh mục 34 tỉnh/thành phố chuẩn 2 cấp (tích hợp **bộ đệm byte UTF-8 trong tiến trình** tại `d2bec82`, đạt `p99 = 213,66 ms < 400 ms` ở tải cao 100 VUs) |
| GET | `/api/locations/provinces/{provinceCode}/wards` | AllowAnonymous | Danh sách phường/xã thuộc tỉnh |
| GET | `/api/locations/tourist-zones` | AllowAnonymous | Khu du lịch theo tỉnh |
| GET | `/api/locations/landmarks` | AllowAnonymous | Địa danh nổi bật theo tỉnh / khu du lịch |
| GET | `/api/locations/reverse` | AllowAnonymous | Reverse geocode theo tọa độ `lat`, `lng` |

### 3.23. Public B2C Discovery & Booking — `PublicController` (`/api/public`)

| Method | Endpoint | Auth / Permission | Mô tả |
|---|---|---|---|
| GET | `/api/public/properties` | AllowAnonymous | Tìm kiếm cơ sở lưu trú đã xuất bản (lọc tỉnh, giá, sao, GPS, khách) |
| GET | `/api/public/brands` | AllowAnonymous | Danh sách chuỗi thương hiệu đối tác |
| GET | `/api/public/tourist-zones` | AllowAnonymous | Danh sách khu du lịch công khai |
| GET | `/api/public/landmarks` | AllowAnonymous | Danh sách địa danh công khai |
| GET | `/api/public/properties/{slug}` | AllowAnonymous | Chi tiết cơ sở lưu trú theo `slug` |
| GET | `/api/public/properties/{slug}/room-types` | AllowAnonymous | Danh sách hạng phòng công khai |
| GET | `/api/public/properties/{slug}/availability` | AllowAnonymous | Tra cứu phòng trống & giá realtime |
| GET | `/api/public/promotions` | AllowAnonymous | Khuyến mãi công khai đang hiệu lực |
| POST | `/api/public/quotes/calculate` *(alias `/api/public/quotes`)* | AllowAnonymous | Tính báo giá B2C (TTL **5 phút**, cọc `30%`) |
| POST | `/api/public/bookings/hold` | AllowAnonymous | Giữ phòng tạm thời (**TTL 15 phút**, cấp `lookupToken`; nhận cờ `PreferFullPayment` cho cọc `30%` hoặc `100%`; yêu cầu Firebase SMS OTP hoặc tài khoản đăng nhập đã xác thực SĐT) |
| GET | `/api/public/bookings/{lookupToken}` | AllowAnonymous | Tra cứu trạng thái booking bằng `lookupToken` (`GuestBookingDetailDto` trả `PreferFullPayment` và luôn khóa `SmartLockPin = null` — **B2C Zero-PIN**) |
| POST | `/api/public/bookings/{lookupToken}/extend` | AllowAnonymous | Gia hạn thời gian giữ phòng |
| POST | `/api/public/bookings/{lookupToken}/reschedule` | AllowAnonymous | Đổi lịch đặt phòng |
| GET | `/api/public/bookings/{lookupToken}/cancel-preview` | AllowAnonymous | Xem trước hoàn tiền khi hủy |
| POST | `/api/public/bookings/{lookupToken}/cancel` | AllowAnonymous | Hủy booking B2C |
| POST | `/api/public/bookings/{lookupToken}/confirm` | `RESERVATIONS:Update` + `PAYMENTS:Create` | Xác nhận booking giữ chỗ (nhân sự được cấp quyền) |
| GET | `/api/public/properties/{slug}/reviews` | AllowAnonymous | Danh sách đánh giá công khai |
| POST | `/api/public/bookings/{lookupToken}/review` | AllowAnonymous | Gửi đánh giá sau trả phòng bằng `lookupToken` |

### 3.24. Platform SuperAdmin & Dashboard (7 Controllers)

- **`PlatformOverviewController` (`/api`):**
  - `GET /api/platform/overview` (`SuperAdmin`)
  - `GET /api/platform/audit-logs` (`SuperAdmin`)
  - `GET /api/platform/audit-logs/{id:guid}` (`SuperAdmin`)
  - `GET /api/dashboard/summary` (`DASHBOARD:Read`)
- **`PlatformTenantsController` (`/api/platform`, `SuperAdmin`):**
  - `GET /api/platform/tenants`
  - `PATCH /api/platform/tenants/{id:guid}/status`
  - `POST /api/platform/properties/{id:guid}/publish-approval`
  - `GET /api/platform/support-grants`
  - `GET /api/platform/support-grants/{grantId:guid}/diagnostics`
  - `POST /api/platform/subscriptions/payments/{paymentId:guid}/confirm` *(SuperAdmin xác nhận hoàn tất thanh toán nâng cấp gói thuê bao SaaS — PR #53 `1c9364e`)*
- **`PlatformUsersController` (`/api/platform/users`, `SuperAdmin`):**
  - `GET /api/platform/users`
  - `POST /api/platform/users/admins`
  - `PATCH /api/platform/users/{id:guid}/status`
  - `PATCH /api/platform/users/{id:guid}/role`
- **`PlatformObservabilityController` (`/api/platform/observability`, `SuperAdmin`):**
  - `GET /api/platform/observability/status`
  - `PUT /api/platform/observability/settings`
  - `GET /api/platform/observability/logs`
- **`AdminBannersController` (`/api/admin/banners`, `SuperAdmin`):**
  - `GET /api/banners/active` (`AllowAnonymous`)
  - `GET /api/admin/banners`, `POST /api/admin/banners`, `PUT /api/admin/banners/{id:guid}`, `DELETE /api/admin/banners/{id:guid}`
- **`AdminContractsController` (`/api/admin/contracts`, `SuperAdmin`):**
  - `GET /api/admin/contracts`, `GET /api/admin/contracts/{id:guid}`, `POST /api/admin/contracts`, `PATCH /api/admin/contracts/{id:guid}/status`
- **`AdminPlansController` (`/api/admin/plans`, `SuperAdmin`):**
  - `GET /api/admin/plans`, `GET /api/admin/plans/{id:guid}`, `POST /api/admin/plans`, `PUT /api/admin/plans/{id:guid}`, `PATCH /api/admin/plans/{id:guid}/toggle-active`

### 3.25. Minimal System & Health Endpoints (`Program.cs`)

| Method | Endpoint | Truy cập | Ghi chú |
|---|---|---|---|
| GET | `/health` | Public (qua Caddy) | Liveness payload `{ status: "healthy", timestamp }` |
| GET | `/health/live` | Public (qua Caddy) | Liveness probe nhẹ cho container |
| GET | `/health/ready` | Public (qua Caddy) | Readiness probe kiểm tra `Database.CanConnectAsync()` (`200` / `503`) |
| GET | `/metrics` | **Internal Docker only** (`X-Metrics-Key` hoặc SuperAdmin JWT) | **Caddy chặn `403` từ public internet**; Prometheus scrape nội bộ `hotelsaas-backend-api:5000/metrics` |

---

## 4. Phân Hệ Vận Hành Ca Thu Ngân & Khóa Phòng Thông Minh Mô Phỏng (`[Implemented]`)

> Hai controller dưới đây cùng bảng `GuestProfile` đã được triển khai hoàn chỉnh, hợp nhất lên `origin/main` và kiểm thử hồi quy E2E từ Tuần 09 – Tuần 10.

### 4.1. `CashierShiftsController` (`/api/cashier-shifts`) `[Implemented]`

| Method | Endpoint | Auth / Permission | CQRS Handler & Mô tả |
|---|---|---|---|
| GET | `/api/cashier-shifts/current` | `PAYMENTS:Read` | `GetCurrentCashierShiftQuery` — Lấy ca thu ngân đang mở tại chi nhánh |
| GET | `/api/cashier-shifts/history` | `PAYMENTS:Read` | `GetCashierShiftHistoryQuery` — Lịch sử các ca đã đóng & chênh lệch tiền mặt |
| POST | `/api/cashier-shifts/open` | `PAYMENTS:Update` | `OpenCashierShiftCommand` — Mở ca mới với `OpeningFloatVnd` (chống mở trùng 2 ca `Open`) |
| POST | `/api/cashier-shifts/{id:guid}/close` | `PAYMENTS:Update` | `CloseCashierShiftCommand` — Tổng hợp `Payments`, đối chiếu `ActualCountedCashVnd`, tính `VarianceVnd` và ghi `AuditLog` |

### 4.2. `SmartLocksController` (`/api/smart-locks`) `[Implemented - Software Simulation]`

| Method | Endpoint | Auth / Permission | CQRS Handler & Mô tả |
|---|---|---|---|
| GET | `/api/smart-locks/devices` | `ROOMS:Read` | `GetSmartLockDevicesQuery` — Danh sách khóa mô phỏng (`MockVirtual`), trạng thái pin/online theo phòng |
| PUT | `/api/smart-locks/devices` | `ROOMS:Update` | `UpsertSmartLockDeviceCommand` — Gán hoặc cập nhật `DeviceCode`, `Provider` cho `RoomId` |
| GET | `/api/smart-locks/access-logs` | `ROOMS:Read` | `GetSmartLockAccessLogsQuery` — Nhật ký thao tác khóa (**chỉ trả `MaskedPin`**, `0` lần lộ PIN dạng rõ) |
| POST | `/api/smart-locks/devices/{roomId:guid}/test` | `ROOMS:Update` | `TriggerSmartLockTestCommand` — Kiểm tra kết nối mô phỏng theo `roomId` và ghi `TestConnection` vào `SmartLockAccessLog` |

---

## 5. Contracts Tiêu Biểu

### 5.1. Chuyển Đổi Ngữ Cảnh (`POST /api/auth/switch-context`)

```json
// Request
{
  "tenantId": "e0b9a674-3259-4d2b-a3d8-3a216b5a3401",
  "propertyId": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
}

// Response 200 OK (ví dụ minh họa, không chứa token thật)
{
  "success": true,
  "data": {
    "accessToken": "<JWT_ACCESS_TOKEN>",
    "refreshToken": "<REFRESH_TOKEN>",
    "expiresAtUtc": "2026-12-05T12:00:00Z",
    "currentTenant": { "id": "e0b9a674-3259-4d2b-a3d8-3a216b5a3401", "name": "LuxeStay Demo Group" },
    "currentProperty": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "LuxeStay Da Nang", "code": "LS-DN" },
    "permissions": ["ROOMS:15", "RESERVATIONS:7", "PAYMENTS:3"]
  }
}
```

### 5.2. Cấp & Thu Hồi Quyền Hỗ Trợ Kỹ Thuật (`SupportAccessGrant`)

- `POST /api/tenants/current/support-grants` — body gồm `targetSupportUserId` (trong allowlist), `reason` (bắt buộc), `durationMinutes` (giới hạn thời gian), `scope` (`READ_ONLY` | `DIAGNOSTIC`).
- `POST /api/tenants/current/support-grants/{grantId:guid}/revoke` — thu hồi tức thì (`RevokedAtUtc != null`), ghi nhận `SupportAuditLog`.

### 5.3. Phát Hành & Gửi Email PDF Hóa Đơn (`POST /api/invoices/issue` & `POST /api/invoices/send-email`)

```json
// POST /api/invoices/issue
{
  "reservationId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "propertyId": "11111111-2222-3333-4444-555555555555",
  "buyerCompanyName": "Cong ty TNHH Minh Hoa",
  "buyerTaxCode": "0312345678",
  "buyerAddress": "123 Nguyen Hue, TP.HCM",
  "buyerEmail": "accounting@example.test",
  "notes": "Xuat hoa don VAT"
}

// POST /api/invoices/send-email
{
  "invoiceId": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "reservationId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "recipientEmail": "guest@example.test",
  "propertyId": "11111111-2222-3333-4444-555555555555"
}
```

---

## 6. Mã Lỗi Chuẩn Hóa & Kiểm Thử Âm Tính (Fail-Closed Multi-Tenant & Security)

| Mã lỗi (`errorCode`) | HTTP | Điều kiện kích hoạt | Lớp xử lý |
|---|:---:|---|---|
| `ERR_CONTEXT_MISMATCH` | 400 | Header `X-Property-Id` không khớp claim JWT | `TenantPropertyContextMiddleware` |
| `ERR_MISSING_PROPERTY_CONTEXT` | 400/403 | Gọi API Property-scoped nhưng thiếu `PropertyId` | Fail-closed middleware / query filter |
| `ERR_PROPERTY_NOT_IN_TENANT` | 403 | `X-Property-Id` không thuộc `TenantId` của user | Middleware / MediatR handler |
| `ERR_FORBIDDEN_PROPERTY_SCOPE` | 403 | Nhân sự chi nhánh A gửi request vào chi nhánh B | `RequirePermission` / RBAC check |
| `ERR_MEMBERSHIP_INACTIVE` | 403 | `TenantStaff.IsActive == false` | Auth & authorization handler |
| `ERR_SUPPORT_GRANT_REQUIRED` / `EXPIRED` / `REVOKED` | 403 | Platform Staff thiếu grant hoặc grant hết hạn / đã thu hồi | Support grant validation |
| `ERR_FORBIDDEN_INSUFFICIENT_PERMISSIONS` | 403 | Thiếu bitmask quyền (vd: Accountant duyệt hoàn tiền D23) | `RequirePermissionAttribute` |
| `ERR_METRICS_DISABLED` | 503 | SuperAdmin tắt xuất metrics Prometheus runtime | `Program.cs` `/metrics` |
| `SOCIAL_LOGIN_DISABLED` | 503 | Gọi `POST /api/auth/social-login` kế thừa | `AuthController` |
| `401 Unauthorized` (SePay Webhook) | 401 | Thiếu hoặc sai `Apikey` / `HMAC-SHA256` trên `/api/webhooks/sepay` | `WebhooksController` |
| `423 / 401` Account Lockout (`BR-SEC03`) | 401/423 | Sai mật khẩu liên tiếp (`FailedLoginCount` vượt ngưỡng, còn `LockoutEndUtc`) | Login handler |

---

## 7. SignalR Hub Thực Tế (`[Implemented]`)

Hệ thống sử dụng **1 SignalR Hub hợp nhất** đăng ký tại `Program.cs` (`app.MapHub<NotificationHub>("/hubs/notifications").RequireAuthorization();`) — gom nhóm client theo `PropertyId` với kiểm tra fail-closed đa chi nhánh:

| Hub | URL | Contract (`INotificationClient`) Events | Mục đích |
|---|---|---|---|
| **NotificationHub** | `/hubs/notifications` | `ReceiveNewReservation` | Cảnh báo đơn đặt phòng mới cho lễ tân chi nhánh |
| **NotificationHub** | `/hubs/notifications` | `ReceiveReservationStatusUpdated` | Cập nhật trạng thái booking realtime (check-in/out/cancel) |
| **NotificationHub** | `/hubs/notifications` | `ReceiveHousekeepingAlert` | Đẩy thông báo dọn phòng realtime tới `housekeeping.page.ts` |
| **NotificationHub** | `/hubs/notifications` | `ReceiveBookingPaymentConfirmed` | Làm mới màn hình thu ngân & B2C ngay khi webhook SePay/VNPay xác nhận |
| **NotificationHub** | `/hubs/notifications` | `ReceiveBookingCancellationRequested` | Cảnh báo yêu cầu hủy / hoàn tiền D23 |
| **NotificationHub** | `/hubs/notifications` | `ReceiveHoldExpired` | Thông báo đơn giữ phòng tạm đã hết hạn TTL |
