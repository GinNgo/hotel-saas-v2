# KHAI BÁO SỬ DỤNG AI TUẦN 11 (BẢN ĐIỀN FORM 5 Ô)

Dán từng ô tương ứng vào biểu mẫu khai báo AI của `BC tuần 11` trên `projects-fit.hcmute.edu.vn`. Tên model đã chuẩn hóa thống nhất (`Gemini 4 Neon`, `Gemini 4 Carbon`, `Gemini 4 Hydrogen`, `Gemini 3.5 Flash Lite`).

---

## [Ô 1: Công cụ AI]

Google Antigravity (kèm Playwright Chromium cục bộ cho kiểm thử và kết xuất sơ đồ).

## [Ô 2: Phiên bản/model]

Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen (hỗ trợ lập trình, kiểm toán, biên tập) và Gemini 3.5 Flash Lite (model API chạy trực tiếp cho tính năng AI Smart Search trên Staging).

## [Ô 3: Prompt đã dùng]

1. **Gói A (`PR #74` đến `#76`):** "Nâng mức log lỗi Gemini lên `LogWarning`, bổ sung danh mục phụ thu trong `GetFolioQueryHandler`, thêm thao tác `+ Phụ thu / Minibar` trên `/payments`, đồng bộ tài liệu `SRS/SDD` và che PII trên bộ ảnh `AC1.2`."
2. **Gói B Đợt 1-2 (`PR #77` đến `#82`):** "Xây dựng API và màn hình `/platform-monitoring` giám sát 4 tầng tiếng Việt (PostgreSQL, Cache, Firebase, SMTP, SePay, Loki, Prometheus) chỉ cho `SuperAdmin`, bổ sung `ClientErrorTelemetryHandler` gắn `X-Correlation-Id`, đo độ phủ Frontend bằng `@vitest/coverage-v8` và sửa lỗi xuống dòng trong `/opt/hotel-saas/.rollback_state`."
3. **Gói B Đợt 3 (`PR #83` đến `#84`):** "Chạy kiểm định trực tiếp trên Staging `sha-2db3912d01c5`: Playwright E2E `19` ca, RBAC và khử PII `/client-errors`, `OWASP ZAP Baseline 2.17.1`, diễn tập `pg_dump`/`pg_restore` `8` bảng và `deploy.sh --rollback`, tái quét `axe-core` WCAG 2.1 AA, đối soát SQL `M03` và kiểm thử AI Grounding `M16`."
4. **Gói C (Hồ sơ Khóa luận):** "Kết xuất `21` sơ đồ Mermaid sang PNG độ phân giải cao, chọn lọc ảnh Staging sạch PII đưa vào Phụ lục J, biên tập `plain-writing` (`WP:AISIGNS`) đồng bộ mốc `origin/main @ a340817`, giữ nguyên `22` nhãn `[CHỜ ...]` của người dùng thật và xuất `BaoCao.{tex,docx,pdf}` kiểm tra khung `50` đến `100` trang A4."

## [Ô 4: Nội dung AI tạo ra]

- Mã nguồn và test cho `PlatformMonitoringController`, `/platform-monitoring`, `ClientErrorTelemetryHandler`, `correlationInterceptor`, `platform-monitoring.spec.ts` (`PR #77` đến `#79`).
- Bản vá hàm `inspect_container_field()` trong `deploy/deploy.sh` và `deploy/vps-rolling-update.sh` (`PR #81` và `#82`).
- Bộ báo cáo kiểm định Tuần 11: `COVERAGE-M18-FRONTEND-WEEK11.md`, `OWASP-ZAP-WEEK11.md`, `DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md`, `WCAG-21-AA-RETEST-WEEK11.md`, `M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md`, `M16-AI-GROUNDING-VERIFICATION-WEEK11.md`, `PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md`.
- Bộ `21` ảnh sơ đồ Mermaid, script `build_package_c.py`, bản thảo `BaoCao.{md,tex,docx,pdf}` (`95` trang Chương 1 đến Chương 9) và `578_BaoCao_Overleaf.zip`.

## [Ô 5: Kiểm tra, chỉnh sửa của sinh viên và lỗi AI được phát hiện]

- **Phát hiện lỗi xuống dòng `.rollback_state` (`PR #81`):** Lệnh `docker inspect` cũ fallback từ tên container `hotelsaas-frontend-spa` (không tồn tại) sang `hotelsaas-frontend-app` tạo ký tự `\n` làm gãy `source` dưới `set -euo pipefail`. Nhóm yêu cầu viết `inspect_container_field()` kiểm tra tồn tại trước và cắt `\r\n`, sau đó diễn tập thật `deploy.sh --rollback` đạt `9,923s`.
- **Phát hiện lỗi `FolioDto.Status` chuỗi (`ced8561`):** Giao diện phụ thu ban đầu so sánh sai kiểu số/chuỗi và chưa reset form khi đổi folio; đã sửa và kiểm thử lại trước khi merge `PR #75`.
- **Phát hiện lộ PIN trong ảnh cũ khi dựng Khóa luận:** Quá trình kiểm duyệt ảnh loại bỏ `PW-04-booking-confirmed.png` vì hiển thị mã PIN `588770`, và loại `02-hold-pending-payment-RES-R6NF7V.png` do lỗi khung tối trên cùng.
- **Phát hiện lỗi `wcag253` trên trang mới `/platform-monitoring`:** Ghi nhận minh bạch `label-content-name-mismatch` tại `admin-layout.ts:472` thay vì che giấu; giữ nguyên `22` nhãn `[CHỜ ...]` của người dùng thật, không bịa số liệu UAT/KPI/SUS.
- **Phát hiện hạn chế kỹ thuật khi quét báo cáo:** Kiểm tra lại toàn bộ `CI 50063280022` (`4/4` PASS), `CD 50063279857` (`3/3` PASS), số liệu Git thực tế (`471` commit tại `a340817`), và xác nhận `0` bí mật/PII trong mã nguồn và báo cáo.
