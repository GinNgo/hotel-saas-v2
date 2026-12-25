**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO KHO MÃ NGUỒN VÀ LỊCH SỬ PHÁT TRIỂN

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 16:50 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường triển khai:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

**Đối chiếu tại 7afb2ca8 và 0b9d1b0e ngày 25/12.** [Nhánh main](https://github.com/GinNgo/hotel-saas-v2/tree/7afb2ca88f738c53880accfe4d2f1bfefbbb2216) có 574 commit. [Nhánh develop](https://github.com/GinNgo/hotel-saas-v2/tree/0b9d1b0eaa4886495066cff315a9864ade4efafc) có 577 commit. Hai nhánh chung 572 commit nên có tổng cộng 579 commit riêng biệt. Sáu tệp khác nhau đều thuộc thư mục báo cáo. Bảng bên dưới giữ kết quả tại các mốc ngày 24/12 để đối chiếu.

---

## 1. Kho mã nguồn và lịch sử commit

Nhóm sử dụng GitHub để quản lý mã nguồn, tài liệu, lịch sử phát triển và quá trình tích hợp, triển khai hệ thống. Kho mã nguồn được đặt ở chế độ công khai (Public), cho phép giảng viên hướng dẫn và hội đồng truy cập, xem lịch sử commit và clone mã nguồn mà không cần cấp quyền riêng.

Nhóm tích hợp công việc trên nhánh `develop` và phát hành từ nhánh `main`. Các số liệu được thống kê tại mốc 23:59 ngày 24/12/2026 theo giờ Việt Nam.

| Nhánh | Mã commit tại mốc thống kê | Commit thường | Commit hợp nhất | Tổng |
| - | - | -: | -: | -: |
| [`main`](https://github.com/GinNgo/hotel-saas-v2/commits/7724b38039712c534d4e1bde282c19ab25c66d37/) | [`7724b380`](https://github.com/GinNgo/hotel-saas-v2/commit/7724b380) | 395 | 135 | 530 |
| [`develop`](https://github.com/GinNgo/hotel-saas-v2/commits/76882dc3df82375e0bd474987e7acc23da67f2e9/) | [`76882dc3`](https://github.com/GinNgo/hotel-saas-v2/commit/76882dc3) | 408 | 116 | 524 |

Hai nhánh có 509 commit chung, 21 commit chỉ xuất hiện trên `main` và 15 commit chỉ xuất hiện trên `develop`. Tổng số commit không trùng lặp là 545.

Kết quả [so sánh hai phiên bản](https://github.com/GinNgo/hotel-saas-v2/compare/7724b38039712c534d4e1bde282c19ab25c66d37..76882dc3df82375e0bd474987e7acc23da67f2e9) ghi nhận 9 tệp khác nhau, đều thuộc thư mục `docs/`. Mã nguồn Backend, Frontend, cấu hình triển khai và quy trình GitHub Actions trùng khớp tại hai mốc thống kê.

## 2. Quá trình phát triển

Lịch sử phát triển bắt đầu từ commit [`4acf3726`](https://github.com/GinNgo/hotel-saas-v2/commit/4acf3726) ngày 14/10/2026. Đến ngày 24/12/2026, mỗi nhánh có 61 ngày ghi nhận commit.

| Giai đoạn | main | develop | Công việc tiêu biểu |
| - | -: | -: | - |
| 14–31/10/2026 | 103 | 103 | Xây dựng kiến trúc hệ thống, xác thực, phân quyền và các phân hệ nghiệp vụ quản lý khách sạn. |
| 01–30/11/2026 | 202 | 202 | Hoàn thiện nghiệp vụ đặt phòng, buồng phòng, hoàn tiền, hóa đơn, thông báo thời gian thực; kiểm thử bảo mật và triển khai hệ thống giám sát. |
| 01–24/12/2026 | 225 | 219 | Hoàn thiện ca thu ngân, CRM, SmartLock, đa ngôn ngữ, tìm kiếm cơ sở lưu trú, tối ưu hiệu năng, kiểm thử hồi quy và tổng hợp tài liệu. |
| **Tổng cộng** | **530** | **524** | |

Số liệu bao gồm cả commit thông thường và commit hợp nhất, được thống kê theo thời điểm Git ghi nhận commit và quy đổi về giờ Việt Nam.

## 3. Minh chứng đóng góp của từng thành viên

Các commit dưới đây được sử dụng để đối chiếu công việc của từng thành viên với mã nguồn và kết quả thực hiện trong quá trình phát triển đề tài.

| Thành viên | Commit tiêu biểu | Nội dung công việc |
| - | - | - |
| Ngô Võ Tuấn An | [`68ab90c`](https://github.com/GinNgo/hotel-saas-v2/commit/68ab90c) | Hoàn thiện hệ thống giám sát Prometheus và Loki. |
| Ngô Võ Tuấn An | [`796977c`](https://github.com/GinNgo/hotel-saas-v2/commit/796977c) | Xây dựng khung đa ngôn ngữ VI/EN và chức năng chuyển đổi ngôn ngữ. |
| Ngô Võ Tuấn An | [`940c718`](https://github.com/GinNgo/hotel-saas-v2/commit/940c718) | Tích hợp giao diện giám sát bốn tầng và báo cáo độ phủ kiểm thử Frontend. |
| Ngô Võ Tuấn An | [`950eaf65`](https://github.com/GinNgo/hotel-saas-v2/commit/950eaf65) | Bổ sung lịch sử trò chuyện của khách, liên hệ cơ sở lưu trú và bàn giao ca. |
| Ngô Võ Tuấn An | [`6565019d`](https://github.com/GinNgo/hotel-saas-v2/commit/6565019d) | Kiểm thử phiên đăng nhập và chế độ làm việc tại trụ sở sau khi tải lại trang. |
| Nguyễn Khôi Nguyên | [`96a559a`](https://github.com/GinNgo/hotel-saas-v2/commit/96a559a) | Bổ sung mã QR hóa đơn và bộ lọc báo cáo. |
| Nguyễn Khôi Nguyên | [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) | Rà soát phân quyền báo cáo và cập nhật kịch bản kiểm thử tải k6. |
| Nguyễn Khôi Nguyên | [`d2bec821`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821) | Tối ưu API danh mục tỉnh bằng cách lưu sẵn dữ liệu JSON. |
| Nguyễn Khôi Nguyên | [`3794ed0c`](https://github.com/GinNgo/hotel-saas-v2/commit/3794ed0c) | Sửa nhãn truy cập trang giám sát và bổ sung kiểm thử hồi quy. |
| Trần Trọng Tân | [`5e39c97`](https://github.com/GinNgo/hotel-saas-v2/commit/5e39c97) | Phát triển nghiệp vụ buồng phòng và quy trình chuyển đổi trạng thái phòng. |
| Trần Trọng Tân | [`1e82fb16`](https://github.com/GinNgo/hotel-saas-v2/commit/1e82fb16) | Phát triển quy trình hoàn tiền D23 và thông báo thời gian thực bằng SignalR. |
| Trần Trọng Tân | [`f74bb52`](https://github.com/GinNgo/hotel-saas-v2/commit/f74bb52) | Xử lý và kiểm thử trường hợp chi hoàn tiền đồng thời, kiểm soát giao dịch chi trùng. |
| Trần Trọng Tân | [`965439e`](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) | Phát triển CRM, cập nhật RBAC, Cross-Branch Security và Playwright E2E. |
| Trần Trọng Tân | [`0791dbb`](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb) | Phát triển các thành phần nghiệp vụ và giao diện CashierShift, GuestProfile, SmartLock. |
| Trần Trọng Tân | [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f) | Cập nhật bộ kiểm thử Playwright, kiểm tra Staging và chuẩn bị tài liệu UAT. |
| Trần Trọng Tân | [`6d5a80b`](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b) | Tổng hợp kết quả kiểm thử độc lập, đối chiếu tồn phòng M03 và kiểm chứng kỹ thuật UAT/KPI. |

### Các commit phối hợp giữa các thành viên

| Commit | Thành viên | Nội dung |
| - | - | - |
| [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375) | An, Nguyên | Hoàn thiện đa ngôn ngữ cho danh mục và báo cáo, bổ sung xác nhận giá do AI đề xuất và cập nhật kịch bản k6. |
| [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae) | An, Tân | Tích hợp API, cơ sở dữ liệu cho ca thu ngân, hồ sơ khách hàng, SmartLock; hoàn thiện đa ngôn ngữ và kiểm thử Playwright. |

Các commit phối hợp trên do An thực hiện và có thông tin đồng tác giả (`Co-authored-by`) của thành viên tương ứng.

Trong quá trình phát triển, nhóm ghi nhận ba commit [`57586f1`](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1), [`ec05c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b) và [`55b6c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b) đứng tên tác giả `AI Engineer` do cấu hình Git trên máy của An chưa được chuẩn hóa. Thông tin tác giả đã được điều chỉnh cho các commit tiếp theo.

Chi tiết được ghi nhận tại [Báo cáo giải trình Tuần 6 và chuẩn hóa Tuần 7](../GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md).

Phạm vi trách nhiệm, công việc và kết quả của từng thành viên được trình bày tại [Báo cáo phân công công việc](29-Phan-cong.md).

## 4. Các phiên bản dùng trong hồ sơ

| Mốc | Phiên bản | Phạm vi đối chiếu |
| - | - | - |
| 17/12/2026 | [`2db3912d`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d) | Kiểm thử Playwright trên Staging, đạt 19/19 kịch bản. |
| 22/12/2026 | [`ccedbb99`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99) | Đối chiếu tài liệu đặc tả yêu cầu và thiết kế hệ thống SRS/SDD. |
| 23/12/2026 | [`b0cad3e9`](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9) | Phân tích tĩnh và đo độ phủ kiểm thử trên nhánh giao diện. |
| 24/12/2026 | [`8356a94b`](https://github.com/GinNgo/hotel-saas-v2/commit/8356a94b) | Tích hợp bản đồ, thư viện ảnh phòng và chức năng hỗ trợ khách qua PR #93. |
| 24/12/2026 | [`7724b380`](https://github.com/GinNgo/hotel-saas-v2/commit/7724b380) | Mốc thống kê lịch sử nhánh `main`. |
| 24/12/2026 | [`76882dc3`](https://github.com/GinNgo/hotel-saas-v2/commit/76882dc3) | Mốc thống kê lịch sử nhánh `develop`. |
| 25/12/2026 | [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/commit/f5653e52) | Hợp nhất PR #98, cập nhật chức năng đặt phòng và thanh toán SePay, triển khai lên VPS. |

## 5. Kết quả tích hợp và triển khai

Nhóm sử dụng GitHub Actions để thực hiện kiểm thử tự động, quét bảo mật, đóng gói Docker Image và triển khai hệ thống lên VPS.

| Phiên bản | Kết quả CI | Kết quả CD |
| - | - | - |
| `main` – `7724b380` | [CI #617](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472648): Hai ca kiểm thử WebAPI thất bại. | [CD #250](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472561): Triển khai VPS thành công. |
| `develop` – `76882dc3` | [CI #621](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622705106): Thành công ở lần chạy thứ hai. | [CD #254](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622704946): Đóng gói và đẩy Docker Image thành công, không cập nhật VPS. |
| `main` – `f5653e52` | [CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750): Thành công. | [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778): Triển khai VPS thành công ngày 25/12/2026. |

Chi tiết cấu hình pipeline, lịch sử chạy và triển khai được trình bày tại [Báo cáo tích hợp và triển khai liên tục](36-CI-CD.md).

## 6. Tra cứu mã nguồn và kiểm tra số liệu

### 6.1. Cấu trúc kho mã nguồn

| Nội dung | Đường dẫn |
| - | - |
| Backend | [`backend/src`](https://github.com/GinNgo/hotel-saas-v2/tree/main/backend/src) |
| Frontend | [`frontend/src/app`](https://github.com/GinNgo/hotel-saas-v2/tree/main/frontend/src/app) |
| Kiểm thử Backend | [`backend/tests`](https://github.com/GinNgo/hotel-saas-v2/tree/main/backend/tests) |
| Kiểm thử Playwright | [`frontend/e2e`](https://github.com/GinNgo/hotel-saas-v2/tree/main/frontend/e2e) |
| Kiểm thử hiệu năng | [`scripts/load-tests`](https://github.com/GinNgo/hotel-saas-v2/tree/main/scripts/load-tests) |
| Đặc tả yêu cầu và thiết kế | [`docs/srs`](https://github.com/GinNgo/hotel-saas-v2/tree/main/docs/srs), [`docs/sdd`](https://github.com/GinNgo/hotel-saas-v2/tree/main/docs/sdd) |
| Báo cáo và nhật ký sử dụng AI | [`docs/reports`](https://github.com/GinNgo/hotel-saas-v2/tree/main/docs/reports), [`docs/ai-usage-log`](https://github.com/GinNgo/hotel-saas-v2/tree/main/docs/ai-usage-log) |
| Cấu hình CI/CD và triển khai | [`.github/workflows`](https://github.com/GinNgo/hotel-saas-v2/tree/main/.github/workflows), [`deploy`](https://github.com/GinNgo/hotel-saas-v2/tree/main/deploy) |

### 6.2. Kiểm tra lại lịch sử commit

Có thể sử dụng các lệnh Git sau để tải kho mã nguồn và kiểm tra số liệu tại hai mốc thống kê ngày 24/12/2026:

```bash
git clone https://github.com/GinNgo/hotel-saas-v2.git
cd hotel-saas-v2

git rev-list --count 7724b380
git rev-list --count 76882dc3
git rev-list --left-right --count 7724b380...76882dc3
git rev-list --count 7724b380 76882dc3
git diff --name-only 7724b380 76882dc3
```

Kết quả đối chiếu:

| Nội dung | Kết quả |
| - | -: |
| Tổng commit tại mốc `7724b380` | 530 |
| Tổng commit tại mốc `76882dc3` | 524 |
| Commit chỉ có trên `main` | 21 |
| Commit chỉ có trên `develop` | 15 |
| Tổng commit không trùng lặp | 545 |
| Số tệp khác nhau giữa hai phiên bản | 9 |

### 6.3. Đường dẫn tra cứu

- [Kho mã nguồn GitHub](https://github.com/GinNgo/hotel-saas-v2).

- [Danh sách nhánh](https://github.com/GinNgo/hotel-saas-v2/branches).

- [Lịch sử Pull Request](https://github.com/GinNgo/hotel-saas-v2/pulls?q=is%3Apr).

- [Lịch sử GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions).

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
