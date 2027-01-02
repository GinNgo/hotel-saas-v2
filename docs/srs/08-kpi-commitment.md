# Chỉ số KPI Nghiệp vụ, Bộ 19 Metric Nghiệm thu & Bản Cam kết Sản phẩm

> **Tài liệu:** `SRS-08` | **Phiên bản:** `2.1` | **Cập nhật:** `17/12/2026` (Đồng bộ chính thức Đề tài 578 theo mốc `origin/main @ 433d1ba`, `origin/develop @ 8544de46`)  
> **Ánh xạ Rubric:** `TC1` Mức 5 (`>= 5` KPI định lượng), `TC2.5` - `TC2.7` và Hồ sơ Cam kết Sản phẩm của Nhóm 3 Thành viên  
> **Tài liệu tham chiếu liên quan:** [`../reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md`](../reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [`../reports/MUC-TIEU-DE-TAI-578-HCMUTE.md`](../reports/MUC-TIEU-DE-TAI-578-HCMUTE.md) · [`../team/ROADMAP-CHI-TIET-3-THANH-VIEN.md`](../team/ROADMAP-CHI-TIET-3-THANH-VIEN.md)

---

## 1. Hệ thống 19 Chỉ số Đo lường & Nghiệm thu Sản phẩm (`M01` - `M19`)

Nhóm chuẩn hóa toàn bộ các chỉ tiêu nghiệp vụ (`K1..K8`) và chỉ tiêu kỹ thuật/chất lượng (`D1..D5`, `NFR-01..09`) thành **19 Metric định lượng (`M01` - `M19`)** có ngưỡng đạt/trượt và phương pháp thu thập bằng chứng rõ ràng:

### 1.1. Nhóm Metric Nghiệp vụ, Trải nghiệm Người dùng & Giao diện (`M01` - `M08`)

| Mã Metric | Ánh xạ KPI | Chỉ tiêu cam kết | Ngưỡng nghiệm thu | Phương pháp đo kiểm thực chứng |
| :---: | :---: | :--- | :--- | :--- |
| **`M01`** | `KPI-01` (`K2`) | Thời gian tìm kiếm đến giữ phòng B2C | `<= 3 phút` (`180 giây`) / lượt | Bấm giờ thực tế `>= 10` lượt người dùng thật trên Staging (không dùng thời gian chạy script tự động) |
| **`M02`** | `KPI-02` (`K1`) | Thời gian Nhận phòng & Trả phòng tại quầy | Check-in `<= 2 phút` (`120s`); Check-out `<= 2 phút` (`120s`) | Bấm giờ tách riêng từng thao tác trong phiên UAT vai trò Lễ tân trên Staging |
| **`M03`** | `K3` (`BR-TURN01`) | Độ chính xác tồn phòng & đệm dọn phòng 30 phút | Khớp `>= 99%`; `0` ca đặt vi phạm đệm `30 phút` | Đối chiếu chéo lịch phòng B2C, sơ đồ PMS và truy vấn chỉ đọc trên PostgreSQL 17 |
| **`M04`** | `K5` | Tỷ lệ hoàn thành tác vụ UAT đa vai trò | `>= 85%` tác vụ hoàn thành đúng | Thực nghiệm UAT trên 4 vai trò: Khách đặt phòng B2C, Lễ tân, Thu ngân, Nhân viên buồng phòng |
| **`M05`** | `KPI-05` (`K6`) | Điểm khả năng sử dụng hệ thống (`SUS`) | Trung bình **`>= 68 / 100`** (mục tiêu `>= 80`) | Khảo sát 10 câu hỏi Likert 1-5 chuẩn Brooke (1996) với `>= 10` người tham gia độc lập, ẩn danh PII |
| **`M06`** | `K8` | Thời gian xử lý nhiệm vụ buồng phòng thử nghiệm | `<= 30 phút` từ khi sinh việc đến khi `Clean` | Đối chiếu dấu thời gian `CreatedAtUtc -> StartedAtUtc -> CompletedAtUtc` trên khung nhìn di động `375x812` |
| **`M07`** | `K7` | Tỷ lệ chuyển đổi đặt phòng trong phiên UAT | `>= 60%` phiên tìm kiếm hợp lệ có đơn `Confirmed` | Thống kê tỷ lệ phiên thử nghiệm B2C hoàn tất xác nhận thanh toán trên tổng phiên tìm kiếm hợp lệ |
| **`M08`** | `NFR-06/07` | Đáp ứng di động `375x812`, WCAG 2.1 AA & Song ngữ | `0px` tràn ngang; đạt WCAG AA phạm vi quét; `100%` test `VI/EN` PASS | Quét `axe-core` (đã nâng tương phản `5,48:1`), kiểm thử viewport `375x812` và `22/22` bài test `I18nService` |

### 1.2. Nhóm Metric Hiệu năng, Vận hành, Bảo mật & Kiểm thử Tự động (`M09` - `M19`)

| Mã Metric | Ánh xạ NFR/KPI | Chỉ tiêu cam kết | Ngưỡng nghiệm thu | Phương pháp đo & Trạng thái kỹ thuật hiện tại |
| :---: | :---: | :--- | :--- | :--- |
| **`M09`** | `KPI-04` (`K4`) | Hiệu năng tải chuẩn `50 VUs` (`k6 load` ~6 phút) | Province `P95 <= 300 ms`; Search `P95 <= 300 ms`; `0%` `5xx` | `public-search.k6.js` trên Staging (đạt `112,98 ms` & `106,47 ms`; tách bạch rõ phản hồi `HTTP 429`) |
| **`M10`** | `NFR-01` | Độ ổn định tải cao `100 VUs` (`k6 stress` ~5 phút) | Province `P95 < 200 ms`, **`P99 < 400 ms`**; Search `P95 < 800 ms`; `0%` `5xx` | Sau tối ưu cache byte UTF-8 (`d2bec82`), Staging đạt `P95 = 54,09 ms`, **`P99 = 213,66 ms`** |
| **`M11`** | `NFR-01` | Hiệu năng SignalR `NotificationHub` & Webhook IPN | Negotiate `P95 < 100 ms`; Join `P95 < 200 ms`; IPN `P95 < 300 ms` | Staging `50/100 VUs`: **`25.544` phiên WS**, **`100%` chặn chéo chi nhánh** (đang tối ưu ngưỡng WAN P95) & `vnpay-checkout-ipn.k6.js` |
| **`M12`** | `NFR-04` | Triển khai tự động & Quay lui khôi phục VPS | `/health`, `/health/ready`, `/grafana/api/health` trả `HTTP 200` | Pipeline `cd-vps.yml` (`49908891432`) lên `luxustay.duckdns.org`, diễn tập `deploy.sh --rollback` & `pg_dump`/`pg_restore` |
| **`M13`** | `NFR-03` | Cách ly dữ liệu Đa doanh nghiệp & Đa chi nhánh | `100%` truy cập trái phép bị từ chối (`401`/`403`/`404`) | `CrossBranchSecurityE2ETests` (`7/7`), RBAC Matrix (`114/114`), CD `isolation-gate` (`35/35`), SignalR guard (`25.533/25.533` chặn chéo) |
| **`M14`** | `NFR-09` | Chống đặt trùng phòng & Thu/Chi hoàn tiền kép | `0` ca đặt trùng; `0` giao dịch ghi thu hoặc hoàn tiền lặp | Khóa `pg_advisory_xact_lock`, D23 (`15/15`), idempotency (`75/75`), SePay thật `2.000 đ` HTTP `200` (`RES-FZETVH`, `SH-20261216-01` lệch `0 đ`) |
| **`M15`** | `NFR-03` | Vệ sinh bảo mật, che PIN/CCCD & đóng cổng nội bộ | `0` secret Git; **`0` lỗ hổng npm/NuGet**; `/metrics` & `/swagger` trả `403`; `0` lộ PIN rõ | `gitleaks`, `0` npm (`vite@8.3.8`) & `0` NuGet vulns, `Caddyfile` chặn `403`, B2C Zero-PIN & `MaskedPin` (`PR #68-#69`) |
| **`M16`** | `BR-AI01` | Độ tin cậy AI Smart Search & Cơ chế dự phòng | `100%` gợi ý khớp dữ liệu DB thật; `100%` ca lỗi AI trả `rule-fallback` | Tích hợp `gemini-3.5-flash-lite` bám dữ liệu PostgreSQL + kiểm thử nhánh fallback xác định |
| **`M17`** | `D3` | Cổng kiểm thử hồi quy tự động trên CI | Build sạch `0` lỗi; `100%` bài kiểm thử hồi quy PASS | GitHub Actions `ci.yml` (`49908891430` / `49905308765`): **`1.135 / 1.135`** BE (`952` App + `1` Dom + `182` WebApi) + **`1.195 / 1.195`** FE (`91` files) |
| **`M18`** | `D1` (`NFR-08`) | Độ bao phủ mã nguồn các phân hệ cốt lõi | **`>= 70%`** Line Coverage trên 4 nhóm phân hệ lõi | **Backend Coverlet đạt `81,18%` Line (`4/4` phân hệ `>= 70%`)**, Branch `60,19%`; Frontend **Vitest V8** triển khai Tuần 11 |
| **`M19`** | `TC2.5` | Kiểm thử đầu cuối trình duyệt Playwright E2E | Thực thi trọn bộ **`3` tệp spec (`17` kịch bản)** | Staging **`17/17` PASS** (`111,98s`); GitHub Actions `playwright-e2e.yml` Run `49879749018` & Run `49910468251` (`success`) |

---

## 2. Phạm vi 15 Nhóm Chức năng Bàn giao Chính thức

Toàn bộ các nhóm chức năng dưới đây đã được hiện thực trong mã nguồn (`origin/main @ 433d1ba`) và đưa vào phạm vi kiểm thử nghiệm thu của đồ án:

| Mã nhóm | Nhóm chức năng sản phẩm | Trạng thái mã nguồn (`main @ 433d1ba`) |
| :---: | :--- | :---: |
| **`FG-01`** | Quản trị đa doanh nghiệp (`Tenant`), đa chi nhánh (`Property`) và cách ly dữ liệu Fail-Closed | Đã hoàn thành (`[Implemented]`) |
| **`FG-02`** | Xác thực Gói A (đăng nhập hợp nhất Email/Username/SĐT, `rememberMe`, Google GIS, khôi phục mật khẩu Email + Firebase SMS OTP, Dual-Verification) | Đã hoàn thành (`[Implemented]`) |
| **`FG-03`** | Phân quyền Bitmask RBAC 3 tầng (`19` chức năng x `7` hành động) và ủy quyền hỗ trợ kỹ thuật Zero-Trust (`D24` `SupportAccessGrant`) | Đã hoàn thành (`[Implemented]`) |
| **`FG-04`** | Quản lý danh mục hạng phòng, phòng vật lý, bảng giá thuê giờ / qua đêm có lịch sử kiểm toán và chính sách phụ thu | Đã hoàn thành (`[Implemented]`) |
| **`FG-05`** | Cổng khám phá B2C theo danh mục hai cấp gồm 34 tỉnh/thành và 3.321 đơn vị cấp xã, bản đồ Leaflet/OpenStreetMap và bộ lọc thời gian thực | Đã hoàn thành (`[Implemented]`) |
| **`FG-06`** | Báo giá 5 phút, giữ phòng trực tuyến **15 phút** (xác thực OTP `RES-Q366VG` `***9786` hoặc thẻ khách đã đăng nhập / đặt hộ) và quét thu hồi giữ chỗ quá hạn | Đã hoàn thành (`[Implemented]`) |
| **`FG-07`** | Nghiệp vụ quầy Lễ tân: đặt phòng nội bộ / Walk-in, Check-in, Check-out, kiểm soát đệm dọn phòng tối thiểu **30 phút** | Đã hoàn thành (`[Implemented]`) |
| **`FG-08`** | Điều phối Buồng phòng thời gian thực (`Dirty -> Cleaning -> Clean`, tự nhận việc trên di động `375x812`) qua SignalR `NotificationHub` | Đã hoàn thành (`[Implemented]`) |
| **`FG-09`** | Thanh toán B2C chọn **cọc `30%` (`DATCOC`)** hoặc **toàn bộ `100%` (`THANHTOAN`, `PreferFullPayment`)** qua **VietQR + đối soát tự động SePay Webhook** (`OverrideAmountVnd=2000` trên Staging); **VNPay** giới hạn Sandbox kỹ thuật | Đã hoàn thành (`[Implemented]`) |
| **`FG-10`** | Quản lý Ca thu ngân (`CashierShift`), xuất hóa đơn PDF A4 gắn mã QR `360x360` (`INV-20261216-RES-X3YB5P`, MST `0318928374`, VAT 8%), gửi Gmail SMTP (`sent: true`) và duyệt hoàn tiền `D23` | Đã hoàn thành (`[Implemented]`) |
| **`FG-11`** | Hồ sơ khách hàng CRM tập trung cấp chuỗi (`GuestProfile`: lịch sử lưu trú, chi tiêu, gắn nhãn `VIP` và cảnh báo `Blacklist`) | Đã hoàn thành (`[Implemented]`) |
| **`FG-12`** | Khóa phòng thông minh **mô phỏng phần mềm** (`SmartLockDevice` `MockVirtual`, `ISmartLockLifecycleService`, `HasSmartLock`, **B2C Zero-PIN** & chỉ cấp PIN khi `CheckedIn` tại quầy PMS, `SmartLockAccessLog` `MaskedPin`) | Đã hoàn thành (`[Implemented - Simulated]`) |
| **`FG-13`** | Quản lý gói thuê bao SaaS (`Subscription`, hạn ngạch phòng/chi nhánh/nhân sự), khuyến mãi, tích điểm thành viên và đánh giá lưu trú (`GuestReview`) | Đã hoàn thành (`[Implemented]`) |
| **`FG-14`** | Ứng dụng AI với `gemini-3.5-flash-lite`: AI Smart Search tiếng Việt, AI Concierge và gợi ý giá động có bước xác nhận quản lý + `rule-fallback` | Đã hoàn thành (`[Implemented]`) |
| **`FG-15`** | Đa ngôn ngữ `VI/EN`, giao diện LuxeStay v3 Dark/Light đạt chuẩn tương phản WCAG 2.1 AA, CI/CD tự động lên VPS và cụm giám sát PLG | Đã hoàn thành (`[Implemented]`) |

---

## 3. Ranh giới Phạm vi & Các Hạng mục Giới hạn Chủ động

Để bảo đảm tính trung thực học thuật và tập trung chiều sâu kỹ thuật cho kiến trúc SaaS cốt lõi, nhóm xác định rõ các giới hạn phạm vi sau:
1. **Không đồng bộ hai chiều với sàn OTA bên ngoài** (Booking.com, Agoda, Traveloka).
2. **Không phát triển ứng dụng di động Native (iOS/Android)** và **không hỗ trợ chế độ ngoại tuyến (Offline mode)**; người dùng thao tác trên ứng dụng Web Responsive (`375x812` đến Desktop).
3. **Khóa phòng thông minh (`SmartLock`) giới hạn ở mức mô phỏng phần mềm (`MockVirtual`)**, không kết nối phần cứng khóa cửa vật lý.
4. **Cổng VNPay giới hạn trong môi trường Sandbox và kiểm thử kỹ thuật**; luồng đối soát chuyển khoản trực tuyến chính thức thực hiện qua **VietQR + SePay Webhook**.
5. **Trí tuệ nhân tạo (`gemini-3.5-flash-lite`) chỉ đóng vai trò tìm kiếm, tư vấn và đề xuất tham khảo** dựa trên dữ liệu Backend; không tự động thay đổi bảng giá hoặc quyết định giao dịch tài chính khi chưa có xác nhận của người có thẩm quyền.

---

## 4. Khung Cam kết Thực hiện Đồ án của Nhóm 3 Thành viên

```text
========================================================================
                 BẢN CAM KẾT SẢN PHẨM & CHỈ SỐ NGHIỆM THU
========================================================================
  Mã & Tên đề tài : 578 - Nền tảng Quản lý Khách sạn Đa chi nhánh theo
                    Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)
  Đơn vị          : Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm
                    Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE)
  Giảng viên HD   : ThS. Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)
  Kho mã nguồn    : https://github.com/GinNgo/hotel-saas-v2
  Môi trường thực : https://luxustay.duckdns.org

  Nhóm thực hiện cam kết bàn giao & kiểm chứng trung thực:
  1. 15 nhóm chức năng nghiệp vụ & nền tảng SaaS (FG-01 đến FG-15).
  2. Bộ 19 Metric định lượng (M01 đến M19) với bằng chứng kiểm thử thật.
  3. Độ bao phủ kiểm thử tự động >= 70% trên 4 nhóm phân hệ cốt lõi.
  4. Pipeline CI/CD tự động >= 4 chặng, triển khai VPS & giám sát PLG.
  5. Thực nghiệm người dùng thật đa vai trò & khảo sát SUS >= 10 người.

  Danh sách thành viên cam kết (Đúng 3 thành viên):
  1. Ngô Võ Tuấn An     - MSSV: 24TX810001 (Nhóm trưởng / GitHub: GinNgo)
  2. Nguyễn Khôi Nguyên - MSSV: 24TX810011 (Thành viên  / GitHub: khoinguyen1310)
  3. Trần Trọng Tân     - MSSV: 24TX810025 (Thành viên  / GitHub: trantrongtan096)
========================================================================
```

---

*Tài liệu này thuộc bộ hồ sơ Đặc tả Yêu cầu Phần mềm (SRS), phục vụ Tiêu chí Rubric `TC1` Mức 5 và đối chiếu nghiệm thu cuối kỳ tại Chương 9 Báo cáo Tốt nghiệp.*
