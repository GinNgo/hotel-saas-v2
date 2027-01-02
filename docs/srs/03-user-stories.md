# Đặc tả User Stories & Tiêu chí Nghiệm thu (Acceptance Criteria)

> **Tài liệu:** `SRS-03` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (`100%` User Stories có tiêu chí nghiệm thu chuẩn `Given / When / Then`)  
> **Định dạng:** `As a [vai trò], I want to [mục tiêu], so that [giá trị mang lại]`

---

## Epic 1: Xác thực Gói A, Định danh & Quản trị Doanh nghiệp

### US-1.0 Đăng ký đối tác cơ sở lưu trú (Tenant Owner)
> **As a** Hotel Owner, **I want to** đăng ký tài khoản doanh nghiệp và hồ sơ chi nhánh đầu tiên theo danh mục hành chính 34 tỉnh/thành, **so that** tôi có thể quản lý cơ sở lưu trú và đưa phòng lên sàn đặt phòng công khai sau khi đủ điều kiện xuất bản.

**Acceptance Criteria:**
- **Given** người dùng chưa đăng nhập mở trang đăng ký đối tác, **When** điền thông tin pháp nhân và chi nhánh hợp lệ, **Then** hệ thống khởi tạo `Tenant`, `Property` đầu tiên và gán vai trò `Owner` trong phạm vi doanh nghiệp đó (không bao giờ tự cấp quyền `SuperAdmin`).
- **Given** chi nhánh chưa cấu hình đủ địa chỉ 2 cấp, tọa độ bản đồ hoặc chưa có ít nhất 1 hạng phòng đang hoạt động có bảng giá hợp lệ, **When** Owner bật xuất bản công khai, **Then** máy chủ từ chối và trả thông báo chỉ rõ hạng mục còn thiếu.
- **Given** `Platform SuperAdmin` tạm ngưng (`Suspended`) một doanh nghiệp, **When** khách tìm kiếm trên cổng B2C, **Then** toàn bộ chi nhánh của doanh nghiệp đó ẩn khỏi kết quả và không nhận đơn giữ chỗ mới.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-1.0a Quản trị vòng đời Tenant & Gói thuê bao (Platform SuperAdmin)
> **As a** Platform SuperAdmin, **I want to** duyệt trạng thái doanh nghiệp và xác nhận thanh toán nâng cấp gói thuê bao SaaS, **so that** nền tảng kiểm soát được hạn ngạch phòng, chi nhánh và nhân sự của từng khách hàng doanh nghiệp.

**Acceptance Criteria:**
- **Given** tài khoản không có `GlobalRole = SuperAdmin`, **When** gọi bất kỳ API `/api/platform/*` nào, **Then** máy chủ từ chối với mã `403 Forbidden`.
- **Given** `SuperAdmin` đăng nhập hợp lệ, **When** kích hoạt doanh nghiệp hoặc xác nhận phiếu thanh toán gói thuê bao (`POST /api/platform/subscriptions/payments/{paymentId}/confirm`), **Then** hạn ngạch gói mới (`Pro` / `Enterprise`) có hiệu lực ngay và ghi nhật ký kiểm toán cấp Platform.
- **Given** `SuperAdmin` không có `SupportAccessGrant` do chủ doanh nghiệp cấp (`D24`), **When** gọi API dữ liệu vận hành chi nhánh (`/api/reservations`, `/api/invoices`...), **Then** middleware từ chối truy cập theo nguyên tắc Zero-Trust.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-1.1 Đăng ký tài khoản Khách đặt phòng & Xác thực SĐT
> **As a** Guest, **I want to** đăng ký tài khoản bằng Email hoặc liên kết Google và xác thực số điện thoại qua Firebase SMS OTP, **so that** tôi đặt phòng nhanh hơn ở các lần tiếp theo mà không phải nhập lại mã OTP.

**Acceptance Criteria:**
- **Given** trang đăng ký khách hàng, **When** nhập họ tên (tối thiểu 2 ký tự), email chưa tồn tại và mật khẩu mạnh (`>= 8` ký tự), **Then** tài khoản `Customer` được tạo và sẵn sàng đăng nhập.
- **Given** khách xác thực thành công mã SMS OTP qua Firebase trên hồ sơ hoặc lúc giữ phòng, **When** Backend xác minh chữ ký RS256 ID Token (`POST /api/auth/verify-phone-firebase`), **Then** hệ thống lưu số điện thoại chuẩn hóa E.164 và dấu thời gian `PhoneVerifiedAtUtc`.
- **Given** email hoặc số điện thoại đã thuộc về tài khoản khác, **When** gửi yêu cầu đăng ký trùng, **Then** hệ thống trả lỗi nghiệp vụ rõ ràng, không phát sinh lỗi `500`.
- **Priority:** `P0` | **Estimate:** `3 SP`

### US-1.2 Đăng nhập hợp nhất Gói A, Google GIS & Ghi nhớ phiên (`rememberMe`)
> **As a** User (Guest / Staff / Owner), **I want to** đăng nhập bằng một ô định danh duy nhất (Email, Username hoặc Số điện thoại) hoặc bằng nút Google Identity Services kèm tùy chọn ghi nhớ đăng nhập, **so that** tôi truy cập hệ thống thuận tiện trên cả thiết bị cá nhân lẫn máy tính dùng chung tại quầy.

**Acceptance Criteria:**
- **Given** người dùng nhập Email, Username hoặc Số điện thoại Việt Nam (`09...` / `+849...`) kèm mật khẩu đúng tại `POST /api/auth/login`, **When** bật hoặc tắt `rememberMe`, **Then** hệ thống cấp cặp JWT Access Token + Refresh Token có thời hạn tương ứng và `TokenStorageService` lưu phiên đúng chế độ đã chọn.
- **Given** người dùng bấm đăng nhập Google (`POST /api/auth/google-login`), **When** Google ID Token hợp lệ kể cả khi có hai yêu cầu gửi sát nhau, **Then** hệ thống liên kết hoặc tạo tài khoản an toàn, xử lý triệt để xung đột khóa duy nhất `23505` và không trả HTTP `500`.
- **Given** người dùng nhập sai mật khẩu liên tiếp `5` lần, **When** thử lần thứ `6`, **Then** tài khoản bị khóa tạm thời **15 phút** (`BR-SEC03`).
- **Given** tài khoản nhân sự PMS chưa hoàn tất xác minh kép (Email + SĐT), **When** truy cập tuyến quản trị vận hành, **Then** hệ thống chặn và yêu cầu hoàn tất xác minh trước khi vào ca.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-1.3 Quản lý thông tin Chi nhánh & Cấu hình Thanh toán (Owner)
> **As a** Tenant Owner, **I want to** tạo và cấu hình chi nhánh (giờ nhận/trả chuẩn 12:00, đệm dọn phòng `>= 30 phút`, tài khoản ngân hàng VietQR và khóa `SepayApiKey`), **so that** mỗi chi nhánh vận hành và đối soát doanh thu độc lập trong cùng chuỗi.

**Acceptance Criteria:**
- **Given** gói thuê bao của doanh nghiệp còn hạn ngạch chi nhánh, **When** Owner tạo mới chi nhánh với địa chỉ trong danh mục hai cấp gồm 34 tỉnh/thành và 3.321 đơn vị cấp xã, **Then** chi nhánh được khởi tạo với `CheckInTime = 12:00`, `CheckOutTime = 12:00` và `BufferMinutes = 30`.
- **Given** Owner nhập `BufferMinutes < 30`, **When** lưu cấu hình chính sách chi nhánh, **Then** hệ thống từ chối lưu theo quy tắc `BR-TURN01`.
- **Given** Owner cấu hình tài khoản ngân hàng, mã số thuế và `SepayApiKey` trên `PrintTemplateConfig` của chi nhánh, **When** khách đặt phòng chi nhánh đó, **Then** mã VietQR và hóa đơn PDF hiển thị đúng thông tin thụ hưởng của chi nhánh.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-1.4 Khôi phục mật khẩu Kênh đôi (Email & Firebase SMS OTP)
> **As a** User, **I want to** đặt lại mật khẩu thông qua liên kết Email hoặc mã xác thực Firebase SMS OTP trên số điện thoại đã đăng ký, **so that** tôi tự khôi phục quyền truy cập ngay cả khi không mở được hộp thư điện tử.

**Acceptance Criteria:**
- **Given** người dùng yêu cầu đặt lại mật khẩu qua Email, **When** xác nhận token hợp lệ và mật khẩu mới đạt chuẩn, **Then** mật khẩu được cập nhật và toàn bộ `RefreshToken` cũ bị thu hồi.
- **Given** người dùng xác thực số điện thoại bằng Firebase SMS OTP trên màn hình quên mật khẩu, **When** gửi `firebaseIdToken` hợp lệ kèm mật khẩu mới tới `POST /api/auth/reset-password-phone` (`ResetPasswordByPhoneCommand`), **Then** hệ thống cập nhật mật khẩu cho đúng tài khoản sở hữu SĐT đã xác minh và thu hồi các phiên cũ.
- **Priority:** `P1` | **Estimate:** `3 SP`

---

## Epic 2: Phân quyền Bitmask RBAC Đa tầng

### US-2.1 Quản lý Vai trò Tùy biến theo Ma trận Bitmask `19 x 7`
> **As a** Tenant Owner, **I want to** tạo vai trò tùy chỉnh bằng cách bật/tắt quyền trên ma trận `19` chức năng x `7` hành động, **so that** mỗi bộ phận chỉ thao tác đúng nghiệp vụ được giao.

**Acceptance Criteria:**
- **Given** trang quản lý vai trò, **When** Owner chọn tổ hợp quyền từ `Read(1), Create(2), Update(4), Delete(8), Approve(16), Export(32), Manage(64)` trên `19` `PermissionFunction`, **Then** hệ thống tính toán và lưu chính xác `ActionMask` vào `RolePermission`.
- **Given** một vai trò hệ thống (`IsSystemRole = true`) hoặc vai trò đang có nhân sự đảm nhiệm, **When** cố gắng xóa vai trò, **Then** máy chủ từ chối và giữ nguyên dữ liệu phân quyền.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-2.2 Phân công Nhân sự theo Chi nhánh & Kiểm soát Truy cập Chéo
> **As a** Tenant Owner, **I want to** gán nhân viên vào một chi nhánh cụ thể (`PropertyId`) hoặc toàn chuỗi (`PropertyId = null`), **so that** nhân viên chi nhánh A không thể đọc hoặc sửa dữ liệu của chi nhánh B.

**Acceptance Criteria:**
- **Given** nhân viên lễ tân chỉ được gán vào Chi nhánh A, **When** gửi request kèm header `X-Property-Id` của Chi nhánh B, **Then** `TenantPropertyContextMiddleware` từ chối ngay với mã `403 ERR_PROPERTY_FORBIDDEN`.
- **Given** gói thuê bao hiện tại đã chạm trần số lượng nhân sự tối đa (ví dụ gói `Starter`), **When** thêm nhân viên mới, **Then** hệ thống chặn với mã `ERR_QUOTA_EXCEEDED` và hướng dẫn nâng cấp gói.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-2.3 Bảo vệ Tuyến Giao diện & Nút Thao tác theo Quyền (`Permission Guard`)
> **As a** Staff User, **I want** giao diện quản trị tự động ẩn các chức năng ngoài phạm vi quyền và chuyển hướng an toàn khi truy cập trái phép, **so that** màn hình làm việc gọn gàng và nhất quán với quyền hạn Backend.

**Acceptance Criteria:**
- **Given** nhân viên buồng phòng đăng nhập trên điện thoại, **When** mở ứng dụng quản trị, **Then** thanh điều hướng chỉ hiển thị bảng công việc buồng phòng và sơ đồ phòng được cấp quyền.
- **Given** người dùng gõ trực tiếp URL tuyến không có quyền (ví dụ `/reports` hoặc `/roles`), **When** `permissionGuard` kiểm tra mặt nạ quyền không khớp, **Then** ứng dụng chuyển hướng về trang `/forbidden` (`403`).
- **Priority:** `P0` | **Estimate:** `3 SP`

---

## Epic 3: Quản lý Danh mục Phòng, Bảng giá & Sơ đồ Phòng

### US-3.1 Quản lý Hạng phòng & Lịch sử Giá Giờ / Đêm
> **As a** Property Manager, **I want to** thiết lập hạng phòng cùng bảng giá theo gói giờ đầu, giờ cộng thêm và giá qua đêm có ngày hiệu lực, **so that** hệ thống tính giá chính xác cho cả khách nghỉ ngắn giờ lẫn khách lưu trú dài ngày mà không làm sai lệch đơn cũ.

**Acceptance Criteria:**
- **Given** trang quản lý hạng phòng và bảng giá, **When** tạo phiên bản giá mới (`FirstHours`, `FirstHoursPrice`, `AdditionalHourPrice`, `NightlyPrice`, `EffectiveFrom`, `EffectiveTo`), **Then** hệ thống kiểm tra không chồng lấn khoảng ngày hiệu lực và ghi vết vào `RoomTypeRateAudit`.
- **Given** hạng phòng đang có phòng vật lý trực thuộc, **When** thực hiện xóa hạng phòng, **Then** hệ thống chặn xóa để bảo vệ toàn vẹn danh mục.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-3.2 Quản lý Phòng Vật lý
> **As a** Property Manager, **I want to** quản lý danh sách phòng vật lý theo tầng và trạng thái kinh doanh, **so that** tồn kho phòng phản ánh đúng sơ đồ thực tế tại chi nhánh.

**Acceptance Criteria:**
- **Given** một chi nhánh cụ thể, **When** tạo phòng mới trùng `RoomNumber` trong cùng chi nhánh, **Then** hệ thống từ chối do vi phạm khóa duy nhất `(PropertyId, RoomNumber)`.
- **Given** phòng đang có khách lưu trú (`Occupied`) hoặc đã phát sinh lịch sử đặt phòng (`Reservation`), **When** cố xóa vật lý phòng đó, **Then** hệ thống chặn bằng ràng buộc `DeleteBehavior.Restrict`.
- **Priority:** `P0` | **Estimate:** `3 SP`

### US-3.3 Sơ đồ Phòng Thời gian thực (`Room Rack & SignalR`)
> **As a** Receptionist, **I want to** theo dõi lưới thẻ phòng theo tầng với màu trạng thái cập nhật trực tiếp qua WebSocket, **so that** tôi giao đúng phòng sạch cho khách mà không cần tải lại trang.

**Acceptance Criteria:**
- **Given** hai phiên trình duyệt của Lễ tân và Buồng phòng cùng mở trong một chi nhánh, **When** nhân viên buồng phòng hoàn tất dọn phòng chuyển trạng thái sang `Clean`, **Then** sơ đồ phòng của Lễ tân tự cập nhật qua `NotificationHub` (`/hubs/notifications`) trong vài giây.
- **Given** màn hình độ phân giải bất kỳ từ mobile `375px` đến desktop, **When** hiển thị lưới thẻ phòng trên `/rooms`, **Then** các huy hiệu trạng thái đạt độ tương phản chuẩn WCAG 2.1 AA (`>= 4,5:1`) và hàng nút thao tác `44x44px` không bị tràn hay chồng lấn.
- **Priority:** `P0` | **Estimate:** `5 SP`

---

## Epic 4: Tìm kiếm B2C, Giữ chỗ 15 Phút & Nghiệp vụ Lễ tân

### US-4.1 Tạo Đặt phòng Nội bộ & Walk-in tại Quầy (Staff)
> **As a** Receptionist, **I want to** tạo đơn đặt phòng theo giờ hoặc qua đêm cho khách đến trực tiếp hoặc gọi điện đặt trước, **so that** lịch phòng được khóa tức thì trên kho tồn chung.

**Acceptance Criteria:**
- **Given** lễ tân chọn phòng, hình thức lưu trú (`Hourly` hoặc `Overnight`) và khung giờ nhận/trả, **When** thời gian bắt đầu cách giờ trả của lượt liền trước ít hơn `BufferMinutes` (`>= 30 phút`) hoặc trùng với đơn đang hiệu lực, **Then** máy chủ từ chối tạo đơn.
- **Given** khung giờ thuê theo giờ vượt quá `MaxHourlyHours` của chi nhánh (mặc định `12 giờ`), **When** gửi tạo đơn, **Then** máy chủ trả mã lỗi `ERR_HOURLY_LIMIT_EXCEEDED` và không tự ý đổi sang thuê đêm.
- **Given** thông tin hợp lệ, **When** lưu đơn, **Then** hệ thống chụp cứng `PricingSnapshot`, sinh mã đặt phòng và khóa giao dịch bằng `pg_advisory_xact_lock` chống đặt trùng đồng thời.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-4.2 Đặt phòng Trực tuyến B2C: Báo giá 5 Phút, OTP / Thẻ Đã Đăng nhập & Giữ chỗ 15 Phút
> **As a** Guest, **I want to** khóa báo giá 5 phút, xác thực số điện thoại (hoặc dùng ngay thẻ tài khoản đã đăng nhập / đặt hộ người khác) để giữ phòng trong **15 phút** và thanh toán cọc `30%` bằng mã VietQR, **so that** phòng của tôi được giữ chắc chắn trong lúc mở ứng dụng ngân hàng chuyển khoản.

**Acceptance Criteria:**
- **Given** khách chọn hạng phòng trên trang chi tiết cơ sở lưu trú, **When** yêu cầu tính giá (`POST /api/public/quotes/calculate`), **Then** hệ thống trả báo giá chi tiết có hiệu lực **5 phút** kèm số tiền cọc `30%`.
- **Given** khách chưa đăng nhập trên `/booking/hold`, **When** xác thực thành công Firebase SMS OTP (hoặc bấm chuyển sang đăng nhập rồi quay lại nguyên vẹn tham số URL qua `returnUrl`), **Then** hệ thống tạo đơn `PendingPayment` giữ phòng đúng **15 phút** (`900 giây`) và cấp `LookupToken` bảo mật.
- **Given** khách đã đăng nhập và có `PhoneVerifiedAtUtc` hợp lệ, **When** mở `/booking/hold`, **Then** giao diện hiển thị thẻ nhận diện khách đã đăng nhập tự động điền thông tin mà không bắt nhập lại OTP; nếu bật chế độ *"Đặt phòng hộ cho người khác"*, biểu mẫu yêu cầu thông tin người nhận phòng thực tế.
- **Given** khách quét mã VietQR chuyển khoản đúng số tiền cọc và nội dung trước khi hết 15 phút, **When** SePay gửi webhook về hệ thống, **Then** đơn tự động chuyển sang `Confirmed`.
- **Given** đơn `PendingPayment` quá hạn **15 phút** chưa nhận được thanh toán, **When** tiến trình nền `ExpiredHoldSweepBackgroundService` quét định kỳ, **Then** đơn tự động chuyển sang hết hạn/hủy giữ chỗ và giải phóng phòng về kho trống.
- **Priority:** `P0` | **Estimate:** `8 SP`

### US-4.3 Nhận phòng (`Check-in`) tại Quầy
> **As a** Receptionist, **I want to** thực hiện thủ tục nhận phòng nhanh dưới 2 phút cho khách có đơn đặt trước hoặc khách Walk-in, **so that** khách nhận phòng ngay khi phòng đã dọn sạch và đủ thời gian đệm.

**Acceptance Criteria:**
- **Given** đơn ở trạng thái `Confirmed` và phòng được phân bổ đang ở trạng thái `Clean` cũng như đã qua đủ `BufferMinutes` (`>= 30 phút`) kể từ lần trả phòng trước, **When** lễ tân bấm **Nhận phòng**, **Then** đơn chuyển sang `CheckedIn`, phòng chuyển sang `Occupied`, cấp mã PIN khóa phòng mô phỏng (nếu phòng gắn `SmartLockDevice`) và phát sự kiện SignalR.
- **Given** phòng vẫn đang ở trạng thái `Dirty` hoặc `Cleaning`, **When** lễ tân cố bấm **Nhận phòng**, **Then** máy chủ chặn thao tác và yêu cầu hoàn tất dọn phòng trước.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-4.4 Trả phòng (`Check-out`), Quyết toán Công nợ & Tự sinh Việc Buồng phòng
> **As a** Receptionist, **I want to** kiểm tra bảng kê công nợ, thu phần tiền còn lại và hoàn tất trả phòng, **so that** phòng tự động chuyển sang danh sách chờ dọn và hóa đơn chính thức được phát hành.

**Acceptance Criteria:**
- **Given** đơn đang `CheckedIn` vẫn còn dư nợ (`Balance > 0`), **When** bấm hoàn tất trả phòng mà chưa tất toán, **Then** hệ thống yêu cầu ghi nhận khoản thu thanh toán hết dư nợ trước.
- **Given** dư nợ đã về `0 ₫`, **When** xác nhận trả phòng, **Then** đơn chuyển sang `CheckedOut`, phòng chuyển sang `Dirty`, mã PIN khóa phòng cũ bị vô hiệu hóa, một `HousekeepingTask` mức `Pending` tự động được tạo và hóa đơn `Invoice` được phát hành kèm mã số thuế từ cấu hình chi nhánh.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-4.5 Tìm kiếm Cơ sở Lưu trú Công khai 34 Tỉnh/Thành & Bản đồ Đôi
> **As a** Guest, **I want to** tìm khách sạn theo danh mục 34 tỉnh/thành, khu du lịch hoặc bán kính bản đồ Leaflet/OpenStreetMap cùng bộ lọc giá và tiện nghi, **so that** tôi so sánh nhanh vị trí và giá phòng còn trống.

**Acceptance Criteria:**
- **Given** khách mở trang chủ hoặc `/explore`, **When** chọn tỉnh/thành, ngày nhận/trả và số khách, **Then** API chỉ trả về các chi nhánh đang hoạt động (`IsActive`), đã xuất bản (`IsPublished`) và không bao giờ trả dữ liệu giả lập kiểm thử tải.
- **Given** khách lọc theo khoảng giá hoặc di chuyển khung bản đồ, **When** kết quả cập nhật, **Then** danh sách thẻ khách sạn và các ghim tọa độ trên bản đồ luôn đồng bộ cùng một tập dữ liệu.
- **Priority:** `P0` | **Estimate:** `5 SP`

---

## Epic 5: Điều phối Buồng phòng Thời gian thực (`Housekeeping`)

### US-5.1 Phân công & Tự nhận Nhiệm vụ Dọn phòng
> **As a** Property Manager or Housekeeper, **I want to** giao nhiệm vụ dọn phòng hoặc để nhân viên buồng phòng tự nhận (`Self-claim`) trên điện thoại, **so that** các phòng vừa trả được xử lý ngay mà không cần gọi bộ đàm.

**Acceptance Criteria:**
- **Given** nhiệm vụ dọn phòng mới sinh ra ở trạng thái `Pending` chưa có người nhận, **When** nhân viên buồng phòng thuộc đúng chi nhánh bấm **Nhận việc**, **Then** nhiệm vụ chuyển sang `Claimed` / `InProgress` gắn với `AssignedToUserId` của nhân viên đó.
- **Given** quản lý chi nhánh muốn điều phối lại, **When** chọn gán cho một nhân viên buồng phòng khác trong chi nhánh, **Then** hệ thống cập nhật người phụ trách và đẩy thông báo qua `NotificationHub`.
- **Priority:** `P0` | **Estimate:** `3 SP`

### US-5.2 Cập nhật Quy trình `Dirty -> Cleaning -> Clean` trên Màn hình Di động
> **As a** Housekeeper, **I want to** cập nhật tiến độ dọn phòng trên giao diện điện thoại `375x812`, **so that** quầy lễ tân biết chính xác thời điểm phòng sạch sẵn sàng đón khách kế tiếp.

**Acceptance Criteria:**
- **Given** nhân viên buồng phòng mở `/housekeeping` trên khung nhìn `375x812`, **When** bấm bắt đầu dọn rồi bấm hoàn tất dọn phòng, **Then** hệ thống ghi nhận `StartedAtUtc`, `CompletedAtUtc`, đổi trạng thái phòng sang `Clean` có kiểm tra chống xung đột đồng thời và không phát sinh tràn ngang giao diện (`0px` overflow).
- **Priority:** `P0` | **Estimate:** `3 SP`

---

## Epic 6: Thanh toán VietQR/SePay, Hóa đơn PDF/QR & Ca Thu ngân

### US-6.1 Đối soát Đặt cọc Tự động VietQR + SePay Webhook & Cổng VNPay Sandbox
> **As a** Guest or Cashier, **I want** khoản chuyển khoản VietQR `30%` tiền cọc được đối soát tự động qua SePay Webhook (và có cổng VNPay Sandbox cho kiểm thử tích hợp), **so that** đơn đặt phòng được xác nhận trong vài giây mà không cần gửi ảnh biên lai thủ công.

**Acceptance Criteria:**
- **Given** đơn B2C ở trạng thái `PendingPayment` tại chi nhánh đã cấu hình ngân hàng và `SepayApiKey`, **When** khách chuyển khoản đúng nội dung mã đặt phòng và SePay gọi `POST /api/webhooks/sepay/{propertyId}`, **Then** máy chủ đối chiếu khóa hằng thời gian, ghi nhận `Payment` (`Completed`), chuyển đơn sang `Confirmed` và phát thông báo SignalR cho màn hình thu ngân/khách.
- **Given** cùng một webhook SePay hoặc callback IPN VNPay Sandbox được gửi lặp lại nhiều lần đồng thời, **When** máy chủ kiểm tra khóa chống trùng (`IdempotencyKey` / `TransactionRef`), **Then** hệ thống chỉ cộng tiền đúng 1 lần duy nhất.
- **Given** yêu cầu hoàn tiền phát sinh khi hủy đơn đủ điều kiện, **When** nhân viên vai trò Kế toán/Thu ngân cố bấm duyệt hoàn tiền, **Then** hệ thống chặn theo quy tắc `D23` (chỉ `Tenant Owner` hoặc `Property Manager` mới có quyền phê duyệt hoàn tiền, có khóa chống chi kép).
- **Priority:** `P0` | **Estimate:** `8 SP`

### US-6.2 Xuất Hóa đơn PDF gắn Mã QR Tra cứu & Gửi Email qua Gmail SMTP
> **As a** Receptionist or Cashier, **I want to** tải tệp hóa đơn PDF khổ A4 có nhúng mã QR tra cứu cùng mã số thuế hợp lệ và gửi trực tiếp đến email khách hàng, **so that** cả khách đặt trực tuyến lẫn khách Walk-in đều nhận được chứng từ minh bạch.

**Acceptance Criteria:**
- **Given** hóa đơn đã phát hành từ đơn đặt phòng B2C hoặc đơn Walk-in tại quầy, **When** nhân viên bấm **Tải PDF** (`ReportExportService`), **Then** tệp PDF hiển thị đầy đủ mã số thuế doanh nghiệp/chi nhánh (lấy fallback từ `PrintTemplateConfig.TaxNumber` nếu cần) và hình mã QR góc dưới phải dẫn tới trang tra cứu đơn (`?token=...` hoặc `?code=RES-...`).
- **Given** nhân viên bấm **Gửi Email** hóa đơn (`POST /api/invoices/send-email`), **When** dịch vụ `GmailSmtpEmailService` kết nối `smtp.gmail.com:587`, **Then** email kèm tệp PDF đính kèm được gửi tới hộp thư khách hàng và ghi log đối chứng kèm `CorrelationId`.
- **Priority:** `P0` | **Estimate:** `5 SP`

### US-6.3 Quản lý Mở ca, Đóng ca & Đối soát Tiền mặt Thu ngân (`CashierShift`)
> **As a** Cashier or Property Manager, **I want to** mở ca thu ngân với tiền đầu ca, theo dõi tổng thu tiền mặt/chuyển khoản/hoàn tiền trong ca và kiểm đếm tiền thực tế khi đóng ca, **so that** mọi chênh lệch quỹ tiền mặt tại quầy đều được ghi nhận minh bạch theo từng ca trực.

**Acceptance Criteria:**
- **Given** chi nhánh chưa có ca mở của thu ngân hiện tại, **When** nhân viên nhập quỹ tiền mặt đầu ca (`OpeningFloatVnd`) tại `POST /api/cashier-shifts/open`, **Then** hệ thống tạo bản ghi `CashierShift` trạng thái `Open` với mã ca duy nhất.
- **Given** ca đang `Open` có phát sinh giao dịch thu tiền mặt, chuyển khoản và chi hoàn tiền, **When** thu ngân nhập số tiền kiểm đếm thực tế (`ActualCountedCashVnd`) để đóng ca, **Then** hệ thống tự động tính `ExpectedCashVnd`, độ lệch `VarianceVnd`, chuyển ca sang `Closed` và lưu ghi chú bàn giao ca.
- **Priority:** `P0` | **Estimate:** `5 SP`

---

## Epic 7: Báo cáo Doanh thu & Phân tích Vận hành

### US-7.1 Dashboard KPI, Sổ cái Hóa đơn & Biểu đồ Doanh thu
> **As a** Tenant Owner or Property Manager, **I want to** xem biểu đồ doanh thu, tỷ lệ lấp đầy (Occupancy), ADR và RevPAR theo khoảng ngày tùy chọn, **so that** tôi đánh giá hiệu quả kinh doanh của từng chi nhánh hoặc toàn chuỗi.

**Acceptance Criteria:**
- **Given** người dùng có quyền `REPORTS:Read`, **When** lọc báo cáo theo khoảng thời gian trên `/reports`, **Then** biểu đồ `Chart.js` hiển thị chính xác doanh thu VND (xử lý an toàn các ngày không phát sinh doanh thu) đúng trong phạm vi chi nhánh/chuỗi được phân quyền.
- **Priority:** `P1` | **Estimate:** `5 SP`

---

## Epic 8: Ứng dụng Trí tuệ Nhân tạo (`gemini-3.5-flash-lite`)

### US-8.1 AI Smart Search & Trợ lý Tư vấn Concierge Bám Dữ liệu Thật
> **As a** Guest, **I want to** nhập nhu cầu tìm phòng bằng tiếng Việt tự nhiên (ví dụ địa điểm, ngân sách, số khách) và hỏi thông tin tiện ích cơ sở, **so that** hệ thống trích xuất bộ lọc tìm đúng phòng trống thực tế trong cơ sở dữ liệu.

**Acceptance Criteria:**
- **Given** khách gửi câu truy vấn tiếng Việt vào AI Smart Search hoặc Concierge (`AiController`), **When** `GeminiAiClient` gọi mô hình `gemini-3.5-flash-lite`, **Then** danh sách phòng và mức giá trả về được truy vấn trực tiếp từ PostgreSQL của Backend, không tự bịa phòng hoặc giá ngoài hệ thống, và ghi nhận lượt gọi vào `AiUsageLog`.
- **Given** dịch vụ Gemini ngoài gặp lỗi mạng hoặc vượt thời gian chờ, **When** khách thực hiện tìm kiếm thông minh, **Then** hệ thống tự động chuyển sang bộ phân tích quy tắc dự phòng (`rule-fallback`) và vẫn trả kết quả hợp lệ mà không làm gián đoạn luồng đặt phòng.
- **Priority:** `P1` | **Estimate:** `5 SP`

### US-8.2 Gợi ý Giá phòng Động có Cổng Xác nhận Quản lý (`AI Dynamic Pricing`)
> **As a** Property Manager, **I want** hệ thống AI phân tích công suất lấp đầy và mùa vụ để đề xuất mức giá điều chỉnh kèm lý giải, **so that** tôi xem xét và quyết định áp dụng phiên bản giá mới một cách có kiểm soát.

**Acceptance Criteria:**
- **Given** quản lý mở màn hình bảng giá `/rates` và yêu cầu gợi ý giá AI, **When** hệ thống trả mức giá đề xuất kèm lý do tham khảo, **Then** bảng giá đang áp dụng chưa bị thay đổi cho đến khi người có thẩm quyền xác nhận áp dụng để sinh bản ghi `RoomTypeRate` và `RoomTypeRateAudit` mới.
- **Priority:** `P2` | **Estimate:** `5 SP`

---

## Epic 9: Hồ sơ Khách hàng CRM & Khóa phòng Thông minh Mô phỏng

### US-9.1 Quản lý Hồ sơ Khách hàng CRM, Nhãn VIP & Cảnh báo Blacklist (`GuestProfile`)
> **As a** Receptionist or Property Manager, **I want to** lưu trữ hồ sơ khách hàng tập trung trong chuỗi, theo dõi tổng số lần lưu trú / tổng chi tiêu và gắn cờ `VIP` hoặc `Blacklist`, **so that** lễ tân nhận diện khách quen hoặc khách vi phạm nội quy ngay khi làm thủ tục.

**Acceptance Criteria:**
- **Given** trang quản lý khách hàng `/guests`, **When** tạo hoặc cập nhật `GuestProfile` có số điện thoại chuẩn hóa hoặc hồ sơ khách chưa có SĐT, **Then** chỉ mục duy nhất có điều kiện `(TenantId, NormalizedPhone WHERE NormalizedPhone IS NOT NULL)` ngăn trùng lặp khách cùng SĐT trong doanh nghiệp nhưng vẫn cho phép lưu khách vãng lai thiếu SĐT.
- **Given** quản lý bật nhãn `IsVip` hoặc `IsBlacklisted` kèm ghi chú trên hồ sơ khách, **When** tải lại trang hoặc tra cứu từ quầy lễ tân trong cùng chuỗi, **Then** trạng thái hiển thị nhất quán và giấy tờ tùy thân (`IdNumber`) được bảo vệ đúng phạm vi doanh nghiệp.
- **Priority:** `P1` | **Estimate:** `5 SP`

### US-9.2 Quản lý Thiết bị Khóa Thông minh Mô phỏng & Vòng đời Mã PIN (`SmartLock`)
> **As a** Receptionist or Property Manager, **I want to** gắn thiết bị khóa mô phỏng cho từng phòng, cấp mới, cấp lại hoặc thu hồi mã PIN theo đơn lưu trú và xem nhật ký thao tác đã che mã PIN, **so that** quy trình kiểm soát ra vào phòng được chuẩn hóa an toàn trong phạm vi mô phỏng phần mềm.

**Acceptance Criteria:**
- **Given** sơ đồ phòng `/rooms`, **When** bấm nút khóa thông minh trên thẻ phòng để mở `SmartLockDrawerComponent` (`SmartLocksController` `/api/smart-locks`), **Then** người dùng có quyền xem trạng thái pin/kết nối của `SmartLockDevice` (`Provider = MockVirtual`) và kiểm tra kết nối mô phỏng.
- **Given** phòng đang có khách lưu trú, **When** lễ tân thực hiện cấp lại (`Regenerate`) hoặc thu hồi (`Revoke`) mã PIN, **Then** hệ thống cập nhật trạng thái trên đơn đặt phòng và ghi bản ghi bất biến vào `SmartLockAccessLog` với trường `MaskedPin` (`******`), không bao giờ lưu hay hiển thị mã PIN dạng rõ trong bảng nhật ký.
- **Priority:** `P1` | **Estimate:** `5 SP`

---

## Tổng hợp Danh mục User Stories

| Epic | Tên phân hệ | Số lượng User Stories | Tổng Story Points (SP) |
| :--- | :--- | :---: | :---: |
| **Epic 1** | Xác thực Gói A, Định danh & Quản trị Doanh nghiệp (`US-1.0`, `US-1.0a`, `US-1.1`..`US-1.4`) | `6` | `26 SP` |
| **Epic 2** | Phân quyền Bitmask RBAC Đa tầng (`US-2.1`..`US-2.3`) | `3` | `13 SP` |
| **Epic 3** | Quản lý Danh mục Phòng, Bảng giá & Sơ đồ Phòng (`US-3.1`..`US-3.3`) | `3` | `13 SP` |
| **Epic 4** | Tìm kiếm B2C, Giữ chỗ 15 Phút & Nghiệp vụ Lễ tân (`US-4.1`..`US-4.5`) | `5` | `28 SP` |
| **Epic 5** | Điều phối Buồng phòng Thời gian thực (`US-5.1`..`US-5.2`) | `2` | `6 SP` |
| **Epic 6** | Thanh toán VietQR/SePay, Hóa đơn PDF/QR & Ca Thu ngân (`US-6.1`..`US-6.3`) | `3` | `18 SP` |
| **Epic 7** | Báo cáo Doanh thu & Phân tích Vận hành (`US-7.1`) | `1` | `5 SP` |
| **Epic 8** | Ứng dụng Trí tuệ Nhân tạo `gemini-3.5-flash-lite` (`US-8.1`..`US-8.2`) | `2` | `10 SP` |
| **Epic 9** | Hồ sơ Khách hàng CRM & Khóa phòng Thông minh Mô phỏng (`US-9.1`..`US-9.2`) | `2` | `10 SP` |
| **TỔNG CỘNG** | **9 Epics bao phủ toàn bộ phạm vi bàn giao Đề tài 578** | **`27` stories** | **`129 SP`** |

> `100%` (`27 / 27`) User Stories có đầy đủ tiêu chí nghiệm thu định dạng `Given / When / Then`, đáp ứng Tiêu chí Rubric `TC2.1` Mức 5.
