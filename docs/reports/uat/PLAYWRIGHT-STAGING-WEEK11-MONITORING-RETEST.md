**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN TÁI KIỂM THỬ PLAYWRIGHT E2E STAGING 19/19 PASS & NGHIỆM THU KỸ THUẬT GIÁM SÁT 4 TẦNG `/platform-monitoring` (CHỈ TIÊU M19 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chiếu:** [Playwright Staging 17/17 Tuần 10](PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md) · [Biên bản WCAG 2.1 AA Tuần 11](../a11y/WCAG-21-AA-RETEST-WEEK11.md) · [Biên bản OWASP ZAP M15](../security/OWASP-ZAP-WEEK11.md) · [Biên bản UAT/KPI Tuần 10](UAT-OPERATIONS-KPI-WEEK10.md)

---

## 1. Tóm tắt kết quả thực thi trên Staging (`sha-2db3912d01c5`)

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời điểm chạy Playwright** | `2026-12-17T12:45:59.788Z` (`19:45:59 UTC+7`) · Tổng thời lượng **`102,79s`** (`102.791,11 ms`) |
| **Môi trường đích** | Live Staging HTTPS — `https://luxustay.duckdns.org` |
| **Phiên bản mã nguồn & Container** | `origin/main` tại [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5) · Image `sha-2db3912d01c5` (mang trọn gói Wave 1 [PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77)–[#80](https://github.com/GinNgo/hotel-saas-v2/pull/80) và bản vá rollback [PR #81](https://github.com/GinNgo/hotel-saas-v2/pull/81)–[#82](https://github.com/GinNgo/hotel-saas-v2/pull/82)) |
| **Cấu hình runner Playwright** | `Playwright 1.66.0` · Chromium Desktop · `--project=chromium --workers=1 --retries=0 --reporter=list,json` |
| **Kết quả tổng hợp (`M19`)** | **`19 / 19` PASS (`100%`)** · `0` Skipped · `0` Failed · `0` Flaky (`17/17` hồi quy + `2/2` `platform-monitoring.spec.ts`) |
| **Kiểm soát cờ mutation** | Biến `E2E_ALLOW_MUTATIONS=true` chỉ truyền cục bộ cho tiến trình con khi chạy và đã **gỡ bỏ (`unset`) ngay sau khi kết thúc**; không lưu vào bất kỳ tệp nào trong Git |
| **Xác minh RBAC & Khử PII Tầng 1** | `ANON 401` · `OWNER`/`RECEPTIONIST 403` · `SUPERADMIN 200` (`5/5` kiểm tra hạ tầng `Healthy`, `lokiAvailable = true`) · `POST /client-errors` -> `202`, trace `w11-pii-25bc64469b` thay toàn bộ email/SĐT/JWT thành `[REDACTED]` (`LEAKED_PII = []`) |
| **Trạng thái UAT / KPI / SUS người thật** | **`WAITING FOR HUMAN PARTICIPANTS`** (`0` lượt người tham gia thật; kết quả tự động không thay thế nghiệm thu người dùng thật) |

---

## 2. Chi tiết `19 / 19` kịch bản Playwright E2E trên Staging (`sha-2db3912d01c5`)

Số liệu trích xuất trực tiếp từ tệp báo cáo JSON của lượt chạy `2026-12-17T12:45:59.788Z` (`stats.expected = 19`, `stats.skipped = 0`, `stats.unexpected = 0`, `stats.flaky = 0`, `stats.duration = 102.791,11 ms`):

| STT | Tệp spec | Tên kịch bản E2E | Vai trò kiểm thử | Thời lượng (`ms` / `s`) | Kết quả |
| :---: | :--- | :--- | :--- | ---: | :---: |
| 1 | `core-flows.spec.ts` | `01 B2C public discovery exposes 34 provinces, filter bar, and search results @public` | Public B2C | `4.197 ms` (`4,20s`) | **PASS** |
| 2 | `core-flows.spec.ts` | `02 property detail opens from discovery and displays room selection @public` | Public B2C | `2.879 ms` (`2,88s`) | **PASS** |
| 3 | `core-flows.spec.ts` | `03 verified guest applies promotion and creates a 15-minute hold` | `GUEST` (đã xác thực SĐT) | `4.082 ms` (`4,08s`) | **PASS** |
| 4 | `core-flows.spec.ts` | `04 VietQR-only B2C checkout, vnpay-return compatibility, and SePay webhook HMAC-SHA256 / Apikey @public` | Public + Webhook | `2.755 ms` (`2,76s`) | **PASS** |
| 5 | `core-flows.spec.ts` | `05 PMS owner login preserves HQ context after reload and rejects invalid session` | `OWNER` | `4.275 ms` (`4,28s`) | **PASS** |
| 6 | `core-flows.spec.ts` | `06 walk-in reservation UI form creation, check-in and check-out` | `RECEPTIONIST` | `8.119 ms` (`8,12s`) | **PASS** |
| 7 | `core-flows.spec.ts` | `07 housekeeper self-claims and completes a disposable room task` | `HOUSEKEEPER` | `4.839 ms` (`4,84s`) | **PASS** |
| 8 | `core-flows.spec.ts` | `08 manager approves D23, records one refund payout, and blocks duplicate payout` | `MANAGER` | `5.200 ms` (`5,20s`) | **PASS** |
| 9 | `core-flows.spec.ts` | `09 SuperAdmin reads platform users/tenants and non-SuperAdmin is denied` | `SUPERADMIN` + `RECEPTIONIST` | `5.973 ms` (`5,97s`) | **PASS** |
| 10 | `core-flows.spec.ts` | `10 branch-scoped receptionist is denied cross-branch HTTP access` | `RECEPTIONIST` | `3.032 ms` (`3,03s`) | **PASS** |
| 11 | `housekeeping-crm.spec.ts` | `11 housekeeping realtime updates across two browser sessions without reload` | `HOUSEKEEPER` + `RECEPTIONIST` | `9.587 ms` (`9,59s`) | **PASS** |
| 12 | `housekeeping-crm.spec.ts` | `12 guest CRM UI displays phone-less guest and persists VIP override and Blacklist` | `RECEPTIONIST` | `5.822 ms` (`5,82s`) | **PASS** |
| **13** | **`platform-monitoring.spec.ts`** | **`01 SuperAdmin /platform-monitoring UI & API smoke with zero 5xx or uncaught errors`** | **`SUPERADMIN`** | **`4.174 ms` (`4,17s`)** | **PASS** |
| **14** | **`platform-monitoring.spec.ts`** | **`02 Fail-closed RBAC denies anonymous (401) and non-SuperAdmin staff (403) on /platform-monitoring`** | **Ẩn danh + `OWNER`/`RECEPTIONIST`** | **`2.786 ms` (`2,79s`)** | **PASS** |
| 15 | `week9-operations.spec.ts` | `W9-01 CashierShift Open, Live Expected Cash Reconciliation & Close Shift` | `MANAGER` | `4.018 ms` (`4,02s`) | **PASS** |
| 16 | `week9-operations.spec.ts` | `W9-02 GuestProfile DB CRM Persistence & Blacklist Warning Badge` | `MANAGER` | `3.961 ms` (`3,96s`) | **PASS** |
| 17 | `week9-operations.spec.ts` | `W9-03 SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog` *(SIMULATED)* | `MANAGER` | `4.952 ms` (`4,95s`) | **PASS** |
| 18 | `week9-operations.spec.ts` | `W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email (configurable SMTP mode)` | `RECEPTIONIST` | `9.091 ms` (`9,09s`) | **PASS** |
| 19 | `week9-operations.spec.ts` | `W9-05 Mobile Responsive 375x812 (zero horizontal overflow & zero unexpected 403) across Operations + B2C` | `MANAGER` (`375×812`) | `11.055 ms` (`11,06s`) | **PASS** |

---

## 3. Kiểm chứng trực tiếp hợp đồng `/api/platform/monitoring/*` & Khử PII Tầng 1

Song song với 2 kịch bản E2E mới trong `frontend/e2e/platform-monitoring.spec.ts`, nhóm xác minh trực tiếp ma trận phân quyền fail-closed và chuỗi khử PII của `PlatformMonitoringController` trên `https://luxustay.duckdns.org` (`sha-2db3912d01c5`):

### 3.1. Ma trận phân quyền Fail-Closed & Sức khỏe hạ tầng 5 thành phần

| Tác nhân gọi API / UI | Endpoint / Tuyến kiểm tra | Mã HTTP / Hành vi thực tế | Kết quả |
| :--- | :--- | :--- | :---: |
| **Ẩn danh (không kèm JWT)** | `GET /api/platform/monitoring/{health,overview,traces}` & `POST /api/platform/monitoring/client-errors` | **HTTP `401 Unauthorized`** trên toàn bộ 4 endpoint | **PASS** |
| **Nhân viên không phải `SuperAdmin`** (`OWNER` / `RECEPTIONIST`) | `GET /api/platform/monitoring/{health,overview,traces}` & truy cập UI `/platform-monitoring` | API trả **HTTP `403 Forbidden`**; giao diện chuyển hướng fail-closed về `/forbidden` | **PASS** |
| **Quản trị nền tảng (`SUPERADMIN`)** | `GET /api/platform/monitoring/health`, `/overview`, `/traces` & giao diện `/platform-monitoring` | **HTTP `200 OK`**; **`5 / 5` kiểm tra hạ tầng trạng thái `Healthy`** (`PostgreSQL`, `Cache`, `Firebase`, `SMTP`, `SePay`); **`lokiAvailable = true`**; giao diện hiển thị `1` thẻ `<h1>`, `0` lỗi `5xx`, `0` lỗi `pageerror` | **PASS** |

### 3.2. Kiểm chứng khử PII Tầng 1 (`POST /api/platform/monitoring/client-errors`)

- **Kịch bản kiểm tra:** Gửi yêu cầu đã xác thực tới `POST /api/platform/monitoring/client-errors` mang mã tương quan `w11-pii-25bc64469b` kèm thông điệp thử nghiệm chứa đồng thời 3 dạng dữ liệu nhạy cảm tổng hợp (địa chỉ email giả lập, số điện thoại giả lập và chuỗi định dạng JWT giả lập).
- **Kết quả tiếp nhận:** Backend chấp nhận bất đồng bộ với mã **HTTP `202 Accepted`**, bảo toàn mã tương quan `w11-pii-25bc64469b`.
- **Kết quả truy vết lại (`GET /api/platform/monitoring/traces?correlationId=w11-pii-25bc64469b`):** Toàn bộ chuỗi email, số điện thoại và chuỗi JWT tổng hợp đều đã được bộ lọc PII thay thế hoàn toàn bằng **`[REDACTED]`**; danh sách dữ liệu rò rỉ đo được là **`LEAKED_PII = []` (`0` rò rỉ)**.

---

## 4. Ranh giới minh bạch học thuật: Kiểm thử tự động vs. Nghiệm thu người dùng thật

> **Phân định bắt buộc:**
> - **Đã hoàn tất ở mức kiểm thử tự động & kỹ thuật:** `19 / 19` kịch bản Playwright E2E PASS trên Staging (`sha-2db3912d01c5`), xác nhận hồi quy `17/17` luồng nghiệp vụ cốt lõi cùng `2/2` kịch bản `/platform-monitoring`, ma trận RBAC `401/403/200`, `5/5` sức khỏe hạ tầng và khử PII Tầng 1 (`LEAKED_PII = []`).
> - **Chưa hoàn tất (tách biệt hoàn toàn):** Phiên nghiệm thu người dùng thật **`UAT 29 ca 3 vai trò`**, bấm giờ thao tác người thật **`KPI-01` (`>= 10` lượt)**, **`KPI-02` (`Check-in / Check-out`)** và khảo sát mức độ dễ sử dụng **`SUS` (`>= 10` phiếu hợp lệ)** hiện vẫn giữ nguyên trạng thái **`WAITING FOR HUMAN PARTICIPANTS` (`0` lượt người tham gia thật)**. Nhóm tuyệt đối không quy đổi thời lượng chạy Playwright làm số liệu KPI hay tạo phiếu SUS giả lập.

---

## 5. Mốc Tái Kiểm Chứng Độc Lập Bởi Trần Trọng Tân (`22/12/2026` — Read-Only Staging)

Nhằm xác minh độc lập trạng thái vận hành thực tế của Staging mà không ghi đè mốc `17/12/2026` (`sha-2db3912d01c5`), sinh viên **Trần Trọng Tân (`24TX810025`, `trantrongtan096`)** thực hiện kiểm chứng read-only ngày `22/12/2026`:

| Hạng mục | Kết quả xác minh thực tế (`22/12/2026 16:50–16:53 +07:00`) |
| :--- | :--- |
| **Baseline mã nguồn kiểm thử (Local)** | `origin/develop @ 4ac78fa6e8483fcfe7cd9df5a337e1ea501336bb` (`feature/tan-week11-human-uat-kpi-sus-thesis`) |
| **Phiên bản triển khai tham chiếu (CD Run)** | GitHub Actions [`cd-vps.yml` Run `50887442883`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50887442883) (`2026-12-21T20:04:44Z`, `success`) chạy từ commit [`ccedbb99`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) *(lưu ý: không có quyền SSH vào VPS nên chưa kiểm tra trực tiếp container image digest đang chạy trên máy chủ)* |
| **Kiểm tra `/health/ready`** | **HTTP `200 OK`** (`{"status":"ready","database":"connected","timestamp":"2026-12-22T09:49:30.8955872Z"}`) |
| **Kiểm tra Fail-Closed `/api/platform/monitoring/*`** | **PASS** — `4 / 4` ẩn danh trả **HTTP `401`** (`GET /health`, `/overview`, `/traces`, `POST /client-errors`); tài khoản `OWNER` hợp lệ bị chặn **HTTP `403`** cả 3 API và điều hướng `/forbidden` |
| **Playwright Staging Read-Only (`E2E_ALLOW_MUTATIONS=false`)** | **`5 / 5` PASS (`19,67s`)**, `0` Failed, `0` Skipped, `0` Flaky (`Playwright 1.66.0`, Chromium `160.0.8195.19`): `01 B2C discovery` (`9,28s`), `02 Property detail` (`1,69s`), `04 VietQR/SePay @public` (`1,32s`), `05 PMS owner login & HQ reload` (`3,19s`), `platform-monitoring 02 Fail-closed RBAC 401/403` (`2,47s`) |
| **14 / 19 kịch bản Staging còn lại** | **Chưa chạy xác minh độc lập (`BLOCKED` — không phải `FAIL`):** `2` ca cần `SuperAdmin` (tài khoản hiện tại trả `HTTP 401`), `11` ca cần `MANAGER`/`RECEPTIONIST`/`HOUSEKEEPER` thực thụ (không dùng `OWNER*` thay thế để nghiệm thu phân quyền), `1` ca (`Flow 03`) cần `E2E_ALLOW_MUTATIONS=true` & mã khuyến mãi cô lập dù `STG-GUEST-VIP` đã `PhoneVerified=true` |
| **Đối chiếu Playwright Local (`22/12/2026`, `4ac78fa`)** | **`19 / 19` PASS (`79,53s`)**, `0` Failed, `0` Skipped, `0` Flaky trên Local Stack (`Backend :5283` + `Frontend :3000` + PostgreSQL tạm `hotel_saas_week11_e2e`) |
| **Kiểm tra TypeScript Strict E2E (`5` file spec + config)** | **`0` lỗi** (`tsc --ignoreConfig --noEmit --strict --skipLibCheck --types node`) |
| **Log chi tiết ngoài Git** | `D:\hotel-saas-v2-week11-artifacts\playwright-staging-verified-20261222.log` · `D:\hotel-saas-v2-week11-artifacts\playwright-local-20261222.log` |
