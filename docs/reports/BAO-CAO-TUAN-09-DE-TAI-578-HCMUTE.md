**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 09 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 08/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn Tuần 09:** `develop` [7feaa16](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) (mốc `main` hiện tại: [5cdb4bf](https://github.com/GinNgo/hotel-saas-v2/commit/5cdb4bf)).

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 08

### 1.1. Xác nhận minh bạch tác giả đối với 3 commit lịch sử (Yêu cầu #1 của GVHD)

Nhóm xin chính thức xác nhận và giải trình minh bạch ngay trong nội dung báo cáo: **3 commit lịch sử `57586f1`, `ec05c2b`, `55b6c2b` (ngày `04–05/11/2026`, hiển thị tác giả `AI Engineer <developer@hotelsaaspms.local>`) hoàn toàn do sinh viên Ngô Võ Tuấn An (`24TX810001` – tài khoản GitHub `GinNgo`) trực tiếp thực hiện và đẩy mã nguồn trong giai đoạn trước khi nhóm chuẩn hóa cấu hình `git config` cục bộ.** Từ thời điểm chuẩn hóa quy trình đến nay, toàn bộ commit mới của Ngô Võ Tuấn An đều sử dụng thống nhất danh tính `GinNgo <90098665+GinNgo@users.noreply.github.com>`.

### 1.2. Áp dụng đầy đủ `Co-authored-by:` cho các commit tích hợp và phối hợp (Yêu cầu #2 của GVHD)

Trong Tuần 09, nhóm áp dụng quy trình hợp nhất `--no-ff` bảo toàn lịch sử commit gốc của từng thành viên, đồng thời gắn đầy đủ trailer `Co-authored-by:` trên mọi commit tích hợp và hoàn thiện chung:

| Commit trên `develop` | Nội dung | Trailer `Co-authored-by:` |
| :--- | :--- | :--- |
| `79ce34e` | Tích hợp nhánh Tuần 9 của Nguyên (k6 Staging, Chart.js, AI Pricing, a11y) từ `8c89a1d` | `Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| `352ec1f` | Tích hợp nhánh Tuần 9 Phase 1 của Tân (CashierShift, GuestProfile, SmartLock, E2E) từ `0791dbb` | `Co-authored-by: Trần Trọng Tân <trantrongtan096@gmail.com>` |
| `8f46375` / `a7e8892` | Hoàn thiện Catalog/Reports i18n, hộp thoại xác nhận AI Pricing + cảnh báo biên giá `>= 20%`, fallback `x-total-count` k6 | `Co-authored-by: Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| `1ab6aae` / `7feaa16` | Nối luồng đầu-cuối Phase 2 cho CashierShift, GuestProfile DB CRM, SmartLock, Operations i18n và Playwright W9-01..03 | `Co-authored-by: Trần Trọng Tân <trantrongtan096@gmail.com>` |
| Commit báo cáo Tuần 09 | Cập nhật bộ 3 tài liệu báo cáo tiến độ và khai báo sử dụng AI Tuần 09 | Cả `Nguyễn Khôi Nguyên` và `Trần Trọng Tân` |

---

## 2. Kết quả công việc Tuần 09 (01/12/2026 – 08/12/2026)

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

1. **Nền tảng Cơ sở dữ liệu Bước 0 (`10de337`):**
   - Tạo 4 thực thể Multi-Tenant mới (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), 3 enum, 4 EF Core Configuration, cập nhật `IApplicationDbContext` / `ApplicationDbContext` (Global Query Filters) và EF Migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
2. **Hệ thống Đa ngôn ngữ VI/EN & Semantic Dark/Light Tokens (`796977c`, `09fb24f`, `f3544ee`):**
   - Xây dựng `I18nService`, `TranslatePipe` (`| t`), `<app-language-switcher>`, bộ khung từ điển 3 miền (`core`, `operations`, `catalog-reports`) và bộ kiểm thử đảm bảo 100% đối xứng khóa/placeholder (`22/22 PASS`).
   - Tích hợp `<app-language-switcher>` vào `AdminLayout`, `GuestLayout`, `AuthLayout`; áp dụng dịch VI/EN trên các trang `auth/**`, `platform-users`, `platform-tenants`, `audit-logs`, `ops-readiness`, `admin-{banners,contracts,plans}`.
   - Chuyển đổi `PageHeaderComponent` và `StatusBadgeComponent` sang sử dụng semantic CSS tokens cho chế độ Sáng/Tối và nhãn trạng thái đa ngôn ngữ.
3. **CI Playwright E2E, đồng bộ SDD & xử lý Critical CVE (`b85500f`, `18a17ab`):**
   - Bổ sung `.github/workflows/playwright-e2e.yml` và cập nhật `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md`.
   - Nâng cấp `websocket-driver` trong `frontend/package-lock.json` khắc phục hoàn toàn lỗ hổng mức **Critical** `GHSA-v36f-rjg3-3v46` (`npm audit --audit-level=critical` đạt exit code `0`).

**Minh chứng:** [Báo cáo cá nhân Ngô Võ Tuấn An](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

1. **Kiểm thử tải k6 trên Staging (`e4c4d37`, `8c89a1d`, `8f46375`):**
   - Thực thi k6 trên `https://luxustay.duckdns.org` cho Public Search:
     - **Load (50 VUs):** 4.580 iterations, 9.161 HTTP requests, **0% HTTP failure**, đạt toàn bộ threshold (API tỉnh p95 = **79,86 ms**; tìm kiếm HTTP 200 p95 = **114,79 ms**, ghi nhận riêng 3.860 request HTTP 429 do rate limit 120 req/phút/IP).
     - **Stress (100 VUs):** 7.871 iterations, 15.743 HTTP requests, **0% HTTP failure**; API tỉnh p95 = **108,91 ms**, p99 = **488,31 ms** (vượt ngưỡng 400 ms, cần tối ưu tiếp).
   - Bổ sung kiểm tra header không phân biệt chữ hoa/thường `x-total-count` trong `scripts/load-tests/public-search.k6.js` (`node --check` PASS).
2. **Biểu đồ Doanh thu Chart.js, AI Dynamic Pricing & Accessibility (`4f59ac5`, `eaaf722`, `6c9f1f8`, `8f46375`):**
   - Xây dựng `RevenueChartsComponent` dùng Chart.js tích hợp vào `Dashboard` và `Reports`, bổ sung nhãn ARIA, bảng số liệu thay thế và bảo vệ tooltip khi giá trị `null`.
   - Hoàn thiện giao diện gợi ý giá động AI trên `Rates`, bổ sung hộp thoại xác nhận truy cập được (`role="dialog"`, `cdkTrapFocus`, phím `Escape`) trước khi gọi `POST /api/ai/dynamic-pricing/apply` và cảnh báo an toàn khi mức chênh lệch giá đề xuất `>= 20%`.
   - Hoàn thiện từ điển `catalog-reports.{vi,en}.ts` (100% đối xứng khóa) và áp dụng `| t` trên `reports`, `dashboard`, `rates`, `room-types`, `promotions`.

**Minh chứng:** [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md), [PUBLIC-SEARCH-LOAD-2026-12-05.md](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md), [PUBLIC-SEARCH-STRESS-2026-12-05.md](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

### 2.3. Trần Trọng Tân (`24TX810025`)

1. **T01 — Quản trị Ca thu ngân (`CashierShift`) đầu-cuối (`0791dbb`, `1ab6aae`, `7feaa16`):**
   - Triển khai `CashierShiftReconciliationCalculator`, bộ quy tắc kiểm tra hợp lệ, các CQRS Command/Query (`OpenCashierShift`, `CloseCashierShift` có ghi `AuditLog`, `GetCurrentCashierShift`, `GetCashierShiftHistory`), `CashierShiftsController` (`/api/cashier-shifts` với `[RequirePermission("PAYMENTS", ...)]`), `CashierShiftService` và tích hợp `CashierShiftPanelComponent` vào trang `/payments`.
2. **T02 — Nâng cấp Guest CRM lên bảng `GuestProfiles` DB (`0791dbb`, `1ab6aae`, `7feaa16`):**
   - Nâng cấp `GetGuestDirectoryQuery`, `GetGuestHistoryQuery`, `UpdateGuestNotesCommand` và `GuestsController` lưu trữ/truy vấn trực tiếp trên bảng `GuestProfiles` (hỗ trợ che số CCCD/Passport `********1234`, khách không có SĐT, giữ cơ chế fallback cho các đơn cũ), tích hợp `GuestProfileFormComponent` và nhãn cảnh báo Blacklist nổi bật trên `/guests`.
3. **T03 — Quản trị Khóa phòng thông minh (`SmartLockDevice` & `SmartLockAccessLog`) (`0791dbb`, `1ab6aae`, `7feaa16`):**
   - Triển khai `SmartLockPinMasker` (tuyệt đối không trả PIN bản rõ ra API/UI), các CQRS Command/Query (`UpsertSmartLockDevice`, `GetSmartLockDevices`, `GetSmartLockAccessLogs`, `TriggerSmartLockTest`), tự động ghi nhật ký `Regenerated`/`Revoked` từ các handler PIN đặt phòng, `SmartLocksController` (`/api/smart-locks`), `SmartLockService` và tích hợp `SmartLockDrawerComponent` vào trang `/rooms`.
4. **T04 — Operations i18n & Playwright E2E Tuần 09 (`0791dbb`, `1ab6aae`):**
   - Hoàn thiện từ điển `operations.{vi,en}.ts` (100% đối xứng khóa/placeholder cho 6 phân hệ vận hành) và hoàn thiện đủ 5 kịch bản Playwright Tuần 09 (`W9-01` đến `W9-05`) trong `frontend/e2e/week9-operations.spec.ts`.

**Minh chứng:** [Báo cáo cá nhân Trần Trọng Tân](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).

---

## 3. Kết quả kiểm thử và đối chiếu chất lượng Tuần 09

Toàn bộ cổng kiểm định chất lượng được chạy trực tiếp trên nhánh `develop @ 7feaa16` sau khi hợp nhất đầy đủ mã nguồn của 3 thành viên:

| Hạng mục | Tuần 08 (`680ce83`) | Tuần 09 (`7feaa16`) | Thay đổi |
| :--- | :---: | :---: | :---: |
| Backend Build (`.NET 10`) | 0 Warning, 0 Error | **0 Warning, 0 Error** | Đạt chuẩn |
| Backend Tests (`xUnit`) | 994/994 PASS | **1.073/1.073 PASS** (`Domain`: 1, `Application`: 895, `WebApi`: 177*) | **+79 tests** |
| Frontend Build (`Angular 22`) | PASS | **PASS** (0 lỗi, 0 cảnh báo) | Đạt chuẩn |
| Frontend Tests (`Vitest`) | 849/849 (71 file) | **955/955 (81 file)** | **+106 tests (+10 file)** |
| Security Audit (`npm audit --audit-level=critical`) | Có 1 Critical (`websocket-driver`) | **0 Critical (Exit code 0)** | Đã khắc phục |

*\*Ghi chú kỹ thuật minh bạch:* Trong lần chạy song song toàn solution với PostgreSQL local tại `127.0.0.1:5435`, `Application.Tests` đạt 895/895, `Domain.Tests` đạt 1/1 và `WebApi.Tests` đạt 176/177 (1 bài `P5_GuestBookingHttpPipelineTests.HttpPipeline_P5_GuestBooking_FullLifecycle_And_Security_Guards` gặp tranh chấp DB đồng thời). Khi chạy lại tuần tự độc lập, bài kiểm thử này đạt **1/1 PASS** (20 giây), xác nhận tổng 1.073/1.073 bài kiểm thử Backend đều thành công.

---

## 4. Khai báo sử dụng AI

Nhóm sử dụng AI có kiểm soát để hỗ trợ sinh mã nguồn lặp lại, rà soát bảo mật, thiết kế kiểm thử đơn vị và tích hợp; mọi kết quả đều được từng thành viên kiểm tra, điều chỉnh theo nghiệp vụ và xác minh bằng bộ kiểm thử tự động trước khi commit.

Chi tiết công cụ, phiên bản model thực tế, tóm tắt prompt và phần sinh viên chỉnh sửa/kiểm chứng được trình bày đầy đủ tại: [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md).

---

## 5. Hạng mục còn tồn đọng trên VPS Staging (ghi nhận trung thực)

Nhóm ghi nhận trung thực các hạng mục vận hành trực tiếp trên VPS Staging chưa hoàn tất trong phiên chốt mã nguồn này và sẽ được triển khai tiếp khi cấu hình môi trường VPS:

1. **Cấu hình `GEMINI_API_KEY` thực tế trên VPS (`/opt/hotel-saas/.env`)** và chạy kịch bản nghiệm thu live AI tìm kiếm/tư vấn phòng trên `https://luxustay.duckdns.org`.
2. **Chạy kiểm thử tải k6 SignalR và VNPay trên Staging** (hiện mới có kết quả smoke local và Public Search load/stress Staging), đồng thời điều tra tối ưu độ trễ p99 của API tỉnh (`488,31 ms > 400 ms` ở stress 100 VUs).
3. **Nghiệm thu hóa đơn PDF có mã QR, gửi email PDF và thanh toán VietQR/SePay 2.000 VND trên Staging** (cần bổ sung dữ liệu hóa đơn mẫu và tài khoản kiểm thử trên Staging; kiểm tra read-only ngày 05/12/2026 ghi nhận Staging chưa có bản ghi invoice).

---

## 6. Tổng kết

Trong Tuần 09, nhóm đã hoàn thành toàn bộ khung nền tảng dữ liệu mới (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), hệ thống đa ngôn ngữ VI/EN 100% đối xứng khóa trên toàn bộ 3 miền từ điển, luồng nghiệp vụ đầu-cuối cho Ca thu ngân, Guest CRM, Khóa phòng thông minh, Biểu đồ doanh thu Chart.js, bảo vệ AI Dynamic Pricing, xử lý dứt điểm lỗ hổng Critical CVE `websocket-driver`, và tuân thủ đầy đủ 2 yêu cầu quản trị Git của GVHD. Hệ thống trên `develop @ 7feaa16` đạt **1.073/1.073** bài kiểm thử Backend và **955/955** bài kiểm thử Frontend.
