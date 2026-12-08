**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO CÁ NHÂN TUẦN 09 — NGÔ VÕ TUẤN AN

- **Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)
- **Sinh viên thực hiện:** Ngô Võ Tuấn An (Nhóm trưởng) — MSSV `24TX810001`
- **Tài khoản GitHub:** [GinNgo](https://github.com/GinNgo) (`90098665+GinNgo@users.noreply.github.com`)
- **Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)
- **Thời gian báo cáo:** 01/12/2026 – 08/12/2026
- **Mốc mã nguồn trên `develop`:** `7feaa16` (chưa đẩy lên `main`, nhánh bảo toàn giao diện thử nghiệm: `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`)

---

## 1. Tóm tắt phạm vi công việc Tuần 09

Trong Tuần 09, em đảm nhiệm vai trò nhóm trưởng và triển khai các hạng mục nền tảng (Bước 0), khung đa ngôn ngữ cốt lõi + chuyển đổi giao diện sáng/tối trên các layout và màn hình quản trị, khắc phục lỗ hổng bảo mật mức nghiêm trọng (Critical CVE) trên CI, cập nhật SDD/Playwright CI, đồng thời rà soát và tích hợp toàn bộ mã nguồn Tuần 09 của ba thành viên vào nhánh `develop` không phát sinh xung đột.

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

---

## 3. Kết quả kiểm chứng sau khi tích hợp trên `develop @ 7feaa16`

| Hạng mục kiểm chứng | Lệnh thực thi | Kết quả |
| :--- | :--- | :--- |
| Backend Build | `dotnet build backend/HotelSaas.slnx --verbosity minimal` | **PASS** — 0 Warning(s), 0 Error(s) |
| Backend Tests | `dotnet test backend/HotelSaas.slnx --no-build` | **1.073/1.073 PASS** (`Domain`: 1/1, `Application`: 895/895, `WebApi`: 177/177 — gồm 176/177 khi chạy song song + 1/1 chạy lại tuần tự `P5_GuestBookingHttpPipelineTests`) |
| Frontend Build | `npm --prefix frontend run build` | **PASS** — 0 lỗi, 0 cảnh báo |
| Frontend Vitest | `npm --prefix frontend test -- --watch=false` | **PASS** — 81/81 file, **955/955** test PASS |
| Security Audit (Critical) | `npm --prefix frontend audit --audit-level=critical` | **PASS** — Exit code `0` (0 Critical; còn 1 Low, 5 High non-critical) |

---

## 4. Các hạng mục còn lại trên môi trường Staging (chuyển tiếp)

Do giới hạn thao tác trực tiếp biến môi trường bí mật và dữ liệu kiểm thử trên VPS trong phiên chốt mã nguồn:
1. Cấu hình `GEMINI_API_KEY` thực tế trong `/opt/hotel-saas/.env` trên VPS và nghiệm thu trực tiếp tính năng AI tìm kiếm/tư vấn phòng trên `https://luxustay.duckdns.org`.
2. Phối hợp cùng Nguyên và Tân khởi tạo dữ liệu hóa đơn mẫu (invoice fixture) và tài khoản kiểm thử trên Staging để nghiệm thu hóa đơn PDF có mã VietQR, gửi email PDF, giao dịch VietQR/SePay 2.000 VND có webhook hợp lệ, k6 SignalR/VNPay Staging và bộ Playwright E2E có xác thực trên Staging.
