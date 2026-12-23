# 39. Minh chứng kết quả nổi bật

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:36 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

**Tình trạng hồ sơ ngày 23/12/2026.** Nhóm chưa có tài liệu xác nhận bài báo, giải thưởng, việc ứng dụng tại đơn vị bên ngoài hoặc quyền sở hữu trí tuệ. Nhóm chưa đề nghị ghi nhận thành tích ở các loại hình này. Kính đề nghị giảng viên hướng dẫn xem xét phạm vi minh chứng kỹ thuật dưới đây và cho ý kiến về cách ghi nhận mục 39.

## Kết quả kỹ thuật có thể đối chiếu

### Hiệu năng tra cứu danh mục tỉnh

Ở mức 100 người dùng ảo ngày 12/12, thời gian đáp ứng tại phân vị thứ 95 của API danh mục tỉnh giảm từ **265,52 ms xuống 54,09 ms**, tương ứng mức giảm khoảng 79,6%. [Báo cáo k6 ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) ghi lại phép so sánh trước và sau khi tối ưu. Phép đo này chỉ phản ánh một API. Ngày 17/12, p99 của cùng nhóm yêu cầu là 446,82 ms, còn cao hơn ngưỡng 400 ms theo [báo cáo k6 ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### Quyền truy cập và nghiệp vụ trên trình duyệt

Đợt chạy ngày 17/12 ghi nhận **19/19 kịch bản đạt** trên môi trường thử nghiệm. Trong đó, hai ca kiểm tra người quản trị được xem màn hình giám sát và tài khoản không đủ quyền bị từ chối. [Danh mục kịch bản và mã nguồn](35B-Playwright.md) dẫn tới từng bước thử. Kết quả phản ánh hành vi phần mềm trong điều kiện đã lập trình, chưa cho biết người dùng mới có thể hoàn thành tác vụ độc lập hay không.

### Đối chiếu gợi ý lưu trú với dữ liệu máy chủ

Nhóm đối chiếu tám truy vấn tìm kiếm và tư vấn với kết quả truy xuất từ hệ thống. Trong [biên bản M16](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md), bảy truy vấn đi qua mô hình và một truy vấn dùng bộ quy tắc dự phòng. Cả tám kết quả phù hợp với dữ liệu đối chiếu trong mẫu. Tám tình huống chưa đủ để suy rộng cho mọi cách hỏi và mọi kỳ lưu trú.

## Điều kiện bổ sung minh chứng chính thức

| Loại kết quả | Tài liệu để kiểm tra khi có phát sinh |
|---|---|
| Công bố khoa học | Bản công bố hoặc thư chấp nhận, thông tin tác giả và nơi công bố. |
| Giải thưởng | Quyết định hoặc giấy chứng nhận thể hiện tên đề tài, đơn vị tổ chức và người nhận. |
| Ứng dụng thực tế | Văn bản của đơn vị sử dụng, ghi phạm vi và thời gian sử dụng. |
| Sở hữu trí tuệ | Văn bản tiếp nhận hoặc văn bằng, ghi rõ trạng thái tương ứng và chủ thể. |

Nhóm chỉ bổ sung chứng từ đã đối chiếu với bản gốc và được phép chia sẻ. Việc triển khai trên máy chủ thử nghiệm do nhóm quản lý chưa chứng minh một khách sạn bên ngoài đã tiếp nhận sản phẩm.

---

[Danh mục báo cáo ngày 25/12](README.md)
