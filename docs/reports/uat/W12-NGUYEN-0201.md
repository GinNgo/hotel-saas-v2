# Tuần 12 · Đối chiếu bản tích hợp ngày 02/01/2027

**Chưa đóng tuần 12.** Bản mã [4a75cb9](https://github.com/GinNgo/hotel-saas-v2/commit/4a75cb92000eccd6367c46f36ee411a660aa58b7) chạy trên máy phát triển, dùng PostgreSQL riêng. [Số đo và phạm vi chạy](W12-0201-LOCAL.json). Không gộp dữ liệu Staging ngày 01/01, điểm rubric và tỷ lệ ca kiểm thử.

## Nguyễn Khôi Nguyên · 24TX810011

| Việc | Đã làm | Còn thiếu để nghiệm thu |
|---|---|---|
| K6 Linux | Chạy scripts/load-tests/public-search.k6.js bằng grafana/k6:1.5.0, TEST_TIER=smoke, AI_SMART_SEARCH=false. API cục bộ có 48 cơ sở, 194 phòng. 5 người dùng ảo trong 30 giây: 50 lượt tìm, 300/300 kiểm tra đạt, 0/101 lỗi HTTP, 0/50 bị giới hạn. p95 tìm phòng 427,04 ms, p99 434,99 ms. | Ngưỡng đạt ở tải nhẹ, có truy vấn trả về 0 kết quả. Không thay stress 50/100 người dùng, không so tốc độ giữa hai máy. Cần môi trường thử được phép, ghi SHA máy chủ, phân bố dữ liệu và thử lại. |
| Khả năng tiếp cận | Chromium + axe trên /platform-monitoring, tài khoản SuperAdmin: tiếng Việt/Anh × sáng/tối × 1440×980/375×812. 8/8 không báo vi phạm và không tràn ngang tài liệu; nhãn có khoảng trắng trước 4-Tier. Đã sửa nhãn tự làm mới ở Dọn phòng và tương phản hai nhãn Gói dịch vụ; quét lại hai trang với chủ cơ sở ở 1420×1000. | Kiểm tra bàn phím, thứ tự focus, trình đọc màn hình, trạng thái mất dữ liệu và đối chiếu trên Staging. Quét tự động không chứng nhận WCAG toàn sản phẩm. |
| KPI-01 và SUS | [Mở phiếu ngoại tuyến](week12-manual/index.html) từ bản tải về. Dùng mã người tham gia ẩn danh. | Ít nhất 10 lượt tìm → giữ phòng PendingPayment, mục tiêu ≤180 giây; ghi cả thất bại. Nguyên thu ít nhất 5 khách/quản lý, cùng Tân đủ ≥10 người khác nhau, đủ 10 câu mỗi phiếu. Báo số mẫu, trung bình và độ lệch chuẩn; không điền mẫu giả. |
| Báo cáo, slide | Bổ sung số liệu tách theo môi trường, [báo cáo cá nhân](../BAO-CAO-TUAN-12-NGUYEN-KHOI-NGUYEN-24TX810011.md) và [slide](../SLIDE-TUAN-12-NGUYEN.html). | Ghép kết quả thật, chuyển An tổng hợp. Chưa có cơ sở công bố SUS hoặc thời gian người thật. |

Một lần thử ban đầu trên Windows khi chưa có dữ liệu cơ sở cho p95 **990,62 ms**, quá ngưỡng 800 ms; số kết quả luôn bằng 0. Lần Linux ở trên dùng bộ dữ liệu khác, không phải bằng chứng đã tối ưu hiệu năng.

## Phần mềm: việc đã chứng minh và việc cần thử

- Build Angular production và 1.817/1.817 kiểm thử (126 tệp) đạt; môi trường mô phỏng không vẽ canvas. Backend chọn lọc 90 Application và 4 WebApi đạt. Không cộng lại các lần chạy trùng nhau. Theo dõi kiểm tra toàn bộ tại [PR #121](https://github.com/GinNgo/hotel-saas-v2/pull/121).
- **Nhận → trả → dọn:** giờ trả thực tế lưu ở Rooms.LastCheckOutAtUtc. Phòng sạch nhưng còn đệm bị từ chối với 409 ERR_ROOM_TURNOVER. Kiểm thử HTTP sau đó lùi mốc trả trên duy nhất phòng thử và nhận lại thành công. Không phải phép đo theo thời gian thực phút 29/30. Cần kiểm tra cả trường hợp đệm dài hơn 30 phút. Migration 20270101063800_RoomLastCheckOut thêm cột nullable, không hồi điền giờ trả cũ. Sao lưu và kiểm tra các phòng vừa trả khi chuyển phiên bản.
- **Monitoring, AI:** trang giám sát có dữ liệu API; chưa truy vết cùng yêu cầu xuyên bốn tầng trên VPS. Trợ lý có luồng SSE và lọc phòng trong thời gian đệm. Chưa xác minh nhà cung cấp Gemini trực tiếp; trả lời dự phòng không được tính thay.
- **Timeline, đặt phòng:** đã mở Rooms, Reservations và Housekeeping bằng tài khoản chủ cơ sở. Cần kiểm thử liên tiếp từ đặt đến dọn trên cùng bản triển khai, đổi chi nhánh và tranh chấp phòng cuối. Không coi việc mở trang là giao dịch thành công.
- **Gói, hợp đồng:** tách hiệu lực gói, trạng thái hóa đơn và hợp đồng. Cần đối soát IPN trùng, gia hạn và hạn mức ở quản trị và cơ sở; chưa gọi cổng thanh toán thật.
- **Tài khoản, RBAC:** danh mục trang tenant tại frontend/src/app/tenant-pages.ts dùng cho route và menu. Bộ quyền quyết định trang được phép hiện. Mã quyền mới không tự sinh màn hình. Khi bổ sung chức năng phải triển khai component, khai báo trang, kiểm tra quyền API và kiểm thử URL trực tiếp, đổi vai trò và chi nhánh.
- **Rubric:** mốc tham khảo cũ 49/70 điểm có thể đánh giá; chưa đủ cơ sở chấm phần còn lại, không quy đổi thành tỷ lệ hoàn thiện sản phẩm.
