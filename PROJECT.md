# Project: Hotel SaaS Platform v2 (LuxeStay Cloud) — Architecture & Implementation Reference

> **Đề tài:** `578` - Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (HCMUTE)  
> **Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
> **Mốc đồng bộ mã nguồn:** `origin/main @ d88ed2b` (`origin/develop @ 64213c3`, Tuần 10/15)  
> **Môi trường thử nghiệm:** `https://luxustay.duckdns.org`

---

## 1. Kiến trúc Tổng thể (Clean Architecture & Multi-Tenant SaaS)

### 1.1. Backend (`.NET 10` Clean Architecture + CQRS + PostgreSQL 17)
```text
HotelSaas.Domain         -> 38 Domain Entities, Enums, Domain Exceptions, Scoping Interfaces (0 external dependencies)
HotelSaas.Application    -> CQRS Commands/Queries (MediatR), FluentValidation, DTOs, Service Interfaces
HotelSaas.Infrastructure -> EF Core (PostgreSQL 17, 17 Migrations), Global Query Filters, Interceptors, External Clients
HotelSaas.WebApi         -> 33 Concrete REST Controllers (+ BaseApiController), Middlewares, SignalR NotificationHub
```

### 1.2. Frontend (`Angular 22` Standalone Signals + Tailwind CSS LuxeStay v3)
```text
frontend/src/app/core/     -> Services (HttpClient isolation, I18nService VI/EN, TokenStorageService), Guards, Interceptors
frontend/src/app/shared/   -> Reusable Standalone UI Components (BrandLogo v3, PageHeader, StatCard, StatusBadge...), Pipes
frontend/src/app/features/ -> Lazy-loaded Standalone Pages (ChangeDetectionStrategy.OnPush, Angular Signals)
frontend/src/app/layouts/  -> AdminLayout, AuthLayout, GuestLayout (Warm Obsidian Dark/Light Mode, responsive 375x812)
```

### 1.3. Cách ly Đa doanh nghiệp & Đa chi nhánh (Fail-Closed + Zero-Trust `D24`)
- `ITenantScopedEntity` (`Guid TenantId`) và `IPropertyScopedEntity` (`Guid TenantId`, `Guid PropertyId`).
- EF Core Global Query Filters tự động lọc dữ liệu theo `TenantId` và `PropertyId` trên mọi truy vấn.
- `TenantPropertySaveChangesInterceptor` tự động gán và kiểm tra chéo phạm vi thực thể khi `SaveChangesAsync()`.
- `TenantPropertyContextMiddleware` phân loại 4 tầng endpoint (`Public`, `Authenticated User`, `Tenant-wide`, `Property-scoped`), từ chối ngay (`401`/`403`) khi thiếu ngữ cảnh hợp lệ.
- **Quy tắc Zero-Trust `D24`:** Tài khoản `SuperAdmin` không được tự động vượt rào đọc dữ liệu vận hành của doanh nghiệp; mọi phiên hỗ trợ kỹ thuật bắt buộc phải có `SupportAccessGrant` còn hiệu lực do `Tenant Owner` cấp và ghi vết vào `SupportAuditLog`.

### 1.4. Xác thực Gói A, Định danh Xã hội & Phân quyền Bitmask RBAC
- **Đăng nhập hợp nhất (`POST /api/auth/login`):** Hỗ trợ một trường định danh `identifier` (nhận Email, Username hoặc Số điện thoại chuẩn hóa E.164 qua `PhoneNumberNormalizer`) kèm cờ `rememberMe` điều phối lưu trữ phiên qua `TokenStorageService`.
- **Google Identity Services (`POST /api/auth/google-login`):** Xác thực Google ID Token, tự động đối sánh tài khoản hiện hữu và xử lý chống xung đột khóa duy nhất (`23505`). *(Cổng `POST /api/auth/social-login` cũ cho Facebook đã khóa cứng `503 SOCIAL_LOGIN_DISABLED`).*
- **Firebase Phone OTP (`POST /api/auth/verify-phone-firebase` & `POST /api/auth/reset-password-phone` (`ResetPasswordByPhoneCommand`)):** Phục vụ xác minh kép (Dual-Verification), khôi phục mật khẩu kênh đôi (Email + SMS OTP) và xác thực SĐT khi giữ phòng B2C; hỗ trợ xác minh qua Firebase Admin SDK kèm cơ chế dự phòng chữ ký số **RS256 JWKS** (`FirebaseAuthService.cs`).
- **Thẻ giữ phòng đã đăng nhập (`/booking/hold`):** Tự động điền thông tin và miễn nhập lại OTP khi khách đã xác thực SĐT đặt phòng cho chính mình, có nút chuyển sang chế độ *"Đặt phòng hộ cho người khác"* và bảo toàn tham số `returnUrl` qua `router.navigateByUrl`.
- **Bitmask RBAC O(1):** `19` danh mục `PermissionFunction` kết hợp mặt nạ bit `PermissionAction` (`Read=1, Create=2, Update=4, Delete=8, Approve=16, Export=32, Manage=64`), thẩm định quyền trực tiếp từ cơ sở dữ liệu theo từng yêu cầu.

---

## 2. Kiểm kê Phân hệ Nghiệp vụ Cốt lõi (Đồng bộ Tuần 10)

| Nhóm | Phân hệ | Hiện thực kỹ thuật trên `origin/main @ d88ed2b` | Trạng thái |
| :--- | :--- | :--- | :---: |
| **B2C & Địa lý** | Tìm kiếm 34 Tỉnh/Thành & Giữ phòng 15 phút | Dữ liệu hành chính 2 cấp (`34` tỉnh/thành, `10.060` xã/phường) có cache byte UTF-8 trên `LocationsController` (`p99 = 213,66 ms` ở 100 VUs), bản đồ Leaflet/OpenStreetMap, báo giá 5 phút (`QuotesController`), giữ chỗ **15 phút** (`PendingPayment`, `ExpiredHoldSweepBackgroundService`). | `[Implemented]` |
| **Thanh toán B2C** | VietQR + Đối soát tự động SePay Webhook | Luồng chuyển khoản B2C chính: đặt cọc `30%`, sinh mã VietQR theo cấu hình ngân hàng từng chi nhánh (`PrintTemplateConfig`), tiếp nhận và đối soát tự động qua `WebhooksController` (`POST /api/webhooks/sepay` và `/api/webhooks/sepay/{propertyId}`) với kiểm tra khóa hằng thời gian (`SepayApiKey`) và chống ghi trùng. | `[Implemented]` |
| **Cổng Sandbox** | VNPay Sandbox & Kiểm thử Kỹ thuật | `PaymentsController` tạo URL thanh toán HMAC-SHA512 và xử lý IPN idempotent (`GET /api/payments/vnpay/ipn`); giới hạn rõ trong phạm vi **Sandbox và kiểm thử tích hợp kỹ thuật**, không bật làm cổng thu thương mại trực tiếp trên B2C. | `[Implemented - Sandbox]` |
| **Hóa đơn & Thu ngân** | Hóa đơn PDF QuestPDF gắn QR, SMTP & Ca thu ngân | Phát hành hóa đơn tự động/thủ công (`InvoicesController`), kết xuất PDF A4 qua `ReportExportService` có nhúng mã QR (`QRCoder` từ `LookupToken` cho đơn B2C và fallback `?code=RES-...` cùng `TaxNumber` cho đơn Walk-in), gửi email đính kèm PDF qua `GmailSmtpEmailService` (`POST /api/invoices/send-email`), mở/đóng và đối soát tiền mặt ca thu ngân (`CashierShift`, `CashierShiftsController`). | `[Implemented]` |
| **Vận hành PMS** | Đặt phòng, Lễ tân, Buồng phòng & CRM | Thuê theo giờ và qua đêm trên cùng lịch phòng, khóa giao dịch PostgreSQL (`pg_advisory_xact_lock`), đệm dọn phòng tối thiểu **30 phút**, luồng buồng phòng `Dirty -> Cleaning -> Clean` phát sự kiện qua `NotificationHub` (`/hubs/notifications`), hồ sơ khách hàng CRM/VIP/Blacklist (`GuestProfile`, `GuestsController`). | `[Implemented]` |
| **IoT Mô phỏng** | Khóa phòng thông minh (`SmartLock`) | Thực thể `SmartLockDevice` (`Provider = MockVirtual`) và nhật ký `SmartLockAccessLog` (chỉ lưu `MaskedPin`, không bao giờ lưu hay hiển thị PIN dạng rõ trên log/danh sách), cấp/đổi/thu hồi mã PIN trên `Reservation.SmartLockPin` qua `SmartLocksController` (`/api/smart-locks`) và ngăn thao tác `SmartLockDrawerComponent` ngay trên sơ đồ phòng `/rooms`. | `[Implemented - Simulated]` |
| **Trí tuệ Nhân tạo** | AI Smart Search, Concierge & Gợi ý Giá | Gọi mô hình **`gemini-3.5-flash-lite`** qua `GeminiAiClient.cs` (`AiController`), đối chiếu dữ liệu phòng trống và giá thật từ PostgreSQL, bắt buộc quản lý xác nhận trước khi áp dụng giá đề xuất và tự động chuyển sang bộ xử lý quy tắc dự phòng (`rule-fallback`) khi dịch vụ ngoài gián đoạn; ghi vết vào `AiUsageLog`. | `[Implemented]` |
| **Đa ngôn ngữ & UI** | Song ngữ VI/EN, WCAG 2.1 AA & Hạ tầng PLG | `I18nService` bằng Angular Signals + `TranslatePipe`, nhận diện thương hiệu LuxeStay v3 (tương phản huy hiệu đạt `5,48:1` chuẩn WCAG 2.1 AA), triển khai Docker Compose trên VPS sau Caddy 2 Reverse Proxy kèm cụm giám sát `Prometheus + Loki + Promtail + Grafana`. | `[Implemented]` |

---

## 3. Cấu trúc Mã nguồn Trọng tâm

### 3.1. Backend (`backend/src/`)
- **Domain Entities (`38` tệp tại `HotelSaas.Domain/Entities/`):** `User`, `RefreshToken`, `SocialIdentity`, `Tenant`, `Property`, `TenantStaff`, `AccessRole`, `PermissionFunction`, `RolePermission`, `SupportAccessGrant`, `SupportAuditLog`, `RoomType`, `RoomTypeRate`, `RoomTypeRateAudit`, `PropertySurchargePolicy`, `Room`, `Reservation`, `Payment`, `Invoice`, `InvoiceItem`, `PrintTemplateConfig`, `Promotion`, `GuestLoyaltyMembership`, `LoyaltyPointTransaction`, `GuestReview`, `HousekeepingTask`, `Notification`, `AuditLog`, `AiUsageLog`, `SubscriptionPlan`, `Subscription`, `SubscriptionPayment`, `TenantContract`, `SystemBanner`, `GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`.
- **WebApi Controllers (`34` tệp tại `HotelSaas.WebApi/Controllers/`):** `BaseApiController` và `33` controller nghiệp vụ (bao gồm `AuthController`, `PublicController`, `QuotesController`, `LocationsController`, `ReservationsController`, `RoomsController`, `RoomTypesController`, `HousekeepingController`, `PaymentsController`, `WebhooksController`, `InvoicesController`, `CashierShiftsController`, `GuestsController`, `SmartLocksController`, `ReportsController`, `AiController`, `SubscriptionsController`, `PlatformTenantsController`, `PlatformObservabilityController`...).
- **Realtime Hub (`1` Hub hợp nhất):** `NotificationHub` định tuyến tại `/hubs/notifications` (nhóm sự kiện theo `tenant:{tenantId}`, `property:{propertyId}`, `user:{userId}`).

### 3.2. Frontend (`frontend/src/app/` & `frontend/e2e/`)
- **B2C Marketplace:** Trang chủ tìm kiếm 34 tỉnh/thành, trang khám phá bản đồ đôi (`/explore`), chi tiết chi nhánh, trang giữ chỗ `/booking/hold` (OTP + thẻ khách đã đăng nhập / đặt hộ), trang thanh toán VietQR `/booking/status/:token` và tra cứu đơn `/booking/lookup`.
- **PMS & Chain Admin:** Bảng điều khiển KPI, sơ đồ phòng `/rooms` tích hợp `SmartLockDrawerComponent`, lịch đặt phòng `/reservations`, bảng điều phối buồng phòng `/housekeeping` (tối ưu di động `375x812`), thu ngân & ca làm việc `/payments`, sổ cái hóa đơn & biểu đồ doanh thu `/reports`, bảng giá & gợi ý AI `/rates`, hồ sơ khách CRM `/guests`, quản lý nhân sự & phân quyền RBAC `/staff`.
- **Platform Governance:** Quản trị doanh nghiệp thuê bao, xác nhận nâng gói (`PlatformTenantsController`), bảng giá gói SaaS, hợp đồng, thông báo hệ thống và giám sát vận hành `/platform-monitoring`.
- **Playwright E2E (`3` tệp spec / `17` kịch bản):** `frontend/e2e/core-flows.spec.ts`, `frontend/e2e/housekeeping-crm.spec.ts`, `frontend/e2e/week9-operations.spec.ts`.

---

## 4. Cổng Kiểm chứng Chất lượng Tự động (Quality Gates)

```bash
# 1. Backend Build & Integration/Unit Tests (.NET 10 + PostgreSQL 17 thật)
dotnet build backend/HotelSaas.slnx --verbosity minimal
dotnet test backend/HotelSaas.slnx --no-build

# 2. Frontend Production Build & Unit Tests (Angular 22 + Vitest)
npm --prefix frontend run build
npm --prefix frontend test -- --watch=false

# 3. End-to-End & Load Tests
npx --prefix frontend playwright test
k6 run scripts/load-tests/public-search.k6.js
```

### Thống kê kiểm thử xác thực tại `origin/main @ d88ed2b`
- **Backend Automated Tests (`xUnit` + `WebApplicationFactory` trên PostgreSQL 17 thật):** **`1.119 / 1.119` PASS** (`0` build errors, `0` build warnings, `0` cảnh báo bảo mật NuGet).
- **Frontend Unit Tests (`Vitest`):** **`1.186 / 1.186` PASS** trên **`91` tệp kiểm thử** (`85` `.spec.ts` + `6` `.test.ts`, `0` build errors).
- **End-to-End Browser Tests (`Playwright`):** **`17` kịch bản** trên **`3` tệp spec** (`17 / 17` PASS trên Local Stack).
- **Performance & Realtime Benchmarks (`k6`):** **`3` kịch bản** (`public-search.k6.js`, `signalr-hub.k6.js`, `vnpay-checkout-ipn.k6.js`); API danh mục tỉnh đạt `p99 = 213,66 ms < 400 ms` dưới tải cao 100 VUs trên Staging.
- **API Regression Collection (`Bruno`):** Bộ kịch bản kiểm thử hợp đồng REST & cách ly đa chi nhánh.

---

## 5. Ranh giới Đồ án Tham chiếu Cũ (Legacy Reference Note)

Dự án tham chiếu tiền nhiệm của nhóm được viết trên *Spring Boot 3.2 / Java 21 / SQL Server* cho mô hình khách sạn đơn lẻ. **Hotel SaaS Platform v2 (LuxeStay Cloud)** được thiết kế và hiện thực mới toàn bộ từ đầu trên `.NET 10 + Angular 22 + PostgreSQL 17` theo kiến trúc Multi-Tenant / Multi-Branch SaaS, bổ sung phân quyền Bitmask RBAC 3 tầng, Zero-Trust `D24`, giữ phòng 15 phút dùng chung tồn kho giờ/đêm, đối soát tự động VietQR/SePay theo từng chi nhánh, khóa phòng mô phỏng `SmartLockDevice` và cụm giám sát PLG.
