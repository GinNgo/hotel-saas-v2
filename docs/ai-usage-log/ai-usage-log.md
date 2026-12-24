**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ KỸ THUẬT THÀNH PHỐ HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# NHẬT KÝ CHI TIẾT SỬ DỤNG TRÍ TUỆ NHÂN TẠO (AI USAGE LOG)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Hồ sơ khai báo AI theo tuần

Nhóm lưu nhật ký AI, nội dung yêu cầu, kết quả do AI đề xuất, phần thành viên chỉnh sửa và minh chứng kiểm thử trong thư mục `docs/reports/`. Một số nội dung prompt chỉ được lưu dưới dạng tóm tắt; chưa xác nhận đầy đủ nguyên văn tất cả các lượt sử dụng.

Các công cụ AI hỗ trợ phát triển phần mềm được phân biệt với mô hình `gemini-3.5-flash-lite` tích hợp trong chức năng tìm kiếm thông minh và tư vấn lưu trú của LuxeStay Cloud, theo [biên bản kiểm chứng M16](../reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md).

| Tuần | Hồ sơ khai báo | Phạm vi công việc |
| :-: | - | - |
| 01 | [Tuần 01](../reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md) | Kiến trúc hệ thống .NET 10 và Angular, xác thực JWT, RBAC, danh mục phòng và quản lý buồng phòng. |
| 02 | [Tuần 02](../reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md) | Tìm kiếm theo vị trí, đặt phòng PMS, lưới lịch phòng, nhận phòng, trả phòng và thu ngân. |
| 03 | [Tuần 03](../reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md) | Cơ sở dữ liệu, danh mục hành chính, tìm kiếm B2C, báo giá, giữ phòng và tra cứu đặt phòng. |
| 04 | [Tuần 04](../reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md), [Khai báo bổ sung](../reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md) | VNPay Sandbox, IPN, email, hóa đơn PDF, báo cáo Excel, SignalR và hủy phòng. |
| 05–06 | [Khai báo tuần 05–06](../reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md), [Tuần 05](../reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md), [Tuần 06](../reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md) | OTP, triển khai và giám sát, hóa đơn QR, kiểm thử tải, hoàn tiền D23, SignalR và cách ly chi nhánh. |
| 07 | [Khai báo tuần 07](../reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md) | Xác thực, phân quyền, đối soát SePay/VietQR, kiểm thử k6, vận hành PMS và E2E. |
| 08 | [Khai báo tuần 08](../reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md) | Giám sát Prometheus, Loki, Promtail và Grafana; kiểm thử Playwright và k6; cải thiện khả năng tiếp cận. |
| 09 | [Khai báo tuần 09](../reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) | Tích hợp Gemini, ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đo tải và kiểm thử E2E. |
| 10 | [Khai báo tuần 10](../reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) | Tối ưu danh mục tỉnh, xác thực Firebase JWKS, hóa đơn walk-in, WCAG 2.1 AA, VietQR, SmartLock và kiểm thử hồi quy. |
| 11 | [Bản khai nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md?plain=1#L138-L148) · [Bốn prompt](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md?plain=1#L15-L20) · [Bản khai của Tân](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md?plain=1#L212-L217) | Giám sát, khôi phục, kiểm tra khả năng tiếp cận, thử nghiệm và báo cáo. Nhóm ghi nhận cả ba thành viên. |

Báo cáo tuần 11 ghi cả ba thành viên dùng Google Antigravity. Tân còn khai ChatGPT (GPT-6.2 Sol). Ngày 23/12, nhóm dùng Codex tổng hợp hồ sơ. Ngày 24/12, Tân dùng ChatGPT để rà văn phong, số liệu và đường dẫn. Ngày 25/12, Codex hỗ trợ đối chiếu, lập phụ lục mục 32, kiểm tra Staging và cập nhật các mục 33–39 cùng phụ lục L. Nhóm ghi riêng các lượt biên tập sau ngày 21/12.

## 2. Nhật ký phát hiện lỗi và chỉnh sửa kết quả AI

Các trường hợp dưới đây ghi lại thời gian, thành viên thực hiện, công cụ và mô hình theo khai báo, yêu cầu hỗ trợ, kết quả do AI đề xuất, nội dung chỉnh sửa và commit minh chứng. Phần yêu cầu AI được trình bày dưới dạng tóm tắt, không phải bản chép nguyên văn prompt.

### ENTRY #001: Khởi tạo kiến trúc và cấu trúc dự án (Tuần 01)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 03/10/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Gemini (`Gemini Flash 3.8`) |
| **Phạm vi công việc** | Thiết lập cấu trúc dự án Clean Architecture `.NET 10`, Angular 22 workspace, Docker Compose và khung tài liệu SRS, SDD. |
| **Nội dung yêu cầu AI (tóm tắt)** | Yêu cầu gợi ý cấu trúc solution 4 tầng (`Domain`, `Application`, `Infrastructure`, `WebApi`), tích hợp EF Core với PostgreSQL 17, MediatR, FluentValidation và cấu trúc thư mục tài liệu SRS, SDD. |
| **Kết quả AI đề xuất** | AI tạo cấu trúc thư mục, file `.sln`, các `.csproj` và `docker-compose.yml`, nhưng dùng cú pháp đăng ký MediatR cũ `AddMediatR(typeof(Program))`. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Cú pháp DI của MediatR v11 không biên dịch được trên MediatR v12+ và `.NET 10`. Sinh viên chuyển sang `AddMediatR(cfg => cfg.RegisterServicesFromAssembly(...))`, chỉnh chuỗi kết nối PostgreSQL trên Docker và xác nhận `dotnet build` đạt 0 lỗi. |
| **Minh chứng Git** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) - `feat(arch): initial core architecture foundation` |

---

### ENTRY #002: Xác thực, phân quyền RBAC và cách ly dữ liệu đa doanh nghiệp (Tuần 01)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 04/10/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | ChatGPT / Codex (`Codex Astra 6.1`) |
| **Phạm vi công việc** | Triển khai JWT + Refresh Token xoay vòng, Global Query Filter đa doanh nghiệp và `TenantPropertySaveChangesInterceptor`. |
| **Nội dung yêu cầu AI (tóm tắt)** | Yêu cầu viết module xác thực JWT có Refresh Token Rotation chống phát lại và EF Core Interceptor tự động gán `TenantId`, `PropertyId` từ ngữ cảnh xác thực. |
| **Kết quả AI đề xuất** | AI tạo `AuthController`, middleware chuẩn RFC 7807 và `TenantPropertySaveChangesInterceptor`, nhưng bỏ sót bước kiểm tra `Tenant.IsActive` khi cấp lại token và quên gán `TenantId` ở một số nhánh khởi tạo thực thể con. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Nếu không kiểm tra `Tenant.IsActive == false`, doanh nghiệp đã bị đình chỉ vẫn đổi được Refresh Token cũ lấy Access Token mới. Sinh viên bổ sung điều kiện kiểm tra trạng thái kích hoạt, sửa nhánh gán `TenantId` và viết unit test kiểm chứng xoay vòng token. |
| **Minh chứng Git** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) - `feat(arch): initial core architecture foundation` |

---

### ENTRY #003: Quản lý danh mục phòng và hạng phòng (Tuần 01)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 06/10/2026 - 08/10/2026 |
| **Thành viên thực hiện** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ AI và mô hình theo khai báo** | ChatGPT / Codex (`Codex Astra 6.1`) |
| **Phạm vi công việc** | Xây dựng CRUD `RoomType` và `Room` theo mẫu CQRS cùng giao diện quản lý danh mục trên Angular. |
| **Nội dung yêu cầu AI (tóm tắt)** | Yêu cầu viết các Command, Query MediatR thêm, sửa, xóa, phân trang, lọc theo tầng cho `RoomType` và `Room`, đảm bảo số phòng không trùng trong cùng chi nhánh. |
| **Kết quả AI đề xuất** | AI tạo các Command, Query, Validator nhưng xử lý xóa bằng lệnh xóa vật lý (`Remove`) trực tiếp mà không kiểm tra lịch sử đặt phòng (`Reservation`), đồng thời viết giao diện Angular theo kiến trúc `NgModule` cũ. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Xóa cứng phòng đã từng có giao dịch làm mất tính toàn vẹn tham chiếu lịch sử lưu trú và sổ cái doanh thu. Sinh viên bổ sung truy vấn kiểm tra ràng buộc với `Reservation` trước khi cho phép xóa và viết lại giao diện bằng Standalone Component kết hợp Angular Signals. |
| **Minh chứng Git** | [Commit cafb63e](https://github.com/GinNgo/hotel-saas-v2/commit/cafb63ee7bb30b2f5ac7788dcff6389e3f6c08bd) - `[feat] full CRUD manage Room and RomType` |

---

### ENTRY #004: Máy trạng thái buồng phòng và kiểm soát cập nhật đồng thời (Tuần 01)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 09/10/2026 - 12/10/2026 |
| **Thành viên thực hiện** | Trần Trọng Tân (`24TX810025`) |
| **Công cụ AI và mô hình theo khai báo** | Google Gemini (`Gemini Flash 3.8`) |
| **Phạm vi công việc** | Thiết kế máy trạng thái buồng phòng (FSM), kiểm soát cập nhật đồng thời qua `expectedOldStatus` và màn hình Housekeeping Board. |
| **Nội dung yêu cầu AI (tóm tắt)** | Yêu cầu viết API đổi 5 trạng thái phòng (`Clean`, `Dirty`, `Cleaning`, `Occupied`, `OutOfService`) có kiểm tra luồng chuyển đổi hợp lệ và chặn xung đột khi hai nhân viên thao tác cùng lúc. |
| **Kết quả AI đề xuất** | AI tạo `RoomStatusTransitionValidator` và dùng `expectedOldStatus`, nhưng bỏ sót chiều chuyển trạng thái từ `OutOfService` về lại `Clean` sau bảo trì và bổ sung thư viện quản lý trạng thái bên ngoài trên Frontend. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Thiếu cạnh `OutOfService -> Clean` khiến phòng bảo trì xong bị kẹt trạng thái trên hệ thống. Sinh viên bổ sung quy tắc chuyển đổi này vào validator, gỡ thư viện state ngoài để dùng Angular Signals thuần và khóa nút bấm khi request đang xử lý. |
| **Minh chứng Git** | [Commit 5e39c97](https://github.com/GinNgo/hotel-saas-v2/commit/5e39c97b9ff6dce7e71f691c708530e5571732ca) ([PR #4](https://github.com/GinNgo/hotel-saas-v2/pull/4)) - `feat(housekeeping): implement housekeeping board and state machine` |

---

### ENTRY #005: Xử lý dữ liệu rỗng trên biểu đồ doanh thu và báo cáo k6 (Tuần 09)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 05/12/2026 |
| **Thành viên thực hiện** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ AI và mô hình theo khai báo** | ChatGPT/Codex (mô hình ghi trong nhật ký cũ: `GPT-6 Codex`). Bản khai tuần 09 ghi Kiro (`Claude Opus 5.5`); cần xác nhận lại công cụ và mô hình sử dụng cho trường hợp này. |
| **Phạm vi công việc** | Xử lý định dạng tiền tệ VND trên tooltip `Chart.js` của trang báo cáo doanh thu và tổng hợp số liệu kiểm thử tải k6 trên Staging. |
| **Nội dung yêu cầu AI (tóm tắt)** | Yêu cầu định dạng trục Y của tooltip biểu đồ doanh thu bằng `Intl.NumberFormat('vi-VN')` và tổng hợp kết quả đo tải k6 Tuần 09. |
| **Kết quả AI đề xuất** | AI truyền trực tiếp `context.parsed.y` vào `Intl.NumberFormat.format()` mà không tính đến trường hợp điểm dữ liệu rỗng có kiểu `number \| null` trong định nghĩa kiểu nghiêm ngặt của `Chart.js` v4. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Trình biên dịch Angular báo lỗi kiểu `TS2345` do `null` không gán được cho `number \| bigint`, và khi rê chuột vào cột không có doanh thu sẽ gây lỗi runtime. Sinh viên bổ sung nhánh kiểm tra `null` trả ký hiệu `"-"` trước khi định dạng số, chạy lại `npm --prefix frontend run build` đạt 0 lỗi. |
| **Minh chứng Git** | [Commit 8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d76f2933c1c87859cc78efaa30a99a9773) (hợp nhất qua [Commit 79ce34e](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e8adc825d80a4f6c22d6ff180bf0322d99)) - `fix(charts): guard null tooltip values and add week 9 report` |

---

### ENTRY #006: Khắc phục lỗi Firebase Admin SDK và xác thực RS256 qua JWKS (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Khắc phục lỗi xác thực Firebase SMS OTP trên VPS Staging (ca nghiệm thu `AC1.2`) và gia cố `FirebaseAuthService.cs`. |
| **Nội dung yêu cầu AI (tóm tắt)** | Phân tích nguyên nhân API giữ phòng B2C trên Staging trả lỗi dịch vụ xác thực Firebase chưa khởi tạo ngày 13/12/2026 và xây dựng cơ chế xác thực chữ ký RS256 cho Firebase ID Token khi môi trường container không nạp được tệp khóa dịch vụ. |
| **Kết quả AI đề xuất** | Bản mã `FirebaseAuthService` ban đầu giả định `GoogleCredential.FromFile()` luôn có sẵn tệp JSON trong container mà quên cấu hình volume mount trên `docker-compose.staging.override.yml`, đồng thời gom mọi ngoại lệ thiếu cấu hình về lỗi `400 Bad Request` dễ gây nhầm lẫn với token sai. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Sinh viên phát hiện hai điểm sai: (1) tệp khóa dịch vụ Firebase lưu ngoài Git chưa được mount chỉ đọc vào container API; (2) khi thiếu Admin SDK mà có `ProjectId` hợp lệ, máy chủ hoàn toàn có thể xác minh chữ ký RS256 qua Google Public X.509/JWKS (`issuer`, `audience`, `exp`, `phone_number`). Sinh viên bổ sung bộ xác thực JWKS RS256 có lưu đệm khóa công khai, ánh xạ rõ mã `503 ServiceUnavailableException` khi cấu hình rỗng, bổ sung 689 dòng unit test trong `FirebaseAuthServiceTests.cs` và nghiệm thu thực tế thành công đơn `RES-R6NF7V` trên Staging. |
| **Minh chứng Git** | [Commit a458469](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)) - `fix(auth,deploy): harden Firebase RS256 JWKS verification, 503 mapping, and staging secret config` |

---

### ENTRY #007: Sửa cảnh báo NuGet NU1903 và bổ sung mã QR, mã số thuế trên hóa đơn walk-in (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) *(phát hiện lỗi từ kiểm thử của Nguyễn Khôi Nguyên & Trần Trọng Tân)* |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Sửa lỗi xuất hóa đơn PDF QuestPDF cho khách nhận phòng trực tiếp tại quầy (Walk-in) và xử lý cảnh báo bảo mật NuGet `NU1903`. |
| **Nội dung yêu cầu AI (tóm tắt)** | Rà soát `ReportExportService.cs`, `CheckOutReservationCommandHandler.cs` và `IssueOfficialInvoiceCommandHandler.cs` để tìm nguyên nhân hóa đơn `INV-20261211-RES-65KMN7` trên Staging thiếu hình mã QR góc dưới phải và hiển thị mã số thuế là `"Chưa cập nhật"`. |
| **Kết quả AI đề xuất** | Ở phiên bản trước, mã do AI đề xuất trong `ReportExportService` chỉ kết xuất khối ảnh QR khi `Reservation.LookupToken` khác rỗng. AI chưa xử lý trường hợp đơn Walk-in tạo tại quầy lễ tân không đi qua bước giữ chỗ B2C nên `LookupToken` mặc định là `null`, làm mất hoàn toàn mã QR trên PDF. Ngoài ra gói bắc cầu `Microsoft.Bcl.Cryptography` phát sinh cảnh báo lỗ hổng mức High `NU1903`. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Sinh viên giữ nguyên `LookupToken = null` cho đơn Walk-in (theo quyết định bảo mật `D21` để tra cứu bằng mã đơn `?code=RES-...` không bao giờ làm lộ `SmartLockPin` như trong `GetGuestBookingByTokenQuery`), bổ sung nhánh kết xuất mã QR dự phòng `?code=RES-...` trong `ReportExportService.cs` khi `LookupToken` rỗng, gán `PropertyTaxCode` từ `PrintTemplateConfig.TaxNumber` ngay trong `CheckOutReservationCommandHandler` và `IssueOfficialInvoiceCommandHandler` (kèm fallback khi xuất PDF cho hóa đơn cũ), nâng bản vá `Microsoft.Bcl.Cryptography` khắc phục cảnh báo `NU1903` và viết bộ test hồi quy `Week10BackendP0RegressionTests.cs` (524 dòng). |
| **Minh chứng Git** | [Commit 1c9364e](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)) - `fix(backend,security): patch NU1903, empty-DB seed, walk-in invoice QR/tax, platform sub confirm, and SePay 401 diagnostics` |

---

### ENTRY #008: Sửa bố cục SmartLock và các lỗi WCAG 2.1 AA (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 14/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) *(dựa trên biên bản quét `axe-core` của Nguyên và E2E `BUG-W10-05` của Tân)* |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Khắc phục lỗi tràn nút SmartLock trên sơ đồ phòng `/rooms`, va chạm thanh tiêu đề mobile `375px` và các lỗi theo WCAG 2.1 AA. |
| **Nội dung yêu cầu AI (tóm tắt)** | Điều chỉnh CSS Tailwind trên `rooms.page.ts`, `admin-layout.ts` và `rates.page.ts` để nút mở ngăn khóa SmartLock `44x44px` không bị thẻ phòng bên cạnh che khuất và nâng tỷ lệ tương phản các nhãn trạng thái đạt chuẩn WCAG 2.1 AA (`>= 4.5:1`). |
| **Kết quả AI đề xuất** | Giao diện Tailwind do AI gợi ý trước đó dùng lớp màu `bg-emerald-600 text-white` cho huy hiệu trạng thái phòng sạch và đặt hàng nút thao tác `flex` không có `min-w-0` / `flex-wrap` bên trong lưới 6 cột hẹp, đồng thời đặt `aria-label` tiếng Anh lệch với nhãn hiển thị tiếng Việt. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Kết quả kiểm thử Playwright `W9-03` và quét `axe-core` chỉ ra nút SmartLock bị tràn khỏi khung thẻ phòng khiến click bị chặn, còn `bg-emerald-600` với chữ trắng chỉ đạt độ tương phản `3,76:1` (thấp hơn ngưỡng `4,5:1` của WCAG 1.4.3). Sinh viên chuyển huy hiệu sang `bg-emerald-700` (đạt `5,48:1`), nâng chữ phụ `11px` trên trang giá lên `text-slate-600` (đạt `7,1:1`), thêm `min-w-0 overflow-hidden` cho thẻ phòng và thanh topbar `375px`, đồng bộ `aria-label` khớp nhãn hiển thị (WCAG 2.5.3) và bổ sung tiêu đề trang riêng cho từng tuyến (WCAG 2.4.2). |
| **Minh chứng Git** | [Commit 4752e4b](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) ([PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54)) - `fix(frontend): resolve Week 10 UAT SmartLock/mobile overflow and WCAG 2.1 AA issues` |

---

### ENTRY #009: Xử lý xung đột khóa duy nhất khi đăng nhập Google (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 15/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Sửa lỗi HTTP `500` trên `GoogleLoginCommandHandler` và nâng cấp Gói A Xác thực (đăng nhập hợp nhất Email/Username/SĐT, `rememberMe`, đặt lại mật khẩu qua SMS OTP). |
| **Nội dung yêu cầu AI (tóm tắt)** | Khắc phục lỗi PostgreSQL `23505 duplicate key` gây lỗi HTTP `500` khi người dùng bấm đăng nhập Google hoặc liên kết tài khoản đã có email trong hệ thống, đồng thời hợp nhất trường đăng nhập `identifier`. |
| **Kết quả AI đề xuất** | Logic `GoogleLoginCommandHandler` do AI sinh ban đầu chỉ truy vấn theo `(Provider, ProviderSubject)` rồi lập tức thêm mới bản ghi `SocialIdentity` hoặc `User` mà không kiểm tra tài khoản `User` trùng email đã có sẵn liên kết `SocialIdentity(UserId, "Google")` hay xử lý xung đột `Username` khi khởi tạo người dùng mới. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Khi tài khoản đã tồn tại qua email và đã gắn `SocialIdentity(UserId, "Google")` (ràng buộc `UX_SocialIdentities_User_Provider`) hoặc trùng `Username` lúc tự tạo tài khoản mới, lệnh `SaveChangesAsync` ném `DbUpdateException` với mã SQLState `23505` gây lỗi `500 Internal Server Error`. Sinh viên viết lại luồng đối sánh tài khoản hiện hữu an toàn trên `(UserId, Provider)`, sinh `Username` chống trùng qua `AuthSessionHelper.ResolveUniqueUsernameAsync`, chuẩn hóa số điện thoại qua `PhoneNumberNormalizer` và bổ sung 722 dòng kiểm thử trong `AuthGoiAUpgradeTests.cs`. |
| **Minh chứng Git** | [Commit 7663f97](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09) ([PR #55](https://github.com/GinNgo/hotel-saas-v2/pull/55)) - `fix(auth): resolve Google 23505 500, add unified identifier login, rememberMe TTL, display-name PATCH, and SMS OTP password reset` |

---

### ENTRY #010: Sửa tham số điều hướng và dữ liệu bản nháp giữ phòng (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 15/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Bảo toàn tham số URL khi quay lại trang giữ phòng sau đăng nhập và xây dựng thẻ giữ phòng tự động điền cho khách đã đăng nhập / đặt phòng hộ người khác. |
| **Nội dung yêu cầu AI (tóm tắt)** | Thiết kế luồng trên `/booking/hold` cho phép khách chưa đăng nhập chuyển sang `/auth/login?returnUrl=...` rồi quay về đúng hạng phòng, ngày nhận/trả đã chọn, đồng thời miễn bước nhập lại OTP nếu đặt cho chính tài khoản đã xác thực SĐT. |
| **Kết quả AI đề xuất** | AI sử dụng `this.router.navigate([returnUrl])` với chuỗi `returnUrl` chứa sẵn query string (ví dụ `/booking/hold?propertyId=...&checkIn=...`), đồng thời để dữ liệu nháp cũ trong `sessionStorage` ghi đè lên các ô thông tin liên hệ đang ẩn của khách đã đăng nhập (`showGuestInputFields() === false`) trong khi `validateForm()` chỉ tự điền bù khi ô đang rỗng. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Trong Angular Router, truyền chuỗi có dấu `?` vào mảng lệnh `router.navigate([url])` sẽ mã hóa dấu `?` thành `%3F` và `&` thành `%26`, làm hỏng đường dẫn đích. Ngoài ra khi `showGuestInputFields() === false`, bản nháp `sessionStorage` cũ ghi đè thông tin khách vãng lai trước đó lên hồ sơ khách đã xác thực SĐT mà người dùng không nhìn thấy để sửa. Sinh viên đổi sang `this.router.navigateByUrl(safeReturnUrl)` có kiểm tra chống open-redirect (chỉ nhận đường dẫn nội bộ bắt đầu bằng `/` và không bắt đầu bằng `//`), ưu tiên đồng bộ hồ sơ tài khoản đã xác thực khi đặt cho chính mình (chỉ mở nhập tay khi bật công tắc *"Đặt phòng hộ cho người khác"*) và viết 454 dòng unit test trên `login.page.spec.ts` cùng `booking-hold.page.spec.ts`. |
| **Minh chứng Git** | [Commit 419e822](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b) ([PR #58](https://github.com/GinNgo/hotel-saas-v2/pull/58)) - `feat(booking,auth): add logged-in hold card, book-for-other toggle, and preserve returnUrl query params` |

---

### ENTRY #011: Khắc phục lỗi lưu đệm favicon trên Nginx và Chromium (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 16/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon`) |
| **Phạm vi công việc** | Triển khai bộ huy hiệu thương hiệu LuxeStay v3 và khắc phục lỗi trình duyệt vẫn hiển thị biểu tượng favicon cũ trên Staging sau khi cập nhật. |
| **Nội dung yêu cầu AI (tóm tắt)** | Kiểm tra nguyên nhân trình duyệt Chrome/Edge không cập nhật favicon mới sau PR #60 trên `luxustay.duckdns.org` và cấu hình lại thẻ `<link rel="icon">` cùng `frontend/nginx.conf`. |
| **Kết quả AI đề xuất** | Cấu hình Nginx ban đầu do AI viết gộp `ico\|svg\|png` vào chung một khối regex tài nguyên tĩnh có header `Cache-Control: public, max-age=31536000, immutable`, trong khi `index.html` khai báo thẻ SVG favicon thiếu thuộc tính `sizes="any"` và đặt thẻ `<link rel="icon" href="/favicon.ico">` ngang hàng không phân biệt phiên bản. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Tệp favicon ở thư mục gốc không có mã băm tên file như bundle JS/CSS của Angular; gắn cờ `immutable` 1 năm khiến trình duyệt không hỏi lại máy chủ. Đồng thời trên nhân Chromium, khi thẻ `<link rel="icon" type="image/svg+xml">` không khai báo `sizes="any"`, trình duyệt ưu tiên chọn tệp `.ico`/PNG kích thước cố định cũ trong bộ nhớ đệm thay vì tệp `.svg` sắc nét. Sinh viên tách riêng block location cho các tệp favicon/manifest trong `frontend/nginx.conf` với `expires 5m; Cache-Control: "public, max-age=300, must-revalidate"`, bổ sung `sizes="any"` cho `<link rel="icon" type="image/svg+xml" sizes="any" href="/luxestay-favicon-v3.svg">`, hạ `.ico` xuống `rel="alternate icon"` và viết 98 dòng test trong `brand-logo.component.spec.ts`. |
| **Minh chứng Git** | [Commit a1e24cf](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb) ([PR #62](https://github.com/GinNgo/hotel-saas-v2/pull/62)) - `feat(brand): craft 5-star LuxeStay crest logo and fix browser tab favicon caching` |

---

### ENTRY #012: Kiểm soát cấp mã PIN khóa phòng và loại bỏ PIN trên cổng B2C (Tuần 10)

| Nội dung | Chi tiết |
| :- | :- |
| **Thời gian thực hiện** | 16/12/2026 |
| **Thành viên thực hiện** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ AI và mô hình theo khai báo** | Google Antigravity (`Gemini 4 Neon` & `Gemini 4 Carbon`) |
| **Phạm vi công việc** | Tái cấu trúc vòng đời `SmartLock` trên Backend (`ISmartLockLifecycleService`, `GetGuestBookingByTokenQuery`, các handler đặt phòng/nhận phòng/trả phòng) và Frontend (`/booking/status/:token`, `/reservations`). |
| **Nội dung yêu cầu AI (tóm tắt)** | Khắc phục lỗ hổng nghiệp vụ phát hiện khi kiểm thử đơn `RES-FZETVH` trên Staging: trang tra cứu B2C `/booking/status/:token` hiển thị mã PIN mở cửa 6 chữ số ngay sau khi chuyển khoản đặt cọc trực tuyến; yêu cầu loại bỏ hoàn toàn PIN khỏi B2C, chỉ cấp PIN khi lễ tân xác nhận `CheckedIn` đối với phòng có thiết bị khóa ghép đôi (`HasSmartLock == true`) và tự động thu hồi khi `CheckedOut` / `Cancelled` / `NoShow`. |
| **Kết quả AI đề xuất** | Ở phiên bản tiền nhiệm, mã AI gợi ý trong `GetGuestBookingByTokenQueryHandler` cho phép trả `SmartLockPin` ngay khi đơn ở trạng thái `Confirmed` nếu tồn tại `LookupToken`, đồng thời sinh PIN sớm mà chưa gắn kiểm tra thiết bị `SmartLockDevice` thực tế của phòng và dùng hằng chuỗi test `IdempotencyKey` dễ kích hoạt cảnh báo `gitleaks`. |
| **Nội dung phát hiện, chỉnh sửa và kiểm chứng** | Sinh viên loại bỏ việc cấp mã mở cửa ra liên kết công khai trước khi đối chiếu giấy tờ tùy thân tại quầy lễ tân (tránh rủi ro an ninh vật lý nếu lộ `lookupToken` hoặc khách chưa làm thủ tục nhận phòng). Sinh viên chuẩn hóa `ISmartLockLifecycleService` (`SmartLockLifecycleService.cs`) ép `SmartLockPin = null` tuyệt đối trên `GetGuestBookingByTokenQuery` và `booking-status.page.ts` (**B2C Zero-PIN**), bổ sung `HasSmartLock` & `SmartLockDeviceCode` vào `ReservationDto`, khóa lệnh cấp PIN CSPRNG 6 chữ số vào `IssuePinOnCheckInAsync` khi `CheckedIn` (cho phép lễ tân xem tạm 15 giây tại `/reservations`), ghi nhật ký ẩn `MaskedPin = "******"`, giữ nguyên cấu hình `gitleaks` nghiêm ngặt (đổi chuỗi test sang `Guid.NewGuid().ToString()`), và bổ sung `1.011` dòng test hồi quy trong `SmartLockLifecycleRegressionTests.cs` (`1.135/1.135` BE + `1.195/1.195` FE PASS, `GET /api/public/bookings/RES-FZETVH` xác nhận `"smartLockPin": null`). |
| **Minh chứng Git** | [Commit 365033e](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1) & [Commit 5947e42](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19) ([PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) & [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69)) - `fix(smartlock,security): enforce PMS check-in-only PIN issuance, hardware verification, masked access logs, and zero B2C PIN disclosure` |

---

## 3. Kiểm tra và quản lý kết quả do AI hỗ trợ

- Thành viên phụ trách đối chiếu mã nguồn do AI đề xuất với yêu cầu nghiệp vụ và quy ước kiến trúc trong [AGENTS.md](../../AGENTS.md), đặc biệt là phân quyền, cách ly dữ liệu theo `TenantId` và `PropertyId`, xử lý giao dịch và bảo mật thông tin.

- Các thay đổi mã nguồn được kiểm tra thông qua build, kiểm thử tự động Backend và Frontend, Playwright E2E và các bước kiểm tra bảo mật phù hợp với phạm vi công việc. Kết quả và các giới hạn tại từng mốc được trình bày trong [báo cáo chất lượng mã nguồn](../reports/2026-12-25/34-Chat-luong-ma.md), [báo cáo kiểm thử](../reports/2026-12-25/35-Kiem-thu.md) và [báo cáo CI/CD](../reports/2026-12-25/36-CI-CD.md).

- Thành viên lưu lịch sử commit và Pull Request để đối chiếu công việc đã thực hiện; nhóm trưởng phụ trách tích hợp mã nguồn.

## 4. Tình trạng hồ sơ khai báo AI

Đến 25/12/2026, [phụ lục 32A](../reports/2026-12-25/32A-Doi-chieu-prompt.md) đối chiếu 116 mục của tuần 01–11, gồm 42 câu trích từ bản khai và 74 mô tả hoặc tóm tắt. Nhóm còn cần bổ sung câu lệnh gốc, xác nhận công cụ trong mục 005, phiên bản mô hình của Nguyên tuần 11 và người thực hiện các phiên Codex biên soạn hồ sơ.

---

[Báo cáo nhật ký sử dụng AI – Mục 32](../reports/2026-12-25/32-Nhat-ky-AI.md)
