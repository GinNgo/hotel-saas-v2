**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TÍCH HỢP VÀ TRIỂN KHAI LIÊN TỤC (CI/CD)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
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

Nhóm sử dụng GitHub Actions để tích hợp, kiểm thử, đóng gói và triển khai hệ thống. Mã nguồn được quản lý trên GitHub; Docker image của Backend và Frontend được lưu tại GitHub Container Registry (GHCR) và triển khai trên VPS.

## 2. Tệp cấu hình pipeline

| Tệp cấu hình | Phạm vi kích hoạt | Nội dung thực hiện |
| - | - | - |
| [ci.yml](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.github/workflows/ci.yml) | Push và Pull Request vào `main`, `develop` | Build Backend, Frontend, chạy kiểm thử tự động, thu thập độ phủ Backend và kiểm tra bảo mật. |
| [cd-vps.yml](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.github/workflows/cd-vps.yml) | Push vào `main`, `develop` hoặc kích hoạt thủ công | Kiểm tra cách ly dữ liệu, đóng gói Docker image, đẩy lên GHCR và triển khai VPS theo điều kiện cấu hình. |
| [playwright-e2e.yml](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.github/workflows/playwright-e2e.yml) | Kích hoạt thủ công | Chạy kiểm thử End-to-End bằng Playwright theo phạm vi lựa chọn, lưu báo cáo và minh chứng. |

Các tệp cấu hình được quản lý tại thư mục [.github/workflows](https://github.com/GinNgo/hotel-saas-v2/tree/develop/.github/workflows).

## 3. Quy trình tích hợp và triển khai

### 3.1. Tích hợp liên tục (CI)

Pipeline CI thực hiện các công việc sau:

- Khôi phục thư viện phụ thuộc, build và kiểm thử Backend; thu thập độ phủ mã nguồn.

- Cài đặt thư viện phụ thuộc, build và kiểm thử Frontend.

- Quét secret bằng Gitleaks và kiểm tra lỗ hổng trong thư viện phụ thuộc.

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

Playwright được sử dụng để kiểm tra các luồng nghiệp vụ trên trình duyệt. Pipeline được kích hoạt thủ công, cho phép lựa chọn phạm vi kiểm thử và lưu báo cáo kết quả.

Kế hoạch, kịch bản và kết quả kiểm thử được trình bày tại [Báo cáo kế hoạch và kết quả kiểm thử hệ thống](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35-Kiem-thu.md).

## 4. Tổng hợp lịch sử chạy pipeline

Tại mốc 02:27:01 ngày 25/12/2026 (giờ Việt Nam), GitHub Actions ghi nhận **885 lượt chạy**, gồm 626 lượt CI, 257 lượt CD và 2 lượt Playwright. Số liệu tính theo mã lượt chạy duy nhất và kết quả sau lần thử cuối trong dữ liệu thống kê; chỉ bao gồm các lượt đã hoàn thành còn truy xuất được. Các lượt sau mốc này được trình bày riêng tại mục 5.2.

| Quy trình | Số lượt | Thành công | Thất bại |
| - | - | - | - |
| CI | 626 | 351 | 275 |
| CD | 257 | 249 | 8 |
| Playwright | 2 | 2 | 0 |
| **Tổng cộng** | 885 | 602 | 283 |

### Tác vụ triển khai VPS

| Kết quả | Số lượt |
| - | -: |
| Đã cập nhật | 49 |
| Triển khai thất bại | 7 |
| Bỏ qua theo điều kiện | 200 |
| Chưa có dữ liệu về tác vụ triển khai | 1 |

Trong 56 tác vụ đã thực hiện và có kết quả, 49 tác vụ thành công (87,5%). Nhóm loại các lượt bỏ qua và những lượt thiếu dữ liệu khỏi mẫu số.

## 5. Lịch sử các lần chạy pipeline

### 5.1. Các lượt chạy tại mốc thống kê

[Phụ lục 36A](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36A-Lich-su.md) liệt kê toàn bộ 885 lượt theo tháng. Bảng dưới đây tập trung vào CI từ #617 và CD từ #250.

| Giờ VN | Lượt chạy | Mã Git | Kết quả | Bước VPS |
| - | - | - | - | - |
| 25/12 02:27 | [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778) | `f5653e52` | Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) |
| 25/12 02:27 | [CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750) | `f5653e52` | Đạt | — |
| 25/12 02:14 | [CI #626](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650940453) | `d81fb015` | Đạt | — |
| 25/12 02:14 | [CI #625](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724) | `d81fb015` | Đạt | — |
| 25/12 02:14 | [CD #256](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908663) | `d81fb015` | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908663/job/159658712013) |
| 25/12 01:58 | [CI #624](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51648413707) | `e304f3a6` | Đạt | — |
| 25/12 01:42 | [CD #255](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013427) | `04ad3b7d` | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013427/job/159642266779) |
| 25/12 01:42 | [CI #623](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013350) | `04ad3b7d` | Đạt | — |
| 25/12 01:29 | [CI #622](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51644107801) | `c32134dc` | Đạt | — |
| 24/12 23:15 | [CI #621](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622705106) | `76882dc3` | Đạt | — |
| 24/12 23:15 | [CD #254](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622704946) | `76882dc3` | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622704946/job/159564607819) |
| 24/12 22:48 | [CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246) | `644f454e` | Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) |
| 24/12 22:47 | [CI #620](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618133200) | `1cc71076` | Đạt | — |
| 24/12 22:47 | [CD #252](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618133136) | `1cc71076` | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618133136/job/159549569800) |
| 24/12 22:47 | [CI #619](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618044178) | `f3fce172` | Đạt | — |
| 24/12 22:47 | [CD #251](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618041902) | `68ec1e50` | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618041902/job/159549074947) |
| 24/12 22:47 | [CI #618](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618041808) | `68ec1e50` | Đạt | — |
| 24/12 22:20 | [CI #617](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472648) | `7724b380` | Lỗi | — |
| 24/12 22:20 | [CD #250](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472561) | `7724b380` | Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472561/job/159533662913) |

Với `7724b380` trên `main`, CD #250 đã cập nhật máy chủ trong khi [CI #617](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472648) ghi nhận hai ca WebAPI thất bại. Hai quy trình chạy độc lập. Trên `develop`, [CI #623](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013350) đạt, còn [bước VPS của CD #255](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013427/job/159642266779) bị bỏ qua theo [điều kiện triển khai](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/.github/workflows/cd-vps.yml#L124-L130).

### 5.2. Các lượt chạy bổ sung ngày 25/12/2026

| Giờ VN | Nhánh | Mã Git | CI | CD | Bước VPS |
| - | - | - | - | - | - |
| 03:19 | `main` | [`7afb2ca8`](https://github.com/GinNgo/hotel-saas-v2/commit/7afb2ca88f738c53880accfe4d2f1bfefbbb2216) | [CI #631](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51660320732) – Đạt | [CD #259](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51660320661) – Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51660320661/job/159690154278) |
| 09:02 | `develop` | [`0b9d1b0e`](https://github.com/GinNgo/hotel-saas-v2/commit/0b9d1b0eaa4886495066cff315a9864ade4efafc) | [CI #636](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51706180504) – Đạt | [CD #264](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51706180437) – Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51706180437/job/159841047146) |
| 19:10 | `main` | [`1dac115c`](https://github.com/GinNgo/hotel-saas-v2/commit/1dac115cf3028d2b2a23b9d158927c65a3a70e6d) | [CI #671](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51782866268) – Đạt | [CD #293](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51782866258) – Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51782866258/job/160087968510) |
| 19:41 | `develop` | [`498e58e1`](https://github.com/GinNgo/hotel-saas-v2/commit/498e58e1b53e1b42b9879265d5cad074a829d5d4) | [CI #674](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51786659832) – Đạt | [CD #296](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51786659927) – Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51786659927/job/160100249364) |

Tại thời điểm đối chiếu lúc 19:53 ngày 25/12, CI #671 và #674 đều đạt 4/4 tác vụ. CD #293 cập nhật VPS thành công; CD #296 hoàn thành kiểm tra cách ly dữ liệu và đóng gói Docker image, bỏ qua bước cập nhật VPS. Các lượt trong bảng này nằm ngoài 885 lượt đã chốt tại phụ lục 36A.

## 6. Đối chiếu Staging và kết quả sau triển khai

### 6.1. Lần kiểm tra lúc 02:04 ngày 25/12

Ngày 24/12, nhóm khởi chạy [CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246) bằng tay từ nhánh `fix/booking-gallery-cover`. Máy chủ dùng ảnh `sha-644f454ecff2`. Thời điểm kết thúc dưới đây lấy từ nhật ký từng tác vụ.

| Bước | Kết thúc ngày 24/12 | Kết quả |
| - | - | - |
| [Kiểm tra cách ly dữ liệu](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159547247715) | 22:50:13 | Thành công |
| [Đóng gói và đẩy ảnh lên GHCR](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159548280947) | 22:52:23 | Thành công |
| [Cập nhật VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) | 22:55:18 | Thành công |

Nhật ký triển khai ghi nhận HTTP 200 ở `/health` và `/health/ready`, HTTP 403 ở `/metrics` và `/swagger`. Lúc 01:54 ngày 25/12, trang chủ trả HTTP 200. Lần kiểm tra độc lập lúc 02:04 cho kết quả sau.

| Thành phần | Kết quả ngày 25/12 |
| - | - |
| [Trạng thái dịch vụ](https://luxustay.duckdns.org/health) | HTTP 200 · `healthy` |
| [Trạng thái sẵn sàng](https://luxustay.duckdns.org/health/ready) | HTTP 200 · `ready` |
| [Đặt phòng](https://luxustay.duckdns.org/booking) | HTTP 200 · `main-AJFKXHDQ.js` · 1.152.732 byte |

Tệp JavaScript chính trên Staging và tệp dựng cục bộ từ `644f454e` có cùng SHA-256, `429451e49951f17200f62a596cec371d3d3af1d45e712d89e497e54ea0606290`. Phép so sánh xác nhận tệp giao diện. Nhật ký CD cung cấp căn cứ cho phiên bản máy chủ. [Mục 35](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35-Kiem-thu.md) ghi lại các ca đã chạy trực tiếp.

### 6.2. Bản hợp nhất K7 lúc 02:33 ngày 25/12

[CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750) kiểm tra đúng phiên bản `f5653e52` trên `main`. [Frontend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662525113) đạt 1.455/1.455 ca trong 111 tệp. [Backend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662524856) đạt 1.212 ca Application, 4 ca Domain và 245 ca Web API. Tổng cộng 1.461 ca đạt, 1 ca Web API bỏ qua và 0 ca lỗi. [Security Scan](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159666991691) đã đạt trong phạm vi cấu hình của lượt này.

[PR #97](https://github.com/GinNgo/hotel-saas-v2/pull/97) đã hợp nhất vào `develop` lúc 02:14 ngày 25/12 tại [`d81fb015`](https://github.com/GinNgo/hotel-saas-v2/tree/d81fb015613af1904825480c0e302bcf71d41989). [CD #256](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908663) bỏ qua tác vụ VPS. Sau khi [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98) vào nhánh chính, nhóm đối chiếu mã Frontend và Backend trong bản triển khai với d81fb015. Hai cây mã trùng nhau. Các ca công khai trên Staging được chạy riêng bằng Playwright.

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33, trang chủ, trang đặt phòng, `/health` và `/health/ready` trả HTTP 200. Hai phản hồi trạng thái lần lượt là `healthy` và `ready`.

Nhóm so sánh `main-DHYURTMA.js` (1.160.637 byte) với tệp dựng cục bộ từ cây mã Frontend trùng với bản triển khai. Giá trị SHA-256 của hai tệp cùng là `f2a87c37fdd844f2b1d4c7a7f5a8c4834a91f56c14ab0f014acca4ebaa0e3e81`. [Bốn ca công khai](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35B-Playwright.md) đều đạt khi chạy lại sau triển khai.

### 6.3. Phiên bản triển khai lúc 19:16 ngày 25/12

[CD #293](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51782866258) hoàn tất lúc 19:16:27 trên nhánh `main` tại commit `1dac115cf302`. [Nhật ký triển khai](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51782866258/job/160087968510) ghi nhận Backend và Frontend chạy Docker image có thẻ `sha-1dac115cf302`. Các kiểm tra trạng thái sau triển khai cho kết quả:

| Thành phần | Kết quả |
| - | - |
| [Health](https://luxustay.duckdns.org/health) | HTTP 200 – healthy |
| [Readiness](https://luxustay.duckdns.org/health/ready) | HTTP 200 – ready, database connected |
| Metrics | HTTP 403 |
| Swagger | HTTP 403 |
| Smoke test VietQR và geolocation | Đạt theo nhật ký CD |

Lần kiểm tra trực tiếp lúc 19:53 ngày 25/12 xác nhận hai đường dẫn health và readiness hoạt động; [cổng đặt phòng](https://luxustay.duckdns.org/booking) hiển thị giao diện và dữ liệu lưu trú. Đây là kiểm tra trạng thái dịch vụ và giao diện công khai, chưa thay thế kiểm thử đầy đủ các luồng nghiệp vụ có đăng nhập.

Docker image của hai phiên bản `sha-1dac115cf302` và `sha-498e58e1b53e` đều có trên GHCR. Thẻ `latest` tại thời điểm đối chiếu thuộc bản `develop` mới hơn; VPS vẫn được xác định theo thẻ commit trong nhật ký CD #293, không căn cứ vào thẻ `latest`.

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

Minh chứng: [Báo cáo diễn tập sao lưu, phục hồi và rollback](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

## 8. Môi trường triển khai và tài liệu liên quan

| Nội dung | Đường dẫn |
| - | - |
| Kho mã nguồn | [GitHub Repository](https://github.com/GinNgo/hotel-saas-v2) |
| Môi trường triển khai | [LuxeStay Cloud](https://luxustay.duckdns.org) |
| Cổng đặt phòng khách hàng | [Booking Portal](https://luxustay.duckdns.org/booking) |
| Tệp cấu hình pipeline | [.github/workflows](https://github.com/GinNgo/hotel-saas-v2/tree/develop/.github/workflows) |
| Lịch sử CI/CD | [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) |
| Docker image | [Backend](https://github.com/GinNgo/hotel-saas-v2/pkgs/container/hotel-saas-backend), [Frontend](https://github.com/GinNgo/hotel-saas-v2/pkgs/container/hotel-saas-frontend) |
| Phụ lục lịch sử pipeline | [36A-Lich-su.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36A-Lich-su.md) |
| Báo cáo chất lượng mã nguồn | [34-Chat-luong-ma.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/34-Chat-luong-ma.md) |
| Báo cáo kiểm thử | [35-Kiem-thu.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35-Kiem-thu.md) |

## 9. Kết luận

Nhóm đã xây dựng pipeline CI/CD, lưu lịch sử các lượt chạy và triển khai hệ thống trên VPS. Tại mốc thống kê, 49/56 tác vụ triển khai có kết quả đã thành công. Lần cập nhật lúc 19:16 ngày 25/12 trên nhánh `main` tại `1dac115c` đã hoàn thành; các kiểm tra trạng thái dịch vụ đạt. Lượt CD trên `develop` tại `498e58e1` chỉ đóng gói và đẩy Docker image, không cập nhật VPS.

Kết quả kiểm thử và số liệu phục hồi được ghi nhận theo từng phiên bản, từng thời điểm thực hiện. Chưa đo lại thời gian khôi phục hoặc kiểm thử đầy đủ các luồng có đăng nhập trên bản triển khai mới nhất.

---

[Danh mục báo cáo](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/README.md)
