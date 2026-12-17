# NHẬT KÝ SỬ DỤNG CÔNG CỤ TRÍ TUỆ NHÂN TẠO TOÀN ĐỒ ÁN (Tuần 01 - Tuần 10)
## TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH - KHOA CÔNG NGHỆ THÔNG TIN
---

* **Đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud, Đề tài 578)
* **Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
* **Nhóm thực hiện:**
  1. Ngô Võ Tuấn An (`24TX810001` - Trưởng nhóm, GitHub `GinNgo`)
  2. Nguyễn Khôi Nguyên (`24TX810011`, GitHub `khoinguyen1310`)
  3. Trần Trọng Tân (`24TX810025`, GitHub `trantrongtan096`)
* **Mục đích:** Ghi nhận hồ sơ khai báo công cụ AI theo từng giai đoạn phát triển, các trường hợp phát hiện lỗi hoặc ảo giác kỹ thuật từ mã AI sinh ra, và kết quả kiểm thử độc lập của nhóm theo Tiêu chí Rubric `TC2.3`.
* **Kho lưu trữ GitHub chính thức:** [https://github.com/GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2) (`origin/main @ 433d1ba`, `origin/develop @ 8544de46`)

> **Phân biệt công cụ AI hỗ trợ lập trình và mô hình AI tích hợp trong sản phẩm:** Các công cụ khai báo dưới đây (Google Antigravity, Google Gemini, ChatGPT / Codex, Kiro) là công cụ hỗ trợ sinh viên thiết kế, viết mã và rà soát kiểm thử. Riêng mô hình **`gemini-3.5-flash-lite`** chạy bên trong Backend (`GeminiAiClient.cs`) là thành phần nghiệp vụ phục vụ tìm kiếm thông minh, tư vấn phòng và gợi ý giá tham khảo của sản phẩm LuxeStay Cloud.

---

## 1. MỤC LỤC BÁO CÁO KHAI BÁO AI CHI TIẾT THEO TUẦN (TUẦN 01 - TUẦN 10)

Toàn bộ lịch sử prompt theo 5 ô biểu mẫu của Khoa CNTT được lưu trữ đầy đủ trong thư mục `docs/reports/`:

| Giai đoạn | Hồ sơ Khai báo AI & Báo cáo đối chiếu trong Repository | Phạm vi kỹ thuật trọng tâm |
| :--- | :--- | :--- |
| **Tuần 01** | [BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md](../reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md) | Khởi tạo Clean Architecture `.NET 10`, Angular 22, JWT Rotation, RBAC Bitmask, Room Catalog, Housekeeping FSM |
| **Tuần 02** | [BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md](../reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md) | Nghiệp vụ đặt phòng PMS, máy trạng thái Reservation, kiểm tra trùng lịch và đệm dọn phòng 30 phút |
| **Tuần 03** | [BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md](../reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md) | Cổng tìm kiếm B2C, chi tiết cơ sở lưu trú, tính giá 4 chế độ lưu trú và giữ chỗ tạm thời |
| **Tuần 04** | [BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md](../reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md) · [KHAI-BAO-AI-TUAN-4-NGAN-GON.md](../reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md) | Thanh toán VNPay Sandbox, SignalR `NotificationHub`, đồng bộ trạng thái phòng thời gian thực |
| **Tuần 05 - 06** | [KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md](../reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md) · [Tuần 05](../reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md) · [Tuần 06](../reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md) | Danh mục hành chính 34 tỉnh/thành 2 cấp, hóa đơn checkout, Zero-Trust SuperAdmin `D24`, Dual-Verification |
| **Tuần 07** | [KHAI-BAO-AI-TUAN-07-DE-TAI-578.md](../reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md) · [BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md](../reports/BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md) | Đối soát chuyển khoản VietQR + SePay Webhook theo chi nhánh, Google Identity Services, CI/CD Staging VPS |
| **Tuần 08** | [KHAI-BAO-AI-TUAN-08-DE-TAI-578.md](../reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md) · [BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md](../reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md) | Giám sát tập trung PLG (`Prometheus + Loki + Promtail + Grafana`), bộ kiểm thử Playwright E2E và k6 |
| **Tuần 09** | [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](../reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) · [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](../reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md) | Ca thu ngân `CashierShift`, CRM `GuestProfile`, khóa `SmartLockDevice`, đa ngôn ngữ VI/EN, `gemini-3.5-flash-lite` |
| **Tuần 10** | [KHAI-BAO-AI-TUAN-10-DE-TAI-578.md](../reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) · [KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt](../reports/KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt) · [BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md](../reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md) · Các mục `ENTRY #006` đến `ENTRY #012` dưới đây | Cache byte UTF-8 tỉnh/thành (`p99 = 213,66 ms`), Firebase JWKS RS256, QR hóa đơn walk-in, WCAG 2.1 AA, Gói A Auth, VietQR `30%`/`100%`, SmartLock B2C Zero-PIN (`PR #68-#69`), `17/17` Staging Playwright |

---

## 2. NHẬT KÝ CÁC CA PHẢN BIỆN, PHÁT HIỆN LỖI AI VÀ SỬA CHỮA ĐIỂN HÌNH (`ENTRY #001` - `ENTRY #012`)

### ENTRY #001: Khởi tạo Kiến trúc Hệ thống & Scaffold Đồ án (Tuần 01)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 03/10/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Gemini (`Gemini Flash 3.8`) |
| **Phạm vi công việc** | Thiết lập cấu trúc dự án Clean Architecture `.NET 10`, Angular 22 workspace, Docker Compose và khung tài liệu SRS, SDD. |
| **Nội dung Prompt chính** | Yêu cầu gợi ý cấu trúc solution 4 tầng (`Domain`, `Application`, `Infrastructure`, `WebApi`), tích hợp EF Core với PostgreSQL 17, MediatR, FluentValidation và cấu trúc thư mục tài liệu SRS, SDD. |
| **Kết quả AI sinh ra** | AI sinh cấu trúc thư mục, file `.sln`, các `.csproj` và `docker-compose.yml`, nhưng dùng cú pháp đăng ký MediatR cũ `AddMediatR(typeof(Program))`. |
| **Lỗi AI phát hiện & Sửa chữa** | Cú pháp DI của MediatR v11 không biên dịch được trên MediatR v12+ và `.NET 10`. Sinh viên chuyển sang `AddMediatR(cfg => cfg.RegisterServicesFromAssembly(...))`, chỉnh chuỗi kết nối PostgreSQL trên Docker và xác nhận `dotnet build` đạt 0 lỗi. |
| **Commit Git đối chiếu** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf372) - `feat(arch): initial core architecture foundation` |

---

### ENTRY #002: Hiện thực Xác thực, Phân quyền RBAC & Bảo mật Multi-tenant (Tuần 01)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 04/10/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | ChatGPT / Codex (`Codex Astra 6.1`) |
| **Phạm vi công việc** | Triển khai JWT + Refresh Token xoay vòng, Global Query Filter đa doanh nghiệp và `TenantPropertySaveChangesInterceptor`. |
| **Nội dung Prompt chính** | Yêu cầu viết module xác thực JWT có Refresh Token Rotation chống phát lại và EF Core Interceptor tự động gán `TenantId`, `PropertyId` từ ngữ cảnh xác thực. |
| **Kết quả AI sinh ra** | AI sinh `AuthController`, middleware chuẩn RFC 7807 và `TenantPropertySaveChangesInterceptor`, nhưng bỏ sót bước kiểm tra `Tenant.IsActive` khi cấp lại token và quên gán `TenantId` ở một số nhánh khởi tạo thực thể con. |
| **Lỗi AI phát hiện & Sửa chữa** | Nếu không kiểm tra `Tenant.IsActive == false`, doanh nghiệp đã bị đình chỉ vẫn đổi được Refresh Token cũ lấy Access Token mới. Sinh viên bổ sung điều kiện kiểm tra trạng thái kích hoạt, sửa nhánh gán `TenantId` và viết unit test kiểm chứng xoay vòng token. |
| **Commit Git đối chiếu** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf372) - `feat(arch): initial core architecture foundation` |

---

### ENTRY #003: Hiện thực Phân hệ Danh mục Phòng & Hạng phòng (Tuần 01)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 06/10/2026 - 08/10/2026 |
| **Thành viên thực hiện** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ AI & Model** | ChatGPT / Codex (`Codex Astra 6.1`) |
| **Phạm vi công việc** | Xây dựng CRUD `RoomType` và `Room` theo mẫu CQRS cùng giao diện quản lý danh mục trên Angular. |
| **Nội dung Prompt chính** | Yêu cầu viết các Command, Query MediatR thêm, sửa, xóa, phân trang, lọc theo tầng cho `RoomType` và `Room`, đảm bảo số phòng không trùng trong cùng chi nhánh. |
| **Kết quả AI sinh ra** | AI sinh đủ Command, Query, Validator nhưng xử lý xóa bằng lệnh xóa vật lý (`Remove`) trực tiếp mà không kiểm tra lịch sử đặt phòng (`Reservation`), đồng thời viết giao diện Angular theo kiến trúc `NgModule` cũ. |
| **Lỗi AI phát hiện & Sửa chữa** | Xóa cứng phòng đã từng có giao dịch làm gãy tham chiếu lịch sử lưu trú và sổ cái doanh thu. Sinh viên bổ sung truy vấn kiểm tra ràng buộc với `Reservation` trước khi cho phép xóa và viết lại giao diện bằng Standalone Component kết hợp Angular Signals. |
| **Commit Git đối chiếu** | [Commit cafb63e](https://github.com/GinNgo/hotel-saas-v2/commit/cafb63e) - `[feat] full CRUD manage Room and RomType` |

---

### ENTRY #004: Máy trạng thái Buồng phòng & Khóa đồng thời (Tuần 01)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 09/10/2026 - 12/10/2026 |
| **Thành viên thực hiện** | Trần Trọng Tân (`24TX810025`) |
| **Công cụ AI & Model** | Google Gemini (`Gemini Flash 3.8`) |
| **Phạm vi công việc** | Thiết kế máy trạng thái buồng phòng (FSM), kiểm soát cập nhật đồng thời qua `expectedOldStatus` và màn hình Housekeeping Board. |
| **Nội dung Prompt chính** | Yêu cầu viết API đổi 5 trạng thái phòng (`Clean`, `Dirty`, `Cleaning`, `Occupied`, `OutOfService`) có kiểm tra luồng chuyển đổi hợp lệ và chặn xung đột khi hai nhân viên thao tác cùng lúc. |
| **Kết quả AI sinh ra** | AI tạo `RoomStatusTransitionValidator` và dùng `expectedOldStatus`, nhưng bỏ sót chiều chuyển trạng thái từ `OutOfService` về lại `Clean` sau bảo trì và kéo thêm thư viện quản lý state bên ngoài trên Frontend. |
| **Lỗi AI phát hiện & Sửa chữa** | Thiếu cạnh `OutOfService -> Clean` khiến phòng bảo trì xong bị kẹt trạng thái trên hệ thống. Sinh viên bổ sung quy tắc chuyển đổi này vào validator, gỡ thư viện state ngoài để dùng Angular Signals thuần và khóa nút bấm khi request đang xử lý. |
| **Commit Git đối chiếu** | [Commit 5e39c97](https://github.com/GinNgo/hotel-saas-v2/commit/5e39c97) ([PR #4](https://github.com/GinNgo/hotel-saas-v2/pull/4)) - `feat(housekeeping): implement housekeeping board and state machine` |

---

### ENTRY #005: Sửa lỗi kiểu `null` trên Tooltip Biểu đồ Doanh thu & Báo cáo k6 Tuần 09

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 05/12/2026 |
| **Thành viên thực hiện** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ AI & Model** | ChatGPT / Codex (`GPT-6 Codex`) |
| **Phạm vi công việc** | Xử lý định dạng tiền tệ VND trên tooltip `Chart.js` của trang báo cáo doanh thu và tổng hợp số liệu kiểm thử tải k6 trên Staging. |
| **Nội dung Prompt chính** | Yêu cầu định dạng trục Y của tooltip biểu đồ doanh thu bằng `Intl.NumberFormat('vi-VN')` và tổng hợp kết quả đo tải k6 Tuần 09. |
| **Kết quả AI sinh ra** | AI truyền trực tiếp `context.parsed.y` vào `Intl.NumberFormat.format()` mà không tính đến trường hợp điểm dữ liệu rỗng có kiểu `number | null` trong định nghĩa kiểu nghiêm ngặt của `Chart.js` v4. |
| **Lỗi AI phát hiện & Sửa chữa** | Trình biên dịch Angular báo lỗi kiểu `TS2345` do `null` không gán được cho `number | bigint`, và khi rê chuột vào cột không có doanh thu sẽ gây lỗi runtime. Sinh viên bổ sung nhánh kiểm tra `null` trả ký hiệu `"-"` trước khi định dạng số, chạy lại `npm --prefix frontend run build` đạt 0 lỗi. |
| **Commit Git đối chiếu** | [Commit 8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d76f2933c1c87859cc78efaa30a99a9773) (hợp nhất qua [Commit 79ce34e](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e8adc825d80a4f6c22d6ff180bf0322d99)) - `fix(charts): guard null tooltip values and add week 9 report` |

---

### ENTRY #006: Khắc phục lỗi khởi tạo Firebase Admin SDK & Cơ chế dự phòng RS256 JWKS (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Khắc phục lỗi xác thực Firebase SMS OTP trên VPS Staging (ca nghiệm thu `AC1.2`) và gia cố `FirebaseAuthService.cs`. |
| **Nội dung Prompt chính** | Phân tích nguyên nhân API giữ phòng B2C trên Staging trả lỗi dịch vụ xác thực Firebase chưa khởi tạo ngày 13/12/2026 và xây dựng cơ chế xác thực chữ ký RS256 cho Firebase ID Token khi môi trường container không nạp được tệp khóa dịch vụ. |
| **Kết quả AI sinh ra** | Bản mã `FirebaseAuthService` ban đầu giả định `GoogleCredential.FromFile()` luôn có sẵn tệp JSON trong container mà quên cấu hình volume mount trên `docker-compose.staging.override.yml`, đồng thời gom mọi ngoại lệ thiếu cấu hình về lỗi `400 Bad Request` dễ gây nhầm lẫn với token sai. |
| **Lỗi AI phát hiện & Sửa chữa** | Sinh viên phát hiện hai điểm sai: (1) tệp secret ngoài Git tại `/opt/hotel-saas/secrets/firebase-adminsdk.json` chưa được mount chỉ đọc vào container API; (2) khi thiếu Admin SDK mà có `ProjectId` hợp lệ, máy chủ hoàn toàn có thể xác minh chữ ký RS256 qua Google Public X.509/JWKS (`issuer`, `audience`, `exp`, `phone_number`). Sinh viên bổ sung bộ xác thực JWKS RS256 có lưu đệm khóa công khai, ánh xạ rõ mã `503 ServiceUnavailableException` khi cấu hình rỗng, bổ sung 689 dòng unit test trong `FirebaseAuthServiceTests.cs` và nghiệm thu thực tế thành công đơn `RES-R6NF7V` trên Staging. |
| **Commit Git đối chiếu** | [Commit a458469](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)) - `fix(auth,deploy): harden Firebase RS256 JWKS verification, 503 mapping, and staging secret config` |

---

### ENTRY #007: Vá lỗ hổng phụ thuộc `NU1903` và Thiếu mã QR / Mã số thuế trên Hóa đơn Walk-in (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) *(phát hiện lỗi từ kiểm thử của Nguyễn Khôi Nguyên & Trần Trọng Tân)* |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Sửa lỗi xuất hóa đơn PDF QuestPDF cho khách nhận phòng trực tiếp tại quầy (Walk-in) và xử lý cảnh báo bảo mật NuGet `NU1903`. |
| **Nội dung Prompt chính** | Rà soát `ReportExportService.cs`, `CheckOutReservationCommandHandler.cs` và `IssueOfficialInvoiceCommandHandler.cs` để tìm nguyên nhân hóa đơn `INV-20261211-RES-65KMN7` trên Staging thiếu hình mã QR góc dưới phải và hiển thị mã số thuế là `"Chưa cập nhật"`. |
| **Kết quả AI sinh ra** | Ở phiên bản trước, mã AI sinh trong `ReportExportService` chỉ kết xuất khối ảnh QR khi `Reservation.LookupToken` khác rỗng. AI bỏ quên thực tế nghiệp vụ rằng đơn Walk-in tạo tại quầy lễ tân không đi qua bước giữ chỗ B2C nên `LookupToken` mặc định là `null`, làm mất hoàn toàn mã QR trên PDF. Ngoài ra gói bắc cầu `Microsoft.Bcl.Cryptography` phát sinh cảnh báo lỗ hổng mức High `NU1903`. |
| **Lỗi AI phát hiện & Sửa chữa** | Sinh viên giữ nguyên `LookupToken = null` cho đơn Walk-in (theo quyết định bảo mật `D21` để tra cứu bằng mã đơn `?code=RES-...` không bao giờ làm lộ `SmartLockPin` như trong `GetGuestBookingByTokenQuery`), bổ sung nhánh kết xuất mã QR dự phòng `?code=RES-...` trong `ReportExportService.cs` khi `LookupToken` rỗng, gán `PropertyTaxCode` từ `PrintTemplateConfig.TaxNumber` ngay trong `CheckOutReservationCommandHandler` và `IssueOfficialInvoiceCommandHandler` (kèm fallback khi xuất PDF cho hóa đơn cũ), nâng bản vá `Microsoft.Bcl.Cryptography` triệt tiêu cảnh báo `NU1903` và viết bộ test hồi quy `Week10BackendP0RegressionTests.cs` (524 dòng). |
| **Commit Git đối chiếu** | [Commit 1c9364e](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)) - `fix(backend,security): patch NU1903, empty-DB seed, walk-in invoice QR/tax, platform sub confirm, and SePay 401 diagnostics` |

---

### ENTRY #008: Sửa lỗi Tràn bố cục Thẻ phòng SmartLock và Vi phạm Tương phản Màu WCAG 2.1 AA (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) *(dựa trên biên bản quét `axe-core` của Nguyên và E2E `BUG-W10-05` của Tân)* |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Khắc phục lỗi tràn nút SmartLock trên sơ đồ phòng `/rooms`, va chạm thanh tiêu đề mobile `375px` và các vi phạm WCAG 2.1 AA. |
| **Nội dung Prompt chính** | Điều chỉnh CSS Tailwind trên `rooms.page.ts`, `admin-layout.ts` và `rates.page.ts` để nút mở ngăn khóa SmartLock `44x44px` không bị thẻ phòng bên cạnh che khuất và nâng tỷ lệ tương phản các nhãn trạng thái đạt chuẩn WCAG 2.1 AA (`>= 4.5:1`). |
| **Kết quả AI sinh ra** | Giao diện Tailwind do AI gợi ý trước đó dùng lớp màu `bg-emerald-600 text-white` cho huy hiệu trạng thái phòng sạch và đặt hàng nút thao tác `flex` không có `min-w-0` / `flex-wrap` bên trong lưới 6 cột hẹp, đồng thời đặt `aria-label` tiếng Anh lệch với nhãn hiển thị tiếng Việt. |
| **Lỗi AI phát hiện & Sửa chữa** | Kết quả kiểm thử Playwright `W9-03` và quét `axe-core` chỉ ra nút SmartLock bị tràn khỏi khung thẻ phòng khiến click bị chặn, còn `bg-emerald-600` với chữ trắng chỉ đạt độ tương phản `3,76:1` (thấp hơn ngưỡng `4,5:1` của WCAG 1.4.3). Sinh viên chuyển huy hiệu sang `bg-emerald-700` (đạt `5,48:1`), nâng chữ phụ `11px` trên trang giá lên `text-slate-600` (đạt `7,1:1`), thêm `min-w-0 overflow-hidden` cho thẻ phòng và thanh topbar `375px`, đồng bộ `aria-label` khớp nhãn hiển thị (WCAG 2.5.3) và bổ sung tiêu đề trang riêng cho từng tuyến (WCAG 2.4.2). |
| **Commit Git đối chiếu** | [Commit 4752e4b](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) ([PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54)) - `fix(frontend): resolve Week 10 UAT SmartLock/mobile overflow and WCAG 2.1 AA issues` |

---

### ENTRY #009: Xử lý Xung đột Khóa Duy nhất `23505` khi Đăng nhập Google Đồng thời (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 15/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Sửa lỗi HTTP `500` trên `GoogleLoginCommandHandler` và nâng cấp Gói A Xác thực (đăng nhập hợp nhất Email/Username/SĐT, `rememberMe`, đặt lại mật khẩu qua SMS OTP). |
| **Nội dung Prompt chính** | Khắc phục lỗi PostgreSQL `23505 duplicate key` làm văng HTTP `500` khi người dùng bấm đăng nhập Google hoặc liên kết tài khoản đã có email trong hệ thống, đồng thời hợp nhất trường đăng nhập `identifier`. |
| **Kết quả AI sinh ra** | Logic `GoogleLoginCommandHandler` do AI sinh ban đầu chỉ truy vấn theo `(Provider, ProviderSubject)` rồi lập tức thêm mới bản ghi `SocialIdentity` hoặc `User` mà không kiểm tra tài khoản `User` trùng email đã có sẵn liên kết `SocialIdentity(UserId, "Google")` hay xử lý xung đột `Username` khi khởi tạo người dùng mới. |
| **Lỗi AI phát hiện & Sửa chữa** | Khi tài khoản đã tồn tại qua email và đã gắn `SocialIdentity(UserId, "Google")` (ràng buộc `UX_SocialIdentities_User_Provider`) hoặc trùng `Username` lúc tự tạo tài khoản mới, lệnh `SaveChangesAsync` ném `DbUpdateException` với mã SQLState `23505` gây lỗi `500 Internal Server Error`. Sinh viên viết lại luồng đối sánh tài khoản hiện hữu an toàn trên `(UserId, Provider)`, sinh `Username` chống trùng qua `AuthSessionHelper.ResolveUniqueUsernameAsync`, chuẩn hóa số điện thoại qua `PhoneNumberNormalizer` và bổ sung 722 dòng kiểm thử trong `AuthGoiAUpgradeTests.cs`. |
| **Commit Git đối chiếu** | [Commit 7663f97](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09) ([PR #55](https://github.com/GinNgo/hotel-saas-v2/pull/55)) - `fix(auth): resolve Google 23505 500, add unified identifier login, rememberMe TTL, display-name PATCH, and SMS OTP password reset` |

---

### ENTRY #010: Sửa lỗi Mã hóa Query Params trong `router.navigate([returnUrl])` và Bản nháp `sessionStorage` Cũ (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 15/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Bảo toàn tham số URL khi quay lại trang giữ phòng sau đăng nhập và xây dựng thẻ giữ phòng tự động điền cho khách đã đăng nhập / đặt phòng hộ người khác. |
| **Nội dung Prompt chính** | Thiết kế luồng trên `/booking/hold` cho phép khách chưa đăng nhập chuyển sang `/auth/login?returnUrl=...` rồi quay về đúng hạng phòng, ngày nhận/trả đã chọn, đồng thời miễn bước nhập lại OTP nếu đặt cho chính tài khoản đã xác thực SĐT. |
| **Kết quả AI sinh ra** | AI gọi `this.router.navigate([returnUrl])` với chuỗi `returnUrl` chứa sẵn query string (ví dụ `/booking/hold?propertyId=...&checkIn=...`), đồng thời để dữ liệu nháp cũ trong `sessionStorage` ghi đè lên các ô thông tin liên hệ đang ẩn của khách đã đăng nhập (`showGuestInputFields() === false`) trong khi `validateForm()` chỉ tự điền bù khi ô đang rỗng. |
| **Lỗi AI phát hiện & Sửa chữa** | Trong Angular Router, truyền chuỗi có dấu `?` vào mảng lệnh `router.navigate([url])` sẽ mã hóa dấu `?` thành `%3F` và `&` thành `%26`, làm hỏng đường dẫn đích. Ngoài ra khi `showGuestInputFields() === false`, bản nháp `sessionStorage` cũ ghi đè thông tin khách vãng lai trước đó lên hồ sơ khách đã xác thực SĐT mà người dùng không nhìn thấy để sửa. Sinh viên đổi sang `this.router.navigateByUrl(safeReturnUrl)` có kiểm tra chống open-redirect (chỉ nhận đường dẫn nội bộ bắt đầu bằng `/` và không bắt đầu bằng `//`), ưu tiên đồng bộ hồ sơ tài khoản đã xác thực khi đặt cho chính mình (chỉ mở nhập tay khi bật công tắc *"Đặt phòng hộ cho người khác"*) và viết 454 dòng unit test trên `login.page.spec.ts` cùng `booking-hold.page.spec.ts`. |
| **Commit Git đối chiếu** | [Commit 419e822](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b) ([PR #58](https://github.com/GinNgo/hotel-saas-v2/pull/58)) - `feat(booking,auth): add logged-in hold card, book-for-other toggle, and preserve returnUrl query params` |

---

### ENTRY #011: Sửa lỗi Lưu đệm Favicon `immutable` 1 Năm trên Nginx & Thứ tự Ưu tiên `sizes="any"` của Chromium (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 16/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Triển khai bộ huy hiệu thương hiệu LuxeStay v3 và khắc phục lỗi trình duyệt vẫn hiển thị biểu tượng favicon cũ trên Staging sau khi cập nhật. |
| **Nội dung Prompt chính** | Kiểm tra nguyên nhân trình duyệt Chrome/Edge không cập nhật favicon mới sau PR #60 trên `luxustay.duckdns.org` và cấu hình lại thẻ `<link rel="icon">` cùng `frontend/nginx.conf`. |
| **Kết quả AI sinh ra** | Cấu hình Nginx ban đầu do AI viết gộp `ico|svg|png` vào chung một khối regex tài nguyên tĩnh có header `Cache-Control: public, max-age=31536000, immutable`, trong khi `index.html` khai báo thẻ SVG favicon thiếu thuộc tính `sizes="any"` và đặt thẻ `<link rel="icon" href="/favicon.ico">` ngang hàng không phân biệt phiên bản. |
| **Lỗi AI phát hiện & Sửa chữa** | Tệp favicon ở thư mục gốc không có mã băm tên file như bundle JS/CSS của Angular; gắn cờ `immutable` 1 năm khiến trình duyệt không hỏi lại máy chủ. Đồng thời trên nhân Chromium, khi thẻ `<link rel="icon" type="image/svg+xml">` không khai báo `sizes="any"`, trình duyệt ưu tiên chọn tệp `.ico`/PNG kích thước cố định cũ trong bộ nhớ đệm thay vì tệp `.svg` sắc nét. Sinh viên tách riêng block location cho các tệp favicon/manifest trong `frontend/nginx.conf` với `expires 5m; Cache-Control: "public, max-age=300, must-revalidate"`, bổ sung `sizes="any"` cho `<link rel="icon" type="image/svg+xml" sizes="any" href="/luxestay-favicon-v3.svg">`, hạ `.ico` xuống `rel="alternate icon"` và viết 98 dòng test trong `brand-logo.component.spec.ts`. |
| **Commit Git đối chiếu** | [Commit a1e24cf](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb) ([PR #62](https://github.com/GinNgo/hotel-saas-v2/pull/62)) - `feat(brand): craft 5-star LuxeStay crest logo and fix browser tab favicon caching` |

---

### ENTRY #012: Ngăn Lộ Mã PIN Khóa Phòng trên Cổng B2C & Khóa Cấp PIN Vào Thời Điểm `CheckedIn` tại Quầy PMS (Tuần 10)

| Tiêu chí | Nội dung chi tiết |
|:---|:---|
| **Thời gian thực hiện** | 16/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI & Model** | Google Antigravity (`Gemini 4 Neon` & `Gemini 4 Carbon`) |
| **Phạm vi công việc** | Tái cấu trúc vòng đời `SmartLock` trên Backend (`ISmartLockLifecycleService`, `GetGuestBookingByTokenQuery`, các handler đặt phòng/nhận phòng/trả phòng) và Frontend (`/booking/status/:token`, `/reservations`). |
| **Nội dung Prompt chính** | Khắc phục lỗ hổng nghiệp vụ phát hiện khi kiểm thử đơn `RES-FZETVH` trên Staging: trang tra cứu B2C `/booking/status/:token` hiển thị mã PIN mở cửa 6 chữ số ngay sau khi chuyển khoản đặt cọc trực tuyến; yêu cầu loại bỏ hoàn toàn PIN khỏi B2C, chỉ cấp PIN khi lễ tân xác nhận `CheckedIn` đối với phòng có thiết bị khóa ghép đôi (`HasSmartLock == true`) và tự động thu hồi khi `CheckedOut` / `Cancelled` / `NoShow`. |
| **Kết quả AI sinh ra** | Ở phiên bản tiền nhiệm, mã AI gợi ý trong `GetGuestBookingByTokenQueryHandler` cho phép trả `SmartLockPin` ngay khi đơn ở trạng thái `Confirmed` nếu tồn tại `LookupToken`, đồng thời sinh PIN sớm mà chưa gắn kiểm tra thiết bị `SmartLockDevice` thực tế của phòng và dùng hằng chuỗi test `IdempotencyKey` dễ kích hoạt cảnh báo `gitleaks`. |
| **Lỗi AI phát hiện & Sửa chữa** | Sinh viên bác bỏ việc phát hành mã mở cửa ra liên kết công khai trước khi đối chiếu giấy tờ tùy thân tại quầy lễ tân (tránh rủi ro an ninh vật lý nếu lộ `lookupToken` hoặc khách chưa làm thủ tục nhận phòng). Sinh viên chuẩn hóa `ISmartLockLifecycleService` (`SmartLockLifecycleService.cs`) ép `SmartLockPin = null` tuyệt đối trên `GetGuestBookingByTokenQuery` và `booking-status.page.ts` (**B2C Zero-PIN**), bổ sung `HasSmartLock` & `SmartLockDeviceCode` vào `ReservationDto`, khóa lệnh cấp PIN CSPRNG 6 chữ số vào `IssuePinOnCheckInAsync` khi `CheckedIn` (cho phép lễ tân xem tạm 15 giây tại `/reservations`), ghi nhật ký ẩn `MaskedPin = "******"`, giữ nguyên cấu hình `gitleaks` nghiêm ngặt (đổi chuỗi test sang `Guid.NewGuid().ToString()`), và bổ sung `1.011` dòng test hồi quy trong `SmartLockLifecycleRegressionTests.cs` (`1.135/1.135` BE + `1.195/1.195` FE PASS, `GET /api/public/bookings/RES-FZETVH` xác nhận `"smartLockPin": null`). |
| **Commit Git đối chiếu** | [Commit 365033e](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1) & [Commit 5947e42](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19) ([PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) & [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69)) - `fix(smartlock,security): enforce PMS check-in-only PIN issuance, hardware verification, masked access logs, and zero B2C PIN disclosure` |

---

## 3. NGUYÊN TẮC KIỂM SOÁT CHẤT LƯỢNG MÃ NGUỒN CÓ SỬ DỤNG AI

1. **Không tích hợp mã chưa qua phản biện:** Mọi đoạn mã, truy vấn SQL, cấu hình Docker/Nginx hoặc kịch bản kiểm thử do AI gợi ý đều được thành viên phụ trách đối chiếu trực tiếp với quy tắc kiến trúc trong `AGENTS.md` (phân tách 4 tầng Clean Architecture, lọc dữ liệu `TenantId`/`PropertyId` fail-closed, không lưu bí mật dạng rõ trong Git).
2. **Kiểm chứng bằng bộ kiểm thử tự động trên cơ sở dữ liệu thật:** Tính đến mốc `origin/main @ 433d1ba` (`origin/develop @ 8544de46`), toàn bộ thay đổi phải vượt qua **`1.135`** bài kiểm thử Backend xUnit trên PostgreSQL 17 thật (`952` Application + `1` Domain + `182` WebApi; Coverlet `M18` đạt `81,18%` Line), **`1.195`** bài kiểm thử Frontend Vitest (`91` tệp kiểm thử, `0` lỗ hổng npm/NuGet), **`17`** kịch bản Playwright E2E trên cả Local & Staging (`Run 49879749018`, `Run 49910468251`) và cổng quét bảo mật `gitleaks` trên GitHub Actions trước khi hợp nhất.
3. **Minh bạch trách nhiệm cá nhân:** Từng thành viên commit bằng đúng tài khoản GitHub cá nhân, hợp nhất nhánh qua Pull Request với chế độ `Merge commit (--no-ff)` và ghi nhận `Co-authored-by` khi phối hợp sửa lỗi chéo.
