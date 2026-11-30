# KẾ HOẠCH CHI TIẾT TUẦN 09 - HOTEL SAAS PLATFORM V2
## Đồng Bộ Nhánh Tuần 08, Schema `GuestProfile` / `CashierShift` / `SmartLockDevice`, Song Ngữ VI/EN (i18n), Chart.js & AI Dynamic Pricing, k6 Staging Load/Stress & Mở Rộng Playwright E2E

- **Đề tài:** `578` - Nền tảng Quản lý Khách sạn Đa chi nhánh theo mô hình SaaS (**Hotel SaaS Platform v2**)
- **Đơn vị:** Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm - Trường ĐH Sư phạm Kỹ thuật TP.HCM (HCMUTE)
- **Giảng viên hướng dẫn:** `ThS. Huỳnh Xuân Phụng` (`phunghx@hcmute.edu.vn`)
- **Kho lưu trữ GitHub:** `https://github.com/GinNgo/hotel-saas-v2`
- **Môi trường Staging VPS:** `https://luxustay.duckdns.org/`
- **Baseline Git hiện tại đã xác minh:**
  - `develop @ 62dbd29` (**ĐÃ MERGE** `origin/feature/tan-week8-playwright-housekeeping-crm @ 965439e` vào `origin/develop @ 901942a` với **0 merge conflicts**, nâng bộ kiểm thử lên `1` Domain + `177` WebApi + `816` Application = `994` backend tests và `71` file / `849` Frontend Vitest tests PASS, `0` lỗi build; `32` WebApi Controller files, `34` Domain Entities, `16` EF Migrations, `83/83` Angular Standalone components `OnPush`, `0` lỗi `any`).
  - `origin/main @ d0738a5` (**PR #41 & PR #42 ĐÃ MERGE**, workflow `CD — Deploy to Production VPS` chạy thành công lên Staging `https://luxustay.duckdns.org/`).
  - **Lưu ý phần Bước 0 còn lại trước khi cả nhóm rẽ nhánh Tuần 09:** Bước 0A (hợp nhất nhánh Tân Tuần 08 `965439e` vào `develop`) **đã hoàn tất tại `62dbd29`**. Phần Bước 0 còn lại cho Nhóm trưởng **Ngô Võ Tuấn An** là: bổ sung `GEMINI_API_KEY` thật vào `/opt/hotel-saas/.env` trên VPS Staging, ẩn dữ liệu test k6 cũ trên Staging, và đẩy 1 PR nền tảng (`chore/week9-foundation`) chứa EF Migration `AddGuestProfileCashierShiftAndSmartLock` + bộ khung `core/i18n/` lên `develop`. Sau khi `develop` cập nhật mốc Bước 0B, cả 3 thành viên cùng rẽ nhánh Tuần 09 để phát triển song song với **0% xung đột**.

### Danh Sách Thành Viên Nhóm

| STT | Họ và Tên | MSSV | GitHub | Vai Trò Chuẩn Tuần 09 | Nhánh Làm Việc Tuần 09 |
|:---:|---|---|---|---|:---|
| 1 | **Ngô Võ Tuấn An** | `24TX810001` | `GinNgo` | Nhóm trưởng, DB Migration Foundation (`Bước 0`), i18n Core & Admin/Auth, CI Playwright Gate, Dark/Light Token & SDD Sync | `feature/an-week9-i18n-ci-sdd` *(Bước 0 làm trên nhánh `chore/week9-foundation` trước khi rẽ)* |
| 2 | **Nguyễn Khôi Nguyên** | `24TX810011` | `khoinguyen1310` | `public-search.k6.js` + Chạy k6 `load`/`stress` Staging, `Chart.js` Doanh thu/Dashboard, AI Dynamic Pricing UI, WCAG AA & Catalog/Reports i18n | `feature/nguyen-week9-k6-staging-charts-a11y` |
| 3 | **Trần Trọng Tân** | `24TX810025` | `trantrongtan096` | `CashierShift` Quầy thu ngân, `GuestProfile` DB CRM (CCCD/VIP/Blacklist), `SmartLockDevice`/`AccessLog` cấp phòng, Playwright W9 + Operations i18n | `feature/tan-week9-shift-guestprofile-smartlock` |

---

## 1. Đối Soát Các Hạng Mục ĐÃ HOÀN THÀNH Tại Tuần 08 (`develop @ 901942a`, `main @ d0738a5`, `tan-w8 @ 965439e`) — Không Làm Lặp Lại

Qua kiểm tra trực tiếp mã nguồn trên `origin/develop @ 901942a`, `origin/main @ d0738a5` và nhánh `origin/feature/tan-week8-playwright-housekeeping-crm @ 965439e`, toàn bộ khối lượng lõi của Tuần 08 đã hoàn tất. **Cả nhóm KHÔNG làm lặp lại các hạng mục đã xong sau:**

| Hạng Mục Đã Xong | Bằng Chứng Mã Nguồn Thực Tế | Phần Chuyển Tiếp / Mở Rộng Sang Tuần 09 |
|---|---|---|
| **PR #41 (An - `GAP-02`..`GAP-04`)** | `BR-SEC03` khóa brute-force (`20261128191212_AddUserLockoutFields`), `PlatformLegalOptions` cho hợp đồng in, `[RequirePermission("AUDIT_LOGS", Read)]` trên `AuditLogsController`, `authGuard` trên `booking/profile`, quét CVE (`dotnet list --vulnerable`, `npm audit`) trong `ci.yml`, thu hẹp `.gitleaks.toml`, Gemini 2.5 Flash **3-Stage Grounding**, Clickable Room Cards, `ai-smart-search-bar`, dọn AI proxy giả ở `proxy.conf.js` & `prod-server.js`, sửa bitmask RBAC sidebar & header. | Cấu hình `GEMINI_API_KEY` thật vào `/opt/hotel-saas/.env` trên VPS Staging để bật chế độ `"gemini-2.5-flash"` thay `"rule-fallback"`, và đồng bộ `docs/sdd/` theo 32+ controllers hiện hành (An). |
| **PR #42 (An + `GAP-05` Nguyên + Nâng cấp Hóa đơn)** | `InvoicesController.cs`, `Application/Invoices/**` (`GetInvoices`, `GetInvoiceById`, `GetMonthlyArSummary`, `IssueOfficialInvoice`, `SendInvoiceEmail`), `GetRevenueSummaryQueryHandler` SQL `GroupBy`, `GET /api/reports/ai-summary`, `InvoiceLedgerComponent` + AI summary panel trong `reports.page.ts`; bổ sung `Payment:Sepay:OverrideAmountVnd` (`2.000 ₫` ở Dev/Staging), tự động gửi Email đính kèm PDF hóa đơn (`SendInvoiceEmailAsync`), và Global A4 Print Preview Modal (`<app-invoice-print-modal>`) trên 5 màn hình (`payments`, `reservations`, `rooms`, `invoice-ledger`, `guest-profile`). | Kiểm chứng thực tế PDF QR (`QRCoder`), gửi Email PDF hóa đơn, và đối soát luồng VietQR `2.000 ₫` / SePay webhook trên Staging DB (Nguyên); bổ sung E2E modal in + gửi mail (Tân). |
| **Nhánh Tân Tuần 08 (`965439e` → ĐÃ MERGE vào `develop @ 62dbd29`)** | Cài `@playwright/test` (`frontend/playwright.config.ts`, `frontend/e2e/core-flows.spec.ts` & `housekeeping-crm.spec.ts` phủ 10 luồng), nối SignalR push (`ReceiveHousekeepingAlert` & `ReceiveReservationStatusUpdated`) vào `housekeeping.page.ts`, tạo `RbacPermissionMatrixE2ETests.cs` (746 dòng), sửa Guest CRM nhận khách thiếu SĐT + VIP/Blacklist trong `ReservationSnapshot` JSON (`GuestIdentity.cs`, `GuestCrmPostgresTests.cs`), sửa SQL translation `InvoiceLedgerScope.cs` & RBAC `StaffController`/`dashboard.page.ts`, kèm 24 ảnh evidence. | Đã hợp nhất xong vào `develop @ 62dbd29` (0 conflict); Tuần 09 nâng cấp Guest CRM từ `Reservation.Notes` JSON sang bảng DB `GuestProfile` thật (CCCD/Passport) và đưa Playwright E2E lên CI gate. |
| **Chuẩn hóa Angular Standalone `OnPush` & Zero `any`** | Rà soát toàn bộ `frontend/src/app`: `83/83` component đều dùng `ChangeDetectionStrategy.OnPush` (`WithoutOnPush = 0`), và `0` kiểu `: any` / `<any>` / `as any` trong production code (`AnyHits = 0`). | Giữ vững chuẩn `100% OnPush` và `0 any` cho toàn bộ code mới (i18n, Chart.js, Dynamic Pricing UI, CashierShift, GuestProfile, SmartLock) và tích hợp kiểm toán WCAG 2.1 AA + Dark/Light CSS tokens. |

---

## 2. Các Khoảng Trống & Mục Tiêu Thực Tế Tuần 09

| Mã Gap | Mức Độ | Mô Tả Khoảng Trống Đã Xác Minh Trên Code & Staging | Người Phụ Trách |
|---|:---:|---|---|
| **GAP-W9-01** | P0 | **Bước 0 — Đồng bộ Staging & Làm sạch dữ liệu k6 (Git merge Tân W8 đã xong tại `62dbd29`):** Biến `GEMINI_API_KEY` trên `/opt/hotel-saas/.env` của VPS Staging đang để trống (nên Staging chạy `"rule-fallback"`); `/api/public/properties` trên Staging còn sót một số cơ sở test k6 (`K6 SignalR Branch*`, `K6 VNPay Hotel*`) làm nhiễu kết quả UAT/AI; đồng thời cần đồng bộ `develop -> main` khi sẵn sàng lên Staging. | **Ngô Võ Tuấn An** *(Bước 0)* |
| **GAP-W9-02** | P0 | **Bước 0 — Foundation DB Entities, EF Migration & Core i18n Skeleton:** Hệ thống chưa có bảng độc lập `GuestProfile` (lưu CCCD/Passport, hạng VIP/Blacklist nhất quán đa đặt phòng), `CashierShift` (đóng/mở ca thu ngân, tiền đầu ca/cuối ca/chênh lệch két), và `SmartLockDevice` / `SmartLockAccessLog` (quản lý khóa cửa thông minh cấp phòng thay vì chỉ 3 cột trên `Reservation`). Đồng thời `frontend/src/app/core/i18n/` chưa tồn tại (`0` file i18n). Cần **1 người duy nhất** tạo Foundation & 1 Migration trước khi cả nhóm rẽ nhánh song song. | **Ngô Võ Tuấn An** *(Bước 0)* |
| **GAP-W9-03** | P1 | **Hệ thống Song ngữ VI/EN (Admin/Auth/Layout), CI Playwright Gate, Dark/Light & SDD Sync:** Hoàn thiện bộ dịch VI/EN + `<app-language-switcher>` cho `layouts/**`, `auth/**`, `platform-*`, `audit-logs`, `ops-readiness` (kèm unit test kiểm tra 100% key parity VI/EN); bổ sung job chạy Playwright E2E trên CI/Staging; rà soát CSS Dark/Light tokens trong `styles.css`; cập nhật `docs/sdd/01-erd.md`, `06-api-design.md`, `08-deployment-diagram.md` khớp 32+ controllers & 37+ entities. | **Ngô Võ Tuấn An** *(Bước 1)* |
| **GAP-W9-04** | P0/P1 | **Carry-over GAP-06 — `public-search.k6.js` & Chạy k6 `load`/`stress` lên Staging + Nghiệm thu PDF/VietQR:** Thư mục `scripts/load-tests/` hiện mới có `signalr-hub.k6.js` và `vnpay-checkout-ipn.k6.js`, **chưa có `public-search.k6.js`**; `docs/reports/load-tests/` mới có kết quả `smoke`. Chưa chạy thực tế `TEST_TIER=load` (50 VUs) và `TEST_TIER=stress` (100 VUs) lên `https://luxustay.duckdns.org/` và chưa có biên bản đối soát PDF QR + Send Email PDF + VietQR `2.000 ₫` / SePay trên DB Staging. | **Nguyễn Khôi Nguyên** *(Bước 1)* |
| **GAP-W9-05** | P1 | **Interactive `Chart.js` + AI Dynamic Pricing UI + WCAG 2.1 AA + Catalog/Reports i18n:** `chart.js ^4.6.1` đã có sẵn trong `frontend/package.json` nhưng `features/reports/**` và `features/dashboard/**` mới dùng thanh CSS/card tĩnh; backend đã có sẵn `GET /api/ai/dynamic-pricing/recommendations` và `POST /api/ai/dynamic-pricing/apply` (`AiController.cs` dòng 115, 159) nhưng `features/rates/**` chưa có UI gợi ý & áp dụng 1 chạm; chưa có kiểm toán WCAG 2.1 AA (contrast, ARIA, keyboard) và từ điển VI/EN cho `rooms`, `room-types`, `rates`, `promotions`, `reports`. | **Nguyễn Khôi Nguyên** *(Bước 1)* |
| **GAP-W9-06** | P1 | **Vận hành Quầy Ca Thu Ngân (`CashierShift`), Hồ sơ Khách `GuestProfile` DB & Quản trị `SmartLockDevice` Cấp Phòng:** `PaymentsController` mới có `GET /api/payments/shift-report` tính động theo giờ chưa có quy trình mở/đóng ca & chốt két (`CashierShiftsController`); `Application/Guests/**` mới đọc tạm từ `Reservation` chưa nối bảng `GuestProfile` chuẩn hóa CCCD/Passport; `RoomsController` chưa có module quản trị ghép khóa vật lý & nhật ký cấp/thu hồi PIN (`SmartLocksController`). | **Trần Trọng Tân** *(Bước 1)* |
| **GAP-W9-07** | P1 | **Mở rộng Playwright E2E Tuần 09 + Mobile `375px` + Operations i18n:** Bổ sung bộ test Playwright `frontend/e2e/week9-operations.spec.ts` cho 5 luồng mới (Mở/Đóng ca thu ngân, Hồ sơ `GuestProfile` CCCD/VIP/Blacklist, Quản trị SmartLock phòng, Modal xem trước & gửi Email hóa đơn, Responsive `375x812` trên `housekeeping`, `rooms`, `payments`) và hoàn thiện từ điển VI/EN cho `reservations`, `housekeeping`, `payments`, `guests`, `public-booking`. | **Trần Trọng Tân** *(Bước 1)* |

> **Quy tắc vàng tránh xung đột (Zero-Conflict Architecture Tuần 09):**
> 1. **Chỉ duy nhất Ngô Võ Tuấn An** sửa `Domain/Entities/**`, `Persistence/Configurations/**`, `IApplicationDbContext.cs`, `ApplicationDbContext.cs`, `Migrations/**`, và tạo bộ khung `frontend/src/app/core/i18n/` **trong Bước 0** (trước khi Nguyên và Tân cắt nhánh Bước 1).
> 2. Trong **Bước 1** (3 nhánh làm việc song song), **KHÔNG AI** sửa `Program.cs`, `ApplicationDbContext.cs`, `Migrations/**`, `frontend/package.json`, `frontend/package-lock.json`, hay `app.routes.ts` (trừ khi đã chốt ở Bước 0).
> 3. **Cơ chế i18n không đụng file chung:** Bộ khung `I18nService` ở Bước 0 đọc từ điển cơ sở (`vi.ts`/`en.ts`) **kết hợp** hàm `registerTranslations(scope, viDict, enDict)` hoặc tách 3 file độc lập (`core.vi/en.ts` của An, `catalog-reports.vi/en.ts` của Nguyên, `operations.vi/en.ts` của Tân) đã được nạp sẵn từ `app.config.ts` / lazy feature routes — nhờ đó 3 người dịch giao diện song song **0% xung đột file từ điển**.

---

## 3. Phân Công Chi Tiết, Ranh Giới File & Tiêu Chí Nghiệm Thu Từng Thành Viên

### 3.1. Ngô Võ Tuấn An (`24TX810001` - Nhóm trưởng, Bước 0 Foundation, i18n Core & Admin/Auth, CI Playwright & SDD)

- **Giai đoạn Bước 0 (trước khi Nguyên & Tân rẽ nhánh):** Nhánh `chore/week9-foundation` -> merge trực tiếp vào `develop` & cập nhật `main`.
- **Giai đoạn Bước 1 (song song với Nguyên & Tân):** Nhánh `feature/an-week9-i18n-ci-sdd` (rẽ từ `develop` sau Bước 0).
- **Nhiệm vụ chi tiết:**
  1. **Bước 0A — Đồng Bộ Staging & Làm sạch dữ liệu k6 (`GAP-W9-01`):**
     - *(Đã xong trên Git)* Đã merge `origin/feature/tan-week8-playwright-housekeeping-crm @ 965439e` vào `develop @ 62dbd29` (0 conflicts, PASS build + `71/71` Vitest `849/849` + `1/1` Domain + `177/177` WebApi + `816/816` Application). Mở PR đồng bộ `develop -> main` để đưa bản hợp nhất lên Staging.
     - Trên VPS Staging (`/opt/hotel-saas/.env`, tuyệt đối không đưa vào Git): bổ sung `GEMINI_API_KEY` thật, kiểm tra `POST /api/ai/smart-search` trên Staging trả `modelUsed: "gemini-2.5-flash"` và `isFallback: false`.
     - Làm sạch dữ liệu test k6 cũ (`K6 SignalR Branch*`, `K6 VNPay Hotel*`) khỏi kết quả public B2C trên Staging (unpublish / đánh dấu không public, bảo toàn booking thật).
  2. **Bước 0B — Foundation Entities, 1 EF Migration Duy Nhất & Core i18n Skeleton (`GAP-W9-02`):**
     - Tạo 4 Domain Entities kế thừa đúng chuẩn Multi-Tenant (`ITenantScopedEntity` / `IPropertyScopedEntity` - Fail-Closed):
       * `backend/src/HotelSaas.Domain/Entities/GuestProfile.cs` *(tạo mới)*: `TenantId`, `FullName`, `NormalizedPhone`, `NormalizedEmail`, `IdNumber` (CCCD/Passport), `IdType`, `Nationality`, `DateOfBirth`, `IsVip`, `IsBlacklisted`, `Notes`, `TotalStays`, `TotalSpentVnd`, `LastStayAtUtc`.
       * `backend/src/HotelSaas.Domain/Entities/CashierShift.cs` *(tạo mới)*: `TenantId`, `PropertyId`, `CashierUserId`, `CashierName`, `ShiftCode`, `OpenedAtUtc`, `ClosedAtUtc`, `OpeningFloatVnd`, `ExpectedCashVnd`, `ActualCountedCashVnd`, `VarianceVnd`, `CashRevenueVnd`, `TransferRevenueVnd`, `RefundPayoutVnd`, `Status` (`Open`/`Closed`), `HandoverNotes`.
       * `backend/src/HotelSaas.Domain/Entities/SmartLockDevice.cs` *(tạo mới)*: `TenantId`, `PropertyId`, `RoomId`, `DeviceCode`, `DeviceName`, `Provider` (`MockVirtual`/`TTLock`/`Yale`/`GenericWebhook`), `BatteryPercent`, `IsOnline`, `FirmwareVersion`, `LastHeartbeatUtc`.
       * `backend/src/HotelSaas.Domain/Entities/SmartLockAccessLog.cs` *(tạo mới)*: `TenantId`, `PropertyId`, `RoomId`, `SmartLockDeviceId?`, `ReservationId?`, `Action` (`Issued`/`Regenerated`/`Revoked`/`DoorUnlocked`/`TestConnection`), `MaskedPin` (chỉ lưu 2 số cuối dạng `**1234`, không log plaintext PIN), `ActorUserId?`, `ActorName`, `Reason`, `CreatedAtUtc`.
     - Tạo EF Configurations tương ứng trong `backend/src/HotelSaas.Infrastructure/Persistence/Configurations/{GuestProfile,CashierShift,SmartLockDevice,SmartLockAccessLog}Configuration.cs` *(tạo mới)* (index unique `TenantId + NormalizedPhone` nullable filtered, index `PropertyId + Status` cho `CashierShift`, unique `PropertyId + RoomId` / `DeviceCode` cho `SmartLockDevice`).
     - Cập nhật `IApplicationDbContext.cs` và `ApplicationDbContext.cs` (thêm DbSets + Global Query Filters `ITenantScopedEntity` / `IPropertyScopedEntity`), tạo **1 EF Migration duy nhất** của Tuần 09: `AddGuestProfileCashierShiftAndSmartLock` *(tạo mới)*.
     - Tạo Core i18n Skeleton (Angular 22 Signals, 0 dependency ngoài nặng hoặc tối giản tự chủ):
       * `frontend/src/app/core/i18n/i18n.types.ts` *(tạo mới)*: kiểu `SupportedLocale = 'vi' | 'en'`, helper tra cứu key phẳng/lồng nhau.
       * `frontend/src/app/core/i18n/i18n.service.ts` *(tạo mới)*: `signal<SupportedLocale>`, đọc/lưu `localStorage('hotelsaas_locale')`, đọc 3 module từ điển (`CORE_DICT`, `CATALOG_REPORTS_DICT`, `OPERATIONS_DICT`) đã đăng ký qua `import` tĩnh để **An, Nguyên, Tân mỗi người sở hữu cặp file `.vi.ts` / `.en.ts` riêng mà 0% đụng chạm nhau**.
       * `frontend/src/app/core/i18n/translate.pipe.ts` *(tạo mới)*: standalone impure/signal-aware pipe `{{ 'KEY' | t }}` hỗ trợ tham số `{{ 'KEY' | t:{ count: 3 } }}`.
       * Tạo sẵn file rỗng khung cho Nguyên (`catalog-reports.vi.ts`, `catalog-reports.en.ts`) và Tân (`operations.vi.ts`, `operations.en.ts`) ngay trong Bước 0 và export vào `core/i18n/index.ts` để Bước 1 không ai phải sửa file `index.ts` hay `i18n.service.ts` chung!
     - Merge PR Bước 0 vào `develop` và thông báo Nguyên & Tân cắt nhánh Tuần 09 từ mốc mới này.
  3. **Bước 1A — Song Ngữ VI/EN Phần Core, Layout, Auth & Platform Admin (`GAP-W9-03`):**
     - Hoàn thiện `frontend/src/app/core/i18n/core.vi.ts` và `frontend/src/app/core/i18n/core.en.ts`.
     - Tạo component `<app-language-switcher>` trong `frontend/src/app/shared/components/language-switcher/**` *(tạo mới)* gắn lên header `layouts/**` (cả PMS Portal layout và Guest B2C layout).
     - Áp dụng `| t` và `I18nService` cho toàn bộ `layouts/**`, `features/auth/**`, `features/platform-users/**`, `features/platform-tenants/**`, `features/audit-logs/**`, `features/ops-readiness/**`, `features/admin-*/**`.
     - Viết `frontend/src/app/core/i18n/i18n.service.spec.ts` *(tạo mới)* kiểm tra chuyển đổi `vi <-> en`, persist `localStorage`, interpolation tham số, và **kiểm tra 100% key parity (khớp khóa đối xứng giữa `vi` và `en`)** cho toàn bộ 3 module từ điển.
  4. **Bước 1B — Playwright E2E CI/Staging Gate & Dark/Light Mode Consistency:**
     - Cập nhật `.github/workflows/ci.yml` (hoặc thêm workflow chạy tay/PR `playwright-e2e.yml`): thêm job chạy `npx --prefix frontend playwright test` (upload Playwright HTML report / trace artifact khi fail).
     - Rà soát CSS tokens Dark/Light mode trong `frontend/src/styles.css` và `frontend/src/app/shared/components/status-badge/**` / `page-header/**`: đảm bảo không còn màu chữ/nền hardcode mất tương phản khi chuyển theme.
  5. **Bước 1C — Đồng Bộ Bộ Tài Liệu SDD Với Code Thực Tế (`docs/sdd/`):**
     - Cập nhật `docs/sdd/01-erd.md` (bổ sung `GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`, `User.FailedLoginCount/LockoutEndUtc`, `Property.SepayApiKey` — tổng `38` Entities).
     - Cập nhật `docs/sdd/06-api-design.md` (khớp toàn bộ 31+ API Controllers gồm `InvoicesController`, `CashierShiftsController`, `SmartLocksController`, `/api/reports/ai-summary`, `/api/invoices/send-email`, `/api/ai/smart-search`, `/api/webhooks/sepay`).
     - Cập nhật `docs/sdd/08-deployment-diagram.md` (kiến trúc Caddy + Docker Staging + PLG Observability + SePay + Gemini 2.5 Flash + SMTP PDF Invoice).

- **`ALLOWED FILES` (An - Giai đoạn Bước 1 trên `feature/an-week9-i18n-ci-sdd`):**
  *(Lưu ý: phần Entities, Migrations, DbContext, `core/i18n/{i18n.service,translate.pipe,i18n.types,index}.ts` và tạo khung rỗng `catalog-reports/operations` chỉ sửa ở **Bước 0** trước khi Nguyên/Tân cắt nhánh; sang Bước 1 An KHÔNG đụng các file khung của Nguyên/Tân)*
  - `.github/workflows/**`
  - `frontend/src/styles.css`
  - `frontend/src/app/core/i18n/core.vi.ts`
  - `frontend/src/app/core/i18n/core.en.ts`
  - `frontend/src/app/core/i18n/i18n.service.spec.ts` *(tạo mới)*
  - `frontend/src/app/shared/components/language-switcher/**` *(tạo mới)*
  - `frontend/src/app/shared/components/page-header/**`
  - `frontend/src/app/shared/components/status-badge/**`
  - `frontend/src/app/layouts/**`
  - `frontend/src/app/features/auth/**`
  - `frontend/src/app/features/platform-users/**`
  - `frontend/src/app/features/platform-tenants/**`
  - `frontend/src/app/features/audit-logs/**`
  - `frontend/src/app/features/ops-readiness/**`
  - `frontend/src/app/features/admin-banners/**`
  - `frontend/src/app/features/admin-contracts/**`
  - `frontend/src/app/features/admin-plans/**`
  - `docs/sdd/01-erd.md`
  - `docs/sdd/06-api-design.md`
  - `docs/sdd/08-deployment-diagram.md`
  - `docs/reports/BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md` *(tạo mới)*

- **`FORBIDDEN FILES` (An trong Bước 1):**
  - Không sửa `Program.cs`, `ApplicationDbContext.cs`, `Migrations/**`, `IApplicationDbContext.cs`, `Domain/Entities/**`, `core/i18n/{catalog-reports,operations}.*.ts`, `features/{rooms,room-types,rates,promotions,reports,dashboard,payments,housekeeping,guests,reservations,public-booking}/**`, `Application/{CashierShifts,Guests,SmartLocks,Rates,Reports,Invoices}/**`, `Controllers/{CashierShifts,Guests,SmartLocks,Rooms,Reports,Payments}Controller.cs`, `scripts/load-tests/**`, `frontend/e2e/**`, và mọi file trong `ALLOWED FILES` của Nguyên và Tân.

- **Tiêu chí nghiệm thu (Definition of Done - An):**
  1. **Bước 0 hoàn tất:** Nhánh `965439e` đã merge gọn vào `develop`; EF Migration `AddGuestProfileCashierShiftAndSmartLock` áp dụng sạch lên PostgreSQL 17 & InMemory/Testcontainers; VPS Staging chạy Gemini thật (`modelUsed: "gemini-2.5-flash"`) và sạch cơ sở test k6 ở danh sách B2C public.
  2. `<app-language-switcher>` chuyển đổi trực tiếp **VI <-> EN** không cần reload trang ở mọi layout; `i18n.service.spec.ts` PASS 100% kiểm tra đủ key parity giữa `vi` và `en` cho cả 3 module.
  3. Workflow CI chạy Playwright E2E hoạt động đúng cấu hình, Dark/Light mode không lỗi tương phản ở CSS tokens chung.
  4. 3 tài liệu `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md` phản ánh 100% schema & endpoint thực tế.

- **Lệnh kiểm chứng (An):**
  ```bash
  dotnet build backend/HotelSaas.slnx --verbosity minimal
  dotnet test backend/HotelSaas.slnx --no-build --filter "FullyQualifiedName~Migration|FullyQualifiedName~Audit|FullyQualifiedName~Auth"
  npm --prefix frontend run build
  npm --prefix frontend test -- --watch=false --include="src/app/core/i18n/**/*.spec.ts" --include="src/app/features/{auth,audit-logs,platform-users,platform-tenants,ops-readiness}/**/*.spec.ts"
  ```

---

### 3.2. Nguyễn Khôi Nguyên (`24TX810011` - `khoinguyen1310` - k6 Staging Load/Stress, Chart.js, AI Dynamic Pricing UI, WCAG AA & Catalog i18n)

- **Nhánh Git:** `feature/nguyen-week9-k6-staging-charts-a11y` (cắt trực tiếp từ `develop` **sau khi An hoàn tất Bước 0**)
- **Nhiệm vụ chi tiết:**
  1. **Hoàn Thành `public-search.k6.js` *(tạo mới)* & Chạy k6 `load`/`stress` Thật Lên Staging VPS (`GAP-W9-04` - Carry-over GAP-06):**
     - Tạo `scripts/load-tests/public-search.k6.js` *(tạo mới)* kiểm thử luồng tìm kiếm 34 tỉnh/thành (`GET /api/locations/provinces`, `GET /api/public/properties?provinceCode=...&guests=2`, `POST /api/ai/smart-search`), hỗ trợ đầy đủ 3 tier `smoke` / `load` (50 VUs) / `stress` (100 VUs), ngưỡng SLA `http_req_failed < 1%` và `p95 < 500ms` cho truy vấn danh mục/tìm kiếm DB.
     - Cập nhật `scripts/load-tests/run-load-tests.sh` và `scripts/load-tests/run-load-tests.ps1` tích hợp `public-search.k6.js` cùng biến môi trường an toàn (không hardcode token/secret).
     - Chạy thực tế `TEST_TIER=load` (50 VUs) và `TEST_TIER=stress` (100 VUs) cho SignalR, VNPay/Webhook và Public Search nhắm vào Staging VPS `https://luxustay.duckdns.org/` (sau khi An hoàn tất Bước 0).
     - Lưu file JSON summary **đã che token/secret** vào `docs/reports/load-tests/` và cập nhật bảng đối chiếu Before/After trong `docs/reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md`.
     - Chạy nghiệm thu thực tế trên Staging cho 3 luồng tài chính từ Tuần 08:
       * Xuất PDF hóa đơn có mã QR (`QRCoder`) + kiểm tra chức năng gửi Email đính kèm PDF hóa đơn (`POST /api/invoices/send-email`).
       * Tạo giao dịch VietQR `2.000 ₫` (`Payment:Sepay:OverrideAmountVnd`) và đối soát log thanh toán / booking xác nhận qua webhook SePay (`HMAC-SHA256` / `Apikey`), ghi đầy đủ bằng chứng vào `BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md`.
  2. **Nâng Cấp Biểu Đồ `Chart.js` Thật Cho Reports & Dashboard (`GAP-W9-05`):**
     - Sử dụng `chart.js` (`^4.6.1` đã có sẵn trong `frontend/package.json` — **không cài thêm package**) tạo component biểu đồ tái sử dụng `frontend/src/app/shared/components/revenue-charts/**` *(tạo mới)* (OnPush, responsive canvas, resize-safe, destroy chart sạch trong `DestroyRef`, hỗ trợ hover tooltip VND & dark/light theme):
       * Biểu đồ cột + đường kết hợp: **Doanh thu thuần vs Công suất phòng (Occupancy %)** theo ngày/tháng.
       * Biểu đồ Doughnut: **Cơ cấu thanh toán & nguồn đặt phòng** lấy dữ liệu thật 100% từ SQL `GetRevenueSummaryQueryHandler` & `GetGroupAnalyticsQueryHandler`.
     - Nhúng `revenue-charts` vào `frontend/src/app/features/reports/**` và `frontend/src/app/features/dashboard/**`; viết unit tests trong `revenue-charts.component.spec.ts` *(tạo mới)* và cập nhật `reports.page.spec.ts` / `dashboard.page.spec.ts`.
  3. **Giao Diện AI Gợi Ý Giá Động 1 Chạm (`AI Dynamic Pricing` UI trong `features/rates/`):**
     - Kết nối `frontend/src/app/core/services/rate.service.ts` và `frontend/src/app/core/models/rate.model.ts` tới 2 endpoint backend đã có sẵn trong `AiController.cs`:
       * `GET /api/ai/dynamic-pricing/recommendations` (xem đề xuất giá theo ngày/hạng phòng kèm lý do nhu cầu).
       * `POST /api/ai/dynamic-pricing/apply` (áp dụng 1 chạm có hộp thoại xác nhận, bảo toàn lịch sử `RoomTypeRateAudit`).
     - Xây dựng panel AI gợi ý giá trên `frontend/src/app/features/rates/**`, hiển thị chênh lệch `%` và cảnh báo an toàn biên giá; cập nhật `rate.service.spec.ts` & `rates.page.spec.ts`.
  4. **Kiểm Toán WCAG 2.1 AA & Từ Điển i18n Catalog/Reports:**
     - Điền đầy đủ bản dịch đối xứng VI/EN trong `frontend/src/app/core/i18n/catalog-reports.vi.ts` và `catalog-reports.en.ts`, gắn `| t` cho `features/reports/**`, `features/dashboard/**`, `features/rates/**`, `features/rooms/rooms.page.*` (phần khung bảng/bộ lọc phòng — **KHÔNG chạm** khu vực panel SmartLock của Tân; tốt nhất chỉ dịch `room-types`, `rates`, `promotions`, `reports`, `dashboard` — giữ `rooms` cho Tân xử lý cùng SmartLock để tránh 100% conflict), `features/room-types/**`, `features/promotions/**`.
     - Kiểm tra **WCAG 2.1 AA** (tương phản màu `>= 4.5:1`, focus ring `focus-visible`, thuộc tính `aria-label` trên biểu đồ `canvas`/nút chỉ icon, điều hướng bàn phím `Tab`/`Enter`/`Escape`) cho toàn bộ màn hình Reports, Dashboard, Rates, Room Types, Promotions.

- **`ALLOWED FILES` (Nguyên - 100% tách biệt với An và Tân):**
  - `scripts/load-tests/**` *(bao gồm tạo mới `public-search.k6.js`)*
  - `docs/reports/load-tests/**`
  - `frontend/src/app/core/i18n/catalog-reports.vi.ts`
  - `frontend/src/app/core/i18n/catalog-reports.en.ts`
  - `frontend/src/app/shared/components/revenue-charts/**` *(tạo mới)*
  - `frontend/src/app/core/models/rate.model.ts`
  - `frontend/src/app/core/services/rate.service.ts`
  - `frontend/src/app/core/services/rate.service.spec.ts`
  - `frontend/src/app/core/models/report.model.ts`
  - `frontend/src/app/core/services/report.service.ts`
  - `frontend/src/app/features/reports/**`
  - `frontend/src/app/features/dashboard/**`
  - `frontend/src/app/features/rates/**`
  - `frontend/src/app/features/room-types/**`
  - `frontend/src/app/features/promotions/**`
  - `docs/reports/BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md` *(tạo mới)*

- **`FORBIDDEN FILES` (Nguyên):**
  - Không sửa `Program.cs`, `ApplicationDbContext.cs`, `Migrations/**`, `IApplicationDbContext.cs`, `Domain/Entities/**`, `.github/workflows/**`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/styles.css`, `frontend/playwright.config.ts`, `frontend/e2e/**`, `core/i18n/{core,operations}.*.ts`, `features/{auth,platform-*,audit-logs,ops-readiness,admin-*,rooms,payments,housekeeping,guests,reservations,public-booking}/**`, `backend/src/HotelSaas.WebApi/Controllers/**`, `backend/src/HotelSaas.Application/**`, và mọi file trong `ALLOWED FILES` của An và Tân.

- **Tiêu chí nghiệm thu (Definition of Done - Nguyên):**
  1. `scripts/load-tests/public-search.k6.js` *(tạo mới)* chạy thực tế thành công cả `TEST_TIER=load` (50 VUs) và `TEST_TIER=stress` (100 VUs) lên `https://luxustay.duckdns.org/`; kết quả JSON sạch token & báo cáo Before/After lưu tại `docs/reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md`.
  2. Có bằng chứng đối soát thực tế trên Staging cho Hóa đơn PDF QR, Email PDF đính kèm, và giao dịch VietQR `2.000 ₫` + webhook SePay.
  3. `revenue-charts` (`Chart.js`) hiển thị dữ liệu thật từ DB ở `reports` và `dashboard` (`OnPush`, 0 `any`); UI AI Dynamic Pricing trong `rates` lấy khuyến nghị & áp dụng 1 chạm qua API thật; từ điển `catalog-reports.{vi,en}.ts` khớp 100% key parity.
  4. Toàn bộ màn hình thuộc phạm vi đạt kiểm tra WCAG 2.1 AA (keyboard/ARIA/contrast) và pass build + unit test.

- **Lệnh kiểm chứng (Nguyên):**
  ```bash
  npm --prefix frontend run build
  npm --prefix frontend test -- --watch=false --include="src/app/shared/components/revenue-charts/**/*.spec.ts" --include="src/app/core/services/rate.service.spec.ts" --include="src/app/features/{reports,dashboard,rates,room-types,promotions}/**/*.spec.ts"
  TEST_TIER=load BASE_URL=https://luxustay.duckdns.org bash scripts/load-tests/run-load-tests.sh
  TEST_TIER=stress BASE_URL=https://luxustay.duckdns.org bash scripts/load-tests/run-load-tests.sh
  ```

---

### 3.3. Trần Trọng Tân (`24TX810025` - `trantrongtan096` - CashierShift, GuestProfile DB CRM, SmartLockDevice cấp phòng & Playwright W9)

- **Nhánh Git:** `feature/tan-week9-shift-guestprofile-smartlock` (cắt trực tiếp từ `develop` **sau khi An hoàn tất Bước 0**, khi DB Migration `AddGuestProfileCashierShiftAndSmartLock` đã có sẵn trên `develop`)
- **Nhiệm vụ chi tiết:**
  1. **Quản Trị Ca Thu Ngân & Đối Soát Két Tiền (`CashierShift` - `GAP-W9-06`):**
     - Dựa trên Entity `CashierShift` đã tạo ở Bước 0, viết CQRS Commands/Queries + FluentValidation trong `backend/src/HotelSaas.Application/CashierShifts/**` *(tạo mới)*:
       * `OpenCashierShiftCommand` (kiểm tra mỗi nhân viên/chi nhánh không mở trùng 2 ca `Open` cùng lúc, ghi `OpeningFloatVnd`).
       * `CloseCashierShiftCommand` (tự động tổng hợp `CashRevenueVnd`, `TransferRevenueVnd`, `RefundPayoutVnd` từ `Payments` trong khoảng `[OpenedAtUtc..UtcNow]`, tính `ExpectedCashVnd` và `VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd`, ghi `AuditLog`).
       * `GetCurrentCashierShiftQuery` & `GetCashierShiftHistoryQuery` (`AsNoTracking()`, lọc chặt `TenantId`/`PropertyId`).
     - Tạo `backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs` *(tạo mới)* gắn `[RequirePermission("PAYMENTS", PermissionAction.Read)]` / `PermissionAction.Update` (mỏng, chỉ gọi `Mediator.Send`).
     - Viết unit test tại `backend/tests/HotelSaas.Application.Tests/CashierShifts/**` *(tạo mới)*.
     - Ở Frontend: tạo `frontend/src/app/core/models/cashier-shift.model.ts` *(tạo mới)*, `frontend/src/app/core/services/cashier-shift.service.ts` *(tạo mới)*, tích hợp panel **Mở ca / Đóng ca & Chốt két tiền** vào `frontend/src/app/features/payments/**` kèm unit test.
  2. **Nâng Cấp Guest CRM Lên Bảng `GuestProfile` DB (CCCD/Passport + VIP/Blacklist Đa Chi Nhánh):**
     - Cập nhật `backend/src/HotelSaas.Application/Guests/**` và `GuestsController.cs` sử dụng bảng `GuestProfile` thật trong `IApplicationDbContext` (vẫn giữ tương thích đọc/tự đồng bộ fallback từ `Reservation` đối với dữ liệu đặt phòng cũ chưa có bản ghi `GuestProfile` để không mất dữ liệu lịch sử).
     - Hỗ trợ lưu & cập nhật chuẩn hóa: `FullName`, `Phone`, `Email`, `IdNumber` (CCCD/Passport), `IdType`, `Nationality`, `DateOfBirth`, `IsVip`, `IsBlacklisted`, `Notes`, thống kê `TotalStays`/`TotalSpentVnd`, cảnh báo lễ tân khi khách `IsBlacklisted == true` đặt phòng hoặc check-in.
     - Cập nhật `guest.model.ts`, `guest.service.ts`, `frontend/src/app/features/guests/**` và bổ sung test tại `backend/tests/HotelSaas.Application.Tests/Guest/**` + `guests.page.spec.ts`.
  3. **Quản Trị Thiết Bị Khóa Thông Minh Cấp Phòng (`SmartLockDevice` & `SmartLockAccessLog`):**
     - Tạo CQRS & Validator trong `backend/src/HotelSaas.Application/SmartLocks/**` *(tạo mới)*:
       * `UpsertSmartLockDeviceCommand` (gán mã khóa `DeviceCode`, `Provider`, `BatteryPercent`, `IsOnline` cho từng `RoomId` thuộc đúng `PropertyId`).
       * `GetSmartLockDevicesQuery` (danh sách khóa theo phòng kèm trạng thái pin/online và PIN đang hoạt động từ `Reservations` `CheckedIn`).
       * `GetSmartLockAccessLogsQuery` (lịch sử cấp/đổi/thu hồi/mở cửa — **chỉ trả `MaskedPin`**, không lộ mã đầy đủ trong log).
       * `TriggerSmartLockTestCommand` (kiểm tra kết nối & ghi nhật ký `TestConnection` vào `SmartLockAccessLog`).
     - Cập nhật `RegenerateSmartLockPinCommandHandler.cs` & `RevokeSmartLockPinCommandHandler.cs` để mỗi lần cấp lại/thu hồi PIN trên reservation đều tự động ghi dấu vết vào `SmartLockAccessLog` (nếu có `SmartLockDevice` gắn cho phòng đó).
     - Tạo `backend/src/HotelSaas.WebApi/Controllers/SmartLocksController.cs` *(tạo mới)* với `[RequirePermission("ROOMS", ...)]`, viết test tại `backend/tests/HotelSaas.Application.Tests/SmartLocks/**` *(tạo mới)*.
     - Ở Frontend: tạo `smart-lock.model.ts` *(tạo mới)*, `smart-lock.service.ts` *(tạo mới)* và tích hợp drawer/tab **Quản lý SmartLock & Nhật ký mở cửa** vào `frontend/src/app/features/rooms/**` (giữ `OnPush`, Signals, 0 `any`), cập nhật unit test trong `features/rooms/`.
  4. **Mở Rộng +5 Kịch Bản Playwright E2E Tuần 09, Kiểm Chứng Mobile `375px` & Operations i18n (`GAP-W9-07`):**
     - Tạo `frontend/e2e/week9-operations.spec.ts` *(tạo mới)* tự động hóa 5 luồng bổ sung:
       1. Thu ngân mở ca (`OpeningFloatVnd`), thu tiền tại quầy và đóng ca chốt chênh lệch két tiền.
       2. Cập nhật `GuestProfile` (CCCD/Passport, VIP/Blacklist) và reload trang xác minh dữ liệu bền vững trên PostgreSQL.
       3. Quản trị `SmartLockDevice` cho phòng tại `/rooms`, xem nhật ký che PIN và kiểm thử nút test khóa.
       4. Mở **Modal Xem trước In Hóa đơn A4** (`<app-invoice-print-modal>`) trên màn hình thu ngân/hóa đơn và bấm nút **Gửi Email Hóa đơn** (`POST /api/invoices/send-email`).
       5. Kiểm tra responsive **Mobile `375x812`** (không tràn ngang `scrollWidth <= clientWidth`) tại `/housekeeping`, `/rooms`, `/payments`, `/guests`.
     - Hoàn thiện bản dịch VI/EN trong `frontend/src/app/core/i18n/operations.vi.ts` và `operations.en.ts`, áp dụng `| t` cho `features/housekeeping/**`, `features/guests/**`, `features/payments/**`, `features/rooms/**`, `features/reservations/**`, `features/public-booking/**`.

- **`ALLOWED FILES` (Tân - 100% tách biệt với An và Nguyên):**
  - `backend/src/HotelSaas.Application/CashierShifts/**` *(tạo mới)*
  - `backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs` *(tạo mới)*
  - `backend/src/HotelSaas.Application/Guests/**`
  - `backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs`
  - `backend/src/HotelSaas.Application/SmartLocks/**` *(tạo mới)*
  - `backend/src/HotelSaas.Application/Reservations/Commands/RegenerateSmartLockPin/**`
  - `backend/src/HotelSaas.Application/Reservations/Commands/RevokeSmartLockPin/**`
  - `backend/src/HotelSaas.WebApi/Controllers/SmartLocksController.cs` *(tạo mới)*
  - `backend/tests/HotelSaas.Application.Tests/CashierShifts/**` *(tạo mới)*
  - `backend/tests/HotelSaas.Application.Tests/Guest/**`
  - `backend/tests/HotelSaas.Application.Tests/SmartLocks/**` *(tạo mới)*
  - `backend/tests/HotelSaas.WebApi.Tests/Security/**`
  - `frontend/src/app/core/i18n/operations.vi.ts`
  - `frontend/src/app/core/i18n/operations.en.ts`
  - `frontend/src/app/core/models/cashier-shift.model.ts` *(tạo mới)*
  - `frontend/src/app/core/services/cashier-shift.service.ts` *(tạo mới)*
  - `frontend/src/app/core/models/guest.model.ts`
  - `frontend/src/app/core/services/guest.service.ts`
  - `frontend/src/app/core/models/smart-lock.model.ts` *(tạo mới)*
  - `frontend/src/app/core/services/smart-lock.service.ts` *(tạo mới)*
  - `frontend/src/app/features/payments/**`
  - `frontend/src/app/features/guests/**`
  - `frontend/src/app/features/rooms/**`
  - `frontend/src/app/features/housekeeping/**`
  - `frontend/src/app/features/reservations/**`
  - `frontend/src/app/features/public-booking/**`
  - `frontend/e2e/week9-operations.spec.ts` *(tạo mới)*
  - `frontend/e2e/support.ts`
  - `docs/reports/BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md` *(tạo mới)*

- **`FORBIDDEN FILES` (Tân):**
  - Không sửa `Program.cs`, `ApplicationDbContext.cs`, `Migrations/**`, `IApplicationDbContext.cs`, `Domain/Entities/**`, `.github/workflows/**`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/styles.css`, `frontend/playwright.config.ts`, `core/i18n/{core,catalog-reports}.*.ts`, `shared/components/{revenue-charts,language-switcher,page-header,status-badge}/**`, `features/{auth,platform-*,audit-logs,ops-readiness,admin-*,reports,dashboard,rates,room-types,promotions}/**`, `scripts/load-tests/**`, `docs/reports/load-tests/**`, `docs/sdd/**`, và mọi file trong `ALLOWED FILES` của An và Nguyên.

- **Tiêu chí nghiệm thu (Definition of Done - Tân):**
  1. `CashierShiftsController`, `GuestsController` (nối `GuestProfile`), `SmartLocksController` hoạt động chuẩn Multi-Tenant Fail-Closed & RBAC; unit tests trong `CashierShifts`, `Guest`, `SmartLocks` PASS 100%.
  2. Giao diện Mở/Đóng ca ở `/payments`, hồ sơ CCCD/VIP/Blacklist ở `/guests`, quản trị thiết bị SmartLock + log che PIN ở `/rooms` giữ `OnPush` + `0 any`.
  3. Từ điển `operations.{vi,en}.ts` khớp 100% key parity cho 6 màn hình vận hành/B2C.
  4. `week9-operations.spec.ts` *(tạo mới)* chạy PASS đủ 5 kịch bản (bao gồm Modal Print + Email và viewport Mobile `375x812`).

- **Lệnh kiểm chứng (Tân):**
  ```bash
  dotnet build backend/HotelSaas.slnx --verbosity minimal
  dotnet test backend/HotelSaas.slnx --no-build --filter "FullyQualifiedName~CashierShift|FullyQualifiedName~Guest|FullyQualifiedName~SmartLock|FullyQualifiedName~RbacPermissionMatrix|FullyQualifiedName~CrossBranchSecurity"
  npm --prefix frontend run build
  npm --prefix frontend test -- --watch=false --include="src/app/features/{payments,guests,rooms,housekeeping,reservations,public-booking}/**/*.spec.ts"
  npx --prefix frontend playwright test frontend/e2e/week9-operations.spec.ts
  ```

---

## 4. Trình Tự Tích Hợp, Phụ Thuộc & Dự Kiến Tuần 10

### 4.1. Thứ Tự Thực Thi & Merge (Zero Conflict)

```text
[Bước 0 (An): Merge Tan W8 (965439e) + Clean Staging + GEMINI_API_KEY + 1 EF Migration (GuestProfile, CashierShift, SmartLock) + Core i18n Skeleton]
                                    |
         +--------------------------+--------------------------+ (Bước 1: Song song từ mốc Bước 0)
         v                          v                          v
[Nhánh An]                  [Nhánh Nguyên]             [Nhánh Tân]
core.vi/en + Switcher +     public-search.k6.js +      CashierShift + GuestProfile DB +
CI Playwright Gate + SDD    k6 Staging + Chart.js +    SmartLockDevice UI + E2E W9 +
+ Dark/Light CSS Tokens     AI Dynamic Pricing UI      operations.vi/en
         |                          |                          |
         +--------------------------+--------------------------+
                                    v (Bước 2: Thứ tự Merge vào develop)
         1. Merge An  --->  2. Merge Nguyên  --->  3. Merge Tân
                                    |
                                    v (Bước 3: Nghiệm thu toàn hệ thống & Deploy PR lên main)
    [Full dotnet test + Full Vitest + k6 Load/Stress + Playwright Full E2E + Staging Check]
```

1. **Bước 0 (An thực hiện duy nhất trước khi Nguyên & Tân tạo nhánh):**
   - Merge `origin/feature/tan-week8-playwright-housekeeping-crm @ 965439e` vào `develop` (0 conflicts).
   - Bổ sung `GEMINI_API_KEY` thật vào `/opt/hotel-saas/.env` trên VPS Staging và ẩn các cơ sở test k6 cũ.
   - Đẩy PR nền tảng chứa `GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`, 1 EF Migration duy nhất (`AddGuestProfileCashierShiftAndSmartLock`) và bộ khung `frontend/src/app/core/i18n/` (gồm sẵn khung file rỗng `catalog-reports.{vi,en}.ts` và `operations.{vi,en}.ts`) vào `develop`.
2. **Bước 1 (Phát triển song song trên 3 nhánh tách biệt):**
   - Cả 3 thành viên cắt nhánh mới từ `origin/develop` sau Bước 0.
   - `ALLOWED FILES` giữa An, Nguyên, Tân có **0% giao nhau**. Mỗi người chỉ điền file từ điển `.vi.ts/.en.ts` và thư mục feature riêng.
3. **Bước 2 (Thứ tự Merge vào `develop`):**
   - **Thứ nhất - Merge An:** Đưa `core.vi/en`, `<app-language-switcher>`, Dark/Light CSS tokens, CI Playwright workflow & cập nhật `docs/sdd/` vào `develop`.
   - **Thứ hai - Merge Nguyên:** Rebase `develop`, đưa `public-search.k6.js`, báo cáo k6 `load`/`stress` Staging, `Chart.js` `revenue-charts`, AI Dynamic Pricing UI & `catalog-reports.vi/en` vào `develop`.
   - **Thứ ba - Merge Tân:** Rebase `develop`, đưa `CashierShiftsController`, `GuestProfile` DB CRM, `SmartLocksController`, `week9-operations.spec.ts` & `operations.vi/en` vào `develop` (lúc này `i18n.service.spec.ts` của An sẽ kiểm tra đồng thời 100% key parity của cả 3 bộ từ điển VI/EN).
4. **Bước 3 (Kiểm định tổng hợp sau merge & phát hành `main`):**
   ```bash
   dotnet build backend/HotelSaas.slnx --verbosity minimal
   dotnet test backend/HotelSaas.slnx --no-build
   npm --prefix frontend run build
   npm --prefix frontend test -- --watch=false
   npx --prefix frontend playwright test
   ```

### 4.2. Dự Kiến Hạng Mục Chuyển Tiếp Sang Tuần 10 (NFR, Bảo Mật Tổng Thể & Chuẩn Bị Bảo Vệ)

Sau khi Tuần 09 khép lại toàn bộ schema nghiệp vụ (`GuestProfile`, `CashierShift`, `SmartLockDevice/AccessLog`), song ngữ VI/EN, `Chart.js` & `AI Dynamic Pricing`, và `k6` Staging, Tuần 10 tập trung vào **nghiệm thu phi chức năng & đóng gói bảo vệ đồ án**:
- **OWASP ZAP Baseline & Roslyn/Sonar Audit:** Quét toàn bộ API & Web trên Staging, khắc phục triệt để các cảnh báo Medium/High.
- **PostgreSQL Backup & Restore Disaster Recovery (DR) Drill:** Diễn tập `pg_dump` / `pg_restore`, đo RTO/RPO thực tế trên VPS và ghi biên bản nghiệm thu.
- **Khảo sát Tính khả dụng SUS ($\ge 10$ người dùng thật):** Thu thập bảng hỏi SUS (mục tiêu $\text{SUS} \ge 80$), kết hợp nghiệm thu UAT Lễ tân/Buồng phòng/Thu ngân.
- **Demo Seed Data Sạch 1 Chạm & Code Freeze v2.0:** Chuẩn bị bộ dữ liệu demo sạch (không còn record test k6), hoàn thiện báo cáo tổng kết đồ án & slide bảo vệ Hội đồng.
