# BÁO CÁO TIẾN ĐỘ TUẦN 12 (TUẦN CUỐI) — TRẦN TRỌNG TÂN

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (LuxeStay Cloud — Hotel SaaS Platform v2)
**Trường:** Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh (HCMUTE) — Khoa CNTT
**Giảng viên hướng dẫn:** Huỳnh Xuân Phụng
**Sinh viên thực hiện:** Trần Trọng Tân — MSSV `24TX810025` — GitHub `trantrongtan096`
**Kho mã nguồn:** `https://github.com/GinNgo/hotel-saas-v2`
**Môi trường Staging:** `https://luxustay.duckdns.org`
**Nhánh làm việc Tuần 12:** `feature/tan-week12-backend-coverage-uat-final`
**Baseline đối chiếu:** `origin/develop @ 3c4e32a400da63afe861769e01b3b6b68bca2650` | `origin/main @ 6f2afa369ff4ba487e952123d4a4d8edda1d691a`
**Ngày lập báo cáo:** 30/12/2026

---

## 1. Tóm tắt điều hành (Executive Summary)

Trong Tuần 12 (tuần cuối trước bảo vệ), em tập trung giải quyết trực tiếp các yêu cầu nhận xét của Giảng viên hướng dẫn và phân công Mục 5.3 Báo cáo Tuần 11 trên nền mã nguồn mới nhất (`origin/develop @ 3c4e32a`):

1. **Độ phủ nhánh Backend (Chỉ tiêu M18):** Tải và đối chiếu artifact CI Run `52627728612` (`82,61%` nhánh trên 185 file M18), tái lập phép đo baseline cục bộ trên PostgreSQL 17 (`82,55%` nhánh, `2.047` PASS), bổ sung **4 bộ test nhánh mới gồm 47 ca kiểm thử giá trị cao** (`SendInvoiceEmail`, `CashierShift`, `CheckIn/CheckOut & Surcharge`, `TenantPropertyContextMiddleware`) không sửa mã nguồn production, nâng độ phủ nhánh M18 lên **`83,92%` (`+1,37` điểm phần trăm, `+103` nhánh; riêng `Payments` tăng `+3,22` điểm phần trăm từ `80,23%` lên `83,45%`)** với **`2.094` PASS, `0` Failed, `0` Warning, `0` Error**.
2. **Kiểm thử hồi quy toàn diện (Frontend & Playwright):** Frontend đạt **Angular Build PASS**, **Vitest `125/125` file — `1.801/1.801` PASS**, **TypeScript Strict `0` lỗi**, **`npm audit` `0` lỗ hổng**, **NuGet `--vulnerable` `0` lỗ hổng**. Trên Local đã khắc phục triệt để lỗi dùng chung phòng `201` giữa `Flow 06` và `role-handoff.spec.ts` (tách riêng phòng `205` — hạng `Standard Twin (Q1)`), đạt **`43/43` PASS, `0` FAIL, `0` SKIP (`--retries=0`, `146,31s` / `2,4 phút`) trong một lệnh Playwright duy nhất** (trong đó `role-handoff.spec.ts` là 1 ca Playwright thực thi trọn vẹn 29 bước UAT kỹ thuật với `E2E_EXTENDED_ROLES=true`); trên Staging chỉ đọc (`E2E_ALLOW_MUTATIONS=false`) giữ nguyên kết quả **12/12 PASS (`43,4s`)** cho nhóm `@public`.
3. **Xác minh các lỗi tồn đọng kỹ thuật & Mobile:** Xác nhận **REC-07** (cảnh báo Blacklist đồng bộ ở CRM, danh sách đặt phòng và modal Check-in), **NV03** (đổi mã đặt phòng tại trang Thu ngân xóa sạch folio cũ), **Housekeeping SignalR real-time** (tắt polling vẫn tự cập nhật không cần reload) và **Mobile responsive `320px / 375px / 390px / 390px + font 20px`** đều đạt **`0px` tràn ngang, `0` nút bị cắt, `0` lỗi `/api/*` 403**. Đồng thời cập nhật 4 điểm chọn/assertion E2E bị lệch sau PR #118 (cột thứ 7 giờ mở ca trong bảng lịch sử ca thu ngân, bộ lọc `/api/*` 403 trên `localhost`, `#reservationSearchInput`, nút mở thẻ phòng `Xem thao tác phòng`).
4. **Tính trung thực cho Human UAT / KPI-02 / SUS, k6 và Giờ làm việc:** Giữ nghiêm nguyên tắc tách biệt kiểm thử kỹ thuật tự động với nghiệm thu người thật (`WAITING FOR HUMAN PARTICIPANTS` — `0` lượt UAT/KPI-02 người thật, `0/5` phiếu SUS người thật); ghi nhận trung thực việc **chưa có lượt chạy lại k6 trên Linux/CI sau mốc `17/12/2026`** để phối hợp với Nguyễn Khôi Nguyên; để mở bảng số giờ làm việc chờ sinh viên xác nhận thực tế trước khi chốt nộp.

---

## 2. Đối chiếu yêu cầu Giảng viên hướng dẫn & Phân công Tuần 12

| STT | Yêu cầu GVHD / Phân công Mục 5.3 | Thực hiện của Trần Trọng Tân trong Tuần 12 | Trạng thái |
|---|---|---|---|
| 1 | Đo lại độ phủ nhánh Backend (Tuần 10 mới `0/4` phân hệ đạt 70%) | Kiểm chứng CI `52627728612`, đo lại baseline cục bộ (`82,55%`), bổ sung **+47 test nhánh** nâng lên **`83,92%`** (**4/4 phân hệ > 82%**) | **HOÀN THÀNH** |
| 2 | Thử trực tiếp 29 ca lễ tân, thu ngân, buồng phòng & tách rõ tự động vs người thật | Hoàn tất xác minh kỹ thuật tự động **29/29 ca + REC-07 + NV03 + Mobile**; bộ công cụ người thật đã self-test 100%; phần người thật giữ trạng thái chờ | **KỸ THUẬT ĐẠT / NGƯỜI THẬT CHỜ** |
| 3 | Thu thập KPI-02 và khảo sát SUS (≥ 5 phiếu vận hành) | Giữ `0` mẫu người thật (không tạo dữ liệu giả); đã chuẩn bị đầy đủ biểu mẫu, script tính Brooke (1996) và hướng dẫn chạy phiên | **WAITING FOR HUMAN PARTICIPANTS** |
| 4 | k6: chạy lại trên Linux/CI kịch bản 100 VU và giải thích chênh lệch `213,66 ms` vs `446,82 ms` (ngưỡng `< 400 ms`) | Đã rà soát kho tài liệu `docs/reports/load-tests/` và lịch sử Git — **chưa có lượt chạy Linux/CI mới sau `17/12/2026`**. Đã tổng hợp phân tích và kế hoạch phối hợp với Nguyên (không tự bắn tải lên Staging) | **CẦN PHỐI HỢP VỚI NGUYÊN / AN** |
| 5 | Ghi số giờ làm việc Tuần 11 & Tuần 12 theo từng thành viên | Lập sẵn bảng cấu trúc minh bạch tại Mục 15, để trạng thái chờ sinh viên điền/xác nhận giờ thực tế (không tự bịa giờ) | **CHỜ SINH VIÊN XÁC NHẬN** |
| 6 | Tổng hợp minh chứng & chuẩn bị kịch bản trình diễn bảo vệ | Hoàn thiện 12 ảnh minh chứng mới tại `docs/reports/evidence/week12/`, kịch bản demo 11 bước và 12 câu hỏi kỹ thuật kèm đường dẫn mã nguồn chính xác | **HOÀN THÀNH** |

---

## 3. Kiểm tra Git Preflight & Rà soát thay đổi nhóm (PR #109 – #119)

- **Repository & Identity:** `https://github.com/GinNgo/hotel-saas-v2`, tác giả Git `Tan` (GitHub `trantrongtan096`), tạo worktree độc lập `D:\hotel-saas-v2-week12` từ `origin/develop @ 3c4e32a` (bảo toàn nguyên vẹn `D:\hotel-saas-v2` và các worktree Tuần 9, 10, 11).
- **Trạng thái CI/CD mới nhất trên remote (`29/12/2026`):**
  - CI Pipeline Run `52627728612`: **SUCCESS** (`2.047` Backend PASS, `1` Skipped; `backend-coverage` artifact sẵn sàng).
  - CD Production/Staging Deploy Run `52627728654`: **SUCCESS**; kiểm tra trực tiếp ngày 30/12/2026: `GET https://luxustay.duckdns.org/health/ready` trả `{"status":"ready","database":"connected"}`.
- **Tổng hợp PR nhóm từ 26–29/12/2026 (tác giả `GinNgo`, không nhận là công việc của Tân):** PR #109 – #119 đã bổ sung thêm nhiều kiểm thử M18 trên Backend, cập nhật giao diện danh sách phòng thu gọn theo thẻ, thêm cột thời gian mở ca trong bảng lịch sử `CashierShift`, và hoàn thiện kịch bản `role-handoff.spec.ts` + sửa lỗi trình diễn REC-07 và NV03.

---

## 4. Kết quả đo lại Độ phủ nhánh Backend (Chỉ tiêu M18)

Chi tiết đầy đủ xem tại báo cáo chuyên biệt: [COVERAGE-M18-BACKEND-WEEK12.md](COVERAGE-M18-BACKEND-WEEK12.md).

| Phân hệ M18 | Số file | Local Baseline Line | Local After Line | Local Baseline Branch | Local After Branch | Mức tăng Nhánh | Kết luận (≥ 70%) |
|---|---:|---:|---:|---:|---:|---:|---|
| **Booking** | 73 | 92,52% (`6.321/6.832`) | **92,99%** (`6.353/6.832`) | 81,81% (`3.014/3.684`) | **82,17%** (`3.027/3.684`) | **`+13` (`+0,36 pp`)** | **ĐẠT** |
| **Pricing** | 16 | 98,21% (`1.260/1.283`) | **98,21%** (`1.260/1.283`) | 89,62% (`380/424`) | **89,62%** (`380/424`) | `0` (`0,00 pp`) | **ĐẠT** |
| **Payments** | 66 | 91,48% (`4.110/4.493`) | **92,81%** (`4.170/4.493`) | 80,23% (`1.920/2.393`) | **83,45%** (`1.997/2.393`) | **`+77` (`+3,22 pp`)** | **ĐẠT** |
| **Isolation** | 30 | 94,87% (`1.959/2.065`) | **95,74%** (`1.977/2.065`) | 87,61% (`912/1.041`) | **88,86%** (`925/1.041`) | **`+13` (`+1,25 pp`)** | **ĐẠT** |
| **Tổng M18** | **185** | **93,03%** (`13.650/14.673`) | **93,78%** (`13.760/14.673`) | **82,55%** (`6.226/7.542`) | **83,92%** (`6.329/7.542`) | **`+103` (`+1,37 pp`)** | **4/4 ĐẠT** |

**4 file kiểm thử mới được thêm (tổng `+47` ca, 0 sửa mã production):**
- `backend/tests/HotelSaas.Application.Tests/Invoices/SendInvoiceEmailBranchTests.cs` (`9` ca)
- `backend/tests/HotelSaas.Application.Tests/CashierShifts/CashierShiftBranchCoverageTests.cs` (`15` ca)
- `backend/tests/HotelSaas.Application.Tests/Reservations/CheckInOutAndSurchargeBranchTests.cs` (`19` ca)
- `backend/tests/HotelSaas.WebApi.Tests/TenantPropertyContextMiddlewareBranchTests.cs` (`4` ca)

---

## 5. Quality Gate Backend & Frontend

| Hạng mục kiểm tra | Câu lệnh thực thi | Kết quả thực tế |
|---|---|---|
| Backend Build (Release) | `dotnet build backend/HotelSaas.slnx -c Release --verbosity minimal` | **PASS — 0 Warning, 0 Error** |
| Backend Full xUnit | `dotnet test backend/HotelSaas.slnx --no-build -c Release -m:1` | **2.094 PASS, 1 Skipped, 0 Failed** (`1.768` Application + `4` Domain + `322` WebApi) |
| Backend NuGet Security Audit | `dotnet list backend/HotelSaas.slnx package --vulnerable --include-transitive` | **0 lỗ hổng** trên cả 7 project |
| Frontend Build | `npm --prefix frontend run build` | **PASS** (`50,85s`, `0` lỗi biên dịch) |
| Frontend Full Vitest | `npm --prefix frontend test -- --watch=false` | **125/125 files — 1.801/1.801 PASS** (`30,14s`) |
| TypeScript Strict (`app` + `spec`) | `tsc -p tsconfig.app.json --noEmit` & `tsc -p tsconfig.spec.json --noEmit` | **0 lỗi** |
| Frontend Dependency Audit | `npm --prefix frontend audit` | **found 0 vulnerabilities** |

---

## 6. Kết quả Playwright E2E Regression (Local & Staging Read-only)

### 6.1. Tóm tắt các lượt chạy Playwright ngày 30/12/2026

| Bộ kịch bản | Môi trường | Kết quả | Thời lượng | Ghi chú & Minh chứng |
|---|---|---|---:|---|
| **Lượt chạy gộp 1 lệnh trước khi tách phòng** (đối chiếu lịch sử) | Local (`http://localhost:4200`) | **42 PASS, 1 FAIL, 0 SKIP** | `2,0 phút` | `role-handoff.spec.ts` thất bại tại `prepareSimulatedLock` do dùng chung phòng `201` với `Flow 06` (lưu tại `D:\hotel-saas-v2-week12-artifacts\pw-local-all43.log`) |
| **Lượt chạy gộp cuối — Toàn bộ 9 file spec (`43` ca Playwright, `--retries=0`, `E2E_ROLE_HANDOFF=true`, `E2E_EXTENDED_ROLES=true`)** | Local (`http://localhost:4200` + `hotel_saas_week12_e2e`) | **43/43 PASS, 0 FAIL, 0 SKIP (`flaky=0`)** | `146,31s` (`2,4 phút`) | `role-handoff.spec.ts` là **1 ca Playwright gồm 29/29 bước UAT kỹ thuật PASS** (`22,3s`, phòng riêng `205`); `Flow 06` PASS (`5,8s`, phòng `201`). Log & JSON: `D:\hotel-saas-v2-week12-artifacts\pw-local-unified-43-pass.log` và `pw-local-unified-43-pass.json` |
| **Staging `@public` Read-Only Smoke** (`--grep '@public'`, `E2E_ALLOW_MUTATIONS=false`) | Staging (`https://luxustay.duckdns.org`) | **12/12 PASS, 0 FAIL** | `43,4s` | Chỉ đọc, tuyệt đối không ghi dữ liệu lên Staging (`pw-staging-public.log`) |

### 6.2. Nguyên nhân & cách xử lý lỗi dùng chung phòng test (`Flow 06` vs `role-handoff.spec.ts`)

- **Nguyên nhân gốc rễ (từ lượt chạy gộp 42 đạt / 1 lỗi):** `Flow 06` trong `frontend/e2e/core-flows.spec.ts` luôn chọn hạng phòng đầu tiên (`Deluxe Double (Q1)`) và phòng sạch đầu tiên trả về từ `/api/reservations/availability` (phòng `201`), sau khi check-out để lại phòng `201` ở trạng thái `Dirty`. Khi `role-handoff.spec.ts` chạy tiếp phía sau trong cùng một lượt, `prepareSimulatedLock` (`frontend/e2e/roles/extra-reception.ts:85`) kiểm tra đúng điều kiện `room.isActive && room.status === 'Clean'` trên `E2E_ROOM_NUMBER=201` nên báo lỗi.
- **Cách tách fixture độc lập (giữ nguyên 100% assertion `Clean`, RBAC và SmartLock):**
  1. Trong `D:\hotel-saas-v2-week12-artifacts\setup-local-w12.mjs`, tạo riêng phòng **`205`** thuộc hạng phòng **`Standard Twin (Q1)`** (hạng phòng khác với `Deluxe Double (Q1)` của `Flow 06`, đã có bảng giá hiệu lực đến `2030-01-01`), gán `E2E_ROOM_NUMBER=205`, `E2E_ROOM_TYPE=Standard Twin (Q1)`, `E2E_SIMULATED_LOCK_ROOM_ID=<room205.id>`.
  2. Trong `frontend/e2e/core-flows.spec.ts` (`Flow 06`), bổ sung điều kiện lọc ưu tiên bỏ qua phòng đang gán cho `E2E_ROOM_NUMBER` khi chọn phòng sạch tự động, bảo đảm hai ca chạy độc lập ngay cả khi đổi thứ tự hoặc chạy lại.
- **Lệnh chạy gộp chuẩn (1 lệnh, 1 lượt, `--retries=0`):**
  ```powershell
  # Xác minh đúng 43 ca trước khi chạy
  npx playwright test --list   # -> Total: 43 tests in 9 files
  # Chạy gộp 43/43 với E2E_ROLE_HANDOFF=true, E2E_EXTENDED_ROLES=true
  npx playwright test --retries=0 --reporter=list,json
  # Kết quả JSON: {"expected":43,"skipped":0,"unexpected":0,"flaky":0,"duration":146308.158}
  ```

### 6.3. Các điểm bảo trì E2E đã sửa trong phạm vi `frontend/e2e/**`

Trong quá trình chạy hồi quy sau các thay đổi giao diện của PR #118, em phát hiện và khắc phục 5 điểm trong bộ test E2E (không sửa mã nguồn production):
1. `frontend/e2e/roles/housekeeping.ts`: Thu hẹp bộ lắng nghe HTTP `403` về các request `/api/*` để tránh dương tính giả từ `accounts.google.com/gsi/button` khi chạy trên `localhost`.
2. `frontend/e2e/roles/cashier.ts`: Cập nhật assertion bảng lịch sử ca thu ngân từ 6 cột lên đúng **7 cột** (bổ sung kiểm tra định dạng ngày giờ mở ca `/^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}$/` mới thêm ở PR #118).
3. `frontend/e2e/core-flows.spec.ts` & `frontend/e2e/housekeeping-crm.spec.ts`: Đổi selector ô tìm kiếm đặt phòng sang `#reservationSearchInput` ổn định thay vì placeholder đã đổi chữ; đồng thời `Flow 06` bỏ qua phòng dành riêng `E2E_ROOM_NUMBER` khi chọn phòng sạch tự động.
4. `frontend/e2e/week9-operations.spec.ts`: Mở thẻ phòng (`Xem thao tác phòng`) trước khi bấm `room-smartlock-btn` theo thiết kế thẻ phòng thu gọn mới ở PR #118.

---

## 7. Xác minh 29 ca UAT kỹ thuật, REC-07, NV03 & Mobile Buồng phòng

Chi tiết từng ca và toàn bộ thông số đo đạc xem tại: [UAT-OPERATIONS-KPI-SUS-WEEK12.md](uat/UAT-OPERATIONS-KPI-SUS-WEEK12.md).

- **29/29 ca UAT kỹ thuật (`AUTOMATED TECHNICAL VERIFICATION`):** Lễ tân `9/9`, Thu ngân `11/11`, Buồng phòng `9/9` — tất cả đạt **PASS**.
- **REC-07 (Cảnh báo Blacklist đồng bộ):** Đã kiểm chứng cả trong CRM modal (`blacklist-warning-banner`), danh sách `/reservations` và hộp thoại Check-in.
- **NV03 (Đổi mã đặt phòng tại trang Thu ngân):** Chuyển từ đơn `RES-5AVXZU` → mã không tồn tại `RES-NONEXIST99` → đơn `RES-YRSJEW` xóa sạch trạng thái folio cũ, không rò dữ liệu hay nút thao tác cũ.
- **Housekeeping Mobile Responsive Matrix:** Cả 4 cấu hình **`320×568`**, **`375×812`**, **`390×844`** và **`390×844 + phóng cỡ chữ 20px`** đều đạt **`0px` tràn ngang**, **`0` nút bị cắt**, **`0` lỗi `/api/*` 403**.

---

## 8. Trạng thái Human UAT, KPI-02 và Khảo sát SUS (Minh bạch tuyệt đối)

- **Human UAT (người dùng thật):** `WAITING FOR HUMAN PARTICIPANTS` (`0/29` lượt thao tác trực tiếp của người tham gia thật).
- **Human KPI-02 (thời gian Check-in ≤ 90s & Check-out ≤ 120s của người thật):** `WAITING FOR HUMAN PARTICIPANTS` (`0` lượt đo người thật).
- **Human SUS vận hành (mục tiêu ≥ 5 phiếu hợp lệ của Tân, tổng ≥ 10 phiếu toàn nhóm):** `WAITING FOR HUMAN PARTICIPANTS` (`0/5` phiếu người thật).
- **Bộ công cụ hỗ trợ thu thập (`D:\hotel-saas-v2-week12-artifacts\collection-kit\`):** Đã chuẩn hóa riêng cho Tuần 12 (`WEEK12-FACILITATOR-RUNBOOK-29-CASES.md`, `uat-helper.html`, `calculate-week12-metrics.mjs`, và 3 mẫu trống `w12-*.csv`) với quy tắc **`UAT-HK-07` chỉ đạt `PASS` khi cả 7A (chặn nhận phòng bẩn) và 7B (đệm 30 phút theo `ReservationTimeHelper`) cùng đạt trong một lượt — kể cả CSV nhập tay hoặc lượt chạy lại**, chặn đếm trùng ca UAT, khóa ngưỡng KPI-02 (`90s`/`120s` + xác nhận hóa đơn A4), tách riêng SUS nhóm `OPS` khỏi `B2C`, và kiểm thử luồng `helper → xuất CSV → tính toán` trong thư mục tạm đạt **`WEEK 12 SELF-TEST PASSED 100%`** *(đây là kết quả kiểm tra công cụ, tách biệt hoàn toàn với dữ liệu người thật vẫn đang ở trạng thái chờ)*.
- **Minh chứng kỹ thuật cho bước 7B (`UAT-HK-07` — khoảng đệm 30 phút, mốc chạy `2027-01-02T02:33:15.899Z` / `09:33:15 UTC+7` trên DB test local cô lập `hotel_saas_week12_e2e` + `127.0.0.1:5283`):** Cơ sở `Grand Hotel Sài Gòn (Quận 1)` cấu hình đệm **30 phút** (`bufferMinutes = 30`); phòng test **205** có trạng thái `1|true` với `isClean = true`, `isActive = true` và `cleanAndActiveConfirmed = true`; sau đơn gốc A theo giờ (`RES-7HUBPB`, `10:00 – 12:00`), **biên 29 phút** (`12:29 – 14:29`) bị chặn với **`HTTP 409 – ERR_ROOM_UNAVAILABLE`**, **biên đúng 30 phút** (`12:30 – 14:30`) được chấp nhận với **`HTTP 201`**, trạng thái **`Confirmed`** (`RES-FHFM9F`), và sau khi dọn còn **0 đơn tạm** (`remainingTempReservations = 0`). *(Lưu ý: đây là minh chứng kỹ thuật cho bước 7B; trạng thái Human UAT, KPI-02 và SUS người thật vẫn giữ nguyên `WAITING FOR HUMAN PARTICIPANTS`.)*

---

## 9. Phối hợp rà soát k6 với Nguyễn Khôi Nguyên (Yêu cầu #1 của GVHD)

Qua đối chiếu trực tiếp thư mục `docs/reports/load-tests/` và lịch sử commit mới nhất (`origin/develop @ 3c4e32a`):
- **Tệp k6 mới nhất hiện có trong repository:** `docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md` (ngày `17/12/2026`). **Chưa có lượt chạy lại k6 mới trên môi trường Linux/CI sau ngày `17/12/2026`.**
- **Số liệu chênh lệch cần giải trình rõ cho GVHD:**
  - Mốc `12/12/2026` (Docker/Linux nội bộ): `p95 = 213,66 ms` (đạt ngưỡng cam kết `< 400 ms`).
  - Mốc `17/12/2026` (máy Windows local tới mục tiêu kiểm thử, 100 VU): `p95 = 446,82 ms` (vượt ngưỡng `< 400 ms` là `+46,82 ms`, chênh `+233,16 ms` so với mốc `213,66 ms`).
- **Phân tích nguyên nhân cần kiểm chứng (không kết luận phiến diện chỉ do Windows/mạng):**
  1. Khác biệt hạ tầng thực thi (Windows loopback/NAT + tài nguyên máy trạm so với Linux container/CI).
  2. Thay đổi mã nguồn/truy vấn giữa SHA ngày `12/12` và SHA ngày `17/12` (middleware bảo mật, query filter, correlation/telemetry hoặc chỉ mục DB).
  3. Cấu hình connection pool, rate limiter hoặc warm-up cache khi tăng đồng thời 100 VU.
- **Đề xuất phối hợp với Nguyên & An (không tự chạy load test lên Staging khi chưa được nhóm trưởng duyệt):**
  - Chạy cùng một kịch bản k6 `100 VU` trên cùng một môi trường **Linux/CI runner** (so sánh song song nếu cần giữa commit `12/12` và HEAD hiện tại `3c4e32a`), đính kèm log gốc + tóm tắt `http_req_duration` (`p50`, `p90`, `p95`, `p99`), `http_req_failed` và kết luận chính xác có đạt `< 400 ms` hay cần tối ưu truy vấn.

---

## 10. Thư viện ảnh minh chứng Tuần 12 (`docs/reports/evidence/week12/`)

Toàn bộ 12 ảnh minh chứng đều chụp từ lượt chạy thật ngày 30/12/2026, không chứa mật khẩu, JWT hay PII khách hàng thật:

![Backend Release Build, Full xUnit 2.094 PASS & NuGet Audit](evidence/week12/w12-backend-build-tests.png)

![Độ phủ nhánh Backend M18 Trước và Sau (+1,37 pp tổng, +3,22 pp Payments)](evidence/week12/w12-m18-coverage-before-after.png)

![Tổng hợp Playwright Local 43/43 PASS (--retries=0) & Staging @public 12/12 PASS](evidence/week12/w12-playwright-regression-summary.png)

![REC-07 — Cảnh báo Blacklist trong CRM](evidence/week12/w12-rec07-crm-blacklist-modal.png)

![NV03 — Đổi mã đặt phòng tại trang Thu ngân xóa sạch folio cũ](evidence/week12/w12-nv03-cashier-switch-booking.png)

![Lịch sử ca thu ngân 7 cột mới](evidence/week12/w12-cashier-shift-history-7col.png)

![Quản lý hoàn tiền D23 trên trang Thu ngân](evidence/week12/w12-d23-refund-workflow.png)

![Mobile Buồng phòng 320×568 — 0px overflow](evidence/week12/w12-hk-mobile-320.png)

![Mobile Buồng phòng 375×812 — 0px overflow](evidence/week12/w12-hk-mobile-375.png)

![Mobile Buồng phòng 390×844 — 0px overflow](evidence/week12/w12-hk-mobile-390.png)

![Mobile Buồng phòng 390×844 + phóng cỡ chữ 20px — 0px overflow](evidence/week12/w12-hk-mobile-390-zoom20px.png)

![Platform Monitoring SuperAdmin](evidence/week12/w12-platform-monitoring-superadmin.png)

---

## 11. Kịch bản trình diễn bảo vệ đồ án (11 bước — Phân hệ phụ trách của Tân)

1. **Đăng nhập phân quyền & Ngữ cảnh chi nhánh:** Đăng nhập `Receptionist` (chi nhánh Q1) → chứng minh `TenantPropertyContextMiddleware` khóa ngữ cảnh theo `TenantId` + `PropertyId`.
2. **Chống truy cập chéo chi nhánh (Cross-Branch RBAC):** Trình diễn gọi API sang chi nhánh khác bị chặn fail-closed `HTTP 403 ERR_PROPERTY_FORBIDDEN`.
3. **CRM Khách hàng không SĐT & REC-07 Blacklist:** Mở `/guests`, tìm khách không có SĐT, gắn cờ `VIP` / `Blacklist`, lưu xuống bảng `GuestProfiles` PostgreSQL 17, reload xác nhận bền vững.
4. **Cảnh báo REC-07 tại màn hình Đặt phòng & Check-in:** Tạo đơn walk-in → chứng minh cảnh báo Blacklist hiện đồng bộ ở danh sách đặt phòng và modal Check-in.
5. **Nhận phòng & SmartLock `MockVirtual`:** Thực hiện Check-in (kiểm tra phòng sạch BR-HK01, bảo vệ `30%` tiền cọc) → hệ thống tự cấp mã PIN 6 số ẩn mặc định `••••••`, xoay vòng (regenerate), thu hồi (revoke) và kiểm tra `SmartLockAccessLogs` chỉ lưu `MaskedPin`.
6. **Mở ca Thu ngân (`CashierShift`):** Mở `/payments` bằng tài khoản `Manager`, mở ca với tiền đầu ca (`1.500.000 ₫`), chứng minh chặn mở ca trùng (`409 ERR_CASHIER_SHIFT_ALREADY_OPEN`).
7. **Thu tiền mặt vs Chuyển khoản & NV03:** Thu tiền mặt tăng đúng `ExpectedCashVnd`; thu chuyển khoản chỉ tăng doanh thu chuyển khoản, **không** làm sai lệch két tiền mặt; đổi mã tra cứu folio chứng minh xóa sạch dữ liệu cũ (NV03).
8. **Luồng hoàn tiền 2 cấp Quyết định D23:** Hủy đơn đã thu tiền → Manager phê duyệt (`ApproveRefund`) → xác nhận chi trả (`ConfirmRefundPayout`) với mã phiếu chi + khóa giao dịch chống chi trùng (`ERR_ALREADY_COMPLETED`).
9. **Đóng ca & Đối soát két:** Kiểm đếm tiền mặt, tính `VarianceVnd`, đóng ca và kiểm tra bảng lịch sử 7 cột có thời điểm mở ca.
10. **Trả phòng, Hóa đơn A4 & SignalR Real-time sang Buồng phòng:** Mở song song 2 cửa sổ (Lễ tân desktop + Buồng phòng mobile `375×812`, tắt fallback polling) → Lễ tân bấm Trả phòng → tự phát hành hóa đơn A4, gửi thông báo SignalR tức thì sang màn hình Buồng phòng không cần reload.
11. **Quy trình Buồng phòng & Giám sát hệ thống:** Buồng phòng tự nhận việc (`Claim`) → `Start` (`Cleaning`) → `Complete` (`Clean`), sau đó chuyển sang `SuperAdmin` mở `/platform-monitoring` kiểm tra `X-Correlation-Id` và kiểm thử độ phủ M18 (`83,92%`).

---

## 12. Bộ 12 câu hỏi kỹ thuật bảo vệ Hội đồng (kèm đường dẫn mã nguồn thật)

1. **Làm sao hệ thống đảm bảo cô lập đa thuê bao & đa chi nhánh theo nguyên tắc Fail-Closed?**
   - Middleware `backend/src/HotelSaas.WebApi/Middleware/TenantPropertyContextMiddleware.cs` (`InvokeAsync`) kiểm tra JWT, chống giả mạo alias (`tenantId`/`tid`, `propertyId`/`pid`), đối chiếu `IMembershipLookupService.ResolveMembershipAsync`, kết hợp Global Query Filter trong `ApplicationDbContext` và `TenantPropertySaveChangesInterceptor`.
2. **Tại sao chuyển khoản (VietQR/SePay/VNPay) không được cộng vào tiền mặt dự kiến trong két thu ngân?**
   - Hàm `CashierShiftReconciliationCalculator.Reconcile` (`backend/src/HotelSaas.Application/CashierShifts/CashierShiftReconciliationCalculator.cs`) tách riêng `CashRevenueVnd`, `TransferRevenueVnd`, `CardRevenueVnd` và tính `ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd`.
3. **Khi có 2 thu ngân mở ca chồng lấn trên cùng chi nhánh, hệ thống gán giao dịch cho ai?**
   - Cơ chế `CashierShiftAttributionScope.CashierOrSoleDrawer` kết hợp `ExtractActorUserId` đọc tag `[BY:{userId}]` trên phiếu thu và `|PaidBy:{userId}|` trên phiếu hoàn tiền `REFUND-COMPLETED-*`; các phiếu tiền mặt không rõ người thu được tách vào `UnattributedCashExcludedCount` thay vì gán bừa.
4. **Quyết định D23 chống chi hoàn tiền hai lần (double payout) bằng cơ chế nào?**
   - `ConfirmRefundPayoutCommandHandler.Handle` (`backend/src/HotelSaas.Application/Payments/Commands/ConfirmRefundPayout/ConfirmRefundPayoutCommandHandler.cs`) khóa đồng bộ theo `PaymentId` bằng `SemaphoreSlim` + PostgreSQL transactional advisory lock (`LockIdempotencyKeyAsync`) và kiểm tra trạng thái FSM (`ERR_NOT_APPROVED`, `ERR_ALREADY_COMPLETED`, `ERR_ALREADY_REJECTED`).
5. **Quy tắc BR-HK01 và khoảng đệm dọn phòng 30 phút được thực thi ở đâu?**
   - `CheckInReservationCommandHandler.Handle` (`backend/src/HotelSaas.Application/Reservations/Commands/CheckInReservation/CheckInReservationCommandHandler.cs`) khóa hàng phòng (`LockRoomRowAsync`) và chặn `Dirty`/`Cleaning` (`ERR_ROOM_NOT_CLEAN`); `ReservationTimeHelper` (`backend/src/HotelSaas.Application/Reservations/Services/ReservationTimeHelper.cs`) cộng `BufferMinutes` (`>= 30` phút) vào khoảng thời gian chiếm dụng phòng.
6. **Làm sao ngăn rò rỉ mã PIN SmartLock ra nhật ký truy cập?**
   - `SmartLockLifecycleService` và `SmartLockPinMasker` chỉ lưu chuỗi che `MaskedPin` (dạng `****12` hoặc `******`) vào `SmartLockAccessLogs`; khi Check-out hoặc Revoke, `CheckOutReservationCommandHandler` và `RevokeSmartLockPinCommandHandler` xóa trắng PIN hoạt động trên đặt phòng.
7. **Quy trình gửi email hóa đơn xử lý ra sao khi PDF lỗi hoặc máy chủ SMTP chưa bật?**
   - `SendInvoiceEmailCommandHandler.Handle` (`backend/src/HotelSaas.Application/Invoices/Commands/SendInvoiceEmail/SendInvoiceEmailCommandHandler.cs`) bọc `IReportExportService.ExportInvoicePdfAsync` trong `try/catch` để vẫn gửi email không kèm PDF nếu sinh PDF lỗi, và trả `Sent = false` kèm thông báo rõ ràng khi SMTP đang tắt.
8. **SignalR cập nhật Buồng phòng tức thì có đảm bảo không rò thông báo sang chi nhánh khác?**
   - `NotificationHub.JoinProperty` (`backend/src/HotelSaas.Infrastructure/Hubs/NotificationHub.cs`) xác thực quyền truy cập chi nhánh trước khi cho kết nối vào group `property:{propertyId}` / `property:{propertyId}:housekeeping`; đã có bộ test bảo mật `NotificationHubSecurityTests.cs`.
9. **Cơ chế che thông tin nhạy cảm (PII) trong ghi chú nhận phòng và log lỗi hoạt động thế nào?**
   - Backend dùng `IdentityNoteRedactor.Redact` (`backend/src/HotelSaas.Application/Common/IdentityNoteRedactor.cs`) và `PiiMaskingHelper` (`MaskEmail`, `MaskPhone`); Frontend dùng `ClientErrorTelemetryHandler` + `CorrelationInterceptor` gắn `X-Correlation-Id` cho mọi request.
10. **Cách tính độ phủ nhánh Backend M18 tránh đếm trùng giữa 3 dự án test ra sao?**
    - Script chính thức `scripts/coverage/m18.py` gộp 3 file `coverage.cobertura.xml` (`Domain.Tests`, `Application.Tests`, `WebApi.Tests`), lọc đúng 4 phân hệ (`Booking`, `Pricing`, `Payments`, `Isolation` — `185` file), khử trùng bằng định danh file và lấy giá trị bao phủ tối đa theo từng điều kiện IL.
11. **Phụ thu nhận phòng sớm / trả phòng muộn và thuế VAT/phí dịch vụ được tính lại như thế nào khi Check-out?**
    - `StaySurchargeCalculator` (`backend/src/HotelSaas.Application/Reservations/Commands/CheckOutReservation/StaySurchargeCalculator.cs`) đối chiếu bảng `PropertySurchargePolicies` theo múi giờ `Asia/Ho_Chi_Minh`, có cơ chế fallback 50%/100% và cho phép Manager/Owner ghi đè kèm `AuditLog` (`OverrideLateCheckOutSurcharge`), sau đó `RecalculateInvoiceBreakdown` tách ngược thuế/phí dịch vụ cho hóa đơn.
12. **Vì sao nhóm tách rạch ròi Automated Technical Verification khỏi Human UAT/KPI/SUS?**
    - Kiểm thử tự động Playwright chứng minh tính đúng đắn chức năng, luồng API và hồi quy giao diện, nhưng tốc độ máy chạy (vài trăm ms đến vài giây) không phản ánh thao tác người thật hay trải nghiệm cảm nhận; do đó KPI thời gian và điểm SUS Brooke (1996) chỉ được công bố sau khi có người dùng thật trực tiếp thao tác.

---

## 13. Danh sách file thay đổi trong Tuần 12

| Loại | Đường dẫn file | Mục đích |
|---|---|---|
| Thêm mới | `backend/tests/HotelSaas.Application.Tests/Invoices/SendInvoiceEmailBranchTests.cs` | 9 ca test nhánh cho `SendInvoiceEmailCommandHandler` (`Payments`) |
| Thêm mới | `backend/tests/HotelSaas.Application.Tests/CashierShifts/CashierShiftBranchCoverageTests.cs` | 15 ca test nhánh cho 4 handler `CashierShift` & `CashierShiftReconciliationCalculator` (`Payments`) |
| Thêm mới | `backend/tests/HotelSaas.Application.Tests/Reservations/CheckInOutAndSurchargeBranchTests.cs` | 19 ca test nhánh cho `CheckIn`, `CheckOut` & `StaySurchargeCalculator` (`Booking`) |
| Thêm mới | `backend/tests/HotelSaas.WebApi.Tests/TenantPropertyContextMiddlewareBranchTests.cs` | 4 ca test nhánh bảo mật cho `TenantPropertyContextMiddleware` (`Isolation`) |
| Chỉnh sửa | `frontend/e2e/roles/housekeeping.ts` | Thu hẹp kiểm tra 403 về `/api/*` (tránh false positive từ Google GSI trên localhost) |
| Chỉnh sửa | `frontend/e2e/roles/cashier.ts` | Cập nhật assertion lịch sử ca 7 cột (bổ sung cột giờ mở ca PR #118) |
| Chỉnh sửa | `frontend/e2e/core-flows.spec.ts` | Dùng selector `#reservationSearchInput` ổn định và tránh chọn trùng phòng riêng `E2E_ROOM_NUMBER` trong `Flow 06` |
| Chỉnh sửa | `frontend/e2e/housekeeping-crm.spec.ts` | Dùng selector `#reservationSearchInput` ổn định |
| Chỉnh sửa | `frontend/e2e/week9-operations.spec.ts` | Mở thẻ phòng (`Xem thao tác phòng`) trước khi bấm `room-smartlock-btn` |
| Thêm mới | `docs/reports/BAO-CAO-TUAN-12-TRAN-TRONG-TAN-24TX810025.md` | Báo cáo cá nhân Tuần 12 |
| Thêm mới | `docs/reports/COVERAGE-M18-BACKEND-WEEK12.md` | Báo cáo chi tiết độ phủ nhánh Backend M18 Trước/Sau |
| Thêm mới | `docs/reports/uat/UAT-OPERATIONS-KPI-SUS-WEEK12.md` | Biên bản 29 ca UAT kỹ thuật, REC-07, NV03, Mobile & trạng thái Human UAT/KPI/SUS |
| Thêm mới | `docs/reports/KHAI-BAO-AI-TUAN-12-DIEN-FORM-TAN.txt` | Nội dung khai báo sử dụng AI Tuần 12 (phần Trần Trọng Tân) |
| Thêm mới | `docs/reports/evidence/week12/w12-*.png` (`12` ảnh) | Minh chứng build/test, M18 coverage, Playwright, REC-07, NV03, CashierShift, D23, Mobile 320/375/390+zoom20px, Platform Monitoring |

---

## 14. Rà soát bảo mật, Secret & PII

- **Zero Secrets:** Không ghi mật khẩu, JWT, chuỗi kết nối DB Staging hay khóa API vào bất kỳ file nào trong Git hoặc ảnh minh chứng.
- **Zero Production Edits:** Không chỉnh sửa mã nguồn Backend production, không chỉnh sửa mã nguồn Frontend production, không chỉnh sửa workflow CI/CD hay file triển khai.
- **Zero Vulnerable Packages:** `npm audit` = `0 vulnerabilities`, `dotnet list package --vulnerable --include-transitive` = `0 vulnerable packages`.

---

## 15. Bảng ghi nhận số giờ làm việc Tuần 11 & Tuần 12 (Yêu cầu #4 của GVHD)

> **Lưu ý liêm chính:** Số giờ làm việc dưới đây đang để trạng thái chờ từng thành viên tự xác nhận giờ thực tế trước khi ghép vào Báo cáo tổng kết nhóm; tuyệt đối không tự ước lượng hay bịa số giờ.

| Thành viên | MSSV | Số giờ Tuần 11 | Số giờ Tuần 12 | Tổng cộng (T11 + T12) | Trạng thái xác nhận |
|---|---|---:|---:|---:|---|
| Ngô Võ Tuấn An | 24TX810001 | *(Chờ xác nhận)* | *(Chờ xác nhận)* | *(Chờ xác nhận)* | Chờ trưởng nhóm điền |
| Nguyễn Khôi Nguyên | 24TX810011 | *(Chờ xác nhận)* | *(Chờ xác nhận)* | *(Chờ xác nhận)* | Chờ thành viên điền |
| Trần Trọng Tân | 24TX810025 | *(Chờ sinh viên xác nhận)* | *(Chờ sinh viên xác nhận)* | *(Chờ sinh viên xác nhận)* | **Cần Tân điền trước khi nộp** |

---

## 16. Rủi ro, Hạn chế còn lại & Blocker

1. **Human UAT / KPI-02 / SUS vẫn ở trạng thái `WAITING FOR HUMAN PARTICIPANTS`:** Cần tổ chức phiên thực nghiệm người dùng thật tối thiểu 5 người vận hành (và phối hợp đủ ≥ 10 phiếu SUS toàn nhóm) trước ngày chốt hồ sơ bảo vệ.
2. **k6 Linux/CI 100 VU chưa có lượt chạy mới sau `17/12/2026`:** Cần Nguyên & An chốt chạy lại trên môi trường Linux/CI chuẩn và đính kèm báo cáo giải trình chênh lệch `213,66 ms` vs `446,82 ms` so với ngưỡng `< 400 ms`.
3. **Lỗi dùng chung phòng test `201` (ĐÃ KHẮC PHỤC):** Đã tách riêng phòng `205` (`Standard Twin (Q1)`) cho `role-handoff.spec.ts` và thêm bộ lọc tránh chọn trùng trong `Flow 06`; xác minh đạt **`43/43` PASS, `0` FAIL, `0` SKIP** trong một lượt chạy gộp duy nhất với `--retries=0`.

---

## 17. Khai báo sử dụng AI Tuần 12 (Tóm tắt)

- **Công cụ & mô hình sử dụng:** Google Antigravity (`Gemini 4 Neon`), ChatGPT (tổng hợp cấu trúc prompt nhiệm vụ).
- **Phạm vi hỗ trợ:** Phân tích báo cáo nhánh chưa phủ từ `scripts/coverage/m18.py`, viết 4 bộ unit test Backend mới (`+47` ca), chuẩn hóa 4 selector E2E sau PR #118, thực thi kiểm chứng kỹ thuật tự động trên Local và tổng hợp biên bản.
- **Kiểm soát của sinh viên:** Toàn bộ test mới, số liệu độ phủ, log kiểm thử và hình ảnh minh chứng đều được biên dịch và chạy xác thực trực tiếp trên máy sinh viên (PostgreSQL 17 local); không tạo số liệu người thật giả, chưa commit/push trước khi sinh viên rà soát.
- Bản điền form đầy đủ lưu tại: [KHAI-BAO-AI-TUAN-12-DIEN-FORM-TAN.txt](KHAI-BAO-AI-TUAN-12-DIEN-FORM-TAN.txt).

---

## 18. Công việc cần sinh viên trực tiếp thực hiện tiếp theo

1. Rà soát toàn bộ báo cáo Tuần 12, điền số giờ làm việc thực tế Tuần 11 & Tuần 12 vào Mục 15.
2. Mời người tham gia thật thực hiện bộ 29 ca UAT, đo thời gian KPI-02 và thu ≥ 5 phiếu SUS vận hành thông qua `D:\hotel-saas-v2-week12-artifacts\collection-kit\uat-helper.html`, sau đó chạy `calculate-week11-metrics.mjs` để cập nhật số liệu thật.
3. Trao đổi với Nguyễn Khôi Nguyên và Ngô Võ Tuấn An về lượt chạy lại k6 100 VU trên Linux/CI và ghép số liệu giờ làm việc toàn nhóm.
4. Xác nhận để tiến hành `git commit` và `git push` lên nhánh `feature/tan-week12-backend-coverage-uat-final`.

---

## 19. Kết luận

Tại thời điểm `30/12/2026`, toàn bộ mục tiêu kỹ thuật của Trần Trọng Tân trong Tuần 12 đã hoàn tất với chất lượng kiểm chứng đầy đủ: **Backend `0 Warning, 0 Error`, `2.094` PASS, độ phủ nhánh M18 đạt `83,92%` (`4/4` phân hệ > 82%, tăng `+1,37` điểm phần trăm)**; **Frontend `1.801/1.801` Vitest PASS, `0` lỗ hổng npm/NuGet**; **Playwright Local `43/43` PASS, `0` FAIL, `0` SKIP trong một lượt chạy gộp duy nhất với `--retries=0` (`role-handoff.spec.ts` gồm `29/29` bước UAT kỹ thuật PASS), Staging `@public` `12/12` PASS**; **REC-07, NV03 và Mobile `320/375/390 + zoom 20px` đều PASS (`0px` tràn ngang)**. Các hạng mục phụ thuộc người tham gia thật (Human UAT, KPI-02, SUS), lượt chạy k6 Linux/CI với Nguyên và bảng giờ làm việc được ghi nhận trung thực và sẵn sàng cập nhật ngay khi có dữ liệu thực tế.
