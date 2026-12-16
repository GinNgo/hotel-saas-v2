**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 10 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** `10/12/2026 - 16/12/2026` *(khóa sổ đối chứng rạng sáng `17/12/2026 UTC+7`)*  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn & triển khai trực tuyến Tuần 10:**
- **Phiên bản ứng dụng đang vận hành trên VPS Staging:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) - [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) (`4/4` jobs PASS), [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780) (`3/3` jobs PASS, image bất biến `sha-776a48088e28` khớp với `develop` tại [`d273de2`](https://github.com/GinNgo/hotel-saas-v2/commit/d273de242e1e7e8e0622ed8883b49d0b1c038100) qua [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68)).
- **Mốc tích hợp kiểm thử E2E, benchmark SignalR và gia cố CI trên `develop`:** [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae) - gồm [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) ([`e129c96`](https://github.com/GinNgo/hotel-saas-v2/commit/e129c96552ca37a8cb0149ad2f1b2e49399e6ad8), [CI Run 49897402076](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49897402076) `4/4` PASS) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71) ([CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) `4/4` PASS). Bộ báo cáo chính thức, minh chứng và kế hoạch Tuần 11 này được hợp nhất đóng kỳ qua `PR #72 -> develop` và `PR #73 -> main`.

| STT | Họ và tên | MSSV | GitHub | Báo cáo cá nhân Tuần 10 |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) | [BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md](BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) | [BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md](BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) | [BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md](BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md) |

---

## 1. Kết quả thực hiện bốn nhiệm vụ giảng viên hướng dẫn giao cho Tuần 10

### 1.1. Tối ưu bộ nhớ đệm API danh mục tỉnh (`p99 < 400 ms`), chạy lại k6 Load/Stress và kiểm thử tải SignalR `50/100 VUs` (Phụ trách: Nguyễn Khôi Nguyên, phối hợp benchmark cuối kỳ trên `sha-776a48088e28`)

Tại mốc Tuần 09, kịch bản `public-search.k6.js` ở mức stress `100 VUs` ghi nhận độ trễ `p99` của `GET /api/locations/provinces` là **`488,31 ms`**, vượt ngưỡng `400 ms` và dừng với mã thoát `exit 99`.

Ngày `12/12/2026`, Nguyễn Khôi Nguyên triển khai cơ chế lưu đệm phản hồi JSON UTF-8 đã tuần tự hóa cho `GET /api/locations/provinces` trong `LocationsController.cs` tại commit [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c) (hợp nhất qua [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52) tại [`6694aaf`](https://github.com/GinNgo/hotel-saas-v2/commit/6694aafaaaecb9424708119bed08872ed3eb476c), triển khai lên Staging qua [CD Run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111)). Đến rạng sáng `17/12/2026`, sau khi hoàn tất lượt chạy Playwright E2E, nhóm chạy đối chứng lại toàn bộ `signalr-hub.k6.js` (`50 VUs` & `100 VUs`) và `public-search.k6.js` (`100 VUs`) trên bản chốt Staging `sha-776a48088e28` từ máy trạm Windows qua đường truyền mạng dân dụng ([`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)).

#### a. Đối chiếu hiệu năng k6 Public Search trên Staging (`https://luxustay.duckdns.org`)

| Chỉ số đo lường | Tuần 09 (`05/12`, trước cache) | Trước deploy `d2bec82` (`12/12`) | Sau cache `d2bec82` (`12/12`, Linux - [CD 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111)) | Đối chứng cuối kỳ `sha-776a48088e28` (`17/12`, Windows WAN) | Ngưỡng kịch bản | Đánh giá trung thực |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Stress 100 VUs - API tỉnh `p95`** | `108,91 ms` | `265,52 ms` | **`54,09 ms`** | **`185,44 ms`** *(med `36,76 ms`)* | `< 200 ms` | **Đạt ở cả hai lượt sau cache** |
| **Stress 100 VUs - API tỉnh `p99`** | **`488,31 ms`** *(exit 99)* | `510,54 ms` | **`213,66 ms`** *(exit 0)* | **`446,82 ms`** *(exit 99, TTFB `401,52 ms`)* | **`< 400 ms`** | **Đạt tại `d2bec82` (`-56,24%`)**; lượt Windows WAN ngày `17/12` vượt `+46,82 ms` do biến động RTT mạng dân dụng |
| **Stress 100 VUs - Tìm kiếm `p95` / `p99`** | `642,83 ms` / `841,47 ms` | `257,47 ms` / `462,05 ms` | **`292,29 ms` / `376,89 ms`** | **`361,91 ms` / `670,58 ms`** | `< 800 ms` / `< 1.500 ms` | **Đạt** *(nhanh hơn `43,70%` ở `p95` so với Tuần 09)* |
| **Stress 100 VUs - Tổng req / Checks / 5xx** | `15.743` / `100%` / `0%` | `15.655` / `100%` / `0%` | **`15.863` / `100%` / `0%`** | **`15.463` / `100%` / `0,00%`** | Checks `> 99%`, lỗi `< 1%` | **Đạt** *(`600` req HTTP `200`, `92,24%` nhận HTTP `429` đúng giới hạn `120 req/phút/IP`)* |
| **Load 50 VUs - API tỉnh `p95` / `p99`** | `79,86 ms` / Đạt | - | **`112,98 ms` / `299,43 ms`** | - | `< 200 ms` / `< 400 ms` | **Đạt** |
| **Load 50 VUs - Tìm kiếm `p95` / `p99`** | `114,79 ms` / Đạt | - | **`106,47 ms` / `401,60 ms`** | - | `p95 <= 300 ms` (`KPI-04`) | **Đạt** *(`9.153` req, `84,26%` nhận HTTP `429`)* |

- **AI Smart Search Smoke (`5 VUs`, `30 giây`, `AI_SMART_SEARCH=true`, tại `d2bec82`):** `5/5` yêu cầu AI trả HTTP `200`, độ trễ trung bình `1,24 s`, `p95 = 1,40 s`, `315/315` checks đạt, `0%` lỗi HTTP.

#### b. Kiểm thử tải SignalR `NotificationHub` (`Smoke 5 VUs`, `Load 50 VUs`, `Stress 100 VUs`) và cô lập chéo chi nhánh cùng Tenant

Sau khi nâng doanh nghiệp kiểm thử `Khach San Sai Gon Central Luxury` (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`) lên gói `Pro` có 2 chi nhánh hoạt động cùng `TenantId` (`MAIN` và `E2E-W10-B`), kịch bản `scripts/load-tests/signalr-hub.k6.js` kiểm tra đồng thời kết nối `WSS` và yêu cầu chặn tuyệt đối lễ tân thuộc chi nhánh `MAIN` gọi `JoinProperty` sang chi nhánh `E2E-W10-B` (`ERR_PROPERTY_FORBIDDEN`):

| Cấp độ tải SignalR | Tổng phiên WS (`ws_sessions`) | Tỷ lệ kết nối WS thành công (`> 99%`) | Chặn chéo chi nhánh (`== 100%`) | Lỗi HTTP (`< 1%`) | `negotiate` (`med` / `p95`) | `JoinProperty` (`med` / `p95`) | Mã thoát & Ghi chú kỹ thuật |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Smoke (`5 VUs`, `30s`)** | `303` | **`100,00%`** (`303/303`) | **`100,00%`** (`303/303`) | **`0,00%`** | - / **`41,46 ms`** | - / **`95,89 ms`** | `exit 0` - **Đạt toàn bộ ngưỡng** (`1.515/1.515` checks) |
| **Load (`50 VUs`, `6m`)** | **`11.588`** (`32,14/s`) | **`99,98%`** (`11.585/11.587`) | **`100,00%`** (`11.585/11.585`) | **`0,00%`** (`0/11.588`) | `55,27 ms` / `623,31 ms` | `122,00 ms` / `430,00 ms` | `exit 99` - Độ tin cậy & cô lập **Đạt**; `p95` vượt ngưỡng loopback `< 200/150 ms` |
| **Stress (`100 VUs`, `5m`)** | **`13.956`** (`45,81/s`) | **`99,98%`** (`13.948/13.951`) | **`100,00%`** (`13.948/13.948`) | **`0,00%`** (`0/13.957`) | `102,12 ms` / `524,42 ms` | `352,00 ms` / `795,00 ms` | `exit 99` - Độ tin cậy & cô lập **Đạt**; `p95` vượt ngưỡng dưới tải đóng/mở TLS liên tục |

- Tổng cộng qua hai lượt Load và Stress trên `sha-776a48088e28`, hệ thống xử lý **`25.544` phiên WebSocket** với **`0,00%` lỗi HTTP**, **`99,98%` kết nối thành công** và **`100,00%` (`25.533 / 25.533` lượt) chặn truy cập chéo chi nhánh trong cùng một doanh nghiệp** (`0` rò rỉ sự kiện). Lý do `p95` vượt ngưỡng `< 200 ms` / `< 150 ms` được phân tích rõ trong báo cáo: khác với vận hành thật (mỗi ca lễ tân giữ 1 kết nối WebSocket xuyên suốt nhiều giờ), kịch bản k6 đóng và bắt tay lại TLS/WSS kèm 2 truy vấn kiểm tra quyền 4 bảng trên PostgreSQL mỗi `1,2 - 1,7 giây` (`64 - 92` truy vấn RBAC/giây) qua mạng WAN dân dụng. Toàn bộ tệp JSON xuất từ `--summary-export` đã xóa sạch trường token (`"<redacted>"`).
- **Minh chứng:** [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c), [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c762c483b9f56d06aec20f176f837d8884e0), [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a), [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71), [PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md](load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md), [SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

---

### 1.2. Hoàn thiện hóa đơn PDF/QR, gửi email SMTP và đối soát giao dịch VietQR `2.000 đồng` trên Staging (Phụ trách: Ngô Võ Tuấn An, phối hợp Trần Trọng Tân và Nguyễn Khôi Nguyên)

1. **Phát hiện lỗi thực tế và chuỗi bản sửa trên Staging:**
   - Ngày `11-12/12/2026`, nhóm phát hành hai hóa đơn đầu tiên trên Staging (`INV-20261211-RES-65KMN7` và `INV-20261211-RES-FXK2XA`, mỗi đơn `1.040.000 ₫`). Hộp thư kiểm thử nhận được email đính kèm PDF từ `GmailSmtpEmailService`, nhưng Nguyễn Khôi Nguyên phát hiện bản PDF của đơn tại quầy thiếu mã QR tra cứu và thiếu Mã số thuế ([finance-invoice-qr-missing.png](evidence/week10/finance-invoice-qr-missing.png)); đồng thời một lượt gọi thử SePay ngày `11/12` bị từ chối `HTTP 401` do lệch `SEPAY_API_KEY`.
   - Ngô Võ Tuấn An khắc phục tại [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)): nhúng mã QR cho cả đơn trực tuyến (`?token=...`) và đơn tại quầy (`?code=RES-...`), kế thừa Mã số thuế dự phòng từ `PrintTemplateConfigs.TaxNumber` (`0318928374`), đồng bộ `SEPAY_API_KEY` cùng tài khoản ngân hàng `ACB ***647` và thuế suất `VAT 8%`.
   - Tiếp đó, nhóm bổ sung bộ chọn **Đặt cọc giữ chỗ 30%** (`DATCOC RES...`) hoặc **Thanh toán toàn bộ 100%** (`THANHTOAN RES...`) kèm hạch toán quy đổi demo `2.000 ₫` minh bạch trên Staging tại [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07d9cc096593c96527501756db7887f9b49) và [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b5354946229083ae691424a8726379c7c76a24d) ([PR #66](https://github.com/GinNgo/hotel-saas-v2/pull/66) -> [PR #67](https://github.com/GinNgo/hotel-saas-v2/pull/67)).
2. **Kết quả nghiệm thu thực tế trên PostgreSQL 17 (`hotel_saas_staging`) và Loki (`sha-776a48088e28`):**
   - **Giao dịch chuyển khoản thật `2.000 đồng` qua ACB VietQR & đối soát SePay Webhook:**
     - Đơn đặt phòng **`RES-FZETVH`** (`Id = 1adc2cd2-e55f-4446-b48e-68377ee50e07`, cơ sở `Khach San Sai Gon Central Luxury`, hạng phòng `[E2E-W10] Deluxe Test`, Phòng `101`, giá `800.000 ₫`).
     - Bản ghi bảng `Payments`: `Id = 595dcc92-4a40-49ff-ab09-eeb2bcea2a13`, `Amount = 2.000 ₫`, `Method = BankTransfer (3)`, `Status = Completed (2)`, mã tham chiếu `SEPAY-107989009` (tài khoản `ACB ***647`, SĐT `***5751`), ghi nhận lúc `15:03:52 UTC+7` ngày `16/12/2026`.
     - Nhật ký Loki: `HTTP "POST" "/api/webhooks/sepay" responded 200 in 290.0132 ms` (`CorrelationId = req-eab6ffeb419b43b8b0463169b5bd1037`), phát sự kiện SignalR `ReceiveBookingPaymentConfirmed` và chuyển đơn sang `Confirmed`.
   - **Hóa đơn chính thức có VAT 8%, Mã số thuế `0318928374` và ảnh mã QR `360x360` trong PDF:**
     - Bảng `Invoices` trên Staging hiện có **`3` hóa đơn hợp lệ (`Status = Issued`)**, trong đó hóa đơn hoàn chỉnh sau bản vá là **`INV-20261216-RES-X3YB5P`** (`Id = c0e76abd-b141-4b63-b9c5-c08176825cf1`, đơn `RES-X3YB5P` tại Phòng `101`): `PropertyTaxCode = "0318928374"`, `Subtotal = 740.741 ₫`, `TaxRate = 8%`, `TaxAmount = 59.259 ₫`, `GrandTotal = 800.000 ₫`, `PaidAmount = 800.000 ₫`, `Balance = 0 ₫`.
     - Tệp PDF xuất từ `GET /api/reports/reservations/b1ce963d-5066-4bb4-be6f-423b3b4d1675/invoice.pdf` trả `HTTP 200` (`CorrelationId = req-70d57920faf841cabc1c08a3336ccdef`), dung lượng **`41.350 bytes`** (`%PDF-1.7`), nhúng đối tượng ảnh QR **`360x360 px`** trỏ tới `?code=RES-X3YB5P` (không chứa `lookupToken`).
   - **Gửi email hóa đơn đính kèm PDF qua Gmail SMTP:**
     - `POST /api/invoices/send-email` cho `INV-20261216-RES-X3YB5P` trả **`HTTP 200`** trong `4.450,69 ms` (`CorrelationId = req-6ad1378f8147404994a959e480cb54d3`) với `{"sent": true, "hasPdfAttachment": true, "invoiceNumber": "INV-20261216-RES-X3YB5P"}`, khớp log Loki gửi tới `"ng***@gmail.com"` qua `smtp.gmail.com:587`.
   - **Đối soát và đóng ca thu ngân `SH-20261216-01` (`Variance = 0 ₫`):**
     - Bản ghi `CashierShifts` mã **`SH-20261216-01`** (`Status = Closed`): quỹ đầu ca `1.500.000 ₫`, doanh thu tiền mặt `1.598.000 ₫`, doanh thu chuyển khoản SePay `2.000 ₫` (tách riêng khỏi tiền mặt kỳ vọng), tiền mặt kỳ vọng `3.098.000 ₫`, kiểm đếm thực tế `3.098.000 ₫`, chênh lệch **`VarianceVnd = 0,00 ₫`** (`CorrelationId = req-75cc84e9bb444ebd978aeecaaff8b004`).

![Chứng từ hóa đơn PDF nhúng mã QR 360x360 và MST 0318928374 đã che PII](evidence/week10/finance-invoice-pdf-qr-INV-20261216-RES-X3YB5P.png)

---

### 1.3. Kiểm thử `17/17` ca Playwright E2E trên cả Local & Staging, xử lý ca `AC1.2` và kiểm chứng kỹ thuật `29/29` ca vận hành (Phụ trách: Trần Trọng Tân, phối hợp Ngô Võ Tuấn An)

#### a. Khắc phục lỗi Firebase Admin trên Staging và chạy lại ca `AC1.2` (Bảo toàn lịch sử lỗi `13/12/2026`)

| Giai đoạn kiểm thử AC1.2 | Thời điểm & Mốc mã nguồn | Thao tác & Phản hồi thực tế của hệ thống | Minh chứng đối chiếu |
| :--- | :--- | :--- | :--- |
| **Lần chạy trước sửa (FAILED - giữ lịch sử)** | `13/12/2026` *(trước PR #53)* | Chọn `Anantara Hoi An Resort -> Garden View Balcony Room` (2 khách, đêm `13-14/12/2026`, báo giá `1.850.000 ₫`, cọc `555.000 ₫`). Trình duyệt xác thực OTP số thử đuôi `***9786` thành công, nhưng khi gửi `POST /api/public/bookings/hold` (lúc báo giá còn `04:25`), backend trả lỗi: *"Dịch vụ xác thực Firebase chưa được khởi tạo trên máy chủ."* Chưa sinh mã đơn hay hạn giữ chỗ. | Biên bản lịch sử lỗi UAT ngày `13/12/2026` (bảo toàn nguyên trạng để đối chiếu) |
| **Nguyên nhân gốc & Bản sửa đã triển khai** | `14/12/2026` · [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0) -> [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) -> `main` [`b4967f4`](https://github.com/GinNgo/hotel-saas-v2/commit/b4967f4f8da122efbf7f3279c4b7bedebaeccf1b) | **Nguyên nhân:** Thiếu tệp `/opt/hotel-saas/secrets/firebase-adminsdk.json` trên VPS và `deploy/docker-compose.staging.override.yml` chưa đồng bộ mount `/app/secrets:ro` + `FIREBASE_CONFIG_PATH`.<br>**Khắc phục:** Cấp tệp khóa dịch vụ lên VPS (`0400`, UID `1654:1654`, giữ ngoài Git/image/log CI), đồng bộ Compose override, bổ sung xác thực dự phòng JWKS RS256 và ánh xạ `HTTP 503`. Kiểm tra `docker exec hotelsaas-backend-api` đạt `exit 0`. | [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53), [CD Run 49368635458](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49368635458) |
| **Lượt chạy lại 1 sau sửa (PASSED - SĐT `***5751`)** | `15/12/2026 00:52:43 UTC+7` · Staging `sha-b4967f4f8da1` | `Anantara Hoi An Resort -> Garden View Balcony Room` (Phòng `203`, 2 khách, đêm `15-16/12/2026`, `1.850.000 ₫`, cọc `555.000 ₫`). `POST /api/public/bookings/hold` trả **`HTTP 201 Created`**, sinh đơn **`RES-R6NF7V`** (`459f03a5-e170-44f6-b06d-214c68539e28`), trạng thái `PendingPayment`, `smartLockPin: null`, giữ chỗ từ `00:52:43` đến `01:07:43 UTC+7` (**`899,98 giây` = `15 phút 00 giây`**). | [01-quote-before-otp.png](evidence/ac1-2026-12-14/01-quote-before-otp.png), [02-hold-pending-payment-RES-R6NF7V.png](evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png) |
| **Lượt chạy lại 2 sau sửa (PASSED - SĐT thử `***9786`)** | `16/12/2026 15:01:51 UTC+7` · Staging `sha-fa2638d850fb` | Cùng cơ sở & hạng phòng (Phòng `203`, đêm `17-18/12/2026`, `1.850.000 ₫`, cọc `555.000 ₫`). Xác thực đúng số thử Firebase Việt Nam đuôi **`***9786`**, sinh đơn **`RES-Q366VG`** (`65a33aea-8d42-4392-acc8-7468a171d0c3`), trạng thái **`PendingPayment`**, `smartLockPin: null`, hết hạn lúc `15:16:51 UTC+7` (**`899,98 giây` = `15 phút 00 giây`**), dừng đúng trước thanh toán. | Bảng `Reservations` (`RES-Q366VG`, đuôi `***9786`) |

![Báo giá trước khi nhập OTP tại Anantara Hoi An Resort](evidence/ac1-2026-12-14/01-quote-before-otp.png)

![Giữ phòng thành công RES-R6NF7V ở trạng thái PendingPayment không lộ PII hay mã PIN](evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png)

#### b. Kết quả `17/17` kịch bản Playwright E2E đạt `100%` trên cả Local và Staging (`sha-776a48088e28`)
- Trần Trọng Tân khắc phục lỗi giờ nhận phòng cố định `14:00` ở Flow 06 (`frontend/e2e/core-flows.spec.ts`) bằng bộ tính lịch động theo múi giờ `Asia/Ho_Chi_Minh` và bổ sung cấu hình 2 chế độ SMTP cho `W9-04` (`frontend/e2e/week9-operations.spec.ts`) tại commit [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb).
- **Môi trường Local Stack (`11/12/2026`):** Đạt **`17 / 17` kịch bản PASS (`100%`)** (`12` kịch bản `W8-01..12` + `5` kịch bản `W9-01..05`, `0` lỗi, `0` bỏ qua).
- **Môi trường Staging (`https://luxustay.duckdns.org`):**
  - **Đợt 1 (`11/12/2026`, baseline `973be44`):** Đạt `10 / 17` Full PASS, `1` Partial PASS (`W8-04`), `1` FAIL (`W9-03` do tràn nút SmartLock `BUG-W10-05`) và `5` BLOCKED (`W8-03`, `W8-07`, `W8-08`, `W8-10`, `W9-04`), lập hồ sơ tại [WEEK10-OPERATIONS-ISSUES.md](uat/WEEK10-OPERATIONS-ISSUES.md).
  - **Đợt 2 (`17/12/2026`, Staging `sha-776a48088e28` sau chuỗi vá `PR #53..#69`):** Sau khi nâng doanh nghiệp kiểm thử lên gói `Pro`, tạo chi nhánh thứ 2 `E2E-W10-B`, bổ sung tài khoản `e2e.housekeeper@hotelsaas.local` / `e2e.guest@hotelsaas.local` và bật Gmail SMTP trực tiếp, toàn bộ bộ kiểm thử chạy tuần tự trong một lượt duy nhất đạt **`17 / 17` (`100%`) Full PASS trong `111,98 giây`** (`0 Failed`, `0 Skipped`, `0 Flaky`), đồng thời kích hoạt thành công workflow GitHub Actions `Playwright E2E` tại [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) (`conclusion: success`). Toàn bộ mã nguồn và biên bản được hợp nhất qua [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc) ([PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), chi tiết tại [PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md](uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md)).

#### c. Kiểm chứng kỹ thuật `29/29` ca vận hành 3 vai trò và ranh giới trung thực học thuật đối với UAT / KPI / SUS người thật
- Trên Staging `sha-776a48088e28`, nhóm đã hoàn tất **kiểm chứng kỹ thuật chức năng hệ thống đạt `29 / 29` ca nghiệp vụ (`100%`)** cho 3 vai trò vận hành: **Lễ tân `9/9` PASS** (`UAT-REC-01..09`, gồm chặn chéo chi nhánh `403 ERR_PROPERTY_FORBIDDEN` và vòng đời SmartLock chỉ cấp khi `CheckedIn` ở chế độ mô phỏng), **Thu ngân `11/11` PASS** (`UAT-CS-01..11`, gồm chặn mở 2 ca trùng `409`, hoàn tiền `D23`, đóng ca `Variance = 0 ₫` và gửi hóa đơn PDF qua Gmail SMTP `sent: true`), và **Buồng phòng trên khung nhìn di động `375x812` `9/9` PASS** (`UAT-HK-01..09`, gồm cập nhật tức thời qua SignalR, chặn nhận phòng bẩn `BR-HK01` và `0 px` tràn ngang).
- **Ranh giới trung thực học thuật:** Kết quả `29/29` trên được ghi nhận đúng bản chất là kiểm chứng kỹ thuật hệ thống. Các phép đo yêu cầu người tham gia thật gồm **biên bản trải nghiệm UAT người dùng thật, bấm giờ đồng hồ `KPI-01` (`<= 3 phút`) / `KPI-02` (`<= 2 phút`) và khảo sát `SUS` (`>= 10` phiếu người thật)** tại [UAT-OPERATIONS-KPI-WEEK10.md](uat/UAT-OPERATIONS-KPI-WEEK10.md) và [SUS-OPERATIONS-WEEK10.md](uat/SUS-OPERATIONS-WEEK10.md) được giữ nguyên trạng thái chờ thu thập thực tế trong Tuần 11 (`0` số liệu người dùng tự điền hoặc giả lập).

---

### 1.4. Quy trình đóng góp Git, `Co-authored-by`, merge `--no-ff` và thống kê theo tài khoản (Phụ trách: Cả nhóm)

Trong Tuần 10, cả ba thành viên sử dụng tài khoản GitHub cá nhân, kiểm định qua cổng CI 4 chặng và hợp nhất nhánh bằng `--no-ff` xuyên suốt **`23` Pull Request trong kỳ** ([PR #51](https://github.com/GinNgo/hotel-saas-v2/pull/51) đến [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71), cùng hai PR đóng sổ báo cáo `PR #72 -> develop` và `PR #73 -> main`).

**Thống kê commit phát sinh trong Tuần 10 từ sau mốc Tuần 09 ([`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc956583b2c54647f8f13d4d4f8743c6a293)) đến hết commit báo cáo đóng kỳ (`git shortlog -sne --no-merges 94e6fc9..HEAD`):**

| Thành viên | MSSV | GitHub | Non-merge Tuần 10 (`94e6fc9..HEAD`) | Lũy kế toàn kho sau `PR #72` & `PR #73` *(Non-merge / Merge / Tổng)* | Phân loại nội dung đóng góp trong Tuần 10 |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **Ngô Võ Tuấn An** | `24TX810001` | [`GinNgo`](https://github.com/GinNgo) | **`21`** | `233` / `103` / **`336`** | `17` commit mã nguồn, kiểm thử & hạ tầng CI (`3d4c8ed`, `a458469`, `4752e4b`, `1c9364e`, `c9bc203`, `312d484`, `7663f97`, `419e822`, `6ef4fa0`, `a1e24cf`, `af4bb07`, `4b53549`, `365033e`, `5947e42`, `b1b302a`, `7940c80`, `bd506b5`) + `4` commit hồ sơ SRS/SDD, benchmark & báo cáo tổng kết (`2681060`, `9f34488`, `e37d2df` và commit chốt báo cáo Tuần 10 / kế hoạch Tuần 11). Điều phối `23` PR merge `--no-ff` (`PR #51..#73`). |
| **Nguyễn Khôi Nguyên** | `24TX810011` | [`khoinguyen1310`](https://github.com/khoinguyen1310) | **`2`** | `18` / `0` / **`18`** | `1` commit tối ưu bộ nhớ đệm phản hồi JSON cho API danh mục tỉnh ([`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c)) và `1` commit báo cáo k6, hóa đơn PDF/SMTP & kiểm toán WCAG 2.1 AA ([`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c762c483b9f56d06aec20f176f837d8884e0)); đồng tác giả tại `2681060`, `e37d2df` và commit chốt báo cáo Tuần 10. |
| **Trần Trọng Tân** | `24TX810025` | [`trantrongtan096`](https://github.com/trantrongtan096) | **`24`** *(`23` `Trần Trọng Tân` + `1` `Tan`)* | `85` / `0` / **`85`** | `1` commit mã nguồn sửa Playwright `17/17`, hồ sơ `BUG-W10-01..05` và bộ khung UAT/KPI/SUS ([`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb), bảo toàn qua `--no-ff` ở [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70)) + `23` commit chuẩn hóa báo cáo, khai báo AI, kế hoạch Tuần 10 và mục tiêu Đề tài 578 (`efec497`..`ac73798`); đồng tác giả tại `2681060`, `b1b302a` và commit chốt báo cáo Tuần 10. |
| **Tổng cộng** | - | - | **`47`** | **`336` / `103` / `439`** | Khớp chính xác `git shortlog -sne --no-merges 94e6fc9..HEAD` (`24` Tân + `21` An + `2` Nguyên = `47`). |

*(Ghi chú: Trong `24` commit của Trần Trọng Tân có `1` commit [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb) thực hiện từ máy cục bộ hiển thị tên `Tan` cùng địa chỉ email GitHub đã liên kết với tài khoản `trantrongtan096`, và `23` commit hiển thị `Trần Trọng Tân`).*

**Ghi nhận `Co-authored-by` trên các commit phối hợp trong kỳ:**
1. [`2681060`](https://github.com/GinNgo/hotel-saas-v2/commit/2681060e0a7c0f728f01fb27ead9f9e3f0ce5f6d): Rà soát chuẩn hóa báo cáo và khai báo AI đầu kỳ (đồng tác giả: Nguyễn Khôi Nguyên, Trần Trọng Tân).
2. [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc): Hoàn tất tái kiểm định Playwright Staging `17/17` và kiểm chứng kỹ thuật `29/29` ca vận hành (đồng tác giả: Trần Trọng Tân).
3. [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a): Báo cáo benchmark SignalR `50/100 VUs` và đối chứng `public-search` trên `sha-776a48088e28` (đồng tác giả: Nguyễn Khôi Nguyên).
4. Commit đóng sổ bộ báo cáo Tuần 10, khai báo AI, minh chứng và kế hoạch Tuần 11 trên nhánh `docs/week10-final-reports-and-evidence` (đồng tác giả: Nguyễn Khôi Nguyên, Trần Trọng Tân).

---

## 2. Các hạng mục kỹ thuật bổ sung đã hoàn thành trong Tuần 10

1. **Tái cấu trúc bảo mật vòng đời Khóa cửa thông minh (`SmartLock`) - Không tiết lộ mã PIN trên cổng B2C ([PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) -> [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69)):**
   - Trong phiên chuyển khoản thật `2.000 ₫` ngày `16/12/2026` cho đơn `RES-FZETVH`, Ngô Võ Tuấn An phát hiện luồng cũ tự sinh và hiển thị mã PIN mở cửa 6 chữ số trên trang `/booking/status/:token` ngay sau khi khách đặt cọc trực tuyến (trước khi đối chiếu giấy tờ tùy thân tại quầy và kể cả trên phòng chưa đăng ký thiết bị khóa).
   - Nhóm xây dựng `SmartLockLifecycleService` ([`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19)): gỡ bỏ hoàn toàn trường `smartLockPin` khỏi mọi API/giao diện B2C công khai (đã kiểm chứng trực tiếp `GET /api/public/bookings/RES-FZETVH` trả `"smartLockPin": null`); chỉ cấp PIN khi nhân viên lễ tân bấm **Check-in** trên phòng có thiết bị trong `SmartLockDevices`, che mặc định dạng `••••••` (mở xem tạm 15 giây khi bàn giao), lưu `MaskedPin` vào `SmartLockAccessLogs` và tự động thu hồi khi **Check-out** hoặc **Cancel/NoShow**.
2. **Vá sạch lỗ hổng phụ thuộc (`0` NuGet & `0` npm vulnerabilities) và chống giới hạn kéo ảnh Docker Hub trên CI ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70)):**
   - Xử lý dứt điểm cảnh báo bắc cầu `NU1903` trên toàn bộ giải pháp .NET 10 ([`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b)) và nâng `vite` lên `8.3.8` khắc phục advisory `GHSA-p4f5-76q4-ffq7` (`npm --prefix frontend audit` trả `0` lỗ hổng ở mọi mức độ tại [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b)).
   - Chuyển nguồn kéo ảnh cơ sở Docker sang `mirror.gcr.io` tại [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5e979e3a0fb41bc53fcae33b8f19c46167) để ngăn lỗi `429 Too Many Requests` trên runner GitHub Actions.
3. **Kiểm toán độ bao phủ Backend `M18` từ Cobertura XML và đồng bộ `26` tệp tài liệu kỹ thuật `SRS/SDD`:**
   - Trích xuất báo cáo [COVERAGE-M18-BACKEND-WEEK10.md](COVERAGE-M18-BACKEND-WEEK10.md) từ artifact chính thức của [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) và [CI Run 49806602599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602599): **Line Coverage đạt `81,18%` (`11.218 / 13.819` dòng), cả `4/4` phân hệ cốt lõi đều đạt `>= 70%`** (`Booking 84,17%`, `Pricing 76,12%`, `Payments & Refunds 81,71%`, `Isolation & RBAC 72,78%`); đồng thời ghi nhận trung thực Branch Coverage ở mức `60,19%` (`3.965 / 6.588` nhánh).
   - Đồng bộ `26` tệp `SRS`, `SDD`, `Test Plan` và sửa toàn bộ `29` liên kết nội bộ bị gãy trong `docs/` (`0 / 260` link gãy) tại [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488a41ede64167862754030e2e1c63a382d0) ([PR #64](https://github.com/GinNgo/hotel-saas-v2/pull/64) -> [PR #65](https://github.com/GinNgo/hotel-saas-v2/pull/65)).

---

## 3. Đối chiếu kết quả kiểm thử tự động CI/CD và trạng thái Staging (Tuần 09 vs Tuần 10)

| Hạng mục kiểm định | Tuần 09 (`develop @ 283ec09` / `main @ 82fd642`) | Tuần 10 (`main @ 776a480` & `develop @ 26a9307` - [CI 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523)) | Thay đổi thực tế |
| :--- | :---: | :---: | :--- |
| **Backend Build & NuGet Audit (.NET 10)** | `0` lỗi, `0` cảnh báo | `0` lỗi, `0` cảnh báo, **`0` lỗ hổng NuGet kể cả bắc cầu** | Đã vá `NU1903` |
| **Backend Tests (xUnit + PostgreSQL 17)** | `1.074 / 1.074` PASS (`896` App + `1` Dom + `177` WebApi) | **`1.135 / 1.135` PASS** (`952` App + `1` Dom + `182` WebApi) | **`+61` bài kiểm thử** |
| **Độ bao phủ Backend `M18` (Cobertura)** | Chưa tách bảng 4 phân hệ cốt lõi | **Line `81,18%` (`4/4` phân hệ `>= 70%`)** · Branch `60,19%` | Đạt ngưỡng Line `>= 70%` |
| **Frontend Build & npm Audit (Angular 22)** | `0` Critical (còn cảnh báo High) | `0` lỗi, `0` cảnh báo, **`0` lỗ hổng npm ở mọi mức độ (`vite@8.3.8`)** | Vá sạch `GHSA-p4f5-76q4-ffq7` |
| **Frontend Vitest Unit Tests** | `955 / 955` PASS trên `81` file | **`1.195 / 1.195` PASS trên `91` file** | **`+240` bài, `+10` file** |
| **Playwright E2E (`17` kịch bản)** | `13 / 14` PASS (Local), chưa chạy đủ Staging | **Local `17 / 17` PASS** · **Staging `17 / 17` (`100%`) PASS (`111,98s`)** + Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) | **Khép kín `17/17` trên cả Local & Staging** |
| **k6 Public Search & SignalR Staging** | `provinces p99 = 488,31 ms` (exit 99); chưa chạy SignalR | `d2bec82`: **`p99 = 213,66 ms`** (exit 0, `-56,24%`), Windows WAN `17/12`: `p95 = 185,44 ms` PASS, `p99 = 446,82 ms`; SignalR **`25.544` phiên WS, `100%` chặn chéo chi nhánh** | Đạt cache & cô lập thời gian thực |
| **Nghiệp vụ Tài chính & `AC1.2` Staging** | `0` `Invoices`, chưa có log SePay/SMTP mới, lỗi Firebase OTP | **`3` `Invoices` (`INV-20261216-RES-X3YB5P` MST `0318928374`, VAT 8%, QR `360x360`), SePay `2.000 ₫` HTTP `200`, SMTP `sent: true`, ca `SH-20261216-01` lệch `0 ₫`, `AC1.2` `RES-Q366VG` (`***9786`) PASS** | Nghiệm thu dữ liệu thật trên Staging |

---

## 4. Tóm tắt Khai báo sử dụng AI Tuần 10

| Thành viên | Công cụ & Model AI hỗ trợ phát triển | Phạm vi hỗ trợ và kiểm soát thực tế của sinh viên |
| :--- | :--- | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | Google Antigravity (`Gemini 4 Neon`, `Gemini 4 Carbon`) | Hỗ trợ chẩn đoán mount Docker/Firebase trên VPS, viết xác minh dự phòng JWKS RS256, nhúng QR/MST hóa đơn, xử lý WCAG 2.1 AA, luồng cọc 30%/100%, tái cấu trúc `SmartLockLifecycleService`, vá `vite@8.3.8`, cấu hình `mirror.gcr.io` và tổng hợp Cobertura `M18`; sinh viên trực tiếp phát hiện lỗi lộ PIN trên B2C, cấp khóa bí mật ngoài Git và nghiệm thu giao dịch thật trên Staging. |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | ChatGPT / Codex (`GPT-6 Codex`) & Kiro (`Claude Opus 5.5`) | Hỗ trợ phân tích điểm nghẽn tuần tự hóa JSON ở `LocationsController`, chuẩn bị kịch bản k6 Public Search / SignalR và quét `axe-core 4.14.1` WCAG 2.1 AA; sinh viên trực tiếp đo k6 trên Staging, phát hiện lỗi thiếu QR/MST trên PDF đơn tại quầy ngày `12/12` và phân tích độ trễ đuôi mạng WAN. |
| **Trần Trọng Tân** (`24TX810025`) | Google Antigravity (`Gemini 4 Neon`) | Hỗ trợ xử lý lịch nhận phòng động theo `Asia/Ho_Chi_Minh` cho Flow 06, cấu hình 2 chế độ SMTP ở `W9-04`, chẩn đoán `BUG-W10-01..05` và chuẩn hóa bộ khung `29` ca UAT / KPI / SUS; sinh viên trực tiếp chạy Playwright `17/17` trên Local & Staging, kiểm chứng kỹ thuật `29/29` ca và giữ ranh giới không giả lập phiếu người dùng thật. |

*(Ghi chú: `gemini-3.5-flash-lite` là mô hình chạy bên trong tính năng nghiệp vụ của sản phẩm LuxeStay Cloud trên Staging, tách biệt với công cụ AI hỗ trợ lập trình của sinh viên. Bản khai báo chi tiết từng phiên và bản điền biểu mẫu 5 ô được trình bày tại [KHAI-BAO-AI-TUAN-10-DE-TAI-578.md](KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) và [KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt](KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt)).*

---

## 5. Kế hoạch trọng tâm Tuần 11 và chuẩn bị Kiểm tra Đạo văn (`17/12 - 25/12/2026`)

Chi tiết phân công, danh mục file được phép chỉnh sửa và bộ prompt phối hợp của ba thành viên được lập tại [KE-HOACH-CHI-TIET-TUAN-11.md](../team/KE-HOACH-CHI-TIET-TUAN-11.md) và [GIAO-VIEC-VA-PROMPT-TUAN-11.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-11.txt), tập trung vào bốn mục tiêu đóng đề tài:

1. **Tổ chức phiên trải nghiệm với người tham gia thật trên Staging `sha-776a48088e28`:** Thu thập biên bản nghiệm thu người dùng `29` ca UAT 3 vai trò, bảng bấm giờ thực tế `KPI-01` (`<= 3 phút`), `KPI-02` (`<= 2 phút`) và tối thiểu `10` phiếu khảo sát `SUS` hợp lệ (`>= 5` phiếu B2C/Quản lý do Nguyên phụ trách + `>= 5` phiếu Lễ tân/Thu ngân/Buồng phòng do Tân phụ trách).
2. **Xây dựng bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring`:** Hiển thị trực quan tình trạng sức khỏe hạ tầng, độ trễ & lưu lượng API, nhật ký cảnh báo/đối soát SePay và hạn mức sử dụng AI theo thời gian thực dành cho `SuperAdmin`.
3. **Hoàn tất hai biên bản bảo mật động và diễn tập khôi phục thảm họa:** Chạy quét `OWASP ZAP Baseline` trên `https://luxustay.duckdns.org` (`M15`) và diễn tập `pg_dump` / `pg_restore` trên cơ sở dữ liệu độc lập kết hợp `deploy/vps-rolling-update.sh --rollback` để ghi nhận `RTO/RPO` thực tế (`M12`).
4. **Hoàn thiện Báo cáo Hội đồng và kiểm tra đạo văn (`<= 20%`) trong khung `17/12 - 25/12/2026`:** Đồng bộ toàn bộ số liệu thực nghiệm Tuần 10 - 11 vào quyển Báo cáo tổng kết 9 chương theo Mẫu 5 Khoa CNTT, tự rà soát văn phong học thuật và nộp kiểm tra độ trùng lặp đạt ngưỡng `<= 20%`.
