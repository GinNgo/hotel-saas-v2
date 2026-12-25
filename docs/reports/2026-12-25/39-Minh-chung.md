**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO MINH CHỨNG KẾT QUẢ NỔI BẬT CỦA ĐỀ TÀI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 22:36 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

[Báo cáo PDF (3 trang)](578_24TX810001_24TX810011_24TX810025_MinhChungKetQuaNoiBat.pdf) · [Bản Word](578_24TX810001_24TX810011_24TX810025_MinhChungKetQuaNoiBat.docx) · [Nội dung nộp (Markdown)](39-Noi-dung-nop.md)

**Bản đối chiếu ngày 25/12/2026**

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium. Xem [nhật ký triển khai](36-CI-CD.md) và [kết quả trình duyệt](35B-Playwright.md).

## 1. Kết quả kỹ thuật nổi bật

### Lần kiểm tra trước khi triển khai K7

Lúc 22:55:18 ngày 24/12/2026 (giờ Việt Nam), [CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) hoàn tất triển khai thủ công từ nhánh `fix/booking-gallery-cover`, commit [644f454e](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18). [CD #255](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013427/job/159642266779) của nhánh `develop` tại `04ad3b7d` đã bỏ qua bước triển khai lên VPS.

Lúc 01:54 ngày 25/12/2026 (giờ Việt Nam), nhóm kiểm tra trực tiếp ba địa chỉ trên Staging.

| Địa chỉ | HTTP | Kết quả quan sát |
| - | :-: | - |
| [Trang chủ](https://luxustay.duckdns.org/) | 200 | Máy chủ trả về trang chủ. |
| [/health](https://luxustay.duckdns.org/health) | 200 | Dịch vụ báo trạng thái `healthy`. |
| [/health/ready](https://luxustay.duckdns.org/health/ready) | 200 | Dịch vụ báo trạng thái `ready`. |

Ba phản hồi xác nhận dịch vụ sẵn sàng tại thời điểm kiểm tra. Đến 02:04, tệp giao diện trùng khớp với bản dựng từ `644f454e` theo [phép đối chiếu SHA-256](36-CI-CD.md). Nhóm chạy [bốn ca Playwright công khai](35B-Playwright.md) về tìm kiếm, xem chi tiết và đổi ngôn ngữ. Cả bốn ca đều đạt.

Các mục 1.1–1.3 trình bày kết quả đo ngày 12 và 17/12 trên các phiên bản trước. Cần chạy lại từng bộ kiểm thử trên `f5653e52` để so sánh hiệu năng, nghiệp vụ và độ chính xác của phản hồi AI.

### 1.1. Tối ưu hiệu năng API danh mục tỉnh

Ngày 12/12/2026, nhóm thực hiện kiểm thử tải bằng k6 trên môi trường Staging với mức tải tối đa 100 người dùng ảo. Kết quả trước và sau khi tối ưu API danh mục tỉnh như sau:

| Chỉ số | Trước tối ưu | Sau tối ưu | Mức giảm |
| - | -: | -: | -: |
| Thời gian phản hồi p95 | 265,52 ms | 54,09 ms | 79,6% |
| Thời gian phản hồi p99 | 510,54 ms | 213,66 ms | 58,2% |

Kết quả cho thấy thời gian phản hồi của API danh mục tỉnh được cải thiện sau khi tối ưu trong đợt kiểm thử ngày 12/12/2026.

Số liệu được ghi nhận từ kết quả chạy k6 trên terminal. Mã commit trước tối ưu và tệp kết quả thô của lượt chạy sau tối ưu chưa được lưu lại.

Trong đợt kiểm thử ngày 17/12/2026, thời gian phản hồi p99 ghi nhận 446,82 ms, chưa đạt ngưỡng yêu cầu dưới 400 ms.

**Minh chứng:**

- [Báo cáo kiểm thử hiệu năng trước và sau tối ưu ngày 12/12/2026](../load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md).

- [Báo cáo kiểm thử tải ngày 17/12/2026](../load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

- [Commit triển khai tối ưu d2bec82](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c).

### 1.2. Kiểm thử nghiệp vụ và phân quyền bằng Playwright

Ngày 17/12/2026, nhóm thực hiện kiểm thử End-to-End trên môi trường Staging tại phiên bản `2db3912`.

| Nội dung kiểm thử | Kết quả |
| - | -: |
| Kiểm thử hồi quy các luồng nghiệp vụ | 17/17 PASS |
| Kiểm thử chức năng giám sát và phân quyền | 2/2 PASS |
| **Tổng số kịch bản thành công** | **19/19 PASS** |
| Số kịch bản thất bại | 0 |
| Số kịch bản bị bỏ qua | 0 |

Kết quả kiểm thử quyền truy cập chức năng giám sát hệ thống:

| Đối tượng truy cập | Kết quả |
| - | - |
| Người dùng chưa đăng nhập | HTTP 401 |
| Tài khoản không có quyền quản trị nền tảng | HTTP 403 |
| Tài khoản SuperAdmin | HTTP 200 |

Các kịch bản nghiệp vụ và kiểm soát quyền truy cập đều đạt yêu cầu trong phạm vi kiểm thử tự động.

**Minh chứng:**

- [Báo cáo kết quả Playwright Staging ngày 17/12/2026](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Phụ lục 35B – Danh sách kịch bản Playwright](35B-Playwright.md).

- [Mã nguồn kiểm thử E2E](https://github.com/GinNgo/hotel-saas-v2/tree/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e).

### 1.3. Kiểm chứng độ chính xác dữ liệu trong chức năng AI

Ngày 17/12/2026, nhóm kiểm chứng chức năng tìm kiếm và tư vấn lưu trú bằng AI trên môi trường Staging. Kết quả phản hồi được đối chiếu với dữ liệu trong cơ sở dữ liệu PostgreSQL.

| Nội dung kiểm chứng | Kết quả |
| - | -: |
| Tổng số API AI được kiểm tra | 3/3 |
| Tổng số truy vấn kiểm chứng | 8 |
| Truy vấn xử lý bằng mô hình AI | 7/8 |
| Truy vấn xử lý bằng cơ chế dự phòng (Fallback) | 1/8 |
| Phản hồi HTTP thành công | 8/8 |
| Kết quả phù hợp với dữ liệu đối chiếu | 8/8 |
| Số lỗi HTTP 5xx | 0 |

Các truy vấn kiểm chứng bao gồm tìm kiếm cơ sở lưu trú, tư vấn hạng phòng, mức giá và những trường hợp không có dữ liệu phù hợp.

Cả tám truy vấn đều trả về kết quả phù hợp với dữ liệu đối chiếu, bao gồm trường hợp sử dụng cơ chế dự phòng.

**Minh chứng:**

- [Biên bản kiểm chứng độ tin cậy dữ liệu AI – M16](../M16-AI-GROUNDING-VERIFICATION-WEEK11.md).

## 2. Điều kiện bổ sung minh chứng chính thức

Tính đến ngày 25/12/2026, hồ sơ của nhóm chưa có minh chứng chính thức về công bố khoa học, giải thưởng, ứng dụng tại đơn vị sử dụng hoặc sở hữu trí tuệ.

| Loại kết quả | Minh chứng cần bổ sung |
| - | - |
| Công bố khoa học | Bản công bố hoặc thư chấp nhận, thông tin tác giả và nơi công bố. |
| Giải thưởng | Quyết định hoặc giấy chứng nhận thể hiện tên đề tài, đơn vị tổ chức và người nhận. |
| Ứng dụng thực tế | Văn bản xác nhận của đơn vị sử dụng, ghi rõ phạm vi và thời gian sử dụng. |
| Sở hữu trí tuệ | Văn bản tiếp nhận hồ sơ hoặc văn bằng bảo hộ, ghi rõ trạng thái và chủ thể. |

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
