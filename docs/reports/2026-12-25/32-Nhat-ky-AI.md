# 32. Nhật ký sử dụng AI

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:32 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

**Nhóm có sử dụng AI.** Ba thành viên dùng công cụ hỗ trợ phân tích yêu cầu, lập trình, kiểm thử và biên soạn báo cáo. Các bản khai hiện có cho phép đối chiếu nhiệm vụ với đầu ra và phần sửa của thành viên. Một số tuần chỉ còn bản tóm tắt. Vì vậy, nhóm chưa thể xác nhận đã lưu đủ nguyên văn mọi câu lệnh.

## Nhật ký theo tuần và người thực hiện

Số tuần dưới đây theo tên hồ sơ của nhóm. Bản khai tuần 5–6 gộp hai tuần. Mỗi ô mô tả nhiệm vụ bằng lời tóm tắt. Cột cuối dẫn đến tài liệu có nội dung khai báo, tên công cụ và phiên bản do từng người ghi lại.

| Tuần | Ngô Võ Tuấn An | Nguyễn Khôi Nguyên | Trần Trọng Tân | Bản khai |
| --- | --- | --- | --- | --- |
| 01 | Kiến trúc, phân quyền và CI/CD | Hạng phòng, phòng và bảng giá | Trạng thái buồng phòng | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md#L147-L225) |
| 02 | Tìm cơ sở theo vị trí, phiên khách, tích điểm | Lưới lịch phòng, đặt tại quầy | Nhận phòng, thu ngân và thanh toán lặp | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md#L177-L209) |
| 03 | Cơ sở dữ liệu, địa giới và quản trị chuỗi | Ngữ cảnh tìm kiếm và báo giá | Giữ chỗ và tra cứu đơn | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md#L180-L312) |
| 04 | VNPay, thông báo giao dịch và email | Excel và hóa đơn PDF | Thông báo, nhật ký và hủy phòng | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md#L150-L175) |
| 05–06 | OTP, triển khai và giám sát | QR hóa đơn và kiểm thử tải | Hoàn tiền, thông báo và cách ly chi nhánh | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md#L1-L250) |
| 07 | Phân quyền, xác thực và CI | Kịch bản k6 | Thông báo buồng phòng | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md#L1-L186) |
| 08 | Đăng nhập và tích hợp liên tục | Tải tìm kiếm phòng | Kịch bản Playwright | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md#L1-L355) |
| 09 | Tách dữ liệu thử khỏi kết quả tìm kiếm | Đo tải trên Staging | Rà soát và thực hiện kiểm thử | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md#L1-L504) |
| 10 | Giữ phòng sau OTP | Thời gian phản hồi của danh mục tỉnh | Nhận phòng và gửi hóa đơn | [Nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md#L1-L321) |
| 11 | Chờ bản khai cá nhân | Chờ bản khai cá nhân | Kiểm thử và chuẩn bị đo UAT | [Tân](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md#L212-L217) |

Có thể đối chiếu riêng [phần bổ sung tuần 4](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md), [ghi chép tuần 5](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md#L164-L310) và [bản tổng hợp tuần 6](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/docs/reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md#L55-L62). Các phiên bản công cụ xuất hiện trong hồ sơ là thông tin thành viên tự khai.

## Cách nhóm kiểm tra đề xuất của AI

[Nhật ký kỹ thuật gồm 12 tình huống](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/ai-usage-log/ai-usage-log.md#L36-L222) ghi nhận các lần nhóm phát hiện sai sót hoặc bổ sung điều kiện bị bỏ qua. Ba trường hợp dưới đây cho thấy cách kiểm tra ở từng lớp của hệ thống.

| Nguồn | Vấn đề cần kiểm soát | Phép đối chiếu |
|---|---|---|
| [Mục 005](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/ai-usage-log/ai-usage-log.md#L98-L111) | Biểu đồ doanh thu nhận giá trị rỗng ở phần chú thích. | Rà lại kiểu dữ liệu, sau đó kiểm tra chú thích khi một kỳ không có doanh thu. |
| [Mục 008](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/ai-usage-log/ai-usage-log.md#L143-L156) | Thẻ khóa phòng trên màn hình nhỏ có thể tràn chiều ngang và chữ khó đọc. | Kiểm tra chiều rộng thực của trang và đo tương phản theo từng trạng thái của thẻ. |
| [Mục 010](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/ai-usage-log/ai-usage-log.md#L173-L186) | Sau khi xác thực, đường dẫn trở về có thể sai tham số hoặc khôi phục nhầm bản nháp. | Đối chiếu địa chỉ trước và sau đăng nhập. Lặp lại với bản nháp cũ và kiểm tra thông tin đặt phòng. |

## Phiên hỗ trợ lập hồ sơ ngày 23/12

Nhóm dùng OpenAI Codex để đối chiếu lịch nộp, soạn các báo cáo Markdown, tra cứu lịch sử Git, tổng hợp kết quả kiểm thử và tạo mục lục dùng chung. Nhóm ghi riêng ngày thực hiện để đối chiếu với lịch của trường và kế hoạch nội bộ.

Kết quả được đối chiếu với các mã phiên bản trong [Mục 31](31-Kho-ma-nguon.md), số đếm kiểm thử trong [Mục 35](35-Kiem-thu.md) và trạng thái từng tác vụ GitHub trong [Mục 36](36-CI-CD.md). Kiểm tra tự động không xác nhận thay cho việc từng thành viên xem lại bản khai.

## Phần cần hoàn tất trước khi nộp

- **An và Nguyên** đối chiếu lịch sử sử dụng riêng cho tuần 11. Nếu không sử dụng công cụ trong kỳ đó, ghi rõ sau khi tự kiểm tra. Kế hoạch giao việc chưa chứng minh một câu lệnh đã được thực hiện.
- **Tân** đối chiếu các lượt dùng ChatGPT và Google Antigravity trong [báo cáo cá nhân tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md) với câu lệnh còn lưu, kết quả sinh ra và phần tự sửa.
- **Cả nhóm** rà lại các tuần chỉ có nội dung tóm tắt, xác nhận người thực hiện phiên ngày 23/12 và bổ sung theo mẫu dưới đây. Giữ bản chứa nguyên văn trong hồ sơ nhóm có kiểm soát quyền truy cập. Loại thông tin đăng nhập và dữ liệu khách trước khi chia sẻ.

| Trường cần ghi cho mỗi lượt | Nội dung |
|---|---|
| Người và thời điểm | Thành viên, ngày, tuần theo hồ sơ và tuần trên cổng nếu khác nhau. |
| Công cụ | Tên dịch vụ, phiên bản mô hình nếu có căn cứ. |
| Câu lệnh | Chép đúng câu đã gửi, đánh dấu phần đã ẩn. Nếu chỉ còn tóm tắt, ghi rõ giới hạn này. |
| Kết quả và quyết định | Phần AI đề xuất, nội dung đã dùng hoặc loại bỏ và lý do. |
| Kiểm chứng | Thay đổi do thành viên thực hiện, ca kiểm thử và đường dẫn đến mã hoặc tài liệu. |

---

[Danh mục báo cáo ngày 25/12](README.md)
