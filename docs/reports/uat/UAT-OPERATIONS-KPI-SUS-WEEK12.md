# BIÊN BẢN KIỂM THỬ NGHIỆP VỤ VẬN HÀNH (29 CA UAT), REC-07, NV03, MOBILE & TRẠNG THÁI HUMAN UAT / KPI / SUS — TUẦN 12

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (LuxeStay Cloud)
**Sinh viên phụ trách:** Trần Trọng Tân — MSSV `24TX810025`
**Ngày kiểm chứng:** 30/12/2026
**Nhánh làm việc:** `feature/tan-week12-backend-coverage-uat-final` (từ `origin/develop @ 3c4e32a`)
**Môi trường kiểm thử kỹ thuật Local:** `http://localhost:4200` + Backend `:5283` + PostgreSQL 17 local (`hotel_saas_week12_e2e`, database tách biệt hoàn toàn với Staging).
**Môi trường Staging chỉ đọc:** `https://luxustay.duckdns.org` (`E2E_ALLOW_MUTATIONS=false`, chỉ chạy nhóm `@public`).

---

## 1. Nguyên tắc phân tách kết quả (Bắt buộc theo yêu cầu GVHD)

| Hạng mục | Phân loại | Trạng thái ngày 30/12/2026 | Ghi chú liêm chính học thuật |
|---|---|---|---|
| **29 ca UAT vận hành (Lễ tân / Thu ngân / Buồng phòng)** | `AUTOMATED TECHNICAL VERIFICATION` | **29/29 bước UAT PASS** (`22,3s`, nằm trong lượt chạy gộp 43/43 qua `role-handoff.spec.ts` mở rộng, phòng riêng `205`) | Chứng minh tính đúng đắn kỹ thuật của giao diện, API, SignalR và phân quyền trên Local. **Không thay thế nghiệm thu người thật.** |
| **Xác minh REC-07, NV03, Mobile 320/375/390 + zoom 20px** | `AUTOMATED TECHNICAL VERIFICATION` | **PASS 100%** (0px overflow, 0 API 403) | Có ảnh chụp thực tế không chứa PII/secret. |
| **Playwright Local gộp toàn bộ 9 file spec (`43` ca Playwright, `--retries=0`)** | `AUTOMATED REGRESSION` | **43/43 PASS, 0 FAIL, 0 SKIP (`flaky=0`, `146,31s` / `2,4 phút`)** | `role-handoff.spec.ts` là **1 ca Playwright gồm 29 bước UAT kỹ thuật**. Đã tách phòng `205` (`Standard Twin (Q1)`) giải quyết dứt điểm lỗi dùng chung phòng `201` ở lượt trước (`42` PASS / `1` FAIL). |
| **Playwright Staging `@public` (chỉ đọc)** | `STAGING READ-ONLY SMOKE` | **12/12 PASS** (`43,4s`) | Không ghi/sửa dữ liệu trên Staging. |
| **Human UAT (người dùng thật thao tác trực tiếp)** | `HUMAN UAT` | **`WAITING FOR HUMAN PARTICIPANTS` (`0/29` lượt người thật)** | Chưa có người tham gia thật tại thời điểm lập biên bản; không tạo dữ liệu giả. |
| **Human KPI-02 (Check-in ≤ 90s / Check-out ≤ 120s)** | `HUMAN KPI` | **`WAITING FOR HUMAN PARTICIPANTS` (`0` lượt người thật)** | Bộ công cụ đo giờ và biểu mẫu đã qua self-test 100%. |
| **Human SUS vận hành (≥ 5 phiếu hợp lệ)** | `HUMAN SUS` | **`WAITING FOR HUMAN PARTICIPANTS` (`0/5` phiếu người thật)** | Không tự điền hoặc ước lượng điểm SUS. |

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
- **Trạng thái dữ liệu người thật hiện tại (kiểm chứng lại trên 3 mẫu `w12-*.csv` trống):** `WAITING FOR HUMAN PARTICIPANTS` (`0/29` ca UAT người thật, `0` lượt KPI-02 người thật, `0/5` phiếu SUS vận hành `OPS`). Kết quả kiểm chứng fixture và kiểm tra công cụ ở trên là **kiểm thử kỹ thuật**, **không** được tính là kết quả UAT, KPI hay SUS người thật.
