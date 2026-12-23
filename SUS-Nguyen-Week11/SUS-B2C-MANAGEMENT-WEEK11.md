# LuxeStay Cloud | Khảo sát sau trải nghiệm

**Tuần 11 · Nguyễn Khôi Nguyên · M05**
Mời ít nhất 5 người thật thuộc hai nhóm khách đặt phòng và quản lý. Không tính thành viên phát triển hoặc người đã khảo sát với Tân. Mỗi người điền một lần sau khi trải nghiệm. Thống nhất bản dịch với Tân trước khi phát phiếu. Mẫu giữ nguyên 10 câu trong [phiếu nhóm vận hành](../docs/reports/uat/SUS-OPERATIONS-WEEK10.md), kể cả cụm “trong công việc” ở Q1.

## Chuẩn bị và tạo Google Form

1. Mở [Google Apps Script](https://script.google.com/), tạo dự án mới và thay nội dung Code.gs bằng [TaoPhieu.gs](TaoPhieu.gs). Lưu, chọn hàm `taoPhieuSUS`, chạy một lần và cấp quyền tạo biểu mẫu. Mỗi lần chạy tạo một bản nháp mới.
2. Mở đường dẫn chỉnh sửa trong nhật ký thực thi. Kiểm tra 10 câu bắt buộc, hai câu góp ý tùy chọn, tắt thu email và kiểm tra quyền truy cập của người tham gia. Xem trước trên điện thoại. Khi nhóm duyệt, xuất bản và chỉ chia sẻ liên kết trả lời.
3. Cấp mã riêng từ P-B2C-01 cho khách hoặc P-MGR-01 cho quản lý. Không ghi tên, email, điện thoại, thông tin đăng nhập hay mã giữ phòng vào phiếu. Mã đã thể hiện vai trò.

## Lời mời

Bạn có thể giúp nhóm đánh giá mức độ dễ sử dụng của LuxeStay Cloud bằng cách thực hiện một tình huống và trả lời 10 câu hỏi ngắn không? Nhóm đánh giá hệ thống, không đánh giá bạn. Bạn có thể dừng bất cứ lúc nào. Vui lòng dùng mã được cấp và không cung cấp thông tin cá nhân.

## Kịch bản trên [Staging](https://luxustay.duckdns.org)

**Khách đặt phòng (B2C)**

1. Chọn điểm đến, ngày ở và số khách. Tìm theo tỉnh/thành hoặc dùng AI Smart Search.
2. Chọn một khách sạn, xem chi tiết hạng phòng và kiểm tra báo giá.
3. Dùng dữ liệu thử do nhóm cung cấp để giữ phòng tạm 15 phút. Dừng khi thấy mã giữ chỗ ở trạng thái PendingPayment. Không thanh toán thật.

**Người quan sát KPI-01** xin phép trước khi bấm giờ. Bắt đầu khi khách nhập điều kiện tìm kiếm đầu tiên, dừng khi màn hình hiện mã giữ chỗ và PendingPayment. Ghi riêng mã ẩn danh, lượt, số giây và kết quả. Đánh dấu lượt chưa hoàn thành, không quy thành 0 giây. Mục tiêu tối đa 180 giây mỗi lượt, ít nhất 10 lượt toàn nhóm. Số lượt khác với số người trả lời SUS.

**Quản lý khách sạn hoặc doanh thu (MGR)**

1. Dùng tài khoản thử được nhóm cấp. Mở Dashboard và tìm doanh thu của một khoảng ngày.
2. Mở Reports, xem công suất và doanh thu cùng kỳ.
3. Mở bảng giá, xem cấu hình và gợi ý giá AI. Đọc hộp thoại xác nhận rồi hủy để giữ nguyên giá.

## Phiếu sau trải nghiệm

Mã ẩn danh ____________________
Khoanh một lựa chọn mỗi dòng theo trải nghiệm thực tế. 1 = Hoàn toàn không đồng ý · 2 = Không đồng ý · 3 = Trung lập · 4 = Đồng ý · 5 = Hoàn toàn đồng ý.

| Câu | Phát biểu | Lựa chọn |
|---|---|---|
| **Q1** | Tôi nghĩ rằng tôi sẽ muốn sử dụng hệ thống này thường xuyên trong công việc. | 1 · 2 · 3 · 4 · 5 |
| **Q2** | Tôi thấy hệ thống này phức tạp một cách không cần thiết. | 1 · 2 · 3 · 4 · 5 |
| **Q3** | Tôi thấy hệ thống này dễ sử dụng. | 1 · 2 · 3 · 4 · 5 |
| **Q4** | Tôi nghĩ rằng tôi cần sự hỗ trợ của nhân viên kỹ thuật mới có thể sử dụng được hệ thống này. | 1 · 2 · 3 · 4 · 5 |
| **Q5** | Tôi thấy các chức năng trong hệ thống được tích hợp với nhau rất tốt. | 1 · 2 · 3 · 4 · 5 |
| **Q6** | Tôi thấy hệ thống có quá nhiều điểm không nhất quán. | 1 · 2 · 3 · 4 · 5 |
| **Q7** | Tôi cho rằng hầu hết mọi người sẽ học cách sử dụng hệ thống này rất nhanh. | 1 · 2 · 3 · 4 · 5 |
| **Q8** | Tôi thấy hệ thống này rất cồng kềnh / rườm rà khi sử dụng. | 1 · 2 · 3 · 4 · 5 |
| **Q9** | Tôi cảm thấy rất tự tin khi sử dụng hệ thống này. | 1 · 2 · 3 · 4 · 5 |
| **Q10** | Tôi cần phải học rất nhiều thứ trước khi có thể bắt đầu làm việc với hệ thống này. | 1 · 2 · 3 · 4 · 5 |

**Góp ý tùy chọn**

- Chức năng hoặc màn hình nào dễ thao tác nhất?
- Điểm nào gây khó hiểu, làm bạn thao tác chậm hoặc cần cải thiện?

## Tổng hợp dành cho người phụ trách

Tạo bản sao [SUS-Week11.xlsx](SUS-Week11.xlsx) ngoài Git. Từ bảng phản hồi Google Forms, bỏ cột thời gian và hai cột góp ý. Dán **chỉ giá trị** mã và Q1–Q10 vào A2:K101 của trang Phieu. Kiểm tra mã với danh sách đã cấp. Nếu trùng, đối chiếu bản gốc và chỉ giữ một phản hồi xác thực. Không tự điền câu thiếu.

Trang TongHop đếm phiếu hợp lệ theo vai trò, tính trung bình, độ lệch chuẩn mẫu và điểm từng câu sau điều chỉnh. Câu lẻ lấy điểm trừ 1, câu chẵn lấy 5 trừ điểm. Cộng 10 giá trị và nhân 2,5 để được điểm SUS trên 100. Hai câu góp ý không tính điểm.

Chuyển dữ liệu ẩn danh cho Tân để gộp tối thiểu 10 phiếu toàn nhóm. Tính trung bình từ từng phiếu hợp lệ. Báo cáo điểm thực tế kể cả khi dưới mục tiêu 80/100.
