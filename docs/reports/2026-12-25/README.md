**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# DANH MỤC HỒ SƠ BÁO CÁO NGÀY 25–26/12/2026

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 25–26/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium.

[PR #97](https://github.com/GinNgo/hotel-saas-v2/pull/97) đã hợp nhất vào `develop` lúc 02:14 ngày 25/12 tại [`d81fb015`](https://github.com/GinNgo/hotel-saas-v2/tree/d81fb015613af1904825480c0e302bcf71d41989). [CD #256](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908663) bỏ qua tác vụ VPS. Sau khi [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98) vào nhánh chính, nhóm đối chiếu mã Frontend và Backend trong bản triển khai với d81fb015. Hai cây mã trùng nhau.

## 1. Danh mục hồ sơ và thời hạn nộp

Cả 11 mục đều có bản thảo. Mười mục đầu có hạn ngày 25/12/2026, mục 55 có hạn ngày 26/12/2026. Giờ trong bảng theo giờ Việt Nam. Tình trạng dưới đây phản ánh hồ sơ trong kho. Việc nộp và phê duyệt được theo dõi trên cổng trường.

| Mục | Hạn nộp | Báo cáo | Nội dung và tình trạng |
| :-: | :-: | :- | :- |
| 29 | 16:48 | [Bảng phân công công việc theo từng thành viên](29-Phan-cong.md) | [Phân công 11 tuần](29-Phan-cong-theo-sprint.md) của 3 thành viên và 19 chỉ số đánh giá. |
| 31 | 16:50 | [Kho mã nguồn và lịch sử phát triển](31-Kho-ma-nguon.md) | Kho công khai. Tại 7afb2ca8 và 0b9d1b0e, main có 574 commit và develop có 577 commit, trong đó 572 commit chung. |
| 32 | 22:32 | [Nhật ký sử dụng AI](32-Nhat-ky-AI.md) · [Phụ lục 32A](32A-Doi-chieu-prompt.md) | 116 mục khai báo, gồm 42 câu trích và 74 mục mô tả. Cần bổ sung prompt gốc còn thiếu. |
| 33 | 22:33 | [Đặc tả yêu cầu và thiết kế hệ thống (SRS/SDD)](33-SRS-SDD.md) | 73 ca sử dụng, 198 sơ đồ. Bổ sung sáu kỳ hạn thuê bao, thanh toán và quét đơn hết hạn. |
| 34 | 22:34 | [Phân tích tĩnh mã nguồn, quét secret và quy ước lập trình](34-Chat-luong-ma.md) | Kiểm tra bảo mật tại CI #627 và phạm vi từng lần quét trước đó. |
| 35 | 22:34 | [Kế hoạch và kết quả kiểm thử hệ thống](35-Kiem-thu.md) | 73 ca nghiệp vụ, 175 tiêu chí. [Độ phủ nhánh Backend](../uat/COVERAGE-WEEK11-ROLE-TESTS.md) đạt 74,78% cục bộ. Staging còn lỗi REC-07. |
| 36 | 22:35 | [Tích hợp và triển khai liên tục (CI/CD)](36-CI-CD.md) | Phụ lục chốt 885 lượt, 49 lần cập nhật VPS thành công. CD #259 cập nhật VPS sau mốc chốt. |
| 37 | 22:35 | [Thực nghiệm người dùng](37-Thuc-nghiem.md) | [PDF](578_24TX810001_24TX810011_24TX810025_ThucNghiemNguoiDung.pdf) · [Word](578_24TX810001_24TX810011_24TX810025_ThucNghiemNguoiDung.docx). Mô phỏng 10 hồ sơ, 28/29 ca vận hành đạt. Chưa có phiếu SUS của người tham gia. |
| 38 | 22:36 | [Danh mục tài liệu tham khảo](38-Tai-lieu-tham-khao.md) | 18 nguồn đã đối chiếu với các trích dẫn trong khóa luận. Danh mục ở trang in 76–77, tương ứng trang 91–92 của tệp PDF. |
| 39 | 22:36 | [Minh chứng kết quả nổi bật của đề tài](39-Minh-chung.md) | Ba kết quả kỹ thuật. Minh chứng thành tích bên ngoài cần được xác nhận. |
| 55 | 26/12 lúc 09:54 | [Báo cáo cuối kỳ](55-Bao-cao-cuoi.md) · [PDF](578_24TX810001_24TX810011_24TX810025_BaoCao.pdf) · [Word](578_24TX810001_24TX810011_24TX810025_BaoCao.docx) | 98 trang tính cả bìa và phụ lục A–L. Chờ giảng viên hướng dẫn xác nhận. |

**Còn 4 mục cần bổ sung hoặc xác nhận trước khi nộp.** Mục 32 cần đối chiếu 74 bản mô tả với prompt gốc. Mục 37 cần kết quả thử nghiệm thực tế và phiếu SUS. Mục 39 cần minh chứng thành tích nếu có. Mục 55 cần giảng viên hướng dẫn xác nhận bản cuối.

## 2. Danh mục phụ lục

| Mã phụ lục | Tài liệu | Nội dung |
| :-: | :- | :- |
| 32A | [Đối chiếu prompt](32A-Doi-chieu-prompt.md) | Tra cứu 116 mục theo tuần và thành viên. |
| 33A | [Bảng truy vết yêu cầu](33A-Truy-vet.md) | Đối chiếu yêu cầu nghiệp vụ, mã nguồn, sơ đồ thiết kế và ca kiểm thử. |
| 33B | [Bộ sơ đồ thiết kế hệ thống](33B-So-do.md) | 198 sơ đồ thiết kế kèm mã PlantUML. |
| 35A | [Bộ ca kiểm thử nghiệp vụ](35A-Ca-nghiep-vu.md) | 73 ca kiểm thử và 175 tiêu chí đánh giá. |
| 35B | [Kết quả kiểm thử Playwright](35B-Playwright.md) | Bốn ca công khai ngày 25/12 trên f5653e52. Đợt 19 ca ngày 17/12 được thống kê riêng. |
| 36A | [Lịch sử GitHub Actions](36A-Lich-su.md) | 885 lượt chạy đến ngày 25/12/2026, có liên kết từng lượt và tác vụ VPS. |
| 37A | [Kịch bản thực nghiệm và phiếu khảo sát](37A-Phieu-thu.md) | 30 kịch bản, mẫu danh sách người tham gia ẩn danh, phiếu quan sát và khảo sát SUS. |

## 3. Báo cáo tổng hợp

[Tổng hợp 10 mục hạn ngày 25/12/2026](578-Bao-cao-25-12.md) · [Báo cáo cuối kỳ hạn ngày 26/12/2026](55-Bao-cao-cuoi.md)
