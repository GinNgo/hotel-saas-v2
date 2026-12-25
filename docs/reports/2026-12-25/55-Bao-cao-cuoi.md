# Mục 55 · Báo cáo cuối kỳ đề tài 578

[Bản PDF · 98 trang · 4,77 MB](578_24TX810001_24TX810011_24TX810025_BaoCao.pdf) · [Bản Word để chỉnh sửa](578_24TX810001_24TX810011_24TX810025_BaoCao.docx) · [Danh mục hồ sơ](README.md)

**Hạn nộp 09:54 ngày 26/12/2026 (giờ Việt Nam).** Bản này đang chờ giảng viên hướng dẫn xác nhận.

**Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web**

Sản phẩm LuxeStay Cloud · Giảng viên hướng dẫn Huỳnh Xuân Phụng

Nhóm Ngô Võ Tuấn An (24TX810001), Nguyễn Khôi Nguyên (24TX810011), Trần Trọng Tân (24TX810025).

Báo cáo có tổng cộng 98 trang, tính cả hai bìa, phần đầu, 9 chương, 18 tài liệu tham khảo và các phụ lục A–L. Bảng D.1 liên kết 27 yêu cầu với 73 ca sử dụng. Báo cáo đối chiếu [mã nguồn ccedbb9](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99) với quy trình đặt phòng, kiểm soát quyền, vận hành và thanh toán. Chương 6 ghi lại sai lệch khi giữ chỗ hết hạn. Chương 8 trình bày kịch bản đánh giá, tách kết quả kỹ thuật khỏi dữ liệu người dùng chưa thu thập.

## Phụ lục L · Bản Staging ngày 25/12/2026

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium.

[CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750) trên `f5653e52` ghi nhận [1.455/1.455 ca Frontend trong 111 tệp](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662525113) và [1.461 ca Backend đạt, một ca bỏ qua, không có lỗi](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662524856). Nhóm tính riêng ca bỏ qua.

## Tài liệu đối chiếu

- [Bảng truy vết 73 ca sử dụng của Phụ lục D](33A-Truy-vet.md)
- [Kết quả kiểm thử và các lỗi cần kiểm tra lại](35-Kiem-thu.md)
- [Kịch bản thực nghiệm và mẫu phiếu SUS](37A-Phieu-thu.md)
- [Danh mục 18 tài liệu tham khảo](38-Tai-lieu-tham-khao.md)
