**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO CÁ NHÂN TUẦN 09 — NGÔ VÕ TUẤN AN

- **Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)
- **Sinh viên thực hiện:** Ngô Võ Tuấn An (Nhóm trưởng) — MSSV `24TX810001`
- **Tài khoản GitHub:** [GinNgo](https://github.com/GinNgo) (`90098665+GinNgo@users.noreply.github.com`)
- **Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)
- **Thời gian báo cáo:** 01/12/2026 – 09/12/2026
- **Mốc mã nguồn chốt Tuần 09:** `develop @ 283ec09`, `main @ 82fd642` ([PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48), [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452), [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681); nhánh bảo toàn giao diện thử nghiệm: `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`)

---

## 1. Tóm tắt phạm vi công việc Tuần 09

Trong Tuần 09, em đảm nhiệm vai trò nhóm trưởng và triển khai các hạng mục nền tảng (Bước 0), khung đa ngôn ngữ cốt lõi + chuyển đổi giao diện sáng/tối trên các layout và màn hình quản trị, khắc phục lỗ hổng bảo mật mức nghiêm trọng (Critical CVE) trên CI, cập nhật SDD/Playwright CI, đồng thời rà soát và tích hợp toàn bộ mã nguồn Tuần 09 của ba thành viên vào nhánh `develop` không phát sinh xung đột, kích hoạt `GEMINI_API_KEY` (`gemini-3.5-flash-lite`) chạy live trên Staging.

---

## 2. Chi tiết công việc đã thực hiện

### 2.1. Bước 0 — Nền tảng Cơ sở dữ liệu Tuần 09 (`10de337`)

- Bổ sung 4 Domain Entities chuẩn Multi-Tenant Fail-Closed (`ITenantScopedEntity` / `IPropertyScopedEntity`):
  - `GuestProfile` (hồ sơ khách hàng độc lập với đơn đặt phòng: CCCD/Passport, quốc tịch, ngày sinh, VIP, Blacklist, ghi chú, tổng lượt lưu trú, tổng chi tiêu).
  - `CashierShift` (ca thu ngân: tiền đầu ca, doanh thu tiền mặt, hoàn tiền mặt, kỳ vọng, thực đếm, chênh lệch, trạng thái `Open`/`Closed`).
  - `SmartLockDevice` và `SmartLockAccessLog` (thiết bị khóa phòng thông minh và nhật ký thao tác PIN đã che dấu).
- Bổ sung 3 Enum (`CashierShiftStatus`, `SmartLockProvider`, `SmartLockAccessAction`), 4 EF Core Entity Configurations, cập nhật `IApplicationDbContext` / `ApplicationDbContext` (DbSets + Global Query Filters) và tạo Migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.

### 2.2. Khung Đa ngôn ngữ VI/EN & Chuyển đổi giao diện Sáng/Tối (`796977c`, `09fb24f`, `f3544ee`)

- Xây dựng `I18nService` (Angular 22 Signals, lưu tùy chọn ngôn ngữ, hỗ trợ nội suy tham số `{{param}}`), `TranslatePipe` (`| t`), bộ khung từ điển 3 phần (`core.{vi,en}.ts`, `operations.{vi,en}.ts`, `catalog-reports.{vi,en}.ts`), component `<app-language-switcher>` và bộ kiểm thử đảm bảo 100% đối xứng khóa và placeholder (`i18n.service.spec.ts` — 22/22 PASS, `language-switcher.component.spec.ts` — 6/6 PASS).
- Gắn `<app-language-switcher>` vào thanh điều hướng của 3 layout (`AdminLayout`, `GuestLayout`, `AuthLayout`) và áp dụng `| t` cho toàn bộ điều hướng, tiêu đề, nhãn và nút hành động trên các trang xác thực (`auth/**`) và quản trị nền tảng (`platform-users`, `platform-tenants`, `audit-logs`, `ops-readiness`, `admin-banners`, `admin-contracts`, `admin-plans`).
- Chuyển đổi `PageHeaderComponent` và `StatusBadgeComponent` sang dùng semantic CSS tokens (`--surface-subtle`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--status-*-{bg,fg,border}`) hỗ trợ đầy đủ chế độ Sáng/Tối và dịch nhãn trạng thái phản ứng theo ngôn ngữ.

### 2.3. CI Playwright E2E, Cập nhật SDD & Khắc phục lỗ hổng Critical CVE (`b85500f`, `18a17ab`)

- Tạo workflow `.github/workflows/playwright-e2e.yml` phục vụ chạy kiểm thử Playwright tự động trên CI và đồng bộ 3 tài liệu thiết kế hệ thống `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md` với kiến trúc và thực thể Tuần 09.
- Xử lý lỗ hổng bảo mật mức **Critical** `GHSA-v36f-rjg3-3v46` trên `websocket-driver <= 0.8.2` trong `frontend/package-lock.json` thông qua `npm --prefix frontend audit fix` (không dùng `--force`, không gây breaking change). Sau khi sửa, `npm --prefix frontend audit --audit-level=critical` trả về mã thoát `0` (**0 lỗ hổng Critical**).

### 2.4. Chuẩn hóa quy trình Git, bảo toàn nhánh thử nghiệm và tích hợp đội nhóm

- Chuẩn hóa cấu hình Git cục bộ về đúng tài khoản GitHub `GinNgo <90098665+GinNgo@users.noreply.github.com>`.
- Bảo toàn 120 file giao diện thử nghiệm LuxeStay và `scripts/agent-bridge` sang nhánh riêng `feat/luxestay-ui-darkmode-and-bridge @ 593e83b` (đã quét kiểm tra không chứa thông tin nhạy cảm) để giữ `develop` sạch sẽ trước khi tích hợp.
- Tích hợp không xung đột các nhánh của Nguyễn Khôi Nguyên (`79ce34e`, `a7e8892`) và Trần Trọng Tân (`352ec1f`, `7feaa16`) bằng `--no-ff`, giữ nguyên lịch sử commit gốc và bổ sung đầy đủ dòng `Co-authored-by:` theo yêu cầu của giảng viên hướng dẫn.

### 2.5. Kích hoạt `GEMINI_API_KEY` & Kiểm chứng AI Live `gemini-3.5-flash-lite` trên Staging (`283ec09`, `82fd642`)

- Kiểm chứng key thực tế cho thấy `gemini-2.5-flash` bị giới hạn `HTTP 404` trên key mới và `gemini-3.5-flash-lite` báo `HTTP 400` nếu gửi kèm `thinkingConfig`. Em đã cập nhật `GeminiAiClient.cs` chỉ gửi `thinkingConfig` cho dòng `gemini-2.5-*`, chuyển mặc định `GeminiOptions.cs`, `appsettings.json`, `docker-compose.staging*.yml` và `vps-rolling-update.sh` sang `gemini-3.5-flash-lite`, đồng thời thêm test tương thích ngược tại `GeminiAiClientTests.cs` và cập nhật `ConciergeTelemetryTests.cs`.
- Nạp `GEMINI_API_KEY` vào GitHub Repository Secrets, merge PR #48 vào `main @ 82fd642` và triển khai thành công qua [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).
- Gọi kiểm chứng trực tiếp trên `https://luxustay.duckdns.org`: `GET /health/ready` trả `200 OK`, cả 3 endpoint `POST /api/ai/smart-search`, `/api/ai/concierge` và `/api/ai/chat` đều trả **`modelUsed: "gemini-3.5-flash-lite"`**, **`isFallback: false`**.

---

## 3. Kết quả kiểm chứng sau khi tích hợp (`develop @ 283ec09` / `main @ 82fd642`)

| Hạng mục kiểm chứng | Lệnh thực thi / Nguồn xác nhận | Kết quả |
| :--- | :--- | :--- |
| Backend Build | `dotnet build backend/HotelSaas.slnx --verbosity minimal` | **PASS** — 0 Warning(s), 0 Error(s) |
| Backend Tests (Full CI) | [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) (`283ec09`) | **1.074/1.074 PASS** (`Domain`: 1/1, `Application`: 896/896, `WebApi`: 177/177) |
| Frontend Build | `npm --prefix frontend run build` | **PASS** — 0 lỗi, 0 cảnh báo |
| Frontend Vitest (Full CI) | [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) (`283ec09`) | **PASS** — 81/81 file, **955/955** test PASS |
| Security Audit (Critical) | `npm --prefix frontend audit --audit-level=critical` | **PASS** — Exit code `0` (0 Critical; còn 1 Low, 5 High non-critical) |
| Staging Live AI & Deploy | [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) (`82fd642`) | **PASS** — 3/3 jobs xanh; `/api/ai/{smart-search,concierge,chat}` trả `gemini-3.5-flash-lite`, `isFallback: false` |

---

## 4. Các hạng mục chuyển tiếp sang Tuần 10

1. Cấp dữ liệu hóa đơn mẫu (invoice fixture) và tài khoản kiểm thử sạch trên Staging để cùng Nguyên và Tân nghiệm thu hóa đơn PDF có mã QR, gửi email PDF SMTP thật, giao dịch VietQR/SePay `2.000 ₫`, k6 SignalR/VNPay Staging và chạy xanh `.github/workflows/playwright-e2e.yml`.
2. Vá nhóm advisory npm mức `high` (`ws`, `vite`, `@grpc/grpc-js`), chạy OWASP ZAP Baseline lên Staging và diễn tập Backup/Restore PostgreSQL 17.
