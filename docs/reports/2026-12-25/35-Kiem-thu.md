# 35. Kế hoạch, kết quả kiểm thử và theo dõi lỗi

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:34 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

Bộ kiểm thử nghiệp vụ có **73 ca đã thiết kế**. Đợt chạy trình duyệt ngày 17/12 đạt **19/19 ca** trên Staging. Hai chênh lệch khi giữ phòng quá hạn và hai vấn đề về thời gian đáp ứng vẫn cần kiểm tra lại. Bảng dưới đây tách các lượt chạy theo phiên bản để tránh cộng trùng.

## 1. Kế hoạch và điều kiện đánh giá

| Phạm vi | Cách thực hiện | Điều kiện đối chiếu |
|---|---|---|
| Đặt phòng và tính giá | Tạo đơn ở quầy và trên web với cùng khoảng thời gian. Kiểm tra phòng cuối, đổi lịch, hết hạn giữ và ưu đãi theo đêm. | Mỗi phòng chỉ có một đơn hiệu lực trong cùng khoảng thời gian. Tiền từng đêm và tổng hóa đơn phải khớp. |
| Thanh toán, hoàn và chốt ca | Dùng dữ liệu mô phỏng để gửi lặp thông báo giao dịch và thao tác duyệt. | Không ghi nhận hai lần một khoản tiền. Đối chiếu tiền mặt riêng với chuyển khoản. |
| Phân quyền và cách ly | Lặp yêu cầu với vai trò hợp lệ, sai vai trò và khác phạm vi chi nhánh. | Người ngoài phạm vi không được đọc hoặc ghi dữ liệu. |
| Giao diện và quy trình | Chạy Vitest cho thành phần, Playwright cho các bước liên màn hình, sau đó tổ chức phiên thử có người thực hiện. | Lưu kết quả từng bước và tách thời gian tự động khỏi thời gian người dùng. |
| Tải và thông báo | Tách mức 50 và 100 người dùng ảo, đo phân vị cao của từng API và bước tham gia nhóm SignalR. | Đối chiếu riêng ngưỡng trong kịch bản và ngưỡng M09–M11. |

[Phụ lục 35A](35A-Ca-nghiep-vu.md) ghi điều kiện, thao tác và kết quả cần kiểm tra. [Phụ lục 35B](35B-Playwright.md) ghi từng lần thực thi, thời lượng và mã nguồn Playwright. Nhóm ưu tiên thử lại D01 và D02 trên cùng một đơn trước khi trình diễn toàn luồng. Các ca có thay đổi dữ liệu cần môi trường thử tách biệt.

## 2. Kết quả thực thi

| Ngày, phiên bản | Phạm vi | Kết quả |
|---|---|---|
| 17/12, [2db3912](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c) | Playwright trên Staging | 19/19 đạt theo [biên bản Playwright ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md). |
| 22/12, [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) | Vitest và xUnit cục bộ | Giao diện 1.238/1.238, máy chủ 1.157/1.160. Khi lọc riêng WebApi cục bộ, 187/187 đạt. Xem E01 bên dưới. |
| 23/12, [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Vitest và V8 | 1.308/1.308 đạt trong 100 tệp kiểm thử. Phép đo độ phủ gồm 172 tệp nguồn. |
| 23/12, [5f643a4](https://github.com/GinNgo/hotel-saas-v2/commit/5f643a45bb1ffd46dade6d656b00e4db12775978) | Dựng và kiểm thử .NET trong bản sao của `develop` | Cả 7 dự án .NET và ứng dụng Angular đều biên dịch thành công. Bản dựng .NET có 0 lỗi và 0 cảnh báo. Trình chạy báo 1/1 ca Domain, 1.002/1.002 ca Application và 192/192 ca WebApi đạt. |

Bộ kiểm thử ngày 23/12 tại `5f643a4` có tổng cộng 1.195 ca được trình chạy báo đạt. Một số [phép kiểm cơ sở dữ liệu từ xa](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.WebApi.Tests/RemoteCloudDatabaseProbeTests.cs) có thể kết thúc sớm nếu thiếu cấu hình. Vì vậy số đếm này chưa đủ căn cứ để đóng E01 trên phiên bản khác. Tương tự, môi trường trình duyệt mô phỏng thiếu một số API đồ họa, nên biểu đồ và thao tác cuộn vẫn cần kiểm tra trên trình duyệt thực.

## 3. Độ phủ theo phạm vi đo

Độ phủ dòng là tỷ lệ dòng đã thực thi trên số dòng được công cụ đưa vào phép đo. Độ phủ nhánh cho biết tỷ lệ hướng rẽ đã đi qua. Cả hai khác với tỷ lệ ca thử đạt.

| Nhóm và mốc đo | Dòng đã chạy | Độ phủ dòng | Nhánh đã chạy | Độ phủ nhánh |
|---|---:|---:|---:|---:|
| Máy chủ, đặt phòng 16/12 | 5.514/6.551 | 84,17% | 2.063/3.284 | 62,82% |
| Máy chủ, định giá và ưu đãi 16/12 | 870/1.143 | 76,12% | 182/342 | 53,22% |
| Máy chủ, thanh toán và hoàn tiền 16/12 | 3.441/4.211 | 81,71% | 1.164/2.051 | 56,75% |
| Máy chủ, cách ly và phân quyền 16/12 | 1.393/1.914 | 72,78% | 556/911 | 61,03% |
| **Bốn phân hệ máy chủ 16/12** | **11.218/13.819** | **81,18%** | **3.965/6.588** | **60,19%** |
| Giao diện 17/12, 161 tệp | 26.317/38.329 | 68,66% | 13.050/21.977 | 59,38% |
| Giao diện 23/12, 172 tệp | 27.571/39.963 | 68,99% | 14.210/23.536 | 60,37% |

Ở mốc 16/12, cả bốn phân hệ máy chủ vượt 70% theo dòng và còn dưới 70% theo nhánh. Toàn giao diện ngày 23/12 còn cách 70% khoảng 1,01 điểm phần trăm theo dòng. Hai lần đo giao diện có số tệp khác nhau. Mức chênh giữa hai tỷ lệ chưa chứng minh hiệu quả của một thay đổi cụ thể.

Căn cứ gồm [phương pháp hợp nhất độ phủ máy chủ](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md) và [biên bản độ phủ giao diện ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md). Để lặp lại phép đo giao diện ngày 23/12, dùng bản `b0cad3e` với Node.js 26.2.0, npm 11.13.0 và phụ thuộc theo tệp khóa. Chạy từ thư mục gốc của bản sao riêng.

```sh
npm --prefix frontend ci --ignore-scripts --no-audit --no-fund
npm --prefix frontend test -- --watch=false --coverage --coverage-reporters=text-summary --coverage-reporters=json-summary
```

## 4. Lỗi, vấn đề môi trường và rủi ro

| Mã | Phạm vi và trạng thái | Tình huống | Ghi nhận | Tiêu chí thử lại |
| --- | --- | --- | --- | --- |
| D01 | UC-54. Cao · mở. 22/12 · ccedbb9 | Dùng năm phòng giá 1.000.000 đồng, ba đơn xác nhận. Thêm lượt giữ thứ tư quá hạn một phút. | Chỉ ba phòng chặn tồn, nhưng gợi ý tính bốn phòng, công suất 80% và giá 1.150.000 đồng. | Bỏ đơn hết hạn khỏi công suất gợi ý. Đối chiếu bốn trạng thái trong bảng bên dưới. Lượt hết hạn phải giống ba đơn xác nhận, công suất 60%, giá 1.000.000 đồng. |
| D02 | UC-28, UC-48. Cao · mở. 22/12 · ccedbb9 | Quan sát một lượt giữ trước và sau hạn ở trang khách và danh sách chủ cơ sở. Tải lại cả hai. | API chuyển PendingPayment sang Expired, số trống tăng từ 1/2 lên 2/2. Danh sách chủ vẫn mời nhận phòng. Chưa bấm nút nên chưa chứng minh nhận phòng sai. | Thống nhất trạng thái, tắt nhận phòng sau hạn. Kiểm tra phiên lễ tân và chủ. Đối chứng đơn đã xác nhận vẫn nhận phòng được. |
| D03 | Danh mục tỉnh. Cao · chờ đo lại. 17/12 · k6 | Tìm phòng công khai với 100 người dùng ảo, tách yêu cầu danh mục tỉnh. | p99 đạt 446,82 ms, vượt 400 ms dù lượt 12/12 đạt 213,66 ms. | Kiểm tra bộ nhớ đệm, chạy lại cùng tải. Lưu p99 riêng cho danh mục tỉnh và số lỗi 5xx. |
| D04 | Thông báo. Cao · chờ đo lại. 17/12 · k6 | Đo riêng khởi tạo kết nối và tham gia nhóm SignalR ở 50 rồi 100 người dùng ảo. | Thời gian vượt ngưỡng. Kiểm soát đúng chi nhánh chưa chứng minh tải đạt. | So lại từng mức tải trên cùng phiên bản theo ngưỡng trong kịch bản k6. Xác minh cả thời gian và phạm vi phát sự kiện. |
| E01 | WebApi. Môi trường · chờ đối chứng. 22/12 · ccedbb9 | Chạy ba ca RemoteCloudDatabaseProbeTests khi đích là PostgreSQL cục bộ thiếu lược đồ Staging. | Một ca sai tên cơ sở dữ liệu, hai ca 42P01 do thiếu bảng Tenants và AccessRoles. Lặp 187 ca khác thành công. | Tách khỏi bộ cục bộ. Chỉ kiểm tra lại ở môi trường thử có đủ lược đồ và phê duyệt. Lần lọc không xác nhận ba ca đã đạt. |
| R01 | UC-77. Rủi ro · chưa tái hiện. 22/12 · đọc mã | Chọn một hạng có doanh thu trong hai hạng rồi xuất theo kỳ. | Lệnh xuất chưa truyền hạng đã chọn. Chưa đối chiếu tệp. | So tổng tiền và phạm vi lọc giữa tệp và màn hình. Nếu chỉ xuất toàn cơ sở, công bố rõ phạm vi trước khi tải. |
| R02 | UC-73. Rủi ro · chưa tái hiện. 22/12 · đọc mã | Mở hai ca trùng thời gian trong cùng chi nhánh. Phát sinh một khoản tiền mặt ở ca A. | Mã đối chiếu dựa trên khung giờ chi nhánh, có nguy cơ ghi nhận nhầm ca. | Chốt quy tắc két chung hay riêng. Đối chiếu tiền và chứng từ khi đóng hai ca, bảo đảm không cộng trùng. |

Trong [báo cáo k6 ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md), thời gian p95 khi khởi tạo kết nối SignalR là 623,31 ms ở mức 50 người dùng ảo và 524,42 ms ở mức 100. Bước tham gia nhóm lần lượt mất 430 và 795 ms tại p95. Cả hai phép đo đều vượt ngưỡng của kịch bản cũng như ngưỡng cam kết M11. Việc kiểm soát quyền thành công chưa đủ để kết luận hệ thống đáp ứng tải.

Mỗi lần thử lại cần lưu môi trường, phiên bản, dữ liệu đầu vào, kết quả trước và sau, mã thay đổi và đường dẫn minh chứng. R01 và R02 là giả thuyết từ việc đọc mã. Chỉ chuyển thành lỗi xác nhận khi quan sát được sai lệch với quy tắc nghiệp vụ đã thống nhất.

### Thử nghiệm D01 với năm phòng cùng hạng

Nhóm dùng PostgreSQL 17.10 và giá gốc 1.000.000 đồng trên bản `ccedbb9`. Mỗi dòng dưới đây giữ nguyên ba đơn đã xác nhận và chỉ thay đổi trạng thái của lượt giữ thứ tư.

| Tình huống | Số phòng chặn tồn | Số phòng dùng để gợi ý giá | Công suất tính giá | Giá đề xuất |
|---|---:|---:|---:|---:|
| Chỉ ba đơn xác nhận | 3 | 3 | 60% | 1.000.000 đồng |
| Thêm lượt giữ đã hết hạn | 3 | 4 | 80% | 1.150.000 đồng |
| Thêm lượt giữ còn hiệu lực | 4 | 4 | 80% | 1.150.000 đồng |
| Thêm đơn đã hủy | 3 | 3 | 60% | 1.000.000 đồng |

Sau khi sửa, hàng đã hết hạn phải cho kết quả như hàng chỉ có ba đơn xác nhận. Hàng còn hiệu lực vẫn phải tính bốn phòng. Đây là cách kiểm tra việc sửa một trường hợp không làm mất tác dụng của lượt giữ hợp lệ.

## 5. Mã nguồn kiểm thử tự động

- [Kiểm tra hiệu lực ưu đãi](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/VoucherLifecycleTests.cs), [xử lý thông báo SePay](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/SepayWebhookTests.cs) và [phê duyệt hoàn tiền](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/RefundApprovalManagementTests.cs).
- [Cách ly doanh nghiệp và chi nhánh](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Isolation/MultiTenantBranchIsolationTests.cs) và [kiểm tra qua HTTP](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.WebApi.Tests/BookingHttpPipelineTests.cs).
- [Lưu và so sánh cơ sở](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.spec.ts) và [kịch bản giám sát](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/platform-monitoring.spec.ts).

---

[Danh mục báo cáo ngày 25/12](README.md)
