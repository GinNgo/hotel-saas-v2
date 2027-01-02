# Tuần 12 · Nguyễn Khôi Nguyên · 24TX810011

> **Cập nhật 02/01/2027:** [Kết quả trên bản tích hợp, danh sách kiểm tra và phiếu KPI-01/SUS](uat/W12-NGUYEN-0201.md). k6 Linux cục bộ: p95 427,04 ms, p99 434,99 ms ở 5 người dùng ảo. Axe Monitoring: 8 cấu hình không báo vi phạm. Chưa có số liệu người thật. Các kết quả Staging bên dưới giữ nguyên theo ngày đo.


Đề tài 578 · Ngày 01/01/2027 · [Phân công mục 5.2](BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md#52-nguyễn-khôi-nguyên) · [Slide trình bày](SLIDE-TUAN-12-NGUYEN.html)

## Tìm phòng công khai trên Staging

Em chạy [kịch bản tìm phòng](../../scripts/load-tests/public-search.k6.js) từ mã nguồn `3c4e32a` trên Linux với k6 v2.4.0, đích `https://luxustay.duckdns.org`. SHA này xác định phiên bản kịch bản. Chưa xác minh phiên bản máy chủ.

```sh
k6 run -e TEST_TIER=smoke scripts/load-tests/public-search.k6.js
```

[Đầu ra k6](load-tests/public-search-smoke-linux-2027-01-01.txt) ghi nhận 50 lượt tìm phòng, 101 yêu cầu HTTP, 0 lỗi HTTP, 0 lượt tìm bị giới hạn và 300/300 kiểm tra đạt. Bảng dùng số hiển thị trong đầu ra k6.

| Phép đo | p95 | p99 | Ngưỡng p95 / p99 |
|---|---:|---:|---:|
| Danh mục tỉnh, 5 VU trong 30 giây | 67,91 ms | 187 ms | 200 / 400 ms |
| Tìm phòng, 5 VU trong 30 giây | 270,84 ms | 394,56 ms | 800 / 1.500 ms |
| [Tìm phòng ngày 17/12](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md), stress 100 VU trong 5 phút | 361,91 ms | 670,58 ms | 800 / 1.500 ms |

Cả hai lần đo tìm phòng đều đạt ngưỡng tương ứng. Khác biệt về tải, thời lượng và đường truyền khiến hai lần đo chưa đủ để kết luận hệ thống nhanh hơn. Mẫu 50 lượt đặc biệt nhạy với một vài phản hồi chậm khi tính p99. Cần chạy cùng cấu hình stress trong khung giờ nhóm thống nhất. Đợt này chưa đo lại SignalR, nên các ngưỡng negotiate và join chưa đạt ngày 17/12 vẫn còn mở.

## Khả năng tiếp cận trang giám sát

[Tuần 11](a11y/WCAG-21-AA-RETEST-WEEK11.md) ghi nhận tên truy cập thiếu phần “4-Tier”. Em bổ sung vào [Playwright](../../frontend/e2e/platform-monitoring.spec.ts) bước đối chiếu tên truy cập mà trình duyệt tính với cả nhãn dịch và huy hiệu hiển thị trên liên kết. Đây là kiểm tra tập trung vào WCAG 2.5.3.

Kiểm thử cục bộ ngày 01/01/2027 đạt 16/16 ca trong `admin-layout.spec.ts`, gồm ca kiểm tra nhãn 4-Tier. Playwright nhận diện đủ hai ca của trang giám sát khi chạy `--list`.

### Quét Staging ngày 01/01/2027

Đăng nhập SuperAdmin trên Chrome headless, mở `/platform-monitoring` tiếng Việt ở trạng thái mặc định. Dùng axe-core 4.14.1 với các nhóm wcag2a, wcag2aa, wcag21a và wcag21aa.

| Khung nhìn | Quy tắc đạt | Vi phạm | Incomplete | Chiều rộng nội dung |
|---|---:|---:|---:|---:|
| 1365 × 900 | 33 | 1 | 0 | 1365 px |
| 375 × 812 | 32 | 0 | 0 | 375 px |

Cả hai có một h1 hiển thị. Trên desktop, axe báo `label-content-name-mismatch` tại liên kết “Truy vết 4 tầng 4-Tier”. Chrome tính đúng tên truy cập nhưng textContent là “Truy vết 4 tầng4-Tier” vì CSS tạo khoảng cách giữa hai span. Kiểm tra tên truy cập riêng lẻ đã bỏ sót lỗi này.

Trong phiên đối chứng, thêm một dấu cách trước 4-Tier trong DOM, giữ nguyên aria-label và chạy lại riêng quy tắc trên. Số vi phạm giảm từ 1 xuống 0. Bản sửa cục bộ thêm khoảng trắng và kiểm tra cả văn bản DOM lẫn tên truy cập. Cần quét lại bản triển khai mới trước khi đóng lỗi. Kết quả tự động chưa bao gồm đánh giá thủ công bằng bàn phím và trình đọc màn hình.

## SUS và KPI-01

Chưa nhận được dữ liệu ẩn danh để tính kết quả. [Kịch bản và quy tắc chấm](../../SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md) dùng chung với tuần 11. Lưu bản nhập liệu ngoài Git.

| Chỉ tiêu | Thu thập và báo cáo |
|---|---|
| [SUS](../../SUS-Nguyen-Week11/SUS-Week11.xlsx) | Nguyên phụ trách ít nhất 5 khách hoặc quản lý. Đối chiếu mã với Tân để toàn nhóm có ít nhất 10 người khác nhau. Loại phiếu thiếu, kiểm tra trùng và báo số phiếu hợp lệ, trung bình, độ lệch chuẩn mẫu. |
| [KPI-01](../../SUS-Nguyen-Week11/KPI-01-Week11.xlsx) | Quan sát ít nhất 10 lượt toàn nhóm sau khi xin phép. Bắt đầu từ thao tác nhập điều kiện tìm kiếm đầu tiên, dừng khi có mã giữ chỗ và trạng thái PendingPayment. Báo riêng số lượt ≤180 giây, quá hạn và chưa hoàn thành. |

Thời gian API chỉ phản ánh một phần hành trình đặt phòng. Không dùng 50 lượt tìm kiếm tự động làm mẫu KPI-01.
