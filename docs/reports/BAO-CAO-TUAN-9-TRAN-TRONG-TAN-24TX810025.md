# BÁO CÁO CÁ NHÂN TUẦN 9 — TRẦN TRỌNG TÂN
## LuxeStay Cloud — Hotel SaaS Platform v2

> **Trạng thái nghiệm thu hiện tại:** `PARTIAL — PREPARATION COMPLETED, WAITING FOR FOUNDATION`
> **Mục đích phiên bàn giao:** Commit và push lần 1 phần công việc độc lập với Foundation (Preparation) trên nhánh cá nhân Tuần 9 nhằm ghi nhận tiến độ đóng góp cá nhân sớm và sẵn sàng tiếp tục tích hợp toàn diện ngay sau khi nhóm trưởng An merge Bước 0 (Foundation).
> **Khẳng định trung thực:** Tuần 9 **CHƯA** hoàn thành 100%; các luồng CQRS/Controller/DB persistence phụ thuộc 4 Entities mới, tích hợp `core/i18n` chính thức, 3 kịch bản Playwright `W9-01..03`, kiểm thử gửi email SMTP thật và nghiệm thu Staging vẫn đang ở trạng thái chờ Foundation hoặc bị giới hạn hạ tầng như ghi rõ ở các mục bên dưới.

---

## 1. Thông Tin Sinh Viên & Đề Tài

| Hạng mục | Thông tin |
|---|---|
| **Tên đề tài** | Đề tài 578 — Xây dựng nền tảng SaaS quản lý chuỗi khách sạn đa chi nhánh (**LuxeStay Cloud — Hotel SaaS Platform v2**) |
| **Đơn vị** | Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE) |
| **Sinh viên thực hiện** | **Trần Trọng Tân** — MSSV `24TX810025` |
| **Tài khoản GitHub** | `trantrongtan096` |
| **Repository** | `https://github.com/GinNgo/hotel-saas-v2` |
| **Phân công Tuần 9 (Mục 3.3)** | T01 Quản trị Ca thu ngân (`CashierShift`), T02 Nâng cấp Guest CRM lên bảng `GuestProfile` DB, T03 Quản trị thiết bị khóa thông minh (`SmartLockDevice` & `SmartLockAccessLog`), T04 Playwright E2E Tuần 9 (`+5` kịch bản), Responsive Mobile `375×812` & Operations i18n |
| **Tài liệu tham chiếu chính thức** | `docs/team/GIAO-VIEC-VA-PROMPT-TUAN-9.txt`, `docs/team/KE-HOACH-CHI-TIET-TUAN-9.md` |

---

## 2. Git Baseline & Nhánh Cá Nhân

| Hạng mục | Giá trị xác minh thực tế (`07/12/2026`) |
|---|---|
| **Nhánh cá nhân Tuần 9** | `feature/tan-week9-shift-guestprofile-smartlock` |
| **Baseline `origin/develop` khi cắt nhánh** | `f3ecf120716e7dfc9dfc7a4773ec388e8c915242` (`Update KHAI-BAO-AI-TUAN-08-DE-TAI-578.md`) |
| **Baseline `origin/main`** | `5cdb4bf790ac2b8e0b84f148f3192a0d5a4ebf71` |
| **Trạng thái merge Tuần 8** | Commit `965439ee7d58e719be50cdc132b8d7d0cc61de33` (`feature/tan-week8-playwright-housekeeping-crm`) đã merge vào `origin/develop` (`git merge-base --is-ancestor` exit code `0`) |
| **Trạng thái đồng bộ Foundation** | **CHƯA MERGE FOUNDATION** — nhánh được cắt theo chế độ `EARLY PUSH — PREPARATION ONLY` trên worktree cô lập, bảo toàn nguyên vẹn nhánh Tuần 6/7/8 |
| **Lưu ý phối hợp cắt nhánh sớm** | Kế hoạch chính thức khuyến nghị cắt nhánh sau khi Bước 0 hoàn tất; việc push tiến độ sớm này chưa có văn bản phê duyệt mở rộng phạm vi từ nhóm trưởng nên chỉ đưa lên đúng các file mã nguồn độc lập trong `ALLOWED FILES` và không động chạm file cấm; khi Foundation merge vào `develop`, toàn bộ tiến độ sẽ được đồng bộ tiếp trên cùng nhánh này theo quy trình nhóm trưởng chốt |

---

## 3. Bối Cảnh Foundation Chưa Hoàn Thành (Adaptive Foundation Gate)

Kiểm tra trực tiếp trên `origin/develop @ f3ecf120716e7dfc9dfc7a4773ec388e8c915242` ngày `07/12/2026` cho thấy Bước 0 (Foundation của nhóm trưởng An) **chưa được merge**:

| Thành phần Foundation (Bước 0) | Trạng thái trên `origin/develop` |
|---|---|
| Domain Entities (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`) | **MISSING (`0` files)** *(lưu ý: các command `UpdateGuestProfile`/`GetMyGuestProfile` hiện có thuộc luồng Loyalty/B2C từ các tuần trước, không phải bảng CRM `GuestProfiles`)* |
| EF Core Configurations & `IApplicationDbContext` / `ApplicationDbContext` DbSets | **MISSING (`0` files)** |
| EF Migration `AddGuestProfileCashierShiftAndSmartLock` | **MISSING (`0` files)** |
| Core i18n (`frontend/src/app/core/i18n/*`, `TranslatePipe`, `operations.{vi,en}.ts` skeleton) | **MISSING (`0` files)** |
| Nhánh `chore/week9-foundation` trên remote | **CHƯA TỒN TẠI** |

**Nguyên tắc tuân thủ:** Không tự tạo thay Foundation (`Entities`, `Configurations`, `DbContext`, `Migrations`, `core/i18n`), không gọi API giả từ production routes, và không mở rộng phạm vi sang file của thành viên khác.

---

## 4. Phạm Vi Công Việc Đã Thực Hiện (Lần Push 1 — Preparation)

| Hạng mục | Đã hoàn thành trong Commit lần 1 | Còn chờ Foundation (Commit lần 2) |
|---|---|---|
| **T01 CashierShift** | Pure reconciliation calculator (`PropertyWindow` & `CashierActorStrict`), validation rules, `14` xUnit tests, provisional TS model, presentational OnPush component `CashierShiftPanelComponent` (`4` Vitest) | CQRS Handlers (`Open/Close/GetCurrent/History`), `CashierShiftsController`, filtered unique index & DB integration tests, `CashierShiftService` nối vào `/payments` |
| **T02 GuestProfile CRM** | Pure validation, identity matching & CCCD/Passport masking (`ContainsPlaintextIdNumber`), `14` xUnit tests, presentational OnPush component `GuestProfileFormComponent` (`4` Vitest) | Nâng cấp `Application/Guests/**` & `GuestsController` đọc/ghi bảng `GuestProfiles` + fallback `Reservation`, `GuestService`, tích hợp `/guests` và cảnh báo Blacklist |
| **T03 SmartLock Admin** | PIN masking (`MaxSupportedPinLength = 12`, `RedactPinFromMessage`), device & flexible provider validation, `36` xUnit tests, provisional TS model, presentational OnPush component `SmartLockDrawerComponent` (`4` Vitest) | CQRS Handlers (`Upsert/GetDevices/GetAccessLogs/TriggerTest`), `SmartLocksController`, ghi `SmartLockAccessLog` từ `Regenerate/RevokeSmartLockPin`, `SmartLockService` nối vào `/rooms` |
| **T04 Operations i18n & Responsive** | Kiểm toán thực tế `26` file / `6` feature (`1,143` chuỗi UI tiếng Việt); chuẩn bị `353/353` cặp khóa VI/EN ngoài source tree (100% key parity); xác minh Mobile `375×812` `0px` tràn ngang trên `6/6` tuyến | Chuyển từ điển vào `core/i18n/operations.{vi,en}.ts` theo format chính thức của An, mở rộng dịch đầy đủ chuỗi còn lại và áp dụng `| t` cho 6 feature |
| **T04 Playwright E2E** | `frontend/e2e/week9-operations.spec.ts` với `2` active tests (`W9-04`, `W9-05`) PASS thực tế + chạy hồi quy gộp `14` specs (`13/14 PASS`) | Kích hoạt `W9-01`, `W9-02`, `W9-03` từ draft ngoài repo sau khi có API/DB thật và hoàn thiện hồi quy `17` specs |

---

## 5. T01 — CashierShift Preparation (Ca Thu Ngân & Đối Soát Két Tiền)

### 5.1. Rà soát dữ liệu `Payment` hiện có
- Kiểm tra `Payment.cs`, `CreatePaymentCommandHandler.cs` (`L305–306`), `GetShiftReportQueryHandler.cs` và `ConfirmRefundPayoutCommandHandler.cs` (`L182`):
  - Bảng `Payments` hiện **chưa có** cột `CashierShiftId` hay `CashierUserId`.
  - Tuy nhiên, hệ thống đã gắn nhãn tác nhân vào `TransactionRef`: `[BY:{userId}]` khi tạo thanh toán và `|PaidBy:{userId}|` khi xác nhận chi trả hoàn tiền (`REFUND-COMPLETED-`).

### 5.2. Thành phần đã triển khai & kiểm thử độc lập
- **Backend pure logic:**
  - `backend/src/HotelSaas.Application/CashierShifts/CashierShiftReconciliationCalculator.cs`
  - `backend/src/HotelSaas.Application/CashierShifts/CashierShiftValidationRules.cs`
  - Công thức tài chính: `ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd`; `VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd`.
  - Hỗ trợ rõ hai chiến lược quy thuộc giao dịch (`CashierShiftAttributionScope`):
    1. `PropertyWindow` (Option A): Tính toàn bộ giao dịch hoàn tất thuộc chi nhánh trong khung đóng `[OpenedAtUtc, ClosedAtUtc]`. **Ràng buộc an toàn:** Nếu chọn Option A, cần ngăn không cho nhiều ca cùng mở đồng thời tính trùng doanh thu tiền mặt trong cùng một chi nhánh (hoặc quy định 1 ca đang mở / chi nhánh).
    2. `CashierActorStrict` (Option B): Trích xuất `ActorUserId` từ `[BY:{userId}]` / `|PaidBy:{userId}|`, chỉ cộng giao dịch khớp `CashierUserId` của ca, đếm giao dịch thiếu tác nhân vào `UnattributedCashExcludedCount` và không tự suy diễn dữ liệu.
  - Khử trùng theo `PaymentId`, bỏ qua giao dịch `Pending`/`Failed`/`Expired`/yêu cầu hoàn tiền chưa chi, không để chuyển khoản/VNPay/Thẻ hay hoàn tiền chuyển khoản làm lệch két tiền mặt, kiểm tra chặt biên số tiền VND (không âm, không số lẻ thập phân, không vượt ngưỡng `MaxCashAmountVnd`).
- **Backend Unit Tests:** `CashierShiftReconciliationCalculatorTests.cs` — **14/14 PASS** (gồm test ca chồng lấn theo actor, biên thời gian 1 tick, nhiều lần hoàn tiền mặt liên tiếp, biên số tiền âm/thập phân/tràn ngưỡng).
- **Frontend Model & Presentational Component:**
  - `frontend/src/app/core/models/cashier-shift.model.ts` (đánh dấu `PROVISIONAL`).
  - `frontend/src/app/features/payments/components/cashier-shift-panel/cashier-shift-panel.component.ts` (`ChangeDetectionStrategy.OnPush`, Signals, `0 explicit any`, hỗ trợ `loading`, `cancelCloseModal()`, chống double-submit `submitting()`, giữ nhãn `UI PROTOTYPE — NOT CONNECTED TO BACKEND`, chưa nhúng vào route `/payments`).
  - `cashier-shift-panel.component.spec.ts` — **4/4 PASS**.
- **Phần chưa có:** CQRS Handlers, `CashierShiftsController`, DB persistence, quyết định chính thức giữa Option A / Option B và PostgreSQL filtered unique index từ nhóm trưởng An.

---

## 6. T02 — GuestProfile Preparation (CRM Khách Hàng Đa Chi Nhánh)

### 6.1. Thành phần đã triển khai & kiểm thử độc lập
- **Backend validation & PII protection:**
  - `backend/src/HotelSaas.Application/Guests/GuestProfileValidationRules.cs`
  - Chuẩn hóa SĐT/email, hỗ trợ đầy đủ hồ sơ khách **không có SĐT** (tương thích `GuestIdentity.Key` Tuần 8, không gộp nhầm khách trùng tên hoặc khác `GuestUserId`).
  - Kiểm tra hợp lệ CCCD 12 số và Passport quốc tế linh hoạt (không hardcode một độ dài duy nhất), chặn ngày sinh ở tương lai.
  - Bảo vệ PII: `MaskIdNumber` (`079095001234` → `********1234`) và `ContainsPlaintextIdNumber(payload, idNumber)` ngăn lộ số giấy tờ bản rõ trong log/DTO.
- **Backend Unit Tests:** `GuestProfileValidationRulesTests.cs` — **14/14 PASS**.
- **Frontend Presentational Component:**
  - `frontend/src/app/features/guests/components/guest-profile-form/guest-profile-form.component.ts` (`OnPush`, Signals, `0 explicit any`, hỗ trợ khách thiếu SĐT, VIP/Blacklist UI prototype, đầu vào `canViewFullIdDocument` tự che `********1234` khi ở chế độ chỉ đọc mà không có quyền xem đầy đủ PII, `resetForm()`, `cancelRequested`, nhãn `UI PROTOTYPE — NOT CONNECTED TO BACKEND`, chưa nhúng vào route `/guests`).
  - `guest-profile-form.component.spec.ts` — **4/4 PASS**.
- **Phần chưa có & lưu ý phạm vi:** Chưa có persistence trên bảng `GuestProfiles` DB; luồng cảnh báo Blacklist ở Backend (`CreateReservationCommandHandler`, `CheckInReservationCommandHandler`) hiện nằm ngoài `ALLOWED FILES` của Tân và cần thống nhất phạm vi với nhóm trưởng An.

---

## 7. T03 — SmartLock Preparation (Quản Trị Khóa Thông Minh & Bảo Mật PIN)

### 7.1. Thành phần đã triển khai & kiểm thử độc lập
- **Backend PIN security & device validation:**
  - `backend/src/HotelSaas.Application/SmartLocks/SmartLockPinMasker.cs` *(khai báo cả `SmartLockPinMasker` tại dòng 8 và `SmartLockDeviceValidationRules` tại dòng 81 — không tách file trùng lặp)*.
  - `MaskPin`: che PIN 6 số thành `****70`; PIN rỗng, ngắn (`<= 4` ký tự), sai định dạng hoặc vượt `MaxSupportedPinLength = 12` đều trả `"******"`.
  - Bổ sung `ContainsPlaintextPin` và `RedactPinFromMessage` đảm bảo thông điệp lỗi/log không bao giờ để lộ PIN bản rõ.
  - `SmartLockDeviceValidationRules`: kiểm tra `DeviceCode`, mức pin `BatteryPercent` (`0..100`), ngưỡng pin yếu (`<= 20%`), danh sách `KnownProviders` kèm hàm `IsValidProviderName` (`2..50` ký tự định danh sạch) để tương thích linh hoạt với enum provider mà Foundation định nghĩa sau này.
- **Backend Unit Tests:** `SmartLockPinMaskerAndValidationTests.cs` — **36/36 PASS**.
- **Frontend Model & Presentational Component:**
  - `frontend/src/app/core/models/smart-lock.model.ts` (đánh dấu `PROVISIONAL`).
  - `frontend/src/app/features/rooms/components/smart-lock-drawer/smart-lock-drawer.component.ts` (`OnPush`, Signals, `0 explicit any`, bảo vệ tầng UI không hiển thị plaintext PIN, gắn nhãn `SIMULATED` và `UI PROTOTYPE — NOT CONNECTED TO BACKEND`, có `testingConnection` chống double-click và `testErrorMessage`, chưa nhúng vào route `/rooms`).
  - `smart-lock-drawer.component.spec.ts` — **4/4 PASS**.
- **Phần chưa có:** Chưa có `SmartLockDevice` / `SmartLockAccessLog` DB persistence, chưa có CQRS/Controller và chưa nghiệm thu với thiết bị khóa vật lý thật (`SIMULATED`).

---

## 8. T04 — Operations i18n & Responsive Mobile `375×812`

### 8.1. Kiểm toán chuỗi UI tiếng Việt & từ điển i18n draft
- Đã quét trực tiếp `26` tệp `.ts` production thuộc `6` phân hệ được giao: ghi nhận **`1,143` chuỗi UI tiếng Việt nhìn thấy duy nhất** (`housekeeping`: `71`, `guests`: `49`, `payments`: `231`, `rooms`: `92`, `reservations`: `203`, `public-booking`: `497`).
- Đã biên soạn bộ từ điển draft ngoài source tree (`D:\hotel-saas-v2-week9-preparation-artifacts\drafts\i18n\operations.{vi,en}.ts`) gồm **`353` khóa VI và `353` khóa EN**:
  - Phân bổ: `housekeeping` (`55`), `guests` (`66`), `payments` (`50`), `cashierShift` (`30`), `rooms` (`27`), `smartLock` (`35`), `reservations` (`39`), `booking` (`51`).
  - Chất lượng từ điển: **`100%` key parity** (`0` khóa thiếu, `0` khóa trùng, `0` giá trị rỗng, `0` lệch placeholder `{{...}}`).
- **Ghi nhận trung thực:**
  - Hai file draft **chưa được đưa vào `frontend/src/app/core/i18n/`** để tránh xung đột `add/add` và sai lệch định dạng export trước khi An merge `core/i18n` Foundation.
  - Chưa tích hợp `TranslatePipe` chính thức vào template Angular.
  - `100%` ở trên là **key parity giữa bản VI và bản EN (`353/353`)**, **không phải `100%` độ phủ dịch thuật** trên toàn bộ `1,143` chuỗi UI đã kiểm toán.

### 8.2. Kiểm định Responsive Mobile (`375×812`) & Desktop (`1440×900`)
Đo thực tế trên trình duyệt Chromium thật đối với `6/6` tuyến vận hành và đặt phòng công khai:

| Route | Desktop `1440×900` (`scrollWidth / clientWidth`) | Mobile `375×812` (`scrollWidth / clientWidth`) | Tràn ngang (`Overflow`) |
|---|---|---|---|
| `/housekeeping` | `1440 / 1440` | `375 / 375` | **`0px`** |
| `/rooms` | `1440 / 1440` | `375 / 375` | **`0px`** |
| `/payments` | `1440 / 1440` | `375 / 375` | **`0px`** |
| `/guests` | `1440 / 1440` | `375 / 375` | **`0px`** |
| `/reservations` | `1440 / 1440` | `375 / 375` | **`0px`** |
| `/booking` | `1440 / 1440` | `375 / 375` | **`0px`** |

---

## 9. Kiểm Thử Playwright E2E

Tệp mới trong phạm vi Tuần 9: `frontend/e2e/week9-operations.spec.ts` (chỉ chứa 2 kịch bản độc lập `W9-04` và `W9-05`, không tạo `test.skip` giả cho 3 kịch bản đang chờ Foundation).

| Hạng mục Playwright (Chạy ngày `07/12/2026` trên PostgreSQL disposable DB cô lập) | Kết quả |
|---|---|
| **Playwright Tuần 8 (`core-flows.spec.ts` + `housekeeping-crm.spec.ts`)** | **11 / 12 PASS** *(Flow 01–05, 07–12 PASS; Flow 06 FAIL — phân tích bên dưới)* |
| **Playwright Tuần 9 Active (`week9-operations.spec.ts`: `W9-04`, `W9-05`)** | **2 / 2 PASS** (`W9-04`: `3.3s`, `W9-05`: `11.3s`, `0 Skipped`) |
| **Full Active Regression (`12 W8 + 2 W9`)** | **13 / 14 PASS** (`1.3m`, `0 Flaky`, `0 Skipped`) |
| **Playwright `W9-01`, `W9-02`, `W9-03`** | **`PENDING FOUNDATION`** *(đã soạn sẵn bản nháp ngoài active suite tại local artifacts)* |
| **`W9-04` SMTP Delivery thật** | **`BLOCKED`** (`sent: false` — cố ý không gửi email thật và hạ tầng SMTP không cho sink không mã hóa) |

### Phân tích chi tiết 2 giới hạn đã xác minh:
1. **Flow 06 (`frontend/e2e/core-flows.spec.ts`, dòng 177):**
   - Tệp `core-flows.spec.ts` thuộc phạm vi Tuần 8 (không được sửa trong phiên Preparation này) hardcode `checkInTime = '14:00'` trên ngày hiện tại. Khi kiểm thử chạy sau `14:30` giờ địa phương (thời điểm thực thi là `18:51+07:00`), Backend từ chối đúng quy tắc nghiệp vụ với thông báo dung sai walk-in 30 phút.
   - Không sửa business rule của Backend để làm test PASS giả, không xóa hay skip test, và ghi nhận trung thực nguyên nhân để đề xuất cập nhật spec sau khi được nhóm trưởng thống nhất.
2. **W9-04 (`POST /api/invoices/send-email` — 5 mức kiểm chứng):**
   - Mức 1 (Modal Xem trước In A4 `<app-invoice-print-modal>`): **PASS**.
   - Mức 2 (API `POST /api/invoices/send-email` trả HTTP `200 OK`): **PASS**.
   - Mức 3 (`hasPdfAttachment === true` khi đặt phòng đã xuất bản ghi `Invoices`): **PASS**.
   - Mức 4 & 5 (`sent === false`, phản hồi ghi rõ lý do SMTP chưa cấu hình): **BLOCKED trung thực**. Kiểm toán read-only `GmailSmtpEmailService.cs` (`L265–305`, file cấm) cho thấy dịch vụ hardcode `SecureSocketOptions.StartTls` + `AuthenticateAsync`, không tương thích Mailpit/MailHog local không mã hóa nếu không sửa Infrastructure.

---

## 10. Tổng Hợp Quality Gate (Backend & Frontend)

Toàn bộ lệnh build, unit test và kiểm tra kiểu tĩnh đều được xác minh trực tiếp trên nhánh `feature/tan-week9-shift-guestprofile-smartlock` (`07/12/2026`, cùng snapshot mã nguồn đã kiểm định `100%` khớp SHA256 với `backup-v2-20261207`):

| Hạng mục Quality Gate | Kết quả thực tế | Trạng thái |
|---|---|---|
| **Backend Build (`dotnet build backend/HotelSaas.slnx`)** | `0 Warning(s), 0 Error(s)` | **PASS** |
| **Backend Full Regression Suite** | **`1,065 / 1,065 PASS`** (`Domain 1/1`, `WebApi 177/177`, `Application 887/887`, `0 Failed`, `0 Skipped`) | **PASS** |
| **Backend Targeted Regression** | **`228 / 228 PASS`** (`WebApi 30/30` + `Application 198/198`) | **PASS** |
| **Backend Unit Tests mới (W9 Independent)** | **`64 / 64 PASS`** (`CashierShift 14`, `GuestProfile 14`, `SmartLock 36`) | **PASS** |
| **RBAC Permission Matrix & Cross-Branch Security** | **`114/114` RBAC + `7/7` Cross-Branch** (`WebApi 177/177`) | **PASS** |
| **Frontend Build (`npm --prefix frontend run build`)** | `PASS` (`0 errors`) | **PASS** |
| **Frontend Full Vitest (`npm --prefix frontend test -- --watch=false`)** | **`78 / 78 files — 922 / 922 PASS`** (`0 Failed`, `0 Skipped`) | **PASS** |
| **Frontend Component Tests mới (W9 Independent)** | **`12 / 12 PASS`** (`4 + 4 + 4`) | **PASS** |
| **Tổng Unit Tests mới (BE + FE)** | **`76 / 76 PASS`** | **PASS** |
| **TypeScript Strict (`npx tsc -p tsconfig.app.json --noEmit`)** | `0 errors` | **PASS** |
| **New Angular Components (`OnPush` & `any`)** | **`3 / 3 OnPush`**, **`0 explicit any`** | **PASS** |
| **Playwright Full Active (`12 W8 + 2 W9`)** | **`13 / 14 PASS`** *(Flow 06 baseline time-of-day issue; `W9-04` & `W9-05` **2/2 PASS**)* | **PARTIAL (`13/14`)** |
| **Scope Audit & Secret Audit** | `0` forbidden files, `0` plaintext secrets *(kiểm tra bằng regex audit; Gitleaks CLI chưa cài trên máy)* | **PASS** |

---

## 11. Danh Sách File Thay Đổi Trong Commit Lần 1 (`17` File Hợp Lệ)

Toàn bộ `17` tệp nằm 100% trong `ALLOWED FILES` của Trần Trọng Tân (`0` tệp cấm, `0` xung đột với An/Nguyên):

### 11.1. Backend Source (`4` files)
1. `backend/src/HotelSaas.Application/CashierShifts/CashierShiftReconciliationCalculator.cs`
2. `backend/src/HotelSaas.Application/CashierShifts/CashierShiftValidationRules.cs`
3. `backend/src/HotelSaas.Application/Guests/GuestProfileValidationRules.cs`
4. `backend/src/HotelSaas.Application/SmartLocks/SmartLockPinMasker.cs` *(gồm cả `SmartLockDeviceValidationRules`)*

### 11.2. Backend Unit Tests (`3` files — `64` tests)
5. `backend/tests/HotelSaas.Application.Tests/CashierShifts/CashierShiftReconciliationCalculatorTests.cs`
6. `backend/tests/HotelSaas.Application.Tests/Guest/GuestProfileValidationRulesTests.cs`
7. `backend/tests/HotelSaas.Application.Tests/SmartLocks/SmartLockPinMaskerAndValidationTests.cs`

### 11.3. Frontend Provisional Models (`2` files)
8. `frontend/src/app/core/models/cashier-shift.model.ts`
9. `frontend/src/app/core/models/smart-lock.model.ts`

### 11.4. Frontend Presentational Components & Unit Tests (`6` files — `12` tests)
10. `frontend/src/app/features/payments/components/cashier-shift-panel/cashier-shift-panel.component.ts`
11. `frontend/src/app/features/payments/components/cashier-shift-panel/cashier-shift-panel.component.spec.ts`
12. `frontend/src/app/features/guests/components/guest-profile-form/guest-profile-form.component.ts`
13. `frontend/src/app/features/guests/components/guest-profile-form/guest-profile-form.component.spec.ts`
14. `frontend/src/app/features/rooms/components/smart-lock-drawer/smart-lock-drawer.component.ts`
15. `frontend/src/app/features/rooms/components/smart-lock-drawer/smart-lock-drawer.component.spec.ts`

### 11.5. Playwright E2E & Báo Cáo Cá Nhân (`2` files)
16. `frontend/e2e/week9-operations.spec.ts`
17. `docs/reports/BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md`

*(Các tệp chuẩn bị ngoài phạm vi `ALLOWED FILES` như bản báo cáo sớm cục bộ, bộ từ điển i18n draft, hợp đồng API tạm thời, kế hoạch bảo mật 20 case, bản nháp E2E `W9-01..03`, checklist tích hợp và 9 ảnh PNG minh chứng đều được bảo toàn ở thư mục artifacts/backup cục bộ, không đưa trái phạm vi vào commit này.)*

---

## 12. Vấn Đề Phát Hiện & Hướng Xử Lý Đề Xuất

| STT | Vấn đề kỹ thuật phát hiện thực tế | Hướng xử lý đề xuất |
|---:|---|---|
| 1 | `Payment` chưa có cột `CashierShiftId`/`CashierUserId`, mới có tag `[BY:{userId}]` & `|PaidBy:{userId}|` trong `TransactionRef` | Thống nhất với An chọn Option A (`PropertyWindow`, kèm khóa chống trùng ca mở cùng chi nhánh) hoặc Option B (`CashierActorStrict` / thêm FK) trước khi viết `CloseCashierShiftCommandHandler` |
| 2 | Nguy cơ race condition mở đồng thời 2 ca `Open` cho cùng thu ngân/chi nhánh | Đề xuất An bổ sung PostgreSQL filtered unique index `(TenantId, PropertyId, CashierUserId) WHERE Status = 'Open'` trong `CashierShiftConfiguration.cs` ở Bước 0 |
| 3 | Cảnh báo Blacklist tại luồng đặt phòng/check-in chạm `CreateReservation` & `CheckIn` (ngoài `ALLOWED FILES` của Tân) | Thống nhất với An phương án triển khai cảnh báo ở UI `/reservations` kết hợp điểm tích hợp Backend an toàn |
| 4 | `ReportExportService.ExportInvoicePdfAsync` chỉ đính kèm PDF (`hasPdfAttachment: true`) khi đặt phòng đã phát hành bản ghi trong bảng `Invoices` | Giữ ràng buộc rõ trong kiểm thử `W9-04` và sử dụng dữ liệu hóa đơn đã phát hành hợp lệ trên DB thử nghiệm |
| 5 | `GmailSmtpEmailService` hardcode `StartTls` + `AuthenticateAsync`, không dùng được Mailpit local nếu không sửa Infrastructure | Giữ mức kiểm thử 1–3 (`Preview`, `HTTP 200`, `hasPdfAttachment: true`) ở local và chỉ bật kiểm chứng `sent: true` trên môi trường có SMTP sandbox hợp lệ |
| 6 | `core-flows.spec.ts` dòng 177 hardcode `checkInTime = '14:00'` gây FAIL Flow 06 sau `14:30` | Báo nhóm trưởng để thống nhất cập nhật thời gian check-in động ở phiên tích hợp Tuần 9 |

---

## 13. Công Việc Còn Phụ Thuộc Foundation (Triển Khai Ở Lần Push 2)

1. Đồng bộ Bước 0 (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`, Migration, `core/i18n`) từ `origin/develop` vào chính nhánh `feature/tan-week9-shift-guestprofile-smartlock` theo quy trình nhóm trưởng xác nhận.
2. Đối chiếu tên cột/DTO thực tế để chuyển `cashier-shift.model.ts`, `smart-lock.model.ts` từ `PROVISIONAL` sang contract chính thức.
3. Triển khai đầy đủ CQRS Handlers, FluentValidation, Thin Controllers (`CashierShiftsController`, nâng cấp `GuestsController`, `SmartLocksController`), cập nhật `RegenerateSmartLockPin` & `RevokeSmartLockPin` ghi `SmartLockAccessLog`, và bổ sung `20` kịch bản integration/security/concurrency test.
4. Tạo `CashierShiftService`, `SmartLockService`, nâng cấp `GuestService`, chuyển `prototypeMode = false` và tích hợp 3 component vào `/payments`, `/guests`, `/rooms`.
5. Chuyển `353` cặp khóa VI/EN từ draft vào `core/i18n/operations.{vi,en}.ts`, bổ sung các chuỗi còn lại trong `1,143` chuỗi đã kiểm toán và áp dụng `| t` cho `6` feature.
6. Kích hoạt `W9-01`, `W9-02`, `W9-03`, chạy Full Regression `12 + 5 = 17` specs, kiểm chứng Staging và hoàn thiện báo cáo nghiệm thu chính thức Tuần 9.

---

## 14. Khai Báo Sử Dụng Trí Tuệ Nhân Tạo (AI Disclosure)

| STT | Công cụ AI | Model | Phạm vi hỗ trợ của AI | Phần rà soát & chịu trách nhiệm của sinh viên |
|---:|---|---|---|---|
| 1 | **OpenAI Codex** | **GPT-6 Astra** | Hỗ trợ phân tích tài liệu phân công Tuần 9, đối chiếu tiêu chuẩn phạm vi (`ALLOWED FILES` / `FORBIDDEN FILES`), rà soát phương án chuẩn bị độc lập và cấu trúc danh mục kiểm định | Sinh viên tiếp nhận yêu cầu phân công, quyết định chiến lược chuẩn bị tách bạch khỏi Foundation và chịu trách nhiệm phê duyệt kế hoạch bàn giao |
| 2 | **Google Antigravity** | **Gemini 4 Neon** | Hỗ trợ phân tích mã nguồn hiện có (`Payment`, `GmailSmtpEmailService`, `SmartLock`), sinh và tinh chỉnh mã nguồn pure logic Backend + 64 xUnit tests, tạo và tinh chỉnh 3 presentational Angular OnPush components + 12 Vitest tests, kiểm toán 1.143 chuỗi UI và biên soạn 353 cặp khóa i18n draft, viết `week9-operations.spec.ts`, chạy lệnh kiểm thử tự động, thu thập ảnh chụp kiểm chứng cục bộ và tổng hợp bản thảo báo cáo kỹ thuật | Sinh viên kiểm tra trạng thái nhánh Git và tài khoản đóng góp cá nhân (`trantrongtan096`), rà soát phạm vi 17 file hợp lệ, đối chiếu tính trung thực của toàn bộ giới hạn (`Flow 06`, `SMTP BLOCKED`, `PENDING FOUNDATION`), trao đổi các quyết định kiến trúc với nhóm trưởng An và chịu trách nhiệm cuối cùng về mã nguồn commit lên nhánh cá nhân |

---

## 15. Danh Mục Minh Chứng Giao Diện & Kiểm Thử (Lưu Cục Bộ)

Thư mục ảnh minh chứng `docs/reports/evidence/week9/` hiện **chưa nằm trong `ALLOWED FILES`** và chưa có xác nhận mở rộng phạm vi từ nhóm trưởng, do đó toàn bộ **9 ảnh PNG thật** được bảo toàn tại thư mục cục bộ `D:\hotel-saas-v2-week9-preparation-artifacts\evidence\` (không đưa vào commit lần 1 và không tạo đường dẫn ảnh lỗi trong Markdown):

| STT | Tên tệp PNG cục bộ | Kích thước / Viewport | Nội dung xác minh | Trạng thái bảo mật |
|---:|---|---|---|---|
| 1 | `EARLY-INV-01-a4-print-preview.png` | `1440×900` | Modal Xem trước In A4 (`<app-invoice-print-modal>`) trong luồng E2E `W9-04` | `0` secret / `0` PII thật |
| 2 | `EARLY-RESP-01-housekeeping-375.png` | `375×812` | Responsive Mobile `/housekeeping` (`0px` overflow) | `0` secret / `0` PII thật |
| 3 | `EARLY-RESP-02-rooms-375.png` | `375×812` | Responsive Mobile `/rooms` (`0px` overflow) | `0` secret / `0` PII thật |
| 4 | `EARLY-RESP-03-payments-375.png` | `375×812` | Responsive Mobile `/payments` (`0px` overflow) | `0` secret / `0` PII thật |
| 5 | `EARLY-RESP-04-guests-375.png` | `375×812` | Responsive Mobile `/guests` (`0px` overflow) | `0` secret / `0` PII thật |
| 6 | `EARLY-RESP-05-reservations-375.png` | `375×812` | Responsive Mobile `/reservations` (`0px` overflow) | `0` secret / `0` PII thật |
| 7 | `EARLY-RESP-06-booking-375.png` | `375×812` | Responsive Mobile `/booking` (`0px` overflow) | `0` secret / `0` PII thật |
| 8 | `EARLY-TEST-01-responsive-results.png` | `1440×900` | Báo cáo HTML Playwright `W9-04` & `W9-05` (`2/2 Passed`) | `0` secret / `0` PII thật |
| 9 | `EARLY-TEST-02-playwright-full-14-regression.png` | `1440×1000` | Báo cáo HTML Playwright Full Active (`13/14 Passed`, `1 Failed` Flow 06, `0 Skipped`) | `0` secret / `0` PII thật |

---

## 16. Kết Luận & Kế Hoạch Tiếp Tục

- **Kết luận phiên bàn giao lần 1:** Toàn bộ phần nền tảng độc lập với Foundation của Trần Trọng Tân trong Tuần 9 (`17` tệp hợp lệ, `76` unit tests mới, `1,065/1,065` Backend regression, `922/922` Frontend Vitest, `2/2` active Playwright W9, `6/6` Mobile `375×812` `0px` overflow) đã được xác minh, đóng gói an toàn và đưa lên nhánh cá nhân `feature/tan-week9-shift-guestprofile-smartlock` dưới trạng thái **`PARTIAL — PREPARATION COMPLETED, WAITING FOR FOUNDATION`**.
- **Kế hoạch tiếp tục:** Giữ nguyên nhánh `feature/tan-week9-shift-guestprofile-smartlock` (không tạo nhánh trùng), thống nhất 6 quyết định kỹ thuật ở Mục 12 với nhóm trưởng An, và ngay sau khi Bước 0 (Foundation) merge vào `origin/develop` sẽ đồng bộ vào chính nhánh này để hoàn thiện toàn bộ CQRS/API/DB, tích hợp UI/i18n, chạy đủ `17` kịch bản Playwright và thực hiện commit/push nghiệm thu lần 2.
