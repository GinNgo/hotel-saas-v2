**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 09

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn:** `develop` [283ec09](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [82fd642](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642).  
**Mốc thống kê đóng góp:** [94e6fc9](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9).  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md).

Trong Tuần 09, nhóm sử dụng AI để hỗ trợ phát triển các chức năng mới, phân tích lỗi, xây dựng bài kiểm thử và cập nhật tài liệu. Kết quả do AI tạo ra được từng thành viên đối chiếu với yêu cầu nghiệp vụ và kiến trúc hiện tại trước khi tích hợp vào hệ thống.

Các prompt dưới đây được tổng hợp từ những nhiệm vụ đã thực hiện, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI. Tên công cụ và model được ghi nhận theo khai báo của từng thành viên.

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách kiến trúc hệ thống, cơ sở dữ liệu nền tảng, đa ngôn ngữ, bảo mật, tích hợp Gemini và CI/CD.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Cải thiện chức năng tìm kiếm và đặt phòng công khai**

- Xác định nguyên nhân dữ liệu cơ sở lưu trú giả lập phục vụ kiểm thử k6 xuất hiện trong kết quả tìm kiếm của khách hàng.
- Loại bỏ dữ liệu thử nghiệm khỏi kết quả công khai mà không ảnh hưởng đến các cơ sở lưu trú hợp lệ.
- Hoàn thiện bộ lọc theo bán kính, bản đồ OpenStreetMap và đồng bộ trạng thái tìm kiếm.
- Xử lý lỗi tràn thanh tiêu đề trên thiết bị di động.
- Khắc phục sai lệch khi xác định tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ hóa đơn.

**Prompt 2 – Xây dựng cấu trúc cơ sở dữ liệu Tuần 09**

- Triển khai Bước 0 để chuẩn bị nền tảng cho các chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh.
- Xây dựng bốn thực thể `GuestProfile`, `CashierShift`, `SmartLockDevice` và `SmartLockAccessLog` cùng các enum và cấu hình EF Core tương ứng.
- Cập nhật `IApplicationDbContext`, `ApplicationDbContext` và cơ chế phân tách dữ liệu theo doanh nghiệp, chi nhánh.
- Tạo migration `AddGuestProfileCashierShiftAndSmartLock`.
- Bảo đảm cấu trúc mới tương thích với hệ thống hiện tại và không ảnh hưởng đến phần nghiệp vụ được phân công cho các thành viên khác.

**Prompt 3 – Phát triển khung đa ngôn ngữ Việt/Anh**

- Xây dựng `I18nService` bằng Angular Signals, kết hợp `TranslatePipe` để hiển thị nội dung theo ngôn ngữ đã chọn.
- Phân chia từ điển thành ba nhóm `core`, `operations` và `catalog-reports`.
- Tích hợp `LanguageSwitcherComponent` vào `AdminLayout`, `GuestLayout` và `AuthLayout`.
- Chuyển các nhãn thuộc phân hệ xác thực và quản trị sang sử dụng từ điển dịch.
- Viết bài kiểm thử đối chiếu khóa dịch và tham số giữa hai ngôn ngữ.
- Điều chỉnh biến màu CSS để các thành phần dùng chung hiển thị phù hợp trong chế độ sáng và tối.

**Prompt 4 – Cập nhật CI/CD, tài liệu thiết kế và bảo mật**

- Xây dựng workflow `.github/workflows/playwright-e2e.yml` phục vụ kiểm thử tự động trên GitHub Actions.
- Đồng bộ tài liệu `01-erd.md`, `06-api-design.md` và `08-deployment-diagram.md` với cấu trúc hệ thống mới.
- Phân tích lỗ hổng `GHSA-v36f-rjg3-3v46` liên quan đến thư viện `websocket-driver`.
- Đề xuất phương án cập nhật thư viện phù hợp với Firebase và các thành phần phụ thuộc.
- Thực hiện build và kiểm thử hồi quy sau khi thay đổi.

**Prompt 5 – Khắc phục lỗi tích hợp Gemini trên Staging**

- Phân tích lỗi HTTP 404 khi sử dụng model `gemini-2.5-flash` với API Key thực tế.
- Xác định nguyên nhân lỗi HTTP 400 liên quan đến `thinkingConfig` khi chuyển sang `gemini-3.5-flash-lite`.
- Điều chỉnh `GeminiAiClient.cs`, `GeminiOptions.cs`, cấu hình ứng dụng và các thành phần triển khai trên VPS.
- Xử lý tham số `thinkingConfig` phù hợp với từng dòng model đang sử dụng.
- Viết bài kiểm thử tương thích với cấu hình trước đó.
- Kiểm chứng ba API Smart Search, Concierge và Chat, phân biệt phản hồi từ Gemini thực tế với cơ chế dự phòng.

**Prompt 6 – Tích hợp mã nguồn và tổng hợp báo cáo**

- Đối chiếu các thay đổi trên nhánh cá nhân của Nguyên và Tân trước khi hợp nhất vào `develop`.
- Sử dụng `--no-ff` để giữ nguyên lịch sử commit gốc.
- Ghi nhận `Co-authored-by` đối với những nội dung được thực hiện thông qua sự phối hợp giữa các thành viên.
- Kết nối các chức năng còn thiếu sau khi Bước 0 hoàn thành.
- Tổng hợp kết quả CI/CD, lịch sử commit và những nội dung cần tiếp tục thực hiện trong Tuần 10.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn lọc dữ liệu kiểm thử k6, bộ lọc tìm kiếm theo bán kính, bản đồ OpenStreetMap và các thay đổi giao diện đặt phòng trên thiết bị di động.
- Bốn thực thể mới, các enum, cấu hình EF Core và migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- Khung đa ngôn ngữ tại `frontend/src/app/core/i18n`, gồm dịch vụ quản lý ngôn ngữ, pipe dịch, bộ từ điển và thành phần chuyển đổi ngôn ngữ. Nội dung dịch được áp dụng trên 20 file thuộc các khung giao diện, xác thực và quản trị.
- Workflow Playwright, tài liệu thiết kế hệ thống và phương án xử lý lỗ hổng bảo mật của thư viện `websocket-driver`.
- Các thay đổi trong `GeminiAiClient.cs`, `GeminiOptions.cs`, cấu hình Docker Compose và script triển khai để sử dụng `gemini-3.5-flash-lite`.
- Mã nguồn phục vụ tích hợp các chức năng của Nguyên và Tân sau Bước 0, cùng nội dung tổng hợp báo cáo Tuần 09.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Cấu trúc nền tảng và tích hợp mã nguồn**

- Đối chiếu các thực thể, cấu hình EF Core và migration với kiến trúc hiện tại.
- Xem xét cơ chế phân tách dữ liệu theo doanh nghiệp, chi nhánh trước khi tích hợp Bước 0.
- Phân chia các file phụ trách giữa các thành viên nhằm hạn chế xung đột khi phát triển song song.
- Hợp nhất các nhánh cá nhân bằng `--no-ff` và ghi nhận thông tin đồng tác giả.

Đối với nhánh giao diện thử nghiệm `feat/luxestay-ui-darkmode-and-bridge` tại commit `593e83b`, em xem xét cấu hình và nguy cơ chứa thông tin nhạy cảm. Nhánh này được giữ riêng để tiếp tục đánh giá trong Tuần 10.

**Khắc phục lỗ hổng bảo mật thư viện**

Em lựa chọn sử dụng `npm audit fix` thay vì tùy chọn `--force` để hạn chế ảnh hưởng đến Firebase và các thư viện phụ thuộc.

Sau khi cập nhật, lệnh `npm audit --audit-level=critical` ghi nhận mã thoát `0` và không còn lỗ hổng mức Critical. Những lỗ hổng mức High còn lại được đưa vào kế hoạch xử lý của Tuần 10.

Kết quả trên chỉ phản ánh phạm vi đánh giá của npm audit, không đồng nghĩa với toàn bộ hệ thống đã không còn lỗ hổng bảo mật.

**Xử lý lỗi tích hợp Gemini**

Trong quá trình sử dụng API Key thực tế, model `gemini-2.5-flash` trả về HTTP 404. Khi chuyển sang `gemini-3.5-flash-lite`, yêu cầu tiếp tục gặp lỗi HTTP 400 do tham số `thinkingConfig`.

Sau khi đối chiếu phương án do AI đề xuất, em thực hiện các điều chỉnh sau:

- Chuyển model mặc định sang `gemini-3.5-flash-lite`.
- Chỉ gửi `thinkingConfig` đối với những model thuộc dòng `gemini-2.5-*`.
- Đồng bộ cấu hình ứng dụng, Docker Compose và script triển khai trên VPS.
- Bổ sung bài kiểm thử tương thích với cấu hình model trước đó.
- Lưu `GEMINI_API_KEY` trong GitHub Secrets và triển khai thông qua PR #48.

Theo kết quả kiểm tra của nhóm ngày 09/12/2026, ba API trên Staging ghi nhận:

| Endpoint | HTTP Status | Model sử dụng | isFallback |
| :--- | :---: | :--- | :---: |
| `/api/ai/smart-search` | 200 | `gemini-3.5-flash-lite` | false |
| `/api/ai/concierge` | 200 | `gemini-3.5-flash-lite` | false |
| `/api/ai/chat` | 200 | `gemini-3.5-flash-lite` | false |

**Kết quả sau khi tích hợp**

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend Build | Thành công, 0 lỗi, 0 cảnh báo |
| Application.Tests | 896/896 PASS |
| Domain.Tests | 1/1 PASS |
| WebApi.Tests | 177/177 PASS |
| Backend Tests | 1.074/1.074 PASS |
| Frontend Vitest | 955/955 PASS trên 81 file |
| npm audit | Không còn lỗ hổng mức Critical |
| CD triển khai VPS | 3/3 job thành công |

Kết quả CI được ghi nhận tại `develop @ 283ec09`, trong khi phiên bản triển khai trên VPS tương ứng với `main @ 82fd642`.

Nhóm cũng đã giải trình ba commit ngày 04–05/11/2026 sử dụng thông tin tác giả `AI Engineer` trong thân báo cáo chung Tuần 09. Lịch sử Git được giữ nguyên để giảng viên thuận tiện đối chiếu.

Trong Tuần 10, em tiếp tục chuẩn bị tài khoản, dữ liệu và cấu hình Staging phục vụ nghiệm thu các nghiệp vụ tài chính và Playwright có xác thực.

**Minh chứng:**

- [Commit 4e4f18d](https://github.com/GinNgo/hotel-saas-v2/commit/4e4f18d).
- [Commit 114ba4b](https://github.com/GinNgo/hotel-saas-v2/commit/114ba4b).
- [Commit 10de337 – Cấu trúc cơ sở dữ liệu Bước 0](https://github.com/GinNgo/hotel-saas-v2/commit/10de337).
- [Commit 796977c](https://github.com/GinNgo/hotel-saas-v2/commit/796977c).
- [Commit 09fb24f](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f).
- [Commit f3544ee](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee).
- [Commit b85500f](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f).
- [Commit 18a17ab](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab).
- [Commit 8f46375 – Phối hợp với Nguyên](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375).
- [Commit 1ab6aae – Phối hợp với Tân](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [Commit 283ec09 – Cấu hình Gemini](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09).
- [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48).
- [CI Run 48111816495](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111816495).
- [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).
- [BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

---

## 2. Nguyễn Khôi Nguyên (24TX810011)

**Vai trò:** Phụ trách kiểm thử hiệu năng bằng k6, biểu đồ doanh thu, AI Dynamic Pricing, đa ngôn ngữ cho phân hệ danh mục và báo cáo, cải thiện khả năng tiếp cận giao diện.

### Ô 1. Công cụ AI

Kiro.

### Ô 2. Phiên bản/model

Claude Opus 5.5.

### Ô 3. Prompt đã dùng

**Prompt 1 – Kiểm thử tải tìm kiếm phòng trên Staging**

- Sử dụng kịch bản `public-search.k6.js` đã chuẩn bị trong Tuần 08 và điều chỉnh cấu hình phù hợp với Staging.
- Thực hiện kiểm thử ở hai mức load 50 VUs và stress 100 VUs.
- Thu thập thời gian phản hồi p95, p99, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ.
- Xuất kết quả theo từng mức kiểm thử và xác định những ngưỡng hiệu năng chưa đạt.

**Prompt 2 – Xây dựng biểu đồ doanh thu**

- Phát triển `RevenueChartsComponent` bằng Chart.js và tích hợp vào Dashboard, Reports.
- Sử dụng dữ liệu doanh thu hiện có, không thay đổi nghiệp vụ tính toán ngoài phần được phân công.
- Xử lý trường hợp dữ liệu rỗng hoặc không tồn tại.
- Cung cấp bảng dữ liệu thay thế cho người dùng sử dụng trình đọc màn hình.
- Tuân thủ TypeScript Strict và viết bài kiểm thử cho thành phần biểu đồ.

**Prompt 3 – Phát triển giao diện AI Dynamic Pricing**

- Hiển thị mức giá phòng do AI đề xuất trên trang Rates.
- Xây dựng chức năng áp dụng giá theo quy trình nghiệp vụ hiện tại.
- Cải thiện thuộc tính ARIA, thứ tự focus và khả năng thao tác bằng bàn phím.
- Xử lý các trạng thái hiển thị khi người dùng xem và áp dụng mức giá đề xuất.

**Prompt 4 – Xử lý lỗi biểu đồ và đánh giá điều kiện nghiệm thu**

- Phân tích lỗi TypeScript khi giá trị trục Y trong tooltip của Chart.js có kiểu `number | null`.
- Đề xuất cách hiển thị phù hợp khi dữ liệu không tồn tại.
- Thực hiện lại build và những bài kiểm thử liên quan.
- Đọc dữ liệu đặt phòng, thanh toán và hóa đơn trên Staging ở chế độ chỉ đọc.
- Xác định điều kiện cần thiết để nghiệm thu PDF có mã QR, SMTP và đối soát VietQR.

**Prompt 5 – Tích hợp đa ngôn ngữ sau Bước 0**

- Xây dựng hai bộ từ điển `catalog-reports.vi.ts` và `catalog-reports.en.ts`.
- Áp dụng bản dịch cho Reports, Dashboard, Rates, Room Types và Promotions.
- Thêm hộp thoại xác nhận trước khi áp dụng giá do AI đề xuất, kèm cảnh báo khi mức thay đổi từ 20% trở lên.
- Hỗ trợ phím `Escape` và quản lý vùng focus trong hộp thoại.
- Điều chỉnh cách đọc header `x-total-count` để không phân biệt chữ hoa và chữ thường.
- Thực hiện các bài kiểm thử tương ứng với những thay đổi đã tích hợp.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn và cấu hình phục vụ kiểm thử tải Public Search trên Staging, cùng các script PowerShell và Bash hỗ trợ thực hiện kiểm thử.
- Các chỉ số theo dõi thời gian phản hồi, số lượng yêu cầu HTTP và phản hồi HTTP 429.
- Thành phần `RevenueChartsComponent`, bảng dữ liệu thay thế và các bài kiểm thử liên quan đến biểu đồ doanh thu.
- Giao diện hiển thị giá phòng do AI đề xuất, chức năng áp dụng giá và những thay đổi cải thiện khả năng tiếp cận trên trang Rates.
- Phương án xử lý giá trị `number | null` trong tooltip của Chart.js.
- Hai bộ từ điển `catalog-reports.{vi,en}.ts`, hộp thoại xác nhận giá và cơ chế cảnh báo biến động giá trong phần công việc phối hợp với An.
- Nội dung hỗ trợ tổng hợp kết quả k6, báo cáo cá nhân và những giới hạn nghiệm thu trong Tuần 09.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Khắc phục lỗi biểu đồ doanh thu**

Trong quá trình build, em phát hiện giá trị trục Y trong tooltip của Chart.js có thể nhận kiểu `number | null`.

Thay vì chuyển giá trị thiếu thành số liệu doanh thu, em lựa chọn hiển thị dấu gạch ngang khi dữ liệu không tồn tại. Sau khi điều chỉnh, các thành phần liên quan được build và kiểm thử lại trên nhánh cá nhân.

Em đồng thời xem xét các thuộc tính ARIA và khả năng điều hướng bằng bàn phím tại những giao diện đã thay đổi.

**Kết quả kiểm thử tải k6**

Ngày 05/12/2026, em thực hiện kiểm thử Public Search trực tiếp trên Staging và thu được kết quả:

| Hạng mục | Load | Stress |
| :--- | :---: | :---: |
| Số người dùng ảo tối đa | 50 VUs | 100 VUs |
| Số lượt lặp | 4.580 | 7.871 |
| Tổng số yêu cầu HTTP | 9.161 | 15.743 |
| API danh mục tỉnh – p95 | 79,86 ms | 108,91 ms |
| API danh mục tỉnh – p99 | Đạt ngưỡng | 488,31 ms |
| Kết quả threshold | Đạt | Chưa đạt |

Ở mức load, trong 4.580 yêu cầu tìm kiếm có 720 yêu cầu trả HTTP 200 và 3.860 yêu cầu trả HTTP 429 do giới hạn tần suất 120 yêu cầu/phút trên mỗi địa chỉ IP.

Thời gian phản hồi p95 của các yêu cầu tìm kiếm thành công đạt 114,79 ms.

Ở mức stress, API danh mục tỉnh ghi nhận p99 là 488,31 ms, vượt ngưỡng 400 ms. Kịch bản kết thúc với mã thoát `99`.

Các phản hồi HTTP 429 được thống kê riêng theo cấu hình k6. Vì vậy, chỉ số 0% lỗi HTTP không có nghĩa là toàn bộ yêu cầu đều được phục vụ thành công.

Hai lần chạy chưa bật AI Smart Search và được thực hiện trong điều kiện hệ thống có giới hạn tần suất theo IP.

**Phối hợp tích hợp đa ngôn ngữ và AI Dynamic Pricing**

Sau khi khung đa ngôn ngữ được đưa vào `develop`, em phối hợp với An thực hiện các nội dung sau:

- Đối chiếu khóa dịch giữa hai bộ từ điển Việt/Anh.
- Xem xét nội dung hiển thị trên năm màn hình thuộc phân hệ danh mục và báo cáo.
- Đánh giá hộp thoại xác nhận giá, cảnh báo biến động giá và thao tác bàn phím.
- Xử lý cách đọc header `x-total-count` và xác nhận cú pháp JavaScript bằng `node --check`.

Kết quả trong đợt kiểm thử này ghi nhận 67/67 bài Vitest thành công.

Phần công việc được ghi nhận tại commit `8f46375`, có thông tin `Co-authored-by: Nguyễn Khôi Nguyên`, sau đó tích hợp vào `develop` tại `a7e8892`.

**Giới hạn nghiệm thu nghiệp vụ tài chính**

Khi đọc dữ liệu Staging ngày 05/12/2026, em ghi nhận hệ thống có 15 đơn đặt phòng, 6 giao dịch thanh toán và chưa có bản ghi hóa đơn.

Do thiếu hóa đơn mẫu và tài khoản phù hợp, các nghiệp vụ xuất PDF có mã QR, gửi email thực tế qua SMTP và đối soát giao dịch VietQR 2.000 đồng qua SePay chưa được nghiệm thu đầy đủ.

Trong Tuần 10, em tiếp tục tối ưu API danh mục tỉnh, chạy lại k6 ở mức load và stress, thực hiện kiểm thử SignalR, AI Smart Search, đánh giá WCAG 2.1 AA và nghiệm thu các nghiệp vụ tài chính.

AI hỗ trợ xây dựng mã nguồn, phân tích lỗi và tổng hợp số liệu. Em chịu trách nhiệm đánh giá kết quả thực tế và ghi nhận những ngưỡng kiểm thử chưa đạt.

**Minh chứng:**

- [Commit e4c4d37 – Kiểm thử tải Public Search](https://github.com/GinNgo/hotel-saas-v2/commit/e4c4d37).
- [Commit 4f59ac5 – Biểu đồ doanh thu](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5).
- [Commit eaaf722 – AI Dynamic Pricing](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722).
- [Commit 6c9f1f8 – Cải thiện khả năng tiếp cận](https://github.com/GinNgo/hotel-saas-v2/commit/6c9f1f8).
- [Commit 8c89a1d – Khắc phục lỗi biểu đồ và cập nhật báo cáo](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d).
- [Commit 79ce34e – Tích hợp nhánh cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e).
- [Commit 8f46375 – Phối hợp sau Bước 0](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375).
- [Commit a7e8892 – Tích hợp giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892).
- [Báo cáo k6 Load ngày 05/12/2026](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md).
- [Báo cáo k6 Stress ngày 05/12/2026](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).
- [BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md).

---

## 3. Trần Trọng Tân (24TX810025)

**Vai trò:** Phụ trách các nghiệp vụ vận hành PMS, quản lý ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đa ngôn ngữ và kiểm thử Playwright E2E.

### Ô 1. Công cụ AI

- Google Antigravity: hỗ trợ phát triển mã nguồn, xử lý lỗi và xây dựng bài kiểm thử.
- ChatGPT: hỗ trợ chuẩn bị prompt, phân tích kết quả và chỉnh sửa tài liệu báo cáo.

### Ô 2. Phiên bản/model

- Google Antigravity: Gemini 4 Neon.
- ChatGPT: không ghi nhận đầy đủ phiên bản model theo từng phiên sử dụng.

### Ô 3. Prompt đã dùng

**Prompt 1 – Xác định công việc có thể thực hiện trước Bước 0**

- Đối chiếu kế hoạch Tuần 09 với trạng thái mã nguồn trên nhánh `develop`.
- Xác định những chức năng phụ thuộc vào thực thể, migration và khung đa ngôn ngữ do nhóm trưởng phụ trách.
- Triển khai trước các thành phần nghiệp vụ, giao diện và bài kiểm thử có thể hoạt động độc lập.
- Không thay đổi Domain Entity, DbContext hoặc tạo migration ngoài nội dung được phân công.
- Chuẩn bị phương án kết nối với API và cơ sở dữ liệu sau khi Bước 0 được tích hợp.

**Prompt 2 – Xây dựng chức năng quản lý ca thu ngân**

- Phân tích quy trình mở ca, đóng ca và đối soát tiền cuối ca dựa trên dữ liệu thanh toán hiện tại.
- Xây dựng `CashierShiftReconciliationCalculator` và `CashierShiftValidationRules`.
- Xử lý tiền đầu ca, doanh thu tiền mặt, chuyển khoản, hoàn tiền và số tiền chênh lệch.
- Xem xét các trường hợp giao dịch trùng lặp hoặc dữ liệu đầu vào không hợp lệ.
- Phát triển `CashierShiftPanelComponent` và các bài kiểm thử xUnit, Vitest tương ứng.
- Giữ phần xử lý độc lập trong thời gian chờ cấu trúc cơ sở dữ liệu mới.

**Prompt 3 – Phát triển chức năng quản lý hồ sơ khách hàng**

- Xây dựng `GuestProfileValidationRules` dựa trên dữ liệu khách hàng và thông tin đặt phòng hiện có.
- Hỗ trợ trường hợp khách hàng không có số điện thoại.
- Che thông tin căn cước công dân và hộ chiếu đối với người dùng không có quyền xem đầy đủ.
- Phát triển `GuestProfileFormComponent` để nhập, cập nhật hồ sơ, trạng thái VIP và danh sách đen.
- Viết bài kiểm thử cho dữ liệu đầu vào và cơ chế bảo vệ thông tin cá nhân.

**Prompt 4 – Phát triển chức năng quản lý khóa phòng thông minh**

- Xây dựng `SmartLockPinMasker` để che mã PIN và `SmartLockDeviceValidationRules` để xác thực thông tin thiết bị.
- Phát triển `SmartLockDrawerComponent` phục vụ quản lý thiết bị và các thao tác liên quan đến mã PIN.
- Xác định những vị trí có thể làm lộ mã PIN nguyên bản trên giao diện hoặc dữ liệu trả về.
- Viết bài kiểm thử cho cơ chế che mã PIN, thông tin thiết bị và trạng thái giao diện.
- Giới hạn chức năng ở mức mô phỏng khi chưa có thiết bị khóa vật lý.

**Prompt 5 – Đa ngôn ngữ và kiểm thử giao diện điện thoại**

- Thống kê các chuỗi văn bản thuộc phân hệ vận hành và chuẩn bị hai bộ từ điển Việt/Anh.
- Bảo đảm các khóa dịch tương ứng giữa hai ngôn ngữ.
- Lưu bản nháp riêng nếu khung `core/i18n` chưa được tích hợp.
- Đánh giá giao diện Housekeeping, Rooms, Payments, Guests, Reservations và Booking tại kích thước `375×812`.
- Phát hiện hiện tượng tràn ngang, nội dung hiển thị chưa phù hợp và lưu ảnh minh chứng.

**Prompt 6 – Kiểm thử Playwright E2E Tuần 09**

- Xây dựng `frontend/e2e/week9-operations.spec.ts` theo năm kịch bản được phân công.
- Ưu tiên thực hiện `W9-04` về hóa đơn A4 và `W9-05` về Responsive Mobile trong thời gian chờ Bước 0.
- Chuẩn bị các kịch bản quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh để triển khai sau khi có API.
- Chạy lại các kịch bản Playwright Tuần 08 và phân tích nguyên nhân nếu xuất hiện lỗi.
- Phân biệt API gửi email trả HTTP 200, trạng thái tạo file PDF và kết quả gửi SMTP thực tế.
- Không bỏ qua bài kiểm thử hoặc thay đổi quy tắc nghiệp vụ chỉ nhằm đạt kết quả PASS.

**Prompt 7 – Tích hợp các chức năng sau Bước 0**

- Kết nối những thành phần đã chuẩn bị với thực thể và cơ sở dữ liệu mới.
- Hoàn thiện CQRS, `CashierShiftsController`, `GuestsController` và `SmartLocksController`.
- Áp dụng phân quyền và giới hạn truy cập dữ liệu theo doanh nghiệp, chi nhánh.
- Ghi nhật ký cấp lại và thu hồi mã PIN vào `SmartLockAccessLogs`.
- Tích hợp dịch vụ Backend và Frontend tại `/payments`, `/guests` và `/rooms`.
- Hoàn thiện hai bộ từ điển Operations i18n và các kịch bản `W9-01`, `W9-02`, `W9-03`.
- Phân biệt kết quả trên nhánh cá nhân với những nội dung thực hiện cùng nhóm trưởng.

**Prompt 8 – Đối chiếu kết quả và cập nhật báo cáo**

- So sánh nội dung đã thực hiện với kế hoạch phân công, lịch sử Git và kết quả kiểm thử.
- Phân biệt chức năng đã triển khai với những nội dung còn phụ thuộc vào môi trường nghiệm thu.
- Đối chiếu số liệu Backend, Frontend, Playwright và liên kết minh chứng.
- Chuẩn hóa văn phong, bố cục và nội dung khai báo AI trong các báo cáo Tuần 07–09.
- Ghi nhận những hạn chế còn tồn tại và công việc chuyển tiếp sang Tuần 10.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn `CashierShiftReconciliationCalculator`, `CashierShiftValidationRules` và `CashierShiftPanelComponent` phục vụ tính toán đối soát tiền cuối ca, xác thực dữ liệu và hiển thị giao diện quản lý ca thu ngân.
- `GuestProfileValidationRules` và `GuestProfileFormComponent`, hỗ trợ quản lý thông tin khách hàng, trường hợp không có số điện thoại, trạng thái VIP, danh sách đen và bảo vệ thông tin định danh.
- `SmartLockPinMasker`, `SmartLockDeviceValidationRules` và `SmartLockDrawerComponent`, phục vụ quản lý thiết bị và che mã PIN trong chức năng khóa thông minh mô phỏng.
- Các bài kiểm thử đơn vị của ba nhóm chức năng, gồm 64 bài xUnit cho Backend và 12 bài Vitest cho Frontend.
- Nội dung thống kê 1.143 chuỗi văn bản trên 26 file giao diện, bản nháp 353 cặp khóa dịch Việt/Anh và các kịch bản đánh giá Responsive Mobile.
- Hai kịch bản Playwright `W9-04` và `W9-05`, phục vụ kiểm thử hóa đơn A4 và giao diện điện thoại.
- Mã nguồn hỗ trợ tích hợp CQRS, Controller, dịch vụ, từ điển Operations i18n và ba kịch bản Playwright còn thiếu trong phần công việc phối hợp với An.
- Nội dung hỗ trợ chuẩn bị prompt, phân tích kết quả thực hiện và chỉnh sửa tài liệu báo cáo.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Điều chỉnh phương án triển khai**

Ngày 07/12/2026, khi bắt đầu thực hiện công việc, em nhận thấy Bước 0 chưa được tích hợp vào `develop`.

Thay vì chờ toàn bộ cơ sở dữ liệu mới hoặc tự triển khai thay phần công việc của nhóm trưởng, em chia quá trình thực hiện thành hai giai đoạn:

- Giai đoạn 1: xây dựng các thành phần nghiệp vụ, giao diện và bài kiểm thử độc lập.
- Giai đoạn 2: phối hợp với An để kết nối API, cơ sở dữ liệu và các chức năng còn thiếu.

Cách thực hiện này giúp ghi nhận tiến độ cá nhân mà không làm ảnh hưởng đến những file nền tảng do An phụ trách.

**Đối chiếu quy tắc nghiệp vụ và bảo vệ dữ liệu**

Đối với các thành phần do AI hỗ trợ xây dựng, em tập trung vào những nội dung sau:

| Chức năng | Nội dung được xem xét |
| :--- | :--- |
| CashierShift | Cách tính tiền đầu ca, doanh thu, hoàn tiền, giao dịch trùng lặp và chênh lệch cuối ca. |
| GuestProfile | Khách không có số điện thoại, trạng thái VIP, danh sách đen và cơ chế che CCCD/hộ chiếu. |
| SmartLock | Dữ liệu thiết bị, cơ chế che mã PIN và giới hạn của chức năng mô phỏng. |
| Giao diện Angular | OnPush, TypeScript Strict và trạng thái hiển thị của các thành phần mới. |

Những thành phần trên được giữ độc lập trong giai đoạn chuẩn bị. Kết quả kiểm thử đơn vị chưa được sử dụng để khẳng định toàn bộ quy trình nghiệp vụ đã nghiệm thu trên Staging.

**Đa ngôn ngữ và Responsive Mobile**

Em đối chiếu 353 cặp khóa dịch Việt/Anh được chuẩn bị từ 1.143 chuỗi văn bản trên 26 file giao diện.

Do khung `core/i18n` chưa có tại thời điểm triển khai, bản nháp từ điển được lưu riêng để tránh xung đột với công việc của An. Hai bộ từ điển Operations chính thức được tích hợp trong giai đoạn 2.

Kết quả đánh giá giao diện tại kích thước điện thoại `375×812` ghi nhận cả sáu màn hình đều không bị tràn ngang.

**Phân tích lỗi Playwright Flow 06**

Kịch bản Flow 06 tại `frontend/e2e/core-flows.spec.ts:177` sử dụng giờ nhận phòng cố định `14:00`.

Khi chạy kiểm thử lúc 18:51 ngày 07/12/2026, Backend từ chối yêu cầu nhận phòng do vượt quá khoảng thời gian cho phép của quy tắc nghiệp vụ.

Qua đối chiếu, nguyên nhân liên quan đến dữ liệu thời gian trong kịch bản kiểm thử. File này chưa được điều chỉnh vì nằm ngoài nội dung triển khai giai đoạn 1.

Em giữ nguyên kết quả 13/14 PASS, không bỏ qua kịch bản chưa đạt hoặc thay đổi quy tắc nghiệp vụ của Backend. Việc xử lý Flow 06 được chuyển sang Tuần 10.

**Kiểm chứng hóa đơn A4 và giới hạn gửi email**

Đối với `W9-04`, em phân biệt các mức kiểm chứng như sau:

| Nội dung | Kết quả |
| :--- | :--- |
| Hiển thị hộp thoại xem trước hóa đơn A4 | PASS |
| API gửi email trả HTTP 200 | PASS |
| Phản hồi `hasPdfAttachment: true` | PASS |
| Dịch vụ SMTP tiếp nhận email | Chưa kiểm chứng |
| Hộp thư nhận được email và file PDF | Chưa kiểm chứng |

Môi trường Local chưa có cấu hình SMTP phù hợp nên phản hồi ghi nhận `sent: false`.

Kết quả trên xác nhận chức năng xem trước hóa đơn, gọi API và trạng thái tạo file PDF trong phạm vi bài kiểm thử, chưa chứng minh việc gửi và nhận email thực tế đã thành công.

**Kết quả kiểm thử trên nhánh cá nhân**

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend Build | Thành công, 0 lỗi, 0 cảnh báo |
| Domain.Tests | 1/1 PASS |
| Application.Tests | 887/887 PASS |
| WebApi.Tests | 177/177 PASS |
| Backend Regression Tests | 1.065/1.065 PASS |
| Backend Unit Tests mới | 64/64 PASS |
| Frontend Unit Tests mới | 12/12 PASS |
| Tổng Unit Tests mới | 76/76 PASS |
| Frontend Build | Thành công |
| Frontend Vitest | 922/922 PASS trên 78 file |
| Ma trận RBAC | 114/114 PASS |
| Kiểm thử truy cập chéo chi nhánh | 7/7 PASS |
| Playwright W9-04 và W9-05 | 2/2 PASS |
| Playwright tổng hợp Tuần 08 và Tuần 09 | 13/14 PASS |
| Responsive Mobile | 6/6 màn hình không tràn ngang |

Các số liệu trên được ghi nhận trên nhánh cá nhân `feature/tan-week9-shift-guestprofile-smartlock` ngày 07/12/2026. Những bài kiểm thử theo nhóm chức năng có thể nằm trong tổng số kiểm thử hồi quy nên không được cộng thêm vào tổng Backend hoặc Frontend.

Mã nguồn giai đoạn 1 được commit bằng tài khoản `trantrongtan096` tại `0791dbb`, gồm 17 file thay đổi.

Ngày 08/12/2026, nhóm trưởng tích hợp phần công việc này vào `develop` tại commit `352ec1f`, giữ nguyên lịch sử commit gốc và ghi nhận thông tin đồng tác giả.

**Phối hợp thực hiện giai đoạn 2**

Sau khi Bước 0 hoàn thành, em phối hợp với An kết nối ba nhóm chức năng với API và cơ sở dữ liệu, áp dụng phân quyền, tích hợp giao diện và hoàn thiện bộ từ điển Operations.

Phần quản lý khóa thông minh được kết nối với `SmartLockAccessLogs` để ghi nhận các thao tác cấp lại hoặc thu hồi mã PIN. Ba kịch bản Playwright `W9-01`, `W9-02` và `W9-03` cũng được đưa vào mã nguồn chung.

Kết quả kiểm thử trong đợt phối hợp được ghi nhận như sau:

| Hạng mục | Kết quả |
| :--- | :--- |
| Application.Tests | 206/206 PASS |
| WebApi.Tests | 8/8 PASS |
| Frontend Vitest | 102/102 PASS trên 8 file |

Những thay đổi này được ghi nhận tại commit `1ab6aae`, do An thực hiện commit và có thông tin `Co-authored-by: Trần Trọng Tân`, sau đó hợp nhất vào `develop` tại `7feaa16`.

Đây là kết quả công việc phối hợp, không phải toàn bộ đóng góp độc lập của cá nhân. Việc có đủ mã nguồn của năm kịch bản Playwright Tuần 09 cũng chưa đồng nghĩa với toàn bộ 17 kịch bản của hai tuần đã chạy thành công.

**Cập nhật tài liệu và minh chứng**

Ngoài triển khai mã nguồn, em sử dụng AI hỗ trợ chỉnh sửa văn phong, bố cục, đối chiếu số liệu và liên kết trong các báo cáo Tuần 07–08.

Tại mốc thống kê `94e6fc9`, phần đóng góp cá nhân gồm 23 commit cập nhật tài liệu và một commit triển khai mã nguồn Tuần 09. Những commit có sự phối hợp được ghi nhận riêng qua thông tin đồng tác giả.

Sau mốc chốt thống kê, chín ảnh minh chứng được đưa lên GitHub tại commit `e864bd0`. Báo cáo cá nhân tiếp tục được cập nhật tại `c57a07d` để hiển thị trực tiếp các ảnh.

Các minh chứng này phản ánh kết quả trên Local trong giai đoạn 1, gồm giao diện hóa đơn A4, sáu màn hình Responsive Mobile và hai ảnh kết quả Playwright.

Trong Tuần 10, em tiếp tục xử lý Flow 06, điều chỉnh W9-04, chạy lại toàn bộ 17 kịch bản Playwright và nghiệm thu các nghiệp vụ vận hành trên Staging sau khi có đủ tài khoản, dữ liệu và cấu hình phù hợp.

AI hỗ trợ phát triển mã nguồn, phân tích lỗi và chuẩn bị tài liệu. Em chịu trách nhiệm xác định nội dung thực hiện, lựa chọn phương án triển khai, đối chiếu kết quả và ghi nhận những giới hạn chưa được nghiệm thu.

**Minh chứng:**

- [Commit 0791dbb – Công việc cá nhân giai đoạn 1](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb).
- [Commit 352ec1f – Tích hợp giai đoạn 1](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f).
- [Commit 1ab6aae – Phối hợp thực hiện giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [Commit 7feaa16 – Tích hợp giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).
- [Commit e864bd0 – Bổ sung chín ảnh minh chứng](https://github.com/GinNgo/hotel-saas-v2/commit/e864bd0).
- [Commit c57a07d – Cập nhật báo cáo cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/c57a07d).
- [BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).
- [Thư mục ảnh minh chứng Tuần 09](week9-tan/).
- [Minh chứng xem trước hóa đơn A4](week9-tan/EARLY-INV-01-a4-print-preview.png).
- [Kết quả Playwright W9-04 và W9-05](week9-tan/EARLY-TEST-01-responsive-results.png).
- [Kết quả Playwright tổng hợp 13/14 PASS](week9-tan/EARLY-TEST-02-playwright-full-14-regression.png).

---

## 4. Tổng hợp minh chứng GitHub Tuần 09

| PR hoặc Commit | Thành viên thực hiện | Nội dung chính | Minh chứng |
| :--- | :--- | :--- | :--- |
| `10de337` | Ngô Võ Tuấn An | Cấu trúc cơ sở dữ liệu Bước 0. | [10de337](https://github.com/GinNgo/hotel-saas-v2/commit/10de337) |
| `796977c`, `09fb24f`, `f3544ee` | Ngô Võ Tuấn An | Khung đa ngôn ngữ Việt/Anh. | [796977c](https://github.com/GinNgo/hotel-saas-v2/commit/796977c), [09fb24f](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f), [f3544ee](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee) |
| `b85500f`, `18a17ab` | Ngô Võ Tuấn An | CI, tài liệu thiết kế và bảo mật thư viện. | [b85500f](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f), [18a17ab](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab) |
| `e4c4d37` | Nguyễn Khôi Nguyên | Kiểm thử tải Public Search. | [e4c4d37](https://github.com/GinNgo/hotel-saas-v2/commit/e4c4d37) |
| `4f59ac5` | Nguyễn Khôi Nguyên | Biểu đồ doanh thu Chart.js. | [4f59ac5](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5) |
| `eaaf722` | Nguyễn Khôi Nguyên | Giao diện AI Dynamic Pricing. | [eaaf722](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722) |
| `6c9f1f8`, `8c89a1d` | Nguyễn Khôi Nguyên | Cải thiện khả năng tiếp cận, xử lý lỗi biểu đồ và cập nhật báo cáo. | [6c9f1f8](https://github.com/GinNgo/hotel-saas-v2/commit/6c9f1f8), [8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d) |
| `79ce34e` | An và Nguyên | Tích hợp nhánh cá nhân của Nguyên. | [79ce34e](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e) |
| `0791dbb` | Trần Trọng Tân | CashierShift, GuestProfile, SmartLock và kiểm thử giai đoạn 1. | [0791dbb](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb) |
| `352ec1f` | An và Tân | Tích hợp công việc giai đoạn 1 của Tân. | [352ec1f](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f) |
| `8f46375`, `a7e8892` | An và Nguyên | Đa ngôn ngữ, hộp thoại xác nhận giá và xử lý header k6. | [8f46375](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375), [a7e8892](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892) |
| `1ab6aae`, `7feaa16` | An và Tân | Tích hợp API, cơ sở dữ liệu, giao diện vận hành, Operations i18n và Playwright. | [1ab6aae](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae), [7feaa16](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) |
| `283ec09`, PR #48 | Ngô Võ Tuấn An | Cấu hình Gemini và triển khai phiên bản Tuần 09. | [283ec09](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) |
| `94e6fc9` | An, Nguyên và Tân | Cập nhật báo cáo tiến độ và khai báo AI. | [94e6fc9](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9) |

Các công việc phối hợp được ghi nhận thông qua `Co-authored-by` trong lịch sử Git.

Hai commit [`e864bd0`](https://github.com/GinNgo/hotel-saas-v2/commit/e864bd0) và [`c57a07d`](https://github.com/GinNgo/hotel-saas-v2/commit/c57a07d) của Tân thuộc đợt cập nhật ảnh minh chứng sau mốc chốt thống kê, không tính vào số liệu 49 commit đã ghi nhận trong báo cáo chung.

---

## 5. Tổng hợp kết quả kiểm thử và triển khai

| Giai đoạn | Commit SHA | Backend | Frontend | Minh chứng |
| :--- | :--- | :---: | :---: | :--- |
| Mốc chốt Tuần 08 | `680ce83` | 994/994 | 849/849 (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |
| Kiểm thử cá nhân giai đoạn 1 của Tân | `0791dbb` | 1.065/1.065 | 922/922 (78 file) | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md) |
| Mốc chốt Tuần 09 | `283ec09` | 1.074/1.074 | 955/955 (81 file) | [CI Run 48111816495](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111816495) |

Kết quả CI Tuần 09 được ghi nhận qua workflow chạy trực tiếp trên `develop @ 283ec09`. Workflow kiểm thử Pull Request tại [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) cũng ghi nhận cùng số liệu trên commit merge tạm.

Kết quả kiểm thử từng phần công việc phối hợp được trình bày riêng:

| Thành viên | Commit | Kết quả |
| :--- | :--- | :--- |
| An và Nguyên | `8f46375` | 67/67 Vitest; không phát hiện lỗi cú pháp JavaScript. |
| An và Tân | `1ab6aae` | 206/206 Application.Tests, 8/8 WebApi.Tests và 102/102 Vitest trên 8 file. |

Các số liệu này không được cộng thêm vào tổng số bài kiểm thử CI.

Phiên bản trên VPS được triển khai tại `main @ 82fd642` thông qua [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681), với 3/3 job thành công.

Mặc dù kết quả Backend và Frontend trên CI đều đạt, nhóm vẫn còn những nội dung cần nghiệm thu trên Staging, gồm kiểm thử tải SignalR, tối ưu API danh mục tỉnh ở mức stress, xuất hóa đơn PDF có mã QR, gửi email, đối soát VietQR và Playwright có xác thực.

Các nhiệm vụ này đã được đưa vào [kế hoạch Tuần 10](../team/KE-HOACH-CHI-TIET-TUAN-10.md).

---

## 6. Nhận xét về việc sử dụng AI

Trong Tuần 09, AI giúp nhóm giảm thời gian chuẩn bị mã nguồn, phân tích lỗi và xây dựng các bài kiểm thử. Tuy nhiên, một số đề xuất cần được điều chỉnh để phù hợp với quy tắc nghiệp vụ, kiến trúc và điều kiện triển khai thực tế.

Các thành viên sử dụng kết quả build, kiểm thử tự động và lịch sử Git để đối chiếu những thay đổi trước khi tích hợp. Những chức năng chưa được nghiệm thu được ghi nhận theo đúng trạng thái thực tế.

Model `gemini-3.5-flash-lite` được sử dụng trong sản phẩm LuxeStay Cloud để hỗ trợ khách hàng, khác với các model AI phục vụ quá trình phát triển phần mềm của sinh viên.

Mỗi thành viên chịu trách nhiệm đối với phần mã nguồn, kết quả kiểm thử và nội dung khai báo AI thuộc công việc được phân công.
