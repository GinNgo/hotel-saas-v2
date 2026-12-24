# Yêu cầu đề tài 578 HCMUTE

**Đề tài** — Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)

**Trạng thái** — Bản tổng hợp để đối chiếu, ngày 26/11/2026.

Tài liệu bám theo thứ tự các mục trong bản mục tiêu đề tài do nhóm lưu trong repo. Phần nội dung của cổng HCMUTE chưa truy xuất được, nên tên mục, nội dung giao chính thức, phản hồi của giảng viên và yêu cầu nộp trên cổng còn chờ xác minh. Các tiêu chí nghiệm thu dưới đây diễn giải mục tiêu thành hành vi có thể kiểm tra. [Cổng đề tài 578][portal] · [Bản mục tiêu đề tài][objectives] · [Bộ đặc tả SRS][srs]

## 1. Bối cảnh và vấn đề cần giải quyết

| Vấn đề | Kết quả cần có |
| --- | --- |
| Lễ tân và khách đặt trực tuyến có thể cùng chọn một phòng | Hai kênh kiểm tra và cập nhật cùng nguồn tồn phòng theo thời điểm. |
| Thuê giờ và qua đêm dùng chung phòng vật lý | Lịch đặt quản lý cả hai hình thức và chừa thời gian dọn phòng giữa hai lượt. |
| Doanh nghiệp có nhiều chi nhánh và nhiều nhóm nhân viên | Dữ liệu và quyền thao tác được giới hạn theo doanh nghiệp, chi nhánh và nhiệm vụ. |
| Thu cọc, hủy, hoàn tiền và sửa giá khó đối soát | Chứng từ, trạng thái giao dịch và nhật ký cho phép đối chiếu từng thao tác. |

Căn cứ mô tả vấn đề trong [Bản mục tiêu, mục 1][objectives].

## 2. Mục tiêu chung và người sử dụng

Xây dựng hệ thống quản lý vận hành khách sạn (PMS) và cổng đặt phòng trực tuyến trên cùng một nguồn tồn phòng, phục vụ cơ sở lưu trú một hoặc nhiều chi nhánh tại Việt Nam. Hệ thống hỗ trợ hai hình thức thuê giờ và qua đêm, phân quyền theo vai trò và minh bạch hóa việc thu, hủy và hoàn tiền. [Bản mục tiêu, mục 2][objectives]

| Người sử dụng | Công việc chính |
| --- | --- |
| Khách đặt phòng | Tìm phòng, xem giá, giữ chỗ, thanh toán, tra cứu hoặc hủy đơn theo chính sách. |
| Chủ doanh nghiệp, quản lý chi nhánh | Cấu hình cơ sở, phòng, giá, chính sách và quyền nhân sự. Người có quyền duyệt đề nghị hoàn tiền. |
| Lễ tân, thu ngân | Đặt phòng tại quầy, nhận và trả phòng, ghi nhận hoặc đối soát tiền thu và xử lý hoàn tiền theo quyền được giao. |
| Nhân viên buồng phòng | Xem công việc trong chi nhánh được giao và cập nhật tiến độ dọn phòng. |
| Quản trị nền tảng | Quản lý doanh nghiệp trên hệ thống. Quyền hỗ trợ vào dữ liệu vận hành phụ thuộc phạm vi và thời hạn được cấp. |

Phạm vi thao tác theo [Đặc tả vai trò SRS-02][actors] và [Quy tắc nghiệp vụ SRS-05][rules].

## 3. Mục tiêu cụ thể và tiêu chí nghiệm thu

### 3.1. Quản lý khách sạn và đặt phòng

| Mã | Yêu cầu | Tiêu chí nghiệm thu |
| --- | --- | --- |
| FR-01 | Quản lý doanh nghiệp (`Tenant`), chi nhánh (`Property`), hạng phòng, phòng vật lý và chính sách phụ thu. | Chủ hoặc quản lý có quyền tạo và cập nhật danh mục tại chi nhánh được giao. Danh mục hiển thị đúng khi đổi ngữ cảnh chi nhánh. |
| FR-02 | Quản lý bảng giá theo ngày hiệu lực, lưu lịch sử và chụp giá khi đặt phòng. | Khi sửa giá cho kỳ sau, báo giá mới dùng bảng giá có hiệu lực. Đơn cũ vẫn giữ số tiền đã chốt và tra được lịch sử chỉnh giá. |
| FR-03 | Dùng chung tồn phòng cho đặt tại quầy và đặt trực tuyến, áp dụng cho thuê giờ và qua đêm. Giữ chỗ trực tuyến 15 phút. | Khi hai yêu cầu hợp lệ tranh cùng phòng cuối trong khoảng trùng, hệ thống chỉ cấp phòng cho một yêu cầu. Hold hết hạn tự giải phóng tồn, trạng thái đơn phản ánh đúng kết quả. |
| FR-04 | Áp dụng khoảng đệm dọn phòng tối thiểu 30 phút giữa hai lượt trên cùng phòng. Theo dõi `Dirty → Cleaning → Clean`. | Nếu khách trước trả phòng lúc 12:00 và chi nhánh dùng đệm 30 phút, lễ tân bị chặn nhận phòng lúc 12:29. Từ 12:30 chỉ nhận phòng khi trạng thái đã là `Clean`. |
| FR-05 | Tích hợp VNPay trực tuyến với kiểm tra chữ ký `HMAC-SHA512` qua IPN, và tạo VietQR để thu ngân đối soát tại quầy theo bản mục tiêu. | Giao dịch hợp lệ cập nhật đúng đơn và số tiền. IPN sai chữ ký bị từ chối. Gửi lại cùng giao dịch chỉ ghi nhận tiền một lần. Thu ngân tra được khoản cần đối soát theo mã đơn. Luồng B2C nghiệm thu còn chờ chốt ở mục 6. |
| FR-06 | Xuất hóa đơn PDF có mã QR tra cứu đơn. | Sau khi trả phòng, số tiền và mã đơn trên PDF khớp bản ghi. Quét QR mở đúng đích tra cứu và áp dụng quyền truy cập tương ứng. |
| FR-07 | Tính phí hủy theo mốc thời gian và quản lý duyệt, chi hoàn tiền cọc. | Đơn thử ở hai phía của mốc hủy cho ra phí theo chính sách đã lưu. Chỉ người có quyền duyệt hoặc chi mới thực hiện được bước tương ứng. Hai yêu cầu chi đồng thời chỉ tạo một khoản hoàn. |
| FR-08 | Tìm phòng bằng câu hỏi tiếng Việt và gợi ý điều chỉnh giá từ tồn phòng, bảng giá thực tế. | Với bộ dữ liệu có phòng đủ và hết chỗ, kết quả tìm khớp tồn và giá có hiệu lực theo ngày và số khách. Gợi ý giá truy được dữ liệu đầu vào. Khi thiếu dữ liệu, hệ thống báo thiếu hoặc hỏi lại. |

Căn cứ nghiệp vụ gồm [Bản mục tiêu, mục 3.1][objectives], [User stories và tiêu chí nghiệm thu][stories] và [Quy tắc nghiệp vụ SRS-05][rules].

### 3.2. Kiến trúc, phân quyền và an toàn dữ liệu

| Mã | Yêu cầu | Tiêu chí nghiệm thu |
| --- | --- | --- |
| NFR-01 | Dùng Clean Architecture và CQRS trên .NET 10, PostgreSQL 17, giao diện Angular 22 và thông báo thời gian thực qua SignalR. Hỗ trợ máy tính quầy và điện thoại của nhân viên buồng phòng. | Quy trình nhận và trả phòng thao tác được trên máy tính, cập nhật dọn phòng thao tác được trên điện thoại. Thay đổi trạng thái tới phiên đang xem đúng chi nhánh. |
| NFR-02 | Cách ly dữ liệu theo `TenantId` và `PropertyId` qua middleware, bộ lọc EF Core và interceptor ghi dữ liệu. Mặc định từ chối truy cập thiếu ngữ cảnh hợp lệ. | Tài khoản tại chi nhánh A đọc hoặc ghi trong phạm vi được cấp. Yêu cầu thiếu ngữ cảnh, lệch chi nhánh hoặc thuộc doanh nghiệp khác bị từ chối và dữ liệu mục tiêu giữ nguyên. |
| NFR-03 | Phân quyền chi tiết theo chức năng và chi nhánh bằng Bitmask RBAC. Hỗ trợ xác thực qua email, Google và Firebase SMS OTP theo bản mục tiêu. | Kiểm từng cách đăng nhập trên môi trường đã cấu hình. Hai tài khoản có quyền khác nhau nhận kết quả khác nhau khi gọi cùng chức năng. API từ chối tài khoản thiếu quyền dù gọi trực tiếp. |
| NFR-04 | Kiểm soát đồng thời ở cơ sở dữ liệu và ghi nhật ký kiểm toán cho thay đổi nhạy cảm. | Kiểm thử đồng thời xác nhận các bất biến của FR-03 và FR-07. Sửa giá hoặc duyệt, chi hoàn tiền tạo bản ghi có người thực hiện, thời điểm và đối tượng thay đổi. |

Căn cứ các ràng buộc trong [Bản mục tiêu, mục 3.2][objectives], [Thiết kế RBAC][rbac] và [Thiết kế bảo mật][security].

### 3.3. Kiểm thử và triển khai thực nghiệm

| Mã | Yêu cầu | Tiêu chí nghiệm thu |
| --- | --- | --- |
| QA-01 | Có kiểm thử đơn vị, tích hợp và cách ly liên chi nhánh chạy tự động qua GitHub Actions. | Lần chạy CI cho phiên bản nghiệm thu có kết quả từng cổng. Kịch bản lõi bao gồm giá, đặt đồng thời, dọn phòng, quyền liên chi nhánh và hoàn tiền. |
| OPS-01 | Đóng gói bằng Docker và chạy trên VPS thử nghiệm công khai, có log cấu trúc và giám sát dịch vụ. | Môi trường demo có thể truy cập và có kết quả kiểm tra sẵn sàng. Minh chứng giám sát cho thấy trạng thái dịch vụ và cho phép tra một yêu cầu thử từ log. |

Căn cứ [Bản mục tiêu, mục 3.3][objectives] và [Thiết kế triển khai][deployment].

## 4. Chỉ số nghiệm thu

| Mã | Hạng mục | Mục tiêu | Cách đo |
| --- | --- | --- | --- |
| KPI-01 | Thao tác giữ phòng online | ≤ 3 phút | Từ lúc bắt đầu tìm phòng trống đến khi tạo giữ chỗ thành công. |
| KPI-02 | Nhận và trả phòng tại quầy | ≤ 2 phút | Đo thao tác check-in và check-out từ lúc mở đơn đến khi hệ thống ghi nhận trạng thái tương ứng. Mốc đo cụ thể chờ thống nhất theo mục 6. |
| KPI-03 | Chống đặt trùng và chi hoàn trùng | 0 trường hợp trùng trong kịch bản đồng thời | Gửi hai yêu cầu cạnh tranh và kiểm tra kết quả giao dịch trong PostgreSQL. |
| KPI-04 | Phân vị P95 thời gian phản hồi API | ≤ 300 ms | Chạy k6 theo kịch bản và tập API đã chốt, lưu báo cáo thông số tải và P95. |
| KPI-05 | Cổng kiểm tra tự động | Vượt qua 100% cổng CI/CD | Đối chiếu kết quả CI ở phiên bản nghiệm thu, gồm bộ kiểm thử backend, frontend và cách ly dữ liệu. |

Các ngưỡng trên là mục tiêu ghi trong hồ sơ của nhóm. [Bản mục tiêu, mục 4][objectives] · [Cam kết KPI trong SRS-08][kpi]

## 5. Giới hạn phạm vi

- Đồng bộ tồn phòng hai chiều với Booking.com, Agoda, Traveloka và các sàn OTA bên ngoài nằm ngoài phạm vi.
- Trên thiết bị di động, phạm vi bàn giao là web responsive. Ứng dụng iOS/Android gốc và chế độ ngoại tuyến nằm ngoài phạm vi.
- Với khóa thông minh, phạm vi là quản lý vòng đời mã PIN trong phần mềm. Tích hợp khóa vật lý nằm ngoài phạm vi.
- Bản mục tiêu giới hạn VietQR ở đối soát tại quầy và xếp webhook ngân hàng tự động ngoài phạm vi. Kế hoạch tuần 8 có mô tả luồng SePay cần được xác nhận khi chốt phạm vi nghiệm thu.

Phạm vi theo [Bản mục tiêu, mục 5][objectives] và tiến độ theo [Kế hoạch tuần 8][week8].

## 6. Nội dung cần xác nhận

| Mã | Nội dung cần xác nhận | Lý do |
| --- | --- | --- |
| Q-01 | Các mục trên cổng, yêu cầu và phản hồi của giảng viên, sản phẩm phải nộp, định dạng, hạn nộp và rubric nếu có. | Cần nội dung cổng hoặc bản xuất để kiểm tra độ bao phủ của file này. |
| Q-02 | Luồng thanh toán dùng để nghiệm thu chính thức và phạm vi VNPay, VietQR tại quầy, SePay tự động cho khách đặt trực tuyến. | Bản mục tiêu mô tả VNPay và VietQR tại quầy. Kế hoạch tuần 8 ghi B2C chỉ dùng VietQR với webhook SePay và đặt việc nghiệm thu staging vào kế hoạch. |
| Q-03 | Bộ dữ liệu, điểm bắt đầu và kết thúc ở KPI thao tác, tập API, số người dùng đồng thời và môi trường đo P95. | Bản mục tiêu đo đặt phòng đến lúc giữ chỗ, trong khi SRS-08 dùng mốc đặt phòng đã xác nhận. Ngưỡng P95 trong bản mục tiêu cần gắn với một kịch bản tải xác định. |

Các nguồn dùng để đối chiếu gồm [Cổng đề tài][portal], [Bản mục tiêu][objectives], [SRS-08][kpi] và [Kế hoạch tuần 8][week8].

## 7. Ma trận truy vết và minh chứng

| Yêu cầu | Đặc tả tham chiếu | Minh chứng hiện có trong repo hoặc cần thu thập |
| --- | --- | --- |
| FR-01–02 | SRS-03 Epic 3, SRS-05 `BR-PRICE01` và `BR-PRICE02` | [Controller hạng phòng][room-controller], [kiểm thử tính giá][pricing-test]. |
| FR-03–04 | SRS-03 Epic 4–5, SRS-05 `BR-TURN01` và `BR-HK01` | [Kiểm thử đồng thời PostgreSQL][booking-test], [kiểm thử dọn phòng và hóa đơn][housekeeping-test]. |
| FR-05–07 | SRS-03 Epic 6, SRS-05 `POL-C01`–`POL-C03` và `POL-P01`–`POL-P03` | [Kiểm thử VNPay][vnpay-test], [SePay][sepay-test], [hóa đơn][invoice-test] và [hoàn tiền][refund-test]. Luồng bàn giao chờ Q-02. |
| FR-08 | SRS-03 Epic 8, SRS-05 `BR-AI01` | [Handler AI tìm phòng][ai-handler], [kiểm thử gợi ý giá][ai-test]. Cần minh chứng đối chiếu kết quả tiếng Việt với dữ liệu thật. |
| NFR-01–04 | SRS-07, thiết kế RBAC và bảo mật | [SignalR Hub][hub], [interceptor phân vùng][interceptor], [kiểm tra quyền][authorization], [kiểm thử cách ly chi nhánh][isolation-test] và [kiểm thử audit][audit-test]. |
| QA-01, OPS-01, KPI-01–05 | SRS-07, SRS-08, thiết kế triển khai | [Cấu hình CI][ci], [Docker Compose staging][compose], [kịch bản k6 SignalR][load-signalr], [kịch bản k6 VNPay][load-vnpay]. Cần lưu thời gian thao tác, lần chạy CI, kết quả tải và log môi trường demo. |

**Điều kiện chốt yêu cầu** — Các mục Q-01–03 có quyết định và người xác nhận. Nhóm thống nhất mỗi luồng bàn giao, người kiểm tra và dữ liệu kiểm tra.

**Điều kiện nghiệm thu** — Có kết quả đối chiếu từng yêu cầu với tiêu chí tương ứng, báo cáo KPI và bằng chứng CI, cách ly dữ liệu và demo trên bản bàn giao.

[portal]: https://projects-fit.hcmute.edu.vn/?view=student-mytopic&topic=578
[objectives]: MUC-TIEU-DE-TAI-578-HCMUTE.md
[srs]: ../srs/
[actors]: ../srs/02-actors-personas.md
[stories]: ../srs/03-user-stories.md
[rules]: ../srs/05-business-rules.md
[kpi]: ../srs/08-kpi-commitment.md
[rbac]: ../sdd/05-rbac-design.md
[security]: ../sdd/09-security-design.md
[deployment]: ../sdd/08-deployment-diagram.md
[week8]: ../team/KE-HOACH-CHI-TIET-TUAN-8.md
[room-controller]: ../../backend/src/HotelSaas.WebApi/Controllers/RoomTypesController.cs
[pricing-test]: ../../backend/tests/HotelSaas.Application.Tests/Pricing/QuoteEngineCalculationTests.cs
[booking-test]: ../../backend/tests/HotelSaas.Application.Tests/Reservations/P3_RealDatabaseBookingAndConcurrencyTests.cs
[housekeeping-test]: ../../backend/tests/HotelSaas.Application.Tests/Housekeeping/HousekeepingAndCheckoutInvoiceTests.cs
[vnpay-test]: ../../backend/tests/HotelSaas.Application.Tests/Payments/VnpayIntegrationTests.cs
[sepay-test]: ../../backend/tests/HotelSaas.Application.Tests/Payments/SepayWebhookTests.cs
[invoice-test]: ../../backend/tests/HotelSaas.Application.Tests/Print/GetPrintableInvoiceTests.cs
[refund-test]: ../../backend/tests/HotelSaas.Application.Tests/Payments/RefundApprovalManagementTests.cs
[ai-handler]: ../../backend/src/HotelSaas.Application/Ai/Queries/ProcessAiConcierge/ProcessAiConciergeQueryHandler.cs
[ai-test]: ../../backend/tests/HotelSaas.Application.Tests/Pricing/DynamicPricingTests.cs
[hub]: ../../backend/src/HotelSaas.Infrastructure/Hubs/NotificationHub.cs
[interceptor]: ../../backend/src/HotelSaas.Infrastructure/Persistence/Interceptors/TenantPropertySaveChangesInterceptor.cs
[authorization]: ../../backend/src/HotelSaas.WebApi/Authorization/PermissionAuthorizationHandler.cs
[isolation-test]: ../../backend/tests/HotelSaas.WebApi.Tests/Security/CrossBranchSecurityE2ETests.cs
[audit-test]: ../../backend/tests/HotelSaas.Application.Tests/Audit/T03A_AuditLoggingTests.cs
[ci]: ../../.github/workflows/ci.yml
[compose]: ../../deploy/docker-compose.staging.yml
[load-signalr]: ../../scripts/load-tests/signalr-hub.k6.js
[load-vnpay]: ../../scripts/load-tests/vnpay-checkout-ipn.k6.js
