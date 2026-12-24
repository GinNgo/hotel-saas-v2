# 31. Kho mã nguồn và lịch sử phát triển

**Kho GitHub công khai** · [https://github.com/GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)

**Đề tài 578** · Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
Tên sản phẩm theo [bản cam kết](https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md?plain=1#L5) **Hotel SaaS Platform v2 - LuxeStay Cloud**\
Trường Đại học Công nghệ Kỹ thuật TP. Hồ Chí Minh · Khoa Công nghệ Thông tin\
Giảng viên hướng dẫn **TS. Huỳnh Xuân Phụng**\
Hạn nộp **16:50 ngày 25/12/2026** · Số liệu đến **23:59 ngày 24/12/2026** (giờ Việt Nam)

## 1. Đọc lịch sử hai nhánh

Nhóm tích hợp thay đổi trên `develop` và phát hành từ `main`, nhánh mặc định của kho. Chọn tên nhánh để xem lịch sử tại mốc thống kê. Số liệu giữ nguyên khi nhóm cập nhật báo cáo hoặc bổ sung mã nguồn.

| Nhánh | Mốc ngày 24/12 | Giờ tạo commit | Commit thường | Commit hợp nhất | Tổng |
|---|---|---:|---:|---:|---:|
| [`main`](https://github.com/GinNgo/hotel-saas-v2/commits/7724b38039712c534d4e1bde282c19ab25c66d37/) | [`7724b380`](https://github.com/GinNgo/hotel-saas-v2/commit/7724b38039712c534d4e1bde282c19ab25c66d37) | 22:20 | 395 | 135 | **530** |
| [`develop`](https://github.com/GinNgo/hotel-saas-v2/commits/76882dc3df82375e0bd474987e7acc23da67f2e9/) | [`76882dc3`](https://github.com/GinNgo/hotel-saas-v2/commit/76882dc3df82375e0bd474987e7acc23da67f2e9) | 23:15 | 408 | 116 | **524** |

Hai nhánh có chung **509 commit**. Có 21 commit chỉ xuất hiện trên `main` và 15 commit chỉ xuất hiện trên `develop`. Sau khi loại phần trùng, hai lịch sử có **545 commit khác nhau**.

Khi [so sánh trực tiếp hai phiên bản](https://github.com/GinNgo/hotel-saas-v2/compare/7724b38039712c534d4e1bde282c19ab25c66d37..76882dc3df82375e0bd474987e7acc23da67f2e9), nhóm tìm thấy 9 tệp khác nhau, đều thuộc `docs/`. Mã backend, giao diện, cấu hình triển khai và quy trình GitHub Actions trùng khớp tại hai mốc này.

## 2. Quá trình phát triển

Lịch sử bắt đầu từ [`4acf3726`](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) ngày 14/10/2026. Đến ngày 24/12, mỗi nhánh có 61 ngày ghi nhận commit. Nhóm tính cả các lần hợp nhất và phân tháng theo thời điểm Git ghi nhận commit, quy đổi về giờ Việt Nam.

| Giai đoạn | main | develop | Công việc tiêu biểu |
|---|---:|---:|---|
| 14–31/10 | 103 | 103 | Xây dựng kiến trúc .NET, xác thực, phân quyền và [tích hợp nghiệp vụ buồng phòng](https://github.com/GinNgo/hotel-saas-v2/pull/4). |
| 01–30/11 | 202 | 202 | Triển khai duyệt hoàn tiền tại quầy, kiểm tra chi hoàn đồng thời và [bổ sung giám sát hệ thống](https://github.com/GinNgo/hotel-saas-v2/commit/68ab90c45aaf82c6919d4d5c40ccc9dd4d2937e6). |
| 01–24/12 | 225 | 219 | Bổ sung [tìm kiếm trên bản đồ](https://github.com/GinNgo/hotel-saas-v2/commit/e0459febe0b95bcbc98c43a6df7c177a4cd9169c), tối ưu API danh mục tỉnh và kiểm thử lại các bước đặt phòng. |

## 3. Minh chứng theo thành viên

| Thành viên | MSSV | Thay đổi có thể kiểm tra trong mã nguồn |
|---|---|---|
| **Ngô Võ Tuấn An** (trưởng nhóm) · [GinNgo](https://github.com/GinNgo) | 24TX810001 | [`950eaf65`](https://github.com/GinNgo/hotel-saas-v2/commit/950eaf650c7eb3baccd23a1d1f177a823e3ae6a9) bổ sung lịch sử trò chuyện của khách, liên hệ cơ sở và bàn giao ca. [`6565019d`](https://github.com/GinNgo/hotel-saas-v2/commit/6565019ddd8af280ea6a845ffae6f60fd16ca0c2) kiểm tra phiên đăng nhập và chế độ làm việc tại trụ sở sau khi tải lại trang. |
| **Nguyễn Khôi Nguyên** · [khoinguyen1310](https://github.com/khoinguyen1310) | 24TX810011 | [`d2bec821`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c) lưu sẵn dữ liệu JSON của danh mục tỉnh để tránh chuyển đổi lặp lại. [`3794ed0c`](https://github.com/GinNgo/hotel-saas-v2/commit/3794ed0c91ec3b120b2456106eea8ac43df52ded) sửa nhãn truy cập trang giám sát và bổ sung kiểm thử hồi quy trong [PR #88](https://github.com/GinNgo/hotel-saas-v2/pull/88). |
| **Trần Trọng Tân** · [trantrongtan096](https://github.com/trantrongtan096) | 24TX810025 | [`1e82fb16`](https://github.com/GinNgo/hotel-saas-v2/commit/1e82fb1672278596e15dc57c97d4f61fca595178) triển khai quy trình duyệt hoàn tiền D23. [`f74bb52f`](https://github.com/GinNgo/hotel-saas-v2/commit/f74bb52fc14b947eebcd2a34bc3d70059eed6f2c) kiểm tra trường hợp hai thu ngân cùng xác nhận chi cho một yêu cầu. [Biên bản tuần 05](https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L76-L88) ghi nhận chỉ một lần chi thành công. |

[Bảng phân công theo 11 sprint](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/2026-12-25/29-Phan-cong-theo-sprint.md) trình bày nhiệm vụ và kết quả của từng người. Một số thành viên sử dụng nhiều tên tác giả Git, nên nhóm đối chiếu theo thay đổi cụ thể và báo cáo tuần.

## 4. Các phiên bản dùng trong hồ sơ

| Mốc | Phiên bản | Phạm vi đối chiếu |
|---|---|---|
| 17/12 | [`2db3912d`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c) | [Biên bản Playwright](https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) ghi nhận 19/19 kịch bản đạt trên môi trường thử nghiệm ở phiên bản này. |
| 22/12 | [`ccedbb99`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) | [Mục 33](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/2026-12-25/33-SRS-SDD.md) dùng mốc này để đối chiếu đặc tả yêu cầu và thiết kế hệ thống. |
| 23/12 | [`b0cad3e9`](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | [Mục 34](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/2026-12-25/34-Chat-luong-ma.md) và [mục 35](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/2026-12-25/35-Kiem-thu.md) dùng mã trên nhánh giao diện để phân tích tĩnh và đo độ phủ. |
| 24/12 | [`8356a94b`](https://github.com/GinNgo/hotel-saas-v2/commit/8356a94be36d06faecc185f1795726a07601d752) | [PR #93](https://github.com/GinNgo/hotel-saas-v2/pull/93) đưa bản đồ, thư viện ảnh phòng và chức năng hỗ trợ khách lên `main`. [CI #604](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913213) và [CD #238](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913144) đều thành công. |

## 5. Kết quả tích hợp và triển khai ngày 24/12

[PR #94](https://github.com/GinNgo/hotel-saas-v2/pull/94) đưa báo cáo tuần 11 và biểu mẫu khai báo AI lên `main`. [PR #95](https://github.com/GinNgo/hotel-saas-v2/pull/95) đưa hai tài liệu đó lên `develop`. Nhóm sau đó cập nhật bảng phân công theo sprint tại [`76882dc3`](https://github.com/GinNgo/hotel-saas-v2/commit/76882dc3df82375e0bd474987e7acc23da67f2e9).

| Phiên bản | Kiểm tra tích hợp (CI) | Đóng gói và triển khai (CD) |
|---|---|---|
| `main` · `7724b380` | [CI #617](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472648) ghi nhận [hai ca kiểm thử WebAPI](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472648/job/159531274195) thất bại khi kiểm tra cách nhóm đường dẫn 404 và giới hạn số khóa thống kê. | [CD #250](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472561) thành công. [Bước cập nhật VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51613472561/job/159533662913) hoàn tất lúc 22:27 với thẻ `sha-7724b3803971`. |
| `develop` · `76882dc3` | [CI #621](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622705106) thành công ở lần chạy thứ hai. Backend, frontend và bước quét bảo mật đều đạt. | [CD #254](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51622704946) kiểm tra cách ly dữ liệu, đóng gói và đẩy ảnh Docker lên GHCR. Bước cập nhật VPS được bỏ qua. |

Hai quy trình chạy độc lập. Khi đánh giá bản đã triển khai, cần đọc cả kết quả kiểm thử và [nhật ký triển khai](https://github.com/GinNgo/hotel-saas-v2/actions) của cùng một commit.

## 6. Tra cứu mã nguồn và kiểm tra lại số liệu

| Nội dung | Vị trí trên `main` tại `7724b380` |
|---|---|
| Xử lý nghiệp vụ và giao diện | [`backend/src`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/backend/src) · [`frontend/src/app`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/frontend/src/app) |
| Kiểm thử tự động và thử tải | [`backend/tests`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/backend/tests) · [`frontend/e2e`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/frontend/e2e) · [`scripts/load-tests`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/scripts/load-tests) |
| Đặc tả và thiết kế | [`docs/srs`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/docs/srs) · [`docs/sdd`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/docs/sdd) |
| Báo cáo và nhật ký sử dụng AI | [`docs/reports`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/docs/reports) · [`docs/ai-usage-log`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/docs/ai-usage-log) |
| Tích hợp và triển khai | [`.github/workflows`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/.github/workflows) · [`deploy`](https://github.com/GinNgo/hotel-saas-v2/tree/7724b38039712c534d4e1bde282c19ab25c66d37/deploy) |

Sau khi tải kho đầy đủ, có thể dùng các lệnh sau để kiểm tra hai mốc. Các lệnh dùng mã commit cố định để có thể lặp lại phép đếm trên cùng phiên bản.

```bash
git clone https://github.com/GinNgo/hotel-saas-v2.git
cd hotel-saas-v2
git rev-list --count 7724b380
git rev-list --count 76882dc3
git rev-list --left-right --count 7724b380...76882dc3
git rev-list --count 7724b380 76882dc3
git diff --name-only 7724b380 76882dc3
```

Bốn lệnh `rev-list` lần lượt trả về `530`, `524`, `21 15` và `545`. Lệnh `diff` liệt kê 9 tệp tài liệu khác nhau.

[Danh sách nhánh](https://github.com/GinNgo/hotel-saas-v2/branches) · [Các yêu cầu hợp nhất](https://github.com/GinNgo/hotel-saas-v2/pulls?q=is%3Apr) · [Hồ sơ ngày 25/12](https://github.com/GinNgo/hotel-saas-v2/tree/develop/docs/reports/2026-12-25) · [Môi trường thử nghiệm](https://luxustay.duckdns.org)
