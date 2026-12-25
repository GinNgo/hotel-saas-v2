**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO KẾ HOẠCH VÀ KẾT QUẢ KIỂM THỬ HỆ THỐNG

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 22:34 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |


---

## 1. Tổng quan

Nhóm kiểm thử theo SRS, SDD và quy tắc nghiệp vụ trên Local, CI và Staging.

| Nội dung | Kết quả |
| :- | :- |
| Test Case đã thiết kế | 73 ca, 175 tiêu chí |
| CI #627 Backend / Frontend (25/12) | 1.461 đạt, 1 bỏ qua / 1.455 đạt |
| Playwright Staging (17/12) | 19/19 đạt |
| Playwright công khai (25/12) | 4/4 đạt |
| Kiểm thử vận hành Staging (25/12) | 28/29 đạt |
| Độ phủ cục bộ Backend (4 phân hệ, tập test đã chọn) | Dòng 84,37%; nhánh 74,78% |
| Độ phủ cục bộ Frontend | Dòng 74,01%; nhánh 63,41% |

Bản f5653e52 được triển khai ngày 25/12 qua [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778).

## 2. Kế hoạch kiểm thử

### 2.1. Mục tiêu và phạm vi

Kiểm tra chức năng, tính nhất quán dữ liệu, phân quyền, cách ly chi nhánh, các trường hợp ngoại lệ, hiệu năng và độ phủ.

| Phạm vi | Nội dung |
| :- | :- |
| Xác thực và phân quyền | Đăng nhập, vai trò, cách ly dữ liệu theo doanh nghiệp và chi nhánh. |
| Quản lý phòng và đặt phòng | Tìm, giữ, đặt, đổi lịch, hủy đơn, nhận và trả phòng. |
| Định giá và ưu đãi | Giá theo thời gian, công suất và điều kiện áp dụng. |
| Thanh toán và thu ngân | IPN, hoàn tiền, chốt ca, đối chiếu doanh thu. |
| Buồng phòng, CRM | Phân công, trạng thái phòng và hồ sơ khách. |
| Cổng trực tuyến | Tìm kiếm, lọc, đặt phòng, giao diện đa thiết bị. |
| Thông báo, hiệu năng | SignalR, thời gian phản hồi và xử lý tải. |

### 2.2. Phương pháp và công cụ

| Phương pháp | Công cụ |
| :- | :- |
| Unit Testing | xUnit, Vitest |
| Integration và API Testing | xUnit, PostgreSQL, Bruno, HTTP pipeline tests |
| End-to-End Testing | Playwright |
| Performance Testing | k6 |
| Code Coverage | Coverlet, V8 |
| Continuous Testing | GitHub Actions |

### 2.3. Tổ chức thực hiện

1. Đối chiếu SRS/SDD; chuẩn bị ca, dữ liệu và tài khoản thử.
2. Chạy unit test, integration test, API test và hồi quy cục bộ trước tích hợp.
3. Chạy CI, kiểm tra E2E, các vai trò vận hành, giao diện và hiệu năng trên Staging.
4. Ghi phiên bản, môi trường, kết quả, defect; thử lại sau khi sửa.

Ca chỉ được ghi đạt khi kết quả thực tế phù hợp kết quả mong đợi; ca bỏ qua, chưa chạy hoặc bị chặn không tính là đạt.

## 3. Bộ Test Case nghiệp vụ

Nhóm thiết kế 73 Test Case theo Use Case, gồm 175 tiêu chí cần kiểm tra. Mỗi ca có điều kiện ban đầu, bước thực hiện và kết quả mong đợi. Số ca thiết kế không phải số ca đã thực hiện.

- [Phụ lục 35A – Bộ Test Case nghiệp vụ](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35A-Ca-nghiep-vu.md).
- [Phụ lục 33A – Ma trận truy vết yêu cầu](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/33A-Truy-vet.md).

## 4. Kết quả kiểm thử tự động

### 4.1. Kết quả qua các mốc

| Ngày, phiên bản/lần chạy | Backend | Frontend |
| :- | :- | :- |
| 22/12, ccedbb9, cục bộ | 1.157/1.160 | 1.238/1.238 |
| 23/12, 5f643a4 (BE), b0cad3e (FE) | 1.195/1.195 | 1.308/1.308 |
| 24/12, [CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273) | 1.236/1.236 | 1.375/1.375 |
| 25/12, 644f454e, cục bộ | 1.367 đạt, 7 bỏ qua | 1.422/1.423; chạy lại 1.423/1.423 |
| 25/12, [CI #623](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013350), 04ad3b7d | 1.446 đạt, 1 bỏ qua | 1.454/1.454 |
| 25/12, [CI #625](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724), d81fb015 | 1.461 đạt, 1 bỏ qua | 1.455/1.455 |
| 25/12, [CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750), f5653e52 | 1.461 đạt, 1 bỏ qua | 1.455/1.455 |

Ngày 22/12, ba ca kiểm tra CSDL từ xa không đạt do môi trường (E01); bộ WebApi chạy riêng đạt 187/187. Ngày 25/12, một ca Frontend vượt thời gian chờ 5 giây ở lần đầu, đạt khi chạy lại cùng mã; cần theo dõi độ ổn định.

### 4.2. CI #627 ngày 25/12

| Bộ kiểm thử | Đạt | Bỏ qua | Không đạt |
| :- | -: | -: | -: |
| Application Tests | 1.212 | 0 | 0 |
| Domain Tests | 4 | 0 | 0 |
| WebApi Tests | 245 | 1 | 0 |
| Backend tổng cộng | 1.461 | 1 | 0 |
| Frontend (111 tệp test) | 1.455 | 0 | 0 |

Minh chứng: [Backend CI](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662524856), [Frontend CI](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662525113), [báo cáo CI/CD](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36-CI-CD.md).

CI đạt không thay thế kiểm thử lại defect trên Staging. Các quy tắc K7 về kỳ hạn thuê bao, xác nhận thanh toán lặp và đơn hết hạn đã được đối chiếu mã; chưa kiểm tra giao dịch thật trên VPS.

## 5. Kiểm thử End-to-End và vận hành

### 5.1. Playwright

Ngày 17/12, 17 kịch bản hồi quy và 2 kịch bản giám sát trên Staging đạt 19/19, không lỗi, bỏ qua hay flaky; thời gian 102,79 giây.

Ngày 25/12, bốn ca công khai đạt trên 644f454e và đạt 4/4 khi chạy lại sau CD #257 (f5653e52). Nội dung gồm danh mục 34 tỉnh, thành, bộ lọc, chọn phòng và đổi ngôn ngữ trên các kích thước màn hình. Không cộng thành tám ca khác nhau hoặc coi là chạy lại toàn bộ 19 ca.

Minh chứng: [Phụ lục 35B – Playwright](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35B-Playwright.md).

### 5.2. Kiểm thử vận hành

Ngày 22/12, kiểm chứng cục bộ đạt 29/29. Ngày 25/12, ba phiên Chromium mô phỏng lễ tân, quản lý làm thu ngân và nhân viên buồng phòng trên Staging:

| Vai trò | Đã chạy | Đạt | Chưa đạt |
| :- | -: | -: | -: |
| Lễ tân | 9 | 8 | 1 |
| Thu ngân | 11 | 11 | 0 |
| Buồng phòng | 9 | 9 | 0 |
| Tổng | 29 | 28 | 1 |

Tỷ lệ đạt 96,55%; REC-07 chưa đạt do thiếu cảnh báo khách ở bước nhận phòng. Đây là kiểm thử kỹ thuật mô phỏng, không phải UAT người dùng thật hoặc kết quả SUS.

Minh chứng: [Nhật ký vận hành](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/uat/STAGING-ROLE-HANDOFF-WEEK11-578.md), [CSV 29 ca](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/evidence/week11/staging-20261225/29-ca-van-hanh.csv), [báo cáo thực nghiệm](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/37-Thuc-nghiem.md).

### 5.3. Kiểm thử giao diện

Kiểm tra 6 màn hình ở 7 kích thước (42 tổ hợp) ngày 25/12, không ghi nhận tràn ngang toàn trang. Một số thành phần vẫn bị cắt, che và có lỗi nghiệp vụ (mục 8). Chưa thử trên thiết bị vật lý.

## 6. Báo cáo độ phủ mã nguồn

### 6.1. Backend – kết quả ngày 16/12

| Phân hệ | Line Coverage | Branch Coverage |
| :- | -: | -: |
| Đặt phòng | 84,17% | 62,82% |
| Định giá và ưu đãi | 76,12% | 53,22% |
| Thanh toán và hoàn tiền | 81,71% | 56,75% |
| Cách ly dữ liệu và phân quyền | 72,78% | 61,03% |
| Tổng hợp | 81,18% | 60,19% |

Tại mốc này, 4/4 phân hệ đạt 70% độ phủ dòng, chưa có phân hệ nào đạt 70% độ phủ nhánh.

Minh chứng: [Báo cáo độ phủ Backend M18](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md).

### 6.2. Backend – kết quả bổ sung ngày 25/12

Hai lần chạy cục bộ cùng phạm vi 182 tệp nguồn, tập test đã chọn tăng từ 666 lên 1.069 ca (943 Application, 4 Domain, 122 WebApi), không lỗi hay bỏ qua.

| Phân hệ | Dòng trước | Dòng sau | Nhánh trước | Nhánh sau |
| :- | -: | -: | -: | -: |
| Đặt phòng | 61,60% | 79,38% | 46,00% | 71,76% |
| Định giá và ưu đãi | 51,72% | 96,40% | 42,66% | 88,30% |
| Thanh toán, hóa đơn và thu ngân | 49,73% | 88,50% | 32,97% | 77,22% |
| Cách ly dữ liệu và phân quyền | 42,71% | 84,30% | 24,97% | 73,99% |
| Tổng | 54,51% | 84,37% | 38,89% | 74,78% |

Độ phủ nhánh tăng từ 2.817/7.243 lên 5.416/7.243; cả 4 phân hệ vượt 70% dòng và nhánh cục bộ. Mốc 16/12 có 6.588 nhánh và tập test khác, không so trực tiếp. Cần xác nhận lại trên CI.

### 6.3. Frontend

| Ngày và phạm vi | Line Coverage | Branch Coverage |
| :- | -: | -: |
| 17/12 – 161 tệp nguồn | 68,66% | 59,38% |
| 23/12 – 172 tệp nguồn | 68,99% | 60,37% |
| 25/12 – cục bộ, trước bổ sung | 69,78% | 61,29% |
| 25/12 – cục bộ, sau bổ sung | 74,01% | 63,41% |

Ngày 25/12, 1.455 → 1.504 ca trên 111 tệp test; đo được 31.750/42.898 dòng và 16.531/26.067 nhánh. Dòng vượt 70%, nhánh chưa đạt; chưa xác nhận trên CI. Mốc 17/12 có 3/4 nhóm cốt lõi đạt 70% dòng, 1/4 đạt 70% nhánh; phép đo toàn Frontend không thay thế đo từng nhóm M18.

- [Báo cáo độ phủ Frontend M18 ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md).
- [Kết quả bổ sung ngày 25/12, phạm vi và lệnh đo lại](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/uat/COVERAGE-WEEK11-ROLE-TESTS.md).

## 7. Kiểm thử hiệu năng và tích hợp

### 7.1. API tìm kiếm cơ sở lưu trú

| Ngày | Tải | p99 danh mục tỉnh | p95 tìm kiếm | Tìm kiếm trả HTTP 429 |
| :- | -: | -: | -: | -: |
| 12/12 | 50 VUs | 299,43 ms | 106,47 ms | 3.856/4.576 (84,26%) |
| 12/12 | 100 VUs | 213,66 ms | 292,29 ms | 7.331/7.931 (92,43%) |
| 17/12 | 100 VUs | 446,82 ms | 361,91 ms | 7.131/7.731 (92,24%) |

Ngày 17/12, p95 danh mục tỉnh 185,44 ms, p99 vượt 400 ms. Hai lượt 100 VUs ngày 12 và 17/12 khác phiên bản, môi trường (Docker, Windows); chưa xác định nguyên nhân chênh lệch. Tỷ lệ 429 cao; thời gian phản hồi không chứng minh hệ thống đáp ứng toàn bộ tải. Cần chạy lại Linux/CI cùng cấu hình và tải, tách HTTP 200, 429, 5xx và các phân vị.

- [Báo cáo k6 ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md).
- [Báo cáo k6 ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### 7.2. SignalR

Smoke Test cục bộ đạt 1.530/1.530 điều kiện kiểm tra, 306/306 kết nối; Negotiate p95 đạt 4,02 ms và Join Group p95 đạt 33 ms.

| Chỉ số | 50 VUs | 100 VUs | Ngưỡng |
| :- | -: | -: | -: |
| Negotiate p95 | 623,31 ms | 524,42 ms | 200 ms |
| Join Group p95 | 430 ms | 795 ms | 150 ms |

Kiểm tra từ chối tham gia nhóm chi nhánh trái quyền đạt 100%, nhưng độ trễ vượt ngưỡng; chờ đo lại.

Minh chứng: [SignalR Smoke Test](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/reports/load-tests/signalr-summary-smoke.json); kết quả tải tại báo cáo k6 mục 7.1.

### 7.3. VNPay Sandbox/IPN

Smoke Test cục bộ đạt 300/300 điều kiện, trong đó tạo URL và kiểm tra chữ ký đạt 75/75, xử lý IPN đạt 75/75; p95 IPN đạt 19,75 ms. Đây là kiểm thử kỹ thuật Sandbox/IPN, không xác nhận giao dịch thanh toán thật trên cổng B2C.

Minh chứng: [VNPay Sandbox Smoke Test](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/reports/load-tests/vnpay-summary-smoke.json).

## 8. Danh sách lỗi và trạng thái xử lý

Trong quá trình kiểm thử, nhóm ghi nhận các lỗi nghiệp vụ, vấn đề hiệu năng và môi trường sau:

| Mã | Nội dung ghi nhận | Trạng thái | Tiêu chí kiểm tra lại |
| :- | :- | :- | :- |
| D01 | UC-54: lượt giữ phòng hết hạn vẫn tính vào công suất gợi ý giá; 4/5 phòng (80%), giá 1.150.000 đồng thay vì 3/5 (60%), giá 1.000.000 đồng. | Đã sửa mã, chờ thử lại Staging | Lượt hết hạn không chặn tồn và không làm tăng giá; đối chiếu đơn xác nhận, còn hạn, hết hạn và đã hủy. |
| D02 | UC-28, UC-48: API chuyển đơn giữ sang Expired, tồn tăng 1/2 lên 2/2 nhưng giao diện chủ cơ sở vẫn mời nhận phòng. Chưa xác nhận có nhận phòng sai. | Đã sửa mã, chờ thử lại Staging | Thống nhất trạng thái trước, đúng và sau hạn trên trang khách, chủ cơ sở, lễ tân. |
| D03 | API danh mục tỉnh p99 đạt 446,82 ms ở 100 VUs, vượt 400 ms; tỷ lệ 429 cao. | Mở – chờ đo lại | Đo trên Linux/CI, giữ cấu hình tương đương; tách thời gian phản hồi và mã HTTP. |
| D04 | Độ trễ Negotiate và Join Group của SignalR vượt ngưỡng ở 50 và 100 VUs. | Mở – chờ đo lại | Kiểm tra cả độ trễ và cách ly thông báo theo chi nhánh. |
| E01 | Ba RemoteCloudDatabaseProbeTests không đạt do sai tên CSDL và thiếu bảng Tenants, AccessRoles. | Vấn đề môi trường – chờ đối chứng | Chạy trên môi trường thử đã được phép, đủ lược đồ và cấu hình. |
| R01 | UC-77: khi đọc mã, lệnh xuất báo cáo chưa truyền hạng phòng đang lọc. | Rủi ro – chưa tái hiện | Đối chiếu nội dung tệp xuất với bộ lọc và số tiền trên màn hình. |
| R02 | UC-73: đối chiếu thu ngân dựa trên khung giờ chi nhánh, có nguy cơ nhầm khi hai ca trùng thời gian. | Rủi ro – chưa tái hiện | Đối chiếu giao dịch và két của từng ca, bảo đảm không cộng trùng. |
| D05 (REC-07) | Cảnh báo khách đã đánh dấu trong CRM không xuất hiện tại danh sách đặt phòng và bước nhận phòng; chỉ thấy cảnh báo thu cọc. | Mở | Hiển thị cảnh báo đúng khách kể cả khi có nhắc thu cọc; thử đổi khách và chi nhánh. |
| D06 | Hai lần tìm phòng theo giờ dùng sai ngày/giờ so với lựa chọn của khách. | Mở | Đối chiếu lịch đã chọn với tham số tìm kiếm, kết quả phòng trống. |
| D07 | Đơn đã tất toán vẫn chuẩn bị yêu cầu tạo VietQR 650.000 đồng. Yêu cầu bị chặn trước khi gửi; chưa có căn cứ kết luận tạo QR hoặc thu trùng. | Mở | Không tạo VietQR khi dư nợ bằng 0; kiểm tra số tiền không vượt khoản còn phải thu. |
| D08 | Đổi mã đơn tại màn hình thu ngân nhưng bảng kê cũ còn hiển thị đến khi nhấn Enter. | Mở | Cập nhật đúng bảng kê theo mã mới; khóa thao tác thu/in khi chưa tải đúng dữ liệu. |
| UI01 | Thẻ đặt phòng bị cắt nhãn trạng thái khi email dài trên màn hình 320–360 px. | Mở | Hiển thị đầy đủ trạng thái và viền thẻ. |
| UI02 | Nút trợ lý che thao tác trên màn hình hẹp; có trường hợp gần nút giữ phòng. | Mở | Bảo đảm nút nghiệp vụ nhận được thao tác cảm ứng. |
| UI03 | Nút gần tôi không hiện nội dung rõ ở 320–375 px, nhãn bộ lọc bị cắt ở 320 px. | Mở | Kiểm tra nhãn, biểu tượng và khả năng thao tác. |
| UI04 | Bảng hóa đơn tràn thành phần ở 1280×720; bộ chọn ngày chồng lớp khi dùng bàn phím. | Mở | Bảng, bộ chọn ngày và thao tác phím hiển thị đúng. |
| UI05 | Nút lịch lệch; mã giao dịch bị cắt ở 390 px; trạng thái, mức ưu tiên buồng phòng bị cắt ở 320 px khi tăng cỡ chữ. | Mở | Hiển thị đầy đủ và giữ khả năng thao tác ở kích thước kiểm tra. |

R01–R02 chưa tái hiện. D05–D08 và UI01–UI05 là mã bổ sung trong báo cáo này. Chỉ đóng lỗi khi có kết quả thử lại.

Minh chứng:

- [Mã xử lý D01 – DynamicPricingService](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/backend/src/HotelSaas.Application/Pricing/Services/DynamicPricingService.cs#L33-L65).
- [Mã kiểm tra D02 – giao diện đặt phòng](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/reservations/reservations.page.ts#L3968-L3986).
- [Nhật ký lỗi giao diện và nghiệp vụ ngày 25/12](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/uat/RESPONSIVE-WEEK11-578.md).

## 9. Mã nguồn kiểm thử và tài liệu

| Nội dung | Đường dẫn |
| :- | :- |
| Backend Tests | [backend/tests](https://github.com/GinNgo/hotel-saas-v2/tree/develop/backend/tests) |
| Frontend Unit Tests | [frontend/src](https://github.com/GinNgo/hotel-saas-v2/tree/develop/frontend/src) |
| Playwright E2E | [frontend/e2e](https://github.com/GinNgo/hotel-saas-v2/tree/develop/frontend/e2e) |
| Kiểm thử hoàn tiền | [RefundApprovalManagementTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/RefundApprovalManagementTests.cs) |
| Kiểm thử cách ly dữ liệu | [MultiTenantBranchIsolationTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Isolation/MultiTenantBranchIsolationTests.cs) |
| Kịch bản k6 | [scripts/load-tests](https://github.com/GinNgo/hotel-saas-v2/tree/develop/scripts/load-tests) |
| Lịch sử CI/CD | [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) |

## 10. Kết luận

Nhóm đã xây dựng kế hoạch, 73 Test Case và bộ test tự động. Cần xử lý lỗi còn mở, xác nhận độ phủ trên CI và đo lại k6 trên Linux/CI. Kết quả vận hành 28/29 là kiểm thử mô phỏng, chưa có kết quả UAT người dùng thực tế.

[Danh mục hồ sơ ngày 25/12/2026](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/README.md)
