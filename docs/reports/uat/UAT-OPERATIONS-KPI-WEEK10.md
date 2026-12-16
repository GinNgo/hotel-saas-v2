# BIÊN BẢN NGHIỆM THU NGHIỆP VỤ VẬN HÀNH (UAT) & KẾ HOẠCH ĐO KPI-01 / KPI-02 — TUẦN 10
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

| Hạng mục | Thông tin |
|---|---|
| **Sinh viên phụ trách** | Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`) |
| **Nhánh làm việc** | `feature/tan-week10-e2e-staging-uat-sus` |
| **Baseline mã nguồn** | Đợt 1 (`11/12/2026`): `origin/develop @ 973be449df67e0f9a9edb6db59501944824ab63f` • Đợt 2 (`17/12/2026`): `origin/main @ 776a48088e28cdd31687cdd55a3233ce903654a9` (`sha-776a48088e28` trên Staging) |
| **Môi trường UAT mục tiêu** | Staging `https://luxustay.duckdns.org/` (`sha-776a48088e28`) |
| **Trạng thái UAT người dùng thật** | **`WAITING FOR HUMAN PARTICIPANTS` (`0 / 29` lượt người dùng thật)** *(Đợt 1 ngày `11/12/2026` còn vướng hạn mức Starter, `BUG-W10-04`, `BUG-W10-05` và SMTP; đến Đợt 2 ngày `17/12/2026`, toàn bộ điều kiện tiên quyết kỹ thuật `6/6` vai trò, chi nhánh thứ 2 `E2E-W10-B`, bản vá `BUG-W10-05` và Gmail SMTP `sent: true` đã **100% READY**, còn chờ người tham gia thực tế thực hiện phiên UAT)* |
| **Tham chiếu Automated E2E / Kiểm chứng kỹ thuật** | • **Local (GĐ1 bảo toàn, `11/12/2026`):** `17 / 17` Playwright PASS<br>• **Staging Đợt 1 (`11/12/2026`, `973be449`):** `10 / 17` Full PASS (`W8-01/02/05/06/09/11/12`, `W9-01/02/05`), `1` Partial PASS (`W8-04`), `1` FAIL (`W9-03` — `BUG-W10-05`), `5` BLOCKED (`W8-03/07/08/10`, `W9-04`)<br>• **Staging Đợt 2 sau vá (`17/12/2026`, `sha-776a48088e28`):** **`17 / 17` (`100%`) Playwright Full PASS** (`111.98s`, xem `PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md`) + GitHub Actions `playwright-e2e.yml` Run **`49879749018`** (`success`) + **Kiểm chứng kỹ thuật hệ thống `29 / 29` ca nghiệp vụ 3 vai trò PASS** |

> **Phân biệt 3 mức kiểm định:**
> 1. **Automated E2E:** Kiểm thử tự động bằng Playwright chạy theo kịch bản định sẵn trên Local (`17/17 PASS`) và Staging (Đợt 1 `11/12/2026`: `10/17` Full PASS; Đợt 2 sau vá `17/12/2026` trên `sha-776a48088e28`: **`17/17` (`100%`) Full PASS** + GitHub Actions Run `49879749018`).
> 2. **Kiểm chứng kỹ thuật hệ thống (Technical Role Verification):** Đối chiếu trực tiếp từng tiêu chí chức năng của `29` ca nghiệp vụ vận hành (`9` Lễ tân + `11` Thu ngân + `9` Buồng phòng `375×812`) qua Playwright E2E và API trực tiếp trên Staging `sha-776a48088e28` (chi tiết tại Mục `2.5` — đạt **`29 / 29` tiêu chí kỹ thuật**). Mức này xác nhận phần mềm sẵn sàng vận hành, nhưng **không đồng nhất** với nghiệm thu cảm nhận người dùng.
> 3. **User Acceptance Testing (UAT):** Phiên nghiệm thu do người dùng thật thao tác trên Staging và đánh giá chấp nhận. Hiện tại vẫn ở trạng thái **`0 / 29` UAT người dùng thật (`WAITING FOR HUMAN PARTICIPANTS`)** và **`0` lượt đo KPI người dùng thật**; tuyệt đối không điền sẵn dữ liệu giả.

---

## 1. Điều Kiện Tiên Quyết Trước Khi Chạy UAT Trên Staging

| STT | Điều kiện | Lịch sử Đợt 1 (`11/12/2026`) | Cập nhật Đợt 2 (`17/12/2026` — `sha-776a48088e28`) | Người phụ trách |
|---:|---|---|---|---|
| 1 | Staging `/health/ready` hoạt động (`database: connected`) | **READY** (`HTTP 200`, kiểm tra lúc `10:06 +07:00`) | **READY** (`HTTP 200`, container `sha-776a48088e28`, `0` restart) | An |
| 2 | Tài khoản kiểm thử có xác thực đủ 6 vai trò (Guest verified, Receptionist, Housekeeper, Manager có `PAYMENTS:Update`, Owner, SuperAdmin) | **PARTIAL (`4 / 6` READY)** *(Thiếu `E2E Housekeeper` do Starter `3/3` + `BUG-W10-04`, và `Guest Test` chưa xác thực OTP/SĐT)* | **READY (`6 / 6` READY)** *(Đã bổ sung `e2e.housekeeper@hotelsaas.local` sau khi nâng gói `Pro` `SUB_2_1_91AFD1EC74`, và `e2e.guest@hotelsaas.local` `isPhoneVerified=true`)* | An & Tân |
| 3 | Dữ liệu kiểm thử tách biệt `[E2E-W10]` trên Tenant `Khach San Sai Gon Central Luxury` | **PARTIAL READY** *(Thiếu chi nhánh thứ 2 `E2E-W10-B` do Starter `1/1`, hóa đơn đã xuất, hoàn tiền D23)* | **READY (`100%`)** *(Đã tạo CN thứ 2 `[E2E-W10] Chi Nhanh Quan 3` `E2E-W10-B` `6caa258f-...` `IsPublished=false`, hóa đơn VAT `INV-20261216-RES-X3YB5P`, hoàn tiền D23 `RES-J4F9UE`, phòng `101` & `W10-101..106`, `MOCK-STG-104`)* | An & Tân |
| 4 | Khắc phục lỗi UI nút SmartLock tràn thẻ phòng trên `/rooms` (`BUG-W10-05`) | **OPEN BUG (`W9-03` FAIL trên Staging)** | **RESOLVED & VERIFIED** *(`rooms.page.ts` đã vá `min-w-0 overflow-hidden` + lưới `xl:grid-cols-4`; `W9-03` **PASS** `4.7s` trên Staging)* | An / Nguyên |
| 5 | Cấu hình SMTP & hộp thư nhận thử nghiệm (`E2E_INVOICE_EMAIL`) | **MISSING / BLOCKED** | **READY & VERIFIED** *(Gmail SMTP hoạt động trực tiếp trên Staging; `W9-04` **PASS** `8.1s` với `hasPdfAttachment: true`, `sent: true`)* | An |
| 6 | Thống nhất lịch tách biệt khỏi đợt chạy tải k6 của Nguyên | **PENDING COORDINATION** | **COORDINATED** *(Hoàn tất `17/17` Playwright lúc `02:03:06 +07:00` rồi mới bàn giao Staging cho đợt tải `k6` SignalR)* | Nguyên & Tân |
| 7 | Người dùng thật tham gia trải nghiệm (Lễ tân, Thu ngân, Buồng phòng, Khách B2C) | **WAITING FOR PARTICIPANTS** | **`WAITING FOR HUMAN PARTICIPANTS`** *(Giữ nguyên, không tạo dữ liệu giả)* | Tân (phối hợp Nguyên cho B2C) |

---

## 2. Kịch Bản & Biểu Mẫu UAT Ba Nhóm Nghiệp Vụ Vận Hành

### 2.1. Nhóm 1 — Lễ Tân (Receptionist)

> *Ghi chú: Cột "Ánh xạ tham chiếu E2E" chỉ ra kịch bản tự động tương ứng ở mức technical dry-run, không đồng nghĩa với việc từng test case UAT đã được nghiệm thu riêng lẻ bởi người dùng.*

| Mã TC | Nội dung kiểm thử | Điều kiện ban đầu (Precondition & Fixture) | Các bước thao tác | Kết quả mong đợi (Expected Result) | Ánh xạ tham chiếu E2E (Không phải UAT) | Trạng thái UAT người dùng thật (Staging) |
|---|---|---|---|---|---|---|
| **UAT-REC-01** | Đăng nhập lễ tân và kiểm tra quyền | Tài khoản `RECEPTIONIST` gán 1 chi nhánh (`CN-Q1`) | Đăng nhập tại `/auth/login?portal=admin`, quan sát menu và chi nhánh hoạt động | Vào thẳng `/dashboard`, đúng chi nhánh `CN-Q1`, chỉ hiện chức năng được cấp quyền | Tham chiếu E2E: Flow 06/10 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-02** | Tìm kiếm phòng còn trống | Ít nhất 1 hạng phòng có phòng `Available` | Mở `/reservations` → bấm **Tạo đặt phòng mới** → chọn hạng phòng, ngày giờ hôm nay → bấm **Kiểm tra & Tính giá** | Hiển thị báo giá chính xác và danh sách phòng trống khả dụng theo tầng | Tham chiếu E2E: Flow 06 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-03** | Tạo đặt phòng tại quầy (Walk-in) | Đã chọn phòng trống hợp lệ trong `UAT-REC-02` | Nhập tên khách, email (và SĐT tùy chọn) → bấm **Xác nhận tạo đặt phòng** | Tạo đơn thành công (`HTTP 201`), sinh mã `RES-*`, hiện trên danh sách đặt phòng | Tham chiếu E2E: Flow 06 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-04** | Kiểm tra hồ sơ khách (`GuestProfile`) | Có khách đã đặt phòng (gồm cả khách không SĐT) | Mở `/guests` → tìm khách → mở **Lịch sử / Chi tiết** → kiểm tra thông tin CCCD/Passport, VIP, ghi chú | Hiển thị đầy đủ lịch sử lưu trú, thông tin khách không SĐT vẫn rõ ràng, che PII theo quyền | Tham chiếu E2E: Flow 12 & W9-02 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-05** | Nhận phòng (Check-in) | Đơn đặt phòng `Confirmed` ở `UAT-REC-03`, phòng sạch `Available` | Tìm mã đơn → bấm **Nhận phòng** → tick xác nhận đối chiếu giấy tờ → bấm **Xác nhận nhận phòng** | Trạng thái đơn chuyển `CheckedIn` (`Đang lưu trú`), phòng chuyển `Occupied` | Tham chiếu E2E: Flow 06 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-06** | Cấp hoặc đổi mã PIN khóa phòng *(Mô phỏng)* | Đơn đang `CheckedIn` tại phòng có `SmartLockDevice` mô phỏng | Mở chi tiết đơn hoặc `/rooms` → mở panel SmartLock → kiểm tra đổi/thu hồi PIN hoặc Test Connection | Sinh/thu hồi PIN thành công trong chế độ `SIMULATED`; nhật ký `SmartLockAccessLog` **chỉ hiển thị `MaskedPin`**, không lộ plaintext PIN | Tham chiếu E2E: W9-03 *(SIMULATED — NO PHYSICAL HARDWARE VALIDATION)* | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-07** | Cảnh báo khách thuộc danh sách đen (Blacklist) | Khách có `IsBlacklisted = true` trong `GuestProfiles` | Tra cứu khách trên `/guests` và mở màn hình đặt phòng/nhận phòng | Hiển thị rõ huy hiệu/banner cảnh báo `Blacklist` để lễ tân lưu ý phục vụ | Tham chiếu E2E: Flow 12 & W9-02 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-08** | Trả phòng (Check-out) | Đơn đang `CheckedIn` ở `UAT-REC-05` | Bấm **Trả phòng** → thu đủ tiền nếu còn công nợ → bấm **Hoàn tất trả phòng** | Đơn chuyển `CheckedOut` (`Đã trả phòng`), phòng chuyển `Dirty` và tạo công việc buồng phòng | Tham chiếu E2E: Flow 06 & Flow 11 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-REC-09** | Kiểm tra quyền truy cập bị giới hạn | Đăng nhập tài khoản `RECEPTIONIST` 1 chi nhánh | Truy cập trực tiếp `/platform-users` hoặc gọi API với `X-Property-Id` của chi nhánh khác | Bị chuyển hướng `/forbidden` trên UI và nhận `HTTP 403 ERR_PROPERTY_FORBIDDEN` ở API | Tham chiếu E2E: Flow 09 & Flow 10 | `BLOCKED — STAGING PREREQUISITES` |

### 2.2. Nhóm 2 — Thu Ngân (Cashier / Manager có quyền `PAYMENTS:Update`)

> **Lưu ý phân quyền RBAC thực tế:** Theo ma trận quyền hiện tại, endpoint mở/đóng ca `CashierShiftsController` yêu cầu quyền `PAYMENTS:Update`. Do đó, tài khoản thực hiện UAT nhóm Thu ngân phải là tài khoản đã được cấp `PAYMENTS:Update` theo RBAC hiện hành (ví dụ `MANAGER` hoặc tài khoản thu ngân được An cấu hình đúng quyền). Không khẳng định cơ chế khóa `pg_advisory_xact_lock` đã được nghiệm thu đầy đủ chỉ từ thao tác UI đơn luồng.

| Mã TC | Nội dung kiểm thử | Điều kiện ban đầu (Precondition & Fixture) | Các bước thao tác | Kết quả mong đợi (Expected Result) | Ánh xạ tham chiếu E2E (Không phải UAT) | Trạng thái UAT người dùng thật (Staging) |
|---|---|---|---|---|---|---|
| **UAT-CS-01** | Đăng nhập và kiểm tra quyền thu ngân | Tài khoản có `PAYMENTS:Read` + `PAYMENTS:Update` | Đăng nhập → vào `/payments` | Truy cập thành công `/payments`, không lỗi 403, panel **Ca Thu ngân** hiển thị live (không có banner prototype) | Tham chiếu `W9-01` (Local & Staging) | `NOT RUN — WAITING FOR USER PARTICIPANT` |
| **UAT-CS-02** | Mở ca thu ngân với tiền đầu ca (`OpeningFloatVnd`) | Chưa có ca `Open` đang mở | Nhập `OpeningFloatVnd` (VD: `1.500.000 ₫`) + ghi chú → bấm **Mở ca thu ngân** | `POST /api/cashier-shifts/open` trả `201`, trạng thái chuyển `Đang mở ca`, hiển thị quỹ đầu ca chính xác | Tham chiếu E2E: W9-01 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-03** | Thu tiền mặt tại quầy | Có ca đang mở và đơn cần thanh toán thử nghiệm | Ghi nhận thanh toán `Cash` thử nghiệm cho đơn đặt phòng | Giao dịch `Completed`, doanh thu tiền mặt trong ca tăng đúng số tiền thu | Tham chiếu E2E: Flow 06 & Payments | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-04** | Ghi nhận chuyển khoản (nếu phù hợp) | Có ca đang mở và đơn thanh toán VietQR/Chuyển khoản thử nghiệm | Quan sát giao dịch chuyển khoản hoàn tất | Doanh thu chuyển khoản ghi nhận riêng, **không cộng sai** vào quỹ tiền mặt dự kiến trong két | Tham chiếu E2E: BE unit tests (`14/14`) & Flow 04 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-05** | Phê duyệt và chi trả hoàn tiền (D23) | Có yêu cầu hoàn tiền `Pending` thử nghiệm | Vào tab **Yêu cầu hoàn tiền** → **Phê duyệt** → nhập mã chứng từ → **Xác nhận Đã Chi Trả** | Hoàn tiền chuyển `Đã hoàn tiền/Đã chi trả`, ghi nhận đúng số tiền hoàn | Tham chiếu E2E: Flow 08 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-06** | Chống thao tác / chi hoàn trùng lặp | Đã hoàn tất chi trả ở `UAT-CS-05` hoặc thử mở ca thứ 2 khi đang mở ca | Kiểm tra lại nút phê duyệt/chi trả hoặc thử gửi yêu cầu trùng | Nút chi trả trùng bị ẩn/chặn; Backend chặn mở 2 ca trùng nhau | Tham chiếu E2E: Flow 08 & BE concurrency tests | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-07** | Đối chiếu tiền mặt dự kiến (`ExpectedCashVnd`) | Ca đang mở có phát sinh giao dịch | Bấm **Đóng ca / Chốt két** → kiểm tra công thức hiển thị | `ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd` khớp dữ liệu | Tham chiếu E2E: W9-01 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-08** | Kiểm đếm tiền thực tế (`ActualCountedCashVnd`) | Modal đóng ca đang mở | Nhập số tiền kiểm đếm thực tế vào ô `ActualCountedCashVnd` | Ô nhập nhận đúng định dạng VND, không chấp nhận số âm | Tham chiếu E2E: W9-01 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-09** | Kiểm tra chênh lệch cuối ca (`VarianceVnd`) | Đã nhập `ActualCountedCashVnd` | Quan sát giá trị `VarianceVnd` hiển thị realtime | `VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd` hiển thị đúng dấu dương/âm/bằng 0 | Tham chiếu E2E: W9-01 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-10** | Đóng ca và kiểm tra lưu lịch sử | Đã xác nhận kiểm đếm | Bấm **Xác nhận Đóng ca** → reload trang `/payments` | `POST /api/cashier-shifts/{id}/close` trả `200`, ca chuyển `Closed` và xuất hiện trong bảng **Lịch sử Ca Thu ngân** sau reload | Tham chiếu E2E: W9-01 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-CS-11** | Xem trước và in hóa đơn A4 *(không thay thế phần nghiệm thu tài chính của Nguyên)* | Có đơn `CheckedOut` đã phát hành bản ghi `Invoices` | Mở nút **In hóa đơn** → kiểm tra bố cục A4 và nút **Gửi Email** | Modal `<app-invoice-print-modal>` hiển thị đủ thông tin hóa đơn, tổng tiền, sẵn sàng in/gửi PDF | Tham chiếu E2E: W9-04 *(Local SMTP `sent: false`)* | `BLOCKED — STAGING PREREQUISITES` |

### 2.3. Nhóm 3 — Buồng Phòng (Housekeeper — Viewport Mobile `375×812`)

| Mã TC | Nội dung kiểm thử | Điều kiện ban đầu (Precondition & Fixture) | Các bước thao tác | Kết quả mong đợi (Expected Result) | Ánh xạ tham chiếu E2E (Không phải UAT) | Trạng thái UAT người dùng thật (Staging) |
|---|---|---|---|---|---|---|
| **UAT-HK-01** | Đăng nhập `HOUSEKEEPER` không bị `/forbidden` | Tài khoản `HOUSEKEEPER` gắn chi nhánh `CN-Q1` | Đăng nhập trên màn hình `375×812` → vào `/housekeeping` | Vào thẳng `/housekeeping`, không bị chuyển hướng `/forbidden`, không phát sinh lỗi HTTP `403` | Tham chiếu E2E: Flow 07 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-02** | Nhận thông báo SignalR realtime | Mở song song phiên Lễ tân & phiên Buồng phòng | Lễ tân check-out 1 phòng `CheckedIn`; quan sát màn hình Buồng phòng (không F5) | Buồng phòng tự động cập nhật danh sách công việc mới qua SignalR trong vài giây, chuông báo hiển thị trạng thái `Trực tiếp` | Tham chiếu E2E: Flow 11 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-03** | Tự tiếp nhận công việc (`Claim`) | Có task dọn phòng `Pending` chưa gán người | Bấm **Tự nhận việc phòng {room}** | Gọi `/claim` thành công (`200`), task gắn tên nhân viên hiện tại | Tham chiếu E2E: Flow 07 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-04** | Chuyển trạng thái `Dirty → Cleaning` (`Start`) | Đã claim task ở `UAT-HK-03` | Bấm **Bắt đầu dọn phòng {room}** | Gọi `/start` thành công (`200`), trạng thái chuyển `Đang dọn` (`Cleaning`) | Tham chiếu E2E: Flow 07 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-05** | Chuyển trạng thái `Cleaning → Clean` (`Complete`) | Task đang ở trạng thái `Cleaning` | Bấm **Hoàn tất sạch phòng {room}** | Gọi `/complete` thành công (`200`), task hoàn tất, phòng chuyển `Available` (`Sẵn sàng`) | Tham chiếu E2E: Flow 07 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-06** | Đồng bộ trạng thái giữa các màn hình | Hoàn tất `UAT-HK-05` | Lễ tân mở `/rooms` hoặc `/reservations` kiểm tra phòng vừa dọn | Phòng hiển thị trạng thái `Sẵn sàng` đồng nhất, có thể check-in | Tham chiếu E2E: Flow 07 & Flow 11 | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-07** | Kiểm tra quy tắc `BR-HK01` (khoảng đệm 30 phút) | Phòng vừa check-out hoặc đặt sát giờ | Kiểm tra thông tin turnover buffer 30 phút / phòng `Dirty` bị chặn check-in sớm | Backend chặn nhận phòng khi phòng đang `Dirty`, đảm bảo khoảng đệm dọn phòng ≥ 30 phút | Tham chiếu E2E: Backend rule & Flow 06 negative check | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-08** | Khả năng thao tác trên Mobile `375×812` | Viewport `375×812` trên Chrome/Mobile | Cuộn trang, mở bộ lọc, bấm các nút nhận/bắt đầu/hoàn tất việc trên `/housekeeping` | `scrollWidth <= clientWidth` (`0px` tràn ngang), nút dễ bấm, không bị cắt chữ | Tham chiếu E2E: W9-05 (`375/375`, `0px`) | `BLOCKED — STAGING PREREQUISITES` |
| **UAT-HK-09** | Kiểm tra phân quyền `HOUSEKEEPER` | Đăng nhập `HOUSEKEEPER` | Kiểm tra không truy cập được dữ liệu tài chính/đặt phòng trái quyền | Không gửi request 403 trái quyền ở nền, chặn truy cập chức năng ngoài phạm vi | Tham chiếu E2E: Flow 07 & RBAC 114/114 | `BLOCKED — STAGING PREREQUISITES` |

### 2.4. Bảng Ghi Nhận Kết Quả Thực Tế UAT Người Dùng (Dành Cho Phiên Thực Tế)

> **Trạng thái hiện tại:** `WAITING FOR HUMAN PARTICIPANTS` *(0 lượt người dùng thật đã thực hiện; giữ trống tuyệt đối, không điền dữ liệu giả)*.

| Test Case ID | Participant Code | Vai trò | Môi trường | Ngày giờ | Fixture | Actual Result | Trạng thái (`PASS`/`FAIL`/`BLOCKED`/`NOT RUN`) | Bug ID | Evidence | Nhận xét người dùng |
|---|---|---|---|---|---|---|---|---|---|---|
| `UAT-REC-01..09` | *(Chưa có)* | Lễ tân | Staging | *(Chưa chạy)* | `[E2E-W10]` sẵn sàng | *(Chưa có dữ liệu)* | `WAITING FOR HUMAN PARTICIPANTS` | — | — | — |
| `UAT-CS-01..11` | *(Chưa có)* | Thu ngân | Staging | *(Chưa chạy)* | `[E2E-W10]` sẵn sàng | *(Chưa có dữ liệu)* | `WAITING FOR HUMAN PARTICIPANTS` | — | — | — |
| `UAT-HK-01..09` | *(Chưa có)* | Buồng phòng | Staging (`375×812`) | *(Chưa chạy)* | `[E2E-W10]` sẵn sàng | *(Chưa có dữ liệu)* | `WAITING FOR HUMAN PARTICIPANTS` | — | — | — |

### 2.5. Kiểm chứng Kỹ thuật Hệ thống 29/29 Ca Nghiệp vụ 3 Vai trò trên Staging (`sha-776a48088e28`)

> **Tách biệt minh bạch:** Mục này ghi nhận kết quả **kiểm chứng kỹ thuật tự động trên Staging `sha-776a48088e28`** (ngày `17/12/2026`, `02:01–02:04 +07:00`, đối chiếu chi tiết tại `docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md`), xác nhận toàn bộ **29/29 tiêu chí kỹ thuật chức năng** của 3 vai trò vận hành hoạt động chính xác trên môi trường thật; hoàn toàn tách riêng với bảng người dùng thật ở Mục `2.4`.

#### A. Vai trò Lễ tân (`Receptionist` — `9 / 9` tiêu chí kỹ thuật PASS)

| Mã ca | Kết quả kỹ thuật | Bằng chứng thực thi trực tiếp trên Staging (`sha-776a48088e28`) |
|---|---|---|
| `UAT-REC-01` | **TECHNICAL PASS** | Playwright `W8-06` & `W8-10`: `e2e.receptionist@hotelsaas.local` đăng nhập `/auth/login?portal=admin`, gán đúng ngữ cảnh chi nhánh `MAIN` (`1552b7f4-...`) với tập quyền `Receptionist`. |
| `UAT-REC-02` | **TECHNICAL PASS** | Playwright `W8-06`: Mở modal **Tạo đặt phòng mới**, chọn `[E2E-W10] Deluxe Test`, giờ động `Asia/Ho_Chi_Minh`, bấm **Kiểm tra & Tính giá** trả `GET /api/reservations/availability` `HTTP 200` và danh sách phòng sạch khả dụng. |
| `UAT-REC-03` | **TECHNICAL PASS** | Playwright `W8-06` (`25.4s`): Tạo đơn walk-in từ UI thành công (`POST /api/reservations` `HTTP 201`), sinh mã `RES-*` và hiển thị ngay trên bảng `/reservations`. |
| `UAT-REC-04` | **TECHNICAL PASS** | Playwright `W8-12` (`4.4s`) & `W9-02` (`3.8s`): Mở `/guests`, tra cứu khách (gồm khách không SĐT `e2e.w10.nophone@example.test`), xem lịch sử lưu trú và lưu bền vững CCCD/Quốc tịch/VIP vào PostgreSQL 17. |
| `UAT-REC-05` | **TECHNICAL PASS** | Playwright `W8-06`: Tick xác nhận đối chiếu giấy tờ tùy thân và bấm **Xác nhận nhận phòng** (`POST /check-in` `HTTP 200`), đơn chuyển `CheckedIn`. |
| `UAT-REC-06` | **TECHNICAL PASS** *(SIMULATED)* | Playwright `W9-03` (`4.7s`) + kiểm chứng vòng đời PR `#68-#69` trên đơn `RES-BDU79U` (Phòng `101`, `MOCK-UAT-REC06`): trước check-in `smartLockPin = null`; sau `POST /check-in` (`200`) cấp PIN 6 số (`smartLockStatus = "Active"`); `POST /smart-lock/regenerate` (`200`) đổi mã PIN mới; `POST /smart-lock/revoke` (`200`) thu hồi về `Revoked` (`smartLockPin = null`); nhật ký `SmartLockAccessLog` chỉ lưu `******`. |
| `UAT-REC-07` | **TECHNICAL PASS** | Playwright `W8-12` & `W9-02`: Bật cờ Blacklist hiển thị ngay `blacklist-warning-banner` trong hồ sơ và huy hiệu `guest-blacklist-badge` trên danh bạ khách sau khi tải lại trang. |
| `UAT-REC-08` | **TECHNICAL PASS** | Playwright `W8-06` & `W8-11` (`RES-RFESC7` / `W10-105`): Bấm **Trả phòng** (`POST /check-out` `HTTP 200`), đơn chuyển `CheckedOut` (`Đã trả phòng`), phòng chuyển `Dirty` và phát sự kiện tạo việc buồng phòng. |
| `UAT-REC-09` | **TECHNICAL PASS** | Playwright `W8-09` (`7.8s`) & `W8-10` (`2.7s`): Truy cập `/platform-users` bị điều hướng về `/forbidden`; gọi `GET /api/rooms` kèm `X-Property-Id` sang chi nhánh `E2E-W10-B` (`6caa258f-...`) bị chặn `HTTP 403 ERR_PROPERTY_FORBIDDEN`. |

#### B. Vai trò Thu ngân (`Cashier` / `MANAGER` có `PAYMENTS:Update` — `11 / 11` tiêu chí kỹ thuật PASS)

| Mã ca | Kết quả kỹ thuật | Bằng chứng thực thi trực tiếp trên Staging (`sha-776a48088e28`) |
|---|---|---|
| `UAT-CS-01` | **TECHNICAL PASS** | Playwright `W9-01` (`4.6s`): Đăng nhập `e2e.manager@hotelsaas.local` vào `/payments`, không phát sinh `403`, panel Ca Thu ngân hiển thị trực tiếp (`cashier-shift-prototype-banner = 0`). |
| `UAT-CS-02` | **TECHNICAL PASS** | Playwright `W9-01` & ca `SH-20261216-04`: `POST /api/cashier-shifts/open` trả `HTTP 201`, ghi nhận chính xác tiền quỹ đầu ca (`1.500.000 ₫` / `1.000.000 ₫`). |
| `UAT-CS-03` | **TECHNICAL PASS** | Playwright `W8-06` & `RES-BDU79U`: Ghi nhận thanh toán tiền mặt (`Cash`) trạng thái `Completed`, cập nhật đúng vào tổng thu tiền mặt của ca. |
| `UAT-CS-04` | **TECHNICAL PASS** | Playwright `W8-04` (`2.6s`, `RES-G5U2WD` `240.000 ₫` VietQR SePay): Giao dịch chuyển khoản tự động xác nhận đơn, ghi nhận riêng kênh chuyển khoản và không cộng sai vào quỹ tiền mặt dự kiến trong két. |
| `UAT-CS-05` | **TECHNICAL PASS** | Playwright `W8-08` (`5.0s`, `RES-J4F9UE`): Phê duyệt yêu cầu hoàn tiền D23 (`POST /approve` `200`) và xác nhận chi trả kèm mã chứng từ (`POST /confirm-payout` `200`). |
| `UAT-CS-06` | **TECHNICAL PASS** | Playwright `W8-08` xác nhận ẩn/khóa hoàn toàn nút duyệt và chi trả lại sau khi hoàn tất; kiểm chứng API gọi mở ca lần 2 khi `SH-20261216-04` đang mở bị chặn `HTTP 409 ERR_CASHIER_SHIFT_ALREADY_OPEN`. |
| `UAT-CS-07` | **TECHNICAL PASS** | Playwright `W9-01`: Modal chốt két hiển thị `expected-cash-value` khớp công thức `OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd`. |
| `UAT-CS-08` | **TECHNICAL PASS** | Playwright `W9-01` & ca `SH-20261216-04`: Nhập tiền mặt kiểm đếm thực tế (`ActualCountedCashVnd`) định dạng VND hợp lệ. |
| `UAT-CS-09` | **TECHNICAL PASS** | Playwright `W9-01` & ca `SH-20261216-04`: `computed-variance-value` hiển thị tức thời `VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd = 0 ₫`. |
| `UAT-CS-10` | **TECHNICAL PASS** | Playwright `W9-01` & ca `SH-20261216-04`: `POST /api/cashier-shifts/{id}/close` trả `HTTP 200`, đóng modal và lưu lịch sử ca `Closed` bền vững. |
| `UAT-CS-11` | **TECHNICAL PASS** | Playwright `W9-04` (`8.1s`): Mở nút **In hóa đơn** cho đơn `CheckedOut`, hiển thị tờ hóa đơn A4 (`#invoice-print-modal-sheet`) và gửi email PDF thực tế qua Gmail SMTP (`HTTP 200`, `hasPdfAttachment: true`, `sent: true`). |

#### C. Vai trò Buồng phòng (`Housekeeper` Mobile `375×812` — `9 / 9` tiêu chí kỹ thuật PASS)

| Mã ca | Kết quả kỹ thuật | Bằng chứng thực thi trực tiếp trên Staging (`sha-776a48088e28`) |
|---|---|---|
| `UAT-HK-01` | **TECHNICAL PASS** | Playwright `W8-07` (`3.9s`) & `W8-11`: Tài khoản `e2e.housekeeper@hotelsaas.local` đăng nhập thẳng vào `/housekeeping`, không bị chuyển hướng `/forbidden`, `0` lỗi `403`. |
| `UAT-HK-02` | **TECHNICAL PASS** | Playwright `W8-11` (`10.1s`): Chuông thông báo hiển thị `Trực tiếp`; khi Lễ tân trả phòng `RES-RFESC7` (`W10-105`), phiên Buồng phòng tự động nhận tín hiệu SignalR và làm mới danh sách không cần tải lại trang. |
| `UAT-HK-03` | **TECHNICAL PASS** | Playwright `W8-07`: Bấm **Tự nhận việc phòng 101** (`POST /claim` `HTTP 200`), gán nhiệm vụ cho `e2e.housekeeper@hotelsaas.local`. |
| `UAT-HK-04` | **TECHNICAL PASS** | Playwright `W8-07`: Bấm **Bắt đầu dọn phòng 101** (`POST /start` `HTTP 200`), trạng thái chuyển `Dirty → Cleaning`. |
| `UAT-HK-05` | **TECHNICAL PASS** | Playwright `W8-07`: Bấm **Hoàn tất sạch phòng 101** (`POST /complete` `HTTP 200`), trạng thái phòng chuyển `Cleaning → Clean` (`Sẵn sàng`). |
| `UAT-HK-06` | **TECHNICAL PASS** | Sau khi `W8-07` hoàn tất dọn sạch Phòng `101`, Lễ tân tra cứu `/api/reservations/availability` thấy Phòng `101` ở trạng thái `Clean` khả dụng và thực hiện check-in đơn `RES-BDU79U` (`HTTP 200`) đồng bộ tức thời. |
| `UAT-HK-07` | **TECHNICAL PASS** | Quy tắc `BR-HK01` đã xác minh trực tiếp trên Staging: gọi `POST /check-in` vào phòng đang `Dirty` bị Backend chặn `HTTP 409 Conflict` kèm thông báo yêu cầu hoàn thành dọn phòng trước khi nhận phòng. |
| `UAT-HK-08` | **TECHNICAL PASS** | Playwright `W9-05` (`11.9s`): Kiểm định viewport `375×812` trên `/housekeeping` và 5 tuyến liên quan đạt `scrollWidth = 375px <= clientWidth = 375px` (`0px` tràn ngang, `0` lỗi console). |
| `UAT-HK-09` | **TECHNICAL PASS** | Kiểm chứng biên quyền RBAC của `e2e.housekeeper@hotelsaas.local`: `GET /api/housekeeping` trả `HTTP 200`, trong khi `GET /api/payments` và `GET /api/invoices` đều bị từ chối `HTTP 403 Forbidden`. |

---

## 3. Kế Hoạch & Biểu Mẫu Đo Thời Gian Nghiệp Vụ (KPI-01 & KPI-02)

> **Trạng thái hiện tại:** `KPI MEASUREMENT NOT RUN — WAITING FOR PARTICIPANTS`
> **Quy định bắt buộc:** Không sử dụng thời gian thực thi của Playwright (`5.7s` hay `3.8s`) thay cho thời gian thao tác của người dùng thực tế. Không thay đổi mốc bắt đầu/kết thúc sau khi đã nhìn thấy kết quả. Ghi nhận đầy đủ cả các lượt không hoàn thành hoặc vượt ngưỡng.

### 3.1. Phương Pháp Đo Thống Nhất

| Tiêu chí | **KPI-01 — B2C Tìm kiếm & Giữ phòng trực tuyến** | **KPI-02A — Lễ tân Nhận phòng (Check-in)** | **KPI-02B — Lễ tân Trả phòng (Check-out)** |
|---|---|---|---|
| **Mục tiêu đề tài** | **`≤ 180 giây`** (không quá 3 phút) | **`≤ 120 giây`** (không quá 2 phút) | **`≤ 120 giây`** (không quá 2 phút) |
| **Vai trò thực hiện** | Khách hàng B2C *(có thể phối hợp dùng chung nhóm B2C với Nguyên)* | Lễ tân (`RECEPTIONIST`) | Lễ tân (`RECEPTIONIST`) |
| **Thiết bị & Môi trường** | Trình duyệt Desktop/Mobile trên Staging `https://luxustay.duckdns.org/` | Trình duyệt Desktop (`1440×900`) trên Staging | Trình duyệt Desktop (`1440×900`) trên Staging |
| **Điểm bắt đầu (`Start`)** | Trang `/booking` đã tải xong, người tham gia bắt đầu nhập địa điểm/ngày/số khách | Trang `/reservations` đã tải xong, người tham gia nhận mã đơn/tên khách cần nhận phòng | Trang `/reservations` đã tải xong, người tham gia nhận mã đơn/số phòng cần trả phòng |
| **Các bước nghiệp vụ** | Chọn tỉnh/ngày/khách → Tìm kiếm → Chọn khách sạn → Chọn hạng phòng → Nhập thông tin khách → Bấm **Xác nhận giữ phòng ngay** | Tìm đơn đặt phòng → Mở thao tác **Nhận phòng** → Kiểm tra thông tin & tick xác nhận giấy tờ → Bấm **Xác nhận nhận phòng** | Tìm đơn đang lưu trú → Mở thao tác **Trả phòng** → Kiểm tra công nợ/thu đủ (nếu có) → Bấm **Hoàn tất trả phòng** |
| **Điểm kết thúc (`End`)** | Hệ thống xác nhận giữ phòng 15 phút thành công và chuyển sang màn hình trạng thái/VietQR *(không tính thời gian mở app ngân hàng chuyển tiền)* | Giao diện hiển thị trạng thái đơn đã chuyển `Đang lưu trú` (`CheckedIn`) | Giao diện hiển thị trạng thái đơn đã chuyển `Đã trả phòng` (`CheckedOut`) |
| **Xử lý lỗi / không hoàn thành** | Ghi `Completed = No`, vẫn giữ dòng dữ liệu trong bảng thống kê và ghi rõ lỗi ở cột Notes | Ghi `Completed = No` và nguyên nhân trở ngại | Ghi `Completed = No` và nguyên nhân trở ngại |

### 3.2. Biểu Mẫu Thu Thập Số Liệu Thực Tế (Ẩn Danh `P01`, `P02`, ...)

| Participant | KPI (`KPI-01` / `KPI-02-CheckIn` / `KPI-02-CheckOut`) | Start (`HH:mm:ss`) | End (`HH:mm:ss`) | Seconds | Completed (`Yes`/`No`) | Target (s) | Result (`PASS`/`FAIL`/`INCOMPLETE`) | Notes / Trở ngại |
|---|---|---|---|---:|---|---:|---|---|
| *(Chưa có lượt đo thực tế)* | — | — | — | — | — | — | `NOT RUN` | Chờ Staging & người tham gia thực tế |

### 3.3. Bảng Tổng Hợp Thống Kê KPI (Sẽ Tự Động Điền Sau Khi Có Số Liệu Thật)

| Chỉ tiêu | Tổng lượt đo | Hoàn thành | Chưa hoàn thành | Min (s) | Max (s) | Mean (s) | Median (s) | Tỷ lệ đạt mục tiêu | Trạng thái |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **KPI-01 (`≤ 180s`)** | `0` | `0` | `0` | N/A | N/A | N/A | N/A | N/A | `KPI MEASUREMENT NOT RUN — WAITING FOR PARTICIPANTS` |
| **KPI-02 Check-in (`≤ 120s`)** | `0` | `0` | `0` | N/A | N/A | N/A | N/A | N/A | `KPI MEASUREMENT NOT RUN — WAITING FOR PARTICIPANTS` |
| **KPI-02 Check-out (`≤ 120s`)** | `0` | `0` | `0` | N/A | N/A | N/A | N/A | N/A | `KPI MEASUREMENT NOT RUN — WAITING FOR PARTICIPANTS` |
