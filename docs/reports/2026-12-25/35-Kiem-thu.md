**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO KẾ HOẠCH VÀ KẾT QUẢ KIỂM THỬ HỆ THỐNG

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 24/12/2026\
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

Trong quá trình phát triển hệ thống LuxeStay Cloud, nhóm thực hiện kiểm thử song song với việc xây dựng và hoàn thiện các chức năng nhằm phát hiện lỗi, kiểm tra tính đúng đắn của nghiệp vụ và đánh giá mức độ đáp ứng các yêu cầu đã đề ra.

Bộ kiểm thử được xây dựng dựa trên tài liệu đặc tả yêu cầu phần mềm (SRS), tài liệu thiết kế hệ thống (SDD) và các quy tắc nghiệp vụ của hệ thống.

Kết quả kiểm thử được ghi nhận từ môi trường phát triển cục bộ, GitHub Actions và môi trường Staging.

### 1.1. Tổng hợp kết quả

| Nội dung | Kết quả |
| :- | -: |
| Test Case nghiệp vụ đã thiết kế | 73 |
| Tiêu chí cần kiểm tra | 175 |
| Backend – GitHub Actions ngày 24/12/2026 | 1.236/1.236 PASS |
| Frontend – GitHub Actions ngày 24/12/2026 | 1.375/1.375 PASS |
| Playwright E2E trên Staging ngày 17/12/2026 | 19/19 PASS |
| Độ phủ dòng của 4 phân hệ Backend ngày 16/12/2026 | 81,18% |
| Độ phủ dòng Frontend ngày 23/12/2026 | 68,99% |

Các số liệu trên được ghi nhận theo từng phiên bản và phạm vi kiểm thử. Kết quả kiểm thử tự động đạt không đồng nghĩa với toàn bộ chức năng và chỉ số đánh giá của hệ thống đã hoàn thành.

## 2. Kế hoạch kiểm thử

### 2.1. Mục tiêu kiểm thử

- Kiểm tra các chức năng theo tài liệu SRS và quy tắc nghiệp vụ.

- Kiểm tra tính nhất quán của dữ liệu trong quá trình đặt phòng, nhận phòng, trả phòng và thanh toán.

- Kiểm tra phân quyền và khả năng cách ly dữ liệu giữa các doanh nghiệp, chi nhánh.

- Kiểm tra khả năng xử lý các trường hợp ngoại lệ và thao tác không hợp lệ.

- Đánh giá hiệu năng của các API và chức năng thông báo thời gian thực.

- Phát hiện, ghi nhận và theo dõi các lỗi trong quá trình phát triển.

### 2.2. Phạm vi kiểm thử

| Phạm vi | Nội dung kiểm thử |
| :- | :- |
| Xác thực và phân quyền | Đăng nhập, xác thực, kiểm tra vai trò và quyền truy cập. |
| Quản lý doanh nghiệp và chi nhánh | Kiểm tra phạm vi truy cập và cách ly dữ liệu. |
| Quản lý phòng và đặt phòng | Kiểm tra phòng trống, giữ phòng, đặt phòng, đổi lịch và hủy đơn. |
| Định giá và ưu đãi | Kiểm tra giá phòng theo thời gian, công suất và điều kiện áp dụng ưu đãi. |
| Nghiệp vụ lễ tân | Kiểm tra nhận phòng, trả phòng và cập nhật trạng thái phòng. |
| Thanh toán và hoàn tiền | Kiểm tra giao dịch, phê duyệt hoàn tiền và ngăn xử lý trùng giao dịch. |
| Quản lý buồng phòng | Kiểm tra phân công và cập nhật trạng thái dọn phòng. |
| Thu ngân và báo cáo | Kiểm tra giao dịch, chốt ca và đối chiếu doanh thu. |
| Cổng đặt phòng trực tuyến | Kiểm tra tìm kiếm, lọc, lưu cơ sở và quy trình đặt phòng. |
| Thông báo thời gian thực | Kiểm tra kết nối SignalR và phạm vi nhận thông báo. |
| Hiệu năng | Kiểm tra thời gian phản hồi và khả năng xử lý tải của hệ thống. |

### 2.3. Phương pháp và công cụ kiểm thử

| Phương pháp | Công cụ | Mục đích |
| :- | :- | :- |
| Unit Testing | xUnit, Vitest | Kiểm tra từng thành phần và xử lý nghiệp vụ. |
| Integration Testing | xUnit, PostgreSQL | Kiểm tra sự phối hợp giữa các thành phần và cơ sở dữ liệu. |
| API Testing | Bruno, HTTP pipeline tests | Kiểm tra API, dữ liệu phản hồi và phân quyền. |
| End-to-End Testing | Playwright | Kiểm tra các quy trình nghiệp vụ trên trình duyệt. |
| Performance Testing | k6 | Đo thời gian phản hồi và khả năng xử lý tải. |
| Code Coverage | Coverlet, V8 | Đánh giá độ phủ mã nguồn của bộ kiểm thử. |
| Continuous Testing | GitHub Actions | Tự động thực hiện kiểm thử trong quy trình CI/CD. |

## 3. Bộ Test Case nghiệp vụ

Nhóm xây dựng 73 Test Case nghiệp vụ tương ứng với các Use Case trong tài liệu đặc tả yêu cầu, gồm 175 tiêu chí cần kiểm tra.

Mỗi Test Case mô tả điều kiện ban đầu, thao tác thực hiện và kết quả mong đợi để làm cơ sở kiểm tra chức năng.

Các Test Case tập trung vào những quy trình chính:

- Tìm kiếm và đặt phòng.

- Kiểm tra tình trạng phòng và thời hạn giữ phòng.

- Tính giá phòng và áp dụng ưu đãi.

- Nhận phòng và trả phòng.

- Thanh toán và hoàn tiền.

- Quản lý công việc buồng phòng.

- Quản lý ca làm việc và báo cáo doanh thu.

- Phân quyền và cách ly dữ liệu giữa các chi nhánh.

**Tài liệu chi tiết:** [Phụ lục 35A – Bộ Test Case nghiệp vụ](35A-Ca-nghiep-vu.md).

## 4. Kết quả kiểm thử tự động

### 4.1. Kết quả qua các mốc kiểm thử

| Ngày | Phiên bản | Phạm vi | Kết quả |
| :- | :- | :- | :- |
| 17/12/2026 | [2db3912](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c) | Playwright trên Staging | 19/19 PASS |
| 22/12/2026 | [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) | Backend cục bộ | 1.157/1.160 PASS |
| 22/12/2026 | ccedbb9 | Frontend cục bộ | 1.238/1.238 PASS |
| 23/12/2026 | [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Frontend cục bộ | 1.308/1.308 PASS |
| 23/12/2026 | [5f643a4](https://github.com/GinNgo/hotel-saas-v2/commit/5f643a45bb1ffd46dade6d656b00e4db12775978) | Backend | 1.195/1.195 PASS |
| 24/12/2026 | [395ca4d](https://github.com/GinNgo/hotel-saas-v2/commit/395ca4dc2adf66bcad4e1fd95953ceeff372677e) | Backend qua CI | 1.236/1.236 PASS |
| 24/12/2026 | 395ca4d | Frontend qua CI | 1.375/1.375 PASS |

Tại lần kiểm thử ngày 22/12/2026, ba ca kiểm tra cơ sở dữ liệu từ xa không đạt do điều kiện cấu hình và lược đồ cơ sở dữ liệu của môi trường cục bộ. Khi thực hiện riêng bộ kiểm thử WebApi cục bộ, kết quả đạt 187/187 ca.

Vấn đề này được ghi nhận tại mục E01 và cần được đối chiếu lại trên môi trường phù hợp.

### 4.2. Kết quả Backend ngày 24/12/2026

| Bộ kiểm thử | Tổng số | PASS | FAIL |
| :- | -: | -: | -: |
| Application Tests | 1.034 | 1.034 | 0 |
| Domain Tests | 1 | 1 | 0 |
| WebApi Tests | 201 | 201 | 0 |
| **Tổng cộng** | **1.236** | **1.236** | **0** |

Quá trình biên dịch Backend hoàn thành với 0 lỗi và 0 cảnh báo.

**Minh chứng:** [Backend CI – Run ngày 24/12/2026](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273/job/159121063495).

### 4.3. Kết quả Frontend ngày 24/12/2026

| Nội dung | Kết quả |
| :- | -: |
| Số tệp kiểm thử | 103 |
| Tổng số ca kiểm thử | 1.375 |
| Số ca đạt | 1.375 |
| Số ca không đạt | 0 |
| Lint | PASS |
| Build | PASS |

**Minh chứng:** [Frontend CI – Run ngày 24/12/2026](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273/job/159121063893).

### 4.4. Kiểm thử trên GitHub Actions

| Nhánh | Lần chạy CI | Trạng thái |
| :- | :- | :-: |
| main | [CI #595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040) | PASS |
| develop | [CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273) | PASS |

Kết quả CI ngày 24/12/2026 ghi nhận tổng cộng 2.611 ca kiểm thử Backend và Frontend đạt.

Các lỗi nghiệp vụ đã ghi nhận trước đó vẫn được theo dõi riêng cho đến khi có kết quả kiểm thử lại tương ứng.

## 5. Kết quả kiểm thử End-to-End

Nhóm sử dụng Playwright để kiểm tra các quy trình nghiệp vụ trên trình duyệt, bao gồm thao tác giao diện, xử lý dữ liệu và sự phối hợp giữa Frontend và Backend.

Ngày 17/12/2026, nhóm thực hiện kiểm thử trên môi trường Staging với kết quả như sau:

| Nội dung | Kết quả |
| :- | -: |
| Số kịch bản kiểm thử hồi quy | 17 |
| Số kịch bản kiểm tra chức năng giám sát | 2 |
| Tổng số kịch bản | 19 |
| PASS | 19 |
| FAIL | 0 |
| Skipped | 0 |
| Flaky | 0 |
| Thời gian thực hiện | 102,79 giây |

Kết quả cho thấy 19 kịch bản tự động đã thực hiện thành công tại thời điểm kiểm thử.

**Minh chứng:**

- [Báo cáo Playwright Staging ngày 17/12/2026](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Phụ lục 35B – Kết quả kiểm thử Playwright](35B-Playwright.md).

- [Mã nguồn Playwright](https://github.com/GinNgo/hotel-saas-v2/tree/develop/frontend/e2e).

## 6. Báo cáo độ phủ mã nguồn

### 6.1. Độ phủ Backend

Nhóm thực hiện đo độ phủ mã nguồn đối với bốn phân hệ nghiệp vụ chính của Backend.

Kết quả đo ngày 16/12/2026:

| Phân hệ | Số dòng đã kiểm tra | Line Coverage | Branch Coverage |
| :- | -: | -: | -: |
| Đặt phòng | 5.514/6.551 | 84,17% | 62,82% |
| Định giá và ưu đãi | 870/1.143 | 76,12% | 53,22% |
| Thanh toán và hoàn tiền | 3.441/4.211 | 81,71% | 56,75% |
| Cách ly dữ liệu và phân quyền | 1.393/1.914 | 72,78% | 61,03% |
| **Tổng hợp bốn phân hệ** | **11.218/13.819** | **81,18%** | **60,19%** |

Cả bốn phân hệ đạt trên 70% độ phủ dòng. Tuy nhiên, độ phủ nhánh vẫn dưới 70% và cần tiếp tục bổ sung các trường hợp ngoại lệ, điều kiện nghiệp vụ và xử lý lỗi.

**Minh chứng:** [Báo cáo độ phủ Backend – M18](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md).

### 6.2. Độ phủ Frontend

| Ngày kiểm thử | Số tệp nguồn | Line Coverage | Branch Coverage |
| :- | -: | -: | -: |
| 17/12/2026 | 161 | 68,66% | 59,38% |
| 23/12/2026 | 172 | 68,99% | 60,37% |

Tại mốc ngày 23/12/2026, kết quả đo gồm:

- Độ phủ dòng: 27.571/39.963 dòng, tương ứng 68,99%.

- Độ phủ nhánh: 14.210/23.536 nhánh, tương ứng 60,37%.

Độ phủ dòng của toàn bộ Frontend còn thấp hơn mức 70% khoảng 1,01 điểm phần trăm. Phạm vi đo toàn bộ Frontend cần được phân biệt với phạm vi các phân hệ nghiệp vụ chính trong chỉ số M18.

**Minh chứng:** [Báo cáo độ phủ Frontend](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md).

### 6.3. Thực hiện lại phép đo

Để thực hiện lại phép đo Frontend ngày 23/12/2026, sử dụng phiên bản b0cad3e với Node.js 26.2.0 và npm 11.13.0.

```bash
npm --prefix frontend ci --ignore-scripts --no-audit --no-fund
npm --prefix frontend test -- --watch=false --coverage --coverage-reporters=text-summary --coverage-reporters=json-summary
```

Các số liệu độ phủ trong báo cáo được giữ theo thời điểm thực hiện phép đo, không sử dụng số lượng ca kiểm thử mới để suy ra tỷ lệ độ phủ.

## 7. Kết quả kiểm thử hiệu năng và tích hợp

### 7.1. Kiểm thử API tìm kiếm

Nhóm sử dụng k6 để kiểm tra thời gian phản hồi của các API tìm kiếm cơ sở lưu trú trên môi trường triển khai.

Tại lần kiểm thử ngày 17/12/2026 với 100 người dùng ảo, kết quả được ghi nhận như sau:

| API | Chỉ số | Kết quả |
| :- | :-: | -: |
| Danh mục tỉnh | p95 | 185,44 ms |
| Danh mục tỉnh | p99 | 446,82 ms |
| Tìm kiếm cơ sở lưu trú | p95 | 361,91 ms |

Thời gian p99 của API danh mục tỉnh vượt mức 400 ms. Nhóm ghi nhận vấn đề này tại D03 để tiếp tục kiểm tra cơ chế bộ nhớ đệm và thực hiện đo lại.

### 7.2. Kiểm thử SignalR

Nhóm thực hiện kiểm thử khả năng kết nối, tham gia nhóm và nhận thông báo theo phạm vi doanh nghiệp, chi nhánh.

Kết quả Smoke Test cục bộ đạt 1.530/1.530 điều kiện kiểm tra.

| Chỉ số | Kết quả Smoke Test |
| :- | -: |
| Negotiate p95 | 4,02 ms |
| Join Group p95 | 33,00 ms |
| Kiểm tra kết nối | 306/306 PASS |

Kết quả kiểm thử tải trên môi trường Staging ngày 17/12/2026:

| Chỉ số | 50 VUs | 100 VUs |
| :- | -: | -: |
| Negotiate p95 | 623,31 ms | 524,42 ms |
| Join Group p95 | 430 ms | 795 ms |

Khả năng cách ly thông báo giữa các chi nhánh được ghi nhận đạt trong đợt kiểm thử. Tuy nhiên, thời gian phản hồi tại hai mức tải vẫn vượt ngưỡng đặt ra.

**Minh chứng:**

- [SignalR Smoke Test](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/load-tests/signalr-summary-smoke.json).

- [Báo cáo kiểm thử tải ngày 17/12/2026](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### 7.3. Kiểm thử VNPay Sandbox/IPN

Nhóm thực hiện kiểm thử kỹ thuật VNPay trên môi trường thử nghiệm, tập trung vào việc tạo URL thanh toán, xác thực chữ ký, xử lý IPN và ngăn ghi nhận trùng giao dịch.

| Nội dung | Kết quả |
| :- | -: |
| Tổng điều kiện kiểm tra Smoke Test | 300/300 PASS |
| Tạo URL thanh toán và kiểm tra chữ ký | 75/75 PASS |
| Xử lý IPN hợp lệ và từ chối dữ liệu bị thay đổi | 75/75 PASS |
| Thời gian phản hồi IPN p95 | 19,75 ms |

Kết quả trên được ghi nhận từ kiểm thử kỹ thuật cục bộ, không phải kết quả xác nhận giao dịch thanh toán thật trên cổng khách hàng.

**Minh chứng:** [VNPay Sandbox Smoke Test](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/load-tests/vnpay-summary-smoke.json).

## 8. Danh sách lỗi và trạng thái xử lý

Trong quá trình kiểm thử, nhóm ghi nhận các lỗi nghiệp vụ, vấn đề về hiệu năng và môi trường kiểm thử như sau:

| Mã | Phạm vi và trạng thái | Tình huống | Ghi nhận | Tiêu chí thử lại |
| --- | --- | --- | --- | --- |
| D01 | UC-54. Cao · mở. 22/12 · ccedbb9 | Dùng năm phòng giá 1.000.000 đồng, ba đơn xác nhận. Thêm lượt giữ thứ tư quá hạn một phút. | Chỉ ba phòng chặn tồn, nhưng gợi ý tính bốn phòng, công suất 80% và giá 1.150.000 đồng. | Bỏ đơn hết hạn khỏi công suất gợi ý. Đối chiếu bốn trạng thái trong bảng bên dưới. Lượt hết hạn phải giống ba đơn xác nhận, công suất 60%, giá 1.000.000 đồng. |
| D02 | UC-28, UC-48. Cao · mở. 22/12 · ccedbb9 | Quan sát một lượt giữ trước và sau hạn ở trang khách và danh sách chủ cơ sở. Tải lại cả hai. | API chuyển PendingPayment sang Expired, số trống tăng từ 1/2 lên 2/2. Danh sách chủ vẫn mời nhận phòng. Chưa bấm nút nên chưa chứng minh nhận phòng sai. | Thống nhất trạng thái, tắt nhận phòng sau hạn. Kiểm tra phiên lễ tân và chủ. Đối chứng đơn đã xác nhận vẫn nhận phòng được. |
| D03 | Danh mục tỉnh. Cao · chờ đo lại. 17/12 · k6 | Tìm phòng công khai với 100 người dùng ảo, tách yêu cầu danh mục tỉnh. | p99 đạt 446,82 ms, vượt 400 ms dù lượt 12/12 đạt 213,66 ms. | Kiểm tra bộ nhớ đệm, chạy lại cùng tải. Lưu p99 riêng cho danh mục tỉnh và số lỗi 5xx. |
| D04 | Thông báo. Cao · chờ đo lại. 17/12 · k6 | Đo riêng khởi tạo kết nối và tham gia nhóm SignalR ở 50 rồi 100 người dùng ảo. | Thời gian vượt ngưỡng. Kiểm soát đúng chi nhánh chưa chứng minh tải đạt. | So lại từng mức tải trên cùng phiên bản theo ngưỡng trong kịch bản k6. Xác minh cả thời gian và phạm vi phát sự kiện. |
| E01 | WebApi. Môi trường · chờ đối chứng. 22/12 · ccedbb9 | Chạy ba ca RemoteCloudDatabaseProbeTests khi đích là PostgreSQL cục bộ thiếu lược đồ Staging. | Một ca sai tên cơ sở dữ liệu, hai ca 42P01 do thiếu bảng Tenants và AccessRoles. Lặp 187 ca khác thành công. | Tách khỏi bộ cục bộ. Chỉ kiểm tra lại ở môi trường thử có đủ lược đồ và phê duyệt. Lần lọc không xác nhận ba ca đã đạt. |
| R01 | UC-77. Rủi ro · chưa tái hiện. 22/12 · đọc mã | Chọn một hạng có doanh thu trong hai hạng rồi xuất theo kỳ. | Lệnh xuất chưa truyền hạng đã chọn. Chưa đối chiếu tệp. | So tổng tiền và phạm vi lọc giữa tệp và màn hình. Nếu chỉ xuất toàn cơ sở, công bố rõ phạm vi trước khi tải. |
| R02 | UC-73. Rủi ro · chưa tái hiện. 22/12 · đọc mã | Mở hai ca trùng thời gian trong cùng chi nhánh. Phát sinh một khoản tiền mặt ở ca A. | Mã đối chiếu dựa trên khung giờ chi nhánh, có nguy cơ ghi nhận nhầm ca. | Chốt quy tắc két chung hay riêng. Đối chiếu tiền và chứng từ khi đóng hai ca, bảo đảm không cộng trùng. |

### 8.1. Chi tiết lỗi D01

Tại phiên bản ccedbb9 ngày 22/12/2026, nhóm kiểm tra tình huống có năm phòng cùng hạng, giá gốc 1.000.000 đồng và ba đơn đặt phòng đã xác nhận.

| Tình huống | Số phòng chặn tồn | Công suất tính giá | Giá đề xuất |
| :- | -: | -: | -: |
| Ba đơn đã xác nhận | 3 | 60% | 1.000.000 đồng |
| Thêm một lượt giữ đã hết hạn | 3 | 80% | 1.150.000 đồng |
| Thêm một lượt giữ còn hiệu lực | 4 | 80% | 1.150.000 đồng |
| Thêm một đơn đã hủy | 3 | 60% | 1.000.000 đồng |

Kết quả mong đợi đối với lượt giữ đã hết hạn là công suất tính giá 60% và giá đề xuất 1.000.000 đồng.

Sau khi xử lý, cần kiểm tra lại cả bốn trường hợp để bảo đảm không ảnh hưởng đến việc tính công suất đối với lượt giữ phòng còn hiệu lực.

### 8.2. Chi tiết lỗi D02

Khi đơn đặt phòng hết thời hạn giữ, API cập nhật trạng thái từ PendingPayment sang Expired và số lượng phòng trống tăng từ 1/2 lên 2/2.

Tuy nhiên, giao diện quản lý vẫn hiển thị thao tác nhận phòng đối với đơn đã hết hạn.

Tại thời điểm kiểm tra, nhóm chưa thực hiện thao tác nhận phòng trên đơn này nên chưa có căn cứ kết luận Backend cho phép nhận phòng sai trạng thái.

Cần kiểm tra lại giao diện của lễ tân và chủ cơ sở, đồng thời xác nhận các đơn đã thanh toán hoặc xác nhận hợp lệ vẫn thực hiện nhận phòng bình thường theo quy tắc nghiệp vụ.

### 8.3. Vấn đề môi trường E01

Ba ca kiểm tra thuộc RemoteCloudDatabaseProbeTests không đạt trong lần kiểm thử ngày 22/12/2026 do môi trường PostgreSQL cục bộ không có đầy đủ cấu hình và lược đồ tương ứng với môi trường từ xa.

Sau khi lọc riêng bộ kiểm thử WebApi cục bộ, kết quả đạt 187/187 ca.

Ba ca trên cần được thực hiện lại tại môi trường có cấu hình phù hợp trước khi xác nhận hoàn thành.

**Mã nguồn liên quan:** [RemoteCloudDatabaseProbeTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.WebApi.Tests/RemoteCloudDatabaseProbeTests.cs).

### 8.4. Các rủi ro cần kiểm tra thêm

R01 và R02 được ghi nhận trong quá trình rà soát mã nguồn. Tại thời điểm lập báo cáo, nhóm chưa có kết quả thực thi xác nhận sai lệch dữ liệu.

Các trường hợp này được tiếp tục theo dõi và chỉ xác nhận là lỗi khi có kết quả tái hiện theo quy tắc nghiệp vụ tương ứng.

## 9. Mã nguồn và tài liệu kiểm thử

### 9.1. Mã nguồn kiểm thử

| Nội dung | Đường dẫn |
| :- | :- |
| Backend Tests | [backend/tests](https://github.com/GinNgo/hotel-saas-v2/tree/develop/backend/tests) |
| Frontend | [frontend/src](https://github.com/GinNgo/hotel-saas-v2/tree/develop/frontend/src) |
| Playwright E2E | [frontend/e2e](https://github.com/GinNgo/hotel-saas-v2/tree/develop/frontend/e2e) |
| Kiểm thử ưu đãi | [VoucherLifecycleTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/VoucherLifecycleTests.cs) |
| Kiểm thử hoàn tiền | [RefundApprovalManagementTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/RefundApprovalManagementTests.cs) |
| Kiểm thử SePay | [SepayWebhookTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/SepayWebhookTests.cs) |
| Kiểm thử cách ly dữ liệu | [MultiTenantBranchIsolationTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Isolation/MultiTenantBranchIsolationTests.cs) |
| Kiểm thử API đặt phòng | [BookingHttpPipelineTests.cs](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.WebApi.Tests/BookingHttpPipelineTests.cs) |

### 9.2. Tài liệu và minh chứng

| Tài liệu | Đường dẫn |
| :- | :- |
| Bộ Test Case nghiệp vụ | [35A-Ca-nghiep-vu.md](35A-Ca-nghiep-vu.md) |
| Kết quả Playwright | [35B-Playwright.md](35B-Playwright.md) |
| Báo cáo độ phủ Backend | [COVERAGE-M18-BACKEND-WEEK10.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md) |
| Báo cáo độ phủ Frontend | [COVERAGE-M18-FRONTEND-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md) |
| Báo cáo kiểm thử tải | [Load Tests](https://github.com/GinNgo/hotel-saas-v2/tree/develop/docs/reports/load-tests) |
| Lịch sử kiểm thử CI/CD | [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) |

## 10. Kết luận

Đến ngày 24/12/2026, nhóm đã xây dựng bộ Test Case nghiệp vụ, mã nguồn kiểm thử tự động, báo cáo độ phủ mã nguồn và danh sách theo dõi lỗi của hệ thống.

Kết quả kiểm thử tự động mới nhất trên GitHub Actions đạt 1.236/1.236 ca Backend và 1.375/1.375 ca Frontend. Đợt kiểm thử Playwright trên Staging ngày 17/12/2026 đạt 19/19 kịch bản.

Độ phủ dòng của bốn phân hệ Backend đạt 81,18%, trong khi độ phủ dòng toàn bộ Frontend tại mốc ngày 23/12/2026 đạt 68,99%.

Các lỗi liên quan đến thời hạn giữ phòng, tính công suất gợi ý giá, trạng thái nhận phòng và hiệu năng SignalR vẫn được tiếp tục theo dõi và kiểm thử lại theo từng phiên bản.

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
