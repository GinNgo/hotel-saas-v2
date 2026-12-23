# Đề tài 578 · Báo cáo hạn 25/12/2026

**Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web**

Khoa Công nghệ Thông tin, HCMUTE

Ngô Võ Tuấn An · Nguyễn Khôi Nguyên · Trần Trọng Tân

Giảng viên hướng dẫn (GVHD) · Huỳnh Xuân Phụng

Nhóm đã soạn cả 10 báo cáo theo lịch ngày 25/12. **Bảy mục đã có nội dung và minh chứng để rà soát. Ba mục 32, 37 và 39 cần bổ sung hoặc xác nhận trước khi nộp.** Hạn sớm nhất là **16:48** cho mục phân công, tiếp theo là **16:50** cho mục kho mã nguồn. Các mốc dưới đây theo giờ Việt Nam. Số liệu được chốt ngày 23/12/2026.

## Lịch nộp và tình trạng hồ sơ

| Mục | Hạn | Báo cáo | Nội dung đối chiếu | Tình trạng |
| --- | --- | --- | --- | --- |
| 29 | 16:48 | [Phân công theo thành viên](29-Phan-cong.md) | 3 thành viên, 19 chỉ số | Đã soạn |
| 31 | 16:50 | [Kho mã nguồn và lịch sử Git](31-Kho-ma-nguon.md) | 471 commit trên nhánh chính | Đã soạn |
| 32 | 22:32 | [Nhật ký sử dụng AI](32-Nhat-ky-AI.md) | Đối chiếu bản khai theo tuần | Thiếu câu lệnh gốc |
| 33 | 22:33 | [Đặc tả yêu cầu và thiết kế (SRS/SDD)](33-SRS-SDD.md) | 73 ca sử dụng, 198 sơ đồ | Đã soạn |
| 34 | 22:34 | [Phân tích mã, quét bí mật và quy ước](34-Chat-luong-ma.md) | 3 cảnh báo Gitleaks cần xác minh | Đã soạn |
| 35 | 22:34 | [Kế hoạch, ca kiểm thử và danh sách lỗi](35-Kiem-thu.md) | 19/19 ca Playwright đạt ngày 17/12 | Đã soạn |
| 36 | 22:35 | [CI/CD và lịch sử triển khai](36-CI-CD.md) | 806 lượt GitHub Actions | Đã soạn |
| 37 | 22:35 | [Thực nghiệm người dùng và cải tiến](37-Thuc-nghiem.md) | 30 kịch bản và phiếu SUS trống | Chưa có dữ liệu người dùng |
| 38 | 22:36 | [Tài liệu tham khảo](38-Tai-lieu-tham-khao.md) | 17 nguồn tiếng Anh, 1 nguồn tiếng Việt | Đã soạn |
| 39 | 22:36 | [Minh chứng kết quả nổi bật](39-Minh-chung.md) | 3 kết quả kỹ thuật có thể đối chiếu | Chờ ý kiến GVHD |

## Ba việc cần hoàn tất

- **32 · Nhật ký AI.** An và Nguyên xác nhận phần khai báo tuần 11. Từng thành viên đối chiếu lại các câu lệnh gốc còn thiếu. Giữ nội dung riêng tư và thông tin xác thực ngoài kho công khai.
- **37 · Thực nghiệm người dùng.** Nguyên và Tân phối hợp thu ít nhất 10 phiên tìm phòng, 5 lượt nhận, 5 lượt trả và 10 phiếu SUS của 10 người. Chỉ dùng kết quả quan sát trực tiếp để tính các chỉ số người dùng.
- **39 · Minh chứng.** Nhóm xin ý kiến GVHD về các kết quả kỹ thuật. Chỉ khai thành tích bên ngoài khi đã có tài liệu xác nhận phù hợp.

## Phụ lục tra cứu

| Phụ lục | Dùng để đối chiếu |
| --- | --- |
| [33A · Bảng truy vết](33A-Truy-vet.md) | Từ yêu cầu tới mã xử lý, sơ đồ và ca thử. |
| [33B · Sơ đồ hệ thống](33B-So-do.md) | 198 sơ đồ kèm mã PlantUML, phân theo loại và mã nghiệp vụ. |
| [35A · Kiểm thử nghiệp vụ](35A-Ca-nghiep-vu.md) | Điều kiện, thao tác, ngoại lệ và 175 tiêu chí của 73 ca. |
| [35B · Playwright](35B-Playwright.md) | 19 kịch bản và thời gian chạy trên môi trường thử. |
| [36A · Nhật ký CI/CD](36A-Lich-su.md) | 806 lượt chạy, kèm kết quả riêng của bước cập nhật VPS. |
| [37A · Phiếu thực nghiệm](37A-Phieu-thu.md) | 30 kịch bản, mẫu quan sát ẩn danh và 10 câu SUS. |

## Cách đọc và chia sẻ

Mở tên báo cáo để xem từng mục. Các liên kết đến mã nguồn dùng phiên bản cố định của từng phép đo. Hồ sơ này phục vụ nhóm rà soát trước khi nộp. Không đưa thông tin người tham gia, nhật ký đăng nhập hay dữ liệu giao dịch lên nhánh công khai.

[Đọc cả 10 báo cáo trong một tệp Markdown](578-Bao-cao-25-12.md)
