# 36. Tích hợp và triển khai liên tục

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:35 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

Địa chỉ trình diễn của nhóm là [LuxeStay trên môi trường thử nghiệm](https://luxustay.duckdns.org/booking). Lần cập nhật máy chủ thành công gần nhất có bằng chứng trong GitHub Actions là **CD #221 lúc 21:31 ngày 22/12**, bản [da6afe5](https://github.com/GinNgo/hotel-saas-v2/commit/da6afe5f363bcc77fadf1ac1cb88414aaafd65a1). Lượt CD #222 sáng 23/12 tạo được ảnh triển khai nhưng bỏ qua bước cập nhật máy chủ.

## Cấu hình quy trình

| Tệp cấu hình tại [5f643a4](https://github.com/GinNgo/hotel-saas-v2/commit/5f643a45bb1ffd46dade6d656b00e4db12775978) | Thời điểm chạy | Công việc |
|---|---|---|
| [ci.yml](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/.github/workflows/ci.yml) | Khi đẩy mã hoặc mở yêu cầu hợp nhất vào `main` và `develop` | Dựng máy chủ và giao diện, kiểm thử, thu độ phủ máy chủ và kiểm tra bảo mật trước khi tổng hợp kết quả. |
| [cd-vps.yml](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/.github/workflows/cd-vps.yml) | Khi đẩy vào hai nhánh chính hoặc khởi chạy thủ công | Kiểm tra cách ly dữ liệu, đóng gói và đẩy ảnh lên GitHub Container Registry. Bước triển khai lên VPS chạy khi nhánh là `main` hoặc khi kích hoạt thủ công. |
| [playwright-e2e.yml](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/.github/workflows/playwright-e2e.yml) | Khởi chạy thủ công | Chạy kịch bản trình duyệt theo cấu hình của lượt chạy. |

## Các lần chạy gần nhất

| Giờ Việt Nam | Lượt chạy | Nhánh | Phiên bản | Quy trình | Bước VPS |
| --- | --- | --- | --- | --- | --- |
| 23/12 08:28 | [ci #583](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51218715537) | develop | 5f643a4 | Đạt | — |
| 23/12 08:28 | [cd-vps #222](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51218715497) | develop | 5f643a4 | Đạt | [Bỏ qua](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51218715497/job/158205043104) |
| 23/12 08:17 | [ci #582](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51216825798) | codex/voucher-validity | 9dc57ab | Đạt | — |
| 22/12 21:26 | [cd-vps #221](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51081913048) | feature/week11-578-acceptance | da6afe5 | Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51081913048/job/157731763369) |
| 22/12 21:26 | [ci #581](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51081909985) | feature/week11-578-acceptance | da6afe5 | Đạt | — |
| 22/12 03:04 | [ci #580](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50887443409) | feature/week11-578-acceptance | ccedbb9 | Đạt | — |
| 22/12 03:04 | [cd-vps #220](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50887442883) | feature/week11-578-acceptance | ccedbb9 | Đạt | [Đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50887442883/job/157077337172) |
| 17/12 20:24 | [ci #579](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50063280022) | main | a340817 | Đạt | — |

Ngày 22/12, nhóm kích hoạt CD #221 từ nhánh `feature/week11-578-acceptance`. Tác vụ kiểm tra cách ly kết thúc lúc 21:27:40. Bước tạo và đẩy ảnh kết thúc lúc 21:29:46. Bước [cập nhật VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51081913048/job/157731763369) chạy từ 21:29:54 đến 21:31:09. Bản ghi lúc 21:36:13 cùng ngày cho thấy [/health](https://luxustay.duckdns.org/health), [/health/ready](https://luxustay.duckdns.org/health/ready) và [/booking](https://luxustay.duckdns.org/booking) cùng trả HTTP 200.

Đây là kết quả tại một thời điểm. Để xác định phiên bản đang phục vụ buổi trình diễn, nhóm cần đối chiếu mã ảnh đang chạy với lịch sử triển khai, sau đó kiểm tra lại trạng thái ứng dụng. Mã HTTP 200 của trang đặt phòng chỉ cho biết trang có thể tải.

## Tổng hợp lịch sử

Từ 01:13 ngày 04/10 đến 08:28 ngày 23/12/2026, dữ liệu GitHub Actions thu được có **806 mã lượt riêng biệt** trên các nhánh. Mỗi mã chỉ tính một lần theo kết quả GitHub trả về lúc thu thập. Số thứ tự lớn nhất có thể khác số bản ghi còn truy xuất được.

| Quy trình | Số lượt | Thành công | Thất bại |
|---|---:|---:|---:|
| Kiểm tra tích hợp | 582 | 312 | 270 |
| Đóng gói và triển khai | 222 | 214 | 8 |
| Playwright chạy thủ công | 2 | 2 | 0 |
| **Tổng cộng** | **806** | **528** | **278** |

Trong 222 lượt CD, có 41 lần cập nhật VPS thành công, 7 lần thất bại, 173 lần bỏ qua và [1 lần chưa có dữ liệu tác vụ](https://github.com/GinNgo/hotel-saas-v2/actions/runs/42671361636). Tính riêng 48 tác vụ cập nhật đã có kết quả, tỷ lệ thành công là **41/48, tương đương 85,4%**. Một mã nguồn có thể được triển khai nhiều lần.

[Phụ lục 36A](36A-Lich-su.md) dẫn đến từng lượt và kết quả ở bước VPS. Khi cần kiểm tra cách khôi phục, xem [biên bản diễn tập sao lưu, phục hồi và quay lại phiên bản trước](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

---

[Danh mục báo cáo ngày 25/12](README.md)
