# BÁO CÁO CÁ NHÂN TUẦN 11 — TRẦN TRỌNG TÂN
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

> **Trạng thái (`22/12/2026`):** `IN PROGRESS — LOCAL QUALITY GATE & PLAYWRIGHT 19/19 PASS; WAITING FOR HUMAN UAT / KPI / SUS PARTICIPANTS & THESIS PLAGIARISM CHECK`
> **Nguyên tắc minh bạch:** Báo cáo tách bạch rõ các phần đã được nhóm trưởng Ngô Võ Tuấn An (`GinNgo`) triển khai và công bố trước (`PR #78`, `PR #83`) với phần kiểm toán mã nguồn, kiểm thử hồi quy độc lập trên Local (`1,148/1,148` Backend xUnit, `1,224/1,224` Frontend Vitest, `19/19` Playwright Local), kiểm chứng Staging read-only và chuẩn bị bộ công cụ UAT/KPI/SUS do **Trần Trọng Tân (`trantrongtan096`)** trực tiếp thực hiện. Không tuyên bố hoàn thành `100%` khi chưa có dữ liệu người dùng thật và chưa có kết quả kiểm tra đạo văn chính thức.

---

## 1. Thông Tin Sinh Viên Và Đề Tài

| Hạng mục | Thông tin |
|---|---|
| **Đề tài** | Đề tài 578 — Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (**LuxeStay Cloud — Hotel SaaS Platform v2**) |
| **Đơn vị & GVHD** | Khoa CNTT — HCMUTE · ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`) |
| **Sinh viên** | **Trần Trọng Tân** — MSSV `24TX810025` · GitHub [`trantrongtan096`](https://github.com/trantrongtan096) |
| **Kho mã nguồn** | [`GinNgo/hotel-saas-v2`](https://github.com/GinNgo/hotel-saas-v2) · Staging: `https://luxustay.duckdns.org` |
| **Nhánh làm việc Tuần 11** | `feature/tan-week11-human-uat-kpi-sus-thesis` (worktree độc lập `D:\hotel-saas-v2-week11`) |
| **Khung thời gian** | `17/12/2026 – 25/12/2026` (mốc cập nhật số liệu: `22/12/2026`) |
| **Tài liệu phân công** | [KE-HOACH-CHI-TIET-TUAN-11.md](../team/KE-HOACH-CHI-TIET-TUAN-11.md) (Mục 6) · [GIAO-VIEC-VA-PROMPT-TUAN-11.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-11.txt) (Phần D) · [CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) |

---

## 2. Nhiệm Vụ Được Giao & Bảng Audit Thực Trạng (`M01–M19`)

Đối chiếu nhiệm vụ phân công cho Trần Trọng Tân trên mốc `origin/develop @ 4ac78fa`:

| Nhiệm vụ | Chỉ tiêu liên kết | Hiện trạng & Tác giả gốc | Trạng thái phân loại | Đóng góp xác minh của Tân (`22/12/2026`) |
|---|---|---|---|---|
| `GAP-W11-01`: Tầng 1 `ClientErrorTelemetryHandler`, `CorrelationInterceptor` (`X-Correlation-Id`), `app.config.ts` | `OPS-01`, `M19` | Đã hợp nhất qua [PR #78](https://github.com/GinNgo/hotel-saas-v2/pull/78) ([`9261af2`](https://github.com/GinNgo/hotel-saas-v2/commit/9261af277eb1e6ec9252bc002edf3d06f424cb96), tác giả `GinNgo`) | **`ALREADY IMPLEMENTED` + `VERIFIED INDEPENDENTLY`** | Audit đạt `10/10` tiêu chí; chạy lại `16/16` unit test PASS (trong `1,224/1,224` Vitest) & xác minh `POST /client-errors` HTTP `202` cục bộ |
| `GAP-W11-04`: Playwright E2E `19` kịch bản (`17` hồi quy + `2` `/platform-monitoring`) | `M19`, `M08` (`375×812`) | Biên bản `17/12` `19/19` Staging PASS qua [PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83) ([`5ab9796`](https://github.com/GinNgo/hotel-saas-v2/commit/5ab9796df0e10fdec96cc5172b4040982b756da5), `GinNgo`) | **`VERIFIED INDEPENDENTLY` (Local `19/19` & Staging Read-Only `5/5`)** · **`BLOCKED` (`14` ca Staging còn lại)** | Chạy độc lập **Local `19/19` PASS (`79,53s`)** và **Staging Read-Only `5/5` PASS (`19,67s`)** (`01`, `02`, `04`, `05`, `Monitoring 02` `401/403 -> /forbidden`) |
| `GAP-W11-03` (SQL `M03`): Đối chiếu tồn phòng & đệm 30 phút | `M03 (>= 99%)` | Biên bản `17/12` tại [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) ([PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83), `GinNgo`) | **`VERIFIED INDEPENDENTLY` (`22/12/2026`)** | Tái truy vấn trực tiếp `READ ONLY` trên `hotel_saas_staging` (`0` double-booking `100%`, `48/48` `BufferMinutes=30`) + PASS integration test đệm 30 phút (`1,148/1,148` xUnit) |
| `GAP-W11-03` (Người thật): UAT `29` ca 3 vai trò, `KPI-01`, `KPI-02`, `M06`, `M07`, `SUS >= 10` phiếu | `M01`, `M02`, `M04`, `M05`, `M06`, `M07` | Bộ công cụ thu thập & chấm điểm đã chuẩn bị bởi `trantrongtan096` | **`WAITING FOR HUMAN PARTICIPANTS`** | `0` lượt người dùng thật; sẵn sàng tổ chức phiên khi có tài khoản Staging cập nhật từ An |
| `GAP-W11-05`: Nội dung Báo cáo Hội đồng & Đạo văn `<= 20%` | Quy định Khoa CNTT | Bản thảo ngoài Git tại `thesis-contribution-tan.md` (`trantrongtan096`) | **`IN PROGRESS`** | Chờ điền số liệu người thật, bàn giao An ghép 9 chương và chạy kiểm tra đạo văn chính thức |

---

## 3. Baseline Mã Nguồn & Đối Chiếu Các Nhánh (`22/12/2026`)

| Tham chiếu | SHA | Ghi chú xác minh |
|---|---|---|
| **Baseline nhánh cá nhân (`HEAD`)** | [`4ac78fa6`](https://github.com/GinNgo/hotel-saas-v2/commit/4ac78fa6e8483fcfe7cd9df5a337e1ea501336bb) | Khớp `origin/develop` ([PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83)) — baseline chính thức của nhánh Tuần 11 |
| **`origin/main`** | [`a3408176`](https://github.com/GinNgo/hotel-saas-v2/commit/a34081760d94127e8b67a767656341c4404c7356) | [PR #84](https://github.com/GinNgo/hotel-saas-v2/pull/84) (`Merge develop`) |
| **`origin/feature/week11-578-acceptance`** *(chưa merge)* | [`ccedbb99`](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99) | `26` tệp (`+580/-197`) về SePay demo, AI radius, `platform-monitoring.page.ts`, `register.page.ts`, `booking-hold/status`. **Không** dùng làm baseline vì chưa được hợp nhất vào `develop` |
| **Tham chiếu triển khai Staging (`cd-vps.yml`)** | [CD Run `50887442883`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50887442883) (`2026-12-21T20:04:44Z`, `success`) | Chạy từ commit `ccedbb99`; tuy nhiên do không có quyền SSH vào VPS nên không khẳng định đây là bằng chứng duy nhất của container image digest đang chạy hiện tại |

---

## 4. Kết Quả Audit Client Error Telemetry (`PHASE 2`)

Rà soát trực tiếp `client-error-telemetry.handler.ts` (`405` dòng), `correlation.interceptor.ts` (`84` dòng), `app.config.ts` (`63` dòng) và 2 file spec (`264 + 179` dòng):

| Tiêu chí | Kết quả | Bằng chứng kiểm chứng |
|---|:---:|---|
| Đăng ký Global `ErrorHandler` & thứ tự interceptor | **PASS** | `app.config.ts:22,27` — `ClientErrorTelemetryHandler` + `correlationInterceptor` đứng đầu chuỗi `withInterceptors` |
| Sinh, truyền và giữ nguyên `X-Correlation-Id` | **PASS** | Sinh `cli-<ts36>-<rand>` cho API nội bộ, giữ nguyên header có sẵn, ưu tiên đọc lại từ response header/body khi lỗi |
| Chống vòng lặp vô hạn khi API telemetry lỗi | **PASS** | Gửi qua `HttpBackend` (bỏ qua interceptor), loại trừ `/platform/monitoring/client-errors` & `/health`, nuốt lỗi transport, dedup cửa sổ `5s` (tối đa `128` khóa) |
| Bảo vệ PII / bí mật & chặn domain ngoài | **PASS** | `scrubTelemetryText()` che Bearer/Apikey, JWT (`eyJ...`), `lookupToken`/PIN/password, email (`***@***`), SĐT VN, STK/thẻ; `isApiRequest()` chặn URL cross-origin |
| Xử lý `5xx`, status `0`, `401`, `403`, `429` & không làm mất lỗi gốc | **PASS** | Chỉ gửi telemetry với `status >= 500 || status === 0` (không gây nhiễu bởi `401`/`403`/`429`), gọi `console.error` trước và rethrow nguyên trạng |
| Kiểm thử thực tế (`22/12/2026`) | **PASS** | `16/16` unit test PASS trong Vitest `1,224/1,224`; gửi probe `POST /api/platform/monitoring/client-errors` với `corrId=w11-local-audit-mxyjx9to` nhận **HTTP `202 Accepted`** |

Không phát hiện lỗi tái hiện được -> giữ nguyên mã nguồn gốc.

---

## 5. Kết Quả Kiểm Thử RBAC Và Correlation ID

- **Local (`22/12/2026`, `4ac78fa`):**
  - `platform-monitoring.spec.ts` đạt **`2 / 2` PASS** (`1,9s` & `1,7s`): `SUPERADMIN` mở `/platform-monitoring` (`HTTP 200` cả 3 API `/health`, `/traces`, `/overview`, `5` thẻ hạ tầng, `0` lỗi `5xx`/`pageerror`); ẩn danh nhận **`401`** cả 4 endpoint; `RECEPTIONIST` nhận **`403`** và điều hướng fail-closed về `/forbidden`.
  - Toàn bộ `190 / 190` bài test `HotelSaas.WebApi.Tests` (bao gồm ma trận phân quyền RBAC và cách ly chéo chi nhánh `M13`) đạt **PASS**.
- **Staging Read-Only (`22/12/2026`):** Xác nhận trực tiếp qua `platform-monitoring.spec.ts` `02` (**PASS `2,47s`**): `4 / 4` endpoint `/api/platform/monitoring/{health,overview,traces,client-errors}` trả **HTTP `401`** cho ẩn danh; tài khoản `OWNER` hợp lệ bị chặn **HTTP `403`** trên cả `3` API quản trị và điều hướng fail-closed về `/forbidden`.
- **Đối chiếu mốc `17/12/2026` (`sha-2db3912d01c5`, PR `#83` do `GinNgo` thực hiện):** `OWNER`/`RECEPTIONIST` nhận `403 -> /forbidden`, `SUPERADMIN` nhận `200` (`5/5` Healthy, `lokiAvailable=true`), trace `w11-pii-25bc64469b` ghi nhận `LEAKED_PII = []`.

---

## 6. Kết Quả Playwright E2E `M19` (Tách Bạch Từng Môi Trường & Lần Chạy)

Chi tiết hai mốc Staging được ghi riêng tại [PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md):

| Lần chạy & Người thực hiện | Môi trường / Baseline | Kết quả | Thời lượng | Ghi chú tách bạch |
|---|---|---|---:|---|
| **Local Full (`22/12/2026` — Tân)** | `http://localhost:3000` + API `:5283` + DB tạm `hotel_saas_week11_e2e` (`4ac78fa`) | **`19 / 19` PASS (`100%`)** | `79,53s` | `0` Failed, `0` Skipped, `0` Flaky (`12` core + `5` week9 + `2` monitoring). Đã tắt `E2E_ALLOW_MUTATIONS` ngay sau khi chạy |
| **Staging Read-Only (`22/12/2026` — Tân)** | `https://luxustay.duckdns.org` (tham chiếu CD Run `50887442883`, `E2E_ALLOW_MUTATIONS=false`) | **`5 / 5` PASS** (`01`, `02`, `04`, `05`, `Monitoring 02`) · `14 / 19` chưa chạy (`BLOCKED`) | `19,67s` | `0` Failed, `0` Flaky. Kiểm tra `6` tài khoản Staging mới: `4/6` đăng nhập thành công (`1` `OWNER`, `2` tài khoản tên Manager/Lễ tân nhưng quyền thực tế là `Hotel Owner` nên không dùng thay thế phân quyền, `1` `Customer` `PhoneVerified=true`), `2/6` (`SuperAdmin`, `Owner Saigon`) trả `HTTP 401` -> `14` ca còn lại `BLOCKED` do thiếu đúng vai trò/mật khẩu |
| **Staging Full (`17/12/2026` — An, PR `#83`)** | `https://luxustay.duckdns.org` (`sha-2db3912d01c5`) | **`19 / 19` PASS (`100%`)** | `102,79s` | Kết quả lịch sử do `GinNgo` thực hiện và công bố tại PR `#83` |

---

## 7. Kết Quả Đối Chiếu SQL `M03` & Kiểm Chứng Thực Thi Đệm 30 Phút

- **Nguồn dữ liệu SQL Staging (`17/12/2026`, PR `#83` do `GinNgo` công bố tại [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md)):**
  - `0` cặp double-booking trên tập đơn đang chặn phòng và giữ chỗ còn hạn (`100,00% >= 99%`).
  - `47 / 47` (`100%`) cơ sở cấu hình `BufferMinutes = 30`.
  - Ghi nhận minh bạch `14` bản ghi `PendingPayment` quá hạn còn giữ `Status = 1` và `5` doanh nghiệp tải `K6 * Chain` đang ở trạng thái công bố.
- **Tái kiểm toán độc lập trực tiếp của Tân theo `ReservationTimeHelper.cs` (`22/12/2026 18:16 +07:00`, `BEGIN TRANSACTION READ ONLY ... ROLLBACK;` qua TLS trên `hotel_saas_staging` — chi tiết Mục 6 của [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md)):**
  - Phân tích trực tiếp JSON snapshot (`StartAtUtc`, `EndAtUtc`, `HoldExpiresAtUtc`) trong `Reservation.Notes`: **`39 / 39`** đơn có snapshot hợp lệ (`0` khoảng thời gian UTC lỗi).
  - **`15 / 15`** bản ghi `PendingPayment (Status = 1)` có `HoldExpiresAtUtc` khác `NULL` và đều đã quá hạn (`<= NOW()`, `0` giữ chỗ còn hạn) — không chặn tồn phòng theo `IsBlockingReservation` (D03) nhưng vẫn cần cleanup worker dọn trạng thái.
  - **`0` xung đột đệm 30 phút** trên `3` đơn đang chặn phòng (`Confirmed`/`CheckedIn`, và `0` xung đột trên `8` đơn nếu tính cả `5` `NoShow`), **`48 / 48`** cơ sở cấu hình `BufferMinutes = 30`, `1 / 1` cặp nối tiếp lịch sử (`RES-X3YB5P` -> `RES-BDU79U`) cách nhau **`88,1` phút**.
  - **Giới hạn cỡ mẫu minh bạch:** Vì Staging hiện chỉ có `3` đơn đang chặn phòng và `1` cặp nối tiếp cùng phòng trong `24h`, báo cáo không kết luận chỉ riêng truy vấn DB Staging đã chứng minh thống kê `100%` cho mọi tình huống biên đệm 30 phút; phần thực thi quy tắc đệm được chứng minh bổ sung bằng bài integration test `P3_RealDatabaseBookingAndConcurrencyTests.TurnoverBufferAndConflict_RejectsOverlappingStay_AllowsNonOverlappingStay` (**PASS** trên PostgreSQL 17 cục bộ trong đợt `1,148 / 1,148` Backend xUnit).
  - Ghi nhận `5` doanh nghiệp `K6 * Chain` (`8` cơ sở) vẫn đang `IsPublished = true`; đồng thời xác nhận chỉ đọc doanh nghiệp thử nghiệm `Khach San Sai Gon Central Luxury` đang ở gói `Pro` (`2` chi nhánh, `10` phòng hoạt động, `4` nhân sự hoạt động). Log lưu ngoài Git tại `D:\hotel-saas-v2-week11-artifacts\m03-staging-sql-20261222.log`.

---

## 8. Kết Quả UAT Thực Tế (`M04`), `KPI-01` (`M01`), `KPI-02` (`M02`) Và `SUS` (`M05`)

Báo cáo tách bạch rõ hai nhóm kết quả:

### 8.1. Nhóm 1 — `AUTOMATED UAT DRY-RUN — TECHNICAL VERIFICATION` (`22/12/2026`, Local `4ac78fa`)
- Thực thi tự động trực tiếp trên giao diện Chromium Local (`http://localhost:3000` + Backend `:5283` + DB tạm `hotel_saas_week11_e2e`) cho đủ **`29 / 29` ca nghiệp vụ** — **Lượt 2 Hardened V2 đạt `29 / 29` TECHNICAL PASS (`0` FAIL, `56,81s`)** với thao tác thật và assertion siết chặt (bảo toàn lịch sử Lượt 1 `29/29` trong `38,38s`):
  - **Lễ tân (`UAT-REC-01..09`, Desktop `1440×900`):** `9 / 9` TECHNICAL PASS (`14,75s`) — Walk-in `RES-FHLWW2`, GuestProfile không SĐT, Check-in, SmartLock mô phỏng `MaskedPin`, Blacklist badge, Check-out, chặn chéo chi nhánh `403` & `/forbidden`.
  - **Thu ngân (`UAT-CS-01..11`, Desktop `1440×900`):** `11 / 11` TECHNICAL PASS (`14,84s`) — Mở ca `1.500.000 ₫`, **thu tiền mặt `+500.000 ₫` xác minh két tăng lên `2.000.000 ₫`**, **thu chuyển khoản `+700.000 ₫` xác minh két giữ nguyên `2.000.000 ₫`**, **duyệt & chi hoàn tiền D23 `RES-BLEPEV` qua UI**, chặn nút duyệt/chi trùng & mở ca trùng (`409`), đối soát `VarianceVnd = 0 ₫`, đóng ca & xác minh lịch sử `2.000.000 ₫` sau reload, xác minh nội dung hóa đơn A4 cho `RES-FHLWW2`.
  - **Buồng phòng (`UAT-HK-01..09`, Mobile `375×812`):** `9 / 9` TECHNICAL PASS (`27,22s`) — Đăng nhập `0` lỗi `403` nền, **2 phiên song song SignalR** (Lễ tân check-out `RES-Y39Q4A` phòng `104` -> Housekeeper nhận task live không reload), `Claim -> Start -> Complete` phòng `104`, đồng bộ `/rooms`, **`BR-HK01` chặn check-in phòng bẩn `HTTP 409`**, `0px` tràn ngang (`375/375`), chặn `/api/payments` & `/api/invoices` (`403`).
- **Automated KPI Benchmark (`22/12/2026`, Local `4ac78fa` — bảo toàn Lượt 1 & cập nhật Lượt 2 V2, tách biệt với KPI người thật):**
  - `KPI-01 V2` (`10` lượt Full UI `/booking` -> chọn cơ sở -> bấm `Tiếp tục giữ phòng & đặt ngay` -> xác nhận giữ phòng, tôn trọng rate limiter thật bằng giãn cách `62s` sau `Run 5`): **`10 / 10` (`100,0%` <= `180s`)**, `Min = 1,40s`, `Max = 1,58s`, `Mean = 1,47s`, `Median = 1,46s` *(lịch sử Lượt 1 burst không giãn cách đạt `8/10`, `Run 6` `HTTP 429`, `Run 7` timeout)*.
  - `KPI-02A` (`5` lượt Nhận phòng `<= 120s`): **`5 / 5` (`100,0%`)**, `Min = 1,09s`, `Max = 1,23s`, `Mean = 1,17s`, `Median = 1,15s`.
  - `KPI-02B V2` (`5` lượt Trả phòng + quyết toán folio + mở & xác minh hóa đơn A4 của chính đơn vừa trả phòng `<= 120s`): **`5 / 5` (`100,0%`)**, `Min = 1,24s`, `Max = 1,40s`, `Mean = 1,32s`, `Median = 1,31s`.
- **Đánh giá khả dụng định tính theo `10` chiều SUS (`Heuristic UX Review`):** Đã lập bảng phân tích điểm mạnh, điểm bất tiện và đề xuất cải thiện UX cho cả `10` câu SUS tại Mục 8 của [HUMAN-UAT-KPI-SUS-WEEK11.md](uat/HUMAN-UAT-KPI-SUS-WEEK11.md) (**không** tạo phiếu hoặc điểm SUS giả).
- Chi tiết lưu tại Mục `6–8` của [HUMAN-UAT-KPI-SUS-WEEK11.md](uat/HUMAN-UAT-KPI-SUS-WEEK11.md) và log JSON + `29` ảnh từng ca ngoài Git (`D:\hotel-saas-v2-week11-artifacts\`).

### 8.2. Nhóm 2 — Nghiệm Thu Người Dùng Thật (`HUMAN UAT / KPI / SUS`)
- **Trạng thái chung:** **`WAITING FOR HUMAN PARTICIPANTS`** — `0 / 29` ca UAT người thật, `0` lượt bấm giờ `KPI-01` / `KPI-02` / `M06` / `M07`, và `0 / 10` phiếu `SUS` hợp lệ (`0/5` Tân, `0/5` Nguyên).
- **Biên bản đích:** [HUMAN-UAT-KPI-SUS-WEEK11.md](uat/HUMAN-UAT-KPI-SUS-WEEK11.md) (giữ bảng trống, tuyệt đối không dùng thời lượng Dry-run/Playwright làm số đo KPI hay tạo phiếu giả).
- **Bộ công cụ Assisted Human UAT sẵn sàng ngoài Git (`D:\hotel-saas-v2-week11-artifacts\`):**
  - `start-assisted-human-uat.mjs` & `CHAY-PHIEN-UAT-NGUOI-THAT.bat`: mở trình duyệt có giao diện tới đúng vai trò/viewport (người thật tự thao tác) kèm tab `uat-helper.html` (hướng dẫn, bấm giờ KPI, ghi nhận lỗi/trợ giúp, khảo sát `SUS` 10 câu Brooke 1996, xuất CSV).
  - `collection-kit/calculate-week11-metrics.mjs` (`--self-test` **PASS 100%**), `02-uat-29-cases-template.csv`, `03-kpi-stopwatch-template.csv`, `04-sus-responses-template.csv`, `04b-MAU-PHIEU-GOOGLE-FORM-SUS.txt`.

---

## 9. Lỗi Phát Hiện, Rà Soát Tồn Đọng Tuần 10 & Đề Xuất Bàn Giao

| Hạng mục | Thực trạng (`22/12/2026`) | Phạm vi | Đề xuất xử lý |
|---|---|---|---|
| `BUG-W10-02` (NuGet `NU1903`) | **Đã khắc phục** (`0` warning build, `0` vulnerable NuGet packages) | Ngoài phạm vi Tân | Đóng tồn đọng |
| `BUG-W10-04` & `BUG-W10-05` | Đã mở khóa từ mốc `17/12`; `W9-03` PASS trên Local (`2,5s`) | Ngoài phạm vi Tân | Đã xác nhận |
| `OBS-W11-01`: `14` giữ chỗ `PendingPayment` quá hạn còn `Status = 1` | Ghi nhận từ biên bản M03 `17/12` | Backend / Ops (An) | Đề nghị An rà soát cleanup worker |
| `OBS-W11-02`: `5` doanh nghiệp `K6 * Chain` đang `IsPublished = true` | Ghi nhận từ biên bản M03 `17/12` | Ops / DB (An) | Đề nghị An ẩn trước phiên UAT/KPI-01 người thật |
| `OBS-W11-03`: Lỗi WCAG `serious` ở `admin-layout.ts:472` | Ghi nhận trong `WCAG-21-AA-RETEST-WEEK11.md` | `FORBIDDEN FILES` (Nguyên/An) | Không tự sửa; giữ bàn giao |
| `OBS-W11-04`: Thông tin xác thực Staging cũ trả `HTTP 401` | Chặn chạy lại `16` ca E2E Staging & phiên UAT người thật | Ops / Auth (An) | Chờ An xác nhận & cung cấp thông tin xác thực hiện hành |

---

## 10. Kết Quả Quality Gate Thực Thi Ngày `22/12/2026` (`4ac78fa`)

| Cổng kiểm tra | Lệnh chạy thực tế | Kết quả (`22/12/2026`) |
|---|---|---|
| **Backend Build (.NET 10)** | `dotnet build backend/HotelSaas.slnx --verbosity minimal` | **PASS** — `0 Warning(s)`, `0 Error(s)` (`3,99s`) |
| **Backend Full Tests (xUnit + PG 17 `:5435`)** | `dotnet test backend/HotelSaas.slnx --no-build --verbosity minimal` | **PASS — `1,148 / 1,148`** (`1` Domain `14ms` + `190` WebApi `1m33s` + `957` Application `4m20s`; `0` Failed, `0` Skipped) |
| **Frontend Build (Angular 22)** | `npm --prefix frontend run build` | **PASS** — `0` lỗi |
| **Frontend Vitest Full** | `npm --prefix frontend test -- --watch=false` | **PASS — `1,224 / 1,224`** trên `95 / 95` files (`25,34s`) |
| **TypeScript Strict Check** | `tsc --noEmit` (`tsconfig.app.json`, `tsconfig.spec.json`, `5` file E2E + config) | **PASS** — **`0` lỗi** |
| **Playwright Local Full (`19` kịch bản)** | `npx playwright test --project=chromium --workers=1 --retries=0` | **PASS — `19 / 19`** (`79,53s`, `0` Failed, `0` Skipped, `0` Flaky) |
| **Playwright Staging (Read-Only, `5` ca đủ vai trò)** | `npx playwright test --grep "(@public\|05 PMS owner login\|02 Fail-closed RBAC)" --project=chromium --workers=1 --retries=0` | **PASS — `5 / 5`** (`19,67s`, `0` Failed, `0` Skipped, `0` Flaky) |
| **Dependency Audit (`npm` & NuGet, Read-Only)** | `npm --prefix frontend audit` · `dotnet list package --vulnerable --include-transitive` | **PASS** — **`0`** lỗ hổng npm, **`0`** gói NuGet dễ bị tổn thương (`7/7` project) |
| **UAT Metrics & PII Guard Script** | `node calculate-week11-metrics.mjs --self-test` | **PASS** |
| **Git Whitespace / Secret / PII / Link Check** | `git diff --check` + quét bí mật/PII + kiểm tra đường dẫn tương đối | **PASS** (`0` lỗi) |

---

## 11. Minh Chứng Hình Ảnh (`docs/reports/evidence/week11/e2e-*.png`)

Toàn bộ `5` ảnh dưới đây chụp trực tiếp từ đợt kiểm chứng ngày `22/12/2026`, không chứa mật khẩu, JWT hay PII thật:

1. **Giao diện `/platform-monitoring` (SuperAdmin, Local `4ac78fa`):**

![SuperAdmin Platform Monitoring UI](evidence/week11/e2e-01-platform-monitoring-superadmin.png)

2. **Kiểm soát RBAC Fail-Closed (`RECEPTIONIST` bị chặn về `/forbidden`):**

![RBAC Forbidden Redirect](evidence/week11/e2e-02-platform-monitoring-rbac-forbidden.png)

3. **Kiểm chứng Read-Only cổng B2C Live Staging (`https://luxustay.duckdns.org/booking`):**

![Live Staging B2C Public Discovery](evidence/week11/e2e-03-staging-public-b2c-discovery.png)

4. **Công cụ hỗ trợ thu thập UAT/KPI/SUS (`uat-helper.html`, biểu mẫu trống `0` dữ liệu giả):**

![UAT Helper Empty Template](evidence/week11/e2e-04-uat-helper-tool-empty-template.png)

5. **Tổng hợp log CLI thực tế (`Backend Build 0W/0E`, `1,148/1,148` xUnit, `1,224/1,224` Vitest, `19/19` Playwright Local, `3/3` Staging `@public`):**

![Week 11 Quality Gate CLI Summary](evidence/week11/e2e-05-quality-gate-cli-summary.png)

6. **Automated Technical Dry-run `29/29` ca trên giao diện Local (`UAT-REC-03`, `UAT-CS-02`, `UAT-CS-11`, `UAT-HK-05` `375×812`):**

![Dry-run Receptionist Walk-in](evidence/week11/e2e-dryrun-01-receptionist-walkin.png)

![Dry-run Cashier Shift Open](evidence/week11/e2e-dryrun-02-cashier-shift-open.png)

![Dry-run Global A4 Invoice Modal](evidence/week11/e2e-dryrun-03-invoice-a4-modal.png)

![Dry-run Housekeeper Mobile 375x812](evidence/week11/e2e-dryrun-04-housekeeper-mobile-375x812.png)

7. **Kết quả `AUTOMATED KPI BENCHMARK` (`KPI-01` 10 lượt, `KPI-02A` 5 lượt, `KPI-02B` 5 lượt — Local `4ac78fa`):**

![Automated KPI Benchmark Summary](evidence/week11/e2e-06-automated-kpi-benchmark.png)

---

## 12. Danh Sách Commit Cá Nhân & Phạm Vi Thay Đổi

- **Nhánh `feature/tan-week11-human-uat-kpi-sus-thesis`:** Hiện có **`0` commit mới** (đang dừng chờ sinh viên xác nhận trước khi commit/push bằng tài khoản `trantrongtan096`).
- **Tách bạch lịch sử:** Commit [`9261af2`](https://github.com/GinNgo/hotel-saas-v2/commit/9261af277eb1e6ec9252bc002edf3d06f424cb96) ([PR #78](https://github.com/GinNgo/hotel-saas-v2/pull/78)) và [`5ab9796`](https://github.com/GinNgo/hotel-saas-v2/commit/5ab9796df0e10fdec96cc5172b4040982b756da5) ([PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83)) thuộc tác giả `GinNgo`.

---

## 13. Công Việc Còn Tồn Đọng & Nội Dung Đóng Góp Báo Cáo Hội Đồng

1. **Còn tồn đọng (`GAP-W11-03`):** Tổ chức phiên trải nghiệm với người tham gia thật (`29` ca UAT, `KPI-01 >= 10` lượt, `KPI-02`, `M06`, `M07`, `>= 5` phiếu `SUS` vận hành ghép `>= 5` phiếu từ Nguyên) và chụp ảnh ẩn danh `docs/reports/evidence/week11/uat-*.png`.
2. **Blocker từ nhóm trưởng:** Cần Ngô Võ Tuấn An xác nhận thông tin đăng nhập Staging hiện hành cho `Khach San Sai Gon Central Luxury`, cân nhắc ẩn `5` tenant `K6 * Chain` và hỗ trợ chạy `m03-readonly-verification.sql` nếu cần cập nhật mốc M03 mới.
3. **Báo cáo Hội đồng (`GAP-W11-05`):** Bản thảo học thuật cho các phần phụ trách (`CashierShift`, `GuestProfile`, hoàn tiền `D23`, `SmartLock` mô phỏng, `SignalR` & `BR-HK01`, `ClientErrorTelemetryHandler`, Playwright `19/19`, RBAC, `M03` và khung `UAT/KPI/SUS`) lưu tại `D:\hotel-saas-v2-week11-artifacts\thesis-contribution-tan.md` kèm trích dẫn IEEE (Brooke 1996, WCAG 2.1, RFC 9457). Chưa tự xác nhận tỷ lệ đạo văn vì chưa chạy hệ thống quét chính thức của Khoa.

---

## 14. Khai Báo Sử Dụng Trí Tuệ Nhân Tạo (AI Disclosure)

| STT | Công cụ AI | Model | Phạm vi hỗ trợ thực tế | Phần sinh viên đã trực tiếp thực hiện | Phần sinh viên dự kiến tiếp tục thực hiện |
|---:|---|---|---|---|---|
| 1 | **ChatGPT** | Không xác minh được tên model cụ thể. | Hỗ trợ phân tích yêu cầu Tuần 11 và chuẩn hóa danh mục kiểm tra theo từng phase | Đọc đối chiếu kế hoạch Tuần 11, xác nhận phạm vi `ALLOWED FILES` và quyết định thứ tự triển khai | Rà soát câu chữ học thuật phần Báo cáo Hội đồng trước khi ghép 9 chương |
| 2 | **Google Antigravity** | Không xác minh được tên model cụ thể. | Thực hiện Git preflight, audit `ClientErrorTelemetryHandler` & `CorrelationInterceptor`, chạy thực tế Backend Build (`0W/0E`), Backend Full xUnit (`1,148/1,148`), Frontend Vitest (`1,224/1,224`), TS strict (`0` lỗi), `npm audit` (`0`), `dotnet vulnerable` (`0`), Playwright Local (`19/19`), Playwright Staging `@public` (`3/3`), chụp `5` ảnh minh chứng, tạo công cụ `uat-helper.html`/CSV/`calculate-week11-metrics.mjs`/`m03-readonly-verification.sql`, và cập nhật báo cáo | Bật Docker Desktop để khởi động PostgreSQL `127.0.0.1:5435`, rà soát báo cáo và yêu cầu bổ sung toàn bộ kiểm thử cục bộ + minh chứng trước khi commit | Xin thông tin xác thực Staging cập nhật từ An, tổ chức phiên UAT/KPI/SUS với người dùng thật, ghép `>= 5` phiếu SUS từ Nguyên, chụp ảnh ẩn danh `uat-*.png`, tham gia kiểm tra đạo văn `<= 20%` và quyết định thời điểm commit/push |
