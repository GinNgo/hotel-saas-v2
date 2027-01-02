# BIÊN BẢN KIỂM THỬ NGHIỆP VỤ VẬN HÀNH (29 CA UAT), REC-07, NV03, MOBILE & TRẠNG THÁI HUMAN UAT / KPI / SUS — TUẦN 12

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (LuxeStay Cloud)
**Sinh viên phụ trách:** Trần Trọng Tân — MSSV `24TX810025`
**Ngày kiểm chứng kỹ thuật ban đầu:** 30/12/2026 · **Cập nhật phiên người thật đầu tiên (`P-OPS-01`):** 02/01/2027
**Nhánh làm việc:** `feature/tan-week12-backend-coverage-uat-final` (từ `origin/develop @ 3c4e32a`)
**Môi trường kiểm thử kỹ thuật Local:** `http://localhost:4200` + Backend `:5283` + PostgreSQL 17 local (`hotel_saas_week12_e2e`, database tách biệt hoàn toàn với Staging).
**Môi trường Staging chỉ đọc:** `https://luxustay.duckdns.org` (`E2E_ALLOW_MUTATIONS=false`, chỉ chạy nhóm `@public`).

---

## 1. Nguyên tắc phân tách kết quả (Bắt buộc theo yêu cầu GVHD)

| Hạng mục | Phân loại | Trạng thái hiện tại (cập nhật 02/01/2027, giữ mốc lịch sử 30/12/2026) | Ghi chú liêm chính học thuật |
|---|---|---|---|
| **29 ca UAT vận hành (Lễ tân / Thu ngân / Buồng phòng)** | `AUTOMATED TECHNICAL VERIFICATION` | **29/29 bước UAT PASS** (mốc 30/12/2026: `22,3s`; chạy lại 02/01/2027: `20,6s`, phòng riêng `205`, gồm cả `UAT-HK-07` 7A+7B) | Chứng minh tính đúng đắn kỹ thuật của giao diện, API, SignalR và phân quyền trên Local. **Không thay thế nghiệm thu người thật.** |
| **Xác minh REC-07, NV03, Mobile 320/375/390 + zoom 20px** | `AUTOMATED TECHNICAL VERIFICATION` | **PASS 100%** (mốc 30/12/2026: 0px overflow, 0 API 403) | Có ảnh chụp thực tế không chứa PII/secret. |
| **Playwright Local gộp toàn bộ 9 file spec (`43` ca Playwright, `--retries=0`)** | `AUTOMATED REGRESSION` | **43/43 PASS, 0 FAIL, 0 SKIP (`flaky=0`, `146,31s` / `2,4 phút`, mốc 30/12/2026)** | `role-handoff.spec.ts` là **1 ca Playwright gồm 29 bước UAT kỹ thuật**. Đã tách phòng `205` (`Standard Twin (Q1)`) giải quyết dứt điểm lỗi dùng chung phòng `201` ở lượt trước (`42` PASS / `1` FAIL). |
| **Playwright Staging `@public` (chỉ đọc)** | `STAGING READ-ONLY SMOKE` | **12/12 PASS** (`43,4s`, mốc 30/12/2026) | Không ghi/sửa dữ liệu trên Staging. |
| **Human UAT (người dùng thật thao tác trực tiếp)** | `HUMAN UAT` | **Lượt đầu (`Attempt=1`, `P-OPS-01`): `23/29` đạt, `0` thất bại, `1` bị chặn (`UAT-REC-06`), `5` chưa chạy.** **Chạy lại & bổ sung (`Attempt=2` & `Attempt=3`, `9` lượt tách riêng):** **6/6 ca còn mở đều đã chạy và đạt `PASS`** (`REC-09`, `CS-04`, `HK-02`, `HK-06`, `HK-07` đủ 7A+7B, `REC-06` kèm đối chiếu `AccessLog` che PIN) *(mốc 30/12/2026: `0/29`)* | Bảo toàn nguyên vẹn kết quả lượt đầu `23/29` (không ghi đè, không cộng lượt chạy lại vào mẫu số 29); tách biệt hoàn toàn với 29/29 bước tự động. |
| **Human KPI-02 (Check-in `≤ 90s` / Check-out + hóa đơn A4 `≤ 120s`)** | `HUMAN KPI` | **Check-in: `5/5` lượt đạt (`100%`, trung bình `26,40s`, trung vị `26,00s`, min `23s`, max `34s`) · Check-out + Hóa đơn A4: `5/5` lượt đạt (`100%`, `A4=Yes`, trung bình `27,40s`, trung vị `26,00s`, min `23s`, max `33s`)** *(mốc 30/12/2026: `0` lượt)* | Đạt đủ mục tiêu tối thiểu `5` lượt mỗi nghiệp vụ và đạt `100%` ngưỡng Tuần 12 (`≤ 90s` / `≤ 120s`, `0` trợ giúp). |
| **Human SUS vận hành (`OPS`, mục tiêu `≥ 5` phiếu hợp lệ)** | `HUMAN SUS` | **`1/5` phiếu OPS hợp lệ (`P-OPS-01`: `55,00 / 100`) — còn thiếu `4` phiếu** *(mốc 30/12/2026: `0/5`)* | Điểm của **1 người tham gia trong phiên đầu tiên**, **không suy rộng cho cả nhóm vận hành**; cần thêm tối thiểu `4` người vận hành khác (`P-OPS-02..05`). |

---

## 2. Kết quả chi tiết 29 ca UAT kỹ thuật trong lượt chạy gộp 43/43 (`role-handoff.spec.ts`, `E2E_EXTENDED_ROLES=true`, `--retries=0`)

- **Lệnh chạy gộp chuẩn:** `npx playwright test --retries=0 --reporter=list,json` (với `E2E_ROLE_HANDOFF=true`, `E2E_EXTENDED_ROLES=true`, `E2E_ROOM_NUMBER=205`, `E2E_ROOM_TYPE=Standard Twin (Q1)`).
- **Tổng kết lượt chạy gộp cuối:** `43/43` PASS, `0` FAIL, `0` SKIP, `0` Flaky (`146,31s` / `2,4 phút`).
- **Tách phòng fixture (khắc phục lỗi 42 PASS / 1 FAIL ở lượt cũ `pw-local-all43.log`):** Cấp riêng phòng `205` (`Standard Twin (Q1)`) cho `role-handoff.spec.ts` và bổ sung điều kiện tránh chọn trùng `E2E_ROOM_NUMBER` trong `Flow 06` (`frontend/e2e/core-flows.spec.ts`), giữ nguyên 100% assertion `Clean`, RBAC và SmartLock.
- **Đường dẫn minh chứng gốc (ngoài Git):** `D:\hotel-saas-v2-week12-artifacts\pw-local-unified-43-pass.log`, `pw-local-unified-43-pass.json`, và `pw-local-unified-43-out\...\role-evidence.jsonl` (phiên `role-handoff` hoàn tất `29/29` bước trong `22,3s`, `0` lỗi console, `0` lỗi `/api/*` 403 ngoài kịch bản RBAC).

### 2.1. Nhóm Lễ tân (Receptionist — 9/9 PASS)

| Mã ca | Nội dung nghiệp vụ xác minh | Thời lượng (ms) | Kết quả kỹ thuật |
|---|---|---:|---|
| `UAT-REC-01` | Đăng nhập Lễ tân chi nhánh Quận 1, mở trang tổng quan & tải danh sách phòng | 1.178 | **PASS** |
| `UAT-REC-02` | Tính báo giá và kiểm tra phòng trống trước khi tạo đơn walk-in (phòng riêng `205`, `Standard Twin (Q1)`) | 1.042 | **PASS** |
| `UAT-REC-03` | Tạo đơn khách tại quầy (walk-in) và xác minh sinh mã `RES-*` | 875 | **PASS** |
| `UAT-REC-04` | Tìm kiếm, xem hồ sơ CRM khách vừa tạo và lịch sử lưu trú | 853 | **PASS** |
| `UAT-REC-05` | Nhận phòng (Check-in), chuyển phòng sang `Occupied` và cấp PIN SmartLock | 395 | **PASS** |
| `UAT-REC-06` | Quản lý khóa thông minh `MockVirtual`: ẩn PIN mặc định `••••••`, xoay vòng PIN (regenerate), thu hồi PIN (revoke) và chỉ ghi `MaskedPin` trong `access-logs` | 888 | **PASS** |
| `UAT-REC-07` | **Kiểm chứng lỗi cũ REC-07:** Gắn cờ `Blacklist` trong CRM → kiểm tra cảnh báo hiển thị đồng bộ ở modal CRM (`blacklist-warning-banner`), dòng đơn tại `/reservations` VÀ hộp thoại Nhận phòng (Check-in) | 1.562 | **PASS** |
| `UAT-REC-08` | Trả phòng (Check-out) sau khi đã tất toán folio, tự sinh tác vụ buồng phòng | 763 | **PASS** |
| `UAT-REC-09` | Chặn truy cập chéo chi nhánh (HTTP `403`) khi Lễ tân Q1 gọi chi nhánh Phú Nhuận | 144 | **PASS** |

### 2.2. Nhóm Thu ngân (Cashier / Manager — 11/11 PASS)

| Mã ca | Nội dung nghiệp vụ xác minh | Thời lượng (ms) | Kết quả kỹ thuật |
|---|---|---:|---|
| `UAT-CS-01` | Mở trang `/payments`, kiểm tra panel `CashierShift` trạng thái `Chưa mở ca`, 0 lỗi 403 | 2.751 | **PASS** |
| `UAT-CS-02` | Mở ca thu ngân (`OpeningFloat = 1.500.000 ₫`), hiển thị badge `Đang mở ca (SH-*)` | 194 | **PASS** |
| `UAT-CS-03` | Tra cứu folio, thu tiền mặt toàn bộ dư nợ, xác minh phiếu thu và `ExpectedCashVnd` tăng đúng sau reload | 1.157 | **PASS** |
| `UAT-CS-04` | Thu chuyển khoản trên đơn độc lập, xác minh **không** làm tăng `ExpectedCashVnd` trong két tiền mặt | 1.706 | **PASS** |
| `UAT-CS-05` | Luồng hoàn tiền D23: hủy đơn có yêu cầu hoàn → Manager phê duyệt → xác nhận chi trả (payout) và kiểm tra cập nhật két | 2.012 | **PASS** |
| `UAT-CS-06` | Chặn mở trùng ca đang hoạt động (`HTTP 409 ERR_CASHIER_SHIFT_ALREADY_OPEN`) | 25 | **PASS** |
| `UAT-CS-07` | Mở hộp thoại đóng ca, kiểm tra tiền mặt dự kiến và giá trị mặc định khớp sổ cái | 151 | **PASS** |
| `UAT-CS-08` | Kiểm tra tính chênh lệch két tiền mặt (`VarianceVnd`) theo số tiền kiểm đếm | 37 | **PASS** |
| `UAT-CS-09` | Xác nhận đóng ca (`Status = Closed`, `VarianceVnd = 0 ₫`), đóng modal và mở khóa nút mở ca mới | 32 | **PASS** |
| `UAT-CS-10` | Kiểm tra bảng lịch sử ca thu ngân đầy đủ **7 cột** (gồm cột giờ mở ca `dd/MM/yyyy HH:mm` vừa bổ sung ở PR #118) | 729 | **PASS** |
| `UAT-CS-11` | Xem trước hóa đơn A4 (`previewInvoice`) đúng mã đơn và tổng tiền sau trả phòng | 641 | **PASS** |

### 2.3. Nhóm Buồng phòng (Housekeeper — 9/9 PASS trên Mobile `375×812`)

| Mã ca | Nội dung nghiệp vụ xác minh | Thời lượng (ms) | Kết quả kỹ thuật |
|---|---|---:|---|
| `UAT-HK-01` | Đăng nhập tài khoản `Housekeeper` riêng (least-privilege) ở viewport `375×812`, 0 lỗi `/api/*` 403 | 1.943 | **PASS** |
| `UAT-HK-02` | Tắt fallback polling 10s, kiểm tra lễ tân trả phòng bắn **SignalR real-time** cập nhật ngay hàng đợi `Pending` và chuông thông báo mà **không reload trang** | 1.079 | **PASS** |
| `UAT-HK-03` | Buồng phòng tự nhận việc (`POST /claim`), kiểm tra nút chạm ≥ `44×44px` và không tràn ngang | 195 | **PASS** |
| `UAT-HK-04` | Chuyển trạng thái bắt đầu dọn (`Dirty → Cleaning`, `POST /start`) | 208 | **PASS** |
| `UAT-HK-05` | Hoàn tất dọn phòng (`Cleaning → Clean`, `POST /complete`) | 261 | **PASS** |
| `UAT-HK-06` | Xác nhận phía lễ tân nhìn thấy phòng đã chuyển `Clean` sẵn sàng đón khách | 498 | **PASS** |
| `UAT-HK-07` | **BR-HK01 & 30-min turnover buffer:** Xác minh hệ thống chặn nhận phòng khi phòng đang `Dirty/Cleaning` và bảo vệ khoảng đệm dọn phòng 30 phút | 3.034 | **PASS** |
| `UAT-HK-08` | Kiểm tra danh sách phòng sạch/đã hoàn thành sau thao tác dọn | 211 | **PASS** |
| `UAT-HK-09` | Kiểm tra quyền tối thiểu của `Housekeeper` (không truy cập được nghiệp vụ thu ngân/tài chính) | 54 | **PASS** |

---

## 3. Xác minh chuyên sâu NV03 & Ma trận Responsive Mobile Buồng phòng

### 3.1. Xác minh lỗi cũ NV03 (Đổi mã đặt phòng tại trang Thu ngân `/payments`)

- **Bước 1:** Tra cứu mã đơn A (`RES-5AVXZU`) → Folio A hiển thị chính xác (`loadedA = true`).
- **Bước 2:** Chuyển ô tra cứu sang mã không tồn tại (`RES-NONEXIST99`) → Folio A biến mất hoàn toàn, không còn dữ liệu cũ (`staleAClearedOnInvalid = true`).
- **Bước 3:** Tra cứu mã đơn B (`RES-YRSJEW`) → Folio B hiển thị đúng và tuyệt đối không còn dấu vết Folio A (`loadedB = true`, `staleAAbsentAfterB = true`).
- **Kết luận NV03:** **PASS** — Đã khắc phục dứt điểm lỗi lưu trạng thái folio cũ.

### 3.2. Ma trận Responsive Mobile trang Buồng phòng (`/housekeeping`)

| Cấu hình kiểm tra | `clientWidth` | `scrollWidth` | Tràn ngang (`overflowPx`) | Nút bị cắt (`clippedButtons`) | Số lỗi `/api/*` 403 | Kết quả |
|---|---:|---:|---:|---:|---:|---|
| `320 × 568` (`16px`) | 320 | 320 | **0 px** | **0** | **0** | **PASS** |
| `375 × 812` (`16px`) | 375 | 375 | **0 px** | **0** | **0** | **PASS** |
| `390 × 844` (`16px`) | 390 | 390 | **0 px** | **0** | **0** | **PASS** |
| `390 × 844` + phóng cỡ chữ `20px` | 390 | 390 | **0 px** | **0** | **0** | **PASS** |

---

## 4. Ảnh minh chứng kỹ thuật Tuần 12

![Tổng hợp Playwright Local 43/43 PASS (--retries=0) & Staging @public 12/12 PASS](../evidence/week12/w12-playwright-regression-summary.png)

![Xác minh NV03 — Đổi mã đặt phòng trên trang Thu ngân xóa sạch folio cũ](../evidence/week12/w12-nv03-cashier-switch-booking.png)

![Lịch sử ca thu ngân 7 cột sau đóng ca](../evidence/week12/w12-cashier-shift-history-7col.png)

![Luồng hoàn tiền D23 trên trang Thu ngân](../evidence/week12/w12-d23-refund-workflow.png)

![Xác minh REC-07 — Cảnh báo Blacklist trong CRM](../evidence/week12/w12-rec07-crm-blacklist-modal.png)

![Mobile Buồng phòng 320×568 — 0px overflow](../evidence/week12/w12-hk-mobile-320.png)

![Mobile Buồng phòng 375×812 — 0px overflow](../evidence/week12/w12-hk-mobile-375.png)

![Mobile Buồng phòng 390×844 + phóng cỡ chữ 20px — 0px overflow](../evidence/week12/w12-hk-mobile-390-zoom20px.png)

![Giám sát hệ thống Platform Monitoring SuperAdmin](../evidence/week12/w12-platform-monitoring-superadmin.png)

---

## 5. Bộ công cụ sẵn sàng thu thập Human UAT / KPI-02 / SUS (Kiểm tra công cụ — tách biệt với dữ liệu người thật)

- Bộ công cụ ngoài Git tại `D:\hotel-saas-v2-week12-artifacts\collection-kit\` đã được chuẩn hóa riêng cho Tuần 12 gồm:
  - Hướng dẫn điều phối 29 ca: `WEEK12-FACILITATOR-RUNBOOK-29-CASES.md` (trong đó `UAT-HK-07` tách rõ 2 bước: **7A** chặn nhận phòng bẩn `BR-HK01` và **7B** kiểm tra khoảng đệm `30 phút` giữa 2 lượt đặt cùng phòng sạch theo `ReservationTimeHelper.HasOverlap`, chỉ tính `PASS` khi **trong cùng một lượt** có đồng thời `7A=PASS` và `7B=PASS`, không ghép bước từ các lượt khác nhau).
  - Giao diện bấm giờ & chấm ca: `uat-helper.html` (hỗ trợ ghi 2 bước `7A`/`7B` của `UAT-HK-07` cho cả `Attempt=1` và `Attempt>1`, xuất định dạng `[7A:...] | [7B:...]` và xuất đủ 3 file `w12-uat-29-cases-template.csv`, `w12-kpi02-stopwatch-template.csv`, `w12-sus-responses-template.csv` khớp 100% cột với `calculate-week12-metrics.mjs`).
  - Script kiểm duyệt & tổng hợp: `calculate-week12-metrics.mjs` (áp dụng cùng quy tắc `UAT-HK-07` cho lượt đầu, lượt chạy lại và CSV nhập tay — báo số dòng, số lượt và bước lỗi nếu khai `PASS` thiếu bước hoặc có bước chưa đạt; chặn đếm trùng cặp `CaseId` + `Attempt`; khóa ngưỡng `KPI-02-CheckIn ≤ 90s` có cột đối chiếu riêng M02 `≤ 120s`; `KPI-02-CheckOut ≤ 120s` yêu cầu `InvoiceReadyConfirmed = Yes`; từ chối ô `Seconds` trống; tách điểm SUS nhóm `OPS` khỏi `B2C`; kiểm tra PII/Secret).
- **Minh chứng kỹ thuật cho bước 7B của `UAT-HK-07` — Kiểm chứng fixture khoảng đệm 30 phút (mốc chạy `2027-01-02T02:33:15.899Z` / `09:33:15 UTC+7` trên DB test local cô lập `hotel_saas_week12_e2e` + Backend `127.0.0.1:5283`, đối chiếu `D:\hotel-saas-v2-week12-artifacts\w12-hk07-buffer-29-30-verification.json`):**
  - Cơ sở `Grand Hotel Sài Gòn (Quận 1)` (`CN-Q1`) cấu hình đệm **30 phút** (`bufferMinutes = 30`, khớp `ReservationTimeHelper.MinimumTurnoverBufferMinutes = 30`).
  - Phòng test **205** (`Standard Twin (Q1)`) trước khi thử hai biên có trạng thái `statusBeforeBoundaries = 1|true`, với `isClean = true`, `isActive = true` và `cleanAndActiveConfirmed = true`.
  - Đơn gốc A theo giờ (`Confirmed`, mã `RES-7HUBPB`): `2027-01-03 10:00 – 12:00 (+07:00)` → `HTTP 201`.
  - **Biên 29 phút** (`2027-01-03 12:29 – 14:29 +07:00`, cùng phòng `205`): bị chặn với **`HTTP 409 – ERR_ROOM_UNAVAILABLE`** (*"Phòng 205 đã có người đặt trong khoảng thời gian này hoặc vi phạm khoảng đệm dọn phòng 30 phút."*) → **PASS**.
  - **Biên đúng 30 phút** (`2027-01-03 12:30 – 14:30 +07:00`, cùng phòng `205`): được chấp nhận với **`HTTP 201`**, trạng thái **`Confirmed`** (mã `RES-FHFM9F`) → **PASS**.
  - Sau khi dọn dữ liệu kiểm thử, còn **0 đơn tạm** (`remainingTempReservations = 0`, `cleaned = true`).
  - **Quy tắc chốt `UAT-HK-07`:** Chỉ đạt `PASS` khi cả **7A** (chặn nhận phòng bẩn `BR-HK01`) và **7B** (đệm 30 phút) **cùng đạt trong một lượt**, áp dụng đồng nhất cho lượt đầu, lượt chạy lại (`Attempt >= 2`) và CSV nhập tay.
- Kết quả tự kiểm tra công cụ (chạy trên dữ liệu giả trong bộ nhớ/thư mục tạm, không ghi vào mẫu thu thập chính thức):
  ```text
  node D:\hotel-saas-v2-week12-artifacts\collection-kit\calculate-week12-metrics.mjs --self-test
  -> WEEK 12 SELF-TEST PASSED: UAT duplicate/schema guard, KPI-02 blank-seconds/locked-90s-120s/A4-check, SUS OPS/B2C separation, PII/Secret guard & Helper->CSV->Calculator E2E pipeline verified 100%
  ```
- **Đối chiếu dữ liệu người thật tính đến 02/01/2027 (tổng hợp bằng `calculate-week12-metrics.mjs` từ 3 file `w12-*.csv`, `0` lỗi PII):** Lượt đầu (`Attempt = 1`) giữ nguyên `23/29` ca đạt (`0` thất bại, `1` bị chặn, `5` chưa chạy); phần chạy lại & bổ sung (`Attempt = 2` và `Attempt = 3`, `9` lượt tách riêng) xác minh đạt toàn bộ `6/6` ca còn mở; KPI-02 đạt đủ `5/5` lượt Check-in (trung bình `26,40s`) và `5/5` lượt Check-out kèm hóa đơn A4 (trung bình `27,40s`); SUS `OPS` hiện có `1/5` phiếu (`P-OPS-01`: `55,00 / 100`, còn thiếu `4` phiếu từ `P-OPS-02..05`) — xem chi tiết tại **Mục 7**. Các kết quả kiểm chứng fixture và self-test ở trên là **kiểm thử kỹ thuật**, tách biệt hoàn toàn với dữ liệu người thật.

---

## 6. Lượt chạy lại 29 ca UAT kỹ thuật tự động ngày 02/01/2027 (bảo toàn lịch sử lượt 30/12/2026)

> **Phân loại:** `AUTOMATED TECHNICAL VERIFICATION` — chạy trên stack & database test local cô lập (`http://127.0.0.1:4200` + Backend `127.0.0.1:5283` + PostgreSQL `hotel_saas_week12_e2e`, tuyệt đối không ghi dữ liệu lên Staging). **Không thay thế nghiệm thu người dùng thật.**

### 6.1. Lịch sử các lượt chạy ngày 02/01/2027 (bảo toàn cả lượt lỗi môi trường trước khi chạy lại)

| Lượt chạy | Thời điểm (UTC) | Kết quả | Thời lượng | Ghi chú & Minh chứng ngoài Git |
|---|---|---|---:|---|
| **Lượt lịch sử 30/12/2026** | `2026-12-30` | **29/29 bước PASS** (trong bộ gộp `43/43`, `--retries=0`) | `22,3s` | Lưu giữ tại Mục 2 (`pw-local-unified-43-pass.log`) |
| **Lượt 1 (02/01/2027 — lưu lịch sử lỗi môi trường)** | `2027-01-02T02:48Z` | **FAIL tại `UAT-CS-01`** | `26,2s` | PowerShell 5.1 đọc `.local-w12.env` thiếu `-Encoding UTF8` khiến tên chi nhánh `Quận 1` thành `Quáº­n 1`, timeout hộp thoại chọn chi nhánh (`pw-uat29-20270102.log`) |
| **Lượt 2 (02/01/2027 — sau sửa `-Encoding UTF8`, `--retries=0`)** | `2027-01-02T02:49:25Z` – `02:49:45Z` | **29/29 PASS, 0 FAIL, 0 BLOCKED, 0 NOT RUN** | `20,6s` (`20.603 ms`) | `role-handoff.spec.ts` (`E2E_ROLE_HANDOFF=true`, `E2E_EXTENDED_ROLES=true`, phòng riêng `205`, Buồng phòng `375 × 812`). Log & JSON: `D:\hotel-saas-v2-week12-artifacts\pw-uat29-20270102-run2.log`, `pw-uat29-20270102-run2.json`, `role-evidence-d3d76032b768fc6371b20b6d2aa036c3acde01ed.jsonl` |

### 6.2. Bảng chi tiết 29 ca UAT kỹ thuật tự động — Lượt 2 ngày 02/01/2027 (`29/29 PASS`)

#### A. Nhóm Lễ tân — Receptionist (`9/9 PASS`)

| Mã ca | Kết quả mong đợi | Kết quả thực tế (Lượt 2 — 02/01/2027) | Trạng thái | Thời lượng (ms) | Minh chứng |
|---|---|---|---:|---:|---|
| `UAT-REC-01` | Đăng nhập Lễ tân Q1, đúng chi nhánh, tải danh sách phòng | Đăng nhập thành công, đúng ngữ cảnh `Quận 1`, 0 lỗi 403 | **PASS** | 1.390 | `role-evidence-*.jsonl` |
| `UAT-REC-02` | Tính báo giá và kiểm tra phòng sạch còn trống (`205`) | Trả đúng báo giá và phòng `205` (`Standard Twin (Q1)`) sẵn sàng | **PASS** | 965 | `role-evidence-*.jsonl` |
| `UAT-REC-03` | Tạo đặt phòng walk-in, sinh mã `RES-*` | Tạo đơn walk-in thành công, sinh mã `RES-RDXZGB` | **PASS** | 770 | `role-evidence-*.jsonl` |
| `UAT-REC-04` | Tra cứu hồ sơ CRM (`GuestProfile`) và lịch sử lưu trú | Hiển thị đúng hồ sơ khách vừa tạo và thông tin lưu trú | **PASS** | 743 | `role-evidence-*.jsonl` |
| `UAT-REC-05` | Nhận phòng (Check-in), chuyển phòng sang `Occupied` | Nhận phòng thành công, phòng `205` chuyển `Occupied` | **PASS** | 459 | `role-evidence-*.jsonl` |
| `UAT-REC-06` | SmartLock `MockVirtual`: ẩn PIN, xoay vòng, thu hồi, chỉ ghi `MaskedPin` | Cấp/ẩn/xoay vòng/thu hồi PIN thành công; `access-logs` chỉ lưu `MaskedPin` | **PASS** | 739 | `role-evidence-*.jsonl` |
| `UAT-REC-07` | Cảnh báo Blacklist đồng bộ ở CRM, danh sách đơn và modal Check-in | `REC-07.json`: `code="RES-RDXZGB"`, `crmWarning=true`, `rowWarning=true`, `checkInWarning=true` | **PASS** | 1.406 | `REC-07.json` (inline trong `pw-uat29-20270102-run2.json`) |
| `UAT-REC-08` | Trả phòng (Check-out) sau tất toán folio, chuyển phòng `Dirty` | Trả phòng thành công, phòng `205` chuyển `Dirty`, tự sinh tác vụ dọn phòng | **PASS** | 721 | `role-evidence-*.jsonl` |
| `UAT-REC-09` | Chặn truy cập chéo chi nhánh (`HTTP 403`) khi Lễ tân Q1 gọi Phú Nhuận | Bị chặn fail-closed `HTTP 403` đúng phân quyền chi nhánh | **PASS** | 96 | `role-evidence-*.jsonl` |

#### B. Nhóm Thu ngân — Cashier / Manager (`11/11 PASS`)

| Mã ca | Kết quả mong đợi | Kết quả thực tế (Lượt 2 — 02/01/2027) | Trạng thái | Thời lượng (ms) | Minh chứng |
|---|---|---|---:|---:|---|
| `UAT-CS-01` | Mở `/payments`, hiện panel `CashierShift` trạng thái `Chưa mở ca`, 0 lỗi 403 | Tải trang thành công, hiện `Chưa mở ca`, 0 lỗi `/api/*` 403 | **PASS** | 2.558 | `role-evidence-*.jsonl` |
| `UAT-CS-02` | Mở ca thu ngân (`OpeningFloat = 1.500.000 ₫`) | Mở ca thành công, hiện badge `Đang mở ca (SH-*)` | **PASS** | 248 | `role-evidence-*.jsonl` |
| `UAT-CS-03` | Thu tiền mặt, `ExpectedCashVnd` tăng đúng và giữ nguyên sau reload | Thu đủ dư nợ bằng tiền mặt, `ExpectedCashVnd` khớp sau F5 | **PASS** | 896 | `role-evidence-*.jsonl` |
| `UAT-CS-04` | Thu chuyển khoản không làm tăng tiền mặt dự kiến trong két | Ghi nhận chuyển khoản thành công, `ExpectedCashVnd` không đổi | **PASS** | 1.064 | `role-evidence-*.jsonl` |
| `UAT-CS-05` | Luồng hoàn tiền D23: hủy → duyệt → xác nhận chi trả | Phê duyệt và chi trả hoàn tiền D23 thành công, cập nhật đúng sổ két | **PASS** | 2.107 | `role-evidence-*.jsonl` |
| `UAT-CS-06` | Chặn mở trùng ca thu ngân đang mở (`HTTP 409`) | Chặn mở ca thứ 2 với `HTTP 409 ERR_CASHIER_SHIFT_ALREADY_OPEN` | **PASS** | 29 | `role-evidence-*.jsonl` |
| `UAT-CS-07` | Đối chiếu `ExpectedCashVnd` trên hộp thoại đóng ca | Tiền mặt dự kiến khớp chính xác sổ giao dịch trong ca | **PASS** | 110 | `role-evidence-*.jsonl` |
| `UAT-CS-08` | Nhập `ActualCountedCashVnd` và tính chênh lệch `VarianceVnd` | Ô kiểm đếm hoạt động đúng, cập nhật chênh lệch tức thì | **PASS** | 32 | `role-evidence-*.jsonl` |
| `UAT-CS-09` | Xác nhận đóng ca (`Status = Closed`, `VarianceVnd = 0 ₫`) | Đóng ca thành công, mở khóa lại nút mở ca mới | **PASS** | 32 | `role-evidence-*.jsonl` |
| `UAT-CS-10` | Lịch sử ca thu ngân đầy đủ 7 cột sau reload | Hiển thị đúng 7 cột gồm thời điểm mở ca `dd/MM/yyyy HH:mm` | **PASS** | 571 | `role-evidence-*.jsonl` |
| `UAT-CS-11` | Xem trước hóa đơn A4 đúng mã đơn và tổng tiền sau trả phòng | Modal hóa đơn A4 hiển thị đầy đủ mã đơn và tổng thanh toán | **PASS** | 635 | `role-evidence-*.jsonl` |

#### C. Nhóm Buồng phòng — Housekeeper trên khung nhìn `375 × 812` (`9/9 PASS`)

| Mã ca | Kết quả mong đợi | Kết quả thực tế (Lượt 2 — 02/01/2027) | Trạng thái | Thời lượng (ms) | Minh chứng |
|---|---|---|---:|---:|---|
| `UAT-HK-01` | Đăng nhập `Housekeeper` ở `375×812`, không `/forbidden`, 0 lỗi `/api/*` 403 | Vào thẳng `/housekeeping` ở `375×812`, 0 lỗi `/api/*` 403 | **PASS** | 1.808 | `role-evidence-*.jsonl` |
| `UAT-HK-02` | Tắt polling 10s, nhận SignalR realtime ngay khi Lễ tân trả phòng không cần reload | Hàng đợi `Pending` và chuông thông báo cập nhật tức thì qua SignalR | **PASS** | 1.033 | `role-evidence-*.jsonl` |
| `UAT-HK-03` | Tự nhận việc (`POST /claim`), nút chạm ≥ `44×44px`, 0px tràn ngang | Claim thành công trên `375×812`, nút chạm đạt kích thước và không cắt | **PASS** | 221 | `role-evidence-*.jsonl` |
| `UAT-HK-04` | Bắt đầu dọn (`Dirty → Cleaning`, `POST /start`) | Chuyển trạng thái `Cleaning` thành công | **PASS** | 186 | `role-evidence-*.jsonl` |
| `UAT-HK-05` | Hoàn tất dọn (`Cleaning → Clean`, `POST /complete`) | Chuyển trạng thái `Clean` thành công | **PASS** | 244 | `role-evidence-*.jsonl` |
| `UAT-HK-06` | Lễ tân thấy phòng `205` đồng bộ trạng thái `Clean` trên `/rooms` | Trạng thái phòng `205` đồng bộ `Clean` sẵn sàng đón khách | **PASS** | 412 | `role-evidence-*.jsonl` |
| `UAT-HK-07` | **Cùng một lượt đạt cả 7A & 7B:** (7A) Chặn nhận phòng bẩn `ERR_ROOM_NOT_CLEAN`; (7B) Đệm 30 phút chặn biên 29 phút và chấp nhận đúng 30 phút | **[7A:PASS]** Phòng `205` (`RES-NDLEN7`) đang `Dirty` bị chặn Check-in với `409 ERR_ROOM_NOT_CLEAN`. **[7B:PASS]** Sau khi dọn `Clean`, `bufferMinutes=30` (`anchorEndUtc=2027-01-03T05:00:00Z`), `availableAt29=false` (chặn biên 29 phút), `availableAt30=true` (chấp nhận đúng 30 phút), hủy đơn thử không mất phí (`cancelledWithoutCharge=true`). *(Đối chiếu thêm biên tạo đơn trực tiếp `409`/`201` tại Mục 5)* | **PASS** | 2.929 | `HK-07.json` (inline trong `pw-uat29-20270102-run2.json`) & `w12-hk07-buffer-29-30-verification.json` |
| `UAT-HK-08` | Danh sách hoàn tất và bố cục Mobile `375×812` không tràn ngang | `scrollWidth <= 375`, 0 nút bị cắt | **PASS** | 223 | `role-evidence-*.jsonl` |
| `UAT-HK-09` | Phân quyền tối thiểu `Housekeeper` không truy cập được nghiệp vụ tài chính | Bị chặn truy cập chức năng thu ngân/tài chính đúng quyền | **PASS** | 54 | `role-evidence-*.jsonl` |

---

## 7. Kết quả phiên UAT, KPI-02 & SUS người thật đầu tiên (`P-OPS-01`, ngày 02/01/2027) và Đánh giá khả dụng định tính

> **Nguồn số liệu chính:** 3 file CSV tại `D:\hotel-saas-v2-week12-artifacts\collection-kit\` (`w12-uat-29-cases-template.csv`, `w12-kpi02-stopwatch-template.csv`, `w12-sus-responses-template.csv`), đã kiểm tra PII và đối chiếu khớp 100% với `w12-computed-summary-preview.md` bằng `calculate-week12-metrics.mjs`. Mọi dữ liệu cá nhân đều ẩn danh dưới mã **`P-OPS-01`**.

### 7.1. UAT người thật — Phiên đầu tiên (`P-OPS-01`, `Attempt = 1` trên mẫu số cố định `29`)

- **Tổng hợp:** **`23/29` ca đạt (`PASS`)**, **`0` thất bại (`FAIL`)**, **`1` bị chặn (`BLOCKED`)**, **`5` chưa chạy (`NOT RUN`)** (`24/29` ca đã thực hiện; tổng trợ giúp `AssistCount = 3`: `SystemDefect = 0`, `UsabilityFriction = 3`, `MissingPrerequisite = 1`).

| Vai trò | Tổng | Đạt (`PASS`) | Thất bại (`FAIL`) | Bị chặn (`BLOCKED`) | Chưa chạy (`NOT RUN`) | Số lần trợ giúp |
|---|---:|---:|---:|---:|---:|---:|
| **Lễ tân (`Receptionist`)** | 9 | **7** | 0 | **1** | **1** | 3 |
| **Thu ngân (`Cashier`)** | 11 | **10** | 0 | 0 | **1** | 0 |
| **Buồng phòng (`Housekeeper`, `375 × 812`)** | 9 | **6** | 0 | 0 | **3** | 0 |
| **Tổng cộng** | **29** | **23** | **0** | **1** | **5** | **3** |

**Danh sách 6 ca còn mở theo CSV (1 bị chặn + 5 chưa chạy):**

| Mã ca | Vai trò | Trạng thái (`P-OPS-01`) | Phân loại | Ghi chú thực tế từ CSV |
|---|---|---|---|---|
| `UAT-REC-06` | Receptionist | **BLOCKED** | `MissingPrerequisite` (`Assist = 1`) | Phòng `205` hiển thị *Chưa gán thiết bị* và Lễ tân không có quyền `ROOMS`; cần Manager gán thiết bị khóa mô phỏng trước phiên |
| `UAT-REC-09` | Receptionist | **NOT RUN** | `UsabilityFriction` (`Assist = 1`) | Gõ `/platform-users` ở tab mới không dùng chung phiên nên chuyển về trang Đăng nhập; chưa thử lại trên cùng tab đang đăng nhập |
| `UAT-CS-04` | Cashier | **NOT RUN** | `None` | Chưa chạy trong phiên (chưa dùng đơn dư nợ thứ 2 cho giao dịch chuyển khoản) |
| `UAT-HK-02` | Housekeeper | **NOT RUN** | `None` | Chưa chạy đồng thời 2 cửa sổ SignalR trong phiên người thật |
| `UAT-HK-06` | Housekeeper | **NOT RUN** | `None` | Chưa đối chiếu lại trạng thái phòng `205` trên `/rooms` phía Lễ tân trong phiên |
| `UAT-HK-07` | Housekeeper | **NOT RUN** | `None` | **Chưa chạy thủ công 2 bước 7A/7B trong phiên người thật** *(riêng kiểm thử tự động đã đạt cả 7A và 7B tại Mục 5 & Mục 6.2)* |

*(Lưu ý UX thực tế ghi nhận thêm từ các ca đã đạt ở lượt đầu: `UAT-REC-04` `PASS` với `Assist = 1` do mở tab mới mất phiên và CRM gộp hồ sơ theo email; `UAT-HK-08` `PASS` ở `375×812` không tràn ngang nhưng nhãn select `Phân công` hơi sát mép ở thẻ phòng `102`.)*

### 7.1b. Phần chạy lại & bổ sung minh chứng người thật (`Attempt = 2` và `Attempt = 3`, tách riêng — không ghi đè lượt đầu `23/29`)

Toàn bộ `6` ca còn mở ở lượt đầu đều đã được thực hiện bổ sung trên môi trường test local cô lập trong ngày `02/01/2027` (`9` dòng chạy lại trong `w12-uat-29-cases-template.csv`, giữ nguyên các dòng `Attempt = 1` và `Attempt = 2`):

| Mã ca | Lượt (`Attempt`) | Thời điểm | Trạng thái | Trợ giúp | Kết quả thực tế & Minh chứng đã kiểm tra (không chứa PII / PIN rõ / token) |
|---|---:|---|---|---:|---|
| `UAT-REC-09` | `2` | `02/01 16:27` | **PASS** | 0 | Truy cập `/platform-users` trên phiên Lễ tân đang đăng nhập bị chặn chuyển sang `/forbidden` (*Không có quyền truy cập*) |
| `UAT-REC-09` | `3` | `02/01 18:07` | **PASS** | 0 | **Bổ sung đủ 2 kết quả trên cùng phiên Lễ tân (`CN-Q1`):** (1) `/platform-users` → `/forbidden`; (2) Gọi dữ liệu chi nhánh Phú Nhuận ngoài quyền bị chặn **`HTTP 403 ERR_PROPERTY_FORBIDDEN`** (`correlationId: req-8c854caacba943648497c9c6ed80bb75`) và không có quyền đổi chi nhánh. Minh chứng đã che trong Git: [uat-rec09-a3-crossbranch-403-redacted.png](../evidence/week12/uat-rec09-a3-crossbranch-403-redacted.png) *(ảnh `/forbidden` và bản gốc lưu ngoài Git tại `D:\hotel-saas-v2-week12-artifacts\collection-kit\evidence\`)* |
| `UAT-CS-04` | `2` | `02/01 16:30` | **PASS** | 0 | Ca `SH-20270102-06` mở `1.000.000 ₫` → thu chuyển khoản `950.000 ₫` (`RES-AH23BW`, `BankTransfer`) → `CHUYỂN KHOẢN / QR = 950.000 ₫`, **`KÉT TIỀN DỰ KIẾN` giữ nguyên `1.000.000 ₫`** |
| `UAT-HK-02` | `2` | `02/01 16:38` | **PASS** | 0 | Hai cửa sổ riêng (Lễ tân trả phòng `RES-GBY3TP` — Phòng `202`; Buồng phòng `375 × 812` ở trạng thái **`● Trực tiếp` SignalR**) → tự xuất hiện thông báo *"Phòng 202 đã hoàn tất trả phòng, cần dọn dẹp"* và thẻ Phòng `202` `Chờ nhận` **không cần F5** |
| `UAT-HK-06` | `2` | `02/01 16:41` | **PASS** | 0 | Sau khi Buồng phòng hoàn tất dọn Phòng `202` → `/rooms` phía Lễ tân đồng bộ ngay **đúng Phòng `202`** sang **`Sẵn sàng (Clean)`** kèm thông báo trực tiếp |
| `UAT-HK-07` | `2` | `02/01 16:50` | **PASS** | 1 | `[7A:PASS]` Chặn nhận Phòng `101` (`Dirty`, `RES-8SWPK3`); `[7B:PASS]` Phòng `204` sạch (đơn gốc `RES-E5Q2NX` `10:00–12:00` ngày `03/01/2027`), tổng trống Tầng 2 nhảy từ `2/4` (`12:29`) lên `4/4` (`12:30`) *(chưa chụp cận chính thẻ Phòng 204 nên chạy tiếp `Attempt = 3`)* |
| `UAT-HK-07` | `3` | `02/01 18:12` | **PASS** | 0 | **Đủ 7A & 7B trong cùng lượt với ảnh xác nhận chính số phòng:** `[7A:PASS]` Chặn nhận Phòng `202` (`RES-BTCZU4`, `Dirty`); `[7B:PASS]` Phòng **`204`** (`204\|1\|true`, `Clean`, `IsActive=true`, `BufferMinutes=30`, đơn gốc `RES-3JMG4U` `10:00–12:00` ngày `03/01/2027`) — ở **`12:29–14:29` (`29 phút`)** chính thẻ **`Phòng 204`** hiện **`Bận`** (bị khóa); ở **`12:30–14:30` (đúng `30 phút`)** chính thẻ **`Phòng 204`** hiện **`Sẵn sàng ✓`** và chọn được. Minh chứng đã che trong Git: [uat-hk07-a3-7a-dirty-room202-redacted.jpg](../evidence/week12/uat-hk07-a3-7a-dirty-room202-redacted.jpg), [uat-hk07-a3-7b-29m-room204-busy-redacted.png](../evidence/week12/uat-hk07-a3-7b-29m-room204-busy-redacted.png), [uat-hk07-a3-7b-30m-room204-clean-redacted.png](../evidence/week12/uat-hk07-a3-7b-30m-room204-clean-redacted.png) *(ảnh header mốc giờ và bản gốc lưu ngoài Git tại `D:\hotel-saas-v2-week12-artifacts\collection-kit\evidence\`)* |
| `UAT-REC-06` | `2` | `02/01 16:56` | **PASS** | 0 | Phòng `205` gắn sẵn khóa `MockVirtual` (`LOCK-Q1-205-UAT`), Lễ tân trên đơn `RES-RF96E9` (`CheckedIn`) thấy PIN ẩn mặc định (`••••••`), xoay vòng & thu hồi PIN thành công không đổi quyền Lễ tân |
| `UAT-REC-06` | `3` | `02/01 18:16` | **PASS** | 0 | **Tách rõ vai trò thao tác:** Lễ tân cấp mới PIN trên `RES-RF96E9` (`LOCK-Q1-205-UAT`, PIN ẩn 6 dấu chấm `••••••`); đối chiếu **Nhật ký truy cập (`AccessLog`)** Phòng `205` qua tài khoản Manager (có quyền `ROOMS`) xác nhận đủ 5 sự kiện (`Issued`, `Regenerated`, `Revoked`) và cột mã PIN **chỉ hiển thị chuỗi đã che (`****83`, `****86`, `****34`, `****48`)** *(Lễ tân bị chặn mở trang quản trị thiết bị/`AccessLog` do không có quyền `ROOMS`)*. Minh chứng lưu ngoài Git tại `D:\hotel-saas-v2-week12-artifacts\collection-kit\evidence\` (`uat-rec06-a3-reception-pin-masked.jpg`, `uat-rec06-a3-manager-accesslog-masked.png`) |

#### Ảnh minh chứng UAT người thật đã che (`Attempt = 3`, lưu trong Git tại `docs/reports/evidence/week12/`)

![UAT-REC-09 (Attempt 3) — Chặn truy cập chéo chi nhánh HTTP 403 ERR_PROPERTY_FORBIDDEN (đã che vùng Authorization)](../evidence/week12/uat-rec09-a3-crossbranch-403-redacted.png)

![UAT-HK-07 (Attempt 3 · Bước 7A) — Chặn nhận Phòng 202 đang Dirty (đã che SĐT)](../evidence/week12/uat-hk07-a3-7a-dirty-room202-redacted.jpg)

![UAT-HK-07 (Attempt 3 · Bước 7B · 29 phút) — Chính Phòng 204 bị khóa Bận (đã che Email/SĐT)](../evidence/week12/uat-hk07-a3-7b-29m-room204-busy-redacted.png)

![UAT-HK-07 (Attempt 3 · Bước 7B · 30 phút) — Chính Phòng 204 mở khóa Sẵn sàng (đã che Email/SĐT)](../evidence/week12/uat-hk07-a3-7b-30m-room204-clean-redacted.png)

### 7.2. Đo thời gian thao tác KPI-02 người thật (`P-OPS-01` — Đạt đủ `5/5` mỗi nghiệp vụ)

| Nghiệp vụ | Số mẫu hiện có / Mục tiêu | Hoàn thành | Min (s) | Max (s) | Mean (s) | Median (s) | Đạt ngưỡng Tuần 12 | Đối chiếu M02 (`≤ 120s`) | Trợ giúp |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Nhận phòng (`KPI-02-CheckIn ≤ 90s`)** | **`5 / 5` lượt** | 5 | `23,00` | `34,00` | **`26,40`** | **`26,00`** | **5/5 (`100%`)** | 5/5 (`100%`) | 0 |
| **Trả phòng + Hóa đơn A4 (`KPI-02-CheckOut ≤ 120s`)** | **`5 / 5` lượt** | 5 (`A4=Yes`) | `23,00` | `33,00` | **`27,40`** | **`26,00`** | **5/5 (`100%`)** | — (cùng ngưỡng 120s) | 0 |

- **Chi tiết 5 lượt Nhận phòng (`w12-kpi02-stopwatch-template.csv`):** `CI-01` (`RES-AXGJJ9`, `34s`), `CI-02` (`RES-YNCV3C`, `26s`), `CI-03` (`RES-P2ZRDA`, `26s`), `CI-04` (`RES-MKZRM9`, `23s`), `CI-05` (`RES-4FEVEL`, `23s`).
- **Chi tiết 5 lượt Trả phòng kèm Hóa đơn A4 (`InvoiceReadyConfirmed = Yes` đủ 5/5):** `CO-01` (`RES-YNCV3C`, `33s`), `CO-02` (`RES-QJACVX`, `23s`), `CO-03` (`RES-EYDQR6`, `31s`), `CO-04` (`RES-3VL4D2`, `24s`), `CO-05` (`RES-S82K4A`, `26s`).

### 7.3. Khảo sát SUS vận hành (`OPS`) — Phiên đầu tiên (`P-OPS-01`, Brooke 1996)

- **Số phiếu OPS hợp lệ:** **`1 / 5` phiếu** từ `1` mã người tham gia ẩn danh duy nhất (`P-OPS-01`) — **còn thiếu `4` phiếu** so với mục tiêu tối thiểu `≥ 5` người vận hành (`0` phiếu `B2C`, `0` phiếu bị loại).
- **Điểm SUS của `P-OPS-01`:** **`55,00 / 100`** (`Q1=3, Q2=3, Q3=4, Q4=4, Q5=4, Q6=3, Q7=5, Q8=3, Q9=4, Q10=5`; 3 câu điểm quy đổi thấp nhất trên thang `0–4`: `Q10 = 0/4`, `Q4 = 1/4`, `Q1 = 2/4`).
- **Lưu ý phương pháp:** Đây là **điểm của 1 người tham gia trong phiên đầu tiên (`n = 1`)**, **không suy rộng làm điểm đại diện cho cả nhóm vận hành** cho đến khi thu đủ tối thiểu `5` phiếu hợp lệ từ `5` người tham gia khác nhau.

### 7.4. Đánh giá khả dụng định tính theo 10 nội dung SUS *(bổ trợ phân tích giao diện, không thay thế điểm khảo sát người thật)*

> **Phân loại:** `QUALITATIVE USABILITY REVIEW` — tổng hợp từ rà soát thực tế các màn hình vận hành (`/reservations`, `/guests`, `/rooms`, `/payments`, `/housekeeping` ở `375×812`), phục vụ cải thiện trải nghiệm trước khi thu phiếu SUS người thật.

| Câu SUS | Nội dung đánh giá | Điểm dễ dùng quan sát được | Điểm còn gây vướng (kèm màn hình & bước tái hiện) | Đề xuất cải thiện |
|---|---|---|---|---|
| **Q1** | Mức độ muốn sử dụng thường xuyên trong công việc | Luồng cốt lõi Lễ tân → Thu ngân → Buồng phòng nối mạch trên cùng một nền tảng, tự cập nhật SignalR không cần F5 | Ở màn hình `/rooms`, thao tác mở SmartLock đang ẩn trong nút mở rộng thẻ phòng (`Xem thao tác phòng` → `SmartLock`) | Thêm biểu tượng khóa nhanh (icon shortcut) ngay trên thẻ phòng đang `Occupied` để Lễ tân thao tác 1 chạm |
| **Q2** | Mức độ phức tạp không cần thiết | Màn hình `/housekeeping` tối giản tốt thành các thẻ hành động tuần tự `Claim → Start → Complete` | Màn hình `/payments` dồn nhiều khối (tra cứu folio, mở/đóng ca thu ngân, lịch sử ca 7 cột, danh sách hoàn tiền D23) trên cùng 1 trang dài | Tách tab phụ rõ ràng giữa **Thu ngân & Folio**, **Ca thu ngân** và **Hoàn tiền D23** để giảm tải thị giác |
| **Q3** | Mức độ dễ sử dụng tổng thể | Tìm mã đơn qua `#reservationSearchInput` và lọc trạng thái phản hồi nhanh, nhãn tiếng Việt rõ nghĩa | Khi đổi mã đặt phòng trên `/payments` (lỗi cũ `NV03` đã sửa), người mới vẫn phải bấm nút tìm kiếm sau khi gõ mã thay vì hỗ trợ Enter/gợi ý tức thì | Hỗ trợ nhấn `Enter` và gợi ý tự hoàn thành (autocomplete) 5 mã đơn đang lưu trú gần nhất |
| **Q4** | Nhu cầu cần hỗ trợ kỹ thuật để sử dụng | Các thao tác cơ bản (Check-in, thu tiền mặt, dọn phòng) tự giải thích được qua nhãn nút | Bước đối chiếu `ExpectedCashVnd` và giải thích chênh lệch `VarianceVnd` khi đóng ca chưa có tooltip công thức ngay cạnh số tiền | Thêm tooltip ngắn `= Quỹ đầu ca + Thu tiền mặt − Hoàn tiền mặt (không gồm chuyển khoản)` ngay cạnh `ExpectedCashVnd` |
| **Q5** | Mức độ tích hợp giữa các chức năng | Tích hợp chặt chẽ: Check-out tự phát hành hóa đơn A4, đổi phòng sang `Dirty`, bắn SignalR sang `/housekeeping`; gắn `Blacklist` ở `/guests` hiện ngay tại `/reservations` & modal Check-in | Khi phòng bị chặn Check-in do `BR-HK01` (`Dirty`), hộp thoại báo lỗi chưa có liên kết nhanh xem trạng thái nhiệm vụ dọn phòng tương ứng | Hiển thị dòng trạng thái nhiệm vụ buồng phòng hiện tại (`Pending`/`Cleaning`, nhân viên đang dọn) ngay trong thông báo chặn |
| **Q6** | Mức độ nhất quán giao diện & thuật ngữ | Dùng chung hệ thiết kế (`<app-page-header>`, `<app-status-badge>`, màu trạng thái thống nhất, 0px tràn ngang trên `320–390px`) | Một số chỗ vẫn còn trộn nhãn ngắn tiếng Anh/Việt trong các badge kỹ thuật hoặc thông báo lỗi từ API (ví dụ tên trạng thái `Dirty` trong câu báo lỗi `ERR_ROOM_NOT_CLEAN`) | Chuẩn hóa 100% thông báo lỗi hướng người dùng sang tiếng Việt nhất quán (vd. `Chưa dọn (Dirty)`) |
| **Q7** | Tốc độ học cách sử dụng của nhân viên mới | Nhân viên buồng phòng có thể làm quen rất nhanh trên Mobile `375×812` nhờ chỉ có 1 nút hành động chính mỗi bước | Lễ tân mới dễ nhầm giữa đặt phòng theo giờ và qua đêm khi chọn khung giờ Check-in/Check-out nếu không để ý khoảng đệm 30 phút | Hiển thị gợi ý giờ trống sớm nhất kế tiếp (`Sẵn sàng từ HH:mm sau đệm 30 phút`) khi chọn phòng đang có lịch liền kề |
| **Q8** | Mức độ cồng kềnh / rườm rà khi thao tác | Check-in và Check-out thực hiện trọn vẹn trong 1–2 hộp thoại không phải chuyển nhiều trang | Khi hoàn tất Check-out để mở hóa đơn A4 (`KPI-02-CheckOut`), người dùng phải thực hiện thêm bước bấm mở modal hóa đơn từ danh sách hoặc sang `/payments` | Thêm tùy chọn tick sẵn *"Tự mở hóa đơn A4 sau khi trả phòng"* trong hộp thoại Check-out để rút ngắn thời gian thao tác |
| **Q9** | Mức độ tự tin khi sử dụng | Các thao tác nhạy cảm (đóng ca, duyệt/chi hoàn D23, thu hồi PIN SmartLock, chặn truy cập chéo chi nhánh) đều có bước xác nhận rõ ràng và thông báo kết quả tức thì | Khi mở ca hoặc đóng ca thu ngân, thông báo thành công dạng toast biến mất nhanh nếu người dùng đang nhìn bảng lịch sử phía dưới | Giữ banner tóm tắt trạng thái ca vừa đóng (mã ca, chênh lệch, thời điểm) ngay phía trên bảng lịch sử trong phiên hiện tại |
| **Q10** | Khối lượng kiến thức cần học trước khi làm việc | Giao diện phân quyền tối thiểu theo vai trò (`Housekeeper` không thấy tài chính, `Receptionist` không thấy quản trị nền tảng) giúp giảm nhiễu đáng kể | Người quản lý/thu ngân cần hiểu rõ quy trình hoàn tiền 2 cấp D23 (`Phê duyệt → Xác nhận chi trả`) và lý do chuyển khoản không cộng vào két tiền mặt | Bổ sung dòng hướng dẫn ngắn 1 câu (inline helper text) ở đầu mục Hoàn tiền D23 và hộp thoại Đóng ca |

---

## 8. Tổng hợp các mục còn chờ người dùng thật (cập nhật 02/01/2027)

| Hạng mục | Hiện tại (đối chiếu 3 file `w12-*.csv`) | Phần việc còn lại để hoàn tất |
|---|---|---|
| **Human UAT (29 ca vận hành)** | Lượt đầu (`Attempt=1`): **`23/29` đạt**, `0` thất bại, `1` bị chặn, `5` chưa chạy. Chạy lại & bổ sung (`Attempt=2` & `3`, `9` lượt tách riêng): **`6/6` ca còn mở đã đạt `PASS`** (đủ bằng chứng `REC-09` 403 chéo chi nhánh, `HK-07` chính phòng `204` ở `29m`/`30m`, `REC-06` `AccessLog` che PIN) | **Đã đủ minh chứng 29 ca trên `P-OPS-01`** *(có thể mời thêm người mới `P-OPS-02..05` trải nghiệm trước khi điền SUS)* |
| **Human KPI-02** | Check-in (`≤ 90s`): **`5/5` lượt đạt** (trung bình **`26,40s`**) · Check-out + Hóa đơn A4 (`≤ 120s`): **`5/5` lượt đạt** (trung bình **`27,40s`**, `A4=Yes` 5/5) | **Đã đạt đủ mẫu (`5/5` mỗi nghiệp vụ) & đạt `100%` ngưỡng Tuần 12** |
| **Human SUS nhóm vận hành (`OPS`)** | **`1/5` phiếu OPS hợp lệ** (`P-OPS-01`: **`55,00 / 100`** — điểm của 1 người, không suy rộng cho cả nhóm) | **Còn thiếu `4` phiếu OPS hợp lệ** từ **4 người tham gia thật khác nhau (`P-OPS-02` → `P-OPS-05`)** sau khi trực tiếp trải nghiệm hệ thống, sau đó chạy lại `calculate-week12-metrics.mjs` |
