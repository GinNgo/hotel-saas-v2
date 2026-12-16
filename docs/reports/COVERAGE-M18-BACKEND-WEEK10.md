**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO ĐỘ BAO PHỦ KIỂM THỬ TỰ ĐỘNG BACKEND (CHỈ TIÊU M18 - COVERLET COBERTURA)

- **Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)
- **GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
- **Lượt CI kiểm định chính:** [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) (`develop` tại [`d273de2`](https://github.com/GinNgo/hotel-saas-v2/commit/d273de242e1e7e8e0622ed8883b49d0b1c038100), `16/12/2026`, `4/4` jobs thành công)
- **Lượt CI đối chứng trên nhánh phát hành:** [CI Run 49806602599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602599) (`main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9), `16/12/2026`, khớp 100% số dòng và nhánh hợp lệ; các PR kế tiếp [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71) tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae) không thay đổi tệp nào trong `backend/src/**` hay `backend/tests/**`)
- **Lệnh thu thập trên CI (`.github/workflows/ci.yml`):**
  `dotnet test --no-build --configuration Release -m:1 --collect:"XPlat Code Coverage" --results-directory ./coverage`

---

## 1. Kết luận đánh giá chỉ tiêu `M18` (Ngưỡng mục tiêu `>= 70%` trên 4 phân hệ cốt lõi)

Chỉ tiêu chất lượng `M18` trong [MUC-TIEU-DE-TAI-578-HCMUTE.md](MUC-TIEU-DE-TAI-578-HCMUTE.md) đặt mục tiêu độ bao phủ kiểm thử tự động từ `70%` trở lên trên bốn phân hệ cốt lõi gồm **Đặt phòng (`Booking`)**, **Định giá & Khuyến mãi (`Pricing`)**, **Thanh toán, Hóa đơn & Ca thu ngân (`Payments & Refunds`)**, và **Cô lập Đa thuê bao & Phân quyền (`Multi-Tenant Isolation & RBAC`)**:

1. **Theo độ bao phủ dòng lệnh (`Line Coverage = lines-covered / lines-valid`):** **ĐẠT (`4 / 4` phân hệ `>= 70%`; tổng hợp `M18` đạt `81,18%`, tương ứng `11.218 / 13.819` dòng hợp lệ)**.
   - Phân hệ 1 - `Booking`: **`84,17%`** (`5.514 / 6.551` dòng) - **Đạt** (`+14,17` điểm phần trăm).
   - Phân hệ 2 - `Pricing`: **`76,12%`** (`870 / 1.143` dòng) - **Đạt** (`+6,12` điểm phần trăm).
   - Phân hệ 3 - `Payments & Refunds`: **`81,71%`** (`3.441 / 4.211` dòng) - **Đạt** (`+11,71` điểm phần trăm).
   - Phân hệ 4 - `Multi-Tenant Isolation & RBAC`: **`72,78%`** (`1.393 / 1.914` dòng) - **Đạt** (`+2,78` điểm phần trăm).
2. **Theo độ bao phủ nhánh rẽ điều kiện (`Branch Coverage = branches-covered / branches-valid`):** **CHƯA ĐẠT ngưỡng `70%` (`0 / 4` phân hệ `>= 70%`; tổng hợp `M18` đạt `60,19%`, tương ứng `3.965 / 6.588` nhánh)**.
   - Phân hệ 1 - `Booking`: **`62,82%`** (`2.063 / 3.284` nhánh; riêng `Application/Public/**` đạt `69,19%`, `Application/Reservations/**` đạt `53,73%`).
   - Phân hệ 2 - `Pricing`: **`53,22%`** (`182 / 342` nhánh; bị kéo xuống bởi các lệnh cập nhật khuyến mãi chưa có unit test riêng ở `Application/Promotions/**` với `40,22%`).
   - Phân hệ 3 - `Payments & Refunds`: **`56,75%`** (`1.164 / 2.051` nhánh; `Application/CashierShifts/**` vượt ngưỡng với `74,88%`, `ProcessSepayWebhookCommand` đạt `72,45%`, còn các truy vấn danh sách hoàn tiền `Application/Payments/**` ở mức `53,69%`).
   - Phân hệ 4 - `Multi-Tenant Isolation & RBAC`: **`61,03%`** (`556 / 911` nhánh; hai chốt chặn bảo mật trọng yếu `WebApi/Authorization/**` đạt `83,33%` và `TenantPropertySaveChangesInterceptor` đạt `81,75%`, bị kéo xuống bởi nhóm truy vấn quản trị `Application/SupportGrants/**` ở mức `39,63%`).
3. **Tính nhất quán giữa hai lượt CI (`49804816124` trên `develop` và `49806602599` trên `main`):** Cả bốn phân hệ và 14 nhóm thư mục con có số dòng hợp lệ, số dòng được phủ (`11.218 / 13.819`) và số nhánh được phủ (`3.965 / 6.588`) trùng khớp tuyệt đối `100,00%`.

---

## 2. Danh mục tệp `coverage.cobertura.xml` trích xuất từ Artifact CI (`49804816124`)

Lệnh `dotnet test` thực thi ba dự án kiểm thử trong `backend/HotelSaas.slnx` (`1.135 / 1.135` bài PASS) và xuất ba tệp `coverage.cobertura.xml` trong gói artifact `backend-coverage`:

| Thư mục GUID trong Artifact | Dự án kiểm thử nguồn | Dung lượng (`Bytes`) | Dòng phủ đơn lẻ (`Covered / Valid`) | `line-rate` đơn lẻ | Nhánh phủ đơn lẻ (`Covered / Valid`) | `branch-rate` đơn lẻ |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| `b4b70e0e-c314-4c78-b671-45c58f4a8680` | `HotelSaas.Application.Tests` (`952` bài) | `12.952.237` | `53.609 / 70.380` | `76,17%` | `9.097 / 18.263` | `49,81%` |
| `bc3fa4a6-afa8-49fc-b3b0-24ac61f05b83` | `HotelSaas.WebApi.Tests` (`182` bài) | `12.878.898` | `43.673 / 70.380` | `62,05%` | `5.463 / 18.263` | `29,91%` |
| `e119050e-cf86-4d74-8327-e9ff9ae5f950` | `HotelSaas.Domain.Tests` (`1` bài) | `167.322` | `0 / 546` | `0,00%` | `0 / 0` | `100,00%` |

### Quy tắc chuẩn hóa đường dẫn và hợp nhất không đếm trùng
1. **Chuẩn hóa đường dẫn nguồn (`<source>` + `filename`):** Tệp `e119050e` đặt gốc `<source>` tại `.../backend/src/HotelSaas.Domain/`, trong khi hai tệp còn lại đặt tại `.../backend/src/`. Bộ tổng hợp nối `<source>` với `filename` rồi rút gọn tương đối theo `backend/src/`, nhờ đó `39` tệp thuộc `HotelSaas.Domain` (`546` dòng hợp lệ) ánh xạ duy nhất `1-1` vào khóa `(package, canonical_file, line_number)`.
2. **Hợp nhất lượt chạm dòng lệnh (`Line Union`):** Cộng tổng `hits` của từng khóa `(package, canonical_file, line_number)` trên cả ba tệp XML; một dòng hợp lệ được tính là đã bao phủ khi `total_hits > 0`.
3. **Hợp nhất điều kiện rẽ nhánh (`IL Condition Union`):** Do cả ba bộ test chạy `--no-build` trên cùng bản biên dịch `Release`, từng điểm rẽ nhánh IL `(class_name, condition_number, condition_type)` được hợp nhất theo mức phủ cao nhất quan sát được qua ba lần chạy (khớp chính xác `3.965 / 6.588` nhánh với chuẩn tính trên thẻ `<line>` của `ReportGenerator`).

---

## 3. Độ bao phủ toàn bộ 4 tầng Kiến trúc Sạch Backend (`CI Run 49804816124`)

### 3.1. Số liệu Cobertura gốc trên toàn bộ mã biên dịch

| Tầng kiến trúc (`<package>`) | Số tệp | Dòng đã phủ | Dòng hợp lệ | Line Coverage `%` | Nhánh đã phủ | Nhánh hợp lệ | Branch Coverage `%` | Đối chứng `main` (`49806602599`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `HotelSaas.Domain` | `39` | `490` | `546` | **`89,74%`** | `0` | `0` | **`100,00%`** | `89,74%` / `100,00%` |
| `HotelSaas.Application` | `490` | `23.095` | `28.441` | **`81,20%`** | `8.030` | `13.399` | **`59,93%`** | `81,20%` / `59,93%` |
| `HotelSaas.Infrastructure` | `80` | `32.422` | `37.022` | **`87,57%`** | `1.665` | `2.678` | **`62,17%`** | `87,57%` / `62,14%` |
| `HotelSaas.WebApi` | `50` | `2.903` | `4.371` | **`66,42%`** | `1.178` | `2.092` | **`56,31%`** | `66,28%` / `55,93%` |
| **Tổng cộng Backend (4 tầng)** | **`659`** | **`58.910`** | **`70.380`** | **`83,70%`** | **`10.873`** | **`18.169`** | **`59,84%`** | **`83,69%` / `59,79%`** |

### 3.2. Số liệu mã nguồn viết tay (Loại trừ `Migrations/**` và mã sinh tự động `obj/**/*.g.cs`)

*(Bảng này giúp tách riêng `29.612` dòng snapshot migration do EF Core tự sinh để phản ánh trung thực độ phủ trên mã nghiệp vụ viết tay; riêng 4 phân hệ `M18` ở Mục 4 vốn không chứa bất kỳ tệp migration hay `.g.cs` nào).*

| Tầng kiến trúc (Chỉ tính mã viết tay) | Số tệp | Dòng đã phủ | Dòng hợp lệ | Line Coverage `%` | Nhánh đã phủ | Nhánh hợp lệ | Branch Coverage `%` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `HotelSaas.Domain` | `39` | `490` | `546` | **`89,74%`** | `0` | `0` | **`100,00%`** |
| `HotelSaas.Application` *(trừ `RegexGenerator.g.cs`)* | `489` | `22.790` | `28.008` | **`81,37%`** | `7.874` | `13.119` | **`60,02%`** |
| `HotelSaas.Infrastructure` *(trừ `Migrations/**`)* | `51` | `6.147` | `7.410` | **`82,96%`** | `1.665` | `2.678` | **`62,17%`** |
| `HotelSaas.WebApi` *(trừ `OpenApiXmlCommentSupport.generated.cs`)* | `49` | `2.903` | `4.159` | **`69,80%`** | `1.178` | `1.886` | **`62,46%`** |
| **Tổng cộng mã viết tay Backend** | **`628`** | **`32.330`** | **`40.123`** | **`80,58%`** | **`10.717`** | **`17.683`** | **`60,61%`** |

---

## 4. Chi tiết chỉ tiêu `M18` trên 4 phân hệ cốt lõi

### 4.1. Bảng tổng hợp theo từng phân hệ cam kết (Mục tiêu `>= 70%`)

| STT | Phân hệ cốt lõi (`M18`) | Phạm vi thư mục mã nguồn | Số tệp | Dòng (`Covered / Valid`) | Line `%` | Kết quả Line (`>= 70%`) | Nhánh (`Covered / Valid`) | Branch `%` | Kết quả Branch (`>= 70%`) |
| :---: | :--- | :--- | ---: | ---: | ---: | :---: | ---: | ---: | :---: |
| **1** | **Booking** | `Application/Reservations/**`, `Application/Public/**`, `Domain/Entities/Reservation*` | `70` | `5.514 / 6.551` | **`84,17%`** | **ĐẠT** | `2.063 / 3.284` | **`62,82%`** | Chưa đạt |
| **2** | **Pricing** | `Application/Pricing/**`, `Application/Quotes/**`, `Application/Promotions/**` | `13` | `870 / 1.143` | **`76,12%`** | **ĐẠT** | `182 / 342` | **`53,22%`** | Chưa đạt |
| **3** | **Payments & Refunds** | `Application/Payments/**`, `Application/Invoices/**`, `Application/CashierShifts/**` | `63` | `3.441 / 4.211` | **`81,71%`** | **ĐẠT** | `1.164 / 2.051` | **`56,75%`** | Chưa đạt |
| **4** | **Multi-Tenant Isolation & RBAC** | `WebApi/Middleware/TenantPropertyContext*`, `WebApi/Authorization/**`, `Infrastructure/Persistence/Interceptors/TenantProperty*`, `Application/Staff/**`, `Application/SupportGrants/**` | `26` | `1.393 / 1.914` | **`72,78%`** | **ĐẠT** | `556 / 911` | **`61,03%`** | Chưa đạt |
| **Tổng** | **TỔNG HỢP 4 PHÂN HỆ `M18`** | *Hợp rời rạc của 4 phân hệ trên* | **`172`** | **`11.218 / 13.819`** | **`81,18%`** | **ĐẠT (`4/4`)** | **`3.965 / 6.588`** | **`60,19%`** | **Chưa đạt (`0/4`)** |

### 4.2. Phân rã chi tiết theo 14 nhóm chức năng con

| Phân hệ | Mẫu đường dẫn (`Glob`) | Số tệp | Dòng đã phủ | Dòng hợp lệ | Line `%` | Nhánh đã phủ | Nhánh hợp lệ | Branch `%` |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1. Booking** | `Application/Reservations/**` | `37` | `2.159` | `2.667` | `80,95%` | `727` | `1.353` | `53,73%` |
| **1. Booking** | `Application/Public/**` | `32` | `3.323` | `3.851` | `86,29%` | `1.336` | `1.931` | `69,19%` |
| **1. Booking** | `Domain/Entities/Reservation*` | `1` | `32` | `33` | `96,97%` | `0` | `0` | `100,00%` |
| **2. Pricing** | `Application/Pricing/**` | `2` | `136` | `142` | `95,77%` | `22` | `36` | `61,11%` |
| **2. Pricing** | `Application/Quotes/**` | `5` | `484` | `615` | `78,70%` | `123` | `214` | `57,48%` |
| **2. Pricing** | `Application/Promotions/**` | `6` | `250` | `386` | `64,77%` | `37` | `92` | `40,22%` |
| **3. Payments & Refunds** | `Application/Payments/**` | `41` | `2.327` | `3.007` | `77,39%` | `874` | `1.628` | `53,69%` |
| **3. Payments & Refunds** | `Application/Invoices/**` | `13` | `606` | `672` | `90,18%` | `135` | `216` | `62,50%` |
| **3. Payments & Refunds** | `Application/CashierShifts/**` | `9` | `508` | `532` | `95,49%` | `155` | `207` | `74,88%` |
| **4. Isolation & RBAC** | `WebApi/Middleware/TenantPropertyContext*` | `1` | `324` | `432` | `75,00%` | `238` | `361` | `65,93%` |
| **4. Isolation & RBAC** | `WebApi/Authorization/**` | `4` | `78` | `82` | `95,12%` | `20` | `24` | `83,33%` |
| **4. Isolation & RBAC** | `Infrastructure/Persistence/Interceptors/TenantProperty*` | `1` | `111` | `143` | `77,62%` | `103` | `126` | `81,75%` |
| **4. Isolation & RBAC** | `Application/Staff/**` | `14` | `557` | `725` | `76,83%` | `130` | `236` | `55,08%` |
| **4. Isolation & RBAC** | `Application/SupportGrants/**` | `6` | `323` | `532` | `60,71%` | `65` | `164` | `39,63%` |

### 4.3. Phân tích các vùng nhánh rẽ chưa đạt `70%` để cải thiện tiếp

1. **Phân hệ Booking (`84,17%` Line / `62,82%` Branch):** Bộ tìm kiếm công khai `GetPublicPropertiesQuery.cs` đạt `85,61%` dòng và `73,84%` nhánh (`494 / 669`). Các nhánh điều kiện còn thiếu tập trung ở nhánh biên của `CheckOutReservationCommandHandler.cs` (`56,60%` nhánh), `RescheduleGuestBookingCommandHandler.cs` (`55,85%` nhánh) và truy vấn xem trước phí hủy `GetReservationCancellationPreviewQueryHandler.cs` (`0 / 66` dòng).
2. **Phân hệ Pricing (`76,12%` Line / `53,22%` Branch):** Lõi tính giá `Application/Pricing/**` đạt `95,77%` dòng và `PricingCalculator.cs` đạt `71,54%` dòng; tỷ lệ nhánh chung thấp hơn `70%` chủ yếu do hai handler quản trị `UpdatePromotionCommand.cs` (`0 / 85` dòng) và `TogglePromotionStatusCommand.cs` (`0 / 26` dòng) chưa có bài unit test riêng.
3. **Phân hệ Payments & Refunds (`81,71%` Line / `56,75%` Branch):** Luồng đối soát `ProcessSepayWebhookCommand.cs` đạt `88,06%` dòng / `72,45%` nhánh và `Application/CashierShifts/**` đạt `95,49%` dòng / `74,88%` nhánh. Phần nhánh còn thiếu nằm ở các bộ lọc truy vấn hoàn tiền (`GetRefundRequestDetailQueryHandler.cs` `37,01%`) và luồng tương thích VNPay Sandbox (`CreateVnpayUrlCommand.cs`).
4. **Phân hệ Multi-Tenant Isolation & RBAC (`72,78%` Line / `61,03%` Branch):** Ba chốt chặn bảo mật trực tiếp (`WebApi/Authorization/**` `95,12%` dòng / `83,33%` nhánh, `TenantPropertySaveChangesInterceptor.cs` `77,62%` dòng / `81,75%` nhánh, `TenantPropertyContextMiddleware.cs` `75,00%` dòng / `65,93%` nhánh) đều có độ phủ cao; điểm trung bình nhánh bị kéo xuống bởi các truy vấn danh sách `GetTenantSupportGrantsQuery.cs` và `GetPlatformSupportGrantsQuery.cs`.

---

## 5. Lệnh tái lập kiểm chứng từ kho mã nguồn

```powershell
# Cách 1: Tải trực tiếp gói artifact chính thức từ GitHub Actions
gh run download 49804816124 --repo GinNgo/hotel-saas-v2 -n backend-coverage -D ./artifacts/coverage-49804816124

# Cách 2: Chạy lại cục bộ trên máy phát triển (.NET 10 + PostgreSQL 17)
dotnet build backend/HotelSaas.slnx --configuration Release --verbosity minimal
dotnet test backend/HotelSaas.slnx --no-build --configuration Release -m:1 --collect:"XPlat Code Coverage" --results-directory ./artifacts/local-coverage
```
