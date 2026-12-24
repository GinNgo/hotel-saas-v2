**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ KỸ THUẬT THÀNH PHỐ HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO KHO MÃ NGUỒN VÀ LỊCH SỬ PHÁT TRIỂN

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 24/12/2026\
**Hạn nộp:** 16:50 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Thông tin kho mã nguồn

Nhóm sử dụng Git và GitHub để quản lý mã nguồn, theo dõi quá trình phát triển, tích hợp công việc của các thành viên và lưu trữ tài liệu của đề tài.

| Nội dung | Thông tin |
| - | - |
| Tên repository | `hotel-saas-v2` |
| Chủ sở hữu | GinNgo |
| Đường dẫn repository | [https://github.com/GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2) |
| Chế độ truy cập | Public |
| Nhánh mặc định | `main` |
| Nhánh tích hợp | `develop` |
| Lịch sử commit | [Commits](https://github.com/GinNgo/hotel-saas-v2/commits/main/) |
| Danh sách nhánh | [Branches](https://github.com/GinNgo/hotel-saas-v2/branches) |
| Lịch sử Pull Request | [Pull Requests](https://github.com/GinNgo/hotel-saas-v2/pulls?q=is%3Apr) |
| Lịch sử CI/CD | [GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) |

Repository được thiết lập ở chế độ công khai. Giảng viên hướng dẫn và hội đồng có thể truy cập mã nguồn, tài liệu, lịch sử commit và tải repository về máy mà không cần được cấp quyền chỉnh sửa.

## 2. Quản lý nhánh và lịch sử commit

### 2.1. Phân chia nhánh phát triển

| Nhánh | Mục đích sử dụng |
| - | - |
| `main` | Lưu trữ các phiên bản phát hành của hệ thống. |
| `develop` | Tích hợp và kiểm tra công việc của các thành viên trước khi phát hành. |
| `feature/*` | Phát triển chức năng, sửa lỗi và kiểm thử theo từng nhiệm vụ. |

Các thành viên thực hiện công việc trên nhánh phù hợp và đưa thay đổi vào nhánh tích hợp thông qua Pull Request. Nhóm trưởng phụ trách kiểm tra, tích hợp mã nguồn và phát hành hệ thống.

### 2.2. Thống kê lịch sử commit

Mốc khởi tạo mã nguồn được ghi nhận ngày 14/10/2026 tại commit [`4acf372`](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1).

Kết quả thống kê tại các phiên bản ngày 24/12/2026:

| Nhánh | Số commit | Commit tại mốc thống kê | Thời điểm commit (giờ Việt Nam) |
| - | -: | - | - |
| `main` | 528 | [`8356a94`](https://github.com/GinNgo/hotel-saas-v2/commit/8356a94be36d06faecc185f1795726a07601d752) | 14:26 ngày 24/12/2026 |
| `develop` | 512 | [`8ebbb48`](https://github.com/GinNgo/hotel-saas-v2/commit/8ebbb48630501faeed018d6afc6bed6f39e1d8b5) | 18:24 ngày 24/12/2026 |

Số lượng commit bao gồm các commit phát triển và commit hợp nhất thuộc lịch sử của từng nhánh.

Tại hai mốc trên, nhánh `main` có 19 commit không thuộc lịch sử `develop`, trong khi nhánh `develop` có 3 commit không thuộc lịch sử `main`.

**Minh chứng:**

- [Lịch sử commit nhánh main](https://github.com/GinNgo/hotel-saas-v2/commits/main/).

- [Lịch sử commit nhánh develop](https://github.com/GinNgo/hotel-saas-v2/commits/develop/).

- [So sánh hai phiên bản tại mốc thống kê](https://github.com/GinNgo/hotel-saas-v2/compare/8356a94be36d06faecc185f1795726a07601d752...8ebbb48630501faeed018d6afc6bed6f39e1d8b5).

## 3. Các phiên bản mã nguồn phục vụ đối chiếu

| Nội dung | Phiên bản | Minh chứng |
| - | - | - |
| Khởi tạo kiến trúc hệ thống | [`4acf372`](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) | Kiến trúc Backend, đa doanh nghiệp, xác thực, phân quyền và CI/CD ban đầu. |
| Kiểm thử Playwright ngày 17/12/2026 | [`2db3912`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c) | [Biên bản kiểm thử 19/19 kịch bản](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md). |
| Đặc tả yêu cầu và thiết kế | [`ccedbb9`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) | [Báo cáo SRS/SDD](33-SRS-SDD.md). |
| Phân tích tĩnh và độ phủ mã nguồn | [`b0cad3e`](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | [Báo cáo chất lượng mã nguồn](34-Chat-luong-ma.md), [Báo cáo kiểm thử](35-Kiem-thu.md). |
| Phát hành hệ thống ngày 24/12/2026 | [`8356a94`](https://github.com/GinNgo/hotel-saas-v2/commit/8356a94be36d06faecc185f1795726a07601d752) | [Pull Request #93](https://github.com/GinNgo/hotel-saas-v2/pull/93). |
| Cập nhật hồ sơ ngày 24/12/2026 | [`8ebbb48`](https://github.com/GinNgo/hotel-saas-v2/commit/8ebbb48630501faeed018d6afc6bed6f39e1d8b5) | Cập nhật tài liệu phân công công việc trên nhánh `develop`. |

Các mốc commit được sử dụng để đối chiếu mã nguồn với kết quả kiểm thử, tài liệu thiết kế và lịch sử triển khai tương ứng.

## 4. Cấu trúc kho mã nguồn

| Thư mục | Nội dung |
| - | - |
| [backend/src](../../../backend/src) | Mã nguồn Backend, mô hình dữ liệu, xử lý nghiệp vụ và REST API. |
| [backend/tests](../../../backend/tests) | Mã nguồn kiểm thử tự động Backend. |
| [frontend/src/app](../../../frontend/src/app) | Mã nguồn giao diện Angular và các phân hệ chức năng. |
| [frontend/e2e](../../../frontend/e2e) | Mã nguồn kiểm thử End-to-End bằng Playwright. |
| [docs/srs](../../srs) | Tài liệu đặc tả yêu cầu phần mềm. |
| [docs/sdd](../../sdd) | Tài liệu thiết kế hệ thống. |
| [docs/reports](..) | Báo cáo tiến độ, báo cáo kiểm thử và các biên bản kỹ thuật. |
| [docs/ai-usage-log](../../ai-usage-log) | Nhật ký sử dụng AI trong quá trình phát triển. |
| [scripts/load-tests](../../../scripts/load-tests) | Kịch bản kiểm thử tải bằng k6. |
| [.github/workflows](../../../.github/workflows) | Tệp cấu hình GitHub Actions CI/CD. |
| [deploy](../../../deploy) | Tệp cấu hình và script triển khai hệ thống. |

Hồ sơ báo cáo của nhóm được lưu tại [docs/reports/2026-12-25](https://github.com/GinNgo/hotel-saas-v2/tree/develop/docs/reports/2026-12-25) trên nhánh `develop`.

## 5. Minh chứng tích hợp và triển khai mã nguồn

Ngày 24/12/2026, phiên bản `8356a94` trên nhánh `main` được kiểm thử và triển khai thành công thông qua GitHub Actions.

| Nội dung | Kết quả |
| - | - |
| Phiên bản mã nguồn | [`8356a94`](https://github.com/GinNgo/hotel-saas-v2/commit/8356a94be36d06faecc185f1795726a07601d752) |
| Kiểm tra tích hợp | [CI #604 – Thành công](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913213) |
| Đóng gói và triển khai | [CD #238 – Thành công](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913144) |
| Docker image tag | `sha-8356a94be36d` |
| Thời điểm xác nhận triển khai | 14:33:31 ngày 24/12/2026 |
| Nhật ký triển khai VPS | [Rolling Deploy to VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913144/job/159275101576) |
| Môi trường triển khai | [https://luxustay.duckdns.org](https://luxustay.duckdns.org) |

Chi tiết cấu hình và lịch sử chạy pipeline được trình bày tại [Báo cáo tích hợp và triển khai liên tục](36-CI-CD.md).

## 6. Hướng dẫn truy xuất lịch sử mã nguồn

Hội đồng có thể tải repository và truy xuất đầy đủ lịch sử phát triển bằng các lệnh Git sau:

```bash
git clone https://github.com/GinNgo/hotel-saas-v2.git
cd hotel-saas-v2
git fetch --all
git log --all --oneline
```

Đối chiếu số lượng commit tại các phiên bản đã thống kê:

```bash
git rev-list --count 8356a94be36d06faecc185f1795726a07601d752
git rev-list --count 8ebbb48630501faeed018d6afc6bed6f39e1d8b5
git rev-list --left-right --count 8356a94be36d06faecc185f1795726a07601d752...8ebbb48630501faeed018d6afc6bed6f39e1d8b5
```

Kết quả tương ứng là 528 commit trên `main`, 512 commit trên `develop` và chênh lệch lịch sử hai nhánh là `19 3`.

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
