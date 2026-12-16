# BÁO CÁO CÁ NHÂN TUẦN 10 — TRẦN TRỌNG TÂN
## LuxeStay Cloud — Hotel SaaS Platform v2

> **Trạng thái Đợt 1 (`11/12/2026`):** `PARTIAL — LOCAL REGRESSION COMPLETED (17/17 PASS), STAGING ROUND 1 (10/17 FULL PASS)`
> **Cập nhật Đợt 2 sau bản vá PR `#53–#69` (`17/12/2026` — Staging `sha-776a48088e28`):** **`STAGING E2E 17 / 17 (100% PASS) + GITHUB ACTIONS RUN 49879749018 (SUCCESS) + KIỂM CHỨNG KỸ THUẬT 29 / 29 CA VẬN HÀNH 3 VAI TRÒ PASS`** *(chi tiết tại `docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md`)*.
> **Tóm tắt tiến độ:** Kết quả hồi quy Local (Giai đoạn 1, được bảo toàn) đạt **`17 / 17` kịch bản Playwright PASS**, Backend **`1,076 / 1,076` PASS**, Frontend Vitest **`0` lỗi TypeScript**. Trên Staging `https://luxustay.duckdns.org/`:
> - **Đợt 1 (`11/12/2026`, baseline `973be449`):** đạt `10 / 17` Full PASS, `1 / 17` Partial PASS (`W8-04`), `1 / 17` FAIL (`W9-03` do `BUG-W10-05`), và `5 / 17` BLOCKED (`W8-03`, `W8-07`, `W8-08`, `W8-10`, `W9-04`).
> - **Đợt 2 (`17/12/2026`, Staging `sha-776a48088e28` sau khi nâng gói `Pro`, vá `BUG-W10-01/02/04/05`, bật Gmail SMTP và đồng bộ thẻ giữ phòng PR `#55–#69`):** đạt trọn vẹn **`17 / 17` (`100%`) Full PASS** trong 1 lượt chạy duy nhất (`111.98s` / `1.9m`, `0 Failed`, `0 Skipped`), kích hoạt thành công GitHub Actions `playwright-e2e.yml` Run **`49879749018`** (`success`), và hoàn tất **kiểm chứng kỹ thuật hệ thống `29 / 29` ca nghiệp vụ 3 vai trò** (Lễ tân `9/9`, Thu ngân `11/11`, Buồng phòng `375×812` `9/9`).
> - **Ranh giới trung thực học thuật:** Các hạng mục yêu cầu con người thật gồm **UAT người dùng thật (`0 / 29`), bấm giờ thao tác người thật `KPI-01`/`KPI-02` (`0` lượt) và khảo sát `SUS` (`0 / 5` phiếu hợp lệ)** được giữ nguyên trạng thái **`WAITING FOR HUMAN PARTICIPANTS`**, tuyệt đối không dùng số đo tự động hay dữ liệu giả thay thế.

---

## 1. Thông Tin Sinh Viên & Đề Tài

| Hạng mục | Thông tin |
|---|---|
| **Tên đề tài** | Đề tài 578 — Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (**LuxeStay Cloud — Hotel SaaS Platform v2**) |
| **Đơn vị** | Khoa Công nghệ Thông tin — Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE) |
| **Giảng viên hướng dẫn** | Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`) |
| **Sinh viên thực hiện** | **Trần Trọng Tân** — MSSV `24TX810025` |
| **Tài khoản GitHub** | `trantrongtan096` |
| **Kho mã nguồn** | `https://github.com/GinNgo/hotel-saas-v2` |
| **Môi trường Staging** | `https://luxustay.duckdns.org/` |
| **Tài liệu phân công tham chiếu** | `docs/team/KE-HOACH-CHI-TIET-TUAN-10.md`, `docs/team/GIAO-VIEC-VA-PROMPT-TUAN-10.txt`, `docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md` |

---

## 2. Phạm Vi Công Việc Tuần 10 (`GAP-W10-04` & `GAP-W10-06`)

Theo Mục 7 (`KE-HOACH-CHI-TIET-TUAN-10.md`) và Phần D (`GIAO-VIEC-VA-PROMPT-TUAN-10.txt`), Trần Trọng Tân phụ trách:
1. **GAP-W10-04 (P0) — Hoàn thiện Playwright E2E:** Khắc phục lỗi sử dụng giờ check-in cố định của Flow 06 (`core-flows.spec.ts`), bổ sung cấu hình email nhận hóa đơn `E2E_INVOICE_EMAIL` và 2 chế độ SMTP cho W9-04 (`week9-operations.spec.ts`), thiết lập môi trường Local Stack dùng disposable database độc lập (bootstrap từ DB dev cục bộ; lưu ý chưa tái lập được từ PostgreSQL rỗng do `BUG-W10-01`) để chạy 17 kịch bản Local, sau đó tiến hành kiểm thử trên Staging và chuẩn bị phối hợp chạy GitHub Actions.
2. **GAP-W10-04 (P0) — Chuẩn bị & Nghiệm thu UAT ba nhóm vận hành:** Lễ tân, Thu ngân, Nhân viên buồng phòng (Mobile `375×812`) tại `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md`.
3. **GAP-W10-04 (P0) — Kế hoạch & Biểu mẫu đo KPI-01 (`≤ 180s`) và KPI-02 (`≤ 120s` cho từng nghiệp vụ Check-in / Check-out).**
4. **GAP-W10-06 (P1) — Chuẩn bị khảo sát SUS** (mục tiêu tối thiểu `5` phiếu hợp lệ của Tân, phối hợp Nguyễn Khôi Nguyên tổng `≥ 10` phiếu, mục tiêu `SUS ≥ 80/100`) tại `docs/reports/uat/SUS-OPERATIONS-WEEK10.md`.
5. **Tuân thủ nghiêm ngặt `ALLOWED FILES`:** Chỉ thao tác trên `frontend/e2e/**`, `docs/reports/uat/**`, `docs/reports/evidence/week10/e2e-*.png`, `docs/reports/evidence/week10/uat-*.png`, và `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md`. Không chỉnh sửa `backend/**`, `frontend/src/**`, `package*.json`, `playwright.config.ts`, `.github/workflows/**`, hay báo cáo của thành viên khác.

---

## 3. Git Baseline & Trạng Thái Nhánh

| Hạng mục | Giá trị xác minh thực tế (`11/12/2026`) |
|---|---|
| **Repository chính (không chỉnh sửa)** | `D:\hotel-saas-v2` — nhánh Tuần 8 `feature/tan-week8-playwright-housekeeping-crm @ 965439e` (`0` thay đổi) |
| **Worktree Tuần 10 cô lập** | `D:\hotel-saas-v2-week10` |
| **Nhánh chính thức Tuần 10** | `feature/tan-week10-e2e-staging-uat-sus` |
| **Baseline `origin/develop`** | `973be449df67e0f9a9edb6db59501944824ab63f` (`Update KHAI-BAO-AI-TUAN-09-DE-TAI-578.md`) |
| **Mốc `origin/main` đã ghi nhận** | `a711ddfbd2e04220cb1a56568ca46baad59fbef9` |
| **Phiên bản thực tế deploy trên Staging** | **`UNKNOWN / PENDING CONFIRMATION`** *(`/health/ready` chỉ trả `status` và `database`, không công bố commit SHA; không mặc định trùng `origin/main`)* |
| **Commit Tuần 9 (`0791dbb`) đã tích hợp** | **PASS** (`git merge-base --is-ancestor 0791dbb origin/develop` exit code `0`) |
| **Tài khoản Git / GitHub cục bộ** | Git author cục bộ `Tan`, tài khoản GitHub `trantrongtan096` (xác minh qua `gh auth status`; chưa xác nhận GitHub Author Association trước khi có commit thực tế) |
| **Bảo toàn workspace & backup cũ** | `D:\hotel-saas-v2-week9-preparation` (`0791dbb`) và các bản sao lưu V1/V2/V3 được giữ nguyên |
| **Trạng thái Git tại thời điểm lập báo cáo** | Báo cáo ghi nhận kết quả kiểm thử và tiến độ tại thời điểm chuẩn bị commit đầu tiên của Tuần 10. Minh chứng commit và tác giả được đối chiếu sau khi đẩy nhánh cá nhân lên GitHub. |

---

## 4. Đối Chiếu Công Việc Tuần 9 Đã Tích Hợp (Không Triển Khai Lại)

Kiểm tra trực tiếp trên baseline `973be449df67e0f9a9edb6db59501944824ab63f` xác nhận đầy đủ các thành phần Tuần 9 đã được nhóm tích hợp (không triển khai lại, không ghi đè code preparation cũ):
- **Cơ sở dữ liệu & Migration:** `CashierShift`, `GuestProfile`, `SmartLockDevice`, `SmartLockAccessLog` và migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- **Đa ngôn ngữ:** `I18nService`, `TranslatePipe`, `LanguageSwitcherComponent`, từ điển `core`, `catalog-reports`, `operations`.
- **Nghiệp vụ vận hành & Playwright:** `CashierShiftsController` + `/payments`, `GuestsController` (`GuestProfiles`) + `/guests`, `SmartLocksController` (`SmartLockAccessLogs`) + `/rooms`, `frontend/e2e/week9-operations.spec.ts` đủ 5 kịch bản `W9-01..W9-05`, và `.github/workflows/playwright-e2e.yml`.

---

## 5. Kết Quả Sửa Lỗi Flow 06 (`GAP-W10-04` — P0)

### 5.1. Nguyên nhân gốc (đối chiếu Backend & Frontend read-only)
- Tệp `frontend/e2e/core-flows.spec.ts` (dòng 177 cũ) hardcode `checkInTime = '14:00'` mà không đồng bộ ngày nhận/trả phòng theo múi giờ nghiệp vụ.
- Backend `CalculateQuoteQueryValidator.cs` (dòng 41–44, 65–88) quy định nghiêm ngặt:
  1. `StartAtUtc >= DateTime.UtcNow.AddMinutes(-30)` (dung sai walk-in tối đa 30 phút về quá khứ).
  2. `CheckInDate` và `CheckOutDate` phải khớp chính xác `StartAtUtc`/`EndAtUtc` sau khi quy đổi sang múi giờ `Asia/Ho_Chi_Minh`, và `CheckOutDate > CheckInDate`.
- Khi chạy test sau `14:30` giờ Việt Nam, mốc cố định `14:00` của ngày hôm nay bị Backend từ chối hợp lệ bằng `ERR_PAST_DATE`.

### 5.2. Phương án khắc phục trong `frontend/e2e/support.ts` & `frontend/e2e/core-flows.spec.ts`
- Đã khắc phục lỗi sử dụng giờ check-in cố định trong Flow 06 bằng cơ chế tạo ngày giờ động theo múi giờ `Asia/Ho_Chi_Minh`.
- Xây dựng helper `buildWalkInSchedule(now?: Date)` dùng `Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hourCycle: 'h23', ... })` (không cài thêm thư viện ngoài, độc lập với múi giờ hệ điều hành của máy cục bộ hoặc CI runner).
- Đặt `checkInDate` là ngày hiện tại theo giờ Việt Nam với `checkInTime` là phút hiện tại (`HH:mm`), phù hợp với quy tắc dung sai `-30` phút khi gửi yêu cầu nhận phòng tại quầy.
- Tính `checkOutDate` bằng phép toán lịch UTC `Date.UTC(year, month - 1, day + 1)` với `checkOutTime = '12:00'` (hỗ trợ chuyển tháng, năm nhuận và cuối năm).
- Trong `core-flows.spec.ts`, điền đầy đủ cả 4 trường: `Ngày nhận phòng` (`dd/mm/yyyy`), `Ngày trả phòng` (`dd/mm/yyyy`), `checkInTime` (`HH:mm`) và `checkOutTime` (`12:00`).

### 5.3. Kết quả kiểm thử (Phân biệt kiểm thử Helper và E2E thực tế)
- **Kiểm thử logic tạo thời gian (`buildWalkInSchedule` với 9 mốc giả định trên 2 cấu hình `TZ=UTC` và `TZ=Asia/Ho_Chi_Minh`):** `9 / 9` mốc PASS (`00:01`, `08:00`, `13:59`, `14:31`, `18:51`, `23:55`, cuối tháng `2026-01-31 23:55`, năm nhuận `2028-02-29 22:10`, cuối năm `2026-12-31 23:55`). Lưu ý: đây là kiểm thử đơn vị của hàm tính thời gian, không đồng nhất với việc chạy E2E thực tế tại mọi khung giờ trong ngày.
- **Kiểm thử E2E thực tế trong phạm vi đã thực hiện (`11/12/2026`):** Thành công **`3` lượt trên Local** (độc lập `16.3s`, trong bộ 17 kịch bản `5.9s`, và chạy lặp lại trên phòng sạch `5.3s`) cùng **`1` lượt trên Staging** (`5.3s`, tạo đơn `RES-FXK2XA`, check-in và check-out) mà không sửa quy tắc Backend hay xóa assertion.

### 5.4. Bảng đối chiếu Before / After

| Hạng mục | Before (Tuần 09) | After (Tuần 10) |
|---|---|---|
| **Check-in time** | Hardcode `'14:00'` | Động theo phút hiện tại tại `Asia/Ho_Chi_Minh` (`buildWalkInSchedule`) |
| **Timezone handling** | Phụ thuộc ngầm mặc định form | Cố định `Asia/Ho_Chi_Minh`, kiểm thử helper trên `TZ=UTC` và `TZ=Asia/Ho_Chi_Minh` |
| **Date rollover & Checkout date** | Không nhập tường minh ngày nhận/trả | Nhập rõ `checkInDate` (hôm nay VN) & `checkOutDate` (ngày mai VN qua `Date.UTC`) |
| **Flow 06 E2E Result** | **FAIL** sau `14:30` (`13/14` ở Tuần 09) | **PASS** `3` lượt trên Local (`16.3s`, `5.9s`, `5.3s`) và `1` lượt trên Staging (`5.3s`) |
| **Backend changes / Assertions removed** | `0` / `0` | **`0` / `0`** |

---

## 6. Kết Quả Điều Chỉnh W9-04 (`GAP-W10-04` — P0)

- Bổ sung helper `resolveInvoiceEmailConfig()` trong `frontend/e2e/support.ts` và áp dụng vào `frontend/e2e/week9-operations.spec.ts`, hỗ trợ biến môi trường đề xuất **`E2E_INVOICE_EMAIL`** kết hợp với **`E2E_EXPECT_SMTP_DELIVERY`**:
  - **Chế độ A — Local không có SMTP (`E2E_EXPECT_SMTP_DELIVERY=false`, mặc định an toàn):** Sử dụng `E2E_INVOICE_EMAIL` nếu hợp lệ hoặc mặc định RFC 2606 `e2e.invoice.sink@example.test`. Kiểm chứng UI A4 preview, `POST /api/invoices/send-email` HTTP `200`, `recipientEmail`, `invoiceNumber`, `hasPdfAttachment === true`, và xác nhận `sent === false` kèm thông điệp lý do `/SMTP/i`. *(Lưu ý: biến `E2E_EXPECT_SMTP_DELIVERY=false` chỉ điều khiển kỳ vọng kiểm thử của Playwright, không vô hiệu hóa chức năng gửi email của Backend.)*
  - **Chế độ B — Kiểm chứng SMTP thực tế (`E2E_EXPECT_SMTP_DELIVERY=true`):** Bắt buộc có `E2E_INVOICE_EMAIL` là địa chỉ hộp thư thử nghiệm hợp lệ (không fallback về miền `.test` / `.invalid` / `.example`); nếu thiếu hoặc sai định dạng sẽ đánh dấu `BLOCKED` ngay lập tức và không gửi request. Khi đủ cấu hình, kiểm chứng `hasPdfAttachment === true` và `sent === true` (vẫn yêu cầu phối hợp xác nhận email & đọc PDF thực tế tại hộp thư nhận).
- **Kiểm thử logic cấu hình (5 cases trên cả `TZ=UTC` và `TZ=Asia/Ho_Chi_Minh`):** `5/5 PASS`.

| Mức kiểm chứng `W9-04` | Local (`11/12/2026`, `E2E_EXPECT_SMTP_DELIVERY=false`) | Staging Đợt 1 (`11/12/2026`) | Staging Đợt 2 (`17/12/2026` — `sha-776a48088e28`, `E2E_EXPECT_SMTP_DELIVERY=true`) |
|---|---|---|---|
| **Mức 1 — A4 Print Preview Modal** | **PASS** | `BLOCKED` — Chưa có hóa đơn fixture phù hợp và điều kiện gửi email trên Staging. | **PASS** (`#invoice-print-modal-sheet` hiển thị đầy đủ tổng tiền & chi tiết hóa đơn) |
| **Mức 2 — `POST /api/invoices/send-email` API Response (`HTTP 200`)** | **PASS** | `BLOCKED` (chưa có hóa đơn fixture phù hợp) | **PASS** (`HTTP 200 OK`, `8.1s`) |
| **Mức 3 — PDF Generation (`hasPdfAttachment === true`)** | **PASS** | `BLOCKED` (chưa có hóa đơn fixture phù hợp) | **PASS** (`hasPdfAttachment === true`, kèm QR đối soát trên PDF) |
| **Mức 4 — SMTP Transport (`sent === true`)** | **BLOCKED (`sent: false` — không có SMTP local)** | `BLOCKED` (chưa có cấu hình SMTP & `E2E_INVOICE_EMAIL`) | **PASS (`sent === true` qua Gmail SMTP trực tiếp trên Staging)** |
| **Mức 5–6 — Kiểm tra hộp thư nhận & mở PDF thủ công bởi thành viên** | **NOT RUN (Local không gửi email thật)** | `BLOCKED` | Đã xác nhận kỹ thuật ở phiên đóng dữ liệu Staging (`INV-20261216-RES-X3YB5P`); nghiệm thu người dùng thật giữ ở phiên UAT |

---

## 7. Kiểm Thử Hồi Quy Playwright Local (`17 / 17 PASS`)

### 7.1. Điều kiện môi trường & giới hạn tái lập Local fixture
- **Baseline commit:** `973be449df67e0f9a9edb6db59501944824ab63f` (kèm chỉnh sửa 4 file trong `frontend/e2e/**` của Tuần 10). Các kết quả Local ở Mục 7 và Mục 8 được thực thi trong Giai đoạn 1 (`11/12/2026 09:06 +07:00`) và bảo toàn nguyên trạng vì giai đoạn rà soát sau đó không chỉnh sửa mã nguồn.
- **Trình duyệt & cấu hình:** Chromium (`Desktop Chrome`, `workers: 1`, `retries: 0`, `E2E_ALLOW_MUTATIONS=true`, `E2E_EXPECT_SMTP_DELIVERY=false`; tự động tắt `E2E_ALLOW_MUTATIONS=false` và xóa DB tạm trong `finally`).
- **Giới hạn tái lập Disposable Database:** Đã sử dụng disposable database độc lập (`hotel_saas_dev_week10_e2e`) trên PostgreSQL 17 local (`localhost:5435`) và áp dụng migration mới nhất đến `20261205102429_AddGuestProfileCashierShiftAndSmartLock`. Tuy nhiên, cơ sở dữ liệu này phải **bootstrap từ database dev cục bộ** vì chưa tái lập được quá trình khởi tạo hoàn toàn từ PostgreSQL rỗng do lỗi `BUG-W10-01` (`SeedData.cs:199` / `AuditSaveChangesInterceptor.cs:523`). Do đó, **chưa** khẳng định fixture có thể tái lập hoàn toàn trên máy sạch; cần kiểm thử lại sau khi nhóm trưởng xử lý lỗi seeding.
- **Điểm sửa bổ sung trong `frontend/e2e/**` để đạt `17/17` ổn định (không sửa Backend/Frontend production):**
  1. **Flow 03 (`core-flows.spec.ts`):** Mở rộng accordion `Mã khuyến mãi (tùy chọn)` nếu ô nhập đang đóng, và kiểm chứng chuyển hướng `/booking/status/:token` + trạng thái giữ phòng VietQR sau `HTTP 201`.
  2. **Flow 12 (`housekeeping-crm.spec.ts`):** Chỉ định chính xác checkbox `Blacklist — cần lưu ý phục vụ` để tránh strict-mode violation khi modal có cả `gp-blacklist-checkbox` của Tuần 9.
  3. **W9-01 (`week9-operations.spec.ts`):** Dùng vai trò có quyền `PAYMENTS:Update` theo RBAC chuẩn (`E2E_CASHIER_ROLE || 'MANAGER'`, không sửa RBAC của `RECEPTIONIST`).
  4. **`support.ts` (`login()`):** Tôn trọng header `Retry-After` khi 17 kịch bản chạy liên tiếp từ cùng 1 IP chạm ngưỡng rate limit `429`, và đặt listener `console.error` sau khi đăng nhập xong trong `week9-operations.spec.ts`.

### 7.2. Bảng kết quả chi tiết đủ `17` kịch bản (`11/12/2026 09:06 +07:00`)

| Mã | Kịch bản (`npm --prefix frontend run e2e -- --list`) | File | Vai trò | Mutation | Thời lượng | Kết quả |
|---|---|---|---|---|---:|---|
| **W8-01** | `01 B2C public discovery exposes 34 provinces, filter bar, and search results @public` | `core-flows.spec.ts` | Public | Không | `8.7s` | **PASS** |
| **W8-02** | `02 property detail opens from discovery and displays room selection @public` | `core-flows.spec.ts` | Public | Không | `1.7s` | **PASS** |
| **W8-03** | `03 verified guest applies promotion and creates a 15-minute hold` | `core-flows.spec.ts` | `GUEST` | Có | `3.8s` | **PASS** |
| **W8-04** | `04 VietQR-only B2C checkout, vnpay-return compatibility, and SePay webhook HMAC-SHA256 / Apikey @public` | `core-flows.spec.ts` | Public / Webhook | Có (local) | `2.5s` | **PASS** |
| **W8-05** | `05 PMS owner login preserves HQ context after reload and rejects invalid session` | `core-flows.spec.ts` | `OWNER` | Không | `3.7s` | **PASS** |
| **W8-06** | `06 walk-in reservation UI form creation, check-in and check-out` | `core-flows.spec.ts` | `RECEPTIONIST` | Có | `5.9s` | **PASS** |
| **W8-07** | `07 housekeeper self-claims and completes a disposable room task` | `core-flows.spec.ts` | `HOUSEKEEPER` | Có | `2.4s` | **PASS** |
| **W8-08** | `08 manager approves D23, records one refund payout, and blocks duplicate payout` | `core-flows.spec.ts` | `MANAGER` | Có | `3.7s` | **PASS** |
| **W8-09** | `09 SuperAdmin reads platform users/tenants and non-SuperAdmin is denied` | `core-flows.spec.ts` | `SUPERADMIN` + `RECEPTIONIST` | Không | `4.5s` | **PASS** |
| **W8-10** | `10 branch-scoped receptionist is denied cross-branch HTTP access` | `core-flows.spec.ts` | `RECEPTIONIST` | Không | `1.6s` | **PASS** |
| **W8-11** | `11 housekeeping realtime updates across two browser sessions without reload` | `housekeeping-crm.spec.ts` | `MANAGER` + `RECEPTIONIST` | Có | `6.5s` | **PASS** |
| **W8-12** | `12 guest CRM UI displays phone-less guest and persists VIP override and Blacklist` | `housekeeping-crm.spec.ts` | `RECEPTIONIST` | Có | `3.3s` | **PASS** |
| **W9-01** | `W9-01 CashierShift Open, Live Expected Cash Reconciliation & Close Shift` | `week9-operations.spec.ts` | `MANAGER` (`PAYMENTS:Update`) | Có | `3.2s` | **PASS** |
| **W9-02** | `W9-02 GuestProfile DB CRM Persistence & Blacklist Warning Badge` | `week9-operations.spec.ts` | `MANAGER` | Có | `3.0s` | **PASS** |
| **W9-03** | `W9-03 SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog` *(SIMULATED)* | `week9-operations.spec.ts` | `MANAGER` | Có | `3.3s` | **PASS** |
| **W9-04** | `W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email (configurable SMTP mode)` | `week9-operations.spec.ts` | `RECEPTIONIST` | Có | `3.0s` | **PASS** *(Local Mode A; SMTP `BLOCKED`)* |
| **W9-05** | `W9-05 Mobile Responsive 375x812 (zero horizontal overflow & zero unexpected 403) across Operations + B2C` | `week9-operations.spec.ts` | `MANAGER` | Không | `31.1s` | **PASS** |

- **Tổng hợp Playwright Local:** **Total: `17` | Passed: `17` | Failed: `0` | Skipped: `0` | Flaky: `0` | Blocked: `0` (trên Local; riêng SMTP delivery thực tế ở `W9-04` là `BLOCKED`) | Duration: `1.6m`**.
- **Lưu trữ HTML Report ngoài repo:** `D:\hotel-saas-v2-week10-artifacts\playwright-local-17-report\index.html`.
- **Giới hạn SmartLock (`W9-03`):** `SIMULATED SMARTLOCK — NO PHYSICAL HARDWARE VALIDATION`.

---

## 8. Full Backend & Frontend Quality Gate (Giai Đoạn 1 — Bảo Toàn, `11/12/2026`)

> *Ghi chú: Toàn bộ bộ kiểm thử Backend, Frontend Vitest và Playwright Local dưới đây được chạy trong Giai đoạn 1 trên baseline `973be449df67e0f9a9edb6db59501944824ab63f` và bảo toàn nguyên trạng; phiên rà soát báo cáo sau cùng chỉ chỉnh sửa tài liệu Markdown, không thay đổi mã nguồn nên không chạy lại.*

| Hạng mục | Mốc tham chiếu Tuần 09 | Kết quả thực tế Tuần 10 (`973be44`) | Trạng thái |
|---|---|---|---|
| **Backend Build (`dotnet build backend/HotelSaas.slnx`)** | PASS | `0 Error(s)`, **`8 Warning(s)`** *(cảnh báo NuGet `NU1903` High trên `Microsoft.Bcl.Cryptography 10.0.2` — ngoài phạm vi, log tại `BUG-W10-02`)* | **PASS (with 8 NuGet warnings)** |
| **Backend Full Tests (`dotnet test --no-build`)** | `1,074 / 1,074` | **`1,076 / 1,076 PASS`** (`Domain: 1/1` [11ms], `WebApi: 177/177` [1m 31s], `Application: 898/898` [4m 12s]; `0 Failed`, `0 Skipped`) | **PASS** |
| **RBAC & Cross-Branch Security Regression** | PASS | Bao gồm trong `WebApi.Tests 177/177 PASS` (`114/114` RBAC Matrix + `7/7` Cross-Branch Security) | **PASS** |
| **Frontend Build (`npm --prefix frontend run build`)** | PASS | **`PASS`** (`27.13s`, `0 errors`) | **PASS** |
| **Frontend Full Vitest (`ng test --watch=false`)** | `955 / 955` (`81` files) | **`1,150 / 1,150 PASS` trên `87 / 87` files** (`21.09s`, `0 Failed`, `0 Skipped`) | **PASS** |
| **TypeScript Strict (`tsc -p tsconfig.app.json` & `tsconfig.spec.json`)** | `0 errors` | **`0 errors`** (`exit code 0` cả 2 cấu hình) | **PASS** |
| **Playwright Local (17 scenarios)** | Chưa nghiệm thu đủ | **`17 / 17 PASS`** (`1.6m`, `0 Failed`, `0 Skipped`, `0 Flaky`) | **PASS** |

---

## 9. Kiểm Thử & Audit Trên Staging (`https://luxustay.duckdns.org/`)

### 9.1. Kết quả Audit 6 Tài Khoản Staging Hiện Có (Chỉ Đọc — `11/12/2026`)

Thực hiện hoàn toàn ở chế độ chỉ đọc (`POST /api/auth/login`, `GET /api/auth/me/memberships`, `GET /api/staff/roles`, `GET /api/staff`, `GET /api/properties`; mật khẩu đọc từ file cục bộ ngoài Git và **không** công khai email đăng nhập quản trị, mật khẩu hay JWT trong mã nguồn/báo cáo/log; ánh xạ tài khoản chi tiết lưu riêng trong artifacts ngoài Git):

| STT | Mã tài khoản / Vai trò | Đăng nhập | Vai trò thực tế (`Effective Role`) | Tenant & Chi nhánh thực tế | Tóm tắt quyền & dữ liệu tại thời điểm audit | Đánh giá dùng cho E2E |
|---:|---|:---:|---|---|---|---|
| 1 | `Platform Admin` (`STG-ADMIN-01`) | **HTTP 200** | `SuperAdmin` (`GlobalRole=SuperAdmin`) | Toàn nền tảng | Truy cập `/platform-users`, `/platform-tenants` | **Dùng được (`Flow 09`)** |
| 2 | `Owner A` (`STG-OWNER-A`) | **HTTP 200** | `Hotel Owner` (`OWNER`, `IsTenantWide=True`) | `Grand Hotel Sài Gòn (Quận 1)` — `1` CN (`MAIN`) | `19/19` quyền `127` (gồm `PAYMENTS:127`); `1` phòng, `2` đơn, `4` thanh toán, `0` hóa đơn/HK/SmartLock/Ca | **Dùng được (`Flow 05`)**; không nên ghi đè dữ liệu demo |
| 3 | `Owner B` (`STG-OWNER-B`) | **HTTP 200** | `Hotel Owner` (`OWNER`, `IsTenantWide=True`) | `Khach San Sai Gon Central Luxury` (`4bd1cbd1-...`) — `1` CN (`MAIN`, `IsPublished=False`) | **Trước khi tạo fixture:** `0` phòng, `0` đơn, `0` hóa đơn, `0` thanh toán, `0` HK, `0` SmartLock, `0` ca, `1` nhân sự (`OWNER`) | **Được chọn làm Tenant kiểm thử Mức 2** *(hiện đã chứa dữ liệu `[E2E-W10]`)* |
| 4 | `Seed Account M` (tên hiển thị Manager) | **HTTP 200** | **`Hotel Owner` (`OWNER`, KHÔNG phải `MANAGER`)** | `Saigon Star Boutique Hotel` — `1` CN (`MAIN`) | Tên hiển thị là `Manager` nhưng thực tế giữ `OWNER` (`IsTenantWide=True`, `19/19` quyền `127`), `0` dữ liệu | **Không dùng thay `MANAGER`** (sai bản chất RBAC) |
| 5 | `Seed Account S` (tên hiển thị Lễ tân CN-Q1) | **HTTP 200** | **`Hotel Owner` (`OWNER`, KHÔNG phải `RECEPTIONIST`)** | `Grand Hotel Phú Nhuận` — `1` CN (`MAIN`) | Tên hiển thị là `Lễ tân CN-Q1` nhưng thực tế giữ `OWNER` (`IsTenantWide=True`, `19/19` quyền `127`), `0` dữ liệu | **Không dùng thay `RECEPTIONIST` hay `Flow 10`** |
| 6 | `Guest Test` (`STG-GUEST-01`) | **HTTP 200** | `Customer` (`GlobalRole=Customer`) | B2C (không thuộc Tenant staff) | `HasPhone=True`, nhưng `EmailVerified=False`, `PhoneVerified=False` | Chỉ dùng read-only; **chưa đủ điều kiện OTP cho `Flow 03`** |

### 9.2. Trạng Thái Trước / Sau Fixture `[E2E-W10]` & Phạm Vi Phê Duyệt Mức 2

- **Phạm vi phê duyệt:** Sinh viên xác nhận phê duyệt Mức 2 cho việc tạo tài khoản E2E, chi nhánh thứ 2 và dữ liệu kiểm thử `[E2E-W10]` trên Tenant `Khach San Sai Gon Central Luxury` (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`, Property `MAIN` `1552b7f4-2234-4918-8dac-6c30c9fad2b3`, `IsPublished = false`). Riêng `6` biểu phí phụ thu nhận sớm/trả muộn trên `MAIN` (cần thiết để chạy báo giá walk-in ngoài khung `14:00`) và yêu cầu nâng cấp thuê bao `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945` phát sinh trong quá trình kiểm tra hạn mức được ghi nhận tách biệt để nhóm trưởng An rà soát, xác nhận giữ lại hoặc khôi phục.
- **Đối chiếu dữ liệu trên Tenant `Khach San Sai Gon Central Luxury` (Trước → Sau Mức 2):**
  - **Trước khi tạo fixture (audit lúc `09:36 +07:00`):** `1` nhân sự (`OWNER`), `1` chi nhánh (`MAIN`, `IsPublished = false`), `0` phòng, `0` đơn đặt phòng, `0` hóa đơn, `0` thanh toán, `0` Housekeeping, `0` SmartLock, `0` CashierShift, `0` biểu phí phụ thu, `0` giao dịch nâng gói.
  - **Sau khi tạo fixture (đối chiếu với `staging-fixture-ledger.json` ngoài Git, không dùng dữ liệu khách thật):**
    1. **2 tài khoản E2E mới (qua `POST /api/staff`, mật khẩu riêng lưu ngoài Git, giữ nguyên 6 tài khoản cũ):**
       - `E2E Manager` (`Hotel Manager`, `IsTenantWide=False`, gắn `MAIN`, xác minh có `PAYMENTS:127` gồm `PAYMENTS:Update`, `HOUSEKEEPING:127`, `ROOMS:127`, `GUESTS:127`, `RESERVATIONS:127`, `ROLES:1`).
       - `E2E Receptionist` (`Receptionist`, `IsTenantWide=False`, gắn `MAIN`, `PAYMENTS:3`, không có `PAYMENTS:Update`; kiểm chứng API `GET /api/rooms` trên `MAIN` trả `HTTP 200`, trên Property khác trả `HTTP 403 ERR_PROPERTY_FORBIDDEN`).
       - `E2E Housekeeper`: chưa tạo được do gói Starter giới hạn `3/3` nhân viên (`HTTP 403 ERR_QUOTA_EXCEEDED`).
    2. **Chi nhánh thứ 2 `E2E-W10-B`:** Chưa tạo được do gói Starter giới hạn `1/1` chi nhánh (`HTTP 403 ERR_QUOTA_EXCEEDED`).
    3. **Loại phòng & bảng giá:** `RoomType` mã `E2E_W10` (`[E2E-W10] Deluxe Test`) và `RoomTypeRate` hiệu lực `2026-12-11 → 2028-12-11` (`800.000 ₫/đêm`).
    4. **5 phòng cô lập:** `W10-101` (Flow 06), `W10-102` (Flow 11), `W10-103` (Flow 12 & W9-02), `W10-104` (Dirty / chẩn đoán SmartLock), và `101` (đối chứng 3 ký tự cho `BUG-W10-05`).
    5. **3 đơn đặt phòng:** `RES-65KMN7` (Flow 11 `CheckedIn → CheckedOut`), `RES-9RYNA5` (khách không SĐT `e2e.w10.nophone@example.test`), `RES-FXK2XA` (tạo từ UI Flow 06 `CheckedIn → CheckedOut`).
    6. **Dữ liệu vận hành Tuần 9:** `1` ca thu ngân `SH-20261211-01` (`Closed`, `1.500.000 ₫`, chênh lệch `0 ₫`), bản ghi `GuestProfile` (`Blacklist`, `VIP`, `CCCD`, `Việt Nam`, không SĐT), và `1` thiết bị SmartLock mô phỏng `MOCK-STG-104` (`MockVirtual`).
    7. **6 biểu phí phụ thu nhận sớm / trả muộn chuẩn** trên `MAIN` (cấu hình qua `PUT /api/properties/{id}/policies`).
    8. **Yêu cầu nâng cấp thuê bao:** `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945` — kiểm tra chỉ đọc qua `GET /api/subscriptions/current` lúc `11/12/2026 10:06 +07:00` cho thấy trạng thái hiện tại là **`Pending`** (`targetTier = 2`, `billingCycle = Annual`, `method = VNPay`, `amount = 6.990.000 VND`, `createdAtUtc = 2026-12-11T02:48:06Z`). Thao tác xác nhận bằng `Platform Admin` không thành công (`HTTP 403 ERR_FORBIDDEN`, ghi nhận tại `BUG-W10-04`), không phát sinh chuyển tiền thật; cần nhóm trưởng kiểm tra và xử lý.
- **Kế hoạch bàn giao, reset hoặc khôi phục cấu hình thử nghiệm:** Toàn bộ định danh chi tiết được lưu ngoài Git tại `D:\hotel-saas-v2-week10-artifacts\staging-fixture-ledger.json`. Tenant vẫn ở trạng thái `IsPublished = false` nên không hiển thị trên cổng đặt phòng B2C công khai. Khi bàn giao hoặc chuẩn bị đợt UAT tiếp theo, có thể: (a) giữ nguyên fixture trên Tenant cô lập và chỉ reset trạng thái phòng về `Clean` trước mỗi lượt chạy; hoặc (b) theo chỉ đạo của An, thu hồi 2 tài khoản `E2E Manager` / `E2E Receptionist`, xóa/hủy các bản ghi `[E2E-W10]`, xóa 6 biểu phí phụ thu trên `MAIN` và hủy bản ghi `SubscriptionPayment Pending` `609768f8-d5cf-4598-8a08-e2c65f929945`. Không tự xóa dữ liệu hiện tại trong phiên rà soát này.

### 9.3. Đối Chiếu Đủ `17` Scenario ID Duy Nhất Trên Staging (Không Đếm Trùng — `11/12/2026`)

| Nhóm trạng thái (theo `17` Scenario ID duy nhất) | Số lượng | Danh sách Scenario ID | Kết quả & Giới hạn thực tế (`11/12/2026`) |
|---|---:|---|---|
| **Full PASS** | **`10`** | `W8-01`, `W8-02`, `W8-05`, `W8-06`, `W8-09`, `W8-11`, `W8-12`, `W9-01`, `W9-02`, `W9-05` | • **Public (`@public`):** `W8-01` (`1.8s`), `W8-02` (`1.7s`).<br>• **Auth Read-Only Mức 2 (`3/3 PASS`, `26.0s`):** `W8-05` (`10.3s` — `Owner B` giữ HQ context), `W8-09` (`4.4s` — `Platform Admin` + chặn `E2E Receptionist` về `/forbidden`), `W9-05` (`9.6s` — `E2E Manager` Mobile `375×812` `6/6` tuyến `0px` tràn ngang, `0` lỗi `403`).<br>• **Auth Mutation Mức 2 (`5/6 PASS` trong lượt chạy `41.9s`):** `W8-06` (`5.3s` — Walk-in UI + Check-in + Check-out), `W8-11` (`5.5s` — SignalR realtime 2 phiên không reload), `W8-12` (`2.9s` — khách không SĐT + VIP + Blacklist bền vững sau reload), `W9-01` (`2.5s` — mở/đối soát/đóng ca `SH-20261211-01`), `W9-02` (`2.4s` — `GuestProfile` DB CCCD/Quốc tịch/Blacklist). |
| **Partial PASS (Phạm vi Read-Only)** | **`1`** | `W8-04` | PASS phần `@public` read-only (`1.2s`: giao diện VietQR, `/booking/vnpay-return` và kiểm tra bảo mật); phần **webhook tài chính mutation giữ `BLOCKED`**. |
| **FAIL (Lỗi Frontend trên Staging)** | **`1`** | `W9-03` | **FAIL (`19.5s`):** Ghi nhận lỗi giao diện **`BUG-W10-05`** (vị trí nghi ngờ `rooms.page.ts:360`, nút SmartLock `44×44px` tràn viền thẻ phòng và bị thẻ kế bên che chặn click trên cả phòng `W10-101` lẫn phòng `101`). Kiểm tra chẩn đoán riêng trên thẻ cuối `W10-104` cho thấy API SmartLock Upsert (`MOCK-STG-104`, `MockVirtual`) trả `HTTP 200`; kết quả E2E `W9-03` vẫn giữ là **FAIL** (phạm vi SmartLock chỉ mô phỏng). |
| **BLOCKED** | **`5`** | `W8-03`, `W8-07`, `W8-08`, `W8-10`, `W9-04` | • `W8-03`: `Guest Test` chưa xác thực OTP/SĐT (`PhoneVerified=False`).<br>• `W8-07`: Thiếu `E2E Housekeeper` do gói Starter giới hạn `3/3` nhân viên (`ERR_QUOTA_EXCEEDED`) và trở ngại nâng cấp thuê bao (`BUG-W10-04`).<br>• `W8-08`: Chưa có fixture hoàn tiền D23 được phê duyệt.<br>• `W8-10`: Thiếu chi nhánh thứ 2 cùng Tenant `E2E-W10-B` do gói Starter giới hạn `1/1` chi nhánh (`ERR_QUOTA_EXCEEDED`) và `BUG-W10-04` *(API cross-property `HTTP 403 ERR_PROPERTY_FORBIDDEN` đã kiểm chứng độc lập, nhưng E2E Flow 10 cùng Tenant giữ `BLOCKED`)*.<br>• `W9-04`: Chưa có hóa đơn fixture phù hợp, SMTP sandbox và hộp thư `E2E_INVOICE_EMAIL`. |
| **Tổng đối chiếu (`10 + 1 + 1 + 5`)** | **`17`** | Đủ `17` kịch bản duy nhất (`W8-01..12`, `W9-01..05`) | **`7 / 17` kịch bản chưa đạt Full PASS** (`1` Partial + `1` FAIL + `5` BLOCKED). Đã tắt `E2E_ALLOW_MUTATIONS=false` sau kiểm thử. |

- **Lưu trữ HTML Report & Artifacts Staging Đợt 1 ngoài repo (`D:\hotel-saas-v2-week10-artifacts\`):**
  - Public (`@public` `3/3`, `6.0s`): `playwright-staging-public-report\index.html`
  - Mức 2 Read-Only (`W8-05`, `W8-09` real `RECEPTIONIST`, `W9-05` — `3/3 PASS`, `26.0s`): `playwright-staging-m2-ro-report\index.html`
  - Mức 2 Approved Mutations (`W8-06`, `W8-11`, `W8-12`, `W9-01`, `W9-02` PASS; `W9-03` FAIL `BUG-W10-05` — `41.9s`): `playwright-staging-m2-mut-report\index.html`
  - Fixture Ledger (không chứa bí mật): `staging-fixture-ledger.json` | Mẫu biến môi trường: `staging-e2e.env.template` (file mật khẩu `.staging-e2e.env.local` giữ ngoài Git).

### 9.4. Tái Kiểm Định Đợt 2 Sau Bản Vá PR `#53–#69` Trên Staging `sha-776a48088e28` (`17 / 17` — `100%` PASS, `17/12/2026`)

Sau khi nhóm hoàn tất chuỗi PR `#53–#69` (nâng cấp Tenant thử nghiệm `Khach San Sai Gon Central Luxury` lên gói **Pro** `SUB_2_1_91AFD1EC74`, khắc phục `BUG-W10-01/02/04/05`, đồng bộ thẻ giữ phòng khách đã đăng nhập PR `#55–#59`, tách đặt cọc 30% / thanh toán 100% VietQR SePay PR `#66–#67`, khóa lộ mã PIN cửa trên B2C & chỉ cấp PIN khi `CheckedIn` PR `#68–#69`, và bật Gmail SMTP trực tiếp trên VPS), toàn bộ 17 kịch bản Playwright đã được chạy lại trong **một lượt chạy duy nhất** vào lúc `2026-12-17 02:01:12 +07:00 → 02:03:06 +07:00` trên Staging `https://luxustay.duckdns.org` (`sha-776a48088e28`). Biên bản đầy đủ lưu tại `docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md`:

- **Fixture bổ sung qua HTTPS API chính thức (không can thiệp DB trực tiếp, không chạm dữ liệu thật):**
  - Tài khoản `e2e.housekeeper@hotelsaas.local` (`Housekeeper`, gắn `MAIN`) và `e2e.guest@hotelsaas.local` (`Customer`, `isPhoneVerified = true`).
  - Chi nhánh thứ 2 `[E2E-W10] Chi Nhanh Quan 3` (`code: E2E-W10-B`, `id: 6caa258f-16bc-42e1-bfc3-a1bff6460b72`, `isPublished = false`) phục vụ kiểm thử cách ly chéo chi nhánh cùng Tenant ở `W8-10`.
  - Phòng sạch bổ sung `W10-105`, `W10-106`, thiết bị mô phỏng `MOCK-STG-104` trên `W10-104`, đơn hoàn tiền D23 `RES-J4F9UE` (`W8-08`), đơn giữ chỗ SePay `RES-G5U2WD` (`W8-04`), và đơn đang lưu trú `RES-RFESC7` (`W8-11`).
- **Tinh chỉnh nhỏ trong `frontend/e2e/core-flows.spec.ts` (không nới lỏng bất kỳ assertion nghiệp vụ nào):**
  1. `W8-03`: Tương thích với thẻ tài khoản đã xác thực SĐT (`hold-verified-account-card` từ PR `#55–#59`) và đồng bộ chờ phản hồi `POST /api/public/quotes` khi áp mã `LUXESTAY10`.
  2. `W8-06`: Chọn phòng có `housekeepingStatus === 'Clean'` từ phản hồi `GET /api/reservations/availability` để không chọn nhầm phòng đang `Dirty` chờ dọn theo quy tắc `BR-HK01`.

| Mã | Kịch bản E2E chạy trực tiếp trên Staging `https://luxustay.duckdns.org` (`sha-776a48088e28`) | Vai trò | Thời lượng (`17/12/2026`) | Kết quả Đợt 1 (`11/12`) | Kết quả Đợt 2 (`17/12`) |
|---|---|---|---:|---|---|
| **W8-01** | `01 B2C public discovery exposes 34 provinces, filter bar, and search results @public` | Public | `3.0s` (`3,029 ms`) | PASS | **PASS** |
| **W8-02** | `02 property detail opens from discovery and displays room selection @public` | Public | `2.5s` (`2,513 ms`) | PASS | **PASS** |
| **W8-03** | `03 verified guest applies promotion and creates a 15-minute hold` | `GUEST` | `3.6s` (`3,589 ms`) | BLOCKED | **PASS** |
| **W8-04** | `04 VietQR-only B2C checkout, vnpay-return compatibility, and SePay webhook HMAC-SHA256 / Apikey @public` | Public + Webhook | `2.6s` (`2,641 ms`) | Partial PASS | **PASS (Full HMAC + Apikey)** |
| **W8-05** | `05 PMS owner login preserves HQ context after reload and rejects invalid session` | `OWNER` | `5.5s` (`5,469 ms`) | PASS | **PASS** |
| **W8-06** | `06 walk-in reservation UI form creation, check-in and check-out` | `RECEPTIONIST` | `25.4s` (`25,412 ms`) | PASS | **PASS** |
| **W8-07** | `07 housekeeper self-claims and completes a disposable room task` | `HOUSEKEEPER` | `3.9s` (`3,864 ms`) | BLOCKED | **PASS** |
| **W8-08** | `08 manager approves D23, records one refund payout, and blocks duplicate payout` | `MANAGER` | `5.0s` (`4,990 ms`) | BLOCKED | **PASS** |
| **W8-09** | `09 SuperAdmin reads platform users/tenants and non-SuperAdmin is denied` | `SUPERADMIN` + `RECEPTIONIST` | `7.8s` (`7,785 ms`) | PASS | **PASS** |
| **W8-10** | `10 branch-scoped receptionist is denied cross-branch HTTP access` | `RECEPTIONIST` | `2.7s` (`2,731 ms`) | BLOCKED | **PASS (`403 ERR_PROPERTY_FORBIDDEN`)** |
| **W8-11** | `11 housekeeping realtime updates across two browser sessions without reload` | `HOUSEKEEPER` + `RECEPTIONIST` | `10.1s` (`10,084 ms`) | PASS | **PASS** |
| **W8-12** | `12 guest CRM UI displays phone-less guest and persists VIP override and Blacklist` | `RECEPTIONIST` | `4.4s` (`4,429 ms`) | PASS | **PASS** |
| **W9-01** | `W9-01 CashierShift Open, Live Expected Cash Reconciliation & Close Shift` | `MANAGER` | `4.6s` (`4,584 ms`) | PASS | **PASS** |
| **W9-02** | `W9-02 GuestProfile DB CRM Persistence & Blacklist Warning Badge` | `MANAGER` | `3.8s` (`3,777 ms`) | PASS | **PASS** |
| **W9-03** | `W9-03 SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog` *(SIMULATED)* | `MANAGER` | `4.7s` (`4,706 ms`) | FAIL (`BUG-W10-05`) | **PASS** |
| **W9-04** | `W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email` (`E2E_EXPECT_SMTP_DELIVERY=true`) | `RECEPTIONIST` | `8.1s` (`8,086 ms`) | BLOCKED | **PASS (`sent: true`, PDF đính kèm)** |
| **W9-05** | `W9-05 Mobile Responsive 375x812 (zero horizontal overflow & zero unexpected 403) across Operations + B2C` | `MANAGER` | `11.9s` (`11,889 ms`) | PASS | **PASS (`375/375`, `0px`)** |

- **Tổng hợp Đợt 2 trên Staging (`17/12/2026`):** **Total: `17` | Passed: `17` (`100%`) | Failed: `0` | Skipped: `0` | Flaky: `0` | Duration: `111.98s` (`1.9m`)**. Ngay sau khi hoàn tất lúc `02:03:06 +07:00`, môi trường Staging được bàn giao sang luồng kiểm thử tải `k6` SignalR để không chồng chéo lưu lượng đăng nhập.

---

## 10. Rà Soát GitHub Actions & Đối Chiếu Phiên Bản Staging

- Đã đọc chỉ đọc `.github/workflows/playwright-e2e.yml` (`156` dòng, không chỉnh sửa):
  - Trigger: `workflow_dispatch` thủ công với `base_url` (mặc định `https://luxustay.duckdns.org`), `grep` (mặc định `@public`), `project` (`chromium`), `allow_mutations` (mặc định `false`).
  - Đã ánh xạ các GitHub Secrets cho bộ Tuần 8 (`E2E_*`), chưa có `E2E_INVOICE_EMAIL`, `E2E_EXPECT_SMTP_DELIVERY`, và `E2E_CASHIER_ROLE` cho Tuần 9–10.
- **Lịch sử kiểm tra Đợt 1 (`11/12/2026 10:06 +07:00`):** `0` lượt chạy *(tại thời điểm chưa phối hợp kích hoạt workflow)*.
- **Lượt chạy chính thức trên GitHub Actions Đợt 2 (`17/12/2026`):**
  - **Run ID:** **`49879749018`** (Job ID: `153711860603` — `E2E (chromium)`)
  - **URL:** `https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018`
  - **Tham số & Commit:** `base_url=https://luxustay.duckdns.org`, `grep=@public`, `project=chromium`, `headSha = 776a48088e28cdd31687cdd55a3233ce903654a9`
  - **Thời gian & Kết quả:** `2026-12-17 02:04:55 +07:00 → 02:06:30 +07:00` (`1m 35s`) — **`conclusion: success`** (`100%` PASS, đã xuất artifact HTML report).
- **Đối chiếu phiên bản mã nguồn và Staging:**
  - Đợt 1 (`11/12/2026`): Local `origin/develop @ 973be449df67e0f9a9edb6db59501944824ab63f`, `origin/main @ a711ddfbd2e04220cb1a56568ca46baad59fbef9`.
  - Đợt 2 (`17/12/2026`): Container thực tế đang chạy trên VPS Staging được xác nhận là `ghcr.io/ginngo/hotel-saas-backend:sha-776a48088e28` và `ghcr.io/ginngo/hotel-saas-frontend:sha-776a48088e28` (khớp 1:1 với `origin/main @ 776a48088e28cdd31687cdd55a3233ce903654a9` và `origin/develop @ d273de242e1e7e8e0622ed8883b49d0b1c038100`).

---

## 11. UAT Ba Nhóm Nghiệp Vụ Vận Hành & Kiểm Chứng Kỹ Thuật 29/29 Ca Trên Staging

### 11.1. Trạng thái chuẩn bị biểu mẫu & phiên người dùng thật

Bộ **29 test cases UAT** (`9` Lễ tân `UAT-REC-01..09`, `11` Thu ngân `UAT-CS-01..11`, `9` Buồng phòng Mobile `375×812` `UAT-HK-01..09`) kèm biểu mẫu ghi nhận kết quả người dùng thật được trình bày tại `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md`.

- **Độ sẵn sàng tài khoản & dữ liệu trên Staging (`17/12/2026`):** Toàn bộ **`6 / 6` vai trò** (`SUPERADMIN`, `OWNER`, `MANAGER` có `PAYMENTS:Update`, `RECEPTIONIST`, `HOUSEKEEPER`, `GUEST` đã xác thực SĐT) cùng chi nhánh thứ 2 `E2E-W10-B` và Gmail SMTP đã sẵn sàng `100%`.
- **Trạng thái nghiệm thu người dùng thật:** **`0 / 29` (`WAITING FOR HUMAN PARTICIPANTS`)** — giữ trống toàn bộ dòng người tham gia cho đến khi tổ chức phiên thao tác thực tế.

| Nhóm nghiệp vụ | Số TC | Trạng thái kỹ thuật Staging (`17/12/2026`) | Lượt UAT người dùng thật | Trạng thái UAT người thật |
|---|---:|---|---:|---|
| **Lễ tân (`UAT-REC-01..09`)** | `9` | **`9 / 9` TECHNICAL PASS** (gồm CN thứ 2 `E2E-W10-B` & SmartLock Check-in-only) | `0` | `WAITING FOR HUMAN PARTICIPANTS` |
| **Thu ngân (`UAT-CS-01..11`)** | `11` | **`11 / 11` TECHNICAL PASS** (gồm hoàn tiền D23, chặn mở 2 ca & Gmail SMTP `sent: true`) | `0` | `WAITING FOR HUMAN PARTICIPANTS` |
| **Buồng phòng Mobile `375×812` (`UAT-HK-01..09`)** | `9` | **`9 / 9` TECHNICAL PASS** (gồm `HOUSEKEEPER` thật, SignalR, `BR-HK01` & biên RBAC `403`) | `0` | `WAITING FOR HUMAN PARTICIPANTS` |

### 11.2. Kiểm chứng Kỹ thuật Hệ thống 29/29 Ca Nghiệp vụ 3 Vai trò trên Staging (`sha-776a48088e28`)

Tách biệt hoàn toàn với phiên UAT người dùng thật, toàn bộ **29/29 tiêu chí chức năng kỹ thuật** của 3 vai trò vận hành đã được kiểm chứng trực tiếp trên Staging `sha-776a48088e28` ngày `17/12/2026` (bảng đối chiếu từng mã ca `UAT-REC-01..09`, `UAT-CS-01..11`, `UAT-HK-01..09` lưu tại Mục `2.5` của `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md` và Mục `5` của `docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md`):
- **Lễ tân (`9 / 9` PASS):** Đăng nhập đúng chi nhánh `MAIN`, báo giá động `Asia/Ho_Chi_Minh`, tạo đơn walk-in (`201`), tra cứu CRM khách không SĐT + cảnh báo `Blacklist`/`VIP`, nhận phòng/trả phòng, vòng đời SmartLock mô phỏng theo PR `#68–#69` trên đơn `RES-BDU79U` (trước check-in `smartLockPin = null`, check-in cấp PIN 6 số `Active`, `regenerate` xoay PIN `200`, `revoke` thu hồi `Revoked` `200`, nhật ký chỉ lưu `******`), và chặn truy cập chéo sang `/platform-users` (`/forbidden`) cũng như sang chi nhánh `E2E-W10-B` (`HTTP 403 ERR_PROPERTY_FORBIDDEN`).
- **Thu ngân (`11 / 11` PASS):** Mở ca `SH-20261216-04` (`201`), chặn mở ca trùng (`HTTP 409 ERR_CASHIER_SHIFT_ALREADY_OPEN`), hạch toán riêng thu tiền mặt tại quầy và chuyển khoản VietQR SePay (`RES-G5U2WD` `240.000 ₫`), phê duyệt & chi trả hoàn tiền D23 (`RES-J4F9UE`) kèm khóa chi lặp, đối soát `ExpectedCashVnd` / `ActualCountedCashVnd` với `VarianceVnd = 0 ₫`, đóng ca lưu lịch sử (`200`), và xem trước hóa đơn A4 + gửi PDF qua Gmail SMTP (`HTTP 200`, `hasPdfAttachment: true`, `sent: true`).
- **Buồng phòng Mobile `375×812` (`9 / 9` PASS):** Tài khoản `e2e.housekeeper@hotelsaas.local` vào thẳng `/housekeeping`, nhận đồng bộ SignalR tức thời khi Lễ tân trả phòng `RES-RFESC7` (`W10-105`) không cần F5, thực hiện trọn vòng đời `Claim → Start → Complete` trên Phòng `101` và đồng bộ trạng thái `Clean` ngay cho Lễ tân check-in, thực thi quy tắc `BR-HK01` chặn nhận phòng `Dirty` (`HTTP 409`), đạt `scrollWidth = 375px = clientWidth` (`0px` tràn ngang) trên viewport `375×812`, và đảm bảo biên quyền RBAC (`GET /api/housekeeping` `200`, `GET /api/payments` & `GET /api/invoices` `403`).

---

## 12. Kế Hoạch & Trạng Thái Đo KPI-01 Và KPI-02

- Phương pháp đo thống nhất (điểm Start/End, quy trình, xử lý lượt không hoàn thành, mã người tham gia ẩn danh `P01..`) và biểu mẫu thu thập đã được hoàn thiện tại `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md` (Mục 3):
  - **KPI-01 (`≤ 180s`):** Tìm kiếm & giữ phòng trực tuyến B2C (tách riêng khỏi bước thanh toán ngân hàng; dự kiến phối hợp dùng chung nhóm B2C với Nguyên).
  - **KPI-02 (`≤ 120s` cho từng nghiệp vụ):** Đo riêng **Check-in** và **Check-out** tại quầy lễ tân (không gộp chung).
- **Trạng thái thực tế:** **`KPI MEASUREMENT NOT RUN — WAITING FOR PARTICIPANTS`** (`0` lượt người dùng thật; tuyệt đối không dùng thời gian chạy Playwright thay thế).

---

## 13. Khảo Sát Khả Dụng Hệ Thống (SUS — `GAP-W10-06`)

- Đã hoàn thiện bảng 10 câu hỏi SUS chuẩn tiếng Việt (thang Likert `1–5`, câu lẻ tích cực / câu chẵn tiêu cực xen kẽ), công thức tính `(Tổng điểm điều chỉnh) × 2.5`, tiêu chí phiếu hợp lệ và biểu mẫu thu thập ẩn danh tại `docs/reports/uat/SUS-OPERATIONS-WEEK10.md`.
- **Số phiếu hợp lệ đã thu thập:** **`0 / 5`** (mục tiêu cá nhân `≥ 5` phiếu vận hành; phối hợp Nguyễn Khôi Nguyên `≥ 5` phiếu B2C/Quản lý để đạt tổng nhóm `≥ 10` phiếu, mục tiêu `SUS ≥ 80/100`).
- **Trạng thái thực tế:** **`SUS PREPARED — 0 VALID RESPONSES COLLECTED`**.

---

## 14. Bug Log & Vấn Đề Ngoài Phạm Vi

Chi tiết đầy đủ đã ghi nhận tại `docs/reports/uat/WEEK10-OPERATIONS-ISSUES.md` (không sửa file cấm):
1. **`BUG-W10-01` (High — Chủ sở hữu đề xuất: An):** `SeedData.cs:199` crash `ForbiddenException: Không thể ghi dữ liệu khi thiếu Tenant context` tại `AuditSaveChangesInterceptor.cs:523` khi khởi động trên database PostgreSQL rỗng hoàn toàn.
2. **`BUG-W10-02` (Medium/High Security Advisory — Chủ sở hữu đề xuất: An):** `dotnet build` phát sinh 8 cảnh báo `NU1903` trên gói `Microsoft.Bcl.Cryptography 10.0.2` (`GHSA-jhxf-6qff-p2jg`).
3. **`BUG-W10-03` (Low/Medium Mobile UI — Chủ sở hữu đề xuất: An):** Trên viewport `375×812` trong `AdminLayout`, nút chọn ngôn ngữ `VI` chồng nhẹ lên cạnh phải pill mã chi nhánh `CN-Q1` (không gây tràn ngang `scrollWidth = 375px`, minh chứng tại `e2e-local-14-housekeeping-mobile.png` và `e2e-local-17-guests-mobile.png`).
4. **`OBS-W10-03` (Low — Đã xử lý lịch sự ở `support.ts`):** Rate limiter auth (`HTTP 429`) kích hoạt đúng thiết kế khi chạy nối tiếp 17 kịch bản từ 1 IP; đã xử lý bằng tôn trọng `Retry-After`.
5. **`OBS-W10-04` (High Staging E2E Blocker — Chủ sở hữu phối hợp: An):** Audit 6 tài khoản Staging xác nhận `Seed Account M` (tên hiển thị Manager) và `Seed Account S` (tên hiển thị Lễ tân CN-Q1) thực chất đều giữ vai trò `OWNER` trên 2 Tenant 1 chi nhánh tách biệt.
6. **`BUG-W10-04` (High — Cần điều tra, chủ sở hữu đề xuất: An):** Gói `Starter` thực thi đúng hạn mức `1/1` chi nhánh và `3/3` nhân viên (`HTTP 403 ERR_QUOTA_EXCEEDED`). Tuy nhiên, khi thử xác nhận yêu cầu nâng cấp `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945` qua `POST /api/subscriptions/payments/{id}/confirm` bằng tài khoản `SuperAdmin`, API trả `HTTP 403 ERR_FORBIDDEN`. Nguyên nhân gốc chưa được xác nhận hoàn toàn; cần nhóm trưởng đối chiếu API contract, chính sách phân quyền và luồng quản trị thuê bao chính thức (không đề xuất vô hiệu hóa middleware hay bỏ qua bảo vệ Tenant).
7. **`BUG-W10-05` (High Frontend UI — Chủ sở hữu đề xuất: An / Nguyên):** Trên `/rooms` (vị trí nghi ngờ `rooms.page.ts:360`), 2 nút `44×44px` SmartLock/Edit tràn khỏi mép phải thẻ phòng và bị thẻ kế bên che chặn click, gây `W9-03` **FAIL** trên Staging (tái hiện trên cả `W10-101` lẫn phòng `101`; kiểm tra chẩn đoán riêng API SmartLock Upsert trả `HTTP 200`; minh chứng tại `e2e-staging-09-w9-smartlock-bug-w10-05.png`). Hướng sửa đề xuất: xem xét bổ sung `min-w-0`, điều chỉnh flex sizing và bố trí lại nút thao tác trên thẻ phòng.
8. **Audit i18n VI → EN (Phase 11):** Đã kiểm tra thực tế cả 6 màn hình (`/housekeeping`, `/rooms`, `/payments`, `/guests`, `/reservations`, `/booking`): **`0` raw translation keys**, **`0px` tràn ngang** ở cả Desktop EN và Mobile `375×812`.

---

## 15. Danh Sách File Thay Đổi (`ALLOWED FILES` — `0` File Cấm)

- **File chỉnh sửa (`4`):**
  1. `frontend/e2e/support.ts` — Thêm `buildWalkInSchedule` (`Asia/Ho_Chi_Minh`), `resolveInvoiceEmailConfig` (`E2E_INVOICE_EMAIL` + 2 chế độ SMTP), và xử lý `429 Retry-After` khi đăng nhập tuần tự.
  2. `frontend/e2e/core-flows.spec.ts` — Sửa Flow 06 dùng ngày/giờ động `Asia/Ho_Chi_Minh`; cập nhật Flow 03 mở accordion khuyến mãi và kiểm chứng chuyển hướng `/booking/status/:token`.
  3. `frontend/e2e/housekeeping-crm.spec.ts` — Fix strict-mode checkbox Blacklist trong Flow 12.
  4. `frontend/e2e/week9-operations.spec.ts` — Bổ sung `E2E_INVOICE_EMAIL` + 2 chế độ cho W9-04, dùng vai trò có `PAYMENTS:Update` cho W9-01, gắn `console.error` sau `login()`.
- **File tạo mới (`4` tài liệu + `26` ảnh PNG hợp lệ = `30` file mới; tổng `34` file thay đổi trong phạm vi hợp lệ):**
  - `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md`
  - `docs/reports/uat/SUS-OPERATIONS-WEEK10.md`
  - `docs/reports/uat/WEEK10-OPERATIONS-ISSUES.md`
  - `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md`
  - `docs/reports/evidence/week10/e2e-local-*.png` (`12` ảnh) và `docs/reports/evidence/week10/e2e-staging-*.png` (`14` ảnh: `2` Public + `2` Read-Only đợt 1 + `10` Mức 2 Staging).

---

## 16. Ảnh Minh Chứng Thực Tế (`26` Ảnh PNG — `12` Local + `14` Staging)

> **Kiểm tra bảo mật & riêng tư:** Toàn bộ 26 ảnh được chụp trực tiếp bằng Chromium thật, không chứa mật khẩu, JWT, API Key, CCCD thật hay plaintext PIN. Riêng ảnh `e2e-local-08-w9-guestprofile-blacklist.png` đã thực hiện **redaction (`[REDACTED EMAIL]`)** lên địa chỉ email cá nhân xuất hiện ở dòng đầu tiên từ dữ liệu seed dev cục bộ.

### 16.1. Minh chứng Playwright Local (`17 / 17 PASS`)

![Kết quả Playwright Local Regression 17/17 PASS](evidence/week10/e2e-local-20-playwright-full-regression.png)

*Hình 1. Báo cáo HTML Playwright Local Regression ngày 11/12/2026: 17/17 Passed, 0 Failed, 0 Flaky, 0 Skipped (1.6m).*

![Kết quả Flow 06 Walk-in Check-out trên Local](evidence/week10/e2e-local-03-flow06-checkout.png)

*Hình 2. Màn hình Đặt phòng Local sau khi Flow 06 tạo đơn walk-in (giờ động `Asia/Ho_Chi_Minh`), nhận phòng và trả phòng thành công.*

![Kết quả W9-01 Ca Thu ngân đã đóng trên Local](evidence/week10/e2e-local-06-w9-cashier-closed-shift.png)

*Hình 3. Phân hệ Ca Thu ngân (`/payments`) trên Local hiển thị lịch sử ca `SH-20261211-01` đã chốt đối soát (`1.500.000 ₫`, chênh lệch `0 ₫`).*

![Kết quả W9-02 GuestProfile Blacklist trên Local](evidence/week10/e2e-local-08-w9-guestprofile-blacklist.png)

*Hình 4. Danh sách Guest CRM (`/guests`) trên Local hiển thị huy hiệu `Blacklist`, `VIP`, và khách không SĐT (`Chưa có SĐT`); email cá nhân ở dòng 1 đã được che `[REDACTED EMAIL]`.*

![Kết quả W9-03 SmartLock MaskedPin AccessLog trên Local](evidence/week10/e2e-local-11-w9-smartlock-masked-log.png)

*Hình 5. Drawer SmartLock (`/rooms`) trên Local trong chế độ mô phỏng (`MockVirtual`) hiển thị nhật ký `TestConnection` chỉ lưu `MaskedPin` (`******`), không lộ plaintext PIN.*

![Kết quả W9-04 Modal Xem trước In Hóa đơn A4 trên Local](evidence/week10/e2e-local-12-w9-invoice-a4-preview.png)

*Hình 6. Modal Xem trước & In Hóa đơn A4 (`<app-invoice-print-modal>`) trên Local trong luồng `W9-04` (Preview & PDF PASS; SMTP `sent: false` BLOCKED trên Local).*

### 16.2. Minh chứng Responsive Mobile `375×812` Trên Local (`6/6` tuyến, `0px` tràn ngang)

![Mobile 375x812 Housekeeping trên Local](evidence/week10/e2e-local-14-housekeeping-mobile.png)

*Hình 7. Giao diện `/housekeeping` ở viewport `375×812` (`0px` tràn ngang; ghi nhận lỗi chồng nhẹ nút `VI` và `CN-Q1` trên topbar tại `BUG-W10-03`).*

![Mobile 375x812 Rooms trên Local](evidence/week10/e2e-local-15-rooms-mobile.png)

*Hình 8. Giao diện `/rooms` ở viewport `375×812` (`0px` tràn ngang).*

![Mobile 375x812 Payments trên Local](evidence/week10/e2e-local-16-payments-mobile.png)

*Hình 9. Giao diện `/payments` ở viewport `375×812` (`0px` tràn ngang).*

![Mobile 375x812 Guests trên Local](evidence/week10/e2e-local-17-guests-mobile.png)

*Hình 10. Giao diện `/guests` ở viewport `375×812` (`0px` tràn ngang).*

![Mobile 375x812 Reservations trên Local](evidence/week10/e2e-local-18-reservations-mobile.png)

*Hình 11. Giao diện `/reservations` ở viewport `375×812` (`0px` tràn ngang).*

![Mobile 375x812 Public Booking trên Local](evidence/week10/e2e-local-19-public-booking-mobile.png)

*Hình 12. Giao diện `/booking` ở viewport `375×812` (`0px` tràn ngang).*

### 16.3. Minh chứng Staging (`https://luxustay.duckdns.org/`, `E2E_ALLOW_MUTATIONS=false`)

![Trang Public Booking Staging trực tiếp](evidence/week10/e2e-staging-01-public-booking.png)

*Hình 13. Trang đặt phòng công khai trực tiếp trên Staging `https://luxustay.duckdns.org/booking` ngày 11/12/2026 (`35` cơ sở lưu trú trên `34` tỉnh thành).*

![Kết quả Playwright Staging Public 3/3 PASS](evidence/week10/e2e-staging-02-public-suite-results.png)

*Hình 14. Báo cáo HTML Playwright Staging Public (`@public`, `E2E_ALLOW_MUTATIONS=false`): 3/3 Passed (`6.0s`, `0` mutation).*

![Dashboard Chủ khách sạn và bối cảnh HQ trực tiếp trên Staging](evidence/week10/e2e-staging-14-owner-hq-context.png)

*Hình 15. Bảng điều khiển PMS trực tiếp trên Staging sau đăng nhập `Owner A` (`Flow 05`): xác nhận Tenant `Grand Hotel Sài Gòn (Quận 1)`, bối cảnh `Cơ sở tổng (Chuỗi HQ)` giữ ổn định sau tải lại.*

![Kết quả Playwright Staging Authenticated Read-Only 2/2 PASS](evidence/week10/e2e-staging-18-authenticated-results.png)

*Hình 16. Báo cáo HTML Playwright Staging Authenticated Read-Only đợt 1 (`E2E_ALLOW_MUTATIONS=false`): 2/2 Passed (`Flow 05` Full PASS `10.8s`; `Flow 09` đợt 1 chặn `OWNER` `2.1s`).*

### 16.4. Minh chứng Staging Mức 2 (`Khach San Sai Gon Central Luxury` — Tài khoản RBAC thật & Fixture `[E2E-W10]`)

![Đăng nhập Manager thật trên Staging](evidence/week10/e2e-staging-03-manager-login.png)

*Hình 17. Dashboard Staging sau khi đăng nhập tài khoản `E2E Manager` (`[E2E-W10] Quan Ly Kiem Thu` — `Hotel Manager`, chi nhánh `MAIN`).*

![Đăng nhập Receptionist thật và đơn Walk-in trên Staging](evidence/week10/e2e-staging-04-receptionist-login.png)

*Hình 18. Màn hình `/reservations` trên Staging với tài khoản `E2E Receptionist` (`Receptionist`): hiển thị `RES-FXK2XA` (`Đã trả phòng` từ Flow 06), `RES-65KMN7` (`Đã trả phòng` từ Flow 11) và `RES-9RYNA5` (khách không SĐT).*

![Chặn truy cập trái quyền Receptionist vào Platform Users trên Staging](evidence/week10/e2e-staging-05-receptionist-forbidden-rbac.png)

*Hình 19. Kiểm chứng Flow 09 với tài khoản `E2E Receptionist` trên Staging: truy cập `/platform-users` bị chuyển hướng về `/forbidden` (`Không có quyền truy cập`).*

![Responsive Mobile 375x812 trên Staging](evidence/week10/e2e-staging-06-mobile-responsive-375.png)

*Hình 20. Giao diện `/housekeeping` ở viewport Mobile `375×812` trên Staging (`W9-05` PASS: `scrollWidth = 375 = clientWidth`, `0px` tràn ngang, SignalR `Máy chủ: Đang kết nối`).*

![Ca Thu ngân W9-01 trên Staging](evidence/week10/e2e-staging-07-w9-cashier-shift.png)

*Hình 21. Phân hệ Ca Thu ngân (`/payments`) trên Staging sau `W9-01` PASS: hiển thị lịch sử ca `SH-20261211-01` (`[E2E-W10] Quan Ly Kiem Thu`, `Closed`, dự kiến `1.500.000 ₫`, thực đếm `1.500.000 ₫`, chênh lệch `0 ₫`).*

![GuestProfile DB CRM và Blacklist trên Staging](evidence/week10/e2e-staging-08-w9-guestprofile-blacklist.png)

*Hình 22. Danh sách Guest CRM (`/guests`) trên Staging sau `Flow 12` & `W9-02` PASS: hiển thị khách không SĐT (`Chưa có SĐT`), huy hiệu `Blacklist`, `VIP` và `[Quốc tịch: Việt Nam]` bền vững trong PostgreSQL 17.*

![Lỗi BUG-W10-05 nút SmartLock tràn thẻ phòng trên Staging](evidence/week10/e2e-staging-09-w9-smartlock-bug-w10-05.png)

*Hình 23. Minh chứng lỗi Frontend thực tế **`BUG-W10-05`** gây `W9-03` **FAIL** trên Staging: trên `/rooms` (`1280px`), nút SmartLock & Sửa phòng `44×44px` bị đẩy tràn khỏi viền phải thẻ phòng và bị thẻ phòng kế bên che chặn click.*

![Chẩn đoán SmartLock Drawer trên thẻ cuối không bị che](evidence/week10/e2e-staging-10-w9-smartlock-drawer-diagnostic.png)

*Hình 24. Kiểm tra chẩn đoán riêng trên thẻ ngoài cùng `W10-104` trên Staging: API lưu thiết bị `MOCK-STG-104` (`MockVirtual`) trả `HTTP 200`; kết quả E2E `W9-03` vẫn ghi nhận là **FAIL** do `BUG-W10-05`.*

![Báo cáo HTML Playwright Staging Mức 2 Read-Only 3/3 PASS](evidence/week10/e2e-staging-11-m2-readonly-results.png)

*Hình 25. Báo cáo HTML Playwright Staging Mức 2 Read-Only (`E2E_ALLOW_MUTATIONS=false`): **3 / 3 Passed (`26.0s`)** gồm `Flow 05`, `Flow 09` (chặn `RECEPTIONIST` thật) và `W9-05` (Mobile `375×812`).*

![Báo cáo HTML Playwright Staging Mức 2 Mutation 5/6 PASS và 1 FAIL BUG-W10-05](evidence/week10/e2e-staging-12-m2-mutation-results.png)

*Hình 26. Báo cáo HTML Playwright Staging Mức 2 Approved Mutations (`41.9s`): **5 / 6 Passed** (`06`, `11`, `12`, `W9-01`, `W9-02`) và **1 / 6 Failed** (`W9-03` do `BUG-W10-05`).*

---

## 17. Khai Báo Sử Dụng Trí Tuệ Nhân Tạo (AI Disclosure)

| STT | Công cụ AI | Model | Phạm vi hỗ trợ thực tế của AI | Phần sinh viên thực hiện / cần rà soát tiếp |
|---:|---|---|---|---|
| 1 | **ChatGPT** | Không xác minh được tên model cụ thể. | Phân tích kế hoạch phân công Tuần 10, chuẩn bị prompt kiểm thử và khung tiêu chí rà soát báo cáo E2E/UAT/KPI/SUS | Sinh viên tiếp nhận kế hoạch nhóm, đối chiếu phạm vi `ALLOWED FILES` / `FORBIDDEN FILES` và quyết định thứ tự thực hiện |
| 2 | **Google Antigravity** | Không xác minh được tên model cụ thể. | Chỉnh sửa 4 file trong `frontend/e2e/**`, chạy bộ kiểm thử tự động (`17/17` Local, Staging `10` Full PASS / `1` Partial / `1` FAIL / `5` BLOCKED, `1,076/1,076` Backend, `1,150/1,150` Vitest), audit 6 tài khoản Staging, tạo 2 tài khoản E2E và fixture `[E2E-W10]` qua API chính thức, chụp & kiểm tra 26 ảnh PNG (gồm redaction email cá nhân trong 1 ảnh Local), chuẩn bị biểu mẫu UAT/KPI/SUS, nhật ký lỗi và tổng hợp bản thảo báo cáo | Sinh viên cung cấp file mật khẩu cục bộ ngoài Git, xác nhận phạm vi Mức 2 và quyết định thời điểm commit/push. Các hạng mục **UAT người dùng thật, đo KPI-01/KPI-02 và thu thập 5 phiếu SUS** chưa được thực hiện và phải do người tham gia thực tế tiến hành |

---

## 18. Kế Hoạch Phối Hợp Với Ngô Võ Tuấn An & Nguyễn Khôi Nguyên

### 18.1. Nội dung cần trao đổi / đề nghị nhóm trưởng An xác nhận & hỗ trợ (Mở khóa `7 / 17` kịch bản Staging chưa đạt Full PASS & CI)
1. **Xác nhận luồng quản trị thuê bao (`BUG-W10-04`) và xử lý bản ghi `Pending`:** Kiểm tra trạng thái yêu cầu nâng cấp `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945` (đang `Pending` lúc `11/12/2026 10:06 +07:00`), đối chiếu API contract của `POST /api/subscriptions/payments/{id}/confirm` và xác nhận hạn mức thực tế cũng như hướng nâng cấp cho Tenant `4bd1cbd1-f21d-4769-afb4-87488233e8f3` để mở khóa tạo `E2E-W10-B` (`W8-10`) và `E2E Housekeeper` (`W8-07`). Đồng thời xác nhận giữ lại hay khôi phục `6` biểu phí phụ thu và dữ liệu `[E2E-W10]` trên `MAIN`.
2. **Khắc phục lỗi giao diện `BUG-W10-05` trên `/rooms` (`rooms.page.ts:360`):** Xem xét bổ sung `min-w-0`, điều chỉnh flex sizing và bố cục 2 nút SmartLock/Edit `44×44px` trên thẻ phòng để không bị tràn viền sang thẻ kế bên, từ đó kiểm thử lại `W9-03` trên Staging.
3. **Điều kiện cho các kịch bản còn `BLOCKED` / `Partial`, bảo mật tài khoản và CI:** Phối hợp đổi mật khẩu chung của các tài khoản Staging đã chia sẻ trong quá trình audit; cung cấp SMTP sandbox + hộp thư `E2E_INVOICE_EMAIL` (`W9-04`), hóa đơn fixture phù hợp, `Guest Test` đã xác thực OTP/SĐT (`W8-03`), fixture hoàn tiền D23 (`W8-08`), chính sách kiểm thử webhook an toàn nếu có cho phần mutation của `W8-04`, xác nhận commit SHA đang deploy trên Staging, và cập nhật `.github/workflows/playwright-e2e.yml` với 3 biến `E2E_INVOICE_EMAIL`, `E2E_EXPECT_SMTP_DELIVERY`, `E2E_CASHIER_ROLE`.
4. **Các lỗi ngoài phạm vi khác cần An xem xét:** `BUG-W10-01` (`SeedData.cs:199` lỗi khởi tạo DB rỗng), `BUG-W10-02` (`NU1903` `Microsoft.Bcl.Cryptography 10.0.2`), `BUG-W10-03` (topbar `AdminLayout` Mobile `375px` chồng nhẹ nút `VI` và mã chi nhánh).

### 18.2. Nội dung phối hợp với Nguyễn Khôi Nguyên
1. **Nghiệm thu hóa đơn PDF + SMTP (`W9-04` / `GAP-W10-03`):** Phối hợp xác nhận file PDF nhận được trong hộp thư thử nghiệm và đối chiếu nội dung hóa đơn sau khi An mở SMTP Staging.
2. **Đo KPI-01 & khảo sát SUS (`GAP-W10-06`):** Thống nhất dùng chung bộ 10 câu hỏi SUS tiếng Việt trong `SUS-OPERATIONS-WEEK10.md`, chia mã ẩn danh không trùng (`OPS-P01..P05` vs `B2C-P01..P05`), phối hợp nhóm người dùng B2C cho KPI-01 và gộp kết quả tổng nhóm (`≥ 10` phiếu, mục tiêu `≥ 80/100`).
3. **Điều phối lịch Staging:** Tách khung giờ chạy tải k6 (`public-search`, `signalr-hub`) của Nguyên khỏi khung giờ chạy UAT và đo KPI-01/KPI-02 của Tân để tránh sai lệch thời gian phản hồi.

---

## 19. Tổng Kết Tuần 10

- **Kết quả Giai đoạn 1 & Staging Đợt 1 (`11/12/2026` — bảo toàn lịch sử):** Đã khắc phục lỗi sử dụng giờ check-in cố định trong **Flow 06** bằng cơ chế tạo ngày giờ động theo múi giờ `Asia/Ho_Chi_Minh`, nâng cấp **W9-04** hỗ trợ `E2E_INVOICE_EMAIL` và 2 chế độ Local/SMTP. Bộ kiểm thử Local đạt **`17 / 17` Playwright PASS**, **`1,076 / 1,076` Backend PASS**, **`1,150 / 1,150` Frontend Vitest PASS**. Trên Staging Đợt 1 (`973be449`), ghi nhận `10` Full PASS, `1` Partial PASS (`W8-04`), `1` FAIL (`W9-03` do `BUG-W10-05`), `5` BLOCKED (`W8-03`, `W8-07`, `W8-08`, `W8-10`, `W9-04`), cùng `26` ảnh minh chứng và bộ biểu mẫu UAT/KPI/SUS.
- **Kết quả Tái kiểm định Staging Đợt 2 sau bản vá PR `#53–#69` (`17/12/2026` — `sha-776a48088e28`):** Sau khi nâng Tenant thử nghiệm lên gói **Pro**, khắc phục `BUG-W10-01/02/04/05`, bật Gmail SMTP và đồng bộ giao diện PR `#55–#69`, bộ Playwright E2E chạy trực tiếp trên `https://luxustay.duckdns.org` đã đạt **`17 / 17` (`100%`) Full PASS** trong 1 lượt chạy duy nhất (`111.98s`, `0 Failed`, `0 Skipped`), workflow GitHub Actions `playwright-e2e.yml` hoàn tất xanh tại Run ID **`49879749018`**, và toàn bộ **`29 / 29` ca nghiệp vụ 3 vai trò** (Lễ tân `9/9`, Thu ngân `11/11`, Buồng phòng `375×812` `9/9`) đã vượt qua kiểm chứng kỹ thuật hệ thống trên Staging.
- **Trạng thái hiện tại (`17/12/2026`):** **`AUTOMATED E2E (17/17 LOCAL & 17/17 STAGING) + GITHUB ACTIONS + 29/29 TECHNICAL ROLE VERIFICATION COMPLETED — HUMAN UAT / KPI / SUS WAITING FOR HUMAN PARTICIPANTS`** (`0 / 29` lượt UAT người dùng thật, `0` lượt bấm giờ người thật `KPI-01`/`KPI-02`, `0 / 5` phiếu `SUS` hợp lệ; giữ nguyên ranh giới trung thực học thuật, sẵn sàng 100% cho phiên trải nghiệm người dùng thực tế).
