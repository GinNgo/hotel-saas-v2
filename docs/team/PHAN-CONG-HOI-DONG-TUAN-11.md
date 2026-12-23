# Phân công viết Báo cáo Hội đồng · Tuần 11

Đề tài 578 · LuxeStay Cloud · Cập nhật ngày 24/12/2026

**Cả nhóm viết chung theo chủ đề.** An ghép 9 chương theo Mẫu 5. Mỗi người rà lại chức năng mình từng làm và chỉ bổ sung chỗ còn thiếu hoặc sai.

**Nguyên đã gửi đủ 7 mục của [phần 5.4](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md#L182-L185) trong [PR #88](https://github.com/GinNgo/hotel-saas-v2/pull/88).** Phần SUS mới có phương pháp và bảng mẫu, còn chờ số liệu thực tế. Đề xuất Nguyên kiểm tra thêm hai đoạn về **Live Quote tại quầy** và **Room Timeline** ở dưới. Năm chức năng còn lại đã có mô tả trong bản chung.

## Phân công theo kế hoạch

- **[Ngô Võ Tuấn An · Mục 4.3](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md#L131-L135)** ghép bản chính, đối chiếu số liệu với minh chứng, rà trích dẫn và kiểm tra độ trùng lặp. An phụ trách phần máy chủ của hệ thống giám sát.
- **[Nguyễn Khôi Nguyên · Mục 5.4](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md#L182-L185)** viết về tìm kiếm theo 34 tỉnh, thử tải k6, SignalR, biểu đồ doanh thu, đề xuất giá có người xác nhận, độ phủ kiểm thử giao diện, WCAG và phân tích SUS. Nguyên rà giao diện giám sát.
- **[Trần Trọng Tân · Mục 6.3](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md#L234-L236)** viết về vận hành, kiểm thử đầu cuối bằng Playwright, nghiệm thu với người dùng, thời gian thao tác và độ chính xác tồn phòng. Tân tổng hợp dữ liệu khảo sát của cả nhóm và chuyển [phần đã soạn](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md#L204-L208) cho An.

[Kế hoạch tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-10.md#L1104) giao An phối hợp với nhóm làm khung. [Báo cáo tuần 10, mục 5.2](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md#L316-L335) phân công cho tuần sau. [Bàn giao tuần 2](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-3.md#L15) đã ghi nhận Nguyên thực hiện Walk-in, Live Quote và Timeline.

## Bảy chức năng cần đối chiếu

Số trang dưới đây là số in trong bản Hội đồng mục 55, đối chiếu [mã nguồn ngày 22/12](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99). Có thể tìm bằng mã UC nếu số trang thay đổi khi ghép. Mỗi mục phân biệt phần đã viết với việc cần kiểm tra thêm.

### Hai phần đề xuất Nguyên bổ sung

1. **Live Quote** · Trang 95, UC-26 có bước báo giá khi lễ tân lập đơn. Bổ sung thời điểm cần tính lại giá. UC-43 ở trang 104 mô tả báo giá cho khách trực tuyến. [Xem luồng tại quầy](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/reservations/reservations.page.ts#L3639-L3753).
2. **Room Timeline** · Hình 5.12 ở trang 50 và UC-25 ở trang 95 mô tả thẻ trạng thái phòng. Bổ sung cách đọc lịch 7 hoặc 14 ngày. Nếu có ảnh, dùng dữ liệu mẫu và che thông tin khách. [Xem giao diện lịch](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/reservations/reservations.page.ts#L663-L921).

### Năm phần đã có trong bản chung

- **Walk-in Booking** · Trang 95–96, UC-26 và UC-27. Tân đối chiếu hai tình huống đặt trước và nhận khách vào ở ngay. Nguyên rà thao tác tại quầy.
- **Xuất Excel/PDF** · Hình 5.15 ở trang 52 và UC-77 ở trang 119. Khi so tệp với màn hình, chọn cùng kỳ và chi nhánh, bỏ lọc hạng phòng vì [yêu cầu xuất tệp](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/reports/reports.page.ts#L1096-L1148) chưa gửi bộ lọc này.
- **QR hóa đơn** · Bảng 5.3 ở trang 41 và UC-69 ở trang 115. QR trên hóa đơn dùng để tra cứu. VietQR dùng để chuyển tiền. Nếu bổ sung minh chứng, kiểm tra cả đơn tại quầy và đơn trực tuyến.
- **Thanh toán B2C** · Trang 38–39, mục 5.2.2, UC-44 ở trang 104 và UC-60/61 ở trang 111. Cọc 30% hoặc trả đủ là lựa chọn về số tiền. Nguyên rà [kênh thanh toán đang bật](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/public-booking/booking-hold.page.ts#L751-L788) trên phiên bản được minh họa.
- **Platform Monitoring** · Mục 7.3 ở trang 66, mục 8.6 ở trang 73 và UC-05/06 ở trang 85. Nguyên rà [giao diện truy vết](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/platform-monitoring/platform-monitoring.page.ts#L294-L439), An ghép phần máy chủ, Tân đối chiếu kiểm thử phân quyền. Bản sửa nhãn “4-Tier” trong PR vẫn cần kiểm tra lại trên Staging.

## Hai đoạn đề xuất cho Chương 5

Có thể đặt sau Hình 5.8 và dẫn đến UC-26. Nội dung mô tả cách xử lý theo mã nguồn. Nhóm ghi kết quả thử nghiệm riêng khi có minh chứng.

### Live Quote · Báo giá khi lập đơn tại quầy

Lễ tân chọn hạng phòng, hình thức thuê và thời gian lưu trú rồi chọn **Kiểm tra & Tính giá**. Biểu mẫu hiển thị tổng tiền cùng các khoản cấu thành. Khi lễ tân thay đổi điều kiện thuê, giao diện xóa kết quả cũ để tránh dùng giá của lịch trước. Khi tạo đơn, ứng dụng gửi tổng tiền vừa báo để máy chủ đối chiếu với kết quả tính lại. Nếu giá thay đổi hoặc phòng vừa được đặt, lễ tân cần kiểm tra lại trước khi xác nhận với khách.

### Room Timeline · Lịch đặt phòng theo thời gian

Khi khách hỏi một phòng còn trống trong nhiều ngày hay không, lễ tân mở chế độ Timeline trên trang đặt phòng. Mỗi hàng tương ứng với một phòng, mỗi cột là một ngày. Lễ tân chọn khoảng 7 hoặc 14 ngày và có thể lọc theo tầng hoặc hạng phòng. Khi lễ tân chọn một ô trống, biểu mẫu mở với ngày đến đã chọn, ngày trả mặc định là hôm sau và hạng phòng tương ứng. Ứng dụng yêu cầu báo giá và tìm phòng trống cho khoảng này. Hệ thống vẫn kiểm tra lại giá và khả năng bố trí phòng cho toàn bộ kỳ lưu trú trước khi ghi đơn.

Xem thêm [cách xóa báo giá cũ](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/reservations/reservations.page.ts#L3558-L3596) và thao tác [mở biểu mẫu từ ô trống](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/frontend/src/app/features/reservations/reservations.page.ts#L5070-L5082).

## Ghép bản thảo của Nguyên

Dùng [bản thảo Hội đồng](https://github.com/GinNgo/hotel-saas-v2/blob/ab6c05c09cd953c61a45cc97cad1d09db8ae95ff/docs/reports/BAN-THAO-HOI-DONG-TUAN-11-NGUYEN-KHOI-NGUYEN.md#L5-L115) để ghép theo chủ đề. [Báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/blob/ab6c05c09cd953c61a45cc97cad1d09db8ae95ff/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md#L53-L64) ghi lại phần việc của Nguyên.

| Mục trong PR #88 | Vị trí đề xuất trong bản chung |
| --- | --- |
| 1 và 4 | Chương 5 · Tìm kiếm, biểu đồ và đề xuất giá |
| 2 và 3 | Mục 6.4 · Hiệu năng tìm kiếm và SignalR |
| 5 | Mục 6.3 · Độ phủ kiểm thử giao diện |
| 6 | Mục 8.6 · Khả năng tiếp cận |
| 7 | Mục 8.3 · Phương pháp và kết quả SUS |

### Số liệu cần giữ khi ghép

- **Tìm kiếm** · Ngày 17/12, p99 của API danh mục tỉnh là 446,82 ms, vượt ngưỡng 400 ms. Trong 7.731 yêu cầu tìm phòng, 7.131 nhận HTTP 429 và 600 nhận HTTP 200.
- **SignalR** · 25.544 phiên WebSocket là tổng của hai lượt chạy. Mức tải cao nhất là 100 người dùng ảo. Hệ thống chặn cả 25.533 lần thử vào sai chi nhánh. Khi chạy 100 người dùng ảo, p95 thương lượng kết nối là 524,42 ms và p95 vào nhóm là 795 ms. Cả hai đều vượt ngưỡng. Giữ Bảng 6.6 và [biên bản đo ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/ab6c05c09cd953c61a45cc97cad1d09db8ae95ff/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md#L51-L59).
- **WCAG** · Có 59 phần tử cần kiểm tra thủ công trên 6 màn hình cũ, tổng cộng 60 khi tính thêm màn hình giám sát. Ghi riêng kết quả kiểm thử cục bộ và kết quả trên Staging.
- **SUS và KPI-01** · Theo [mục 5.2](https://github.com/GinNgo/hotel-saas-v2/blob/9e57749a04e606e7ef71a4f6afb8bd2f3b0e84b0/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md#L169-L175), Nguyên thu ít nhất 5 phiếu từ khách và quản lý, tránh trùng người với nhóm vận hành của Tân. Cả nhóm cần ít nhất 10 phiếu SUS hợp lệ và 10 lượt đo KPI-01. Tân ghép dữ liệu ẩn danh, loại trùng rồi chuyển cho Nguyên phân tích. Chỉ ghi điểm và thời gian khi có dữ liệu thật.
