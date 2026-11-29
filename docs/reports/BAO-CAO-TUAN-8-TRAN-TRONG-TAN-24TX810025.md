# BÁO CÁO TIẾN ĐỘ TUẦN 08 — ĐỀ TÀI 578 (HCMUTE)
## Hệ Thống Quản Lý Chuỗi Lưu Trú & Đặt Phòng Trực Tuyến Đa Chi Nhánh — LuxeStay Cloud (Hotel SaaS Platform v2)

---

## 1. Thông Tin Sinh Viên, Đề Tài & Ngữ Cảnh Git

| Hạng mục | Thông tin |
|---|---|
| **Họ và tên** | Trần Trọng Tân |
| **MSSV** | `24TX810025` |
| **Tài khoản GitHub** | `trantrongtan096` |
| **Đề tài** | Đề tài 578 — LuxeStay Cloud (Hotel SaaS Platform v2: `.NET 10` + `Angular 22` + `PostgreSQL 17` + `SignalR`) |
| **Repository** | `https://github.com/GinNgo/hotel-saas-v2` |
| **Nhánh làm việc duy nhất Tuần 08** | `feature/tan-week8-playwright-housekeeping-crm` |
| **Commit cơ sở (Base)** | `origin/develop @ cd7bf3d1802948c292a5af02750a9b7de4035029` (hậu duệ trực tiếp của mốc `369537f`, đã tích hợp phần Tuần 8 của An và Nguyên) |
| **Mốc `origin/main` tại thời điểm đối chiếu** | `d5c1080bb46661e42adf94e1d7f948d01e33a6ee` |
| **Kiểm chứng Staging `/health/ready`** | `GET https://luxustay.duckdns.org/health/ready` → **HTTP 200 OK** (`{"status":"ready","database":"connected"}`) |
| **Trạng thái nhánh Tuần 06 / Tuần 07** | Bảo toàn nguyên vẹn: `feature/tan-week6-security-e2e-d23` (`71daa2f`), `feature/tan-week6-operations-signalr-loadtest` (`9f400b6`) và `feature/tan-week7-playwright-housekeeping-crm` (`dea8bb8`, đã push lên `origin`). Không xóa, không tạo nhánh phụ, không reset/clean |
| **Ngày hoàn thiện nghiệm thu** | `29/11/2026` |

---

## 2. Phạm Vi Nhiệm Vụ Tuần 08 (`T01` – `T04`) & 4 Nhóm Tích Hợp Mở Rộng (A/B/C/D)

Theo phân công chính thức tại `docs/team/KE-HOACH-CHI-TIET-TUAN-8.md` (Mục `3.3`) và `docs/team/GIAO-VIEC-VA-PROMPT-TUAN-8.txt` (`PHAN 3`), công việc gồm:

1. **`T01` — Playwright E2E (10 luồng cốt lõi + 2 luồng mở rộng):** Cấu hình Chromium & `frontend/playwright.config.ts`, tự động hóa 12 kịch bản thật không mock HTTP (bao gồm **Flow 04 VietQR-only B2C + `/booking/vnpay-return` + SePay HMAC-SHA256 `X-SePay-Signature` / `Apikey` + `/booking/status/:token`**, invalid JWT 401 ở Flow 05, chặn chi trùng D23 ở Flow 08, non-SuperAdmin `/forbidden` ở Flow 09, 2-browser SignalR ở Flow 11, Guest CRM UI ở Flow 12).
2. **`T02` — Housekeeping SignalR Realtime Push:** Nối trực tiếp `NotificationService` vào `housekeeping.page.ts` (`ReceiveHousekeepingAlert`, `ReceiveReservationStatusUpdated`), lọc `tenantId`/`propertyId`, chống trùng lặp, reload khi reconnect, dọn `tasks`/`housekeepingStaff` khi đổi chi nhánh, fallback polling 10s chỉ hoạt động khi SignalR ngắt kết nối.
3. **`T03` — Ma trận RBAC HTTP E2E `19 × 6`:** Kiểm chứng qua `WebApplicationFactory<Program>` + `JwtService` thật + PostgreSQL schema cô lập phủ đủ **19 / 19 `PermissionFunction` qua HTTP thật × 6 vai trò** (`114 / 114` ô) với contract chặt `HTTP 200 OK` / `201 Created` / `401` / `403` và zero-mutation.
4. **`T04` — Sửa lỗi Guest CRM không đụng Schema DB:** Hỗ trợ đầy đủ khách thiếu SĐT qua `GuestIdentity` (`phone:` → `email:` → `user:` → `reservation:`), lưu `IsVip` (nullable manual override) & `IsBlacklisted` trong `ReservationSnapshot` JSON bảo toàn 100% metadata đặt phòng (`HoldExpiresAtUtc`, `HoldExpiredNotifiedAtUtc`, `LookupToken`, `DepositRequired`, ...).
5. **Phạm vi tích hợp bổ sung do sinh viên xác nhận triển khai trên nhánh cá nhân (4 nhóm A + B + C + D — gửi nhóm trưởng An và Nguyên review khi tích hợp, không tạo EF Migration, không sửa `Program.cs`/`ApplicationDbContext.cs`/`Domain/Entities`):**
   - **Nhóm A (Housekeeper Permission-Gating):** Bổ sung kiểm tra `RESERVATIONS:Read`, `PAYMENTS:Read`, `ROOMS:Read`, `DASHBOARD:Read`, `AUDIT_LOGS:Read` + stale-context guard trong `notification.service.ts` và `dashboard.page.ts`, kèm 10 regression tests mới.
   - **Nhóm B (Đồng bộ RBAC `ROLES` vs `STAFF`):** Đồng bộ các endpoint `/api/staff/roles*` trên `StaffController.cs` sang `ROLES` (giữ `GET /api/staff/roles` với `[RequireAnyPermission("ROLES", Read, "STAFF", Read)]` để không ảnh hưởng dropdown gán nhân sự).
   - **Nhóm C (Khắc phục Invoice HTTP 500 trên PostgreSQL 17):** Viết lại projection trong `InvoiceLedgerScope.cs`, `GetInvoicesQueryHandler.cs` và `GetMonthlyArSummaryQueryHandler.cs` bằng class property-initializer để EF Core 10/Npgsql dịch 100% sang SQL PostgreSQL (không `.AsEnumerable()`, không tải toàn bộ bảng về RAM).
   - **Nhóm D (Minh chứng UI nhúng trong báo cáo):** Lưu 24 ảnh PNG thực tế vào `docs/reports/evidence/week8/` và nhúng trực tiếp tại Mục 15.

---

## 3. Phân Loại Chính Xác Toàn Bộ 59 File Đã Sửa / Tạo Mới

### 3.1. File thuộc `ALLOWED FILES` Tuần 08 ban đầu (27 file)
- **Modified (15):**
  - `frontend/package.json`, `frontend/package-lock.json`
  - `frontend/src/app/features/housekeeping/housekeeping.page.ts`, `frontend/src/app/features/housekeeping/housekeeping.page.spec.ts`
  - `frontend/src/app/features/guests/guests.page.ts`, `frontend/src/app/core/models/guest.model.ts`, `frontend/src/app/core/services/guest.service.ts`
  - `backend/src/HotelSaas.Application/Guests/Commands/UpdateGuestNotes/UpdateGuestNotesCommand.cs`, `UpdateGuestNotesCommandValidator.cs`
  - `backend/src/HotelSaas.Application/Guests/DTOs/GuestDirectoryDto.cs`
  - `backend/src/HotelSaas.Application/Guests/Queries/GetGuestDirectory/GetGuestDirectoryQuery.cs`, `GetGuestHistory/GetGuestHistoryQuery.cs`
  - `backend/src/HotelSaas.Application/Reservations/DTOs/ReservationSnapshot.cs`
  - `backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs`
  - `backend/tests/HotelSaas.WebApi.Tests/Security/CrossBranchSecurityE2ETests.cs`
- **Added (12):**
  - `frontend/playwright.config.ts`, `frontend/e2e/support.ts`, `frontend/e2e/core-flows.spec.ts`, `frontend/e2e/housekeeping-crm.spec.ts`, `frontend/e2e/README.md`
  - `frontend/src/app/features/housekeeping/housekeeping-realtime.spec.ts`, `frontend/src/app/features/guests/guests.page.spec.ts`
  - `backend/src/HotelSaas.Application/Guests/GuestIdentity.cs`
  - `backend/tests/HotelSaas.Application.Tests/Guest/GuestDirectoryAndNotesTests.cs`
  - `backend/tests/HotelSaas.WebApi.Tests/Security/RbacPermissionMatrixE2ETests.cs`, `GuestCrmPostgresTests.cs`
  - `docs/reports/BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md`

### 3.2. File mở rộng Nhóm A + B + C + D trên nhánh cá nhân (8 code/test files + 24 ảnh PNG — gửi nhóm trưởng review)
- **Nhóm A — Housekeeper Permission-Gating:**
  - `frontend/src/app/core/services/notification.service.ts` *(Modified)*
  - `frontend/src/app/core/services/notification.service.spec.ts` *(Added — 5 regression tests)*
  - `frontend/src/app/features/dashboard/dashboard.page.ts` *(Modified)*
  - `frontend/src/app/features/dashboard/dashboard.page.spec.ts` *(Added — 5 regression tests)*
- **Nhóm B — RBAC `ROLES` / `STAFF` Policy Sync:**
  - `backend/src/HotelSaas.WebApi/Controllers/StaffController.cs` *(Modified — 6 role endpoints)*
- **Nhóm C — Invoice EF Core SQL Translation Fix:**
  - `backend/src/HotelSaas.Application/Invoices/InvoiceLedgerScope.cs` *(Modified)*
  - `backend/src/HotelSaas.Application/Invoices/Queries/GetInvoices/GetInvoicesQueryHandler.cs` *(Modified)*
  - `backend/src/HotelSaas.Application/Invoices/Queries/GetMonthlyArSummary/GetMonthlyArSummaryQueryHandler.cs` *(Modified)*
- **Nhóm D — UI Evidence:**
  - `docs/reports/evidence/week8/*.png` *(Added — 24 ảnh chụp thật từ Chromium, 0 bí mật)*

---

## 4. Kết Quả Kiểm Thử Playwright E2E — Đạt **12 / 12 PASS (100%)** Trên Local Stack

### 4.1. Lịch sử đối chiếu các lượt chạy Playwright (bảo toàn lịch sử Before/After)

| Lượt chạy | Môi trường | Database | Kết quả | Thời lượng | Ghi chú |
|---|---|---|---|---:|---|
| Run #1 (Baseline trước sửa) | Local `127.0.0.1:4200` → WebApi `5283` | `hotel_saas_dev_week8e2e` (đã xóa) | `11 / 12 PASS, 1 FAIL` | `1.2m` | Flow 07 FAIL do lỗi P1 `/forbidden` |
| Run #2 (Staging `@public`) | Staging `https://luxustay.duckdns.org` | Staging thật (chỉ đọc) | **`3 / 3 PASS, 0 FAIL`** | `6.5s` | Flow `01`, `02`, `04` (phần `@public`) PASS |
| Run #3 (Trước phê duyệt Nhóm A) | Local `127.0.0.1:4200` → WebApi `5283` | `hotel_saas_dev_week8e2e_v2` (đã xóa) | `11 / 12 PASS, 1 FAIL` | `1.3m` | Flow 07 FAIL tái hiện ổn định (đã lưu `TEST-01-playwright-summary.png`) |
| **Run #4 (Final sau sửa Nhóm A+B+C)** | **Local `127.0.0.1:4200` → WebApi `5283`** | **`hotel_saas_dev_week8e2e_v3` (đã xóa)** | **`12 / 12 PASS, 0 FAIL, 0 SKIPPED`** | **`54.5s`** | **Toàn bộ 12 luồng PASS trong 1 lượt liền mạch duy nhất (`TEST-02-playwright-final-summary.png`)** |

### 4.2. Chi tiết từng kịch bản (Run #4 Final vs Staging)

| # | Kịch bản Playwright | Local Stack (Run #4 Final) | Staging (`luxustay.duckdns.org`) | Ghi chú kiểm chứng |
|---|---|---:|---:|---|
| 01 | B2C Discovery: 34 tỉnh/thành, `app-booking-filter-bar`, kết quả tìm kiếm `@public` | **PASS** (`2.4s`) | **PASS** (`2.3s`) | Tương thích hoàn toàn với `ai-smart-search-bar` |
| 02 | Chi tiết cơ sở lưu trú & hiển thị chọn phòng `@public` | **PASS** (`1.6s`) | **PASS** (`1.7s`) | Mở trực tiếp `/booking/properties/:slug` |
| 03 | Khách đã xác thực áp mã `E2EWEEK8` & tạo giữ phòng 15 phút | **PASS** (`3.8s`) | **BLOCKED** | HTTP `201`, `holdExpiresAtUtc` trong khoảng `14–16 phút` |
| 04 | VietQR-only B2C, `/booking/vnpay-return`, SePay `HMAC-SHA256` & `Apikey`, `/booking/status/:token` `@public` | **PASS** (`2.4s`) | **PASS phần `@public` (`1.1s`)** / **BLOCKED phần ghi** | `401` khi thiếu/sai chữ ký; không có radio VNPay; HMAC-SHA256 → `200` (`confirmed`); lặp `Apikey` → `200` (`duplicate`); `/booking/status/:token` hiện `Đã xác nhận` |
| 05 | PMS Owner giữ ngữ cảnh HQ sau F5 reload & chặn invalid JWT (`401`) | **PASS** (`4.5s`) | **BLOCKED** | Invalid JWT → `401`; giữ `hotelsaas_context_mode=hq` sau F5 |
| 06 | Lễ tân Walk-in tạo đơn qua form UI, Check-in & Check-out | **PASS** (`8.6s`) | **BLOCKED** | Đủ luồng modal tạo mới → `201` → Check-in → Check-out |
| 07 | **Buồng phòng (`HOUSEKEEPER`) tự nhận việc (`claim`) → `start` → `complete` phòng `102`** | **PASS** (`3.9s`) | **BLOCKED** | **Đã khắc phục hoàn toàn lỗi P1:** `0` request `403`, không bị đẩy `/forbidden`, hoàn tất `claim → start → complete` & giữ trạng thái sạch sau F5 |
| 08 | Manager duyệt hoàn tiền D23, ghi nhận 1 lần chi trả & chặn chi trùng | **PASS** (`5.3s`) | **BLOCKED** | Nút phê duyệt & chi trả biến mất sau hoàn tất |
| 09 | SuperAdmin đọc `/platform-users` & `/platform-tenants`; non-SuperAdmin bị chặn `/forbidden` | **PASS** (`5.1s`) | **BLOCKED** | `RECEPTIONIST` vào `/platform-users` bị chặn `/forbidden` |
| 10 | Lễ tân 1 chi nhánh bị chặn truy cập HTTP chéo chi nhánh (`403`) | **PASS** (`2.0s`) | **BLOCKED** | Trả `403 ERR_PROPERTY_FORBIDDEN` khi gửi `X-Property-Id` chi nhánh khác |
| 11 | *(Mở rộng)* Housekeeping SignalR realtime trên 2 phiên trình duyệt không reload | **PASS** (`8.7s`) | **BLOCKED** | Check-out phòng `201` → phiên Manager tự hiện task phòng `201` không reload |
| 12 | *(Mở rộng)* Guest CRM UI hiển thị khách thiếu SĐT, lưu VIP override & Blacklist | **PASS** (`4.2s`) | **BLOCKED** | Mở `RES-E2E-NOPHONE`, lưu VIP thủ công + Blacklist, reload giữ nguyên |

---

## 5. Kết Quả Housekeeping SignalR Realtime (`T02`) & Permission-Gating (`Nhóm A`)

- **`housekeeping.page.ts` (`T02`):** Lắng nghe `ReceiveHousekeepingAlert` & `ReceiveReservationStatusUpdated`, lọc `tenantId`/`propertyId`, chống trùng lặp (`seenRealtimeIds`), tự reload khi reconnect, xóa `tasks` & `housekeepingStaff` khi đổi chi nhánh, fallback polling 10s chỉ hoạt động khi SignalR ngắt kết nối và tự dừng khi `connected` hoặc `ngOnDestroy`.
- **`notification.service.ts` & `dashboard.page.ts` (`Nhóm A`):**
  - `NotificationService.hydrateInitialBranchSnapshot()` và `LivePropertyMonitorTransport.pollOnce()` kiểm tra `RESERVATIONS:Read` / `ROOMS:Read` fail-closed qua `TokenStorageService.hasPermission()` trước khi gọi API.
  - `DashboardPage.loadOperationalMetrics()`, `loadRoomsData()` và `loadChainHqData()` kiểm tra `RESERVATIONS:Read`, `PAYMENTS:Read`, `DASHBOARD:Read`, `ROOMS:Read`, `AUDIT_LOGS:Read` kèm stale-context check (`activePropertyId() !== propId`) và xóa sạch signal nhạy cảm khi mất quyền hoặc đổi chi nhánh.
  - **Không cấp thêm quyền cho `HOUSEKEEPER`, không sửa `SeedData`, không tắt `errorInterceptor` hay backend RBAC.**
- **Kết quả kiểm thử:**
  - `housekeeping.page.spec.ts`: **31 / 31 PASS**; `housekeeping-realtime.spec.ts`: **2 / 2 PASS**.
  - `notification.service.spec.ts`: **5 / 5 PASS**; `dashboard.page.spec.ts`: **5 / 5 PASS**; `notification-bell.component.spec.ts`: **26 / 26 PASS**.
  - Flow `07` (`HOUSEKEEPER` thật): **PASS (`3.9s`, `HOUSEKEEPER_403_AFTER_FIX = []`)**; Flow `11` (SignalR 2 trình duyệt): **PASS (`8.7s`)**.

---

## 6. Ma Trận RBAC HTTP E2E Đầy Đủ `19 × 6 = 114 / 114 Ô PASS` (`T03` + `Nhóm B` + `Nhóm C`)

- Sau khi đồng bộ `StaffController.cs` (Nhóm B) và khắc phục lỗi EF Core SQL translation trong `InvoiceLedgerScope.cs` (Nhóm C), **toàn bộ 19 / 19 `PermissionFunction` codes đều được kiểm chứng qua HTTP thật** trong `RbacPermissionMatrixE2ETests.cs` (không còn mã nào phải fallback sang handler-only):
  - `GET /api/staff/roles`: `[RequireAnyPermission("ROLES", Read, "STAFF", Read)]` (giữ dropdown gán vai trò cho nhân sự có `STAFF:Read`).
  - `GET /api/staff/roles/detailed`, `GET /api/staff/permissions/functions`: `[RequirePermission("ROLES", Read)]`.
  - `POST /api/staff/roles` (`Create`), `PUT /api/staff/roles/{id}` (`Update`), `DELETE /api/staff/roles/{id}` (`Delete`): `[RequirePermission("ROLES", ...)]`.
  - Toàn bộ endpoint nhân sự `/api/staff` giữ nguyên `[RequirePermission("STAFF", ...)]`.

| # | `PermissionFunction` | Live HTTP Contract Probe | `HOUSEKEEPER` | `RECEPTIONIST` | `MANAGER` | `OWNER` | `SUPER_ADMIN` *(không gắn TenantStaff)* | `Customer` |
|---:|---|---|---|---|---|---|---|---|
| 1 | `DASHBOARD` | `GET /api/dashboard/summary` | `200` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS *(Platform: `200`)* | `403` PASS |
| 2 | `PROPERTIES` | `GET /api/properties` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 3 | `ROOMS` | `GET /api/rooms` | `200` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 4 | `ROOM_TYPES` | `GET /api/room-types` | `403` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 5 | `RESERVATIONS` | `GET /api/reservations` | `403` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 6 | `GUESTS` | `GET /api/guests` | `403` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 7 | `CHECK_IN_OUT` | `POST /api/reservations/{id}/check-in` | `403` PASS *(DB giữ `Confirmed`)* | `200` PASS *(DB→`CheckedIn`)* | `200` PASS *(DB→`CheckedIn`)* | `200` PASS *(DB→`CheckedIn`)* | `403` PASS | `403` PASS |
| 8 | `HOUSEKEEPING` | `GET /api/housekeeping` | `200` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 9 | `PAYMENTS` | `GET /api/payments` | `403` PASS | `200` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 10 | `INVOICES` | `GET /api/invoices` | `403` PASS | **`200` PASS** | **`200` PASS** | **`200` PASS** | `403` PASS | `403` PASS |
| 11 | `REPORTS` | `GET /api/reports/revenue-summary` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 12 | `STAFF` | `GET /api/staff` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 13 | `ROLES` | `GET /api/staff/roles/detailed` | **`403` PASS** | **`403` PASS** | **`200` PASS** *(POST: `403`)* | **`200` PASS** *(POST: `201`)* | **`403` PASS** | **`403` PASS** |
| 14 | `SETTINGS` | `GET /api/print/template-config` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 15 | `SUBSCRIPTIONS` | `GET /api/subscriptions/current` | `403` PASS | `403` PASS | `403` PASS | `200` PASS | `403` PASS | `403` PASS |
| 16 | `PROMOTIONS` | `GET /api/promotions` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 17 | `REVIEWS` | `GET /api/reviews` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 18 | `AI_FEATURES` | `GET /api/ai/dynamic-pricing/recommendations` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |
| 19 | `AUDIT_LOGS` | `GET /api/audit-logs` | `403` PASS | `403` PASS | `200` PASS | `200` PASS | `403` PASS | `403` PASS |

- **Tổng kết RBAC:** **19 / 19 `PermissionFunction` qua HTTP thật**, **114 / 114 ô PASS (100%)**, `RbacPermissionMatrixE2ETests` **15 / 15 PASS** (gồm test `RolesAndStaff_LiveHttpPolicy` xác nhận `STAFF`-only bị chặn tạo/xem chi tiết vai trò `403`, `ROLES`-only đọc được vai trò `200` và bị chặn `/api/staff` `403`, `MANAGER` bị chặn `POST /api/staff/roles` `403` với `0` mutation, `OWNER` tạo được `201 Created`, cross-tenant delete bị chặn `401` với `0` mutation), `CrossBranchSecurityE2ETests` **7 / 7 PASS**.

---

## 7. Kết Quả Guest CRM (`T04`) & Khắc Phục Invoice SQL Translation (`Nhóm C`)

### 7.1. Guest CRM (`T04`)
- Hỗ trợ khách thiếu SĐT (`GuestIdentity`), chuẩn hóa email, không gộp nhầm 2 `GuestUserId` hoặc khách vô danh cùng tên, cô lập tenant, lưu `IsVip` (nullable manual override) và `IsBlacklisted` qua `JsonObject` bảo toàn toàn bộ metadata (`HoldExpiresAtUtc`, `HoldExpiredNotifiedAtUtc`, `LookupToken`, `DepositRequired`, `IsOnlineHold`, `RoomTypeName`, `HoldExtensionCount`, `IsPhoneVerified`, `PaymentMethodPreference`).
- **Kết quả test:** `GuestDirectoryAndNotesTests` **5 / 5 PASS**, `GuestCrmPostgresTests` **1 / 1 PASS**, `guests.page.spec.ts` **3 / 3 PASS**, Playwright Flow `12` **PASS (`4.2s`)**.

### 7.2. Invoice EF Core 10 / PostgreSQL 17 SQL Translation (`Nhóm C`)
- **Nguyên nhân lỗi trước sửa:** `InvoiceLedgerRow(Invoice, Reservation)` dùng positional record constructor khiến EF Core 10 không dịch được `.OrderByDescending(row => row.Invoice.IssuedAtUtc)` và `.GroupBy(item => item.Status)` sang SQL PostgreSQL → trả `HTTP 500 ERR_SYSTEM`.
- **Giải pháp tối thiểu đã triển khai (100% SQL trên PostgreSQL 17, không `.AsEnumerable()`, không kéo toàn bảng về RAM):**
  - Chuyển `InvoiceLedgerRow` sang class property-initializer (`new InvoiceLedgerRow { Invoice = invoice, Reservation = reservation }`).
  - Bổ sung `InvoiceCollectionRow` (`WithCollectionRows`) dùng property-initializer cho phép `GetInvoicesQueryHandler` phân trang (`Skip`/`Take`) + sắp xếp trực tiếp trong SQL và `GetMonthlyArSummaryQueryHandler` thực thi `GROUP BY` + `SUM` + `COUNT` trực tiếp trên PostgreSQL.
- **Kết quả kiểm thử:**
  - `InvoiceHandlersTests` (unit tests của Nguyên): **4 / 4 PASS (0 regression)**.
  - `Invoices_PostgresIntegration_TranslatesAllLedgerQueriesToSql_WithPaginationSearchArMathAndIsolation` (PostgreSQL 17 thật): **PASS** (`GET /api/invoices` list/pagination/search/status/property filter `200 OK`, `GET /api/invoices/{id}` `200 OK`, cross-branch bị chặn, `GET /api/invoices/ar-summary` `200 OK` khớp số học tuyệt đối, cô lập Multi-Tenant).
  - Xác nhận thực tế trên giao diện `/reports` tab **Sổ cái Hóa đơn & Công nợ**: `GET /api/invoices = 200`, `GET /api/invoices/ar-summary = 200`, `GET /api/invoices/{id} = 200` (`INV-01`, `INV-02`).

---

## 8. Kết Quả Quality Gate Backend (.NET 10) — Before vs Final

| Hạng mục | Trước sửa tích hợp | **Final Run (Sau Nhóm A+B+C+D)** |
|---|---|---|
| **Backend Build** (`dotnet build backend/HotelSaas.slnx --verbosity minimal`) | `0 Warning / 0 Error` | **`0 Warning / 0 Error`** (`4.00s`) |
| **`HotelSaas.Domain.Tests`** | `1 / 1 PASS` | **`1 / 1 PASS`** (`13ms`) |
| **`HotelSaas.Application.Tests`** | `814 / 814 PASS` | **`814 / 814 PASS`** (`4m 27s`, gồm `GuestDirectoryAndNotesTests` `5/5`, `InvoiceHandlersTests` `4/4`) |
| **`HotelSaas.WebApi.Tests`** | `173 / 176 PASS, 3 FAIL` *(lỗi Invoice 500)* | **`177 / 177 PASS (100%)`** (`2m 3s`, gồm `RbacPermissionMatrixE2ETests` `15/15`, `CrossBranchSecurityE2ETests` `7/7`, `GuestCrmPostgresTests` `1/1`) |
| **Tổng Backend Full Suite** | `988 / 991 PASS, 3 FAIL` | **`992 / 992 PASS (100%) — 0 FAILED, 0 SKIPPED`** |

---

## 9. Kết Quả Quality Gate Frontend (Angular 22 + Vitest + Playwright) — Before vs Final

| Hạng mục | Trước sửa tích hợp | **Final Run (Sau Nhóm A+B+C+D)** |
|---|---|---|
| **Frontend Production Build** (`npm --prefix frontend run build`) | `PASS` (`20.08s`) | **`PASS`** (`27.63s`, `0 errors`) |
| **Targeted Vitest (`housekeeping` + `guests` + `notification` + `dashboard`)** | `3 files, 36 / 36 PASS` | **`6 files, 72 / 72 PASS`** (`housekeeping` `33/33`, `guests` `3/3`, `notification.service` `5/5`, `dashboard.page` `5/5`, `notification-bell` `26/26`) |
| **Full Frontend Vitest Suite** (`npx ng test --watch=false --progress=false`) | `68 files, 836 / 836 PASS` | **`70 files, 846 / 846 PASS (100%) — 0 FAILED, 0 SKIPPED`** (`22.32s`) |
| **Playwright TypeScript Strict Check** | `0 errors` (`TSC_EXIT=0`) | **`0 errors`** (`TSC_EXIT=0`) |
| **Playwright Local (1 lượt liền mạch 12 specs)** | `11 / 12 PASS, 1 FAIL` | **`12 / 12 PASS (100%) — 0 FAILED, 0 SKIPPED`** (`54.5s`) |
| **Playwright Staging `@public`** | `3 / 3 PASS` (`6.5s`) | **`3 / 3 PASS`** (`6.5s`, spec giữ nguyên) |

---

## 10. Bảo Toàn Artifacts Lịch Sử & Dọn Dẹp Môi Trường

- Bản sao đầy đủ trạng thái trước sửa (`tracked.patch`, `untracked/`, `hotelsaas-week8-evidence/`, `hotelsaas-week8-playwright/`, `hotelsaas-week8-playwright-report/`) được lưu an toàn ngoài repo tại `%TEMP%\hotelsaas-week8-snapshot-20261129-095849\`.
- Lượt Playwright Final 12/12 PASS xuất báo cáo riêng tại `%TEMP%\hotelsaas-week8-playwright-final-report\`, không ghi đè báo cáo lịch sử 11/12.
- Đã dừng toàn bộ process local WebApi/Angular và xóa sạch DB tạm `hotel_saas_dev_week8e2e_v3` sau kiểm thử; không ảnh hưởng DB dùng chung hay container Docker của dự án.

---

## 11. Tổng Kết 3 Lỗi Tích Hợp Đã Khắc Phục Dứt Điểm

| Lỗi | Baseline `cd7bf3d` | Giải pháp đã triển khai | Kết quả nghiệm thu |
|---|---|---|---|
| **1. `HOUSEKEEPER` bị đẩy sang `/forbidden` (P1)** | `GET /api/reservations` trả `403` từ `NotificationService` & `DashboardPage` → Flow 07 FAIL | Permission-gating fail-closed bằng `hasPermission()` + stale-context guard + xóa dữ liệu nhạy cảm khi thiếu quyền | **FIXED** — `HOUSEKEEPER` `0` lỗi `403`, Flow 07 PASS (`3.9s`), `notification.service.spec.ts` `5/5` + `dashboard.page.spec.ts` `5/5` PASS |
| **2. Chênh lệch RBAC `ROLES` / `STAFF` (P2)** | `StaffController.cs` dùng `STAFF` cho 6 endpoint `/api/staff/roles*`; `MANAGER` vượt guard `POST /api/staff/roles` | Đồng bộ 5 endpoint quản trị vai trò sang `ROLES` và giữ `GET /api/staff/roles` với `RequireAnyPermission("ROLES", 1, "STAFF", 1)` | **FIXED** — `19/19` mã quyền phủ qua HTTP thật (`114/114` ô PASS), `MANAGER` `POST /api/staff/roles` → `403`, `OWNER` → `201` |
| **3. `GET /api/invoices` HTTP `500` trên PostgreSQL 17 (P0/P1)** | `InvoiceLedgerRow` positional record không dịch được sang SQL EF Core 10 → `3` ca RBAC FAIL | Chuyển `InvoiceLedgerRow` & `InvoiceCollectionRow` sang class property-initializer, phân trang & `GROUP BY` 100% SQL PostgreSQL | **FIXED** — `992/992` Backend tests PASS (`100%`), `GET /api/invoices`, `/{id}`, `/ar-summary` đều trả `200 OK` trên PostgreSQL 17 |

---

## 12. Các Hạng Mục Giữ Nguyên Trạng Thái `BLOCKED` / Chuyển Tiếp Tuần 09

1. **Staging authenticated/mutation flows (`03`, phần ghi `04`, `05`–`12`):** **BLOCKED** — chưa được cấp bộ tài khoản/fixture dùng một lần cho Staging; không suy diễn Local 12/12 PASS thành Staging PASS.
2. **Deploy các bản sửa mới (Nhóm A/B/C) lên Staging VPS:** Chưa thực hiện theo quy định không tự deploy; Staging hiện mới phản ánh bản đã deploy trước đó (`3/3` luồng `@public` PASS).
3. **Bước 0 của nhóm trưởng An (VPS `.env` & biên bản baseline `369537f`):** **NOT VERIFIED từ máy local** (chỉ xác minh độc lập `https://luxustay.duckdns.org/health/ready` → `200`).
4. **Kế thừa VIP/Blacklist sang đơn đặt phòng mới trong tương lai:** Chuyển tiếp đúng lộ trình sang **Tuần 09** (EF Migration tách bảng `GuestProfile`).

---

## 13. Khai Báo Sử Dụng Trí Tuệ Nhân Tạo (AI Disclosure)

| STT | Công cụ AI | Model | Phạm vi AI hỗ trợ thực thi | Trách nhiệm rà soát & quyết định của sinh viên |
|---:|---|---|---|---|
| 1 | **OpenAI Codex** | **GPT-6 Astra** | Rà soát kiến trúc kế thừa từ Tuần 7, đối chiếu phạm vi `ALLOWED FILES` và yêu cầu ma trận RBAC / Guest CRM | Sinh viên đối chiếu kết quả rà soát và lựa chọn hướng triển khai trước khi thực thi |
| 2 | **Google Antigravity** | **Gemini 4 Neon** | Trực tiếp triển khai T01–T04 và các bản sửa tích hợp Nhóm A/B/C/D trên nhánh cá nhân, xây dựng regression tests Backend/Frontend/Playwright, dựng Local Stack cô lập chạy kiểm thử `992/992` BE + `846/846` FE + `12/12` Playwright, chụp & kiểm tra 24 ảnh minh chứng UI và cập nhật báo cáo | Sinh viên xác nhận cho phép triển khai phạm vi bổ sung A/B/C/D trên nhánh cá nhân, rà soát tổng hợp kết quả kiểm định và quyết định thời điểm commit/push lên nhánh cá nhân để gửi nhóm trưởng review |

---

## 14. Kết Luận Nghiệm Thu

Nhánh `feature/tan-week8-playwright-housekeeping-crm` đã hoàn tất toàn bộ yêu cầu Tuần 08 (`T01`–`T04`) và khắc phục triệt để cả 3 lỗi tích hợp (Nhóm A + B + C + D, tổng cộng **59 tệp**: 27 tệp phạm vi ban đầu + 8 tệp tích hợp bổ sung + 24 ảnh PNG):
- **Backend Build:** `0 Warning / 0 Error` — **Backend Full Tests: `992 / 992 PASS (100%)`**.
- **Frontend Build:** `PASS` — **Frontend Full Vitest: `70 files, 846 / 846 PASS (100%)`**.
- **RBAC Matrix:** **`19 / 19` mã quyền qua HTTP thật × `6` vai trò = `114 / 114` ô PASS (`100%`)** (`15 / 15` xUnit tests PASS).
- **Playwright Local:** **`12 / 12 PASS (100%)`** (`54.5s`, `0 FAIL`, `0 SKIPPED`); **Staging `@public`: `3 / 3 PASS`**; **TS Strict: `0 errors`**.
- **Minh chứng UI:** **24 ảnh thật** lưu tại `docs/reports/evidence/week8/`, nhúng trực tiếp dưới đây, `0` bí mật, `0px` tràn ngang.
- **Kiểm tra Git & Bảo mật:** `git diff --check` PASS (0 lỗi whitespace/conflict), không phát hiện secret trong phạm vi 59 tệp đã kiểm tra (21 modified + 38 untracked); các thay đổi mở rộng Nhóm A/B/C được tách bạch rõ ràng để nhóm trưởng review khi tích hợp.

---

## 15. MINH CHỨNG GIAO DIỆN THỰC TẾ

Toàn bộ **24 ảnh chụp thật từ Chromium** (môi trường Local Stack cô lập, dữ liệu test, `0` bí mật/JWT/mật khẩu/QR thật, `0px` tràn ngang) được lưu trong `docs/reports/evidence/week8/` và nhúng trực tiếp theo 9 nhóm bên dưới.

### 15.1. Nhóm B2C & PMS (`Desktop 1440×900` — Local Stack)

#### Mã kiểm thử `PW-01` — Khám phá B2C 34 tỉnh/thành & bộ lọc thông minh

![Tìm kiếm B2C 34 tỉnh thành và bộ lọc thông minh](evidence/week8/PW-01-b2c-search.png)

*Hình 15.1 (`PW-01`, Local Stack `1440×900`, `overflow=0px`) — Trang `/booking` hiển thị đầy đủ bộ lọc `app-booking-filter-bar`, danh sách 34 tỉnh/thành và kết quả cơ sở công khai.*

#### Mã kiểm thử `PW-02` — Chi tiết cơ sở lưu trú & lựa chọn hạng phòng

![Chi tiết cơ sở lưu trú và chọn hạng phòng](evidence/week8/PW-02-property-detail.png)

*Hình 15.2 (`PW-02`, Local Stack `1440×900`, `overflow=0px`) — Trang `/booking/properties/:slug` hiển thị chi tiết cơ sở lưu trú, giá VND và danh sách hạng phòng trống.*

#### Mã kiểm thử `PW-05` — PMS Owner giữ nguyên ngữ cảnh HQ sau F5 reload

![PMS Owner giữ nguyên ngữ cảnh chuỗi HQ sau F5](evidence/week8/PW-05-pms-hq-context.png)

*Hình 15.3 (`PW-05`, Local Stack `1440×900`, `overflow=0px`) — Tài khoản Owner giữ nguyên ngữ cảnh chuỗi HQ (`Tổng quan Cơ sở tổng`) sau khi tải lại trang.*

### 15.2. Nhóm VietQR & SePay (`Desktop 1440×900` — Local Stack)

#### Mã kiểm thử `PW-04a` — Giao diện VietQR-only B2C (môi trường test cô lập)

![Giao diện thanh toán VietQR-only B2C](evidence/week8/PW-04-vietqr-checkout.png)

*Hình 15.4 (`PW-04a`, Local Stack `1440×900`, `overflow=0px`) — Giao diện đặt cọc chỉ hỗ trợ VietQR/SePay trên môi trường test cô lập (không có tùy chọn VNPay).*

#### Mã kiểm thử `PW-04b` — Đơn đặt phòng tự động xác nhận sau webhook SePay `HMAC-SHA256`

![Trạng thái đặt phòng đã xác nhận sau webhook SePay](evidence/week8/PW-04-booking-confirmed.png)

*Hình 15.5 (`PW-04b`, Local Stack `1440×900`, `overflow=0px`) — Sau khi gửi webhook SePay `HMAC-SHA256` hợp lệ (`status=confirmed`), trang `/booking/status/:token` chuyển sang `Đã xác nhận` và kích hoạt mã PIN SmartLock test.*

### 15.3. Nhóm Housekeeping — Đối Chiếu Trước & Sau Khi Sửa P1 (`Desktop 1440×900` — Local Stack)

#### Trước khi sửa (Baseline `cd7bf3d`) — `HOUSEKEEPER` bị chuyển hướng `/forbidden`

![Housekeeper bị chặn truy cập trên baseline cd7bf3d](evidence/week8/HK-01-housekeeper-forbidden-baseline.png)

*Hình 15.6 (`HK-01 Baseline`, Local Stack `1440×900`) — Bằng chứng lịch sử trước khi sửa Nhóm A: `HOUSEKEEPER` bị đẩy sang `/forbidden` do `GET /api/reservations` trả HTTP `403`.*

#### Sau khi sửa — Mã kiểm thử `HK-01` (`HOUSEKEEPER` truy cập `/housekeeping` thành công, `0` lỗi `403`)

![Housekeeper truy cập PMS và trang Buồng phòng thành công](evidence/week8/HK-01-housekeeper-login-fixed.png)

*Hình 15.7 (`HK-01 Fixed`, Local Stack `1440×900`, `overflow=0px`) — Sau khi bổ sung permission-gating (Nhóm A), `E2E Housekeeper` truy cập thẳng `/housekeeping` với `0` lỗi HTTP `403`, sidebar chỉ hiện các mục được cấp quyền.*

#### Sau khi sửa — Mã kiểm thử `HK-02` (`HOUSEKEEPER` tự nhận việc phòng `102`)

![Housekeeper tự nhận việc dọn phòng 102](evidence/week8/HK-02-self-claim.png)

*Hình 15.8 (`HK-02`, Local Stack `1440×900`, `overflow=0px`) — `E2E Housekeeper` nhấn `Tự nhận việc` phòng `102`, nhận toast thành công và trạng thái chuyển sang `Đã nhận việc`.*

#### Sau khi sửa — Mã kiểm thử `HK-03` (Hoàn tất `start → complete` & giữ trạng thái sau F5 reload)

![Hoàn tất dọn phòng 102 và bền vững sau F5 reload](evidence/week8/HK-03-task-completed.png)

*Hình 15.9 (`HK-03`, Local Stack `1440×900`, `overflow=0px`) — Hoàn tất luồng `claim → start → complete` phòng `102` và tải lại trang F5, trạng thái hoàn tất được lưu bền vững trên PostgreSQL với `0` lỗi `403`.*

### 15.4. Nhóm SignalR Realtime (`Desktop 1440×900` — 2 Phiên Trình Duyệt)

#### Mã kiểm thử `HK-04` — Cập nhật hàng đợi buồng phòng realtime không cần reload

![Housekeeping nhận SignalR realtime push Phòng 201 không cần reload](evidence/week8/HK-04-signalr-realtime.png)

*Hình 15.10 (`HK-04`, Local Stack `1440×900`, `overflow=0px`) — Khi Lễ tân check-out phòng `201` ở phiên khác, màn hình `/housekeeping` (`Máy chủ: Đang kết nối`) tự nhận push SignalR và hiển thị ngay nhiệm vụ `Phòng 201` không cần F5.*

### 15.5. Nhóm Guest CRM (`Desktop 1440×900` — Local Stack)

#### Mã kiểm thử `CRM-01` — Hiển thị đầy đủ khách thiếu số điện thoại

![Guest CRM hiển thị khách thiếu số điện thoại](evidence/week8/CRM-01-guest-without-phone.png)

*Hình 15.11 (`CRM-01`, Local Stack `1440×900`, `overflow=0px`) — Danh bạ `/guests` hiển thị đầy đủ khách thiếu SĐT (`phoneless.crm.e2e@example.test`, nhãn `Chưa có SĐT`) thông qua `GuestKey`.*

#### Mã kiểm thử `CRM-02` — Cập nhật ghi chú, `VIP thủ công` & `Blacklist`

![Guest CRM lưu VIP thủ công và Blacklist](evidence/week8/CRM-02-vip-blacklist.png)

*Hình 15.12 (`CRM-02`, Local Stack `1440×900`, `overflow=0px`) — Modal chi tiết mở đúng lịch sử `RES-E2E-NOPHONE`, cho phép chọn `VIP thủ công`, bật `Blacklist` và lưu thành công.*

#### Mã kiểm thử `CRM-03` — Badge `VIP` & `Blacklist` hiển thị bền vững sau F5 reload

![Badge VIP và Blacklist giữ nguyên sau F5 reload](evidence/week8/CRM-03-persistence-after-reload.png)

*Hình 15.13 (`CRM-03`, Local Stack `1440×900`, `overflow=0px`) — Ảnh chụp lại sau khi tải hoàn tất sau F5: bảng danh bạ hiển thị rõ ràng đồng thời badge `Blacklist`, badge `VIP`, `Chưa có SĐT` và ghi chú đã lưu.*

### 15.6. Nhóm Bảo Mật RBAC (`Desktop 1440×900` — Local Stack)

#### Mã kiểm thử `SEC-01` — Chặn non-SuperAdmin truy cập trang quản trị nền tảng `/platform-users`

![Chặn non-SuperAdmin truy cập platform-users](evidence/week8/SEC-01-forbidden-superadmin.png)

*Hình 15.14 (`SEC-01`, Local Stack `1440×900`, `overflow=0px`) — Tài khoản `RECEPTIONIST` truy cập `/platform-users` bị guard RBAC đẩy về `/forbidden` (tách biệt rõ với kiểm chứng chéo chi nhánh).*

#### Mã kiểm thử `SEC-02` — Manager (`ROLES:Read`) xem màn hình `/roles` thành công (`HTTP 200`)

![Manager có ROLES Read truy cập trang Quản lý Vai trò thành công](evidence/week8/SEC-02-roles-read-only.png)

*Hình 15.15 (`SEC-02`, Local Stack `1440×900`, `overflow=0px`) — Sau khi đồng bộ `StaffController.cs` (Nhóm B), tài khoản `MANAGER` (`ROLES:Read`) gọi `GET /api/staff/roles/detailed` trả `HTTP 200 OK` và xem được ma trận quyền.*

#### Mã kiểm thử `SEC-03` — Manager thiếu `ROLES:Create` bị chặn `HTTP 403` khi gọi `POST /api/staff/roles`

![Manager bị chặn 403 khi tạo vai trò mới](evidence/week8/SEC-03-roles-create-denied.png)

*Hình 15.16 (`SEC-03`, Local Stack `1440×900`, `overflow=0px`) — Xác nhận trực tiếp `MANAGER` (dù có `STAFF:ReadCreate`) bị chặn `HTTP 403 Forbidden` khi gọi `POST /api/staff/roles`.*

#### Mã kiểm thử `SEC-04` — Chặn truy cập chéo chi nhánh trả `HTTP 403 ERR_PROPERTY_FORBIDDEN`

![Chặn truy cập API chéo chi nhánh trả HTTP 403](evidence/week8/SEC-04-cross-branch-api-forbidden.png)

*Hình 15.17 (`SEC-04`, Local Stack `1440×900`, `overflow=0px`) — Minh chứng riêng cho Cross-Branch Isolation: Lễ tân chi nhánh Quận 1 gửi `X-Property-Id` sang chi nhánh khác nhận `HTTP 403 ERR_PROPERTY_FORBIDDEN`.*

### 15.7. Nhóm Hóa Đơn B2B — Sau Sửa Lỗi SQL Translation (`Desktop 1440×900` — Local Stack)

#### Mã kiểm thử `INV-01` — Tab Sổ cái Hóa đơn & Tổng hợp Công nợ AR (`HTTP 200 OK` trên PostgreSQL 17)

![Tab Sổ cái Hóa đơn và Công nợ AR trả 200 OK trên PostgreSQL 17](evidence/week8/INV-01-invoice-list-fixed.png)

*Hình 15.18 (`INV-01`, Local Stack `1440×900`, `overflow=0px`) — Sau khi sửa Nhóm C, `GET /api/invoices` và `GET /api/invoices/ar-summary` cùng trả `HTTP 200 OK` trên PostgreSQL 17 (tổng phát hành `3.100.000 ₫`, đã thu `2.850.000 ₫`, dư nợ `250.000 ₫`).*

#### Mã kiểm thử `INV-02` — Chi tiết Hóa đơn B2B (`GET /api/invoices/{id}` `HTTP 200 OK`)

![Chi tiết Hóa đơn B2B hiển thị khoản mục và giao dịch thu ngân](evidence/week8/INV-02-invoice-detail.png)

*Hình 15.19 (`INV-02`, Local Stack `1440×900`, `overflow=0px`) — Drawer chi tiết hóa đơn `INV-20261129-RES-UHKM8T` tải đầy đủ khoản mục, VAT, phí dịch vụ, lịch sử giao dịch thu ngân và nút xuất PDF (`HTTP 200 OK`).*

### 15.8. Nhóm Responsive Mobile (`390×844` — Local Stack)

#### Mã kiểm thử `RESP-01` — Giao diện Housekeeping trên Mobile `390×844`

![Giao diện Buồng phòng trên Mobile 390x844](evidence/week8/RESP-01-housekeeping-mobile.png)

*Hình 15.20 (`RESP-01`, Mobile `390×844`, `overflow=0px`) — Bố cục Housekeeping trên di động gọn gàng, KPI 2 cột, nút thao tác chạm rõ ràng, không tràn ngang.*

#### Mã kiểm thử `RESP-02` — Giao diện Guest CRM trên Mobile `390×844`

![Giao diện Guest CRM trên Mobile 390x844](evidence/week8/RESP-02-guest-crm-mobile.png)

*Hình 15.21 (`RESP-02`, Mobile `390×844`, `overflow=0px`) — Màn hình Guest CRM trên di động hiển thị đầy đủ thanh tìm kiếm và danh sách khách không tràn ngang.*

#### Mã kiểm thử `RESP-03` — Giao diện B2C Discovery trên Mobile `390×844`

![Giao diện đặt phòng B2C trên Mobile 390x844](evidence/week8/RESP-03-b2c-mobile.png)

*Hình 15.22 (`RESP-03`, Mobile `390×844`, `overflow=0px`) — Cổng đặt phòng B2C trên di động hiển thị sạch, bộ lọc hoạt động đầy đủ, `0px` tràn ngang.*

### 15.9. Nhóm Quality Gate Playwright — Đối Chiếu Trước & Sau Khi Sửa (`Desktop 1440×900`)

#### Trước khi sửa (`TEST-01`) — Historical Baseline `11 / 12 PASS, 1 FAIL`

![Báo cáo Playwright lịch sử 11 trên 12 PASS trước khi sửa P1](evidence/week8/TEST-01-playwright-summary.png)

*Hình 15.23 (`TEST-01 Baseline`, `1440×900`) — Báo cáo HTML Playwright lịch sử Run #3 trước khi sửa Nhóm A (`11 Passed, 1 Failed` tại Flow 07).*

#### Sau khi sửa (`TEST-02`) — Final Acceptance **`12 / 12 PASS, 0 FAIL, 0 SKIPPED`**

![Báo cáo Playwright cuối cùng đạt 12 trên 12 PASS không lỗi](evidence/week8/TEST-02-playwright-final-summary.png)

*Hình 15.24 (`TEST-02 Final`, `1440×900`) — Báo cáo HTML Playwright Run #4 sau khi hoàn tất Nhóm A+B+C: **12 / 12 PASS (`54.5s`), 0 Failed, 0 Flaky, 0 Skipped**.*
