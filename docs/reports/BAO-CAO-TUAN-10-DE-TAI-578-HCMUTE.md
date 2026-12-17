**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 10 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 10/12/2026 – 16/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc triển khai Staging:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480), [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780)  
**Mốc tích hợp kiểm thử:** `develop` tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307) sau [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)  
**Mốc tổng hợp tài liệu:** `develop` tại [`8544de4`](https://github.com/GinNgo/hotel-saas-v2/commit/8544de4) qua [PR #72](https://github.com/GinNgo/hotel-saas-v2/pull/72) và `main` tại [`433d1ba`](https://github.com/GinNgo/hotel-saas-v2/commit/433d1ba) qua [PR #73](https://github.com/GinNgo/hotel-saas-v2/pull/73)

Nhóm thực hiện các công việc Tuần 10 từ ngày 10 đến ngày 16/12/2026. Rạng sáng 17/12, nhóm chạy lại Playwright và k6 trên phiên bản `sha-776a48088e28` để đối chiếu kết quả trước khi hoàn tất báo cáo. Các mốc thời gian trong báo cáo sử dụng giờ Việt Nam (UTC+7).

| STT | Họ và tên | MSSV | GitHub | Báo cáo cá nhân Tuần 10 |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 09

### 1.1. Cải thiện hiệu năng tìm kiếm phòng và kiểm thử tải SignalR

Ở Tuần 09, khi mô phỏng 100 người dùng đồng thời, thời gian phản hồi p99 của API danh mục tỉnh là 488,31 ms, vượt ngưỡng 400 ms. Sau khi bổ sung bộ nhớ đệm, nhóm đo được 213,66 ms ngày 12/12. Trong lần kiểm tra lại ngày 17/12, p99 tăng lên 446,82 ms. Vì vậy, nhóm chưa thể kết luận API này đạt ngưỡng ổn định ở mức tải 100 người dùng.

Đối với SignalR, hệ thống từ chối cả 25.533 lượt yêu cầu tham gia sai chi nhánh trong hai lần chạy ở mức 50 và 100 người dùng. Tuy nhiên, độ trễ khi thiết lập kết nối và tham gia nhóm chi nhánh vẫn vượt ngưỡng của kịch bản.

### 1.2. Kiểm tra hóa đơn, gửi email và đối soát thanh toán trên Staging

Nhóm đã khắc phục lỗi thiếu mã QR và mã số thuế trên hóa đơn tại quầy, kiểm tra tệp PDF sau khi sửa và gửi hóa đơn qua Gmail SMTP. Nhóm cũng thực hiện một giao dịch chuyển khoản 2.000 đồng qua VietQR để kiểm tra việc tiếp nhận thông báo từ SePay, cập nhật trạng thái đơn và đối soát cuối ca.

### 1.3. Hoàn thiện kiểm thử đặt phòng và các nghiệp vụ vận hành

Nhóm đã xử lý lỗi giữ phòng sau khi xác thực OTP ở ca AC1.2. Cả 17 kịch bản Playwright đều đạt trên Local và trong lần chạy trực tiếp trên Staging ngày 17/12. Nhóm cũng kiểm tra đủ 29 ca nghiệp vụ của lễ tân, thu ngân và buồng phòng. Phần đánh giá với người dùng được chuyển sang Tuần 11.

### 1.4. Ghi nhận đóng góp của từng thành viên trên GitHub

Nhóm thống kê theo [khoảng so sánh từ 94e6fc9 đến 433d1ba](https://github.com/GinNgo/hotel-saas-v2/compare/94e6fc9...433d1ba). Khoảng này có 77 commit, gồm 30 commit hợp nhất và 47 commit còn lại. Do có cả các cập nhật tài liệu ngày 09/12 và các lần kiểm tra bổ sung ngày 17/12, số liệu dưới đây được tính theo hai mốc Git.

| Thành viên | Số commit không tính merge | Nội dung chính |
| :--- | ---: | :--- |
| Ngô Võ Tuấn An | 21 | 17 commit về mã nguồn, kiểm thử và hạ tầng, 4 commit về tài liệu và báo cáo |
| Nguyễn Khôi Nguyên | 2 | 1 commit tối ưu API danh mục tỉnh và 1 commit bổ sung kết quả kiểm thử |
| Trần Trọng Tân | 24 | 1 commit cập nhật Playwright và hồ sơ kiểm thử, 23 commit cập nhật tài liệu, báo cáo và kế hoạch |
| **Tổng cộng** | **47** | |

Commit [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f) hiển thị tên tác giả `Tan` và liên kết với tài khoản `trantrongtan096`. Nhóm đã tính commit này vào 24 commit của Trần Trọng Tân.

Các công việc phối hợp được ghi nhận bằng `Co-authored-by`. Nguyên và Tân cùng tham gia cập nhật tài liệu tại [`2681060`](https://github.com/GinNgo/hotel-saas-v2/commit/2681060) và [`9342c76`](https://github.com/GinNgo/hotel-saas-v2/commit/9342c76). Tân phối hợp kiểm thử Staging tại [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302a), Nguyên phối hợp tổng hợp kết quả k6 tại [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2df). Các lượt đồng tác giả không được cộng thêm vào bảng trên.

---

## 2. Kết quả công việc của từng thành viên

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

#### a. Khắc phục lỗi xác thực khi giữ phòng

Ngày 13/12, khách nhập OTP thành công nhưng máy chủ chưa khởi tạo được Firebase Admin nên yêu cầu giữ phòng thất bại. An kiểm tra cấu hình triển khai, bổ sung tệp thông tin xác thực trên VPS và điều chỉnh Docker Compose để ứng dụng đọc được tệp này. Nhóm lưu tệp bên ngoài kho mã nguồn.

Bản sửa [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a458469) được tích hợp qua [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) và triển khai tại [`b4967f4`](https://github.com/GinNgo/hotel-saas-v2/commit/b4967f4) theo [CD Run 49368635458](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49368635458). Kết quả kiểm tra lại được trình bày ở mục 2.3.

#### b. Hoàn thiện hóa đơn và đối soát giao dịch

Sau khi Nguyên phát hiện [hóa đơn tại quầy thiếu mã QR và mã số thuế](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/week10/finance-invoice-qr-missing.png), An bổ sung cách tra cứu theo mã đơn tại quầy và lấy mã số thuế từ cấu hình mẫu in khi cần. An cũng đồng bộ cấu hình SePay và bổ sung lựa chọn đặt cọc 30% hoặc thanh toán toàn bộ tại [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e), [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07) và [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b53549).

Ngày 16/12, nhóm đối chiếu dữ liệu trên Staging với nhật ký xử lý của máy chủ. Giao dịch chuyển khoản và hóa đơn được kiểm tra trên hai đơn riêng biệt.

| Nội dung | Mã đối chiếu | Kết quả |
| :--- | :--- | :--- |
| Chuyển khoản VietQR | `RES-FZETVH` | SePay ghi nhận 2.000 đồng với mã `SEPAY-107989009`. Webhook trả HTTP 200, giao dịch chuyển sang `Completed` và đơn chuyển sang `Confirmed`. |
| Xuất hóa đơn | `INV-20261216-RES-X3YB5P` | Tiền trước thuế 740.741 đồng, VAT 8% tương ứng 59.259 đồng, tổng cộng 800.000 đồng. PDF có mã số thuế và mã QR tra cứu đơn. |
| Gửi hóa đơn | `RES-X3YB5P` | API trả HTTP 200 với `sent: true` và `hasPdfAttachment: true`. |
| Đóng ca | `SH-20261216-01` | Quỹ đầu ca 1.500.000 đồng cộng 1.598.000 đồng thu bằng tiền mặt, khớp số kiểm đếm 3.098.000 đồng. Khoản chuyển khoản 2.000 đồng được ghi riêng. Chênh lệch bằng 0 đồng. |

![Hóa đơn tại quầy sau khi bổ sung mã số thuế và mã QR](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/week10/finance-invoice-pdf-qr-INV-20261216-RES-X3YB5P.png)

#### c. Điều chỉnh thời điểm cấp mã mở cửa

Khi kiểm tra đơn `RES-FZETVH`, An phát hiện trang tra cứu của khách hiển thị mã PIN ngay sau khi đặt cọc. An điều chỉnh việc cấp và thu hồi mã tại [`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e) và [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e42), tích hợp qua [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) và [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69).

Sau khi sửa, cổng khách không hiển thị mã PIN. Hệ thống chỉ cấp mã khi lễ tân làm thủ tục nhận phòng có đăng ký thiết bị khóa. Mã được che mặc định, có thể hiển thị trong 15 giây để bàn giao và được thu hồi khi khách trả phòng, hủy đơn hoặc không đến nhận phòng.

#### d. Cập nhật quy trình kiểm thử và tài liệu kỹ thuật

An xử lý cảnh báo phụ thuộc NuGet, cập nhật Vite lên phiên bản 8.3.8 tại [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80) và chuyển nguồn tải ảnh Docker sang `mirror.gcr.io` tại [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5) để hạn chế lỗi HTTP 429 trên GitHub Actions. An cũng cập nhật 26 tệp đặc tả, thiết kế và kế hoạch kiểm thử, sửa 29 liên kết hỏng tại [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488). Sau khi sửa, cả 260 liên kết được kiểm tra đều hợp lệ.

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

#### a. Tối ưu API danh mục tỉnh

Nguyên điều chỉnh `LocationsController` để lưu sẵn phản hồi JSON dạng UTF-8 của `GET /api/locations/provinces`. Khi dữ liệu còn trong bộ nhớ đệm, máy chủ có thể trả lại kết quả mà không cần chuyển đổi danh mục tỉnh sang JSON cho từng yêu cầu.

Thay đổi tại [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec82) được tích hợp qua [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52) và triển khai theo [CD Run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111). Nguyên chạy k6 trước và sau khi triển khai, sau đó phối hợp kiểm tra lại trên phiên bản dùng để tổng hợp báo cáo.

#### b. Kiểm thử SignalR và phạm vi truy cập theo chi nhánh

Nguyên phối hợp kiểm tra kết nối WebSocket trên hai chi nhánh `MAIN` và `E2E-W10-B` thuộc cùng một doanh nghiệp. Kịch bản dùng tài khoản lễ tân của `MAIN` để yêu cầu tham gia nhóm của chi nhánh còn lại. Hệ thống phải từ chối yêu cầu với mã `ERR_PROPERTY_FORBIDDEN`. Kết quả theo từng mức tải được trình bày ở mục 3.3.

#### c. Kiểm tra hóa đơn và khả năng tiếp cận giao diện

Nguyên kiểm tra email đính kèm PDF, đối chiếu thông tin trên hóa đơn và chuyển lỗi thiếu mã QR, mã số thuế cho An xử lý. Nguyên dùng `axe-core` để rà soát giao diện theo WCAG 2.1 AA, trong đó có độ tương phản của nhãn trạng thái. Kết quả được tổng hợp tại [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c76). Nhóm dự kiến kiểm tra lại sau bản sửa [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4b) trong Tuần 11.

### 2.3. Trần Trọng Tân (`24TX810025`)

#### a. Hoàn thiện các kịch bản Playwright

Tại [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f), Tân thay giờ nhận phòng cố định 14 giờ trong Flow 06 bằng cách tính lịch theo múi giờ `Asia/Ho_Chi_Minh`. Với ca W9-04, Tân bổ sung hai chế độ kiểm thử tương ứng với cấu hình SMTP của từng môi trường.

Ngày 11/12, Tân chạy đủ 17 kịch bản trên Local, gồm 12 kịch bản Tuần 08 và 5 kịch bản Tuần 09. Khi chuyển sang Staging, Tân ghi nhận các trường hợp chưa đạt và điều kiện còn thiếu trong [danh sách vấn đề vận hành](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/WEEK10-OPERATIONS-ISSUES.md). Sau khi nhóm sửa giao diện, bổ sung chi nhánh thứ hai, tài khoản thử nghiệm và cấu hình SMTP, Tân phối hợp với An chạy lại toàn bộ kịch bản qua [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70).

#### b. Kiểm tra lại ca giữ phòng AC1.2

Nhóm kiểm tra luồng tìm phòng, xem báo giá, xác thực OTP và giữ phòng tại Anantara Hoi An Resort. Giá phòng là 1.850.000 đồng, số tiền đặt cọc dự kiến là 555.000 đồng.

| Ngày | Kết quả thực tế |
| :--- | :--- |
| 13/12 | Trình duyệt xác thực OTP thành công nhưng máy chủ báo lỗi Firebase Admin. Hệ thống chưa tạo mã đơn. |
| 15/12 | API giữ phòng trả HTTP 201. Đơn `RES-R6NF7V` được giữ từ 00:52:43 đến 01:07:43. |
| 16/12 | Nhóm thử lại bằng số điện thoại thử nghiệm của lần đầu. Đơn `RES-Q366VG` được giữ từ 15:01:51 đến 15:16:51. |

Cả hai lần chạy lại đều tạo được đơn ở trạng thái `PendingPayment` với thời hạn giữ phòng 15 phút. Ca AC1.2 kết thúc tại bước này. Việc xác nhận đơn sau thanh toán được kiểm tra riêng ở mục 2.1.b.

[Ảnh báo giá trước khi nhập OTP](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/ac1-2026-12-14/01-quote-before-otp.png) · [Ảnh kết quả giữ phòng](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png)

![Báo giá trước khi xác thực OTP](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/ac1-2026-12-14/01-quote-before-otp.png)

![Đơn RES-R6NF7V đang chờ thanh toán sau khi giữ phòng](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png)

#### c. Kiểm tra nghiệp vụ của ba vai trò vận hành

Tân chuẩn bị bộ kịch bản, biểu mẫu ghi nhận thời gian thao tác và phiếu khảo sát. Nhóm kiểm tra các chức năng trên Staging và ghi nhận kết quả theo từng vai trò.

| Vai trò | Số ca đạt | Nội dung tiêu biểu |
| :--- | ---: | :--- |
| Lễ tân | 9/9 | Kiểm tra quyền theo chi nhánh và thời điểm cấp mã mở cửa khi nhận phòng ở chế độ mô phỏng. |
| Thu ngân | 11/11 | Chặn mở ca trùng, xử lý hoàn tiền D23, gửi hóa đơn đính kèm PDF và đối soát cuối ca. |
| Buồng phòng | 9/9 | Cập nhật trạng thái qua SignalR, chặn nhận phòng chưa dọn và kiểm tra giao diện ở kích thước 375 × 812 px. |
| **Tổng cộng** | **29/29** | **Hoàn thành kiểm tra kỹ thuật trên Staging.** |

Đến thời điểm chốt báo cáo, nhóm chưa tổ chức phiên nghiệm thu với người dùng. [Biên bản UAT và bảng đo KPI](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md) cùng [phiếu khảo sát SUS](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/SUS-OPERATIONS-WEEK10.md) sẽ được sử dụng trong Tuần 11.

---

## 3. Kết quả kiểm thử và triển khai Tuần 10

### 3.1. Đối chiếu kết quả kiểm thử tự động

| Hạng mục | Tuần 09 | Tuần 10 | Thay đổi |
| :--- | ---: | ---: | :--- |
| Backend – Application | 896/896 | 952/952 | Tăng 56 bài |
| Backend – Domain | 1/1 | 1/1 | Giữ nguyên |
| Backend – WebApi | 177/177 | 182/182 | Tăng 5 bài |
| **Tổng Backend** | **1.074/1.074** | **1.135/1.135** | **Tăng 61 bài** |
| **Frontend – Vitest** | **955/955** | **1.195/1.195** | **Tăng 240 bài, từ 81 lên 91 tệp** |

Trong lần kiểm tra Tuần 10, quá trình biên dịch Backend và Frontend hoàn tất mà không ghi nhận lỗi hoặc cảnh báo. Các lần rà soát NuGet và npm tại mốc kiểm tra không ghi nhận lỗ hổng trong các gói phụ thuộc.

Theo [báo cáo độ bao phủ Backend M18](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md), các bài kiểm thử đã thực thi 11.218/13.819 dòng mã (81,18%) và 3.965/6.588 nhánh (60,19%). Cả bốn nhóm chức năng đều đạt ngưỡng 70% về độ bao phủ dòng mã, gồm đặt phòng (84,17%), tính giá (76,12%), thanh toán và hoàn tiền (81,71%), cô lập dữ liệu và phân quyền (72,78%).

### 3.2. Kết quả Playwright trên Local và Staging

| Môi trường | Thời điểm | Kết quả |
| :--- | :--- | :--- |
| Local | 11/12 | Đạt 17/17, không có ca bị bỏ qua. |
| Staging tại [`973be44`](https://github.com/GinNgo/hotel-saas-v2/commit/973be44) | 11/12 | 10 ca đạt đầy đủ, 1 ca đạt một phần (W8-04), 1 ca lỗi giao diện SmartLock (W9-03) và 5 ca chưa đủ điều kiện chạy (W8-03, W8-07, W8-08, W8-10, W9-04). |
| Staging tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480) | 17/12 | Chạy trực tiếp 17/17 ca trong 111,98 giây. Tất cả đều đạt ngay trong một lượt chạy. |
| GitHub Actions | `776a480` | [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) chạy 3/3 ca thuộc nhóm `@public`, cả 3 đều đạt. |

Minh chứng cho kết quả 17/17 trên Staging được lưu trong [biên bản chạy lại ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md).

### 3.3. Kết quả kiểm thử tải bằng k6

#### a. Tìm kiếm phòng và tra cứu danh mục tỉnh

Bảng dưới đây trình bày thời gian phản hồi tính bằng mili giây. VUs là số người dùng ảo đồng thời. Chỉ số p99 cho biết mức thời gian mà 99% yêu cầu hoàn tất trong khoảng đó hoặc nhanh hơn.

| Lần đo | VUs | API tỉnh p95 | API tỉnh p99 | Tìm phòng p95 | Tìm phòng p99 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Tuần 09, ngày 05/12 | 100 | 108,91 | 488,31 | 642,83 | 841,47 |
| 12/12, trước khi tối ưu | 100 | 265,52 | 510,54 | 257,47 | 462,05 |
| 12/12, sau khi tối ưu | 100 | 54,09 | 213,66 | 292,29 | 376,89 |
| 12/12, sau khi tối ưu | 50 | 112,98 | 299,43 | 106,47 | 401,60 |
| 17/12, kiểm tra lại | 100 | 185,44 | **446,82** | 361,91 | 670,58 |

Ở mức 50 VUs, p95 tìm phòng là 106,47 ms, đạt mục tiêu KPI-04 tối đa 300 ms. Trong lần chạy 100 VUs ngày 17/12, API tìm phòng đạt cả hai ngưỡng p95 dưới 800 ms và p99 dưới 1.500 ms. Riêng API tỉnh vượt ngưỡng p99 thêm 46,82 ms nên k6 trả mã `99`.

Lần chạy ngày 17/12 ghi nhận 15.463 yêu cầu và không có lỗi HTTP 5xx. Kịch bản chấp nhận phản hồi HTTP 429 khi hệ thống áp dụng giới hạn tần suất. Vì vậy, tỷ lệ kiểm tra đạt 100% vẫn bao gồm những yêu cầu bị giới hạn. Hai lần chạy sau khi tối ưu sử dụng máy và điều kiện mạng khác nhau. Nhóm cần đo lại trong cùng điều kiện để xác định nguyên nhân chênh lệch.

Với tìm kiếm có hỗ trợ AI, cả 5 yêu cầu trong lần chạy thử ngày 12/12 đều trả HTTP 200. Thời gian phản hồi trung bình là 1,24 giây và p95 là 1,40 giây.

Minh chứng được lưu trong [kết quả k6 trước và sau khi tối ưu](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md).

#### b. Kết nối SignalR và kiểm tra quyền theo chi nhánh

| Mức tải | Số phiên WebSocket | Kết nối thành công | Yêu cầu sai chi nhánh bị chặn | p95 của `negotiate` | p95 của `JoinProperty` | Mã thoát |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 VUs | 303 | 100% | 303/303 | 41,46 ms | 95,89 ms | 0 |
| 50 VUs | 11.588 | 99,98% | 11.585/11.585 | 623,31 ms | 430 ms | 99 |
| 100 VUs | 13.956 | 99,98% | 13.948/13.948 | 524,42 ms | 795 ms | 99 |

Cả ba mức tải đều đạt yêu cầu về tỷ lệ kết nối và từ chối truy cập sai chi nhánh. Chỉ lần chạy 5 VUs đạt đồng thời hai ngưỡng p95 dưới 200 ms cho `negotiate` và dưới 150 ms cho `JoinProperty`. Hai chỉ số này đo thời gian thiết lập kết nối và tham gia nhóm. Độ trễ từ lúc phát đến lúc nhận thông báo cần được đo riêng.

Chi tiết được lưu trong [biên bản kiểm thử SignalR và tìm kiếm ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### 3.4. Các mốc tích hợp và triển khai

| Mốc kiểm tra | Lần chạy | Phạm vi |
| :--- | :--- | :--- |
| [`d273de2`](https://github.com/GinNgo/hotel-saas-v2/commit/d273de2) | [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) | Kiểm tra mã nguồn trên `develop` sau [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68). |
| [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480) | [CI Run 49806602599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602599) và [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780) | Kiểm tra và triển khai phiên bản Staging qua [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69). |
| [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5) | [CI Run 49897402076](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49897402076) | Kiểm tra nhánh của [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) trước khi hợp nhất tại [`e129c96`](https://github.com/GinNgo/hotel-saas-v2/commit/e129c96). |
| [`c5e498f`](https://github.com/GinNgo/hotel-saas-v2/commit/c5e498f) | [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) | Kiểm tra nhánh của [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71) trước khi hợp nhất tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307). |

---

## 4. Khai báo sử dụng AI

Trong Tuần 10, các thành viên sử dụng AI để hỗ trợ phân tích lỗi, viết mã, chuẩn bị kịch bản kiểm thử và tổng hợp tài liệu. Mỗi thành viên rà soát phần mã được đề xuất và đối chiếu kết quả với dữ liệu thực tế của phần việc mình phụ trách.

| Thành viên | Công cụ và mô hình | Nội dung hỗ trợ |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Google Antigravity (Gemini 4 Neon, Gemini 4 Carbon) | Phân tích cấu hình Firebase, xử lý hóa đơn và SmartLock, cập nhật CI và tổng hợp độ bao phủ kiểm thử. |
| Nguyễn Khôi Nguyên | ChatGPT / Codex (GPT-6 Codex), Kiro (Claude Opus 5.5) | Phân tích API danh mục tỉnh, chuẩn bị kịch bản k6 và rà soát khả năng tiếp cận giao diện. |
| Trần Trọng Tân | Google Antigravity (Gemini 4 Neon) | Điều chỉnh lịch nhận phòng và cấu hình SMTP trong Playwright, phân tích lỗi, chuẩn bị biểu mẫu UAT, KPI và SUS. |

Mô hình `gemini-3.5-flash-lite` được tích hợp trong tính năng tìm kiếm của sản phẩm trên Staging. Nhóm trình bày riêng các công cụ hỗ trợ phát triển trong [bản khai báo AI Tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) và [nội dung điền biểu mẫu](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt).

---

## 5. Các công việc còn lại và kế hoạch thực hiện Tuần 11

### 5.1. Các nội dung cần tiếp tục thực hiện

Nhóm cần kiểm tra lại p99 của API danh mục tỉnh và độ trễ SignalR ở mức 50 và 100 VUs. Đối với phần đánh giá người dùng, nhóm sẽ tổ chức các phiên thử trên Staging, ghi nhận từng lượt thao tác và tổng hợp phiếu khảo sát hợp lệ.

| Nội dung | Kế hoạch đo |
| :--- | :--- |
| UAT | Ghi nhận kết quả của người tham gia theo 29 ca nghiệp vụ thuộc ba vai trò vận hành. |
| KPI-01 | Đo ít nhất 5 lượt từ lúc nhập điều kiện tìm kiếm đến khi nhận mã giữ phòng ở trạng thái `PendingPayment`. Mục tiêu tối đa 3 phút. |
| KPI-02 | Đo ít nhất 5 lượt nhận phòng và 5 lượt trả phòng kèm xuất hóa đơn. Mục tiêu tối đa 2 phút cho từng nghiệp vụ. |
| SUS | Thu tối thiểu 10 phiếu hợp lệ, gồm ít nhất 5 phiếu của nhóm khách hàng và quản lý, 5 phiếu của nhóm vận hành. |

### 5.2. Phân công công việc từ ngày 17/12 đến ngày 25/12/2026

#### a. Ngô Võ Tuấn An (`24TX810001`)

- Xây dựng trang `/platform-monitoring` để theo dõi hạ tầng, hiệu năng API, cảnh báo giao dịch và mức sử dụng AI.
- Thực hiện kiểm tra bảo mật bằng OWASP ZAP Baseline (M15), diễn tập sao lưu, phục hồi cơ sở dữ liệu và quay lại phiên bản trước (M12). Ghi nhận thời gian phục hồi và mức mất dữ liệu thực tế.
- Hỗ trợ môi trường thử nghiệm, tổng hợp báo cáo theo Mẫu 5 của Khoa và phối hợp kiểm tra độ trùng lặp với mục tiêu không quá 20%.

#### b. Nguyễn Khôi Nguyên (`24TX810011`)

- Chuẩn bị phiên thử trên cổng khách, phối hợp với Tân đo KPI-01 và thu phiếu SUS của nhóm khách hàng, quản lý.
- Kiểm tra lại khả năng tiếp cận giao diện sau khi sửa và hoàn thiện nội dung báo cáo về hiệu năng, AI và khả năng tiếp cận.

#### c. Trần Trọng Tân (`24TX810025`)

- Tổ chức các phiên UAT cho lễ tân, thu ngân và buồng phòng. Ghi nhận KPI-02, phối hợp đo KPI-01 và tổng hợp thời gian thao tác.
- Thu phiếu SUS của nhóm vận hành, tổng hợp kết quả khảo sát của cả nhóm và lưu minh chứng.
- Chạy lại 17 kịch bản Playwright sau khi tích hợp trang giám sát và hoàn thiện nội dung báo cáo về kiểm thử, vận hành.

Nhóm theo dõi tiến độ trong [kế hoạch chi tiết Tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md) và [bảng giao việc của từng thành viên](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/team/GIAO-VIEC-VA-PROMPT-TUAN-11.txt).

---

## 6. Tổng kết

Trong Tuần 10, nhóm đã khắc phục lỗi giữ phòng sau xác thực OTP, điều chỉnh thời điểm cấp mã mở cửa và kiểm tra được quy trình từ ghi nhận chuyển khoản đến đối soát cuối ca. Sau khi bổ sung dữ liệu thử nghiệm và sửa các lỗi ở lần chạy đầu, cả 17 kịch bản Playwright đều đạt trên Local và Staging.

Qua kiểm thử tải, nhóm xác nhận hệ thống từ chối các yêu cầu tham gia sai chi nhánh trong phạm vi đã thử. Hai vấn đề cần tiếp tục theo dõi là thời gian phản hồi của API danh mục tỉnh và độ trễ khi thiết lập kết nối SignalR. Trong Tuần 11, nhóm sẽ tập trung tổ chức các phiên nghiệm thu với người dùng để bổ sung kết quả đo thời gian thao tác và đánh giá mức độ dễ sử dụng của hệ thống.

