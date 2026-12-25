**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# NHẬT KÝ CHI TIẾT SỬ DỤNG AI (AI USAGE LOG)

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

## 1. Hồ sơ khai báo AI theo tuần

Trong quá trình thực hiện đề tài, nhóm lưu nội dung yêu cầu AI, kết quả đề xuất, phần sinh viên kiểm tra, chỉnh sửa và minh chứng trong các bản khai báo theo từng tuần. Phụ lục 32A thống kê 116 mục, gồm 42 câu lệnh trích từ bản khai và 74 nội dung mô tả hoặc tóm tắt công việc.

Các công cụ hỗ trợ phát triển phần mềm được ghi nhận riêng với mô hình `gemini-3.5-flash-lite` tích hợp trong chức năng tìm kiếm và tư vấn lưu trú của LuxeStay Cloud ([Biên bản kiểm chứng M16](../reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md)).

| Tuần | Hồ sơ khai báo | Phạm vi công việc | Công cụ AI theo thành viên |
| :-: | - | - | - |
| 01 | [Tuần 01](../reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md) | Kiến trúc hệ thống .NET 10 và Angular, xác thực JWT, RBAC, danh mục phòng và quản lý buồng phòng. | An: Google Antigravity, ChatGPT, OpenAI Codex; Nguyên: ChatGPT, OpenAI Codex; Tân: Google Antigravity |
| 02 | [Tuần 02](../reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md) | Tìm kiếm theo vị trí, đặt phòng PMS, lưới lịch phòng, nhận phòng, trả phòng và thu ngân. | An: Google Antigravity, ChatGPT; Nguyên: Google Antigravity; Tân: ChatGPT |
| 03 | [Tuần 03](../reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md) | Cơ sở dữ liệu, danh mục hành chính, tìm kiếm B2C, báo giá, giữ phòng và tra cứu đặt phòng. | An: Google Antigravity IDE; Nguyên: Google Antigravity IDE; Tân: ChatGPT, OpenAI Codex |
| 04 | [Tuần 04](../reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md), [Khai báo bổ sung](../reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md) | VNPay Sandbox, IPN, email, hóa đơn PDF, báo cáo Excel, SignalR và hủy phòng. | An: Google Antigravity IDE; Nguyên: OpenAI Codex; Tân: Google Antigravity IDE |
| 05–06 | [Khai báo tuần 05–06](../reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md), [Tuần 05](../reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md), [Tuần 06](../reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md) | OTP, triển khai và giám sát, hóa đơn QR, kiểm thử tải, hoàn tiền D23, SignalR và cách ly chi nhánh. | An: Google Antigravity IDE; Nguyên: OpenAI Codex; Tân: Google Antigravity IDE, OpenAI Codex |
| 07 | [Khai báo tuần 07](../reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md) | Xác thực, phân quyền, đối soát SePay/VietQR, kiểm thử k6, vận hành PMS và E2E. | An: Google Antigravity IDE; Nguyên: OpenAI Codex; Tân: Google Antigravity IDE |
| 08 | [Khai báo tuần 08](../reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md) | Giám sát Prometheus, Loki, Promtail và Grafana, kiểm thử Playwright và k6, cải thiện khả năng tiếp cận. | An: Google Antigravity; Nguyên: Kiro; Tân: Google Antigravity |
| 09 | [Khai báo tuần 09](../reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) | Tích hợp Gemini, ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đo tải và kiểm thử E2E. | An: Google Antigravity; Nguyên: Kiro (theo bản khai tuần); Tân: Google Antigravity |
| 10 | [Khai báo tuần 10](../reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md) | Tối ưu danh mục tỉnh, xác thực Firebase JWKS, hóa đơn walk-in, WCAG 2.1 AA, VietQR, SmartLock và kiểm thử hồi quy. | An: Google Antigravity; Nguyên: ChatGPT, OpenAI Codex; Tân: Google Antigravity |
| 11 | [Khai báo Tuần 11](../reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md) | Quản lý phụ thu, giám sát và khôi phục hệ thống, kiểm tra khả năng tiếp cận, kiểm thử hồi quy, chuẩn bị UAT, KPI, SUS và hoàn thiện tài liệu. | An: Google Antigravity; Nguyên: ChatGPT, OpenAI Codex; Tân: ChatGPT, Google Antigravity |

Trong giai đoạn hoàn thiện hồ sơ từ ngày 23 đến 25/12/2026, nhóm có sử dụng OpenAI Codex để tổng hợp tài liệu và đối chiếu minh chứng; Trần Trọng Tân sử dụng ChatGPT để rà soát nội dung, số liệu và đường dẫn.

## 2. Nhật ký kiểm tra và chỉnh sửa kết quả AI

Các mục dưới đây ghi nhận 12 trường hợp nhóm phát hiện vấn đề trong nội dung do AI đề xuất và thực hiện chỉnh sửa. Nội dung yêu cầu AI được trình bày dưới dạng tóm tắt.

### Mục 001. Khởi tạo kiến trúc và cấu trúc dự án (Tuần 01)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 03/10/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini Flash 3.8`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Thiết lập solution .NET 10 theo Clean Architecture gồm bốn tầng Domain, Application, Infrastructure và WebApi; tích hợp EF Core, PostgreSQL 17, MediatR, FluentValidation, Angular 22 và Docker Compose. Chuẩn bị cấu trúc tài liệu SRS/SDD. |
| **Kết quả AI đề xuất** | Đề xuất cấu trúc thư mục, tệp solution, project và Docker Compose, nhưng sử dụng cú pháp đăng ký MediatR cũ. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An điều chỉnh đăng ký MediatR theo phiên bản đang sử dụng, cập nhật chuỗi kết nối PostgreSQL trong Docker và chạy lại `dotnet build`. Kết quả: 0 lỗi biên dịch. |
| **Minh chứng Git** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) |

### Mục 002. Xác thực, phân quyền RBAC và cách ly dữ liệu đa doanh nghiệp (Tuần 01)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 04/10/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | ChatGPT, OpenAI Codex (`Codex Astra 6.1`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Xây dựng xác thực JWT, cơ chế xoay vòng refresh token và cách ly dữ liệu theo doanh nghiệp, chi nhánh bằng EF Core. |
| **Kết quả AI đề xuất** | Đề xuất luồng xác thực và interceptor, nhưng thiếu kiểm tra `Tenant.IsActive` khi làm mới token và chưa gán `TenantId` ở một số nhánh khởi tạo thực thể. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An bổ sung bước kiểm tra trạng thái doanh nghiệp trước khi cấp token mới, sửa phần gán `TenantId` khi lưu dữ liệu và viết kiểm thử cho cơ chế xoay vòng token. |
| **Minh chứng Git** | [Commit 4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) |

### Mục 003. Quản lý danh mục phòng và hạng phòng (Tuần 01)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 06/10/2026 – 08/10/2026 |
| **Thành viên** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ và mô hình** | ChatGPT, OpenAI Codex (`Codex Astra 6.1`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Xây dựng các chức năng thêm, sửa, xóa, phân trang, lọc phòng và hạng phòng theo CQRS; bảo đảm số phòng không trùng trong cùng chi nhánh. |
| **Kết quả AI đề xuất** | Đề xuất Command, Query và Validator, nhưng chưa kiểm tra lịch sử đặt phòng trước khi xóa dữ liệu. Phần giao diện còn sử dụng `NgModule`. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Khôi Nguyên bổ sung kiểm tra các đặt phòng có liên quan trước khi cho phép xóa, tránh ảnh hưởng dữ liệu lưu trú và doanh thu. Giao diện được điều chỉnh sang Standalone Component và Angular Signals. |
| **Minh chứng Git** | [Commit cafb63e](https://github.com/GinNgo/hotel-saas-v2/commit/cafb63ee7bb30b2f5ac7788dcff6389e3f6c08bd) |

### Mục 004. Máy trạng thái buồng phòng và kiểm soát cập nhật đồng thời (Tuần 01)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 09/10/2026 – 12/10/2026 |
| **Thành viên** | Trần Trọng Tân (`24TX810025`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini Flash 3.8`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Thiết kế API chuyển đổi trạng thái phòng và bảng điều phối buồng phòng; kiểm tra quy tắc chuyển trạng thái và xử lý hai nhân viên cập nhật đồng thời. |
| **Kết quả AI đề xuất** | Đề xuất `RoomStatusTransitionValidator` và `expectedOldStatus`, nhưng thiếu quy tắc chuyển phòng từ `OutOfService` về `Clean` sau bảo trì; giao diện sử dụng thêm thư viện quản lý trạng thái bên ngoài. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Trọng Tân bổ sung quy tắc chuyển trạng thái sau bảo trì, giữ cơ chế kiểm tra `expectedOldStatus`, thay thư viện quản lý trạng thái bằng Angular Signals và khóa nút thao tác trong thời gian xử lý yêu cầu. |
| **Minh chứng Git** | [Commit 5e39c97](https://github.com/GinNgo/hotel-saas-v2/commit/5e39c97b9ff6dce7e71f691c708530e5571732ca), [PR #4](https://github.com/GinNgo/hotel-saas-v2/pull/4) |

### Mục 005. Xử lý dữ liệu rỗng trên biểu đồ doanh thu và báo cáo k6 (Tuần 09)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 05/12/2026 |
| **Thành viên** | Nguyễn Khôi Nguyên (`24TX810011`) |
| **Công cụ và mô hình** | Chưa xác nhận: bản khai Tuần 09 ghi Kiro (`Claude Opus 5.5`); nhật ký ghi ChatGPT/OpenAI Codex (`GPT-6 Codex`). |
| **Nội dung yêu cầu AI (tóm tắt)** | Định dạng giá trị tiền tệ VND trên tooltip biểu đồ doanh thu bằng `Intl.NumberFormat('vi-VN')` và tổng hợp kết quả kiểm thử tải k6 trên Staging. |
| **Kết quả AI đề xuất** | Đề xuất truyền trực tiếp `context.parsed.y` vào hàm định dạng mà chưa xử lý giá trị `null` của Chart.js. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Khôi Nguyên bổ sung điều kiện kiểm tra dữ liệu rỗng, hiển thị dấu `-` thay vì định dạng giá trị `null`. Sau khi sửa lỗi kiểu `TS2345`, chạy lại `npm --prefix frontend run build` đạt 0 lỗi. |
| **Minh chứng Git** | [Commit 8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d76f2933c1c87859cc78efaa30a99a9773), [Commit 79ce34e](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e8adc825d80a4f6c22d6ff180bf0322d99) |

### Mục 006. Khắc phục lỗi Firebase Admin SDK và xác thực RS256 qua JWKS (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 14/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Phân tích lỗi Firebase SMS OTP trong ca nghiệm thu AC1.2 trên Staging và bổ sung cơ chế xác thực Firebase ID Token khi container không nạp được tệp khóa dịch vụ. |
| **Kết quả AI đề xuất** | Đề xuất mã `FirebaseAuthService` phụ thuộc vào tệp cấu hình Firebase trong container, chưa xử lý trường hợp thiếu cấu hình và trả mã HTTP 400 không phân biệt nguyên nhân. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An bổ sung cấu hình mount tệp khóa chỉ đọc, cơ chế xác thực chữ ký RS256 qua JWKS và kiểm tra các claim liên quan. Khi thiếu cấu hình, API trả trạng thái 503 phù hợp. Bổ sung kiểm thử trong `FirebaseAuthServiceTests.cs` và kiểm tra lại ca nghiệm thu trên Staging. |
| **Minh chứng Git** | [Commit a458469](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) |

### Mục 007. Sửa cảnh báo NuGet NU1903 và bổ sung mã QR, mã số thuế trên hóa đơn walk-in (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 14/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) (lỗi do Nguyễn Khôi Nguyên và Trần Trọng Tân phát hiện qua kiểm thử) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Kiểm tra chức năng xuất hóa đơn PDF cho khách nhận phòng trực tiếp tại quầy, bổ sung mã QR và mã số thuế; xử lý cảnh báo NuGet NU1903. |
| **Kết quả AI đề xuất** | Đề xuất chỉ xuất mã QR khi `LookupToken` có giá trị, chưa xử lý đơn được tạo trực tiếp tại quầy. Gói phụ thuộc `Microsoft.Bcl.Cryptography` còn cảnh báo NU1903. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An bổ sung mã QR tra cứu theo mã đặt phòng khi thiếu `LookupToken`, lấy mã số thuế từ cấu hình mẫu in và xử lý hóa đơn cũ. Cập nhật bản vá thư viện, giữ quy tắc bảo mật đối với mã mở cửa và bổ sung `Week10BackendP0RegressionTests.cs`. |
| **Minh chứng Git** | [Commit 1c9364e](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) |

### Mục 008. Sửa bố cục SmartLock và các lỗi WCAG 2.1 AA (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 14/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) (dựa trên kết quả kiểm thử của Nguyễn Khôi Nguyên và Trần Trọng Tân) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Điều chỉnh sơ đồ phòng, thanh tiêu đề trên màn hình 375 px và các lỗi khả năng tiếp cận theo WCAG 2.1 AA. |
| **Kết quả AI đề xuất** | Đề xuất bố cục Tailwind chưa xử lý giới hạn chiều rộng thẻ phòng, nội dung `aria-label` chưa khớp nhãn hiển thị và màu trạng thái chưa đạt tỷ lệ tương phản yêu cầu. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Từ kết quả Playwright W9-03 và quét `axe-core`, Tuấn An điều chỉnh bố cục nút SmartLock và thanh tiêu đề, đồng bộ nhãn truy cập và tiêu đề trang. Tỷ lệ tương phản huy hiệu được nâng từ 3,76:1 lên 5,48:1; chữ phụ trên trang giá đạt 7,1:1. Bổ sung kiểm thử hồi quy. |
| **Minh chứng Git** | [Commit 4752e4b](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501), [PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54) |

### Mục 009. Xử lý xung đột khóa duy nhất khi đăng nhập Google (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 15/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Khắc phục lỗi HTTP 500 khi đăng nhập hoặc liên kết tài khoản Google; hỗ trợ trường đăng nhập hợp nhất (email, tên đăng nhập hoặc số điện thoại), `rememberMe` và đặt lại mật khẩu bằng SMS OTP. |
| **Kết quả AI đề xuất** | Đề xuất xử lý tài khoản dựa trên Google Provider/Subject nhưng chưa kiểm tra đầy đủ tài khoản hoặc tên đăng nhập đã tồn tại, dẫn đến lỗi ràng buộc duy nhất PostgreSQL 23505. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An điều chỉnh luồng đối sánh tài khoản và liên kết Google, xử lý tên đăng nhập trùng, chuẩn hóa số điện thoại bằng `PhoneNumberNormalizer` và bổ sung kiểm thử trong `AuthGoiAUpgradeTests.cs`. |
| **Minh chứng Git** | [Commit 7663f97](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09), [PR #55](https://github.com/GinNgo/hotel-saas-v2/pull/55) |

### Mục 010. Sửa tham số điều hướng và dữ liệu bản nháp giữ phòng (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 15/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Giữ nguyên thông tin hạng phòng, ngày nhận và trả phòng khi khách đăng nhập rồi quay lại trang giữ phòng; hỗ trợ đặt cho chính mình hoặc đặt hộ. |
| **Kết quả AI đề xuất** | Đề xuất chuyển trang bằng `router.navigate([returnUrl])`, khiến query string bị mã hóa không đúng. Dữ liệu bản nháp cũ trong `sessionStorage` có thể ghi đè thông tin tài khoản đã xác thực. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An chuyển sang `navigateByUrl(safeReturnUrl)` sau khi kiểm tra đường dẫn nội bộ, ưu tiên dữ liệu hồ sơ đã xác thực và chỉ cho nhập thông tin khác khi đặt hộ. Bổ sung kiểm thử trong `login.page.spec.ts` và `booking-hold.page.spec.ts`. |
| **Minh chứng Git** | [Commit 419e822](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b), [PR #58](https://github.com/GinNgo/hotel-saas-v2/pull/58) |

### Mục 011. Khắc phục lỗi lưu đệm favicon trên Nginx và Chromium (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 16/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Kiểm tra nguyên nhân favicon cũ vẫn hiển thị sau khi cập nhật giao diện LuxeStay trên Staging và điều chỉnh cấu hình Nginx, HTML. |
| **Kết quả AI đề xuất** | Đề xuất áp dụng bộ nhớ đệm một năm với `immutable` cho favicon có tên tệp cố định; khai báo SVG chưa có thuộc tính `sizes="any"`. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An tách cấu hình bộ nhớ đệm favicon và manifest, đặt thời hạn 5 phút kèm kiểm tra lại tài nguyên. Bổ sung `sizes="any"` cho favicon SVG và chuyển tệp ICO thành biểu tượng thay thế. Bổ sung kiểm thử trong `brand-logo.component.spec.ts`. |
| **Minh chứng Git** | [Commit a1e24cf](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb), [PR #62](https://github.com/GinNgo/hotel-saas-v2/pull/62) |

### Mục 012. Kiểm soát cấp mã PIN khóa phòng và loại bỏ PIN trên cổng B2C (Tuần 10)

| Nội dung | Chi tiết |
| - | - |
| **Thời gian** | 16/12/2026 |
| **Thành viên** | Ngô Võ Tuấn An (`24TX810001`) |
| **Công cụ và mô hình** | Google Antigravity (`Gemini 4 Neon`, `Gemini 4 Carbon`) |
| **Nội dung yêu cầu AI (tóm tắt)** | Kiểm tra vòng đời mã PIN khóa phòng. Không hiển thị mã mở cửa trên cổng khách B2C; chỉ cấp khi lễ tân xác nhận nhận phòng đối với phòng có thiết bị khóa phù hợp và thu hồi khi kết thúc hoặc hủy lưu trú. |
| **Kết quả AI đề xuất** | Đề xuất trả `SmartLockPin` trên trang tra cứu công khai khi đơn đã xác nhận, đồng thời cấp PIN trước khi kiểm tra thiết bị khóa và trạng thái nhận phòng. |
| **Kiểm tra, chỉnh sửa và kiểm chứng** | Tuấn An loại bỏ trường PIN khỏi luồng hiển thị B2C, điều chỉnh `ISmartLockLifecycleService` để chỉ cấp mã sau khi xác nhận `CheckedIn`, kiểm tra thiết bị khóa và thực hiện thu hồi theo vòng đời đặt phòng. Nhật ký chỉ lưu PIN đã che. Bổ sung kiểm thử hồi quy trong `SmartLockLifecycleRegressionTests.cs`, khắc phục chuỗi kiểm thử gây cảnh báo Gitleaks. Tại mốc kiểm thử ngày 16/12: Backend 1.135/1.135 và Frontend 1.195/1.195 ca đạt; API tra cứu công khai xác nhận `smartLockPin` là `null`. |
| **Minh chứng Git** | [Commit 365033e](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [Commit 5947e42](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19), [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68), [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69) |

## 3. Kiểm tra và quản lý kết quả sử dụng AI

- Thành viên phụ trách kiểm tra mã nguồn do AI đề xuất theo yêu cầu nghiệp vụ, kiến trúc hệ thống và quy ước trong [AGENTS.md](../../AGENTS.md), chú trọng phân quyền, cách ly dữ liệu, xử lý giao dịch và bảo mật thông tin.

- Kiểm tra các thay đổi thông qua build, kiểm thử Backend, Frontend, Playwright E2E và quét bảo mật phù hợp với phạm vi công việc.

- Lưu lịch sử commit, Pull Request và kết quả kiểm thử để đối chiếu phần công việc đã thực hiện; nhóm trưởng phụ trách tích hợp mã nguồn.

- Loại bỏ thông tin đăng nhập, dữ liệu khách hàng và thông tin nhạy cảm khỏi tài liệu khai báo và minh chứng; ghi nhận riêng kết quả kiểm thử kỹ thuật và thực nghiệm người dùng.

## 4. Tài liệu minh chứng

- [Báo cáo nhật ký sử dụng AI – Mục 32](../reports/2026-12-25/32-Nhat-ky-AI.md).

- [Phụ lục 32A – Đối chiếu prompt theo tuần và thành viên](../reports/2026-12-25/32A-Doi-chieu-prompt.md).

- [Báo cáo chất lượng mã nguồn](../reports/2026-12-25/34-Chat-luong-ma.md).

- [Báo cáo kế hoạch và kết quả kiểm thử](../reports/2026-12-25/35-Kiem-thu.md).

- [Báo cáo tích hợp và triển khai liên tục](../reports/2026-12-25/36-CI-CD.md).
