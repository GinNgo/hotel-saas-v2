**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 09

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn:** `develop` [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642).  
**Mốc cập nhật tài liệu:** `develop` [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9), `main` [`a711ddf`](https://github.com/GinNgo/hotel-saas-v2/commit/a711ddf).  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md).

Trong Tuần 09, nhóm tiếp tục sử dụng AI để hỗ trợ phân tích mã nguồn, triển khai chức năng, xử lý lỗi, xây dựng các bài kiểm thử và cập nhật tài liệu. Các thành viên rà soát kết quả do AI hỗ trợ và điều chỉnh cho phù hợp với yêu cầu nghiệp vụ, kiến trúc và môi trường thực tế của hệ thống.

Nội dung prompt dưới đây được tổng hợp theo từng nhiệm vụ đã thực hiện, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI. Tên công cụ và model được ghi nhận theo khai báo của từng thành viên.

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách cấu trúc cơ sở dữ liệu nền tảng, đa ngôn ngữ, bảo mật, tích hợp Gemini, CI/CD và tích hợp mã nguồn của nhóm.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Hoàn thiện giao diện đặt phòng và lọc dữ liệu kiểm thử k6**

- Rà soát các cơ sở lưu trú giả lập phục vụ kiểm thử tải k6 đang xuất hiện trên trang đặt phòng công khai.
- Bổ sung điều kiện lọc để không hiển thị dữ liệu kiểm thử trong kết quả tìm kiếm của khách hàng.
- Hoàn thiện bộ lọc theo bán kính và chức năng hiển thị bản đồ OpenStreetMap.
- Khắc phục lỗi tràn thanh tiêu đề trên màn hình điện thoại và đồng bộ các bộ lọc tìm kiếm.
- Kiểm tra và sửa lỗi xác định tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ hóa đơn.

**Prompt 2 – Chuẩn bị cấu trúc cơ sở dữ liệu nền tảng (Bước 0)**

- Xây dựng bốn thực thể `GuestProfile`, `CashierShift`, `SmartLockDevice` và `SmartLockAccessLog`.
- Bảo đảm các thực thể mới tuân thủ cơ chế phân tách dữ liệu theo doanh nghiệp và chi nhánh.
- Bổ sung ba enum và bốn cấu hình EF Core tương ứng.
- Cập nhật `IApplicationDbContext`, `ApplicationDbContext` và các bộ lọc truy vấn theo doanh nghiệp.
- Tạo migration `AddGuestProfileCashierShiftAndSmartLock` để các thành viên tiếp tục triển khai những chức năng phụ thuộc vào cơ sở dữ liệu mới.

**Prompt 3 – Xây dựng chức năng đa ngôn ngữ và cải thiện giao diện sáng/tối**

- Xây dựng `I18nService` bằng Angular Signals và `TranslatePipe` để hỗ trợ hiển thị nội dung theo ngôn ngữ.
- Tổ chức từ điển tiếng Việt và tiếng Anh theo ba nhóm `core`, `operations` và `catalog-reports`.
- Xây dựng `LanguageSwitcherComponent` và tích hợp vào `AdminLayout`, `GuestLayout`, `AuthLayout`.
- Chuyển các nhãn trên màn hình xác thực và quản trị hệ thống sang sử dụng từ điển dịch.
- Bổ sung các bài kiểm thử đối chiếu khóa dịch và tham số giữa hai ngôn ngữ.
- Điều chỉnh các biến màu CSS trong thành phần giao diện dùng chung để hỗ trợ chế độ sáng/tối.

**Prompt 4 – Bổ sung Playwright CI, cập nhật tài liệu thiết kế và bảo mật thư viện**

- Xây dựng workflow `.github/workflows/playwright-e2e.yml` để hỗ trợ chạy kiểm thử Playwright trên GitHub Actions.
- Cập nhật các tài liệu thiết kế `01-erd.md`, `06-api-design.md` và `08-deployment-diagram.md` theo những thay đổi trong Tuần 09.
- Rà soát lỗ hổng bảo mật mức Critical `GHSA-v36f-rjg3-3v46` liên quan đến thư viện `websocket-driver`.
- Đề xuất phương án cập nhật thư viện mà không ảnh hưởng đến khả năng tương thích của Firebase và các thư viện phụ thuộc.

**Prompt 5 – Cấu hình Gemini trên Staging**

- Kiểm tra khả năng sử dụng API Key thực tế từ Google AI Studio.
- Phân tích nguyên nhân model `gemini-2.5-flash` trả về HTTP 404 và model `gemini-3.5-flash-lite` gặp lỗi khi gửi tham số `thinkingConfig`.
- Cập nhật `GeminiAiClient.cs`, `GeminiOptions.cs`, `appsettings.json`, các file Docker Compose và script triển khai trên VPS.
- Chuyển model mặc định sang `gemini-3.5-flash-lite`.
- Chỉ gửi tham số `thinkingConfig` đối với những model thuộc dòng `gemini-2.5-*`.
- Bổ sung bài kiểm thử tương thích với cấu hình model trước đó và kiểm tra các API AI trên Staging.

**Prompt 6 – Tích hợp mã nguồn và tổng hợp báo cáo**

- Rà soát phạm vi thay đổi trên các nhánh cá nhân của Nguyên và Tân trước khi tích hợp.
- Giữ nguyên lịch sử commit gốc khi hợp nhất mã nguồn bằng `--no-ff`.
- Bổ sung thông tin `Co-authored-by` đối với các phần công việc có sự phối hợp giữa các thành viên.
- Phối hợp hoàn thiện các chức năng còn thiếu sau khi Bước 0 được tích hợp.
- Đối chiếu kết quả CI/CD, commit và những nội dung chưa nghiệm thu để tổng hợp báo cáo Tuần 09.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn lọc dữ liệu kiểm thử k6 khỏi trang đặt phòng công khai, bộ lọc theo bán kính, chức năng hiển thị bản đồ OpenStreetMap và các thay đổi cải thiện giao diện điện thoại.
- Mã nguồn bốn thực thể `GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`, các cấu hình EF Core và migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- Khung đa ngôn ngữ tại `frontend/src/app/core/i18n`, gồm dịch vụ quản lý ngôn ngữ, `TranslatePipe`, bộ từ điển và thành phần chuyển đổi ngôn ngữ. Hỗ trợ áp dụng bản dịch trên 20 file thuộc các khung giao diện, xác thực và quản trị.
- Các thay đổi sử dụng biến màu CSS phù hợp với chế độ sáng/tối trong những thành phần giao diện dùng chung.
- Workflow `.github/workflows/playwright-e2e.yml`, nội dung cập nhật tài liệu thiết kế hệ thống và phương án khắc phục lỗ hổng bảo mật của thư viện `websocket-driver`.
- Mã nguồn điều chỉnh `GeminiAiClient.cs`, `GeminiOptions.cs` và cấu hình triển khai để sử dụng `gemini-3.5-flash-lite`, kèm các bài kiểm thử tương thích.
- Mã nguồn hỗ trợ hoàn thiện giai đoạn 2 của Nguyên và Tân tại các commit `8f46375` và `1ab6aae`, có ghi nhận thông tin đồng tác giả.
- Bản nháp tổng hợp báo cáo tiến độ, khai báo sử dụng AI và kế hoạch thực hiện Tuần 10.

### Ô 5. Phần sinh viên đã sửa/hoàn thiện

**Rà soát và tích hợp mã nguồn**

- Kiểm tra các thay đổi thuộc phạm vi Bước 0 trước khi tích hợp với phần công việc của các thành viên.
- Rà soát các cấu hình và mã nguồn trên nhánh giao diện thử nghiệm `feat/luxestay-ui-darkmode-and-bridge` tại commit `593e83b` để tránh đưa thông tin nhạy cảm vào kho mã nguồn.
- Giữ riêng nhánh giao diện thử nghiệm để tiếp tục xem xét trong Tuần 10.
- Tích hợp các nhánh cá nhân bằng `--no-ff`, giữ nguyên lịch sử commit gốc và ghi nhận thông tin đồng tác giả đối với những công việc có sự phối hợp.

**Khắc phục lỗ hổng bảo mật thư viện**

- Thực hiện `npm audit fix` mà không sử dụng tùy chọn `--force` để duy trì khả năng tương thích với Firebase.
- Kiểm tra lại bằng lệnh `npm audit --audit-level=critical`, kết quả ghi nhận mã thoát `0` và không còn lỗ hổng mức Critical.
- Ghi nhận các lỗ hổng mức High còn lại để tiếp tục xử lý trong Tuần 10.

**Khắc phục lỗi tích hợp Gemini**

Trong quá trình kiểm tra API Key thực tế, model `gemini-2.5-flash` trả về HTTP 404. Khi chuyển sang `gemini-3.5-flash-lite`, yêu cầu gặp lỗi HTTP 400 do tham số `thinkingConfig` chưa phù hợp với model mới.

Các nội dung được điều chỉnh gồm:

- Chuyển model mặc định sang `gemini-3.5-flash-lite`.
- Chỉ gửi `thinkingConfig` đối với các model thuộc dòng `gemini-2.5-*`.
- Cập nhật cấu hình Docker Compose và script triển khai trên VPS.
- Bổ sung bài kiểm thử để kiểm tra khả năng tương thích với cấu hình model trước đó.
- Cấu hình `GEMINI_API_KEY` trong GitHub Secrets và triển khai qua PR #48.

Theo kết quả kiểm tra trực tiếp của nhóm ngày 09/12/2026, ba API `/api/ai/smart-search`, `/api/ai/concierge` và `/api/ai/chat` trên Staging đều trả về HTTP 200, sử dụng `gemini-3.5-flash-lite` và không sử dụng cơ chế dự phòng (`isFallback: false`).

Kết quả kiểm tra các endpoint bảo mật và tình trạng hệ thống:

| Endpoint | HTTP Status |
| :--- | :---: |
| `/health` | 200 |
| `/health/ready` | 200 |
| `/metrics` | 403 |
| `/swagger` | 403 |
| `/api/metrics` | 401 |
| `/api/swagger` | 401 |

**Kết quả kiểm thử sau khi tích hợp**

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend Build | Thành công, 0 lỗi, 0 cảnh báo |
| Application.Tests | 896/896 PASS |
| Domain.Tests | 1/1 PASS |
| WebApi.Tests | 177/177 PASS |
| Backend Tests | 1.074/1.074 PASS |
| Frontend Vitest | 955/955 PASS trên 81 file |
| Kiểm tra bảo mật mức Critical | Không còn lỗ hổng mức Critical theo kết quả npm audit |
| CD triển khai VPS | 3/3 job thành công |

Kết quả CI được ghi nhận tại `develop @ 283ec09` và kết quả triển khai được ghi nhận riêng tại `main @ 82fd642`.

Các nội dung chưa được kiểm chứng đầy đủ trên Staging gồm kiểm thử tải SignalR, xuất hóa đơn PDF có mã QR, gửi email hóa đơn, đối soát VietQR và chạy Playwright có xác thực. Những nội dung này được đưa vào kế hoạch Tuần 10.

**Minh chứng:**

- Giao diện đặt phòng và lọc dữ liệu kiểm thử: [`4e4f18d`](https://github.com/GinNgo/hotel-saas-v2/commit/4e4f18d), [`114ba4b`](https://github.com/GinNgo/hotel-saas-v2/commit/114ba4b), [`a2707b2`](https://github.com/GinNgo/hotel-saas-v2/commit/a2707b2), [`e327407`](https://github.com/GinNgo/hotel-saas-v2/commit/e327407), [`e0459fe`](https://github.com/GinNgo/hotel-saas-v2/commit/e0459fe), [`a9ae747`](https://github.com/GinNgo/hotel-saas-v2/commit/a9ae747), [`994ee3f`](https://github.com/GinNgo/hotel-saas-v2/commit/994ee3f), [`3d00abb`](https://github.com/GinNgo/hotel-saas-v2/commit/3d00abb).
- Bước 0: [`10de337`](https://github.com/GinNgo/hotel-saas-v2/commit/10de337).
- Đa ngôn ngữ: [`796977c`](https://github.com/GinNgo/hotel-saas-v2/commit/796977c), [`09fb24f`](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f), [`f3544ee`](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee).
- Playwright CI, SDD và bảo mật: [`b85500f`](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f), [`18a17ab`](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab).
- Phối hợp giai đoạn 2: [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375), [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- Cấu hình Gemini: [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48).
- Cập nhật tài liệu: [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18), [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89), [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95), [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9).
- [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452).
- [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).
- [Báo cáo cá nhân Ngô Võ Tuấn An](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

---

## 2. Nguyễn Khôi Nguyên (24TX810011)

**Vai trò:** Phụ trách kiểm thử tải k6, biểu đồ doanh thu, AI Dynamic Pricing, đa ngôn ngữ cho phân hệ danh mục và báo cáo, cải thiện khả năng tiếp cận giao diện.

### Ô 1. Công cụ AI

ChatGPT / Codex và Kiro.

### Ô 2. Phiên bản/model

GPT-6 (Codex) và Claude Opus 5.5.

### Ô 3. Prompt đã dùng

**Prompt 1 – Kiểm thử tải chức năng tìm kiếm phòng trên Staging**

- Rà soát kịch bản `scripts/load-tests/public-search.k6.js` đã chuẩn bị trong Tuần 08.
- Cập nhật các tham số và cấu hình kiểm thử phù hợp với môi trường Staging.
- Hoàn thiện script chạy kiểm thử trên PowerShell và Bash.
- Thực hiện kiểm thử tải ở hai mức load 50 VUs và stress 100 VUs.
- Theo dõi thời gian phản hồi `p95`, `p99`, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ để tránh đánh giá sai kết quả kiểm thử.
- Xuất kết quả và tổng hợp báo cáo kiểm thử tải.

**Prompt 2 – Xây dựng biểu đồ doanh thu bằng Chart.js**

- Xây dựng `RevenueChartsComponent` để hiển thị dữ liệu doanh thu.
- Tích hợp biểu đồ vào hai trang Dashboard và Reports.
- Bổ sung bảng dữ liệu thay thế để hỗ trợ người dùng sử dụng trình đọc màn hình.
- Kiểm tra cách hiển thị biểu đồ khi dữ liệu rỗng hoặc không tồn tại.
- Bổ sung các bài kiểm thử liên quan đến thành phần biểu đồ.

**Prompt 3 – Hoàn thiện giao diện AI Dynamic Pricing và khả năng tiếp cận**

- Xây dựng khu vực hiển thị mức giá phòng do AI đề xuất trên trang Rates.
- Bổ sung nút áp dụng mức giá đề xuất.
- Rà soát các thuộc tính ARIA và thứ tự di chuyển bằng phím `Tab`.
- Cải thiện khả năng sử dụng bàn phím tại các thành phần giao diện thuộc phạm vi công việc.

**Prompt 4 – Khắc phục lỗi biểu đồ và kiểm tra dữ liệu Staging**

- Phân tích lỗi TypeScript khi giá trị trục Y trong phần hiển thị thông tin của Chart.js có kiểu `number | null`.
- Bổ sung phương án hiển thị phù hợp khi giá trị không tồn tại.
- Kiểm tra dữ liệu đặt phòng, thanh toán và hóa đơn trên Staging ở chế độ chỉ đọc.
- Xác định các điều kiện cần thiết để nghiệm thu xuất hóa đơn PDF, gửi email và đối soát VietQR.
- Tổng hợp kết quả và những nội dung chưa hoàn thành trong báo cáo cá nhân Tuần 09.

**Prompt 5 – Phối hợp hoàn thiện sau khi Bước 0 được tích hợp**

- Xây dựng bộ từ điển `catalog-reports.vi.ts` và `catalog-reports.en.ts`.
- Áp dụng đa ngôn ngữ cho năm màn hình Reports, Dashboard, Rates, Room Types và Promotions.
- Bổ sung hộp thoại xác nhận trước khi áp dụng mức giá do AI đề xuất.
- Hiển thị cảnh báo khi mức thay đổi giá từ 20% trở lên.
- Hỗ trợ đóng hộp thoại bằng phím `Escape` và quản lý vùng focus khi thao tác bằng bàn phím.
- Điều chỉnh cách đọc header `x-total-count` trong `public-search.k6.js` để không phân biệt chữ hoa và chữ thường.
- Kiểm thử lại những chức năng thuộc phạm vi thay đổi.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn cập nhật kịch bản `public-search.k6.js` và các script hỗ trợ kiểm thử tải trên Staging ở hai mức load và stress.
- Các thành phần theo dõi thời gian phản hồi, số lượng yêu cầu và phản hồi HTTP 429 trong quá trình kiểm thử tải.
- Thành phần `RevenueChartsComponent` sử dụng Chart.js, các bài kiểm thử liên quan và bảng dữ liệu thay thế hỗ trợ trình đọc màn hình.
- Mã nguồn hiển thị mức giá phòng do AI đề xuất và chức năng áp dụng giá trên trang `rates.page.ts`.
- Các đề xuất cải thiện thuộc tính ARIA, thứ tự di chuyển bằng bàn phím và khả năng tiếp cận giao diện.
- Phương án xử lý lỗi kiểu dữ liệu `number | null` tại phần hiển thị thông tin biểu đồ.
- Bộ từ điển `catalog-reports.{vi,en}.ts`, hộp thoại xác nhận áp dụng giá và cảnh báo mức thay đổi giá từ 20% trở lên trong phần công việc phối hợp cùng An.
- Bản nháp báo cáo cá nhân và nội dung tổng hợp kết quả kiểm thử tải Tuần 09.

### Ô 5. Phần sinh viên đã sửa/hoàn thiện

Sau khi rà soát các nội dung do AI hỗ trợ, em thực hiện những điều chỉnh và kiểm chứng sau.

**Khắc phục lỗi biểu đồ và cải thiện giao diện**

- Kiểm tra lỗi TypeScript khi giá trị trục Y trong phần hiển thị thông tin của Chart.js có kiểu `number | null`.
- Điều chỉnh cách hiển thị bằng dấu gạch ngang khi giá trị không tồn tại.
- Thực hiện lại quá trình build và kiểm thử trên nhánh cá nhân.
- Rà soát các thuộc tính ARIA và khả năng thao tác bằng bàn phím tại những thành phần giao diện đã thay đổi.

**Đối chiếu kết quả kiểm thử tải k6**

Thực hiện kiểm thử trực tiếp trên Staging ngày 05/12/2026 và ghi nhận kết quả như sau:

| Chỉ số | Load | Stress |
| :--- | :---: | :---: |
| Số người dùng ảo tối đa | 50 VUs | 100 VUs |
| Số lượt lặp | 4.580 | 7.871 |
| Tổng số yêu cầu HTTP | 9.161 | 15.743 |
| API danh mục tỉnh – p95 | 79,86 ms | 108,91 ms |
| API danh mục tỉnh – p99 | Đạt ngưỡng | 488,31 ms |
| Kết quả ngưỡng kiểm thử | Đạt | Chưa đạt |

Ở mức load, thời gian phản hồi `p95` của các yêu cầu tìm kiếm phòng trả HTTP 200 đạt 114,79 ms. Trong tổng số 4.580 yêu cầu tìm kiếm, có 720 yêu cầu trả HTTP 200 và 3.860 yêu cầu trả HTTP 429 do giới hạn tần suất 120 yêu cầu/phút trên mỗi địa chỉ IP.

Các phản hồi HTTP 429 được ghi nhận riêng, không tính chung với lỗi HTTP theo cấu hình k6 hiện tại. Vì vậy, chỉ số 0% lỗi HTTP không đồng nghĩa với toàn bộ yêu cầu đều thành công.

Ở mức stress, thời gian phản hồi `p99` của API danh mục tỉnh đạt 488,31 ms, vượt ngưỡng 400 ms. Kịch bản kết thúc với mã thoát `99`.

Hai lần kiểm thử chưa bật AI Smart Search. Các kết quả thu được phản ánh hiệu năng trong điều kiện hệ thống có áp dụng rate limit theo IP, chưa đại diện cho khả năng chịu tải khi không giới hạn tần suất.

**Phối hợp hoàn thiện sau Bước 0**

Sau khi khung đa ngôn ngữ được tích hợp vào `develop`, An và Nguyên tiếp tục hoàn thiện phần công việc còn thiếu:

- Kiểm tra các khóa dịch giữa hai file `catalog-reports.vi.ts` và `catalog-reports.en.ts`.
- Rà soát nội dung hiển thị trên những màn hình sử dụng bộ từ điển mới.
- Kiểm tra hộp thoại xác nhận giá do AI đề xuất, bao gồm thao tác bàn phím và cảnh báo mức thay đổi giá từ 20% trở lên.
- Điều chỉnh cách kiểm tra header `x-total-count` để xử lý cả trường hợp tên header được trả về dưới dạng chữ thường.
- Kiểm tra cú pháp `public-search.k6.js` bằng `node --check`.

Kết quả kiểm thử trong phạm vi công việc phối hợp ghi nhận 67/67 bài Vitest thành công. Các thay đổi được ghi nhận tại commit `8f46375`, có thông tin `Co-authored-by: Nguyễn Khôi Nguyên`, và được tích hợp vào `develop` tại `a7e8892`.

**Những nội dung chưa hoàn thành**

Qua kiểm tra cơ sở dữ liệu Staging ở chế độ chỉ đọc ngày 05/12/2026, hệ thống có 15 đơn đặt phòng, 6 giao dịch thanh toán nhưng chưa có bản ghi hóa đơn.

Do chưa có dữ liệu hóa đơn mẫu và tài khoản kiểm thử phù hợp, em chưa nghiệm thu đầy đủ các chức năng:

- Xuất hóa đơn PDF có mã QR.
- Gửi email đính kèm hóa đơn PDF qua SMTP.
- Đối soát giao dịch VietQR 2.000 đồng thông qua SePay.

Ngoài ra, kiểm thử tải SignalR trên Staging và biên bản đánh giá WCAG 2.1 AA chưa được hoàn thành đầy đủ.

Các nội dung này được chuyển sang Tuần 10 cùng với việc tối ưu API danh mục tỉnh và chạy lại kiểm thử tải ở mức stress.

**Minh chứng:**

- [Commit e4c4d37 – Kiểm thử tải Public Search trên Staging](https://github.com/GinNgo/hotel-saas-v2/commit/e4c4d37).
- [Commit 4f59ac5 – Biểu đồ doanh thu](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5).
- [Commit eaaf722 – AI Dynamic Pricing](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722).
- [Commit 6c9f1f8 – Cải thiện khả năng tiếp cận giao diện](https://github.com/GinNgo/hotel-saas-v2/commit/6c9f1f8).
- [Commit 8c89a1d – Khắc phục lỗi biểu đồ và cập nhật báo cáo](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d).
- [Commit 79ce34e – Tích hợp nhánh cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e).
- [Commit 8f46375 – Phối hợp hoàn thiện sau Bước 0](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375).
- [Commit a7e8892 – Tích hợp giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892).
- [Báo cáo kiểm thử tải Load ngày 05/12/2026](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md).
- [Báo cáo kiểm thử tải Stress ngày 05/12/2026](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).
- [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md).

---

## 3. Trần Trọng Tân (24TX810025)

**Vai trò:** Phụ trách quản lý ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đa ngôn ngữ cho các phân hệ vận hành và kiểm thử Playwright E2E.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Rà soát phạm vi công việc trước khi Bước 0 hoàn thành**

- Rà soát kế hoạch phân công Tuần 09 và trạng thái mã nguồn trên nhánh `develop`.
- Xác định những chức năng phụ thuộc vào các thực thể và cấu trúc cơ sở dữ liệu mới do An phụ trách.
- Phân biệt những file được phép chỉnh sửa và những file nằm ngoài phạm vi công việc.
- Xác định các thành phần xử lý nghiệp vụ, giao diện và bài kiểm thử có thể triển khai độc lập.
- Chuẩn bị phương án tích hợp sau khi Bước 0 hoàn thành, tránh thay đổi những file nền tảng đang được thành viên khác phụ trách.

**Prompt 2 – Chuẩn bị chức năng quản lý ca thu ngân (CashierShift)**

- Rà soát cấu trúc dữ liệu thanh toán và quy trình tổng hợp giao dịch hiện tại.
- Xây dựng `CashierShiftReconciliationCalculator` để tính toán số tiền đối soát cuối ca.
- Xây dựng `CashierShiftValidationRules` để kiểm tra dữ liệu đầu vào của các thao tác mở và đóng ca.
- Kiểm tra cách xử lý giao dịch thanh toán, hoàn tiền và những trường hợp trùng lặp giao dịch.
- Chuẩn bị giao diện `CashierShiftPanelComponent` theo nghiệp vụ quản lý ca thu ngân.
- Bổ sung các bài kiểm thử xUnit và Vitest cho phần xử lý độc lập, chưa kết nối với cơ sở dữ liệu mới.

**Prompt 3 – Chuẩn bị chức năng quản lý hồ sơ khách hàng (GuestProfile)**

- Rà soát cấu trúc quản lý thông tin khách hàng và dữ liệu đặt phòng hiện tại.
- Xây dựng `GuestProfileValidationRules` để kiểm tra dữ liệu hồ sơ khách hàng.
- Hỗ trợ trường hợp khách hàng không có số điện thoại.
- Bổ sung cơ chế che thông tin căn cước công dân và hộ chiếu theo dạng `********1234` đối với người dùng không có quyền xem đầy đủ.
- Xây dựng giao diện `GuestProfileFormComponent` phục vụ nhập và cập nhật hồ sơ khách hàng, trạng thái VIP và danh sách đen.
- Bổ sung các bài kiểm thử cho những trường hợp dữ liệu hợp lệ, không hợp lệ và bảo vệ thông tin cá nhân.

**Prompt 4 – Chuẩn bị chức năng quản lý khóa phòng thông minh (SmartLock)**

- Rà soát cơ chế quản lý mã PIN khóa phòng trong mã nguồn hiện tại.
- Xây dựng `SmartLockPinMasker` để che mã PIN trước khi hiển thị.
- Xây dựng `SmartLockDeviceValidationRules` để kiểm tra thông tin thiết bị khóa phòng.
- Chuẩn bị giao diện `SmartLockDrawerComponent` phục vụ quản lý thiết bị và các thao tác liên quan đến mã PIN.
- Kiểm tra để tránh hiển thị mã PIN nguyên bản trên giao diện.
- Bổ sung các bài kiểm thử đối với cơ chế che mã PIN, kiểm tra dữ liệu và trạng thái giao diện.
- Ghi nhận rõ chức năng sử dụng cơ chế mô phỏng, chưa kết nối với thiết bị khóa vật lý thực tế.

**Prompt 5 – Đa ngôn ngữ vận hành, kiểm tra giao diện điện thoại và Playwright E2E**

- Rà soát các chuỗi văn bản tiếng Việt trong những file giao diện thuộc phạm vi công việc.
- Chuẩn bị bộ từ điển tiếng Việt và tiếng Anh, bảo đảm các khóa dịch tương ứng giữa hai ngôn ngữ.
- Giữ bản nháp từ điển riêng trong thời gian chờ khung `core/i18n` được tích hợp.
- Kiểm tra giao diện các trang vận hành trên kích thước điện thoại `375×812`, phát hiện những trường hợp tràn ngang hoặc hiển thị không phù hợp.
- Xây dựng `frontend/e2e/week9-operations.spec.ts` với hai kịch bản có thể kiểm thử độc lập là `W9-04` và `W9-05`.
- Chuẩn bị nội dung kiểm thử cho ba kịch bản còn phụ thuộc vào API và cơ sở dữ liệu mới.
- Thực hiện kiểm thử hồi quy các kịch bản Playwright của Tuần 08.

**Prompt 6 – Phối hợp hoàn thiện giai đoạn 2 sau Bước 0**

- Kết nối các thành phần xử lý nghiệp vụ đã chuẩn bị với các thực thể và cơ sở dữ liệu mới.
- Xây dựng các Command, Query và Handler theo mô hình CQRS.
- Bổ sung `CashierShiftsController` để thực hiện các thao tác quản lý ca thu ngân.
- Cập nhật `GuestsController` để đọc và ghi dữ liệu từ bảng `GuestProfiles`.
- Xây dựng `SmartLocksController` và bổ sung cơ chế ghi nhật ký vào `SmartLockAccessLogs` khi cấp lại hoặc thu hồi mã PIN.
- Rà soát cơ chế phân quyền và phạm vi truy cập dữ liệu theo doanh nghiệp, chi nhánh.
- Tích hợp dịch vụ và giao diện vào ba trang `/payments`, `/guests` và `/rooms`.
- Hoàn thiện từ điển `operations.vi.ts` và `operations.en.ts`.
- Bổ sung ba kịch bản Playwright `W9-01`, `W9-02` và `W9-03`.
- Kiểm thử các chức năng thuộc phạm vi thay đổi và ghi nhận phần công việc phối hợp giữa các thành viên.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn `CashierShiftReconciliationCalculator` và `CashierShiftValidationRules` phục vụ tính toán đối soát tiền cuối ca và kiểm tra dữ liệu đầu vào. Bổ sung giao diện `CashierShiftPanelComponent` cùng các bài kiểm thử liên quan.

- Mã nguồn `GuestProfileValidationRules` để kiểm tra dữ liệu hồ sơ khách hàng, hỗ trợ khách không có số điện thoại và bảo vệ thông tin căn cước công dân, hộ chiếu. Xây dựng giao diện `GuestProfileFormComponent` phục vụ nhập và cập nhật thông tin khách hàng.

- Mã nguồn `SmartLockPinMasker` và `SmartLockDeviceValidationRules` để xử lý mã PIN và kiểm tra thông tin thiết bị khóa phòng. Bổ sung giao diện `SmartLockDrawerComponent` hỗ trợ quản lý khóa thông minh trong phạm vi mô phỏng.

- Tổng cộng 76 bài kiểm thử đơn vị mới trong giai đoạn 1, gồm 64 bài xUnit cho Backend và 12 bài Vitest cho Frontend.

- Nội dung rà soát 1.143 chuỗi văn bản trên 26 file giao diện, bản nháp từ điển gồm 353 cặp khóa dịch tiếng Việt và tiếng Anh, cùng các kịch bản kiểm tra giao diện điện thoại.

- Mã nguồn hai kịch bản Playwright `W9-04` và `W9-05` trong `week9-operations.spec.ts`, hỗ trợ kiểm thử chức năng hóa đơn và giao diện vận hành trên kích thước điện thoại.

- Sau khi Bước 0 hoàn thành, AI hỗ trợ triển khai phần công việc phối hợp gồm các thành phần CQRS, ba controller nghiệp vụ, các dịch vụ kết nối Backend và Frontend, bộ từ điển `operations.{vi,en}.ts` và ba kịch bản Playwright `W9-01`, `W9-02`, `W9-03`. Nội dung này được ghi nhận tại commit `1ab6aae` có thông tin đồng tác giả.

- Bản nháp báo cáo cá nhân giai đoạn 1, nội dung tổng hợp kết quả kiểm thử và những chức năng chưa thể nghiệm thu trong Tuần 09.

### Ô 5. Phần sinh viên đã sửa/hoàn thiện

Trong quá trình thực hiện Tuần 09, em chia công việc thành hai giai đoạn để phù hợp với trạng thái tích hợp mã nguồn của nhóm. Giai đoạn 1 tập trung vào những thành phần có thể triển khai độc lập. Giai đoạn 2 phối hợp với An để kết nối các chức năng sau khi Bước 0 hoàn thành.

**Rà soát chức năng quản lý ca thu ngân**

- Kiểm tra cách tính toán tiền đầu ca, các khoản thu, hoàn tiền và chênh lệch cuối ca.
- Rà soát những trường hợp giao dịch trùng lặp và dữ liệu đầu vào không hợp lệ.
- Kiểm tra phạm vi các thành phần xử lý nghiệp vụ để không phụ thuộc vào cơ sở dữ liệu chưa được tích hợp.
- Thực hiện kiểm thử đối với phần tính toán đối soát và giao diện quản lý ca thu ngân.

**Rà soát chức năng quản lý hồ sơ khách hàng**

- Kiểm tra quy tắc nhập và cập nhật thông tin hồ sơ khách hàng.
- Kiểm thử các trường hợp khách hàng không có số điện thoại.
- Rà soát cơ chế che thông tin căn cước công dân và hộ chiếu đối với người dùng không có quyền xem đầy đủ.
- Kiểm tra dữ liệu liên quan đến trạng thái VIP, danh sách đen và thông tin khách hàng.
- Giữ phần xử lý độc lập trong giai đoạn 1 để tránh thay đổi cấu trúc cơ sở dữ liệu do An phụ trách.

**Rà soát chức năng quản lý khóa phòng thông minh**

- Kiểm tra các quy tắc xác thực dữ liệu thiết bị khóa phòng.
- Rà soát cơ chế che mã PIN trong quá trình xử lý và hiển thị thông tin trên giao diện.
- Kiểm tra để hạn chế việc trả về hoặc hiển thị mã PIN nguyên bản ngoài phạm vi cần thiết.
- Ghi nhận giới hạn của chức năng mô phỏng và chưa sử dụng kết quả này để kết luận đã nghiệm thu thiết bị khóa vật lý.

**Kiểm tra đa ngôn ngữ và giao diện điện thoại**

- Đối chiếu 353 cặp khóa dịch tiếng Việt và tiếng Anh để bảo đảm tính tương ứng giữa hai bộ từ điển.
- Giữ bản nháp từ điển ngoài phần mã nguồn chính thức trong thời gian chờ khung `core/i18n`.
- Kiểm tra sáu màn hình vận hành trên kích thước điện thoại `375×812`, kết quả ghi nhận không có hiện tượng tràn ngang.
- Rà soát các kịch bản Playwright có thể thực hiện độc lập trong giai đoạn 1.

**Kết quả kiểm thử giai đoạn 1**

| Hạng mục | Kết quả |
| :--- | :--- |
| Số file thay đổi | 17 file |
| Backend Unit Tests bổ sung | 64/64 PASS |
| Frontend Unit Tests bổ sung | 12/12 PASS |
| Tổng số Unit Tests bổ sung | 76 bài |
| Backend Regression Tests | 1.065/1.065 PASS |
| Frontend Vitest | 922/922 PASS trên 78 file |
| Playwright Tuần 09 – W9-04 và W9-05 | 2/2 PASS |
| Playwright tổng hợp Tuần 08 và Tuần 09 | 13/14 PASS |
| Responsive Mobile `375×812` | 6/6 màn hình, không tràn ngang |

Trong quá trình kiểm thử, hai giới hạn được ghi nhận:

- Kịch bản Flow 06 tại `core-flows.spec.ts:177` sử dụng giờ nhận phòng cố định `14:00`, khiến kết quả có thể không ổn định khi chạy sau 14:30.
- Kịch bản `W9-04` đạt các điều kiện kiểm thử trong phạm vi hiện tại nhưng kết quả gửi email ghi nhận `sent: false`. Vì vậy, chưa thể xác nhận chức năng gửi email hóa đơn qua SMTP thực tế đã thành công.

Phần công việc giai đoạn 1 được commit bằng tài khoản GitHub cá nhân `trantrongtan096` tại commit `0791dbb` ngày 07/12/2026, gồm 17 file thay đổi.

Ngày 08/12/2026, An tích hợp phần công việc này vào nhánh `develop` tại commit `352ec1f`, giữ nguyên lịch sử commit gốc và bổ sung thông tin đồng tác giả.

**Phối hợp hoàn thiện giai đoạn 2**

Sau khi các thực thể và migration thuộc Bước 0 được tích hợp, An và Tân tiếp tục phối hợp hoàn thiện các chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh.

Những nội dung được rà soát và kiểm chứng trong giai đoạn này gồm:

- Cơ chế phân quyền thuộc nhóm chức năng `PAYMENTS` tại các API quản lý ca thu ngân.
- Phạm vi truy cập dữ liệu theo doanh nghiệp và chi nhánh thông qua `ICurrentTenantService` và các cơ chế phân quyền liên quan.
- Việc đọc và ghi dữ liệu hồ sơ khách hàng từ bảng `GuestProfiles`.
- Cơ chế ghi nhật ký thao tác cấp lại và thu hồi mã PIN trong `SmartLockAccessLogs`.
- Cách xử lý dữ liệu đã che mã PIN trong truy vấn nhật ký và giao diện quản lý khóa phòng.
- Việc kết nối các thành phần giao diện với dịch vụ Backend tại `/payments`, `/guests` và `/rooms`.
- Tính tương ứng giữa hai file từ điển `operations.vi.ts` và `operations.en.ts`.
- Nội dung ba kịch bản Playwright bổ sung `W9-01`, `W9-02` và `W9-03`.

Kết quả kiểm thử thuộc phạm vi công việc phối hợp giai đoạn 2 được nhóm ghi nhận như sau:

| Hạng mục | Kết quả |
| :--- | :--- |
| Application.Tests | 206/206 PASS |
| WebApi.Tests | 8/8 PASS |
| Frontend Vitest | 102/102 PASS trên 8 file |

Phần công việc phối hợp được ghi nhận tại commit `1ab6aae`, do An thực hiện commit và có thông tin `Co-authored-by: Trần Trọng Tân`. Mã nguồn được tích hợp vào `develop` tại commit `7feaa16`.

Các kết quả kiểm thử này được trình bày riêng, không cộng vào tổng số bài kiểm thử CI của nhóm. Việc bổ sung đầy đủ năm kịch bản Playwright Tuần 09 vào mã nguồn cũng chưa đồng nghĩa với toàn bộ 17 kịch bản của Tuần 08 và Tuần 09 đã chạy thành công.

**Rà soát và chuẩn hóa báo cáo Tuần 07–08**

Ngoài phần công việc triển khai mã nguồn, em thực hiện rà soát báo cáo tiến độ, tài liệu giải trình và khai báo sử dụng AI của Tuần 07–08.

Các nội dung được điều chỉnh gồm văn phong báo cáo, thông tin đóng góp của các thành viên, số liệu kiểm thử và liên kết minh chứng. Phần công việc này được ghi nhận qua 23 commit cập nhật tài liệu trên nhánh `develop` trong khoảng ngày 01–04/12/2026.

Các commit tài liệu được phân biệt với commit triển khai mã nguồn giai đoạn 1 khi thống kê đóng góp cá nhân.

**Những nội dung chưa hoàn thành**

Các chức năng nghiệp vụ Tuần 09 đã được tích hợp vào mã nguồn chung. Tuy nhiên, việc nghiệm thu trên Staging vẫn cần tiếp tục thực hiện, bao gồm:

- Khắc phục lỗi phụ thuộc vào giờ nhận phòng cố định trong Flow 06.
- Kiểm thử lại toàn bộ 17 kịch bản Playwright của Tuần 08 và Tuần 09.
- Thực hiện các kịch bản Playwright yêu cầu xác thực trên Staging.
- Kiểm chứng chức năng gửi email hóa đơn qua SMTP thực tế.
- Nghiệm thu các chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh trên Staging.
- Kiểm thử chấp nhận người dùng đối với các nghiệp vụ lễ tân, thu ngân và buồng phòng.

AI hỗ trợ phân tích mã nguồn, triển khai chức năng, xây dựng các bài kiểm thử và tổng hợp tài liệu. Em chịu trách nhiệm rà soát phạm vi công việc, kiểm tra kết quả, ghi nhận những giới hạn còn tồn tại và các thay đổi được đưa vào nhánh cá nhân.

**Minh chứng:**

- [Commit 0791dbb – Công việc trên nhánh cá nhân giai đoạn 1](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb).
- [Commit 352ec1f – Tích hợp giai đoạn 1](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f).
- [Commit 1ab6aae – Phối hợp hoàn thiện giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [Commit 7feaa16 – Tích hợp giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).
- [Báo cáo cá nhân Trần Trọng Tân – Giai đoạn 1](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).
- [Báo cáo tiến độ chung Tuần 09](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md).

---

## 4. Tổng hợp kết quả kiểm thử và minh chứng

### 4.1. Kết quả kiểm thử theo từng mốc thực hiện

| Giai đoạn | Commit SHA | Backend | Frontend | Minh chứng |
| :--- | :--- | :---: | :---: | :--- |
| Mốc chốt Tuần 08 | `680ce83` | 994/994 | 849/849 (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |
| Kiểm thử cá nhân giai đoạn 1 của Tân | `0791dbb` | 1.065/1.065 | 922/922 (78 file) | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md) |
| Mốc chốt Tuần 09 | `283ec09` | 1.074/1.074 | 955/955 (81 file) | [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) |

Kết quả kiểm thử trong phạm vi từng phần công việc phối hợp được ghi nhận riêng:

| Thành viên phối hợp | Commit | Kết quả |
| :--- | :--- | :--- |
| An và Nguyên | `8f46375` | 67/67 bài Vitest, kiểm tra cú pháp JavaScript không phát hiện lỗi |
| An và Tân | `1ab6aae` | 206/206 Application.Tests, 8/8 WebApi.Tests và 102/102 Vitest trên 8 file |

Các số liệu trên không được cộng gộp vào kết quả CI tại mốc `283ec09`.

### 4.2. Kết quả triển khai và những nội dung chưa nghiệm thu

| Hạng mục | Kết quả |
| :--- | :--- |
| Triển khai VPS | 3/3 job thành công tại `main @ 82fd642` |
| Gemini trên Staging | Ba API sử dụng `gemini-3.5-flash-lite`, `isFallback: false` theo kết quả kiểm tra của nhóm |
| k6 Public Search – Load | Đạt các ngưỡng kiểm thử đã cấu hình |
| k6 Public Search – Stress | Chưa đạt ngưỡng p99 của API danh mục tỉnh |
| k6 SignalR | Chưa kiểm thử đầy đủ trên Staging |
| PDF có mã QR, SMTP và VietQR | Chưa nghiệm thu đầy đủ trên Staging |
| Playwright có xác thực | Chưa thực hiện đầy đủ trên Staging |

**Minh chứng chung:**

- [CI Run 48111831452 – Backend Tests](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452/job/147638651010).
- [CI Run 48111831452 – Frontend Tests](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452/job/147638650677).
- [CD Run 48126592681 – Rolling Deploy VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681/job/147693892123).
- [Báo cáo kiểm thử tải Load](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md).
- [Báo cáo kiểm thử tải Stress](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

---

## 5. Nhận xét về việc sử dụng AI

Trong Tuần 09, AI hỗ trợ nhóm phân tích mã nguồn, triển khai các chức năng mới, xử lý lỗi, xây dựng bài kiểm thử và tổng hợp tài liệu.

Các nội dung do AI hỗ trợ cần được kiểm tra lại để phù hợp với yêu cầu nghiệp vụ, cơ chế phân quyền, phạm vi truy cập dữ liệu và môi trường thực tế của hệ thống. Những chức năng chưa được kiểm chứng đầy đủ được ghi nhận rõ trong báo cáo để tiếp tục thực hiện ở Tuần 10.

Nhóm phân biệt phần công việc trên nhánh cá nhân, phần công việc phối hợp có thông tin đồng tác giả và kết quả kiểm thử sau khi tích hợp mã nguồn. Mỗi thành viên chịu trách nhiệm đối với phần công việc và nội dung khai báo AI của mình.

Các công cụ và model AI tại Ô 1 và Ô 2 được ghi nhận theo khai báo của từng thành viên, phục vụ quá trình phát triển đề tài. Riêng `gemini-3.5-flash-lite` là model được tích hợp trực tiếp vào hệ thống để hỗ trợ khách hàng.
