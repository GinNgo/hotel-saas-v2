**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KẾ HOẠCH CHI TIẾT TUẦN 11 - HOTEL SAAS PLATFORM V2

## Nghiệm thu người dùng thật (UAT/KPI/SUS), Giám sát vận hành 4 tầng `/platform-monitoring`, OWASP ZAP, Diễn tập DR/Rollback và Kiểm tra Đạo văn Báo cáo Hội đồng (`17/12 - 25/12/2026`)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**Tên hệ thống:** LuxeStay Cloud  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Khung thời gian thực hiện:** `17/12/2026 - 25/12/2026`  
**Tài liệu tham chiếu:**
- [Cam kết sản phẩm và bộ 19 metric đánh giá Đề tài 578](../reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md)
- [Báo cáo tiến độ Tuần 10](../reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md)
- [Báo cáo độ bao phủ Backend M18](../reports/COVERAGE-M18-BACKEND-WEEK10.md) · [Báo cáo độ bao phủ Frontend M18 (Vitest V8)](../reports/COVERAGE-M18-FRONTEND-WEEK11.md)
- [Biên bản Playwright Staging 17/17 Tuần 10](../reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md) · [Biên bản Playwright Staging 19/19 & Giám sát 4 tầng Tuần 11](../reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md)
- [Báo cáo benchmark SignalR 50/100 VUs & Public Search cuối kỳ](../reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md)
- [Biên bản OWASP ZAP Baseline M15](../reports/security/OWASP-ZAP-WEEK11.md) · [Biên bản DR & Rollback M12](../reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) · [Tái kiểm định WCAG 2.1 AA M08](../reports/a11y/WCAG-21-AA-RETEST-WEEK11.md)
- [Đối chiếu SQL tồn phòng & đệm 30 phút M03](../reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) · [Kiểm chứng AI Grounding & Fallback M16](../reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md)
- [Bộ giao việc và prompt thực hiện Tuần 11](GIAO-VIEC-VA-PROMPT-TUAN-11.txt)

Trong Tuần 11 (`17/12 - 25/12/2026`), nhóm chuyển sang chặng hoàn tất thực nghiệm người dùng thật, bổ sung bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring`, đóng hai biên bản kiểm định bảo mật/vận hành cuối kỳ (`OWASP ZAP Baseline` và diễn tập `--rollback` + `pg_dump`/`pg_restore`), đồng thời hoàn chỉnh quyển Báo cáo Hội đồng 9 chương đạt tỷ lệ trùng lặp `<= 20%`.

---

## 1. Mốc mã nguồn và kết quả bàn giao từ Tuần 10

### 1.1. Mốc mã nguồn tham chiếu đầu Tuần 11

| Hạng mục | Thông tin xác nhận cuối Tuần 10 |
| :--- | :--- |
| Mốc ứng dụng đang chạy trên VPS Staging | `main` tại [`433d1ba`](https://github.com/GinNgo/hotel-saas-v2/commit/433d1ba) ([PR #73](https://github.com/GinNgo/hotel-saas-v2/pull/73), image `sha-433d1ba7c5fb`, [CI Run 49908891430](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49908891430), [CD Run 49908891432](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49908891432)) |
| Mốc tích hợp kiểm thử & báo cáo trên `develop` | [`8544de46`](https://github.com/GinNgo/hotel-saas-v2/commit/8544de46) ([PR #72](https://github.com/GinNgo/hotel-saas-v2/pull/72), [CI Run 49905308765](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49905308765) `4/4` PASS; tiếp nối [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)) |
| Backend Build, Tests & NuGet Security (.NET 10) | `0` lỗi, `0` cảnh báo, `0` lỗ hổng NuGet; **`1.135 / 1.135` PASS** (`952` Application + `1` Domain + `182` WebApi) |
| Độ bao phủ tự động Backend (`M18`) | **Line Coverage `81,18%`** (`4/4` phân hệ cốt lõi `>= 70%`) · Branch Coverage `60,19%` |
| Frontend Build, Vitest & npm Security (Angular 22) | `0` lỗi, `0` cảnh báo, **`0` lỗ hổng npm** (`vite@8.3.8` tại [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b)); **`1.195 / 1.195` PASS** trên `91` file |
| Playwright E2E (`17` kịch bản / `3` file spec) | **Local `17/17` PASS** · **Staging `17/17` (`100%`) PASS (`111,98s`)** + GitHub Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) & [Run 49910468251](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49910468251) (`success`) |
| Kiểm chứng kỹ thuật 3 vai trò & Tài chính Staging | **`29/29` ca kỹ thuật PASS**; hóa đơn `INV-20261216-RES-X3YB5P` (MST `0318928374`, VAT 8%, PDF/QR `360x360`), Gmail SMTP `sent: true`, SePay thật `2.000 ₫` HTTP `200`, ca `SH-20261216-01` lệch `0 ₫`, `AC1.2` `RES-Q366VG` (`***9786`) PASS |
| Hiệu năng k6 Public Search & SignalR Staging | `d2bec82`: `provinces p99 = 213,66 ms` (`-56,24%`); Windows WAN `17/12`: `p95 = 185,44 ms` PASS, `p99 = 446,82 ms`; SignalR **`25.544` phiên WS, `100,00%` chặn chéo chi nhánh** |
| Trạng thái UAT / KPI-01 / KPI-02 / SUS người thật | **`0` lượt người tham gia thật** (đã chuẩn hóa toàn bộ biểu mẫu, chuyển sang thu thập thực tế trong Tuần 11) |

Trước khi bắt đầu bất kỳ công việc nào của Tuần 11, mỗi thành viên bắt buộc chạy `git status`, `git fetch origin`, kiểm tra commit mới nhất trên `origin/develop` và tạo nhánh làm việc từ mốc đã đồng bộ.

### 1.2. Danh sách thành viên và nhánh làm việc Tuần 11

| STT | Họ và tên | MSSV | GitHub | Nhánh làm việc Tuần 11 | Trọng tâm phân công |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An | `24TX810001` | `GinNgo` | `feature/an-week11-monitoring-zap-dr-thesis` | Backend `PlatformMonitoringController` + tổng hợp Loki/Prometheus/Health + khử PII + test RBAC; `OWASP ZAP Baseline` (`M15`), diễn tập `pg_dump`/`pg_restore` + `deploy/deploy.sh --rollback` (`M12`), tách dữ liệu Demo `34` tỉnh khỏi tenant tải `k6`, chủ trì ghép Báo cáo Hội đồng & kiểm tra đạo văn `<= 20%`. |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | `khoinguyen1310` | `feature/nguyen-week11-sus-a11y-retest-thesis` | Giao diện Frontend `/platform-monitoring` (Signals + `OnPush` + WCAG AA), xuất `Vitest Coverage` Frontend (`M18`), tái kiểm tra `axe-core` WCAG 2.1 AA (`M08`) trên `6` tuyến cũ + `/platform-monitoring`, thu `>= 5` phiếu `SUS` (B2C/Quản lý) & phối hợp đo `KPI-01`. |
| 3 | Trần Trọng Tân | `24TX810025` | `trantrongtan096` | `feature/tan-week11-human-uat-kpi-sus-thesis` | Tầng 1 `ClientErrorTelemetryHandler` (`X-Correlation-Id`) + test RBAC `403` & Playwright E2E cho `/platform-monitoring` (`M19`), đối chiếu SQL tồn phòng & đệm 30 phút (`M03 >= 99%`) trên DB Staging, tổ chức UAT người thật `29` ca 3 vai trò, bấm giờ `KPI-01 >= 10` lượt & `KPI-02`, thu `>= 5` phiếu `SUS` Vận hành (tổng nhóm `>= 10`). |

### 1.3. Cập nhật tiến độ triển khai & kiểm chứng tự động Tuần 11 (`17/12/2026` — mốc `sha-2db3912d01c5`)

Tính đến cuối ngày `17/12/2026`, toàn bộ gói phát triển kỹ thuật **Wave 1** (`/platform-monitoring` 4 tầng + Vitest V8 Coverage + hotfix rollback) và đợt kiểm định thực nghiệm tự động **Wave 3** trên VPS Staging (`https://luxustay.duckdns.org`, `origin/main @ 2db3912d01c5`) đã hoàn tất và có biên bản xác minh độc lập; riêng nhóm **nghiệm thu người dùng thật (`UAT/KPI/SUS`)** và **hoàn thiện/kiểm tra đạo văn Báo cáo Hội đồng** được tách bạch rõ ở trạng thái chờ/đang thực hiện:

| Hạng mục Tuần 11 | Mốc PR / Commit / CI-CD | Kết quả xác minh thực tế (`17/12/2026`) |
| :--- | :--- | :--- |
| **Wave 1 — Giám sát 4 tầng `/platform-monitoring` & Coverage FE** | [PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77) (`e9b2738` BE + rollback hardening) · [PR #79](https://github.com/GinNgo/hotel-saas-v2/pull/79) (`98d960c` FE UI + Vitest V8) · [PR #78](https://github.com/GinNgo/hotel-saas-v2/pull/78) (`2bd1703` Tier-1 Telemetry + E2E) · Release [PR #80](https://github.com/GinNgo/hotel-saas-v2/pull/80) (`main @ 03d08096ea51`, [CD Run 50044577895](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50044577895)) | Đã triển khai `/platform-monitoring` đầy đủ 4 tầng; Frontend đạt `1.224 / 1.224` Vitest PASS (sau PR `#78`), V8 Line Coverage `68,66%` toàn FE (`3/4` nhóm cốt lõi `>= 70%`, xem [COVERAGE-M18-FRONTEND-WEEK11.md](../reports/COVERAGE-M18-FRONTEND-WEEK11.md)) |
| **Hotfix Rollback Snapshot trước diễn tập DR** | [PR #81](https://github.com/GinNgo/hotel-saas-v2/pull/81) (`9a76bf8` -> `develop @ 3db1703`, [CI Run 50048113760](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50048113760) `4/4` PASS) · Release [PR #82](https://github.com/GinNgo/hotel-saas-v2/pull/82) (`main @ 2db3912d01c5`, [CI Run 50051330306](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50051330306), [CD Run 50051330293](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50051330293)) | Khắc phục lỗi xuống dòng trong `/opt/hotel-saas/.rollback_state` (`inspect_container_field()` ưu tiên `hotelsaas-frontend-app`, đúng `3` dòng sạch, `source` PASS) |
| **Wave 3 — `OWASP ZAP Baseline` (`M15`)** | `sha-2db3912d01c5` · [OWASP-ZAP-WEEK11.md](../reports/security/OWASP-ZAP-WEEK11.md) | `15` URL, `PASS: 61`, `FAIL-NEW: 0`, `WARN-NEW: 7` (`0` High, `2` Medium `CSP`/`SRI`, `5` Low, `3` Info); Gitleaks `0` secret; `/metrics` & `/swagger` HTTP `403` |
| **Wave 3 — Diễn tập DR & Rollback (`M12`)** | `sha-2db3912d01c5` <-> `sha-03d08096ea51` · [DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md](../reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) | `pg_dump -Fc` `0,356s` (`295.282` bytes), `pg_restore` cô lập `1,132s` (`exit 0`), **`8/8` bảng khớp `100%`** (`710/710` dòng); `--rollback` **`9,923s`**, khôi phục tiến **`8,661s`**, dọn sạch `LEFT_CONTAINER=0` |
| **Wave 3 — Tái kiểm định `axe-core` WCAG 2.1 AA (`M08`)** | `sha-2db3912d01c5` · [WCAG-21-AA-RETEST-WEEK11.md](../reports/a11y/WCAG-21-AA-RETEST-WEEK11.md) | **`6/6` tuyến gốc Tuần 10 đạt `0` vi phạm tự động** (`5/5` `<title>` riêng, `8/8` Tab focus, `0 px` tràn `375×812`); tuyến mới `/platform-monitoring` ghi nhận minh bạch `1` lỗi `serious` (`label-content-name-mismatch` ở `admin-layout.ts:472`) đưa vào backlog 1 dòng |
| **Wave 3 — Đối chiếu SQL Tồn phòng & Đệm 30p (`M03`)** | `hotel_saas_staging` (`sha-2db3912d01c5`) · [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](../reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) | **`0` double-booking (`100% >= 99%`)**, `47/47` cơ sở `BufferMinutes = 30`, ghi nhận minh bạch `14/14` giữ chỗ quá hạn còn ở `Status = 1` và `5` tenant `K6 * Chain` đang công bố |
| **Wave 3 — Kiểm chứng AI Grounding (`M16`)** | `sha-2db3912d01c5` · [M16-AI-GROUNDING-VERIFICATION-WEEK11.md](../reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md) | **`8/8` HTTP `200`** (`7/8` `gemini-3.5-flash-lite` + `1/8` `rule-fallback`), `772,9–2.897,5 ms`, **`0` ảo giác (`100%` khớp DB)**; ghi nhận trung thực `aiSummary.calls24h = 0` với gọi B2C ẩn danh |
| **Wave 3 — Playwright Staging `19/19` & RBAC/PII (`M19`)** | `sha-2db3912d01c5` · [PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md](../reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) | **`19/19` PASS (`102,79s`, `0` skipped, `0` failed, `0` flaky)** (`17/17` cũ + `2/2` `platform-monitoring.spec.ts`); RBAC `401/403/200` (`5/5` healthy, `lokiAvailable=true`); khử PII `w11-pii-25bc64469b` -> `[REDACTED]` (`LEAKED_PII=[]`) |
| **UAT / KPI-01 / KPI-02 / SUS người dùng thật** | `GAP-W11-03` | **`WAITING FOR HUMAN PARTICIPANTS`** (`0` lượt người thật; phần kiểm toán SQL `M03` đã xong, phần trải nghiệm/bấm giờ/phiếu khảo sát con người chờ thực hiện trên Staging ổn định) |
| **Báo cáo Hội đồng 9 chương & Đạo văn `<= 20%`** | `GAP-W11-05` | **Đang thực hiện theo Chặng 3 (`22/12 - 25/12/2026`)** — đồng bộ toàn bộ biên bản Wave 3 vừa khóa vào quyển báo cáo và nộp kiểm tra trùng lặp |

---

## 2. Danh mục mục tiêu và nhiệm vụ trọng tâm Tuần 11 (`17/12 - 25/12/2026`)

| Mã nhiệm vụ | Ưu tiên | Nội dung cần hoàn thành | Chỉ tiêu liên kết | Người phụ trách | Trạng thái cập nhật (`17/12/2026`) |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `GAP-W11-01` | **P0** | Xây dựng và triển khai bảng điều khiển truy vết 4 tầng tiếng Việt theo `CorrelationId` (`/platform-monitoring`) cho `SuperAdmin`: Backend tổng hợp Loki/Prometheus/Health & khử PII (An) + UI Angular Signals `OnPush` (Nguyên) + Tầng 1 `ClientErrorTelemetryHandler` & test `403`/E2E (Tân). | `OPS-01`, `M19` | An, Nguyên & Tân | **Đã hoàn thành & nghiệm thu kỹ thuật** ([PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77)–[#80](https://github.com/GinNgo/hotel-saas-v2/pull/80), `sha-2db3912d01c5`, `19/19` Playwright PASS, khử PII `LEAKED_PII=[]`) |
| `GAP-W11-02` | **P0** | Thực hiện quét bảo mật động `OWASP ZAP Baseline` trên Staging, diễn tập khôi phục `pg_dump`/`pg_restore` (`8` bảng cốt lõi) kết hợp `deploy/deploy.sh --rollback` đo `RTO/RPO`, kiểm chứng `M16`, tách dữ liệu Demo `34` tỉnh khỏi tenant tải `k6`, và xuất `Vitest Coverage` Frontend (`@vitest/coverage-v8`). | `M15`, `M12`, `M16`, `M18` | An & Nguyên | **Hoàn tất 4/4 biên bản kiểm định** (`ZAP`, `DR/Rollback`, `M16`, `Coverage FE`); còn hạng mục vận hành ẩn `5` tenant `K6 * Chain` (đã kiểm kê chỉ đọc trong biên bản `M03`) trước buổi demo |
| `GAP-W11-03` | **P0** | Tổ chức phiên trải nghiệm với người tham gia thật để hoàn thành biên bản `29` ca UAT 3 vai trò, đo đồng hồ bấm giờ `KPI-01 >= 10` lượt (`<= 3 phút`), `KPI-02` (`<= 2 phút`), đối chiếu SQL `M03 >= 99%` và thu đủ `>= 10` phiếu khảo sát `SUS` hợp lệ. | `M01`, `M02`, `M03`, `M04`, `M05` | Tân & Nguyên (An hỗ trợ môi trường) | **Hoàn tất SQL `M03` (`100%` sạch)** · **UAT / KPI-01 / KPI-02 / SUS: `WAITING FOR HUMAN PARTICIPANTS`** (`0` lượt người thật) |
| `GAP-W11-04` | **P1** | Chạy tái kiểm định `axe-core` WCAG 2.1 AA sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) trên 6 tuyến hiện hữu + `/platform-monitoring` và chạy hồi quy `17/17` + ca mới Playwright E2E sau tích hợp. | `M08 (NFR-06/07)`, `M19` | Nguyên & Tân | **Đã hoàn thành kiểm định** (`6/6` tuyến Tuần 10 đạt `0` vi phạm; `1` lỗi backlog 1 dòng ở `/platform-monitoring`; Playwright `19/19` PASS) |
| `GAP-W11-05` | **P0** | Hoàn thiện quyển Báo cáo Hội đồng 9 chương theo Mẫu 5 Khoa CNTT, kiểm soát văn phong học thuật tự nhiên và nộp kiểm tra đạo văn đạt tỷ lệ trùng lặp `<= 20%` trong khung `17/12 - 25/12/2026`. | Quy định Khoa CNTT (`<= 20%`) | Cả nhóm (An chủ trì tích hợp) | **Đang thực hiện (Chặng 3: `22/12 - 25/12/2026`)** — chờ bổ sung số liệu UAT/KPI/SUS người thật để khóa báo cáo |

---

## 3. Lịch trình phối hợp từ `17/12/2026` đến `25/12/2026`

Để các hoạt động quét bảo mật tự động hoặc diễn tập khôi phục không làm gián đoạn phiên trải nghiệm của người tham gia thật trên `https://luxustay.duckdns.org`, nhóm phân tách khung giờ thực hiện như sau:

1. **Chặng 1 (`17/12 - 19/12/2026`) - Phát triển độc lập & Thu thập người dùng đợt 1:**
   - **Khung giờ ban ngày (`08:00 - 21:00 UTC+7`):** Giữ ổn định môi trường Staging `sha-433d1ba7c5fb` để Tân và Nguyên mời người tham gia thật thực hiện UAT 3 vai trò, bấm giờ `KPI-01` (`>= 10` lượt), `KPI-02`, đối chiếu `M03` trên DB Staging và điền phiếu `SUS`.
   - **Song song trên nhánh riêng:** An xây dựng Backend `PlatformMonitoringController` đọc Loki/Prometheus nội bộ, khử PII và test xUnit/RBAC; Nguyên dựng giao diện `/platform-monitoring` (Signals + `OnPush` + WCAG AA), cài `@vitest/coverage-v8` xuất `Vitest Coverage` (`M18`) và chạy `axe-core` WCAG 2.1 AA chế độ chỉ đọc; Tân triển khai Tầng 1 `ClientErrorTelemetryHandler` (`X-Correlation-Id`).
2. **Chặng 2 (`20/12 - 21/12/2026`) - Kiểm định bảo mật, Diễn tập DR/Rollback & Triển khai `/platform-monitoring`:**
   - **Khung giờ thấp điểm (`22:00 - 02:00 UTC+7`):** An chạy `OWASP ZAP Baseline` trên Staging, thực hiện diễn tập `pg_dump` -> `pg_restore` sang cơ sở dữ liệu kiểm thử độc lập (`8` bảng cốt lõi, tuyệt đối không ghi đè DB Staging đang chạy), diễn tập `deploy/deploy.sh --rollback` đo `RTO/RPO`, và tách dữ liệu Demo `34` tỉnh khỏi tenant tải `k6`.
   - Hợp nhất các nhánh `/platform-monitoring` qua CI 4 chặng lên Staging; Nguyên quét `axe-core` cho `/platform-monitoring`; Tân chạy hồi quy `17/17` kịch bản Playwright E2E + ca kiểm tra RBAC `403`/hiển thị `/platform-monitoring`; chốt sổ đủ `>= 10` phiếu `SUS`, `KPI-01 >= 10` lượt và toàn bộ bảng đo `KPI-02`, `M03`.
3. **Chặng 3 (`22/12 - 25/12/2026`) - Khóa số liệu Báo cáo Hội đồng, Kiểm tra Đạo văn (`<= 20%`) & Chuẩn bị Bảo vệ:**
   - Đồng bộ toàn bộ số liệu thực nghiệm đã xác minh vào quyển Báo cáo tổng kết 9 chương và bộ slide trình chiếu.
   - Rà soát từng chương để loại bỏ câu chữ sáo rỗng, trích dẫn đúng nguồn cho mọi chuẩn/thư viện, chạy kiểm tra trùng lặp chính thức đạt ngưỡng **`<= 20%`** trước hạn `25/12/2026` và chốt thẻ phát hành `v2.0.0`.

---

## 4. Phân công chi tiết Ngô Võ Tuấn An (`24TX810001`)

**GitHub:** `GinNgo` · **Nhánh:** `feature/an-week11-monitoring-zap-dr-thesis`

### 4.1. `GAP-W11-01` (P0) - Backend Giám sát & Truy vết 4 tầng theo `CorrelationId` (`/api/platform/monitoring/*`)

Xây dựng lớp Backend cho tuyến quản trị nền tảng `/platform-monitoring` (khớp sơ đồ Hình 7.2 trong Báo cáo Hội đồng và `implementation_plan.md` §3.1–3.2; chỉ cho phép `GlobalRole == SuperAdmin`, các vai trò khác phải bị từ chối fail-closed `HTTP 401/403`) đọc trực tiếp **Loki + Prometheus nội bộ** và các dịch vụ hạ tầng, trả dữ liệu đã **khử sạch PII/Secret** cho Frontend (do Nguyên phụ trách hiển thị):

1. **Tổng hợp Truy vết Lỗi 4 Tầng Clean Architecture theo `CorrelationId`:**
   - Ánh xạ từng sự kiện/request theo `CorrelationId` xuyên suốt 4 tầng bằng tiếng Việt tự nhiên kèm gợi ý xử lý: `Tầng 1 Client (Angular Global ErrorHandler + X-Correlation-Id)` -> `Tầng 2 Controller/Middleware (Route, HTTP Status, Auth/Tenant Guard, RBAC Bitmask & SePay Signature)` -> `Tầng 3 Service/CQRS (MediatR, FluentValidation, Firebase / SePay / SMTP)` -> `Tầng 4 Data (EF Core PostgreSQL 17 23505/23P01, Slow SQL & Cache)`.
2. **5 Thẻ Sức khỏe Hạ tầng Realtime:**
   - `PostgreSQL 17`, `Cache` (In-Memory/Redis), `Firebase Admin` (SDK + JWKS), `Gmail SMTP` và `SePay Webhook` (chỉ trả trạng thái Sẵn sàng/Lỗi và độ trễ ms, tuyệt đối không lộ secret hay chuỗi kết nối).
3. **Nhật ký SePay Webhook, Email SMTP & Hạn mức AI đã khử PII:**
   - Truy vấn thống kê `p50/p95/p99`, tách bạch `HTTP 429` với `HTTP 5xx`, lọc nhật ký SePay Webhook, Gmail SMTP và `AiUsageLogs` đã che email/SĐT/token.
4. **Xác nhận `SubscriptionPayments` 1 Chạm:**
   - Kết nối luồng duyệt nhanh `POST /api/platform/subscriptions/payments/{id}/confirm` có ghi vết `AuditLogs`, đồng thời tách sạch dữ liệu Demo `34` tỉnh/thành khỏi tenant dùng để chạy tải `k6`.

**Tiêu chí nghiệm thu:**
- Viết đầy đủ bài kiểm thử xUnit cho `/api/platform/monitoring/**` và RBAC (xác nhận `SuperAdmin` nhận `HTTP 200`, `Owner`/`Manager`/`Receptionist`/ẩn danh bị chặn `HTTP 401/403`, không rò rỉ khóa bí mật, chuỗi kết nối hay PII).

### 4.2. `GAP-W11-02` (P0) - Quét `OWASP ZAP Baseline` (`M15`) và Diễn tập `--rollback` + `pg_dump`/`pg_restore` (`M12`)

1. **Quét bảo mật động `OWASP ZAP Baseline` (`docs/reports/security/OWASP-ZAP-WEEK11.md`):**
   - Thực thi container chính thức `ghcr.io/zaproxy/zaproxy:stable` (`zap-baseline.py`) hướng vào `https://luxustay.duckdns.org` trong khung giờ thấp điểm.
   - Thống kê đầy đủ số lượng quy tắc `PASS`, `WARN-NEW` (`Informational / Low / Medium / High`) và `FAIL-NEW`.
   - Rà soát các header bảo mật tại `deploy/Caddyfile` và `frontend/nginx.conf` (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, cờ cookie `HttpOnly`/`Secure`/`SameSite`). Nếu phát hiện cảnh báo `Medium/High` có thể khắc phục an toàn, thực hiện bản vá và quét lại trước/sau; ghi nhận trung thực giới hạn của Baseline Scan thụ động.
2. **Diễn tập khôi phục cơ sở dữ liệu và lùi phiên bản ứng dụng (`docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md`):**
   - **Phần A - Sao lưu & Khôi phục PostgreSQL 17:** Chạy `pg_dump -Fc` xuất bản sao lưu nhị phân (lưu ngoài Git, kiểm tra quyền `0600`), dùng `pg_restore` nạp vào cơ sở dữ liệu kiểm thử độc lập `hotel_saas_dr_verify` (không chạm vào `hotel_saas_staging`), đối chiếu khớp `100%` số dòng trên **`8` bảng cốt lõi (`Tenants`, `Properties`, `Users`, `Rooms`, `Reservations`, `Payments`, `Invoices`, `AuditLogs`)** và đo thời gian khôi phục thực tế.
   - **Phần B - Diễn tập Rollback container trên VPS:** Thực thi **`deploy/deploy.sh --rollback`** lùi về thẻ ảnh liền trước rồi tiến lại thẻ ảnh hiện hành, ghi dấu mốc thời gian từng bước và xác nhận `/health` + `/health/ready` trả `HTTP 200` trong suốt quá trình để tính `RTO` (mục tiêu `<= 15 phút`) và `RPO` thực tế.

### 4.3. `GAP-W11-05` (P0) - Tổng hợp Báo cáo Hội đồng 9 chương và Kiểm tra Đạo văn (`<= 20%`)

- Chủ trì hợp nhất nội dung Báo cáo tổng kết Đề tài 578 (`docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md` và bản nộp Hội đồng 9 chương theo Mẫu 5 Khoa CNTT).
- Kiểm tra chéo mọi con số trong báo cáo khớp `1:1` với các biên bản thực nghiệm trong `docs/reports/**`.
- Thực hiện kiểm tra tỷ lệ trùng lặp trên hệ thống kiểm tra đạo văn theo quy định của Khoa trong khung `17/12 - 25/12/2026`, chỉnh sửa câu chữ học thuật tự nhiên đảm bảo tỷ lệ trùng lặp chung **`<= 20%`**.

### 4.4. Phạm vi file của Ngô Võ Tuấn An

- **`ALLOWED FILES`:**
  - `backend/src/HotelSaas.Application/Platform/**` (hoặc thư mục query/service giám sát nền tảng tương ứng)
  - `backend/src/HotelSaas.Infrastructure/Services/*Monitoring*`
  - `backend/src/HotelSaas.WebApi/Controllers/Platform*Controller.cs`
  - `backend/tests/HotelSaas.WebApi.Tests/**` & `backend/tests/HotelSaas.Application.Tests/**` (chỉ các file test mới của `/platform-monitoring` & RBAC)
  - `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/OWASP-ZAP-WEEK11.md`
  - `docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md`
  - `docs/reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md`
  - `docs/reports/BAO-CAO-TUAN-11-NGO-VO-TUAN-AN-24TX810001.md`
  - `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md`
- **`FORBIDDEN FILES`:**
  - `frontend/**` (giao diện `/platform-monitoring` do Nguyên phụ trách; Tầng 1 `ClientErrorTelemetryHandler` & E2E do Tân phụ trách)
  - `docs/reports/uat/**`, `docs/reports/a11y/**`, `docs/reports/load-tests/**`
  - Báo cáo cá nhân của Nguyên và Tân.

---

## 5. Phân công chi tiết Nguyễn Khôi Nguyên (`24TX810011`)

**GitHub:** `khoinguyen1310` · **Nhánh:** `feature/nguyen-week11-sus-a11y-retest-thesis`

### 5.1. `GAP-W11-01` & `GAP-W11-02` (P0) - Giao diện Frontend `/platform-monitoring` và Xuất `Vitest Coverage` (`M18`)

1. **Giao diện Angular 22 `/platform-monitoring` (`frontend/src/app/features/platform-monitoring/**`):**
   - Triển khai 100% Standalone Component với Angular Signals + `ChangeDetectionStrategy.OnPush`, tái sử dụng `<app-page-header>`, `<app-stat-card>`, `<app-status-badge>`, `<app-empty-state>` và pipe `businessDate`, đạt chuẩn tương phản WCAG 2.1 AA và chế độ Sáng/Tối (`VI/EN` qua `TranslatePipe`).
   - Hiển thị đủ 4 khối theo thiết kế Hình 7.2: (1) **5 Thẻ Sức khỏe Hạ tầng Realtime** (`PostgreSQL 17`, `Cache`, `Firebase Admin`, `Gmail SMTP`, `SePay Webhook`); (2) **Sơ đồ Truy vết Lỗi 4 Tầng tiếng Việt theo `CorrelationId`** (`Client -> Controller -> Service -> Data`); (3) **Nhật ký SePay Webhook, SMTP & AI Quota đã che PII**; (4) **Bảng Duyệt Nhanh `SubscriptionPayments` 1 chạm** (`POST /api/platform/subscriptions/payments/{id}/confirm`).
2. **Xuất báo cáo `Vitest Coverage` Frontend (`M18`):**
   - Cài đặt `@vitest/coverage-v8` trong `frontend/package.json` (`--save-dev`), cấu hình xuất báo cáo độ bao phủ `Line / Branch %` cho các phân hệ Frontend lõi (`Booking`, `Pricing`, `Payments`, `RBAC`) và đối chiếu ngưỡng `>= 70%` vào hồ sơ `M18`.

### 5.2. `GAP-W11-03` (P0) - Thu thập `>= 5` phiếu khảo sát `SUS` thực tế (Nhóm B2C & Quản lý) và phối hợp đo `KPI-01`

1. Mời tối thiểu **5 người tham gia thật** (không trùng với 3 thành viên nhóm phát triển và không trùng với danh sách 5 người nhóm vận hành của Tân) trực tiếp thao tác trên `https://luxustay.duckdns.org` ở hai nhóm vai trò:
   - **Khách hàng đặt phòng trực tuyến (B2C):** Tìm kiếm cơ sở lưu trú, lọc theo tỉnh/thành hoặc AI Smart Search, xem chi tiết hạng phòng, báo giá và giữ phòng tạm 15 phút (dừng trước bước chuyển tiền thật).
   - **Quản lý khách sạn / Quản lý doanh thu:** Xem Dashboard biểu đồ doanh thu, báo cáo công suất/doanh thu, cấu hình bảng giá và xem xét hộp thoại xác nhận mức giá do AI đề xuất.
2. Phối hợp cùng Tân ghi nhận thời gian thao tác thực tế cho **`KPI-01` (Tìm kiếm và giữ phòng trực tuyến `<= 3 phút`, tổng mẫu toàn nhóm `>= 10` lượt)** từ lúc người dùng bắt đầu nhập điều kiện tìm kiếm trên trang chủ đến khi màn hình hiển thị mã giữ chỗ `RES-XXXXXX` ở trạng thái `PendingPayment`.
3. Thu phiếu `SUS` 10 câu hỏi tiếng Việt (thang đo Likert `1 - 5`), mã hóa ẩn danh người tham gia (`P-B2C-01..`, `P-MGR-01..` - không ghi họ tên thật, email hay số điện thoại vào Git), chấm điểm theo đúng công thức Brooke (1996) và chuyển dữ liệu thô đã ẩn danh để đối chiếu tổng hợp cùng Tân.

### 5.3. `GAP-W11-04` (P1) - Tái kiểm tra WCAG 2.1 AA (`M08`) sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501)

- Chạy lại bộ quét `axe-core` cùng kiểm tra điều hướng bàn phím thủ công (`Tab`, `Shift+Tab`, `Enter`, `Escape`, bẫy tiêu điểm trên hộp thoại xác nhận giá AI và modal hóa đơn) trên **6 màn hình hiện hữu** (`Dashboard`, `Reports`, `Rates`, `Room Types`, `Promotions`, `B2C Booking`) **cộng tuyến mới `/platform-monitoring`** trên bản Staging.
- Lập biên bản so sánh Trước (`12/12/2026`, tại [WCAG-21-AA-AUDIT-WEEK10.md](../reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md)) và Sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) tại `docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md`: xác nhận các lỗi tương phản `3,76:1` / `4,42:1`, tiêu đề trang quản trị và `aria-label` đã được xử lý hay còn điểm tồn đọng nào cần ghi nhận trung thực.

### 5.4. `GAP-W11-05` (P0) - Biên soạn các mục Báo cáo Hội đồng và kiểm soát trùng lặp `<= 20%`

- Soạn thảo và chuẩn hóa văn phong tự nhiên cho các phần thuộc phạm vi phụ trách trong Báo cáo Hội đồng: Thiết kế & Tối ưu hiệu năng tìm kiếm 34 tỉnh/thành, Kết quả thực nghiệm k6 (`Public Search`, `AI Smart Search`, `SignalR 25.544 phiên WS`), Biểu đồ doanh thu & AI Dynamic Pricing có kiểm soát con người, Độ bao phủ Frontend `Vitest Coverage` (`M18`), và Đánh giá khả năng tiếp cận giao diện WCAG 2.1 AA (`M08`) + Phân tích `SUS` (`M05`).
- Tự rà soát trích dẫn và diễn đạt lại các định nghĩa kỹ thuật (như công thức tính điểm SUS, chuẩn WCAG 2.1, giao thức SignalR) bằng lời văn học thuật rõ ràng, không sao chép nguyên văn tài liệu mạng để giữ tỷ lệ trùng lặp `<= 20%`.

### 5.5. Phạm vi file của Nguyễn Khôi Nguyên

- **`ALLOWED FILES`:**
  - `frontend/src/app/features/platform-monitoring/**`
  - `frontend/src/app/core/services/platform-monitoring*`
  - `frontend/src/app/app.routes.ts`, `frontend/src/app/layouts/admin-layout/**`, `frontend/src/app/core/i18n/core.{vi,en}.ts`
  - `frontend/package.json`, `frontend/package-lock.json`, `frontend/vitest.config.*`
  - `docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md`
  - `docs/reports/load-tests/**` & `docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md`
  - `docs/reports/evidence/week11/a11y-*.png`, `docs/reports/evidence/week11/sus-nguyen-*.png`
  - `docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md`
- **`FORBIDDEN FILES`:**
  - `backend/**`, `frontend/src/app/core/handlers/**`, `frontend/src/app/core/interceptors/**`, `frontend/src/app/app.config.ts`, `frontend/e2e/**`, `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/**`, `docs/reports/dr/**`, `docs/reports/uat/**`
  - Báo cáo cá nhân của An và Tân.

---

## 6. Phân công chi tiết Trần Trọng Tân (`24TX810025`)

**GitHub:** `trantrongtan096` · **Nhánh:** `feature/tan-week11-human-uat-kpi-sus-thesis`

### 6.1. `GAP-W11-01` & `GAP-W11-04` (P0/P1) - Tầng 1 `ClientErrorTelemetryHandler`, Kiểm tra RBAC `403` & Playwright E2E (`M19`)

1. **Triển khai Tầng 1 Telemetry (`ClientErrorTelemetryHandler` & `X-Correlation-Id`):**
   - Bổ sung bộ bắt lỗi toàn cục Angular (`ClientErrorTelemetryHandler`) và gắn/đọc tiêu đề `X-Correlation-Id` trên luồng HTTP Frontend (`frontend/src/app/core/handlers/**`, `frontend/src/app/core/interceptors/**`, `frontend/src/app/app.config.ts`) để sự cố phía trình duyệt nối mạch 4 tầng với Backend `/platform-monitoring`.
2. **Kiểm thử RBAC `403` & Hồi quy Playwright E2E (`M19`):**
   - Sau khi tích hợp `/platform-monitoring` lên Staging, chạy lại trọn bộ `17` kịch bản Playwright (`core-flows.spec.ts`, `housekeeping-crm.spec.ts`, `week9-operations.spec.ts`) và bổ sung kịch bản kiểm tra quyền truy cập `/platform-monitoring` (`SuperAdmin` mở được bảng giám sát 4 tầng, các vai trò khác nhận `403`/điều hướng `/forbidden`).
   - Bảo đảm tắt `E2E_ALLOW_MUTATIONS=false` ngay sau lượt chạy và khôi phục trạng thái phòng thử nghiệm về `Clean`.

### 6.2. `GAP-W11-03` (P0) - Nghiệm thu UAT người thật `29` ca, đo `KPI-01 >= 10` lượt / `KPI-02`, đối chiếu SQL `M03 >= 99%` và `>= 10` phiếu `SUS`

1. **Tổ chức phiên UAT người dùng thật cho 3 vai trò vận hành trên Staging (`29` ca nghiệp vụ):**
   - Sử dụng bộ kịch bản đã khóa tại [UAT-OPERATIONS-KPI-WEEK10.md](../reports/uat/UAT-OPERATIONS-KPI-WEEK10.md) trên doanh nghiệp thử nghiệm cô lập `Khach San Sai Gon Central Luxury` (không chạm dữ liệu khách hàng thật):
     - **Lễ tân (`UAT-REC-01..09`, `9` ca):** Đặt phòng tại quầy, tra cứu CRM & cảnh báo Blacklist/VIP, nhận phòng, bàn giao mã PIN khóa phòng mô phỏng sau khi `CheckedIn`, trả phòng và kiểm tra chặn truy cập trái quyền.
     - **Thu ngân (`UAT-CS-01..11`, `11` ca):** Mở ca thu ngân, thu tiền mặt, đối chiếu giao dịch chuyển khoản VietQR tách riêng khỏi tiền mặt trong két, duyệt/chi hoàn tiền `D23`, kiểm đếm cuối ca, đóng ca và xem/gửi hóa đơn PDF A4.
     - **Nhân viên buồng phòng trên khung nhìn di động `375x812` (`UAT-HK-01..09`, `9` ca):** Nhận thông báo công việc qua SignalR, tự nhận việc và chuyển trạng thái `Dirty -> Cleaning -> Clean`, kiểm tra quy tắc chặn nhận phòng bẩn `BR-HK01` và thao tác một tay trên màn hình di động.
   - Ghi nhận trung thực từng ca do người tham gia thực hiện (`PASS`, `FAIL` hoặc `BLOCKED`), nhận xét định tính của người dùng và các điểm còn gây lúng túng.
2. **Đo thời gian hoàn thành tác vụ người thật `KPI-01`, `KPI-02` và đối chiếu SQL `M03 >= 99%`:**
   - **`KPI-01` (`<= 180 giây` / `3 phút`):** Tổng hợp tối thiểu **`10` lượt** người dùng thật thực hiện tìm kiếm và giữ phòng trực tuyến (phối hợp cùng nhóm người tham gia B2C của Nguyên).
   - **`KPI-02` (`<= 120 giây` / `2 phút` cho từng nghiệp vụ):** Đo tối thiểu `5` lượt thao tác **Nhận phòng tại quầy (`Check-in`)** và `5` lượt thao tác **Trả phòng & xuất hóa đơn tại quầy (`Check-out`)** của người tham gia đóng vai lễ tân/thu ngân.
   - **Đối chiếu `M03 >= 99%` trực tiếp trên DB Staging:** Thực hiện truy vấn SQL kiểm tra tồn phòng và đệm dọn phòng 30 phút giữa các lượt khách trên `hotel_saas_staging`, xác nhận tỷ lệ khớp lịch phòng `>= 99%` và `0` ca đặt vi phạm khoảng đệm 30 phút.
   - Bảng ghi nhận phải có mã ẩn danh người tham gia, thời điểm bắt đầu, thời điểm kết thúc, tổng số giây, trạng thái hoàn thành, giá trị trung bình, trung vị (`median`) và tỷ lệ đạt ngưỡng (`% <= mục tiêu`). Tuyệt đối không lấy thời gian chạy tự động của Playwright làm số đo KPI người dùng.
3. **Thu `>= 5` phiếu `SUS` nhóm Vận hành và tổng hợp bảng `SUS` toàn nhóm (`>= 10` phiếu hợp lệ):**
   - Thu tối thiểu `5` phiếu từ người tham gia đã trực tiếp đóng vai Lễ tân, Thu ngân và Nhân viên buồng phòng.
   - Phối hợp với Nguyễn Khôi Nguyên hợp nhất toàn bộ `>= 10` phiếu hợp lệ vào biên bản chính thức `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md`, tính điểm từng phiếu, điểm trung bình toàn nhóm, độ lệch chuẩn và phân tích các câu hỏi có điểm điều chỉnh thấp nhất. Nếu điểm thực tế thấp hơn mục tiêu `80/100` (hoặc ngưỡng chấp nhận `68/100`), báo cáo nguyên trạng con số thật và phân tích nguyên nhân UX.

### 6.3. `GAP-W11-05` (P0) - Biên soạn các mục Báo cáo Hội đồng và kiểm soát trùng lặp `<= 20%`

- Biên soạn các mục thuộc phạm vi phụ trách trong Báo cáo Hội đồng: Phân hệ Vận hành nội bộ (`CashierShift`, `GuestProfile`, `SmartLock` chỉ cấp PIN khi `CheckedIn`), Chiến lược & Kết quả kiểm thử đầu cuối Playwright E2E `17/17` + `/platform-monitoring`, Kết quả thực nghiệm người dùng thật (`UAT 29 ca`, `KPI-01 >= 10` lượt, `KPI-02`, đối chiếu `M03 >= 99%`, `SUS >= 10 phiếu`), đồng thời rà soát toàn bộ danh mục hình vẽ, bảng biểu và liên kết minh chứng không gãy (`100%` hợp lệ) phục vụ kiểm tra đạo văn `<= 20%`.

### 6.4. Phạm vi file của Trần Trọng Tân

- **`ALLOWED FILES`:**
  - `frontend/src/app/core/handlers/**`, `frontend/src/app/core/interceptors/**`, `frontend/src/app/app.config.ts` (chỉ cấu hình `ClientErrorTelemetryHandler` & `X-Correlation-Id`)
  - `frontend/e2e/**`
  - `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md`
  - `docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md`
  - `docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md`
  - `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md` & `docs/reports/uat/SUS-OPERATIONS-WEEK10.md` (chỉ cập nhật liên kết trỏ sang biên bản kết quả Tuần 11 nếu cần, bảo toàn lịch sử Tuần 10)
  - `docs/reports/evidence/week11/uat-*.png`, `docs/reports/evidence/week11/e2e-*.png`
  - `docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md`
- **`FORBIDDEN FILES`:**
  - `backend/**`, `frontend/src/app/features/platform-monitoring/**`, `frontend/src/app/core/services/platform-monitoring*`, `frontend/src/app/app.routes.ts`, `frontend/src/app/layouts/admin-layout/**`, `frontend/src/app/core/i18n/**`
  - `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/**`, `docs/reports/dr/**`, `docs/reports/a11y/**`, `docs/reports/load-tests/**`
  - Báo cáo cá nhân của An và Nguyên.

---

## 7. Quy định Kiểm tra Đạo văn Báo cáo Hội đồng (`17/12 - 25/12/2026`, Ngưỡng `<= 20%`)

1. **Ngưỡng bắt buộc:** Tỷ lệ trùng lặp tổng thể của quyển Báo cáo Hội đồng Đề tài 578 phải đạt **`<= 20%`** theo quy định của Khoa Công nghệ Thông tin - HCMUTE trong đợt kiểm tra từ `17/12/2026` đến `25/12/2026`.
2. **Nguyên tắc viết học thuật tự nhiên (Tránh văn mẫu và trùng lặp chéo):**
   - Viết trực diện vào kiến trúc thực tế của `Hotel SaaS Platform v2` (tên lớp, thực thể, quy tắc `D23/D24`, `BR-HK01`, số liệu thực nghiệm của chính đề tài), hạn chế chép dài các đoạn lý thuyết tổng quan phổ biến về Cloud Computing, Clean Architecture, Angular hay PostgreSQL từ giáo trình/trang web bên ngoài.
   - Mọi định nghĩa chuẩn quốc tế (Brooke 1996 cho SUS, W3C WCAG 2.1 AA, OWASP ASVS/Top 10, RFC 7807) phải được tóm lược ngắn gọn bằng lời văn riêng và gắn trích dẫn tài liệu tham khảo IEEE/APA chuẩn xác.
   - Không dán nguyên khối mã nguồn dài hàng trăm dòng hoặc tệp JSON/log thô vào thân chương báo cáo chính (chỉ trích đoạn thuật toán ngắn `10 - 20` dòng tiêu biểu hoặc trình bày bằng bảng/lưu đồ thiết kế).
   - Tránh các lối diễn đạt khuếch đại ý nghĩa, cấu trúc đối xứng sáo rỗng hoặc lời dẫn chung chung kiểu văn mẫu sinh tự động; ưu tiên câu văn ngắn gọn, dùng động từ trực tiếp và nêu đúng số liệu thực tế.
3. **Quy trình kiểm soát nội bộ trước khi nộp quét chính thức:**
   - Ngày `22/12/2026`: Khóa bản ghép 9 chương lần 1, cả 3 thành viên đọc chéo từng chương để kiểm tra tính thống nhất thuật ngữ, số liệu, hình chụp đã che PII và trích dẫn.
   - Ngày `23 - 24/12/2026`: Chạy kiểm tra trùng lặp lần 1, biên tập lại bất kỳ đoạn lý thuyết nào có chỉ số trùng cục bộ cao để đưa tỷ lệ tổng về mức an toàn (mục tiêu nội bộ `<= 15%`, cam kết đạt chuẩn Khoa `<= 20%`).
   - Ngày `25/12/2026`: Hoàn tất nộp bản kiểm tra đạo văn chính thức kèm biên nhận/kết quả kiểm tra.

---

## 8. Quy tắc Bảo mật, Trung thực Học thuật và Hợp nhất Git

1. **Zero-Secrets & Ẩn danh dữ liệu người tham gia (`AGENTS.md` §6):**
   - Không lưu họ tên đầy đủ, email cá nhân, số điện thoại, chữ ký tay hoặc khuôn mặt của người tham gia khảo sát UAT/SUS trong bất kỳ tệp nào đưa lên GitHub (chỉ sử dụng mã ẩn danh `P-01..P-10` và nhóm vai trò trải nghiệm).
   - Không đưa mật khẩu, API Key, JWT, `lookupToken`, `SmartLockPin` nguyên bản hoặc tệp sao lưu `.dump`/`.sql` của cơ sở dữ liệu vào kho mã nguồn.
2. **Trung thực học thuật tuyệt đối:**
   - Mọi phiếu `SUS`, dòng bấm giờ `KPI-01`/`KPI-02` và nhận xét UAT phải đến từ người tham gia thật trực tiếp thao tác trên hệ thống. Nghiêm cấm tự điền phiếu hoặc chỉnh sửa điểm số.
   - Giữ phân biệt rõ ràng giữa kiểm chứng tự động (`Playwright`, `xUnit`, `Vitest`, `k6`, `axe-core`, `OWASP ZAP`) với đánh giá của con người thật.
3. **Kỷ luật Git & Cổng chất lượng CI/CD:**
   - Mọi thay đổi được thực hiện trên nhánh cá nhân của từng thành viên, commit bằng đúng tài khoản GitHub cá nhân, gắn `Co-authored-by:` cho các hạng mục phối hợp, vượt qua đủ 4 cổng CI (`0` lỗi build, `0` cảnh báo, `100%` unit/integration test PASS, `0` lỗ hổng bảo mật, `100%` liên kết tài liệu hợp lệ) và hợp nhất vào `develop` rồi `main` bằng `--no-ff`.

---

## 9. Danh mục sản phẩm bàn giao cuối Tuần 11

| STT | Sản phẩm / Biên bản bàn giao | Đường dẫn trong kho mã nguồn | Người phụ trách | Trạng thái (`17/12/2026`) |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring` (BE + FE + Client Telemetry + Tests + Rollback Hotfix) | `backend/**`, `frontend/src/app/features/platform-monitoring/**`, `frontend/src/app/core/handlers/**`, `deploy/**` ([PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77)–[#82](https://github.com/GinNgo/hotel-saas-v2/pull/82)) | An, Nguyên & Tân | **Hoàn tất & Live Staging (`sha-2db3912d01c5`)** |
| 2 | Báo cáo `Vitest Coverage` Frontend (`M18`) | [COVERAGE-M18-FRONTEND-WEEK11.md](../reports/COVERAGE-M18-FRONTEND-WEEK11.md) | Nguyên | **Hoàn tất ([PR #79](https://github.com/GinNgo/hotel-saas-v2/pull/79))** |
| 3 | Biên bản quét bảo mật động `OWASP ZAP Baseline` trên Staging (`M15`) | [OWASP-ZAP-WEEK11.md](../reports/security/OWASP-ZAP-WEEK11.md) | An | **Hoàn tất (`0` High, `0` FAIL-NEW, Gitleaks `0`)** |
| 4 | Biên bản diễn tập `pg_dump`/`pg_restore` (`8/8` bảng) & `deploy/deploy.sh --rollback` đo `RTO/RPO` (`M12`) | [DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md](../reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) | An | **Hoàn tất (`8/8` khớp `100%`, rollback `9,923s`)** |
| 5 | Biên bản tái kiểm định WCAG 2.1 AA (`M08`) sau bản vá `4752e4b` (`6` tuyến cũ + `/platform-monitoring`) | [WCAG-21-AA-RETEST-WEEK11.md](../reports/a11y/WCAG-21-AA-RETEST-WEEK11.md) | Nguyên | **Hoàn tất (`6/6` tuyến Tuần 10 `0` lỗi; `1` backlog ở `/platform-monitoring`)** |
| 6 | Biên bản đối chiếu SQL tồn phòng & đệm 30 phút (`M03 >= 99%`) trên Staging | [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](../reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) | Tân | **Hoàn tất (`0` double-booking, `47/47` `BufferMinutes=30`)** |
| 7 | Biên bản kiểm chứng AI Grounding & `rule-fallback` (`M16`) | [M16-AI-GROUNDING-VERIFICATION-WEEK11.md](../reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md) | An | **Hoàn tất (`8/8` HTTP `200`, `0` ảo giác)** |
| 8 | Biên bản tái kiểm thử Playwright Staging `19/19` & RBAC/PII `/platform-monitoring` (`M19`) | [PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md](../reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) | Tân | **Hoàn tất (`19/19` PASS `102,79s`, `LEAKED_PII=[]`)** |
| 9 | Biên bản UAT người dùng thật `29` ca, bấm giờ `KPI-01 >= 10` lượt / `KPI-02` & tổng hợp `>= 10` phiếu `SUS` | `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md` *(chưa phát hành)* | Tân & Nguyên | **`WAITING FOR HUMAN PARTICIPANTS` (`0` lượt người thật)** |
| 10 | Báo cáo cá nhân Tuần 11 của ba thành viên | `docs/reports/BAO-CAO-TUAN-11-{NGO-VO-TUAN-AN-24TX810001,NGUYEN-KHOI-NGUYEN-24TX810011,TRAN-TRONG-TAN-24TX810025}.md` | Cả 3 thành viên | **Đang thực hiện (cuối Tuần 11)** |
| 11 | Báo cáo tiến độ & Khai báo sử dụng AI Tuần 11 | `docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md` & `docs/reports/KHAI-BAO-AI-TUAN-11-DE-TAI-578.md` | Cả nhóm | **Đang thực hiện (cuối Tuần 11)** |
| 12 | Báo cáo Tổng kết Đề tài 578 (Hội đồng 9 chương) đã kiểm tra đạo văn `<= 20%` | `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md` *(kèm hồ sơ nộp kiểm tra trùng lặp)* | Cả nhóm (An chủ trì) | **Đang thực hiện (Chặng 3: `22/12 - 25/12/2026`)** |
