# BÁO CÁO TUẦN 11 — NGUYỄN KHÔI NGUYÊN

- **MSSV** 24TX810011
- **Đề tài 578** · LuxeStay Cloud
- **Thời gian** 17–25/12/2026 · Cập nhật ngày 24/12/2026
- **Nhánh** `feature/nguyen-week11-sus-a11y-retest-thesis`

## 1. Tóm tắt kết quả

Trong tuần 11, em tập trung xử lý lỗi tên truy cập của liên kết giám sát, chuẩn bị công cụ thu thập dữ liệu người dùng và biên soạn nội dung cho Báo cáo Hội đồng. Bản sửa đã qua kiểm thử cục bộ. Đến ngày tổng hợp, em chưa có kết quả quét lại bản sửa trên Staging hoặc phiếu khảo sát thực tế để báo cáo điểm SUS.

| Commit trên nhánh cá nhân | Sản phẩm |
|---|---|
| `3794ed0` | Sửa nhãn liên kết giám sát và thêm kiểm thử hồi quy |
| `378b83d` | Phiếu SUS, mã tạo Google Form và bảng tính điểm |
| `698d105` | Bảng ghi nhận thời gian tìm kiếm và giữ phòng |
| `3a409da` | Bản thảo đầu tiên gồm sáu mục kỹ thuật và phương pháp phân tích SUS |

## 2. Giao diện giám sát và độ bao phủ kiểm thử M18

### 2.1. Kết quả tích hợp của nhóm

Theo [phân công tuần 11](../team/KE-HOACH-CHI-TIET-TUAN-11.md#L157), em phụ trách phần giao diện giám sát và độ bao phủ kiểm thử frontend. Trên nhánh chung, commit `940c718` do Git ghi nhận tác giả GinNgo đã tích hợp giao diện và báo cáo M18. Các số liệu dưới đây trích từ lần nghiệm thu của nhóm.

Tại [trang giám sát](../../frontend/src/app/features/platform-monitoring/platform-monitoring.page.ts), SuperAdmin có thể kiểm tra sức khỏe dịch vụ, tra cứu lỗi theo CorrelationId qua bốn tầng, xem nhật ký tích hợp và duyệt thanh toán gói dịch vụ. Nhóm ghi nhận 19/19 kịch bản Playwright đạt trong [đợt nghiệm thu trên Staging](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

### 2.2. Kết quả Vitest

Theo [biên bản M18](COVERAGE-M18-FRONTEND-WEEK11.md), 1.208/1.208 ca kiểm thử đạt. Độ phủ dòng toàn frontend là 68,66%, thấp hơn ngưỡng tham chiếu 70% khoảng 1,34 điểm phần trăm. Độ phủ nhánh đạt 59,38%. Nhóm giám sát và đa ngôn ngữ đạt 89,27% độ phủ dòng. Nhóm đặt phòng nội bộ, phòng, thanh toán và buồng phòng đạt 55,63%, cần ưu tiên bổ sung kiểm thử. Các tỷ lệ này thuộc lần đo trước khi thêm ca hồi quy ở mục 3.

## 3. Kiểm tra WCAG 2.1 AA và sửa lỗi nhãn điều hướng M08

[Biên bản tuần 11](a11y/WCAG-21-AA-RETEST-WEEK11.md) ghi nhận số phần tử vi phạm tự động trên sáu màn hình cũ giảm từ 23 xuống 0. Còn 59 phần tử cần kiểm tra thủ công. Riêng trang giám sát trên Staging `sha-2db3912d01c5` có một lỗi `label-content-name-mismatch` theo tiêu chí 2.5.3.

Em đối chiếu [liên kết trong thanh điều hướng](../../frontend/src/app/layouts/admin-layout/admin-layout.ts#L472) với nội dung hiển thị và xác định tên truy cập thiếu phần “4-Tier”. Em bổ sung phần này vào thuộc tính aria-label, giữ nguyên nhãn dịch theo ngôn ngữ và thêm [ca hồi quy cho SuperAdmin](../../frontend/src/app/layouts/admin-layout/admin-layout.spec.ts#L346).

| Phạm vi xác minh | Kết quả |
|---|---|
| Chạy ca hồi quy với mã cũ | Ca mới thất bại đúng ở phần nhãn thiếu, 10 ca còn lại đạt |
| Chạy lại sau khi sửa | 11/11 ca trong bộ kiểm thử bố cục quản trị đạt |
| axe-core trên đoạn HTML cục bộ tiếng Việt và tiếng Anh | Quy tắc khớp nhãn đạt ở cả hai ngôn ngữ |
| Build Angular và .NET | Thành công |
| Kiểm thử backend | 922/1.203 ca đạt. 281 ca thất bại khi môi trường PostgreSQL kiểm thử ở cổng 5435 không phản hồi |

Cần quét lại toàn trang sau khi triển khai để cập nhật biên bản Staging. Kết quả cục bộ chưa đủ để xác nhận toàn bộ giao diện đạt WCAG 2.1 AA.

## 4. Chuẩn bị khảo sát SUS và đo KPI-01

Em đã chuẩn bị [kịch bản trải nghiệm và phiếu 10 câu](../../SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md), [mã tạo biểu mẫu](../../SUS-Nguyen-Week11/TaoPhieu.gs) và [bảng tính SUS](../../SUS-Nguyen-Week11/SUS-Week11.xlsx). Bảng tính nhận diện mã trùng, câu trả lời thiếu và điểm ngoài thang 1–5. Các trường hợp thử công thức được thực hiện trên bản sao riêng. File bàn giao chưa có phản hồi người thật.

[Phiếu quan sát KPI-01](../../SUS-Nguyen-Week11/KPI-01-Week11.xlsx) dùng cho khách đặt phòng trực tuyến. Người quan sát bấm giờ từ lúc khách nhập điều kiện tìm kiếm đến khi xuất hiện mã giữ chỗ ở trạng thái PendingPayment. Bảng tính xác định 179 và 180 giây đạt, 181 giây vượt ngưỡng. Lượt chưa hoàn thành được thống kê riêng. Tỷ lệ đạt trong bảng chỉ tính trên các lượt hoàn thành có thời gian hợp lệ.

## 5. Nội dung bàn giao cho Báo cáo Hội đồng

Em đã tách [bản thảo Hội đồng](BAN-THAO-HOI-DONG-TUAN-11-NGUYEN-KHOI-NGUYEN.md) để nhóm trưởng có thể ghép từng mục vào báo cáo chung. Sáu mục kỹ thuật gồm tối ưu danh mục tỉnh, thử tải tìm kiếm, kiểm thử SignalR, biểu đồ và đề xuất giá, độ bao phủ frontend và khả năng tiếp cận. Mục SUS mới có phương pháp và bảng tổng hợp trống.

Hai giới hạn cần giữ khi ghép báo cáo là p99 của API danh mục tỉnh ngày 17/12 vượt ngưỡng 400 ms và 25.544 phiên WebSocket là tổng tích lũy qua hai lần chạy với mức tải cao nhất 100 người dùng ảo.

## 6. Việc còn lại

1. Thống nhất câu chữ với Tân, tạo và kiểm tra Google Form, mời ít nhất 5 người thuộc nhóm khách đặt phòng và quản lý. Đối chiếu mã ẩn danh để tránh trùng người tham gia.
2. Phối hợp với Tân thu đủ ít nhất 10 phiếu SUS và đo ít nhất 10 lượt KPI-01 toàn nhóm. Bổ sung kết quả, số lượt chưa hoàn thành và nhận xét vào báo cáo.
3. Đẩy nhánh, tạo pull request và kiểm tra lại trang giám sát sau triển khai. Chạy lại các ca backend khi PostgreSQL kiểm thử sẵn sàng.
4. Chuyển bản thảo cho An, rà soát trích dẫn và đối chiếu kết quả kiểm tra trùng lặp của bản ghép với ngưỡng tối đa 20%.

## 7. Tài liệu minh chứng

- [Kế hoạch và danh mục bàn giao tuần 11](../team/KE-HOACH-CHI-TIET-TUAN-11.md#L285)
- [Bộ câu hỏi SUS nhóm vận hành để đối chiếu với Tân](uat/SUS-OPERATIONS-WEEK10.md)
- [Kết quả thử tải SignalR và tìm kiếm ngày 17/12](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md)
