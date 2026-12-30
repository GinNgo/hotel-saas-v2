# BÁO CÁO ĐỘ PHỦ NHÁNH BACKEND (CHỈ TIÊU M18) — TUẦN 12

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (LuxeStay Cloud)
**Sinh viên thực hiện:** Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`)
**Ngày đo & đối chiếu:** 30/12/2026
**Nhánh làm việc:** `feature/tan-week12-backend-coverage-uat-final`
**Baseline `origin/develop`:** `3c4e32a400da63afe861769e01b3b6b68bca2650` (CI Run `52627728612`)
**Công cụ tổng hợp chính thức:** `scripts/coverage/m18.py` (Cobertura XML từ Coverlet `XPlat Code Coverage`, khử trùng lặp 3 dự án test theo SHA-256 + max IL condition coverage)
**Ngưỡng cam kết đề tài M18:** ≥ 70,00% Branch Coverage trên cả 4 phân hệ trọng yếu (`Booking`, `Pricing`, `Payments`, `Isolation`).

---

## 1. Bối cảnh và phân định trách nhiệm giữa các mốc

- **Mốc Tuần 10 (`16/12/2026` — `COVERAGE-M18-BACKEND-WEEK10.md`):** Toàn bộ Backend M18 mới đạt `60,19%` nhánh (`0/4` phân hệ đạt ≥ 70%), là cơ sở nhận xét của GVHD ở cuối Tuần 11 yêu cầu đo lại độ phủ nhánh Backend trong Tuần 12.
- **Mốc tích hợp cuối Tuần 11 – đầu Tuần 12 (`26–29/12/2026`, PR #109 – #119, chủ yếu do Ngô Võ Tuấn An thực hiện):** Nhóm đã mở rộng mạnh bộ test Backend lên `2.047` PASS (`1` Skipped) trên CI Run `52627728612` (`origin/develop @ 3c4e32a` / `origin/main @ 6f2afa36`), đưa tổng độ phủ nhánh M18 đạt `82,61%` trên CI Linux (tương đương `82,55%` khi tái lập tại Local Windows trên PostgreSQL 17).
- **Đóng góp trực tiếp của Trần Trọng Tân trong Tuần 12 (`30/12/2026`):**
  1. Tải và kiểm chứng artifact `backend-coverage` chính thức từ CI Run `52627728612`.
  2. Tái lập phép đo baseline cục bộ trên PostgreSQL 17 (`127.0.0.1:5435`, database `hotel_saas_p1b01a_test`) bằng đúng câu lệnh CI (`Release`, `-m:1`, `DisableParallelization=true`).
  3. Rà soát chi tiết nhánh chưa phủ bằng `python scripts/coverage/m18.py --details` tập trung vào phạm vi nghiệp vụ phụ trách: **CashierShift**, **SendInvoiceEmail**, **CheckIn / CheckOut / StaySurcharge**, và **TenantPropertyContextMiddleware**.
  4. Bổ sung **4 bộ test mới gồm 47 ca kiểm thử nhánh giá trị cao** (`43` trong `HotelSaas.Application.Tests` + `4` trong `HotelSaas.WebApi.Tests`), **0 chỉnh sửa mã nguồn production**, **0 chỉnh sửa cấu hình coverage**.
  5. Đo lại toàn bộ giải pháp bằng đúng câu lệnh baseline để so sánh Trước / Sau trên cùng một môi trường.

---

## 2. Câu lệnh đo chính thức (giống CI `.github/workflows/ci.yml`)

```powershell
$env:TEST_DB_CONNECTION = "Host=127.0.0.1;Port=5435;Database=hotel_saas_p1b01a_test;Username=postgres;Password=<LOCAL_TEST_DB_PASSWORD>;Persist Security Info=true;"
$env:HOTEL_SAAS_TEST_CONNECTION_STRING = $env:TEST_DB_CONNECTION

dotnet build backend/HotelSaas.slnx --configuration Release --verbosity minimal

dotnet test backend/HotelSaas.slnx --no-build --configuration Release -m:1 `
  --collect:"XPlat Code Coverage" --results-directory <clean-dir> -- `
  RunConfiguration.DisableParallelization=true `
  xunit.parallelizeAssembly=false `
  xunit.parallelizeTestCollections=false `
  xunit.maxParallelThreads=1

python scripts/coverage/m18.py --details <clean-dir>
```

> **Lưu ý cấu hình:** Thay `<LOCAL_TEST_DB_PASSWORD>` bằng giá trị lấy từ cấu hình test local hoặc biến môi trường hệ thống (`TEST_DB_CONNECTION` / `HOTEL_SAAS_TEST_CONNECTION_STRING`); tuyệt đối không ghi mật khẩu thật vào mã nguồn hay tài liệu quản lý bởi Git.

---

## 3. So sánh số lượng kiểm thử Backend (CI Baseline vs Local Baseline vs Local After)

| Dự án kiểm thử | CI Run `52627728612` (`3c4e32a`) | Local Baseline (`3c4e32a`) | Local After Tuần 12 (`+47` tests) | Ghi chú |
|---|---:|---:|---:|---|
| `HotelSaas.Domain.Tests` | 4 PASS | 4 PASS | 4 PASS | 0 Failed, 0 Skipped |
| `HotelSaas.Application.Tests` | 1.725 PASS | 1.725 PASS | **1.768 PASS** (`+43`) | 0 Failed, 0 Skipped |
| `HotelSaas.WebApi.Tests` | 318 PASS, 1 Skipped | 318 PASS, 1 Skipped | **322 PASS** (`+4`), 1 Skipped | 1 ca skip theo thiết kế (`GuestAndSupport_UseAuthenticatedApiAndExchangeAudioInChromium`) |
| **Tổng cộng** | **2.047 PASS, 1 Skipped** | **2.047 PASS, 1 Skipped** | **2.094 PASS, 1 Skipped** | **0 Error, 0 Warning (Release)** |

---

## 4. Bảng so sánh Độ phủ Dòng và Nhánh M18 (Trước vs Sau)

### 4.1. Tổng hợp 4 phân hệ M18 (185 file nguồn)

| Phân hệ M18 | Số file | CI `52627728612` Branch | Local Baseline Line | Local After Line | Delta Line | Local Baseline Branch | Local After Branch | Delta Branch | Ngưỡng ≥ 70% |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Booking** | 73 | 81,95% (`3.014/3.678`) | 92,52% (`6.321/6.832`) | **92,99%** (`6.353/6.832`) | `+32` (`+0,47 pp`) | 81,81% (`3.014/3.684`) | **82,17%** (`3.027/3.684`) | **`+13` (`+0,36 pp`)** | **ĐẠT** |
| **Pricing** | 16 | 89,62% (`380/424`) | 98,21% (`1.260/1.283`) | **98,21%** (`1.260/1.283`) | `0` (`0,00 pp`) | 89,62% (`380/424`) | **89,62%** (`380/424`) | `0` (`0,00 pp`) | **ĐẠT** |
| **Payments** | 66 | 80,22% (`1.918/2.391`) | 91,48% (`4.110/4.493`) | **92,81%** (`4.170/4.493`) | `+60` (`+1,33 pp`) | 80,23% (`1.920/2.393`) | **83,45%** (`1.997/2.393`) | **`+77` (`+3,22 pp`)** | **ĐẠT** |
| **Isolation** | 30 | 87,58% (`910/1.039`) | 94,87% (`1.959/2.065`) | **95,74%** (`1.977/2.065`) | `+18` (`+0,87 pp`) | 87,61% (`912/1.041`) | **88,86%** (`925/1.041`) | **`+13` (`+1,25 pp`)** | **ĐẠT** |
| **Tổng M18** | **185** | **82,61%** (`6.222/7.532`) | **93,03%** (`13.650/14.673`) | **93,78%** (`13.760/14.673`) | **`+110` (`+0,75 pp`)** | **82,55%** (`6.226/7.542`) | **83,92%** (`6.329/7.542`) | **`+103` (`+1,37 pp`)** | **4/4 ĐẠT** |

> **Lưu ý minh bạch về chênh lệch mẫu số nhánh giữa CI Linux (`7.532`) và Local Windows (`7.542`):** Sự chênh lệch nhỏ (`10` IL branch points, tương đương `0,06 pp`) xuất phát từ compiler/Coverlet instrumentation trên Linux vs Windows ở cùng commit `3c4e32a`. Do đó mọi phép tính **Delta Trước/Sau** đều được đối chiếu trên cùng môi trường Local Windows với cùng lệnh và cùng công cụ `scripts/coverage/m18.py`.

### 4.2. Mức giảm số nhánh chưa phủ tại các handler trọng tâm của Tân

| File nguồn Backend | Phân hệ M18 | Nhánh chưa phủ (Before) | Nhánh chưa phủ (After) | Số nhánh đã phủ thêm |
|---|---|---:|---:|---:|
| `Application/Invoices/Commands/SendInvoiceEmail/SendInvoiceEmailCommandHandler.cs` | Payments | 36 | **7** | **`-29`** |
| `Application/CashierShifts/Commands/OpenCashierShift/OpenCashierShiftCommand.cs` | Payments | 14 | **0** | **`-14`** |
| `WebApi/Middleware/TenantPropertyContextMiddleware.cs` | Isolation | 44 | **31** | **`-13`** |
| `Application/CashierShifts/Queries/GetCashierShiftHistory/GetCashierShiftHistoryQuery.cs` | Payments | 13 | **1** | **`-12`** |
| `Application/Reservations/Commands/CheckOutReservation/CheckOutReservationCommandHandler.cs` | Booking | 33 | **22** | **`-11`** |
| `Application/CashierShifts/Commands/CloseCashierShift/CloseCashierShiftCommand.cs` | Payments | 11 | **1** | **`-10`** |
| `Application/CashierShifts/Queries/GetCurrentCashierShift/GetCurrentCashierShiftQuery.cs` | Payments | 9 | **1** | **`-8`** |
| `Application/CashierShifts/CashierShiftReconciliationCalculator.cs` | Payments | 8 | **4** | **`-4`** |
| `Application/Reservations/Commands/CheckInReservation/CheckInReservationCommandHandler.cs` | Booking | 12 | **10** | **`-2`** |

---

## 5. Danh mục 4 bộ test mới bổ sung trong Tuần 12

1. **`backend/tests/HotelSaas.Application.Tests/Invoices/SendInvoiceEmailBranchTests.cs`** (`9` ca test, thuộc `Payments`):
   - Kiểm tra fail-closed khi chưa đăng nhập (`ERR_UNAUTHORIZED`), thiếu cả `InvoiceId` lẫn `ReservationId` (`ERR_INVOICE_TARGET_REQUIRED`), email người nhận rỗng/sai định dạng (`ERR_INVALID_EMAIL`).
   - Kiểm tra chuỗi fallback địa chỉ nhận (`RecipientEmail` → `BuyerEmail` → `GuestEmail`), fallback tên công ty (`BuyerCompanyName`), fallback mã `FOLIO-{code}` khi chưa có hóa đơn chính thức.
   - Kiểm tra phân quyền `Customer` (khớp `GuestUserId`, khớp `GuestEmail` không phân biệt hoa thường, từ chối khách hàng khác bằng `ERR_INVOICE_FORBIDDEN`) và cô lập chi nhánh của `Staff` (từ chối hóa đơn chi nhánh khác bằng `ERR_NOT_FOUND`).
   - Kiểm tra khả năng chống lỗi khi `IReportExportService.ExportInvoicePdfAsync` ném ngoại lệ (vẫn gửi email không đính kèm PDF) và khi SMTP tắt (`Sent = false`).
2. **`backend/tests/HotelSaas.Application.Tests/CashierShifts/CashierShiftBranchCoverageTests.cs`** (`15` ca test, thuộc `Payments`):
   - Kiểm tra ngữ cảnh thiếu `TenantId` / `PropertyId` / `UserId` trên cả 4 handler `Open`, `Close`, `GetCurrent`, `GetHistory`.
   - Kiểm tra fallback tên thu ngân (`FullName` → `Email` → `"Thu ngân"`), xử lý đụng độ mã ca cùng ngày `SH-yyyyMMdd-HHmmss`, bảo vệ quyền đóng ca người khác (`Receptionist` bị `ForbiddenException`, `Owner` được phép), bảo toàn `HandoverNotes` cũ khi ghi chú đóng ca rỗng.
   - Kiểm tra tìm kiếm theo mã ca/tên và đầy đủ 4 chiều sắp xếp (`cashiername`, `shiftcode`, `openedatutc`, `variancevnd`).
   - Kiểm tra các nhánh biên của `CashierShiftReconciliationCalculator` (`null`, `Guid.Empty`, `ClosedAtUtc < OpenedAtUtc`, số tiền âm/lẻ, phương thức lạ, `CashierOrSoleDrawer`).
3. **`backend/tests/HotelSaas.Application.Tests/Reservations/CheckInOutAndSurchargeBranchTests.cs`** (`19` ca test, thuộc `Booking`):
   - Kiểm tra toàn bộ 7 trạng thái từ chối `MembershipLookupStatus` trong `CheckInReservationCommandHandler`.
   - Kiểm tra Online Hold Guard (`ERR_HOLD_EXPIRED`, `ERR_HOLD_NOT_CONFIRMED`) và 5 trạng thái phòng không sạch (`Occupied`, `Dirty`, `Cleaning`, `OutOfService`, enum lạ).
   - Kiểm tra giới hạn `CheckInNotes > 500` ký tự (`ERR_CHECK_IN_NOTES`), tự động bọc JSON snapshot và che CCCD bằng `IdentityNoteRedactor` (`ID: ***`), phụ thu nhận phòng sớm (`FlatAmount`), cảnh báo đặt cọc `< 30%` ghi `AuditLog`.
   - Kiểm tra thanh toán gộp khi trả phòng (`CheckoutSettlement`: chặn `CreditCard` bằng `ERR_PAYMENT_METHOD`, chặn chênh lệch số tiền bằng `ERR_CHECKOUT_CHANGED`, tất toán tiền mặt nguyên tử), phân quyền điều chỉnh phụ thu muộn (`Receptionist` bị `ERR_OVERRIDE_FORBIDDEN`, phụ thu âm bị `ERR_INVALID_SURCHARGE`, `Manager` điều chỉnh có ghi `AuditLog`), tự tạo `HousekeepingTask` mức `Urgent` khi có khách nhận phòng trong 24h, cập nhật hóa đơn `Draft` hiện có vs tạo mới kế thừa mã số thuế từ `PrintTemplateConfig`.
4. **`backend/tests/HotelSaas.WebApi.Tests/TenantPropertyContextMiddlewareBranchTests.cs`** (`4` ca test, thuộc `Isolation`):
   - Kiểm tra bảo vệ `/metrics` (remote ẩn danh `401`, remote non-SuperAdmin `403`, `X-Metrics-Key` hợp lệ `200`, IPv6-mapped loopback `::ffff:127.0.0.1` `200`, remote `SuperAdmin` `200`).
   - Kiểm tra `/api/public/bookings/{id}/confirm` không bao giờ cho phép ẩn danh (`401`) và claim `sub` sai GUID (`401`).
   - Kiểm tra fail-closed của `SupportAccessGrant` (`X-Tenant-Id` sai `400`, `X-Property-Id` sai GUID `400`, chi nhánh không thuộc tenant `404`, scope không hợp lệ `403`, thiếu DbContext `403`).
   - Kiểm tra hydrate ngữ cảnh trên `/api/print/invoice` và `/api/print/voucher` (nhân viên hợp lệ được nạp ngữ cảnh, khách hàng bỏ qua lookup, chống giả mạo alias `tenantId != tid`).

---

## 6. Ảnh minh chứng đối chiếu M18

![Kết quả Build Release, Full xUnit 2.094 PASS và NuGet Audit 0 lỗ hổng](evidence/week12/w12-backend-build-tests.png)

![Đối chiếu độ phủ M18 Trước và Sau bằng scripts/coverage/m18.py](evidence/week12/w12-m18-coverage-before-after.png)
