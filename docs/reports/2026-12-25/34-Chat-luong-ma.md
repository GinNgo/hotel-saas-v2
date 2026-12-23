# 34. Phân tích tĩnh, quét thông tin xác thực và quy ước lập trình

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:34 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

Trên phiên bản [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8), cả bảy dự án .NET biên dịch thành công ở chế độ Release. Kiểm tra kiểu và mẫu giao diện Angular cũng hoàn tất. **Gitleaks ghi nhận ba cảnh báo cần rà soát.** Nhóm chưa kết luận đạt yêu cầu về thông tin xác thực trong M15.

## Phạm vi và kết quả phân tích tĩnh

Nhóm xuất riêng 1.602 mục do Git quản lý tại mã phiên bản trên. Phép kiểm không bao gồm tệp chưa commit, cấu hình bí mật trên máy chủ hay dữ liệu giao dịch thực tế.

| Phép kiểm | Công cụ và phạm vi | Kết quả |
|---|---|---|
| Biên dịch máy chủ | .NET SDK 10.0.301, Release, bật bộ phân tích | 0 lỗi, 0 cảnh báo. Cả 7 dự án bật kiểm tra kiểu có thể nhận giá trị rỗng. |
| Quy tắc C# | `dotnet format analyzers`, từ mức cảnh báo | Mã thoát 0. Không cần chỉnh sửa theo các quy tắc được bật ở mức này. |
| Kiểu TypeScript | TypeScript 6.0.3, tách cấu hình ứng dụng và kiểm thử | Cả hai lần trả mã 0. Tùy chọn `skipLibCheck` giới hạn việc kiểm tra tệp khai báo thư viện. |
| Mẫu Angular | Angular compiler-cli 22.2.3 | Mã thoát 0 trên `tsconfig.app.json`. |
| Quy ước Angular | Phân tích cây cú pháp của 211 tệp ứng dụng và 100 tệp kiểm thử | 93/93 thành phần khai báo `OnPush`. Không có tệp thành phần nhập trực tiếp `HttpClient` theo tên. |

Bộ đếm tìm thấy 289 nút kiểu `any` trong mã kiểm thử và 0 trong mã ứng dụng. Số đếm này chỉ phản ánh cách khai báo trực tiếp. Khi sửa các đối tượng mô phỏng, nhóm cần ưu tiên những trường hợp mà sai kiểu dữ liệu có thể làm một ca kiểm thử đạt dù phản hồi API thực tế khác dự kiến.

## Quét thông tin xác thực

Nhóm chạy Gitleaks 8.30.1 từ thư mục gốc với [cấu hình của dự án](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/.gitleaks.toml) và bật che toàn bộ giá trị. Cả hai phép quét đều ghi nhận ba cảnh báo. Nhóm phân loại theo vị trí trong cây mã nguồn.

| Đối tượng | Khối lượng Gitleaks báo cáo | Số cảnh báo | Mã thoát |
|---|---|---:|---:|
| Bản xuất của cây mã nguồn | 21,17 MB | 3 | 1 |
| Lịch sử đến `b0cad3e` | 356 commit, 26,54 MB | 3 | 1 |

Git có 459 commit truy cập được từ mốc này. Gitleaks đếm số commit đã xử lý trong phần thay đổi. Hai số đếm có phạm vi khác nhau. Việc quét không đảm bảo đọc được mọi tệp nhị phân hoặc tệp nén.

| Mã | Vị trí | Nhận định ban đầu |
|---|---|---|
| S01 | [policies.page.spec.ts · dòng 78](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/policies/policies.page.spec.ts#L78) | Trường SePay trong đối tượng mô phỏng của bài kiểm thử chính sách. Cần xác nhận nguồn dữ liệu trước khi thêm ngoại lệ. |
| S02 | [saved-properties.service.spec.ts · dòng 7](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.spec.ts#L7) | Tên khóa lưu danh sách cơ sở trong sessionStorage dùng cho kiểm thử. |
| S03 | [saved-properties.service.ts · dòng 6](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.ts#L6) | Tên khóa lưu danh sách cơ sở trong sessionStorage của trình duyệt. |

Khi truyền đường dẫn tuyệt đối, một số biểu thức ngoại lệ neo ở đầu đường dẫn không còn khớp. Kết quả tăng từ 3 lên 29 cảnh báo trên cùng mã nguồn. Chênh lệch 26 vị trí gồm 23 vị trí kiểm thử máy chủ, 2 cấu hình Firebase Web và 1 nhãn lưu trữ giao diện. Người rà soát cần kiểm tra lại phạm vi ngoại lệ trước khi sử dụng kết quả này để nghiệm thu.

## Quy ước lập trình và cách xử lý

1. **Kiến trúc.** Tầng miền độc lập. Tầng ứng dụng tham chiếu miền và khai báo giao diện cho hạ tầng. Bộ điều khiển chuyển yêu cầu cho bộ xử lý, tách thao tác đọc khỏi thao tác ghi.
2. **Phạm vi dữ liệu.** Xác định doanh nghiệp và chi nhánh từ ngữ cảnh đã xác thực. Từ chối yêu cầu thiếu quyền. Kiểm tra cả kết quả truy vấn và thao tác lưu.
3. **Giao diện.** Tách gọi HTTP vào dịch vụ, khai báo kiểu dữ liệu cụ thể, dùng thành phần dùng chung và kiểm tra hiển thị khi dữ liệu rỗng. Xem [quy ước của kho](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/AGENTS.md).
4. **Rà soát cảnh báo.** Xác minh nguồn gốc trường thử nghiệm S01 và cách sử dụng hai tên khóa S02–S03. Ghi người kiểm tra, bằng chứng và quyết định cho từng mã. Chỉ thêm ngoại lệ hẹp khi đã xác nhận. Nếu phát hiện thông tin xác thực thật, báo riêng cho người có thẩm quyền để thu hồi, thay thế và quét lại.

## Cách tái lập

Lượt đo dùng bộ nhớ đệm NuGet cục bộ và tắt NuGetAudit khi khôi phục gói. Kết quả không bao gồm đánh giá lỗ hổng thư viện. Sau khi khôi phục phụ thuộc .NET và cài gói giao diện, chạy các lệnh sau từ gốc bản sao đúng phiên bản. Phép quét thư mục dùng bản xuất sạch không có thư mục biên dịch hoặc phụ thuộc. Phép quét lịch sử dùng bản Git đầy đủ tại cùng mã.

```sh
dotnet build backend/HotelSaas.slnx -c Release --no-restore --no-incremental -p:EnableNETAnalyzers=true -p:RunAnalyzersDuringBuild=true -p:UseSharedCompilation=false -maxcpucount:2
dotnet format analyzers backend/HotelSaas.slnx --no-restore --verify-no-changes --severity warn
node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.app.json --noEmit
node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.spec.json --noEmit
node frontend/node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p frontend/tsconfig.app.json --noEmit
```

```sh
gitleaks dir . --config .gitleaks.toml --redact=100
gitleaks git . --config .gitleaks.toml --redact=100 --log-opts=b0cad3e9c1863c2f74122034436988ec396909f8
```

---

[Danh mục báo cáo ngày 25/12](README.md)
