# 33A. Từ yêu cầu đến sơ đồ và ca kiểm thử

Mốc [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) có 73 ca trong danh mục khóa luận. Các mã UC giữ nguyên số hiệu gốc và có khoảng trống. Mỗi mã UC trong bảng mở vị trí mã nguồn đối chiếu. Mã AD và SD mở sơ đồ. Mã TC mở điều kiện, các bước, kết quả cần kiểm tra và ngoại lệ.

## Bản K7 trên Staging

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium.

| Phạm vi | Quy tắc cần kiểm tra | Mã nguồn |
| --- | --- | --- |
| Thuê bao | Đối chiếu đơn giá và số tiền phải trả ở cả sáu kỳ hạn. | [Tính giá](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/backend/src/HotelSaas.Application/Subscriptions/Common/SubscriptionPricing.cs#L11) |
| Xác nhận giao dịch | Một giao dịch hoàn tất chỉ gia hạn một lần. | [Nhận lại xác nhận](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/backend/src/HotelSaas.Application/Subscriptions/Commands/ConfirmSubscriptionPayment/ConfirmSubscriptionPaymentCommand.cs#L222) |
| Giữ phòng | So sánh thời điểm phòng khả dụng ở ba giao diện sau khi hết hạn. | [Tác vụ định kỳ](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/backend/src/HotelSaas.Infrastructure/Services/ExpiredHoldSweepBackgroundService.cs#L36) |

Các dòng này mô tả điều kiện cần kiểm tra. Bốn ca trình duyệt công khai không thực hiện các giao dịch trên.

## Giao diện của bản trước K7

 [CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) đã triển khai [`644f454e`](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18) lên [Staging](https://luxustay.duckdns.org/) lúc 22:55:18 ngày 24/12/2026 (giờ Việt Nam). Các liên kết mã nguồn trong bảng gốc vẫn trỏ về phiên bản thiết kế.

| Yêu cầu | Điểm cần kiểm tra ở phiên bản triển khai | Minh chứng kỹ thuật |
|---|---|---|
| US-4.5 · UC-40 · [TC-40](35A-Ca-nghiep-vu.md#tc-40) | Nếu một thẻ phía sau dùng trùng ảnh bìa, cơ sở đầu tiên vẫn xuất hiện ở vị trí nổi bật. Tên và liên kết phải đúng cả khi các ảnh lần lượt tải lỗi. | [Giao diện](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/booking.page.ts) và [ca thử ảnh trùng, ảnh lỗi](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) |
| US-4.5 · UC-40 · [AD-40](33B-So-do.md#ad-40) | Với một cơ sở chỉ có một ảnh tải lên, giữ ảnh đó và ẩn điều khiển chuyển ảnh. Đối chiếu tên, loại hình và hạng sao với thông tin cơ sở. | [Kiểm thử hiển thị](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) và [phiếu B2C-01](37A-Phieu-thu.md) |

Hai tình huống bổ sung cho UC-40 giữ nguyên số lượng ca trong danh mục. Việc kiểm tra phòng trống, báo giá và tạo giữ chỗ thuộc UC-42 đến UC-44.

| Sơ đồ | Nhóm nghiệp vụ | Số ca | Đặc tả | Kiểm thử |
| --- | --- | --- | --- | --- |
| [UCD-01](33B-So-do.md#ucd-01) | Đối tác và thuê bao | 7 | [Yêu cầu](#ucd-01) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-01) |
| [UCD-02](33B-So-do.md#ucd-02) | Tài khoản và xác thực | 6 | [Yêu cầu](#ucd-02) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-02) |
| [UCD-03](33B-So-do.md#ucd-03) | Chi nhánh và phân quyền | 6 | [Yêu cầu](#ucd-03) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-03) |
| [UCD-04](33B-So-do.md#ucd-04) | Phòng và giá thuê | 7 | [Yêu cầu](#ucd-04) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-04) |
| [UCD-05](33B-So-do.md#ucd-05) | Đặt phòng và tiếp khách tại quầy | 5 | [Yêu cầu](#ucd-05) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-05) |
| [UCD-06](33B-So-do.md#ucd-06) | Điều phối buồng phòng | 5 | [Yêu cầu](#ucd-06) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-06) |
| [UCD-07](33B-So-do.md#ucd-07) | Hồ sơ khách và quyền vào phòng | 5 | [Yêu cầu](#ucd-07) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-07) |
| [UCD-08](33B-So-do.md#ucd-08) | Tìm kiếm và tư vấn lưu trú | 4 | [Yêu cầu](#ucd-08) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-08) |
| [UCD-09](33B-So-do.md#ucd-09) | Báo giá và giữ phòng | 4 | [Yêu cầu](#ucd-09) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-09) |
| [UCD-10](33B-So-do.md#ucd-10) | Tra cứu và thay đổi đơn trực tuyến | 6 | [Yêu cầu](#ucd-10) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-10) |
| [UCD-11](33B-So-do.md#ucd-11) | Thanh toán trực tuyến | 3 | [Yêu cầu](#ucd-11) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-11) |
| [UCD-12](33B-So-do.md#ucd-12) | Thu tiền và đối chiếu ca | 5 | [Yêu cầu](#ucd-12) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-12) |
| [UCD-13](33B-So-do.md#ucd-13) | Xử lý hoàn tiền | 3 | [Yêu cầu](#ucd-13) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-13) |
| [UCD-14](33B-So-do.md#ucd-14) | Phát hành và tra cứu hóa đơn | 4 | [Yêu cầu](#ucd-14) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-14) |
| [UCD-15](33B-So-do.md#ucd-15) | Báo cáo hiệu quả kinh doanh | 3 | [Yêu cầu](#ucd-15) | [Ca thử](35A-Ca-nghiep-vu.md#ucd-15) |

## UCD-01

**Đối tác và thuê bao**

Với UC-04 và UC-05, xem [quy tắc báo giá sáu kỳ hạn](33-SRS-SDD.md) và [xử lý xác nhận thanh toán lặp lại](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Application/Subscriptions/Commands/ConfirmSubscriptionPayment/ConfirmSubscriptionPaymentCommand.cs#L222). Bảng bên dưới giữ mã yêu cầu của tài liệu gốc.

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-01](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L113) | US-1.0 | Đăng ký đối tác và mở cơ sở đầu tiên | [AD-01](33B-So-do.md#ad-01) và [SD-01](33B-So-do.md#sd-01) | [TC-01](35A-Ca-nghiep-vu.md#tc-01) |
| [UC-02](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L39) | US-1.0a | Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp | [AD-02](33B-So-do.md#ad-02) và [SD-02](33B-So-do.md#sd-02) | [TC-02](35A-Ca-nghiep-vu.md#tc-02) |
| [UC-03](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L39) | US-1.0a | Duyệt hoặc gỡ công bố chi nhánh | [AD-03](33B-So-do.md#ad-03) và [SD-03](33B-So-do.md#sd-03) | [TC-03](35A-Ca-nghiep-vu.md#tc-03) |
| [UC-04](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/SubscriptionsController.cs#L71) | US-1.0a | Khởi tạo giao dịch nâng cấp thuê bao | [AD-04](33B-So-do.md#ad-04) và [SD-04](33B-So-do.md#sd-04) | [TC-04](35A-Ca-nghiep-vu.md#tc-04) |
| [UC-05](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L113) | US-1.0a | Xác nhận khoản thanh toán thuê bao | [AD-05](33B-So-do.md#ad-05) và [SD-05](33B-So-do.md#sd-05) | [TC-05](35A-Ca-nghiep-vu.md#tc-05) |
| [UC-06](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformMonitoringController.cs#L33) | US-1.0a | Theo dõi sức khỏe và truy vết sự cố | [AD-06](33B-So-do.md#ad-06) và [SD-06](33B-So-do.md#sd-06) | [TC-06](35A-Ca-nghiep-vu.md#tc-06) |
| [UC-07](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/TenantsController.cs#L63) | US-1.0a | Cấp quyền hỗ trợ có thời hạn | [AD-07](33B-So-do.md#ad-07) và [SD-07](33B-So-do.md#sd-07) | [TC-07](35A-Ca-nghiep-vu.md#tc-07) |

## UCD-02

**Tài khoản và xác thực**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-08](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L53) | US-1.1 | Tạo tài khoản khách bằng email | [AD-08](33B-So-do.md#ad-08) và [SD-08](33B-So-do.md#sd-08) | [TC-08](35A-Ca-nghiep-vu.md#tc-08) |
| [UC-09](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L181) | US-1.1 | Xác thực số điện thoại bằng SMS | [AD-09](33B-So-do.md#ad-09) và [SD-09](33B-So-do.md#sd-09) | [TC-09](35A-Ca-nghiep-vu.md#tc-09) |
| [UC-10](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L134) | US-1.2 | Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ | [AD-10](33B-So-do.md#ad-10) và [SD-10](33B-So-do.md#sd-10) | [TC-10](35A-Ca-nghiep-vu.md#tc-10) |
| [UC-11](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L150) | US-1.2 | Đăng nhập bằng tài khoản Google | [AD-11](33B-So-do.md#ad-11) và [SD-11](33B-So-do.md#sd-11) | [TC-11](35A-Ca-nghiep-vu.md#tc-11) |
| [UC-15](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L305) | US-1.4 | Đặt lại mật khẩu qua liên kết email | [AD-15](33B-So-do.md#ad-15) và [SD-15](33B-So-do.md#sd-15) | [TC-15](35A-Ca-nghiep-vu.md#tc-15) |
| [UC-16](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L345) | US-1.4 | Khôi phục mật khẩu qua tin nhắn | [AD-16](33B-So-do.md#ad-16) và [SD-16](33B-So-do.md#sd-16) | [TC-16](35A-Ca-nghiep-vu.md#tc-16) |

## UCD-03

**Chi nhánh và phân quyền**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PropertiesController.cs#L52) | US-1.3 | Thêm chi nhánh trong chuỗi | [AD-12](33B-So-do.md#ad-12) và [SD-12](33B-So-do.md#sd-12) | [TC-12](35A-Ca-nghiep-vu.md#tc-12) |
| [UC-13](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PropertiesController.cs#L87) | US-1.3 | Quy định giờ lưu trú và thời gian dọn phòng | [AD-13](33B-So-do.md#ad-13) và [SD-13](33B-So-do.md#sd-13) | [TC-13](35A-Ca-nghiep-vu.md#tc-13) |
| [UC-14](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PrintDocumentsController.cs#L164) | US-1.3 | Cấu hình tài khoản nhận tiền của chi nhánh | [AD-14](33B-So-do.md#ad-14) và [SD-14](33B-So-do.md#sd-14) | [TC-14](35A-Ca-nghiep-vu.md#tc-14) |
| [UC-17](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L105) | US-2.1 | Thiết lập vai trò tùy chỉnh | [AD-17](33B-So-do.md#ad-17) và [SD-17](33B-So-do.md#sd-17) | [TC-17](35A-Ca-nghiep-vu.md#tc-17) |
| [UC-18](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L153) | US-2.2 | Phân công nhân viên theo phạm vi làm việc | [AD-18](33B-So-do.md#ad-18) và [SD-18](33B-So-do.md#sd-18) | [TC-18](35A-Ca-nghiep-vu.md#tc-18) |
| [UC-19](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L40) | US-2.3 | Mở chức năng theo quyền được giao | [AD-19](33B-So-do.md#ad-19) và [SD-19](33B-So-do.md#sd-19) | [TC-19](35A-Ca-nghiep-vu.md#tc-19) |

## UCD-04

**Phòng và giá thuê**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-20](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L44) | US-3.1 | Tạo hạng phòng | [AD-20](33B-So-do.md#ad-20) và [SD-20](33B-So-do.md#sd-20) | [TC-20](35A-Ca-nghiep-vu.md#tc-20) |
| [UC-21](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L145) | US-3.1 | Xóa hạng phòng không còn sử dụng | [AD-21](33B-So-do.md#ad-21) và [SD-21](33B-So-do.md#sd-21) | [TC-21](35A-Ca-nghiep-vu.md#tc-21) |
| [UC-22](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L197) | US-3.1 | Áp dụng giá theo khoảng ngày | [AD-22](33B-So-do.md#ad-22) và [SD-22](33B-So-do.md#sd-22) | [TC-22](35A-Ca-nghiep-vu.md#tc-22) |
| [UC-23](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L49) | US-3.2 | Khai báo phòng tại một tầng | [AD-23](33B-So-do.md#ad-23) và [SD-23](33B-So-do.md#sd-23) | [TC-23](35A-Ca-nghiep-vu.md#tc-23) |
| [UC-24](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L179) | US-3.2 | Ngừng sử dụng hoặc xóa phòng | [AD-24](33B-So-do.md#ad-24) và [SD-24](33B-So-do.md#sd-24) | [TC-24](35A-Ca-nghiep-vu.md#tc-24) |
| [UC-54](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L115) | US-8.2 | Xem đề xuất giá theo công suất từng hạng phòng | [AD-54](33B-So-do.md#ad-54) và [SD-54](33B-So-do.md#sd-54) | [TC-54](35A-Ca-nghiep-vu.md#tc-54) |
| [UC-55](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L159) | US-8.2 | Áp dụng mức giá đã chọn | [AD-55](33B-So-do.md#ad-55) và [SD-55](33B-So-do.md#sd-55) | [TC-55](35A-Ca-nghiep-vu.md#tc-55) |

## UCD-05

**Đặt phòng và tiếp khách tại quầy**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-25](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L80) | US-3.3 | Tra cứu tình trạng phòng tại quầy | [AD-25](33B-So-do.md#ad-25) và [SD-25](33B-So-do.md#sd-25) | [TC-25](35A-Ca-nghiep-vu.md#tc-25) |
| [UC-26](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/QuotesController.cs#L38) | US-4.1 | Đặt trước theo yêu cầu của khách | [AD-26](33B-So-do.md#ad-26) và [SD-26](33B-So-do.md#sd-26) | [TC-26](35A-Ca-nghiep-vu.md#tc-26) |
| [UC-27](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L59) | US-4.1 | Nhận khách đến trực tiếp tại quầy | [AD-27](33B-So-do.md#ad-27) và [SD-27](33B-So-do.md#sd-27) | [TC-27](35A-Ca-nghiep-vu.md#tc-27) |
| [UC-28](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L146) | US-4.3 | Giao phòng cho khách đã đặt trước | [AD-28](33B-So-do.md#ad-28) và [SD-28](33B-So-do.md#sd-28) | [TC-28](35A-Ca-nghiep-vu.md#tc-28) |
| [UC-29](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L298) | US-4.4 | Quyết toán và hoàn tất trả phòng | [AD-29](33B-So-do.md#ad-29) và [SD-29](33B-So-do.md#sd-29) | [TC-29](35A-Ca-nghiep-vu.md#tc-29) |

## UCD-06

**Điều phối buồng phòng**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-30](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L70) | US-5.1 | Lập yêu cầu dọn phòng bổ sung | [AD-30](33B-So-do.md#ad-30) và [SD-30](33B-So-do.md#sd-30) | [TC-30](35A-Ca-nghiep-vu.md#tc-30) |
| [UC-31](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L89) | US-5.1 | Phân công lại việc buồng phòng | [AD-31](33B-So-do.md#ad-31) và [SD-31](33B-So-do.md#sd-31) | [TC-31](35A-Ca-nghiep-vu.md#tc-31) |
| [UC-32](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L105) | US-5.1 | Tự nhận việc dọn phòng | [AD-32](33B-So-do.md#ad-32) và [SD-32](33B-So-do.md#sd-32) | [TC-32](35A-Ca-nghiep-vu.md#tc-32) |
| [UC-33](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L118) | US-5.2 | Bắt đầu dọn phòng | [AD-33](33B-So-do.md#ad-33) và [SD-33](33B-So-do.md#sd-33) | [TC-33](35A-Ca-nghiep-vu.md#tc-33) |
| [UC-34](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L134) | US-5.2 | Báo hoàn tất dọn phòng | [AD-34](33B-So-do.md#ad-34) và [SD-34](33B-So-do.md#sd-34) | [TC-34](35A-Ca-nghiep-vu.md#tc-34) |

## UCD-07

**Hồ sơ khách và quyền vào phòng**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-35](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs#L32) | US-9.1 | Tra cứu lịch sử lưu trú của khách | [AD-35](33B-So-do.md#ad-35) và [SD-35](33B-So-do.md#sd-35) | [TC-35](35A-Ca-nghiep-vu.md#tc-35) |
| [UC-36](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs#L79) | US-9.1 | Cập nhật hồ sơ, nhãn VIP và cảnh báo | [AD-36](33B-So-do.md#ad-36) và [SD-36](33B-So-do.md#sd-36) | [TC-36](35A-Ca-nghiep-vu.md#tc-36) |
| [UC-37](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/SmartLocksController.cs#L48) | US-9.2 | Gắn khóa mô phỏng và thử kết nối | [AD-37](33B-So-do.md#ad-37) và [SD-37](33B-So-do.md#sd-37) | [TC-37](35A-Ca-nghiep-vu.md#tc-37) |
| [UC-38](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L434) | US-9.2 | Cấp lại mã PIN trong thời gian ở | [AD-38](33B-So-do.md#ad-38) và [SD-38](33B-So-do.md#sd-38) | [TC-38](35A-Ca-nghiep-vu.md#tc-38) |
| [UC-39](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L456) | US-9.2 | Thu hồi mã PIN khi khách còn ở | [AD-39](33B-So-do.md#ad-39) và [SD-39](33B-So-do.md#sd-39) | [TC-39](35A-Ca-nghiep-vu.md#tc-39) |

## UCD-08

**Tìm kiếm và tư vấn lưu trú**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-40](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L60) | US-4.5 | Tìm cơ sở lưu trú theo điểm đến | [AD-40](33B-So-do.md#ad-40) và [SD-40](33B-So-do.md#sd-40) | [TC-40](35A-Ca-nghiep-vu.md#tc-40) |
| [UC-41](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L60) | US-4.5 | So sánh vị trí khách sạn trên bản đồ | [AD-41](33B-So-do.md#ad-41) và [SD-41](33B-So-do.md#sd-41) | [TC-41](35A-Ca-nghiep-vu.md#tc-41) |
| [UC-52](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L217) | US-8.1 | Tìm cơ sở bằng câu hỏi tiếng Việt | [AD-52](33B-So-do.md#ad-52) và [SD-52](33B-So-do.md#sd-52) | [TC-52](35A-Ca-nghiep-vu.md#tc-52) |
| [UC-53](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L67) | US-8.1 | Hỏi trợ lý về hạng phòng và chính sách lưu trú | [AD-53](33B-So-do.md#ad-53) và [SD-53](33B-So-do.md#sd-53) | [TC-53](35A-Ca-nghiep-vu.md#tc-53) |

## UCD-09

**Báo giá và giữ phòng**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-42](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L230) | US-4.2 | Kiểm tra phòng trống theo lịch thuê | [AD-42](33B-So-do.md#ad-42) và [SD-42](33B-So-do.md#sd-42) | [TC-42](35A-Ca-nghiep-vu.md#tc-42) |
| [UC-43](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L267) | US-4.2 | Xem báo giá và tiền đặt cọc | [AD-43](33B-So-do.md#ad-43) và [SD-43](33B-So-do.md#sd-43) | [TC-43](35A-Ca-nghiep-vu.md#tc-43) |
| [UC-44](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L299) | US-4.2 | Giữ phòng bằng số điện thoại xác thực qua SMS | [AD-44](33B-So-do.md#ad-44) và [SD-44](33B-So-do.md#sd-44) | [TC-44](35A-Ca-nghiep-vu.md#tc-44) |
| [UC-45](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L299) | US-4.2 | Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực | [AD-45](33B-So-do.md#ad-45) và [SD-45](33B-So-do.md#sd-45) | [TC-45](35A-Ca-nghiep-vu.md#tc-45) |

## UCD-10

**Tra cứu và thay đổi đơn trực tuyến**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-46](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L357) | US-4.2 | Tra cứu tình trạng đặt phòng | [AD-46](33B-So-do.md#ad-46) và [SD-46](33B-So-do.md#sd-46) | [TC-46](35A-Ca-nghiep-vu.md#tc-46) |
| [UC-47](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L371) | US-4.2 | Gia hạn một lượt giữ phòng | [AD-47](33B-So-do.md#ad-47) và [SD-47](33B-So-do.md#sd-47) | [TC-47](35A-Ca-nghiep-vu.md#tc-47) |
| [UC-48](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L357) | US-4.2 | Kiểm tra đơn khi hết thời hạn giữ phòng | [AD-48](33B-So-do.md#ad-48) và [SD-48](33B-So-do.md#sd-48) | [TC-48](35A-Ca-nghiep-vu.md#tc-48) |
| [UC-49](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L386) | US-4.2 | Đổi lịch lưu trú của đơn trực tuyến | [AD-49](33B-So-do.md#ad-49) và [SD-49](33B-So-do.md#sd-49) | [TC-49](35A-Ca-nghiep-vu.md#tc-49) |
| [UC-50](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L431) | US-4.2 | Xem phí và khoản hoàn dự kiến trước khi hủy | [AD-50](33B-So-do.md#ad-50) và [SD-50](33B-So-do.md#sd-50) | [TC-50](35A-Ca-nghiep-vu.md#tc-50) |
| [UC-51](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L446) | US-4.2 | Xác nhận hủy đơn trực tuyến | [AD-51](33B-So-do.md#ad-51) và [SD-51](33B-So-do.md#sd-51) | [TC-51](35A-Ca-nghiep-vu.md#tc-51) |

## UCD-11

**Thanh toán trực tuyến**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-60](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L406) | US-6.1 | Đặt cọc qua VietQR | [AD-60](33B-So-do.md#ad-60) và [SD-60](33B-So-do.md#sd-60) | [TC-60](35A-Ca-nghiep-vu.md#tc-60) |
| [UC-61](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L406) | US-6.1 | Thanh toán toàn bộ qua VietQR | [AD-61](33B-So-do.md#ad-61) và [SD-61](33B-So-do.md#sd-61) | [TC-61](35A-Ca-nghiep-vu.md#tc-61) |
| [UC-62](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L329) | US-6.1 | Thanh toán thử qua VNPay Sandbox | [AD-62](33B-So-do.md#ad-62) và [SD-62](33B-So-do.md#sd-62) | [TC-62](35A-Ca-nghiep-vu.md#tc-62) |

## UCD-12

**Thu tiền và đối chiếu ca**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-63](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L370) | US-6.1 | Ghi thêm phí dịch vụ tại quầy | [AD-63](33B-So-do.md#ad-63) và [SD-63](33B-So-do.md#sd-63) | [TC-63](35A-Ca-nghiep-vu.md#tc-63) |
| [UC-64](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L48) | US-6.1 | Ghi nhận tiền thu tại quầy | [AD-64](33B-So-do.md#ad-64) và [SD-64](33B-So-do.md#sd-64) | [TC-64](35A-Ca-nghiep-vu.md#tc-64) |
| [UC-71](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs#L67) | US-6.3 | Mở ca thu ngân | [AD-71](33B-So-do.md#ad-71) và [SD-71](33B-So-do.md#sd-71) | [TC-71](35A-Ca-nghiep-vu.md#tc-71) |
| [UC-72](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L304) | US-6.3 | Đối chiếu giao dịch theo khung giờ trực | [AD-72](33B-So-do.md#ad-72) và [SD-72](33B-So-do.md#sd-72) | [TC-72](35A-Ca-nghiep-vu.md#tc-72) |
| [UC-73](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs#L83) | US-6.3 | Đóng ca và ghi chênh lệch quỹ | [AD-73](33B-So-do.md#ad-73) và [SD-73](33B-So-do.md#sd-73) | [TC-73](35A-Ca-nghiep-vu.md#tc-73) |

## UCD-13

**Xử lý hoàn tiền**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-65](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L185) | US-6.1 | Phê duyệt yêu cầu hoàn tiền | [AD-65](33B-So-do.md#ad-65) và [SD-65](33B-So-do.md#sd-65) | [TC-65](35A-Ca-nghiep-vu.md#tc-65) |
| [UC-66](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L212) | US-6.1 | Từ chối yêu cầu hoàn tiền | [AD-66](33B-So-do.md#ad-66) và [SD-66](33B-So-do.md#sd-66) | [TC-66](35A-Ca-nghiep-vu.md#tc-66) |
| [UC-67](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L243) | US-6.1 | Xác nhận đã chi hoàn tiền | [AD-67](33B-So-do.md#ad-67) và [SD-67](33B-So-do.md#sd-67) | [TC-67](35A-Ca-nghiep-vu.md#tc-67) |

## UCD-14

**Phát hành và tra cứu hóa đơn**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-68](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L127) | US-6.2 | Phát hành hóa đơn cho đơn đặt phòng | [AD-68](33B-So-do.md#ad-68) và [SD-68](33B-So-do.md#sd-68) | [TC-68](35A-Ca-nghiep-vu.md#tc-68) |
| [UC-69](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L214) | US-6.2 | Tải hóa đơn PDF và tra cứu bằng mã QR | [AD-69](33B-So-do.md#ad-69) và [SD-69](33B-So-do.md#sd-69) | [TC-69](35A-Ca-nghiep-vu.md#tc-69) |
| [UC-70](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L176) | US-6.2 | Gửi hóa đơn đến email của khách | [AD-70](33B-So-do.md#ad-70) và [SD-70](33B-So-do.md#sd-70) | [TC-70](35A-Ca-nghiep-vu.md#tc-70) |
| [UC-76](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L96) | US-7.1 | Tra cứu sổ hóa đơn và công nợ tháng | [AD-76](33B-So-do.md#ad-76) và [SD-76](33B-So-do.md#sd-76) | [TC-76](35A-Ca-nghiep-vu.md#tc-76) |

## UCD-15

**Báo cáo hiệu quả kinh doanh**

| Mã và liên kết mã nguồn | Yêu cầu | Nghiệp vụ | Hoạt động và tuần tự | Ca thử |
| --- | --- | --- | --- | --- |
| [UC-74](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L114) | US-7.1 | Theo dõi công suất và doanh thu chi nhánh | [AD-74](33B-So-do.md#ad-74) và [SD-74](33B-So-do.md#sd-74) | [TC-74](35A-Ca-nghiep-vu.md#tc-74) |
| [UC-75](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L45) | US-7.1 | So sánh hiệu quả giữa các chi nhánh | [AD-75](33B-So-do.md#ad-75) và [SD-75](33B-So-do.md#sd-75) | [TC-75](35A-Ca-nghiep-vu.md#tc-75) |
| [UC-77](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L156) | US-7.1 | Xuất báo cáo doanh thu ra tệp | [AD-77](33B-So-do.md#ad-77) và [SD-77](33B-So-do.md#sd-77) | [TC-77](35A-Ca-nghiep-vu.md#tc-77) |

[Đọc đặc tả và thiết kế](33-SRS-SDD.md) · [Xem kết quả kiểm thử](35-Kiem-thu.md)

---

[Danh mục báo cáo](README.md)
