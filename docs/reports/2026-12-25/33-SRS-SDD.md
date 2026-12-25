**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO ĐẶC TẢ YÊU CẦU VÀ THIẾT KẾ HỆ THỐNG (SRS/SDD)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 22:33 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)\
**Mốc đối chiếu tài liệu thiết kế:** [`ccedbb9`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

Báo cáo đầy đủ: [33-SRS-SDD.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33-SRS-SDD.md).

## 1. Tổng quan

LuxeStay Cloud là nền tảng quản lý khách sạn đa chi nhánh theo mô hình SaaS, phục vụ các cơ sở lưu trú vừa và nhỏ. Hệ thống tích hợp quản lý doanh nghiệp, chi nhánh, phòng, bảng giá, đặt phòng, lễ tân, buồng phòng, thu ngân, thanh toán, hoàn tiền và báo cáo doanh thu.

| Nội dung | Số lượng |
| --- | ---: |
| Tài liệu SRS | 8 |
| Tài liệu SDD | 10 |
| Nhóm nghiệp vụ | 15 |
| Use Case | 73 |
| Sơ đồ thiết kế | 198 |
| Test Case nghiệp vụ | 73 |
| Tiêu chí kiểm tra | 175 |

Bộ tài liệu thiết kế được đối chiếu tại mốc `ccedbb9`. Các thay đổi phát sinh sau mốc này được tổng hợp tại Mục 6.

## 2. Đặc tả yêu cầu phần mềm (SRS)

### 2.1. Yêu cầu chức năng

- Quản lý doanh nghiệp, chi nhánh, nhân sự, gói SaaS, xác thực và phân quyền.
- Quản lý hạng phòng, phòng, giá, chính sách lưu trú, ưu đãi; tìm kiếm, báo giá, giữ phòng, thanh toán và tra cứu đơn B2C.
- Lễ tân: đặt phòng tại quầy, nhận/trả phòng, hồ sơ khách hàng. Buồng phòng: điều phối nhiệm vụ, cập nhật trạng thái qua SignalR.
- Thu ngân: ca thu ngân, đối soát, hoàn tiền D23; hóa đơn PDF, QR tra cứu, email.
- Báo cáo doanh thu, công suất, đặt phòng; AI tư vấn lưu trú, gợi ý giá, phân tích kinh doanh; giám sát và truy vết lỗi.

### 2.2. Tác nhân sử dụng hệ thống

Bảy nhóm tác nhân gồm khách hàng, lễ tân, thu ngân, nhân viên buồng phòng, quản lý chi nhánh, chủ doanh nghiệp và quản trị viên nền tảng. Quyền truy cập được phân theo vai trò, doanh nghiệp và chi nhánh. Dịch vụ tích hợp: Firebase Authentication, Google OAuth, SePay, Gemini API và gửi email.

### 2.3. Yêu cầu phi chức năng

- Bảo mật, cách ly dữ liệu doanh nghiệp/chi nhánh; giao dịch và khóa PostgreSQL để hạn chế đặt phòng trùng, giao dịch lặp.
- Đánh giá hiệu năng và khả năng chịu tải bằng k6; hỗ trợ mở rộng đa doanh nghiệp, bảo trì theo Clean Architecture.
- Giao diện VI/EN, đa thiết bị; Docker, CI/CD và giám sát hỗ trợ độ sẵn sàng.

Căn cứ [Bản cam kết sản phẩm và bộ 19 chỉ số đánh giá](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md). Đo hiệu năng API riêng với thời gian thao tác người dùng.

### 2.4. Danh mục tài liệu SRS

| STT | Tài liệu | Nội dung |
| :-: | :- | :- |
| 1 | [01-market-research.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/01-market-research.md) | Khảo sát thị trường và phân tích các hệ thống liên quan. |
| 2 | [02-actors-personas.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/02-actors-personas.md) | Phân tích tác nhân và đối tượng sử dụng. |
| 3 | [03-user-stories.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/03-user-stories.md) | User Story và tiêu chí nghiệm thu. |
| 4 | [04-business-processes.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/04-business-processes.md) | Đặc tả quy trình nghiệp vụ. |
| 5 | [05-business-rules.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/05-business-rules.md) | Các quy tắc và ràng buộc nghiệp vụ. |
| 6 | [06-data-dictionary.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/06-data-dictionary.md) | Từ điển dữ liệu. |
| 7 | [07-non-functional-requirements.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/07-non-functional-requirements.md) | Đặc tả yêu cầu phi chức năng. |
| 8 | [08-kpi-commitment.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/08-kpi-commitment.md) | Các chỉ số đánh giá sản phẩm. |

## 3. Thiết kế hệ thống (SDD)

### 3.1. Kiến trúc tổng thể

Hệ thống sử dụng Modular Monolith kết hợp Clean Architecture, với Backend gồm bốn tầng:

| Tầng | Vai trò |
| :- | :- |
| Domain | Chứa các thực thể, trạng thái và quy tắc nghiệp vụ của hệ thống. |
| Application | Xử lý các nghiệp vụ thông qua Command, Query và Handler theo mô hình CQRS kết hợp MediatR. |
| Infrastructure | Triển khai truy cập cơ sở dữ liệu bằng EF Core và tích hợp các dịch vụ bên ngoài. |
| WebApi | Cung cấp REST API, xử lý xác thực, phân quyền và tiếp nhận yêu cầu từ Frontend. |

Luồng xử lý: người dùng → Angular → REST API → Application → Domain và các dịch vụ Infrastructure → PostgreSQL hoặc dịch vụ ngoài. Application khai báo các giao diện, Infrastructure triển khai theo nguyên tắc Dependency Inversion.

### 3.2. Công nghệ sử dụng

- Frontend: Angular 22, TypeScript, PrimeNG, Chart.js.
- Backend: ASP.NET Core (.NET 10), CQRS, MediatR, PostgreSQL 17, EF Core.
- Xác thực và phân quyền: JWT, Firebase Phone OTP, Google OAuth, RBAC; giao tiếp thời gian thực: SignalR.
- Thanh toán: VietQR/SePay; hóa đơn: QuestPDF, QRCoder; AI: Gemini API. VNPay Sandbox chỉ phục vụ kiểm thử kỹ thuật.
- Kiểm thử: xUnit, Vitest, Playwright, k6. Triển khai: Docker, Docker Compose, GitHub Actions, VPS. Giám sát: Prometheus, Loki, Promtail, Grafana.

### 3.3. Cơ sở dữ liệu và phân quyền

Các nhóm dữ liệu gồm doanh nghiệp, chi nhánh, gói dịch vụ, tài khoản, quyền truy cập, hạng phòng, phòng, bảng giá, đơn đặt phòng, hồ sơ khách hàng, thanh toán, hoàn tiền, hóa đơn, ca thu ngân, nhiệm vụ buồng phòng và SmartLock mô phỏng. Hệ thống sử dụng TenantId và PropertyId để kiểm soát phạm vi dữ liệu kết hợp RBAC.

### 3.4. Danh mục tài liệu SDD

| STT | Tài liệu | Nội dung |
| :-: | :- | :- |
| 1 | [01-erd.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/01-erd.md) | Thiết kế cơ sở dữ liệu và sơ đồ ERD. |
| 2 | [02-architecture-overview.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/02-architecture-overview.md) | Thiết kế kiến trúc tổng thể. |
| 3 | [03-c4-diagrams.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/03-c4-diagrams.md) | Sơ đồ kiến trúc C4. |
| 4 | [04-sequence-diagrams.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/04-sequence-diagrams.md) | Sơ đồ tuần tự các nghiệp vụ. |
| 5 | [05-rbac-design.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/05-rbac-design.md) | Thiết kế phân quyền và cách ly dữ liệu. |
| 6 | [06-api-design.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/06-api-design.md) | Thiết kế API. |
| 7 | [07-ui-ux-design.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/07-ui-ux-design.md) | Thiết kế giao diện và trải nghiệm sử dụng. |
| 8 | [08-deployment-diagram.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/08-deployment-diagram.md) | Thiết kế triển khai hệ thống. |
| 9 | [09-security-design.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/09-security-design.md) | Thiết kế bảo mật. |
| 10 | [10-payment-subscription.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/10-payment-subscription.md) | Thiết kế thanh toán và gói dịch vụ SaaS. |

## 4. Use Case và sơ đồ hệ thống

### 4.1. Phân nhóm Use Case

73 Use Case thuộc 15 nhóm: đối tác và thuê bao (7); tài khoản và xác thực (6); chi nhánh và phân quyền (6); phòng và giá thuê (7); đặt phòng tại quầy (5); buồng phòng (5); hồ sơ khách và quyền vào phòng (5); tìm kiếm và tư vấn lưu trú (4); báo giá và giữ phòng (4); tra cứu và thay đổi đơn trực tuyến (6); thanh toán trực tuyến (3); thu tiền và đối chiếu ca (5); hoàn tiền (3); hóa đơn (4); báo cáo kinh doanh (3).

### 4.2. Thống kê sơ đồ

| Loại sơ đồ | Số lượng |
| :- | -: |
| Sơ đồ kiến trúc và triển khai | 6 |
| Sơ đồ Use Case | 16 |
| Sơ đồ lớp (Class Diagram) | 6 |
| Sơ đồ dữ liệu (ERD) | 19 |
| Sơ đồ trạng thái (State Diagram) | 5 |
| Sơ đồ hoạt động (Activity Diagram) | 73 |
| Sơ đồ tuần tự (Sequence Diagram) | 73 |
| **Tổng cộng** | **198** |

Bộ sơ đồ lưu dưới dạng PlantUML tại Phụ lục 33B, liên kết trong Mục 5.

### 4.3. Minh họa UC-44 – Giữ phòng trực tuyến

Khách chưa có số điện thoại được xác thực phải xác thực qua Firebase OTP. Khách đã đăng nhập và có số điện thoại xác thực hợp lệ có thể sử dụng thông tin tài khoản.

- Frontend gửi yêu cầu giữ phòng; Backend kiểm tra xác thực, sức chứa, tình trạng phòng và tính lại giá.
- Sử dụng giao dịch và cơ chế khóa PostgreSQL để kiểm tra xung đột trước khi lưu đơn; Idempotency-Key hạn chế việc tạo đơn lặp.
- Nếu điều kiện không hợp lệ, yêu cầu bị từ chối; nếu hợp lệ, hệ thống tạo đơn PendingPayment với thời hạn giữ phòng 15 phút, mã đơn và LookupToken.
- Đơn chuyển Confirmed khi đáp ứng điều kiện xác nhận theo quy tắc nghiệp vụ.
- Kiểm tra hai yêu cầu độc lập đồng thời đối với phòng cuối cùng và kiểm tra gửi lặp cùng Idempotency-Key là hai trường hợp riêng.

Minh chứng: [AD-44 – Sơ đồ hoạt động](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33B-So-do.md#ad-44), [SD-44 – Sơ đồ tuần tự](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33B-So-do.md#sd-44), [TC-44 – Test Case](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35A-Ca-nghiep-vu.md#tc-44). Mã nguồn được liên kết trong ma trận truy vết.

## 5. Ma trận truy vết yêu cầu và kiểm thử

Ma trận truy vết liên kết User Story, Use Case, mã nguồn, sơ đồ hoạt động, sơ đồ tuần tự và Test Case tương ứng.

| Thành phần | Số lượng |
| --- | ---: |
| Use Case | 73 |
| Activity Diagram | 73 |
| Sequence Diagram | 73 |
| Test Case | 73 |
| Tiêu chí kiểm tra | 175 |

Các Test Case ở trạng thái thiết kế, không đồng nghĩa với toàn bộ ca đã được thực thi hoặc đạt. Kết quả kiểm thử được trình bày riêng.

- [33A – Ma trận truy vết yêu cầu](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33A-Truy-vet.md).
- [33B – Bộ sơ đồ thiết kế](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33B-So-do.md).
- [35A – Bộ Test Case nghiệp vụ](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35A-Ca-nghiep-vu.md).
- [35 – Báo cáo kiểm thử](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35-Kiem-thu.md).

## 6. Cập nhật sau mốc thiết kế

Danh mục 73 Use Case và 198 sơ đồ mô tả bản thiết kế tại mốc ccedbb9. Các thay đổi sau đó được đối chiếu riêng với mã nguồn và bản triển khai.

[CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) triển khai commit [644f454e](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18) lúc 22:55 ngày 24/12. [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn thành cập nhật VPS từ nhánh main tại [f5653e52](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3) lúc 02:33 ngày 25/12. Bốn ca Playwright công khai đạt; tệp JavaScript triển khai được đối chiếu SHA-256 với bản dựng cục bộ theo báo cáo nhóm.

### 6.1. Tìm kiếm và đặt phòng

- UC-40: cơ sở đầu tiên được giữ đúng vị trí trong bộ ảnh; tên cơ sở mở đúng chi tiết; có ảnh dự phòng cùng cơ sở, ẩn điều hướng ảnh khi chỉ có một ảnh.
- Minh chứng: [kiểm thử giao diện](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) và [phiếu quan sát](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/37A-Phieu-thu.md).

| Commit | Nội dung cập nhật |
| --- | --- |
| [2da218d](https://github.com/GinNgo/hotel-saas-v2/commit/2da218d67a10d17537abf6cf5b62b19b8d3043a5) | Giao diện B2C, xác thực, lưu và so sánh tối đa ba cơ sở, giao diện vận hành. |
| [9dc57ab](https://github.com/GinNgo/hotel-saas-v2/commit/9dc57ab927f411676327dc1dba55ceaad1aa8657) | Kiểm tra thời hạn ưu đãi, tính lại giá khi thay đổi thời gian lưu trú. |
| [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Hiển thị riêng ưu đãi, điểm quy đổi và giảm giá trên hóa đơn. |
| [945bf58](https://github.com/GinNgo/hotel-saas-v2/commit/945bf58) | Tư vấn đặt phòng bằng AI và phân tích báo cáo kinh doanh. |

### 6.2. Trợ lý AI

Bổ sung tư vấn giá thuê theo giờ, theo đêm, kiểm tra điều kiện trước khi đề xuất giữ phòng và hỗ trợ phân tích doanh thu, công suất, ADR, RevPAR. Kết quả 6/6 tiêu chí chức năng ngày 24/12 thuộc phạm vi kiểm thử cục bộ, không đại diện cho chất lượng phản hồi trên toàn hệ thống. Xem [biên bản đánh giá trợ lý AI](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/AI-ASSIST-READINESS-2026-12-24.md).

### 6.3. Thuê bao, thanh toán và giải phóng phòng

[PR #97](https://github.com/GinNgo/hotel-saas-v2/pull/97) hợp nhất tại [d81fb015](https://github.com/GinNgo/hotel-saas-v2/tree/d81fb015613af1904825480c0e302bcf71d41989); [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98) tích hợp vào main. Quy tắc tính giá thuê bao:

- 1 tháng: đơn giá tháng; 3 và 6 tháng: tỷ lệ giảm mặc định 5% và 10%.
- 12 tháng: ưu tiên giá năm đã cấu hình, nếu không dương dùng giá 10 tháng.
- 24 và 36 tháng: tỷ lệ giảm mặc định 25% và 30%; cấu hình thực tế có thể khác.
- Làm tròn số tiền đến đơn vị đồng; không cộng thời hạn hai lần khi xác nhận lại cùng giao dịch. Gia hạn hợp lệ tính từ cuối kỳ đang dùng.
- Dịch vụ quét đơn giữ phòng hết hạn có chu kỳ mặc định 15 giây, không bảo đảm mọi giao diện đồng bộ trong đúng 15 giây.

Minh chứng: [SubscriptionPricing.cs](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Application/Subscriptions/Common/SubscriptionPricing.cs#L11), PR #97 và PR #98. Mã nguồn đối chiếu chi tiết được dẫn trong bản báo cáo đầy đủ.

### 6.4. Đối chiếu yêu cầu phi chức năng và quy tắc

- Giờ nhận/trả phòng: tài liệu tại mốc thiết kế ghi 12:00–12:00; mã nguồn tạo chi nhánh và đăng ký đối tác đặt mặc định 14:00–12:00. Giờ thực tế theo cấu hình chi nhánh; thời gian đệm dọn phòng tối thiểu 30 phút. Xem [CreateProperty](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.Application/Properties/Commands/CreateProperty/CreatePropertyCommand.cs#L108-L109) và [RegisterPartner](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.Application/Auth/Commands/RegisterPartner/RegisterPartnerCommandHandler.cs#L196-L197).
- Hiệu năng: p99 API danh mục tỉnh ngày 12/12 đạt 213,66 ms, ngày 17/12 đạt 446,82 ms, vượt ngưỡng 400 ms. Ở tải 50 VUs ngày 12/12, p95 tìm kiếm phòng 106,47 ms nhưng 3.856/4.576 yêu cầu (84,26%) trả HTTP 429. Chưa đủ cơ sở kết luận đáp ứng toàn bộ tải. Xem [k6 ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) và [k6 ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).
- WCAG 2.1 AA: đã kiểm tra tự động và xử lý lỗi trong phạm vi màn hình được kiểm thử, không đồng nghĩa toàn hệ thống được chứng nhận tuân thủ.

## 7. Kết quả và tài liệu bàn giao

Bộ tài liệu liên kết yêu cầu, thiết kế, mã nguồn và kiểm thử.

- [Mục tiêu đề tài](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/MUC-TIEU-DE-TAI-578-HCMUTE.md).
- [Báo cáo CI/CD](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36-CI-CD.md).
- [Minh chứng kiểm thử trình duyệt](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35B-Playwright.md).
