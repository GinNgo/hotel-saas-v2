# KỊCH BẢN & HƯỚNG DẪN CHATGPT THAO TÁC TEST WEB TỰ ĐỘNG (UAT E2E)
## Hệ thống: Hotel SaaS Platform v2 — LuxeStay (`https://luxustay.duckdns.org`)

> **Vai trò của bạn (ChatGPT Operator / Browser Agent):**
> Bạn là **Chuyên viên Kiểm thử Người dùng cuối (UAT Tester)** thực hiện thao tác trực tiếp trên trình duyệt tại địa chỉ **`https://luxustay.duckdns.org`**.
> Hãy chạy lần lượt từng kịch bản bên dưới, chụp ảnh màn hình / ghi nhận kết quả thực tế (`PASS` / `FAIL` / `BLOCKED`), ghi lại mọi lỗi hiển thị UI, lỗi tiếng Việt, lỗi Console hoặc mã lỗi `req-...` (nếu có).

---

## 1. Thông tin môi trường & Dữ liệu Test

### 1.1. Địa chỉ Web
- **Trang chủ đặt phòng B2C:** `https://luxustay.duckdns.org/booking`
- **Trang đăng ký tài khoản mới:** `https://luxustay.duckdns.org/auth/register`
- **Trang đăng nhập khách hàng (B2C):** `https://luxustay.duckdns.org/auth/login`
- **Trang đăng nhập quản trị / khách sạn (PMS / Admin):** `https://luxustay.duckdns.org/auth/login?portal=admin`
- **Trang kiểm tra sức khỏe API:** `https://luxustay.duckdns.org/health/ready`
- **Trang Grafana Tiếng Việt (nếu đã bật):** `https://luxustay.duckdns.org/grafana/`

### 1.2. Dữ liệu Đăng ký tài khoản mới (Dùng cho TC-01 -> TC-04)
> *Lưu ý bảo mật: Nếu người vận hành cần bản sao điền sẵn giá trị thật để chạy test nội bộ, hãy lưu thành `CHATGPT-WEB-UAT-TEST-PLAYBOOK.local.md` (đã được Git bỏ qua).*
- **Họ và tên:** `<TEST_USER_FULL_NAME>`
- **Email đăng ký mới:** `<TEST_USER_EMAIL>`
- **Số điện thoại xác thực OTP:** `<TEST_USER_PHONE>` *(định dạng quốc tế Firebase: `<TEST_USER_PHONE_E164>`)*
- **Mật khẩu tài khoản mới:** `<TEST_USER_PASSWORD>`
- **Mã OTP test Firebase (nếu số đã khai báo trong Test Phone Numbers):** `<OTP_TEST>` *(hoặc để người dùng tự nhập mã xác thực).*

### 1.3. Bộ tài khoản Demo có sẵn trên Staging (Mật khẩu chung: `<STAGING_DEMO_PASSWORD>`)
| Vai trò | Email | Cổng đăng nhập |
| :--- | :--- | :--- |
| **SuperAdmin** | `<SUPERADMIN_EMAIL>` | `/auth/login?portal=admin` |
| **Owner (Chủ chuỗi)** | `<OWNER_EMAIL>` | `/auth/login?portal=admin` |
| **Manager (2 chi nhánh)** | `<MANAGER_BOTH_EMAIL>` | `/auth/login?portal=admin` |
| **Staff (1 chi nhánh)** | `<STAFF_SINGLE_EMAIL>` | `/auth/login?portal=admin` |
| **Lễ tân (`RECEPTIONIST`)** | `<RECEPTIONIST_SGN_EMAIL>` | `/auth/login?portal=admin` |
| **Khách VIP (B2C)** | `<GUEST_VIP_EMAIL>` | `/auth/login` |

---

## 2. Quy tắc thực hiện cho ChatGPT
1. **Không tự bịa kết quả:** Nếu bước nào bị chặn bởi CAPTCHA, hộp thư Gmail riêng tư hoặc mã SMS thật gửi về điện thoại, hãy **tạm dừng và để người dùng tự nhập mã xác thực).
2. **Kiểm tra kỹ 4 yếu tố trên mọi trang:**
   - Ảnh tải đầy đủ (không có ảnh vỡ / broken image).
   - Tiền tệ định dạng VND chuẩn (`₫`, dấu phân cách hàng nghìn).
   - Tiếng Việt tự nhiên, không sót key kỹ thuật thô hoặc chữ lỗi font.
   - Không có lỗi `400/403/500` bất thường; nếu gặp lỗi, chép lại **`Mã tra cứu: req-...`** hiển thị trên toast.
3. Sau khi chạy xong, xuất **Bảng tổng hợp kết quả PASS / FAIL** ở mục 4.

---

## 3. Danh sách 12 Kịch bản Test (Thực hiện tuần tự)

### NHÓM A — TẠO TÀI KHOẢN MỚI BẰNG EMAIL & XÁC THỰC SỐ ĐIỆN THOẠI OTP

#### TC-01: Đăng ký tài khoản khách hàng mới bằng Email (`<TEST_USER_EMAIL>`)
1. Mở `https://luxustay.duckdns.org/auth/register`.
2. Điền:
   - **Họ và tên:** `<TEST_USER_FULL_NAME>`
   - **Email:** `<TEST_USER_EMAIL>`
   - **Mật khẩu:** `<TEST_USER_PASSWORD>` (và Xác nhận mật khẩu nếu có)
3. Nhấn nút **Đăng ký**.
4. **Kiểm tra PASS:**
   - Hiển thị thông báo thành công yêu cầu kiểm tra email xác thực (`200/201`).
   - *(Test âm tính)* Thử đăng ký lặp lại cùng email `<TEST_USER_EMAIL>` -> hệ thống phải báo lỗi email đã tồn tại (`409 Conflict`).

#### TC-02: Xác thực Email qua liên kết `/confirm-email?token=...`
1. Yêu cầu người dùng mở Gmail `<TEST_USER_EMAIL>`, tìm thư **"Xác thực email tài khoản - LuxeStay"** (gửi từ `LuxeStay Hospitality Group`) và dán link hoặc bấm nút **"Xác thực tài khoản ngay ->"**.
2. Truy cập link `/confirm-email?token=...`.
3. Đăng nhập tại `/auth/login` bằng `<TEST_USER_EMAIL>` / `<TEST_USER_PASSWORD>`.
4. **Kiểm tra PASS:**
   - Trang `/confirm-email` báo xác thực email thành công.
   - Đăng nhập thành công vào hệ thống, mở `/booking/profile` thấy thông tin tài khoản và trạng thái Email đã xác thực.

#### TC-03: Xác thực & gắn Số điện thoại `<TEST_USER_PHONE>` (Firebase Phone OTP)
1. Khi đang đăng nhập `<TEST_USER_EMAIL>`, truy cập `https://luxustay.duckdns.org/booking/profile`.
2. Nhấn nút **Xác thực số điện thoại** để mở hộp thoại OTP.
3. Nhập số điện thoại **`<TEST_USER_PHONE>`** (hoặc `<TEST_USER_PHONE_E164>`) -> nhấn **Gửi mã OTP**.
4. *(Test âm tính)* Thử nhập mã OTP sai **`<OTP_INVALID>`** -> xác nhận hệ thống từ chối và báo lỗi.
5. Nhập mã OTP đúng (**`<OTP_TEST>`** nếu là số test Firebase, hoặc để người dùng tự nhập mã SMS trên máy `<TEST_USER_PHONE>`) -> nhấn **Xác nhận**.
6. **Kiểm tra PASS:**
   - Xác thực thành công (`POST /api/auth/verify-phone-firebase` trả `200`).
   - Hồ sơ hiển thị SĐT `<TEST_USER_PHONE_E164>` kèm badge **Đã xác thực SĐT**.

#### TC-04: Đăng nhập trực tiếp bằng Số điện thoại OTP & Chống trùng SĐT
1. Đăng xuất khỏi `<TEST_USER_EMAIL>`.
2. Mở `/auth/login` -> chọn phương thức **Đăng nhập bằng Số điện thoại OTP**.
3. Nhập **`<TEST_USER_PHONE>`** -> nhập OTP -> xác nhận.
4. **Kiểm tra PASS:**
   - Đăng nhập thẳng vào đúng tài khoản `<TEST_USER_EMAIL>` (không tạo tài khoản trùng).

---

### NHÓM B — TRẢI NGHIỆM ĐẶT PHÒNG B2C & THANH TOÁN VIETQR (SEPAY)

#### TC-05: Tìm kiếm 34 Tỉnh/Thành & Bộ lọc thông minh (`/booking`, `/booking/explore`)
1. Mở `https://luxustay.duckdns.org/booking`.
2. Chọn địa điểm theo **34 tỉnh/thành** (VD: `TP. Hồ Chí Minh` hoặc `Lâm Đồng / Đà Lạt`), chọn ngày nhận/trả, số khách -> nhấn **Tìm kiếm**.
3. Trên `/booking/explore`, thử chuyển bộ lọc loại hình thuê (**Theo ngày / Qua đêm / Theo giờ**) và bật chế độ **Bản đồ (Split Map)**.
4. **Kiểm tra PASS:**
   - Danh sách khách sạn hiển thị ảnh thật đầy đủ, giá VND chuẩn, lọc hoạt động mượt, không lỗi Console.

#### TC-06: Xem chi tiết cơ sở, Giữ chỗ 15 phút & Thanh toán VietQR-Only
1. Bấm vào 1 khách sạn từ kết quả tìm kiếm -> mở `/booking/properties/:slug`.
2. Chọn 1 hạng phòng còn trống -> nhấn **Đặt phòng ngay** sang `/booking/hold`.
3. Điền thông tin khách lưu trú, bấm **Giữ phòng / Tiếp tục thanh toán**.
4. **Kiểm tra PASS:**
   - Đồng hồ đếm ngược 15 phút hiển thị rõ ràng.
   - Bước thanh toán **chỉ hiển thị duy nhất** phương thức **Chuyển khoản VietQR 24/7 (Tự động xác nhận qua SePay)** — không còn 2 nút gây rối *"Tiền mặt tại khách sạn (15 phút)"* hay *"Chuyển khoản thủ công"*.
   - Mã QR hiển thị đúng số tiền, nội dung chuyển khoản chứa mã đơn `RES...`.
   - *(Nếu người dùng quét chuyển khoản thật hoặc test webhook)*: Mở `/booking/status/:token` kiểm tra trạng thái tự chuyển `Confirmed`, hiển thị Mã xác nhận & nút xem hóa đơn.

---

### NHÓM C — VẬN HÀNH PMS KHÁCH SẠN (OWNER / LỄ TÂN / THU NGÂN)

#### TC-07: Chủ khách sạn cấu hình Ngân hàng & SePay API Key riêng cho từng cơ sở (`/policies`)
1. Đăng nhập tại `/auth/login?portal=admin` bằng **`<OWNER_EMAIL>` / `<STAGING_DEMO_PASSWORD>`**.
2. Chọn 1 chi nhánh trên thanh Header -> mở menu **Chính sách & In ấn (`/policies`)**.
3. Kiểm tra ô chọn ngân hàng gợi ý **17 ngân hàng VietQR** (`ACB`, `MB`, `VCB`...), ô **SePay Webhook API Key riêng**, badge trạng thái và nút **Sao chép URL Webhook** (`/api/webhooks/sepay/{propertyId}`).
4. Thử bấm nút **Sao chép URL Webhook**.
5. **Kiểm tra PASS:**
   - Hiển thị toast **"Đã sao chép URL Webhook SePay của cơ sở."**.
   - Nếu cơ sở đã lưu Key riêng, sau khi F5 reload trang chỉ hiển thị `"********"` (tuyệt đối không lộ chuỗi key thật).

#### TC-08: Lễ tân tạo Walk-in, Check-in/Check-out & Điều phối Buồng phòng 1 chạm
1. Đăng xuất Owner, đăng nhập **`<RECEPTIONIST_SGN_EMAIL>` / `<STAGING_DEMO_PASSWORD>`**.
2. Mở `/rooms` và `/reservations`:
   - Tạo 1 đơn khách lẻ **Walk-in** (kiểm tra có đủ lựa chọn **Theo ngày**, **Theo giờ**, **Qua đêm**).
   - Thực hiện **Check-in** -> **Check-out**.
3. Mở `/housekeeping` (hoặc ngay trên `/rooms` với phòng trạng thái `Dirty`):
   - Bấm nút điều phối dọn phòng 1 chạm (có thể nhập ghi chú người dọn tùy chọn) -> hoàn tất dọn.
4. **Kiểm tra PASS:**
   - Phòng chuyển trạng thái chuẩn `Available` -> `Occupied` -> `Dirty` -> `Available`.
   - Lễ tân hoàn tất điều phối dọn phòng mà **không cần đăng nhập tài khoản nhân viên buồng phòng**.

#### TC-09: Quầy Thu ngân PMS (`/payments`) — Phương thức gọn, Folio & Báo cáo ca
1. Vẫn bằng tài khoản Lễ tân hoặc Owner, mở `/payments`.
2. Kiểm tra bộ lọc phương thức thanh toán chỉ gọn **Tiền mặt** và **VietQR / Chuyển khoản (SePay)**.
3. Mở Folio của 1 đơn đặt phòng: thử thao tác xác nhận chuyển khoản (để trống ô mã tham chiếu `FT...`) và thu tiền mặt.
4. Mở tab **Báo cáo thu theo ca** (kiểm tra ca `06-14`, `14-22`, `22-06`, hiển thị `totalRefunded` và `netCollected`).
5. **Kiểm tra PASS:**
   - Xác nhận chuyển khoản thành công không bị lỗi bắt buộc nhập mã `FT...`.
   - Số dư Folio cập nhật ngay và mở được phiếu thu in ấn.

#### TC-10: Chủ chuỗi nâng cấp Gói cước SaaS bằng VietQR (`/subscriptions`)
1. Đăng nhập **`<OWNER_EMAIL>` / `<STAGING_DEMO_PASSWORD>`**.
2. Mở `/subscriptions`, xem thông tin gói hiện tại & hạn mức sử dụng.
3. Bấm **Nâng cấp gói** -> kiểm tra màn hình sinh mã VietQR thanh toán gói cước.
4. **Kiểm tra PASS:**
   - Mã QR sinh ra trỏ đúng về tài khoản Platform (`ACB` — `<PLATFORM_BANK_ACCOUNT>` — `<PLATFORM_ACCOUNT_HOLDER>`) với nội dung chuyển khoản chứa mã `SUB...`.

---

### NHÓM D — BẢO MẬT RBAC & QUẢN TRỊ SUPERADMIN / LOGS

#### TC-11: Kiểm tra phân quyền & cô lập đa chi nhánh (RBAC Fail-Closed)
1. Đăng nhập **`<STAFF_SINGLE_EMAIL>` / `<STAGING_DEMO_PASSWORD>`** (hoặc `<RECEPTIONIST_SGN_EMAIL>`).
2. Gõ trực tiếp lên thanh địa chỉ:
   - `https://luxustay.duckdns.org/platform-tenants`
   - `https://luxustay.duckdns.org/platform-users`
   - `https://luxustay.duckdns.org/ops-readiness`
   - `https://luxustay.duckdns.org/audit-logs`
3. **Kiểm tra PASS:**
   - Bị chặn truy cập hoặc tự động chuyển hướng an toàn; không hiển thị bất kỳ dữ liệu quản trị nền tảng hay chi nhánh khác nào.

#### TC-12: SuperAdmin quản trị nền tảng, Audit Logs & Ops Readiness
1. Đăng nhập **`<SUPERADMIN_EMAIL>` / `<STAGING_DEMO_PASSWORD>`** tại `/auth/login?portal=admin`.
2. Kiểm tra lần lượt:
   - `/platform-tenants`: danh sách doanh nghiệp, trạng thái xuất bản.
   - `/platform-users`: danh sách tài khoản hệ thống.
   - `/audit-logs`: thử nút lọc nhanh (Hôm nay / 7 ngày), lọc theo **Chi nhánh / Doanh nghiệp**, lọc danh sách **18 hành động**; kiểm tra cột chi tiết không lộ mật khẩu / API key (đã thay bằng `[REDACTED]`).
   - `/ops-readiness`: kiểm tra banner sức khỏe `/health/ready` hiển thị trạng thái kết nối thực tế và các liên kết mở nhanh Grafana.
   - Thử mở `https://luxustay.duckdns.org/grafana/` (nếu đã kích hoạt observability trên VPS).
3. **Kiểm tra PASS:**
   - Toàn bộ trang tải sạch, dữ liệu thật, không lỗi `500`.

---

## 4. Mẫu Báo cáo Kết quả ChatGPT cần trả về sau khi test

```markdown
| Mã TC | Tên kịch bản | Kết quả (PASS / FAIL / BLOCKED) | Ghi chú / Mã lỗi req-... / Mô tả lỗi UI |
| :--- | :--- | :---: | :--- |
| TC-01 | Đăng ký Email mới (<TEST_USER_EMAIL>) | | |
| TC-02 | Xác thực Email (/confirm-email) | | |
| TC-03 | Xác thực SĐT OTP (<TEST_USER_PHONE>) | | |
| TC-04 | Đăng nhập bằng SĐT OTP | | |
| TC-05 | Tìm kiếm B2C 34 tỉnh & Split Map | | |
| TC-06 | Hold 15p & Thanh toán VietQR-Only | | |
| TC-07 | Cấu hình SePay riêng theo cơ sở (/policies) | | |
| TC-08 | Lễ tân Walk-in, Check-in/out & HK 1 chạm | | |
| TC-09 | Thu ngân PMS Folio & Báo cáo ca (/payments) | | |
| TC-10 | Nâng cấp gói SaaS VietQR (/subscriptions) | | |
| TC-11 | Kiểm tra chặn vượt quyền RBAC | | |
| TC-12 | SuperAdmin Governance, Audit Logs & Ops | | |
```
