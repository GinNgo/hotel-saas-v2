# 32A. Đối chiếu prompt theo tuần và thành viên

[Nhật ký sử dụng AI](32-Nhat-ky-AI.md) · Đề tài 578 · LuxeStay Cloud · 25/12/2026

Phụ lục tổng hợp 116 mục khai báo AI theo tuần và thành viên. Mỗi mã từ 001 đến 116 dẫn đến nội dung khai báo tương ứng. Cột “Nhóm” ghi nhận những nội dung chưa phân chia theo cá nhân. Các mã trong phụ lục được đánh số riêng với nhật ký kiểm tra và chỉnh sửa kết quả AI.

<a id="bang-tra"></a>

| Tuần | An | Nguyên | Tân | Nhóm | Số mục | Dạng lưu |
| --- | --- | --- | --- | --- | --- | --- |
| [01](#tuan-01) | 6 | 5 | 6 | — | 17 | Câu trong bản khai |
| [02](#tuan-02) | 4 | 3 | 3 | — | 10 | Nội dung tóm tắt |
| [03](#tuan-03) | 4 | 3 | 3 | — | 10 | Câu trong bản khai |
| [04](#tuan-04) | 4 | 3 | 4 | — | 11 | Câu trong bản khai |
| [05–06](#tuan-05-06) | 6 | 5 | 5 | — | 16 | Nội dung tóm tắt |
| [07](#tuan-07) | 4 | 2 | 4 | — | 10 | Nội dung tóm tắt |
| [08](#tuan-08) | 4 | 2 | 5 | — | 11 | Nội dung tóm tắt |
| [09](#tuan-09) | 6 | 5 | 5 | — | 16 | Nội dung tóm tắt |
| [10](#tuan-10) | 5 | 3 | 3 | — | 11 | Nội dung tóm tắt |
| [11](#tuan-11) | — | — | — | 4 | 4 | Câu trong bản khai |
| **Tổng** | 43 | 31 | 38 | 4 | **116** | 42 câu, 74 tóm tắt |

## Phương pháp thống kê và đối chiếu

- Tuần 01 và 03 dùng phần câu lệnh chi tiết. Tuần 04 dùng [bản khai bổ sung](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L10-L71) có 11 câu, kể cả phần giao diện và VietQR. [Bảng chính có 9 hàng](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L160-L172) dùng để kiểm tra cách sửa. Hai nguồn này có nội dung trùng nhau nên không cộng hai lần.
- Tuần 02 chỉ lấy tên nhiệm vụ trong 10 hàng minh chứng. Tuần 05–06 và 07 dùng từng nhiệm vụ được đánh số trong ô 3. Tuần 08–10 tính mỗi tiêu đề “Prompt” một lần và giữ các bước con bên dưới. Không tính thêm các biểu mẫu điền lại, kế hoạch giao việc, 12 tình huống sửa lỗi hay các phiên biên tập sau tuần 11.
- Tuần 11 thống kê bốn câu (mã 113–116) trong bản khai chung tại phiên bản 76882dc. Bản khai cập nhật ngày 25/12/2026 trình bày chi tiết theo từng thành viên và được dẫn bổ sung để đối chiếu, không tính thêm vào 116 mục đã thống kê. Các nội dung trích dẫn phản ánh bản khai đã lưu, không phải toàn bộ hội thoại gốc.
- Dấu ⟨…⟩ thay cho dữ liệu cần che. Phụ lục chuẩn hóa cách xuống dòng và bỏ ký hiệu trình bày bao quanh câu. Nguồn đối chiếu cố định tại [phiên bản 76882dc](https://github.com/GinNgo/hotel-saas-v2/tree/76882dc3df82375e0bd474987e7acc23da67f2e9).

<a id="tuan-01"></a>

## Tuần 01 · 17 câu chi tiết

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L147-L225)

### Ngô Võ Tuấn An · 24TX810001

[001](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L186-L187) · Câu trong bản khai

> Đóng vai trò Solution Architect, hãy thiết lập khung dự án Backend .NET 10 theo mẫu Clean Architecture gồm 4 tầng: HotelSaas.Domain, HotelSaas.Application, HotelSaas.Infrastructure, HotelSaas.WebApi. Cấu hình DependencyInjection.cs cho MediatR, FluentValidation và EF Core Npgsql kết nối PostgreSQL 17. Đồng thời tạo file docker/docker-compose.yml gồm 4 dịch vụ hạ tầng: postgres:17-alpine, redis:7-alpine, dpage/pgadmin4 và datalust/seq phục vụ ghi log tập trung.

[002](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L188-L189) · Câu trong bản khai

> Thiết kế cơ chế cách ly dữ liệu đa thuê bao (Multi-tenant) và đa chi nhánh (Multi-property) cho hệ thống Hotel SaaS trên EF Core 10. Tạo các interface ICurrentTenantService, ICurrentPropertyService ở tầng Application; cài đặt TenantMiddleware, TenantPropertyContextMiddleware trích xuất ngữ cảnh từ JWT Claims và HTTP Header X-Property-Id; đồng thời viết TenantPropertySavingInterceptor kế thừa SaveChangesInterceptor để tự động gán và kiểm tra tính toàn vẹn của TenantId và PropertyId cho mọi entity trước khi lưu xuống PostgreSQL.

[003](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L190-L191) · Câu trong bản khai

> Xây dựng phân hệ Application/Auth theo mô hình CQRS MediatR gồm: LoginCommand, RegisterCommand, RegisterPartnerCommand (tạo đồng thời Tenant + Property đầu tiên + tài khoản Owner), RefreshTokenCommand (hỗ trợ cơ chế xoay vòng Refresh Token và thu hồi token cũ), và SwitchContextCommand (cấp lại cặp JWT mới khi nhân viên hoặc chủ chuỗi chuyển đổi giữa các chi nhánh khách sạn). Bổ sung lớp JwtKeyValidator kiểm tra độ dài khóa bí mật tối thiểu 32 ký tự ngay khi khởi động ứng dụng.

[004](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L192-L193) · Câu trong bản khai

> Xây dựng cơ chế phân quyền động dựa trên Permission (RequirePermissionAttribute, RequireAnyPermissionAttribute, PermissionAuthorizationHandler) kiểm tra quyền của người dùng trong ngữ cảnh TenantId và PropertyId hiện hành. Đồng thời viết ExceptionHandlingMiddleware bắt toàn bộ các ngoại lệ nghiệp vụ (ValidationException, BadRequestException, NotFoundException, ForbiddenException, ConflictException, UnprocessableEntityException) và trả về cấu trúc JSON ApiResponse thống nhất kèm mã HTTP tương ứng.

[005](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L194-L195) · Câu trong bản khai

> Viết lớp LocalDevDataSeeder chạy tự động trên môi trường Development theo nguyên tắc Idempotent (chạy nhiều lần không gây trùng lặp dữ liệu). Khởi tạo sẵn các gói cước SaaS (SubscriptionPlan), vai trò mặc định (AccessRole, PermissionFunction), tài khoản mẫu cho Chủ khách sạn / Lễ tân / Buồng phòng với mật khẩu băm qua IPasswordHasher, danh sách hạng phòng, phòng và nạp dữ liệu danh mục Tỉnh/Thành phố, Xã/Phường Việt Nam từ file JSON.

[006](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L196-L197) · Câu trong bản khai

> Thiết lập file .github/workflows/ci.yml chạy tự động khi push hoặc tạo Pull Request vào nhánh main và develop: khởi tạo service container PostgreSQL để chạy lệnh dotnet build và dotnet test có thu thập độ phủ mã nguồn cho Backend .NET 10, song song với job kiểm tra npm ci và ng build cho Frontend Angular 22. Đồng thời soạn thảo file AGENTS.md quy định chuẩn kiến trúc Reuse-First, cấm gọi HTTP trực tiếp trong Angular Component và bắt buộc kế thừa BaseApiController ở tầng WebApi.

### Nguyễn Khôi Nguyên · 24TX810011

[007](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L201-L202) · Câu trong bản khai

> Viết cấu hình EF Core Fluent API (RoomTypeConfiguration.cs và RoomConfiguration.cs) cho hai thực thể RoomType và Room trên PostgreSQL. Thiết lập khóa ngoại, giới hạn độ dài chuỗi, kiểu tiền tệ numeric(18,2) cho mức giá cơ sở và cấu hình Composite Unique Index trên cặp (TenantId, PropertyId, Code) đối với hạng phòng và (TenantId, PropertyId, RoomNumber) đối với phòng để đảm bảo hai chi nhánh khác nhau vẫn có thể đặt trùng tên mã phòng.

[008](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L203-L204) · Câu trong bản khai

> Triển khai các CQRS Command, Handler và FluentValidation trong Application/RoomTypes gồm CreateRoomTypeCommand, UpdateRoomTypeCommand và DeleteRoomTypeCommand. Ràng buộc sức chứa tiêu chuẩn (BaseOccupancy) không vượt quá sức chứa tối đa (MaxOccupancy), giá cơ sở lớn hơn 0, mã hạng phòng không trùng lặp trong cùng chi nhánh, và khi xóa hạng phòng thì phải kiểm tra không còn phòng vật lý nào đang hoạt động thuộc hạng phòng đó.

[009](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L205-L206) · Câu trong bản khai

> Xây dựng CreateRoomTypeRateCommandHandler, GetRoomTypeRatesQueryHandler và GetRoomTypeRateHistoryQueryHandler quản lý bảng giá RoomTypeRate (gồm giá giờ đầu FirstHoursPrice, giá giờ thêm AdditionalHourPrice, giá qua đêm NightlyPrice áp dụng từ EffectiveFrom đến EffectiveTo). Khi người quản lý áp dụng một bảng giá mới giao thoa với khoảng ngày hiệu lực cũ, hệ thống phải tự động cắt/tách khoảng ngày cũ (Interval Splitting) để tránh trùng lặp giá trong cùng một ngày và lưu toàn bộ vết thay đổi vào bảng RoomTypeRateAudit.

[010](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L207-L208) · Câu trong bản khai

> Xây dựng bộ CQRS trong Application/Rooms gồm CreateRoomCommand, UpdateRoomCommand, DeleteRoomCommand và GetRoomByIdQuery. Trong DeleteRoomCommandHandler, bổ sung kiểm tra an toàn: tuyệt đối không cho phép xóa phòng khi phòng đang ở trạng thái có khách (Occupied) hoặc đang gắn với các đơn đặt phòng chưa hoàn tất, trả về ngoại lệ ConflictException kèm thông báo tiếng Việt rõ ràng.

[011](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L209-L210) · Câu trong bản khai

> Viết GetRoomsQueryHandler hỗ trợ lọc danh sách phòng theo PropertyId, RoomTypeId, RoomStatus, tầng (Floor), từ khóa tìm kiếm và kiểm tra tình trạng trống theo khoảng ngày nhận/trả phòng kèm phân trang. Ở phía Frontend Angular 22, tách các hàm kiểm tra hợp lệ và lọc danh mục ra rooms-validation.util.ts và room-types-filter.util.ts, sau đó xây dựng giao diện room-types.page.ts và rooms.page.ts kết nối với RoomTypesController và RoomsController.

### Trần Trọng Tân · 24TX810025

[012](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L214-L215) · Câu trong bản khai

> Thiết kế thực thể HousekeepingTask.cs cùng các enum HousekeepingPriority.cs (Low, Normal, High, Urgent), HousekeepingTaskStatus.cs (Pending, InProgress, Completed, Verified, Cancelled) và RoomStatus.cs (Available, Occupied, Dirty, Cleaning, Clean, Maintenance, OutOfService) để quản lý toàn bộ vòng đời vệ sinh và bảo trì buồng phòng trong khách sạn.

[013](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L216-L217) · Câu trong bản khai

> Viết dịch vụ RoomStatusTransitionValidator cài đặt máy trạng thái hữu hạn (Finite State Machine - FSM) kiểm soát nghiêm ngặt việc chuyển đổi trạng thái phòng. Bắt buộc quy trình dọn phòng phải đi theo thứ tự Dirty -&gt; Cleaning -&gt; Clean -&gt; Available (cấm chuyển tắt trực tiếp từ Dirty sang Clean hoặc Available), cấm bộ phận buồng phòng tự ý đổi trạng thái khi phòng đang Occupied, và ném BadRequestException với mã lỗi ERR_INVALID_STATUS_TRANSITION khi vi phạm.

[014](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L218-L219) · Câu trong bản khai

> Nâng cấp UpdateRoomStatusCommand, UpdateRoomStatusCommandHandler và UpdateRoomStatusRequest bằng cách bổ sung trường ExpectedOldStatus. Khi nhận yêu cầu PATCH /api/rooms/{id}/status, nếu trạng thái thực tế của phòng trong cơ sở dữ liệu đã bị một nhân viên khác thay đổi khác với ExpectedOldStatus mà màn hình người dùng gửi lên, hệ thống phải ném ConflictException (HTTP 409). Đồng thời viết tiện ích housekeeping-concurrency.util.ts ở Angular để phát hiện xung đột và đồng bộ lại trạng thái mới nhất.

[015](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L220-L221) · Câu trong bản khai

> Xây dựng module hàm thuần TypeScript tại frontend/src/app/core/utils/housekeeping-kpi.util.ts để tính toán thời gian thực các chỉ số vận hành buồng phòng từ danh sách phòng: tổng số phòng, số lượng và tỷ lệ phần trăm từng trạng thái (Dirty, Cleaning, Clean, Available, Maintenance), điểm sẵn sàng đón khách (Readiness Rate %), và phân bổ khối lượng phòng cần dọn theo từng tầng, xử lý an toàn trường hợp danh sách phòng rỗng không gây lỗi chia cho 0.

[016](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L222-L223) · Câu trong bản khai

> Xây dựng trang frontend/src/app/features/housekeeping/housekeeping.page.ts sử dụng Angular 22 Signals (signal, computed), tích hợp RoomService, housekeeping-kpi.util.ts và housekeeping-concurrency.util.ts. Hiển thị thẻ thống kê KPI trên đầu trang, bộ lọc nhanh theo tầng/trạng thái, lưới thẻ phòng trực quan chỉ hiển thị đúng các nút chuyển trạng thái hợp lệ theo FSM, và tự động làm mới dữ liệu khi phát hiện lỗi xung đột 409.

[017](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L224-L225) · Câu trong bản khai

> Viết bộ kiểm thử đơn vị bằng xUnit tại RoomStatusTransitionValidatorTests.cs và UpdateRoomStatusCommandValidatorTests.cs bao phủ toàn bộ các cặp chuyển đổi trạng thái hợp lệ và bất hợp lệ của FSM (đặc biệt là case chặn Dirty -&gt; Clean trực tiếp và kiểm tra dữ liệu đầu vào), đồng thời viết unit test Jasmine/Karma tại housekeeping.page.spec.ts kiểm tra luồng hiển thị KPI và xử lý đổi trạng thái trên giao diện Angular.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-02"></a>

## Tuần 02 · 10 hàng nhiệm vụ

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L177-L206)

### Ngô Võ Tuấn An · 24TX810001

[018](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L197-L197) · Tìm kiếm theo khoảng cách &amp; Vị trí địa danh VN

[019](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L198-L198) · Cổng B2C Guest Portal &amp; Kiểm soát phiên đăng nhập

[020](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L199-L199) · Hệ thống Loyalty Membership &amp; Mẫu in hóa đơn VAT

[021](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L200-L200) · Cấu hình CI Workflow GitHub Actions cho Vitest

### Nguyễn Khôi Nguyên · 24TX810011

[022](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L201-L201) · Backend Quản lý Phòng &amp; Hạng phòng (CQRS)

[023](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L202-L202) · Form Đặt phòng tại quầy (Walk-in) &amp; Live Quote

[024](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L203-L203) · Lưới Thời gian Phòng (Tape Chart) &amp; Test Vitest

### Trần Trọng Tân · 24TX810025

[025](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L204-L204) · Lễ tân Check-in/Check-out &amp; Báo cáo kết ca Thu ngân

[026](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L205-L205) · Polling buồng phòng an toàn, chống Memory Leak

[027](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L206-L206) · Bảo vệ Idempotency giao dịch thanh toán

[Về bảng tra cứu](#bang-tra)

<a id="tuan-03"></a>

## Tuần 03 · 10 câu chi tiết

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L180-L312)

### Ngô Võ Tuấn An · 24TX810001

[028](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L231-L231) · Câu trong bản khai

> Hãy viết cơ chế kết nối CSDL Cloud PostgreSQL trên VPS Staging (Alpine Linux 17.11) bảo đảm kết nối TLS/SSL an toàn. Cần xây dựng CloudDatabaseGuard để ngăn chặn hoàn toàn việc các lệnh khởi động WebApi ở môi trường local tự động chạy EnsureDeleted() hoặc Drop Database làm mất dữ liệu dùng chung của cả nhóm. Thiết kế DatabaseConnectionResolver tự động nhận diện chuỗi kết nối an toàn qua biến môi trường.

[029](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L232-L232) · Câu trong bản khai

> Hệ thống đang dùng dữ liệu mock giả lập không phản ánh đúng địa lý thực tế. Hãy xây dựng Seeder nạp dữ liệu thật cho 34 tỉnh thành du lịch trọng điểm Việt Nam (Đà Lạt, Sa Pa, Hạ Long, Phú Quốc, Đà Nẵng, Nha Trang, Huế, Ninh Bình, Hà Giang...). Mỗi cơ sở phải có địa chỉ chi tiết đến cấp Phường/Xã, tọa độ GPS thực tế (Latitude/Longitude), các hạng phòng Standard/Deluxe/Suite, phòng vật lý và biểu giá niêm yết VND đang kích hoạt.

[030](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L233-L233) · Câu trong bản khai

> Trang chủ hiện đang nhồi nhét cả danh sách khách sạn khiến giao diện bị rối mắt. Hãy tách biệt trang chủ giới thiệu và trang Khám phá (/explore). Xây dựng thanh công cụ tìm kiếm với ô nhập từ khóa có tính năng Search History (lưu 5 lượt tìm gần nhất vào localStorage), gợi ý danh mục điểm đến phổ biến và thuật toán Fuzzy Search không phân biệt dấu tiếng Việt (ví dụ gõ 'vung tau' hoặc 'vũng tàu' đều tìm thấy chính xác).

[031](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L234-L234) · Câu trong bản khai

> Là chủ sở hữu chuỗi khách sạn (Tenant Owner), người dùng cần xem báo cáo tổng hợp tình hình kinh doanh của toàn bộ các chi nhánh. Hãy xây dựng API GetGroupAnalyticsQuery và màn hình Angular Dashboard tổng hợp: KPI chuỗi (Tổng số cơ sở, Tổng phòng, Công suất trung bình, Doanh thu ước tính), biểu đồ CSS trực quan phân bổ theo vùng miền và bảng so sánh chi tiết số liệu giữa từng cơ sở.

### Nguyễn Khôi Nguyên · 24TX810011

[032](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L263-L263) · Câu trong bản khai

> Khi khách hàng click từ trang Khám phá vào xem chi tiết một khách sạn rồi bấm nút Quay lại (Back), toàn bộ thông tin ngày nhận/trả phòng, số lượng khách và từ khóa tìm kiếm đang bị xóa trắng về mặc định. Hãy sửa lại router Angular sử dụng NavigationExtras queryParamsHandling: 'merge' và BookingSearchSyncService để đồng bộ hai chiều query parameters lên URL, đảm bảo khi bấm Quay lại trang trước vẫn giữ nguyên trạng thái tìm kiếm ban đầu của khách.

[033](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L264-L264) · Câu trong bản khai

> Logic tính giá phòng đang lấy giá niêm yết nhân với số ngày một cách cơ học mà không phân biệt hình thức lưu trú (Thuê theo Giờ, Thuê Qua Đêm, Thuê Theo Ngày). Hãy hoàn thiện CalculateRoomPriceQuery tính giá chi tiết cho từng chế độ, kiểm tra phụ thu nhận sớm/trả trễ. Bổ sung trường expiresAtUtc (thời hạn 15 phút) trong token báo giá để chặn việc khách giữ giá cũ quá hạn khi khách sạn đã điều chỉnh giá.

[034](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L265-L265) · Câu trong bản khai

> Viết bộ kiểm thử tích hợp hợp đồng Backend (Contract Tests) bằng xUnit và FluentAssertions để kiểm chứng API GetPublicPropertyDetailQuery và GetRoomQuoteQuery. Bộ test phải xác minh tính bất biến đa thuê bao: một khách hàng không thể dùng RoomTypeId của khách sạn A để tạo báo giá hoặc đặt phòng tại khách sạn B (Cross-Property Isolation).

### Trần Trọng Tân · 24TX810025

[035](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L290-L290) · Câu trong bản khai

> Trên trang giữ phòng B2C (booking-hold.page.ts), hãy xây dựng đồng hồ đếm ngược 15 phút (900 giây) sử dụng Angular Signals và rxjs interval. Khi đồng hồ về 0, giao diện phải lập tức chuyển sang trạng thái hết hạn (Hold Expired), vô hiệu hóa nút thanh toán và gọi API ReleaseExpiredHoldCommand để giải phóng phòng ngầm trong database, cho phép khách khác vào đặt.

[036](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L291-L291) · Câu trong bản khai

> Xây dựng trang tra cứu đơn đặt phòng B2C (/booking/lookup) bằng Mã đặt phòng (Booking Code) và Số điện thoại. Để tuân thủ nguyên tắc bảo vệ quyền riêng tư người dùng, API trả về và giao diện tuyệt đối không hiển thị nguyên văn số điện thoại và email của khách mà phải che mờ (masking PII): ví dụ số điện thoại ⟨điện thoại⟩ thành 090**567, email ⟨email⟩ thành n*⟨email⟩.

[037](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L292-L292) · Câu trong bản khai

> Trên trang trạng thái xác nhận đặt phòng (booking-status.page.ts), hệ thống đang hiển thị mã mở cửa thông minh (Smart Door PIN Code) ngay cả khi đơn mới được tạo và chưa thanh toán cọc. Hãy thiết lập điều kiện bảo mật: Mã PIN chỉ được giải mã và hiển thị khi đơn đặt phòng có trạng thái Confirmed (đã thanh toán hoặc xác nhận), và thời gian hiện tại nằm trong khung giờ check-in hợp lệ. Nếu chưa thanh toán, hiển thị hướng dẫn cọc kèm trạng thái 'Chờ kích hoạt mã PIN'.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-04"></a>

## Tuần 04 · 11 câu bổ sung

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L150-L172) · [Xem câu lệnh bổ sung](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L10-L71)

### Ngô Võ Tuấn An · 24TX810001

[038](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L15-L15) · Câu trong bản khai

> Hãy xây dựng VnpayPaymentService kết nối cổng VNPay Sandbox (.NET 10). Sắp xếp query params theo alphabet ASCII, ghép chuỗi hashData và băm HMAC-SHA512 với vnp_HashSecret. Viết hàm ValidateSignature đối soát chữ ký số trả về.

[039](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L17-L17) · Câu trong bản khai

> Viết MediatR command ProcessVnpayIpnCommand xử lý webhook IPN từ VNPay: kiểm tra chữ ký, mã đơn vnp_TxnRef, số tiền vnp_Amount, cập nhật trạng thái Confirmed và trả về JSON {RspCode: '00', Message: 'Confirm Success'}. Đảm bảo phân lập đa thuê bao an toàn.

[040](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L19-L19) · Câu trong bản khai

> Thiết kế cơ chế kích hoạt tài khoản qua email cho khách mới đăng ký, gửi link qua Gmail SMTP. Dùng token bảo mật tự hết hạn sau 30 phút, không thêm cột OTP vào bảng Users trong CSDL.

[041](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L21-L21) · Câu trong bản khai

> Khắc phục giao diện B2C bị lóa trắng, tăng tương phản viền khối. Thay toàn bộ input date native bằng PrimeNG DatePicker chuẩn UTC+7, thêm padding-right an toàn tránh icon che khuất chữ số ngày dd/mm/yyyy.

### Nguyễn Khôi Nguyên · 24TX810011

[042](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L43-L43) · Câu trong bản khai

> Xây dựng ReportExportService dùng ClosedXML (.NET 10) xuất báo cáo doanh thu ra file .xlsx. Báo cáo gồm thông tin chi nhánh, khoảng ngày, danh sách đơn phòng, tiền phòng, minibar, tổng tiền. Dòng tổng cộng ở cuối bảng phải dùng công thức SUM tự động của Excel.

[043](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L45-L45) · Câu trong bản khai

> Dùng QuestPDF thiết kế hóa đơn tiền phòng khổ A4: Header khách sạn, thông tin khách, chi tiết phòng, thuế phí, số tiền đã trả và còn lại. Đảm bảo chạy hoàn toàn offline, không gọi API bên thứ ba.

[044](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L47-L47) · Câu trong bản khai

> Tại trang giữ phòng và tra cứu, bổ sung lựa chọn thanh toán: VNPay, VietQR và Tiền mặt tại quầy (cọc 30% trong 15 phút). Với VietQR, hiển thị ảnh QR, ngân hàng, số tài khoản, số tiền và nút sao chép.

### Trần Trọng Tân · 24TX810025

[045](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L65-L65) · Câu trong bản khai

> Xây dựng component &lt;app-notification-bell&gt; trên Header PMS bằng Angular 22 Signals và SignalR client: badge chưa đọc, dropdown 10 thông báo gần nhất, phím tắt WAI-ARIA, tự phát âm thanh và hiện Toast 5 giây khi có sự kiện mới.

[046](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L67-L67) · Câu trong bản khai

> Trên booking-hold.page.ts, khi thời gian giữ phòng còn &lt;= 3 phút thì đổi màu hổ phách cảnh báo. Thêm nút 'Gia hạn 5 phút', khống chế chỉ cho phép gia hạn tối đa 1 lần duy nhất.

[047](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L69-L69) · Câu trong bản khai

> Xây dựng hệ thống Audit Logging tự động ghi vết thay đổi giá phòng, hóa đơn, hủy phòng bằng SaveChangesInterceptor của EF Core. Lọc bỏ thông tin nhạy cảm trước khi lưu JSON, phân quyền trang tra cứu cho Owner và GeneralManager.

[048](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L71-L71) · Câu trong bản khai

> Xây dựng chức năng hủy đặt phòng trên booking-status.page.ts: hủy trước 24h miễn phí, trong vòng 24h phạt 100% cọc đêm đầu. Tách bạch việc giải phóng phòng trống ngay với quy trình duyệt hoàn tiền D23 tại quầy.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-05-06"></a>

## Tuần 05–06 · 16 nhiệm vụ

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L18-L239)

### Ngô Võ Tuấn An · 24TX810001

**Tuần 05**

[049](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L34-L34) · Xác thực số điện thoại: Tích hợp Firebase Phone OTP sử dụng Firebase Web SDK ^13.2.0, chuẩn hóa số điện thoại theo định dạng E.164 (+84), sử dụng reCAPTCHA và cấu hình số điện thoại sandbox để kiểm thử.

[050](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L35-L35) · Xác thực tài khoản: Xây dựng chính sách Dual-Verification cho khách đặt phòng và nhân viên PMS. Tích hợp Google OAuth, Facebook OAuth native và bổ sung migration xác minh tài khoản nhân viên kiểm thử.

[051](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L36-L36) · Triển khai hệ thống: Xây dựng workflow GitHub Actions để kiểm thử, build Docker image, lưu trữ trên GHCR và tự động triển khai lên VPS.

**Tuần 06**

[052](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L40-L40) · Giám sát hệ thống: Triển khai Prometheus, Loki, Promtail và Grafana trên VPS dùng chung. Bổ sung bộ lọc log theo container, doanh nghiệp, chi nhánh và mức độ lỗi.

[053](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L41-L41) · Kiến trúc và bảo mật: Tách ISystemMetricsRecorder về tầng Application, ghi nhận metric thực tế từ SignalR và VNPay. Chặn dev-mock-token: trên môi trường Production/Staging.

[054](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L42-L42) · Hạ tầng và tìm kiếm: Giới hạn RAM container, bổ sung cơ chế rollback, cấu hình bảo mật Caddy, hoàn thiện tìm kiếm theo 34 tỉnh/thành và xác định địa chỉ từ GPS.

### Nguyễn Khôi Nguyên · 24TX810011

**Tuần 05**

[055](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L111-L111) · N01 – QR hóa đơn: Sử dụng QRCoder để sinh mã QR trực tiếp trong bộ nhớ backend, nhúng vào hóa đơn PDF và liên kết đến trang tra cứu đặt phòng thông qua LookupToken.

[056](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L112-L112) · N02 – Phương thức thanh toán: Bổ sung PaymentMethodPreference vào Reservation để lưu phương thức thanh toán khách đã chọn.

[057](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L113-L113) · N03 – Báo cáo: Bổ sung bộ lọc doanh thu theo tuần, tháng, quý, năm và loại phòng. Tối ưu truy vấn LINQ để thực hiện các phép tổng hợp tại PostgreSQL.

**Tuần 06**

[058](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L117-L117) · N01 – Kiểm thử tải: Hoàn thiện hai script k6 cho SignalR và VNPay IPN theo ba mức smoke, load và stress. Tạo tài khoản kiểm thử hợp lệ, bổ sung warm-up và che token trước khi xuất kết quả.

[059](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L118-L118) · N02 – Phân quyền báo cáo: Bổ sung [RequirePermission("REPORTS", 1)], kiểm tra IsTenantWide và EnsurePropertyAccess. Loại bỏ dữ liệu thanh toán và doanh thu giả ở backend và frontend.

### Trần Trọng Tân · 24TX810025

**Tuần 05**

[060](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L182-L182) · Hoàn tiền D23: Xây dựng quy trình duyệt, từ chối và xác nhận chi hoàn tiền tại quầy. Phân biệt tiền thu, tiền hoàn và thu ròng. Bổ sung khóa giao dịch PostgreSQL pg_advisory_xact_lock để tránh chi trùng khi nhiều thu ngân cùng thao tác.

[061](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L183-L183) · Thông báo SignalR: Bổ sung ba sự kiện gồm thanh toán thành công, yêu cầu hủy phòng và đơn giữ phòng hết hạn. Phân phối thông báo theo TenantId và PropertyId.

[062](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L184-L184) · Xử lý đơn hết hạn và kiểm thử: Xây dựng ExpiredHoldSweepBackgroundService để kiểm tra đơn giữ phòng hết hạn mỗi 15 giây. Cập nhật script verify-signalr-e2e.mjs để kiểm chứng luồng đặt phòng và hoàn tiền.

**Tuần 06**

[063](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L188-L188) · Kiểm thử cô lập dữ liệu: Xây dựng CrossBranchSecurityE2ETests.cs sử dụng WebApplicationFactory&lt;Program&gt;, JwtService, TenantPropertyContextMiddleware và PostgreSQL thật. Kiểm tra trường hợp giả mạo X-Property-Id, truy cập chéo chi nhánh và chéo doanh nghiệp.

[064](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L189-L189) · Bruno Staging: Bổ sung cấu hình Staging.bru không sử dụng token mock. Thay ngày cố định bằng ngày tính tự động trong script:pre-request và xử lý lỗi fixture hoàn tiền liên quan đến mốc chuyển ca 22:00 giờ Việt Nam.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-07"></a>

## Tuần 07 · 10 tóm tắt

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L18-L158)

### Ngô Võ Tuấn An · 24TX810001

[065](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L36-L36) · Rà soát kiến trúc và bảo mật: Kiểm tra cơ chế lưu trữ RefreshToken, phân quyền người dùng và phạm vi truy cập dữ liệu giữa các doanh nghiệp, chi nhánh. Chuyển sang lưu mã băm SHA-256 cho RefreshToken, loại bỏ cơ chế bỏ qua phân quyền của SuperAdmin và khắc phục các trường hợp truy cập dữ liệu không đúng phạm vi. Bổ sung giới hạn tần suất gửi yêu cầu, chặn dữ liệu seed và token mock trên môi trường Production.

[066](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L38-L38) · Tích hợp thanh toán SePay: Xây dựng webhook tiếp nhận thông báo thanh toán từ SePay, bổ sung API Key riêng cho từng chi nhánh và cơ chế xác thực bằng HMAC-SHA256. Điều chỉnh quy trình thanh toán B2C sang VietQR, đồng thời sử dụng SignalR để cập nhật trạng thái thanh toán trên giao diện thu ngân.

[067](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L40-L40) · Hoàn thiện hệ thống giám sát: Chuẩn hóa nhật ký hệ thống theo định dạng JSON, bổ sung Audit Log cấp nền tảng và các bài kiểm thử liên quan. Xây dựng dashboard Grafana tiếng Việt và đưa cấu hình giám sát vào quy trình triển khai tự động trên VPS.

[068](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L42-L42) · Rà soát góp ý của giảng viên: Đối chiếu lịch sử commit của các thành viên trong Tuần 05–06, bổ sung nội dung giải trình và kiểm tra cấu hình Caddy đối với hai đường dẫn /metrics và /swagger. Phần khắc phục cấu hình trên VPS được thực hiện bổ sung trong Tuần 08.

### Nguyễn Khôi Nguyên · 24TX810011

[069](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L83-L83) · N01 – Rà soát bộ kiểm thử tải k6: Kiểm tra các kịch bản vnpay-checkout-ipn.k6.js và signalr-hub.k6.js. Loại bỏ secret mặc định và token mock khỏi mã nguồn. Điều chỉnh cấu hình kiểm thử theo ba mức tải smoke, load và stress để thuận tiện cho việc kiểm tra hiệu năng của hệ thống.

[070](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L85-L85) · N02 – Kiểm tra phân quyền báo cáo: Rà soát GetGroupAnalyticsQueryHandler.cs để bảo đảm người dùng chỉ được truy cập dữ liệu báo cáo trong phạm vi được cấp quyền. Kiểm tra điều kiện IsTenantWide và ngữ cảnh chi nhánh trước khi thực hiện truy vấn.

### Trần Trọng Tân · 24TX810025

[071](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L123-L123) · Rà soát phân hệ buồng phòng: Kiểm tra mã nguồn housekeeping.page.ts và cơ chế nhận thông báo hiện tại. Đề xuất cách kết nối với NotificationService để giao diện tự động cập nhật khi trạng thái phòng thay đổi, đồng thời hạn chế phụ thuộc vào cơ chế cập nhật định kỳ.

[072](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L125-L125) · Rà soát phân hệ quản lý khách hàng: Kiểm tra GetGuestDirectoryQuery.cs, UpdateGuestNotesCommand.cs và các dữ liệu liên quan đến khách hàng. Xác định cách xử lý trường hợp khách không có số điện thoại, tránh gộp nhầm khách hàng trùng tên và bổ sung trạng thái VIP, danh sách đen mà không làm thay đổi cấu trúc cơ sở dữ liệu hiện tại.

[073](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L127-L127) · Chuẩn bị kiểm thử Playwright E2E: Rà soát các luồng đặt phòng, nhận phòng, trả phòng và thanh toán sau những thay đổi của hệ thống. Điều chỉnh kịch bản kiểm thử theo quy trình thanh toán VietQR và SePay thay cho luồng VNPay trước đó.

[074](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L129-L129) · Rà soát ma trận phân quyền: Kiểm tra các quyền truy cập tương ứng với 19 chức năng và 6 vai trò trong hệ thống. Xác định các trường hợp người dùng không được phép truy cập API hoặc dữ liệu ngoài phạm vi chi nhánh được cấp quyền.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-08"></a>

## Tuần 08 · 11 tóm tắt

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L16-L317)

### Ngô Võ Tuấn An · 24TX810001

[075](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L34-L40) · Hoàn thiện bảo mật đăng nhập và quy trình CI

- Rà soát cơ chế xác thực và bổ sung chức năng giới hạn số lần đăng nhập sai theo yêu cầu nghiệp vụ BR-SEC03.
- Bổ sung FailedLoginCount và LockoutEndUtc để khóa tài khoản trong 15 phút sau 5 lần đăng nhập sai liên tiếp.
- Kiểm tra quyền truy cập nhật ký kiểm toán, trang hồ sơ khách hàng và các chức năng trên thanh điều hướng.
- Bổ sung cấu hình thông tin pháp lý cho hợp đồng và các bài kiểm thử liên quan.
- Rà soát cấu hình Gitleaks và bổ sung bước kiểm tra lỗ hổng thư viện trong quy trình CI.

[076](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L42-L48) · Tích hợp Gemini hỗ trợ tìm kiếm và gợi ý phòng

- Xây dựng GeminiOptions, IGeminiAiClient và GeminiAiClient để tích hợp Gemini 2.5 Flash vào hệ thống.
- Kết hợp yêu cầu của khách hàng với dữ liệu phòng, giá và tình trạng đặt phòng thực tế trong PostgreSQL.
- Bổ sung cơ chế xử lý thông tin cá nhân, giới hạn độ dài nội dung yêu cầu và phương án dự phòng khi dịch vụ AI không khả dụng.
- Tích hợp kết quả gợi ý phòng vào giao diện hỗ trợ khách hàng và chức năng tìm kiếm trên trang /booking.
- Loại bỏ các thành phần AI giả lập trước đó và cập nhật tài liệu kỹ thuật.

[077](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L50-L56) · Hoàn thiện phân hệ hóa đơn và thanh toán

- Xây dựng InvoicesController, chức năng quản lý hóa đơn và tổng hợp công nợ theo tháng.
- Tối ưu truy vấn doanh thu bằng SQL GroupBy và bổ sung API tổng hợp dữ liệu báo cáo hỗ trợ AI.
- Bổ sung cấu hình thanh toán 2.000 đồng trên môi trường Dev/Staging để kiểm tra giao dịch VietQR.
- Xây dựng chức năng gửi hóa đơn PDF qua email và giao diện xem trước khi in hóa đơn khổ A4.
- Rà soát các bài kiểm thử Backend và Frontend liên quan.

[078](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L58-L63) · Tích hợp mã nguồn và khắc phục cấu hình bảo mật trên VPS

- Rà soát và tích hợp phần công việc Tuần 08 của Tân vào nhánh develop.
- Xử lý các lỗi phát sinh sau khi tích hợp và thực hiện lại những bài kiểm thử liên quan.
- Điều chỉnh script deploy/vps-rolling-update.sh để đồng bộ cấu hình Caddy trên VPS.
- Chặn truy cập các đường dẫn nội bộ /metrics và /swagger, đồng thời bảo đảm các endpoint kiểm tra tình trạng hệ thống vẫn hoạt động.

### Nguyễn Khôi Nguyên · 24TX810011

[079](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L120-L127) · Xây dựng kịch bản kiểm thử tải tìm kiếm phòng

- Đối chiếu kế hoạch Tuần 08 với các API công khai trong PublicController, LocationsController và cấu hình hệ thống.
- Xây dựng file public-search.k6.js để mô phỏng hoạt động tìm kiếm cơ sở lưu trú tại 34 tỉnh/thành.
- Bổ sung các tham số kiểm thử gồm địa điểm, ngày nhận phòng, ngày trả phòng, số lượng khách và khoảng giá.
- Xây dựng ba mức kiểm thử smoke, load và stress.
- Theo dõi thời gian phản hồi, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ để tránh ảnh hưởng đến kết quả đánh giá.

[080](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L129-L134) · Tích hợp kịch bản vào quy trình kiểm thử

- Tích hợp public-search.k6.js vào run-load-tests.sh và run-load-tests.ps1.
- Bổ sung cơ chế xuất kết quả riêng cho từng kịch bản.
- Kiểm tra cú pháp các file đã thay đổi trước khi commit.
- Tổng hợp kết quả thực hiện và những công việc còn lại trong báo cáo cá nhân Tuần 08.

### Trần Trọng Tân · 24TX810025

[081](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L190-L197) · Hoàn thiện kiểm thử Playwright E2E

- Rà soát các kịch bản Playwright đã chuẩn bị trong Tuần 07 và điều chỉnh theo mã nguồn hiện tại.
- Xây dựng các bài kiểm thử cho những luồng nghiệp vụ chính gồm tìm kiếm phòng, đặt phòng, thanh toán, nhận phòng, trả phòng, hoàn tiền và quản lý khách hàng.
- Cập nhật kịch bản thanh toán theo quy trình VietQR và SePay, kiểm tra các trường hợp xác thực webhook hợp lệ và không hợp lệ.
- Kiểm tra token không hợp lệ, truy cập trái quyền, xác nhận hoàn tiền trùng lặp và truy cập dữ liệu chéo chi nhánh.
- Kiểm thử thông báo SignalR giữa hai phiên trình duyệt và chức năng quản lý khách hàng.
- Sử dụng dữ liệu kiểm thử riêng trên môi trường Local, không giả lập phản hồi HTTP.

[082](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L199-L206) · Hoàn thiện thông báo SignalR cho phân hệ buồng phòng

- Rà soát cơ chế cập nhật trạng thái công việc trong housekeeping.page.ts.
- Kết nối NotificationService để nhận các thông báo ReceiveHousekeepingAlert và ReceiveReservationStatusUpdated.
- Kiểm tra phạm vi doanh nghiệp và chi nhánh, hạn chế xử lý thông báo trùng lặp.
- Đồng bộ lại dữ liệu khi kết nối SignalR được khôi phục.
- Chỉ cập nhật định kỳ mỗi 10 giây khi kết nối SignalR bị gián đoạn.
- Kiểm tra quyền truy cập của nhân viên buồng phòng và các luồng nhận việc, dọn phòng, hoàn tất công việc.

[083](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L208-L215) · Xây dựng ma trận kiểm thử phân quyền RBAC

- Rà soát 19 nhóm chức năng và quyền truy cập tương ứng của 6 vai trò trong hệ thống.
- Xây dựng RbacPermissionMatrixE2ETests.cs để kiểm tra quyền truy cập API bằng HTTP, JWT và PostgreSQL.
- Kiểm tra các trường hợp được phép truy cập, không có quyền truy cập và không có thông tin xác thực.
- Đối chiếu quyền được khai báo tại StaffController.cs với ma trận phân quyền.
- Bảo đảm những yêu cầu bị từ chối không làm thay đổi dữ liệu.
- Phân tích các lỗi phát sinh khi kiểm thử phân hệ hóa đơn và đề xuất phương án sửa phù hợp với EF Core và PostgreSQL.

[084](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L217-L224) · Hoàn thiện phân hệ quản lý khách hàng

- Rà soát nguyên nhân danh sách khách hàng bỏ sót những khách không có số điện thoại.
- Xây dựng cơ chế định danh dựa trên số điện thoại, email, tài khoản người dùng hoặc thông tin đặt phòng.
- Hạn chế gộp nhầm những khách hàng trùng tên.
- Bổ sung chức năng cập nhật trạng thái VIP, danh sách đen và ghi chú khách hàng.
- Sử dụng ReservationSnapshot JSON để lưu thông tin bổ sung mà không thay đổi cấu trúc cơ sở dữ liệu trong Tuần 08.
- Kiểm tra việc hiển thị và lưu thông tin khách hàng sau khi tải lại trang.

[085](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L226-L233) · Khắc phục lỗi phát sinh khi tích hợp và bổ sung minh chứng

- Phân tích nguyên nhân tài khoản HOUSEKEEPER bị chuyển hướng sang trang /forbidden.
- Rà soát sự chưa thống nhất giữa quyền ROLES và STAFF tại các API quản lý vai trò.
- Kiểm tra lỗi HTTP 500 khi truy vấn hóa đơn trên PostgreSQL 17.
- Bổ sung các bài kiểm thử hồi quy cho những nội dung đã sửa.
- Kiểm thử lại trên môi trường Local và ghi nhận kết quả trước và sau khi sửa.
- Bổ sung ảnh minh chứng giao diện và tổng hợp kết quả vào báo cáo cá nhân Tuần 08.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-09"></a>

## Tuần 09 · 16 tóm tắt

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L17-L443)

### Ngô Võ Tuấn An · 24TX810001

[086](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L35-L41) · Cải thiện chức năng tìm kiếm và đặt phòng công khai

- Xác định nguyên nhân dữ liệu cơ sở lưu trú giả lập phục vụ kiểm thử k6 xuất hiện trong kết quả tìm kiếm của khách hàng.
- Loại bỏ dữ liệu thử nghiệm khỏi kết quả công khai mà không ảnh hưởng đến các cơ sở lưu trú hợp lệ.
- Hoàn thiện bộ lọc theo bán kính, bản đồ OpenStreetMap và đồng bộ trạng thái tìm kiếm.
- Xử lý lỗi tràn thanh tiêu đề trên thiết bị di động.
- Khắc phục sai lệch khi xác định tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ hóa đơn.

[087](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L43-L49) · Xây dựng cấu trúc cơ sở dữ liệu Tuần 09

- Triển khai Bước 0 để chuẩn bị nền tảng cho các chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh.
- Xây dựng bốn thực thể GuestProfile, CashierShift, SmartLockDevice và SmartLockAccessLog cùng các enum và cấu hình EF Core tương ứng.
- Cập nhật IApplicationDbContext, ApplicationDbContext và cơ chế phân tách dữ liệu theo doanh nghiệp, chi nhánh.
- Tạo migration AddGuestProfileCashierShiftAndSmartLock.
- Bảo đảm cấu trúc mới tương thích với hệ thống hiện tại và không ảnh hưởng đến phần nghiệp vụ được phân công cho các thành viên khác.

[088](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L51-L58) · Phát triển khung đa ngôn ngữ Việt/Anh

- Xây dựng I18nService bằng Angular Signals, kết hợp TranslatePipe để hiển thị nội dung theo ngôn ngữ đã chọn.
- Phân chia từ điển thành ba nhóm core, operations và catalog-reports.
- Tích hợp LanguageSwitcherComponent vào AdminLayout, GuestLayout và AuthLayout.
- Chuyển các nhãn thuộc phân hệ xác thực và quản trị sang sử dụng từ điển dịch.
- Viết bài kiểm thử đối chiếu khóa dịch và tham số giữa hai ngôn ngữ.
- Điều chỉnh biến màu CSS để các thành phần dùng chung hiển thị phù hợp trong chế độ sáng và tối.

[089](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L60-L66) · Cập nhật CI/CD, tài liệu thiết kế và bảo mật

- Xây dựng workflow .github/workflows/playwright-e2e.yml phục vụ kiểm thử tự động trên GitHub Actions.
- Đồng bộ tài liệu 01-erd.md, 06-api-design.md và 08-deployment-diagram.md với cấu trúc hệ thống mới.
- Phân tích lỗ hổng GHSA-v36f-rjg3-3v46 liên quan đến thư viện websocket-driver.
- Đề xuất phương án cập nhật thư viện phù hợp với Firebase và các thành phần phụ thuộc.
- Thực hiện build và kiểm thử hồi quy sau khi thay đổi.

[090](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L68-L75) · Khắc phục lỗi tích hợp Gemini trên Staging

- Phân tích lỗi HTTP 404 khi sử dụng model gemini-2.5-flash với API Key thực tế.
- Xác định nguyên nhân lỗi HTTP 400 liên quan đến thinkingConfig khi chuyển sang gemini-3.5-flash-lite.
- Điều chỉnh GeminiAiClient.cs, GeminiOptions.cs, cấu hình ứng dụng và các thành phần triển khai trên VPS.
- Xử lý tham số thinkingConfig phù hợp với từng dòng model đang sử dụng.
- Viết bài kiểm thử tương thích với cấu hình trước đó.
- Kiểm chứng ba API Smart Search, Concierge và Chat, phân biệt phản hồi từ Gemini thực tế với cơ chế dự phòng.

[091](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L77-L83) · Tích hợp mã nguồn và tổng hợp báo cáo

- Đối chiếu các thay đổi trên nhánh cá nhân của Nguyên và Tân trước khi hợp nhất vào develop.
- Sử dụng --no-ff để giữ nguyên lịch sử commit gốc.
- Ghi nhận Co-authored-by đối với những nội dung được thực hiện thông qua sự phối hợp giữa các thành viên.
- Kết nối các chức năng còn thiếu sau khi Bước 0 hoàn thành.
- Tổng hợp kết quả CI/CD, lịch sử commit và những nội dung cần tiếp tục thực hiện trong Tuần 10.

### Nguyễn Khôi Nguyên · 24TX810011

[092](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L186-L192) · Kiểm thử tải tìm kiếm phòng trên Staging

- Sử dụng kịch bản public-search.k6.js đã chuẩn bị trong Tuần 08 và điều chỉnh cấu hình phù hợp với Staging.
- Thực hiện kiểm thử ở hai mức load 50 VUs và stress 100 VUs.
- Thu thập thời gian phản hồi p95, p99, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ.
- Xuất kết quả theo từng mức kiểm thử và xác định những ngưỡng hiệu năng chưa đạt.

[093](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L194-L200) · Xây dựng biểu đồ doanh thu

- Phát triển RevenueChartsComponent bằng Chart.js và tích hợp vào Dashboard, Reports.
- Sử dụng dữ liệu doanh thu hiện có, không thay đổi nghiệp vụ tính toán ngoài phần được phân công.
- Xử lý trường hợp dữ liệu rỗng hoặc không tồn tại.
- Cung cấp bảng dữ liệu thay thế cho người dùng sử dụng trình đọc màn hình.
- Tuân thủ TypeScript Strict và viết bài kiểm thử cho thành phần biểu đồ.

[094](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L202-L207) · Phát triển giao diện AI Dynamic Pricing

- Hiển thị mức giá phòng do AI đề xuất trên trang Rates.
- Xây dựng chức năng áp dụng giá theo quy trình nghiệp vụ hiện tại.
- Cải thiện thuộc tính ARIA, thứ tự focus và khả năng thao tác bằng bàn phím.
- Xử lý các trạng thái hiển thị khi người dùng xem và áp dụng mức giá đề xuất.

[095](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L209-L215) · Xử lý lỗi biểu đồ và đánh giá điều kiện nghiệm thu

- Phân tích lỗi TypeScript khi giá trị trục Y trong tooltip của Chart.js có kiểu number | null.
- Đề xuất cách hiển thị phù hợp khi dữ liệu không tồn tại.
- Thực hiện lại build và những bài kiểm thử liên quan.
- Đọc dữ liệu đặt phòng, thanh toán và hóa đơn trên Staging ở chế độ chỉ đọc.
- Xác định điều kiện cần thiết để nghiệm thu PDF có mã QR, SMTP và đối soát VietQR.

[096](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L217-L224) · Tích hợp đa ngôn ngữ sau Bước 0

- Xây dựng hai bộ từ điển catalog-reports.vi.ts và catalog-reports.en.ts.
- Áp dụng bản dịch cho Reports, Dashboard, Rates, Room Types và Promotions.
- Thêm hộp thoại xác nhận trước khi áp dụng giá do AI đề xuất, kèm cảnh báo khi mức thay đổi từ 20% trở lên.
- Hỗ trợ phím Escape và quản lý vùng focus trong hộp thoại.
- Điều chỉnh cách đọc header x-total-count để không phân biệt chữ hoa và chữ thường.
- Thực hiện các bài kiểm thử tương ứng với những thay đổi đã tích hợp.

### Trần Trọng Tân · 24TX810025

[097](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L322-L327) · Xác định phạm vi công việc và phương án triển khai

- Đối chiếu kế hoạch Tuần 09 với trạng thái mã nguồn trên nhánh develop.
- Xác định những chức năng có thể triển khai trước khi Bước 0 hoàn thành.
- Xây dựng các thành phần nghiệp vụ và giao diện độc lập, không thay đổi Domain Entity, DbContext hoặc Migration do nhóm trưởng phụ trách.
- Chuẩn bị phương án tích hợp sau khi cấu trúc cơ sở dữ liệu mới được hoàn thành.

[098](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L329-L335) · Phát triển chức năng quản lý ca thu ngân, khách hàng và khóa phòng thông minh

- Xây dựng cơ chế tính toán đối soát tiền cuối ca, xử lý thanh toán, hoàn tiền và giao dịch trùng lặp.
- Phát triển chức năng quản lý hồ sơ khách hàng, hỗ trợ khách không có số điện thoại và che thông tin CCCD, hộ chiếu.
- Xây dựng quy tắc xác thực thiết bị khóa phòng và cơ chế che mã PIN.
- Phát triển các thành phần giao diện Angular cùng bài kiểm thử xUnit và Vitest tương ứng.
- Giữ chức năng khóa thông minh ở mức mô phỏng khi chưa có thiết bị vật lý.

[099](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L337-L343) · Đa ngôn ngữ và kiểm thử Playwright E2E

- Thống kê các chuỗi văn bản thuộc phân hệ vận hành và chuẩn bị bộ từ điển Việt/Anh.
- Đánh giá sáu màn hình tại kích thước điện thoại 375×812.
- Xây dựng week9-operations.spec.ts, ưu tiên hai kịch bản W9-04 và W9-05 có thể thực hiện độc lập.
- Kiểm thử hồi quy các kịch bản Playwright Tuần 08.
- Phân biệt kết quả tạo hóa đơn PDF và gửi email SMTP thực tế.

[100](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L345-L351) · Tích hợp các chức năng sau Bước 0

- Kết nối những thành phần đã chuẩn bị với API và cơ sở dữ liệu mới.
- Hoàn thiện CQRS, Controller và cơ chế phân quyền theo doanh nghiệp, chi nhánh.
- Ghi nhật ký thao tác cấp lại hoặc thu hồi mã PIN trong SmartLockAccessLogs.
- Tích hợp các chức năng vào /payments, /guests và /rooms.
- Hoàn thiện bộ từ điển Operations i18n và ba kịch bản Playwright W9-01, W9-02, W9-03.

[101](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L353-L358) · Tổng hợp kết quả và chuẩn hóa báo cáo

- Đối chiếu nội dung thực hiện với kế hoạch phân công, lịch sử commit và kết quả kiểm thử.
- Phân tích nguyên nhân những bài kiểm thử chưa đạt.
- Chuẩn hóa văn phong, số liệu và liên kết minh chứng trong các báo cáo Tuần 07–09.
- Ghi nhận những chức năng chưa được nghiệm thu và công việc chuyển tiếp sang Tuần 10.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-10"></a>

## Tuần 10 · 11 tóm tắt

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L17-L274)

### Ngô Võ Tuấn An · 24TX810001

[102](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L37-L41) · Khắc phục lỗi giữ phòng sau khi xác thực OTP

- Kiểm tra trường hợp khách nhập đúng OTP nhưng hệ thống báo chưa khởi tạo Firebase Admin khi gửi yêu cầu giữ phòng.
- Đối chiếu đường dẫn đến tệp cấu hình Firebase trong Docker Compose với đường dẫn ứng dụng sử dụng trên VPS.
- Bổ sung cách xác minh chữ ký bằng khóa công khai của Google và các bài kiểm thử cho trường hợp thiếu cấu hình, token hết hạn hoặc không hợp lệ.

[103](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L43-L47) · Hoàn thiện chức năng xuất hóa đơn tại quầy

- Kiểm tra nguyên nhân hóa đơn PDF của khách đặt tại quầy thiếu mã QR và mã số thuế.
- Bổ sung đường dẫn tra cứu theo mã đặt phòng và lấy mã số thuế từ cấu hình mẫu in khi cần.
- Rà soát cảnh báo NU1903 và kiểm tra quyền xác nhận thanh toán gói dịch vụ của SuperAdmin.

[104](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L49-L53) · Khắc phục lỗi hiển thị trên giao diện quản lý

- Dựa trên kết quả kiểm tra của Nguyên, điều chỉnh độ tương phản của nhãn trạng thái và phần chữ phụ trên trang bảng giá.
- Kiểm tra lỗi hai nút thao tác bị tràn trên thẻ phòng mà Tân ghi nhận khi chạy Playwright.
- Điều chỉnh thanh tiêu đề trên màn hình điện thoại và bổ sung tiêu đề riêng cho từng trang quản trị.

[105](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L55-L60) · Điều chỉnh chức năng đăng nhập và giữ phòng

- Kiểm tra lỗi trùng dữ liệu khi khách đăng nhập lại bằng tài khoản Google.
- Cho phép đăng nhập bằng email, tên đăng nhập hoặc số điện thoại và đặt lại mật khẩu qua email hoặc SMS OTP.
- Giữ lại thông tin phòng đã chọn khi khách đăng nhập và điền thông tin của khách đã xác thực vào trang giữ phòng.
- Kiểm tra trường hợp trình duyệt vẫn hiển thị biểu tượng cũ sau khi cập nhật giao diện.

[106](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L62-L66) · Kiểm tra thanh toán, cấp mã mở cửa và triển khai hệ thống

- Bổ sung lựa chọn đặt cọc 30% hoặc thanh toán toàn bộ tiền phòng qua VietQR.
- Kiểm tra nguyên nhân khách xem được mã mở cửa ngay sau khi đặt cọc. Chỉ cấp mã khi lễ tân thực hiện thủ tục nhận phòng cho khách.
- Rà soát các thư viện Frontend, kiểm tra lỗi tải ảnh Docker khi chạy CI và tổng hợp độ bao phủ kiểm thử Backend từ kết quả Cobertura.

### Nguyễn Khôi Nguyên · 24TX810011

[107](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L130-L134) · Cải thiện thời gian phản hồi của API danh mục tỉnh

- Rà soát phần xử lý trong LocationsController và kết quả kiểm thử k6 ở Tuần 09.
- Kiểm tra những bước hệ thống phải thực hiện lại mỗi lần lấy danh mục 34 tỉnh, thành phố.
- Lưu kết quả đã chuyển sang JSON vào bộ nhớ đệm và bổ sung bài kiểm thử để đối chiếu dữ liệu trả về trước và sau khi thay đổi.

[108](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L136-L141) · Kiểm thử tải chức năng tìm kiếm phòng và SignalR

- So sánh thời gian phản hồi trước và sau khi bổ sung bộ nhớ đệm với cùng kịch bản kiểm thử.
- Phân biệt các yêu cầu bị giới hạn tần suất với các yêu cầu gặp lỗi máy chủ.
- Kiểm tra chức năng tìm kiếm có hỗ trợ AI và kết nối SignalR ở các mức tải khác nhau.
- Kiểm tra trường hợp lễ tân của một chi nhánh yêu cầu nhận thông báo của chi nhánh khác trong cùng doanh nghiệp.

[109](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L143-L147) · Rà soát hóa đơn và giao diện

- Kiểm tra nội dung hóa đơn trong tệp PDF đính kèm email của khách đặt phòng tại quầy.
- Sử dụng axe-core để kiểm tra độ tương phản, tên các thành phần trên giao diện và thứ tự di chuyển khi sử dụng phím Tab.
- Chuẩn bị phiếu khảo sát SUS bằng tiếng Việt để sử dụng khi tổ chức cho khách hàng và người quản lý trải nghiệm hệ thống.

### Trần Trọng Tân · 24TX810025

[110](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L205-L209) · Khắc phục lỗi nhận phòng tại quầy và kiểm tra gửi hóa đơn

- Xem lại trường hợp Flow 06 bị lỗi khi chạy sau giờ nhận phòng cố định 14 giờ ở Tuần 09.
- Điều chỉnh ngày và giờ nhận phòng theo thời điểm chạy kiểm thử với múi giờ Việt Nam.
- Cập nhật kịch bản W9-04 để kiểm tra việc gửi hóa đơn trên Local và trên Staging có cấu hình Gmail SMTP.

[111](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L211-L216) · Kiểm tra lại các kịch bản Playwright trên Staging

- Đối chiếu kết quả của 12 kịch bản Tuần 08 và 5 kịch bản Tuần 09 trên hai môi trường.
- Rà soát từng trường hợp chưa thực hiện được trên Staging, xác định tài khoản, dữ liệu và cấu hình còn thiếu.
- Điều chỉnh cách chọn thẻ thông tin của khách đã đăng nhập và cách lọc phòng đã dọn.
- Chạy lại các kịch bản sau khi nhóm cập nhật giao diện và bổ sung dữ liệu kiểm thử.

[112](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L218-L222) · Chuẩn bị nội dung kiểm thử nghiệp vụ và khảo sát người dùng

- Xây dựng các trường hợp kiểm thử theo công việc của lễ tân, thu ngân và nhân viên buồng phòng.
- Bổ sung bước thực hiện và kết quả mong đợi cho từng trường hợp. Kiểm tra thêm giao diện buồng phòng trên điện thoại.
- Chuẩn bị bảng ghi thời gian tìm và giữ phòng, nhận phòng, trả phòng kèm xuất hóa đơn và phiếu khảo sát SUS bằng tiếng Việt.

[Về bảng tra cứu](#bang-tra)

<a id="tuan-11"></a>

## Tuần 11 · 4 câu trong bản khai chung

[Xem công cụ, đầu ra và cách kiểm tra](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L7-L32) · [Bảng khai từng thành viên](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md?plain=1#L138-L148) · [Khai báo riêng của Tân](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md?plain=1#L212-L217)

[Bản khai sử dụng AI Tuần 11 cập nhật ngày 25/12/2026 theo từng thành viên](../KHAI-BAO-AI-TUAN-11-DIEN-FORM.md).

### Nhóm đề tài 578

[113](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L17-L17) · Câu trong bản khai

> Nâng mức log lỗi Gemini lên LogWarning, bổ sung danh mục phụ thu trong GetFolioQueryHandler, thêm thao tác + Phụ thu / Minibar trên /payments, đồng bộ tài liệu SRS/SDD và che PII trên bộ ảnh AC1.2.

[114](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L18-L18) · Câu trong bản khai

> Xây dựng API và màn hình /platform-monitoring giám sát 4 tầng tiếng Việt (PostgreSQL, Cache, Firebase, SMTP, SePay, Loki, Prometheus) chỉ cho SuperAdmin, bổ sung ClientErrorTelemetryHandler gắn X-Correlation-Id, đo độ phủ Frontend bằng @vitest/coverage-v8 và sửa lỗi xuống dòng trong /opt/hotel-saas/.rollback_state.

[115](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L19-L19) · Câu trong bản khai

> Chạy kiểm định trực tiếp trên Staging sha-2db3912d01c5: Playwright E2E 19 ca, RBAC và khử PII /client-errors, OWASP ZAP Baseline 2.17.1, diễn tập pg_dump/pg_restore 8 bảng và deploy.sh --rollback, tái quét axe-core WCAG 2.1 AA, đối soát SQL M03 và kiểm thử AI Grounding M16.

[116](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L20-L20) · Câu trong bản khai

> Kết xuất 21 sơ đồ Mermaid sang PNG độ phân giải cao, chọn lọc ảnh Staging sạch PII đưa vào Phụ lục J, biên tập plain-writing (WP:AISIGNS) đồng bộ mốc origin/main @ a340817, giữ nguyên 22 nhãn [CHỜ ...] của người dùng thật và xuất BaoCao.{tex,docx,pdf} kiểm tra khung 50 đến 100 trang A4.

[Về bảng tra cứu](#bang-tra)
