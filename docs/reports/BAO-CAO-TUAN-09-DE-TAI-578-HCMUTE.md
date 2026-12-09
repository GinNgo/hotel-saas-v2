**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 09 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn & triển khai Tuần 09:** `develop` [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642) ([PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) đã merge, [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452), [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681)); bộ tài liệu báo cáo & khai báo AI chốt Tuần 09 được cập nhật tiếp trên `develop` (`1d0ef89`, `0c7cf95` và bản đối soát chốt) và đồng bộ lên `main`.

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện 3 yêu cầu của giảng viên hướng dẫn từ Tuần 08

### 1.1. Xác nhận minh bạch tác giả đối với 3 commit lịch sử (Yêu cầu #1 của GVHD)

Nhóm xin chính thức xác nhận ngay trong thân báo cáo: **3 commit ngày `04–05/11/2026` đứng tên `AI Engineer <developer@hotelsaaspms.local>` (`57586f1`, `ec05c2b`, `55b6c2b`) hoàn toàn do sinh viên Ngô Võ Tuấn An (`24TX810001` – tài khoản GitHub `GinNgo`) trực tiếp thực hiện và đẩy mã nguồn** trước khi nhóm chuẩn hóa cấu hình `git config` cục bộ. Từ ngày `08/12/2026`, toàn bộ commit mới của Ngô Võ Tuấn An sử dụng thống nhất danh tính `GinNgo <90098665+GinNgo@users.noreply.github.com>` *(riêng 8 commit ngày `01–03/12/2026` phát sinh trước thời điểm chuẩn hóa vẫn hiển thị `Tuan An <ngovotuananh@gmail.com>`)*.

### 1.2. Áp dụng đầy đủ `Co-authored-by:` và thống kê commit trên `develop` (Yêu cầu #2 của GVHD)

Trong Tuần 09, nhóm áp dụng quy trình hợp nhất `--no-ff` bảo toàn nguyên vẹn tác giả gốc trên nhánh cá nhân, đồng thời gắn đầy đủ trailer `Co-authored-by:` trên **10 commit** tích hợp, đồng hoàn thiện Phase 2 và chốt báo cáo chung trên `develop`:

| Commit trên `develop` | Nội dung | Trailer `Co-authored-by:` |
| :--- | :--- | :--- |
| `79ce34e` | Tích hợp nhánh cá nhân Tuần 09 của Nguyên (`e4c4d37`..`8c89a1d`) | `Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| `352ec1f` | Tích hợp nhánh cá nhân Tuần 09 Phase 1 của Tân (`0791dbb`) | `Co-authored-by: Trần Trọng Tân <trantrongtan096@gmail.com>` |
| `8f46375` / `a7e8892` | Đồng hoàn thiện sau Bước 0: Catalog/Reports i18n, hộp thoại xác nhận AI Pricing (`>= 20%`), fallback `x-total-count` k6 | `Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| `1ab6aae` / `7feaa16` | Đồng hoàn thiện sau Bước 0: Phase 2 CashierShift, GuestProfile DB CRM, SmartLock, Operations i18n và Playwright `W9-01..03` | `Co-authored-by: Trần Trọng Tân <trantrongtan096@gmail.com>` |
| `da7ae18`, `1d0ef89`, `0c7cf95` và bản đối soát chốt | Tổng hợp, đối soát và hoàn thiện bộ báo cáo tiến độ & khai báo sử dụng AI Tuần 09 | `Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` và `Co-authored-by: Trần Trọng Tân <trantrongtan096@gmail.com>` |

Thống kê các commit trong khoảng `01/12/2026 – 09/12/2026` trên nhánh `develop` (**không tính merge commit**):

| Thành viên | Số lượng commit | Chi tiết đóng góp theo lịch sử `git log` |
| :--- | :---: | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | **20** | 8 commit `01–03/12` (`Tuan An`: lọc fixture k6, UX đặt phòng, media/test TZ) + 12 commit `08–09/12` (`GinNgo`: DB Foundation, Core i18n, Playwright CI/SDD, vá Critical CVE, kích hoạt `gemini-3.5-flash-lite`, phối hợp nối Phase 2 có `Co-authored-by:` và chốt báo cáo Tuần 09). |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | **5** | 5 commit `05/12` (`KhoiNguyen`: `e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d` — k6 Staging Public Search, Chart.js, AI Pricing, a11y và báo cáo cá nhân Tuần 09). |
| **Trần Trọng Tân** (`24TX810025`) | **24** | 23 commit `01–04/12` (`Trần Trọng Tân`: rà soát/chuẩn hóa bộ báo cáo và khai báo AI Tuần 07–08) + 1 commit `07/12` (`Tan`: `0791dbb` — toàn bộ Phase 1 Tuần 09 gồm 17 file, 76 unit tests mới và báo cáo cá nhân Tuần 09). |
| **Tổng cộng** | **49** | Không bao gồm các merge commit (`--no-merges`); tổng số commit có `Co-authored-by:` trên `develop` là **10**. |

### 1.3. Đối chiếu 3 hạng mục nhóm tự khai từ Tuần 08 (Yêu cầu #3 của GVHD)

| Hạng mục tự khai từ Tuần 08 | Trạng thái Tuần 09 | Bằng chứng đối chiếu thực tế |
| :--- | :---: | :--- |
| **1. Cấu hình `GEMINI_API_KEY` & kiểm chứng AI live trên Staging** | **Hoàn thành (100%)** | Đã nạp `GEMINI_API_KEY` vào GitHub Secrets, nâng mặc định `gemini-3.5-flash-lite` (`283ec09`), deploy lên `main @ 82fd642` ([CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681)). Kiểm chứng trực tiếp ngày `09/12/2026` trên `https://luxustay.duckdns.org`: cả 3 API `/api/ai/{smart-search,concierge,chat}` trả `HTTP 200`, `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`. |
| **2. Chạy k6 `load`/`stress` trên Staging** | **Đạt phần Public Search; SignalR/VNPay chuyển Tuần 10** | Đã chạy thực tế trên Staging cho Public Search: `load` 50 VUs đạt toàn bộ threshold (`p95 = 79,86 ms` API tỉnh, `114,79 ms` tìm kiếm `200`); `stress` 100 VUs API tỉnh `p99 = 488,31 ms` (vượt ngưỡng `400 ms`, đã ghi rõ trong `PUBLIC-SEARCH-STRESS-2026-12-05.md`). Load/stress SignalR & VNPay trên Staging chuyển sang ưu tiên P0 đầu Tuần 10. |
| **3. Đối soát hóa đơn PDF QR / Email SMTP / VietQR trên Staging** | **Chưa hoàn tất (chuyển P0 Tuần 10)** | Truy vấn read-only PostgreSQL Staging ngày `05/12/2026` xác nhận có `15` reservations, `6` payments nhưng **chưa có bản ghi `Invoices`** làm fixture và chưa cấp tài khoản kiểm thử xác thực; chưa nghiệm thu PDF QR / Email SMTP / VietQR `2.000 ₫` trên Staging. |

---

## 2. Kết quả công việc Tuần 09 (01/12/2026 – 09/12/2026)

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

1. **Ổn định trải nghiệm B2C & làm sạch dữ liệu test k6 đầu tuần (`4e4f18d`, `114ba4b`, `a2707b2`, `e327407`, `e0459fe`, `a9ae747`, `994ee3f`, `3d00abb`):**
   - Lọc và dọn các cơ sở dữ liệu kiểm thử k6 cũ khỏi kênh đặt phòng công khai B2C (`a2707b2`, `a9ae747`), bổ sung bộ lọc bán kính/bản đồ OpenStreetMap, sửa lỗi múi giờ Việt Nam trong test công nợ (`114ba4b`) và tối ưu bố cục mobile/facets.
2. **Nền tảng Cơ sở dữ liệu Bước 0 (`10de337`):**
   - Tạo 4 thực thể Multi-Tenant mới (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), 3 enum, 4 EF Core Configuration, cập nhật `IApplicationDbContext` / `ApplicationDbContext` (Global Query Filters) và EF Migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
3. **Hệ thống Đa ngôn ngữ VI/EN & Semantic Dark/Light Tokens (`796977c`, `09fb24f`, `f3544ee`):**
   - Xây dựng `I18nService`, `TranslatePipe` (`| t`), `<app-language-switcher>`, bộ khung từ điển 3 miền (`core`, `operations`, `catalog-reports`) và bộ kiểm thử đảm bảo 100% đối xứng khóa/placeholder (`22/22 PASS`).
   - Tích hợp `<app-language-switcher>` vào `AdminLayout`, `GuestLayout`, `AuthLayout`; áp dụng dịch VI/EN trên các trang `auth/**`, `platform-users`, `platform-tenants`, `audit-logs`, `ops-readiness`, `admin-{banners,contracts,plans}`.
   - Chuyển đổi `PageHeaderComponent` và `StatusBadgeComponent` sang sử dụng semantic CSS tokens cho chế độ Sáng/Tối và nhãn trạng thái đa ngôn ngữ.
4. **CI Playwright E2E, đồng bộ SDD & xử lý Critical CVE (`b85500f`, `18a17ab`):**
   - Bổ sung `.github/workflows/playwright-e2e.yml` và cập nhật `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md`.
   - Nâng cấp `websocket-driver` trong `frontend/package-lock.json` khắc phục hoàn toàn lỗ hổng mức **Critical** `GHSA-v36f-rjg3-3v46` (`npm audit --audit-level=critical` đạt exit code `0`).
5. **Cấu hình `GEMINI_API_KEY` trên GitHub Secrets, nâng mặc định `gemini-3.5-flash-lite` (`283ec09`) & kiểm chứng live Staging (`main @ 82fd642`):**
   - Cập nhật `GeminiAiClient.cs`, `GeminiOptions.cs`, `appsettings.json`, `docker-compose.staging*.yml` và `vps-rolling-update.sh` để hỗ trợ mặc định `gemini-3.5-flash-lite` (chỉ gửi `thinkingConfig` cho dòng `gemini-2.5-*`, tránh lỗi `HTTP 400` trên dòng `gemini-3.*`), bổ sung test tương thích ngược `GenerateStructuredJsonAsync_Gemini25ModelIncludesZeroThinkingBudget`.
   - Nạp `GEMINI_API_KEY` vào GitHub Repository Secrets, merge [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) (`develop -> main @ 82fd642`), chạy [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) thành công 3/3 jobs và kiểm chứng live `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`.

**Minh chứng:** [Báo cáo cá nhân Ngô Võ Tuấn An](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

#### (a) Phần đóng góp trực tiếp trên nhánh cá nhân (`e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d` — hợp nhất vào `develop` qua `79ce34e`)
1. **Kiểm thử tải k6 Public Search trên Staging (`e4c4d37`, `8c89a1d`):**
   - Chạy thực tế trên `https://luxustay.duckdns.org`:
     - **Load (50 VUs):** 4.580 iterations, 9.161 HTTP requests, **0% HTTP failure**, đạt toàn bộ threshold (API tỉnh p95 = **79,86 ms**; tìm kiếm HTTP 200 p95 = **114,79 ms**, ghi nhận riêng 3.860 request HTTP 429 do rate limit 120 req/phút/IP).
     - **Stress (100 VUs):** 7.871 iterations, 15.743 HTTP requests, **0% HTTP failure**; API tỉnh p95 = **108,91 ms**, p99 = **488,31 ms** (vượt ngưỡng 400 ms, mã thoát 99, cần tối ưu tiếp).
2. **Biểu đồ Doanh thu Chart.js, AI Dynamic Pricing & Accessibility (`4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d`):**
   - Xây dựng `RevenueChartsComponent` dùng Chart.js tích hợp vào `Dashboard` và `Reports`, bổ sung nhãn ARIA, bảng số liệu thay thế và sửa lỗi tooltip khi giá trị `null`.
   - Thêm panel gợi ý giá động AI và thao tác áp dụng trên `Rates`; cải thiện ARIA/focus trên các màn hình thuộc phạm vi. *(Ghi nhận trung thực trong báo cáo cá nhân ngày `05/12/2026`: tại thời điểm push nhánh cá nhân, nhánh đang ở trạng thái **hoàn thành một phần**, chưa có thư mục `core/i18n/` do Bước 0 Foundation chưa merge, chưa có biên bản WCAG 2.1 AA và chưa có invoice fixture trên Staging).*

#### (b) Phần đồng hoàn thiện sau Bước 0 Foundation (`8f46375` / merge `a7e8892` — tác giả tích hợp `GinNgo`, `Co-authored-by: Nguyễn Khôi Nguyên`)
- Sau khi Bước 0 `core/i18n` được hợp nhất, An phối hợp cùng Nguyên nối tiếp các mục còn thiếu trên phạm vi của Nguyên: hoàn thiện từ điển đối xứng `catalog-reports.{vi,en}.ts` và áp dụng `| t` trên `reports`, `dashboard`, `rates`, `room-types`, `promotions`; bổ sung hộp thoại xác nhận truy cập được (`role="dialog"`, `cdkTrapFocus`, phím `Escape`) và cảnh báo an toàn khi chênh lệch giá đề xuất `>= 20%` trên `Rates`; bổ sung kiểm tra header `x-total-count` không phân biệt hoa/thường trong `public-search.k6.js` (`node --check` PASS, `67/67` Vitest trong phạm vi PASS).

**Minh chứng:** [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md), [PUBLIC-SEARCH-LOAD-2026-12-05.md](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md), [PUBLIC-SEARCH-STRESS-2026-12-05.md](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

### 2.3. Trần Trọng Tân (`24TX810025`)

#### (a) Phần đóng góp trực tiếp trên nhánh cá nhân (`0791dbb` — hợp nhất vào `develop` qua `352ec1f`) và chuẩn hóa báo cáo Tuần 07–08 (`01–04/12`)
1. **Phase 1 — Chuẩn bị độc lập Foundation (`0791dbb`, `17` file, `76` unit tests mới):**
   - **T01 CashierShift:** Xây dựng `CashierShiftReconciliationCalculator`, `CashierShiftValidationRules` (`14/14` xUnit) và `CashierShiftPanelComponent` (`4/4` Vitest).
   - **T02 GuestProfile CRM:** Xây dựng `GuestProfileValidationRules` hỗ trợ khách không SĐT và che CCCD/Passport `********1234` (`14/14` xUnit), cùng `GuestProfileFormComponent` (`4/4` Vitest).
   - **T03 SmartLock Admin:** Xây dựng `SmartLockPinMasker` + `SmartLockDeviceValidationRules` chặn tuyệt đối PIN bản rõ (`36/36` xUnit) và `SmartLockDrawerComponent` (`4/4` Vitest).
   - **T04 Operations i18n, Mobile `375×812` & Playwright E2E:** Kiểm toán `1.143` chuỗi UI trên `26` file, chuẩn bị draft `353` cặp khóa VI/EN đối xứng `100%`, xác minh Mobile `375×812` đạt `0px` tràn ngang trên `6/6` tuyến, và tạo `frontend/e2e/week9-operations.spec.ts` với `W9-04`, `W9-05` (`2/2 PASS`). *(Ghi nhận trung thực trong báo cáo cá nhân ngày `07/12/2026`: nhánh bàn giao lần 1 ở trạng thái `PARTIAL — PREPARATION COMPLETED, WAITING FOR FOUNDATION`, đạt `1.065/1.065` BE và `922/922` FE Vitest trên nhánh cá nhân).*
2. **Chuẩn hóa tài liệu đối soát Tuần 07–08 (`01–04/12/2026`, `23` commit trên `develop`):** Rà soát, chỉnh sửa chi tiết và đối chiếu minh chứng các file báo cáo & khai báo AI Tuần 07–08 trước khi nộp GVHD.

#### (b) Phần đồng hoàn thiện Phase 2 sau Bước 0 Foundation (`1ab6aae` / merge `7feaa16` — tác giả tích hợp `GinNgo`, `Co-authored-by: Trần Trọng Tân`)
- Sau khi Bước 0 DB & `core/i18n` lên `develop`, An phối hợp cùng Tân nối đầu-cuối toàn bộ Phase 2 trên nền tảng Phase 1 của Tân: triển khai CQRS Command/Query/Validator và Thin Controllers (`CashierShiftsController` `[RequirePermission("PAYMENTS", ...)]`, nâng cấp `GuestsController` đọc/ghi bảng `GuestProfiles`, `SmartLocksController` tự động ghi `SmartLockAccessLogs` từ `Regenerate/RevokeSmartLockPin`), kết nối `CashierShiftService`, `GuestService`, `SmartLockService` và 3 component vào `/payments`, `/guests`, `/rooms`, đưa từ điển vào `operations.{vi,en}.ts` (100% đối xứng khóa) và bổ sung 3 kịch bản Playwright `W9-01`, `W9-02`, `W9-03` (`206/206` Application.Tests & `8/8` WebApi.Tests thuộc phạm vi, `102/102` Vitest trên 8 file spec PASS).

**Minh chứng:** [Báo cáo cá nhân Trần Trọng Tân](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).

---

## 3. Kết quả kiểm thử, đối chiếu chất lượng và kiểm chứng Staging live Tuần 09

### 3.1. Đối chiếu Build & Kiểm thử tự động (Tuần 08 vs Tuần 09)

Toàn bộ cổng kiểm định chất lượng được xác nhận qua [CI Pipeline Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) trên GitHub Actions tại mốc `develop @ 283ec09` và triển khai live tại `main @ 82fd642`:

| Hạng mục | Tuần 08 (`680ce83`) | Tuần 09 (`283ec09` / `82fd642`) | Thay đổi |
| :--- | :---: | :---: | :---: |
| Backend Build (`.NET 10`) | 0 Warning, 0 Error | **0 Warning, 0 Error** | Đạt chuẩn |
| Backend Tests (`xUnit` — CI `48111831452`) | 994/994 PASS | **1.074/1.074 PASS** (`Domain`: 1, `Application`: 896, `WebApi`: 177) | **+80 tests** |
| Frontend Build (`Angular 22`) | PASS | **PASS** (0 lỗi, 0 cảnh báo) | Đạt chuẩn |
| Frontend Tests (`Vitest` — CI `48111831452`) | 849/849 (71 file) | **955/955 (81 file)** | **+106 tests (+10 file)** |
| Security Audit (`npm audit --audit-level=critical`) | Có 1 Critical (`websocket-driver`) | **0 Critical (Exit code 0)** | Đã khắc phục |
| Staging Deploy & Gemini Live (`luxustay.duckdns.org`) | Chưa cấu hình key (`rule-fallback`) | **`gemini-3.5-flash-lite` (`isFallback: false`)** qua [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) | Hoàn thành |

### 3.2. Kết quả kiểm chứng trực tiếp trên Staging (`https://luxustay.duckdns.org`, đo ngày `09/12/2026`)

| Đường dẫn kiểm chứng | Phương thức | HTTP Status | Kết quả thực tế xác nhận |
| :--- | :---: | :---: | :--- |
| `/health` | `GET` | **200** | Dịch vụ API hoạt động ổn định |
| `/health/ready` | `GET` | **200** | Kết nối PostgreSQL 17 sẵn sàng (`database: connected`) |
| `/metrics` | `GET` | **403** | Caddy tiếp tục chặn truy cập công khai |
| `/swagger` | `GET` | **403** | Caddy tiếp tục chặn truy cập công khai |
| `/api/metrics` | `GET` | **401** | Yêu cầu xác thực nội bộ |
| `/api/swagger` | `GET` | **401** | Yêu cầu xác thực nội bộ |
| `/api/ai/smart-search` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |
| `/api/ai/concierge` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |
| `/api/ai/chat` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |

---

## 4. Khai báo sử dụng AI

Nhóm sử dụng AI có kiểm soát để hỗ trợ sinh mã nguồn lặp lại, rà soát bảo mật, thiết kế kiểm thử đơn vị và tích hợp; mọi kết quả đều được từng thành viên kiểm tra, điều chỉnh theo nghiệp vụ và xác minh bằng bộ kiểm thử tự động trước khi commit.

Chi tiết công cụ, phiên bản model thực tế (đồng bộ với nhật ký `docs/ai-usage-log/ai-usage-log.md` và báo cáo cá nhân), tóm tắt prompt và phần sinh viên chỉnh sửa/kiểm chứng được trình bày đầy đủ tại: [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) (bản điền form: [KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt](KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt)).

---

## 5. Hạng mục còn tồn đọng trên Staging & Kế hoạch Tuần 10

### 5.1. Các hạng mục tồn đọng từ Tuần 09 chuyển sang ưu tiên P0 đầu Tuần 10

1. **Hoàn thiện kiểm thử tải k6 SignalR, VNPay và tối ưu Stress API tỉnh trên Staging:** Chạy đủ mức `load` và `stress` cho SignalR & VNPay/Webhook trên `https://luxustay.duckdns.org`, chạy `public-search.k6.js` với `AI_SMART_SEARCH=true` cùng `gemini-3.5-flash-lite`, điều tra tối ưu `GET /api/locations/provinces` (hiện `p99 = 488,31 ms > 400 ms` ở stress 100 VUs), cập nhật `BENCHMARK-SIGNALR-VNPAY-REPORT.md` và chốt mốc `Q-03` (`KPI-04 <= 300 ms` gắn tải chuẩn `load` 50 VUs).
2. **Khởi tạo fixture hóa đơn + tài khoản test Staging để đối soát tài chính & Playwright E2E xác thực:** Tạo dữ liệu hóa đơn mẫu và tài khoản kiểm thử trên Staging; đối soát thực tế xuất PDF có mã QR (`QRCoder`), gửi email PDF SMTP (`sent === true`), giao dịch VietQR `2.000 ₫` / webhook SePay khớp bảng `Payments` & `Reservations` (chốt `Q-02`); chạy Playwright E2E có xác thực trên Staging và kích hoạt xanh workflow `.github/workflows/playwright-e2e.yml`.

### 5.2. Tóm tắt Kế hoạch Tuần 10 (NFR, Bảo mật tổng thể, DR & Nghiệm thu bảo vệ)

| Thành viên | Nhiệm vụ chính Tuần 10 |
| :--- | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | Cấp fixture hóa đơn + tài khoản test Staging & kích hoạt xanh `.github/workflows/playwright-e2e.yml`; vá nhóm advisory npm `high` (`ws`, `vite`, `@grpc/grpc-js`), chạy OWASP ZAP Baseline lên Staging; diễn tập Backup/Restore PostgreSQL 17 (`pg_dump`/`pg_restore`, đo RTO/RPO); xử lý dứt điểm nhánh bảo toàn `593e83b`, chuẩn hóa Demo Seed Data 1 chạm, Code Freeze v2.0 & khung báo cáo/slide bảo vệ. |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | Tối ưu cache API tỉnh (`p99 < 400 ms` stress), chạy k6 `load`/`stress` SignalR, VNPay & `AI_SMART_SEARCH=true` trên Staging; hoàn tất đối soát PDF QR, Email PDF SMTP & VietQR `2.000 ₫`/SePay trên Staging; lập biên bản kiểm toán WCAG 2.1 AA đầy đủ & tổng hợp khảo sát SUS phần khách/báo cáo. |
| **Trần Trọng Tân** (`24TX810025`) | Sửa lỗi phụ thuộc giờ ở `core-flows.spec.ts:177` (`checkInTime = '14:00'`), chạy xanh trọn bộ `17` kịch bản Playwright (`12 W8 + 5 W9`) và thực thi Playwright E2E xác thực trên Staging; nghiệm thu UAT 3 vai trò vận hành (Lễ tân, Buồng phòng mobile `375px`, Thu ngân ca/hoàn tiền) + đo KPI-01/KPI-02; thu thập phiếu khảo sát SUS nhóm nhân viên vận hành. |

Chi tiết phân công, danh sách file tách biệt và prompt giao việc được lưu tại: [KE-HOACH-CHI-TIET-TUAN-10.md](../team/KE-HOACH-CHI-TIET-TUAN-10.md) và [GIAO-VIEC-VA-PROMPT-TUAN-10.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-10.txt).

---

## 6. Tổng kết

Trong Tuần 09, nhóm đã hoàn thành đầy đủ 2 yêu cầu quản trị Git của GVHD (xác nhận minh bạch 3 commit `04–05/11` và gắn `Co-authored-by:` trên 10 commit tích hợp/phối hợp), hoàn thiện khung DB Bước 0 (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), hệ thống đa ngôn ngữ VI/EN 100% đối xứng khóa trên cả 3 miền từ điển, luồng nghiệp vụ đầu-cuối cho Ca thu ngân, Guest CRM, Khóa phòng thông minh, Biểu đồ doanh thu Chart.js, bảo vệ AI Dynamic Pricing, khắc phục lỗ hổng Critical CVE `websocket-driver`, và kích hoạt nghiệm thu live `gemini-3.5-flash-lite` trên Staging (`main @ 82fd642`). Hệ thống tại `develop @ 283ec09` đạt **1.074/1.074** bài kiểm thử Backend và **955/955** bài kiểm thử Frontend trên CI; 2 nhóm tồn đọng Staging còn lại (`k6` SignalR/VNPay & fixture hóa đơn PDF/Email/VietQR) đã được phân công rõ vào ưu tiên P0 đầu Tuần 10.
