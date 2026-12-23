# 35A. Bộ 73 ca kiểm thử nghiệp vụ

Các ca dưới đây ở **trạng thái thiết kế**. Mỗi lần thực hiện cần ghi mã ca, phiên bản, môi trường, thời gian, kết quả quan sát, bằng chứng và mã lỗi nếu có. Chỉ dùng dữ liệu giả lập và môi trường thử được phép. Mỗi kịch bản độc lập phải bắt đầu từ đúng điều kiện đã nêu.

[Tra theo nhóm nghiệp vụ](33A-Truy-vet.md) · [Kết quả kiểm thử](35-Kiem-thu.md) · [Nhật ký Playwright](35B-Playwright.md)

## UCD-01

**Đối tác và thuê bao**

### TC-01

**Đăng ký đối tác và mở cơ sở đầu tiên** · [UC-01](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L113) · US-1.0 · Chủ cơ sở

**Điều kiện.** Người đăng ký có thông tin liên hệ và địa chỉ cơ sở.

1. Chủ cơ sở điền tên doanh nghiệp, thông tin liên hệ và tên cơ sở lưu trú.
2. Người đăng ký chọn tỉnh, xã hoặc phường và xác định địa điểm trên bản đồ.
3. Máy chủ đối chiếu địa chỉ, tạo doanh nghiệp và chi nhánh đầu tiên, rồi gán vai trò chủ cơ sở.
4. Hệ thống khởi tạo thuê bao Basic và đặt giờ nhận phòng lúc 14 giờ, trả phòng lúc 12 giờ, đệm dọn phòng 30 phút.

**Kết quả cần kiểm tra**

- Hồ sơ mới hợp lệ sinh doanh nghiệp, cơ sở MAIN, quyền Owner toàn doanh nghiệp và thuê bao Basic.
- Phường hoặc xã sai tỉnh trả lỗi ERR_INVALID_WARD và không lưu cơ sở.
- Email đã dùng và mật khẩu sai khi chưa đăng nhập dẫn đến HTTP 409.

**Trạng thái sau thao tác.** Chủ cơ sở được gán quyền trong doanh nghiệp. Cờ công bố của chi nhánh đầu tiên được đặt thành đúng. Việc hiển thị trên cổng tìm kiếm cần kiểm tra riêng.

**Ngoại lệ.** Nếu xã hoặc phường không thuộc tỉnh đã chọn, hệ thống từ chối hồ sơ. • Nếu email đã tồn tại và thông tin xác thực không khớp, hệ thống yêu cầu đăng nhập.

[AD-01](33B-So-do.md#ad-01) và [SD-01](33B-So-do.md#sd-01) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-02

**Tạm đình chỉ hoặc kích hoạt lại doanh nghiệp** · [UC-02](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L39) · US-1.0a · Quản trị viên nền tảng

**Điều kiện.** Tài khoản có vai trò SuperAdmin và doanh nghiệp có trong danh sách quản trị.

1. Quản trị viên tìm doanh nghiệp và kiểm tra trạng thái hiện tại.
2. Với doanh nghiệp đang hoạt động, quản trị viên chọn Tạm đình chỉ. Với doanh nghiệp đã đình chỉ, quản trị viên chọn Kích hoạt lại.
3. Sau khi người dùng xác nhận, máy chủ lưu trạng thái đích và ghi nhận lý do thay đổi.

**Kết quả cần kiểm tra**

- SuperAdmin xác nhận đình chỉ hoặc kích hoạt lại thì Status phản ánh lựa chọn.
- Mã doanh nghiệp không tồn tại trả HTTP 404.
- Người dùng đã đăng nhập thiếu vai trò SuperAdmin bị từ chối với HTTP 403.

**Trạng thái sau thao tác.** Danh sách phản ánh trạng thái mới. Cần đối chiếu thêm kết quả tìm phòng và khả năng giữ chỗ sau khi đình chỉ.

**Ngoại lệ.** Nếu doanh nghiệp không còn tồn tại, máy chủ báo không tìm thấy. • Tài khoản ngoài nhóm quản trị nền tảng không được đổi trạng thái.

[AD-02](33B-So-do.md#ad-02) và [SD-02](33B-So-do.md#sd-02) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-03

**Duyệt hoặc gỡ công bố chi nhánh** · [UC-03](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L39) · US-1.0a · Quản trị viên nền tảng

**Điều kiện.** Quản trị viên đã chọn doanh nghiệp và xác định đúng cơ sở cần xử lý.

1. Quản trị viên mở danh sách chi nhánh và xem tình trạng công bố.
2. Quản trị viên chọn công bố hoặc gỡ công bố, rồi xác nhận quyết định.
3. Máy chủ tìm chi nhánh theo mã định danh, cập nhật cờ công bố và ghi nhận giá trị cũ, mới.

**Kết quả cần kiểm tra**

- SuperAdmin xác nhận công bố hoặc gỡ công bố thì IsPublished phản ánh lựa chọn.
- Mã chi nhánh không tồn tại trả HTTP 404.
- Người dùng đã đăng nhập thiếu vai trò SuperAdmin bị từ chối với HTTP 403.

**Trạng thái sau thao tác.** Trạng thái công bố được cập nhật. Khả năng đặt phòng còn phụ thuộc vào giá và tồn phòng theo ngày.

**Ngoại lệ.** Chi nhánh không còn tồn tại khiến yêu cầu dừng lại. • US-1.0 yêu cầu kiểm tra địa chỉ, tọa độ và giá. Riêng lệnh duyệt chưa thể hiện đầy đủ các kiểm tra đó.

[AD-03](33B-So-do.md#ad-03) và [SD-03](33B-So-do.md#sd-03) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-04

**Khởi tạo giao dịch nâng cấp thuê bao** · [UC-04](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/SubscriptionsController.cs#L71) · US-1.0a · Chủ cơ sở

**Điều kiện.** Người thao tác có quyền đọc và cập nhật thuê bao trong doanh nghiệp đang chọn.

1. Chủ cơ sở so sánh hạn mức của gói hiện tại với các gói được chào bán.
2. Chủ cơ sở chọn gói và chu kỳ thanh toán, sau đó yêu cầu nâng cấp.
3. Máy chủ tính tiền và tạo giao dịch chờ thanh toán. Màn hình hiển thị mã VietQR, tài khoản nhận và nội dung chuyển khoản.
4. Chủ cơ sở kiểm tra lại thông tin. Màn hình định kỳ tra cứu kết quả giao dịch.

**Kết quả cần kiểm tra**

- Khởi tạo hợp lệ sinh giao dịch Pending có mã tham chiếu, số tiền theo gói và chu kỳ.
- Giao dịch không còn Pending bị từ chối cấp VietQR với HTTP 409.
- Ngoài môi trường phát triển, thiếu tài khoản nhận dẫn đến HTTP 422.

**Trạng thái sau thao tác.** Giao dịch có mã tham chiếu riêng. Việc tạo mã QR chưa xác nhận doanh nghiệp đã trả tiền.

**Ngoại lệ.** Thiếu ngữ cảnh doanh nghiệp làm yêu cầu bị từ chối. • Nếu không tải được mã QR, người dùng cần đối chiếu trạng thái giao dịch trước khi tạo yêu cầu mới.

[AD-04](33B-So-do.md#ad-04) và [SD-04](33B-So-do.md#sd-04) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-05

**Xác nhận khoản thanh toán thuê bao** · [UC-05](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformTenantsController.cs#L113) · US-1.0a · Quản trị viên nền tảng

**Điều kiện.** Quản trị viên đã đối soát khoản tiền thực nhận với giao dịch nâng cấp đang chờ.

1. Quản trị viên mở phần giám sát giao dịch thuê bao và chọn giao dịch đã đối soát.
2. Quản trị viên xác nhận thanh toán theo mã giao dịch.
3. Máy chủ kiểm tra trạng thái, đánh dấu giao dịch hoàn tất, cập nhật gói và ghi nhật ký.
4. Quản trị viên đối chiếu gói có hiệu lực với yêu cầu nâng cấp.

**Kết quả cần kiểm tra**

- Xác nhận Pending chuyển khoản thu sang Completed và thuê bao sang Active với chu kỳ đã chọn.
- Xác nhận lại khoản Completed trả kết quả hiện tại và giữ nguyên kỳ hạn.
- Trạng thái khác trả ERR_PAYMENT_INVALID_STATE.

**Trạng thái sau thao tác.** Thuê bao chuyển sang trạng thái hoạt động theo gói đã xác nhận. Ca này mô tả xác nhận thủ công.

**Ngoại lệ.** Yêu cầu lặp cho giao dịch đã hoàn tất trả về kết quả hiện có. • Máy chủ từ chối giao dịch ở trạng thái khác ngoài chờ hoặc đã hoàn tất.

[AD-05](33B-So-do.md#ad-05) và [SD-05](33B-So-do.md#sd-05) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-06

**Theo dõi sức khỏe và truy vết sự cố** · [UC-06](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PlatformMonitoringController.cs#L33) · US-1.0a · Quản trị viên nền tảng

**Điều kiện.** Tài khoản SuperAdmin đã đăng nhập. Đây là chức năng bổ sung cho nhóm quản trị nền tảng.

1. Quản trị viên mở trung tâm giám sát và xem tình trạng các dịch vụ.
2. Khi gặp lỗi, quản trị viên chọn khoảng thời gian và nhập mã liên kết yêu cầu (CorrelationId) nếu có.
3. Quản trị viên mở chuỗi sự kiện để đối chiếu thời điểm và thành phần ghi nhận lỗi.

**Kết quả cần kiểm tra**

- Khi Loki gián đoạn, kết quả ghi nhận LokiAvailable bằng false và vẫn xét sự kiện trong bộ đệm.
- Cửa sổ truy vấn được giới hạn từ 5 đến 1.440 phút với tối đa 200 chuỗi.
- Tài khoản đã đăng nhập ngoài SuperAdmin bị từ chối đọc truy vết.

**Trạng thái sau thao tác.** Quản trị viên xác định được các sự kiện liên quan hoặc giới hạn của dữ liệu truy vết. Quyền đọc nhật ký khác với quyền gửi lỗi từ trình duyệt.

**Ngoại lệ.** Nếu Loki không sẵn sàng, giao diện thông báo phạm vi dữ liệu trong bộ đệm WebAPI. • Khi bộ lọc không có kết quả, người dùng có thể bỏ mã yêu cầu hoặc mở rộng cửa sổ đến 24 giờ.

[AD-06](33B-So-do.md#ad-06) và [SD-06](33B-So-do.md#sd-06) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

### TC-07

**Cấp quyền hỗ trợ có thời hạn** · [UC-07](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/TenantsController.cs#L63) · US-1.0a · Chủ cơ sở

**Điều kiện.** Người dùng có quyền cập nhật thuê bao và đã xác định nhu cầu hỗ trợ.

1. Chủ cơ sở mở trang cấp quyền hỗ trợ và chọn phạm vi chỉ đọc hoặc chẩn đoán.
2. Chủ cơ sở ghi lý do và thời hạn cho phép truy cập.
3. Hệ thống tính thời điểm hết hạn và lưu quyết định cấp quyền cùng nhật ký.
4. Chủ cơ sở kiểm tra trạng thái quyền đã cấp và có thể thu hồi trước hạn.

**Kết quả cần kiểm tra**

- Chấp nhận READ_ONLY hoặc DIAGNOSTIC với SuperAdmin đang hoạt động, lý do 5–500 ký tự và thời hạn 15 phút đến 72 giờ.
- Người nhận không phải SuperAdmin bị từ chối.
- Quyền đã thu hồi hoặc hết hạn không cho phép truy cập bằng mã đã cấp.

**Trạng thái sau thao tác.** Quản trị viên nền tảng chỉ được hỗ trợ theo phạm vi và khoảng thời gian đã cấp.

**Ngoại lệ.** Máy chủ từ chối phạm vi ngoài danh sách cho phép. • Quyền đã hết hạn hoặc bị thu hồi không còn hiệu lực.

[AD-07](33B-So-do.md#ad-07) và [SD-07](33B-So-do.md#sd-07) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-01)

## UCD-02

**Tài khoản và xác thực**

### TC-08

**Tạo tài khoản khách bằng email** · [UC-08](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L53) · US-1.1 · Khách đặt phòng

**Điều kiện.** Khách có địa chỉ email để nhận thư xác nhận.

1. Khách chọn đăng ký bằng email rồi nhập họ tên, email và mật khẩu hai lần.
2. Giao diện kiểm tra thông tin và gửi hồ sơ mà chưa yêu cầu số điện thoại.
3. Máy chủ tạo tài khoản khách, phát hành liên kết xác nhận có hiệu lực 30 phút và yêu cầu gửi thư.
4. Khách mở liên kết để xác nhận email.

**Kết quả cần kiểm tra**

- Đăng ký bằng email mới tạo Customer chưa xác nhận email và phát hành liên kết 30 phút.
- Email trùng bị từ chối với HTTP 409.
- Mã hết hạn trả ERR_INVALID_TOKEN. Mã hợp lệ dùng lại sau xác nhận giữ nguyên thời điểm xác nhận.

**Trạng thái sau thao tác.** Tài khoản khách được lưu. Trạng thái xác nhận email và số điện thoại được quản lý riêng.

**Ngoại lệ.** Nếu email đã có tài khoản, hệ thống báo trùng. • Nếu gửi thư thất bại, tài khoản đã tạo có thể vẫn chưa xác nhận email.

[AD-08](33B-So-do.md#ad-08) và [SD-08](33B-So-do.md#sd-08) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

### TC-09

**Xác thực số điện thoại bằng SMS** · [UC-09](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L181) · US-1.1 · Khách đặt phòng

**Điều kiện.** Khách có thể nhận tin nhắn và dịch vụ Firebase đang sẵn sàng.

1. Khách chọn đăng ký bằng điện thoại hoặc xác minh số cho tài khoản đang dùng.
2. Khách nhập số điện thoại, yêu cầu gửi mã và điền sáu chữ số nhận được.
3. Firebase xác minh mã. Máy chủ kiểm tra thông tin xác thực do Firebase cấp trước khi ghi số và thời điểm xác minh.
4. Nếu chưa đăng nhập, khách được nhận diện theo số điện thoại hoặc được tạo tài khoản mới khi chưa có tài khoản phù hợp.

**Kết quả cần kiểm tra**

- Khách chưa đăng nhập có số mới hợp lệ được tạo tài khoản và nhận phiên.
- Liên kết số thuộc tài khoản khác trả ERR_PHONE_ALREADY_EXISTS.
- Token Firebase hết hạn hoặc thiếu số bị từ chối trước khi thay đổi dữ liệu.

**Trạng thái sau thao tác.** Tài khoản được xác định có số điện thoại đã xác minh qua luồng SMS.

**Ngoại lệ.** Khi liên kết với tài khoản hiện tại, số đã thuộc tài khoản khác sẽ bị từ chối. • Thông tin xác thực hết hạn hoặc dịch vụ gián đoạn khiến bước xác minh chưa hoàn thành.

[AD-09](33B-So-do.md#ad-09) và [SD-09](33B-So-do.md#sd-09) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

### TC-10

**Đăng nhập bằng mật khẩu và chọn thời gian ghi nhớ** · [UC-10](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L134) · US-1.2 · Khách hoặc nhân sự cơ sở

**Điều kiện.** Tài khoản đang hoạt động, đã có mật khẩu và không bị khóa tạm thời.

1. Người dùng nhập email, tên đăng nhập hoặc số điện thoại cùng mật khẩu.
2. Người dùng chọn có ghi nhớ phiên hay không. Máy chủ đối chiếu tài khoản và mật khẩu.
3. Nếu thành công, trình duyệt lưu thông tin phiên trong bộ nhớ cục bộ khi ghi nhớ, hoặc bộ nhớ theo phiên khi bỏ chọn.

**Kết quả cần kiểm tra**

- Lần sai thứ năm kích hoạt khóa 15 phút. Trong thời hạn khóa, mật khẩu đúng cũng bị từ chối.
- Khi chọn ghi nhớ, mã làm mới có hạn 30 ngày và lưu trong localStorage. Khi bỏ chọn, hạn là một ngày và lưu trong sessionStorage.

**Trạng thái sau thao tác.** Mã làm mới có hạn 30 ngày nếu ghi nhớ và một ngày nếu bỏ chọn. Điều kiện xác minh khi vào từng màn hình cần kiểm tra riêng.

**Ngoại lệ.** Sau năm lần sai mật khẩu, tài khoản bị khóa tạm thời 15 phút. • Nếu số điện thoại dẫn đến nhiều tài khoản và không thể xác định một tài khoản duy nhất, người dùng cần dùng định danh khác.

[AD-10](33B-So-do.md#ad-10) và [SD-10](33B-So-do.md#sd-10) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

### TC-11

**Đăng nhập bằng tài khoản Google** · [UC-11](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L150) · US-1.2 · Khách đặt phòng

**Điều kiện.** Khách có tài khoản Google và cổng đăng nhập đã cấu hình dịch vụ Google.

1. Khách chọn Tiếp tục với Google và chọn tài khoản.
2. Máy chủ xác minh thông tin định danh do Google cấp, rồi tìm liên kết đã lưu.
3. Nếu chưa có liên kết, hệ thống đối chiếu email để gắn với tài khoản hiện có hoặc tạo tài khoản khách.
4. Trình duyệt nhận phiên đăng nhập và chuyển đến màn hình dành cho người dùng.

**Kết quả cần kiểm tra**

- Khi chưa có liên kết nhưng email đã thuộc tài khoản hoạt động, hệ thống liên kết tài khoản đó và không tạo thêm khách.
- Mã Google hết hạn hoặc tài khoản vô hiệu hóa không được cấp phiên.

**Trạng thái sau thao tác.** Khách có phiên đăng nhập gắn với định danh Google. Việc xác minh điện thoại là bước riêng.

**Ngoại lệ.** Thông tin xác thực không hợp lệ hoặc hết hạn khiến đăng nhập dừng lại. • Tài khoản bị vô hiệu hóa không được cấp phiên mới.

[AD-11](33B-So-do.md#ad-11) và [SD-11](33B-So-do.md#sd-11) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

### TC-15

**Đặt lại mật khẩu qua liên kết email** · [UC-15](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L305) · US-1.4 · Người dùng quên mật khẩu

**Điều kiện.** Người dùng còn truy cập được hộp thư đã đăng ký.

1. Người dùng chọn khôi phục qua email và gửi địa chỉ đăng ký.
2. Nếu có tài khoản đang hoạt động, hệ thống yêu cầu gửi liên kết đặt lại mật khẩu.
3. Người dùng mở liên kết, nhập và xác nhận mật khẩu mới.
4. Máy chủ kiểm tra liên kết với tài khoản, lưu mật khẩu mới và thu hồi các mã làm mới còn hiệu lực.

**Kết quả cần kiểm tra**

- Email không tồn tại và email đang hoạt động nhận cùng thông báo trên màn hình. Chỉ tài khoản hoạt động được yêu cầu gửi thư.
- Sau khi đổi mật khẩu thành công, dùng lại liên kết cũ bị từ chối và mã làm mới trước đó không thể gia hạn phiên.

**Trạng thái sau thao tác.** Người dùng có thể đăng nhập bằng mật khẩu mới. Phiên trước đó không thể dùng mã cũ để gia hạn.

**Ngoại lệ.** Liên kết đã dùng hoặc hết hiệu lực bị từ chối. • Nếu tài khoản đã bị khóa, hệ thống dừng quá trình đặt lại.

[AD-15](33B-So-do.md#ad-15) và [SD-15](33B-So-do.md#sd-15) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

### TC-16

**Khôi phục mật khẩu qua tin nhắn** · [UC-16](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AuthController.cs#L345) · US-1.4 · Người dùng quên mật khẩu

**Điều kiện.** Người dùng đang giữ số điện thoại gắn với tài khoản hoạt động.

1. Người dùng chọn khôi phục qua điện thoại, nhập số và yêu cầu mã SMS.
2. Người dùng xác thực mã với Firebase rồi nhập mật khẩu mới.
3. Máy chủ kiểm tra kết quả xác thực, tìm tài khoản theo các cách viết tương đương của số điện thoại và cập nhật mật khẩu.

**Kết quả cần kiểm tra**

- Khi chỉ một tài khoản hoạt động khớp số, hệ thống đặt mật khẩu mới, ghi nhận xác minh điện thoại nếu thiếu, xóa khóa tạm và thu hồi mã làm mới.
- Nếu nhiều tài khoản hoạt động trùng số, chỉ tiếp tục khi có đúng một tài khoản đã xác minh số. Không có tài khoản phù hợp cũng bị từ chối.

**Trạng thái sau thao tác.** Mật khẩu được thay và các mã làm mới cũ bị thu hồi. Khi chỉ có một tài khoản hoạt động khớp số, mã nguồn cho phép ghi nhận mốc xác minh ngay trong lần đặt lại này.

**Ngoại lệ.** Nếu không tìm thấy tài khoản hoặc không thể phân biệt các tài khoản trùng số, hệ thống dừng lại. • Nếu phiên xác thực hết hạn, người dùng cần xác thực lại số điện thoại.

[AD-16](33B-So-do.md#ad-16) và [SD-16](33B-So-do.md#sd-16) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-02)

## UCD-03

**Chi nhánh và phân quyền**

### TC-12

**Thêm chi nhánh trong chuỗi** · [UC-12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PropertiesController.cs#L52) · US-1.3 · Chủ cơ sở

**Điều kiện.** Doanh nghiệp còn hạn mức và người thao tác có quyền tạo chi nhánh.

1. Chủ cơ sở nhập tên, mã chi nhánh và tên dùng trong đường dẫn công khai.
2. Chủ cơ sở khai báo địa chỉ, vị trí và giờ nhận, trả phòng.
3. Máy chủ kiểm tra hạn mức và tính duy nhất của mã, đường dẫn rồi lưu chi nhánh.
4. Hệ thống khởi tạo dữ liệu hạng phòng, phòng và giá ban đầu.

**Kết quả cần kiểm tra**

- Khi bỏ trống hai mốc giờ, chi nhánh nhận phòng lúc 14 giờ, trả phòng lúc 12 giờ và có các phòng ban đầu 101, 102, 103.
- Mã trùng trong doanh nghiệp hoặc đường dẫn đã được sử dụng gây xung đột và không tạo chi nhánh.

**Trạng thái sau thao tác.** Chi nhánh thuộc doanh nghiệp đã chọn. Nếu yêu cầu bỏ trống giờ, mã nguồn dùng 14 giờ nhận và 12 giờ trả, khác mốc 12 giờ nhận trong US-1.3.

**Ngoại lệ.** Mã đã dùng trong chuỗi hoặc đường dẫn đã tồn tại khiến yêu cầu bị từ chối. • Khi vượt hạn mức, chủ cơ sở cần xem lại gói thuê bao.

[AD-12](33B-So-do.md#ad-12) và [SD-12](33B-So-do.md#sd-12) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

### TC-13

**Quy định giờ lưu trú và thời gian dọn phòng** · [UC-13](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PropertiesController.cs#L87) · US-1.3 · Chủ cơ sở

**Điều kiện.** Người thao tác đã chọn chi nhánh và có quyền cập nhật chính sách tại đó.

1. Chủ cơ sở mở chính sách và đọc giờ nhận, trả phòng hiện hành.
2. Chủ cơ sở điều chỉnh giờ cùng số phút cần để dọn phòng giữa hai lượt khách.
3. Hệ thống kiểm tra phạm vi chi nhánh và giá trị thời gian đệm trước khi lưu.
4. Chủ cơ sở mở lại cấu hình để đối chiếu thông tin.

**Kết quả cần kiểm tra**

- Thời gian đệm 29 phút bị từ chối, còn 30 phút được chấp nhận khi các trường khác hợp lệ.
- Nếu mã chi nhánh trong tiêu đề yêu cầu khác mã trên đường dẫn, bộ xử lý trả ERR_CONTEXT_MISMATCH và giữ nguyên chính sách.

**Trạng thái sau thao tác.** Chính sách mới được lưu cho chi nhánh đã chọn.

**Ngoại lệ.** Thời gian đệm dưới 30 phút không hợp lệ. • Nếu chi nhánh trong yêu cầu khác với chi nhánh đang làm việc, máy chủ từ chối cập nhật.

[AD-13](33B-So-do.md#ad-13) và [SD-13](33B-So-do.md#sd-13) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

### TC-14

**Cấu hình tài khoản nhận tiền của chi nhánh** · [UC-14](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PrintDocumentsController.cs#L164) · US-1.3 · Chủ cơ sở

**Điều kiện.** Chủ cơ sở đã chọn chi nhánh và có quyền sửa cấu hình mẫu in.

1. Chủ cơ sở mở phần cấu hình mẫu in trong trang chính sách.
2. Chủ cơ sở nhập thông tin ngân hàng, số tài khoản và tên chủ tài khoản.
3. Người dùng giữ nguyên, thay hoặc xóa khóa SePay rồi lưu cấu hình.
4. Máy chủ chuẩn hóa tên chủ tài khoản và cập nhật cấu hình của cơ sở.

**Kết quả cần kiểm tra**

- Tên chủ tài khoản được cắt khoảng trắng hai đầu và chuyển thành chữ hoa.
- Giá trị null hoặc tám dấu sao giữ khóa cũ. Chuỗi rỗng hoặc toàn khoảng trắng xóa khóa.
- Nhân sự có phạm vi một chi nhánh không được cập nhật cấu hình của chi nhánh khác.

**Trạng thái sau thao tác.** Thông tin thụ hưởng được lưu. Cần đối chiếu VietQR và hóa đơn của đúng chi nhánh trước khi kết luận về thanh toán thực tế.

**Ngoại lệ.** Giá trị che khóa được gửi lại sẽ giữ nguyên khóa cũ. • Nếu xóa khóa, máy chủ bỏ giá trị đã lưu. Cần xác nhận thao tác trước khi dùng cấu hình mới.

[AD-14](33B-So-do.md#ad-14) và [SD-14](33B-So-do.md#sd-14) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

### TC-17

**Thiết lập vai trò tùy chỉnh** · [UC-17](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L105) · US-2.1 · Chủ cơ sở

**Điều kiện.** Người dùng có quyền quản lý vai trò tương ứng với thao tác.

1. Chủ cơ sở tạo vai trò với mã và tên riêng, hoặc chọn vai trò tùy chỉnh để sửa.
2. Chủ cơ sở chọn từng hành động được phép trên các dòng chức năng của ma trận.
3. Hệ thống lưu tổ hợp quyền theo từng chức năng. Chẳng hạn, quyền đọc có giá trị 1 và cập nhật có giá trị 4, kết hợp thành 5.
4. Chủ cơ sở mở lại ma trận để kiểm tra trước khi phân công nhân viên.

**Kết quả cần kiểm tra**

- Khi chọn quyền đọc và cập nhật trên cùng chức năng, tổ hợp quyền có giá trị 5.
- Vai trò hệ thống bị từ chối khi sửa hoặc xóa. Xóa vai trò đang gán cho nhân viên trả ERR_ROLE_IN_USE.

**Trạng thái sau thao tác.** Vai trò tùy chỉnh lưu các quyền đã chọn để áp dụng khi phân công.

**Ngoại lệ.** Không thể sửa hoặc xóa vai trò hệ thống. • Muốn xóa vai trò đang sử dụng, chủ cơ sở phải phân công lại nhân viên trước.

[AD-17](33B-So-do.md#ad-17) và [SD-17](33B-So-do.md#sd-17) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

### TC-18

**Phân công nhân viên theo phạm vi làm việc** · [UC-18](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L153) · US-2.2 · Chủ cơ sở

**Điều kiện.** Người dùng có quyền quản lý nhân sự. Doanh nghiệp còn hạn mức khi tiếp nhận nhân viên mới.

1. Chủ cơ sở nhập email nhân viên, chọn vai trò và phạm vi một chi nhánh hoặc toàn chuỗi.
2. Nếu email thuộc tài khoản khách, chủ cơ sở xác nhận việc chuyển sang nhân sự.
3. Máy chủ kiểm tra hạn mức, vai trò và sự tồn tại của chi nhánh rồi lưu phân công.
4. Chủ cơ sở kiểm tra phạm vi và trạng thái làm việc trong danh sách nhân viên.

**Kết quả cần kiểm tra**

- Email của khách cần xác nhận chuyển đổi trước khi lưu. Phân công trùng người trong cùng doanh nghiệp và phạm vi bị từ chối.
- Khi chỉ định vai trò SUPER_ADMIN, máy chủ từ chối tạo nhân sự.
- Nhân viên chỉ thuộc một chi nhánh gửi yêu cầu sang chi nhánh khác bị từ chối với HTTP 403.

**Trạng thái sau thao tác.** Phân công được lưu trong doanh nghiệp. Quyền truy cập phụ thuộc vai trò và phạm vi thực tế.

**Ngoại lệ.** Hệ thống từ chối phân công trùng tại cùng phạm vi hoặc gán quyền quản trị nền tảng cho nhân viên. • Yêu cầu truy cập một chi nhánh khác ngoài phạm vi được cấp bị từ chối với mã 403.

[AD-18](33B-So-do.md#ad-18) và [SD-18](33B-So-do.md#sd-18) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

### TC-19

**Mở chức năng theo quyền được giao** · [UC-19](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/StaffController.cs#L40) · US-2.3 · Nhân viên cơ sở

**Điều kiện.** Nhân viên đã đăng nhập và chọn phạm vi làm việc hợp lệ.

1. Nhân viên chọn chức năng từ thanh điều hướng hoặc mở trực tiếp đường dẫn.
2. Ứng dụng đọc mã chức năng và tổ hợp quyền mà tuyến yêu cầu, rồi đối chiếu với phiên hiện tại.
3. Khi được phép, nhân viên mở trang và chọn thao tác. Máy chủ kiểm tra quyền của yêu cầu trước khi xử lý.

**Kết quả cần kiểm tra**

- Nếu thiếu quyền đọc STAFF trên tuyến /staff, trình duyệt chuyển tới /forbidden.
- Phiên có quyền đọc nhưng thiếu quyền tạo được phép xem danh sách khi máy chủ xác nhận quyền đọc. POST /api/staff bị từ chối với HTTP 403.

**Trạng thái sau thao tác.** Nhân viên tiếp cận chức năng trong phạm vi đã cấp. Cần kiểm tra riêng trạng thái từng nút theo vai trò trên giao diện.

**Ngoại lệ.** Nếu thiếu quyền vào tuyến, ứng dụng chuyển tới trang báo không đủ quyền. • Quyền xem danh sách nhân sự không mặc nhiên cho phép tạo hoặc sửa nhân viên.

[AD-19](33B-So-do.md#ad-19) và [SD-19](33B-So-do.md#sd-19) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-03)

## UCD-04

**Phòng và giá thuê**

### TC-20

**Tạo hạng phòng** · [UC-20](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L44) · US-3.1 · Quản lý chi nhánh

**Điều kiện.** Chi nhánh đang hoạt động. Người dùng có quyền tạo hạng phòng.

1. Mở danh mục hạng phòng và chọn thêm mới.
2. Nhập mã, tên, giá cơ bản và số khách tối đa. Bổ sung mô tả, loại giường hoặc ảnh nếu có.
3. Lưu biểu mẫu. Máy chủ bỏ khoảng trắng ở hai đầu mã, đổi mã thành chữ hoa rồi kiểm tra trong chi nhánh.

**Kết quả cần kiểm tra**

- Mã « dlx » được lưu thành DLX tại chi nhánh đang hoạt động.
- Nếu đã có DLX tại đó, gửi dlx không tạo thêm bản ghi.

**Trạng thái sau thao tác.** Hạng phòng mới có thể dùng để khai báo phòng và lập bảng giá.

**Ngoại lệ.** Nếu mã đã tồn tại sau khi chuẩn hóa, người dùng phải chọn mã khác. • Khi có nhiều chi nhánh mà chưa xác định nơi tạo, hệ thống yêu cầu chọn chi nhánh.

[AD-20](33B-So-do.md#ad-20) và [SD-20](33B-So-do.md#sd-20) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-21

**Xóa hạng phòng không còn sử dụng** · [UC-21](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L145) · US-3.1 · Quản lý chi nhánh

**Điều kiện.** Người dùng có quyền xóa hạng phòng tại chi nhánh đã chọn.

1. Tìm hạng phòng theo mã hoặc tên.
2. Chọn xóa, kiểm tra lại hạng phòng rồi xác nhận.
3. Máy chủ kiểm tra các phòng trực thuộc trước khi xóa. Giao diện tải lại danh mục.

**Kết quả cần kiểm tra**

- Khi hạng chỉ còn một phòng ngừng hoạt động, thao tác xóa vẫn bị chặn.
- Với hạng chưa được tham chiếu, xóa thành công trả HTTP 204 và danh mục không còn hạng đó.

**Trạng thái sau thao tác.** Hạng phòng được xóa nếu đáp ứng điều kiện. Nếu còn phòng trực thuộc, quan hệ giữa phòng và hạng vẫn nguyên vẹn.

**Ngoại lệ.** Chỉ cần một phòng còn tham chiếu đến hạng này, hệ thống từ chối xóa. Quản lý cần kiểm tra cả các phòng đã ngừng kinh doanh.

[AD-21](33B-So-do.md#ad-21) và [SD-21](33B-So-do.md#sd-21) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-22

**Áp dụng giá theo khoảng ngày** · [UC-22](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs#L197) · US-3.1 · Quản lý chi nhánh

**Điều kiện.** Đã có hạng phòng. Người dùng có quyền cập nhật hạng phòng.

1. Mở bảng giá, chọn hạng phòng và nhập ngày bắt đầu, ngày kết thúc. Giá mới áp dụng từ ngày đầu đến trước ngày kết thúc.
2. Nhập số giờ đầu, giá trọn gói cho các giờ đầu, giá mỗi giờ tiếp theo và giá qua đêm.
3. Khi lưu, máy chủ khóa bản ghi hạng phòng và tìm các khoảng giá giao nhau.
4. Hệ thống rút ngắn, tách hoặc ngừng áp dụng khoảng cũ để dành chỗ cho giá mới. Quản lý kiểm tra lịch sử thay đổi.

**Kết quả cần kiểm tra**

- Khi giá mới nằm giữa một khoảng cũ, hai phần bên ngoài vẫn giữ nguyên giá cũ.
- Ngày kết thúc bằng ngày bắt đầu bị từ chối và lịch giá không đổi.

**Trạng thái sau thao tác.** Giá mới có hiệu lực trong khoảng đã chọn. Phần nằm ngoài khoảng này giữ giá trước đó và các thay đổi có nhật ký.

**Ngoại lệ.** Hệ thống từ chối ngày bắt đầu trong quá khứ. Ngày kết thúc phải sau ngày bắt đầu.

[AD-22](33B-So-do.md#ad-22) và [SD-22](33B-So-do.md#sd-22) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-23

**Khai báo phòng tại một tầng** · [UC-23](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L49) · US-3.2 · Quản lý chi nhánh

**Điều kiện.** Người dùng có quyền tạo phòng. Chi nhánh đã có ít nhất một hạng phòng.

1. Mở sơ đồ phòng, chọn thêm phòng và chọn hạng.
2. Nhập số phòng, tầng và ghi chú nếu cần.
3. Máy chủ đối chiếu chi nhánh của hạng phòng, kiểm tra hạn mức và tìm số phòng trùng sau khi bỏ khoảng trắng ở hai đầu.

**Kết quả cần kiểm tra**

- Tạo thành công một phòng hợp lệ sẽ trả trạng thái Clean và IsActive bằng true.
- Nếu đã có phòng 101, nhập « 101 » ở tầng khác cùng chi nhánh bị từ chối.

**Trạng thái sau thao tác.** Phòng mới ở trạng thái sạch (Clean) và đang hoạt động. Lịch đặt phòng quyết định phòng có trống trong khoảng khách yêu cầu hay không.

**Ngoại lệ.** Số phòng đã được dùng tại cùng chi nhánh thì không thể lưu thêm, kể cả khi khai báo tầng khác. • Máy chủ từ chối hạng phòng thuộc chi nhánh khác.

[AD-23](33B-So-do.md#ad-23) và [SD-23](33B-So-do.md#sd-23) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-24

**Ngừng sử dụng hoặc xóa phòng** · [UC-24](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L179) · US-3.2 · Quản lý chi nhánh

**Điều kiện.** Người dùng có quyền xóa phòng trong chi nhánh.

1. Chọn phòng cần loại khỏi danh mục và xác nhận xóa.
2. Máy chủ kiểm tra các đơn có liên kết với phòng.
3. Nếu chỉ còn lịch sử, hệ thống ngừng hoạt động phòng và giữ bản ghi. Nếu chưa từng có đơn, hệ thống yêu cầu xóa bản ghi phòng.

**Kết quả cần kiểm tra**

- Một đơn PendingPayment còn lưu vẫn chặn xóa kể cả khi đã qua hạn giữ chỗ.
- Phòng chỉ có đơn đã trả chuyển sang IsActive bằng false và giữ liên kết với đơn cũ.

**Trạng thái sau thao tác.** Phòng có lịch sử vẫn gắn với các đơn cũ. Khóa ngoại ngăn xóa phòng khi đơn còn tham chiếu đến phòng đó.

**Ngoại lệ.** Đơn đã xác nhận, đang lưu trú hoặc còn lưu trạng thái chờ thanh toán đều chặn thao tác. Bước này chưa phân biệt lượt giữ chỗ đã quá hạn.

[AD-24](33B-So-do.md#ad-24) và [SD-24](33B-So-do.md#sd-24) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-54

**Xem đề xuất giá theo công suất từng hạng phòng** · [UC-54](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L115) · US-8.2 · Quản lý có quyền đọc tính năng AI

**Điều kiện.** Quản lý đã chọn chi nhánh thuộc phạm vi được phân quyền.

1. Quản lý mở bảng giá, chọn ngày và yêu cầu gợi ý.
2. Hệ thống đếm phòng đang hoạt động và số đơn giao với ngày đã chọn theo từng hạng phòng.
3. Từ 80% công suất, hệ thống đề xuất tăng 15%. Ở mức 30% trở xuống và có ít nhất hai phòng, mức đề xuất giảm 10%. Các trường hợp khác giữ giá cơ sở.
4. Quản lý đối chiếu số phòng, mức giá và lý do trước khi quyết định.

**Kết quả cần kiểm tra**

- Bốn đơn trên năm phòng cho công suất 80% và mức tăng 15%.
- Ba đơn trên mười phòng cho mức giảm 10%. Một phòng trống duy nhất giữ nguyên giá.
- Người dùng bị giới hạn chi nhánh không thể đọc gợi ý của chi nhánh khác.

**Trạng thái sau thao tác.** Bảng giá chưa thay đổi. Đề xuất dựa trên ngưỡng công suất, chưa thể hiện dự báo mùa vụ.

**Ngoại lệ.** Nếu sai phạm vi chi nhánh, máy chủ từ chối truy vấn. • Phép đếm có tính cả đơn chờ thanh toán mà chưa kiểm tra hạn giữ chỗ. Đơn quá hạn có thể làm tăng công suất tính được.

[AD-54](33B-So-do.md#ad-54) và [SD-54](33B-So-do.md#sd-54) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

### TC-55

**Áp dụng mức giá đã chọn** · [UC-55](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L159) · US-8.2 · Quản lý có quyền cập nhật giá đề xuất

**Điều kiện.** Quản lý đang xem gợi ý cho một hạng phòng của chi nhánh được phép thao tác.

1. Quản lý chọn hạng phòng, ngày bắt đầu và số ngày áp dụng.
2. Quản lý kiểm tra mức giá đêm rồi xác nhận trong hộp thoại.
3. Máy chủ kiểm tra chi nhánh, giá và khoảng hiệu lực. Hệ thống điều chỉnh các khoảng giá giao nhau nếu cần.
4. Hệ thống lưu mức giá mới cùng lịch sử thay đổi. Quản lý xem lại bảng giá đã tải lại.

**Kết quả cần kiểm tra**

- Đóng hộp thoại trước khi xác nhận không gửi lệnh áp dụng.
- Giá không dương, ngày bắt đầu đã qua hoặc ngày kết thúc không sau ngày bắt đầu đều bị từ chối.
- Khi kỳ mới nằm giữa kỳ cũ, hai phần ngoài kỳ mới được bảo toàn và thay đổi được ghi nhật ký.

**Trạng thái sau thao tác.** Mức giá mới có hiệu lực từ ngày bắt đầu đến trước ngày kết thúc. Nhật ký lưu thay đổi để đối chiếu.

**Ngoại lệ.** Đóng hộp thoại trước khi xác nhận thì bảng giá giữ nguyên. • Hệ thống từ chối giá đêm không dương, ngày bắt đầu trong quá khứ hoặc ngày kết thúc không sau ngày bắt đầu.

[AD-55](33B-So-do.md#ad-55) và [SD-55](33B-So-do.md#sd-55) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-04)

## UCD-05

**Đặt phòng và tiếp khách tại quầy**

### TC-25

**Tra cứu tình trạng phòng tại quầy** · [UC-25](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/RoomsController.cs#L80) · US-3.3 · Lễ tân

**Điều kiện.** Người dùng có quyền xem phòng và đã chọn chi nhánh.

1. Mở sơ đồ phòng, tìm số phòng theo tầng và đọc nhãn trên thẻ.
2. Đối chiếu trạng thái vệ sinh với lịch đặt của phòng trong ngày khách đến.
3. Sau khi bộ phận buồng phòng báo dọn xong, làm mới sơ đồ và kiểm tra nhãn sạch trước khi giao phòng.

**Kết quả cần kiểm tra**

- Khi có đơn đang ở khớp mã phòng, thẻ hiển thị thông tin của đơn đã ghép.
- Khi tải đơn đang ở thất bại, sơ đồ vẫn dùng danh sách phòng gốc. Lễ tân cần tra lại lịch.

**Trạng thái sau thao tác.** Sơ đồ phản ánh dữ liệu của lần tải gần nhất. Cần thử đồng thời hai phiên để xác nhận thẻ tự đổi khi phiên khác báo dọn xong.

**Ngoại lệ.** Nếu thiếu thông tin đơn đang ở, cần tra cứu lại đơn. Thẻ thiếu dữ liệu chưa đủ để kết luận phòng trống.

[AD-25](33B-So-do.md#ad-25) và [SD-25](33B-So-do.md#sd-25) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-05)

### TC-26

**Đặt trước theo yêu cầu của khách** · [UC-26](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/QuotesController.cs#L38) · US-4.1 · Lễ tân

**Điều kiện.** Người dùng có quyền xem và tạo đơn. Chi nhánh có phòng thuộc hạng khách yêu cầu.

1. Chọn hình thức thuê, thời gian lưu trú và hạng phòng. Yêu cầu báo giá và tìm phòng trống.
2. Chọn phòng, nhập thông tin khách, số người ở và kiểm tra tổng tiền.
3. Khi lễ tân lưu, máy chủ kiểm tra yêu cầu gửi lại, đối chiếu sức chứa, lịch của phòng và thời gian đệm tối thiểu 30 phút.
4. Máy chủ tính lại giá, lưu chi tiết cách tính và sinh mã xác nhận.

**Kết quả cần kiểm tra**

- Gửi lại cùng khóa và các trường đối chiếu trùng khớp trả đơn cũ, không tăng số đơn.
- Với đệm cấu hình 15 phút, hai lượt cách nhau 20 phút vẫn bị chặn.

**Trạng thái sau thao tác.** Đơn có trạng thái đã xác nhận (Confirmed). Khách vẫn phải làm thủ tục nhận phòng khi đến.

**Ngoại lệ.** Nếu lịch trùng hoặc thiếu thời gian đệm, lễ tân chọn phòng hay khung giờ khác. • Nếu vượt giới hạn thuê theo giờ hoặc giá đã thay đổi, lễ tân cần điều chỉnh yêu cầu và lấy lại báo giá.

[AD-26](33B-So-do.md#ad-26) và [SD-26](33B-So-do.md#sd-26) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-05)

### TC-27

**Nhận khách đến trực tiếp tại quầy** · [UC-27](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L59) · US-4.1 · Lễ tân

**Điều kiện.** Đã chọn chi nhánh. Người dùng có quyền tạo đơn và khách muốn vào ở ngay.

1. Từ thẻ phòng sạch, mở biểu mẫu nhận khách trực tiếp.
2. Chọn hình thức thuê, nhập thời lượng hoặc ngày trả cùng tên khách và số người.
3. Khi xác nhận, giao diện gửi yêu cầu tạo đơn kèm chỉ định nhận phòng ngay. Máy chủ kiểm tra trạng thái phòng, sức chứa và lịch đặt.
4. Hệ thống tạo đơn đang lưu trú, đánh dấu phòng có khách và cấp mã nếu có khóa mô phỏng.

**Kết quả cần kiểm tra**

- Với phòng sạch, đủ chỗ và lịch hợp lệ, một lần tạo đơn đưa khách vào ở ngay.
- Nếu phòng chuyển sang Dirty trước khi ghi, hệ thống trả ERR_ROOM_NOT_CLEAN và không tạo đơn.

**Trạng thái sau thao tác.** Lễ tân nhận mã đặt phòng. Khách đã được ghi nhận vào ở trong cùng lần tạo đơn.

**Ngoại lệ.** Nếu phòng vừa có khách, chưa sạch hoặc ngừng phục vụ, lễ tân phải chọn phòng khác. • Nếu khoảng ở ảnh hưởng lượt đặt tiếp theo, yêu cầu bị từ chối.

[AD-27](33B-So-do.md#ad-27) và [SD-27](33B-So-do.md#sd-27) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-05)

### TC-28

**Giao phòng cho khách đã đặt trước** · [UC-28](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L146) · US-4.3 · Lễ tân

**Điều kiện.** Người dùng có quyền nhận và trả phòng. Đơn đã xác nhận, phòng sạch.

1. Tìm đơn theo mã và đối chiếu thông tin khách với giấy tờ.
2. Đánh dấu đã kiểm tra danh tính, chọn áp dụng phụ thu nhận sớm nếu phù hợp rồi xác nhận.
3. Máy chủ kiểm tra lại đơn và trạng thái phòng, tính phụ thu nếu được yêu cầu.
4. Hệ thống chuyển đơn sang đang lưu trú, đánh dấu phòng có khách và cấp mã cho phòng đã gắn khóa mô phỏng.

**Kết quả cần kiểm tra**

- Đơn Confirmed có phòng Clean chuyển sang CheckedIn và phòng chuyển sang Occupied.
- Đơn trực tuyến PendingPayment có hạn giữ chỗ đã qua trả ERR_HOLD_EXPIRED.

**Trạng thái sau thao tác.** Đơn chuyển sang CheckedIn. Cần kiểm tra riêng trường hợp khách đến sớm khi phòng đã sạch nhưng chưa đủ thời gian đệm từ lần trả trước.

**Ngoại lệ.** Đơn chờ cọc hoặc đã hết hạn giữ chỗ chưa đủ điều kiện nhận phòng. • Phòng bẩn, đang dọn, ngừng phục vụ hoặc đang có khách đều bị chặn.

[AD-28](33B-So-do.md#ad-28) và [SD-28](33B-So-do.md#sd-28) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-05)

### TC-29

**Quyết toán và hoàn tất trả phòng** · [UC-29](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L298) · US-4.4 · Lễ tân, thu ngân

**Điều kiện.** Đơn đang lưu trú. Lễ tân có quyền trả phòng và người ghi nhận khoản thu có quyền thanh toán.

1. Mở bảng kê và đối chiếu tiền phòng, dịch vụ cùng các khoản đã thu.
2. Kiểm tra phụ thu trả muộn nếu áp dụng, thu phần còn thiếu và xác nhận trả phòng.
3. Máy chủ kiểm tra số dư, kết thúc lượt lưu trú, thu hồi mã khóa và chuyển phòng sang trạng thái bẩn.
4. Nếu phòng chưa có việc dọn đang chờ, hệ thống tạo việc mới. Hệ thống lập hóa đơn nếu chưa có.

**Kết quả cần kiểm tra**

- Nếu phụ thu làm số dư còn dương, hệ thống từ chối và đơn vẫn là CheckedIn.
- Khi thanh toán đủ, phòng chuyển Dirty và không tạo thêm việc dọn nếu đã có việc Pending.

**Trạng thái sau thao tác.** Đơn chuyển sang CheckedOut. Phòng chờ dọn và hóa đơn lưu mã số thuế chi nhánh nếu có cấu hình.

**Ngoại lệ.** Nếu còn dư nợ sau khi tính phụ thu, hệ thống yêu cầu thu đủ rồi mới cho trả phòng. • Đơn đã trả hoặc chưa nhận phòng không thể hoàn tất lần nữa.

[AD-29](33B-So-do.md#ad-29) và [SD-29](33B-So-do.md#sd-29) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-05)

## UCD-06

**Điều phối buồng phòng**

### TC-30

**Lập yêu cầu dọn phòng bổ sung** · [UC-30](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L70) · US-5.1 · Quản lý hoặc lễ tân

**Điều kiện.** Người dùng có quyền tạo việc buồng phòng tại chi nhánh.

1. Mở danh sách công việc và chọn tạo mới.
2. Chọn phòng, mức ưu tiên, nhập ghi chú và chọn người phụ trách nếu đã phân công.
3. Máy chủ kiểm tra phòng thuộc chi nhánh, kiểm tra người được giao nếu có rồi lưu yêu cầu.

**Kết quả cần kiểm tra**

- Tạo việc có người nhận hợp lệ trả HTTP 201, trạng thái Pending và giữ nguyên trạng thái phòng.
- Chọn phòng ngoài chi nhánh trả 404 và không tạo việc.

**Trạng thái sau thao tác.** Việc mới ở trạng thái chờ (Pending), kể cả khi đã chỉ định người phụ trách. Việc tạo yêu cầu chưa làm thay đổi trạng thái phòng.

**Ngoại lệ.** Nếu phòng không thuộc chi nhánh hoặc nhân viên không còn đủ điều kiện, hệ thống từ chối tạo việc.

[AD-30](33B-So-do.md#ad-30) và [SD-30](33B-So-do.md#sd-30) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-06)

### TC-31

**Phân công lại việc buồng phòng** · [UC-31](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L89) · US-5.1 · Quản lý chi nhánh

**Điều kiện.** Người dùng có quyền cập nhật việc buồng phòng. Công việc chưa hoàn tất.

1. Chọn công việc theo số phòng và xem người đang phụ trách.
2. Chọn nhân viên thay thế trong danh sách của chi nhánh.
3. Máy chủ kiểm tra nhân viên, lưu người phụ trách mới và thời điểm cập nhật.

**Kết quả cần kiểm tra**

- Giao lại việc InProgress cho nhân viên hợp lệ giữ nguyên InProgress và đổi người phụ trách.
- Giao lại việc Completed trả 409 và giữ người phụ trách cũ.

**Trạng thái sau thao tác.** Người phụ trách thay đổi, tiến độ công việc được giữ nguyên. Việc gửi thông báo ngay cho người mới nhận cần được kiểm tra ở phiên thứ hai.

**Ngoại lệ.** Việc đã hoàn tất không thể giao lại. • Nếu nhân viên được chọn không còn hoạt động tại chi nhánh, quản lý chọn người khác.

[AD-31](33B-So-do.md#ad-31) và [SD-31](33B-So-do.md#sd-31) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-06)

### TC-32

**Tự nhận việc dọn phòng** · [UC-32](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L105) · US-5.1 · Nhân viên buồng phòng

**Điều kiện.** Người dùng có quyền cập nhật việc. Chi nhánh có tài khoản buồng phòng và việc đang chờ.

1. Mở hàng đợi và chọn phòng cần dọn theo mức ưu tiên.
2. Bấm nhận việc. Máy chủ xác định nhân viên từ phiên đăng nhập.
3. Máy chủ kiểm tra tình trạng công việc và người đã được giao. Nhân viên kiểm tra lại danh sách việc của mình.

**Kết quả cần kiểm tra**

- Nhận việc Pending chưa giao sẽ gắn người đang đăng nhập và chuyển sang Claimed mà chưa ghi giờ bắt đầu.
- Nhận việc Pending đã giao người khác trả 409 và giữ nguyên phân công.

**Trạng thái sau thao tác.** Việc mang tên nhân viên vừa nhận và chuyển sang Claimed. Giờ bắt đầu dọn chưa được ghi ở bước này.

**Ngoại lệ.** Nếu việc đã có người khác phụ trách hoặc đã qua trạng thái chờ, hệ thống báo xung đột. Nhân viên tải lại danh sách để chọn việc khác.

[AD-32](33B-So-do.md#ad-32) và [SD-32](33B-So-do.md#sd-32) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-06)

### TC-33

**Bắt đầu dọn phòng** · [UC-33](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L118) · US-5.2 · Nhân viên buồng phòng

**Điều kiện.** Nhân viên có quyền cập nhật. Việc đang chờ hoặc đã nhận và phòng vừa trả đang bẩn.

1. Mở công việc trên điện thoại, đối chiếu số phòng với phòng thực tế.
2. Nhập ghi chú nếu cần và chọn bắt đầu dọn.
3. Máy chủ kiểm tra người phụ trách, kiểm tra trạng thái phòng và ghi thời điểm bắt đầu nếu chưa có.

**Kết quả cần kiểm tra**

- Bắt đầu việc Claimed đúng người tại phòng Dirty chuyển phòng sang Cleaning và việc sang InProgress.
- Phòng Occupied hoặc OutOfService dẫn đến hoàn tác và trả 409.

**Trạng thái sau thao tác.** Công việc chuyển sang đang thực hiện (InProgress). Phòng bẩn chuyển sang đang dọn (Cleaning).

**Ngoại lệ.** Nhân viên buồng phòng không được tự bắt đầu việc đã giao cho người khác. • Phòng đang có khách hoặc ngừng phục vụ không thể bắt đầu dọn theo luồng này.

[AD-33](33B-So-do.md#ad-33) và [SD-33](33B-So-do.md#sd-33) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-06)

### TC-34

**Báo hoàn tất dọn phòng** · [UC-34](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/HousekeepingController.cs#L134) · US-5.2 · Nhân viên buồng phòng

**Điều kiện.** Nhân viên có quyền cập nhật và đã dọn xong phòng được giao.

1. Mở lại công việc đúng số phòng, ghi nhận tình trạng sau khi dọn rồi chọn hoàn tất.
2. Máy chủ kiểm tra quyền xử lý và khóa bản ghi phòng khi cập nhật.
3. Nếu phòng đang bẩn hoặc đang dọn, hệ thống đánh dấu sạch. Hệ thống ghi giờ hoàn tất, lưu giao dịch rồi gửi thông báo cho chi nhánh.

**Kết quả cần kiểm tra**

- Hoàn tất việc tại phòng Cleaning chuyển phòng sang Clean và lưu Completed trước khi gửi thông báo.
- Hoàn tất lại trả 409. Lỗi gửi thông báo sau khi lưu không hoàn tác kết quả.

**Trạng thái sau thao tác.** Công việc chuyển sang Completed. Khi thiếu giờ bắt đầu, máy chủ ghi bằng giờ hoàn tất nên không thể suy ra thời lượng dọn thực tế từ cặp giờ này.

**Ngoại lệ.** Không thể hoàn tất lần thứ hai. Nếu gửi thông báo thất bại, kết quả đã lưu vẫn giữ nguyên. • Nếu phòng đã chuyển sang trạng thái khác, cần kiểm tra trực tiếp vì thông báo vẫn có thể báo sạch.

[AD-34](33B-So-do.md#ad-34) và [SD-34](33B-So-do.md#sd-34) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-06)

## UCD-07

**Hồ sơ khách và quyền vào phòng**

### TC-35

**Tra cứu lịch sử lưu trú của khách** · [UC-35](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs#L32) · US-9.1 · Lễ tân, quản lý

**Điều kiện.** Người dùng có quyền xem khách hàng. Khách có đơn trong phạm vi được phép xem.

1. Tìm khách trong danh bạ và kiểm tra thông tin liên hệ để tránh chọn nhầm người trùng tên.
2. Mở hồ sơ, đối chiếu mã đặt phòng, chi nhánh, ngày lưu trú và trạng thái từng đơn.
3. Đọc số lượt đã trả phòng và tổng giá trị các đơn đã xác nhận, đang lưu trú hoặc đã trả phòng.

**Kết quả cần kiểm tra**

- Với một đơn CheckedOut và một đơn Confirmed, số lượt hoàn tất bằng một và tổng giá trị tính cả hai đơn.
- Không có đơn phù hợp trong phạm vi truy cập trả 404.

**Trạng thái sau thao tác.** Người dùng xem được lịch sử và nhãn khách. Tổng giá trị này bao gồm cả đơn chưa ở nên không thể dùng làm số tiền thực thu.

**Ngoại lệ.** Khi không tìm thấy đơn phù hợp trong phạm vi truy cập, hệ thống báo không tìm thấy hồ sơ.

[AD-35](33B-So-do.md#ad-35) và [SD-35](33B-So-do.md#sd-35) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-07)

### TC-36

**Cập nhật hồ sơ, nhãn VIP và cảnh báo** · [UC-36](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/GuestsController.cs#L79) · US-9.1 · Quản lý hoặc lễ tân được phân quyền

**Điều kiện.** Người dùng có quyền sửa hồ sơ và đã chọn khách có lịch sử đặt phòng.

1. Kiểm tra thông tin liên hệ và sửa các trường hồ sơ cần thiết.
2. Chọn nhãn VIP hoặc đánh dấu khách cần cảnh báo, ghi lý do và lưu.
3. Hệ thống tìm các đơn liên quan, cập nhật ghi chú và nhãn. Hồ sơ được tra theo điện thoại chuẩn hóa, sau đó theo email nếu cần.
4. Mở lại hồ sơ để kiểm tra thông tin vừa lưu.

**Kết quả cần kiểm tra**

- Lưu nhãn VIP hợp lệ trả true và giữ nguyên thông tin giá trong dữ liệu đơn.
- Dữ liệu JSON của đơn không đọc được trả 409 với ERR_INVALID_SNAPSHOT và không lưu các thay đổi.

**Trạng thái sau thao tác.** Danh bạ hiển thị nhãn đã lưu. Nhãn cảnh báo chưa đủ để khẳng định hệ thống tự chặn khách đặt phòng.

**Ngoại lệ.** Nếu dữ liệu chi tiết đơn không đọc được, hệ thống báo lỗi và dừng lưu. • Mỗi số điện thoại chuẩn hóa chỉ thuộc một hồ sơ trong cùng doanh nghiệp. Ràng buộc này bỏ qua giá trị trống trong cơ sở dữ liệu.

[AD-36](33B-So-do.md#ad-36) và [SD-36](33B-So-do.md#sd-36) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-07)

### TC-37

**Gắn khóa mô phỏng và thử kết nối** · [UC-37](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/SmartLocksController.cs#L48) · US-9.2 · Quản lý chi nhánh

**Điều kiện.** Người dùng có quyền xem và cập nhật phòng. Đã chọn đúng chi nhánh.

1. Mở biểu tượng khóa trên thẻ phòng và kiểm tra thiết bị hiện tại.
2. Nhập mã thiết bị, chọn nhà cung cấp mô phỏng, mức pin và trạng thái kết nối rồi lưu.
3. Chọn thử kết nối, đọc kết quả và kiểm tra nhật ký trong bảng thông tin khóa.

**Kết quả cần kiểm tra**

- Gắn mã đã thuộc phòng khác trong cùng chi nhánh trả 409 và không thay liên kết.
- Thử khóa ngoại tuyến trả HTTP 200 với IsReachable bằng false và có nhật ký TestConnection.

**Trạng thái sau thao tác.** Thiết bị được liên kết với phòng và kết quả thử có trong nhật ký. Kết quả chỉ phản ánh trạng thái mô phỏng.

**Ngoại lệ.** Máy chủ từ chối mã thiết bị đã gắn với phòng khác trong chi nhánh. • Thiết bị ngoại tuyến trả kết quả không phản hồi. Khi chưa gắn khóa, thao tác thử chưa khả dụng.

[AD-37](33B-So-do.md#ad-37) và [SD-37](33B-So-do.md#sd-37) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-07)

### TC-38

**Cấp lại mã PIN trong thời gian ở** · [UC-38](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L434) · US-9.2 · Lễ tân

**Điều kiện.** Người dùng có quyền nhận và trả phòng. Khách đang lưu trú tại phòng có khóa mô phỏng.

1. Mở chi tiết đơn và kiểm tra số phòng của khách.
2. Chọn cấp lại mã. Máy chủ xác minh đơn đang lưu trú và phòng có thiết bị.
3. Hệ thống sinh mã sáu chữ số khác mã cũ, đặt trạng thái hoạt động và ghi thời điểm cấp lại.
4. Bàn giao mã mới riêng cho khách và đối chiếu nhật ký đã che mã.

**Kết quả cần kiểm tra**

- Đơn CheckedIn có thiết bị nhận PIN sáu chữ số khác mã cũ, trạng thái Active và thời điểm cấp lại mới.
- Đơn đã trả phòng hoặc phòng chưa gắn khóa trả 409 và không đổi PIN.

**Trạng thái sau thao tác.** Mã mới thay mã cũ trên đơn. Với mã sáu chữ số, nhật ký che bốn chữ số đầu và giữ hai chữ số cuối.

**Ngoại lệ.** Nếu khách đã trả phòng hoặc thiết bị không còn gắn với phòng, máy chủ từ chối. • Khi khóa ngoại tuyến, ứng dụng vẫn cấp mã mô phỏng và ghi chú cần chìa khóa dự phòng.

[AD-38](33B-So-do.md#ad-38) và [SD-38](33B-So-do.md#sd-38) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-07)

### TC-39

**Thu hồi mã PIN khi khách còn ở** · [UC-39](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L456) · US-9.2 · Lễ tân

**Điều kiện.** Người dùng có quyền nhận và trả phòng. Đơn đang lưu trú tại phòng có khóa mô phỏng và mã chưa bị thu hồi.

1. Chọn đúng đơn trong danh sách đặt phòng và mở thông tin khóa.
2. Chọn thu hồi. Máy chủ kiểm tra trạng thái đơn và thiết bị của phòng.
3. Hệ thống xóa mã khỏi đơn, cập nhật trạng thái khóa và ghi nhật ký với mã đã che.

**Kết quả cần kiểm tra**

- Thu hồi thành công xóa PIN, chuyển trạng thái khóa sang Revoked và giữ đơn ở CheckedIn.
- Thu hồi lặp lại trả 409 với ERR_SMART_LOCK_ALREADY_REVOKED.

**Trạng thái sau thao tác.** Khách vẫn đang lưu trú. Mã cũ không còn hiệu lực trong mô phỏng. Thu hồi mã không làm phát sinh thủ tục trả phòng.

**Ngoại lệ.** Nếu mã đã bị thu hồi hoặc lượt lưu trú đã kết thúc, hệ thống từ chối yêu cầu lặp lại.

[AD-39](33B-So-do.md#ad-39) và [SD-39](33B-So-do.md#sd-39) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-07)

## UCD-08

**Tìm kiếm và tư vấn lưu trú**

### TC-40

**Tìm cơ sở lưu trú theo điểm đến** · [UC-40](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L60) · US-4.5 · Khách tìm phòng

**Điều kiện.** Khách mở trang tìm kiếm công khai.

1. Khách chọn tỉnh, thành phố hoặc địa điểm, nhập ngày nhận và trả phòng cùng số khách.
2. Khách chọn hình thức thuê, giới hạn giá và tiện nghi cần có.
3. Hệ thống lọc các cơ sở đang hoạt động, loại dữ liệu kiểm thử tải theo dấu hiệu nhận diện và trả danh sách theo trang.
4. Khách so sánh giá khởi điểm rồi mở cơ sở phù hợp để kiểm tra phòng trống.

**Kết quả cần kiểm tra**

- Khi OnlyPublished=true, kết quả chỉ gồm cơ sở đang hoạt động và đã xuất bản.
- Với giới hạn giá, loại cơ sở không có giá dương hoặc giá nằm ngoài khoảng.
- Không có kết quả thì trả danh sách rỗng.

**Trạng thái sau thao tác.** Khách có danh sách để so sánh. Giá khởi điểm chưa phải tổng tiền của kỳ lưu trú.

**Ngoại lệ.** Nếu danh sách trống, khách có thể thay đổi địa điểm hoặc khoảng giá. • Điều kiện đã xuất bản phụ thuộc tham số OnlyPublished. Cần kiểm tra tham số của từng màn hình trước khi kết luận về phạm vi công khai.

[AD-40](33B-So-do.md#ad-40) và [SD-40](33B-So-do.md#sd-40) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-08)

### TC-41

**So sánh vị trí khách sạn trên bản đồ** · [UC-41](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L60) · US-4.5 · Khách tìm phòng

**Điều kiện.** Trang tìm kiếm có danh sách cơ sở và khách đã chuyển sang chế độ bản đồ.

1. Khách chọn một điểm tham chiếu hoặc cho phép trình duyệt lấy vị trí hiện tại.
2. Hệ thống tính khoảng cách đến các cơ sở có tọa độ và lọc theo bán kính đã chọn.
3. Khách chọn ghim để tìm thẻ khách sạn tương ứng hoặc chọn Định vị trên thẻ để xem vị trí.
4. Khách đối chiếu vị trí với giá trên thẻ trước khi xem chi tiết.

**Kết quả cần kiểm tra**

- Khi chọn ghim, thẻ được chọn có cùng mã cơ sở.
- Khi bật mở rộng và có dưới hai kết quả trực tiếp, thêm tối đa bốn cơ sở khác trong 50 km.
- Khi không tạo được ghim, bản đồ hiển thị trạng thái trống.

**Trạng thái sau thao tác.** Khách xác định được cơ sở đang xem và phân biệt kết quả đúng phạm vi với gợi ý mở rộng.

**Ngoại lệ.** Cơ sở thiếu tọa độ hợp lệ có thể xuất hiện trong danh sách nhưng không có ghim. • Khi bật gợi ý mở rộng và có dưới hai kết quả trong bán kính, truy vấn có thể bổ sung tối đa bốn cơ sở cách điểm tham chiếu không quá 50 km.

[AD-41](33B-So-do.md#ad-41) và [SD-41](33B-So-do.md#sd-41) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-08)

### TC-52

**Tìm cơ sở bằng câu hỏi tiếng Việt** · [UC-52](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L217) · US-8.1 · Khách tìm phòng

**Điều kiện.** Khách mở thanh tìm kiếm thông minh.

1. Khách nhập nhu cầu, chẳng hạn tìm khách sạn gần một địa danh trong bán kính 3 km với giá tối đa 800.000 đồng.
2. Hệ thống trích xuất điều kiện và gửi truy vấn đến danh sách cơ sở đã công bố.
3. Khi khách đặt trần giá, hệ thống chỉ giữ cơ sở có giá khởi điểm dương và không vượt trần. Nếu có bán kính, kết quả phải có khoảng cách phù hợp.
4. Khách xem số cơ sở phù hợp và kiểm tra lịch trống tại cơ sở đã chọn.

**Kết quả cần kiểm tra**

- Với trần 800.000 đồng, loại mọi giá khởi điểm thiếu, không dương hoặc vượt trần.
- Với địa danh và bán kính 3 km, chỉ giữ cơ sở có khoảng cách xác định không quá 3.000 m.
- Ngày trả không sau ngày nhận trả danh sách rỗng kèm hướng dẫn sửa.

**Trạng thái sau thao tác.** Kết quả phản ánh điều kiện đã trích xuất. Khách vẫn cần báo giá cho kỳ lưu trú cụ thể.

**Ngoại lệ.** Nếu dịch vụ ngoài không trả kết quả hợp lệ, hệ thống có thể dùng bộ quy tắc dự phòng. • Nếu không có kết quả, khách có thể chủ động sửa yêu cầu.

[AD-52](33B-So-do.md#ad-52) và [SD-52](33B-So-do.md#sd-52) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-08)

### TC-53

**Hỏi trợ lý về hạng phòng và chính sách lưu trú** · [UC-53](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/AiController.cs#L67) · US-8.1 · Khách sử dụng trợ lý trực tuyến

**Điều kiện.** Khách có câu hỏi về một cơ sở hoặc nhu cầu lưu trú.

1. Khách nêu địa điểm, số khách và ngân sách, kèm ngày nhận và trả nếu muốn kiểm tra phòng trống.
2. Trợ lý xác định yêu cầu và tìm hạng phòng tại cơ sở đang hoạt động, đã công bố.
3. Với lịch qua đêm hoặc theo ngày đầy đủ, hệ thống đối chiếu các đơn còn hiệu lực và tính giá theo kỳ lưu trú.
4. Khách đọc phần tư vấn và đối chiếu với các thẻ phòng lấy từ dữ liệu của hệ thống.

**Kết quả cần kiểm tra**

- Thiếu ngày hoặc thuê giờ thì không xác nhận số phòng trống cả kỳ.
- Với kỳ thuê ngày hợp lệ, loại phòng bị đơn còn hiệu lực chặn, kể cả thời gian đệm.
- Khi mô hình không sinh được lời đáp hữu dụng, IsFallback bằng true và lời đáp do quy tắc tạo.

**Trạng thái sau thao tác.** Khách có căn cứ để chọn hạng phòng. Trợ lý chưa tạo đơn giữ chỗ.

**Ngoại lệ.** Thiếu ngày hoặc thuê theo giờ thì truy vấn tư vấn này không xác nhận số phòng trống cho cả kỳ. • Khi không tạo được lời tư vấn bằng mô hình ngoài, hệ thống soạn câu trả lời theo quy tắc từ kết quả tìm được.

[AD-53](33B-So-do.md#ad-53) và [SD-53](33B-So-do.md#sd-53) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-08)

## UCD-09

**Báo giá và giữ phòng**

### TC-42

**Kiểm tra phòng trống theo lịch thuê** · [UC-42](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L230) · US-4.2 · Khách đặt phòng

**Điều kiện.** Khách đã mở trang chi tiết của một cơ sở lưu trú.

1. Khách chọn thuê theo giờ, qua đêm hoặc theo ngày.
2. Với thuê giờ, khách chỉ định thời điểm bắt đầu và kết thúc. Với thuê qua đêm hoặc theo ngày, khách chọn ngày nhận và trả.
3. Hệ thống lấy các hạng phòng và phòng vật lý đang hoạt động của cơ sở, đối chiếu lịch thuê với các đơn còn giữ phòng.
4. Khách xem kết quả rồi chọn hạng phòng còn chỗ.

**Kết quả cần kiểm tra**

- Thuê giờ có thời điểm kết thúc bằng thời điểm bắt đầu bị từ chối với ERR_INVALID_SCHEDULE.
- Phòng có lịch chặn giao với khoảng thuê sau khi tính thời gian dọn phòng bị loại khỏi số phòng trống.

**Trạng thái sau thao tác.** Khách biết tình trạng phòng ở thời điểm tra cứu. Hệ thống sẽ kiểm tra lại khi tạo đơn.

**Ngoại lệ.** Hệ thống yêu cầu nhập lại nếu thiếu ngày hoặc khoảng giờ không hợp lệ. • Nếu hết chỗ, khách chọn hạng phòng khác hoặc đổi lịch thuê.

[AD-42](33B-So-do.md#ad-42) và [SD-42](33B-So-do.md#sd-42) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-09)

### TC-43

**Xem báo giá và tiền đặt cọc** · [UC-43](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L267) · US-4.2 · Khách đặt phòng

**Điều kiện.** Khách đã chọn cơ sở, hạng phòng và lịch thuê.

1. Khách yêu cầu tính tiền cho lịch đã chọn.
2. Máy chủ kiểm tra hạng phòng thuộc cơ sở và tính các khoản tiền theo chính sách giá.
3. Khách xem chi tiết từng khoản, tổng tiền và tiền cọc bằng 30% tổng tiền, làm tròn đến đồng.
4. Khách kiểm tra thời gian còn lại trên màn hình giữ chỗ rồi quyết định tiếp tục.

**Kết quả cần kiểm tra**

- Tổng tiền 1.000.005 đồng cho tiền cọc 300.002 đồng theo quy tắc làm tròn ra xa số 0.
- Sau khi báo giá hết hạn 5 phút, giao diện chặn gửi yêu cầu giữ phòng.
- Hạng không thuộc cơ sở trả lỗi không tìm thấy.

**Trạng thái sau thao tác.** Khách nhận được báo giá có thời hạn. Việc xem báo giá chưa giữ phòng và chưa bảo đảm giá sẽ giữ nguyên.

**Ngoại lệ.** Giao diện dừng gửi yêu cầu khi báo giá hết hạn sau năm phút. • Khi tạo đơn, máy chủ tính lại giá và từ chối nếu tổng dự kiến gửi kèm khác kết quả mới.

[AD-43](33B-So-do.md#ad-43) và [SD-43](33B-So-do.md#sd-43) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-09)

### TC-44

**Giữ phòng bằng số điện thoại xác thực qua SMS** · [UC-44](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L299) · US-4.2 · Khách chưa đăng nhập hoặc chưa xác thực số điện thoại

**Điều kiện.** Báo giá trên màn hình còn hiệu lực và khách có thể nhận tin nhắn.

1. Khách điền thông tin liên hệ, chọn phương thức thanh toán và yêu cầu giữ chỗ.
2. Khách nhập mã OTP từ tin nhắn. Máy chủ xác minh kết quả Firebase và đối chiếu số điện thoại với đơn.
3. Hệ thống kiểm tra sức chứa, tìm phòng còn trống cho lịch thuê rồi tính lại giá.
4. Hệ thống tạo đơn chờ thanh toán, cấp mã tra cứu và ấn định thời hạn giữ chỗ 15 phút.

**Kết quả cần kiểm tra**

- Khi số từ Firebase khác số liên hệ sau chuẩn hóa, yêu cầu bị từ chối.
- Khi phòng bị chiếm sau lần đọc đầu, máy chủ kiểm tra lại sau khóa và không tạo đơn trùng.
- Đơn mới thành công ở trạng thái PendingPayment và được giữ 15 phút.

**Trạng thái sau thao tác.** Khách có thể theo dõi thời gian còn lại và số tiền cần nộp trên trang tra cứu.

**Ngoại lệ.** Nếu dịch vụ xác minh không sẵn sàng hoặc số điện thoại không khớp, hệ thống từ chối yêu cầu. • Nếu không còn phòng phù hợp, khách phải chọn lại hạng phòng hoặc lịch thuê.

[AD-44](33B-So-do.md#ad-44) và [SD-44](33B-So-do.md#sd-44) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-09)

### TC-45

**Đặt phòng cho mình hoặc đặt hộ bằng tài khoản đã xác thực** · [UC-45](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L299) · US-4.2 · Thành viên đặt phòng

**Điều kiện.** Thành viên đã đăng nhập, có số điện thoại được xác thực và báo giá còn hạn.

1. Thành viên kiểm tra thông tin trên thẻ tài khoản.
2. Nếu đặt hộ, thành viên bật lựa chọn đặt cho người khác và điền thông tin người nhận phòng thực tế.
3. Máy chủ kiểm tra số điện thoại đã xác thực của tài khoản, đối chiếu sức chứa, lịch trống và giá.
4. Hệ thống lưu thông tin người nhận phòng cùng đơn và trả mã tra cứu.

**Kết quả cần kiểm tra**

- Thiếu tên, email hợp lệ hoặc điện thoại thì không tạo đơn.
- Khi đặt hộ bằng tài khoản đã xác thực số, đơn ghi nhận liên hệ người nhận phòng.
- Khi tổng dự kiến khác giá tính lại, giao dịch tạo đơn được hoàn tác.

**Trạng thái sau thao tác.** Đơn giữ chỗ có thời hạn 15 phút. Với đặt hộ, trạng thái xác thực của tài khoản không chứng minh người nhận phòng đã tự xác minh số điện thoại.

**Ngoại lệ.** Nếu tài khoản chưa có số điện thoại đã xác thực, khách cần xác minh qua SMS. • Thiếu tên hoặc số điện thoại nhận thông tin thì yêu cầu bị từ chối.

[AD-45](33B-So-do.md#ad-45) và [SD-45](33B-So-do.md#sd-45) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-09)

## UCD-10

**Tra cứu và thay đổi đơn trực tuyến**

### TC-46

**Tra cứu tình trạng đặt phòng** · [UC-46](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L357) · US-4.2 · Khách có mã đặt phòng

**Điều kiện.** Khách có mã xác nhận hoặc mã tra cứu của đơn.

1. Khách mở liên kết tra cứu hoặc nhập mã trên trang trạng thái.
2. Hệ thống đối chiếu mã với đơn, kiểm tra việc thu hồi và thời hạn của mã tra cứu.
3. Khách kiểm tra tên cơ sở, hạng phòng, lịch thuê và thông tin liên hệ đã che một phần.
4. Khách xem trạng thái đơn và thời gian còn lại nếu đơn đang được giữ.

**Kết quả cần kiểm tra**

- Mã đã thu hồi không trả thông tin đặt phòng.
- Mã hợp lệ trả tên, email và điện thoại đã che một phần.
- Mã còn hiệu lực của đơn chờ quá hạn giữ trả trạng thái Expired.

**Trạng thái sau thao tác.** Khách biết tình trạng hiện tại của đơn trước khi chọn thao tác tiếp theo.

**Ngoại lệ.** Nếu mã không khớp hoặc đã bị thu hồi, hệ thống không trả chi tiết đơn. • Khi thời hạn giữ chỗ kết thúc, mã tra cứu còn hiệu lực vẫn cho phép khách xem tình trạng hết hạn.

[AD-46](33B-So-do.md#ad-46) và [SD-46](33B-So-do.md#sd-46) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

### TC-47

**Gia hạn một lượt giữ phòng** · [UC-47](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L371) · US-4.2 · Khách có mã tra cứu bảo mật

**Điều kiện.** Đơn trực tuyến đang chờ thanh toán, chưa gia hạn và còn tối đa ba phút theo giao diện.

1. Khách mở trang trạng thái khi đồng hồ đếm ngược sắp hết.
2. Khách chọn Gia hạn thêm 5 phút.
3. Máy chủ kiểm tra mã, thời hạn và số lần gia hạn, sau đó kiểm tra lại cơ sở và phòng đã giữ.
4. Hệ thống cộng năm phút vào thời điểm hết hạn cũ, tăng số lần gia hạn và cập nhật đồng hồ.

**Kết quả cần kiểm tra**

- Hạn cũ 10 giờ 15 được gia hạn thành 10 giờ 20 dù khách gửi lúc 10 giờ 13.
- Lần gia hạn thứ hai bị từ chối với ERR_HOLD_EXTENSION_LIMIT_REACHED.
- Chỉ gửi mã xác nhận thì bị từ chối với ERR_AUTHORIZATION_REQUIRED.

**Trạng thái sau thao tác.** Mốc hết hạn mới thay cho mốc cũ. Khách không thể gia hạn lần thứ hai.

**Ngoại lệ.** Hệ thống từ chối nếu đơn đã hết hạn, đã xác nhận hoặc đã hủy. • Nếu đã gia hạn một lần hoặc phòng không còn khả dụng, hệ thống không kéo dài thời hạn.

[AD-47](33B-So-do.md#ad-47) và [SD-47](33B-So-do.md#sd-47) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

### TC-48

**Kiểm tra đơn khi hết thời hạn giữ phòng** · [UC-48](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L357) · US-4.2 · Khách chưa hoàn tất thanh toán

**Điều kiện.** Đơn đang chờ thanh toán đã đến mốc hết hạn, kể cả thời gian gia hạn nếu có.

1. Khách mở lại đơn bằng mã tra cứu còn hiệu lực.
2. Máy chủ so sánh thời hạn giữ chỗ với giờ hiện tại và trả trạng thái Expired cho đơn chờ đã quá hạn.
3. Trang tra cứu báo hết hạn. Khi xét tồn phòng, hệ thống bỏ qua lượt giữ này.
4. Tác vụ nền tìm các lượt hết hạn chưa có dấu thông báo và ghi thời điểm gửi khi thành công.

**Kết quả cần kiểm tra**

- Đơn PendingPayment quá hạn hiển thị Expired và không còn chặn lịch phòng.
- Đơn Confirmed không chuyển sang Expired vì mốc giữ cũ.
- Gửi thông báo thất bại thì không ghi dấu đã gửi, tác vụ nền có thể thử lại.

**Trạng thái sau thao tác.** Phòng không còn bị đơn này giữ. Trạng thái lưu trong cơ sở dữ liệu vẫn có thể là PendingPayment.

**Ngoại lệ.** Nếu gửi thông báo thất bại, lượt quét sau có thể thử lại. • Nếu đơn đã được xác nhận, hệ thống không áp dụng quy tắc hết hạn cho trạng thái chờ.

[AD-48](33B-So-do.md#ad-48) và [SD-48](33B-So-do.md#sd-48) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

### TC-49

**Đổi lịch lưu trú của đơn trực tuyến** · [UC-49](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L386) · US-4.2 · Khách có mã tra cứu bảo mật

**Điều kiện.** Đơn còn đủ điều kiện đổi lịch và chưa bắt đầu lưu trú.

1. Khách mở đơn, chọn đổi lịch và kiểm tra khoảng thời gian hiện tại.
2. Khách chọn giờ bắt đầu cùng thời lượng thuê, hoặc ngày nhận và trả phòng mới, rồi gửi yêu cầu.
3. Máy chủ kiểm tra quyền tra cứu, tìm phòng cùng hạng đáp ứng lịch mới và tính lại tiền.
4. Khách xem lịch và giá sau khi hệ thống cập nhật đơn.

**Kết quả cần kiểm tra**

- Phòng hiện tại trùng lịch kể cả thời gian đệm thì trả ERR_ROOM_UNAVAILABLE và giữ nguyên đơn.
- Từ chối giờ nhận đã qua, cách hiện tại hơn 365 ngày hoặc kỳ thuê dài hơn 365 ngày.
- Đổi lịch thành công cập nhật giá và giữ nguyên hạn giữ chỗ.

**Trạng thái sau thao tác.** Đơn mang lịch mới. Việc đổi lịch không cấp lại một lượt giữ chỗ 15 phút.

**Ngoại lệ.** Hệ thống từ chối nếu giờ nhận không ở tương lai hoặc lịch vượt giới hạn 365 ngày. • Không thể đổi lịch nếu giữ chỗ đã hết hạn hoặc không còn phòng phù hợp.

[AD-49](33B-So-do.md#ad-49) và [SD-49](33B-So-do.md#sd-49) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

### TC-50

**Xem phí và khoản hoàn dự kiến trước khi hủy** · [UC-50](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L431) · US-4.2 · Khách có mã tra cứu bảo mật

**Điều kiện.** Khách mở đơn và muốn đánh giá chi phí hủy.

1. Khách mở hộp thoại hủy phòng.
2. Hệ thống kiểm tra hiệu lực mã và tính khoản hoàn dự kiến theo chính sách áp dụng cho đơn.
3. Khách xem phí, số tiền có thể nhận lại và điều kiện hủy.
4. Khách đóng hộp thoại để giữ nguyên đơn hoặc chuyển sang xác nhận hủy.

**Kết quả cần kiểm tra**

- Mã đã thu hồi hoặc hết hạn trả 404 và không tiết lộ số tiền.
- CanCancel bằng false thì khách thấy lý do và không thể xác nhận.
- Đóng bản xem trước không đổi trạng thái đơn và không tạo yêu cầu hoàn tiền.

**Trạng thái sau thao tác.** Khách có số liệu để quyết định. Xem trước chưa làm đổi trạng thái đơn.

**Ngoại lệ.** Mã hết hạn hoặc bị thu hồi thì hệ thống không cung cấp bản tính. • Nếu đơn không đủ điều kiện, giao diện không cho xác nhận hủy.

[AD-50](33B-So-do.md#ad-50) và [SD-50](33B-So-do.md#sd-50) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

### TC-51

**Xác nhận hủy đơn trực tuyến** · [UC-51](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L446) · US-4.2 · Khách có mã tra cứu bảo mật

**Điều kiện.** Kết quả xem trước cho phép hủy và khách chấp nhận mức phí dự kiến.

1. Khách nhập lý do nếu cần và có thể bổ sung email hoặc số điện thoại để đối chiếu.
2. Khách xác nhận hủy. Máy chủ kiểm tra lại mã, trạng thái đơn và chính sách tại thời điểm xử lý.
3. Hệ thống chuyển đơn sang trạng thái đã hủy và lưu lý do.
4. Nếu có tiền được hoàn, hệ thống lập yêu cầu hoàn tiền chờ duyệt.

**Kết quả cần kiểm tra**

- Từ chối khi khách cung cấp email hoặc số điện thoại không khớp.
- Gửi lại yêu cầu hợp lệ cho đơn đã hủy trả chi tiết cũ, không tạo thêm khoản hoàn.
- Chỉ lập khoản hoàn chờ duyệt khi số tiền hoàn lớn hơn 0.

**Trạng thái sau thao tác.** Đơn đã hủy không còn giữ phòng. Khoản hoàn chờ duyệt chưa phải khoản đã chi cho khách.

**Ngoại lệ.** Nếu thông tin đối chiếu do khách nhập không khớp, hệ thống từ chối. • Nếu lượt giữ đã hết hạn hoặc trạng thái không còn cho phép hủy, khách phải kiểm tra lại đơn.

[AD-51](33B-So-do.md#ad-51) và [SD-51](33B-So-do.md#sd-51) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-10)

## UCD-11

**Thanh toán trực tuyến**

### TC-60

**Đặt cọc qua VietQR** · [UC-60](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L406) · US-6.1 · Khách đặt phòng

**Điều kiện.** Lượt giữ phòng còn hạn, còn thiếu tiền cọc và cơ sở đã cấu hình tài khoản nhận tiền.

1. Khách mở trang tra cứu, chọn VietQR và chọn đặt cọc.
2. Trang tính phần cọc còn thiếu và tạo mã với nội dung DATCOC kèm mã đặt phòng.
3. Khách kiểm tra người nhận và số tiền trên ứng dụng ngân hàng trước khi chuyển.
4. SePay báo tiền vào. Máy chủ xác thực thông báo, đối chiếu tài khoản và cộng khoản thu hợp lệ với số đã nhận.

**Kết quả cần kiểm tra**

- Phần cọc đề nghị bằng cọc yêu cầu trừ tiền đã thu, tối đa bằng dư nợ ở chế độ thông thường.
- Nếu tổng thu thấp hơn ngưỡng trên 100 đồng, khoản thu được lưu và đơn chờ chưa được xác nhận.
- Tiền đến sau hạn giữ tạo cảnh báo, không tự xác nhận đơn.

**Trạng thái sau thao tác.** Đơn chuyển sang đã xác nhận khi đủ điều kiện. Khách vẫn còn phần tiền phòng chưa thanh toán.

**Ngoại lệ.** Nếu tổng thu chưa đạt ngưỡng, hệ thống ghi nhận khoản thu và giữ trạng thái chờ. • Tiền đến khi lượt giữ đã hết hạn tạo cảnh báo để nhân viên kiểm tra.

[AD-60](33B-So-do.md#ad-60) và [SD-60](33B-So-do.md#sd-60) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-11)

### TC-61

**Thanh toán toàn bộ qua VietQR** · [UC-61](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L406) · US-6.1 · Khách đặt phòng

**Điều kiện.** Khách còn dư nợ và trang đặt phòng đang cho phép thanh toán.

1. Khách chọn trả toàn bộ và kiểm tra số dư sau khi trừ các khoản đã trả.
2. Trang tạo lại mã QR với nội dung THANHTOAN kèm mã đơn.
3. Khách chuyển khoản. Máy chủ đối chiếu thông báo SePay và kiểm tra mã giao dịch trước khi ghi thu.
4. Khách tải lại đơn và kiểm tra số dư.

**Kết quả cần kiểm tra**

- Nội dung THANHTOAN kèm mã đơn và số tiền đề nghị bằng dư nợ ở chế độ thông thường.
- Gửi lại cùng mã giao dịch SePay không tăng tổng thu.
- Khi quy đổi thử nghiệm làm thay đổi số tiền, tham chiếu có DEMO_OVERRIDE.

**Trạng thái sau thao tác.** Khi tổng tiền ghi nhận đủ giá trị đơn, số dư bằng 0. Trạng thái đã xác nhận riêng lẻ chưa chứng minh khách đã trả đủ.

**Ngoại lệ.** Thông báo lặp cùng giao dịch không được cộng lần nữa. • Trên môi trường thử có cấu hình quy đổi, số ghi nhận có thể cao hơn số thực chuyển. Bản ghi lưu dấu DEMO_OVERRIDE khi hai số khác nhau.

[AD-61](33B-So-do.md#ad-61) và [SD-61](33B-So-do.md#sd-61) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-11)

### TC-62

**Thanh toán thử qua VNPay Sandbox** · [UC-62](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L329) · US-6.1 · Khách đặt phòng

**Điều kiện.** Môi trường thử đã bật enableVnpay, cấu hình cổng và có đơn chờ thanh toán hợp lệ.

1. Khách chọn VNPay. Máy chủ tính số tiền còn lại của đơn và tạo liên kết.
2. Khách hoàn thành giao dịch trên cổng thử rồi quay về trang tra cứu.
3. Máy chủ kiểm tra thông báo giao dịch IPN do cổng gửi. Với giao dịch thành công hợp lệ, máy chủ ghi thu và xác nhận đơn.
4. Trang tra cứu kiểm tra phản hồi chuyển hướng và đọc lại dữ liệu đơn.

**Kết quả cần kiểm tra**

- Tắt enableVnpay thì trang ẩn lựa chọn VNPay.
- IPN sai chữ ký nhận mã 97 và không tạo khoản thu.
- IPN thành công đủ điều kiện tạo khoản thu và chuyển đơn sang Confirmed.

**Trạng thái sau thao tác.** Khách tra cứu được kết quả trên hệ thống thử. Cần đối chiếu bản ghi thanh toán riêng với kết quả trình duyệt.

**Ngoại lệ.** Nếu tắt cờ chức năng, trang ẩn lựa chọn VNPay. • Nếu chữ ký IPN không hợp lệ, máy chủ từ chối ghi thu.

[AD-62](33B-So-do.md#ad-62) và [SD-62](33B-So-do.md#sd-62) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-11)

## UCD-12

**Thu tiền và đối chiếu ca**

### TC-63

**Ghi thêm phí dịch vụ tại quầy** · [UC-63](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReservationsController.cs#L370) · US-6.1 · Thu ngân

**Điều kiện.** Nhân viên đang làm việc tại chi nhánh có đơn được phép bổ sung chi phí.

1. Thu ngân tra cứu bảng kê của đơn và mở mục thêm dịch vụ hoặc phụ thu.
2. Thu ngân chọn khoản phí, nhập số lượng, đơn giá và xác nhận.
3. Máy chủ kiểm tra đơn, nhân số lượng với đơn giá, làm tròn đến đồng và cộng vào tổng tiền.
4. Thu ngân kiểm tra dòng phí vừa thêm cùng số dư mới.

**Kết quả cần kiểm tra**

- Dòng phí bằng số lượng nhân đơn giá, làm tròn nửa đồng ra xa 0.
- Đơn đã hủy hoặc đã trả phòng không tăng tổng tiền.

**Trạng thái sau thao tác.** Bảng kê phản ánh khoản phải thu tăng thêm. Nghiệp vụ thu tiền diễn ra riêng.

**Ngoại lệ.** Đơn đã hủy hoặc khách đã trả phòng không nhận thêm khoản phí. • Máy chủ từ chối nếu nhân viên không còn quyền tại chi nhánh.

[AD-63](33B-So-do.md#ad-63) và [SD-63](33B-So-do.md#sd-63) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-12)

### TC-64

**Ghi nhận tiền thu tại quầy** · [UC-64](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L48) · US-6.1 · Thu ngân có quyền PAYMENTS:Create

**Điều kiện.** Thu ngân đã chọn chi nhánh và tìm thấy đơn còn phải thu.

1. Thu ngân kiểm tra bảng kê và chọn tiền mặt hoặc chuyển khoản.
2. Thu ngân nhập số tiền, đánh dấu khoản cọc nếu có và đối chiếu chứng từ trước khi xác nhận.
3. Máy chủ kiểm tra số dư và khóa chống ghi lặp nếu yêu cầu có gửi khóa.
4. Thu ngân kiểm tra khoản thu trong lịch sử và số tiền còn lại.

**Kết quả cần kiểm tra**

- Không ghi khoản thu lớn hơn dư nợ hoặc không dương.
- Đơn giữ trực tuyến đang chờ phải còn hạn và tổng thu phải đủ cọc.

**Trạng thái sau thao tác.** Hệ thống ghi khoản thu hoàn tất. Đơn chờ đủ điều kiện chuyển sang đã xác nhận.

**Ngoại lệ.** Số tiền phải dương và không vượt số dư. • Đối với đơn trực tuyến chờ thanh toán, máy chủ từ chối nếu hết hạn hoặc tổng thu chưa đủ cọc.

[AD-64](33B-So-do.md#ad-64) và [SD-64](33B-So-do.md#sd-64) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-12)

### TC-71

**Mở ca thu ngân** · [UC-71](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs#L67) · US-6.3 · Thu ngân có quyền PAYMENTS:Update

**Điều kiện.** Thu ngân đã chọn chi nhánh và chưa có ca đang mở tại đó.

1. Thu ngân kiểm đếm tiền mặt được bàn giao trước giờ làm.
2. Thu ngân nhập số tiền đầu ca bằng đồng Việt Nam, ghi chú nếu cần rồi chọn mở ca.
3. Máy chủ kiểm tra ca đang mở theo người dùng và chi nhánh, tạo mã ca và ghi số dư đầu kỳ.
4. Thu ngân kiểm tra mã ca và giờ mở trên màn hình.

**Kết quả cần kiểm tra**

- Mở ca với 500.000 đồng thì tiền mặt dự kiến ban đầu bằng 500.000 đồng.
- Cùng người dùng mở lại tại chi nhánh khi ca còn mở phải bị từ chối.

**Trạng thái sau thao tác.** Ca ở trạng thái mở. Tiền mặt dự kiến ban đầu bằng quỹ đầu ca.

**Ngoại lệ.** Biểu mẫu từ chối số âm hoặc số lẻ dưới một đồng. • Nếu cùng thu ngân đã có ca mở tại chi nhánh, hệ thống báo trùng.

[AD-71](33B-So-do.md#ad-71) và [SD-71](33B-So-do.md#sd-71) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-12)

### TC-72

**Đối chiếu giao dịch theo khung giờ trực** · [UC-72](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L304) · US-6.3 · Thu ngân có quyền PAYMENTS:Read

**Điều kiện.** Thu ngân đã chọn chi nhánh và ngày bắt đầu ca.

1. Thu ngân mở báo cáo ca trực và chọn ca sáng, chiều hoặc đêm.
2. Máy chủ lấy giao dịch trong khung giờ Việt Nam tương ứng. Ca đêm bắt đầu lúc 22 giờ và kết thúc lúc 6 giờ hôm sau.
3. Thu ngân đối chiếu từng khoản thu và hoàn với chứng từ, sau đó kiểm tra số thu ròng bằng tổng thu trừ tổng hoàn.

**Kết quả cần kiểm tra**

- Ca đêm ngày D bao gồm giao dịch lúc 23 giờ ngày D và 5 giờ ngày D+1.
- Thu 900.000 đồng, hoàn 100.000 đồng thì thu ròng là 800.000 đồng.

**Trạng thái sau thao tác.** Thu ngân có số liệu theo khung giờ quy định. Giờ mở và đóng két thực tế có thể khác khung giờ này.

**Ngoại lệ.** Nếu danh sách trống, thu ngân kiểm tra lại ngày bắt đầu ca và chi nhánh. • Khi tải dữ liệu lỗi, thu ngân có thể yêu cầu tải lại.

[AD-72](33B-So-do.md#ad-72) và [SD-72](33B-So-do.md#sd-72) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-12)

### TC-73

**Đóng ca và ghi chênh lệch quỹ** · [UC-73](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/CashierShiftsController.cs#L83) · US-6.3 · Thu ngân có quyền PAYMENTS:Update

**Điều kiện.** Thu ngân đang có ca mở tại chi nhánh đã chọn.

1. Thu ngân mở cửa sổ đóng ca, đếm tiền trong két và nhập số thực đếm thay cho số gợi ý.
2. Máy chủ lấy quỹ đầu ca cộng thu tiền mặt rồi trừ hoàn tiền mặt trong khoảng mở ca tại chi nhánh.
3. Thu ngân xem chênh lệch bằng thực đếm trừ dự kiến, nhập ghi chú bàn giao và xác nhận.
4. Thu ngân kiểm tra kết quả trong lịch sử ca.

**Kết quả cần kiểm tra**

- Quỹ đầu 500.000 đồng, thu mặt 300.000 đồng và hoàn mặt 50.000 đồng cho dự kiến 750.000 đồng. Đếm được 740.000 đồng thì thiếu 10.000 đồng.
- Đóng lại ca Closed bị từ chối. Khoản chuyển khoản không làm tăng quỹ tiền mặt.

**Trạng thái sau thao tác.** Hệ thống lưu số dự kiến, số thực đếm và chênh lệch. Chuyển khoản không làm tăng tiền mặt trong két.

**Ngoại lệ.** Ca đã đóng không được đóng lại. • Nếu nhiều người mở ca trùng giờ tại cùng chi nhánh, cần đối chiếu chứng từ vì phép tính hiện dùng chung khoảng giao dịch của chi nhánh.

[AD-73](33B-So-do.md#ad-73) và [SD-73](33B-So-do.md#sd-73) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-12)

## UCD-13

**Xử lý hoàn tiền**

### TC-65

**Phê duyệt yêu cầu hoàn tiền** · [UC-65](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L185) · US-6.1 · Người quản lý có quyền PAYMENTS:Approve

**Điều kiện.** Yêu cầu hoàn tiền đang chờ duyệt tại chi nhánh được phép quản lý.

1. Người duyệt tìm yêu cầu theo mã đơn và mở chi tiết.
2. Người duyệt đối chiếu tiền đã thu, phí hủy và số đề nghị hoàn.
3. Người duyệt chọn phê duyệt, ghi chú nếu cần rồi xác nhận.
4. Máy chủ kiểm tra quyền, tình trạng yêu cầu và ghi người duyệt cùng thời điểm.

**Kết quả cần kiểm tra**

- Tham chiếu chứa APPROVED, người duyệt và thời điểm, chưa ghi chi hoàn tất.
- Duyệt lại yêu cầu mang dấu APPROVED bị từ chối.

**Trạng thái sau thao tác.** Yêu cầu mang dấu APPROVED và chờ xác nhận chi. Chưa phát sinh khoản chi hoàn tất.

**Ngoại lệ.** Thiếu quyền phê duyệt thì máy chủ từ chối. • Yêu cầu đã duyệt, đã từ chối hoặc đã chi không được duyệt lại.

[AD-65](33B-So-do.md#ad-65) và [SD-65](33B-So-do.md#sd-65) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-13)

### TC-66

**Từ chối yêu cầu hoàn tiền** · [UC-66](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L212) · US-6.1 · Người quản lý có quyền PAYMENTS:Approve

**Điều kiện.** Người quản lý đã mở một yêu cầu chờ duyệt và có căn cứ từ chối.

1. Người quản lý kiểm tra mã đặt phòng cùng số tiền khách yêu cầu hoàn.
2. Người quản lý chọn từ chối, nhập lý do và xác nhận.
3. Máy chủ kiểm tra phạm vi chi nhánh rồi ghi quyết định vào nhật ký.
4. Người quản lý kiểm tra trạng thái mới trong danh sách.

**Kết quả cần kiểm tra**

- Lý do trống bị từ chối trước khi ghi quyết định.
- Yêu cầu bị từ chối có trạng thái Failed và tham chiếu chứa REJECTED.

**Trạng thái sau thao tác.** Hệ thống ghi yêu cầu bị từ chối. Yêu cầu này không đủ điều kiện xác nhận chi.

**Ngoại lệ.** Nếu bỏ trống lý do, biểu mẫu yêu cầu nhập lại. • Không thể từ chối khoản đã chi hoàn tất.

[AD-66](33B-So-do.md#ad-66) và [SD-66](33B-So-do.md#sd-66) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-13)

### TC-67

**Xác nhận đã chi hoàn tiền** · [UC-67](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PaymentsController.cs#L243) · US-6.1 · Người quản lý có quyền PAYMENTS:Approve

**Điều kiện.** Yêu cầu đã được duyệt. Người chi có chứng từ thanh toán thực tế.

1. Người quản lý mở yêu cầu đã duyệt và đối chiếu số tiền với chứng từ.
2. Người quản lý chọn phương thức chi, nhập mã giao dịch ngân hàng hoặc số phiếu chi rồi xác nhận.
3. Máy chủ kiểm tra lại yêu cầu, ghi phương thức và thời điểm chi, sau đó cập nhật nhật ký.

**Kết quả cần kiểm tra**

- Không có mã chứng từ hoặc không có dấu APPROVED thì không ghi chi.
- Chi thành công lưu Completed, phương thức, người chi và mã chứng từ.

**Trạng thái sau thao tác.** Khoản hoàn chuyển sang hoàn tất. Thao tác này ghi nhận một lần chi đã diễn ra bên ngoài phần mềm.

**Ngoại lệ.** Thiếu mã chứng từ thì hệ thống yêu cầu bổ sung. • Máy chủ từ chối yêu cầu chưa duyệt, bị từ chối hoặc đã chi.

[AD-67](33B-So-do.md#ad-67) và [SD-67](33B-So-do.md#sd-67) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-13)

## UCD-14

**Phát hành và tra cứu hóa đơn**

### TC-68

**Phát hành hóa đơn cho đơn đặt phòng** · [UC-68](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L127) · US-6.2 · Nhân viên có quyền INVOICES:Create

**Điều kiện.** Đơn thuộc phạm vi truy cập và chưa có hóa đơn đã phát hành còn hiệu lực.

1. Nhân viên đối chiếu đơn, thông tin bên mua và các khoản tính tiền.
2. Ứng dụng khách gửi yêu cầu phát hành qua API kèm mã đơn.
3. Máy chủ kiểm tra điều kiện, lập các dòng hóa đơn và lấy mã số thuế từ cấu hình khi cần.
4. Nhân viên tra cứu chứng từ trong sổ hóa đơn.

**Kết quả cần kiểm tra**

- Với đơn đủ điều kiện, trả chi tiết hóa đơn Issued và các khoản thanh toán.
- Yêu cầu phát hành lại khi hóa đơn Issued còn hiệu lực phải báo xung đột.

**Trạng thái sau thao tác.** Hệ thống trả chi tiết hóa đơn. Đã xác định API phát hành, chưa xác nhận nút phát hành riêng trên giao diện.

**Ngoại lệ.** Đơn đã hủy hoặc khách không đến không đủ điều kiện. • Máy chủ báo xung đột khi đã có hóa đơn còn hiệu lực.

[AD-68](33B-So-do.md#ad-68) và [SD-68](33B-So-do.md#sd-68) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-14)

### TC-69

**Tải hóa đơn PDF và tra cứu bằng mã QR** · [UC-69](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L214) · US-6.2 · Nhân viên có quyền đọc hóa đơn và báo cáo

**Điều kiện.** Đơn đã có hóa đơn trong phạm vi chi nhánh được phép xem.

1. Nhân viên mở chi tiết trong sổ hóa đơn, chọn tải PDF và kiểm tra mã đơn.
2. Máy chủ tìm hóa đơn, kiểm tra chi nhánh và lấy mã số thuế theo cấu hình nếu chứng từ còn thiếu.
3. Dịch vụ tạo mã QR từ mã tra cứu còn hiệu lực hoặc mã xác nhận đặt phòng khi có.
4. Nhân viên mở tệp, đối chiếu tổng tiền và quét mã để kiểm tra đường dẫn.

**Kết quả cần kiểm tra**

- Khi có mã tra cứu còn hiệu lực, QR trong PDF dẫn đến trang tra cứu.
- Khi không tìm thấy hóa đơn, API không trả nội dung PDF.

**Trạng thái sau thao tác.** Nhân viên có bản PDF để lưu hoặc in. Mã QR trên hóa đơn phục vụ tra cứu.

**Ngoại lệ.** Nếu không tìm thấy hóa đơn, API không trả tệp. • Nếu không có mã tra cứu và không xác định được mã đặt phòng, cần kiểm tra lại dữ liệu trước khi giao chứng từ.

[AD-69](33B-So-do.md#ad-69) và [SD-69](33B-So-do.md#sd-69) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-14)

### TC-70

**Gửi hóa đơn đến email của khách** · [UC-70](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L176) · US-6.2 · Nhân viên được phép xem chứng từ

**Điều kiện.** Nhân viên đã đăng nhập, mở được hóa đơn và có địa chỉ nhận của khách.

1. Nhân viên mở cửa sổ in, kiểm tra địa chỉ nhận và chọn gửi.
2. Máy chủ xác định đơn trong phạm vi được phép và kiểm tra địa chỉ.
3. Dịch vụ chuẩn bị nội dung thư, thử tạo PDF và gửi qua SMTP.
4. Nhân viên kiểm tra kết quả gửi. Khi cần, đối chiếu thêm cờ có tệp đính kèm trong phản hồi.

**Kết quả cần kiểm tra**

- Địa chỉ sai định dạng trả ERR_INVALID_EMAIL và không gọi dịch vụ thư.
- Nếu tạo PDF lỗi, vẫn thử gửi nội dung thư và trả cờ đính kèm bằng sai.

**Trạng thái sau thao tác.** Kết quả phân biệt trạng thái gửi và tình trạng đính kèm. Cần kiểm tra hộp thư để xác nhận khách đã nhận.

**Ngoại lệ.** Địa chỉ sai định dạng bị từ chối. • Nếu tạo PDF lỗi, dịch vụ vẫn có thể gửi thư thiếu tệp. • Nếu SMTP chưa cấu hình hoặc bị tắt, kết quả gửi trả về giá trị sai.

[AD-70](33B-So-do.md#ad-70) và [SD-70](33B-So-do.md#sd-70) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-14)

### TC-76

**Tra cứu sổ hóa đơn và công nợ tháng** · [UC-76](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/InvoicesController.cs#L96) · US-7.1 · Nhân viên có quyền đọc báo cáo và hóa đơn

**Điều kiện.** Nhân viên đã chọn phạm vi dữ liệu và tháng cần đối chiếu.

1. Nhân viên mở sổ hóa đơn và xem số đã lập, số đã thu cùng số còn nợ của tháng.
2. Nhân viên lọc danh sách theo thời gian, trạng thái hoặc từ khóa.
3. Nhân viên mở từng hóa đơn để đối chiếu các dòng phí với lịch sử thanh toán.
4. Nhân viên kiểm tra số hóa đơn còn dư nợ và số hóa đơn đã hủy.

**Kết quả cần kiểm tra**

- Tháng 13 hoặc năm 1999 trả ERR_INVALID_BILLING_MONTH.
- Hóa đơn Voided được đếm riêng và không cộng vào số tiền Issued.

**Trạng thái sau thao tác.** Tổng công nợ căn cứ vào hóa đơn phát hành trong tháng. Hóa đơn đã hủy được đếm riêng.

**Ngoại lệ.** Kỳ tổng hợp sai tháng hoặc năm bị từ chối. • Nếu danh sách trống, nhân viên bỏ bộ lọc và kiểm tra lại phạm vi.

[AD-76](33B-So-do.md#ad-76) và [SD-76](33B-So-do.md#sd-76) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-14)

## UCD-15

**Báo cáo hiệu quả kinh doanh**

### TC-74

**Theo dõi công suất và doanh thu chi nhánh** · [UC-74](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L114) · US-7.1 · Người quản lý có quyền REPORTS:Read

**Điều kiện.** Người quản lý được phép xem báo cáo của chi nhánh đã chọn.

1. Người quản lý mở báo cáo chi nhánh, chọn khoảng ngày và hạng phòng nếu cần.
2. Máy chủ tính số đêm phòng bán được trong kỳ, loại các đơn đã hủy, chờ thanh toán hoặc khách không đến.
3. Người quản lý đọc công suất phòng và so sánh giá bình quân trên đêm đã bán (ADR) với doanh thu trên đêm sẵn có (RevPAR).
4. Người quản lý xem biểu đồ từng ngày để xác định thời điểm biến động.

**Kết quả cần kiểm tra**

- Với hai phòng trong một ngày, bán một đêm giá 800.000 đồng cho công suất 50%, ADR 800.000 đồng và RevPAR 400.000 đồng.
- Ngày đầu sau ngày cuối trả ERR_INVALID_DATE_RANGE. Không bán được đêm nào thì ADR bằng 0.

**Trạng thái sau thao tác.** Người quản lý có số liệu theo kỳ. Một lượt nhận và trả phòng cùng ngày được tính là một đêm trong phép tính này.

**Ngoại lệ.** Nếu ngày bắt đầu sau ngày kết thúc, máy chủ từ chối truy vấn. • Khi không có đêm bán được, ADR bằng 0.

[AD-74](33B-So-do.md#ad-74) và [SD-74](33B-So-do.md#sd-74) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-15)

### TC-75

**So sánh hiệu quả giữa các chi nhánh** · [UC-75](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L45) · US-7.1 · Chủ cơ sở có phạm vi toàn chuỗi và quyền REPORTS:Read

**Điều kiện.** Tài khoản được phép xem báo cáo toàn doanh nghiệp.

1. Chủ cơ sở mở thẻ toàn chuỗi và chọn kỳ báo cáo.
2. Hệ thống trả số liệu tổng hợp và các chỉ số theo từng chi nhánh.
3. Chủ cơ sở sắp xếp bảng theo doanh thu hoặc RevPAR rồi đối chiếu thứ hạng với công suất phòng.
4. Chủ cơ sở xem biểu đồ để so sánh các chi nhánh trong cùng kỳ.

**Kết quả cần kiểm tra**

- Chi nhánh có doanh thu phân bổ 2 triệu đồng trên 10 đêm sẵn có đạt RevPAR 200.000 đồng.
- Tài khoản chỉ có phạm vi chi nhánh không được truy vấn báo cáo toàn chuỗi.

**Trạng thái sau thao tác.** Chủ cơ sở xác định được chi nhánh cần xem xét sâu hơn. Bảng xếp hạng chưa cho biết nguyên nhân chênh lệch.

**Ngoại lệ.** Với tài khoản chỉ có phạm vi chi nhánh, giao diện ẩn thẻ toàn chuỗi. • Nếu tải báo cáo lỗi, người xem kiểm tra lại kỳ lọc trước khi tải lại.

[AD-75](33B-So-do.md#ad-75) và [SD-75](33B-So-do.md#sd-75) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-15)

### TC-77

**Xuất báo cáo doanh thu ra tệp** · [UC-77](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/ReportsController.cs#L156) · US-7.1 · Người quản lý có quyền REPORTS:Read

**Điều kiện.** Người quản lý đã chọn kỳ báo cáo và phạm vi được phép xem.

1. Người quản lý kiểm tra ngày đầu, ngày cuối và phạm vi chi nhánh hoặc chuỗi.
2. Người quản lý chọn CSV, Excel hoặc PDF. Trình duyệt gửi khoảng ngày cùng mã chi nhánh theo phạm vi.
3. Máy chủ kiểm tra quyền và tạo tệp theo định dạng đã chọn.
4. Người quản lý mở tệp, đối chiếu kỳ và số liệu trước khi lưu.

**Kết quả cần kiểm tra**

- Chọn CSV trả tệp text/csv mã hóa UTF-8, có thông tin trạng thái đơn.
- Khi không có quyền đọc báo cáo, yêu cầu xuất không trả tệp dữ liệu.

**Trạng thái sau thao tác.** Người quản lý có bản báo cáo theo kỳ và phạm vi đã gửi.

**Ngoại lệ.** Nếu truy vấn không hợp lệ, giao diện báo lỗi tải tệp. • Các lệnh xuất hiện tại không gửi bộ lọc hạng phòng. Khi đã chọn một hạng, cần bỏ lọc trên màn hình trước khi so sánh.

[AD-77](33B-So-do.md#ad-77) và [SD-77](33B-So-do.md#sd-77) · [Về bảng tra cứu](33A-Truy-vet.md#ucd-15)

---

[Danh mục báo cáo](README.md)
