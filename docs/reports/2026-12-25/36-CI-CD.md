**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TÍCH HỢP VÀ TRIỂN KHAI LIÊN TỤC (CI/CD)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 24/12/2026\
**Hạn nộp:** 22:35 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Tổng quan

Nhóm sử dụng GitHub Actions để tự động hóa quá trình tích hợp, kiểm thử, đóng gói và triển khai hệ thống. Mã nguồn được quản lý trên GitHub, Docker image được lưu trữ tại GitHub Container Registry (GHCR) và triển khai trên VPS.

Quy trình CI/CD được sử dụng trong suốt quá trình phát triển nhằm phát hiện lỗi khi tích hợp mã nguồn, kiểm tra chất lượng mã và hạn chế lỗi khi cập nhật hệ thống.

## 2. Tệp cấu hình pipeline

| Tệp cấu hình | Phạm vi kích hoạt | Nội dung thực hiện |
| - | - | - |
| [ci.yml](../../../.github/workflows/ci.yml) | Push và Pull Request trên các nhánh được cấu hình | Build Backend, Frontend, chạy kiểm thử tự động, thu thập độ phủ Backend và kiểm tra bảo mật. |
| [cd-vps.yml](../../../.github/workflows/cd-vps.yml) | Push vào `main`, `develop` hoặc kích hoạt thủ công | Kiểm tra cách ly dữ liệu, đóng gói Docker image, đẩy lên GHCR và triển khai VPS theo điều kiện cấu hình. |
| [playwright-e2e.yml](../../../.github/workflows/playwright-e2e.yml) | Kích hoạt thủ công | Chạy kiểm thử End-to-End bằng Playwright và lưu kết quả kiểm thử. |

Các tệp cấu hình được quản lý tại thư mục [.github/workflows](../../../.github/workflows).

## 3. Quy trình tích hợp và triển khai

### 3.1. Tích hợp liên tục (CI)

Pipeline CI thực hiện các công việc sau:

- Khôi phục các thư viện phụ thuộc và build Backend.

- Chạy kiểm thử Backend và thu thập độ phủ mã nguồn.

- Cài đặt các thư viện phụ thuộc, build và kiểm thử Frontend.

- Quét secret bằng Gitleaks.

- Kiểm tra lỗ hổng bảo mật trong các thư viện phụ thuộc.

- Tổng hợp kết quả kiểm tra.

### 3.2. Triển khai liên tục (CD)

Pipeline CD gồm ba bước chính:

| Bước | Nội dung |
| :-: | - |
| 1 | Kiểm tra khả năng cách ly dữ liệu giữa các doanh nghiệp và chi nhánh. |
| 2 | Build Docker image cho Backend và Frontend, gắn phiên bản theo mã commit và đẩy lên GHCR. |
| 3 | Cập nhật các container trên VPS và kiểm tra trạng thái hoạt động sau triển khai. |

Bước triển khai lên VPS được thực hiện tự động khi pipeline chạy trên nhánh `main` hoặc khi được kích hoạt thủ công. Các lượt CD thông thường trên nhánh `develop` chỉ thực hiện kiểm tra và đóng gói Docker image.

### 3.3. Kiểm thử End-to-End

Playwright được sử dụng để kiểm tra các luồng nghiệp vụ trên trình duyệt. Pipeline hỗ trợ chạy kiểm thử theo cấu hình được lựa chọn và lưu báo cáo phục vụ việc kiểm tra kết quả.

Kế hoạch, kịch bản và kết quả kiểm thử được trình bày tại [Báo cáo kế hoạch và kết quả kiểm thử hệ thống](35-Kiem-thu.md).

## 4. Tổng hợp lịch sử chạy pipeline

Số liệu được tổng hợp từ các lượt GitHub Actions có thời điểm khởi tạo từ ngày 04/10/2026 đến 10:42 ngày 24/12/2026. Mỗi mã lượt chạy được tính một lần theo kết quả đã ghi nhận.

| Quy trình | Tổng số lượt | Thành công | Thất bại |
| - | -: | -: | -: |
| CI – Tích hợp và kiểm thử | 599 | 329 | 270 |
| CD – Đóng gói và triển khai | 235 | 227 | 8 |
| Playwright E2E | 2 | 2 | 0 |
| **Tổng cộng** | **836** | **558** | **278** |

Trong 235 lượt CD, kết quả tại bước triển khai VPS như sau:

| Trạng thái triển khai VPS | Số lượt |
| - | -: |
| Thành công | 45 |
| Thất bại | 7 |
| Bỏ qua theo điều kiện pipeline | 182 |
| Chưa có dữ liệu tác vụ | 1 |
| **Tổng cộng** | **235** |

Tỷ lệ triển khai VPS thành công tính trên 52 lượt thực sự triển khai và có kết quả là **45/52 (86,5%)**.

Các lượt thất bại được thống kê trong toàn bộ quá trình phát triển, bao gồm những lần chạy trước khi nhóm sửa lỗi và hoàn thiện hệ thống.

## 5. Lịch sử các lần chạy pipeline

Lịch sử 806 lượt chạy đến ngày 23/12/2026 được lưu tại [Phụ lục 36A – Nhật ký GitHub Actions](36A-Lich-su.md).

Bảng dưới đây bổ sung 30 lượt chạy phát sinh sau mốc thống kê của phụ lục. Tất cả các lượt trong bảng đều có kết quả thành công.

| Thời gian | Commit | CI | CD | Triển khai VPS |
| - | - | - | - | - |
| 24/12 10:42 | `7310284` | [#600](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51502744013) | [#235](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51502744023) | Bỏ qua |
| 24/12 10:26 | `b89bfbd` | [#599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51500337018) | [#234](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51500336971) | Bỏ qua |
| 24/12 10:07 | `791fbf7` | — | [#233](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51497536696) | Thành công |
| 24/12 10:06 | `b4273f7` | [#598](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51497403507) | [#232](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51497403438) | Bỏ qua |
| 24/12 09:59 | `1f0ba35` | [#597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292) | [#231](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365260) | Bỏ qua |
| 24/12 09:12 | `395ca4d` | [#596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273) | [#230](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358315) | Bỏ qua |
| 24/12 04:48 | `6356be1` | [#595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040) | [#229](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038124) | Thành công |
| 24/12 04:40 | `afe13c2` | [#594](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51444579916), [#593](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51444450710) | [#228](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51444450706) | Bỏ qua |
| 24/12 04:30 | `5ae0806` | [#592](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51442735223) | — | — |
| 24/12 04:27 | `0954874` | [#591](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51442054274) | [#227](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51442054195) | Thành công |
| 24/12 04:13–04:15 | `945bf58` | [#590](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51439781516), [#589](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51439504383) | [#226](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51439504365) | Bỏ qua |
| 24/12 04:04 | `c0e57cf` | [#588](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51437699265) | — | — |
| 24/12 03:52 | `61f4801` | [#587](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51435451652) | [#225](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51435451683) | Bỏ qua |
| 24/12 02:17 | `ab6c05c` | [#586](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51416902970) | — | — |
| 23/12 21:48 | `9e57749` | [#585](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51360390814) | [#224](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51360390863) | Bỏ qua |
| 23/12 21:40 | `8f375e0` | [#584](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51358742995) | — | — |
| 23/12 20:14 | `38e537b` | — | [#223](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51341081762) | Thành công |

Thời gian trong bảng được ghi theo múi giờ Việt Nam.

Toàn bộ lịch sử chạy pipeline được lưu tại [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions).

## 6. Kết quả triển khai trên VPS

Lần triển khai thành công gần nhất tại thời điểm tổng hợp là CD #233, được kích hoạt thủ công từ nhánh `feature/room-photo-gallery` ngày 24/12/2026.

| Nội dung | Kết quả |
| - | - |
| Lượt chạy | [CD #233](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51497536696) |
| Commit triển khai | [`791fbf7`](https://github.com/GinNgo/hotel-saas-v2/commit/791fbf7b84bf662e41ef7a68c78c761c71bdd09a) |
| Docker image tag | `sha-791fbf7b84bf` |
| Kiểm tra cách ly dữ liệu | Thành công |
| Build và push Docker image | Thành công |
| Cập nhật VPS | Thành công |
| Thời điểm xác nhận triển khai | 10:15:37 ngày 24/12/2026 |

Kết quả kiểm tra hệ thống sau triển khai:

| Đường dẫn kiểm tra | Kết quả mong đợi | Kết quả ghi nhận |
| - | :-: | :-: |
| [/health](https://luxustay.duckdns.org/health) | HTTP 200 | HTTP 200 |
| [/health/ready](https://luxustay.duckdns.org/health/ready) | HTTP 200 | HTTP 200 |
| [/metrics](https://luxustay.duckdns.org/metrics) | HTTP 403 | HTTP 403 |
| [/swagger](https://luxustay.duckdns.org/swagger) | HTTP 403 | HTTP 403 |

Minh chứng: [Nhật ký triển khai VPS – CD #233](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51497536696/job/159149934526).

## 7. Sao lưu, phục hồi và rollback

Ngày 17/12/2026, nhóm thực hiện diễn tập sao lưu, phục hồi cơ sở dữ liệu và chuyển đổi giữa các phiên bản triển khai trên môi trường thử nghiệm.

| Nội dung kiểm tra | Kết quả |
| - | - |
| Thời gian sao lưu cơ sở dữ liệu | 0,356 giây |
| Thời gian phục hồi cơ sở dữ liệu | 1,132 giây |
| Đối chiếu số lượng bản ghi sau phục hồi | 8/8 bảng khớp, tổng cộng 710 bản ghi |
| Thời gian rollback | 9,923 giây |
| Thời gian triển khai lại phiên bản mới | 8,661 giây |
| Kiểm tra trạng thái hệ thống sau phục hồi | Đạt |

Kết quả được ghi nhận trong phạm vi dữ liệu và Docker image sử dụng tại buổi diễn tập.

Minh chứng: [Báo cáo diễn tập sao lưu, phục hồi và rollback](../dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

## 8. Môi trường triển khai và tài liệu liên quan

| Nội dung | Đường dẫn |
| - | - |
| Kho mã nguồn | [GitHub Repository](https://github.com/GinNgo/hotel-saas-v2) |
| Môi trường triển khai | [LuxeStay Cloud](https://luxustay.duckdns.org) |
| Cổng đặt phòng khách hàng | [Booking Portal](https://luxustay.duckdns.org/booking) |
| Tệp cấu hình pipeline | [.github/workflows](../../../.github/workflows) |
| Lịch sử CI/CD | [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) |
| Docker image | [GitHub Packages](https://github.com/GinNgo?tab=packages\&repo_name=hotel-saas-v2) |
| Phụ lục lịch sử pipeline | [36A-Lich-su.md](36A-Lich-su.md) |
| Báo cáo chất lượng mã nguồn | [34-Chat-luong-ma.md](34-Chat-luong-ma.md) |
| Báo cáo kiểm thử | [35-Kiem-thu.md](35-Kiem-thu.md) |

## 9. Kết luận

Nhóm đã xây dựng và sử dụng quy trình CI/CD trong suốt quá trình phát triển hệ thống LuxeStay Cloud. Các bước build, kiểm thử, kiểm tra bảo mật, đóng gói và triển khai được thực hiện thông qua GitHub Actions.

Tính đến ngày 24/12/2026, hệ thống ghi nhận 836 lượt chạy pipeline và 45 lượt triển khai VPS thành công. Nhóm cũng đã thực hiện diễn tập sao lưu, phục hồi cơ sở dữ liệu và rollback phiên bản trên môi trường thử nghiệm.

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
