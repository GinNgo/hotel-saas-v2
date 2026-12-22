**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN NGHIỆM THU NGƯỜI DÙNG THẬT (UAT 29 CA), ĐO KPI-01 / KPI-02 / M06 / M07 & TỔNG HỢP KHẢO SÁT SUS — TUẦN 11
## Đề tài 578 — LuxeStay Cloud (Hotel SaaS Platform v2)

| Hạng mục | Thông tin |
|---|---|
| **Sinh viên phụ trách chính** | Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`) |
| **Phối hợp thu thập B2C / Quản lý** | Nguyễn Khôi Nguyên — MSSV `24TX810011` (`khoinguyen1310`) |
| **Môi trường nghiệm thu** | Live Staging — `https://luxustay.duckdns.org` (CD Run `50887442883` tại `ccedbb99`, kiểm tra `/health/ready` HTTP `200` ngày `22/12/2026`) |
| **Doanh nghiệp thử nghiệm cô lập** | `Khach San Sai Gon Central Luxury` (gói `Pro`, `2` chi nhánh `MAIN` & `E2E-W10-B`, đủ `6` vai trò) |
| **Tài liệu đối chiếu kỹ thuật** | [Playwright Staging 19/19 PASS](PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) · [Đối chiếu SQL M03](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) · [Biểu mẫu UAT/KPI Tuần 10](UAT-OPERATIONS-KPI-WEEK10.md) · [Biểu mẫu SUS Tuần 10](SUS-OPERATIONS-WEEK10.md) |
| **Trạng thái hiện tại (`22/12/2026`)** | **`WAITING FOR HUMAN PARTICIPANTS`** *(0 lượt người dùng thật đã ghi nhận; biểu mẫu `uat-helper.html`, CSV và `calculate-week11-metrics.mjs --self-test PASS` đã sẵn sàng ngoài Git)* |

> **Ranh giới học thuật bắt buộc:** Kết quả tự động `19/19` Playwright Staging PASS và đối chiếu SQL `M03` (`100%`) chỉ xác minh tính đúng đắn kỹ thuật của hệ thống. Mọi dòng trong biên bản này **chỉ** được điền bằng số liệu thực tế từ người tham gia thật sau khi thao tác trên Staging; toàn bộ danh tính người tham gia được mã hóa ẩn danh (`P-OPS-01..05`, `P-B2C-01..05`).

---

## 1. Tổng Hợp Kết Quả Đối Chiếu Bộ Chỉ Tiêu Nhóm A (Người Dùng Thật)

| Mã chỉ tiêu | Nội dung | Ngưỡng cam kết | Mẫu yêu cầu | Kết quả thực tế | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **M01 (`KPI-01`)** | Thời gian tìm kiếm & giữ phòng B2C | `<= 180s` (`3 phút`) | `>= 10` lượt (Tân + Nguyên) | `0` lượt | `WAITING FOR HUMAN PARTICIPANTS` |
| **M02 (`KPI-02`)** | Thời gian Check-in & Check-out tại quầy | `<= 120s` / nghiệp vụ | `>= 5` Check-in + `>= 5` Check-out | `0` lượt | `WAITING FOR HUMAN PARTICIPANTS` |
| **M03 (SQL)** | Độ chính xác tồn phòng & đệm 30 phút | `>= 99%` | Truy vấn DB Staging | **`100%` (`0` double-booking, `47/47` `BufferMinutes=30`)** | **ĐẠT** *(xem [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md))* |
| **M04 (UAT)** | Tỷ lệ hoàn thành tác vụ UAT 3 vai trò | `>= 85%` | `29` ca (`9` REC, `11` CS, `9` HK) | `0 / 29` | `WAITING FOR HUMAN PARTICIPANTS` |
| **M05 (SUS)** | Điểm khả dụng chuẩn Brooke (1996) | `>= 68` (mục tiêu `>= 80`) | `>= 10` phiếu (`>= 5` Tân + `>= 5` Nguyên) | `0 / 10` phiếu | `WAITING FOR HUMAN PARTICIPANTS` |
| **M06 (HK)** | Thời gian quy trình buồng phòng mô phỏng | `<= 30 phút` | Đo trong UAT Buồng phòng | `0` lượt | `WAITING FOR HUMAN PARTICIPANTS` |
| **M07 (B2C)** | Tỷ lệ chuyển đổi hoàn tất đặt phòng UAT | `>= 60%` | Đo đồng thời với `KPI-01` | `0` lượt | `WAITING FOR HUMAN PARTICIPANTS` |

---

## 2. Kết Quả UAT Người Dùng Thật — `29` Ca 3 Vai Trò Vận Hành (`M04`)

### 2.1. Tổng hợp theo vai trò

| Nhóm vai trò | Tổng số ca | Đạt (`PASS`) | Chưa đạt (`FAIL`) | Bị chặn (`BLOCKED`) | Chưa chạy | Tỷ lệ hoàn thành |
|---|---:|---:|---:|---:|---:|---:|
| **Lễ tân (`UAT-REC-01..09`)** | `9` | `0` | `0` | `0` | `9` | N/A |
| **Thu ngân (`UAT-CS-01..11`)** | `11` | `0` | `0` | `0` | `11` | N/A |
| **Buồng phòng Mobile `375×812` (`UAT-HK-01..09`)** | `9` | `0` | `0` | `0` | `9` | N/A |
| **Tổng cộng** | **`29`** | **`0`** | **`0`** | **`0`** | **`29`** | **`WAITING FOR HUMAN PARTICIPANTS`** |

### 2.2. Nhật ký chi tiết từng ca UAT người thật
*(Nạp tự động từ `02-uat-29-cases-template.csv` sau khi kết thúc phiên người thật — không điền sẵn dữ liệu giả.)*

| Mã TC | Vai trò | Mã người tham gia | Ngày giờ | Kết quả | Nhận xét thực tế người dùng | Minh chứng |
|---|---|---|---|---|---|---|
| `UAT-REC-01..09` | Lễ tân | *(Chờ dữ liệu thật)* | — | `NOT RUN` | — | — |
| `UAT-CS-01..11` | Thu ngân | *(Chờ dữ liệu thật)* | — | `NOT RUN` | — | — |
| `UAT-HK-01..09` | Buồng phòng (`375×812`) | *(Chờ dữ liệu thật)* | — | `NOT RUN` | — | — |

---

## 3. Bảng Bấm Giờ Thời Gian Thao Tác Người Thật (`M01`, `M02`, `M06`, `M07`)

### 3.1. Bảng thống kê tổng hợp

| Chỉ tiêu | Ngưỡng mục tiêu | Tổng lượt | Hoàn thành | Min (s) | Max (s) | Mean (s) | Median (s) | Đạt ngưỡng | Tỷ lệ đạt |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`KPI-01` (`M01` — B2C Tìm & Giữ phòng)** | `<= 180s` | `0` | `0` | N/A | N/A | N/A | N/A | `0 / 0` | N/A |
| **`KPI-02` (`M02` — Check-in tại quầy)** | `<= 120s` | `0` | `0` | N/A | N/A | N/A | N/A | `0 / 0` | N/A |
| **`KPI-02` (`M02` — Check-out & Hóa đơn)** | `<= 120s` | `0` | `0` | N/A | N/A | N/A | N/A | `0 / 0` | N/A |
| **`M06` (Buồng phòng `Dirty -> Clean`)** | `<= 1800s` | `0` | `0` | N/A | N/A | N/A | N/A | `0 / 0` | N/A |

- **Tỷ lệ chuyển đổi đặt phòng B2C (`M07`, mục tiêu `>= 60%`):** `WAITING FOR HUMAN PARTICIPANTS` (`0` lượt).

### 3.2. Nhật ký từng lượt bấm giờ
*(Nạp từ `03-kpi-stopwatch-template.csv`.)*

| Mã người tham gia | Nhóm | Chỉ tiêu | Bắt đầu | Kết thúc | Số giây | Hoàn thành | Kết quả | Ghi chú trở ngại |
|---|---|---|---|---|---:|---|---|---|
| *(Chưa có lượt đo thật)* | — | — | — | — | — | — | `NOT RUN` | — |

---

## 4. Tổng Hợp Khảo Sát Khả Dụng `SUS` Toàn Nhóm (`M05`, `>= 10` Phiếu)

Công thức chuẩn Brooke (1996): câu lẻ `Q1, Q3, Q5, Q7, Q9` tính `Score - 1`; câu chẵn `Q2, Q4, Q6, Q8, Q10` tính `5 - Score`; điểm phiếu $\text{SUS} = (\sum \text{Adjusted}_i) \times 2.5$.

| Mã ẩn danh | Nhóm thu thập | Vai trò trải nghiệm | Ngày | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Tổng ĐC | Điểm SUS (`/100`) |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `P-OPS-01..05` | Tân (Vận hành) | Lễ tân / Thu ngân / Buồng phòng | *(Chờ)* | — | — | — | — | — | — | — | — | — | — | — | — |
| `P-B2C-01..05` | Nguyên (B2C/QL) | Khách B2C / Quản lý | *(Chờ)* | — | — | — | — | — | — | — | — | — | — | — | — |

- **Số phiếu hợp lệ đã tổng hợp:** **`0 / 10`** (`0` của Tân, `0` của Nguyên).
- **Điểm SUS trung bình / Độ lệch chuẩn / Min–Max:** `WAITING FOR HUMAN PARTICIPANTS`.
- **Phân tích các câu hỏi có điểm điều chỉnh thấp nhất & đề xuất UX:** Sẽ bổ sung tự động sau khi có đủ phiếu thật.

---

## 5. Minh Chứng Phiên Trải Nghiệm Người Thật (`docs/reports/evidence/week11/uat-*.png`)
*(Chờ bổ sung ảnh chụp màn hình từ phiên trải nghiệm thực tế sau khi rà soát ẩn danh PII.)*

---

## 6. Kết Quả Automated Technical Dry-Run `29 / 29` Ca UAT Trên Máy Cục Bộ (`22/12/2026`)

> **Phân loại bắt buộc:** **`AUTOMATED UAT DRY-RUN — TECHNICAL VERIFICATION`**.
> Kết quả dưới đây được thực thi tự động bằng Playwright Chromium điều khiển trực tiếp giao diện Web Local (`http://localhost:3000` + Backend `:5283` + DB tạm cô lập `hotel_saas_week11_e2e`, `origin/develop @ 4ac78fa`) nhằm xác nhận toàn bộ `29` ca nghiệp vụ vận hành sẵn sàng trước khi mời người tham gia thật. **Tuyệt đối không** tính kết quả hoặc thời lượng tự động này vào bảng UAT, KPI hay SUS người dùng thật ở các Mục `1–4`.

| Nhóm vai trò | Viewport | Lượt 1 (Dry-run cơ bản) | Lượt 2 — Hardened V2 (Thao tác & Assertion siết chặt) | Thời lượng V2 | Minh chứng tiêu biểu trong Git |
|---|---|---|---|---:|---|
| **Lễ tân (`UAT-REC-01..09`)** | Desktop `1440×900` | `9 / 9` PASS (`16,19s`) | **`9 / 9` TECHNICAL PASS** | `14,75s` | `../evidence/week11/e2e-dryrun-01-receptionist-walkin.png` |
| **Thu ngân (`UAT-CS-01..11`)** | Desktop `1440×900` | `11 / 11` PASS (`10,84s`) | **`11 / 11` TECHNICAL PASS** *(thu tiền mặt `+500k -> 2.000.000 ₫`, thu chuyển khoản `+700k` giữ nguyên két `2.000.000 ₫`, duyệt & chi hoàn tiền D23 `RES-BLEPEV` qua UI, kiểm tra `Variance=0 ₫` & lịch sử đóng ca sau reload, xác minh nội dung hóa đơn A4 `RES-FHLWW2`)* | `14,84s` | `../evidence/week11/e2e-dryrun-02-cashier-shift-open.png`, `e2e-dryrun-03-invoice-a4-modal.png` |
| **Buồng phòng (`UAT-HK-01..09`)** | Mobile `375×812` | `9 / 9` PASS (`11,35s`) | **`9 / 9` TECHNICAL PASS** *(SignalR 2 phiên song song: Lễ tân check-out `RES-Y39Q4A` Phòng `104` -> Housekeeper nhận task live không reload; `BR-HK01` chặn check-in phòng bẩn `HTTP 409`; `0px` tràn ngang)* | `27,22s` | `../evidence/week11/e2e-dryrun-04-housekeeper-mobile-375x812.png` |
| **Tổng cộng** | — | `29 / 29` PASS (`38,38s`) | **`29 / 29` TECHNICAL PASS (`0` FAIL)** | **`56,81s`** | Log JSON V2 & `29` ảnh từng ca ngoài Git: `D:\hotel-saas-v2-week11-artifacts\uat-29-dryrun-v2-20261222.json` |

- **Ghi nhận thực nghiệm từ Dry-run:**
  - `BR-HK01` hoạt động đúng khi phòng ở trạng thái `Dirty` (chặn Check-in với `HTTP 409 Conflict`).
  - `CashierShift` chặn mở ca trùng lặp (`HTTP 409`), tính `ExpectedCashVnd = 1.500.000 ₫`, `VarianceVnd = 0 ₫`, lưu bền vững sau reload.
  - `Housekeeper` trên Mobile `375×812` đạt `scrollWidth = 375px <= clientWidth = 375px` (`0px` tràn ngang), `0` lỗi `403` nền, chặn `GET /api/payments` & `GET /api/invoices` (`HTTP 403`).
- **Chế độ Assisted Human UAT đã sẵn sàng ngoài Git:** Công cụ `D:\hotel-saas-v2-week11-artifacts\start-assisted-human-uat.mjs` & `CHAY-PHIEN-UAT-NGUOI-THAT.bat` mở đồng thời màn hình LuxeStay Cloud đúng vai trò/viewport (người thật tự thao tác, không tự động bấm hộ) và tab `uat-helper.html` (bấm giờ KPI, ghi lỗi/số lần trợ giúp, chấm `SUS` Brooke 1996, xuất CSV).

---

## 7. Kết Quả `AUTOMATED KPI BENCHMARK` (Playwright UI — `22/12/2026`, Local `4ac78fa`)

> **Phân loại bắt buộc:** **`AUTOMATED KPI BENCHMARK`** (đo thời gian thực thi tự động bằng Playwright Chromium trên giao diện Local `http://localhost:3000` + Backend `:5283` + DB tạm `hotel_saas_week11_e2e`). **Tuyệt đối không** dùng số liệu này thay thế cho bảng đo thời gian người dùng thật (`M01`, `M02`) ở Mục 3.

| Chỉ tiêu Benchmark | Lần chạy | Ngưỡng | Tổng lượt | Hoàn thành | Min (s) | Max (s) | Mean (s) | Median (s) | Tỷ lệ đạt ngưỡng |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **`KPI-01` (B2C Tìm & Giữ phòng)** | Lượt 1 *(burst liên tiếp, giữ lịch sử)* | `<= 180s` | `10` | `8` | `1,55s` | `1,69s` | `1,60s` | `1,60s` | `8 / 10` (`80,0%`) — `Run 6` `HTTP 429`, `Run 7` timeout |
| **`KPI-01 V2` (Full UI `/booking` -> Cơ sở -> Phòng -> Giữ phòng, giãn cách `62s` sau Run 5)** | **Lượt 2 (Chính thức)** | `<= 180s` | `10` | **`10`** | **`1,40s`** | **`1,58s`** | **`1,47s`** | **`1,46s`** | **`10 / 10` (`100,0%`)** |
| **`KPI-02A` (Lễ tân Nhận phòng — Check-in UI)** | **Lượt 2 (Chính thức)** | `<= 120s` | `5` | **`5`** | **`1,09s`** | **`1,23s`** | **`1,17s`** | **`1,15s`** | **`5 / 5` (`100,0%`)** |
| **`KPI-02B` (Trả phòng chưa mở hóa đơn)** | Lượt 1 *(giữ lịch sử)* | `<= 120s` | `5` | `5` | `1,14s` | `1,40s` | `1,22s` | `1,18s` | `5 / 5` (`100,0%`) |
| **`KPI-02B V2` (Trả phòng + Quyết toán + Mở & Xác minh hóa đơn A4 đúng mã đơn)** | **Lượt 2 (Chính thức)** | `<= 120s` | `5` | **`5`** | **`1,24s`** | **`1,40s`** | **`1,32s`** | **`1,31s`** | **`5 / 5` (`100,0%`)** |

- **Phân tích nguyên nhân Lượt 1 vs Lượt 2 (`KPI-01` & `KPI-02B`):**
  - Ở Lượt 1 (`KPI-01`), việc bắn liên tục `6` lệnh `POST /api/public/bookings/hold` trong ~`10` giây từ cùng 1 IP kích hoạt bộ giới hạn chống spam (`HTTP 429` tại `Run 6`, kéo theo timeout ở `Run 7`). Ở Lượt 2 (`KPI-01 V2`), kịch bản đi đầy đủ qua giao diện (`/booking` -> bấm thẻ cơ sở -> bấm `Tiếp tục giữ phòng & đặt ngay` -> xác nhận giữ phòng) và giữ nguyên rate limiter thật kèm giãn cách `62s` giữa đợt 1 (`Run 1–5`) và đợt 2 (`Run 6–10`), đạt **`10 / 10` (`100,0%`)** trong `1,40s – 1,58s`.
  - Ở Lượt 2 (`KPI-02B V2`), phép đo bao trọn từ trước khi bấm `Trả phòng`, quyết toán folio, hoàn tất trả phòng cho tới khi mở modal `#invoice-print-modal-sheet` của **chính đơn vừa trả phòng** và xác minh mã đơn + tổng tiền VND hiển thị đúng (`5 / 5`, `Mean = 1,32s`).
- **Minh chứng:** `../evidence/week11/e2e-06-automated-kpi-benchmark.png` và log JSON ngoài Git tại `D:\hotel-saas-v2-week11-artifacts\automated-kpi-benchmark-v2-20261222.json` (giữ nguyên bản Lượt 1 `automated-kpi-benchmark-20261222.json`).

---

## 8. Đánh Giá Khả Dụng Độc Lập (Heuristic UX Review Theo `10` Nội Dung SUS — Không Chấm Điểm SUS Giả)

> **Ranh giới minh bạch:** Đây là đánh giá định tính theo `10` chiều nội dung của thang đo SUS dựa trên quan sát trực tiếp qua `19` ca Playwright, `29` ca Dry-run và `20` lượt KPI Benchmark. **Không** sinh phiếu khảo sát hay điểm SUS giả; chỉ tiêu `M05` người thật vẫn giữ nguyên **`0 / 10` (`WAITING FOR HUMAN PARTICIPANTS`)** ở Mục 4.

| Câu SUS | Chiều đánh giá | Điểm mạnh quan sát được | Điểm bất tiện / Rủi ro UX | Đề xuất cải thiện |
|---:|---|---|---|---|
| **Q1** | Mức độ muốn sử dụng thường xuyên | Luồng Lễ tân (`/reservations`), Thu ngân (`/payments`) và Buồng phòng (`/housekeeping`) gom đủ thao tác cốt lõi trên cùng một màn hình | Chuyển qua lại giữa `/reservations` và `/rooms` để xem trạng thái phòng vật lý còn cần thêm cú nhấp | Thêm liên kết nhanh từ số phòng trên bảng đặt phòng sang thẻ phòng tương ứng |
| **Q2** | Mức độ phức tạp không cần thiết | Biểu mẫu Check-in, Đóng ca thu ngân và Dọn phòng có bố cục rõ theo bước | Form tạo đặt phòng tại quầy có nhiều trường ngày/giờ và yêu cầu bấm `Kiểm tra & Tính giá` trước khi chọn phòng | Tự động gọi tính giá khi người dùng chọn đủ hạng phòng và khung giờ hợp lệ |
| **Q3** | Mức độ dễ sử dụng | Thanh tìm kiếm B2C (`34` tỉnh/thành) và nút thao tác 1 chạm cho Buồng phòng (`Tự nhận việc -> Bắt đầu -> Hoàn tất`) trực quan | Khi gặp `HTTP 429` lúc thao tác lặp nhanh, cần thông báo rõ thời gian chờ thay vì thông báo lỗi chung | Hiển thị đồng hồ đếm ngược ngắn theo header `Retry-After` khi bị giới hạn tốc độ |
| **Q4** | Nhu cầu cần hỗ trợ kỹ thuật | Giao diện tiếng Việt tự nhiên, nhãn trạng thái rõ ràng (`Chờ nhận`, `Đang dọn`, `Sẵn sàng`, `Đang lưu trú`) | Nhân sự mới có thể nhầm giữa chế độ Lễ tân điều phối trực tiếp và chế độ Buồng phòng tự nhận việc | Bổ sung chú thích ngắn ngay cạnh bộ lọc hoặc hướng dẫn nhanh lần đầu đăng nhập |
| **Q5** | Mức độ tích hợp đồng bộ các chức năng | Check-out tự động chuyển phòng `Dirty`, bắn SignalR sang `/housekeeping`, tạo hóa đơn A4 và tách riêng tiền mặt/VietQR trong `CashierShift` | Màn hình `/guests` cần mở modal `Lịch sử` mới xem được đầy đủ chi tiết giấy tờ & ghi chú Blacklist | Giữ huy hiệu `Blacklist` nổi bật ở bảng danh sách và thêm tooltip lý do rút gọn |
| **Q6** | Mức độ thiếu nhất quán | Dùng chung bộ component (`app-page-header`, `app-stat-card`, `app-status-badge`), hỗ trợ Sáng/Tối và `VI/EN` đồng bộ | Ghi nhận `1` lỗi nhãn WCAG `serious` ở `admin-layout.ts:472` trên `/platform-monitoring` (từ biên bản M08) | Đồng bộ `aria-label` với văn bản hiển thị tại `admin-layout.ts:472` |
| **Q7** | Khả năng người dùng mới học nhanh | Quy trình `Dirty -> Cleaning -> Clean` và đối soát `ExpectedCashVnd` / `VarianceVnd` hiển thị trực tiếp công thức | Người dùng B2C lần đầu có thể thấy `5` cơ sở thử nghiệm `K6 * Chain` lẫn trong danh sách tìm kiếm trên Staging | Ẩn `5` tenant `K6 * Chain` trước khi mở phiên trải nghiệm người thật |
| **Q8** | Mức độ cồng kềnh khi thao tác | Trên Mobile `375×812`, `/housekeeping` đạt `0px` tràn ngang, nút bấm đạt kích thước chạm tối thiểu `44×44px` | Trên màn hình hẹp `375px`, thanh header quản trị có mật độ nút khá dày giữa chọn chi nhánh và chuyển ngôn ngữ | Rút gọn nhãn chi nhánh bằng `truncate` ở breakpoint `< 640px` |
| **Q9** | Mức độ tự tin khi thao tác | Có hộp thoại xác nhận cho các thao tác nhạy cảm (đối chiếu CCCD khi Check-in, đóng ca, phê duyệt hoàn tiền D23, che `MaskedPin`) | Sau khi đóng ca thu ngân hoặc xuất hóa đơn, nên có nút tải PDF trực tiếp ngay trên thông báo thành công | Thêm action nhanh mở bản in/PDF ngay sau khi hoàn tất Check-out |
| **Q10** | Khối lượng kiến thức cần học trước | Phù hợp nghiệp vụ khách sạn thực tế, không yêu cầu người vận hành hiểu cấu trúc kỹ thuật phía sau | Nhân sự không chuyên cần nắm khái niệm khoảng đệm dọn phòng 30 phút (`BR-HK01`) khi hệ thống chặn Check-in phòng bẩn | Hiển thị rõ lý do chặn `BR-HK01` kèm nút mở nhanh danh sách dọn phòng |
