# 31. Kho mã nguồn và lịch sử phát triển

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 16:50 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

**Kho công khai của nhóm** — [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2). Hội đồng có thể đọc mã, mở [lịch sử nhánh chính](https://github.com/GinNgo/hotel-saas-v2/commits/main/) và xem [các nhánh](https://github.com/GinNgo/hotel-saas-v2/branches) mà không cần được thêm vào nhóm. Ngày 23/12, nhánh mặc định `main` có **471 commit**, tính cả các lần hợp nhất. Lịch sử nhánh bắt đầu từ [bản khởi tạo ngày 14/10/2026](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1).

## Chọn đúng phiên bản để đối chiếu

| Mục đích | Phiên bản | Phạm vi |
|---|---|---|
| Xem lịch sử chính | [a340817](https://github.com/GinNgo/hotel-saas-v2/commit/a34081760d94127e8b67a767656341c4404c7356) ngày 17/12 | Mốc cuối của `main` khi lập báo cáo. Có mã nguồn, tài liệu nghiệp vụ và minh chứng các tuần. |
| Đọc khóa luận và thiết kế | [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) ngày 22/12 | Mốc dùng cho 73 ca sử dụng và sơ đồ ở [Mục 33](33-SRS-SDD.md). |
| Kiểm tra triển khai | [da6afe5](https://github.com/GinNgo/hotel-saas-v2/commit/da6afe5f363bcc77fadf1ac1cb88414aaafd65a1) ngày 22/12 | [Tác vụ đưa bản dựng lên VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51081913048/job/157731763369) đã hoàn tất. |
| Xem thay đổi tích hợp | [5f643a4](https://github.com/GinNgo/hotel-saas-v2/commit/5f643a45bb1ffd46dade6d656b00e4db12775978) ngày 23/12 | Nhánh `develop` hợp nhất [thay đổi về hiệu lực ưu đãi](https://github.com/GinNgo/hotel-saas-v2/pull/86). Lượt CD này bỏ qua bước cập nhật VPS. |
| Kiểm tra giao diện | [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) ngày 23/12 | Nhánh `feature/an-luxestay-brand-mark` dùng cho phân tích tĩnh và đo độ phủ giao diện. |

Hai nhánh `main` và `develop` có lịch sử riêng. Tại hai mốc trên, 16 commit chỉ thuộc lịch sử `main` và 2 chỉ thuộc lịch sử `develop`. Có thể mở [so sánh giữa hai mốc](https://github.com/GinNgo/hotel-saas-v2/compare/a34081760d94127e8b67a767656341c4404c7356...5f643a45bb1ffd46dade6d656b00e4db12775978) để xem các thay đổi trên nhánh tích hợp kể từ tổ tiên chung. Tổng số commit không đo khối lượng đóng góp của một cá nhân.

## Tra cứu mã theo chức năng

- **Nghiệp vụ và dữ liệu.** [Các dự án .NET](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/src) chứa mô hình miền, quy tắc ứng dụng, truy cập dữ liệu và API. [Kiểm thử máy chủ](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/backend/tests) kiểm tra các tầng tương ứng.
- **Giao diện.** [Ứng dụng Angular](https://github.com/GinNgo/hotel-saas-v2/tree/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app) tổ chức màn hình theo chức năng. [Bộ Playwright](https://github.com/GinNgo/hotel-saas-v2/tree/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e) lưu các kịch bản đã dùng cho đợt thử trình duyệt ngày 17/12.
- **Tài liệu.** [Đặc tả](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs), [thiết kế](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd) và [báo cáo theo tuần](https://github.com/GinNgo/hotel-saas-v2/tree/a34081760d94127e8b67a767656341c4404c7356/docs/reports) cho phép đối chiếu thay đổi mã với kết quả.
- **Vận hành.** [Lịch sử GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions) và [báo cáo CI/CD](36-CI-CD.md) phân biệt các lần đóng gói với các lần cập nhật máy chủ.

## Cách kiểm tra số đếm

Chạy các lệnh sau trong bản sao có đầy đủ lịch sử Git. Hai mã cố định giúp tái lập số liệu khi nhánh tiếp tục thay đổi.

```sh
git rev-list --count a34081760d94127e8b67a767656341c4404c7356
git rev-list --left-right --count a34081760d94127e8b67a767656341c4404c7356...5f643a45bb1ffd46dade6d656b00e4db12775978
git log --oneline --reverse a34081760d94127e8b67a767656341c4404c7356
```

---

[Danh mục báo cáo ngày 25/12](README.md)
