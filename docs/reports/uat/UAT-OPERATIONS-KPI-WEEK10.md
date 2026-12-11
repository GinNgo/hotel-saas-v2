# BIÊN BẢN NGHIỆM THU NGHIỆP VỤ VẬN HÀNH (UAT) & KẾ HOẠCH ĐO KPI-01 / KPI-02 — TUẦN 10
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

| Hạng mục | Thông tin |
|---|---|
| **Sinh viên phụ trách** | Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`) |
| **Nhánh làm việc** | `feature/tan-week10-e2e-staging-uat-sus` |
| **Baseline mã nguồn** | `origin/develop @ 973be449df67e0f9a9edb6db59501944824ab63f` |
| **Môi trường UAT mục tiêu** | Staging `https://luxustay.duckdns.org/` |
| **Trạng thái UAT người dùng thật** | **`NOT RUN — WAITING FOR USER PARTICIPANT` & `BLOCKED — PARTIAL STAGING PREREQUISITES`** *(đã tạo 2 tài khoản `MANAGER` & `RECEPTIONIST` cùng dữ liệu `[E2E-W10]` trên Tenant `Khach San Sai Gon Central Luxury`; tài khoản `HOUSEKEEPER` và chi nhánh thứ 2 còn `BLOCKED` do hạn mức Starter `3/3` nhân viên & `1/1` chi nhánh; còn chờ An xử lý `BUG-W10-04`, `BUG-W10-05`, SMTP sandbox và tổ chức phiên người dùng thật)* |
| **Tham chiếu Automated E2E / Technical Dry-Run** | **Local (GĐ1 bảo toàn):** `17 / 17` Playwright PASS • **Staging (`17` ID duy nhất):** `10` Full PASS (`W8-01/02/05/06/09/11/12`, `W9-01/02/05`), `1` Partial PASS (`W8-04`), `1` FAIL (`W9-03` — `BUG-W10-05`), `5` BLOCKED (`W8-03/07/08/10`, `W9-04`) — tổng **`7 / 17` kịch bản chưa đạt Full PASS** |

> **Phân biệt 3 mức kiểm định:**
> 1. **Automated E2E:** Kiểm thử tự động bằng Playwright chạy theo kịch bản định sẵn trên Local (`17/17 PASS`) và Staging (`10` Full PASS / `1` Partial PASS / `1` FAIL / `5` BLOCKED).
> 2. **Technical Dry-Run:** Việc đối chiếu kỹ thuật giữa luồng E2E tự động với nhóm nghiệp vụ để kiểm tra tính sẵn sàng giao diện/API trước khi mời người dùng. Các ánh xạ ở bảng dưới chỉ mang tính tham chiếu kỹ thuật, **không** khẳng định toàn bộ `29` test cases UAT đã được kiểm chứng đầy đủ từng case.
> 3. **User Acceptance Testing (UAT):** Phiên nghiệm thu do người dùng thật thao tác trên Staging và đánh giá chấp nhận. Hiện tại mới đạt **`0 / 29` UAT người dùng thật (`NOT RUN`)** và **`0` lượt đo KPI người dùng thật**; không điền sẵn dữ liệu giả.

---

## 1. Điều Kiện Tiên Quyết Trước Khi Chạy UAT Trên Staging

| STT | Điều kiện | Trạng thái (`11/12/2026`) | Người phụ trách |
|---:|---|---|---|
| 1 | Staging `/health/ready` hoạt động (`database: connected`) | **READY** (`HTTP 200`, kiểm tra lúc `10:06 +07:00`) | An |
| 2 | Tài khoản kiểm thử có xác thực đủ 6 vai trò (Guest verified, Receptionist, Housekeeper, Manager có `PAYMENTS:Update`, Owner, SuperAdmin) | **PARTIAL (`4 / 6` READY)** *(Đã sẵn sàng trên Staging: `Platform Admin`, `Owner B`, `E2E Manager` có `PAYMENTS:127`, `E2E Receptionist`. Còn thiếu: `E2E Housekeeper` bị chặn bởi hạn mức Starter `3/3` nhân viên + `BUG-W10-04`, và `Guest Test` chưa xác thực OTP/SĐT)* | An (đối chiếu `BUG-W10-04` & gói thuê bao) & Tân |
| 3 | Dữ liệu kiểm thử tách biệt `[E2E-W10]` trên Tenant `Khach San Sai Gon Central Luxury` (`IsPublished=false`) | **PARTIAL READY** *(Đã tạo: `RoomType E2E_W10`, bảng giá, `5` phòng `101`/`W10-101..104` gồm sạch và bẩn, `3` đơn đặt phòng, `6` biểu phí phụ thu nhận sớm/trả muộn, `GuestProfile` không SĐT + VIP/Blacklist, `CashierShift` `SH-20261211-01`, `SmartLock MOCK-STG-104`. Còn thiếu: chi nhánh thứ 2 `E2E-W10-B` do Starter `1/1`, hóa đơn đã xuất, hoàn tiền D23)* | An & Tân |
| 4 | Khắc phục lỗi UI nút SmartLock tràn thẻ phòng trên `/rooms` (`BUG-W10-05`) | **OPEN BUG (`W9-03` FAIL trên Staging)** | An / Nguyên |
| 5 | Cấu hình SMTP sandbox & hộp thư nhận thử nghiệm (`E2E_INVOICE_EMAIL`) | **MISSING / BLOCKED** | An |
| 6 | Thống nhất lịch tách biệt khỏi đợt chạy tải k6 của Nguyên | **PENDING COORDINATION** | Nguyên & Tân |
| 7 | Người dùng thật tham gia trải nghiệm (Lễ tân, Thu ngân, Buồng phòng, Khách B2C) | **WAITING FOR PARTICIPANTS** | Tân (phối hợp Nguyên cho B2C) |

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

> **Trạng thái hiện tại:** `NOT RUN — WAITING FOR USER PARTICIPANT` *(0 lượt người dùng thật đã thực hiện; giữ trống tuyệt đối, không điền dữ liệu giả)*.

| Test Case ID | Participant Code | Vai trò | Môi trường | Ngày giờ | Fixture | Actual Result | Trạng thái (`PASS`/`FAIL`/`BLOCKED`/`NOT RUN`) | Bug ID | Evidence | Nhận xét người dùng |
|---|---|---|---|---|---|---|---|---|---|---|
| `UAT-REC-01..09` | *(Chưa có)* | Lễ tân | Staging | *(Chưa chạy)* | *(Chờ An)* | *(Chưa có dữ liệu)* | `NOT RUN — WAITING FOR USER PARTICIPANT` | — | — | — |
| `UAT-CS-01..11` | *(Chưa có)* | Thu ngân | Staging | *(Chưa chạy)* | *(Chờ An)* | *(Chưa có dữ liệu)* | `NOT RUN — WAITING FOR USER PARTICIPANT` | — | — | — |
| `UAT-HK-01..09` | *(Chưa có)* | Buồng phòng | Staging (`375×812`) | *(Chưa chạy)* | *(Chờ An)* | *(Chưa có dữ liệu)* | `NOT RUN — WAITING FOR USER PARTICIPANT` | — | — | — |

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
