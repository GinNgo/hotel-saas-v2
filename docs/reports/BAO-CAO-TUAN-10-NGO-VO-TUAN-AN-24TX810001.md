**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO CÁ NHÂN TUẦN 10 - NGÔ VÕ TUẤN AN

- **Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)
- **GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
- **Sinh viên thực hiện:** Ngô Võ Tuấn An (Nhóm trưởng) - MSSV `24TX810001`
- **Tài khoản GitHub:** [GinNgo](https://github.com/GinNgo) (`90098665+GinNgo@users.noreply.github.com`)
- **Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)
- **Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)
- **Thời gian báo cáo:** `10/12/2026 - 16/12/2026` *(khóa sổ đối chứng rạng sáng `17/12/2026 UTC+7`)*
- **Mốc triển khai trực tuyến trên VPS Staging:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) ([PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124), [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780), image bất biến `sha-776a48088e28`)
- **Mốc tích hợp mã nguồn và báo cáo trên `develop`:** [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae) ([PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71); đóng kỳ qua `PR #72 -> develop` và `PR #73 -> main`)

---

## 1. Tóm tắt phạm vi công việc Tuần 10

Trong Tuần 10, em đảm nhiệm vai trò nhóm trưởng, trực tiếp xử lý các điểm nghẽn hạ tầng và dữ liệu trên môi trường Staging để mở khóa nghiệm thu thực tế cho cả nhóm: khắc phục lỗi khởi tạo Firebase Admin trên VPS và nghiệm thu lại ca giữ phòng `AC1.2`; bổ sung mã QR cùng Mã số thuế dự phòng trên hóa đơn PDF, thực hiện giao dịch chuyển khoản thật `2.000 ₫` qua ACB VietQR/SePay, gửi hóa đơn PDF qua Gmail SMTP và chốt ca thu ngân lệch `0 ₫`; phát hiện và tái cấu trúc bảo mật chu trình `SmartLock` để tuyệt đối không lộ mã PIN trên trang công khai B2C; nâng cấp trải nghiệm đăng nhập hợp nhất, giữ phòng cho tài khoản đã đăng nhập, lựa chọn đặt cọc `30%` hoặc thanh toán `100%`, tương phản màu WCAG 2.1 AA; vá sạch các lỗ hổng thư viện NuGet và npm (`vite@8.3.8`), chuyển ảnh cơ sở Docker sang `mirror.gcr.io`, đồng bộ 26 tệp hồ sơ `SRS/SDD`, kiểm toán độ bao phủ `M18` và tích hợp `--no-ff` toàn bộ nhánh công việc của ba thành viên.

---

## 2. Chi tiết công việc đã thực hiện và kiểm chứng

### 2.1. Khắc phục lỗi Firebase Admin trên Staging và nghiệm thu lại ca giữ phòng `AC1.2` ([`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53))

- **Chẩn đoán nguyên nhân gốc:** Ở lần chạy ngày `13/12/2026`, ca `AC1.2` xác thực OTP trên trình duyệt thành công nhưng khi gọi `POST /api/public/bookings/hold` thì nhận lỗi *"Dịch vụ xác thực Firebase chưa được khởi tạo trên máy chủ."* Kiểm tra trên VPS cho thấy thiếu tệp `/opt/hotel-saas/secrets/firebase-adminsdk.json` và tệp `deploy/docker-compose.staging.override.yml` chưa đồng bộ mount `/app/secrets:ro` kèm `FIREBASE_CONFIG_PATH`.
- **Bản sửa hạ tầng và mã nguồn:**
  - Cấp tệp khóa dịch vụ vào `/opt/hotel-saas/secrets/firebase-adminsdk.json` trên VPS với quyền `0400` cho UID `1654:1654` (giữ hoàn toàn ngoài Git, Docker image và log CI/CD); chạy kiểm tra chỉ đọc bằng `docker exec hotelsaas-backend-api` đạt `exit 0`.
  - Đồng bộ `deploy/docker-compose.staging.override.yml`, bổ sung cơ chế xác minh dự phòng chữ ký JWT `RS256` qua bộ khóa công khai Google JWKS trong `FirebaseAuthService.cs`, tách bạch mã lỗi hạ tầng `HTTP 503` với lỗi token `HTTP 401` và viết bổ sung unit test bao phủ các nhánh biên.
- **Kết quả chạy lại `AC1.2` trên Staging (`Anantara Hoi An Resort -> Garden View Balcony Room`, Phòng `203`, `1.850.000 ₫`, cọc `555.000 ₫`, giữ nguyên lịch sử lỗi ngày `13/12`):**
  - Lượt 1 (`15/12/2026 00:52:43 UTC+7`, SĐT đuôi `***5751`): `POST /api/public/bookings/hold` trả `HTTP 201 Created`, sinh đơn **`RES-R6NF7V`** (`459f03a5-e170-44f6-b06d-214c68539e28`), trạng thái `PendingPayment`, `smartLockPin: null`, thời hạn giữ chỗ `01:07:43 UTC+7` (`899,98 giây` = `15 phút 00 giây`), minh chứng tại [01-quote-before-otp.png](evidence/ac1-2026-12-14/01-quote-before-otp.png) và [02-hold-pending-payment-RES-R6NF7V.png](evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png).
  - Lượt 2 (`16/12/2026 15:01:51 UTC+7`, đúng số thử Firebase Việt Nam đuôi `***9786`): sinh đơn **`RES-Q366VG`** (`65a33aea-8d42-4392-acc8-7468a171d0c3`), trạng thái `PendingPayment`, `smartLockPin: null`, hết hạn lúc `15:16:51 UTC+7` (`899,98 giây` = `15 phút 00 giây`), dừng đúng trước bước thanh toán.

### 2.2. Hóa đơn PDF nhúng mã QR + MST `0318928374`, Gmail SMTP, đối soát VietQR `2.000 ₫` và đóng ca thu ngân ([`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b), [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07d9cc096593c96527501756db7887f9b49), [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b5354946229083ae691424a8726379c7c76a24d))

- Từ phản hồi kiểm thử ngày `12/12/2026` của Nguyễn Khôi Nguyên trên hóa đơn `INV-20261211-RES-65KMN7` (thiếu mã QR ở đơn tại quầy và thiếu Mã số thuế), em cập nhật `ReportExportService.cs`, `CheckOutReservationCommandHandler.cs` và `IssueOfficialInvoiceCommandHandler.cs` để sinh URL QR cho cả đơn trực tuyến (`?token=...`) và đơn tại quầy (`?code=RES-...`), kế thừa Mã số thuế từ `PrintTemplateConfigs.TaxNumber` (`0318928374`) và áp thuế suất `VAT 8%`.
- Triển khai bộ chọn phạm vi thanh toán B2C gồm **Đặt cọc giữ chỗ 30%** (`DATCOC RES...`) và **Thanh toán toàn bộ 100%** (`THANHTOAN RES...`) tại [PR #66](https://github.com/GinNgo/hotel-saas-v2/pull/66) -> [PR #67](https://github.com/GinNgo/hotel-saas-v2/pull/67), hỗ trợ quy đổi giao dịch demo `2.000 ₫` trên Staging có ghi dấu kiểm toán `[DEMO_OVERRIDE:2000->...]` trong `TransactionRef` (khi tắt cờ trên Production sẽ hạch toán `1:1`).
- **Kết quả đối chứng thực tế trên PostgreSQL 17 Staging và Loki (`sha-776a48088e28`):**
  - **Chuyển khoản thật `2.000 ₫` qua ACB (`***647`) & SePay Webhook:** Đơn `RES-FZETVH` nhận webhook `POST /api/webhooks/sepay` trả `HTTP 200` trong `290,01 ms` (`CorrelationId = req-eab6ffeb419b43b8b0463169b5bd1037`), ghi bản ghi `Payments` mã `SEPAY-107989009` (`Status = Completed`, `Amount = 2.000 ₫`), phát SignalR và chuyển đơn sang `Confirmed`.
  - **Hóa đơn chính thức `INV-20261216-RES-X3YB5P` (1 trong 3 hóa đơn `Issued` trên DB Staging):** Ghi nhận đầy đủ `PropertyTaxCode = "0318928374"`, `Subtotal = 740.741 ₫`, `TaxRate = 8%`, `TaxAmount = 59.259 ₫`, `GrandTotal = 800.000 ₫`, `Balance = 0 ₫`. Tệp PDF xuất qua API đạt `41.350 bytes` (`%PDF-1.7`) có đối tượng ảnh QR `360x360 px` mã hóa đường dẫn `?code=RES-X3YB5P` (không lộ `lookupToken`), minh chứng tại [finance-invoice-pdf-qr-INV-20261216-RES-X3YB5P.png](evidence/week10/finance-invoice-pdf-qr-INV-20261216-RES-X3YB5P.png).
  - **Gửi email hóa đơn đính kèm PDF qua Gmail SMTP:** `POST /api/invoices/send-email` trả `HTTP 200` (`sent: true`, `hasPdfAttachment: true`, `CorrelationId = req-6ad1378f8147404994a959e480cb54d3`), khớp dòng log Loki gửi tới `ng***@gmail.com` qua `smtp.gmail.com:587`.
  - **Chốt ca thu ngân `SH-20261216-01`:** Quỹ đầu ca `1.500.000 ₫`, tiền mặt `1.598.000 ₫`, chuyển khoản SePay `2.000 ₫` (tách riêng khỏi tiền mặt trong két), kiểm đếm thực tế `3.098.000 ₫`, **`VarianceVnd = 0 ₫`**.

### 2.3. Tái cấu trúc bảo mật `SmartLock`: Không lộ mã PIN trên cổng B2C, chỉ cấp khi Check-in tại quầy ([`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19), [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68))

- Khi quét chuyển khoản thật `2.000 ₫` cho đơn `RES-FZETVH` ngày `16/12/2026`, em phát hiện giao diện tra cứu công khai `/booking/status/:token` tự động sinh và hiển thị mã PIN mở cửa 6 chữ số ngay sau khi đặt cọc trực tuyến, dù khách chưa làm thủ tục đối chiếu CCCD/Hộ chiếu tại quầy lễ tân và phòng chưa đăng ký thiết bị khóa.
- Em xây dựng `SmartLockLifecycleService` cùng bộ test hồi quy `SmartLockLifecycleRegressionTests.cs`: loại bỏ hoàn toàn trường PIN khỏi mọi DTO/giao diện công khai B2C và khỏi webhook thanh toán; khóa chặt việc cấp mã PIN vào thao tác **Check-in** tại cổng nội bộ PMS trên phòng có bản ghi `SmartLockDevices`, che mặc định dạng `••••••` (chỉ mở xem tạm 15 giây tại quầy khi bàn giao), lưu `MaskedPin` vào `SmartLockAccessLogs` và tự động thu hồi khi **Check-out** hoặc **Cancel/NoShow**. Kiểm tra lại `GET /api/public/bookings/RES-FZETVH` trên Staging xác nhận `"smartLockPin": null`.

### 2.4. Mở khóa toàn bộ dữ liệu Staging cho Playwright `17/17`, cải thiện Auth/Booking UX và WCAG 2.1 AA

- **Gỡ 5 điểm nghẽn cho Playwright E2E và SignalR đa chi nhánh trên Staging:** Sửa lỗi khởi tạo DB rỗng (`BUG-W10-01`) và mở cổng quản trị nền tảng `POST /api/platform/subscriptions/payments/{paymentId}/confirm` tuân thủ cô lập `D24` (`BUG-W10-04`) tại [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b); nâng cấp doanh nghiệp thử nghiệm `Khach San Sai Gon Central Luxury` lên gói **Pro**, bổ sung chi nhánh thứ 2 `E2E-W10-B` và các tài khoản `e2e.housekeeper@hotelsaas.local`, `e2e.guest@hotelsaas.local`; phối hợp cùng Trần Trọng Tân hoàn tất lượt chạy **`17 / 17` (`100%`) Playwright PASS trên Staging** trong `111,98 giây` ([`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), GitHub Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018)) và cùng Nguyễn Khôi Nguyên hoàn tất benchmark SignalR `50/100 VUs` với `25.544` phiên WebSocket không rò rỉ chéo chi nhánh ([`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)).
- **WCAG 2.1 AA, Mobile `375x812` & Auth/Booking UX:** Khắc phục tràn hai nút `44x44px` trên thẻ phòng `/rooms` (`BUG-W10-05`), chồng lấn topbar di động (`BUG-W10-03`), nâng độ tương phản màu huy hiệu/nhãn phụ đạt `>= 4,5:1` và gắn tiêu đề tuyến riêng tại [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) ([PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54)); sửa lỗi `HTTP 500` (`23505`) khi đăng nhập Google OAuth, hợp nhất ô đăng nhập Email/Username/SĐT, khôi phục mật khẩu qua SMS OTP, thêm thẻ giữ phòng tự điền cho hội viên đã xác thực SĐT và bộ biểu trưng/favicon LuxeStay v3 qua chuỗi commit [`3d4c8ed`](https://github.com/GinNgo/hotel-saas-v2/commit/3d4c8ed36a16d08c333a7f5d21c3f079a5611448), [`c9bc203`](https://github.com/GinNgo/hotel-saas-v2/commit/c9bc20346b1d538d863bc7b04b6fb8aee7e62579), [`312d484`](https://github.com/GinNgo/hotel-saas-v2/commit/312d484a7556cb6bbea724c36f0cc89501f8ec37), [`7663f97`](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09), [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b), [`6ef4fa0`](https://github.com/GinNgo/hotel-saas-v2/commit/6ef4fa0d2e51cc8ccf9bf115d3c86561a77e95a9) và [`a1e24cf`](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb).

### 2.5. Bảo mật phụ thuộc (`0` lỗ hổng NuGet & npm), gia cố CI/CD `mirror.gcr.io`, đồng bộ tài liệu và kiểm toán `M18`

- Vá cảnh báo lỗ hổng bắc cầu `NU1903` trên toàn bộ 7 dự án .NET 10 (`dotnet list package --vulnerable --include-transitive` đạt `0` lỗ hổng tại [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b)) và nâng `vite` lên `8.3.8` trong `frontend/package-lock.json` xử lý dứt điểm `GHSA-p4f5-76q4-ffq7` (`npm --prefix frontend audit` đạt `0 vulnerabilities` tại [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b)).
- Chuyển ảnh cơ sở Docker trong `backend/Dockerfile`, `frontend/Dockerfile` và workflow CI/CD sang `mirror.gcr.io` để triệt tiêu lỗi giới hạn kéo ảnh `429 Too Many Requests` từ Docker Hub trên GitHub Actions tại [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5e979e3a0fb41bc53fcae33b8f19c46167).
- Đồng bộ 26 tệp tài liệu kỹ thuật `SRS`, `SDD`, `Test Plan`, chuẩn hóa tên GVHD `ThS. Huỳnh Xuân Phụng` và sửa toàn bộ 29 liên kết nội bộ bị gãy (`0 / 260` link gãy) tại [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488a41ede64167862754030e2e1c63a382d0) ([PR #64](https://github.com/GinNgo/hotel-saas-v2/pull/64) -> [PR #65](https://github.com/GinNgo/hotel-saas-v2/pull/65)); trích xuất báo cáo độ bao phủ `M18` từ Cobertura XML tại [COVERAGE-M18-BACKEND-WEEK10.md](COVERAGE-M18-BACKEND-WEEK10.md) (`81,18%` Line Coverage đạt `4/4` phân hệ `>= 70%`; `60,19%` Branch Coverage).

---

## 3. Kết quả kiểm chứng tự động và đóng góp Git trong Tuần 10

| Hạng mục kiểm chứng | Nguồn xác nhận | Kết quả thực tế |
| :--- | :--- | :--- |
| **Backend Build & Security (.NET 10)** | [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) (`26a9307`) | **PASS** - `0` lỗi, `0` cảnh báo, `0` lỗ hổng NuGet (kể cả bắc cầu) |
| **Backend Automated Tests (xUnit + PG 17)** | [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) & `49899001523` | **`1.135 / 1.135` PASS** (`952` Application + `1` Domain + `182` WebApi; `+61` bài so với Tuần 09) |
| **Độ bao phủ Backend `M18` (4 phân hệ lõi)** | [COVERAGE-M18-BACKEND-WEEK10.md](COVERAGE-M18-BACKEND-WEEK10.md) | **Line: `81,18%` (`4/4 >= 70%`, ĐẠT)** · Branch: `60,19%` (`3.965 / 6.588`) |
| **Frontend Build, Vitest & npm audit** | [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) (`vite@8.3.8`) | **PASS** - `0` lỗi, **`1.195 / 1.195` Vitest PASS** trên `91` file (`+240` bài), **`0` lỗ hổng npm** |
| **Playwright E2E trên Staging (`17` ca)** | [PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md](uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md) | **`17 / 17` (`100%`) PASS** trong `111,98s` + GitHub Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) (`success`) |
| **Đóng góp Git cá nhân Tuần 10** | `git shortlog -sne --no-merges 94e6fc9..HEAD` | **`21` commit non-merge** của `GinNgo` trên tổng `47` commit toàn nhóm (`An 21`, `Nguyên 2`, `Tân 24`); điều phối chuỗi PR `--no-ff` `PR #51`..`#73` |

---

## 4. Các hạng mục chuyển tiếp sang Tuần 11 (`17/12 - 25/12/2026`)

1. Thực hiện quét bảo mật động `OWASP ZAP Baseline` trên `https://luxustay.duckdns.org` (`M15`) và diễn tập khôi phục thảm họa `pg_dump`/`pg_restore` kết hợp `deploy/vps-rolling-update.sh --rollback` để đo thực nghiệm `RTO/RPO` (`M12`).
2. Xây dựng bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring` cho quản trị viên nền tảng kết nối trực tiếp dữ liệu sức khỏe dịch vụ, độ trễ API, nhật ký lỗi và hạn mức AI/SePay.
3. Phối hợp cùng Trần Trọng Tân và Nguyễn Khôi Nguyên tổ chức phiên nghiệm thu người tham gia thật trên Staging để thu biên bản `29` ca UAT người dùng, đồng hồ bấm giờ `KPI-01`/`KPI-02` và tối thiểu `10` phiếu khảo sát `SUS` hợp lệ.
4. Hoàn thiện Báo cáo Hội đồng 9 chương theo Mẫu 5 Khoa CNTT và kiểm tra tỷ lệ trùng lặp/đạo văn đạt ngưỡng `<= 20%` trong khung thời gian `17/12 - 25/12/2026` theo [KE-HOACH-CHI-TIET-TUAN-11.md](../team/KE-HOACH-CHI-TIET-TUAN-11.md).
