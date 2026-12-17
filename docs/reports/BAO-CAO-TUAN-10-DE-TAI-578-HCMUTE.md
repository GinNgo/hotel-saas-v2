**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 10 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 10/12/2026 – 16/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc triển khai Tuần 10:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480), [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780)  
**Mốc tích hợp kiểm thử:** `develop` tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307) sau [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)  

Ngày 17/12/2026, nhóm chạy lại Playwright và k6 trên phiên bản đã triển khai ngày 16/12. Nhóm bổ sung kết quả của lần kiểm tra này vào báo cáo Tuần 10 và cập nhật tài liệu trên `develop` tại [`8544de4`](https://github.com/GinNgo/hotel-saas-v2/commit/8544de4) qua [PR #72](https://github.com/GinNgo/hotel-saas-v2/pull/72), trên `main` tại [`433d1ba`](https://github.com/GinNgo/hotel-saas-v2/commit/433d1ba) qua [PR #73](https://github.com/GinNgo/hotel-saas-v2/pull/73).

| STT | Họ và tên | MSSV | GitHub | Báo cáo cá nhân Tuần 10 |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) | [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 09

Sau khi nhận được góp ý của giảng viên hướng dẫn về báo cáo Tuần 09, nhóm tiếp tục thực hiện các nội dung còn lại trên môi trường Staging.

### 1.1. Kiểm thử tải chức năng tìm kiếm phòng và thông báo theo chi nhánh

Ở Tuần 09, khi chạy k6 với 100 người dùng ảo, nhóm ghi nhận thời gian phản hồi p99 của API danh mục tỉnh là 488,31 ms, vượt ngưỡng 400 ms.

Sau khi bổ sung bộ nhớ đệm, nhóm chạy lại vào ngày 12/12 và ghi nhận p99 còn 213,66 ms. Tuy nhiên, ở lần kiểm tra ngày 17/12, kết quả là 446,82 ms. Nhóm sẽ tiếp tục kiểm tra nguyên nhân chênh lệch giữa hai lần chạy.

Đối với SignalR, nhóm đã kiểm tra quyền truy cập giữa hai chi nhánh thuộc cùng một doanh nghiệp. Hệ thống từ chối các yêu cầu tham gia sai chi nhánh. Thời gian thiết lập kết nối và tham gia nhóm thông báo vẫn vượt ngưỡng ở mức 50 và 100 người dùng ảo.

### 1.2. Kiểm tra việc xuất hóa đơn, gửi email và đối soát thanh toán

Trong Tuần 09, nhóm chưa có đủ dữ liệu trên Staging để kiểm tra việc xuất hóa đơn và gửi email cho khách. Sang Tuần 10, nhóm đã phát hành hóa đơn, kiểm tra tệp PDF đính kèm trong email và bổ sung mã QR, mã số thuế còn thiếu trên hóa đơn tại quầy.

Nhóm cũng đã thực hiện giao dịch chuyển khoản 2.000 đồng qua VietQR, kiểm tra trạng thái đơn sau khi nhận thông báo từ SePay và đối chiếu số tiền khi đóng ca.

### 1.3. Hoàn thiện kiểm thử Playwright và kiểm tra các nghiệp vụ vận hành

Nhóm đã khắc phục lỗi giữ phòng sau khi xác thực OTP và chạy đủ 17 kịch bản Playwright trên Local và Staging.

Đối với các nghiệp vụ của lễ tân, thu ngân và buồng phòng, nhóm đã kiểm tra 29 trường hợp trên Staging. Phần nghiệm thu với người dùng, đo thời gian thao tác và khảo sát mức độ dễ sử dụng được chuyển sang Tuần 11.

### 1.4. Đối chiếu đóng góp của từng thành viên trên GitHub

Nhóm thống kê các commit phát sinh [từ sau mốc `94e6fc9` đến `433d1ba`](https://github.com/GinNgo/hotel-saas-v2/compare/94e6fc9...433d1ba), bao gồm các lần cập nhật tài liệu ngày 09/12 và bổ sung kết quả kiểm thử ngày 17/12. Sau khi loại 30 commit hợp nhất khỏi tổng số 77 commit, nhóm thống kê 47 commit còn lại theo từng thành viên.

| Thành viên | Số commit (không tính merge) | Nội dung chính |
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

Trong Tuần 10, em tiếp tục xử lý các lỗi phát sinh trên Staging và phối hợp với Nguyên, Tân kiểm tra lại chức năng đặt phòng, thanh toán và xuất hóa đơn.

#### a. Khắc phục lỗi giữ phòng sau khi xác thực OTP

Ngày 13/12, khi thực hiện ca AC1.2, nhóm đã xác thực OTP thành công trên trình duyệt nhưng chưa nhận được mã giữ phòng. Nguyên nhân là ứng dụng trên VPS chưa đọc được tệp cấu hình để khởi tạo Firebase Admin.

Để khắc phục, em bổ sung tệp cấu hình trên VPS và chỉnh lại đường dẫn trong Docker Compose. Tệp chứa thông tin xác thực được lưu riêng trên máy chủ.

Nhóm thực hiện lại thao tác đặt phòng tại Anantara Hoi An Resort, chọn hạng phòng Garden View Balcony Room cho hai khách. Giá phòng một đêm là 1.850.000 đồng, số tiền đặt cọc dự kiến là 555.000 đồng.

| Ngày | Kết quả thực tế |
| :--- | :--- |
| 13/12 | Trình duyệt xác thực OTP thành công nhưng máy chủ báo lỗi Firebase Admin. Hệ thống chưa tạo mã đơn. |
| 15/12 | API giữ phòng trả HTTP 201. Đơn `RES-R6NF7V` được giữ từ 00:52:43 đến 01:07:43. |
| 16/12 | Nhóm thử lại bằng số điện thoại thử nghiệm của lần đầu. Đơn `RES-Q366VG` được giữ từ 15:01:51 đến 15:16:51. |

Trong cả hai lần kiểm tra lại, hệ thống đều tạo mã đơn và giữ phòng trong 15 phút. Nhóm dừng ở trạng thái `PendingPayment` để kiểm tra thời hạn giữ phòng. Phần xác nhận đơn sau khi thanh toán được thực hiện trên một đơn khác.

**Minh chứng** – [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a458469), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53), [`b4967f4`](https://github.com/GinNgo/hotel-saas-v2/commit/b4967f4) và [CD Run 49368635458](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49368635458).

[Ảnh báo giá trước khi nhập OTP](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/ac1-2026-12-14/01-quote-before-otp.png) · [Ảnh kết quả giữ phòng](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png)

![Báo giá trước khi xác thực OTP](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/ac1-2026-12-14/01-quote-before-otp.png)

![Đơn RES-R6NF7V đang chờ thanh toán sau khi giữ phòng](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/ac1-2026-12-14/02-hold-pending-payment-RES-R6NF7V.png)

#### b. Hoàn thiện chức năng xuất hóa đơn và đối soát cuối ca

Khi kiểm tra email gửi cho khách, Nguyên phát hiện [hóa đơn của đơn đặt tại quầy thiếu mã QR và mã số thuế](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/evidence/week10/finance-invoice-qr-missing.png). Sau khi cập nhật, khách có thể quét mã QR để tra cứu bằng mã đặt phòng. Nếu hóa đơn thiếu mã số thuế, hệ thống sẽ lấy thông tin này từ cấu hình mẫu in.

Phần thanh toán qua SePay cũng được cập nhật để khách có thể chọn đặt cọc 30% hoặc thanh toán toàn bộ tiền phòng.

Ngày 16/12, em kiểm tra chuyển khoản qua VietQR trên đơn `RES-FZETVH` và thực hiện các bước nhận phòng, thu tiền mặt, trả phòng và gửi hóa đơn trên đơn `RES-X3YB5P`.

| Nội dung | Mã đối chiếu | Kết quả |
| :--- | :--- | :--- |
| Chuyển khoản VietQR | `RES-FZETVH` | SePay ghi nhận 2.000 đồng với mã `SEPAY-107989009`. Webhook trả HTTP 200, giao dịch chuyển sang `Completed` và đơn chuyển sang `Confirmed`. |
| Xuất hóa đơn | `INV-20261216-RES-X3YB5P` | Tiền trước thuế 740.741 đồng, VAT 8% tương ứng 59.259 đồng, tổng cộng 800.000 đồng. PDF có mã số thuế và mã QR tra cứu đơn. |
| Gửi hóa đơn | `RES-X3YB5P` | API trả HTTP 200 với `sent: true` và `hasPdfAttachment: true`. |
| Đóng ca | `SH-20261216-01` | Quỹ đầu ca 1.500.000 đồng cộng 1.598.000 đồng thu bằng tiền mặt, khớp số kiểm đếm 3.098.000 đồng. Khoản chuyển khoản 2.000 đồng được ghi riêng. Chênh lệch bằng 0 đồng. |

![Hóa đơn tại quầy sau khi bổ sung mã số thuế và mã QR](https://raw.githubusercontent.com/GinNgo/hotel-saas-v2/main/docs/reports/evidence/week10/finance-invoice-pdf-qr-INV-20261216-RES-X3YB5P.png)

**Minh chứng** – [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e), [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07) và [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b53549).

#### c. Điều chỉnh thời điểm cấp mã mở cửa phòng

Sau khi khách chuyển khoản cho đơn `RES-FZETVH`, trang tra cứu đã hiển thị mã mở cửa dù khách chưa làm thủ tục nhận phòng tại quầy.

Sau khi điều chỉnh, hệ thống chỉ cấp mã khi lễ tân làm thủ tục nhận phòng cho khách tại phòng có đăng ký thiết bị khóa. Mã không còn hiển thị trên trang tra cứu của khách. Lễ tân có thể xem mã trong 15 giây để bàn giao cho khách. Hệ thống thu hồi mã khi khách trả phòng, hủy đơn hoặc không đến nhận phòng.

**Minh chứng** – [`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e42), [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) và [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69).

#### d. Hoàn thiện giao diện, đăng nhập và cập nhật tài liệu

- Điều chỉnh màn hình đăng nhập để khách có thể sử dụng email, tên đăng nhập hoặc số điện thoại.
- Sửa lỗi mất thông tin phòng đã chọn khi khách đăng nhập rồi quay lại trang đặt phòng.
- Điều chỉnh độ tương phản của chữ trên trang bảng giá, tiêu đề các trang quản trị và vị trí các nút thao tác trên thẻ phòng.
- Xử lý cảnh báo NuGet, cập nhật Vite lên phiên bản 8.3.8 và thay đổi nguồn tải ảnh Docker để hạn chế lỗi HTTP 429 khi chạy CI.
- Cập nhật 26 tệp đặc tả, thiết kế và kế hoạch kiểm thử, sửa 29 liên kết bị lỗi trong thư mục `docs`. Kết quả kiểm tra lại cho thấy cả 260 liên kết đều hợp lệ.

**Minh chứng** – [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4b), [`312d484`](https://github.com/GinNgo/hotel-saas-v2/commit/312d484), [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e822), [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80), [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5) và [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488).

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

Tiếp tục công việc từ Tuần 09, em kiểm tra lại thời gian phản hồi của API danh mục tỉnh và thực hiện kiểm thử tải SignalR trên Staging.

#### a. Cải thiện thời gian phản hồi của API danh mục tỉnh

Trước khi điều chỉnh, mỗi lần có yêu cầu lấy danh mục tỉnh, `LocationsController` đều chuyển cùng một danh sách sang định dạng JSON. Để tránh lặp lại bước này, em lưu sẵn kết quả chuyển đổi vào bộ nhớ đệm.

Ngày 12/12, kết quả chạy cùng kịch bản `public-search.k6.js` với 100 người dùng ảo cho thấy p99 giảm từ 510,54 ms xuống 213,66 ms sau khi bổ sung bộ nhớ đệm.

Ngày 17/12, em cùng An chạy lại kịch bản trên phiên bản dùng để kiểm thử Playwright. Lần này p99 tăng lên 446,82 ms. Kết quả từng lần đo được trình bày ở mục 3.3.

**Minh chứng** – [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec82), [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52) và [CD Run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111).

#### b. Kiểm thử tải SignalR

Sau khi nhóm tạo thêm chi nhánh thứ hai, em dùng tài khoản lễ tân của chi nhánh `MAIN` để thử tham gia nhóm thông báo của chi nhánh `E2E-W10-B`.

Ở mỗi mức tải 5, 50 và 100 người dùng ảo, kịch bản ghi nhận số kết nối thành công và số lần hệ thống trả về `ERR_PROPERTY_FORBIDDEN` khi tài khoản yêu cầu tham gia sai chi nhánh.

**Minh chứng** – [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2df) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71).

#### c. Kiểm tra hóa đơn và khả năng tiếp cận giao diện

Tệp PDF đính kèm email của đơn đặt tại quầy thiếu mã QR và mã số thuế. Em chụp lại hóa đơn và chuyển cho An kiểm tra phần xuất PDF.

Kết quả kiểm tra sáu màn hình trên Staging bằng `axe-core` cho thấy hai vị trí chưa đạt độ tương phản 4,5:1. Chữ trên nhãn trạng thái đạt 3,76:1 và phần chữ phụ trên trang bảng giá đạt 4,42:1. Ngoài ra, năm trang quản trị còn sử dụng chung tiêu đề với trang đặt phòng của khách.

**Minh chứng** – [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c76) và [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4b).

### 2.3. Trần Trọng Tân (`24TX810025`)

Trong Tuần 10, em tiếp tục hoàn thiện các kịch bản Playwright còn lại từ Tuần 09 và chuẩn bị nội dung kiểm thử cho ba bộ phận lễ tân, thu ngân và buồng phòng.

#### a. Khắc phục lỗi kiểm thử nhận phòng tại quầy

Ở Tuần 09, Flow 06 sử dụng giờ nhận phòng cố định là 14 giờ. Khi chạy kiểm thử sau thời điểm cho phép, Backend từ chối yêu cầu nhận phòng tại quầy.

Để khắc phục, em điều chỉnh cách tính ngày và giờ nhận phòng theo thời điểm chạy kiểm thử, sử dụng múi giờ `Asia/Ho_Chi_Minh`. Kịch bản W9-04 cũng được bổ sung cấu hình gửi hóa đơn qua email cho từng môi trường.

Ngày 11/12, cả 12 kịch bản của Tuần 08 và 5 kịch bản của Tuần 09 đều chạy thành công trên Local.

**Minh chứng** – [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f).

#### b. Kiểm thử Playwright trên Staging

Cũng trong ngày 11/12, chỉ 10/17 kịch bản chạy thành công đầy đủ trên Staging. Bảng dưới đây ghi lại những vấn đề gặp phải ở 7 kịch bản còn lại.

| Kịch bản | Nội dung ghi nhận ngày 11/12 |
| :--- | :--- |
| W8-04 | Kiểm tra được phần hiển thị thông tin thanh toán, chưa thực hiện đầy đủ các bước kiểm tra webhook. |
| W9-03 | Hai nút thao tác trên thẻ phòng bị tràn ra ngoài, ảnh hưởng đến bước kiểm tra khóa phòng. |
| W8-03 | Chưa có tài khoản khách đã xác thực số điện thoại. |
| W8-07, W8-10 | Gói Starter đã sử dụng hết số nhân sự và chi nhánh cho phép. |
| W8-08 | Chưa có đơn đặt phòng đủ điều kiện để kiểm tra hoàn tiền D23. |
| W9-04 | Staging chưa được cấu hình gửi email qua SMTP. |

Sau khi An cập nhật giao diện và nhóm bổ sung dữ liệu kiểm thử, em chỉnh lại cách chọn thông tin giữ phòng ở W8-03 và cách lọc phòng đã dọn ở W8-06. Ngày 17/12, cả 17 kịch bản đều chạy thành công trên Staging trong 111,98 giây.

**Minh chứng** – [Danh sách các lỗi và điều kiện còn thiếu khi kiểm thử](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/WEEK10-OPERATIONS-ISSUES.md), [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302a) và [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70).

#### c. Chuẩn bị các trường hợp kiểm thử nghiệp vụ và khảo sát người dùng

Các trường hợp kiểm thử được chia theo công việc của từng bộ phận. Trước khi tổ chức cho người dùng thực hiện, em kiểm tra lại từng trường hợp trên Staging.

| Vai trò | Số ca đạt | Nội dung tiêu biểu |
| :--- | ---: | :--- |
| Lễ tân | 9/9 | Kiểm tra quyền theo chi nhánh và thời điểm cấp mã mở cửa khi nhận phòng ở chế độ mô phỏng. |
| Thu ngân | 11/11 | Chặn mở ca trùng, xử lý hoàn tiền D23, gửi hóa đơn đính kèm PDF và đối soát cuối ca. |
| Buồng phòng | 9/9 | Cập nhật trạng thái qua SignalR, chặn nhận phòng chưa dọn và kiểm tra giao diện ở kích thước 375 × 812 px. |
| **Tổng cộng** | **29/29** | **Kết quả kiểm tra chức năng trên Staging** |

Nhóm đã chuẩn bị [biên bản UAT và bảng ghi thời gian thao tác](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md) cùng [phiếu khảo sát SUS](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/SUS-OPERATIONS-WEEK10.md). Thời gian thao tác và điểm khảo sát sẽ được tổng hợp sau khi người dùng tham gia đánh giá trong Tuần 11.

#### d. Cập nhật báo cáo và minh chứng cá nhân

Trước khi đưa vào báo cáo, em rà soát 26 ảnh minh chứng và che thông tin cá nhân. Trong 24 commit nêu ở mục 1.4, có 23 commit cập nhật tài liệu và 1 commit cập nhật mã kiểm thử kèm minh chứng.

---

## 3. Kết quả kiểm thử và triển khai Tuần 10

### 3.1. Đối chiếu kết quả kiểm thử tự động

So với Tuần 09, nhóm bổ sung 61 bài kiểm thử Backend và 240 bài kiểm thử Frontend. Kết quả của hai tuần được tổng hợp trong bảng sau.

| Hạng mục | Tuần 09 | Tuần 10 | Thay đổi |
| :--- | ---: | ---: | :--- |
| Backend – Application | 896/896 | 952/952 | Tăng 56 bài |
| Backend – Domain | 1/1 | 1/1 | Giữ nguyên |
| Backend – WebApi | 177/177 | 182/182 | Tăng 5 bài |
| **Tổng Backend** | **1.074/1.074** | **1.135/1.135** | **Tăng 61 bài** |
| **Frontend – Vitest** | **955/955** | **1.195/1.195** | **Tăng 240 bài, từ 81 lên 91 tệp** |

Backend và Frontend đều biên dịch thành công. Sau khi cập nhật các thư viện, nhóm kiểm tra lại bằng NuGet và npm. Tại thời điểm kiểm tra, cả hai công cụ đều không còn ghi nhận cảnh báo lỗ hổng trong các gói phụ thuộc.

Theo [báo cáo độ bao phủ Backend M18](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md), các bài kiểm thử đã thực thi 11.218/13.819 dòng mã (81,18%) và 3.965/6.588 nhánh (60,19%). Cả bốn nhóm chức năng đều đạt ngưỡng 70% về độ bao phủ dòng mã, gồm đặt phòng (84,17%), tính giá (76,12%), thanh toán và hoàn tiền (81,71%), cô lập dữ liệu và phân quyền (72,78%).

### 3.2. Kết quả Playwright trên Local và Staging

| Môi trường | Thời điểm | Kết quả |
| :--- | :--- | :--- |
| Local | 11/12 | Đạt 17/17, không có ca bị bỏ qua. |
| Staging tại [`973be44`](https://github.com/GinNgo/hotel-saas-v2/commit/973be44) | 11/12 | 10/17 kịch bản thành công, 1 kịch bản đạt một phần, 1 kịch bản lỗi và 5 kịch bản chưa đủ điều kiện thực hiện. |
| Staging tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480) | 17/12 | 17/17 kịch bản thành công trong 111,98 giây, không có kịch bản bị bỏ qua. |

Kết quả 17/17 được ghi nhận trong [lần chạy trực tiếp trên Staging ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md). Riêng trên GitHub Actions, nhóm chạy 3 kịch bản có nhãn `@public` ở chế độ chỉ đọc. Cả 3 kịch bản đều thành công tại [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018).

### 3.3. Kết quả kiểm thử tải bằng k6

#### a. Tìm kiếm phòng và tra cứu danh mục tỉnh

Nhóm sử dụng k6 để kiểm tra thời gian phản hồi ở hai mức tải 50 và 100 người dùng ảo (VUs). Các giá trị p95 và p99 trong bảng được tính bằng mili giây.

| Lần đo | VUs | API tỉnh p95 | API tỉnh p99 | Tìm phòng p95 | Tìm phòng p99 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Tuần 09, ngày 05/12 | 100 | 108,91 | 488,31 | 642,83 | 841,47 |
| 12/12, trước khi tối ưu | 100 | 265,52 | 510,54 | 257,47 | 462,05 |
| 12/12, sau khi tối ưu | 100 | 54,09 | 213,66 | 292,29 | 376,89 |
| 12/12, sau khi tối ưu | 50 | 112,98 | 299,43 | 106,47 | 401,60 |
| 17/12, kiểm tra lại | 100 | 185,44 | **446,82** | 361,91 | 670,58 |

Với 50 người dùng ảo, thời gian phản hồi p95 của chức năng tìm phòng là 106,47 ms, đạt yêu cầu KPI-04 (tối đa 300 ms).

Ở lần chạy 100 người dùng ảo ngày 17/12, thời gian phản hồi của chức năng tìm phòng vẫn nằm trong giới hạn cho phép. Riêng p99 của API danh mục tỉnh vượt ngưỡng 46,82 ms nên k6 trả về mã `99`. Nhóm thực hiện hai lần đo sau khi tối ưu trên hai máy khác nhau, do đó cần kiểm tra lại trong cùng điều kiện mạng.

Trong 15.463 yêu cầu ngày 17/12, nhóm không ghi nhận lỗi HTTP 5xx. Khi số yêu cầu vượt giới hạn cho phép, hệ thống trả về HTTP 429. Kịch bản k6 tính trường hợp này là đúng với quy định giới hạn tần suất của hệ thống.

Ngày 12/12, nhóm cũng kiểm tra chức năng tìm kiếm có hỗ trợ AI. Cả 5 yêu cầu đều trả về HTTP 200, thời gian phản hồi trung bình là 1,24 giây và p95 là 1,40 giây.

**Minh chứng** – [Kết quả kiểm thử trước và sau khi bổ sung bộ nhớ đệm](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md).

#### b. Kết nối SignalR và kiểm tra quyền theo chi nhánh

| Mức tải | Số phiên WebSocket | Kết nối thành công | Yêu cầu sai chi nhánh bị chặn | p95 của `negotiate` | p95 của `JoinProperty` | Mã thoát |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 VUs | 303 | 100% | 303/303 | 41,46 ms | 95,89 ms | 0 |
| 50 VUs | 11.588 | 99,98% | 11.585/11.585 | 623,31 ms | 430 ms | 99 |
| 100 VUs | 13.956 | 99,98% | 13.948/13.948 | 524,42 ms | 795 ms | 99 |

Trong hai lần chạy với 50 và 100 người dùng ảo, hệ thống từ chối đủ 25.533/25.533 yêu cầu tham gia sai chi nhánh. Tuy nhiên, thời gian phản hồi p95 ở cả hai bước `negotiate` và `JoinProperty` đều vượt ngưỡng tương ứng là 200 ms và 150 ms.

Hai bước trên được thực hiện khi thiết lập kết nối và tham gia nhóm thông báo. Nhóm chưa sử dụng các số liệu này để đánh giá thời gian từ lúc phát đến lúc nhận thông báo.

**Minh chứng** – [Kết quả kiểm thử SignalR và tìm kiếm phòng ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### 3.4. Các mốc tích hợp và triển khai

| Mốc kiểm tra | Lần chạy | Phạm vi |
| :--- | :--- | :--- |
| [`d273de2`](https://github.com/GinNgo/hotel-saas-v2/commit/d273de2) | [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) | Kiểm tra nhánh `develop` của PR #69 sau [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68). |
| [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a480) | [CI Run 49806602599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602599) và [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780) | Kiểm tra và triển khai phiên bản Staging qua [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69). |
| [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5) | [CI Run 49897402076](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49897402076) | Kiểm tra nhánh của [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) trước khi hợp nhất tại [`e129c96`](https://github.com/GinNgo/hotel-saas-v2/commit/e129c96). |
| [`c5e498f`](https://github.com/GinNgo/hotel-saas-v2/commit/c5e498f) | [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) | Kiểm tra nhánh của [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71) trước khi hợp nhất tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307). |

---

## 4. Khai báo sử dụng AI

Trong Tuần 10, các thành viên sử dụng AI để hỗ trợ phân tích lỗi, điều chỉnh mã nguồn và xây dựng các bài kiểm thử. Từng thành viên kiểm tra lại phần công việc của mình trên Local hoặc Staging trước khi tổng hợp kết quả.

| Thành viên | Công cụ AI | Phiên bản / Model |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon, Gemini 4 Carbon |
| Nguyễn Khôi Nguyên | ChatGPT / Codex và Kiro | GPT-6 Codex và Claude Opus 5.5 |
| Trần Trọng Tân | Google Antigravity | Gemini 4 Neon |

Riêng `gemini-3.5-flash-lite` là model được tích hợp trong chức năng tìm kiếm phòng của hệ thống trên Staging.

Nội dung các prompt, phần AI hỗ trợ và những nội dung từng thành viên đã chỉnh sửa được trình bày trong [bản khai báo sử dụng AI Tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) và [bản điền biểu mẫu](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt).

---

## 5. Các công việc còn lại và kế hoạch thực hiện Tuần 11

### 5.1. Các nội dung cần tiếp tục thực hiện

Nhóm tiếp tục kiểm tra thời gian phản hồi của API danh mục tỉnh ở mức 100 người dùng ảo và thời gian thiết lập kết nối SignalR ở hai mức 50 và 100 người dùng ảo.

Đối với phần đánh giá của người dùng, nhóm dự kiến thực hiện từ ngày 17/12 đến ngày 25/12/2026.

| Hạng mục | Nội dung thực hiện |
| :--- | :--- |
| UAT | Ghi nhận kết quả của người tham gia theo 29 ca nghiệp vụ thuộc ba vai trò vận hành. |
| KPI-01 | Đo ít nhất 5 lượt từ lúc nhập điều kiện tìm kiếm đến khi nhận mã giữ phòng ở trạng thái `PendingPayment`. Mục tiêu tối đa 3 phút. |
| KPI-02 | Đo ít nhất 5 lượt nhận phòng và 5 lượt trả phòng kèm xuất hóa đơn. Mục tiêu tối đa 2 phút cho từng nghiệp vụ. |
| SUS | Thu tối thiểu 10 phiếu hợp lệ, gồm ít nhất 5 phiếu của nhóm khách hàng và quản lý, 5 phiếu của nhóm vận hành. |

### 5.2. Phân công công việc Tuần 11

#### a. Ngô Võ Tuấn An (`24TX810001`)

- Xây dựng trang `/platform-monitoring` để theo dõi hạ tầng, hiệu năng API, cảnh báo giao dịch và mức sử dụng AI.
- Thực hiện kiểm tra bảo mật bằng OWASP ZAP Baseline (M15), diễn tập sao lưu, phục hồi cơ sở dữ liệu và quay lại phiên bản trước (M12). Ghi nhận thời gian phục hồi và mức mất dữ liệu thực tế.
- Hỗ trợ môi trường thử nghiệm, tổng hợp báo cáo theo Mẫu 5 của Khoa và phối hợp kiểm tra độ trùng lặp với mục tiêu không quá 20%.

#### b. Nguyễn Khôi Nguyên (`24TX810011`)

- Chuẩn bị tài khoản và hướng dẫn người tham gia thực hiện trên trang đặt phòng, phối hợp với Tân đo KPI-01 và thu phiếu SUS của nhóm khách hàng, quản lý.
- Kiểm tra lại khả năng tiếp cận giao diện sau khi sửa và hoàn thiện nội dung báo cáo về hiệu năng, AI và khả năng tiếp cận.

#### c. Trần Trọng Tân (`24TX810025`)

- Tổ chức các phiên UAT cho lễ tân, thu ngân và buồng phòng. Ghi nhận KPI-02, phối hợp đo KPI-01 và tổng hợp thời gian thao tác.
- Thu phiếu SUS của nhóm vận hành, tổng hợp kết quả khảo sát của cả nhóm và lưu minh chứng.
- Chạy lại 17 kịch bản Playwright sau khi tích hợp trang giám sát và hoàn thiện nội dung báo cáo về kiểm thử, vận hành.

Nhóm theo dõi tiến độ trong [kế hoạch chi tiết Tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md) và [bảng giao việc của từng thành viên](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/team/GIAO-VIEC-VA-PROMPT-TUAN-11.txt).

---

## 6. Tổng kết

Trong Tuần 10, nhóm đã khắc phục lỗi giữ phòng sau khi xác thực OTP, bổ sung mã QR và mã số thuế trên hóa đơn tại quầy, gửi hóa đơn qua email và đối soát giao dịch VietQR trên Staging.

Kết quả kiểm thử Backend đạt 1.135/1.135, Frontend đạt 1.195/1.195 bài kiểm thử thành công. Các kịch bản Playwright còn vướng ở lần chạy đầu đã được kiểm tra lại và cả 17 kịch bản đều thực hiện thành công trên Local và Staging.

Trong Tuần 11, nhóm tiếp tục kiểm tra các chỉ số hiệu năng chưa đạt, tổ chức cho người dùng thực hiện các nghiệp vụ đã chuẩn bị và tổng hợp kết quả vào báo cáo đề tài.
