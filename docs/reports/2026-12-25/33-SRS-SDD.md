**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO ĐẶC TẢ YÊU CẦU VÀ THIẾT KẾ HỆ THỐNG (SRS/SDD)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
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

---

**Bản đối chiếu ngày 25/12/2026**

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium. Xem [nhật ký triển khai](36-CI-CD.md) và [kết quả trình duyệt](35B-Playwright.md).

## 1. Tổng quan

LuxeStay Cloud là hệ thống quản lý khách sạn đa chi nhánh theo mô hình SaaS, hướng đến các cơ sở lưu trú vừa và nhỏ như khách sạn mini, nhà nghỉ và homestay.

Hệ thống hỗ trợ quản lý doanh nghiệp, chi nhánh, phòng, bảng giá, đặt phòng trực tuyến, nghiệp vụ lễ tân, buồng phòng, thu ngân, thanh toán, hoàn tiền và báo cáo doanh thu trên cùng một nền tảng.

Trong quá trình thực hiện đề tài, nhóm đã xây dựng bộ tài liệu đặc tả yêu cầu phần mềm (SRS) và tài liệu thiết kế hệ thống (SDD) làm cơ sở triển khai mã nguồn, kiểm thử và đối chiếu kết quả thực hiện với các yêu cầu ban đầu.

| Nội dung | Số lượng |
| :- | -: |
| Tài liệu đặc tả yêu cầu SRS | 8 |
| Tài liệu thiết kế hệ thống SDD | 10 |
| Nhóm nghiệp vụ | 15 |
| Use Case | 73 |
| Sơ đồ thiết kế | 198 |
| Test Case nghiệp vụ | 73 |
| Tiêu chí cần kiểm tra | 175 |

Các tài liệu được liên kết với mã nguồn và Test Case tương ứng để thuận tiện cho việc kiểm tra, bảo trì và cập nhật hệ thống.

## 2. Đặc tả yêu cầu phần mềm (SRS)

### 2.1. Yêu cầu chức năng

Các chức năng chính của hệ thống được xác định dựa trên nhu cầu quản lý và vận hành của cơ sở lưu trú.

| Nhóm chức năng | Nội dung |
| :- | :- |
| Quản lý doanh nghiệp và chi nhánh | Đăng ký doanh nghiệp, quản lý thông tin chi nhánh, cấu hình và quản lý gói dịch vụ SaaS. |
| Xác thực và phân quyền | Đăng nhập, đăng ký, xác thực số điện thoại qua Firebase OTP, Google OAuth và phân quyền theo doanh nghiệp, chi nhánh. |
| Quản lý phòng và bảng giá | Quản lý hạng phòng, phòng, giá thuê, chính sách lưu trú, ưu đãi và tình trạng phòng. |
| Đặt phòng trực tuyến (B2C) | Tìm kiếm cơ sở lưu trú, xem thông tin phòng, tính giá, giữ phòng, thanh toán và tra cứu đơn đặt phòng. |
| Nghiệp vụ lễ tân | Tạo đặt phòng tại quầy, nhận phòng (Check-in), trả phòng (Check-out) và quản lý hồ sơ khách hàng. |
| Điều phối buồng phòng | Tạo nhiệm vụ dọn phòng, tiếp nhận công việc, cập nhật trạng thái và đồng bộ thông tin qua SignalR. |
| Thu ngân và thanh toán | Ghi nhận giao dịch, quản lý ca thu ngân, đối soát thanh toán và xử lý hoàn tiền theo quy tắc D23. |
| Hóa đơn | Xuất hóa đơn PDF, tạo mã QR tra cứu và hỗ trợ gửi hóa đơn qua email. |
| Báo cáo và thống kê | Tổng hợp doanh thu, công suất phòng, tình hình đặt phòng và hỗ trợ quản lý hoạt động kinh doanh. |
| Tích hợp AI | Hỗ trợ tìm kiếm, tư vấn lưu trú, gợi ý giá và hỗ trợ phân tích dữ liệu kinh doanh. |
| Giám sát hệ thống | Theo dõi tình trạng dịch vụ, nhật ký hoạt động, lỗi phát sinh và hỗ trợ truy vết sự cố. |

### 2.2. Tác nhân sử dụng hệ thống

| Tác nhân | Chức năng chính |
| :- | :- |
| Khách hàng | Tìm kiếm, đặt phòng, thanh toán và tra cứu thông tin đặt phòng. |
| Lễ tân | Quản lý đặt phòng, nhận phòng, trả phòng và hồ sơ khách hàng. |
| Thu ngân | Ghi nhận thanh toán, quản lý ca thu ngân và xử lý giao dịch theo quyền được cấp. |
| Nhân viên buồng phòng | Tiếp nhận nhiệm vụ, thực hiện dọn phòng và cập nhật trạng thái phòng. |
| Quản lý chi nhánh | Quản lý phòng, bảng giá, nhân viên và hoạt động kinh doanh tại chi nhánh. |
| Chủ doanh nghiệp | Quản lý nhiều chi nhánh, phân quyền nhân sự và theo dõi báo cáo tổng hợp. |
| Quản trị viên nền tảng | Quản lý doanh nghiệp, gói dịch vụ SaaS và giám sát hoạt động của hệ thống. |

Ngoài các tác nhân trực tiếp sử dụng hệ thống, nhóm còn tích hợp các dịch vụ bên ngoài như Firebase Authentication, Google, SePay, Gemini API và các dịch vụ hỗ trợ gửi email.

### 2.3. Yêu cầu phi chức năng

| Yêu cầu | Nội dung thiết kế |
| :- | :- |
| Bảo mật | Xác thực người dùng, kiểm soát quyền truy cập, cách ly dữ liệu theo doanh nghiệp và chi nhánh. |
| Hiệu năng | Đánh giá thời gian phản hồi API và khả năng chịu tải bằng k6 trên môi trường thử nghiệm. |
| Tính nhất quán dữ liệu | Sử dụng giao dịch và cơ chế khóa của PostgreSQL để hạn chế đặt trùng phòng và xử lý giao dịch trùng lặp. |
| Khả năng mở rộng | Hỗ trợ nhiều doanh nghiệp và nhiều chi nhánh trên cùng một hệ thống SaaS. |
| Khả năng bảo trì | Tổ chức mã nguồn theo Clean Architecture, tách biệt nghiệp vụ và các thành phần hạ tầng. |
| Khả năng sử dụng | Hỗ trợ giao diện tiếng Việt, tiếng Anh và hiển thị trên nhiều kích thước màn hình. |
| Độ sẵn sàng | Triển khai bằng Docker, tự động hóa CI/CD và giám sát tình trạng hoạt động của hệ thống. |

Các yêu cầu phi chức năng được đối chiếu với [Bản cam kết sản phẩm và bộ 19 Metric đánh giá](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md).

Các chỉ số về thời gian thao tác của người dùng và thời gian phản hồi API được xác định riêng để phân biệt hiệu năng kỹ thuật với trải nghiệm sử dụng hệ thống.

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

Hệ thống được phát triển theo mô hình Modular Monolith kết hợp Clean Architecture. Backend được tổ chức thành bốn tầng gồm Domain, Application, Infrastructure và WebApi.

Việc phân chia các tầng giúp tách biệt nghiệp vụ với cơ sở dữ liệu, giao diện và các dịch vụ bên ngoài, đồng thời hỗ trợ kiểm thử và bảo trì mã nguồn.

| Tầng | Vai trò |
| :- | :- |
| Domain | Chứa các thực thể, trạng thái và quy tắc nghiệp vụ của hệ thống. |
| Application | Xử lý các nghiệp vụ thông qua Command, Query và Handler theo mô hình CQRS kết hợp MediatR. |
| Infrastructure | Triển khai truy cập cơ sở dữ liệu bằng EF Core và tích hợp các dịch vụ bên ngoài. |
| WebApi | Cung cấp REST API, xử lý xác thực, phân quyền và tiếp nhận yêu cầu từ Frontend. |

Sơ đồ tổng quan hệ thống:

```mermaid
flowchart TB
    U["Khách hàng và nhân viên khách sạn"]
    FE["Frontend - Angular 22"]
    API["ASP.NET Core Web API"]
    APP["Application - CQRS / MediatR"]
    DOM["Domain - Entities / Business Rules"]
    INF["Infrastructure - EF Core / Services"]
    DB[("PostgreSQL 17")]
    AUTH["Firebase Authentication"]
    PAY["VietQR / SePay"]
    AI["Gemini API"]
    RT["SignalR NotificationHub"]

    U --> FE
    FE --> API
    API --> APP
    APP --> DOM
    APP --> INF
    INF --> DB
    INF --> AUTH
    INF --> AI
    PAY --> API
    INF --> RT
    RT --> FE
```

Sơ đồ trên mô tả luồng giao tiếp và xử lý yêu cầu khi hệ thống hoạt động. Trong mã nguồn, tầng Application khai báo các giao diện cần thiết và tầng Infrastructure triển khai các giao diện này theo nguyên tắc Dependency Inversion.

Chi tiết kiến trúc được trình bày tại [02-architecture-overview.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/02-architecture-overview.md) và [03-c4-diagrams.md](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/03-c4-diagrams.md).

### 3.2. Công nghệ sử dụng

| Thành phần | Công nghệ |
| :- | :- |
| Frontend | Angular 22, TypeScript, PrimeNG, Chart.js |
| Backend | ASP.NET Core Web API (.NET 10) |
| Kiến trúc | Clean Architecture, CQRS, MediatR |
| Cơ sở dữ liệu | PostgreSQL 17, Entity Framework Core |
| Xác thực | JWT, Firebase Phone OTP, Google OAuth |
| Phân quyền | RBAC, Multi-Tenant, Multi-Branch |
| Giao tiếp thời gian thực | SignalR |
| Thanh toán | VietQR, SePay Webhook và VNPay Sandbox |
| Hóa đơn | QuestPDF, QRCoder |
| Trí tuệ nhân tạo | Gemini API |
| Kiểm thử | xUnit, Vitest, Playwright, k6 |
| Triển khai | Docker, Docker Compose, GitHub Actions, VPS |
| Giám sát | Prometheus, Loki, Promtail, Grafana |

VNPay Sandbox được sử dụng trong phạm vi kiểm thử tích hợp kỹ thuật, không thay thế phương thức thanh toán VietQR/SePay của cổng đặt phòng trực tuyến.

### 3.3. Thiết kế cơ sở dữ liệu

Hệ thống sử dụng PostgreSQL và Entity Framework Core để quản lý dữ liệu nghiệp vụ.

Các nhóm dữ liệu chính bao gồm:

- Doanh nghiệp, chi nhánh và gói dịch vụ.

- Tài khoản, vai trò và quyền truy cập.

- Hạng phòng, phòng và bảng giá.

- Đơn đặt phòng và hồ sơ khách hàng.

- Thanh toán, hoàn tiền và hóa đơn.

- Ca thu ngân và nhiệm vụ buồng phòng.

- Thiết bị khóa phòng mô phỏng và nhật ký hoạt động.

Dữ liệu nội bộ được xác định phạm vi thông qua `TenantId` và `PropertyId`. Hệ thống kiểm tra phạm vi truy cập và quyền của người dùng trước khi thực hiện các thao tác trên dữ liệu thuộc doanh nghiệp hoặc chi nhánh.

Chi tiết được trình bày tại:

- [Sơ đồ quan hệ thực thể ERD](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/01-erd.md).

- [Từ điển dữ liệu](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/06-data-dictionary.md).

- [Thiết kế phân quyền RBAC](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/05-rbac-design.md).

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

## 4. Thiết kế Use Case và sơ đồ hệ thống

### 4.1. Phân nhóm Use Case

Nhóm xây dựng 73 Use Case thuộc 15 nhóm nghiệp vụ của hệ thống.

| STT | Nhóm nghiệp vụ | Số Use Case |
| :-: | :- | -: |
| 1 | Đối tác và thuê bao | 7 |
| 2 | Tài khoản và xác thực | 6 |
| 3 | Chi nhánh và phân quyền | 6 |
| 4 | Phòng và giá thuê | 7 |
| 5 | Đặt phòng và tiếp khách tại quầy | 5 |
| 6 | Điều phối buồng phòng | 5 |
| 7 | Hồ sơ khách và quyền vào phòng | 5 |
| 8 | Tìm kiếm và tư vấn lưu trú | 4 |
| 9 | Báo giá và giữ phòng | 4 |
| 10 | Tra cứu và thay đổi đơn trực tuyến | 6 |
| 11 | Thanh toán trực tuyến | 3 |
| 12 | Thu tiền và đối chiếu ca | 5 |
| 13 | Xử lý hoàn tiền | 3 |
| 14 | Phát hành và tra cứu hóa đơn | 4 |
| 15 | Báo cáo hiệu quả kinh doanh | 3 |
| | **Tổng cộng** | **73** |

Danh mục Use Case và các liên kết đến mã nguồn được trình bày tại [33A-Truy-vet.md](33A-Truy-vet.md).

### 4.2. Thống kê sơ đồ thiết kế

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

Bộ sơ đồ được lưu dưới dạng mã PlantUML tại [33B-So-do.md](33B-So-do.md), bao gồm danh mục, mã sơ đồ và nội dung tương ứng với từng nghiệp vụ.

### 4.3. Minh họa Use Case UC-44 – Giữ phòng trực tuyến

UC-44 mô tả quy trình giữ phòng đối với khách hàng chưa đăng nhập hoặc chưa xác thực số điện thoại.

Khách hàng cần xác thực số điện thoại trước khi gửi yêu cầu giữ phòng. Backend kiểm tra kết quả xác thực, sức chứa, lịch phòng và giá thuê trước khi tạo đơn đặt phòng.

```mermaid
sequenceDiagram
    actor K as Khách hàng
    participant U as Angular
    participant F as Firebase
    participant A as Web API
    participant H as Application Handler
    participant P as PostgreSQL

    K->>U: Nhập thông tin đặt phòng và OTP
    U->>F: Xác thực số điện thoại
    F-->>U: Firebase ID Token
    U->>A: Gửi yêu cầu giữ phòng
    A->>H: CreateGuestHoldCommand
    H->>F: Kiểm tra ID Token

    alt Xác thực không hợp lệ hoặc sai số điện thoại
        H-->>A: Từ chối yêu cầu giữ phòng
        A-->>U: Thông báo lỗi
    else Xác thực hợp lệ
        H->>P: Kiểm tra phòng và khóa giao dịch
        P-->>H: Dữ liệu lịch phòng
        H->>H: Kiểm tra trùng lịch và tính lại giá

        alt Phòng không còn trống hoặc giá không khớp
            H->>P: Hoàn tác giao dịch
            H-->>A: Yêu cầu không hợp lệ
            A-->>U: Yêu cầu chọn lại phòng
        else Đủ điều kiện giữ phòng
            H->>P: Lưu đơn PendingPayment
            P-->>H: Lưu thành công
            H-->>A: Mã đơn, LookupToken và thời hạn giữ
            A-->>U: Thông tin giữ phòng 15 phút
            U-->>K: Hiển thị kết quả giữ phòng
        end
    end
```

Đối với khách hàng đã đăng nhập và có số điện thoại được xác thực hợp lệ, hệ thống có thể sử dụng thông tin xác thực của tài khoản mà không yêu cầu nhập lại OTP.

Backend sử dụng giao dịch và cơ chế khóa trên PostgreSQL để kiểm tra lại tình trạng phòng trước khi lưu đơn. Cơ chế `Idempotency-Key` được sử dụng để hạn chế việc tạo nhiều đơn khi yêu cầu được gửi lặp lại.

Khi giữ phòng thành công, đơn đặt phòng ở trạng thái `PendingPayment` với thời hạn giữ phòng 15 phút. Đơn chỉ chuyển sang trạng thái `Confirmed` khi đáp ứng các điều kiện xác nhận đặt phòng theo quy tắc nghiệp vụ.

Việc kiểm tra chống đặt trùng phòng được thực hiện bằng hai yêu cầu đặt phòng độc lập và đồng thời đối với phòng cuối cùng còn trống. Trường hợp gửi lại cùng `Idempotency-Key` được kiểm tra riêng để đánh giá khả năng xử lý yêu cầu lặp.

Tài liệu và mã nguồn đối chiếu:

- [AD-44 – Sơ đồ hoạt động giữ phòng](33B-So-do.md#ad-44).

- [SD-44 – Sơ đồ tuần tự giữ phòng](33B-So-do.md#sd-44).

- [TC-44 – Test Case giữ phòng](35A-Ca-nghiep-vu.md#tc-44).

- [PublicController.cs](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.WebApi/Controllers/PublicController.cs#L299).

- [CreateGuestHoldCommand.cs](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.Application/Public/Commands/CreateGuestHold/CreateGuestHoldCommand.cs).

## 5. Ma trận truy vết yêu cầu và kiểm thử

Các yêu cầu nghiệp vụ được liên kết với User Story, Use Case, sơ đồ hoạt động, sơ đồ tuần tự, mã nguồn và Test Case tương ứng.

Ma trận truy vết hỗ trợ nhóm kiểm tra việc triển khai các yêu cầu đã đặc tả, xác định phạm vi ảnh hưởng khi có thay đổi và đối chiếu kết quả kiểm thử.

| Thành phần | Nội dung đối chiếu | Số lượng |
| :- | :- | -: |
| Use Case (UC) | Yêu cầu chức năng và luồng nghiệp vụ | 73 |
| Activity Diagram (AD) | Các bước xử lý nghiệp vụ | 73 |
| Sequence Diagram (SD) | Tương tác giữa các thành phần hệ thống | 73 |
| Test Case (TC) | Điều kiện, thao tác và kết quả mong đợi | 73 |
| Tiêu chí kiểm tra | Kiểm tra kết quả và các ràng buộc nghiệp vụ | 175 |

Tài liệu Test Case được xây dựng ở trạng thái thiết kế. Kết quả thực thi các ca kiểm thử tự động và kết quả kiểm thử trên môi trường Staging được trình bày riêng trong báo cáo kiểm thử.

Tài liệu liên quan:

- [Ma trận truy vết yêu cầu – 33A-Truy-vet.md](33A-Truy-vet.md).

- [Bộ sơ đồ thiết kế – 33B-So-do.md](33B-So-do.md).

- [Bộ 73 Test Case nghiệp vụ – 35A-Ca-nghiep-vu.md](35A-Ca-nghiep-vu.md).

- [Báo cáo kiểm thử – 35-Kiem-thu.md](35-Kiem-thu.md).

## 6. Các nội dung cập nhật sau mốc thiết kế

[CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) đã triển khai [`644f454e`](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18) lên [Staging](https://luxustay.duckdns.org/) lúc 22:55:18 ngày 24/12/2026 (giờ Việt Nam). Danh mục 73 Use Case và 198 sơ đồ vẫn mô tả bản thiết kế ngày 22/12. Các liên kết ở phần này giúp đối chiếu những thay đổi sau đó.

### 6.1. Trang tìm cơ sở lưu trú

Khi hai cơ sở dùng chung ảnh minh họa, khách vẫn cần nhận ra cơ sở đầu tiên và mở đúng trang chi tiết. [Trang đặt phòng](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/booking.page.ts) giữ cơ sở đó ở đầu bộ ảnh, đặt liên kết tên cơ sở cạnh loại hình và hạng sao. Nếu không tải được ảnh, trang thử ảnh dự phòng của cùng cơ sở. Khi hết ảnh, khách vẫn có thể chọn tên để xem chi tiết.

[Kiểm thử giao diện](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) mô tả cả trường hợp chỉ có một cơ sở với một ảnh tải lên. Khi đó trang hiển thị ảnh này và ẩn nút chuyển ảnh. [Ma trận truy vết](33A-Truy-vet.md) liên kết các điều kiện này với UC-40. [Phiếu quan sát](37A-Phieu-thu.md) hướng dẫn đánh giá xem khách có nhận ra đúng cơ sở hay không.

### 6.2. Thay đổi nghiệp vụ và trợ lý AI

Sau mốc đối chiếu tài liệu thiết kế `ccedbb9`, nhóm tiếp tục hoàn thiện các chức năng và xử lý những vấn đề phát sinh trong quá trình kiểm thử.

| Commit | Nội dung cập nhật |
| :- | :- |
| [`2da218d`](https://github.com/GinNgo/hotel-saas-v2/commit/2da218d67a10d17537abf6cf5b62b19b8d3043a5) | Cập nhật giao diện đặt phòng, xác thực, lưu cơ sở lưu trú, so sánh tối đa ba cơ sở và cải thiện giao diện vận hành khách sạn. |
| [`9dc57ab`](https://github.com/GinNgo/hotel-saas-v2/commit/9dc57ab927f411676327dc1dba55ceaad1aa8657) | Kiểm tra thời hạn áp dụng ưu đãi và tính lại giá khi khách thay đổi thời gian lưu trú. |
| [`b0cad3e`](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Đồng bộ giao diện và hiển thị riêng các khoản ưu đãi, điểm quy đổi và giảm giá trên hóa đơn. |
| [`945bf58`](https://github.com/GinNgo/hotel-saas-v2/commit/945bf58) | Hoàn thiện các chức năng tư vấn đặt phòng bằng AI, hỗ trợ phân tích báo cáo kinh doanh và lựa chọn công việc ưu tiên cho người quản lý. |

Đối với chức năng AI, nhóm bổ sung khả năng tư vấn giá thuê theo giờ và theo đêm, kiểm tra điều kiện trước khi đề xuất giữ phòng, đồng thời hỗ trợ quản lý phân tích các chỉ số doanh thu, công suất phòng, ADR và RevPAR.

Kết quả kiểm tra ngày 24/12/2026 ghi nhận 6/6 tiêu chí chức năng trong phạm vi kiểm thử cục bộ đạt yêu cầu. Kết quả này chưa được sử dụng để kết luận chất lượng phản hồi của mô hình AI trên toàn bộ hệ thống.

Xem [biên bản đánh giá trợ lý AI ngày 24/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/AI-ASSIST-READINESS-2026-12-24.md).

Các thay đổi trên được ghi nhận riêng với mốc thiết kế ban đầu để thuận tiện đối chiếu phiên bản mã nguồn và phạm vi kiểm thử.

### 6.3. Thuê bao, thanh toán và giải phóng phòng trong K7

[PR #97](https://github.com/GinNgo/hotel-saas-v2/pull/97) đã hợp nhất vào `develop` lúc 02:14 ngày 25/12 tại [`d81fb015`](https://github.com/GinNgo/hotel-saas-v2/tree/d81fb015613af1904825480c0e302bcf71d41989). [CD #256](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908663) bỏ qua tác vụ VPS. Sau khi [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98) vào nhánh chính, nhóm đối chiếu mã Frontend và Backend trong bản triển khai với d81fb015. Hai cây mã trùng nhau. Bảng dưới đây mô tả quy tắc trong mã nguồn K7.

| Kỳ hạn | Căn cứ tính tiền |
| --- | --- |
| 1 tháng | Đơn giá tháng của gói. |
| 3 và 6 tháng | Đơn giá tháng nhân số tháng, trừ tỷ lệ cấu hình. Giá trị mặc định lần lượt là 5% và 10%. |
| 12 tháng | Ưu tiên giá năm đã cấu hình. Nếu giá năm không dương, hệ thống dùng giá 10 tháng. |
| 24 và 36 tháng | Áp dụng tỷ lệ riêng của từng kỳ. Mặc định lần lượt là 25% và 30%. |

[Hàm tính giá](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Application/Subscriptions/Common/SubscriptionPricing.cs#L11) làm tròn số tiền đến đơn vị đồng rồi mới tính khoản tiết kiệm. [Giá trị mặc định](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Infrastructure/Migrations/20261224174941_ConfigureSubscriptionTermDiscounts.cs#L14) có thể khác cấu hình thực tế của từng gói. Ví dụ với đơn giá giả định 100.000 đồng/tháng và mức giảm 5%, kỳ ba tháng có giá 285.000 đồng, tiết kiệm 15.000 đồng.

Khi [xác nhận thanh toán](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Application/Subscriptions/Commands/ConfirmSubscriptionPayment/ConfirmSubscriptionPaymentCommand.cs#L222) cho giao dịch đã hoàn tất, hệ thống trả lại trạng thái đã xác nhận. Quy tắc này ngăn cộng hai lần thời hạn dịch vụ khi nhận lại cùng giao dịch. Nếu đủ điều kiện gia hạn, mốc tính kỳ tiếp theo là cuối kỳ đang dùng.

[Dịch vụ quét đơn hết hạn](https://github.com/GinNgo/hotel-saas-v2/blob/d81fb015613af1904825480c0e302bcf71d41989/backend/src/HotelSaas.Infrastructure/Services/ExpiredHoldSweepBackgroundService.cs#L36) có chu kỳ mặc định 15 giây. Dịch vụ tách từng đơn vị và cơ sở khi xử lý. Chu kỳ quét không bảo đảm mọi màn hình đồng bộ trong 15 giây. Cần quan sát cả trang khách, chủ cơ sở và lễ tân tại thời điểm hết hạn.

### 6.4. Đối chiếu và làm rõ tài liệu thiết kế

- Giờ nhận và trả phòng: tài liệu thiết kế tại mốc ccedbb9 ghi khung giờ mặc định 12:00–12:00. Qua đối chiếu mã nguồn [tạo chi nhánh](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.Application/Properties/Commands/CreateProperty/CreatePropertyCommand.cs#L108-L109) và [đăng ký đối tác](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src/HotelSaas.Application/Auth/Commands/RegisterPartner/RegisterPartnerCommandHandler.cs#L196-L197), luồng khởi tạo cơ sở đặt mặc định giờ nhận phòng 14:00 và giờ trả phòng 12:00. Khung giờ thực tế phụ thuộc cấu hình của từng chi nhánh; thời gian đệm dọn phòng tối thiểu là 30 phút.

- Hiệu năng: kết quả p99 của API danh mục tỉnh đạt 213,66 ms ngày 12/12/2026, nhưng lần đo ngày 17/12/2026 đạt 446,82 ms, vượt ngưỡng 400 ms. Ở tải 50 VUs ngày 12/12, p95 tìm kiếm phòng là 106,47 ms, song 3.856/4.576 yêu cầu (84,26%) bị giới hạn tần suất HTTP 429. Kết quả này chưa đủ để khẳng định hệ thống đáp ứng toàn bộ tải. Xem [kết quả ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) và [kết quả ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

- Khả năng tiếp cận: nhóm thực hiện kiểm tra tự động theo WCAG 2.1 AA và khắc phục các lỗi phát hiện trong phạm vi các màn hình được kiểm thử. Kết quả không đồng nghĩa toàn bộ hệ thống đã được chứng nhận tuân thủ WCAG 2.1 AA.

## 7. Tổng hợp kết quả

Nhóm đã xây dựng bộ tài liệu đặc tả yêu cầu và thiết kế hệ thống gồm 8 tài liệu SRS, 10 tài liệu SDD, 73 Use Case, 198 sơ đồ thiết kế và 73 Test Case nghiệp vụ với 175 tiêu chí cần kiểm tra.

Các tài liệu mô tả những chức năng chính của hệ thống quản lý khách sạn đa chi nhánh, kiến trúc phần mềm, cơ sở dữ liệu, quy trình nghiệp vụ, cơ chế xác thực, phân quyền, thanh toán và tích hợp các dịch vụ bên ngoài.

Ma trận truy vết được sử dụng để liên kết yêu cầu nghiệp vụ với mã nguồn, sơ đồ thiết kế và Test Case, hỗ trợ việc kiểm tra, bảo trì và cập nhật hệ thống.

### Danh mục tài liệu bàn giao

| STT | Tài liệu | Đường dẫn |
| :-: | :- | :- |
| 1 | Bộ tài liệu đặc tả yêu cầu SRS | [docs/srs](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs) |
| 2 | Bộ tài liệu thiết kế SDD | [docs/sdd](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd) |
| 3 | Ma trận truy vết yêu cầu | [33A-Truy-vet.md](33A-Truy-vet.md) |
| 4 | Bộ 198 sơ đồ thiết kế | [33B-So-do.md](33B-So-do.md) |
| 5 | Bộ 73 Test Case nghiệp vụ | [35A-Ca-nghiep-vu.md](35A-Ca-nghiep-vu.md) |
| 6 | Báo cáo kiểm thử | [35-Kiem-thu.md](35-Kiem-thu.md) |
| 7 | Bản cam kết sản phẩm và bộ Metric | [CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) |
| 8 | Mục tiêu đề tài | [MUC-TIEU-DE-TAI-578-HCMUTE.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/MUC-TIEU-DE-TAI-578-HCMUTE.md) |

---

[Quay lại danh mục báo cáo ngày 25/12](README.md)
