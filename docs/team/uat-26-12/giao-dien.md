# Danh sách giao diện và đường dẫn

[Quy trình](README.md) · [Khai báo tuyến](../../../frontend/src/app/app.routes.ts) · [Các ca nghiệp vụ](tieu-chi.csv)

Có 47 tệp màn hình cho 53 đường dẫn hiển thị. Các trang giữ chỗ, tra cứu, thương hiệu, điểm đến và trang lỗi dùng chung một số tệp. Các tệp có mã kiểm thử riêng vẫn cần chạy lại. Cột quyền thể hiện điều kiện tại tuyến con, không thay cho kiểm tra quyền từ API. Số sau mã quyền là giá trị action trong mã nguồn.

## Đăng nhập và đăng ký

| Trang và mã nguồn | Đường dẫn | Kiểm tra | Điều kiện tuyến | Việc |
|---|---|---|---|---|
| [Đăng nhập](../../../frontend/src/app/features/auth/login/login.page.ts) | `/auth/login` | Chọn cổng, ghi nhớ phiên, quay về trang cũ, đổi chi nhánh và đăng xuất. | Theo tuyến | T01, T02, T17 |
| [Đăng ký khách](../../../frontend/src/app/features/auth/register/register.page.ts) | `/auth/register` | Email trùng, OTP, xác minh và đăng ký Google. | Theo tuyến | T17 |
| [Xác nhận email](../../../frontend/src/app/features/auth/confirm-email/confirm-email.page.ts) | `/auth/confirm-email` | Liên kết mới, hết hạn, mở hai lần và gửi lại. | Theo tuyến | T17 |
| [Đăng ký đối tác](../../../frontend/src/app/features/auth/partner-register/partner-register.page.ts) | `/auth/partner-register` | Địa chỉ, bản đồ, tạo MAIN, cấp quyền và kiểm tra gói ban đầu. | Theo tuyến | T17 |
| [Quên mật khẩu](../../../frontend/src/app/features/auth/forgot-password/forgot-password.page.ts) | `/auth/forgot-password` | Chọn email hoặc SMS, thử mã sai và gửi lại. | Theo tuyến | T17 |
| [Đặt lại mật khẩu](../../../frontend/src/app/features/auth/reset-password/reset-password.page.ts) | `/auth/reset-password` | Mã hết hạn, xác nhận không khớp và đăng nhập lại. | Theo tuyến | T17 |

## Khách đặt phòng

| Trang và mã nguồn | Đường dẫn | Kiểm tra | Điều kiện tuyến | Việc |
|---|---|---|---|---|
| [Trang đặt phòng](../../../frontend/src/app/features/public-booking/booking.page.ts) | `/booking` | Chọn địa điểm, giờ, ngày, số khách và tìm kiếm tiếng Việt. | Theo tuyến | T12, T13 |
| [Danh sách phòng](../../../frontend/src/app/features/public-booking/explore-search.page.ts) | `/booking/explore` | Giá, sức chứa, lọc, bản đồ, phân trang, kết quả rỗng. | Theo tuyến | T12, T13 |
| [Điểm đến](../../../frontend/src/app/features/public-booking/destination-explore.page.ts) | `/booking/destinations` | Danh mục, tìm tỉnh thành, tắt GPS và mở điểm đến. | Theo tuyến | T13 |
| [Chi tiết điểm đến](../../../frontend/src/app/features/public-booking/destination-explore.page.ts) | `/booking/destinations/:slug` | Đường dẫn trực tiếp, tên sai, giữ nguyên ngày và bộ lọc. | Theo tuyến | T13 |
| [Thương hiệu](../../../frontend/src/app/features/public-booking/tenant-brand.page.ts) | `/booking/brands` | Tìm theo tên và kiểm tra cơ sở chưa công khai. | Theo tuyến | T13 |
| [Chi tiết thương hiệu](../../../frontend/src/app/features/public-booking/tenant-brand.page.ts) | `/booking/brands/:tenantSlug` | Cùng tên khác chuỗi, liên kết sai, chuyển sang trang cơ sở. | Theo tuyến | T13 |
| [Chi tiết cơ sở](../../../frontend/src/app/features/public-booking/property-detail.page.ts) | `/booking/properties/:slug` | Ảnh, đánh giá, bản đồ, hạng phòng, giá, cọc và chính sách. | Theo tuyến | T12, T13 |
| [Ưu đãi khách](../../../frontend/src/app/features/public-booking/promotions.page.ts) | `/booking/deals` | Thời gian áp dụng, mức giảm tối đa, mã hết lượt. | Theo tuyến | T13 |
| [Tra cứu đơn](../../../frontend/src/app/features/public-booking/booking-status.page.ts) | `/booking/lookup` | Mã sai, tra cứu hợp lệ, đổi lịch, so sánh phí và hủy. | Theo tuyến | T14 |
| [Tạo giữ chỗ](../../../frontend/src/app/features/public-booking/booking-hold.page.ts) | `/booking/hold` | Đặt hộ, SMS, số khách, thời hạn và tranh phòng cuối. | Theo tuyến | T12, T14 |
| [Mở lại giữ chỗ](../../../frontend/src/app/features/public-booking/booking-hold.page.ts) | `/booking/hold/:token` | Làm mới, gia hạn, đồng hồ, hết hạn và thanh toán. | Theo tuyến | T12, T14 |
| [Trạng thái đơn](../../../frontend/src/app/features/public-booking/booking-status.page.ts) | `/booking/status/:token` | Đã cọc, đã thanh toán, hết hạn, đổi lịch và hoàn. | Theo tuyến | T14 |
| [Kết quả thanh toán](../../../frontend/src/app/features/public-booking/booking-status.page.ts) | `/booking/vnpay-return` | Đường về VNPay, hủy, phản hồi muộn, tải lại và đối soát. | Theo tuyến | T14 |
| [Tài khoản khách](../../../frontend/src/app/features/public-booking/member/guest-profile.page.ts) | `/booking/profile` | Hồ sơ, lịch sử, lưu yêu thích, điểm, hỗ trợ và đăng xuất. | guestProfileAuthGuard | T14, T17 |
| [Trang khách không tồn tại](../../../frontend/src/app/features/not-found/not-found.page.ts) | `/booking/**` | Đường dẫn sai và quay về tìm phòng. | Theo tuyến | T21 |

## Vận hành và đối soát

| Trang và mã nguồn | Đường dẫn | Kiểm tra | Điều kiện tuyến | Việc |
|---|---|---|---|---|
| [Tổng quan](../../../frontend/src/app/features/dashboard/dashboard.page.ts) | `/dashboard` | Chọn đúng vai trò, ngày vận hành, số phòng, tiền và bộ lọc. | authGuard | T01, T02, T03, T16, T20 |
| [Cơ sở và chi nhánh](../../../frontend/src/app/features/properties/properties.page.ts) | `/properties` | Cơ sở chính, quyền toàn chuỗi, thêm, sửa, khóa, công khai và đổi nơi làm việc. | PROPERTIES 1 | T01, T02, T03, T16, T21 |
| [Sơ đồ phòng](../../../frontend/src/app/features/rooms/rooms.page.ts) | `/rooms` | Tầng, hạng, tình trạng, chuyển phòng, khóa mô phỏng và nhận khách. | ROOMS 1 | T05, T06, T15, T18 |
| [Loại phòng](../../../frontend/src/app/features/room-types/room-types.page.ts) | `/room-types` | Mã trùng, ảnh, sức chứa, phòng đã có đơn và xóa hạng. | ROOM_TYPES 1 | T18 |
| [Buồng phòng](../../../frontend/src/app/features/housekeeping/housekeeping.page.ts) | `/housekeeping` | Giao việc, tự nhận, bắt đầu, dọn xong, đồng bộ và thời gian đệm. | HOUSEKEEPING 1 | T10, T15, T20, T21 |
| [Dịch vụ và minibar](../../../frontend/src/app/features/service-catalog/service-catalog.page.ts) | `/service-catalog` | Giá bán, tồn kho, ngừng bán, thêm, hoàn kho và hủy dòng. | PROPERTIES 4 | T09, T18 |
| [Chính sách](../../../frontend/src/app/features/policies/policies.page.ts) | `/policies` | Giờ chuẩn, phụ thu, thời gian đệm, thông tin nhận tiền và lưu lại. | PROPERTIES 1 | T06, T07, T10, T18 |
| [Bảng giá](../../../frontend/src/app/features/rates/rates.page.ts) | `/rates` | Theo ngày, giờ, qua đêm, ngày hiệu lực, đề xuất giá và giá đơn cũ. | ROOM_TYPES 1 | T06, T18 |
| [Đặt và nhận trả phòng](../../../frontend/src/app/features/reservations/reservations.page.ts) | `/reservations` | Tạo, sửa, hủy, đổi lịch, không đến, giấy tờ, cảnh báo khách, phụ thu và trả. | RESERVATIONS 1 | T04, T05, T06, T07, T08, T09, T10, T11, T15, T21 |
| [Thu ngân](../../../frontend/src/app/features/payments/payments.page.ts) | `/payments` | Đổi mã, bảng kê, QR, tiền mặt, chuyển khoản, ca, hóa đơn và hoàn. | PAYMENTS 1 | T07, T08, T09, T10, T11, T16, T21 |
| [Báo cáo](../../../frontend/src/app/features/reports/reports.page.ts) | `/reports` | Ngày, chi nhánh, hạng phòng, doanh thu, công suất, sổ hóa đơn và xuất. | REPORTS 1 | T11, T16 |
| [Thuê bao](../../../frontend/src/app/features/subscriptions/subscriptions.page.ts) | `/subscriptions` | Hạn mức, nâng cấp, phí gói, giao dịch chờ và lịch sử. | SUBSCRIPTIONS 1 | T19 |
| [Nhật ký](../../../frontend/src/app/features/audit-logs/audit-logs.page.ts) | `/audit-logs` | Người thao tác, cơ sở, tìm mã đơn, thời điểm, chi tiết và che dữ liệu. | AUDIT_LOGS 1 | T04, T15 |

## Quản trị, nhân sự và hỗ trợ

| Trang và mã nguồn | Đường dẫn | Kiểm tra | Điều kiện tuyến | Việc |
|---|---|---|---|---|
| [Sẵn sàng vận hành](../../../frontend/src/app/features/ops-readiness/ops-readiness.page.ts) | `/ops-readiness` | Trạng thái dịch vụ, cấu hình còn thiếu và quyền truy cập. | platformAdminGuard | T20 |
| [Giám sát nền tảng](../../../frontend/src/app/features/platform-monitoring/platform-monitoring.page.ts) | `/platform-monitoring` | Chỉ số, tra cứu sự cố, mất kết nối, trạng thái thiếu dữ liệu. | platformAdminGuard | T20 |
| [Nhân viên](../../../frontend/src/app/features/staff/staff.page.ts) | `/staff` | Mời, phân công một hoặc nhiều nơi, thu hồi quyền và khóa. | STAFF 1 | T02 |
| [Vai trò](../../../frontend/src/app/features/staff/roles-management.component.ts) | `/roles` | Ma trận đọc, thêm, sửa, duyệt, phân quyền tùy chỉnh. | ROLES 1 | T02 |
| [Khách hàng](../../../frontend/src/app/features/guests/guests.page.ts) | `/guests` | Tìm, sửa, VIP, cờ cảnh báo, lịch sử và khách thiếu số điện thoại. | GUESTS 1 | T04, T05, T17 |
| [Khuyến mãi](../../../frontend/src/app/features/promotions/promotions.page.ts) | `/promotions` | Ngày hiệu lực, hạn dùng, đối tượng, hạn mức và áp dụng lại. | PROMOTIONS 1 | T13, T18 |
| [Đánh giá](../../../frontend/src/app/features/reviews/reviews.page.ts) | `/reviews` | Điều kiện sau lưu trú, hình ảnh, phản hồi và quyền. | REVIEWS 1 | T18 |
| [Gói nền tảng](../../../frontend/src/app/features/admin-plans/admin-plans.page.ts) | `/plans` | Giá, quyền lợi, hạn mức và ảnh hưởng đến thuê bao đang dùng. | platformAdminGuard | T19 |
| [Hợp đồng](../../../frontend/src/app/features/admin-contracts/admin-contracts.page.ts) | `/contracts` | Tạo, xác nhận, thanh toán, hết hạn và bản in. | platformAdminGuard | T19 |
| [Doanh nghiệp](../../../frontend/src/app/features/platform-tenants/platform-tenants.page.ts) | `/platform-tenants` | Duyệt, đình chỉ, kích hoạt, công bố và ẩn chi nhánh. | platformAdminGuard | T03, T19 |
| [Người dùng nền tảng](../../../frontend/src/app/features/platform-users/platform-users.page.ts) | `/platform-users` | Tìm, phân quyền, khóa và kiểm tra phiên cũ. | platformAdminGuard | T19 |
| [Banner](../../../frontend/src/app/features/admin-banners/admin-banners.page.ts) | `/admin-banners` | Ảnh, thứ tự, lịch hiển thị, liên kết và tắt hiển thị. | platformAdminGuard | T19 |
| [Hộp thư hỗ trợ](../../../frontend/src/app/features/support-inbox/support-inbox.page.ts) | `/support-inbox` | Nhận, bàn giao, gọi lại, khôi phục kết nối và phân tách hội thoại. | Cờ hỗ trợ | T19, T20 |
| [Quyền hỗ trợ](../../../frontend/src/app/features/support-grants/support-grants.page.ts) | `/support-grants` | Phạm vi, phê duyệt, hạn dùng, thu hồi và lưu vết. | SUBSCRIPTIONS 1 | T19 |

## Bản in và lỗi

| Trang và mã nguồn | Đường dẫn | Kiểm tra | Điều kiện tuyến | Việc |
|---|---|---|---|---|
| [In hóa đơn](../../../frontend/src/app/features/print/print-invoice.page.ts) | `/print/invoice/:id` | Người được phép, PDF, QR, tổng tiền, khổ A4 và dữ liệu nhạy cảm. | Theo tuyến | T04, T08, T10, T16 |
| [In phiếu đặt phòng](../../../frontend/src/app/features/print/print-voucher.page.ts) | `/print/voucher/:token` | Mã tra cứu, giờ, giá, trạng thái, liên kết hết hạn và thông tin riêng. | Theo tuyến | T04, T14, T16 |
| [In hợp đồng](../../../frontend/src/app/features/print/print-contract.page.ts) | `/print/contract/:id` | Đúng doanh nghiệp, số tiền, điều khoản và trang ký. | Theo tuyến | T19 |
| [Từ chối truy cập](../../../frontend/src/app/features/forbidden/forbidden.page.ts) | `/forbidden` | Thiếu quyền, quay về, đổi vai trò, không lộ nội dung trước đó. | Theo tuyến | T02, T21 |
| [Đường dẫn không tồn tại](../../../frontend/src/app/features/not-found/not-found.page.ts) | `/**` | Đường dẫn sai, quay lại, tránh vòng lặp chuyển trang. | Theo tuyến | T21 |

## Các thành phần lồng trong trang

- Cửa sổ chọn chi nhánh, menu, cảnh báo thay đổi chưa lưu, thông báo và đổi ngôn ngữ thuộc T01–T03, T20 và T21.
- Hộp chọn ngày giờ, bản đồ, hỏi đáp, yêu thích, ảnh đánh giá, OTP và đặt hộ thuộc T12–T14, T17.
- Hồ sơ khách, chi tiết đơn, khóa, ca tiền mặt, duyệt hoàn, sổ hóa đơn và ma trận quyền thuộc T02, T04–T11, T16 và T18.
- Kiểm tra theo dõi nền, quét hết hạn, chốt ngày, gửi lại thông báo thanh toán và giới hạn quyền hỗ trợ tại T14, T19 và T20.
- Tệp `booking-lookup.page.ts` không được nạp trực tiếp từ cấu hình tuyến. Kiểm tra đường tra cứu đang hoạt động trước khi sửa tệp.

## 43 chuyển hướng

T21 kiểm tra từng liên kết khi đã đăng nhập và chưa đăng nhập, quyền sau chuyển trang, tham số cần giữ và nút quay lại. Đây là đích theo cấu hình, chưa thử từng chuyển hướng trên trình duyệt.

| Từ | Đến |
|---|---|
| `/` | `/booking` |
| `/auth` | `/auth/login` |
| `/login` | `/auth/login` |
| `/register` | `/auth/register` |
| `/confirm-email` | `/auth/confirm-email` |
| `/partner-register` | `/auth/partner-register` |
| `/forgot-password` | `/auth/forgot-password` |
| `/reset-password` | `/auth/reset-password` |
| `/booking/status` | `/booking/lookup` |
| `/admin` | `/dashboard` |
| `/admin/dashboard` | `/dashboard` |
| `/admin/properties` | `/properties` |
| `/admin/rooms` | `/rooms` |
| `/admin/room-types` | `/room-types` |
| `/admin/housekeeping` | `/housekeeping` |
| `/admin/service-catalog` | `/service-catalog` |
| `/admin/policies` | `/policies` |
| `/admin/rates` | `/rates` |
| `/admin/reservations` | `/reservations` |
| `/admin/payments` | `/payments` |
| `/admin/reports` | `/reports` |
| `/admin/subscriptions` | `/subscriptions` |
| `/admin/audit-logs` | `/audit-logs` |
| `/admin/ops-readiness` | `/ops-readiness` |
| `/admin/platform-monitoring` | `/platform-monitoring` |
| `/admin/staff` | `/staff` |
| `/admin/roles` | `/roles` |
| `/admin/guests` | `/guests` |
| `/admin/promotions` | `/promotions` |
| `/admin/reviews` | `/reviews` |
| `/admin/plans` | `/plans` |
| `/admin/contracts` | `/contracts` |
| `/admin/platform-tenants` | `/platform-tenants` |
| `/admin/tenants` | `/platform-tenants` |
| `/admin/platform-users` | `/platform-users` |
| `/admin/users` | `/platform-users` |
| `/admin/admin-banners` | `/admin-banners` |
| `/admin/banners` | `/admin-banners` |
| `/admin/support-grants` | `/support-grants` |
| `/admin/support-access` | `/support-grants` |
| `/tenants` | `/platform-tenants` |
| `/banners` | `/admin-banners` |
| `/support-access` | `/support-grants` |
