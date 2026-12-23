# Tuần 11 | Bản thảo đóng góp cho Báo cáo Hội đồng

**Nguyễn Khôi Nguyên · 24TX810011 · Đề tài 578 · LuxeStay Cloud**

Phạm vi theo [phân công tuần 11, mục 5.4](../team/KE-HOACH-CHI-TIET-TUAN-11.md#L182). Các mục 1–6 tổng hợp kết quả đã có minh chứng. Mục 7 trình bày phương pháp phân tích trong khi chờ phản hồi thực tế.

## 1. Thiết kế và tối ưu tìm kiếm theo 34 tỉnh, thành phố

Khi đặt phòng, khách chọn điểm đến từ danh mục 34 tỉnh, thành phố. Hệ thống dùng mã tỉnh để tìm cơ sở lưu trú theo ngày đến, thời gian lưu trú và số khách. Hai bước có đặc điểm khác nhau. Danh mục địa lý được nhiều người dùng tra cứu giống nhau, còn kết quả tìm phòng phụ thuộc vào điều kiện của từng lượt tìm. Vì vậy, nhóm tối ưu riêng bước trả danh mục và đo thời gian của từng API.

Ở bước trả danh mục, bộ điều khiển lấy danh sách tỉnh từ dịch vụ địa điểm. Lần đầu gặp một cặp đối tượng danh sách và cấu hình tuần tự hóa, hệ thống chuyển phản hồi thành chuỗi byte JSON mã hóa UTF-8. Các yêu cầu sau dùng lại chuỗi byte khi cả hai đối tượng vẫn giữ nguyên. Cách này giảm số lần chuyển cùng một danh sách sang JSON. Khi dịch vụ thay danh sách bằng một đối tượng mới, hệ thống tạo phản hồi tương ứng. Cơ chế này đòi hỏi dịch vụ tránh thay đổi nội dung tại chỗ trên đối tượng đã lưu.

Phạm vi lưu đệm chỉ gồm danh mục tỉnh. Kết quả đo API này được tách khỏi thời gian truy vấn cơ sở lưu trú để đánh giá mức cải thiện mà khách có thể nhận thấy ở từng bước.

**Minh chứng** · [Mã xử lý danh mục tỉnh](../../backend/src/HotelSaas.WebApi/Controllers/LocationsController.cs#L47) · [Kịch bản tìm kiếm công khai](../../scripts/load-tests/public-search.k6.js)

## 2. Thực nghiệm tìm kiếm công khai và tìm kiếm bằng AI

### 2.1. Tìm kiếm theo tỉnh

Trong mỗi vòng lặp, k6 kiểm tra danh mục có đủ 34 phần tử, chọn ngẫu nhiên một mã tỉnh và gửi yêu cầu tìm kiếm có phân trang. Nhóm đo hai mức tải trên Staging, tối đa 50 người dùng ảo trong bài thử 6 phút và 100 người dùng ảo trong bài thử 5 phút. Bảng dưới ghi độ trễ tính bằng mili giây. Cột p95 và p99 biểu thị các phân vị thứ 95 và 99 trong từng lượt chạy.

| Ngày đo và điều kiện | Danh mục p95 | Danh mục p99 | Tìm phòng p95 | Tìm phòng p99 |
|---|---:|---:|---:|---:|
| 12/12/2026 · 100 người dùng ảo, trước tối ưu | 265,52 | 510,54 | 257,47 | 462,05 |
| 12/12/2026 · 100 người dùng ảo, sau tối ưu | 54,09 | 213,66 | 292,29 | 376,89 |
| 17/12/2026 · 100 người dùng ảo, bản 776a48088e28 | 185,44 | 446,82 | 361,91 | 670,58 |
| Ngưỡng của kịch bản | < 200 | < 400 | < 800 | < 1.500 |

Trong hai lần đo cùng ngày 12/12, p95 của danh mục giảm 79,6% và p99 giảm 58,2%. Ở cùng mức tải, p95 tìm phòng tăng từ 257,47 lên 292,29 ms. Kết quả cho thấy lợi ích đo được tập trung ở bước lấy danh mục. Bài thử 50 người dùng ảo sau tối ưu ghi nhận p95 danh mục 112,98 ms và p95 tìm phòng 106,47 ms. Nhóm chưa lưu được mã phiên bản trước tối ưu và số đo đối chứng ở mức 50 người dùng ảo.

Ngày 17/12, kịch bản đạt 5 trong 6 ngưỡng. **P99 danh mục vượt giới hạn 46,82 ms**. Kết quả ngày 12/12 vì vậy chưa chứng minh được khả năng duy trì độ trễ dưới ngưỡng qua các lần triển khai. Để xác định nguyên nhân, cần chạy lặp lại trên cùng phiên bản và đối chiếu các yêu cầu chậm với số liệu tài nguyên máy chủ cùng thời điểm.

Giới hạn tần suất theo địa chỉ IP cũng ảnh hưởng đến cách đọc kết quả. Ngày 17/12, trong 7.731 yêu cầu tìm phòng, có 7.131 yêu cầu nhận HTTP 429 (92,24%) và 600 yêu cầu nhận HTTP 200. Kịch bản chấp nhận phản hồi giới hạn tần suất đúng quy định. Vì thế, tỷ lệ lỗi HTTP 0% theo cấu hình k6 vẫn đi kèm tỷ lệ lớn yêu cầu không nhận được danh sách phòng. Khi đánh giá năng lực phục vụ, cần báo cáo riêng số truy vấn trả dữ liệu thành công.

### 2.2. Tìm kiếm bằng AI

Ngày 12/12, nhóm chạy thử trong 30 giây với 5 người dùng ảo, mỗi người gửi tối đa một yêu cầu AI. Cả 5 yêu cầu trả HTTP 200 và đúng cấu trúc danh sách cơ sở lưu trú. Thời gian trung bình là 1,24 giây, trung vị 1,21 giây và p95 là 1,40 giây. Với năm quan sát, kết quả chỉ xác nhận luồng yêu cầu và phản hồi trong điều kiện thử. Nhóm chưa đo độ phù hợp của kết quả với ý định tìm kiếm, chưa ghi nhận việc sử dụng cơ chế dự phòng và chưa đánh giá tải cao cho dịch vụ AI.

**Minh chứng** · [Đối chứng ngày 12/12](load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) · [Thử nghiệm AI, mục 2.4](BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md) · [Đo lại ngày 17/12](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md)

## 3. Kiểm thử kết nối và phân quyền SignalR

Để kiểm tra người dùng có thể nhận thông báo đúng phạm vi chi nhánh hay không, nhóm mô phỏng quá trình thương lượng kết nối, mở WebSocket và yêu cầu tham gia nhóm thông báo qua JoinProperty. Với tài khoản chỉ được phép truy cập một chi nhánh, kịch bản còn thử tham gia chi nhánh khác thuộc cùng khách hàng doanh nghiệp. Cách bố trí này kiểm tra giới hạn quyền bên trong một doanh nghiệp có nhiều cơ sở.

| Chỉ số ngày 17/12/2026 | Tải 50 người dùng ảo | Tải 100 người dùng ảo |
|---|---:|---:|
| Số phiên WebSocket ghi nhận | 11.588 | 13.956 |
| Số vòng lặp hoàn tất | 11.587 | 13.951 |
| Tỷ lệ kết nối thành công theo k6 | 99,98% | 99,98% |
| Yêu cầu vào sai chi nhánh bị chặn / số lần thử | 11.585 / 11.585 | 13.948 / 13.948 |

**25.544 là tổng số phiên tích lũy qua hai lần chạy.** Mỗi người dùng ảo có thể mở nhiều phiên kế tiếp nhau. Mức tải đồng thời cao nhất được cấu hình là 100 người dùng ảo. Trong 25.533 lần kiểm tra quyền truy cập sai chi nhánh, hệ thống từ chối toàn bộ yêu cầu. Mẫu số của phép kiểm tra quyền chỉ gồm các lần kịch bản thực sự thực hiện thao tác đó. Kết quả này giới hạn ở thao tác tham gia nhóm đã thử, chưa bao quát mọi đường truyền dữ liệu của ứng dụng.

**Minh chứng** · [Kịch bản SignalR](../../scripts/load-tests/signalr-hub.k6.js) · [Biên bản và cách tính các chỉ số](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md) · [Dữ liệu tải 50](load-tests/signalr-summary-load-2026-12-17.json) · [Dữ liệu tải 100](load-tests/signalr-summary-stress-2026-12-17.json)

## 4. Biểu đồ doanh thu và kiểm soát đề xuất giá

Người quản lý cần đối chiếu doanh thu với công suất phòng trong cùng kỳ. Trên Dashboard và Reports, nhóm dùng Chart.js để biểu diễn doanh thu bằng cột và công suất bằng đường. Hai đại lượng dùng trục riêng vì khác đơn vị. Khi công suất tăng nhưng doanh thu ít thay đổi, người quản lý có thể xem thêm cơ cấu nguồn đặt phòng và thanh toán trước khi đánh giá nguyên nhân. Mỗi biểu đồ có nhãn mô tả và bảng dữ liệu để người dùng tra cứu giá trị cụ thể mà không cần dựa vào màu sắc hoặc thao tác trỏ chuột.

Trên trang Rates, người quản lý chọn ngày và xem đề xuất giá cho từng hạng phòng. Hộp thoại xác nhận cho phép so sánh giá hiện tại với giá đề xuất trước khi áp dụng. Nếu hủy, giao diện xóa lựa chọn đang chờ. Khi người dùng xác nhận, giao diện kiểm tra quyền thao tác, cơ sở đang chọn và trạng thái xử lý để tránh gửi lặp. Yêu cầu cập nhật gồm hạng phòng, giá mỗi đêm, thời hạn hiệu lực và lý do điều chỉnh theo chiến lược được đề xuất.

Quy trình này giữ quyết định thay đổi giá ở người quản lý. Để lượng hóa tác động lên doanh thu, cần thêm dữ liệu đối chứng theo mùa, công suất và loại phòng. Các minh chứng hiện có mô tả chức năng giao diện và quy trình xác nhận.

**Minh chứng** · [Biểu đồ và bảng dữ liệu](../../frontend/src/app/shared/components/revenue-charts/revenue-charts.component.ts) · [Xác nhận và áp dụng giá](../../frontend/src/app/features/rates/rates.page.ts#L1833)

## 5. Độ bao phủ kiểm thử giao diện M18

Trong lần đo tuần 11 bằng Vitest và V8 Coverage, 1.208 ca kiểm thử thuộc 93 tệp đều đạt. Để xác định phần mã còn thiếu kiểm thử, nhóm đối chiếu số phần tử được thực thi với tổng số phần tử mà công cụ đưa vào phép đo.

| Đơn vị đo | Đã thực thi | Tổng số | Độ bao phủ |
|---|---:|---:|---:|
| Dòng mã | 26.317 | 38.329 | 68,66% |
| Câu lệnh | 32.187 | 49.329 | 65,24% |
| Nhánh điều kiện | 13.050 | 21.977 | 59,38% |
| Hàm | 3.038 | 5.642 | 53,84% |

Bảng giữ nguyên tỷ lệ của biên bản M18. Nếu làm tròn trực tiếp từ số đếm đến hai chữ số thập phân, độ phủ câu lệnh là 65,25% và độ phủ hàm là 53,85%. Chênh lệch 0,01 điểm phần trăm ở mỗi chỉ số không ảnh hưởng đến đánh giá theo ngưỡng.

Ba trong bốn nhóm chức năng đạt ngưỡng tham chiếu 70% cho cả dòng mã và câu lệnh. Độ phủ dòng lần lượt là 89,27% ở giám sát nền tảng và đa ngôn ngữ, 82,73% ở đặt phòng công khai và VietQR, 75,15% ở xác thực và kiểm soát truy cập. Nhóm đặt phòng nội bộ, phòng, thanh toán và buồng phòng chỉ đạt 55,63%.

Xét toàn bộ giao diện, độ phủ dòng thấp hơn mốc 70% là 1,34 điểm phần trăm. Khoảng cách giữa tỷ lệ ca kiểm thử đạt và độ phủ mã cho thấy vẫn còn các tình huống chưa được thực thi. Nên ưu tiên bổ sung ca kiểm thử cho các nhánh xử lý lỗi, dữ liệu trống và thao tác bị từ chối trong nhóm có độ phủ thấp nhất.

**Minh chứng** · [Biên bản M18 Frontend và phạm vi từng nhóm](COVERAGE-M18-FRONTEND-WEEK11.md)

## 6. Đánh giá khả năng tiếp cận theo WCAG 2.1 AA

Nhóm dùng axe-core 4.14.1 trên Chromium để kiểm tra lại Dashboard, Reports, Rates, Room Types, Promotions và trang đặt phòng công khai. Trên Staging phiên bản 2db3912d01c5, số phần tử bị báo lỗi tự động trên sáu màn hình giảm từ 23 xuống 0. Trong số lỗi ban đầu, 7 phần tử có độ tương phản thấp và 16 phần tử có tên truy cập không khớp nhãn hiển thị.

Công cụ vẫn đánh dấu 59 phần tử cần đánh giá thủ công, gồm 57 trường hợp tương phản và 2 nhãn ở trang đặt phòng công khai. Kết quả quét chưa đủ để xác nhận toàn bộ giao diện tuân thủ WCAG 2.1 AA. Cần kiểm tra trực tiếp các trường hợp chưa kết luận và thao tác bàn phím trong hộp thoại.

Trên màn hình giám sát bổ sung, lần quét Staging phát hiện một lỗi ở liên kết điều hướng. Nhãn nhìn thấy gồm “Giám sát 4 tầng” và “4-Tier”, trong khi tên truy cập chỉ chứa phần đầu. Sự khác biệt này có thể gây khó khăn cho người dùng điều khiển bằng giọng nói khi đọc nguyên văn nhãn.

Bản sửa cục bộ tại commit `3794ed0` bổ sung “4-Tier” vào tên truy cập. Ca kiểm thử hồi quy tái hiện lỗi trên mã cũ và đạt sau khi sửa, cùng 10 ca còn lại của bố cục quản trị. Kết quả này xác nhận thay đổi ở phạm vi thành phần. Trạng thái lỗi trên Staging vẫn chờ quét lại sau khi triển khai.

**Minh chứng** · [Đánh giá tuần 10](a11y/WCAG-21-AA-AUDIT-WEEK10.md) · [Tái kiểm định tuần 11](a11y/WCAG-21-AA-RETEST-WEEK11.md) · [Kiểm thử hồi quy](../../frontend/src/app/layouts/admin-layout/admin-layout.spec.ts#L346)

## 7. Phương pháp và khung phân tích SUS M05

**Trạng thái dữ liệu** — Chưa có bộ phản hồi người thật được xác minh để tính điểm. Các ô “Chờ dữ liệu” không mang giá trị 0.

Nhóm dự kiến thu tối thiểu 10 phiếu từ những người tham gia khác nhau. Nguyên phụ trách ít nhất 5 người trải nghiệm đặt phòng trực tuyến hoặc quản lý doanh thu. Tân phụ trách nhóm vận hành. Mỗi người hoàn thành một phiếu 10 câu sau khi trải nghiệm. Nhóm sử dụng mã ẩn danh để đối chiếu và loại phiếu trùng, thiếu câu hoặc có điểm ngoài thang số nguyên từ 1 đến 5.

Với câu lẻ, lấy điểm trả lời trừ 1. Với câu chẵn, lấy 5 trừ điểm trả lời. Cộng 10 giá trị đã điều chỉnh và nhân 2,5 để thu được điểm SUS của mỗi người trên thang 0–100. Điểm cao hơn biểu thị mức độ dễ sử dụng được cảm nhận tốt hơn. Điểm này khác với tỷ lệ hoàn thành thao tác đúng thời gian ở KPI-01.

| Nhóm trải nghiệm | Số phiếu hợp lệ | Điểm trung bình / 100 | Độ lệch chuẩn mẫu |
|---|---:|---:|---:|
| Khách đặt phòng trực tuyến | Chờ dữ liệu | Chờ dữ liệu | Chờ dữ liệu |
| Quản lý khách sạn hoặc doanh thu | Chờ dữ liệu | Chờ dữ liệu | Chờ dữ liệu |
| Lễ tân, thu ngân và buồng phòng | Chờ dữ liệu | Chờ dữ liệu | Chờ dữ liệu |
| Toàn bộ người tham gia | Chờ dữ liệu | Chờ dữ liệu | Chờ dữ liệu |

Khi khóa số liệu, tính trung bình trực tiếp từ từng phiếu hợp lệ để mỗi người có trọng số như nhau. Chỉ tính độ lệch chuẩn mẫu cho nhóm có ít nhất hai phiếu. Đối chiếu trung bình chung với mục tiêu 80/100 của đề tài và mốc tham chiếu 68/100 trong kế hoạch. Báo cáo số phiếu bị loại cùng lý do. Với các câu có điểm điều chỉnh trung bình thấp nhất, đối chiếu góp ý ẩn danh và ghi chú quan sát để xác định thao tác cần cải thiện. Do quy mô mẫu nhỏ, kết luận cần giới hạn trong nhóm đã trải nghiệm.

**Minh chứng** · [Bộ câu hỏi và cách chấm](uat/SUS-OPERATIONS-WEEK10.md) · [Kịch bản khách và quản lý](../../SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md) · [Bảng tính SUS](../../SUS-Nguyen-Week11/SUS-Week11.xlsx) · [Bảng quan sát KPI-01](../../SUS-Nguyen-Week11/KPI-01-Week11.xlsx)
