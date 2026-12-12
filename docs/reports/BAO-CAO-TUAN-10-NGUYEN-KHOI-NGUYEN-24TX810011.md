# BÁO CÁO TUẦN 10 — NGUYỄN KHÔI NGUYÊN

- **MSSV:** 24TX810011
- **Nhánh:** `feature/nguyen-week10-k6-invoice-wcag-sus`
- **Thời điểm tổng hợp:** 12/12/2026
- **Phạm vi:** Tối ưu API danh mục tỉnh, kiểm thử tải trên Staging, nghiệm thu hóa đơn, kiểm tra WCAG 2.1 AA và chuẩn bị khảo sát SUS.

## 1. Tóm tắt kết quả

Đã triển khai cache phản hồi API danh mục tỉnh và chạy lại các kịch bản k6 trên Staging. Trong stress test 100 VUs sau triển khai, p95 API tỉnh giảm từ 265,52 ms xuống 54,09 ms và p99 giảm từ 510,54 ms xuống 213,66 ms; các ngưỡng cấu hình đều đạt. Load 50 VUs, AI Smart Search smoke và SignalR smoke cũng đạt các ngưỡng đã cấu hình.

Nghiệm thu tài chính mới hoàn tất một phần: email hóa đơn đã đến hộp thư kiểm thử và PDF mở được, nhưng PDF thiếu mã QR. Đối soát VietQR/SePay và kịch bản VNPay chưa có kết quả kiểm thử trong phạm vi báo cáo. Audit WCAG trên sáu màn hình phát hiện một số lỗi và còn các kiểm tra thủ công chưa thực hiện. Phiếu SUS tiếng Việt đã được soạn ở dạng dự thảo; chưa thu thập phản hồi thực tế.

**Kết luận:** Tuần 10 hoàn thành một phần; chưa đủ căn cứ kết luận toàn bộ tiêu chí nghiệm thu đã đạt.

## 2. Tối ưu API và kiểm thử tải k6

### 2.1. Thay đổi và môi trường

- Tối ưu phản hồi `GET /api/locations/provinces` bằng cơ chế cache phản hồi đã tuần tự hóa.
- Thay đổi được triển khai trên Staging tại commit `d2bec821d5eaedef2a4f9833951ddde2e0ccc93c`.
- Workflow triển khai: [GitHub Actions run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111), các job đều thành công.
- Các lần chạy k6 được thực hiện trên `https://luxustay.duckdns.org` ngày 12/12/2026. Bản ghi terminal không lưu chính xác giờ chạy, phiên bản k6 hoặc summary JSON sau tối ưu.

### 2.2. Public Search — stress 100 VUs

| Chỉ số | Trước tối ưu | Sau tối ưu | Ngưỡng sau chạy | Kết quả |
|---|---:|---:|---:|---|
| API tỉnh p95 | 265,52 ms | **54,09 ms** | `< 200 ms` | Đạt |
| API tỉnh p99 | 510,54 ms | **213,66 ms** | `< 400 ms` | Đạt |
| API tỉnh lớn nhất | 6,37 s | **461,55 ms** | — | Cải thiện |
| Tìm kiếm p95 | 257,47 ms | 292,29 ms | `< 800 ms` | Đạt |
| Tìm kiếm p99 | 462,05 ms | 376,89 ms | `< 1.500 ms` | Đạt |
| HTTP failure | 0% | 0% | `< 1%` | Đạt |
| Checks | 100% | 100% | `> 99%` | Đạt |
| HTTP requests | 15.655 | 15.863 | — | — |

So với lần chạy trước, p95 API tỉnh giảm khoảng **79,6%**, p99 giảm khoảng **58,2%**. Đây là so sánh giữa hai lần chạy đơn lẻ; tải Staging có thể thay đổi nên cần chạy lặp lại nếu cần xác nhận độ ổn định.

Trong lượt sau tối ưu, 7.331/7.931 iteration tìm kiếm (92,43%) nhận HTTP 429 do giới hạn theo IP dùng chung của máy phát tải. Kịch bản theo dõi riêng các phản hồi rate limit; tỷ lệ HTTP failure bằng 0% không có nghĩa mọi lượt tìm kiếm đều nhận HTTP 200.

### 2.3. Public Search — load 50 VUs sau tối ưu

- 4.576 iterations, 9.153 HTTP requests; HTTP failure 0%; toàn bộ checks đạt.
- API tỉnh: p95 **112,98 ms**, p99 **299,43 ms**, lớn nhất 872,61 ms; đạt ngưỡng p95 `< 200 ms`, p99 `< 400 ms` của kịch bản.
- Tìm kiếm: p95 **106,47 ms**, p99 **401,60 ms**; đạt ngưỡng kịch bản.
- 3.856/4.576 iteration tìm kiếm (84,26%) bị rate limit HTTP 429 theo IP.
- Không có summary trước tối ưu ở mức 50 VUs để so sánh trực tiếp.

### 2.4. AI Smart Search smoke

- Kịch bản: 5 VUs trong 30 giây, bật `AI_SMART_SEARCH=true`, giới hạn tối đa một yêu cầu AI mỗi VU.
- 5/5 yêu cầu AI trả HTTP 200 và đúng cấu trúc danh sách cơ sở lưu trú; không có phản hồi rate limit.
- Thời gian phản hồi AI trung bình **1,24 giây**, trung vị **1,21 giây**, p95 **1,40 giây**.
- Tổng cộng 315/315 checks đạt; HTTP failure 0%.

Đây là smoke test với năm yêu cầu, không phải bài kiểm thử tải AI. Kịch bản chưa ghi nhận trạng thái fallback hoặc mức sử dụng quota của nhà cung cấp, nên chưa kết luận được từng phản hồi do Gemini xử lý hay chi phí/quota phát sinh.

### 2.5. SignalR notification hub smoke

- Kịch bản trên Staging: 5 VUs trong 30 giây, dùng tài khoản và dữ liệu Staging có sẵn.
- WebSocket kết nối thành công **303/303 (100%)**; lời gọi `JoinProperty` hợp lệ thành công **303/303**.
- Yêu cầu tham gia property thuộc tenant khác bị chặn **303/303 (100%)**.
- Negotiate p95/p99: **41,46/116,15 ms**; `JoinProperty` p95/p99: **95,89/191,14 ms**. Các ngưỡng đã cấu hình đều đạt.
- HTTP failure 0/305; 1.515/1.515 checks đạt.

Kết quả xác nhận kết nối và chặn truy cập khác tenant trong kịch bản này. Bài chạy không đo việc phát/nhận sự kiện thông báo nghiệp vụ và không chứng minh cô lập giữa các chi nhánh cùng tenant. Lần khởi tạo dữ liệu tự động trước đó dừng ở bước tạo chi nhánh do gói Staging giới hạn quota; lượt thành công dùng dữ liệu có sẵn.

### 2.6. VNPay

Chưa chạy kịch bản load/stress VNPay trên Staging và chưa có kết quả nghiệm thu IPN trong báo cáo này. Không dùng kết quả smoke cũ trên môi trường khác để kết luận VNPay đã được nghiệm thu trên Staging.

## 3. Nghiệm thu tài chính trên Staging

### 3.1. PDF hóa đơn

| Hạng mục | Kết quả |
|---|---|
| Hóa đơn / đặt phòng | `INV-20261211-RES-65KMN7` / `RES-65KMN7` |
| Trạng thái | Đã checkout / hóa đơn đã phát hành |
| Tổng tiền trên Staging và PDF | 1.040.000 VND / 1.040.000 VND |
| API xuất PDF | HTTP 200, `application/pdf`, 37.695 byte, 1 trang A4 |
| Mở và đọc nội dung PDF | Đạt |
| QR trên hóa đơn | **Không đạt:** không thấy QR trên PDF |
| Thông tin khác | Mã số thuế cơ sở hiển thị “Chưa cập nhật” |

Minh chứng: [`finance-invoice-qr-missing.png`](evidence/week10/finance-invoice-qr-missing.png). Vì thiếu QR đọc được nên tiêu chí nghiệm thu PDF chưa đạt, dù file mở được và tổng tiền khớp dữ liệu.

### 3.2. Email hóa đơn

- Gọi `POST /api/invoices/send-email`; API trả HTTP 200, `success: true`, `sent: true`, `hasPdfAttachment: true`.
- Người dùng xác nhận email đã đến hộp thư Gmail kiểm thử và file PDF đính kèm mở được.
- Địa chỉ nhận trong báo cáo được che một phần; không lưu mật khẩu hoặc thông tin đăng nhập.
- PDF đính kèm vẫn thiếu QR như kết quả xuất PDF ở trên.

**Kết quả:** gửi và nhận email đạt; chất lượng PDF đính kèm chưa đạt đầy đủ do thiếu QR.

### 3.3. VietQR/SePay

Chưa có minh chứng giao dịch 2.000 VND thật, webhook SePay đã xác thực và đối chiếu trạng thái trong `Payments`/`Reservations`. Do đó chưa kết luận VietQR/SePay đạt nghiệm thu. Kết quả webhook mô phỏng (nếu có) không thay thế đối soát giao dịch thật.

## 4. Kiểm tra WCAG 2.1 AA

Audit Staging ngày 12/12/2026 trên Dashboard, Reports, Rates, Room Types, Promotions và B2C Booking; headless Chrome ở viewport 1365 × 900, axe-core 4.14.1 với các rule WCAG 2.0/2.1 A/AA. Kiểm tra thủ công giới hạn ở ngôn ngữ/trang, tên điều khiển, ảnh và tám điểm Tab đầu tiên mỗi trang.

| Màn hình | Lỗi tương phản axe | Label-in-name cần xem lại | Kiểm tra tương phản cần rà thủ công |
|---|---:|---:|---:|
| Dashboard | 1 | 2 | 1 |
| Reports | 2 | 3 | 17 |
| Rates | 2 | 5 | 7 |
| Room Types | 1 | 2 | 8 |
| Promotions | 1 | 2 | 1 |
| B2C Booking | 0 | 2 | 28 |

Phát hiện chính:

- Badge chữ trắng trên nền xanh có tương phản **3,76:1**, thấp hơn 4,5:1 cho chữ thường; xuất hiện trên năm trang quản trị.
- Reports có thêm mục trong bộ lọc ngày ở mức 3,76:1; Rates có chữ phụ 11 px ở mức **4,42:1**.
- Các mục `label-content-name-mismatch` cần rà soát tên truy cập với nội dung nhãn hiển thị.
- Năm trang quản trị dùng tiêu đề trình duyệt chung của trang B2C, cần xem xét theo tiêu chí Page Titled.
- Tám điểm Tab đầu tiên mỗi trang đều có viền focus nhìn thấy được. Đây chỉ là kiểm tra một phần, không bao phủ toàn bộ thao tác bàn phím.
- Mỗi trang có `lang="vi"` và một `h1`; không phát hiện input thiếu nhãn chương trình, ảnh thiếu `alt`, hoặc button/link không có tên truy cập trong các màn hình đã quét.
- Chưa kiểm tra xử lý lỗi biểu mẫu và hộp thoại xác nhận; một số kết quả tương phản của axe còn cần rà thủ công.

**Kết luận:** audit giới hạn này phát hiện vấn đề và tiêu chí chưa kiểm tra; không đủ căn cứ tuyên bố các trang hoặc toàn hệ thống đạt WCAG 2.1 AA. Báo cáo chi tiết: [`WCAG-21-AA-AUDIT-WEEK10.md`](a11y/WCAG-21-AA-AUDIT-WEEK10.md).

## 5. Khảo sát SUS

Đã chuẩn bị phiếu tiếng Việt dự thảo gồm 10 phát biểu, thang Likert 1–5, mã người tham gia và nhóm nghiệp vụ trải nghiệm. Cách tính: câu lẻ lấy điểm trả lời trừ 1; câu chẵn lấy 5 trừ điểm trả lời; cộng 10 giá trị rồi nhân 2,5. Chỉ tính phiếu đủ 10 câu và lấy trung bình các phiếu hợp lệ.

**Tình trạng:** chưa có phản hồi thực tế. Cần thống nhất bản dịch với Tân, sau đó thu tối thiểu 5 phiếu hợp lệ từ người đã trải nghiệm đặt phòng trực tuyến hoặc quy trình quản lý khách sạn/doanh thu. Không tự điền câu trả lời hoặc điều chỉnh điểm. Phiếu và tài liệu tham khảo nằm trong chính báo cáo này.

## 6. Việc còn lại

1. Điều tra và khắc phục việc QR không xuất hiện trên PDF; cập nhật thông tin mã số thuế nếu dữ liệu Staging cần được hoàn thiện.
2. Thực hiện giao dịch VietQR 2.000 VND theo phương án đã thống nhất, xác minh webhook SePay và đối chiếu dữ liệu thanh toán.
3. Thống nhất phạm vi VNPay với nhóm trưởng; nếu còn thuộc phạm vi nghiệm thu, chạy kịch bản phù hợp trên môi trường thử nghiệm và lưu kết quả.
4. Rà soát các lỗi tương phản, label-in-name và tiêu đề trang; bổ sung kiểm tra bàn phím đầy đủ, lỗi biểu mẫu, hộp thoại và các mục tương phản cần xác minh thủ công.
5. Thống nhất phiếu SUS với Tân, thu tối thiểu 5 phản hồi thật, tính điểm từng phiếu và điểm trung bình; phối hợp tổng hợp mục tiêu chung tối thiểu 10 phiếu của nhóm.
6. Nếu cần tái lập benchmark, ghi lại chính xác thời điểm, phiên bản k6 và summary JSON; lần chạy hiện tại chỉ có số liệu terminal được chuyển vào báo cáo.

## 7. Tài liệu minh chứng

- [Public Search before/after, load, AI smoke, SignalR và tài chính](load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md)
- [WCAG 2.1 AA audit tuần 10](a11y/WCAG-21-AA-AUDIT-WEEK10.md)
- [Ảnh PDF thiếu QR](evidence/week10/finance-invoice-qr-missing.png)
- [Kế hoạch chi tiết tuần 10](../team/KE-HOACH-CHI-TIET-TUAN-10.md)
- [Tài liệu phương pháp SUS của NIST](https://www.nist.gov/system/files/documents/2017/05/09/LowryNISTIR-7742Customized_CIF_Template_for_EHR_Usability_Testing_Publicationl_Version-doc.pdf#page=36)
