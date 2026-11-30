# Báo cáo cá nhân tuần 08 — Nguyễn Khôi Nguyên

**Đề tài:** Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

**MSSV:** `24TX810011`

**Tài khoản GitHub:** [`khoinguyen1310`](https://github.com/khoinguyen1310)

**Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)

**Thời gian báo cáo:** 23/11/2026 – 30/11/2026

**Nhánh:** `feature/nguyen-week8-invoices-reports-k6` (rẽ từ `origin/develop @ 22bc7dd`) $\to$ `develop`

**Phân công áp dụng:** `docs/team/KE-HOACH-CHI-TIET-TUAN-8.md`, mục `3.2` (GAP-05, GAP-06)

**Commits & Pull Requests liên quan:**
- [`1380283`](https://github.com/GinNgo/hotel-saas-v2/commit/1380283) — `feat(load-tests): add public search k6 scenario across 34 provinces` (PR vào `develop`)

---

## 1. Bối cảnh phân công

Trong tuần 07, em chưa hoàn thành phần GAP-06/GAP-07 của kế hoạch tuần 07 (Invoices B2B, tối ưu SQL báo cáo, `public-search.k6.js`, k6 trên Staging). Phần việc tuần 07 em đã commit là PR #29 ([`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069), 22/11). Các hạng mục còn lại được chuyển nguyên sang kế hoạch tuần 08 (GAP-05, GAP-06), kèm thêm phần nghiệm thu VietQR-only và SePay webhook trên Staging.

---

## 2. Công việc đã thực hiện

### N01 — Kịch bản k6 tìm kiếm công khai `public-search.k6.js` (`1380283`, 30/11/2026)

- **File mới:** `scripts/load-tests/public-search.k6.js`.
- **Luồng mô phỏng mỗi lượt:**
  1. `GET /api/locations/provinces` (mở bộ chọn tỉnh/thành).
  2. `GET /api/public/properties` với tỉnh ngẫu nhiên trong 34 tỉnh/thành, ngày nhận phòng trong 30 ngày tới, 1–3 đêm, 1–4 khách, `onlyPublished=true`, `page=1`, `pageSize=12`. Khoảng 1/3 lượt thêm `maxPrice`.
- **Tier:** `smoke` 5 VUs/30 giây, `load` 10 → 50 VUs (2 phút ramp, 3 phút giữ, 1 phút giảm), `stress` 10 → 100 VUs (1 phút ramp, 3 phút giữ, 1 phút giảm), giống cấu hình SignalR.
- **Kiểm tra (checks):** HTTP 200, danh sách tỉnh đủ 34 phần tử, số kết quả không vượt `pageSize`, có header `X-Total-Count`.
- **Ngưỡng:** `http_req_failed < 1%`, `checks > 99%`, `public_provinces_duration_ms` p95 < 200 ms, `public_search_duration_ms` p95 < 800 ms và p99 < 1500 ms.
- **Xử lý rate limit:** `/api/public/*` có policy `public-api` giới hạn 120 request/60 giây trên mỗi IP (`Program.cs`, `RateLimiting:PublicApiPermitLimit`). Do k6 chạy từ một máy (một IP), ở tier `load`/`stress` phần lớn request tìm kiếm sẽ nhận HTTP 429. Kịch bản đếm 429 riêng bằng metric `public_search_rate_limited`, không tính là lỗi, và chỉ đo độ trễ trên các response 200. Muốn đo năng lực tìm kiếm thực tế cần tạm nâng `RateLimiting__PublicApiPermitLimit` trên môi trường đích.
- **Runner:** thêm bước `[3/3]` vào `run-load-tests.sh` và `run-load-tests.ps1`, xuất `docs/reports/load-tests/public-search-summary-<tier>.json`.

---

## 3. Đối chiếu tiêu chí nghiệm thu tuần 08 (mục 3.2)

| Tiêu chí (DoD) | Trạng thái | Ghi chú |
| :--- | :---: | :--- |
| 1. `InvoicesController` đủ 4 endpoint, `[RequirePermission("INVOICES", ...)]`, unit test `Application.Tests/Invoices/` | Đã có trên `develop` | Commit gộp [`97a0bbd`](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd) (29/11/2026) do Ngô Võ Tuấn An thực hiện/commit, đã được ghi nhận tại `GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md` mục 2.3. Không phải commit của em. |
| 2. `InvoiceLedgerComponent` (`OnPush`, Signals, không `any`, mở `/print/invoice/:id`) | Đã có trên `develop` | Cùng commit `97a0bbd`. |
| 3. `GetRevenueSummaryQueryHandler` dùng SQL `GroupBy`/`Sum`; `GET /api/reports/ai-summary` | Đã có trên `develop` | Cùng commit `97a0bbd`. |
| 4a. `scripts/load-tests/public-search.k6.js` | **Em thực hiện** (`1380283`) | Đã viết, chưa chạy thực tế (xem mục 4). |
| 4b. Kết quả `load`/`stress` trên Staging kèm bảng P50/P95/P99 | Chưa thực hiện | Cần thống nhất với nhóm trưởng về khung giờ và giới hạn `public-api` trước khi gây tải lên VPS dùng chung. |
| 4c. Nghiệm thu PDF QR, VietQR-only B2C, SePay HMAC-SHA256/Apikey trên DB Staging | Chưa thực hiện | Chưa có minh chứng nên không ghi nhận là đã nghiệm thu. |

---

## 4. Kiểm tra và phần còn lại

- **Số lượng test theo mốc commit** (theo chuẩn tại [`GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md`](GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md), mục 4):

| Mốc | Commit SHA (nhánh) | Ngày kiểm chứng | Lệnh | Backend | Frontend | Người chạy |
|---|---|---|---|---|---|---|
| Nền nhánh tuần 08 | `develop @ 4fe77be` (nhánh rẽ từ `22bc7dd`, chỉ thêm tài liệu) | `30/11/2026` | `dotnet test backend/HotelSaas.slnx`; `ng test --watch=false` | `994/994` | `849/849` (`71` files) | Ngô Võ Tuấn An (ghi trong tài liệu giải trình) |
| Nhánh tuần 08 của em | `feature/nguyen-week8-invoices-reports-k6 @ 1380283` | `30/11/2026` | `node --check scripts/load-tests/public-search.k6.js`; PowerShell parser trên `run-load-tests.ps1` | Không chạy (không đổi code backend) | Không chạy (không đổi code frontend) | Nguyễn Khôi Nguyên |

- **Đã kiểm tra:**
  - `node --check` trên `public-search.k6.js`: không lỗi cú pháp.
  - PowerShell parser trên `run-load-tests.ps1`: 0 lỗi.
- **Chưa kiểm tra (ghi nhận trung thực):**
  - Chưa chạy `public-search.k6.js` ở bất kỳ tier nào. Máy làm việc hiện chưa cài k6, .NET 10 SDK và Docker daemon chưa chạy, nên chưa dựng được backend local.
  - Chưa chạy `bash -n` cho `run-load-tests.sh` vì máy chưa có bash.
- **Chuyển tiếp:**
  1. Cài k6 (hoặc bật Docker để dùng image `grafana/k6`), chạy `smoke` với backend local và lưu `public-search-summary-smoke.json`.
  2. Thống nhất với nhóm trưởng về khung giờ và giới hạn rate limit, sau đó chạy `load`/`stress` cho SignalR, VNPay và Public Search lên Staging. Bổ sung bảng P50/P95/P99 và tỷ lệ lỗi vào `docs/reports/load-tests/`.
  3. Nghiệm thu PDF QR, VietQR-only và SePay webhook trên Staging, đối soát bảng `Payments`/`Reservations`.

---

## 5. Ghi nhận sử dụng AI (AI Disclosure)

| Lần | Công cụ AI | Nội dung áp dụng | Đánh giá & cách xử lý | Minh chứng |
| :---: | :--- | :--- | :--- | :---: |
| **#01** | Kiro (Claude) | Đối chiếu kế hoạch tuần 07/08 với mã nguồn, viết `public-search.k6.js` và cập nhật runner | AI phát hiện giới hạn `public-api` 120 req/phút/IP sẽ làm sai lệch kết quả load/stress nên tách đếm 429 riêng. Kịch bản do AI sinh **chưa được chạy thực tế**; em sẽ chạy smoke ở local để xác nhận trước khi dùng số liệu trong báo cáo. | `1380283` |
