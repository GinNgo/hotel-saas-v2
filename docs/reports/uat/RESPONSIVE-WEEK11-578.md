# Nhật ký lỗi giao diện trên Staging · 25/12/2026

Chrome trên Windows, giao diện tiếng Việt. Đã đo 6 màn hình ở 7 kích thước, gồm Đặt phòng, Sơ đồ phòng, Thu ngân, Buồng phòng, Xem trước hóa đơn và trang đặt phòng công khai. Mỗi trang được kiểm tra ở 320 × 680, 375 × 812, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800 và 1440 × 900 px. Sau đó kiểm tra lại 14 trường hợp, gồm 4 ảnh thẻ đơn, 6 ảnh trang khách với cảm ứng mô phỏng và 4 ảnh biểu mẫu VietQR. Ảnh đã che thông tin liên hệ.

Không có trang nào tràn ngang toàn bộ trong 42 tổ hợp ban đầu. Các lỗi dưới đây xảy ra bên trong từng thành phần. Mức ưu tiên là đề xuất của người kiểm tra. Tất cả còn mở trên bản đã kiểm tra. Chưa thử trên thiết bị vật lý.

## Giao diện

### 01 · Trạng thái đơn bị cắt khi email dài · Ưu tiên cao

- **Tái hiện** — Đăng nhập quản lý, vào `/reservations`, xem danh sách thẻ khi khách không có số điện thoại và có email dài. Đối chiếu 320 × 812 và 340 × 812 với 375 × 812.
- **Quan sát** — Chữ **Đã trả phòng** bị cắt bên phải. Ở 320 px, mép thẻ là x = 304, chữ kéo đến x = 335–337. Ở 340 px, mép thẻ là x = 324. Ở 360 px, chữ đủ nhưng viền nhãn vẫn bị cắt 2–4 px. Ở 375 px, cả chữ và viền đều vừa.
- **Mong đợi** — Luôn đọc được trạng thái. Cho khối thông tin khách co và xuống dòng hoặc đưa nhãn xuống hàng riêng. Kiểm tra thêm email dài và khách có số điện thoại.
- [Thẻ đơn trên điện thoại](../../../frontend/src/app/features/reservations/reservations.page.ts#L322). Ảnh `card-320.png`, `card-340.png`, `card-360.png`, `card-375.png`.

### 02 · Nút trợ lý che vùng chạm · Ưu tiên cao

- **Tái hiện** — Mở `/booking` ở đầu trang, giữ bộ lọc mở và để trợ lý thu gọn. Xem bên phải hàng địa điểm và tiêu đề Chỗ nghỉ nổi bật.
- **Quan sát** — 360 × 740 có phần giao 44 × 34 px với **Phú Quốc**. 375 × 812 có phần giao 44 × 42 px với **Thương hiệu**. Kiểm tra `document.elementFromPoint` tại (326, 707) và (337, 769) lần lượt cho thấy nút trợ lý nhận chạm ở cả hai vị trí. 320 × 680 ảnh hưởng mép ô ngày trả, 390 × 844 ảnh hưởng mép liên kết thương hiệu và thẻ bên dưới. Vùng giao nhỏ không đồng nghĩa cả nút bị vô hiệu.
- **Mong đợi** — Người dùng chạm được liên kết và bộ lọc. Cân nhắc dành chỗ riêng cho trợ lý hoặc thu gọn khi chắn thao tác. Kiểm tra lại khi cuộn, thu gọn bộ lọc và đổi chiều màn hình.
- [Nút trợ lý](../../../frontend/src/app/shared/components/ai-concierge-chat/ai-concierge-chat.component.ts#L82) và [trang khách](../../../frontend/src/app/features/public-booking/booking.page.ts#L360). Ảnh `home-360.png`, `home-375.png`, `home-390.png`, `home-320.png`.

### 03 · Gần tôi thành ô trống · Ưu tiên vừa

- **Tái hiện** — Mở `/booking`, xem nút bên phải ô **Điểm đến hoặc tên chỗ nghỉ**, so sánh chiều rộng 375 và 390 px.
- **Quan sát** — Ở 320, 360 và 375 px, nút 44 × 44 px vẫn có tên trợ năng, nhưng biểu tượng rộng 0 px và chữ chỉ dành cho trình đọc màn hình. Ở 390 và 412 px, chữ hiện lại. Kết quả đo lưu ở `location.json`.
- **Mong đợi** — Có biểu tượng định vị nhìn thấy hoặc chữ Gần tôi ở màn hình hẹp, kể cả khi không tải được phông biểu tượng. Kiểm tra hai phía của mốc 380 px.
- [Bộ lọc tìm phòng](../../../frontend/src/app/features/public-booking/components/booking-filter-bar/booking-filter-bar.component.ts#L257). Ảnh `home-375.png` và `home-390.png`.

### 04 · Bộ lọc trạng thái mất phần cuối nhãn · Ưu tiên vừa

Mở `/reservations` và xem bộ lọc ngay dưới ô tìm kiếm ở chế độ mặc định. Ở 320 × 812, bộ lọc chỉ hiện một phần “Tất cả trạng thái”. Khung chọn rộng 129 px, phần chữ cần khoảng 100 px, chưa kể khoảng đệm và mũi tên. Có thể dùng nhãn ngắn hoặc cho hai bộ lọc xuống dòng. Chưa thấy lỗi chọn giá trị. Kiểm tra lại trước và sau khi chọn từng trạng thái. Ảnh `card-320.png`, `card-375.png`, số đo `filter.json`.

## Cảnh báo thanh toán độc lập · Ưu tiên cao

**05 · Đơn đã tất toán vẫn yêu cầu VietQR bằng toàn bộ giá trị đơn.** Mở `/payments`, tra cứu đơn đã trả RES-XK32LF, kiểm tra còn nợ 0 ₫ và chọn **VietQR / CK (SePay)**. Trình duyệt chuẩn bị POST `/api/payments/vietqr/generate` với 650.000 ₫. Nút thu thủ công bị khóa. Mã giao diện lấy tổng tiền làm giá trị dự phòng khi cả ô nhập và số dư đều bằng 0.

Đã chặn yêu cầu ngay tại trình duyệt trước khi gửi tới Staging, không tạo mã hay ghi thu mới trong phép thử này. Dòng lỗi kết nối trên ảnh VietQR là do chặn mạng có chủ đích. Chưa kết luận máy chủ phát hành mã hoặc ngân hàng thu trùng.

**Mong đợi** — Khi không còn công nợ, ẩn hoặc vô hiệu chức năng tạo QR và bỏ mã cũ. Khi còn nợ một phần, chỉ cho tạo mã với số tiền hợp lệ không vượt dư nợ. Kiểm tra cả lúc đổi đơn, chuyển phương thức và vừa nhận xác nhận tự động.

[Nhánh tính số tiền](../../../frontend/src/app/features/payments/payments.page.ts#L2916). Dữ liệu kiểm tra ở `qr-check.json`. [Kết quả bàn giao](STAGING-ROLE-HANDOFF-WEEK11-578.md).

## Bổ sung từ 10 hồ sơ ngày 25/12

| Màn hình và người sử dụng | Quan sát | Kiểm tra sau khi chỉnh |
| --- | --- | --- |
| 360 × 740, KH03 | Ngày và giờ mới chỉ xuất hiện ở ô nhập. Kết quả lấy ngày 25/12 lúc 12 giờ ở cả hai thành phố. Trợ lý đè mép phải nút tìm. | So sánh [trước](../evidence/week11/staging-20261225/kh03-input.png) và [sau](../evidence/week11/staging-20261225/kh03-result.png). Thử đổi ngày, rời ô, đổi giờ bằng bàn phím rồi tìm. |
| 375 × 812, KH02 | Biểu tượng trợ lý đè mép gợi ý, sát nút giữ phòng. Chưa thấy bằng chứng nút bị khóa hoàn toàn. | Kiểm tra khi bàn phím ảo mở, ẩn gợi ý và cuộn đến thanh giá. |
| 1280 × 720, NV02 | Bảng 1.081 px trong vùng 958 px, nút Chi tiết ra ngoài khung 35 px. Lịch vẫn che hóa đơn sau khi Tab rồi Enter. Esc đóng cả hai hộp trong khi lịch còn mở. | Đưa phần tử nhận tiêu điểm vào vùng nhìn. Đóng lịch khi rời bộ lọc và chỉ xử lý Esc ở lớp trên cùng. |
| 1440 × 900, NV03 | Nút lịch trên bảng kê và nhật ký nằm thấp hơn ô nhập 45 px, chỉ cao 18 px. Sau khi đổi mã, bảng kê cũ còn hiện đến lúc nhấn Enter. | Đặt nút lịch ngang hàng. Khóa thu và in nếu đang chờ tra mã khác. |
| 390 × 844, NV04 | Mã giao dịch rộng 302 px trong khung 225 px, mất phần cuối. | Cho xuống dòng hoặc thêm nút sao chép. Kiểm tra đường dẫn đến lịch sử sau khi thanh toán. |
| 320 × 640, NV05 | Tăng cỡ chữ gốc từ 16 lên 20 px làm cắt nhãn trạng thái và ưu tiên dù trang không tràn ngang. Ô tìm phòng cao 34 px và ở dưới sáu ô thống kê. | Cho bộ lọc xuống dòng, tăng vùng chạm, đưa tìm phòng lên đầu. Kiểm tra trên thiết bị thật. |

[Đánh giá theo từng hồ sơ](HUMAN-UAT-KPI-SUS-WEEK11.md#9-mo-phong-tren-staging) · [Đối chiếu ca nhận phòng](STAGING-ROLE-HANDOFF-WEEK11-578.md)
