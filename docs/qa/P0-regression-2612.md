# Kiểm thử hồi quy P0 trên máy cá nhân

Bốn ca dưới đây kiểm tra lại lỗi từng ghi nhận ngày 24/12 trên bản `b89bfbd3`. Mã nền `6d27f2d4` đã có thay đổi cho cả bốn ca. Tài liệu này mô tả cách xác minh, chưa ghi nhận kết quả chạy trên môi trường triển khai. Đối chiếu [hồ sơ UAT 26/12](../team/uat-26-12/bao-cao.md) theo mã T ở từng mục.

## Chạy nhanh bằng PowerShell

Mở PowerShell ở thư mục gốc chứa `backend` và `frontend` của bản cần thử. Chuẩn bị .NET SDK 10 và các gói NuGet đã khôi phục. Các bộ test sau tạo dữ liệu giả trong bộ nhớ, không cần đăng nhập hay khởi động máy chủ. Chạy từng lệnh để dễ khoanh vùng lỗi. Nếu chưa có gói phụ thuộc, khôi phục theo hướng dẫn dự án trước khi chạy.

~~~powershell
git rev-parse --short HEAD
git status --short
$web = 'backend/tests/HotelSaas.WebApi.Tests/HotelSaas.WebApi.Tests.csproj'
$app = 'backend/tests/HotelSaas.Application.Tests/HotelSaas.Application.Tests.csproj'

# R01
dotnet test $web --no-restore --filter 'FullyQualifiedName~RoomTypeFilter_AppliesToSummaryAndDownloads|FullyQualifiedName~Exports_RejectRoomTypesOutsideBranchOrTenant'

# R02
dotnet test $app --no-restore --filter 'FullyQualifiedName~OverlappingDrawers_UseCollectorAndPayer_NotCloserOrApprover'

# D01
dotnet test $app --no-restore --filter 'FullyQualifiedName~OccupancyRecommendationTests'

# E45
dotnet test $app --no-restore --filter 'FullyQualifiedName~Hold_InvalidEmail_RejectsBeforeWritingReservation|FullyQualifiedName~MaskEmail_HandlesLegacyAddresses|FullyQualifiedName~Reschedule_LegacyEmail_ReturnsSamePriceAndExpiryAsLookup|FullyQualifiedName~Reschedule_ConfirmedWithPostedService_PreservesFolioAndStockHistory'
~~~

Ở mã nền, bốn lệnh lần lượt chọn 5, 2, 7 và 19 trường hợp. Đọc số test thực sự chạy và tên từng nhóm. Nếu không tìm thấy test, build lỗi hoặc có test bị bỏ qua, đánh dấu **chưa đủ bằng chứng**. Có thể kiểm tra thêm thao tác truyền bộ lọc trên Angular khi đã có Node và các gói trong `frontend/node_modules`.

~~~powershell
npm.cmd --prefix frontend run test -- --watch=false --include=src/app/features/reports/reports.page.spec.ts
~~~

## Chuẩn bị kiểm tra bằng tay

- Dùng ứng dụng và API cục bộ trỏ vào dữ liệu thử riêng. Kiểm tra đích API trong thẻ Network trước khi thao tác. Dùng cổng thanh toán và dịch vụ thông báo giả lập, không chuyển tiền thật. Không nhập dữ liệu khách thật.
- Tách từng ca bằng chi nhánh thử hoặc kỳ khác nhau để đơn của ca này không thay đổi kết quả của ca kia. Dùng cơ sở đang hoạt động, đủ quyền và đã mở bán cho các ca giữ chỗ trực tuyến.
- Ghi phiên bản, ngày giờ, múi giờ, chi nhánh, vai trò và mã đơn đã ẩn bớt. Đặt tên tệp theo ca và bộ lọc để tránh ghi đè. Che dữ liệu cá nhân, mã tra cứu, cookie và chuỗi đăng nhập trên minh chứng.

### R01 · T16 · Tệp xuất đúng hạng phòng

**Người thử** là quản lý có quyền xem báo cáo tại một chi nhánh.

1. Chuẩn bị hai đơn đã xác nhận cùng ngày nhận, cùng cơ sở, một đêm, hạng A trị giá 1.200.000 đ và B trị giá 800.000 đ. Mỗi hạng có thêm một đơn đã hủy. Hạng C không có đơn. Tránh thuế, phụ thu, ưu đãi và các đơn khác trong kỳ.
2. Mở `/reports`, chọn báo cáo chi nhánh và kỳ chứa trọn hai đơn. Chọn lần lượt từng dòng dưới đây. Chờ số liệu tải xong rồi tải CSV, Excel và PDF cho mỗi bộ lọc.
3. Mở từng tệp. Đối chiếu mã đơn, tên bộ lọc, kỳ, số dòng dữ liệu và tổng giá trị với màn hình. Bỏ qua dòng tiêu đề và tổng. Hai đơn hủy phải vắng mặt.

| Bộ lọc | Đơn được phép xuất | Số dòng | Tổng giá trị đơn |
|---|---|---:|---:|
| A | Chỉ A | 1 | 1.200.000 đ |
| B | Chỉ B | 1 | 800.000 đ |
| C | Không có | 0 | 0 đ |
| Tất cả | A và B | 2 | 2.000.000 đ |

Trong Excel, mở trang **Doanh thu**, đọc hạng ở A3, mã đơn từ A5 và tổng cột K. Cột F là tiền phòng. Trong CSV cộng cột **Tổng Tiền (VND)**. Trong PDF xem **Tổng giá trị đơn**. Cột **Thực thu** có thể bằng 0 nếu chưa thu tiền. Test tự động chỉ kiểm tra chữ ký tệp PDF nên cần mở PDF để xác minh nội dung. Bộ test còn kiểm tra hạng ngoài chi nhánh hoặc doanh nghiệp trả HTTP 400 với `ERR_INVALID_ROOM_TYPE`.

### R02 · T11 · Không tính trùng khi hai ca giao nhau

**Người thử** gồm hai thu ngân A, B của cùng chi nhánh, mỗi người dùng một hồ sơ trình duyệt riêng. Quản lý xem lịch sử kết ca.

1. Mở `/payments` ở hai phiên. A và B mở hai ca riêng, mỗi két có 500.000 đ đầu ca. Ghi hai mã ca. Cả hai ca phải cùng đang mở.
2. A thu đúng một lần 300.000 đ tiền mặt cho đơn thử còn nợ ít nhất số này. B không thu. Tải lại cả hai phiên và kiểm tra chỉ có một chứng từ.
3. Đối chiếu trước khi chốt. A dự kiến 800.000 đ và B dự kiến 500.000 đ. Nhập đúng hai số đó khi đóng ca. Lịch sử phải ghi chênh lệch 0 đ ở cả hai két, tổng tiền mặt thu mới của hai ca là 300.000 đ.
4. Dùng hai ca và đơn mới, đảo thứ tự đóng. Kết quả từng két phải giữ nguyên. Bộ test nhanh kiểm tra thêm giao dịch qua nửa đêm, chuyển khoản, hoàn tiền mặt theo người chi, quản lý đóng hộ và khoản chưa xác định được người thu. Khoản không đủ thông tin khi hai ca giao nhau cần được cảnh báo và loại khỏi cả hai két.

Lưu hai bảng chốt và chứng từ đã ẩn thông tin. Nếu B bị báo thiếu 300.000 đ, ghi **không đạt**.

### D01 · T18 · Hết hạn giữ phòng phải giảm công suất và giá đề xuất

**Người thử** gồm quản lý có quyền xem gợi ý giá, lễ tân và khách thử đã xác minh.

1. Trong một hạng có đúng 5 phòng hoạt động, đặt giá gốc 1.000.000 đ mỗi đêm. Chọn ngày mà màn hình gợi ý đang tra cứu. Tạo ba đơn xác nhận cho ba phòng khác nhau cùng đêm, không áp dụng quy tắc giá khác.
2. Quản lý mở `/rates` và bảng gợi ý giá AI. Đọc đúng dòng hạng phòng. Đối chiếu phòng trống trên trang đặt phòng với cùng ngày, số người và hình thức thuê. Không bấm áp dụng giá.
3. Khách giữ phòng thứ tư và chưa trả cọc. Làm mới hai màn hình trước hạn và sau hạn ít nhất một phút, theo mốc hết hạn UTC do máy chủ trả về. Không gia hạn giữ. Với đúng thời điểm hết hạn, dùng bài test đồng hồ cố định `Occupancy_ExcludesDormantAndForeignRooms_DeduplicatesBookings_ExpiresAtExactDeadline`.
4. Đối chiếu thêm trường hợp đơn thứ tư được xác nhận rồi hủy bằng dữ liệu thử riêng. Không để hai lượt thứ tư cùng tồn tại khi so sánh.

| Trạng thái phòng thứ tư | Phòng trống | Công suất | Giá đề xuất |
|---|---:|---:|---:|
| Chưa tạo đơn hoặc đã hủy | 2 | 60% | 1.000.000 đ |
| Đang giữ còn hạn | 1 | 80% | 1.150.000 đ |
| Đúng hạn hoặc đã quá hạn | 2 | 60% | 1.000.000 đ |
| Đã xác nhận | 1 | 80% | 1.150.000 đ |

Ghi cả hạn UTC, số phòng, công suất và giá ngay trước và sau hạn. Giá đề xuất không chứng minh số tiền khách đã trả.

### E45 · T14 · Đổi lịch, tra cứu và bảo toàn tổng tiền khi lỗi

**Người thử** gồm khách thử đã xác minh số điện thoại và lễ tân đối chiếu đơn. Nhánh dữ liệu cũ dùng bộ test tự động để không phải sửa cơ sở dữ liệu bằng tay.

1. Thử giữ phòng với email trống, `@`, `a@` rồi với địa chỉ hợp lệ của khách thử. Nếu giao diện đã chặn nhập sai, bài test `Hold_InvalidEmail_RejectsBeforeWritingReservation` kiểm tra riêng tầng xử lý. Kỳ vọng sai email bị từ chối trước khi ghi đơn và giao dịch, mã xử lý `ERR_INVALID_GUEST_EMAIL`. Yêu cầu hợp lệ tạo đúng một lượt giữ.
2. Chọn đơn chờ cọc còn hạn, một đêm 1.200.000 đ với giá cố định, hai đêm liên tiếp đều trống và không có phụ phí. Mở chi tiết, ghi ngày, tổng tiền, số cọc yêu cầu và hạn giữ. Chọn đổi sang hai đêm và xem trước. Giá dự kiến 2.400.000 đ. Tra cứu lại ở tab khác vẫn thấy lịch và tổng cũ.
3. Xác nhận đổi lịch một lần rồi tải lại bằng cùng mã tra cứu. Đối chiếu với lễ tân. Ngày trả phải tăng một ngày, tổng là 2.400.000 đ, cọc khớp bản xem trước, hạn giữ ban đầu không đổi, không phát sinh thu tiền. Với đơn cũ có email `@`, bài test `Reschedule_LegacyEmail_ReturnsSamePriceAndExpiryAsLookup` còn kiểm tra email hiện `***` và chỉ ghi một nhật ký.
4. Thử đổi sang khoảng đã kín khi phòng vật lý của đơn không còn trống. Nếu giao diện ngăn chọn, kiểm tra thêm ca từ chối đã có dòng dịch vụ trong bộ test nhanh. Sau khi bị từ chối, tải lại và đối chiếu lịch, tổng, cọc, hạn cùng các dòng dịch vụ với ngay trước thao tác. Không được thay đổi dữ liệu hoặc trả lỗi 500. Nếu gặp mất kết nối, tra cứu lại trước khi gửi lại.

Các yêu cầu cần đối chiếu trong Network là `POST /api/public/bookings/hold`, `GET /api/public/bookings/{lookupToken}` và `POST /api/public/bookings/{lookupToken}/reschedule`. Trường `previewOnly` phân biệt xem trước và lưu. Che toàn bộ đoạn mã tra cứu khi lưu minh chứng.

## Phiếu ghi kết quả

| Mã | Phiên bản, môi trường, thời điểm | Kết quả tự động | Quan sát khi thao tác | Minh chứng đã che dữ liệu | Kết luận |
|---|---|---|---|---|---|
| R01 | | | | | Chưa chạy |
| R02 | | | | | Chưa chạy |
| D01 | | | | | Chưa chạy |
| E45 | | | | | Chưa chạy |

Lập một phiếu cho từng môi trường. Kết quả cục bộ chỉ áp dụng cho bản vừa chạy. Khi có sai khác, ghi bước đầu tiên sai, giá trị kỳ vọng và thực tế. Giữ lại dữ liệu thử để đối chiếu, không thao tác trên đơn khách thật.
