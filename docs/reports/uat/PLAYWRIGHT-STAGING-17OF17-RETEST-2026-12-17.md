# BÁO CÁO TÁI KIỂM ĐỊNH PLAYWRIGHT E2E STAGING 17/17 PASS & KIỂM CHỨNG KỸ THUẬT 29/29 CA NGHIỆP VỤ
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

| Hạng mục | Thông tin xác minh thực tế |
|---|---|
| **Ngày giờ thực thi (UTC+7)** | `2026-12-17 02:01:12 +07:00` → `2026-12-17 02:03:06 +07:00` (`111.98s` / `1.9m`) |
| **Môi trường đích** | Live Staging VPS — `https://luxustay.duckdns.org` |
| **Phiên bản image trên Staging** | `ghcr.io/ginngo/hotel-saas-backend:sha-776a48088e28` & `ghcr.io/ginngo/hotel-saas-frontend:sha-776a48088e28` (`origin/main @ 776a48088e28cdd31687cdd55a3233ce903654a9`) |
| **Nhánh tích hợp E2E** | `feat/week10-tan-e2e-staging-17of17` (merge `--no-ff` từ `origin/feature/tan-week10-e2e-staging-uat-sus @ 042304f4` lên `origin/develop @ d273de24`) |
| **Kết quả tổng hợp Playwright** | **`17 / 17 PASS` (`100%`)** • `0 Failed` • `0 Skipped` • `0 Flaky` • `ExitCode = 0` |
| **GitHub Actions `playwright-e2e.yml`** | Run ID **`49879749018`** (Job `153711860603`, `headSha = 776a48088e28`, `conclusion = success`, `1m 35s`) — `https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018` |
| **Kiểm chứng kỹ thuật 3 vai trò** | **`29 / 29` tiêu chí kỹ thuật hệ thống PASS** (Lễ tân `9/9`, Thu ngân `11/11`, Buồng phòng `375×812` `9/9`) |
| **Trạng thái UAT / KPI / SUS người thật** | **`WAITING FOR HUMAN PARTICIPANTS`** (`0` lượt người thật; tách biệt hoàn toàn với kết quả tự động, không giả lập số liệu người dùng) |

---

## 1. Lệnh Thực Thi & Cấu Hình Môi Trường

Bộ 17 kịch bản E2E được chạy tuần tự trong một lượt duy nhất (`workers: 1`, `retries: 0`) trực tiếp vào `https://luxustay.duckdns.org` với trình duyệt Desktop Chromium (`Playwright 1.65.1`), toàn bộ biến xác thực được nạp trong bộ nhớ tiến trình từ kho lưu trữ cục bộ ngoài Git (tuân thủ Zero-Secrets):

```powershell
# Chạy từ thư mục frontend/ (tương đương npm --prefix frontend run e2e -- --project=chromium)
$env:BASE_URL = "https://luxustay.duckdns.org"
$env:PLAYWRIGHT_BASE_URL = "https://luxustay.duckdns.org"
$env:E2E_ALLOW_MUTATIONS = "true"
$env:E2E_EXPECT_SMTP_DELIVERY = "true"
npx playwright test --project=chromium --reporter=list,json
```

Sau khi hoàn tất lượt chạy, cờ `E2E_ALLOW_MUTATIONS` không được lưu vào bất kỳ file cấu hình nào trong kho mã nguồn, và luồng kiểm thử đã báo hiệu bàn giao môi trường Staging để tách biệt hoàn toàn khỏi khung giờ chạy tải `k6` SignalR.

---

## 2. Đối Chiếu Mở Khóa 7 Kịch Bản Từ Đợt 1 (`11/12/2026`) Sang Đợt 2 (`17/12/2026`)

Trong đợt chạy ngày `11/12/2026` trên baseline cũ (`973be449`), Staging đạt `10/17` Full PASS (`1` Partial PASS, `1` FAIL, `5` BLOCKED). Sau các bản vá từ PR `#53` đến PR `#69` và việc nâng cấp gói thuê bao thử nghiệm lên **Gói Chuyên Nghiệp (Pro)** trên Tenant cô lập `Khach San Sai Gon Central Luxury` (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`), toàn bộ 7 kịch bản còn lại đã đạt **Full PASS**:

| Mã kịch bản | Trạng thái Đợt 1 (`11/12/2026`) | Hạng mục khắc phục & Fixture trên `sha-776a48088e28` | Trạng thái Đợt 2 (`17/12/2026`) |
|---|---|---|---|
| **W8-03** | `BLOCKED` (thiếu Guest đã xác thực SĐT) | Tạo tài khoản kiểm thử `e2e.guest@hotelsaas.local` (`GlobalRole=Customer`, `isPhoneVerified=true`), cập nhật `core-flows.spec.ts` tương thích thẻ hồ sơ đã xác thực (`hold-verified-account-card` từ PR `#55-#59`) và endpoint `POST /api/public/quotes` kèm mã `LUXESTAY10` | **Full PASS (`3.6s`)** |
| **W8-04** | `Partial PASS` (chỉ chạy read-only `@public`) | Cấp hold thử nghiệm `RES-G5U2WD` (`240.000 ₫` cọc 30% từ PR `#66-#67`), chạy trọn vẹn cả kiểm tra từ chối `401` lẫn xác nhận webhook `HMAC-SHA256` (`200 confirmed`), gửi lặp `Apikey` (`200 duplicate`), và đối chiếu `/booking/status/:token` (`Đã xác nhận`, không lộ PIN theo PR `#68-#69`) | **Full PASS (`2.6s`)** |
| **W8-07** | `BLOCKED` (giới hạn Starter `3/3` nhân sự) | Tenant nâng lên gói `Pro` (`SUB_2_1_91AFD1EC74`), bổ sung tài khoản `e2e.housekeeper@hotelsaas.local` (`Housekeeper`), thực thi `claim → start → complete` trên phòng `101` | **Full PASS (`3.9s`)** |
| **W8-08** | `BLOCKED` (chưa có đơn hoàn tiền D23) | Tạo đơn thử nghiệm `RES-J4F9UE`, thu cọc `300.000 ₫` và hủy trước hạn qua API chính thức để sinh bản ghi `REFUND-PENDING-RES-J4F9UE`; `MANAGER` duyệt D23, xác nhận chi trả và kiểm chứng khóa nút chi hoàn trùng | **Full PASS (`5.0s`)** |
| **W8-10** | `BLOCKED` (giới hạn Starter `1/1` chi nhánh) | Tạo chi nhánh thứ 2 `[E2E-W10] Chi Nhanh Quan 3` (`code: E2E-W10-B`, `id: 6caa258f-16bc-42e1-bfc3-a1bff6460b72`, `isPublished: false`) cùng Tenant; xác nhận `RECEPTIONIST` thuộc `MAIN` đọc `MAIN` trả `200` và gọi sang `E2E-W10-B` bị chặn `HTTP 403 ERR_PROPERTY_FORBIDDEN` | **Full PASS (`2.7s`)** |
| **W9-03** | `FAIL` (`BUG-W10-05` tràn nút thẻ phòng) | Bản vá giao diện `/rooms` (`min-w-0 overflow-hidden`, lưới `xl:grid-cols-4 2xl:grid-cols-5`, hàng nút `flex-wrap` `44×44px`) khắc phục triệt để lỗi che nút; mở SmartLock Drawer, lưu `MOCK-E2E-101` (`MockVirtual`), `TestConnection` `200` và kiểm chứng bảng log chỉ hiển thị `******` | **Full PASS (`4.7s`)** |
| **W9-04** | `BLOCKED` (chưa cấu hình SMTP Staging) | Bật `E2E_EXPECT_SMTP_DELIVERY=true` với hộp thư thử nghiệm hợp lệ (ẩn danh trong báo cáo); mở modal xem trước hóa đơn A4, gọi `POST /api/invoices/send-email` trả `HTTP 200`, `hasPdfAttachment: true` và **`sent: true`** qua Gmail SMTP trực tiếp | **Full PASS (`8.1s`)** |

*Ghi chú ổn định thêm ở `W8-06`:* Bổ sung bước đọc danh sách phòng trống từ response `GET /api/reservations/availability` ngay khi bấm **Kiểm tra & Tính giá** trong `core-flows.spec.ts` để chọn đúng phòng có `housekeepingStatus === 'Clean'`, tránh chọn nhầm phòng đang `Dirty` chờ buồng phòng dọn theo quy tắc `BR-HK01`.

---

## 3. Kết Quả Chi Tiết 17/17 Kịch Bản Playwright Trên Staging (`17/12/2026`)

Số liệu trích xuất trực tiếp từ JSON reporter của lượt chạy `2026-12-17 02:01:12 +07:00 → 02:03:06 +07:00` (`stats.duration = 111,984.69 ms`):

| STT | Mã | Tên kịch bản E2E | Tệp spec | Vai trò kiểm thử | Mutation | Thời lượng (`ms` / `s`) | Kết quả |
|---:|---|---|---|---|---|---:|---|
| 1 | **W8-01** | `01 B2C public discovery exposes 34 provinces, filter bar, and search results @public` | `core-flows.spec.ts` | Public B2C | Không | `3,029 ms` (`3.0s`) | **PASS** |
| 2 | **W8-02** | `02 property detail opens from discovery and displays room selection @public` | `core-flows.spec.ts` | Public B2C | Không | `2,513 ms` (`2.5s`) | **PASS** |
| 3 | **W8-03** | `03 verified guest applies promotion and creates a 15-minute hold` | `core-flows.spec.ts` | `GUEST` (verified) | Có | `3,589 ms` (`3.6s`) | **PASS** |
| 4 | **W8-04** | `04 VietQR-only B2C checkout, vnpay-return compatibility, and SePay webhook HMAC-SHA256 / Apikey @public` | `core-flows.spec.ts` | Public + Webhook | Có (`RES-G5U2WD`) | `2,641 ms` (`2.6s`) | **PASS** |
| 5 | **W8-05** | `05 PMS owner login preserves HQ context after reload and rejects invalid session` | `core-flows.spec.ts` | `OWNER` (2 CN) | Không | `5,469 ms` (`5.5s`) | **PASS** |
| 6 | **W8-06** | `06 walk-in reservation UI form creation, check-in and check-out` | `core-flows.spec.ts` | `RECEPTIONIST` | Có | `25,412 ms` (`25.4s`)* | **PASS** |
| 7 | **W8-07** | `07 housekeeper self-claims and completes a disposable room task` | `core-flows.spec.ts` | `HOUSEKEEPER` | Có (`Phòng 101`) | `3,864 ms` (`3.9s`) | **PASS** |
| 8 | **W8-08** | `08 manager approves D23, records one refund payout, and blocks duplicate payout` | `core-flows.spec.ts` | `MANAGER` | Có (`RES-J4F9UE`) | `4,990 ms` (`5.0s`) | **PASS** |
| 9 | **W8-09** | `09 SuperAdmin reads platform users/tenants and non-SuperAdmin is denied` | `core-flows.spec.ts` | `SUPERADMIN` + `RECEPTIONIST` | Không | `7,785 ms` (`7.8s`) | **PASS** |
| 10 | **W8-10** | `10 branch-scoped receptionist is denied cross-branch HTTP access` | `core-flows.spec.ts` | `RECEPTIONIST` (`MAIN` vs `E2E-W10-B`) | Không | `2,731 ms` (`2.7s`) | **PASS** |
| 11 | **W8-11** | `11 housekeeping realtime updates across two browser sessions without reload` | `housekeeping-crm.spec.ts` | `HOUSEKEEPER` + `RECEPTIONIST` | Có (`RES-RFESC7` / `W10-105`) | `10,084 ms` (`10.1s`) | **PASS** |
| 12 | **W8-12** | `12 guest CRM UI displays phone-less guest and persists VIP override and Blacklist` | `housekeeping-crm.spec.ts` | `RECEPTIONIST` | Có | `4,429 ms` (`4.4s`) | **PASS** |
| 13 | **W9-01** | `W9-01 CashierShift Open, Live Expected Cash Reconciliation & Close Shift` | `week9-operations.spec.ts` | `MANAGER` (`PAYMENTS:Update`) | Có | `4,584 ms` (`4.6s`) | **PASS** |
| 14 | **W9-02** | `W9-02 GuestProfile DB CRM Persistence & Blacklist Warning Badge` | `week9-operations.spec.ts` | `MANAGER` | Có | `3,777 ms` (`3.8s`) | **PASS** |
| 15 | **W9-03** | `W9-03 SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog` *(SIMULATED)* | `week9-operations.spec.ts` | `MANAGER` | Có (`MOCK-E2E-101`) | `4,706 ms` (`4.7s`) | **PASS** |
| 16 | **W9-04** | `W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email (configurable SMTP mode)` | `week9-operations.spec.ts` | `RECEPTIONIST` | Có (Gmail SMTP `sent: true`) | `8,086 ms` (`8.1s`) | **PASS** |
| 17 | **W9-05** | `W9-05 Mobile Responsive 375x812 (zero horizontal overflow & zero unexpected 403) across Operations + B2C` | `week9-operations.spec.ts` | `MANAGER` (`375×812`) | Không | `11,889 ms` (`11.9s`) | **PASS** |

*\*Ghi chú thời lượng `W8-06`:* Bao gồm khoảng chờ lịch sự theo header `Retry-After` trong `support.ts` khi đăng nhập tuần tự nhiều tài khoản từ cùng một IP kiểm thử.

---

## 4. Minh Chứng Lượt Chạy Chính Thức Trên GitHub Actions (`playwright-e2e.yml`)

Đã kích hoạt workflow `.github/workflows/playwright-e2e.yml` qua `gh workflow run` hướng trực tiếp vào `https://luxustay.duckdns.org`:

- **Workflow:** `Playwright E2E` (`.github/workflows/playwright-e2e.yml`)
- **Run ID:** **`49879749018`** (Job ID: `153711860603`)
- **URL chính thức:** `https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018`
- **Commit SHA trên runner:** `776a48088e28cdd31687cdd55a3233ce903654a9` (`origin/main`)
- **Tham số kích hoạt:** `base_url=https://luxustay.duckdns.org`, `grep=@public`, `project=chromium`, `allow_mutations=false`
- **Thời gian chạy:** `2026-12-17 02:04:55 +07:00` → `2026-12-17 02:06:30 +07:00` (`1m 35s`)
- **Kết quả:** **`conclusion: success`** (`3/3` kịch bản `@public` PASS trên Ubuntu GitHub-hosted runner, đã tải lên artifact `playwright-html-report-chromium-*`).

---

## 5. Kiểm Chứng Kỹ Thuật Hệ Thống 29/29 Ca Nghiệp Vụ 3 Vai Trò Trên Staging (`sha-776a48088e28`)

> **Ranh giới minh bạch học thuật:** Bảng dưới đây ghi nhận **kiểm chứng kỹ thuật chức năng hệ thống (System Functional & API/UI Technical Verification)** đối với toàn bộ 29 ca nghiệp vụ vận hành (`9` Lễ tân + `11` Thu ngân + `9` Buồng phòng `375×812`) trên môi trường Staging `sha-776a48088e28`. Kết quả này xác nhận hệ thống đã vận hành thông suốt `29/29` tiêu chí kỹ thuật và sẵn sàng 100% để đón người tham gia trải nghiệm, nhưng **KHÔNG thay thế** cho biên bản nghiệm thu người dùng thật (`User Acceptance Testing`), đồng hồ bấm giờ `KPI-01`/`KPI-02`, hay khảo sát `SUS`.

| Nhóm vai trò | Phạm vi mã ca | Đạt kỹ thuật | Minh chứng Playwright E2E & Kiểm chứng API trực tiếp trên Staging (`17/12/2026`) |
|---|---|---:|---|
| **1. Lễ tân (`Receptionist`)** | `UAT-REC-01` .. `UAT-REC-09` | **`9 / 9` PASS** | • `REC-01..03, 05, 08`: `W8-06` (`25.4s`) đăng nhập `e2e.receptionist@hotelsaas.local` vào đúng chi nhánh `MAIN`, tính báo giá động `Asia/Ho_Chi_Minh`, tạo đơn walk-in (`201`), đối chiếu giấy tờ nhận phòng (`CheckedIn`) và trả phòng (`CheckedOut`).<br>• `REC-04, 07`: `W8-12` (`4.4s`) & `W9-02` (`3.8s`) tra cứu hồ sơ khách (gồm khách không SĐT `e2e.w10.nophone@example.test`), lưu CCCD/Quốc tịch và hiển thị cảnh báo `Blacklist` + `VIP`.<br>• `REC-06` *(SmartLock Check-In-Only theo PR `#68-#69`, chế độ `SIMULATED`)*: Kiểm chứng trực tiếp trên đơn `RES-BDU79U` (Phòng `101`, `MOCK-UAT-REC06`): trước check-in `smartLockPin = null`; khi `POST /check-in` (`200`) mới cấp PIN 6 số (`smartLockStatus = "Active"`); `POST /smart-lock/regenerate` (`200`) xoay mã PIN mới; `POST /smart-lock/revoke` (`200`) chuyển `smartLockStatus = "Revoked"` & xóa `smartLockPin = null`; toàn bộ `SmartLockAccessLogs` chỉ lưu `******`.<br>• `REC-09`: `W8-09` (`7.8s`) chặn `/platform-users` về `/forbidden`; `W8-10` (`2.7s`) chặn truy cập chéo sang chi nhánh `E2E-W10-B` (`6caa258f-...`) với `HTTP 403 ERR_PROPERTY_FORBIDDEN`. |
| **2. Thu ngân (`Cashier` / `MANAGER` có `PAYMENTS:Update`)** | `UAT-CS-01` .. `UAT-CS-11` | **`11 / 11` PASS** | • `CS-01, 02, 07..10`: `W9-01` (`4.6s`) & kiểm chứng ca `SH-20261216-04` trên `/payments`: mở ca `1.000.000 ₫` (`201`), đối soát `expectedCashVnd = 1.000.000 ₫`, nhập `actualCountedCashVnd = 1.000.000 ₫`, tính `varianceVnd = 0 ₫`, đóng ca (`200`) và lưu lịch sử bền vững.<br>• `CS-03, 04`: Thu tiền mặt (`Cash`) tại quầy trong luồng trả phòng (`W8-06`, `RES-BDU79U`) và tách biệt doanh thu chuyển khoản VietQR SePay (`W8-04` `RES-G5U2WD` `240.000 ₫`) không cộng lẫn vào tiền mặt dự kiến trong két.<br>• `CS-05, 06`: `W8-08` (`5.0s`) phê duyệt hoàn tiền D23 cho `RES-J4F9UE`, ghi nhận chi trả và ẩn hoàn toàn nút duyệt/chi lặp; đồng thời kiểm chứng gọi mở ca lần 2 khi `SH-20261216-04` đang mở bị Backend chặn `HTTP 409 ERR_CASHIER_SHIFT_ALREADY_OPEN`.<br>• `CS-11`: `W9-04` (`8.1s`) mở modal xem trước hóa đơn A4 (`<app-invoice-print-modal>`) và gửi PDF đính kèm qua Gmail SMTP (`HTTP 200`, `hasPdfAttachment: true`, `sent: true`). |
| **3. Buồng phòng (`Housekeeper` — Mobile `375×812`)** | `UAT-HK-01` .. `UAT-HK-09` | **`9 / 9` PASS** | • `HK-01, 03..06`: `W8-07` (`3.9s`) đăng nhập `e2e.housekeeper@hotelsaas.local` vào thẳng `/housekeeping`, tự nhận việc (`POST /claim` `200`), bắt đầu dọn (`Dirty → Cleaning`, `200`) và hoàn tất sạch (`Cleaning → Clean`, `200`) trên Phòng `101`, đồng bộ ngay sang màn hình đặt phòng (`RES-BDU79U` check-in thành công ngay sau đó).<br>• `HK-02`: `W8-11` (`10.1s`) mở song song phiên `HOUSEKEEPER` và `RECEPTIONIST`; khi Lễ tân trả phòng `RES-RFESC7` (`W10-105`), màn hình Buồng phòng tự động tải lại danh sách qua SignalR mà không cần F5.<br>• `HK-07` (`BR-HK01`): Đã xác minh thực tế trên Staging khi thử check-in đơn vào phòng đang `Dirty` bị Backend từ chối đúng quy tắc (`HTTP 409`, thông báo yêu cầu hoàn tất dọn phòng trước khi nhận phòng).<br>• `HK-08`: `W9-05` (`11.9s`) kiểm định viewport `375×812` đạt `scrollWidth = 375px = clientWidth` (`0px` tràn ngang, `0` lỗi console).<br>• `HK-09`: Kiểm chứng RBAC tài khoản `HOUSEKEEPER`: `GET /api/housekeeping` trả `200`, trong khi `GET /api/payments` và `GET /api/invoices` đều bị từ chối `HTTP 403 Forbidden`. |
