# 33B. Bộ sơ đồ thiết kế LuxeStay

Bộ 198 sơ đồ cho mốc [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) gồm 6 sơ đồ kiến trúc và triển khai, 16 sơ đồ ca sử dụng, 6 sơ đồ lớp, 19 sơ đồ dữ liệu, 5 sơ đồ trạng thái, 73 sơ đồ hoạt động và 73 sơ đồ tuần tự.

Hai hình minh họa có thể xem trực tiếp trong [báo cáo thiết kế](33-SRS-SDD.md). Trong phụ lục này, chọn mã sơ đồ rồi mở phần mã và dùng trình xem PlantUML cục bộ để dựng hình. Phiên bản Markdown lược bỏ các khai báo kiểu trình bày lặp lại. [Bảng truy vết](33A-Truy-vet.md) liên kết từng ca với mã nguồn và ca thử.

## Danh mục

| Mã | Loại | Tên sơ đồ |
| --- | --- | --- |
| [CTX-01](#ctx-01) | Bối cảnh | Bối cảnh hệ thống LuxeStay |
| [CNT-01](#cnt-01) | Khối thực thi | Các khối thực thi và lưu trữ |
| [CMP-01](#cmp-01) | Thành phần | Thành phần xử lý nghiệp vụ phía máy chủ |
| [CMP-02](#cmp-02) | Thành phần | Thành phần giao diện Angular |
| [DEP-01](#dep-01) | Triển khai | Triển khai ứng dụng trên VPS staging |
| [DEP-02](#dep-02) | Triển khai | Thu thập nhật ký và chỉ số trên VPS |
| [UCD-00](#ucd-00) | Ca sử dụng | Tổng quan các mục tiêu của tác nhân |
| [UCD-01](#ucd-01) | Ca sử dụng | Đối tác và thuê bao |
| [UCD-02](#ucd-02) | Ca sử dụng | Tài khoản và xác thực |
| [UCD-03](#ucd-03) | Ca sử dụng | Chi nhánh và phân quyền |
| [UCD-04](#ucd-04) | Ca sử dụng | Phòng và giá thuê |
| [UCD-05](#ucd-05) | Ca sử dụng | Đặt phòng và tiếp khách tại quầy |
| [UCD-06](#ucd-06) | Ca sử dụng | Điều phối buồng phòng |
| [UCD-07](#ucd-07) | Ca sử dụng | Hồ sơ khách và quyền vào phòng |
| [UCD-08](#ucd-08) | Ca sử dụng | Tìm kiếm và tư vấn lưu trú |
| [UCD-09](#ucd-09) | Ca sử dụng | Báo giá và giữ phòng |
| [UCD-10](#ucd-10) | Ca sử dụng | Tra cứu và thay đổi đơn trực tuyến |
| [UCD-11](#ucd-11) | Ca sử dụng | Thanh toán trực tuyến |
| [UCD-12](#ucd-12) | Ca sử dụng | Thu tiền và đối chiếu ca |
| [UCD-13](#ucd-13) | Ca sử dụng | Xử lý hoàn tiền |
| [UCD-14](#ucd-14) | Ca sử dụng | Phát hành và tra cứu hóa đơn |
| [UCD-15](#ucd-15) | Ca sử dụng | Báo cáo hiệu quả kinh doanh |
| [CLS-01](#cls-01) | Lớp | Doanh nghiệp, chi nhánh và thuê bao |
| [CLS-02](#cls-02) | Lớp | Phân công nhân sự và cấp quyền theo chức năng |
| [CLS-03](#cls-03) | Lớp | Danh mục phòng và biểu giá theo thời kỳ |
| [CLS-04](#cls-04) | Lớp | Đơn đặt phòng và dữ liệu giữ chỗ |
| [CLS-05](#cls-05) | Lớp | Thu tiền, hoàn tiền và lập hóa đơn |
| [CLS-06](#cls-06) | Lớp | Công việc buồng phòng và nhật ký khóa |
| [STM-01](#stm-01) | Trạng thái | Vòng đời đơn đặt phòng |
| [STM-02](#stm-02) | Trạng thái | Hiệu lực giữ chỗ và thông báo hết hạn |
| [STM-03](#stm-03) | Trạng thái | Tình trạng phòng qua một lượt lưu trú |
| [STM-04](#stm-04) | Trạng thái | Tiếp nhận và hoàn tất công việc buồng phòng |
| [STM-05](#stm-05) | Trạng thái | Duyệt, từ chối và chi hoàn tiền |
| [ERD-01](#erd-01) | Thực thể và liên kết | Doanh nghiệp và cấu hình chi nhánh |
| [ERD-02](#erd-02) | Thực thể và liên kết | Hợp đồng và thanh toán thuê bao |
| [ERD-03](#erd-03) | Thực thể và liên kết | Tài khoản và phiên xác thực |
| [ERD-04](#erd-04) | Thực thể và liên kết | Vai trò và quyền theo chức năng |
| [ERD-05](#erd-05) | Thực thể và liên kết | Phạm vi làm việc của nhân viên |
| [ERD-06](#erd-06) | Thực thể và liên kết | Hỗ trợ và nhật ký hoạt động |
| [ERD-07](#erd-07) | Thực thể và liên kết | Hạng phòng và phòng vật lý |
| [ERD-08](#erd-08) | Thực thể và liên kết | Giá theo thời gian và lịch sử điều chỉnh |
| [ERD-09](#erd-09) | Thực thể và liên kết | Đặt phòng và lưu trú |
| [ERD-10](#erd-10) | Thực thể và liên kết | Hồ sơ khách và đánh giá |
| [ERD-11](#erd-11) | Thực thể và liên kết | Công việc buồng phòng |
| [ERD-12](#erd-12) | Thực thể và liên kết | Lắp đặt khóa cửa |
| [ERD-13](#erd-13) | Thực thể và liên kết | Lịch sử thao tác khóa cửa |
| [ERD-14](#erd-14) | Thực thể và liên kết | Phạm vi dữ liệu khóa cửa |
| [ERD-15](#erd-15) | Thực thể và liên kết | Thanh toán đơn lưu trú |
| [ERD-16](#erd-16) | Thực thể và liên kết | Hóa đơn và dòng chi tiết |
| [ERD-17](#erd-17) | Thực thể và liên kết | Ca thu ngân |
| [ERD-18](#erd-18) | Thực thể và liên kết | Thành viên và số dư điểm |
| [ERD-19](#erd-19) | Thực thể và liên kết | Bút toán điểm theo chứng từ |
| [AD-01](#ad-01) | Hoạt động | Đăng ký đối tác và mở cơ sở đầu tiên |
| [SD-01](#sd-01) | Tuần tự | Đăng ký đối tác và mở cơ sở đầu tiên |
| [AD-02](#ad-02) | Hoạt động | Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp |
| [SD-02](#sd-02) | Tuần tự | Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp |
| [AD-03](#ad-03) | Hoạt động | Duyệt hoặc gỡ công bố chi nhánh |
| [SD-03](#sd-03) | Tuần tự | Duyệt hoặc gỡ công bố chi nhánh |
| [AD-04](#ad-04) | Hoạt động | Khởi tạo giao dịch nâng cấp thuê bao |
| [SD-04](#sd-04) | Tuần tự | Khởi tạo giao dịch nâng cấp thuê bao |
| [AD-05](#ad-05) | Hoạt động | Xác nhận khoản thanh toán thuê bao |
| [SD-05](#sd-05) | Tuần tự | Xác nhận khoản thanh toán thuê bao |
| [AD-06](#ad-06) | Hoạt động | Theo dõi sức khỏe và truy vết sự cố |
| [SD-06](#sd-06) | Tuần tự | Theo dõi sức khỏe và truy vết sự cố |
| [AD-07](#ad-07) | Hoạt động | Cấp quyền hỗ trợ có thời hạn |
| [SD-07](#sd-07) | Tuần tự | Cấp quyền hỗ trợ có thời hạn |
| [AD-08](#ad-08) | Hoạt động | Tạo tài khoản khách bằng email |
| [SD-08](#sd-08) | Tuần tự | Tạo tài khoản khách bằng email |
| [AD-09](#ad-09) | Hoạt động | Xác thực số điện thoại bằng SMS |
| [SD-09](#sd-09) | Tuần tự | Xác thực số điện thoại bằng SMS |
| [AD-10](#ad-10) | Hoạt động | Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ |
| [SD-10](#sd-10) | Tuần tự | Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ |
| [AD-11](#ad-11) | Hoạt động | Đăng nhập bằng tài khoản Google |
| [SD-11](#sd-11) | Tuần tự | Đăng nhập bằng tài khoản Google |
| [AD-15](#ad-15) | Hoạt động | Đặt lại mật khẩu qua liên kết email |
| [SD-15](#sd-15) | Tuần tự | Đặt lại mật khẩu qua liên kết email |
| [AD-16](#ad-16) | Hoạt động | Khôi phục mật khẩu qua tin nhắn |
| [SD-16](#sd-16) | Tuần tự | Khôi phục mật khẩu qua tin nhắn |
| [AD-12](#ad-12) | Hoạt động | Thêm chi nhánh trong chuỗi |
| [SD-12](#sd-12) | Tuần tự | Thêm chi nhánh trong chuỗi |
| [AD-13](#ad-13) | Hoạt động | Quy định giờ lưu trú và thời gian dọn phòng |
| [SD-13](#sd-13) | Tuần tự | Quy định giờ lưu trú và thời gian dọn phòng |
| [AD-14](#ad-14) | Hoạt động | Cấu hình tài khoản nhận tiền của chi nhánh |
| [SD-14](#sd-14) | Tuần tự | Cấu hình tài khoản nhận tiền của chi nhánh |
| [AD-17](#ad-17) | Hoạt động | Thiết lập vai trò tùy chỉnh |
| [SD-17](#sd-17) | Tuần tự | Thiết lập vai trò tùy chỉnh |
| [AD-18](#ad-18) | Hoạt động | Phân công nhân viên theo phạm vi làm việc |
| [SD-18](#sd-18) | Tuần tự | Phân công nhân viên theo phạm vi làm việc |
| [AD-19](#ad-19) | Hoạt động | Mở chức năng theo quyền được giao |
| [SD-19](#sd-19) | Tuần tự | Mở chức năng theo quyền được giao |
| [AD-20](#ad-20) | Hoạt động | Tạo hạng phòng |
| [SD-20](#sd-20) | Tuần tự | Tạo hạng phòng |
| [AD-21](#ad-21) | Hoạt động | Xóa hạng phòng không còn sử dụng |
| [SD-21](#sd-21) | Tuần tự | Xóa hạng phòng không còn sử dụng |
| [AD-22](#ad-22) | Hoạt động | Áp dụng giá theo khoảng ngày |
| [SD-22](#sd-22) | Tuần tự | Áp dụng giá theo khoảng ngày |
| [AD-23](#ad-23) | Hoạt động | Khai báo phòng tại một tầng |
| [SD-23](#sd-23) | Tuần tự | Khai báo phòng tại một tầng |
| [AD-24](#ad-24) | Hoạt động | Ngừng sử dụng hoặc xóa phòng |
| [SD-24](#sd-24) | Tuần tự | Ngừng sử dụng hoặc xóa phòng |
| [AD-54](#ad-54) | Hoạt động | Xem đề xuất giá theo công suất từng hạng phòng |
| [SD-54](#sd-54) | Tuần tự | Xem đề xuất giá theo công suất từng hạng phòng |
| [AD-55](#ad-55) | Hoạt động | Áp dụng mức giá đã chọn |
| [SD-55](#sd-55) | Tuần tự | Áp dụng mức giá đã chọn |
| [AD-25](#ad-25) | Hoạt động | Tra cứu tình trạng phòng tại quầy |
| [SD-25](#sd-25) | Tuần tự | Tra cứu tình trạng phòng tại quầy |
| [AD-26](#ad-26) | Hoạt động | Đặt trước theo yêu cầu của khách |
| [SD-26](#sd-26) | Tuần tự | Đặt trước theo yêu cầu của khách |
| [AD-27](#ad-27) | Hoạt động | Nhận khách đến trực tiếp tại quầy |
| [SD-27](#sd-27) | Tuần tự | Nhận khách đến trực tiếp tại quầy |
| [AD-28](#ad-28) | Hoạt động | Giao phòng cho khách đã đặt trước |
| [SD-28](#sd-28) | Tuần tự | Giao phòng cho khách đã đặt trước |
| [AD-29](#ad-29) | Hoạt động | Quyết toán và hoàn tất trả phòng |
| [SD-29](#sd-29) | Tuần tự | Quyết toán và hoàn tất trả phòng |
| [AD-30](#ad-30) | Hoạt động | Lập yêu cầu dọn phòng bổ sung |
| [SD-30](#sd-30) | Tuần tự | Lập yêu cầu dọn phòng bổ sung |
| [AD-31](#ad-31) | Hoạt động | Phân công lại việc buồng phòng |
| [SD-31](#sd-31) | Tuần tự | Phân công lại việc buồng phòng |
| [AD-32](#ad-32) | Hoạt động | Tự nhận việc dọn phòng |
| [SD-32](#sd-32) | Tuần tự | Tự nhận việc dọn phòng |
| [AD-33](#ad-33) | Hoạt động | Bắt đầu dọn phòng |
| [SD-33](#sd-33) | Tuần tự | Bắt đầu dọn phòng |
| [AD-34](#ad-34) | Hoạt động | Báo hoàn tất dọn phòng |
| [SD-34](#sd-34) | Tuần tự | Báo hoàn tất dọn phòng |
| [AD-35](#ad-35) | Hoạt động | Tra cứu lịch sử lưu trú của khách |
| [SD-35](#sd-35) | Tuần tự | Tra cứu lịch sử lưu trú của khách |
| [AD-36](#ad-36) | Hoạt động | Cập nhật hồ sơ, nhãn VIP và cảnh báo |
| [SD-36](#sd-36) | Tuần tự | Cập nhật hồ sơ, nhãn VIP và cảnh báo |
| [AD-37](#ad-37) | Hoạt động | Gắn khóa mô phỏng và thử kết nối |
| [SD-37](#sd-37) | Tuần tự | Gắn khóa mô phỏng và thử kết nối |
| [AD-38](#ad-38) | Hoạt động | Cấp lại mã PIN trong thời gian ở |
| [SD-38](#sd-38) | Tuần tự | Cấp lại mã PIN trong thời gian ở |
| [AD-39](#ad-39) | Hoạt động | Thu hồi mã PIN khi khách còn ở |
| [SD-39](#sd-39) | Tuần tự | Thu hồi mã PIN khi khách còn ở |
| [AD-40](#ad-40) | Hoạt động | Tìm cơ sở lưu trú theo điểm đến |
| [SD-40](#sd-40) | Tuần tự | Tìm cơ sở lưu trú theo điểm đến |
| [AD-41](#ad-41) | Hoạt động | So sánh vị trí khách sạn trên bản đồ |
| [SD-41](#sd-41) | Tuần tự | So sánh vị trí khách sạn trên bản đồ |
| [AD-52](#ad-52) | Hoạt động | Tìm cơ sở bằng câu hỏi tiếng Việt |
| [SD-52](#sd-52) | Tuần tự | Tìm cơ sở bằng câu hỏi tiếng Việt |
| [AD-53](#ad-53) | Hoạt động | Hỏi trợ lý về hạng phòng và chính sách lưu trú |
| [SD-53](#sd-53) | Tuần tự | Hỏi trợ lý về hạng phòng và chính sách lưu trú |
| [AD-42](#ad-42) | Hoạt động | Kiểm tra phòng trống theo lịch thuê |
| [SD-42](#sd-42) | Tuần tự | Kiểm tra phòng trống theo lịch thuê |
| [AD-43](#ad-43) | Hoạt động | Xem báo giá và tiền đặt cọc |
| [SD-43](#sd-43) | Tuần tự | Xem báo giá và tiền đặt cọc |
| [AD-44](#ad-44) | Hoạt động | Giữ phòng bằng số điện thoại xác thực qua SMS |
| [SD-44](#sd-44) | Tuần tự | Giữ phòng bằng số điện thoại xác thực qua SMS |
| [AD-45](#ad-45) | Hoạt động | Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực |
| [SD-45](#sd-45) | Tuần tự | Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực |
| [AD-46](#ad-46) | Hoạt động | Tra cứu tình trạng đặt phòng |
| [SD-46](#sd-46) | Tuần tự | Tra cứu tình trạng đặt phòng |
| [AD-47](#ad-47) | Hoạt động | Gia hạn một lượt giữ phòng |
| [SD-47](#sd-47) | Tuần tự | Gia hạn một lượt giữ phòng |
| [AD-48](#ad-48) | Hoạt động | Kiểm tra đơn khi hết thời hạn giữ phòng |
| [SD-48](#sd-48) | Tuần tự | Kiểm tra đơn khi hết thời hạn giữ phòng |
| [AD-49](#ad-49) | Hoạt động | Đổi lịch lưu trú của đơn trực tuyến |
| [SD-49](#sd-49) | Tuần tự | Đổi lịch lưu trú của đơn trực tuyến |
| [AD-50](#ad-50) | Hoạt động | Xem phí và khoản hoàn dự kiến trước khi hủy |
| [SD-50](#sd-50) | Tuần tự | Xem phí và khoản hoàn dự kiến trước khi hủy |
| [AD-51](#ad-51) | Hoạt động | Xác nhận hủy đơn trực tuyến |
| [SD-51](#sd-51) | Tuần tự | Xác nhận hủy đơn trực tuyến |
| [AD-60](#ad-60) | Hoạt động | Đặt cọc qua VietQR |
| [SD-60](#sd-60) | Tuần tự | Đặt cọc qua VietQR |
| [AD-61](#ad-61) | Hoạt động | Thanh toán toàn bộ qua VietQR |
| [SD-61](#sd-61) | Tuần tự | Thanh toán toàn bộ qua VietQR |
| [AD-62](#ad-62) | Hoạt động | Thanh toán thử qua VNPay Sandbox |
| [SD-62](#sd-62) | Tuần tự | Thanh toán thử qua VNPay Sandbox |
| [AD-63](#ad-63) | Hoạt động | Ghi thêm phí dịch vụ tại quầy |
| [SD-63](#sd-63) | Tuần tự | Ghi thêm phí dịch vụ tại quầy |
| [AD-64](#ad-64) | Hoạt động | Ghi nhận tiền thu tại quầy |
| [SD-64](#sd-64) | Tuần tự | Ghi nhận tiền thu tại quầy |
| [AD-71](#ad-71) | Hoạt động | Mở ca thu ngân |
| [SD-71](#sd-71) | Tuần tự | Mở ca thu ngân |
| [AD-72](#ad-72) | Hoạt động | Đối chiếu giao dịch theo khung giờ trực |
| [SD-72](#sd-72) | Tuần tự | Đối chiếu giao dịch theo khung giờ trực |
| [AD-73](#ad-73) | Hoạt động | Đóng ca và ghi chênh lệch quỹ |
| [SD-73](#sd-73) | Tuần tự | Đóng ca và ghi chênh lệch quỹ |
| [AD-65](#ad-65) | Hoạt động | Phê duyệt yêu cầu hoàn tiền |
| [SD-65](#sd-65) | Tuần tự | Phê duyệt yêu cầu hoàn tiền |
| [AD-66](#ad-66) | Hoạt động | Từ chối yêu cầu hoàn tiền |
| [SD-66](#sd-66) | Tuần tự | Từ chối yêu cầu hoàn tiền |
| [AD-67](#ad-67) | Hoạt động | Xác nhận đã chi hoàn tiền |
| [SD-67](#sd-67) | Tuần tự | Xác nhận đã chi hoàn tiền |
| [AD-68](#ad-68) | Hoạt động | Phát hành hóa đơn cho đơn đặt phòng |
| [SD-68](#sd-68) | Tuần tự | Phát hành hóa đơn cho đơn đặt phòng |
| [AD-69](#ad-69) | Hoạt động | Tải hóa đơn PDF và tra cứu bằng mã QR |
| [SD-69](#sd-69) | Tuần tự | Tải hóa đơn PDF và tra cứu bằng mã QR |
| [AD-70](#ad-70) | Hoạt động | Gửi hóa đơn đến email của khách |
| [SD-70](#sd-70) | Tuần tự | Gửi hóa đơn đến email của khách |
| [AD-76](#ad-76) | Hoạt động | Tra cứu sổ hóa đơn và công nợ tháng |
| [SD-76](#sd-76) | Tuần tự | Tra cứu sổ hóa đơn và công nợ tháng |
| [AD-74](#ad-74) | Hoạt động | Theo dõi công suất và doanh thu chi nhánh |
| [SD-74](#sd-74) | Tuần tự | Theo dõi công suất và doanh thu chi nhánh |
| [AD-75](#ad-75) | Hoạt động | So sánh hiệu quả giữa các chi nhánh |
| [SD-75](#sd-75) | Tuần tự | So sánh hiệu quả giữa các chi nhánh |
| [AD-77](#ad-77) | Hoạt động | Xuất báo cáo doanh thu ra tệp |
| [SD-77](#sd-77) | Tuần tự | Xuất báo cáo doanh thu ra tệp |

## CTX-01

**Bối cảnh hệ thống LuxeStay**

Khách, nhân sự khách sạn và quản trị viên nền tảng có phạm vi thao tác riêng. SePay chủ động gửi thông báo giao dịch. Các dịch vụ ngoài được thể hiện theo năng lực tích hợp trong mã nguồn.

<details>
<summary>Mở mã PlantUML của CTX-01</summary>

```plantuml
@startuml
left to right direction
actor "Khách đặt phòng" as guest
actor "Nhân sự khách sạn" as staff
actor "Quản trị viên\nnền tảng" as admin
rectangle "LuxeStay\nĐặt phòng và quản lý khách sạn" as ls
rectangle "Google và Firebase Auth" as auth
rectangle "SePay" as pay
rectangle "Gemini" as ai
rectangle "Gmail SMTP" as mail
guest --> ls : Tra cứu, đặt phòng
staff --> ls : Quản lý lưu trú,\nbuồng phòng và thu tiền
admin --> ls : Quản trị và giám sát
ls --> auth : Xác minh danh tính
ls <-- pay : Báo chuyển khoản
ls --> ai : Yêu cầu tư vấn
ls --> mail : Gửi thư
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CNT-01

**Các khối thực thi và lưu trữ**

Máy chủ thực thi yêu cầu và tác vụ nền, dùng EF Core để truy cập PostgreSQL. Thời hạn giữ chỗ được xét khi kiểm tra lịch. Tác vụ nền hỗ trợ thông báo cho người dùng.

<details>
<summary>Mở mã PlantUML của CNT-01</summary>

```plantuml
@startuml
rectangle "Trình duyệt" {
  component "Ứng dụng Angular 22\nKhách và quản trị" as ui
}
rectangle "Máy chủ ứng dụng" {
  component "ASP.NET Core\nAPI và SignalR" as api
  component "Tác vụ nền\nThông báo giữ chỗ hết hạn\nKiểm toán cuối ngày" as bg
  component "EF Core và Npgsql" as ef
}
cloud "Firebase Auth" as auth
database "PostgreSQL" as db
ui --> auth : OTP qua SMS
ui --> api : HTTPS và SignalR
api --> auth : Kiểm tra mã định danh
api --> ef : Nghiệp vụ trực tuyến
bg --> ef : Xử lý định kỳ
ef --> db : SQL
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CMP-01

**Thành phần xử lý nghiệp vụ phía máy chủ**

Luồng HTTP đi qua xác thực, xác định ngữ cảnh đơn vị và cơ sở rồi kiểm tra quyền. Các mũi tên nét đứt biểu diễn phụ thuộc hoặc hiện thực giao diện. Tầng ứng dụng quy định hợp đồng truy cập dữ liệu.

<details>
<summary>Mở mã PlantUML của CMP-01</summary>

```plantuml
@startuml
package "WebApi" {
  component "Middleware\nJWT • ngữ cảnh • quyền" as mw
  component "Controller" as ctl
  mw -> ctl : Chuyển yêu cầu
}
package "Application" {
  component "MediatR\nValidationBehavior" as pipe
  component "Xử lý lệnh và truy vấn" as handler
  interface "IApplicationDbContext" as db
  interface "INotificationDispatcher" as notify
  pipe -> handler : Sau kiểm tra
  handler ..> db
  handler ..> notify
}
package "Domain" {
  component "Thực thể và quy tắc\nnghiệp vụ" as dom
}
package "Infrastructure" {
  component "ApplicationDbContext\nEF Core và interceptor" as impl
  component "NotificationDispatcher\nSignalR" as signal
}
ctl --> pipe : Gửi lệnh hoặc truy vấn
handler ..> dom
db <|.. impl
notify <|.. signal
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CMP-02

**Thành phần giao diện Angular**

Router tải từng nhóm màn hình theo tuyến. Guard kiểm soát điều hướng, API kiểm tra quyền độc lập. Kết nối SignalR dùng bộ truyền riêng, tách khỏi chuỗi interceptor của HttpClient.

<details>
<summary>Mở mã PlantUML của CMP-02</summary>

```plantuml
@startuml
package "Ứng dụng Angular" {
  component "Router và guard" as router
  component "AuthLayout\nĐăng nhập" as auth
  component "GuestLayout\nĐặt phòng" as guest
  component "AdminLayout\nPMS và nền tảng" as adm
  component "Dịch vụ nghiệp vụ" as svc
  component "HttpClient\nMã tương quan • xác thực\nTrạng thái tải • xử lý lỗi" as http
  component "Bộ truyền SignalR" as rt
  router --> auth
  router --> guest
  router --> adm
  auth ..> svc
  guest ..> svc
  adm ..> svc
  svc --> http
}
component "Web API" as api
component "NotificationHub" as hub
http --> api : HTTP
rt --> hub : /hubs/notifications
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## DEP-01

**Triển khai ứng dụng trên VPS staging**

Sơ đồ theo Compose staging trong thư mục deploy. PostgreSQL được truy cập qua DefaultConnection, vị trí vật lý chưa xác định. Script cập nhật còn hỗ trợ Caddy cài trực tiếp trên máy chủ. Cấu hình giám sát xem DEP-02.

<details>
<summary>Mở mã PlantUML của DEP-01</summary>

```plantuml
@startuml
node "Thiết bị người dùng" as browser
cloud "SePay" as pay
node "VPS staging" {
  frame "Docker • hotelsaas-staging-network" {
    node "Caddy 2\n80 và 443" as proxy
    node "frontend • Nginx" as fe {
      artifact "Bản dựng Angular" as spa
    }
    node "backend • ASP.NET Core" as be {
      artifact "HotelSaas.WebApi" as app
    }
    proxy --> fe : Đường dẫn còn lại\nHTTP 80
    proxy --> be : /api/* và /health*\n/hubs/* • HTTP 5000
  }
}
database "PostgreSQL\nVị trí theo cấu hình" as db
browser --> proxy : HTTPS
pay --> proxy : HTTPS\n/api/webhooks/sepay
be --> db : Npgsql
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## DEP-02

**Thu thập nhật ký và chỉ số trên VPS**

Prometheus đọc chỉ số qua mạng nội bộ. Caddy chặn truy cập công khai tới /metrics. Script ưu tiên OBSERVABILITY_NETWORK, sau đó chọn treeseo-production_edge nếu có hoặc hotelsaas-staging-network. Grafana chỉ khởi động khi đủ cấu hình.

<details>
<summary>Mở mã PlantUML của DEP-02</summary>

```plantuml
@startuml
actor "Người vận hành" as ops
node "VPS staging" {
  node "Caddy" as proxy
  node "Docker Engine\nNhật ký container" as logs
  frame "Mạng Docker dùng chung" {
    node "Grafana" as graf
    node "Prometheus" as prom
    node "Loki" as loki
    node "Promtail" as tail
    node "hotelsaas-backend-api" as api
    graf --> prom : Truy vấn chỉ số\nHTTP 9090
    graf --> loki : Truy vấn nhật ký\nHTTP 3100
    prom --> api : GET /metrics\nHTTP 5000
    loki <-- tail : Đẩy nhật ký
  }
  proxy --> graf : /grafana/*\nHTTP 3000
  logs --> tail : Đọc nhật ký
}
ops --> proxy : HTTPS
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-00

**Tổng quan các mục tiêu của tác nhân**

Mỗi hình bầu dục tóm tắt một nhóm mục tiêu. Các sơ đồ chi tiết nêu điều kiện về quyền, trạng thái đơn và dịch vụ bên ngoài.

<details>
<summary>Mở mã PlantUML của UCD-00</summary>

```plantuml
@startuml

left to right direction
actor "Khách đặt phòng" as G
actor "Lễ tân" as R
actor "Thu ngân" as C
actor "Nhân viên\nbuồng phòng" as H
actor "Quản lý chi nhánh" as M
actor "Chủ cơ sở" as O
actor "Quản trị viên\nnền tảng" as P
rectangle "LuxeStay" {
  usecase "Tìm và đặt phòng trực\ntuyến" as u100
  usecase "Thanh toán tiền phòng\nqua VietQR" as u101
  usecase "Tiếp nhận khách và giao\nphòng" as u102
  usecase "Thu tiền và đối chiếu ca" as u103
  usecase "Thực hiện công việc dọn\nphòng" as u104
  usecase "Quản lý phòng và giá\nthuê" as u105
  usecase "Điều hành chuỗi cơ sở" as u106
  usecase "Quản trị doanh nghiệp\ntrên nền tảng" as u107
}
actor "SePay" as S
G -- u100
G -- u101
u101 -- S
R -- u102
C -- u103
H -- u104
M -- u105
O -- u106
P -- u107

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-01

**Đối tác và thuê bao**

Chủ cơ sở khởi tạo giao dịch nâng cấp. Quản trị viên đối chiếu khoản thu và xác nhận độc lập. Quyền hỗ trợ chỉ có hiệu lực trong thời hạn được cấp.

<details>
<summary>Mở mã PlantUML của UCD-01</summary>

```plantuml
@startuml

left to right direction
actor "Chủ cơ sở" as O
actor "Quản trị viên\nnền tảng" as P
rectangle "LuxeStay · Đối tác và thuê bao" {
  usecase "UC-01\nĐăng ký đối tác và mở cơ\nsở đầu tiên" as u1
  usecase "UC-04\nKhởi tạo giao dịch nâng\ncấp thuê bao" as u4
  usecase "UC-07\nCấp quyền hỗ trợ có thời\nhạn" as u7
  usecase "UC-02\nĐình chỉ hoặc kích hoạt\nlại doanh nghiệp" as u2
  usecase "UC-03\nDuyệt hoặc gỡ công bố\nchi nhánh" as u3
  usecase "UC-05\nXác nhận thanh toán thuê\nbao" as u5
  usecase "UC-06\nTheo dõi hệ thống và\ntruy vết sự cố" as u6
}
O -- u1
O -- u4
O -- u7
P -- u2
P -- u3
P -- u5
P -- u6

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-02

**Tài khoản và xác thực**

Khách và nhân viên có thể đăng nhập bằng mật khẩu. Firebase xác minh số điện thoại cho hai mục đích riêng là xác thực tài khoản và khôi phục mật khẩu.

<details>
<summary>Mở mã PlantUML của UCD-02</summary>

```plantuml
@startuml

left to right direction
actor "Khách đặt phòng" as G
actor "Nhân viên cơ sở" as E
actor "Người dùng quên\nmật khẩu" as U
rectangle "LuxeStay · Tài khoản và xác thực" {
  usecase "UC-08\nTạo tài khoản bằng email" as u8
  usecase "UC-11\nĐăng nhập bằng Google" as u11
  usecase "UC-10\nĐăng nhập bằng mật khẩu\nvà chọn thời gian ghi\nnhớ" as u10
  usecase "UC-09\nXác thực số điện thoại\nbằng SMS" as u9
  usecase "UC-16\nKhôi phục mật khẩu qua\nSMS" as u16
  usecase "UC-15\nĐặt lại mật khẩu qua\nliên kết email" as u15
}
actor "Google Identity" as I
actor "Firebase Auth" as F
actor "Dịch vụ SMTP" as T
G -- u8
G -- u11
u11 -- I
G -- u10
E -- u10
G -- u9
u9 -- F
U -- u16
u16 -- F
U -- u15
u15 -- T

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-03

**Chi nhánh và phân quyền**

Chủ cơ sở quy định phạm vi làm việc của nhân viên. Khi nhân viên mở một chức năng, hệ thống kiểm tra quyền tại chi nhánh tương ứng.

<details>
<summary>Mở mã PlantUML của UCD-03</summary>

```plantuml
@startuml

left to right direction
actor "Chủ cơ sở" as O
actor "Nhân viên cơ sở" as E
rectangle "LuxeStay · Chi nhánh và phân quyền" {
  usecase "UC-12\nThêm chi nhánh" as u12
  usecase "UC-13\nĐặt giờ lưu trú và thời\ngian dọn phòng" as u13
  usecase "UC-14\nCấu hình tài khoản nhận\ntiền" as u14
  usecase "UC-17\nThiết lập vai trò tùy\nchỉnh" as u17
  usecase "UC-18\nPhân công nhân viên theo\nphạm vi làm việc" as u18
  usecase "UC-19\nMở chức năng theo quyền\nđược giao" as u19
}
O -- u12
O -- u13
O -- u14
O -- u17
O -- u18
E -- u19

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-04

**Phòng và giá thuê**

Quản lý có thể chỉ xem đề xuất theo công suất. Việc áp dụng giá mở rộng bước xem khi quản lý chọn mức giá, có quyền cập nhật và xác nhận.

<details>
<summary>Mở mã PlantUML của UCD-04</summary>

```plantuml
@startuml

left to right direction
actor "Quản lý chi nhánh" as M
rectangle "LuxeStay · Phòng và giá thuê" {
  usecase "UC-20\nTạo hạng phòng" as u20
  usecase "UC-21\nXóa hạng phòng không còn\nsử dụng" as u21
  usecase "UC-23\nKhai báo phòng tại một\ntầng" as u23
  usecase "UC-24\nNgừng sử dụng hoặc xóa\nphòng" as u24
  usecase "UC-22\nÁp dụng giá theo khoảng\nngày" as u22
  usecase "UC-54\nXem đề xuất giá theo\ncông suất" as u54
  usecase "UC-55\nÁp dụng mức giá đã chọn" as u55
}
M -- u20
M -- u21
M -- u23
M -- u24
M -- u22
M -- u54
M -- u55
u55 ..> u54 : <<extend>>
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-05

**Đặt phòng và tiếp khách tại quầy**

Lễ tân có thể tiếp nhận khách vãng lai hoặc giao phòng theo đơn đặt trước. Lễ tân và thu ngân tham gia quyết toán theo quyền được cấp.

<details>
<summary>Mở mã PlantUML của UCD-05</summary>

```plantuml
@startuml

left to right direction
actor "Lễ tân" as R
actor "Thu ngân" as C
rectangle "LuxeStay · Đặt phòng và tiếp khách tại quầy" {
  usecase "UC-25\nTra cứu tình trạng phòng\ntại quầy" as u25
  usecase "UC-26\nĐặt trước theo yêu cầu\ncủa khách" as u26
  usecase "UC-27\nNhận khách đến trực tiếp" as u27
  usecase "UC-28\nGiao phòng cho khách đã\nđặt trước" as u28
  usecase "UC-29\nQuyết toán và hoàn tất\ntrả phòng" as u29
}
R -- u25
R -- u26
R -- u27
R -- u28
R -- u29
C -- u29

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-06

**Điều phối buồng phòng**

Quản lý có thể phân công lại nhiệm vụ. Nhân viên cũng có thể tự nhận việc còn trống. Bắt đầu và hoàn tất là hai thao tác riêng theo trạng thái nhiệm vụ.

<details>
<summary>Mở mã PlantUML của UCD-06</summary>

```plantuml
@startuml

left to right direction
actor "Quản lý chi nhánh" as M
actor "Lễ tân" as R
actor "Nhân viên buồng\nphòng" as H
rectangle "LuxeStay · Điều phối buồng phòng" {
  usecase "UC-30\nLập yêu cầu dọn phòng bổ\nsung" as u30
  usecase "UC-31\nPhân công lại việc buồng\nphòng" as u31
  usecase "UC-32\nTự nhận việc dọn phòng" as u32
  usecase "UC-33\nBắt đầu dọn phòng" as u33
  usecase "UC-34\nBáo hoàn tất dọn phòng" as u34
}
M -- u30
R -- u30
M -- u31
H -- u32
H -- u33
H -- u34

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-07

**Hồ sơ khách và quyền vào phòng**

Lễ tân cần quyền cập nhật để sửa hồ sơ khách. Trong thời gian khách đang ở, lễ tân có thể cấp lại hoặc thu hồi mã PIN. Khóa được mô phỏng trong hệ thống.

<details>
<summary>Mở mã PlantUML của UCD-07</summary>

```plantuml
@startuml

left to right direction
actor "Quản lý chi nhánh" as M
actor "Lễ tân" as R
rectangle "LuxeStay · Hồ sơ khách và quyền vào phòng" {
  usecase "UC-37\nGắn khóa mô phỏng và thử\nkết nối" as u37
  usecase "UC-35\nTra cứu lịch sử lưu trú" as u35
  usecase "UC-36\nCập nhật hồ sơ, nhãn VIP\nvà cảnh báo" as u36
  usecase "UC-38\nCấp lại mã PIN trong\nthời gian ở" as u38
  usecase "UC-39\nThu hồi mã PIN khi khách\ncòn ở" as u39
}
M -- u37
M -- u35
R -- u35
M -- u36
R -- u36
R -- u38
R -- u39

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-08

**Tìm kiếm và tư vấn lưu trú**

Trong lúc xem kết quả tìm kiếm, khách có thể chọn đối chiếu vị trí trên bản đồ. Trợ lý hỗ trợ tìm kiếm và tư vấn khi có dịch vụ AI phù hợp.

<details>
<summary>Mở mã PlantUML của UCD-08</summary>

```plantuml
@startuml

left to right direction
actor "Khách tìm phòng" as D
rectangle "LuxeStay · Tìm kiếm và tư vấn lưu trú" {
  usecase "UC-40\nTìm cơ sở theo điểm đến" as u40
  usecase "UC-41\nSo sánh vị trí trên bản\nđồ" as u41
  usecase "UC-52\nTìm cơ sở bằng câu hỏi\ntiếng Việt" as u52
  usecase "UC-53\nHỏi về hạng phòng và\nchính sách lưu trú" as u53
}
actor "Dịch vụ Gemini" as A
D -- u40
D -- u41
D -- u52
u52 -- A
D -- u53
u53 -- A
u41 ..> u40 : <<extend>>
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-09

**Báo giá và giữ phòng**

Khách cần xác thực phải chứng minh quyền sử dụng số điện thoại khi giữ chỗ. Thành viên đã xác thực có thể đặt cho mình hoặc đặt hộ. Máy chủ kiểm tra lại lịch phòng khi tạo đơn.

<details>
<summary>Mở mã PlantUML của UCD-09</summary>

```plantuml
@startuml

left to right direction
actor "Khách đặt phòng" as G
actor "Khách cần xác thực\nsố điện thoại" as N
actor "Thành viên đã xác\nthực" as B
rectangle "LuxeStay · Báo giá và giữ phòng" {
  usecase "UC-42\nKiểm tra phòng trống\ntheo lịch thuê" as u42
  usecase "UC-43\nXem báo giá và tiền cọc" as u43
  usecase "UC-44\nGiữ phòng bằng số điện\nthoại xác thực qua SMS" as u44
  usecase "UC-45\nĐặt phòng cho mình hoặc\nđặt hộ" as u45
  usecase "Xác minh mã OTP qua SMS" as u104
}
actor "Firebase Auth" as F
G -- u42
G -- u43
N -- u44
B -- u45
u104 -- F
u44 ..> u104 : <<include>>
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-10

**Tra cứu và thay đổi đơn trực tuyến**

Khách cần mã tra cứu bảo mật để thay đổi đơn. Khách có thể dừng sau khi xem phí dự kiến. Khi xác nhận hủy, máy chủ kiểm tra lại chính sách tại thời điểm xử lý.

<details>
<summary>Mở mã PlantUML của UCD-10</summary>

```plantuml
@startuml

left to right direction
actor "Khách có mã đặt\nphòng" as J
actor "Khách chưa thanh\ntoán đủ" as W
actor "Khách có mã tra\ncứu bảo mật" as L
rectangle "LuxeStay · Tra cứu và thay đổi đơn trực tuyến" {
  usecase "UC-46\nTra cứu tình trạng đặt\nphòng" as u46
  usecase "UC-48\nKiểm tra đơn khi hết hạn\ngiữ phòng" as u48
  usecase "UC-47\nGia hạn lượt giữ phòng" as u47
  usecase "UC-49\nĐổi lịch lưu trú" as u49
  usecase "UC-50\nXem phí và khoản hoàn dự\nkiến trước khi hủy" as u50
  usecase "UC-51\nXác nhận hủy đơn trực\ntuyến" as u51
}
J -- u46
W -- u48
L -- u47
L -- u49
L -- u50
L -- u51

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-11

**Thanh toán trực tuyến**

Hai lựa chọn VietQR dùng chung nghiệp vụ tạo mã theo số tiền cần thu. SePay thông báo giao dịch tiền vào. VNPay Sandbox phục vụ thanh toán thử.

<details>
<summary>Mở mã PlantUML của UCD-11</summary>

```plantuml
@startuml

left to right direction
actor "Khách đặt phòng" as G
rectangle "LuxeStay · Thanh toán trực tuyến" {
  usecase "UC-60\nĐặt cọc qua VietQR" as u60
  usecase "UC-61\nThanh toán toàn bộ qua\nVietQR" as u61
  usecase "UC-62\nThanh toán thử qua VNPay\nSandbox" as u62
  usecase "Nhận mã VietQR theo số\ntiền cần thu" as u103
}
actor "SePay" as S
actor "VNPay Sandbox" as V
G -- u60
u60 -- S
G -- u61
u61 -- S
G -- u62
u62 -- V
u60 ..> u103 : <<include>>
u61 ..> u103 : <<include>>
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-12

**Thu tiền và đối chiếu ca**

Thu ngân cần quyền tạo giao dịch để ghi nhận khoản thu, quyền đọc để đối chiếu và quyền cập nhật để mở hoặc đóng ca.

<details>
<summary>Mở mã PlantUML của UCD-12</summary>

```plantuml
@startuml

left to right direction
actor "Thu ngân" as C
rectangle "LuxeStay · Thu tiền và đối chiếu ca" {
  usecase "UC-63\nGhi thêm phí dịch vụ tại\nquầy" as u63
  usecase "UC-64\nGhi nhận tiền thu tại\nquầy" as u64
  usecase "UC-71\nMở ca thu ngân" as u71
  usecase "UC-72\nĐối chiếu giao dịch theo\nkhung giờ trực" as u72
  usecase "UC-73\nĐóng ca và ghi chênh\nlệch quỹ" as u73
}
C -- u63
C -- u64
C -- u71
C -- u72
C -- u73

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-13

**Xử lý hoàn tiền**

Người có quyền PAYMENTS:Approve quyết định duyệt hoặc từ chối yêu cầu. Xác nhận đã chi chỉ áp dụng với khoản hoàn được duyệt và đã thực chi.

<details>
<summary>Mở mã PlantUML của UCD-13</summary>

```plantuml
@startuml

left to right direction
actor "Quản lý có quyền\nduyệt hoàn tiền" as K
rectangle "LuxeStay · Xử lý hoàn tiền" {
  usecase "UC-65\nPhê duyệt yêu cầu hoàn\ntiền" as u65
  usecase "UC-66\nTừ chối yêu cầu hoàn\ntiền" as u66
  usecase "UC-67\nXác nhận đã chi hoàn\ntiền" as u67
}
K -- u65
K -- u66
K -- u67

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-14

**Phát hành và tra cứu hóa đơn**

Phát hành cần quyền tạo hóa đơn. Nhân viên được xem chứng từ có thể gửi thư qua SMTP. Sổ hóa đơn và thao tác tải chứng từ yêu cầu quyền đọc tương ứng.

<details>
<summary>Mở mã PlantUML của UCD-14</summary>

```plantuml
@startuml

left to right direction
actor "Nhân viên có quyền\nvề hóa đơn" as X
actor "Nhân viên có quyền\nđọc báo cáo và hóa\nđơn" as Y
rectangle "LuxeStay · Phát hành và tra cứu hóa đơn" {
  usecase "UC-68\nPhát hành hóa đơn cho\nđơn đặt phòng" as u68
  usecase "UC-70\nGửi hóa đơn đến email\ncủa khách" as u70
  usecase "UC-69\nTải hóa đơn PDF và tra\ncứu bằng mã QR" as u69
  usecase "UC-76\nTra cứu sổ hóa đơn và\ncông nợ tháng" as u76
}
actor "Dịch vụ SMTP" as T
X -- u68
X -- u70
u70 -- T
Y -- u69
Y -- u76

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## UCD-15

**Báo cáo hiệu quả kinh doanh**

Người xem cần quyền đọc báo cáo. Quản lý theo dõi số liệu chi nhánh. Chủ cơ sở cần phạm vi toàn chuỗi để so sánh các chi nhánh.

<details>
<summary>Mở mã PlantUML của UCD-15</summary>

```plantuml
@startuml

left to right direction
actor "Quản lý chi nhánh" as M
actor "Chủ cơ sở" as O
rectangle "LuxeStay · Báo cáo hiệu quả kinh doanh" {
  usecase "UC-74\nTheo dõi công suất và\ndoanh thu chi nhánh" as u74
  usecase "UC-77\nXuất báo cáo doanh thu\nra tệp" as u77
  usecase "UC-75\nSo sánh hiệu quả giữa\ncác chi nhánh" as u75
}
M -- u74
M -- u77
O -- u75

@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-01

**Doanh nghiệp, chi nhánh và thuê bao**

Tenant quản lý các cơ sở và thuê bao. Mỗi lần thu tiền cho một thuê bao được ghi bằng SubscriptionPayment.

<details>
<summary>Mở mã PlantUML của CLS-01</summary>

```plantuml
@startuml
hide circle

class Tenant {
  +Name : string
  +Code : string
  +Status : TenantStatus
  +SubscriptionTier : SubscriptionTier
}
class Property {
  +TenantId : Guid
  +Name : string
  +Status : PropertyStatus
  +IsPublished : bool
}
class Subscription {
  +TenantId : Guid
  +Tier : SubscriptionTier
  +Status : SubscriptionStatus
  +BillingCycle : BillingCycle
  +PricePerCycle : decimal
  +CurrentPeriodEndUtc : DateTime
}
class SubscriptionPayment {
  +SubscriptionId : Guid
  +Amount : decimal
  +Method : PaymentMethod
  +Status : PaymentStatus
  +PaidAtUtc : DateTime?
}
Tenant "1" -- "0..*" Property : quản lý
Tenant "1" -- "0..*" Subscription : đăng ký
Subscription "1" -- "0..*" SubscriptionPayment : ghi nhận
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-02

**Phân công nhân sự và cấp quyền theo chức năng**

TenantStaff gắn người dùng với vai trò trong doanh nghiệp. PropertyId có thể trống. RolePermission lưu các thao tác được cấp cho từng chức năng.

<details>
<summary>Mở mã PlantUML của CLS-02</summary>

```plantuml
@startuml
hide circle

class User {
  +Username : string
  +GlobalRole : GlobalUserRole
  +IsActive : bool
}
class Property {
  +TenantId : Guid
  +Code : string
  +Name : string
}
class TenantStaff {
  +TenantId : Guid
  +PropertyId : Guid?
  +UserId : Guid
  +StaffRole : StaffRole
  +IsActive : bool
}
class AccessRole {
  +Code : string
  +TenantId : Guid?
  +IsSystemRole : bool
}
class PermissionFunction {
  +Code : string
  +ModuleCode : string
  +SupportedActionMask : int
}
class RolePermission {
  +RoleId : Guid
  +FunctionId : Guid
  +ActionMask : int
}
User "1" -- "0..*" TenantStaff : tham gia
Property "0..1" -- "0..*" TenantStaff : giới hạn phạm vi
TenantStaff "0..*" -- "1" AccessRole : đảm nhiệm
AccessRole "1" -- "0..*" RolePermission : cấp quyền
PermissionFunction "1" -- "0..*" RolePermission : quy định thao tác
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-03

**Danh mục phòng và biểu giá theo thời kỳ**

Phòng vật lý và biểu giá cùng tham chiếu một hạng phòng. Chi nhánh đặt giờ nhận, trả phòng và thời gian đệm.

<details>
<summary>Mở mã PlantUML của CLS-03</summary>

```plantuml
@startuml
hide circle

class Property {
  +Name : string
  +CheckInTime : TimeOnly
  +CheckOutTime : TimeOnly
  +BufferMinutes : int
}
class RoomType {
  +PropertyId : Guid
  +Name : string
  +MaxOccupancy : int
  +BasePrice : decimal
}
class Room {
  +PropertyId : Guid
  +RoomTypeId : Guid
  +RoomNumber : string
  +Floor : int
  +Status : RoomStatus
  +IsActive : bool
}
class RoomTypeRate {
  +RoomTypeId : Guid
  +EffectiveFrom : DateOnly
  +EffectiveTo : DateOnly
  +FirstHours : int
  +FirstHoursPrice : decimal
  +AdditionalHourPrice : decimal
  +NightlyPrice : decimal
}
Property "1" -- "0..*" RoomType : phân hạng
RoomType "1" -- "0..*" Room : phân loại
RoomType "1" -- "0..*" RoomTypeRate : áp giá
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-04

**Đơn đặt phòng và dữ liệu giữ chỗ**

ReservationSnapshot nằm trong Notes dưới dạng JSON. Hai lớp trợ giúp ở tầng ứng dụng đọc dữ liệu này và kiểm tra đơn có chặn phòng tại thời điểm xét hay không.

<details>
<summary>Mở mã PlantUML của CLS-04</summary>

```plantuml
@startuml
hide circle

class Room {
  +RoomNumber : string
  +Status : RoomStatus
}
class User {
  +FullName : string
  +PhoneVerifiedAtUtc : DateTime?
}
class Reservation {
  +RoomId : Guid
  +GuestUserId : Guid?
  +GuestName : string
  +CheckInDate : DateOnly
  +CheckOutDate : DateOnly
  +TotalAmount : decimal
  +Status : ReservationStatus
  +Notes : string?
}
class ReservationSnapshot {
  +RentalType : RentalType
  +StartAtUtc : DateTime
  +EndAtUtc : DateTime
  +IsOnlineHold : bool
  +HoldExpiresAtUtc : DateTime?
  +HoldExtensionCount : int
  +HoldExpiredNotifiedAtUtc : DateTime?
}
class ReservationSnapshotHelper {
  {static} +Serialize(snapshot : ReservationSnapshot) : string
  {static} +TryDeserialize(notes : string?) : ReservationSnapshot?
}
class ReservationTimeHelper {
  {static} +IsBlockingReservation(reservation : Reservation, nowUtc : DateTime) : bool
}
Room "1" -- "0..*" Reservation : tiếp nhận
User "0..1" -- "0..*" Reservation : đặt phòng
ReservationTimeHelper ..> Reservation : kiểm tra
ReservationTimeHelper ..> ReservationSnapshotHelper : đọc Notes
ReservationSnapshotHelper ..> ReservationSnapshot : chuyển đổi JSON
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-05

**Thu tiền, hoàn tiền và lập hóa đơn**

Yêu cầu hoàn tiền dùng bản ghi Payment riêng. Chỉ mục ReservationId của Invoice không duy nhất. Khi trả phòng, hệ thống kiểm tra hóa đơn đã có trước khi tạo.

<details>
<summary>Mở mã PlantUML của CLS-05</summary>

```plantuml
@startuml
hide circle

class Reservation {
  +ConfirmationCode : string
  +TotalAmount : decimal
  +Status : ReservationStatus
}
class Payment {
  +ReservationId : Guid
  +Amount : decimal
  +Method : PaymentMethod
  +Status : PaymentStatus
  +TransactionRef : string?
  +PaidAtUtc : DateTime?
}
class Invoice {
  +ReservationId : Guid
  +InvoiceNumber : string
  +Status : InvoiceStatus
  +GrandTotal : decimal
  +PaidAmount : decimal
  +Balance : decimal
}
class InvoiceItem {
  +InvoiceId : Guid
  +Description : string
  +Quantity : int
  +UnitPrice : decimal
  +Amount : decimal
}
Reservation "1" -- "0..*" Payment : phát sinh
Reservation "1" -- "0..*" Invoice : được lập hóa đơn
Invoice "1" -- "0..*" InvoiceItem : gồm
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## CLS-06

**Công việc buồng phòng và nhật ký khóa**

Mỗi phòng có tối đa một thiết bị trong cùng chi nhánh. Nhật ký luôn gắn với phòng và có thể thiếu tham chiếu đến thiết bị hoặc đơn đặt phòng.

<details>
<summary>Mở mã PlantUML của CLS-06</summary>

```plantuml
@startuml
hide circle

class Room {
  +PropertyId : Guid
  +RoomNumber : string
  +Status : RoomStatus
}
class HousekeepingTask {
  +Priority : HousekeepingPriority
  +Status : HousekeepingTaskStatus
  +AssignedToUserId : Guid?
  +StartedAtUtc : DateTime?
  +CompletedAtUtc : DateTime?
}
class User {
  +FullName : string
  +IsActive : bool
}
class SmartLockDevice {
  +DeviceCode : string
  +Provider : SmartLockProvider
  +BatteryPercent : int
  +IsOnline : bool
}
class SmartLockAccessLog {
  +RoomId : Guid
  +Action : SmartLockAccessAction
  +MaskedPin : string?
  +ActorUserId : Guid?
}
class Reservation {
  +ConfirmationCode : string
  +SmartLockStatus : string?
  +SmartLockActivatedAtUtc : DateTime?
}
Room "1" -- "0..*" HousekeepingTask : cần dọn
HousekeepingTask "0..*" -- "0..1" User : giao cho
Room "1" -- "0..1" SmartLockDevice : lắp
Room "1" -- "0..*" SmartLockAccessLog : ghi sự kiện
SmartLockDevice "0..1" -- "0..*" SmartLockAccessLog : thiết bị
Reservation "0..1" -- "0..*" SmartLockAccessLog : kỳ lưu trú
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## STM-01

**Vòng đời đơn đặt phòng**

Đơn trực tuyến chờ thanh toán phải được xác nhận trước khi giao phòng, kể cả khi còn hạn. Đường từ PendingPayment đến CheckedIn chỉ áp dụng nếu đơn không mang cờ giữ chỗ trực tuyến. NoShow có thể do tác vụ kiểm toán đêm ghi nhận.

<details>
<summary>Mở mã PlantUML của STM-01</summary>

```plantuml
@startuml
state "Tạo đơn" as Init <<choice>>
[*] --> Init
Init --> PendingPayment : [giữ trực tuyến]
Init --> Confirmed : [đặt trước tại quầy]
Init --> CheckedIn : [khách đến ngay,\nphòng sạch]
PendingPayment --> Confirmed : thanh toán hợp lệ
PendingPayment --> Cancelled : hủy [còn hạn,\nđược phép hủy]
Confirmed --> Cancelled : hủy [được phép hủy]
Confirmed --> NoShow : ghi nhận vắng mặt\nhoặc quá giờ kiểm toán
PendingPayment --> CheckedIn : nhận phòng [đơn nội bộ,\nphòng sạch]
Confirmed --> CheckedIn : nhận phòng [phòng sạch]
CheckedIn --> CheckedOut : trả phòng [dư nợ <= 0]\n/ phòng chuyển Dirty
CheckedOut --> [*]
NoShow --> [*]
Cancelled --> [*]
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## STM-02

**Hiệu lực giữ chỗ và thông báo hết hạn**

Đơn trực tuyến chờ thanh toán có thể được gia hạn một lần. Giao diện mở nút trong 180 giây cuối, máy chủ cho phép thêm 5 giây ở đầu khoảng này. Hết hạn làm mất quyền giữ phòng dù trạng thái lưu vẫn là PendingPayment. Khi tra cứu hoặc quét định kỳ, hệ thống có thể gửi thông báo.

<details>
<summary>Mở mã PlantUML của STM-02</summary>

```plantuml
@startuml
state "Còn hiệu lực" as Active {
  state "Giữ ban đầu" as First
  state "Đã gia hạn" as More
  [*] --> First
  First --> More : gia hạn [0 < giây còn lại <= 185,\nlịch còn trống] / cộng 5 phút
}
state "Hết hạn" as Expired
state "Đã ghi nhận thông báo" as Sent
[*] --> Active : / đặt hạn sau 15 phút
Active --> [*] : xác nhận hoặc hủy
Active --> Expired : when (nowUtc >= HoldExpiresAtUtc)
Expired : Không còn chặn lịch phòng
Expired : Status = PendingPayment
Expired --> Sent : gửi thành công\n/ ghi HoldExpiredNotifiedAtUtc
Expired --> Expired : gửi thất bại
Sent --> [*]
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## STM-03

**Tình trạng phòng qua một lượt lưu trú**

Phạm vi gồm giao phòng, trả phòng và dọn phòng. Cập nhật trạng thái thủ công nằm ngoài chu trình này. Phòng OutOfService bị chặn khi nhận phòng hoặc bắt đầu dọn.

<details>
<summary>Mở mã PlantUML của STM-03</summary>

```plantuml
@startuml
[*] --> Clean
Clean --> Occupied : nhận phòng hoặc nhận khách trực tiếp
Occupied --> Dirty : trả phòng [đã quyết toán]\n/ tạo việc nếu chưa có việc Pending
Dirty --> Cleaning : bắt đầu dọn
Cleaning --> Clean : hoàn tất dọn
Dirty --> Clean : hoàn tất trực tiếp
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## STM-04

**Tiếp nhận và hoàn tất công việc buồng phòng**

Phân công lại trước khi hoàn tất chỉ đổi người phụ trách. Bắt đầu dọn bị chặn khi phòng đang có khách hoặc ngừng phục vụ. Hoàn tất có thể bỏ qua bước bắt đầu nếu người thao tác có quyền.

<details>
<summary>Mở mã PlantUML của STM-04</summary>

```plantuml
@startuml
state "Chưa hoàn tất" as Open {
  [*] --> Pending
  Pending --> Claimed : tự nhận [chưa giao\nhoặc đã giao cho mình]
  Pending --> InProgress : bắt đầu [phòng cho phép]
  Claimed --> InProgress : bắt đầu [phòng cho phép]
  InProgress : entry / ghi StartedAtUtc
}
Open : phân công / cập nhật AssignedToUserId
[*] --> Open
Open --> Completed : hoàn tất [đủ quyền]\n/ ghi CompletedAtUtc
Completed : entry / chuyển phòng Dirty hoặc Cleaning sang Clean
Completed --> [*]
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## STM-05

**Duyệt, từ chối và chi hoàn tiền**

Payment.Status và TransactionRef cùng thể hiện tiến độ hoàn tiền. Sau duyệt, trạng thái vẫn là Pending. Tại ccedbb9, lệnh từ chối có thể ghi đè lý do cũ hoặc từ chối sau duyệt nếu chưa chi. Đó là hành vi cần kiểm thử riêng.

<details>
<summary>Mở mã PlantUML của STM-05</summary>

```plantuml
@startuml
[*] --> PendingApproval : / tạo Payment khi số tiền hoàn > 0
PendingApproval : Pending / REFUND-PENDING
PendingApproval --> Approved : duyệt [có quyền]
Approved : Pending / REFUND-APPROVED
PendingApproval --> Rejected : từ chối [có lý do]
Approved --> Rejected : từ chối [có lý do]
Approved --> Completed : xác nhận chi [có mã giao dịch]
Rejected : Failed / REFUND-REJECTED
Completed : Completed / REFUND-COMPLETED
Rejected --> Rejected : từ chối lại [có lý do]\n/ ghi lại lý do
Completed --> [*]
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-01

**Doanh nghiệp và cấu hình chi nhánh**

Chính sách phụ thu thuộc chi nhánh. Khuyến mại gắn với doanh nghiệp. Cấu hình in có thể để trống PropertyId.

<details>
<summary>Mở mã PlantUML của ERD-01</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "PrintTemplateConfigs" as T15 {
  * Id : uuid <<PK>>
  --
  PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * DefaultPaperSize : text
  * ShowVietQrCode : boolean
}
entity "PropertySurchargePolicies" as T18 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * SurchargeType : integer
  * CalculationMethod : integer
}
entity "Promotions" as T16 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Type : integer
  * Value : numeric
}
T17 |o--o{ T15
T35 ||--o{ T15
T35 ||--o{ T17
T17 ||--o{ T18 : 2 FK
T35 ||--o{ T18
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-02

**Hợp đồng và thanh toán thuê bao**

SubscriptionPlans và SystemBanners đứng riêng vì snapshot không khai báo khóa ngoại cho mã gói.

<details>
<summary>Mở mã PlantUML của ERD-02</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Subscriptions" as T29 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Tier : integer
  * Status : integer
  * PricePerCycle : numeric
}
entity "SubscriptionPayments" as T30 {
  * Id : uuid <<PK>>
  --
  * SubscriptionId : uuid <<FK>>
  * Amount : numeric
  * Method : integer
  * Status : integer
}
entity "TenantContracts" as T36 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * ContractNumber : text
  * PlanCode : text
  * Status : integer
}
entity "SubscriptionPlans" as T31 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * MonthlyPrice : numeric
}
entity "SystemBanners" as T34 {
  * Id : uuid <<PK>>
  --
  * Title : text
  TargetPlanCode : text
}
T35 ||--o{ T29
T29 ||--o{ T30
T35 ||--o{ T36
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-03

**Tài khoản và phiên xác thực**

Tài khoản có thể không thuộc doanh nghiệp. Danh tính mạng xã hội và phiên làm mới cùng tham chiếu người dùng.

<details>
<summary>Mở mã PlantUML của ERD-03</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "RefreshTokens" as T19 {
  * Id : uuid <<PK>>
  --
  * UserId : uuid <<FK>>
  * ExpiresAtUtc : timestamptz
  RevokedAtUtc : timestamptz
}
entity "SocialIdentities" as T28 {
  * Id : uuid <<PK>>
  --
  * UserId : uuid <<FK>>
  * Provider : varchar(32)
  * ProviderSubject : varchar(255)
}
entity "Notifications" as T12 {
  * Id : uuid <<PK>>
  --
  * UserId : uuid <<FK>>
  * Type : integer
  * Title : text
  * IsRead : boolean
}
T38 ||--o{ T12
T38 ||--o{ T19
T38 ||--o{ T28
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-04

**Vai trò và quyền theo chức năng**

ActionMask lưu tập thao tác được giao cho một vai trò trên từng chức năng.

<details>
<summary>Mở mã PlantUML của ERD-04</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "AccessRoles" as T1 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Code : text
  * Name : text
  * IsSystemRole : boolean
}
entity "RolePermissions" as T21 {
  * Id : uuid <<PK>>
  --
  * FunctionId : uuid <<FK>>
  * RoleId : uuid <<FK>>
  * ActionMask : integer
}
entity "PermissionFunctions" as T14 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * ModuleCode : text
  * SupportedActionMask : integer
}
T35 |o--o{ T1
T14 ||--o{ T21
T1 ||--o{ T21
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-05

**Phạm vi làm việc của nhân viên**

TenantStaffMembers liên kết tài khoản với doanh nghiệp. PropertyId cho phép giới hạn theo chi nhánh.

<details>
<summary>Mở mã PlantUML của ERD-05</summary>

```plantuml
@startuml
hide circle

hide methods
entity "TenantStaffMembers" as T37 {
  * Id : uuid <<PK>>
  --
  PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoleId : uuid <<FK>>
  * UserId : uuid <<FK>>
  * StaffRole : integer
  * IsActive : boolean
}
entity "AccessRoles" as T1 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Code : text
  * Name : text
  * IsSystemRole : boolean
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
T35 |o--o{ T1
T35 ||--o{ T17
T17 |o--o{ T37 : 2 FK
T1 ||--o{ T37
T35 ||--o{ T37
T38 ||--o{ T37
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-06

**Hỗ trợ và nhật ký hoạt động**

SupportAuditLogs trỏ tới quyền hỗ trợ. AuditLogs và AiUsageLogs chỉ có khóa ngoại lần lượt tới chi nhánh và người dùng.

<details>
<summary>Mở mã PlantUML của ERD-06</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "SupportAccessGrants" as T32 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Scope : varchar(32)
  * ExpiresAtUtc : timestamptz
}
entity "SupportAuditLogs" as T33 {
  * Id : uuid <<PK>>
  --
  * SupportAccessGrantId : uuid <<FK>>
  * Action : varchar(64)
  * ResourcePath : varchar(256)
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "AuditLogs" as T3 {
  * Id : uuid <<PK>>
  --
  PropertyId : uuid <<FK>>
  * Action : varchar(32)
  * EntityName : varchar(128)
  * CreatedAtUtc : timestamptz
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "AiUsageLogs" as T2 {
  * Id : uuid <<PK>>
  --
  UserId : uuid <<FK>>
  * Feature : text
  * ModelUsed : text
  * IsSuccess : boolean
}
T38 |o--o{ T2
T17 |o--o{ T3
T35 ||--o{ T17
T35 ||--o{ T32
T32 ||--o{ T33
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-07

**Hạng phòng và phòng vật lý**

Khóa ghép kiểm tra phòng và hạng phòng cùng chi nhánh. Số phòng là duy nhất trong phạm vi chi nhánh.

<details>
<summary>Mở mã PlantUML của ERD-07</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Rooms" as T22 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * RoomNumber : text
  * Floor : integer
  * Status : integer
}
entity "RoomTypes" as T23 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * Code : text
  * Name : text
  * BasePrice : numeric
}
T35 ||--o{ T17
T17 ||--o{ T22 : 2 FK
T23 ||--o{ T22 : 2 FK
T35 ||--o{ T22
T17 ||--o{ T23 : 2 FK
T35 ||--o{ T23
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-08

**Giá theo thời gian và lịch sử điều chỉnh**

Khóa ghép ba cột bảo đảm hạng phòng thuộc đúng doanh nghiệp và chi nhánh khi lập giá hoặc lưu lịch sử.

<details>
<summary>Mở mã PlantUML của ERD-08</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "RoomTypes" as T23 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * Code : text
  * Name : text
  * BasePrice : numeric
}
entity "RoomTypeRates" as T24 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * EffectiveFrom : date
  * EffectiveTo : date
  * NightlyPrice : numeric(18,2)
}
entity "RoomTypeRateAudits" as T25 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  RateId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * ActionType : varchar(50)
  * ChangedAtUtc : timestamptz
}
T35 ||--o{ T17
T17 ||--o{ T23 : 2 FK
T35 ||--o{ T23
T17 ||--o{ T24
T23 ||--o{ T24 : 2 FK
T35 ||--o{ T24
T17 ||--o{ T25
T24 |o--o{ T25
T23 ||--o{ T25 : 2 FK
T35 ||--o{ T25
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-09

**Đặt phòng và lưu trú**

Đơn gắn với một phòng. GuestUserId cho phép bỏ trống. Khóa ghép ràng buộc phòng theo chi nhánh.

<details>
<summary>Mở mã PlantUML của ERD-09</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Rooms" as T22 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * RoomNumber : text
  * Floor : integer
  * Status : integer
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
T35 ||--o{ T17
T38 |o--o{ T20
T17 ||--o{ T20 : 2 FK
T22 ||--o{ T20 : 2 FK
T35 ||--o{ T20
T17 ||--o{ T22 : 2 FK
T35 ||--o{ T22
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-10

**Hồ sơ khách và đánh giá**

GuestProfiles thuộc doanh nghiệp. Snapshot không định nghĩa khóa ngoại trực tiếp từ hồ sơ đến đơn đặt phòng.

<details>
<summary>Mở mã PlantUML của ERD-10</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "GuestProfiles" as T6 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * FullName : varchar(200)
  * IsVip : boolean
  * IsBlacklisted : boolean
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
entity "GuestReviews" as T7 {
  * Id : uuid <<PK>>
  --
  * ReservationId : uuid <<FK>>
  * UserId : uuid <<FK>>
  * OverallRating : integer
  * IsPublished : boolean
}
T35 ||--o{ T6
T20 ||--o{ T7
T38 ||--o{ T7
T38 |o--o{ T20
T35 ||--o{ T20
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-11

**Công việc buồng phòng**

AssignedToId là khóa ngoại tới Users. AssignedToUserId là cột riêng và không có ràng buộc này.

<details>
<summary>Mở mã PlantUML của ERD-11</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Rooms" as T22 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * RoomNumber : text
  * Floor : integer
  * Status : integer
}
entity "HousekeepingTasks" as T8 {
  * Id : uuid <<PK>>
  --
  AssignedToId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * Status : integer
  * Priority : integer
  AssignedToUserId : uuid
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
T38 |o--o{ T8
T22 ||--o{ T8
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-12

**Lắp đặt khóa cửa**

Chỉ mục duy nhất trên PropertyId và RoomId giới hạn mỗi phòng trong chi nhánh ở tối đa một thiết bị.

<details>
<summary>Mở mã PlantUML của ERD-12</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Rooms" as T22 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * RoomNumber : text
  * Floor : integer
  * Status : integer
}
entity "SmartLockDevices" as T27 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * DeviceCode : varchar(100)
  * Provider : integer
  * IsOnline : boolean
}
T35 ||--o{ T17
T17 ||--o{ T22 : 2 FK
T35 ||--o{ T22
T17 ||--o{ T27 : 2 FK
T22 ||--o| T27 : 2 FK
T35 ||--o{ T27
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-13

**Lịch sử thao tác khóa cửa**

Nhật ký ghi người thao tác, phòng và thông tin liên quan. Các khóa phạm vi của nhật ký nằm ở sơ đồ kế tiếp.

<details>
<summary>Mở mã PlantUML của ERD-13</summary>

```plantuml
@startuml
hide circle

hide methods
entity "SmartLockAccessLogs" as T26 {
  * Id : uuid <<PK>>
  --
  ActorUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  ReservationId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  SmartLockDeviceId : uuid <<FK>>
  * Action : integer
  MaskedPin : varchar(16)
  * CreatedAtUtc : timestamptz
}
entity "SmartLockDevices" as T27 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * DeviceCode : varchar(100)
  * Provider : integer
  * IsOnline : boolean
}
entity "Rooms" as T22 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomTypeId : uuid <<FK>>
  * RoomNumber : text
  * Floor : integer
  * Status : integer
}
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
T38 |o--o{ T20
T22 ||--o{ T20 : 2 FK
T38 |o--o{ T26
T20 |o--o{ T26 : 2 FK
T22 ||--o{ T26 : 2 FK
T27 |o--o{ T26 : 2 FK
T22 ||--o| T27 : 2 FK
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-14

**Phạm vi dữ liệu khóa cửa**

Khóa ghép TenantId và PropertyId đối chiếu chi nhánh của thiết bị và nhật ký truy cập.

<details>
<summary>Mở mã PlantUML của ERD-14</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "SmartLockAccessLogs" as T26 {
  * Id : uuid <<PK>>
  --
  ActorUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  ReservationId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  SmartLockDeviceId : uuid <<FK>>
  * Action : integer
  MaskedPin : varchar(16)
  * CreatedAtUtc : timestamptz
}
entity "SmartLockDevices" as T27 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * DeviceCode : varchar(100)
  * Provider : integer
  * IsOnline : boolean
}
T35 ||--o{ T17
T17 ||--o{ T26 : 2 FK
T27 |o--o{ T26 : 2 FK
T35 ||--o{ T26
T17 ||--o{ T27 : 2 FK
T35 ||--o{ T27
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-15

**Thanh toán đơn lưu trú**

Payments tham chiếu đơn bằng ReservationId và cặp PropertyId, ReservationId. Giao dịch thuê bao nằm ở ERD-02.

<details>
<summary>Mở mã PlantUML của ERD-15</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
entity "Payments" as T13 {
  * Id : uuid <<PK>>
  --
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * ReservationId : uuid <<FK>>
  * Method : integer
  * Amount : numeric
  * Status : integer
  PaidAtUtc : timestamptz
}
T17 ||--o{ T13 : 2 FK
T20 ||--o{ T13 : 2 FK
T35 ||--o{ T13
T35 ||--o{ T17
T17 ||--o{ T20 : 2 FK
T35 ||--o{ T20
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-16

**Hóa đơn và dòng chi tiết**

Mỗi dòng chi tiết thuộc một hóa đơn. Các khoản đã trả và dư nợ được lưu trên hóa đơn.

<details>
<summary>Mở mã PlantUML của ERD-16</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
entity "Invoices" as T9 {
  * Id : uuid <<PK>>
  --
  * ReservationId : uuid <<FK>>
  * InvoiceNumber : text
  * GrandTotal : numeric
  * Balance : numeric
  * Status : integer
}
entity "InvoiceItems" as T10 {
  * Id : uuid <<PK>>
  --
  * InvoiceId : uuid <<FK>>
  * ItemCode : text
  * Quantity : integer
  * UnitPrice : numeric
  * Amount : numeric
}
T20 ||--o{ T9
T9 ||--o{ T10
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-17

**Ca thu ngân**

Ca lưu người phụ trách và chi nhánh. Snapshot không có khóa ngoại trực tiếp từ Payments đến CashierShifts.

<details>
<summary>Mở mã PlantUML của ERD-17</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "CashierShifts" as T4 {
  * Id : uuid <<PK>>
  --
  * CashierUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * ShiftCode : varchar(64)
  * OpenedAtUtc : timestamptz
  * Status : integer
  VarianceVnd : numeric(18,2)
}
T38 ||--o{ T4
T17 ||--o{ T4 : 2 FK
T35 ||--o{ T4
T35 ||--o{ T17
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-18

**Thành viên và số dư điểm**

Thành viên gắn với người dùng và doanh nghiệp. EnrolledPropertyId chỉ chi nhánh đăng ký.

<details>
<summary>Mở mã PlantUML của ERD-18</summary>

```plantuml
@startuml
hide circle

hide methods
entity "Tenants" as T35 {
  * Id : uuid <<PK>>
  --
  * Code : text
  * Name : text
  * Status : integer
}
entity "Properties" as T17 {
  * Id : uuid <<PK>>
  --
  * TenantId : uuid <<FK>>
  * Code : varchar(50)
  * Name : varchar(200)
  * Status : integer
  * IsPublished : boolean
}
entity "Users" as T38 {
  * Id : uuid <<PK>>
  --
  TenantId : uuid <<FK>>
  * Username : text
  * GlobalRole : integer
}
entity "GuestLoyaltyMemberships" as T5 {
  * Id : uuid <<PK>>
  --
  * EnrolledPropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * UserId : uuid <<FK>>
  * MemberCode : varchar(50)
  * Tier : integer
  * PointsBalance : integer
}
entity "LoyaltyPointTransactions" as T11 {
  * Id : uuid <<PK>>
  --
  InvoiceId : uuid <<FK>>
  * MembershipId : uuid <<FK>>
  PropertyId : uuid <<FK>>
  ReservationId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * TransactionType : integer
  * PointsDelta : integer
  * BalanceAfter : integer
}
T17 ||--o{ T5
T35 ||--o{ T5
T38 ||--o{ T5
T5 ||--o{ T11
T17 |o--o{ T11
T35 ||--o{ T11
T35 ||--o{ T17
T35 |o--o{ T38
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## ERD-19

**Bút toán điểm theo chứng từ**

Bút toán điểm có thể tham chiếu đơn lưu trú và hóa đơn. Phạm vi doanh nghiệp và chi nhánh thể hiện tại ERD-18.

<details>
<summary>Mở mã PlantUML của ERD-19</summary>

```plantuml
@startuml
hide circle

hide methods
entity "LoyaltyPointTransactions" as T11 {
  * Id : uuid <<PK>>
  --
  InvoiceId : uuid <<FK>>
  * MembershipId : uuid <<FK>>
  PropertyId : uuid <<FK>>
  ReservationId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * TransactionType : integer
  * PointsDelta : integer
  * BalanceAfter : integer
}
entity "GuestLoyaltyMemberships" as T5 {
  * Id : uuid <<PK>>
  --
  * EnrolledPropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * UserId : uuid <<FK>>
  * MemberCode : varchar(50)
  * Tier : integer
  * PointsBalance : integer
}
entity "Invoices" as T9 {
  * Id : uuid <<PK>>
  --
  * ReservationId : uuid <<FK>>
  * InvoiceNumber : text
  * GrandTotal : numeric
  * Balance : numeric
  * Status : integer
}
entity "Reservations" as T20 {
  * Id : uuid <<PK>>
  --
  GuestUserId : uuid <<FK>>
  * PropertyId : uuid <<FK>>
  * TenantId : uuid <<FK>>
  * RoomId : uuid <<FK>>
  * ConfirmationCode : text
  * CheckInDate : date
  * CheckOutDate : date
  * Status : integer
}
T20 ||--o{ T9
T9 |o--o{ T11
T5 ||--o{ T11
T20 |o--o{ T11
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-01

**Đăng ký đối tác và mở cơ sở đầu tiên**

Cơ sở MAIN được đặt cờ công bố và khởi tạo dữ liệu phòng mẫu. Khả năng tìm thấy theo ngày cần kiểm tra riêng.

<details>
<summary>Mở mã PlantUML của AD-01</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Nhập hồ sơ, địa chỉ\nvà vị trí cơ sở;
|LuxeStay|
:Đối chiếu phiên hoặc tra email;
if (Email đã có và chưa có phiên?) then (Có)
if (Mật khẩu đúng?) then (Có)
:Dùng tài khoản hiện có;
else (Không)
:Yêu cầu đăng nhập;
stop
endif
else (Không)
:Dùng phiên hoặc chuẩn bị\ntài khoản mới;
endif
if (Tỉnh và mã xã nếu có hợp lệ?) then (Có)
:Chuẩn hóa địa chỉ và tạo\nđường dẫn riêng;
else (Không)
:Báo lỗi địa chỉ;
stop
endif
:Tạo doanh nghiệp và cơ sở MAIN\nđang hoạt động, đã công bố;
:Đặt giờ nhận 14 giờ, trả 12 giờ\nvà đệm dọn phòng 30 phút;
:Gán Owner, tạo thuê bao Basic\nvà khởi tạo phòng mẫu;
:Lưu và trả hai đường dẫn;
|Chủ cơ sở|
:Kiểm tra kết quả đăng ký;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-01

**Đăng ký đối tác và mở cơ sở đầu tiên**

Cơ sở MAIN được đặt cờ công bố và khởi tạo dữ liệu phòng mẫu. Khả năng tìm thấy theo ngày cần kiểm tra riêng.

<details>
<summary>Mở mã PlantUML của SD-01</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as A
boundary "Giao diện" as U
boundary "Auth\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
participant "Danh mục\nđịa giới" as L
A -> U : Gửi hồ sơ
U -> C : POST /api/auth/\npartner-register
C -> H ++ : RegisterPartnerCommand
H -> D : Tìm theo phiên hoặc email
D --> H : Tài khoản nếu có
alt Email cũ, không có phiên và sai mật khẩu
H --> C : ConflictException
C --> U : 409
U --> A : Yêu cầu đăng nhập
else Có thể tiếp tục
H -> L : Tra tỉnh và xã
L --> H : Kết quả đối chiếu
alt Địa chỉ sai
H --> C : BadRequestException
C --> U : 400
U --> A : Báo lỗi địa chỉ
else Địa chỉ hợp lệ
H -> H : Chọn vai trò, tạo slug\nvà chuẩn bị phòng mẫu
H -> D : Lưu doanh nghiệp, MAIN,\nchủ cơ sở và Basic
D --> H : Đã lưu
H --> C : RegisterPartnerResponse
C --> U : 201 và hai slug
U --> A : Hiển thị liên kết
end
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-02

**Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp**

Lệnh lưu trạng thái trước khi thử ghi nhật ký. Việc chặn giữ phòng thuộc luồng đặt phòng.

<details>
<summary>Mở mã PlantUML của AD-02</summary>

```plantuml
@startuml
|Quản trị viên nền tảng|
start
:Mở danh sách doanh nghiệp;
|LuxeStay|
:Kiểm tra quyền SuperAdmin;
if (Đủ quyền?) then (Có)
:Trả danh sách theo bộ lọc;
else (Không)
:Từ chối truy cập;
stop
endif
|Quản trị viên nền tảng|
:Xem trạng thái doanh nghiệp;
:Chọn đình chỉ hoặc kích hoạt lại;
if (Xác nhận quyết định?) then (Có)
:Gửi trạng thái đích;
else (Không)
:Giữ nguyên trạng thái;
stop
endif
|LuxeStay|
:Kiểm tra lại quyền\nvà tìm doanh nghiệp theo mã;
if (Tìm thấy doanh nghiệp?) then (Có)
:Lưu Status mới;
else (Không)
:Báo không tìm thấy;
stop
endif
:Thử ghi nhật ký giá trị cũ, mới\nvà lý do;
|Quản trị viên nền tảng|
:Đối chiếu trạng thái trên danh sách;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-02

**Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp**

Lệnh lưu trạng thái trước khi thử ghi nhật ký. Việc chặn giữ phòng thuộc luồng đặt phòng.

<details>
<summary>Mở mã PlantUML của SD-02</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản trị viên\nnền tảng" as A
boundary "Giao diện" as U
boundary "PlatformTenants\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D

A -> U : Mở danh sách
U -> C : GET /api/platform/\ntenants
alt Thiếu vai trò SuperAdmin
C --> U : 403
U --> A : Từ chối truy cập
else Đủ quyền
C -> H ++ : GetPlatformTenantsQuery
H -> D : Tra cứu theo bộ lọc
D --> H : Doanh nghiệp và cơ sở
H --> C -- : Danh sách
C --> U : 200
U --> A : Hiện Status
opt Xác nhận đình chỉ hoặc kích hoạt lại
A -> U : Xác nhận
U -> C : PATCH /api/platform/\ntenants/{id}/status
C -> H ++ : ToggleTenantStatusCommand
H -> D : Tìm doanh nghiệp theo mã
D --> H : Kết quả
alt Không tồn tại
H --> C : NotFoundException
C --> U : 404
U --> A : Báo không tìm thấy
else Có bản ghi
H -> D : Lưu Status
D --> H : Đã cập nhật
H -> H : Thử ghi nhật ký\nStatusToggle
H --> C : Trạng thái mới
C --> U : 200
U --> A : Cập nhật danh sách
end
deactivate H
end
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-03

**Duyệt hoặc gỡ công bố chi nhánh**

Lệnh duyệt chỉ cập nhật IsPublished. Các kiểm tra địa chỉ, tọa độ và giá trong US-1.0 cần được đối chiếu riêng.

<details>
<summary>Mở mã PlantUML của AD-03</summary>

```plantuml
@startuml
|Quản trị viên nền tảng|
start
:Mở danh sách doanh nghiệp;
|LuxeStay|
:Kiểm tra quyền SuperAdmin;
if (Đủ quyền?) then (Có)
:Trả danh sách theo bộ lọc;
else (Không)
:Từ chối truy cập;
stop
endif
|Quản trị viên nền tảng|
:Xem trạng thái chi nhánh;
:Chọn công bố hoặc gỡ công bố;
if (Xác nhận quyết định?) then (Có)
:Gửi trạng thái đích;
else (Không)
:Giữ nguyên trạng thái;
stop
endif
|LuxeStay|
:Kiểm tra lại quyền\nvà tìm chi nhánh theo mã;
if (Tìm thấy chi nhánh?) then (Có)
:Lưu IsPublished mới;
else (Không)
:Báo không tìm thấy;
stop
endif
:Thử ghi nhật ký giá trị cũ, mới\nvà ghi chú;
|Quản trị viên nền tảng|
:Đối chiếu trạng thái trên danh sách;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-03

**Duyệt hoặc gỡ công bố chi nhánh**

Lệnh duyệt chỉ cập nhật IsPublished. Các kiểm tra địa chỉ, tọa độ và giá trong US-1.0 cần được đối chiếu riêng.

<details>
<summary>Mở mã PlantUML của SD-03</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản trị viên\nnền tảng" as A
boundary "Giao diện" as U
boundary "PlatformTenants\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D

A -> U : Mở danh sách
U -> C : GET /api/platform/\ntenants
alt Thiếu vai trò SuperAdmin
C --> U : 403
U --> A : Từ chối truy cập
else Đủ quyền
C -> H ++ : GetPlatformTenantsQuery
H -> D : Tra cứu theo bộ lọc
D --> H : Doanh nghiệp và cơ sở
H --> C -- : Danh sách
C --> U : 200
U --> A : Hiện IsPublished
opt Xác nhận công bố hoặc gỡ công bố
A -> U : Xác nhận
U -> C : POST /api/platform/\nproperties/{id}/\npublish-approval
C -> H ++ : ApprovePropertyPublishCommand
H -> D : Tìm chi nhánh theo mã
D --> H : Kết quả
alt Không tồn tại
H --> C : NotFoundException
C --> U : 404
U --> A : Báo không tìm thấy
else Có bản ghi
H -> D : Lưu IsPublished
D --> H : Đã cập nhật
H -> H : Thử ghi nhật ký\nPublishApproval
H --> C : Trạng thái mới
C --> U : 200
U --> A : Cập nhật danh sách
end
deactivate H
end
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-04

**Khởi tạo giao dịch nâng cấp thuê bao**

Giao diện đọc thuê bao hiện tại mỗi 5 giây khi còn khoản chờ. VietQR chỉ cung cấp chỉ dẫn chuyển khoản.

<details>
<summary>Mở mã PlantUML của AD-04</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:So sánh hạn mức và chọn\ngói, chu kỳ thanh toán;
:Xác nhận nâng cấp;
|LuxeStay|
if (Có ngữ cảnh doanh nghiệp\nvà quyền cập nhật?) then (Có)
:Đọc bảng giá, tính số tiền\nvà tạo mã tham chiếu;
else (Không)
:Từ chối khởi tạo;
stop
endif
:Lưu giao dịch Pending;
:Kiểm tra quyền đọc và tra\ngiao dịch của doanh nghiệp;
if (Giao dịch còn chờ?) then (Có)
:Kiểm tra thông tin ngân hàng;
else (Không)
:Dừng cấp mã QR;
stop
endif
if (Đủ dữ liệu nhận tiền?) then (Có)
:Sinh VietQR và nội dung chuyển khoản;
else (Không)
:Báo lỗi cấu hình, giữ giao dịch;
stop
endif
|Chủ cơ sở|
:Kiểm tra số tiền và thông tin nhận;
|LuxeStay|
:Đọc thuê bao mỗi 5 giây khi\ncòn khoản chờ và trang còn mở;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-04

**Khởi tạo giao dịch nâng cấp thuê bao**

Giao diện đọc thuê bao hiện tại mỗi 5 giây khi còn khoản chờ. VietQR chỉ cung cấp chỉ dẫn chuyển khoản.

<details>
<summary>Mở mã PlantUML của SD-04</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as A
boundary "Giao diện" as U
boundary "Subscriptions\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D

A -> U : Chọn gói và chu kỳ
U -> C : POST /api/subscriptions/\nupgrade
alt Thiếu ngữ cảnh hoặc quyền
C --> U : Từ chối yêu cầu
U --> A : Báo lỗi
else Hợp lệ
C -> H ++ : InitiateSubscriptionUpgradeCommand
H -> D : Đọc bảng giá và thuê bao
D --> H : Dữ liệu tính phí
H -> D : Lưu khoản Pending
D --> H : Đã lưu
H --> C -- : Mã giao dịch và số tiền
C --> U : 200
U -> C : GET /api/subscriptions/\npayments/{paymentId}/vietqr
C -> H ++ : GetSubscriptionVietQrQuery
H -> D : Tra theo mã và doanh nghiệp
D --> H : Giao dịch
alt Hết chờ hoặc thiếu cấu hình nhận tiền
H --> C : Lỗi trạng thái hoặc cấu hình
C --> U : 409 hoặc 422
U --> A : Báo lỗi tải VietQR
else Có thể tạo mã
H -> H : GenerateDynamicQr
H --> C : SubscriptionVietQrDto
C --> U : 200
U --> A : QR và nội dung chuyển khoản
end
deactivate H
loop Mỗi 5 giây khi còn khoản chờ và trang còn mở
U -> C : GET /api/subscriptions/current
C -> H ++ : GetCurrentSubscriptionQuery
H --> C -- : Thuê bao hiện tại
C --> U : 200
end
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-05

**Xác nhận khoản thanh toán thuê bao**

Quản trị viên đối soát tiền trước khi xác nhận thủ công. Nhánh này không xử lý thông báo từ cổng thanh toán.

<details>
<summary>Mở mã PlantUML của AD-05</summary>

```plantuml
@startuml
|Quản trị viên nền tảng|
start
:Chọn giao dịch và đối soát\ntiền thực nhận;
if (Khớp giao dịch?) then (Có)
:Xác nhận theo mã;
else (Không)
:Dừng để kiểm tra chênh lệch;
stop
endif
|LuxeStay|
:Kiểm tra SuperAdmin và tìm\ngiao dịch cùng thuê bao;
if (Đủ dữ liệu?) then (Có)
:Xác định gói và chu kỳ;
else (Không)
:Báo không tìm thấy;
stop
endif
if (Đã hoàn tất?) then (Có)
:Trả kết quả cũ, giữ nguyên kỳ;
stop
else (Không)
if (Đang chờ?) then (Có)
:Ghi thời điểm thanh toán\nvà trạng thái Completed;
else (Không)
:Từ chối trạng thái không hợp lệ;
stop
endif
endif
:Kích hoạt gói, cập nhật kỳ hạn\nvà ghi nhật ký nâng cấp;
|Quản trị viên nền tảng|
:Đối chiếu gói đã kích hoạt;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-05

**Xác nhận khoản thanh toán thuê bao**

Quản trị viên đối soát tiền trước khi xác nhận thủ công. Nhánh này không xử lý thông báo từ cổng thanh toán.

<details>
<summary>Mở mã PlantUML của SD-05</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản trị viên\nnền tảng" as A
boundary "Giao diện" as U
boundary "PlatformTenants\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D

A -> U : Chọn khoản đã đối soát
U -> C : POST /api/platform/\nsubscriptions/payments/\n{paymentId}/confirm
C -> C : Kiểm tra SuperAdmin
C -> H ++ : ConfirmSubscriptionPaymentCommand
H -> D : Tra giao dịch và thuê bao
D --> H : Bản ghi nếu có
alt Thiếu giao dịch hoặc thuê bao
H --> C : NotFoundException
C --> U : 404
else Completed
H --> C : Kết quả đã ghi
C --> U : 200, giữ nguyên kỳ
else Pending
H -> H : Xác định gói và kỳ hạn
H -> D : Lưu Completed, thuê bao\nActive và nhật ký Upgrade
D --> H : Đã lưu
H --> C : Gói có hiệu lực
C --> U : 200
else Trạng thái khác
H --> C : ERR_PAYMENT_INVALID_STATE
C --> U : 409
end
deactivate H
U --> A : Hiện kết quả đối soát
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-06

**Theo dõi sức khỏe và truy vết sự cố**

Dịch vụ giám sát xử lý trực tiếp truy vấn. Quyền gửi lỗi trình duyệt tách biệt với quyền đọc truy vết.

<details>
<summary>Mở mã PlantUML của AD-06</summary>

```plantuml
@startuml
|Quản trị viên nền tảng|
start
:Mở trung tâm giám sát;
|LuxeStay|
if (Có quyền SuperAdmin?) then (Có)
:Tổng hợp sức khỏe dịch vụ;
else (Không)
:Từ chối đọc dữ liệu;
stop
endif
|Quản trị viên nền tảng|
:Xem dịch vụ gặp sự cố;
:Chọn thời gian, mức độ\nvà mã liên kết nếu có;
|LuxeStay|
:Giới hạn cửa sổ và số kết quả;
:Truy vấn Loki và đọc bộ đệm;
if (Loki sẵn sàng?) then (Có)
:Lọc dữ liệu nhạy cảm từ Loki\nvà hợp nhất sự kiện;
else (Không)
:Đánh dấu nguồn Loki gián đoạn\nvà dùng bộ đệm;
endif
:Nhóm sự kiện theo CorrelationId;
if (Có kết quả?) then (Có)
:Hiện chuỗi sự kiện theo thời gian;
else (Không)
:Thông báo bộ lọc không có kết quả;
|Quản trị viên nền tảng|
:Cân nhắc bỏ mã hoặc\nmở rộng đến 24 giờ;
stop
endif
|Quản trị viên nền tảng|
:Đối chiếu tầng dịch vụ và thời điểm lỗi;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-06

**Theo dõi sức khỏe và truy vết sự cố**

Dịch vụ giám sát xử lý trực tiếp truy vấn. Quyền gửi lỗi trình duyệt tách biệt với quyền đọc truy vết.

<details>
<summary>Mở mã PlantUML của SD-06</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản trị viên\nnền tảng" as A
boundary "Giao diện" as U
boundary "PlatformMonitoring\nController" as C
control "PlatformMonitoring\nService" as H
collections "Bộ đệm" as D
participant "Loki" as L
A -> U : Mở giám sát
U -> C : GET /api/platform/\nmonitoring/health
alt Thiếu quyền SuperAdmin
C --> U : 403
U --> A : Từ chối đọc
else Đủ quyền
C -> H ++ : GetHealthAsync()
H -> H : Tổng hợp tình trạng dịch vụ
H --> C -- : Kết quả kiểm tra
C --> U : 200
U --> A : Hiện sức khỏe dịch vụ
A -> U : Chọn thời gian và mã
U -> C : GET /api/platform/\nmonitoring/traces
C -> H ++ : GetTracesAsync(...)
H -> H : Giới hạn thời gian và số chuỗi
H -> L : QueryLokiLogsAsync(...)
alt Loki sẵn sàng
L --> H : Nhật ký
else Loki gián đoạn
L --> H : Lỗi truy vấn
H -> H : LokiAvailable = false
end
H -> D : GetRecentEvents(...)
D --> H : Sự kiện cục bộ
H -> H : Hợp nhất, nhóm theo\nCorrelationId
H --> C -- : Chuỗi và tình trạng nguồn
C --> U : 200
U --> A : Hiện chuỗi hoặc kết quả rỗng
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-07

**Cấp quyền hỗ trợ có thời hạn**

Giao diện gửi thời điểm hết hạn. Máy chủ kiểm tra khoảng hiệu lực, người nhận và phạm vi trước khi lưu.

<details>
<summary>Mở mã PlantUML của AD-07</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Chọn người hỗ trợ và phạm vi;
:Nhập lý do và thời hạn;
|LuxeStay|
:Tính thời điểm hết hạn trên giao diện;
:Kiểm tra quyền cập nhật, doanh nghiệp\nvà điều kiện chủ sở hữu;
if (Đủ quyền?) then (Có)
:Kiểm tra phạm vi, lý do và hạn;
else (Không)
:Từ chối cấp quyền;
stop
endif
if (Hồ sơ hợp lệ và người nhận\nlà SuperAdmin hoạt động?) then (Có)
:Lưu quyền và nhật ký GRANT_CREATED;
else (Không)
:Báo lỗi và không cấp quyền;
stop
endif
|Chủ cơ sở|
:Xem trạng thái;
if (Thu hồi trước hạn?) then (Có)
:Xác nhận thu hồi;
|LuxeStay|
:Tìm quyền thuộc doanh nghiệp;
if (Tìm thấy?) then (Có)
:Ghi thời điểm và GRANT_REVOKED\nnếu chưa thu hồi;
else (Không)
:Báo không tìm thấy;
stop
endif
else (Không)
|LuxeStay|
:Kiểm tra hạn mỗi khi dùng quyền;
endif
:Từ chối quyền hết hạn hoặc đã thu hồi\nkhi xác thực truy cập hỗ trợ;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-07

**Cấp quyền hỗ trợ có thời hạn**

Giao diện gửi thời điểm hết hạn. Máy chủ kiểm tra khoảng hiệu lực, người nhận và phạm vi trước khi lưu.

<details>
<summary>Mở mã PlantUML của SD-07</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as A
boundary "Giao diện" as U
boundary "Tenants\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D

A -> U : Chọn người nhận,\nphạm vi, lý do, thời hạn
U -> C : POST /api/tenants/\ncurrent/support-grants
C -> H ++ : CreateSupportGrantCommand
H -> H : Kiểm tra hồ sơ và quyền
H -> D : Tra người hỗ trợ và doanh nghiệp
D --> H : Kết quả
alt Người nhận không hợp lệ
H --> C : BadRequestException
C --> U : 400
U --> A : Báo lỗi
else SuperAdmin đang hoạt động và doanh nghiệp tồn tại
H -> D : Lưu quyền và GRANT_CREATED
D --> H : Đã lưu
H --> C : SupportAccessGrantDto
C --> U : 201
U --> A : Hiện thời điểm hết hạn
end
deactivate H
opt Chủ cơ sở thu hồi quyền đã cấp
A -> U : Xác nhận thu hồi
U -> C : POST /api/tenants/current/\nsupport-grants/{grantId}/revoke
C -> H ++ : RevokeSupportGrantCommand
H -> D : Tra theo mã và doanh nghiệp
D --> H : Quyền hiện tại
opt Chưa thu hồi
H -> D : Lưu thu hồi và GRANT_REVOKED
D --> H : Đã lưu
end
H --> C -- : Quyền đã thu hồi
C --> U : 200
U --> A : Hiện trạng thái đã thu hồi
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-08

**Tạo tài khoản khách bằng email**

Tài khoản được lưu trước bước gửi thư. EmailVerifiedAtUtc và trạng thái xác minh điện thoại độc lập.

<details>
<summary>Mở mã PlantUML của AD-08</summary>

```plantuml
@startuml
|Khách đặt phòng|
start
:Nhập họ tên, email, mật khẩu\nvà mật khẩu xác nhận;
|LuxeStay|
if (Biểu mẫu hợp lệ?) then (Có)
:Kiểm tra email đã đăng ký;
else (Không)
:Hiển thị trường cần sửa;
stop
endif
if (Email đã dùng?) then (Có)
:Báo trùng email;
stop
else (Không)
:Băm mật khẩu, lưu Customer\nchưa xác nhận email;
endif
:Tạo liên kết có hiệu lực 30 phút;
:Yêu cầu dịch vụ thư gửi liên kết;
if (Gọi dịch vụ thư thành công?) then (Có)
:Trả kết quả đăng ký;
else (Không)
:Ghi nhận lỗi, vẫn trả kết quả đăng ký\nvà giữ email chưa xác nhận;
stop
endif
|Khách đặt phòng|
:Mở liên kết trong thư;
|LuxeStay|
if (Mã hợp lệ và còn hạn?) then (Có)
:Tra tài khoản;
else (Không)
:Báo mã sai hoặc hết hạn;
stop
endif
if (Tìm thấy tài khoản?) then (Có)
:Ghi thời điểm nếu chưa xác nhận;
else (Không)
:Báo không tìm thấy tài khoản;
stop
endif
:Thông báo email đã được xác nhận;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-08

**Tạo tài khoản khách bằng email**

Tài khoản được lưu trước bước gửi thư. EmailVerifiedAtUtc và trạng thái xác minh điện thoại độc lập.

<details>
<summary>Mở mã PlantUML của SD-08</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách đặt phòng" as A
boundary "Giao diện" as U
boundary "Auth\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
participant "Dịch vụ thư" as M
A -> U : Gửi hồ sơ email
U -> C : POST /api/auth/register
C -> H ++ : RegisterCommand
H -> D : Kiểm tra email
D --> H : Kết quả
alt Email trùng
H --> C : ConflictException
C --> U : 409
U --> A : Báo email đã dùng
else Email mới
H -> D : Lưu Customer chưa xác nhận
D --> H : Đã lưu
H -> H : Phát hành mã 30 phút
H -> M : SendVerificationEmailAsync
M --> H : Thành công hoặc lỗi
opt Gửi lỗi
H -> H : Ghi nhật ký lỗi
end
H --> C : RegisterResponse
C --> U : 201
U --> A : Đề nghị kiểm tra email
end
deactivate H
opt Khách nhận và mở liên kết
A -> U : Mở liên kết
U -> C : POST /api/auth/\nconfirm-email
C -> H ++ : ConfirmEmailCommand
alt Mã sai hoặc hết hạn
H --> C : ERR_INVALID_TOKEN
C --> U : 400
else Mã hợp lệ và tài khoản tồn tại
H -> D : Đọc và ghi EmailVerifiedAtUtc\nnếu chưa xác nhận
D --> H : Kết quả
H --> C : ConfirmEmailResponse
C --> U : 200
end
deactivate H
U --> A : Hiện kết quả xác nhận
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-09

**Xác thực số điện thoại bằng SMS**

Luồng đăng ký và liên kết dùng Firebase ID token. Các chế độ chỉ xác minh cho giữ phòng hoặc đặt lại mật khẩu có bước xử lý riêng.

<details>
<summary>Mở mã PlantUML của AD-09</summary>

```plantuml
@startuml
|Khách đặt phòng|
start
:Nhập số điện thoại và yêu cầu mã;
|Firebase|
:Gửi mã qua SMS;
|Khách đặt phòng|
:Nhập sáu chữ số;
|Firebase|
if (Mã đúng?) then (Có)
:Cấp ID token;
else (Không)
:Báo xác minh thất bại;
stop
endif
|LuxeStay|
:Kiểm tra ID token và số điện thoại;
if (Xác thực thành công?) then (Có)
:Tra cứu tài khoản;
else (Không)
:Báo mã không hợp lệ\nhoặc dịch vụ gián đoạn;
stop
endif
if (Đã đăng nhập?) then (Có)
if (Số thuộc tài khoản khác?) then (Có)
:Từ chối liên kết;
stop
else (Không)
:Chọn tài khoản hiện tại;
endif
else (Không)
if (Chưa có tài khoản khớp số?) then (Có)
:Tạo tài khoản khách;
else (Không)
if (Xác định được một tài khoản\nđang hoạt động?) then (Có)
:Chọn tài khoản đó;
else (Không)
:Từ chối đăng nhập;
stop
endif
endif
endif
:Lưu số và thời điểm xác minh;
:Xác định quyền và cấp phiên;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-09

**Xác thực số điện thoại bằng SMS**

Luồng đăng ký và liên kết dùng Firebase ID token. Các chế độ chỉ xác minh cho giữ phòng hoặc đặt lại mật khẩu có bước xử lý riêng.

<details>
<summary>Mở mã PlantUML của SD-09</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách đặt phòng" as A
boundary "Giao diện" as U
boundary "Auth\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
participant "Firebase\nAuth" as F
A -> U : Nhập số
U -> F : sendPhoneOtp
F --> A : SMS
A -> U : Nhập mã
U -> F : verifyPhoneOtp
alt Mã sai
F --> U : Lỗi xác minh
U --> A : Báo lỗi
else Mã đúng
F --> U : ID token
U -> C : POST /api/auth/\nverify-phone-firebase
C -> H ++ : VerifyPhoneFirebaseCommand
H -> F : VerifyIdTokenAsync
F --> H : Kết quả và số nếu hợp lệ
alt Token sai hoặc dịch vụ gián đoạn
H --> C : Lỗi xác thực hoặc dịch vụ
C --> U : 400 hoặc 503
else Token hợp lệ
H -> D : Tra phiên và các dạng số
D --> H : Tài khoản phù hợp
alt Liên kết số đã thuộc người khác
H --> C : ERR_PHONE_ALREADY_EXISTS
C --> U : 409
else Tài khoản bị khóa hoặc không xác định duy nhất
H --> C : Từ chối đăng nhập
C --> U : Lỗi xác thực
else Xác định được tài khoản hoặc số mới
H -> D : Tạo nếu cần, lưu số\nvà thời điểm xác minh
D --> H : Đã lưu
H -> H : Xác định quyền và cấp phiên
H --> C : LoginResponse
C --> U : 200
end
end
deactivate H
U --> A : Kết quả xác minh
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-10

**Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ**

Nhân sự thông thường phải xác minh email hoặc điện thoại. Bộ xử lý có ngoại lệ cho tài khoản dữ liệu mẫu.

<details>
<summary>Mở mã PlantUML của AD-10</summary>

```plantuml
@startuml
|Người dùng|
start
:Nhập email, tên đăng nhập hoặc số\nđiện thoại và mật khẩu;
:Chọn chế độ ghi nhớ rồi gửi;
|LuxeStay|
:Tìm tài khoản theo định danh;
if (Xác định được một tài khoản hoạt\nđộng, không bị khóa?) then (Có)
:Kiểm tra mật khẩu;
else (Không)
:Từ chối đăng nhập;
stop
endif
if (Mật khẩu đúng?) then (Có)
:Kiểm tra điều kiện xác minh đối\nvới nhân sự;
else (Không)
:Tăng số lần sai;
if (Đã sai từ 5 lần?) then (Có)
:Khóa trong 15 phút;
endif
:Báo lỗi đăng nhập;
stop
endif
if (Đủ điều kiện cấp phiên?) then (Có)
:Xác định phạm vi làm việc và đặt\nlại bộ đếm sai;
else (Không)
:Yêu cầu xác minh liên hệ;
stop
endif
if (Ghi nhớ đăng nhập?) then (Có)
:Cấp mã làm mới hạn 30 ngày và lưu\nphiên vào localStorage;
else (Không)
:Cấp mã làm mới hạn 1 ngày và lưu\nphiên vào sessionStorage;
endif
:Mở trang theo quyền;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-10

**Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ**

Nhân sự thông thường phải xác minh email hoặc điện thoại. Bộ xử lý có ngoại lệ cho tài khoản dữ liệu mẫu.

<details>
<summary>Mở mã PlantUML của SD-10</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Người dùng" as U
boundary "Đăng nhập" as V
control "API xác thực" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Nhập định danh, mật khẩu\nvà lựa chọn ghi nhớ
V -> A : POST /api/auth/login
A -> H : LoginCommand
activate H
H -> D : Tìm theo định danh
D --> H : Tài khoản khớp
alt Không xác định duy nhất, vô hiệu hóa hoặc đang khóa
H --> A : Từ chối
A --> V : Lỗi đăng nhập
else Sai mật khẩu
H -> D : Tăng bộ đếm, khóa 15 phút\nnếu đạt 5 lần
H --> A : Sai thông tin
A --> V : Lỗi đăng nhập
else Nhân sự chưa đủ điều kiện xác minh
H --> A : Cần xác minh
A --> V : Yêu cầu xác minh
else Hợp lệ
H -> D : Đọc phân công, lưu phiên\nvà đặt lại bộ đếm
D --> H : Đã lưu
H --> A : LoginResponse
A --> V : Mã truy cập và mã làm mới
V -> V : Chọn nơi lưu\ntheo rememberMe
V --> U : Trang được phép truy cập
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-11

**Đăng nhập bằng tài khoản Google**

Đăng nhập Google ghi nhận xác minh email. Xác minh số điện thoại là nghiệp vụ riêng.

<details>
<summary>Mở mã PlantUML của AD-11</summary>

```plantuml
@startuml
|Khách đặt phòng|
start
:Chọn đăng nhập Google và chọn tài\nkhoản;
|LuxeStay|
:Xác minh mã định danh Google;
if (Mã hợp lệ, có email và mã chủ thể?) then (Có)
:Tra liên kết Google;
else (Không)
:Báo xác thực thất bại;
stop
endif
if (Đã có liên kết?) then (Có)
:Lấy tài khoản đã liên kết;
else (Không)
:Tìm theo email;
if (Chưa có tài khoản?) then (Có)
:Tạo tài khoản khách;
endif
endif
if (Tài khoản đang hoạt động?) then (Có)
:Ghi nhận xác minh email và cập\nnhật liên kết;
else (Không)
:Từ chối cấp phiên;
stop
endif
:Cấp phiên và chuyển trang;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-11

**Đăng nhập bằng tài khoản Google**

Đăng nhập Google ghi nhận xác minh email. Xác minh số điện thoại là nghiệp vụ riêng.

<details>
<summary>Mở mã PlantUML của SD-11</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách đặt phòng" as U
boundary "Đăng nhập" as V
control "API xác thực" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "Google" as E
U -> V : Chọn đăng nhập Google
V -> E : Yêu cầu chọn tài khoản
E --> V : ID token
V -> A : POST /api/auth/\ngoogle-login
A -> H : GoogleLoginCommand
activate H
H -> H : VerifyGoogleTokenAsync
alt Mã sai hoặc thiếu email, mã chủ thể
H --> A : Xác thực thất bại
A --> V : Từ chối
else Mã hợp lệ
H -> D : Tìm liên kết theo chủ thể
D --> H : Kết quả tra cứu
opt Chưa có liên kết
H -> D : Tìm theo email, tạo khách\nnếu chưa tồn tại
D --> H : Tài khoản
end
alt Tài khoản bị vô hiệu hóa
H --> A : Từ chối cấp phiên
A --> V : Báo tài khoản bị khóa
else Đang hoạt động
H -> D : Lưu liên kết và phiên
D --> H : Đã lưu
H --> A : LoginResponse
A --> V : Phiên đăng nhập
V --> U : Mở trang đích
end
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-15

**Đặt lại mật khẩu qua liên kết email**

Bộ xử lý kiểm tra trạng thái hoạt động của tài khoản. Thông báo chung không xác nhận thư đã đến hộp thư.

<details>
<summary>Mở mã PlantUML của AD-15</summary>

```plantuml
@startuml
|Người dùng|
start
:Gửi địa chỉ email đăng ký;
|LuxeStay|
:Tra tài khoản theo email;
if (Tài khoản hoạt động?) then (Có)
:Tạo liên kết gắn với mật khẩu\nhiện tại và yêu cầu gửi email;
else (Không)
:Trả thông báo chung;
stop
endif
:Trả thông báo chung;
|Người dùng|
:Mở liên kết, nhập và xác nhận mật\nkhẩu mới;
|LuxeStay|
if (Mã còn hạn và tài khoản hoạt động?) then (Có)
:So khớp email và dấu vân tay của\nmật khẩu;
else (Không)
:Báo liên kết không hợp lệ;
stop
endif
if (Thông tin khớp?) then (Có)
:Lưu mật khẩu mới, ghi nhận xác\nminh email và thu hồi mã làm mới;
else (Không)
:Báo liên kết đã dùng hoặc mất\nhiệu lực;
stop
endif
:Thông báo đặt lại thành công;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-15

**Đặt lại mật khẩu qua liên kết email**

Bộ xử lý kiểm tra trạng thái hoạt động của tài khoản. Thông báo chung không xác nhận thư đã đến hộp thư.

<details>
<summary>Mở mã PlantUML của SD-15</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Người dùng" as U
boundary "Khôi phục" as V
control "API xác thực" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "Dịch vụ email" as E
U -> V : Gửi email
V -> A : POST /api/auth/\nforgot-password
A -> H : ForgotPasswordCommand
activate H
H -> D : Tra email
D --> H : Kết quả
opt Tài khoản hoạt động
H -> E : SendPasswordResetEmailAsync
E --> H : Kết quả gửi
end
H --> A : Thông báo chung
deactivate H
A --> V : Thông báo chung
opt Người dùng nhận được liên kết
U -> V : Mở liên kết, nhập mật khẩu mới
V -> A : POST /api/auth/\nreset-password
A -> H : ResetPasswordCommand
activate H
H -> H : Kiểm tra mã
opt Mã còn hiệu lực
H -> D : Tra tài khoản
D --> H : Email, trạng thái và bản băm
end
alt Mã sai, tài khoản bị vô hiệu hóa hoặc liên kết đã dùng
H --> A : BadRequestException
A --> V : Báo liên kết mất hiệu lực
else Khớp email và dấu vân tay mật khẩu
H -> D : Đổi mật khẩu, thu hồi\nmã làm mới còn hiệu lực
D --> H : Đã lưu
H --> A : Thành công
A --> V : Có thể đăng nhập lại
V --> U : Thông báo kết quả
end
deactivate H
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-16

**Khôi phục mật khẩu qua tin nhắn**

Máy chủ lấy số điện thoại từ mã định danh Firebase đã xác thực.

<details>
<summary>Mở mã PlantUML của AD-16</summary>

```plantuml
@startuml
|Người dùng|
start
:Nhập số điện thoại và yêu cầu mã\nSMS;
:Nhập mã đã nhận;
|LuxeStay|
:Xác minh mã qua Firebase;
if (Xác minh thành công?) then (Có)
:Nhận mã định danh Firebase;
else (Không)
:Báo lỗi xác minh;
stop
endif
|Người dùng|
:Nhập và xác nhận mật khẩu mới;
|LuxeStay|
:Kiểm tra mã định danh tại máy chủ;
if (Mã hợp lệ và có số điện thoại?) then (Có)
:Tra tài khoản hoạt động theo các\ndạng số tương đương;
else (Không)
:Báo lỗi dịch vụ hoặc yêu cầu xác\nminh lại;
stop
endif
if (Có đúng một tài khoản khớp?) then (Có)
:Chọn tài khoản đó;
else (Không)
if (Có đúng một tài khoản khớp đã xác\nminh số?) then (Có)
:Chọn tài khoản đã xác minh;
else (Không)
:Từ chối đặt lại mật khẩu;
stop
endif
endif
:Cập nhật mật khẩu và xác minh số,\nbỏ khóa tạm và thu hồi mã làm mới;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-16

**Khôi phục mật khẩu qua tin nhắn**

Máy chủ lấy số điện thoại từ mã định danh Firebase đã xác thực.

<details>
<summary>Mở mã PlantUML của SD-16</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Người dùng" as U
boundary "Khôi phục" as V
control "API xác thực" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "Firebase" as E
U -> V : Yêu cầu SMS và nhập mã
V -> E : Xác minh số qua SMS
E --> V : Mã định danh khi thành công
U -> V : Nhập mật khẩu mới
V -> A : POST /api/auth/\nreset-password-phone
A -> H : ResetPasswordByPhoneCommand
activate H
H -> H : VerifyIdTokenAsync
alt Dịch vụ xác minh không khả dụng
H --> A : ServiceUnavailableException
A --> V : Báo gián đoạn
else Mã sai hoặc thiếu số
H --> A : BadRequestException
A --> V : Yêu cầu xác minh lại
else Mã hợp lệ
H -> D : Tra số tương đương\ntrên tài khoản hoạt động
D --> H : Danh sách khớp
alt Không có hoặc không thể phân biệt
H --> A : Từ chối đặt lại
A --> V : Lỗi tài khoản
else Xác định được một tài khoản
H -> D : Đổi mật khẩu, bỏ khóa tạm\nvà thu hồi mã làm mới
D --> H : Đã lưu
H --> A : Thành công
A --> V : Đã cập nhật
V --> U : Có thể đăng nhập lại
end
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-12

**Thêm chi nhánh trong chuỗi**

US-1.3 nêu giờ nhận phòng là 12 giờ. Mã nguồn mặc định là 14 giờ.

<details>
<summary>Mở mã PlantUML của AD-12</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Nhập tên, mã, đường dẫn, vị trí\nvà giờ lưu trú;
:Gửi yêu cầu tạo chi nhánh;
|LuxeStay|
:Xác định doanh nghiệp và quyền\ntạo;
if (Được phép và còn hạn mức?) then (Có)
:Kiểm tra mã trong chuỗi và đường\ndẫn công khai;
else (Không)
:Báo thiếu quyền hoặc hết hạn mức;
stop
endif
if (Mã hoặc đường dẫn bị trùng?) then (Có)
:Yêu cầu đổi giá trị bị trùng;
stop
else (Không)
:Áp dụng giờ mặc định cho từng\ntrường bỏ trống;
endif
:Khởi tạo hạng phòng, phòng và giá;
:Lưu và trả thông tin chi nhánh;
|Chủ cơ sở|
:Kiểm tra chi nhánh vừa tạo;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-12

**Thêm chi nhánh trong chuỗi**

US-1.3 nêu giờ nhận phòng là 12 giờ. Mã nguồn mặc định là 14 giờ.

<details>
<summary>Mở mã PlantUML của SD-12</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as U
boundary "Chi nhánh" as V
control "API chi nhánh" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Nhập thông tin chi nhánh
V -> A : POST /api/properties
A -> H : CreatePropertyCommand
activate H
H -> H : EnsureCanCreatePropertyAsync
alt Hết hạn mức
H --> A : Từ chối tạo
A --> V : Báo giới hạn gói
else Còn hạn mức
H -> D : Kiểm tra mã trong chuỗi\nvà đường dẫn
D --> H : Kết quả kiểm tra
alt Trùng mã hoặc đường dẫn
H --> A : ConflictException
A --> V : Báo trường bị trùng
else Hợp lệ
H -> H : Bổ sung giờ mặc định\nvà tạo dữ liệu ban đầu
H -> D : Lưu chi nhánh, hạng,\nphòng và giá
D --> H : Đã lưu
H --> A : TenantPropertySummaryDto
A --> V : Chi nhánh mới
V --> U : Hiển thị kết quả
end
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-13

**Quy định giờ lưu trú và thời gian dọn phòng**

Các trường thời gian bỏ qua khi cập nhật được giữ nguyên.

<details>
<summary>Mở mã PlantUML của AD-13</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Mở chính sách của chi nhánh;
|LuxeStay|
:Trả giờ nhận, trả phòng và thời\ngian đệm;
|Chủ cơ sở|
:Điều chỉnh các mốc giờ và số phút\ndọn phòng;
|LuxeStay|
if (Thời gian đệm mới dưới 30 phút?) then (Có)
:Báo lỗi thời gian đệm;
stop
else (Không)
:Đối chiếu chi nhánh với phạm vi\nphiên;
endif
if (Phạm vi khớp và phân công còn\nhiệu lực?) then (Có)
:Lưu những trường đã cung cấp;
else (Không)
:Từ chối cập nhật;
stop
endif
:Trả chính sách mới;
|Chủ cơ sở|
:Mở lại và đối chiếu;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-13

**Quy định giờ lưu trú và thời gian dọn phòng**

Các trường thời gian bỏ qua khi cập nhật được giữ nguyên.

<details>
<summary>Mở mã PlantUML của SD-13</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as U
boundary "Chính sách" as V
control "API chi nhánh" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn chi nhánh
V -> A : GET /api/properties/\n{id}/policies
A -> H : GetPropertyPoliciesQuery
H -> D : Đọc chính sách
D --> H : Dữ liệu hiện hành
H --> A : PropertyPoliciesDto
A --> V : Chính sách
U -> V : Sửa giờ và thời gian đệm
V -> A : PUT /api/properties/\n{id}/policies
A -> H : UpdatePropertyPoliciesCommand
activate H
alt Thời gian đệm dưới 30 phút
H --> A : Lỗi kiểm tra dữ liệu
A --> V : Báo thời gian đệm sai
else Phạm vi không khớp
H --> A : ERR_CONTEXT_MISMATCH
A --> V : Từ chối cập nhật
else Phạm vi và phân công hợp lệ
H -> D : Cập nhật trường được gửi
D --> H : Đã lưu
H --> A : PropertyPoliciesDto
A --> V : Chính sách mới
V --> U : Hiển thị để đối chiếu
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-14

**Cấu hình tài khoản nhận tiền của chi nhánh**

Việc lưu mẫu in chưa chứng minh giao dịch VietQR thành công. Sơ đồ chỉ mô tả xử lý cấu hình.

<details>
<summary>Mở mã PlantUML của AD-14</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Mở cấu hình mẫu in của chi nhánh;
:Nhập ngân hàng, số tài khoản và\ntên người nhận;
:Chọn giữ, thay hoặc xóa khóa\nSePay rồi gửi;
|LuxeStay|
if (Có quyền sửa và đúng phạm vi?) then (Có)
:Tìm hoặc tạo cấu hình mẫu in;
else (Không)
:Từ chối ghi cấu hình;
stop
endif
:Cắt khoảng trắng và viết hoa tên\nchủ tài khoản;
if (Khóa là null hoặc chuỗi che?) then (Có)
:Giữ khóa cũ;
else (Không)
if (Chỉ có khoảng trắng hoặc rỗng?) then (Có)
:Xóa khóa đã lưu;
else (Không)
:Đặt khóa mới;
endif
endif
:Lưu cấu hình và trả kết quả;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-14

**Cấu hình tài khoản nhận tiền của chi nhánh**

Việc lưu mẫu in chưa chứng minh giao dịch VietQR thành công. Sơ đồ chỉ mô tả xử lý cấu hình.

<details>
<summary>Mở mã PlantUML của SD-14</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as U
boundary "Mẫu in" as V
control "API mẫu in" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Sửa thông tin thụ hưởng\nvà chọn cách xử lý khóa
V -> A : PUT /api/print/\ntemplate-config
A -> H : SavePrintTemplateConfigCommand
activate H
alt Ngoài phạm vi được cấp
H --> A : ForbiddenException
A --> V : Từ chối cập nhật
else Đúng phạm vi
H -> D : Tìm theo doanh nghiệp\nvà chi nhánh
D --> H : Cấu hình hoặc rỗng
H -> H : Chuẩn hóa tên chủ tài khoản
alt Null hoặc chuỗi che
H -> H : Giữ khóa
else Chuỗi trắng hoặc rỗng
H -> H : Xóa khóa
else Có giá trị mới
H -> H : Thay khóa
end
H -> D : Lưu cấu hình
D --> H : Đã lưu
H --> A : Cấu hình mẫu in
A --> V : Kết quả cập nhật
V --> U : Hiển thị thông tin thụ hưởng
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-17

**Thiết lập vai trò tùy chỉnh**

Các thao tác tạo, sửa và xóa sử dụng quyền ROLES tương ứng. Mã vai trò mới phải khác mã hệ thống và mã trong doanh nghiệp.

<details>
<summary>Mở mã PlantUML của AD-17</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Chọn tạo, sửa hoặc xóa vai trò;
|LuxeStay|
if (Sửa hoặc xóa vai trò hệ thống?) then (Có)
:Từ chối thay đổi;
stop
else (Không)
:Kiểm tra quyền theo thao tác;
endif
if (Được phép?) then (Có)
if (Yêu cầu xóa?) then (Có)
if (Vai trò đang được gán?) then (Có)
:Yêu cầu phân công lại nhân sự;
stop
else (Không)
:Xóa vai trò tùy chỉnh;
stop
endif
else (Không)
|Chủ cơ sở|
:Nhập thông tin và chọn quyền theo\nchức năng;
|LuxeStay|
if (Tạo mới với mã trùng?) then (Có)
:Báo trùng mã;
stop
else (Không)
:Tính tổ hợp quyền cho từng chức\nnăng và lưu vai trò;
endif
endif
else (Không)
:Từ chối thao tác;
stop
endif
|Chủ cơ sở|
:Mở lại ma trận để đối chiếu;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-17

**Thiết lập vai trò tùy chỉnh**

Các thao tác tạo, sửa và xóa sử dụng quyền ROLES tương ứng. Mã vai trò mới phải khác mã hệ thống và mã trong doanh nghiệp.

<details>
<summary>Mở mã PlantUML của SD-17</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as U
boundary "Ma trận quyền" as V
control "API nhân sự" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn thao tác và vai trò
alt Tạo
V -> A : POST /api/staff/roles
A -> H : CreateRoleCommand
else Sửa
V -> A : PUT /api/staff/roles/{id}
A -> H : UpdateRoleCommand
else Xóa
V -> A : DELETE /api/staff/roles/{id}
A -> H : DeleteRoleCommand
end
activate H
H -> D : Tra mã hoặc vai trò và\nphân công liên quan
D --> H : Dữ liệu kiểm tra
alt Trùng mã khi tạo hoặc sửa, xóa vai trò hệ thống
H --> A : Từ chối thay đổi
A --> V : Báo lỗi vai trò
else Xóa vai trò đang sử dụng
H --> A : ERR_ROLE_IN_USE
A --> V : Yêu cầu phân công lại
else Thao tác hợp lệ
opt Tạo hoặc sửa
H -> H : ToActionMask theo chức năng
end
H -> D : Lưu thay đổi
D --> H : Đã lưu
H --> A : Kết quả thao tác
A --> V : Thành công
V --> U : Cập nhật danh sách
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-18

**Phân công nhân viên theo phạm vi làm việc**

Hạn mức được kiểm tra khi thêm tài khoản mới hoặc tiếp nhận người chưa có phân công hoạt động trong doanh nghiệp. Kiểm tra truy cập diễn ra ở yêu cầu sau.

<details>
<summary>Mở mã PlantUML của AD-18</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Nhập email, chọn vai trò và phạm\nvi chi nhánh hoặc toàn chuỗi;
|LuxeStay|
:Tra tài khoản theo email;
if (Là khách và chưa xác nhận chuyển\nđổi?) then (Có)
:Yêu cầu xác nhận;
|Chủ cơ sở|
if (Đồng ý chuyển thành nhân sự?) then (Có)
:Gửi lại yêu cầu có xác nhận;
else (Không)
:Hủy phân công;
stop
endif
endif
|LuxeStay|
if (Cần tiếp nhận nhân sự mới và đã\nhết hạn mức?) then (Có)
:Báo giới hạn thuê bao;
stop
else (Không)
:Kiểm tra phân công cùng phạm vi,\nvai trò và chi nhánh;
endif
if (Trùng phân công, vai trò bị cấm\nhoặc chi nhánh không hợp lệ?) then (Có)
:Từ chối phân công;
stop
else (Không)
:Lưu nhân sự và kích hoạt phân\ncông;
endif
|Chủ cơ sở|
:Đối chiếu vai trò và phạm vi;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-18

**Phân công nhân viên theo phạm vi làm việc**

Hạn mức được kiểm tra khi thêm tài khoản mới hoặc tiếp nhận người chưa có phân công hoạt động trong doanh nghiệp. Kiểm tra truy cập diễn ra ở yêu cầu sau.

<details>
<summary>Mở mã PlantUML của SD-18</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as U
boundary "Nhân sự" as V
control "API nhân sự" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Nhập email, vai trò và phạm vi
V -> A : POST /api/staff
A -> H : CreateStaffMemberCommand
activate H
H -> D : Tìm tài khoản theo email
D --> H : Tài khoản hoặc rỗng
alt Khách chưa xác nhận chuyển đổi
H --> A : ConflictException
A --> V : Yêu cầu xác nhận
V --> U : Đề nghị xác nhận trước khi gửi lại
else Đã xác nhận hoặc không cần chuyển đổi
H -> H : Kiểm tra hạn mức nếu cần
alt Vượt hạn mức
H --> A : Từ chối tiếp nhận
A --> V : Báo giới hạn gói
else Trong hạn mức
H -> D : Kiểm tra phân công,\nvai trò và chi nhánh
D --> H : Kết quả
alt Trùng phạm vi, SUPER_ADMIN hoặc chi nhánh sai
H --> A : Từ chối phân công
A --> V : Báo lỗi
else Hợp lệ
H -> D : Lưu phân công hoạt động
D --> H : Đã lưu
H --> A : StaffMemberDto
A --> V : Thông tin nhân viên
V --> U : Hiển thị phạm vi
end
end
end
deactivate H
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-19

**Mở chức năng theo quyền được giao**

Dùng trang nhân sự làm ví dụ. Kiểm tra quyền trên tuyến và API chưa xác nhận trạng thái hiển thị của từng nút.

<details>
<summary>Mở mã PlantUML của AD-19</summary>

```plantuml
@startuml
|Nhân viên|
start
:Mở đường dẫn nhân sự;
|LuxeStay|
:Đối chiếu quyền đọc STAFF trong\nphiên;
if (Có quyền đọc?) then (Có)
:Gửi yêu cầu lấy danh sách;
else (Không)
:Chuyển tới trang từ chối truy cập;
stop
endif
:Kiểm tra quyền đọc theo vai trò\ntại máy chủ;
if (Được phép đọc?) then (Có)
:Hiển thị danh sách nhân sự;
else (Không)
:Trả HTTP 403;
stop
endif
|Nhân viên|
:Gửi yêu cầu tạo nhân viên;
|LuxeStay|
if (Vai trò có quyền tạo STAFF?) then (Có)
:Chuyển yêu cầu cho bộ xử lý tạo\nnhân viên;
else (Không)
:Trả HTTP 403, giữ nguyên danh\nsách;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-19

**Mở chức năng theo quyền được giao**

Dùng trang nhân sự làm ví dụ. Kiểm tra quyền trên tuyến và API chưa xác nhận trạng thái hiển thị của từng nút.

<details>
<summary>Mở mã PlantUML của SD-19</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên" as U
boundary "Trang nhân sự" as V
control "API nhân sự" as A
control "Phân quyền" as H
database "PostgreSQL" as D
U -> V : Mở /staff
V -> V : permissionGuard\nkiểm tra STAFF, 1
alt Thiếu quyền đọc trong phiên
V --> U : Chuyển /forbidden
else Có quyền đọc trong phiên
V -> A : GET /api/staff
A -> H : Kiểm tra STAFF, 1
activate H
H -> D : Tra RolePermissions
D --> H : Quyền của vai trò
H --> A : Kết quả phân quyền
deactivate H
alt Máy chủ từ chối đọc
A --> V : HTTP 403
else Cho phép đọc
A -> A : GetStaffMembersQuery
A --> V : Danh sách nhân sự
V --> U : Hiển thị danh sách
opt Gửi yêu cầu tạo
U -> V : Nhập nhân viên
V -> A : POST /api/staff
A -> H : Kiểm tra STAFF, 2
H -> D : Tra quyền tạo
D --> H : Kết quả
H --> A : Quyết định
alt Thiếu quyền tạo
A --> V : HTTP 403
else Có quyền tạo
A -> A : CreateStaffMemberCommand
A --> V : Kết quả nghiệp vụ
end
end
end
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-20

**Tạo hạng phòng**

Chỉ tự chọn khi doanh nghiệp có đúng một chi nhánh và chi nhánh này hoạt động.

<details>
<summary>Mở mã PlantUML của AD-20</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Nhập mã, tên, giá cơ bản và\nsức chứa;
|LuxeStay|
:Xác định chi nhánh, kiểm tra\nquyền tạo;
if (Chưa xác định được chi nhánh?) then (Có)
:Yêu cầu chọn chi nhánh;
stop
else (Không)
endif
:Bỏ khoảng trắng hai đầu, đổi\nmã thành chữ hoa;
if (Mã đã tồn tại?) then (Có)
:Yêu cầu đổi mã;
stop
else (Không)
endif
:Lưu hạng phòng mới;
|Quản lý chi nhánh|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-20

**Tạo hạng phòng**

Chỉ tự chọn khi doanh nghiệp có đúng một chi nhánh và chi nhánh này hoạt động.

<details>
<summary>Mở mã PlantUML của SD-20</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Hạng phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Nhập mã, tên, giá cơ bản và\nsức chứa
F -> A : POST /api/room-types
activate A
A -> H : CreateRoomTypeCommand
activate H
H -> H : Xác định chi nhánh, kiểm tra\nquyền tạo
break Chưa xác định được chi nhánh
H --> A : ERR_PROPERTY_REQUIRED
A --> F : Yêu cầu chọn chi nhánh
F --> U : Yêu cầu chọn chi nhánh
end
H -> H : Bỏ khoảng trắng hai đầu, đổi\nmã thành chữ hoa
H -> D : Tìm mã trong chi nhánh
D --> H : Danh sách mã khớp
break Mã đã tồn tại
H --> A : ERR_CONFLICT
A --> F : Yêu cầu đổi mã
F --> U : Yêu cầu đổi mã
end
H -> D : Lưu hạng phòng mới
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 201 · Hạng phòng mới
deactivate A
F --> U : Hạng phòng mới
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-21

**Xóa hạng phòng không còn sử dụng**

Phép kiểm tra phòng trực thuộc không lọc theo IsActive.

<details>
<summary>Mở mã PlantUML của AD-21</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Tìm theo mã hoặc tên và xác\nnhận xóa;
|LuxeStay|
:Đối chiếu hạng phòng và quyền\ntại chi nhánh;
if (Hạng phòng không tồn tại?) then (Có)
:Báo không tìm thấy hạng phòng;
stop
else (Không)
endif
:Kiểm tra cả phòng đã ngừng\nhoạt động;
if (Còn phòng trực thuộc?) then (Có)
:Giữ hạng phòng và báo còn liên\nkết;
stop
else (Không)
endif
:Xóa hạng phòng khỏi danh mục;
|Quản lý chi nhánh|
:Tải lại danh mục;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-21

**Xóa hạng phòng không còn sử dụng**

Phép kiểm tra phòng trực thuộc không lọc theo IsActive.

<details>
<summary>Mở mã PlantUML của SD-21</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Hạng phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Tìm theo mã hoặc tên và xác\nnhận xóa
F -> A : DELETE /api/room-types\n/{id}
activate A
A -> H : DeleteRoomTypeCommand
activate H
H -> H : Đối chiếu hạng phòng và quyền\ntại chi nhánh
break Hạng phòng không tồn tại
H --> A : 404
A --> F : Báo không tìm thấy hạng phòng
F --> U : Báo không tìm thấy hạng phòng
end
H -> D : Tìm phòng thuộc hạng
D --> H : Có hoặc không có tham chiếu
break Còn phòng trực thuộc
H --> A : ERR_ROOMTYPE_IN_USE
A --> F : Giữ hạng phòng và báo còn liên\nkết
F --> U : Giữ hạng phòng và báo còn liên\nkết
end
H -> D : Xóa hạng phòng khỏi danh mục
D --> H : Đã lưu
H --> A : Hoàn tất
deactivate H
A --> F : 204 · Tải lại danh mục
deactivate A
F --> U : Tải lại danh mục
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-22

**Áp dụng giá theo khoảng ngày**

Ngày kết thúc không tính vào kỳ giá. Hai khoảng chỉ tiếp giáp nhau không giao nhau.

<details>
<summary>Mở mã PlantUML của AD-22</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Chọn hạng, ngày hiệu lực và\nnhập giá giờ, giá đêm;
|LuxeStay|
:Kiểm tra ngày theo giờ Việt\nNam và đơn giá;
if (Ngày đầu đã qua hoặc ngày cuối\nkhông sau ngày đầu?) then (Có)
:Từ chối khoảng ngày;
stop
else (Không)
endif
:Mở giao dịch và khóa hạng\nphòng;
while (Còn khoảng giá giao nhau?) is (Có)
if (Giá mới phủ toàn bộ?) then (Có)
:Ngừng áp dụng giá cũ;
else (Không)
if (Giá mới nằm trọn bên trong?) then (Có)
:Tách thành hai phần giữ giá cũ;
else (Không)
:Rút ngắn đầu hoặc cuối kỳ cũ;
endif
endif
endwhile (Không)
:Ghi giá mới và nhật ký, hoàn\ntất giao dịch;
|Quản lý chi nhánh|
:Kiểm tra lịch sử thay đổi;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-22

**Áp dụng giá theo khoảng ngày**

Ngày kết thúc không tính vào kỳ giá. Hai khoảng chỉ tiếp giáp nhau không giao nhau.

<details>
<summary>Mở mã PlantUML của SD-22</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Bảng giá" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Chọn hạng, ngày hiệu lực và\nnhập giá giờ, giá đêm
F -> A : POST /api/room-types\n/{id}/rates
activate A
A -> H : CreateRoomTypeRateCommand
activate H
H -> H : Kiểm tra ngày theo giờ Việt\nNam và đơn giá
break Ngày đầu đã qua hoặc ngày cuối không sau ngày đầu
H --> A : Ngày không hợp lệ
A --> F : Từ chối khoảng ngày
F --> U : Từ chối khoảng ngày
end
H -> D : LockRoomTypeRowAsync()
H -> D : Đọc các giá đang áp dụng
D --> H : Các khoảng giá hiện có
loop Với mỗi khoảng giao nhau
alt Bị phủ hết
H -> H : Ngừng áp dụng
else Còn cả hai phía
H -> H : Tách đôi
else Còn một phía
H -> H : Rút ngắn
end
end
H -> D : Ghi giá mới và nhật ký, hoàn\ntất giao dịch
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 201 · Giá mới
deactivate A
F --> U : Giá mới
U -> F : Mở lịch sử giá
F -> A : GET /api/room-types\n/{id}/rates/history
A --> F : 200 · Nhật ký giá
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-23

**Khai báo phòng tại một tầng**

Trạng thái vệ sinh ban đầu không xác định khả năng đáp ứng một khoảng đặt phòng.

<details>
<summary>Mở mã PlantUML của AD-23</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Chọn hạng và nhập số phòng,\ntầng, ghi chú;
|LuxeStay|
:Đối chiếu hạng phòng với chi\nnhánh và quyền tạo;
if (Hạng sai chi nhánh hoặc vượt\nhạn mức?) then (Có)
:Báo lỗi chi nhánh hoặc hạn mức;
stop
else (Không)
endif
:Loại khoảng trắng hai đầu số\nphòng;
if (Số phòng đã được dùng?) then (Có)
:Đề nghị đổi số phòng;
stop
else (Không)
endif
:Lưu phòng hoạt động ở trạng\nthái Clean;
|Quản lý chi nhánh|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-23

**Khai báo phòng tại một tầng**

Trạng thái vệ sinh ban đầu không xác định khả năng đáp ứng một khoảng đặt phòng.

<details>
<summary>Mở mã PlantUML của SD-23</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Sơ đồ phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Chọn hạng và nhập số phòng,\ntầng, ghi chú
F -> A : POST /api/rooms
activate A
A -> H : CreateRoomCommand
activate H
H -> H : Đối chiếu hạng phòng với chi\nnhánh và quyền tạo
break Hạng sai chi nhánh hoặc vượt hạn mức
H --> A : Từ chối tạo phòng
A --> F : Báo lỗi chi nhánh hoặc hạn mức
F --> U : Báo lỗi chi nhánh hoặc hạn mức
end
H -> H : Loại khoảng trắng hai đầu số\nphòng
H -> D : Tìm số phòng trong chi nhánh
D --> H : Kết quả tra cứu trên mọi tầng
break Số phòng đã được dùng
H --> A : ERR_CONFLICT
A --> F : Đề nghị đổi số phòng
F --> U : Đề nghị đổi số phòng
end
H -> D : Lưu phòng hoạt động ở trạng\nthái Clean
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 201 · Phòng mới
deactivate A
F --> U : Phòng mới
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-24

**Ngừng sử dụng hoặc xóa phòng**

Cả xóa bản ghi và ngừng hoạt động đều trả HTTP 204. Cần kiểm tra dữ liệu sau thao tác.

<details>
<summary>Mở mã PlantUML của AD-24</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Chọn phòng và xác nhận xóa;
|LuxeStay|
:Kiểm tra phòng và quyền xóa\ntại chi nhánh;
:Xét đơn Confirmed, CheckedIn\nhoặc PendingPayment;
if (Có đơn thuộc ba trạng thái\nnày?) then (Có)
:Từ chối và giữ nguyên phòng;
stop
else (Không)
endif
if (Còn lịch sử đặt phòng?) then (Có)
:Đặt IsActive thành false;
else (Không)
:Xóa bản ghi phòng;
endif
|Quản lý chi nhánh|
:Làm mới sơ đồ;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-24

**Ngừng sử dụng hoặc xóa phòng**

Cả xóa bản ghi và ngừng hoạt động đều trả HTTP 204. Cần kiểm tra dữ liệu sau thao tác.

<details>
<summary>Mở mã PlantUML của SD-24</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Sơ đồ phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Chọn phòng và xác nhận xóa
F -> A : DELETE /api/rooms\n/{id}
activate A
A -> H : DeleteRoomCommand
activate H
H -> H : Kiểm tra phòng và quyền xóa\ntại chi nhánh
H -> D : Tra cứu đơn theo phòng và\ntrạng thái
D --> H : Kết quả kiểm tra đơn
break Có đơn thuộc ba trạng thái này
H --> A : ERR_ROOM_HAS_ACTIVE_BOOKINGS
A --> F : Từ chối và giữ nguyên phòng
F --> U : Từ chối và giữ nguyên phòng
end
H -> D : Tìm mọi đơn từng gắn với phòng
D --> H : Có hoặc không có lịch sử
alt Có lịch sử
H -> D : IsActive = false
else Chưa có đơn
H -> D : Xóa phòng
end
D --> H : Đã lưu
H --> A : Hoàn tất
deactivate H
A --> F : 204 · Làm mới sơ đồ
deactivate A
F --> U : Làm mới sơ đồ
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-54

**Xem đề xuất giá theo công suất từng hạng phòng**

Thuật toán dùng ngưỡng công suất, chưa dự báo mùa vụ. Phép đếm gồm PendingPayment chưa kiểm tra hạn giữ. Giá cơ sở không dương được thay bằng 600.000 đồng.

<details>
<summary>Mở mã PlantUML của AD-54</summary>

```plantuml
@startuml
|Quản lý|
start
:Chọn chi nhánh, ngày và yêu cầu đề xuất;
|LuxeStay|
if (Có quyền đọc AI và đúng phạm vi?) then (Có)
:Đọc danh sách hạng phòng;
else (Không)
:Từ chối truy vấn;
stop
endif
while (Còn hạng chưa tính?) is (Có)
:Đếm phòng hoạt động và đơn trùng ngày\nđã xác nhận, đang ở hoặc chờ thanh toán;
:Tính công suất, làm tròn một chữ số thập phân;
:Dùng 0% nếu không có phòng;
if (Công suất từ 80%?) then (Có)
:Đề xuất tăng 15%;
elseif (Tối đa 30% và có ít nhất hai phòng?) then (Có)
:Đề xuất giảm 10%;
else (Không)
:Giữ giá cơ sở;
endif
:Tổng hợp giá và lý do;
endwhile (Không)
|Quản lý|
:Xem gợi ý từng hạng phòng;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-54

**Xem đề xuất giá theo công suất từng hạng phòng**

Thuật toán dùng ngưỡng công suất, chưa dự báo mùa vụ. Phép đếm gồm PendingPayment chưa kiểm tra hạn giữ. Giá cơ sở không dương được thay bằng 600.000 đồng.

<details>
<summary>Mở mã PlantUML của SD-54</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as K
boundary "Bảng giá" as U
control "AiController" as A
control "Xem đề xuất" as H
control "DynamicPricingService" as P
database "PostgreSQL" as D
K -> U : Xem đề xuất
U -> A ++ : GET /api/ai/\ndynamic-pricing/recommendations
A -> H ++ : GetDynamic\nPricingRecommendationsQuery
H -> D : Tra cứu chi nhánh
D --> H : Phạm vi doanh nghiệp
alt Vượt quyền chi nhánh
H --> A : Từ chối truy cập
A --> U : 403
else Đúng phạm vi và dịch vụ hoạt động
H -> P ++ : GetPricingRecommendationsAsync()
P -> D : Đọc hạng phòng và giá cơ sở
D --> P : Danh sách hạng
loop Mỗi hạng phòng
P -> D : Đếm phòng và đơn trùng ngày\nkể cả đơn chờ đã hết hạn
D --> P : Tổng phòng và số đơn
P -> P : Tính công suất theo hạng
alt Từ 80%
P -> P : Nhân giá với 1,15
else Tối đa 30% và ít nhất hai phòng
P -> P : Nhân giá với 0,90
else Các trường hợp khác
P -> P : Giữ giá cơ sở
end
end
P --> H -- : DynamicPricingSummaryDto
H --> A : Đề xuất và lý do
A --> U : 200 · Bảng đề xuất
U --> K : Xem trước giá
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-55

**Áp dụng mức giá đã chọn**

Khoảng giá bao gồm ngày bắt đầu và loại trừ ngày kết thúc. Quản lý phải xác nhận trước khi ghi.

<details>
<summary>Mở mã PlantUML của AD-55</summary>

```plantuml
@startuml
|Quản lý|
start
:Chọn hạng, ngày bắt đầu và số ngày;
if (Xác nhận giá đêm?) then (Có)
:Gửi yêu cầu áp dụng;
else (Không)
:Đóng hộp thoại và giữ nguyên bảng giá;
stop
endif
|LuxeStay|
if (Có quyền cập nhật AI và đúng chi nhánh?) then (Có)
:Kiểm tra giá và kỳ hiệu lực;
else (Không)
:Từ chối thao tác;
stop
endif
if (Giá dương, bắt đầu từ hôm nay\nvà kết thúc sau ngày bắt đầu?) then (Có)
:Kiểm tra tư cách nhân sự tại chi nhánh;
else (Không)
:Báo dữ liệu không hợp lệ;
stop
endif
if (Nhân sự còn quyền?) then (Có)
:Khóa hạng phòng trong giao dịch;
else (Không)
:Từ chối ghi giá;
stop
endif
:Điều chỉnh khoảng giá giao nhau nếu có;
:Lưu giá mới và lịch sử rồi cam kết;
|Quản lý|
:Xem lại bảng giá sau khi tải lại;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-55

**Áp dụng mức giá đã chọn**

Khoảng giá bao gồm ngày bắt đầu và loại trừ ngày kết thúc. Quản lý phải xác nhận trước khi ghi.

<details>
<summary>Mở mã PlantUML của SD-55</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as K
boundary "Bảng giá" as U
control "AiController" as A
control "Áp dụng giá" as H
control "Tạo giá phòng" as P
database "PostgreSQL" as D
K -> U : Áp dụng giá
U -> A ++ : POST /api/ai/\ndynamic-pricing/apply
A -> H ++ : ApplyDynamic\nPricingCommand
H -> D : Kiểm tra hạng và phạm vi
D --> H : Dữ liệu chi nhánh
alt Sai phạm vi hoặc giá, kỳ hạn sai
H --> A : Từ chối yêu cầu
A --> U : Báo lỗi
else Dữ liệu ban đầu hợp lệ
H -> P ++ : CreateRoomTypeRateCommand
P -> P : Kiểm tra nhân sự và ngày bắt đầu
alt Ngày đã qua hoặc mất quyền
P --> H : Lỗi ngày hoặc quyền
H --> A : Không tạo giá
A --> U : Thông báo lỗi
else Đủ điều kiện
P -> D : Khóa hạng và đọc khoảng giá
D --> P : Giá đang áp dụng
opt Có giao nhau
P -> P : Tách, rút ngắn hoặc thay khoảng cũ
end
P -> D : Lưu giá và lịch sử, cam kết
D --> P : Đã lưu
P --> H : RoomTypeRateDto
H --> A : Giá đã tạo
A --> U : 200 · Tải lại bảng giá
U --> K : Hiển thị mức giá mới
end
deactivate P
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-25

**Tra cứu tình trạng phòng tại quầy**

Lần tải này lấy tối đa 100 phòng và 50 đơn đang ở. Chưa kiểm chứng cập nhật tự động giữa hai phiên.

<details>
<summary>Mở mã PlantUML của AD-25</summary>

```plantuml
@startuml
|Lễ tân|
start
:Mở sơ đồ phòng tại chi nhánh\nđã chọn;
|LuxeStay|
:Nạp lịch đặt và danh sách\nphòng;
if (Tải được danh sách đơn đang ở?) then (Có)
:Ghép đơn theo mã phòng;
else (Không)
:Hiện thẻ phòng gốc;
endif
|Lễ tân|
:Lọc theo tầng và số phòng;
if (Thiếu thông tin khách đang ở?) then (Có)
:Tra lại đơn trước khi kết luận;
else (Không)
:Đối chiếu lịch và nhãn vệ sinh;
endif
:Làm mới sau khi nhận tin dọn xong;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-25

**Tra cứu tình trạng phòng tại quầy**

Lần tải này lấy tối đa 100 phòng và 50 đơn đang ở. Chưa kiểm chứng cập nhật tự động giữa hai phiên.

<details>
<summary>Mở mã PlantUML của SD-25</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Sơ đồ phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Mở sơ đồ phòng tại chi nhánh\nđã chọn
F -> A : GET /api/rooms?pageSize=100
activate A
A -> H : GetRoomsQuery
activate H
H -> D : Đọc phòng theo phạm vi truy\ncập
D --> H : Trang dữ liệu phòng
H --> A : Trang phòng
deactivate H
A --> F : 200 · Danh sách phòng
deactivate A
F -> A : GET /api/reservations\n?status=3&pageSize=50
A -> H : GetReservationsQuery
H -> D : Tìm các đơn đang ở
D --> H : Trang đơn theo chi nhánh
alt Tải đơn thành công
H --> A : Danh sách đơn
A --> F : 200 · Ghép theo roomId
else Không tải được đơn
H --> A : Lỗi truy vấn
A --> F : Không tải được đơn
F -> F : Giữ thẻ phòng gốc
end
F --> U : Sơ đồ và nhãn vệ sinh
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-26

**Đặt trước theo yêu cầu của khách**

Đệm áp dụng là giá trị lớn hơn giữa 30 phút và cấu hình chi nhánh. Chỉ so sánh giá nếu có ExpectedTotalAmount.

<details>
<summary>Mở mã PlantUML của AD-26</summary>

```plantuml
@startuml
|Lễ tân|
start
:Chọn hạng, hình thức thuê và\nthời gian ở;
|LuxeStay|
:Tìm phòng trống và báo giá;
|Lễ tân|
:Chọn phòng, nhập thông tin\nkhách và xác nhận giá;
|LuxeStay|
:Đối chiếu khóa gửi lại nếu có;
if (Khóa đã được dùng?) then (Có)
if (Dữ liệu khớp?) then (Có)
:Trả lại đơn cũ;
else (Không)
:Báo xung đột khóa;
endif
stop
else (Không)
endif
:Khóa phòng, kiểm tra sức chứa\nvà lịch có đệm;
if (Số khách vượt sức chứa?) then (Có)
:Từ chối và báo giới hạn khách;
stop
else (Không)
endif
if (Lịch bị trùng sau khi tính\nđệm?) then (Có)
:Yêu cầu chọn phòng hoặc giờ\nkhác;
stop
else (Không)
endif
:Tính lại giá và so với giá kỳ\nvọng nếu có;
if (Giá kỳ vọng khác giá mới?) then (Có)
:Đề nghị lấy lại báo giá;
stop
else (Không)
endif
:Lưu đơn Confirmed, mã xác nhận\nvà chi tiết giá;
|Lễ tân|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-26

**Đặt trước theo yêu cầu của khách**

Đệm áp dụng là giá trị lớn hơn giữa 30 phút và cấu hình chi nhánh. Chỉ so sánh giá nếu có ExpectedTotalAmount.

<details>
<summary>Mở mã PlantUML của SD-26</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Đặt phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Chọn hạng, hình thức thuê và\nthời gian ở
F -> A : POST /api/quotes/calculate
A --> F : Báo giá
F -> A : GET /api/reservations/availability
A --> F : Phòng phù hợp
U -> F : Chọn phòng và xác nhận giá
F -> A : POST /api/reservations
activate A
A -> H : CreateReservationCommand
activate H
H -> D : Tra khóa và đối chiếu dữ liệu
D --> H : Đơn cũ nếu có
break Đã dùng khóa
alt Dữ liệu khớp
H --> A : Đơn cũ
A --> F : 201 · Đơn cũ
else Khác dữ liệu
H --> A : ERR_IDEMPOTENCY_CONFLICT
A --> F : 409 · Trùng khóa
end
end
H -> D : LockRoomRowAsync()
H -> D : Đọc phòng và các đơn liên quan
D --> H : Sức chứa và lịch còn hiệu lực
break Vượt sức chứa
H -> D : Hoàn tác giao dịch
H --> A : ERR_OCCUPANCY_EXCEEDED
A --> F : 400 · Quá số khách
F --> U : Báo giới hạn khách
end
break Lịch bị trùng sau khi tính đệm
H -> D : Hoàn tác giao dịch
H --> A : ERR_ROOM_UNAVAILABLE
A --> F : Yêu cầu chọn phòng hoặc giờ\nkhác
F --> U : Yêu cầu chọn phòng hoặc giờ\nkhác
end
H -> H : CalculateQuoteQuery
break Giá kỳ vọng khác giá mới
H -> D : Hoàn tác giao dịch
H --> A : ERR_QUOTE_MISMATCH
A --> F : Đề nghị lấy lại báo giá
F --> U : Đề nghị lấy lại báo giá
end
H -> D : Lưu đơn Confirmed, mã xác nhận\nvà chi tiết giá
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 201 · Mã xác nhận
deactivate A
F --> U : Mã xác nhận
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-27

**Nhận khách đến trực tiếp tại quầy**

Nhận khách trực tiếp dùng chung lệnh tạo đơn. Việc cấp mã phụ thuộc cấu hình khóa.

<details>
<summary>Mở mã PlantUML của AD-27</summary>

```plantuml
@startuml
|Lễ tân|
start
:Chọn phòng sạch, nhập khách,\nsố người và kỳ thuê;
|LuxeStay|
:Gửi yêu cầu nhận phòng ngay\n(ImmediateCheckIn);
:Khóa phòng và kiểm tra hoạt\nđộng, sức chứa;
if (Phòng không sẵn sàng hoặc vượt\nsức chứa?) then (Có)
:Yêu cầu kiểm tra lại phòng và\nsố khách;
stop
else (Không)
endif
if (Trùng lịch kể cả thời gian\nđệm?) then (Có)
:Đề nghị chọn khung giờ khác;
stop
else (Không)
endif
:Tính lại giá và so với giá kỳ\nvọng nếu có;
if (Giá kỳ vọng khác giá mới?) then (Có)
:Đề nghị lấy lại báo giá;
stop
else (Không)
endif
:Cấp mã nếu có khóa hỗ trợ;
:Lưu đơn CheckedIn và phòng\nOccupied;
|Lễ tân|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-27

**Nhận khách đến trực tiếp tại quầy**

Nhận khách trực tiếp dùng chung lệnh tạo đơn. Việc cấp mã phụ thuộc cấu hình khóa.

<details>
<summary>Mở mã PlantUML của SD-27</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Sơ đồ phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Chọn phòng sạch, nhập khách,\nsố người và kỳ thuê
F -> A : POST /api/reservations\n ImmediateCheckIn = true
activate A
A -> H : CreateReservationCommand
activate H
H -> D : LockRoomRowAsync()
H -> D : Đọc lại phòng và lịch dưới\nkhóa
D --> H : Trạng thái và các lượt đặt
break Phòng không sẵn sàng hoặc vượt sức chứa
H -> D : Hoàn tác giao dịch
H --> A : Từ chối nhận ngay
A --> F : Yêu cầu kiểm tra lại phòng và\nsố khách
F --> U : Yêu cầu kiểm tra lại phòng và\nsố khách
end
break Trùng lịch kể cả thời gian đệm
H -> D : Hoàn tác giao dịch
H --> A : ERR_ROOM_UNAVAILABLE
A --> F : Đề nghị chọn khung giờ khác
F --> U : Đề nghị chọn khung giờ khác
end
H -> H : CalculateQuoteQuery
break Giá kỳ vọng khác giá mới
H -> D : Hoàn tác giao dịch
H --> A : ERR_QUOTE_MISMATCH
A --> F : Đề nghị lấy lại báo giá
F --> U : Đề nghị lấy lại báo giá
end
H -> H : IssuePinOnCheckInAsync()
H -> D : Lưu đơn CheckedIn và phòng\nOccupied
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 201 · Mã đơn đang ở
deactivate A
F --> U : Mã đơn đang ở
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-28

**Giao phòng cho khách đã đặt trước**

Máy chủ còn cho phép PendingPayment ngoài luồng giữ chỗ trực tuyến. Chưa thấy kiểm tra lại đệm 30 phút tại bước này.

<details>
<summary>Mở mã PlantUML của AD-28</summary>

```plantuml
@startuml
|Lễ tân|
start
:Tìm mã đơn, đối chiếu giấy tờ\nvà chọn phụ thu sớm;
|LuxeStay|
:Khóa phòng và đọc lại đơn tại\nchi nhánh;
:Xét trạng thái đơn và hạn giữ\nchỗ trực tuyến;
if (Đơn sai trạng thái hoặc giữ\nchỗ trực tuyến chưa xác nhận?) then (Có)
:Báo lý do, kiểm tra cọc và hạn\ngiữ chỗ;
stop
else (Không)
endif
if (Trạng thái phòng khác Clean?) then (Có)
:Từ chối giao phòng;
stop
else (Không)
endif
:Tính phụ thu sớm nếu được chọn;
:Cấp mã nếu có khóa hỗ trợ;
:Lưu đơn CheckedIn và phòng\nOccupied;
|Lễ tân|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-28

**Giao phòng cho khách đã đặt trước**

Máy chủ còn cho phép PendingPayment ngoài luồng giữ chỗ trực tuyến. Chưa thấy kiểm tra lại đệm 30 phút tại bước này.

<details>
<summary>Mở mã PlantUML của SD-28</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Nhận phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Tìm mã đơn, đối chiếu giấy tờ\nvà chọn phụ thu sớm
F -> A : POST /api/reservations\n/{id}/check-in
activate A
A -> H : CheckInReservationCommand
activate H
H -> D : LockRoomRowAsync()
H -> D : Đọc đơn và phòng sau khi khóa
D --> H : Trạng thái và thông tin giữ\nchỗ
break Đơn sai trạng thái hoặc giữ chỗ trực tuyến chưa xác nhận
H -> D : Hoàn tác giao dịch
H --> A : Từ chối nhận phòng
A --> F : Báo lý do, kiểm tra cọc và hạn\ngiữ chỗ
F --> U : Báo lý do, kiểm tra cọc và hạn\ngiữ chỗ
end
break Trạng thái phòng khác Clean
H -> D : Hoàn tác giao dịch
H --> A : Phòng chưa sẵn sàng
A --> F : Từ chối giao phòng
F --> U : Từ chối giao phòng
end
opt Áp dụng phụ thu sớm
H -> H : Tính phụ thu
end
H -> H : IssuePinOnCheckInAsync()
H -> D : Lưu đơn CheckedIn và phòng\nOccupied
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 200 · Đã nhận phòng
deactivate A
F --> U : Đã nhận phòng
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-29

**Quyết toán và hoàn tất trả phòng**

Quyền điều chỉnh số tiền phụ thu thuộc quản lý hoặc chủ cơ sở. Ghi nhận thanh toán là thao tác riêng.

<details>
<summary>Mở mã PlantUML của AD-29</summary>

```plantuml
@startuml
|Lễ tân|
start
:Đối chiếu bảng kê, phụ thu\nmuộn và các khoản thu;
|LuxeStay|
:Hiển thị bảng kê;
|Thu ngân|
:Thu và ghi nhận phần còn thiếu\nnếu có;
|Lễ tân|
:Xác nhận trả phòng;
|LuxeStay|
:Khóa phòng và đọc lại đơn;
if (Đơn khác CheckedIn?) then (Có)
:Từ chối trả phòng;
stop
else (Không)
endif
:Tính phụ thu nếu áp dụng và\nxác định số dư;
if (Còn dư nợ?) then (Có)
:Hoàn tác và yêu cầu thu đủ;
stop
else (Không)
endif
:Thu hồi mã khóa nếu có;
if (Đã có việc dọn Pending?) then (Có)
:Giữ việc đang chờ;
else (Không)
:Tạo việc dọn Pending;
endif
if (Đã có hóa đơn?) then (Có)
:Cập nhật hóa đơn;
else (Không)
:Lập hóa đơn;
endif
:Lưu đơn CheckedOut, phòng\nDirty và hóa đơn;
|Lễ tân|
:Kiểm tra kết quả trên giao\ndiện;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-29

**Quyết toán và hoàn tất trả phòng**

Quyền điều chỉnh số tiền phụ thu thuộc quản lý hoặc chủ cơ sở. Ghi nhận thanh toán là thao tác riêng.

<details>
<summary>Mở mã PlantUML của SD-29</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
actor "Thu ngân" as C
boundary "Trả phòng" as F
control "API LuxeStay" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
U -> F : Đối chiếu bảng kê, phụ thu\nmuộn và các khoản thu
F -> A : GET /api/reservations/{id}/folio
A --> F : Bảng kê
opt Cần thu thêm
C -> F : Ghi nhận khoản thu riêng
end
U -> F : Xác nhận trả phòng
F -> A : POST /api/reservations\n/{id}/check-out
activate A
A -> H : CheckOutReservationCommand
activate H
H -> D : Khóa phòng và đọc lại đơn
D --> H : Đơn và trạng thái phòng
break Đơn khác CheckedIn
H -> D : Hoàn tác giao dịch
H --> A : ERR_INVALID_STATUS_TRANSITION
A --> F : Từ chối trả phòng
F --> U : Từ chối trả phòng
end
H -> H : Tính phụ thu nếu có
H -> D : Cộng các khoản thu đã hoàn tất
D --> H : Tổng đã thu
break Còn dư nợ
H -> D : Hoàn tác giao dịch
H --> A : ERR_OUTSTANDING_BALANCE
A --> F : Hoàn tác và yêu cầu thu đủ
F --> U : Hoàn tác và yêu cầu thu đủ
end
H -> H : RevokeOrExpirePinAsync()
H -> D : Tra việc dọn và hóa đơn
D --> H : Các bản ghi hiện có
opt Chưa có việc Pending
H -> H : Tạo việc dọn
end
H -> H : Lập hoặc cập nhật hóa đơn
H -> D : Lưu đơn CheckedOut, phòng\nDirty và hóa đơn
D --> H : Đã lưu
H --> A : Kết quả
deactivate H
A --> F : 200 · Đã trả phòng
deactivate A
F --> U : Đã trả phòng
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-30

**Lập yêu cầu dọn phòng bổ sung**

Việc chỉ định người phụ trách khi tạo yêu cầu chưa chuyển công việc sang Claimed.

<details>
<summary>Mở mã PlantUML của AD-30</summary>

```plantuml
@startuml
|Quản lý hoặc lễ tân|
start
:Chọn phòng và ưu tiên\nGhi chú, giao việc nếu cần;
|LuxeStay|
:Đối chiếu phòng với chi nhánh;
if (Phòng thuộc chi nhánh?) then (Không)
:Báo không tìm thấy phòng;
stop
else (Có)
endif
if (Đã chọn nhân viên?) then (Có)
if (Nhân viên còn hoạt động\nvà đủ điều kiện?) then (Không)
:Từ chối phân công;
stop
else (Có)
endif
else (Không)
:Để trống người nhận;
endif
:Lưu công việc ở trạng thái Pending;
|Quản lý hoặc lễ tân|
:Kiểm tra yêu cầu mới;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-30

**Lập yêu cầu dọn phòng bổ sung**

Việc chỉ định người phụ trách khi tạo yêu cầu chưa chuyển công việc sang Claimed.

<details>
<summary>Mở mã PlantUML của SD-30</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý\nhoặc lễ tân" as U
boundary "Buồng phòng" as V
control "Housekeeping\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn phòng và ưu tiên\nGhi chú, giao việc nếu cần
V -> C : POST /api/housekeeping
activate C
C -> H : CreateHousekeepingTaskCommand
activate H
H -> D : Tìm phòng theo chi nhánh\nvà kiểm tra người nhận nếu có
D --> H : Dữ liệu đối chiếu
alt Không tìm thấy phòng
H --> C : Phòng không hợp lệ
C --> V : 404
V --> U : Phòng không hợp lệ
else Người nhận không hợp lệ
H --> C : Không thể giao việc
C --> V : 400 hoặc 404
V --> U : Không thể giao việc
else Đủ điều kiện
H -> D : Thêm việc Pending
D --> H : Đã lưu
H --> C : Công việc sau khi lưu
C --> V : 201 và chi tiết công việc
V --> U : Hiện việc chờ dọn
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-31

**Phân công lại việc buồng phòng**

Lệnh phân công không trực tiếp gửi thông báo cho người nhận mới.

<details>
<summary>Mở mã PlantUML của AD-31</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Chọn công việc và\nngười thay thế;
|LuxeStay|
:Đọc công việc của chi nhánh;
if (Việc chưa hoàn tất?) then (Không)
:Từ chối giao lại việc đã xong;
stop
else (Có)
endif
:Kiểm tra tài khoản và tư cách\nnhân viên tại chi nhánh;
if (Người nhận hợp lệ?) then (Không)
:Báo cần chọn lại nhân viên;
stop
else (Có)
endif
:Lưu người nhận và giờ cập nhật\nGiữ nguyên tiến độ;
|Quản lý chi nhánh|
:Đối chiếu tên người mới;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-31

**Phân công lại việc buồng phòng**

Lệnh phân công không trực tiếp gửi thông báo cho người nhận mới.

<details>
<summary>Mở mã PlantUML của SD-31</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Buồng phòng" as V
control "Housekeeping\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn công việc và\nngười thay thế
V -> C : POST /api/housekeeping\n/{id}/assign
activate C
C -> H : AssignHousekeepingTaskCommand
activate H
H -> D : Đọc việc theo chi nhánh
D --> H : Việc và phòng tại chi nhánh
alt Việc đã hoàn tất
H --> C : Không thể giao lại
C --> V : 409
V --> U : Không thể giao lại
else Đủ điều kiện
H -> D : Kiểm tra nhân viên thay thế
D --> H : Trạng thái và phạm vi
alt Người nhận không hợp lệ
H --> C : Lỗi người nhận
C --> V : 400 hoặc 404
V --> U : Yêu cầu chọn lại
else Hợp lệ
H -> D : Đổi người nhận và giờ cập nhật
D --> H : Đã lưu
H --> C : Công việc sau khi lưu
C --> V : 200 và chi tiết công việc
V --> U : Hiện người nhận mới
end
deactivate H
deactivate C
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-32

**Tự nhận việc dọn phòng**

Luồng này mô tả kiểm tra trạng thái khi đọc việc. Cần kiểm thử riêng hai yêu cầu đồng thời.

<details>
<summary>Mở mã PlantUML của AD-32</summary>

```plantuml
@startuml
|Nhân viên buồng phòng|
start
:Chọn việc ưu tiên\nvà bấm nhận;
|LuxeStay|
:Xác định nhân viên từ phiên đăng nhập;
if (Việc đang Pending?) then (Không)
:Báo xung đột trạng thái;
stop
else (Có)
endif
if (Chưa giao hoặc giao\ncho chính người nhận?) then (Không)
:Báo việc đã giao cho người khác;
stop
else (Có)
endif
:Gán người nhận, chuyển sang Claimed\nvà lưu giờ cập nhật;
|Nhân viên buồng phòng|
:Kiểm tra danh sách việc của mình;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-32

**Tự nhận việc dọn phòng**

Luồng này mô tả kiểm tra trạng thái khi đọc việc. Cần kiểm thử riêng hai yêu cầu đồng thời.

<details>
<summary>Mở mã PlantUML của SD-32</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên\nbuồng phòng" as U
boundary "Buồng phòng" as V
control "Housekeeping\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn việc ưu tiên\nvà bấm nhận
V -> C : POST /api/housekeeping\n/{id}/claim
activate C
C -> H : ClaimHousekeepingTaskCommand
activate H
H -> D : Đọc trạng thái và người nhận
D --> H : Việc và phòng tại chi nhánh
alt Khác Pending
H --> C : Việc đã qua bước chờ
C --> V : 409
V --> U : Việc đã qua bước chờ
else Đã giao người khác
H --> C : Việc đã được giao
C --> V : 409
V --> U : Việc đã được giao
else Đủ điều kiện
H -> D : Gán người dùng hiện tại\nvà lưu Claimed
D --> H : Đã lưu
H --> C : Công việc sau khi lưu
C --> V : 200 và chi tiết công việc
V --> U : Hiện việc đã nhận
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-33

**Bắt đầu dọn phòng**

Chủ cơ sở, quản lý và lễ tân có quyền cập nhật được xử lý việc đã giao người khác. Chỉ phòng Dirty đổi sang Cleaning.

<details>
<summary>Mở mã PlantUML của AD-33</summary>

```plantuml
@startuml
|Nhân viên buồng phòng|
start
:Đối chiếu phòng, ghi chú\nvà chọn bắt đầu;
|LuxeStay|
:Đọc công việc và phòng tại chi nhánh;
if (Việc Pending hoặc Claimed?) then (Không)
:Báo xung đột trạng thái;
stop
else (Có)
endif
if (Có quyền xử lý việc này?) then (Không)
:Từ chối thao tác trên việc người khác;
stop
else (Có)
endif
:Mở giao dịch và khóa bản ghi phòng;
if (Phòng không có khách\nvà không ngừng phục vụ?) then (Không)
:Hoàn tác giao dịch, báo phòng bận;
stop
else (Có)
endif
if (Phòng Dirty?) then (Có)
:Chuyển phòng sang Cleaning;
else (Không)
:Giữ nguyên trạng thái phòng;
endif
:Chuyển việc sang InProgress;
:Bổ sung người nhận và giờ bắt đầu\nnếu còn thiếu, lưu giao dịch;
|Nhân viên buồng phòng|
:Kiểm tra tiến độ và bắt đầu dọn;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-33

**Bắt đầu dọn phòng**

Chủ cơ sở, quản lý và lễ tân có quyền cập nhật được xử lý việc đã giao người khác. Chỉ phòng Dirty đổi sang Cleaning.

<details>
<summary>Mở mã PlantUML của SD-33</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên\nbuồng phòng" as U
boundary "Buồng phòng" as V
control "Housekeeping\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Đối chiếu phòng, ghi chú\nvà chọn bắt đầu
V -> C : POST /api/housekeeping\n/{id}/start
activate C
C -> H : StartHousekeepingTaskCommand
activate H
H -> D : Đọc việc, người nhận và phòng
D --> H : Việc và phòng tại chi nhánh
alt Khác Pending và Claimed
H --> C : Sai trạng thái
C --> V : 409
V --> U : Sai trạng thái
else Không có quyền xử lý
H --> C : Từ chối thao tác
C --> V : 403
V --> U : Từ chối thao tác
else Đủ điều kiện
H -> D : BEGIN và khóa dòng phòng
D --> H : Đã khóa
alt Occupied hoặc OutOfService
H -> D : ROLLBACK
H --> C : Phòng không khả dụng
C --> V : 409
V --> U : Báo không thể dọn
else Phòng khả dụng
H -> H : Dirty → Cleaning\nViệc → InProgress
H -> D : Lưu việc và phòng, COMMIT
D --> H : Đã lưu
H --> C : Công việc sau khi lưu
C --> V : 200 và chi tiết công việc
V --> U : Hiện việc đang dọn
end
deactivate H
deactivate C
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-34

**Báo hoàn tất dọn phòng**

Nếu thiếu giờ bắt đầu, hệ thống dùng giờ hoàn tất. Thông báo luôn mang trạng thái Clean dù trạng thái phòng có thể được giữ nguyên.

<details>
<summary>Mở mã PlantUML của AD-34</summary>

```plantuml
@startuml
|Nhân viên buồng phòng|
start
:Đối chiếu phòng, ghi chú\nvà báo hoàn tất;
|LuxeStay|
:Đọc công việc và phòng tại chi nhánh;
if (Việc chưa Completed?) then (Không)
:Báo xung đột trạng thái;
stop
else (Có)
endif
if (Có quyền xử lý việc này?) then (Không)
:Từ chối thao tác trên việc người khác;
stop
else (Có)
endif
:Mở giao dịch và khóa bản ghi phòng;

if (Phòng Dirty hoặc Cleaning?) then (Có)
:Chuyển phòng sang Clean;
else (Không)
:Giữ nguyên trạng thái phòng;
endif
:Chuyển việc sang Completed\nvà ghi giờ hoàn tất;
:Bổ sung người nhận và giờ bắt đầu\nnếu còn thiếu, lưu giao dịch;
if (Có dịch vụ thông báo?) then (Có)
:Gửi thông báo Clean tới chi nhánh;
if (Gửi thành công?) then (Có)
:Kết thúc gửi;
else (Không)
:Giữ kết quả đã lưu;
endif
else (Không)
endif
|Nhân viên buồng phòng|
:Đối chiếu việc và trạng thái phòng;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-34

**Báo hoàn tất dọn phòng**

Nếu thiếu giờ bắt đầu, hệ thống dùng giờ hoàn tất. Thông báo luôn mang trạng thái Clean dù trạng thái phòng có thể được giữ nguyên.

<details>
<summary>Mở mã PlantUML của SD-34</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên\nbuồng phòng" as U
boundary "Buồng phòng" as V
control "Housekeeping\nController" as C
control "Xử lý\nnghiệp vụ" as H
participant "Thông báo" as N
database "PostgreSQL" as D
U -> V : Đối chiếu phòng, ghi chú\nvà báo hoàn tất
V -> C : POST /api/housekeeping\n/{id}/complete
activate C
C -> H : CompleteHousekeepingTaskCommand
activate H
H -> D : Đọc việc, người nhận và phòng
D --> H : Việc và phòng tại chi nhánh
alt Đã Completed
H --> C : Sai trạng thái
C --> V : 409
V --> U : Sai trạng thái
else Không có quyền xử lý
H --> C : Từ chối thao tác
C --> V : 403
V --> U : Từ chối thao tác
else Đủ điều kiện
H -> D : BEGIN và khóa dòng phòng
D --> H : Đã khóa
H -> H : Dirty hoặc Cleaning → Clean\nViệc → Completed
H -> D : Lưu việc và phòng, COMMIT
D --> H : Đã lưu
opt Có dịch vụ thông báo
H -> N : NotifyHousekeepingAlertAsync\n(trạng thái Clean)
N --> H : Thành công hoặc lỗi
end
H --> C : Công việc sau khi lưu
C --> V : 200 và chi tiết công việc
V --> U : Hiện việc đã xong
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-35

**Tra cứu lịch sử lưu trú của khách**

Tổng giá trị đơn bao gồm đặt phòng đã xác nhận, nên không đại diện cho tiền đã thu.

<details>
<summary>Mở mã PlantUML của AD-35</summary>

```plantuml
@startuml
|Lễ tân hoặc quản lý|
start
:Tìm khách và đối chiếu\nthông tin liên hệ;
|LuxeStay|
:Tra danh bạ theo phạm vi truy cập;
|Lễ tân hoặc quản lý|
:Chọn khách và mở lịch sử;
|LuxeStay|
:Tìm đơn theo khóa khách\nhoặc số điện thoại;
if (Có đơn phù hợp?) then (Không)
:Báo không tìm thấy hồ sơ;
stop
else (Có)
endif
:Đếm lượt đã trả phòng\nvà số đơn đã hủy;
:Cộng giá trị đơn Confirmed,\nCheckedIn và CheckedOut;
:Hiện nhãn khách và lịch sử từng đơn;
|Lễ tân hoặc quản lý|
:Đối chiếu mã đơn, ngày ở\nvà chi nhánh;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-35

**Tra cứu lịch sử lưu trú của khách**

Tổng giá trị đơn bao gồm đặt phòng đã xác nhận, nên không đại diện cho tiền đã thu.

<details>
<summary>Mở mã PlantUML của SD-35</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân\nhoặc quản lý" as U
boundary "Hồ sơ khách" as V
control "Guests\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Tìm khách và đối chiếu\nthông tin liên hệ
V -> C : GET /api/guests
activate C
C -> H : GetGuestDirectoryQuery
activate H
H -> D : Tìm khách theo phạm vi
D --> H : Khách phù hợp
H --> C : Danh bạ
C --> V : 200 và danh sách
deactivate H
deactivate C
U -> V : Mở lịch sử
V -> C : GET /api/guests/history
activate C
C -> H : GetGuestHistoryQuery
activate H
H -> D : Tìm đơn theo định danh khách
D --> H : Danh sách đơn
alt Không có đơn
H --> C : NotFoundException
C --> V : 404
V --> U : Không tìm thấy hồ sơ
else Có đơn
H -> H : Tính số lượt ở và tổng giá trị
H -> D : Tra hồ sơ và hạng thành viên nếu có
D --> H : Dữ liệu hồ sơ
H --> C : GuestDetailDto
C --> V : 200 và lịch sử
V --> U : Hiện từng đơn và tổng hợp
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-36

**Cập nhật hồ sơ, nhãn VIP và cảnh báo**

Hai đường dẫn /profile và /notes dùng chung lệnh. Kết quả false vẫn có thể đi kèm HTTP 200. Nhãn cảnh báo chưa chứng minh có cơ chế tự chặn đặt phòng.

<details>
<summary>Mở mã PlantUML của AD-36</summary>

```plantuml
@startuml
|Quản lý hoặc lễ tân|
start
:Sửa hồ sơ, ghi chú\nvà nhãn VIP hoặc cảnh báo;
|LuxeStay|
:Tìm đơn theo định danh khách;
if (Có đơn liên quan?) then (Không)
:Trả kết quả false, không lưu;
stop
else (Có)
endif
:Đọc dữ liệu chi tiết của từng đơn;
if (Dữ liệu có thể xử lý?) then (Không)
:Báo xung đột và dừng lưu;
stop
else (Có)
endif
:Cập nhật ghi chú và nhãn từng đơn;
:Tra hồ sơ theo điện thoại chuẩn hóa,\nsau đó thử email nếu cần;
if (Đã có hồ sơ?) then (Có)
:Cập nhật hồ sơ;
else (Không)
:Tạo hồ sơ;
endif
:Lưu thay đổi và trả true;
|Quản lý hoặc lễ tân|
:Mở lại hồ sơ để kiểm tra;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-36

**Cập nhật hồ sơ, nhãn VIP và cảnh báo**

Hai đường dẫn /profile và /notes dùng chung lệnh. Kết quả false vẫn có thể đi kèm HTTP 200. Nhãn cảnh báo chưa chứng minh có cơ chế tự chặn đặt phòng.

<details>
<summary>Mở mã PlantUML của SD-36</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý\nhoặc lễ tân" as U
boundary "Hồ sơ khách" as V
control "Guests\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Sửa hồ sơ, ghi chú\nvà nhãn VIP hoặc cảnh báo
V -> C : PUT /api/guests/profile
activate C
C -> H : UpdateGuestNotesCommand
activate H
H -> D : Tra đơn theo định danh
D --> H : Đơn trong phạm vi
alt Không có đơn
H --> C : false
C --> V : 200 và false
else Dữ liệu JSON của đơn hỏng
H --> C : ERR_INVALID_SNAPSHOT
C --> V : 409
V --> U : Báo lỗi cập nhật
else Có đơn hợp lệ
H -> H : Cập nhật ghi chú và nhãn
H -> D : Tra điện thoại rồi email nếu cần
D --> H : Hồ sơ hoặc rỗng
H -> D : Lưu hồ sơ và các đơn
D --> H : Đã lưu
H --> C : true
C --> V : 200 và true
V --> U : Hiện hồ sơ đã lưu
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-37

**Gắn khóa mô phỏng và thử kết nối**

Với MockVirtual, kết quả dựa vào IsOnline và độ trễ mô phỏng là 18 ms.

<details>
<summary>Mở mã PlantUML của AD-37</summary>

```plantuml
@startuml
|Quản lý chi nhánh|
start
:Chọn phòng, nhập mã khóa,\npin và trạng thái MockVirtual;
|LuxeStay|
:Kiểm tra phòng và mã thiết bị;
if (Mã chưa gắn phòng khác\ntrong chi nhánh?) then (Không)
:Báo trùng mã và dừng lưu;
stop
else (Có)
endif
:Lưu liên kết thiết bị với phòng;
|Quản lý chi nhánh|
:Chọn thử kết nối;
|LuxeStay|
:Tìm lại thiết bị theo phòng;
if (Còn thiết bị?) then (Không)
:Báo phòng chưa gắn khóa;
stop
else (Có)
endif
if (Thiết bị trực tuyến?) then (Có)
:Ghi nhận phản hồi mô phỏng;
else (Không)
:Ghi nhận không phản hồi;
endif
:Cập nhật thời điểm kiểm tra\nvà lưu nhật ký TestConnection;
|Quản lý chi nhánh|
:Đọc kết quả và kiểm tra nhật ký;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-37

**Gắn khóa mô phỏng và thử kết nối**

Với MockVirtual, kết quả dựa vào IsOnline và độ trễ mô phỏng là 18 ms.

<details>
<summary>Mở mã PlantUML của SD-37</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý chi nhánh" as U
boundary "Khóa phòng" as V
control "SmartLocks\nController" as C
control "Xử lý\nnghiệp vụ" as H
database "PostgreSQL" as D
U -> V : Chọn phòng, nhập mã khóa,\npin và trạng thái MockVirtual
V -> C : PUT /api/smart-locks\n/devices
activate C
C -> H : UpsertSmartLockDeviceCommand
activate H
H -> D : Tra phòng và mã thiết bị
D --> H : Kết quả kiểm tra
alt Trùng mã phòng khác
H --> C : ConflictException
C --> V : 409
V --> U : Báo trùng mã
else Mã hợp lệ
H -> D : Lưu thiết bị theo phòng
D --> H : Đã lưu
H --> C : Thiết bị
C --> V : 200 và cấu hình
deactivate H
deactivate C
U -> V : Thử kết nối
V -> C : POST /api/smart-locks\n/devices/{roomId}/test
activate C
C -> H : TriggerSmartLockTestCommand
activate H
H -> D : Tra thiết bị của phòng
D --> H : Thiết bị hoặc rỗng
alt Không còn thiết bị
H --> C : NotFoundException
C --> V : 404
V --> U : Báo chưa gắn khóa
else Có thiết bị
H -> H : IsReachable = IsOnline
H -> D : Lưu TestConnection và giờ thử
D --> H : Đã lưu
H --> C : SmartLockTestResultDto
C --> V : 200 và kết quả
V --> U : Phản hồi hoặc ngoại tuyến
end
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-38

**Cấp lại mã PIN trong thời gian ở**

Khóa ngoại tuyến vẫn được cấp PIN mô phỏng. Nhật ký ghi lưu ý về chìa dự phòng và chỉ để lộ hai chữ số cuối của PIN.

<details>
<summary>Mở mã PlantUML của AD-38</summary>

```plantuml
@startuml
|Lễ tân|
start
:Chọn đơn, kiểm tra phòng\nvà cấp lại PIN;
|LuxeStay|
:Xác minh phạm vi chi nhánh;
:Mở giao dịch, khóa phòng và đơn\nrồi đọc lại đơn;
if (Đơn đang CheckedIn?) then (Không)
:Hoàn tác, báo đơn không hợp lệ;
stop
else (Có)
endif

:Tìm thiết bị gắn với phòng;
if (Tìm thấy thiết bị?) then (Không)
:Hoàn tác, báo chưa gắn khóa;
stop
else (Có)
endif
:Sinh PIN sáu chữ số khác mã cũ;
:Đặt Active và ghi giờ cấp lại;
if (Khóa ngoại tuyến?) then (Có)
:Thêm lưu ý bàn giao chìa dự phòng;
else (Không)
:Giữ lý do cấp lại;
endif
:Ghi nhật ký truy cập với mã đã che,\nlưu đơn và ghi nhật ký kiểm toán;
:Xác nhận giao dịch;
|Lễ tân|
:Bàn giao riêng mã mới cho khách;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-38

**Cấp lại mã PIN trong thời gian ở**

Khóa ngoại tuyến vẫn được cấp PIN mô phỏng. Nhật ký ghi lưu ý về chìa dự phòng và chỉ để lộ hai chữ số cuối của PIN.

<details>
<summary>Mở mã PlantUML của SD-38</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Đơn đặt phòng" as V
control "Reservations\nController" as C
control "Xử lý\nnghiệp vụ" as H
control "SmartLock\nLifecycleService" as S
database "PostgreSQL" as D
U -> V : Chọn đơn, kiểm tra phòng\nvà cấp lại PIN
V -> C : POST /api/reservations\n/{id}/smart-lock/regenerate
activate C
C -> H : RegenerateSmartLockPinCommand
activate H
H -> D : BEGIN, khóa phòng và đơn\nrồi đọc lại đơn
D --> H : Đơn trong chi nhánh
alt Đơn khác CheckedIn
H -> D : ROLLBACK
H --> C : Xung đột trạng thái
C --> V : 409
V --> U : Từ chối cấp lại
else Trạng thái hợp lệ
H -> S : FindPairedDeviceAsync
S -> D : Tra khóa theo phòng
D --> S : Thiết bị hoặc rỗng
S --> H : Kết quả tra cứu
alt Chưa gắn khóa
H -> D : ROLLBACK
H --> C : Thiếu thiết bị
C --> V : 409
V --> U : Báo chưa gắn khóa
else Có khóa
H -> S : RegeneratePinAsync
S -> S : Đổi PIN, đặt Active\nvà lập nhật ký che mã
S --> H : Thông tin khóa
H -> D : Lưu đơn, nhật ký và COMMIT
D --> H : Đã lưu
H --> C : ReservationDetailDto
C --> V : 200 và chi tiết đơn
V --> U : Hiện PIN mới
end
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-39

**Thu hồi mã PIN khi khách còn ở**

Lệnh kiểm tra trạng thái Revoked. Khi chưa có PIN, dịch vụ vẫn yêu cầu ghi nhật ký bằng ký hiệu che toàn bộ.

<details>
<summary>Mở mã PlantUML của AD-39</summary>

```plantuml
@startuml
|Lễ tân|
start
:Chọn đơn, kiểm tra phòng\nvà thu hồi PIN;
|LuxeStay|
:Xác minh phạm vi chi nhánh;
:Mở giao dịch, khóa phòng và đơn\nrồi đọc lại đơn;
if (Đơn đang CheckedIn?) then (Không)
:Hoàn tác, báo đơn không hợp lệ;
stop
else (Có)
endif
if (Trạng thái khóa khác Revoked?) then (Không)
:Hoàn tác, báo đã thu hồi;
stop
else (Có)
endif
:Tìm thiết bị gắn với phòng;
if (Tìm thấy thiết bị?) then (Không)
:Hoàn tác, báo chưa gắn khóa;
stop
else (Có)
endif
:Che mã cũ trước khi xóa PIN\nvà đặt trạng thái Revoked;
:Ghi nhật ký truy cập với mã đã che,\nlưu đơn và ghi nhật ký kiểm toán;
:Xác nhận giao dịch;
|Lễ tân|
:Kiểm tra mã đã bị xóa\nvà đơn vẫn đang lưu trú;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-39

**Thu hồi mã PIN khi khách còn ở**

Lệnh kiểm tra trạng thái Revoked. Khi chưa có PIN, dịch vụ vẫn yêu cầu ghi nhật ký bằng ký hiệu che toàn bộ.

<details>
<summary>Mở mã PlantUML của SD-39</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Lễ tân" as U
boundary "Đơn đặt phòng" as V
control "Reservations\nController" as C
control "Xử lý\nnghiệp vụ" as H
control "SmartLock\nLifecycleService" as S
database "PostgreSQL" as D
U -> V : Chọn đơn, kiểm tra phòng\nvà thu hồi PIN
V -> C : POST /api/reservations\n/{id}/smart-lock/revoke
activate C
C -> H : RevokeSmartLockPinCommand
activate H
H -> D : BEGIN, khóa phòng và đơn\nrồi đọc lại đơn
D --> H : Đơn trong chi nhánh
alt Đơn khác CheckedIn hoặc khóa đã Revoked
H -> D : ROLLBACK
H --> C : Xung đột trạng thái
C --> V : 409
V --> U : Từ chối thu hồi
else Trạng thái hợp lệ
H -> S : FindPairedDeviceAsync
S -> D : Tra khóa theo phòng
D --> S : Thiết bị hoặc rỗng
S --> H : Kết quả tra cứu
alt Chưa gắn khóa
H -> D : ROLLBACK
H --> C : Thiếu thiết bị
C --> V : 409
V --> U : Báo chưa gắn khóa
else Có khóa
H -> S : RevokeOrExpirePinAsync
S -> S : Xóa PIN, đặt Revoked\nvà lập nhật ký che mã
S --> H : Thông tin khóa
H -> D : Lưu đơn, nhật ký và COMMIT
D --> H : Đã lưu
H --> C : ReservationDetailDto
C --> V : 200 và chi tiết đơn
V --> U : Hiện trạng thái đã thu hồi
end
end
deactivate H
deactivate C
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-40

**Tìm cơ sở lưu trú theo điểm đến**

OnlyPublished mặc định là false. Bộ lọc theo thương hiệu cụ thể có thể giữ cơ sở thử tải khớp thương hiệu.

<details>
<summary>Mở mã PlantUML của AD-40</summary>

```plantuml
@startuml
|Khách|
start
:Nhập điểm đến, lịch thuê\nvà số khách;
:Chọn kiểu thuê, mức giá và tiện nghi;
|LuxeStay|
:Xác định địa điểm và lọc cơ sở\nđang hoạt động theo kiểu thuê;
if (OnlyPublished được bật) then (Có)
:Chỉ lấy cơ sở đã xuất bản;
else (Không)
:Giữ cả cơ sở chưa xuất bản;
endif
:Loại dữ liệu thử tải theo quy tắc\ncủa bộ lọc thương hiệu;
:Đối chiếu sức chứa, lịch và giá;
:Sắp xếp và phân trang;
if (Có kết quả) then (Có)
:Hiển thị thẻ cơ sở và giá khởi điểm;
|Khách|
:So sánh và mở chi tiết;
else (Không)
|LuxeStay|
:Thông báo không có kết quả;
|Khách|
:Điều chỉnh điểm đến hoặc giá;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-40

**Tìm cơ sở lưu trú theo điểm đến**

OnlyPublished mặc định là false. Bộ lọc theo thương hiệu cụ thể có thể giữ cơ sở thử tải khớp thương hiệu.

<details>
<summary>Mở mã PlantUML của SD-40</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Tìm kiếm" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D

K -> U : Chọn bộ lọc
U -> A ++ : GET /api/public/\nproperties
A -> H ++ : GetPublicPropertiesQuery
H -> D : Đọc cơ sở, hạng phòng,\ngiá và lịch đặt
D --> H : Dữ liệu theo phạm vi lọc
H -> H : Lọc sức chứa, lịch, giá\nvà phân trang
H --> A : Danh sách và tổng số
A --> U : 200 OK, X-Total-Count
alt Không có kết quả
U --> K : Gợi ý đổi điều kiện
else Có kết quả
U --> K : Danh sách và giá khởi điểm
K -> U : Mở chi tiết cơ sở
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-41

**So sánh vị trí khách sạn trên bản đồ**

Giới hạn bốn gợi ý áp dụng cho truy vấn có bán kính cụ thể. Khoảng cách có thể dựa vào tâm khu du lịch.

<details>
<summary>Mở mã PlantUML của AD-41</summary>

```plantuml
@startuml
|Khách|
start
:Chọn chế độ bản đồ và bán kính;
if (Dùng vị trí hiện tại) then (Có)
:Cho phép trình duyệt lấy tọa độ;
else (Không)
:Chọn địa danh tham chiếu;
endif
|LuxeStay|
:Tính khoảng cách tới cơ sở\nkhi có đủ tọa độ;
:Lọc theo bán kính đã chọn;
if (Bật gợi ý mở rộng\nvà có dưới hai kết quả) then (Có)
:Bổ sung tối đa bốn cơ sở\nkhác trong phạm vi 50 km;
:Đánh dấu gợi ý mở rộng;
else (Không)
:Giữ kết quả trong bán kính;
endif
if (Có ghim hợp lệ) then (Có)
:Hiển thị ghim và thẻ cơ sở;
|Khách|
:Chọn ghim hoặc bấm Định vị;
|LuxeStay|
:Đồng bộ ghim và thẻ được chọn;
else (Không)
|LuxeStay|
:Hiển thị trạng thái bản đồ trống;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-41

**So sánh vị trí khách sạn trên bản đồ**

Giới hạn bốn gợi ý áp dụng cho truy vấn có bán kính cụ thể. Khoảng cách có thể dựa vào tâm khu du lịch.

<details>
<summary>Mở mã PlantUML của SD-41</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Bản đồ" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D

K -> U : Chọn mốc và bán kính
U -> A ++ : GET /api/public/\nproperties
A -> H ++ : GetPublicPropertiesQuery
H -> D : Đọc cơ sở theo bộ lọc
D --> H : Cơ sở và tọa độ nếu có
H -> H : Tính khoảng cách\nvà lọc bán kính
opt Bật mở rộng và dưới hai kết quả trực tiếp
H -> H : Chọn thêm tối đa bốn\ncơ sở trong 50 km
end
H --> A : Kết quả và dấu mở rộng
A --> U : 200 OK, danh sách cơ sở
alt Không có ghim
U --> K : Báo thiếu vị trí hiển thị
else Có ghim
U --> K : Bản đồ và thẻ cơ sở
K -> U : Chọn ghim
U -> U : selectPropertyById(id)
U --> K : Làm nổi bật thẻ tương ứng
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-52

**Tìm cơ sở bằng câu hỏi tiếng Việt**

Giá khởi điểm phục vụ tìm kiếm. Khách cần kiểm tra giá cho lịch lưu trú cụ thể.

<details>
<summary>Mở mã PlantUML của AD-52</summary>

```plantuml
@startuml
|Khách|
start
:Nhập nhu cầu tìm cơ sở;
|LuxeStay|
if (Câu hỏi trống?) then (Có)
:Báo cần nhập nội dung;
stop
else (Không)
:Trích xuất tiêu chí bằng quy tắc;
endif
if (Gemini trả dữ liệu hợp lệ?) then (Có)
:Kết hợp tiêu chí trích xuất;
else (Không)
:Dùng tiêu chí theo quy tắc;
endif
if (Có đủ hai ngày và ngày trả\nkhông sau ngày nhận?) then (Có)
:Trả danh sách rỗng và yêu cầu sửa ngày;
stop
else (Không)
:Tìm cơ sở đã công bố theo tiêu chí;
endif
:Lọc lại giá khởi điểm nếu có trần giá\nvà khoảng cách nếu có địa danh kèm bán kính;
if (Có kết quả?) then (Có)
|Khách|
:Xem số cơ sở và chọn nơi để kiểm tra lịch;
else (Không)
|Khách|
:Xem thông báo và cân nhắc sửa yêu cầu;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-52

**Tìm cơ sở bằng câu hỏi tiếng Việt**

Giá khởi điểm phục vụ tìm kiếm. Khách cần kiểm tra giá cho lịch lưu trú cụ thể.

<details>
<summary>Mở mã PlantUML của SD-52</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Giao diện khách" as U
control "AiController" as A
control "Tìm thông minh" as H
control "Danh mục công khai" as P
control "AiIntentExtractor" as E
database "PostgreSQL" as D
K -> U : Tìm thông minh
U -> A ++ : POST /api/ai/\nsmart-search
A -> H ++ : Process\nAiSmartSearchQuery
alt Truy vấn trống
H --> A : ERR_EMPTY_QUERY
A --> U : 400
else Có nội dung
H -> E ++ : ExtractAsync()
E --> H -- : Tiêu chí kết hợp hoặc dự phòng
alt Ngày trả không sau ngày nhận
H --> A : Không có kết quả, cần sửa ngày
else Ngày hợp lệ hoặc chưa đủ
H -> P ++ : GetPublicPropertiesQuery\n(OnlyPublished = true)
P -> D : Tìm cơ sở theo bộ lọc
D --> P : Các cơ sở phù hợp
P --> H -- : Danh sách công khai
H -> H : Kiểm tra trần giá và bán kính
H --> A : Danh sách sau lọc và lời đáp
end
A --> U : 200 · Kết quả tìm kiếm
U --> K : Số cơ sở hoặc gợi ý sửa yêu cầu
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-53

**Hỏi trợ lý về hạng phòng và chính sách lưu trú**

Mô tả API concierge công khai, không tạo đơn hoặc giữ phòng.

<details>
<summary>Mở mã PlantUML của AD-53</summary>

```plantuml
@startuml
|Khách|
start
:Nêu nhu cầu phòng hoặc câu hỏi chính sách;
|LuxeStay|
if (Nội dung trống?) then (Có)
:Báo lỗi câu hỏi;
stop
else (Không)
:Xác định ý định và điều kiện tìm phòng;
endif
:Lọc cơ sở công khai đang hoạt động\nvà hạng phòng đáp ứng nhu cầu;
if (Có đủ ngày hợp lệ cho kỳ thuê\nqua đêm hoặc theo ngày?) then (Có)
:Loại phòng trùng đơn còn hiệu lực;
:Tính giá cho cả kỳ và lọc theo ngân sách;
else (Không)
:Không xác nhận số phòng trống cả kỳ;
endif
if (Tạo được lời đáp từ dữ liệu tìm thấy?) then (Có)
:Dùng lời đáp của mô hình;
else (Không)
:Soạn lời đáp theo quy tắc từ kết quả;
endif
|Khách|
:Đọc tư vấn và xem thẻ phòng nếu có;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-53

**Hỏi trợ lý về hạng phòng và chính sách lưu trú**

Mô tả API concierge công khai, không tạo đơn hoặc giữ phòng.

<details>
<summary>Mở mã PlantUML của SD-53</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Giao diện khách" as U
control "AiController" as A
control "Hỏi trợ lý" as H
control "ConciergeInventory" as P
participant "Gemini" as E
database "PostgreSQL" as D
K -> U : Hỏi trợ lý
U -> A ++ : POST /api/ai/\nconcierge
A -> H ++ : Process\nAiConciergeQuery
alt Nội dung trống
H --> A : Lỗi yêu cầu
A --> U : 400
else Có nội dung
H -> H : AiIntentExtractor.ExtractAsync()
H -> P ++ : FindAsync()
P -> D : Đọc cơ sở công khai,\nhạng và phòng phù hợp
D --> P : Danh mục
opt Đủ ngày hợp lệ, thuê ngày hoặc qua đêm
P -> D : Đọc đơn liên quan
D --> P : Lịch đặt
P -> P : Lọc giao lịch và tính giá kỳ thuê
end
P --> H -- : Thẻ phòng và dữ liệu chính sách
opt Trích xuất bằng Gemini thành công
H -> E ++ : GenerateGroundedReplyAsync()
E --> H -- : Lời đáp hoặc lỗi
end
alt Không có lời đáp hợp lệ
H -> H : BuildRuleReply()
else Tạo lời đáp thành công
H -> H : Chọn văn bản từ mô hình
end
H --> A : AiConciergeResponse
A --> U : 200 · Reply, SuggestedRooms, IsFallback
U --> K : Tư vấn và thẻ phòng
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-42

**Kiểm tra phòng trống theo lịch thuê**

Kết quả phản ánh thời điểm tra cứu. Việc khóa và kiểm tra lại phòng diễn ra khi tạo đơn.

<details>
<summary>Mở mã PlantUML của AD-42</summary>

```plantuml
@startuml
|Khách|
start
:Chọn hình thức thuê;
if (Thuê theo giờ) then (Có)
:Chọn giờ bắt đầu và kết thúc;
else (Không)
:Chọn ngày nhận và trả phòng;
endif
|LuxeStay|
:Tra cứu cơ sở và chuẩn hóa lịch;
if (Lịch hợp lệ) then (Có)
:Nạp hạng phòng, phòng hoạt động\nvà các đơn liên quan;
else (Không)
:Yêu cầu sửa lịch thuê;
stop
endif
:Loại đơn không giữ chỗ;
:Kiểm tra giao lịch có tính\nthời gian dọn phòng;
:Đếm phòng trống theo hạng;
if (Hạng mong muốn còn phòng) then (Có)
|Khách|
:Chọn hạng để xem báo giá;
else (Không)
|Khách|
:Đổi hạng phòng hoặc lịch thuê;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-42

**Kiểm tra phòng trống theo lịch thuê**

Kết quả phản ánh thời điểm tra cứu. Việc khóa và kiểm tra lại phòng diễn ra khi tạo đơn.

<details>
<summary>Mở mã PlantUML của SD-42</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Chi tiết cơ sở" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D

K -> U : Chọn kiểu thuê và lịch
U -> A ++ : GET /api/public/\nproperties/{slug}/availability
A -> H ++ : GetPublicAvailabilityQuery
H -> D : Tra cứu cơ sở theo slug
D --> H : Thông tin cơ sở
alt Thiếu ngày hoặc giờ kết thúc không sau giờ bắt đầu
H --> A : ERR_INVALID_SCHEDULE
A --> U : 400 Bad Request
U --> K : Yêu cầu sửa lịch
else Lịch hợp lệ
H -> D : Đọc phòng và đơn theo cơ sở
D --> H : Hạng, phòng và lịch đặt
H -> H : IsBlockingReservation()\nvà HasOverlap()
H --> A : Số phòng trống từng hạng
A --> U : 200 OK, kết quả
alt Hết phòng
U --> K : Đề nghị đổi lịch hoặc hạng
else Còn phòng
U --> K : Cho phép chọn hạng
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-43

**Xem báo giá và tiền đặt cọc**

Sơ đồ dùng tuyến quotes/calculate. Controller cũng nhận quotes. Khi tạo đơn mới, máy chủ đối chiếu lại tổng dự kiến nếu khách gửi kèm.

<details>
<summary>Mở mã PlantUML của AD-43</summary>

```plantuml
@startuml
|Khách|
start
:Yêu cầu báo giá theo hạng và lịch;
|LuxeStay|
:Kiểm tra cơ sở và hạng phòng;
if (Hạng thuộc cơ sở) then (Có)
:Đọc biểu giá và phụ thu;
else (Không)
:Báo không tìm thấy hạng phòng;
stop
endif
if (Đủ cấu hình giá) then (Có)
:Tính tiền thuê, phụ thu\nvà khuyến mãi hợp lệ;
else (Không)
:Báo thiếu cấu hình giá;
stop
endif
:Tính cọc 30% và làm tròn đến đồng;
:Trả chi tiết, tổng tiền và hạn 5 phút;
|Khách|
:Xem báo giá và chọn tiếp tục;
|LuxeStay|
if (Báo giá còn hạn) then (Có)
:Cho phép tiếp tục giữ phòng;
else (Không)
:Chặn gửi yêu cầu giữ phòng;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-43

**Xem báo giá và tiền đặt cọc**

Sơ đồ dùng tuyến quotes/calculate. Controller cũng nhận quotes. Khi tạo đơn mới, máy chủ đối chiếu lại tổng dự kiến nếu khách gửi kèm.

<details>
<summary>Mở mã PlantUML của SD-43</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Báo giá" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D
control "PricingCalculator" as P
K -> U : Yêu cầu tính tiền
U -> A ++ : POST /api/public/\nquotes/calculate
A -> H ++ : CalculatePublicQuoteQuery
H -> D : Đọc cơ sở và hạng
D --> H : Kết quả đối chiếu
alt Hạng không thuộc cơ sở
H --> A : Không tìm thấy
A --> U : 404 Not Found
U --> K : Báo lỗi hạng phòng
else Hạng hợp lệ
H -> P ++ : CalculateAsync()
P -> D : Đọc giá và phụ thu
D --> P : Chính sách áp dụng
P --> H -- : QuoteDto nếu đủ cấu hình
alt Thiếu biểu giá
H --> A : ERR_PRICING_NOT_CONFIGURED
A --> U : 422
U --> K : Báo chưa thể tính giá
else Tính giá thành công
H --> A : QuoteDto
A --> U : 200 OK, báo giá
U --> K : Tổng tiền, cọc 30%, hạn 5 phút
opt Quá hạn
U -> U : Chặn gửi yêu cầu giữ phòng
end
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-44

**Giữ phòng bằng số điện thoại xác thực qua SMS**

Sơ đồ mô tả lần tạo mới với Firebase. Với cùng khóa chống lặp và dữ liệu khớp, máy chủ có thể trả lại đơn cũ.

<details>
<summary>Mở mã PlantUML của AD-44</summary>

```plantuml
@startuml
|Khách|
start
:Nhập liên hệ và chọn thanh toán;
:Yêu cầu mã SMS và nhập OTP;
|LuxeStay|
:Nhận mã xác thực Firebase\nvà kiểm tra số điện thoại;
if (Xác thực thành công và trùng số) then (Có)
:Đối chiếu sức chứa và lịch thuê;
else (Không)
:Báo lỗi xác thực hoặc dịch vụ;
stop
endif
if (Đủ sức chứa và lịch hợp lệ) then (Có)
:Tìm phòng, khóa dòng phòng\nvà kiểm tra lại lịch;
else (Không)
:Yêu cầu sửa số khách hoặc lịch;
stop
endif
if (Còn phòng và giá khớp nếu\nkhách gửi tổng dự kiến?) then (Có)
:Lưu đơn chờ thanh toán\nvà cấp mã tra cứu;
else (Không)
:Hoàn tác và yêu cầu chọn lại;
stop
endif
|Khách|
:Xem mã và hạn giữ 15 phút;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-44

**Giữ phòng bằng số điện thoại xác thực qua SMS**

Sơ đồ mô tả lần tạo mới với Firebase. Với cùng khóa chống lặp và dữ liệu khớp, máy chủ có thể trả lại đơn cũ.

<details>
<summary>Mở mã PlantUML của SD-44</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Giữ phòng" as U
control "PublicController" as A
control "Bộ xử lý" as H
participant "Firebase" as F
database "PostgreSQL" as D

K -> U : Nhập liên hệ\nvà OTP
U -> F : Xác thực OTP
F --> U : Firebase ID token
U -> A ++ : POST /api/public/\nbookings/hold
A -> H ++ : CreateGuestHold\nCommand
H -> F : VerifyIdTokenAsync()
F --> H : Kết quả và số điện thoại
alt Lỗi xác thực hoặc sai số
H --> A : Lỗi xác thực
A --> U : Từ chối giữ chỗ
U --> K : Báo lỗi
else Số đã xác thực
H -> D : Đọc sức chứa và lịch phòng
D --> H : Phòng ứng viên
H -> D : LockRoomRowAsync()\nvà đọc lại lịch
D --> H : Lịch sau khóa
H -> H : Xét trùng lịch,\ntính lại giá
alt Hết phòng hoặc giá gửi kèm không khớp
H -> D : RollbackAsync()
H --> A : Lỗi giữ chỗ
A --> U : Từ chối tạo đơn
U --> K : Đề nghị chọn lại
else Đủ điều kiện
H -> D : Lưu PendingPayment và commit
D --> H : Đã lưu
H --> A : GuestHoldDto
A --> U : Mã và hạn giữ
U --> K : Giữ 15 phút
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-45

**Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực**

Xác thực số của tài khoản đặt phòng không xác minh số của người nhận phòng khi đặt hộ.

<details>
<summary>Mở mã PlantUML của AD-45</summary>

```plantuml
@startuml
|Thành viên|
start
:Kiểm tra thông tin tài khoản;
if (Đặt hộ) then (Có)
:Nhập liên hệ của người nhận phòng;
else (Không)
:Dùng thông tin của mình;
endif
:Chọn thanh toán và gửi yêu cầu;
|LuxeStay|
if (Đủ tên, email và điện thoại) then (Có)
:Tra cứu tài khoản đặt phòng;
else (Không)
:Yêu cầu bổ sung liên hệ;
stop
endif
if (Tài khoản đã xác thực số) then (Có)
:Kiểm tra sức chứa, lịch trống\nvà giá sau khi khóa phòng;
else (Không)
:Chuyển sang xác thực SMS (UC-44);
stop
endif
if (Đủ điều kiện giữ chỗ) then (Có)
:Lưu liên hệ người nhận phòng\nvà đơn chờ thanh toán;
else (Không)
:Báo hết phòng hoặc giá đã đổi;
stop
endif
|Thành viên|
:Nhận mã tra cứu và hạn giữ 15 phút;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-45

**Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực**

Xác thực số của tài khoản đặt phòng không xác minh số của người nhận phòng khi đặt hộ.

<details>
<summary>Mở mã PlantUML của SD-45</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thành viên" as K
boundary "Giữ phòng" as U
control "PublicController" as A
control "Bộ xử lý\nlệnh" as H
database "PostgreSQL" as D

K -> U : Kiểm tra thẻ tài khoản
opt Đặt hộ
K -> U : Nhập liên hệ người nhận phòng
end
U -> A ++ : POST /api/public/\nbookings/hold
A -> H ++ : CreateGuestHoldCommand
H -> D : Đọc tài khoản đặt phòng
D --> H : PhoneVerifiedAtUtc, số điện thoại
alt Thiếu xác thực và không có mã Firebase
H --> A : Cần xác thực
A --> U : Yêu cầu xác minh số
U --> K : Thực hiện UC-44
else Tài khoản đã xác thực
H -> D : Đọc sức chứa, khóa phòng\nvà kiểm tra lại lịch
D --> H : Dữ liệu phòng
H -> H : Tính lại giá
alt Hết chỗ hoặc sai tổng dự kiến
H -> D : RollbackAsync()
H --> A : Từ chối tạo đơn
A --> U : Lỗi giữ phòng
U --> K : Chọn lại
else Đủ điều kiện
H -> D : Lưu đơn và liên hệ người nhận
D --> H : Commit thành công
H --> A : GuestHoldDto
A --> U : Mã và hạn giữ
U --> K : Hiển thị hạn 15 phút
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-46

**Tra cứu tình trạng đặt phòng**

Mã xác nhận có thể dùng để xem đơn. Gia hạn yêu cầu mã tra cứu bảo mật.

<details>
<summary>Mở mã PlantUML của AD-46</summary>

```plantuml
@startuml
|Khách|
start
:Mở liên kết hoặc nhập mã;
|LuxeStay|
:Đối chiếu mã xác nhận\nhoặc mã tra cứu với đơn;
if (Mã khớp, chưa thu hồi\nvà thỏa điều kiện thời hạn) then (Có)
:Nạp cơ sở, hạng phòng và thanh toán;
else (Không)
:Từ chối trả thông tin đơn;
stop
endif
:Che tên, email và số điện thoại;
if (Đơn chờ đã hết hạn giữ) then (Có)
:Hiển thị Expired;
else (Không)
:Hiển thị trạng thái hiện tại\nvà thời gian giữ nếu còn;
endif
|Khách|
:Kiểm tra lịch, liên hệ và trạng thái;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-46

**Tra cứu tình trạng đặt phòng**

Mã xác nhận có thể dùng để xem đơn. Gia hạn yêu cầu mã tra cứu bảo mật.

<details>
<summary>Mở mã PlantUML của SD-46</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Tra cứu" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D

K -> U : Nhập mã hoặc mở liên kết
U -> A ++ : GET /api/public/\nbookings/{lookupToken}
A -> H ++ : GetGuestBookingByTokenQuery
H -> D : Tìm đơn và dữ liệu tra cứu
D --> H : Kết quả đối chiếu
alt Mã sai, bị thu hồi hoặc hết hạn
H --> A : Không tìm thấy đơn hợp lệ
A --> U : 404 Not Found
U --> K : Không hiển thị chi tiết
else Mã hợp lệ
H -> D : Đọc cơ sở, hạng và thanh toán
D --> H : Chi tiết đặt phòng
H -> H : Che liên hệ và tính trạng thái
H --> A : GuestBookingDetailDto
A --> U : 200 OK, chi tiết đơn
alt Đơn chờ hết hạn giữ
U --> K : Expired
else Đơn còn hiệu lực
U --> K : Trạng thái và lịch thuê
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-47

**Gia hạn một lượt giữ phòng**

Giao diện dùng mốc 180 giây. Máy chủ cho phép sai lệch thêm 5 giây.

<details>
<summary>Mở mã PlantUML của AD-47</summary>

```plantuml
@startuml
|Khách|
start
:Mở đơn chờ trong 3 phút cuối;
:Chọn gia hạn thêm 5 phút;
|LuxeStay|
if (Mã tra cứu bảo mật hợp lệ) then (Có)
:Khóa dòng phòng và đọc lại đơn;
else (Không)
:Từ chối mã sai hoặc chỉ có mã xác nhận;
stop
endif
if (Đơn trực tuyến còn hạn,\nđúng thời điểm và chưa gia hạn) then (Có)
:Kiểm tra cơ sở và lịch trùng\nvới đơn khác;
else (Không)
:Hoàn tác và báo lý do từ chối;
stop
endif
if (Cơ sở hoạt động và không trùng lịch) then (Có)
:Cộng 5 phút vào hạn cũ\nvà tăng bộ đếm lên một;
else (Không)
:Hoàn tác và báo không khả dụng;
stop
endif
:Lưu giao dịch và cập nhật đồng hồ;
|Khách|
:Kiểm tra thời hạn mới;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-47

**Gia hạn một lượt giữ phòng**

Giao diện dùng mốc 180 giây. Máy chủ cho phép sai lệch thêm 5 giây.

<details>
<summary>Mở mã PlantUML của SD-47</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Trạng thái" as U
control "PublicController" as A
control "Bộ xử lý\nlệnh" as H
database "PostgreSQL" as D

K -> U : Chọn gia hạn
U -> A ++ : POST /api/public/\nbookings/{lookupToken}/extend
A -> H ++ : ExtendGuestHoldCommand
H -> D : Tra cứu mã và đơn
D --> H : Dữ liệu giữ phòng
alt Chỉ có mã xác nhận
H --> A : ERR_AUTHORIZATION_REQUIRED
A --> U : 403 Forbidden
U --> K : Cần mã bảo mật
else Mã tra cứu còn hiệu lực
H -> D : LockRoomRowAsync()\nvà đọc lại đơn, cơ sở, lịch
D --> H : Dữ liệu sau khóa
alt Quá sớm, hết hạn, đã gia hạn hoặc trùng lịch
H -> D : RollbackAsync()
H --> A : Lỗi điều kiện gia hạn
A --> U : Từ chối gia hạn
U --> K : Giữ nguyên mốc cũ
else Đủ điều kiện
H -> D : Lưu hạn cũ + 5 phút\nvà tăng số lần
D --> H : Commit thành công
H --> A : GuestBookingDetailDto
A --> U : 200 OK, hạn mới
U --> K : Cập nhật đồng hồ
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-48

**Kiểm tra đơn khi hết thời hạn giữ phòng**

Tra cứu có thể tự gửi thông báo. CheckExpiredHoldsCommand quét độc lập các lượt chưa có dấu gửi. Expired là trạng thái hiển thị.

<details>
<summary>Mở mã PlantUML của AD-48</summary>

```plantuml
@startuml
|Khách|
start
:Mở đơn bằng mã còn hiệu lực;
|LuxeStay|
:Đối chiếu trạng thái và hạn giữ\nvới thời gian hiện tại;
if (Đơn chờ thanh toán đã hết hạn) then (Có)
:Xác định trạng thái hiển thị Expired;
else (Không)
:Trả trạng thái thực tế của đơn;
stop
endif
if (Chưa có dấu đã thông báo) then (Có)
:Thử gửi thông báo hết hạn;
if (Gửi thành công) then (Có)
:Lưu thời điểm thông báo;
else (Không)
:Để tác vụ nền thử lại ở lần quét sau;
endif
else (Không)
:Bỏ qua bước gửi;
endif
:Trả trạng thái hết hạn;
|Khách|
:Xem kết quả và chọn lịch mới nếu cần;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-48

**Kiểm tra đơn khi hết thời hạn giữ phòng**

Tra cứu có thể tự gửi thông báo. CheckExpiredHoldsCommand quét độc lập các lượt chưa có dấu gửi. Expired là trạng thái hiển thị.

<details>
<summary>Mở mã PlantUML của SD-48</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Trạng thái" as U
control "PublicController" as A
control "Bộ xử lý\ntruy vấn" as H
database "PostgreSQL" as D
control "Thông báo" as N
K -> U : Mở lại đơn
U -> A ++ : GET /api/public/\nbookings/{lookupToken}
A -> H ++ : GetGuestBookingByTokenQuery
H -> D : Đọc đơn theo mã hợp lệ
D --> H : Trạng thái và hạn giữ
alt Đơn chờ đã quá hạn
opt Chưa ghi nhận thông báo
H -> N ++ : NotifyHoldExpiredAsync()
N --> H -- : Kết quả gửi
alt Gửi thành công
H -> D : Lưu HoldExpiredNotifiedAtUtc
D --> H : Đã lưu
else Gửi thất bại
H -> H : Giữ trống dấu thông báo
end
end
H --> A : Chi tiết với Expired
A --> U : 200 OK, Expired
U --> K : Thông báo hết hạn giữ
else Chưa hết hạn hoặc đã xác nhận
H --> A : Trạng thái thực tế
A --> U : 200 OK, chi tiết
U --> K : Hiển thị trạng thái
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-49

**Đổi lịch lưu trú của đơn trực tuyến**

Khác với mô tả tìm phòng cùng hạng, mã nguồn chỉ kiểm tra phòng đang gắn với đơn.

<details>
<summary>Mở mã PlantUML của AD-49</summary>

```plantuml
@startuml
|Khách|
start
:Chọn thời điểm và số giờ thuê\nhoặc ngày nhận và trả mới;
|LuxeStay|
if (Mã còn hiệu lực và có quyền đổi?) then (Có)
:Khóa phòng và đơn trong giao dịch;
else (Không)
:Từ chối yêu cầu;
stop
endif
if (Đơn đủ điều kiện và lịch hợp lệ?) then (Có)
:Kiểm tra các đơn cản trở trên\nphòng hiện tại, kể cả thời gian đệm;
else (Không)
:Hoàn tác và báo lỗi lịch hoặc đơn;
stop
endif
if (Trùng lịch?) then (Có)
:Hoàn tác và báo phòng bận;
stop
else (Không)
:Tính lại giá, cập nhật lịch và ghi nhật ký;
:Cam kết giao dịch, giữ nguyên hạn giữ chỗ;
endif
|Khách|
:Xem lịch và giá mới;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-49

**Đổi lịch lưu trú của đơn trực tuyến**

Khác với mô tả tìm phòng cùng hạng, mã nguồn chỉ kiểm tra phòng đang gắn với đơn.

<details>
<summary>Mở mã PlantUML của SD-49</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Tra cứu đơn" as U
control "PublicController" as A
control "Đổi lịch" as H
database "PostgreSQL" as D
K -> U : Đổi lịch
U -> A ++ : POST /api/public/bookings/{lookupToken}/\nreschedule
A -> H ++ : Reschedule\nGuestBookingCommand
H -> D : Đọc đơn và mã tra cứu
D --> H : Đơn và dữ liệu lúc đặt
alt Chỉ có mã xác nhận
H --> A : Từ chối đổi lịch
A --> U : 403
else Đã xác minh quyền
H -> D : Khóa và đọc lại đơn,\nkiểm tra lịch phòng
D --> H : Trạng thái và các đơn khác
alt Hết hạn giữ hoặc trùng lịch
H -> D : Hoàn tác
H --> A : Xung đột
A --> U : 409
else Đủ điều kiện và lịch hợp lệ
H -> H : RecalculateQuotePreservingPromoAsync()
H -> D : Lưu lịch, giá, nhật ký và cam kết
D --> H : Đã lưu
H --> A : Chi tiết đơn
A --> U : 200 · Lịch và giá mới
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-50

**Xem phí và khoản hoàn dự kiến trước khi hủy**

Bản tính có hiệu lực tham khảo tại thời điểm truy vấn. UC-51 tính lại khi hủy.

<details>
<summary>Mở mã PlantUML của AD-50</summary>

```plantuml
@startuml
|Khách|
start
:Mở hộp thoại hủy đơn;
|LuxeStay|
:Tra cứu đơn và đối chiếu mã bảo mật;
if (Mã đúng và còn hiệu lực?) then (Có)
:Đọc chính sách và các khoản thanh toán;
:Tính phí, tiền hoàn và điểm có thể hoàn;
else (Không)
:Từ chối cung cấp bản tính;
stop
endif
if (Cho phép hủy?) then (Có)
:Hiện điều kiện và số tiền dự kiến;
else (Không)
:Hiện lý do và khóa xác nhận;
stop
endif
|Khách|
if (Tiếp tục hủy?) then (Có)
:Chuyển sang bước xác nhận UC-51;
else (Không)
:Đóng hộp thoại, giữ nguyên đơn;
endif
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-50

**Xem phí và khoản hoàn dự kiến trước khi hủy**

Bản tính có hiệu lực tham khảo tại thời điểm truy vấn. UC-51 tính lại khi hủy.

<details>
<summary>Mở mã PlantUML của SD-50</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Tra cứu đơn" as U
control "PublicController" as A
control "Xem phí hủy" as H
control "Chính sách hủy" as P
database "PostgreSQL" as D
K -> U : Xem phí hủy
U -> A ++ : GET /api/public/bookings/{lookupToken}/\ncancel-preview
A -> H ++ : Get\nGuestCancellationPreviewQuery
H -> D : Đọc đơn và mã bảo mật
D --> H : Dữ liệu tra cứu
alt Mã bị thu hồi hoặc hết hạn
H --> A : Không tìm thấy mã hợp lệ
A --> U : 404
else Mã hợp lệ
H -> D : Đọc cơ sở và thanh toán
D --> H : Chính sách và số tiền
H -> P ++ : CalculateEstimate()
P --> H -- : Phí, khoản hoàn, CanCancel
H --> A : Bản tính dự kiến
A --> U : 200 · Kết quả xem trước
alt CanCancel = false
U --> K : Lý do từ chối
else CanCancel = true
U --> K : Phí và lựa chọn xác nhận
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-51

**Xác nhận hủy đơn trực tuyến**

Khoản hoàn chờ duyệt chưa xác nhận việc chi tiền cho khách.

<details>
<summary>Mở mã PlantUML của AD-51</summary>

```plantuml
@startuml
|Khách|
start
:Nhập lý do và thông tin đối chiếu nếu có;
:Xác nhận hủy;
|LuxeStay|
if (Mã hợp lệ và thông tin khớp?) then (Có)
:Khóa phòng và đọc lại đơn trong giao dịch;
else (Không)
:Từ chối thao tác;
stop
endif
if (Đơn đã hủy?) then (Có)
:Trả lại chi tiết, không hoàn lần hai;
stop
else (Không)
:Kiểm tra trạng thái và hạn giữ;
endif
if (Đơn đủ điều kiện?) then (Có)
:Tính lại phí và khoản hoàn;
else (Không)
:Hoàn tác và báo lỗi trạng thái;
stop
endif
if (Chính sách cho hủy?) then (Có)
:Hủy đơn, lưu lý do, thu hồi mã khóa\nvà hoàn điểm đủ điều kiện;
else (Không)
:Hoàn tác và thông báo lý do;
stop
endif
if (Tiền hoàn dương?) then (Có)
:Lập khoản hoàn chờ duyệt;
else (Không)
:Bỏ qua bước lập khoản hoàn;
endif
:Ghi nhật ký và cam kết giao dịch;
|Khách|
:Xem đơn đã hủy;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-51

**Xác nhận hủy đơn trực tuyến**

Khoản hoàn chờ duyệt chưa xác nhận việc chi tiền cho khách.

<details>
<summary>Mở mã PlantUML của SD-51</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as K
boundary "Tra cứu đơn" as U
control "PublicController" as A
control "Xác nhận hủy" as H
control "Chính sách hủy" as P
database "PostgreSQL" as D
K -> U : Xác nhận hủy
U -> A ++ : POST /api/public/bookings/{lookupToken}/\ncancel
A -> H ++ : Cancel\nGuestBookingCommand
H -> D : Tra cứu mã và liên hệ
D --> H : Dữ liệu đơn
alt Thông tin đối chiếu không khớp
H --> A : Từ chối
A --> U : Báo lỗi xác minh
else Xác minh thành công
H -> D : Khóa phòng và đọc lại đơn
D --> H : Trạng thái hiện tại
alt Đã hủy
H --> A : Chi tiết cũ, không ghi thêm
A --> U : 200 · Đơn đã hủy
else Đơn còn đủ điều kiện
H -> P ++ : CalculateEstimate()
P --> H -- : Quyền hủy và khoản hoàn
alt Cho phép hủy
H -> H : Hủy đơn và xử lý điểm
opt Khoản hoàn dương
H -> H : Lập khoản hoàn chờ duyệt
end
H -> D : Lưu thay đổi, nhật ký và cam kết
D --> H : Đã lưu
H --> A : Chi tiết đơn
A --> U : 200 · Đã hủy
else Chính sách từ chối
H -> D : Hoàn tác
H --> A : Không cho hủy
A --> U : Báo lỗi
end
else Trạng thái hoặc hạn giữ không hợp lệ
H -> D : Hoàn tác
H --> A : Từ chối
A --> U : Yêu cầu kiểm tra lại đơn
end
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-60

**Đặt cọc qua VietQR**

Webhook dùng số cọc dương trong dữ liệu đặt phòng hoặc toàn bộ giá trị đơn nếu thiếu mức cọc. Chế độ thử có thể giảm ngưỡng.

<details>
<summary>Mở mã PlantUML của AD-60</summary>

```plantuml
@startuml
|Khách|
start
:Chọn đặt cọc qua VietQR;
|LuxeStay|
:Tính phần cọc thiếu, tối đa bằng dư nợ;
if (Số tiền dương và có\ncấu hình nhận tiền?) then (Có)
:Hiển thị QR với nội dung\nDATCOC và mã đơn;
else (Không)
:Báo không thể tạo mã;
stop
endif
|Khách|
:Đối chiếu người nhận, số tiền\nvà chuyển qua ngân hàng;
|SePay|
:Gửi thông báo tiền vào;
|LuxeStay|
:Xác thực nguồn, đối chiếu mã đơn,\ntài khoản và mã giao dịch;
if (Hợp lệ và chưa ghi nhận?) then (Có)
if (Đơn đã kết thúc\nhoặc giữ phòng hết hạn?) then (Có)
:Ghi cảnh báo để đối soát;
stop
else (Không)
:Lưu khoản thu và cộng dồn\ncác khoản hoàn tất, loại tiền hoàn;
endif
else (Không)
:Không ghi thêm khoản thu;
stop
endif
if (Tổng thu đạt ngưỡng\nsau dung sai 100 đồng?) then (Có)
:Xác nhận đơn nếu đang chờ;
else (Không)
:Giữ nguyên trạng thái;
endif
|Khách|
:Tra cứu lại trạng thái và phần còn phải trả;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-60

**Đặt cọc qua VietQR**

Webhook dùng số cọc dương trong dữ liệu đặt phòng hoặc toàn bộ giá trị đơn nếu thiếu mức cọc. Chế độ thử có thể giảm ngưỡng.

<details>
<summary>Mở mã PlantUML của SD-60</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as A
boundary "Tra cứu" as U
control "Web API" as P
control "Bộ xử lý" as H
database "PostgreSQL" as D
participant "SePay" as S
A -> U : Chọn đặt cọc
U -> P ++ : POST /api/public/\npayments/vietqr/\ngenerate
P -> H ++ : GenerateVietQr\nQuery
H -> D : Đọc tài khoản nhận
D --> H : Cấu hình
H --> P -- : Dữ liệu QR
P --> U -- : Mã DATCOC
U --> A : Hiển thị QR
A -> A : Chuyển tiền
S -> P ++ : POST /api/webhooks/sepay
P -> H ++ : ProcessSepay\nWebhookCommand
H -> D : Đọc đơn, tài khoản\nvà mã SePay
D --> H : Dữ liệu đối soát
alt Sai tài khoản hoặc trùng mã
H --> P : Không ghi thu
else Giao dịch mới, đúng tài khoản
H -> D : Khóa phòng và đơn,\nđọc lại
D --> H : Trạng thái sau khóa
alt Đơn hết hạn hoặc đã kết thúc
H -> D : Lưu cảnh báo
H --> P : Chờ kiểm tra
else Giao dịch hợp lệ
H -> H : Cộng khoản thu
H -> D : Lưu khoản thu,\nxác nhận nếu đủ cọc
D --> H : Đã lưu
H --> P : Kết quả đối soát
end
end
deactivate H
P --> S -- : Phản hồi webhook
A -> U : Tải lại đơn
U --> A : Đơn và dư nợ
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-61

**Thanh toán toàn bộ qua VietQR**

Đơn có thể được xác nhận khi đạt ngưỡng cọc. Chỉ kết luận đã trả đủ khi dư nợ bằng 0.

<details>
<summary>Mở mã PlantUML của AD-61</summary>

```plantuml
@startuml
|Khách|
start
:Chọn trả toàn bộ qua VietQR;
|LuxeStay|
:Tính số dư còn lại;
if (Số tiền dương và có\ncấu hình nhận tiền?) then (Có)
:Hiển thị QR với nội dung\nTHANHTOAN và mã đơn;
else (Không)
:Báo không thể tạo mã;
stop
endif
|Khách|
:Đối chiếu người nhận, số tiền\nvà chuyển qua ngân hàng;
|SePay|
:Gửi thông báo tiền vào;
|LuxeStay|
:Xác thực nguồn, đối chiếu mã đơn,\ntài khoản và mã giao dịch;
if (Hợp lệ và chưa ghi nhận?) then (Có)
if (Đơn đã kết thúc\nhoặc giữ phòng hết hạn?) then (Có)
:Ghi cảnh báo để đối soát;
stop
else (Không)
:Áp dụng quy đổi nếu đủ điều kiện thử\nvà đánh dấu khi số tiền thay đổi;
:Lưu khoản thu và cộng dồn\ncác khoản hoàn tất, loại tiền hoàn;
endif
else (Không)
:Không ghi thêm khoản thu;
stop
endif
if (Tổng thu đạt ngưỡng\nsau dung sai 100 đồng?) then (Có)
:Xác nhận đơn nếu đang chờ;
else (Không)
:Giữ nguyên trạng thái;
endif
|Khách|
:Tra cứu lại số dư sau thanh toán;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-61

**Thanh toán toàn bộ qua VietQR**

Đơn có thể được xác nhận khi đạt ngưỡng cọc. Chỉ kết luận đã trả đủ khi dư nợ bằng 0.

<details>
<summary>Mở mã PlantUML của SD-61</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as A
boundary "Trang tra cứu" as U
control "API thanh toán" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "SePay" as S
A -> U : Chọn trả toàn bộ
U -> P : POST /api/public/payments/\nvietqr/generate
P -> H : GenerateVietQrQuery
H -> D : Tra cấu hình ngân hàng
D --> H : Cấu hình
H --> P : Dữ liệu QR
P --> U : Mã THANHTOAN
U --> A : Hiển thị QR
A -> A : Chuyển tiền qua ngân hàng
S -> P : POST /api/webhooks/sepay
P -> H : ProcessSepayWebhookCommand
activate H
H -> D : Đọc đơn, tài khoản, mã SePay
D --> H : Dữ liệu đối soát
alt Sai tài khoản hoặc trùng mã
H --> P : Không ghi thu
else Giao dịch mới, đúng tài khoản
H -> D : Khóa phòng và đơn, đọc lại
D --> H : Trạng thái sau khóa
alt Đơn hết hạn hoặc đã kết thúc
H -> D : Lưu cảnh báo
H --> P : Chờ kiểm tra
else Giao dịch hợp lệ
H -> H : Xét quy đổi thử nghiệm\nvà tính tiền ghi nhận
H -> D : Lưu khoản thu, xác nhận đơn\nchờ nếu đạt ngưỡng
D --> H : Đã lưu
H --> P : Kết quả đối soát
end
end
deactivate H
P --> S : Phản hồi webhook
A -> U : Tra cứu lại đơn
U --> A : Trạng thái và dư nợ
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-62

**Thanh toán thử qua VNPay Sandbox**

IPN và chuyển hướng trình duyệt có thể đến khác thứ tự. IPN kiểm tra sai lệch theo điều kiện tại dòng 104, không buộc số tiền bằng đúng dư nợ.

<details>
<summary>Mở mã PlantUML của AD-62</summary>

```plantuml
@startuml
|LuxeStay|
start
if (Bật enableVnpay?) then (Có)
:Hiện lựa chọn VNPay;
else (Không)
:Ẩn lựa chọn VNPay;
stop
endif
|Khách|
:Chọn VNPay Sandbox;
|LuxeStay|
:Tra đơn và tính dư nợ;
if (Đơn hợp lệ và còn nợ?) then (Có)
:Tạo liên kết thanh toán;
else (Không)
:Từ chối tạo liên kết;
stop
endif
|Khách|
:Thực hiện giao dịch trên cổng thử;
|VNPay|
fork
:Gửi IPN;
|LuxeStay|
if (Chữ ký hợp lệ?) then (Có)
:Đối chiếu đơn, giao dịch cũ\nvà số tiền;
if (Đủ điều kiện ghi mới?) then (Có)
if (Giao dịch thành công?) then (Có)
:Ghi thu và xác nhận đơn;
else (Không)
:Ghi giao dịch thất bại;
endif
else (Không)
:Phản hồi mã đối soát, không ghi mới;
endif
else (Không)
:Trả mã 97, không ghi thu;
endif
fork again
|VNPay|
:Chuyển trình duyệt về trang tra cứu;
|LuxeStay|
:Kiểm tra phản hồi và đọc lại đơn;
end fork
|Khách|
:Đối chiếu kết quả với khoản thu;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-62

**Thanh toán thử qua VNPay Sandbox**

IPN và chuyển hướng trình duyệt có thể đến khác thứ tự. IPN kiểm tra sai lệch theo điều kiện tại dòng 104, không buộc số tiền bằng đúng dư nợ.

<details>
<summary>Mở mã PlantUML của SD-62</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Khách" as A
boundary "Trang tra cứu" as U
control "API thanh toán" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "VNPay" as V
A -> U : Chọn cổng thử
U -> P : POST /api/payments/\nvnpay/create-url
P -> H : CreateVnpayUrlCommand
H -> D : Tra đơn và khoản thu
D --> H : Dữ liệu tính dư nợ
H --> P : URL thanh toán
P --> U : URL
U -> V : Chuyển trang
A -> V : Thanh toán thử
par Thông báo máy chủ
V -> P : GET /api/payments/vnpay-ipn
P -> H : ProcessVnpayIpnCommand
activate H
H -> H : VerifyCallback
alt Sai chữ ký
H --> P : 97
else Đơn hợp lệ, chưa xử lý và thành công
H -> D : Ghi thu và xác nhận đơn
D --> H : Đã lưu
H --> P : Kết quả IPN
else Giao dịch thất bại đủ điều kiện ghi
H -> D : Lưu trạng thái Failed
H --> P : Kết quả IPN
end
deactivate H
P --> V : Mã phản hồi
else Trình duyệt quay lại
V --> U : Tham số kết quả
U -> P : GET /api/public/payments/\nvnpay/return
P --> U : Kết quả kiểm tra
U --> A : Hiển thị dữ liệu đơn đọc lại
end
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-63

**Ghi thêm phí dịch vụ tại quầy**

Chỉ cập nhật hóa đơn đã có. Việc thu tiền diễn ra riêng.

<details>
<summary>Mở mã PlantUML của AD-63</summary>

```plantuml
@startuml
|Thu ngân|
start
:Mở bảng kê của đơn;
:Chọn dịch vụ, nhập số lượng\nvà đơn giá;
|LuxeStay|
if (Đúng chi nhánh và có quyền\nRESERVATIONS:Update\nvà PAYMENTS:Create?) then (Có)
:Tra đơn và dữ liệu tính tiền;
else (Không)
:Từ chối thao tác;
stop
endif
if (Đơn tồn tại, chưa hủy\nvà chưa trả phòng?) then (Có)
:Tính số lượng × đơn giá,\nlàm tròn đến đồng;
:Cộng vào tổng đơn, cập nhật chi tiết\nvà hóa đơn nếu có;
else (Không)
:Báo không đủ điều kiện,\ngiữ nguyên dữ liệu;
stop
endif
|Thu ngân|
:Kiểm tra kết quả trên bảng kê;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-63

**Ghi thêm phí dịch vụ tại quầy**

Chỉ cập nhật hóa đơn đã có. Việc thu tiền diễn ra riêng.

<details>
<summary>Mở mã PlantUML của SD-63</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thu ngân" as A
boundary "Quầy thu ngân" as U
control "Reservations\nController" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
A -> U : Chọn dịch vụ, nhập số lượng\nvà đơn giá
U -> P : POST /api/reservations/\n{id}/folio/items
P -> P : Kiểm tra quyền và chi nhánh
alt Thiếu quyền
P --> U : Từ chối truy cập
else Có quyền
P -> H : AddFolioItemCommand
activate H
H -> D : Tra đơn và hóa đơn
D --> H : Dữ liệu hiện tại
alt Đơn đã hủy hoặc đã trả phòng
H --> P : Lỗi nghiệp vụ
else Đủ điều kiện
H -> H : Tính và làm tròn phí
H -> D : Lưu phí và tổng tiền
D --> H : Đã lưu
H -> H : GetFolioQuery
H --> P : Bảng kê mới
end
deactivate H
P --> U : Kết quả hoặc lỗi
end
U --> A : Hiển thị kết quả
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-64

**Ghi nhận tiền thu tại quầy**

Khóa chống ghi lặp là tùy chọn. Yêu cầu trùng khóa và dữ liệu trả lại khoản thu cũ.

<details>
<summary>Mở mã PlantUML của AD-64</summary>

```plantuml
@startuml
|Thu ngân|
start
:Mở bảng kê của đơn;
:Chọn phương thức, nhập số tiền,\nđánh dấu cọc nếu cần và xác nhận;
|LuxeStay|
if (Đúng chi nhánh và có quyền\nPAYMENTS:Create?) then (Có)
:Tra đơn và dữ liệu tính tiền;
else (Không)
:Từ chối thao tác;
stop
endif
if (Đã có khóa chống ghi lặp?) then (Có)
:Trả khoản cũ nếu dữ liệu khớp,\nbáo xung đột nếu khác;
stop
else (Không)
:Tính dư nợ;
endif
if (Đơn cho phép thu, số tiền dương\nvà không vượt dư nợ?) then (Có)
if (Giữ trực tuyến đang chờ\nhết hạn hoặc chưa đủ cọc sau thu?) then (Có)
:Từ chối ghi thu;
stop
else (Không)
:Chấp nhận khoản thu;
endif
:Lưu khoản thu Completed, xác nhận\nđơn nếu đang chờ;
else (Không)
:Báo không đủ điều kiện,\ngiữ nguyên dữ liệu;
stop
endif
|Thu ngân|
:Kiểm tra kết quả trên bảng kê;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-64

**Ghi nhận tiền thu tại quầy**

Khóa chống ghi lặp là tùy chọn. Yêu cầu trùng khóa và dữ liệu trả lại khoản thu cũ.

<details>
<summary>Mở mã PlantUML của SD-64</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thu ngân" as A
boundary "Quầy thu ngân" as U
control "Payments\nController" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
A -> U : Chọn phương thức, nhập số tiền,\nđánh dấu cọc nếu cần và xác nhận
U -> P : POST /api/payments
P -> P : Kiểm tra quyền và chi nhánh
alt Thiếu quyền
P --> U : Từ chối truy cập
else Có quyền
P -> H : CreatePaymentCommand
activate H
H -> D : Tra khóa, đơn và tiền đã thu
D --> H : Dữ liệu hiện tại
alt Số tiền sai hoặc đơn không hợp lệ
H --> P : Lỗi nghiệp vụ
else Trùng khóa và dữ liệu
H --> P : Khoản thu cũ
else Giữ trực tuyến đang chờ hết hạn hoặc thiếu cọc
H --> P : Không ghi thu
else Đủ điều kiện
H -> D : Ghi thu và cập nhật đơn
D --> H : Đã lưu
H --> P : Khoản thu và dư nợ
end
deactivate H
P --> U : Kết quả hoặc lỗi
end
U --> A : Hiển thị kết quả
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-71

**Mở ca thu ngân**

Biểu mẫu nhận số đồng nguyên không âm. Kiểm tra trùng theo người và chi nhánh.

<details>
<summary>Mở mã PlantUML của AD-71</summary>

```plantuml
@startuml
|Thu ngân|
start
:Đếm và nhập quỹ đầu ca;
if (Số đồng nguyên không âm?) then (Không)
:Sửa số tiền trước khi gửi;
stop
else (Có)
endif
|LuxeStay|
:Tìm ca mở của thu ngân tại chi nhánh;
if (Chưa có ca mở?) then (Không)
:Báo trùng ca;
stop
else (Có)
:Tạo mã ca và ghi giờ mở;
:Lưu ca Open và quỹ đầu ca;
endif

|Thu ngân|
:Kiểm tra số dư đầu ca;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-71

**Mở ca thu ngân**

Biểu mẫu nhận số đồng nguyên không âm. Kiểm tra trùng theo người và chi nhánh.

<details>
<summary>Mở mã PlantUML của SD-71</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thu ngân" as P
boundary "Bảng ca" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Đếm và nhập quỹ đầu ca
U -> A : POST /api/cashier-shifts/open
activate A
A -> H : OpenCashierShiftCommand
activate H
H -> D : Tìm ca mở của thu ngân tại chi nhánh
D --> H : Kết quả truy vấn
alt Đã có ca mở
H --> A : Lỗi nghiệp vụ
A --> U : Báo trùng ca
U --> P : Hiển thị lý do
else Chưa có ca mở
H -> H : Tạo mã ca và ghi giờ mở
H -> D : Lưu ca Open và quỹ đầu ca
D --> H : Đã lưu
H --> A : Mã ca, giờ mở và quỹ
A --> U : Mã ca, giờ mở và quỹ
U --> P : Mã ca, giờ mở và quỹ
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-72

**Đối chiếu giao dịch theo khung giờ trực**

Khung ca đêm từ 22 giờ đến 6 giờ hôm sau độc lập với giờ mở két. Khi danh sách trống cần kiểm tra ngày bắt đầu ca.

<details>
<summary>Mở mã PlantUML của AD-72</summary>

```plantuml
@startuml
|Thu ngân|
start
:Chọn ngày bắt đầu và ca trực;
|LuxeStay|
:Xác minh quyền tại chi nhánh;
if (Phạm vi truy cập hợp lệ?) then (Không)
:Từ chối xem giao dịch;
stop
else (Có)
:Quy đổi khung giờ Việt Nam\nvà lấy giao dịch thu, hoàn;
:Tính thu ròng bằng thu trừ hoàn;
endif
if (Có giao dịch?) then (Không)
|Thu ngân|
:Kiểm tra lại ngày và chi nhánh;
stop
else (Có)
endif
|Thu ngân|
:Đối chiếu từng chứng từ;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-72

**Đối chiếu giao dịch theo khung giờ trực**

Khung ca đêm từ 22 giờ đến 6 giờ hôm sau độc lập với giờ mở két. Khi danh sách trống cần kiểm tra ngày bắt đầu ca.

<details>
<summary>Mở mã PlantUML của SD-72</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thu ngân" as P
boundary "Báo cáo ca" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Chọn ngày bắt đầu và ca trực
U -> A : GET /api/payments/shift-report
activate A
A -> H : GetShiftReportQuery
activate H
H -> D : Xác minh quyền tại chi nhánh
D --> H : Kết quả truy vấn
alt Chi nhánh ngoài phạm vi
H --> A : Lỗi nghiệp vụ
A --> U : Từ chối xem giao dịch
U --> P : Hiển thị lý do
else Phạm vi truy cập hợp lệ
H -> H : Đổi giờ Việt Nam sang UTC
H -> D : Lọc theo [đầu ca, cuối ca)
D --> H : Kết quả truy vấn
H -> H : Tách khoản thu và hoàn đã chi
H -> H : Tính thu ròng bằng thu trừ hoàn
H --> A : Danh sách và số thu ròng
A --> U : Danh sách và số thu ròng
U --> P : Danh sách và số thu ròng
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-73

**Đóng ca và ghi chênh lệch quỹ**

Giao dịch được lấy trong khoảng mở ca của cả chi nhánh. Các ca chồng giờ có thể cùng tính một giao dịch.

<details>
<summary>Mở mã PlantUML của AD-73</summary>

```plantuml
@startuml
|Thu ngân|
start
:Nhập thực đếm và ghi chú\nrồi xác nhận đóng ca;
|LuxeStay|
:Tìm ca theo chi nhánh và kiểm tra chủ ca;
if (Được phép và ca còn mở?) then (Không)
:Từ chối đóng ca;
stop
else (Có)
:Tính dự kiến bằng quỹ đầu ca\ncộng thu mặt trừ hoàn mặt;
:Lưu ca Closed, thực đếm\nvà chênh lệch so với dự kiến;
endif

|Thu ngân|
:Kiểm tra lịch sử bàn giao;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-73

**Đóng ca và ghi chênh lệch quỹ**

Giao dịch được lấy trong khoảng mở ca của cả chi nhánh. Các ca chồng giờ có thể cùng tính một giao dịch.

<details>
<summary>Mở mã PlantUML của SD-73</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Thu ngân" as P
boundary "Bảng ca" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Nhập thực đếm và ghi chú\nrồi xác nhận đóng ca
U -> A : POST /api/cashier-shifts/\n{id}/close
activate A
A -> H : CloseCashierShiftCommand
activate H
H -> D : Tìm ca theo chi nhánh và kiểm tra chủ ca
D --> H : Kết quả truy vấn
alt Ca đã đóng hoặc sai quyền
H --> A : Lỗi nghiệp vụ
A --> U : Từ chối đóng ca
U --> P : Hiển thị lý do
else Được phép và ca còn mở
H -> D : Đọc giao dịch từ lúc mở ca
D --> H : Kết quả truy vấn
H -> H : Tính dự kiến bằng quỹ đầu ca\ncộng thu mặt trừ hoàn mặt
H -> D : Lưu ca Closed, thực đếm\nvà chênh lệch so với dự kiến
D --> H : Đã lưu
H --> A : Kết quả đối chiếu quỹ
A --> U : Kết quả đối chiếu quỹ
U --> P : Kết quả đối chiếu quỹ
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-65

**Phê duyệt yêu cầu hoàn tiền**

Trạng thái duyệt được mã hóa trong TransactionRef. Chi tiền thuộc UC-67.

<details>
<summary>Mở mã PlantUML của AD-65</summary>

```plantuml
@startuml
|Quản lý|
start
:Mở chi tiết yêu cầu hoàn tiền;
:Đối chiếu tiền thu, phí hủy và tiền hoàn,\nchọn duyệt và ghi chú nếu cần;
|LuxeStay|
if (Đúng chi nhánh và có quyền\nPAYMENTS:Approve?) then (Có)
:Tra khoản hoàn theo mã yêu cầu;
else (Không)
:Từ chối thao tác;
stop
endif
if (Yêu cầu chưa duyệt,\nchưa từ chối và chưa chi?) then (Có)
:Ghi REFUND-APPROVED, người duyệt,\nthời điểm và nhật ký;
else (Không)
:Báo không đủ điều kiện,\ngiữ nguyên dữ liệu;
stop
endif
|Quản lý|
:Kiểm tra kết quả trên danh sách hoàn tiền;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-65

**Phê duyệt yêu cầu hoàn tiền**

Trạng thái duyệt được mã hóa trong TransactionRef. Chi tiền thuộc UC-67.

<details>
<summary>Mở mã PlantUML của SD-65</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as A
boundary "Duyệt hoàn tiền" as U
control "Payments\nController" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
A -> U : Đối chiếu tiền thu, phí hủy và tiền hoàn,\nchọn duyệt và ghi chú nếu cần
U -> P : POST /api/payments/\nrefunds/{id}/approve
P -> P : Kiểm tra quyền và chi nhánh
alt Thiếu quyền
P --> U : Từ chối truy cập
else Có quyền
P -> H : ApproveRefundCommand
activate H
H -> D : Tra khoản hoàn theo chi nhánh
D --> H : Dữ liệu hiện tại
alt Đã duyệt, từ chối hoặc chi
H --> P : Lỗi nghiệp vụ
else Đủ điều kiện
H -> D : Lưu dấu duyệt và nhật ký
D --> H : Đã lưu
H --> P : Đã duyệt, chờ chi
end
deactivate H
P --> U : Kết quả hoặc lỗi
end
U --> A : Hiển thị kết quả
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-66

**Từ chối yêu cầu hoàn tiền**

SRS mô tả yêu cầu chờ duyệt. Handler chỉ chặn Completed và Refunded ở bước kiểm tra trạng thái, chưa chặn riêng APPROVED hoặc REJECTED.

<details>
<summary>Mở mã PlantUML của AD-66</summary>

```plantuml
@startuml
|Quản lý|
start
:Mở chi tiết yêu cầu hoàn tiền;
:Đối chiếu yêu cầu, chọn từ chối\nvà nhập lý do;
|LuxeStay|
if (Lý do bị bỏ trống?) then (Có)
:Yêu cầu bổ sung thông tin;
stop
else (Không)
:Tiếp nhận xác nhận;
endif
if (Đúng chi nhánh và có quyền\nPAYMENTS:Approve?) then (Có)
:Tra khoản hoàn theo mã yêu cầu;
else (Không)
:Từ chối thao tác;
stop
endif
if (Khoản hoàn chưa ở trạng thái\nCompleted hoặc Refunded?) then (Có)
:Ghi Failed, REFUND-REJECTED,\nlý do, người xử lý và nhật ký;
else (Không)
:Báo không đủ điều kiện,\ngiữ nguyên dữ liệu;
stop
endif
|Quản lý|
:Kiểm tra kết quả trên danh sách hoàn tiền;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-66

**Từ chối yêu cầu hoàn tiền**

SRS mô tả yêu cầu chờ duyệt. Handler chỉ chặn Completed và Refunded ở bước kiểm tra trạng thái, chưa chặn riêng APPROVED hoặc REJECTED.

<details>
<summary>Mở mã PlantUML của SD-66</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as A
boundary "Duyệt hoàn tiền" as U
control "Payments\nController" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
A -> U : Đối chiếu yêu cầu, chọn từ chối\nvà nhập lý do
U -> P : POST /api/payments/\nrefunds/{id}/reject
P -> P : Kiểm tra quyền và chi nhánh
alt Thiếu quyền
P --> U : Từ chối truy cập
else Có quyền
P -> H : RejectRefundCommand
activate H
H -> H : Kiểm tra lý do
H -> D : Tra khoản hoàn theo chi nhánh
D --> H : Dữ liệu hiện tại
alt Khoản đã chi
H --> P : Lỗi nghiệp vụ
else Đủ điều kiện
H -> D : Lưu từ chối và nhật ký
D --> H : Đã lưu
H --> P : Đã từ chối
end
deactivate H
P --> U : Kết quả hoặc lỗi
end
U --> A : Hiển thị kết quả
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-67

**Xác nhận đã chi hoàn tiền**

Việc chuyển tiền diễn ra bên ngoài LuxeStay. Máy chủ lưu xác nhận và giữ thông tin người duyệt.

<details>
<summary>Mở mã PlantUML của AD-67</summary>

```plantuml
@startuml
|Quản lý|
start
:Mở chi tiết yêu cầu hoàn tiền;
:Kiểm tra chứng từ, chọn phương thức\nvà nhập mã giao dịch hoặc phiếu chi;
|LuxeStay|
if (Mã chứng từ bị bỏ trống?) then (Có)
:Yêu cầu bổ sung thông tin;
stop
else (Không)
:Tiếp nhận xác nhận;
endif
if (Đúng chi nhánh và có quyền\nPAYMENTS:Approve?) then (Có)
:Tra khoản hoàn theo mã yêu cầu;
else (Không)
:Từ chối thao tác;
stop
endif
if (Có dấu APPROVED, chưa bị\ntừ chối và chưa chi?) then (Có)
:Ghi Completed, phương thức,\nmã chứng từ, thời điểm và nhật ký;
else (Không)
:Báo không đủ điều kiện,\ngiữ nguyên dữ liệu;
stop
endif
|Quản lý|
:Kiểm tra kết quả trên danh sách hoàn tiền;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-67

**Xác nhận đã chi hoàn tiền**

Việc chuyển tiền diễn ra bên ngoài LuxeStay. Máy chủ lưu xác nhận và giữ thông tin người duyệt.

<details>
<summary>Mở mã PlantUML của SD-67</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as A
boundary "Duyệt hoàn tiền" as U
control "Payments\nController" as P
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
A -> U : Kiểm tra chứng từ, chọn phương thức\nvà nhập mã giao dịch hoặc phiếu chi
U -> P : POST /api/payments/\nrefunds/{id}/confirm-payout
P -> P : Kiểm tra quyền và chi nhánh
alt Thiếu quyền
P --> U : Từ chối truy cập
else Có quyền
P -> H : ConfirmRefundPayoutCommand
activate H
H -> H : Kiểm tra mã chứng từ
H -> D : Tra khoản hoàn theo chi nhánh
D --> H : Dữ liệu hiện tại
alt Chưa duyệt, từ chối hoặc đã chi
H --> P : Lỗi nghiệp vụ
else Đủ điều kiện
H -> D : Lưu khoản chi và nhật ký
D --> H : Đã lưu
H --> P : Đã chi hoàn tiền
end
deactivate H
P --> U : Kết quả hoặc lỗi
end
U --> A : Hiển thị kết quả
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-68

**Phát hành hóa đơn cho đơn đặt phòng**

Đã xác nhận API phát hành. Chưa xác nhận nút phát hành riêng. Lỗi gửi thư tự động sau khi lưu không làm mất hóa đơn.

<details>
<summary>Mở mã PlantUML của AD-68</summary>

```plantuml
@startuml
|Nhân viên|
start
:Đối chiếu đơn, bên mua và phí;
|LuxeStay|
:Tra đơn theo phạm vi và kiểm tra hóa đơn;
if (Đơn hợp lệ và chưa có\nhóa đơn Issued?) then (Không)
:Từ chối đơn hủy, vắng mặt\nhoặc báo trùng hóa đơn;
stop
else (Có)
:Tính khoản đã thu, lập dòng phí\nvà bổ sung mã số thuế;
:Lưu hóa đơn Issued;
endif
:Thử gửi thư nếu có địa chỉ nhận;
|Nhân viên|
:Đối chiếu chứng từ trong sổ;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-68

**Phát hành hóa đơn cho đơn đặt phòng**

Đã xác nhận API phát hành. Chưa xác nhận nút phát hành riêng. Lỗi gửi thư tự động sau khi lưu không làm mất hóa đơn.

<details>
<summary>Mở mã PlantUML của SD-68</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên" as P
boundary "Ứng dụng khách" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "Dịch vụ thư" as X
P -> U : Đối chiếu đơn, bên mua và phí
U -> A : POST /api/invoices/issue
activate A
A -> H : IssueOfficialInvoiceCommand
activate H
H -> D : Tra đơn theo phạm vi và kiểm tra hóa đơn
D --> H : Kết quả truy vấn
alt Đơn sai trạng thái hoặc đã phát hành
H --> A : Lỗi nghiệp vụ
A --> U : Từ chối đơn hủy, vắng mặt\nhoặc báo trùng hóa đơn
U --> P : Hiển thị lý do
else Đơn hợp lệ và chưa có\nhóa đơn Issued
H -> D : Lấy khoản thu và cấu hình in
D --> H : Kết quả truy vấn
H -> H : Tính khoản đã thu, lập dòng phí\nvà bổ sung mã số thuế
H -> D : Lưu hóa đơn Issued
D --> H : Đã lưu
opt Có địa chỉ và dịch vụ thư
H -> X : Thử gửi hóa đơn
X --> H : Kết quả gửi
end
H --> A : Chi tiết hóa đơn và giao dịch
A --> U : Chi tiết hóa đơn và giao dịch
U --> P : Chi tiết hóa đơn và giao dịch
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-69

**Tải hóa đơn PDF và tra cứu bằng mã QR**

QR phục vụ tra cứu đơn. Nếu thiếu cả hai mã, nhân viên cần xác minh dữ liệu trước khi giao hóa đơn.

<details>
<summary>Mở mã PlantUML của AD-69</summary>

```plantuml
@startuml
|Nhân viên|
start
:Chọn đơn và tải PDF;
|LuxeStay|
:Tìm hóa đơn theo đơn và chi nhánh;
if (Có hóa đơn trong phạm vi?) then (Không)
:Không trả tệp PDF;
stop
else (Có)
:Bổ sung mã số thuế nếu thiếu\nvà chọn mã tra cứu hoặc mã xác nhận;
:Kết xuất hóa đơn PDF;
endif

|Nhân viên|
:Kiểm tra tổng tiền và quét QR;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-69

**Tải hóa đơn PDF và tra cứu bằng mã QR**

QR phục vụ tra cứu đơn. Nếu thiếu cả hai mã, nhân viên cần xác minh dữ liệu trước khi giao hóa đơn.

<details>
<summary>Mở mã PlantUML của SD-69</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên" as P
boundary "Sổ hóa đơn" as U
control "Web API" as A
control "Truy vấn và\nReportExportService" as H
database "PostgreSQL" as D
P -> U : Chọn đơn và tải PDF
U -> A : GET /api/reports/reservations/\n{reservationId}/invoice.pdf
activate A
A -> H : ExportReservationInvoicePdfQuery
activate H
H -> D : Tìm hóa đơn theo đơn và chi nhánh
D --> H : Kết quả truy vấn
alt Không tìm thấy hóa đơn
H --> A : Lỗi nghiệp vụ
A --> U : Không trả tệp PDF
U --> P : Hiển thị lý do
else Có hóa đơn trong phạm vi
H -> D : Đọc mã tra cứu và cấu hình in
D --> H : Kết quả truy vấn
H -> H : Bổ sung mã số thuế nếu thiếu\nvà chọn mã tra cứu hoặc mã xác nhận
H -> H : Kết xuất hóa đơn PDF
H --> A : Tệp PDF
A --> U : Tệp PDF
U --> P : Tệp PDF
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-70

**Gửi hóa đơn đến email của khách**

Kết quả gửi thành công chưa xác nhận khách đã nhận thư. SMTP bị tắt có thể trả kết quả gửi thất bại.

<details>
<summary>Mở mã PlantUML của AD-70</summary>

```plantuml
@startuml
|Nhân viên|
start
:Kiểm tra địa chỉ và chọn gửi;
|LuxeStay|
:Tra cứu hóa đơn và đơn được phép xem;
if (Địa chỉ nhận hợp lệ?) then (Không)
:Báo địa chỉ sai, dừng gửi;
stop
else (Có)
:Chuẩn bị nội dung và thử tạo PDF;
:Gửi thư kèm PDF nếu có;
endif
if (Gửi thành công?) then (Không)
:Báo gửi thất bại;
stop
else (Có)
:Trả cờ có tệp đính kèm;
endif
|Nhân viên|
:Kiểm tra kết quả gửi;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-70

**Gửi hóa đơn đến email của khách**

Kết quả gửi thành công chưa xác nhận khách đã nhận thư. SMTP bị tắt có thể trả kết quả gửi thất bại.

<details>
<summary>Mở mã PlantUML của SD-70</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên" as P
boundary "Cửa sổ in" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
participant "Dịch vụ PDF\nvà thư" as X
P -> U : Kiểm tra địa chỉ và chọn gửi
U -> A : POST /api/invoices/send-email
activate A
A -> H : SendInvoiceEmailCommand
activate H
H -> D : Tra cứu hóa đơn và đơn được phép xem
D --> H : Kết quả truy vấn
alt Địa chỉ không hợp lệ
H --> A : Lỗi nghiệp vụ
A --> U : Báo địa chỉ sai, dừng gửi
U --> P : Hiển thị lý do
else Địa chỉ nhận hợp lệ
H -> H : Chuẩn bị nội dung thư
H -> X : Thử tạo PDF
X --> H : Tệp hoặc lỗi tạo PDF
H -> X : SendInvoiceEmailAsync(…)
X --> H : Kết quả gửi qua SMTP
H --> A : Trạng thái gửi và đính kèm
A --> U : Trạng thái gửi và đính kèm
U --> P : Trạng thái gửi và đính kèm
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-76

**Tra cứu sổ hóa đơn và công nợ tháng**

Truy vấn danh sách dùng bộ lọc riêng. Đổi từ khóa tìm kiếm không thay đổi kỳ tổng hợp công nợ.

<details>
<summary>Mở mã PlantUML của AD-76</summary>

```plantuml
@startuml
|Nhân viên|
start
:Chọn tháng, năm và chi nhánh;
|LuxeStay|
:Kiểm tra tháng và năm tổng hợp;
if (Tháng 1–12 và năm 2000–2100?) then (Không)
:Báo kỳ công nợ không hợp lệ;
stop
else (Có)
:Nhóm theo trạng thái và thời điểm\nphát hành trong tháng;
:Tính tổng đã lập, đã thu, còn nợ\nvà đếm riêng hóa đơn hủy;
endif
:Lấy danh sách theo bộ lọc;
if (Có kết quả?) then (Không)
|Nhân viên|
:Bỏ lọc và kiểm tra phạm vi;
stop
else (Có)
endif
|Nhân viên|
:Lọc và đối chiếu từng chứng từ;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-76

**Tra cứu sổ hóa đơn và công nợ tháng**

Truy vấn danh sách dùng bộ lọc riêng. Đổi từ khóa tìm kiếm không thay đổi kỳ tổng hợp công nợ.

<details>
<summary>Mở mã PlantUML của SD-76</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Nhân viên" as P
boundary "Sổ hóa đơn" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Chọn tháng, năm và chi nhánh
U -> A : GET /api/invoices/ar-summary
activate A
A -> H : GetMonthlyArSummaryQuery
activate H
H -> H : Kiểm tra tháng và năm tổng hợp
alt Tháng hoặc năm ngoài giới hạn
H --> A : Lỗi nghiệp vụ
A --> U : Báo kỳ công nợ không hợp lệ
U --> P : Hiển thị lý do
else Tháng 1–12 và năm 2000–2100
H -> D : Nhóm hóa đơn tháng theo trạng thái
D --> H : Kết quả truy vấn
H -> H : Nhóm theo trạng thái và thời điểm\nphát hành trong tháng
H -> H : Tính tổng đã lập, đã thu, còn nợ\nvà đếm riêng hóa đơn hủy
H --> A : Tổng hợp công nợ tháng
A --> U : Tổng hợp công nợ tháng
deactivate H
U -> A : GET /api/invoices
A -> H : GetInvoicesQuery
H -> D : Lọc và phân trang hóa đơn
D --> H : Kết quả truy vấn
H --> A : Trang hóa đơn
A --> U : Danh sách
opt Chọn một hóa đơn
U -> A : GET /api/invoices/{id}
A -> H : GetInvoiceByIdQuery
H -> D : Tra chi tiết và giao dịch
D --> H : Kết quả truy vấn
H --> A : Chi tiết hóa đơn
A --> U : Dòng phí và giao dịch
end
U --> P : Tổng hợp công nợ tháng
end
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-74

**Theo dõi công suất và doanh thu chi nhánh**

Lượt ở trong ngày tính một đêm. Đơn hủy, chờ thanh toán hoặc vắng mặt bị loại khỏi số đêm bán.

<details>
<summary>Mở mã PlantUML của AD-74</summary>

```plantuml
@startuml
|Quản lý|
start
:Chọn chi nhánh, kỳ và hạng phòng;
|LuxeStay|
:Xác định phạm vi và kiểm tra kỳ;
if (Ngày đầu không sau ngày cuối?) then (Không)
:Báo kỳ không hợp lệ;
stop
else (Có)
:Đếm phòng và phân bổ doanh thu\ntheo đêm bán thuộc kỳ;
:Tính công suất, ADR và RevPAR;
endif
:Tổng hợp doanh thu theo ngày;
|Quản lý|
:So sánh chỉ số với biểu đồ ngày;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-74

**Theo dõi công suất và doanh thu chi nhánh**

Lượt ở trong ngày tính một đêm. Đơn hủy, chờ thanh toán hoặc vắng mặt bị loại khỏi số đêm bán.

<details>
<summary>Mở mã PlantUML của SD-74</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as P
boundary "Báo cáo" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Chọn chi nhánh, kỳ và hạng phòng
U -> A : GET /api/reports/pms-kpi
activate A
A -> H : GetPmsKpiQuery
activate H
H -> H : Xác định phạm vi và kiểm tra kỳ
alt Ngày bắt đầu sau ngày kết thúc
H --> A : Lỗi nghiệp vụ
A --> U : Báo kỳ không hợp lệ
U --> P : Hiển thị lý do
else Ngày đầu không sau ngày cuối
H -> D : Đếm phòng và lấy đơn theo kỳ
D --> H : Kết quả truy vấn
H -> H : Đếm phòng và phân bổ doanh thu\ntheo đêm bán thuộc kỳ
H -> H : Tính công suất, ADR và RevPAR
H --> A : Chỉ số kinh doanh
A --> U : Chỉ số kinh doanh
deactivate H
U -> A : GET /api/reports/\nrevenue-summary
A -> H : GetRevenueSummaryQuery
H -> D : Đọc lưu trú và thanh toán
D --> H : Kết quả truy vấn
H --> A : Chuỗi doanh thu ngày
A --> U : Dữ liệu biểu đồ
U --> P : Chỉ số kinh doanh
end
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-75

**So sánh hiệu quả giữa các chi nhánh**

Xếp hạng diễn ra trên giao diện. Cần xem thêm dữ liệu để xác định nguyên nhân chênh lệch.

<details>
<summary>Mở mã PlantUML của AD-75</summary>

```plantuml
@startuml
|Chủ cơ sở|
start
:Chọn kỳ so sánh toàn chuỗi;
|LuxeStay|
:Kiểm tra phạm vi toàn chuỗi và kỳ;
if (Có quyền toàn chuỗi\nvà kỳ hợp lệ?) then (Không)
:Từ chối truy vấn toàn chuỗi;
stop
else (Có)
:Tổng hợp phòng, đơn và khoản thu\ntừng chi nhánh được phép;
:Tính ADR, RevPAR và công suất\ncủa từng nơi và cả chuỗi;
endif

|Chủ cơ sở|
:Sắp xếp theo RevPAR\nvà đối chiếu công suất;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-75

**So sánh hiệu quả giữa các chi nhánh**

Xếp hạng diễn ra trên giao diện. Cần xem thêm dữ liệu để xác định nguyên nhân chênh lệch.

<details>
<summary>Mở mã PlantUML của SD-75</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Chủ cơ sở" as P
boundary "Toàn chuỗi" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Chọn kỳ so sánh toàn chuỗi
U -> A : GET /api/reports/group-analytics
activate A
A -> H : GetGroupAnalyticsQuery
activate H
H -> H : Kiểm tra phạm vi toàn chuỗi và kỳ
alt Sai phạm vi hoặc kỳ báo cáo
H --> A : Lỗi nghiệp vụ
A --> U : Từ chối truy vấn toàn chuỗi
U --> P : Hiển thị lý do
else Có quyền toàn chuỗi\nvà kỳ hợp lệ
H -> D : Lấy chi nhánh, phòng, đơn và thu
D --> H : Kết quả truy vấn
H -> H : Tổng hợp phòng, đơn và khoản thu\ntừng chi nhánh được phép
H -> H : Tính ADR, RevPAR và công suất\ncủa từng nơi và cả chuỗi
H --> A : Chỉ số chuỗi và từng chi nhánh
A --> U : Chỉ số chuỗi và từng chi nhánh
U --> P : Chỉ số chuỗi và từng chi nhánh
end
deactivate H
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## AD-77

**Xuất báo cáo doanh thu ra tệp**

Cả ba lệnh xuất bỏ qua bộ lọc hạng phòng. CSV liệt kê đơn theo trạng thái, cần kiểm tra phạm vi trước khi so với KPI.

<details>
<summary>Mở mã PlantUML của AD-77</summary>

```plantuml
@startuml
|Quản lý|
start
:Chọn phạm vi, kỳ và định dạng;
|LuxeStay|
:Xác định phạm vi báo cáo;
if (Có quyền đọc báo cáo?) then (Không)
:Báo lỗi tải tệp;
stop
else (Có)
:Lấy dữ liệu theo kỳ và phạm vi;
:Tạo tệp CSV, Excel hoặc PDF;
endif

|Quản lý|
:Mở tệp và đối chiếu kỳ, số liệu;
stop
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

## SD-77

**Xuất báo cáo doanh thu ra tệp**

Cả ba lệnh xuất bỏ qua bộ lọc hạng phòng. CSV liệt kê đơn theo trạng thái, cần kiểm tra phạm vi trước khi so với KPI.

<details>
<summary>Mở mã PlantUML của SD-77</summary>

```plantuml
@startuml
hide footbox
autonumber "<b>[00]</b>"

actor "Quản lý" as P
boundary "Báo cáo" as U
control "Web API" as A
control "Xử lý nghiệp vụ" as H
database "PostgreSQL" as D
P -> U : Chọn phạm vi, kỳ và định dạng
U -> A : GET /api/reports/\nexport-csv, export-excel\nhoặc export-pdf
activate A
alt Thiếu quyền REPORTS
A --> U : Từ chối truy cập
U --> P : Báo lỗi tải tệp
else Có quyền đọc
alt CSV
A -> H : ExportReportCsvQuery
else Excel
A -> H : ExportReportExcelQuery
else PDF
A -> H : ExportReportPdfQuery
end
activate H
H -> H : Xác định phạm vi báo cáo
H -> D : Đọc dữ liệu báo cáo theo kỳ
D --> H : Kết quả truy vấn
H -> H : Định dạng dữ liệu
H -> H : Tạo tệp CSV, Excel hoặc PDF
H --> A : Tệp báo cáo
deactivate H
A --> U : Tệp báo cáo
U --> P : Tệp báo cáo
end
deactivate A
@enduml
```

</details>

[Đầu danh mục](#danh-mục)

---

[Danh mục báo cáo](README.md)
