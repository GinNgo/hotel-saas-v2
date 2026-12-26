# Cơ sở chính và chi nhánh phụ trong LuxeStay

Bản làm việc trên nhánh `feature/luxestay-p0-2612`. Mã nền `6d27f2d4`. Các bước dưới đây dùng dữ liệu thử riêng.

## Cách đọc màn hình

| Dấu hiệu | Ý nghĩa | Cần kiểm tra |
|---|---|---|
| Cơ sở chính | Cơ sở có mã MAIN khi đăng ký đối tác | Không cho ngừng hoạt động cơ sở chính |
| Mã CN02 | Một chi nhánh khác trong cùng doanh nghiệp | Trạng thái duyệt, mở bán, phòng và doanh số riêng |
| Đang làm việc | Phạm vi đang chọn trong phiên hiện tại | Chuyển sang CN02 thì nhãn đi theo CN02, MAIN vẫn là cơ sở chính |
| Toàn chuỗi | Phạm vi của người được cấp quyền | Đối chiếu danh sách được phép xem với phần tổng hợp và hạn mức của gói |

Số cơ sở của gói tính cả cơ sở chính. Ví dụ, hạn mức 3 cơ sở cho phép một cơ sở chính và hai chi nhánh phụ. Ngừng hoạt động vẫn giữ lịch sử và vẫn tính vào hạn mức. Hạn mức cụ thể lấy theo gói của doanh nghiệp.

## Kiểm tra trước khi nghiệm thu

1. Đăng nhập chủ chuỗi ở chế độ toàn chuỗi. Đối chiếu số cơ sở, số phòng và nhân viên với màn hình Gói dịch vụ. Thử tạo chi nhánh ở sát hạn mức và ở đúng hạn mức.
2. Kiểm tra chi nhánh mới ở trạng thái Bản nháp. Kiểm tra hạng phòng và bảng giá mẫu, bổ sung liên hệ, hình thức thuê, phòng thực tế và ảnh. Gửi duyệt và xác nhận khách chưa thấy cơ sở này.
3. Đăng nhập quản trị nền tảng. Chọn bộ lọc hồ sơ chờ duyệt. Yêu cầu bổ sung phải có lý do. Kiểm tra đối tác đọc đúng lý do, sửa và gửi lại. Duyệt xong, chi nhánh vẫn chưa nhận đơn công khai.
4. Tại đúng chi nhánh, dùng tài khoản có quyền mở bán. Mở bán rồi thử tìm và giữ phòng ở trang khách. Tạm ngừng bán và kiểm tra khách không thể giữ phòng mới, đơn có sẵn vẫn tra cứu được. Kiểm tra cơ sở khác giữ nguyên trạng thái.
5. Đổi từ MAIN sang CN02. Kiểm tra nhãn Đang làm việc, sơ đồ phòng, danh sách đơn, thu ngân và số liệu theo đúng phạm vi. Đối chiếu Xem nhanh toàn chuỗi với Tổng quan toàn chuỗi trong hộp đổi nơi làm việc. Khi xem nhanh, nhật ký vẫn thuộc cơ sở đang chọn. Thử tải lại sau khi chuyển phạm vi. Thử lại với nhân viên chỉ có quyền CN02. Kiểm tra không hiển thị dữ liệu MAIN ngoài phạm vi.
6. Với chi nhánh thử có đơn đã xác nhận hoặc ca thu ngân còn mở, kiểm tra chủ chuỗi không thể ngừng hoạt động. Dùng chi nhánh thử sạch để xác nhận thao tác chỉ gửi một lần khi bấm nhanh. Kiểm tra lịch sử và hạn mức sau khi tải lại.
7. Từ Gói dịch vụ, mở Yêu cầu tư vấn. Kiểm tra mẫu chỉ là bản nháp, không tạo hóa đơn, không tự gửi và tự xóa khi đổi chi nhánh.

## Chuyển đổi dữ liệu

Migration `20261226034605_PropertyPublicationReview` bổ sung trạng thái duyệt và ghi chú. Cơ sở đã công khai được gán Đã duyệt để giữ trạng thái bán. Các hồ sơ đang ẩn trở về Bản nháp vì dữ liệu cũ chưa ghi lịch sử duyệt. Đối chiếu danh sách đang ẩn trước khi triển khai.

Xem thêm [bốn ca hồi quy nghiệp vụ](P0-regression-2612.md).
