# BÁO CÁO GIẢI TRÌNH GÓP Ý GVHD TUẦN 06 & CHUẨN HÓA NỘP BÁO CÁO TUẦN 07
## Đề Tài 578: Hotel SaaS Platform v2 (.NET 10 + Angular 22 + PostgreSQL 17)

- **Đơn vị:** Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm - Trường ĐH Sư phạm Kỹ thuật TP.HCM (HCMUTE)
- **Giảng viên hướng dẫn:** `ThS. Huỳnh Xuân Phụng` (`phunghx@hcmute.edu.vn`)
- **Kho lưu trữ GitHub:** `https://github.com/GinNgo/hotel-saas-v2`
- **Môi trường Production/Staging:** `https://luxustay.duckdns.org/`
- **Mốc Git đã kiểm chứng sau khi xử lý góp ý:**
  - `origin/develop`: `4fe77be`
  - `origin/main`: `a1b1d8d` (**PR #44 ĐÃ MERGE**, `CD — Deploy to Production VPS` run [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) kết thúc **SUCCESS**)

---

## 1. Giải Quyết Dứt Điểm 3 Yêu Cầu Của GVHD Trước Khi Nộp Báo Cáo Tuần 07

| STT | Yêu cầu của GVHD (`Báo cáo tuần 6 đã duyệt`) | Trạng thái | Kết quả xử lý & Bằng chứng xác minh |
|:---:|---|:---:|---|
| **1** | **Minh bạch phân công Tuần 5–6 (`02/11–18/11`):** giải trình rõ ai làm gì, phần nào An commit hộ (k6/RBAC/CrossBranch/Bruno), và từ Tuần 7 mỗi bạn tự commit + gắn `Co-authored-by` khi làm chung. | **Đã hoàn tất** | Lập bảng đối soát chi tiết theo từng commit thật từ `git log` (Mục 2 bên dưới) và ban hành quy chuẩn Git trailer bắt buộc cho Tuần 7–9. |
| **2** | **Root `/metrics` và `/swagger` trên Production trả `200` SPA thay vì `403`:** đồng bộ Caddyfile thực tế đang chạy trên VPS. | **Đã khắc phục & Live PASS** | Đã xác định nguyên nhân tại [`deploy/vps-rolling-update.sh`](../../deploy/vps-rolling-update.sh), sửa bằng PR #44 (`4fe77be` -> `main @ a1b1d8d`), CD run `46390407914` thành công; kiểm tra trực tiếp `/metrics`, `/swagger`, `/swagger/index.html` trả **HTTP `403`** (Mục 3 bên dưới). |
| **3** | **Ghi rõ số lượng test theo từng mốc commit:** tránh lệch `640/640` so với `831/831` khi bộ test tăng theo thời gian. | **Đã chuẩn hóa** | Chốt bảng chuẩn đối chiếu số lượng test gắn chặt `Commit SHA + Ngày + Lệnh kiểm chứng` cho mọi báo cáo từ Tuần 7 trở đi (Mục 4 bên dưới). |

---

## 2. Việc 1 — Minh Bạch Phân Công & Quyền Tác Giả Commit Tuần 5–6 (`02/11–18/11`) và Tuần 7+

### 2.1. Thống kê commit thật trên nhánh `origin/develop` cửa sổ `02/11/2026 – 18/11/2026`

Qua kiểm tra `git shortlog -sn --no-merges --since="2026-11-02 00:00:00" --until="2026-11-18 23:59:59" origin/develop`:
- **Ngô Võ Tuấn An (`Tuan An` + `AnNgo` + cấu hình Git local `AI Engineer` trong 3 commit `57586f1`, `ec05c2b`, `55b6c2b` ngày `04–05/11`):** `71` non-merge commits (tích hợp code nhánh, hạ tầng CI/CD, Docker/Caddy/PLG Observability, SePay/VNPay/Auth/RBAC/Audit và tổng hợp báo cáo).
- **Trần Trọng Tân (`Trần Trọng Tân` + `Tan`):** `17` non-merge commits (`14` commit tài liệu/báo cáo + `3` commit code tính năng `1e82fb1`, `65951f6`, `f74bb52` ngày `08–09/11`).
- **Nguyễn Khôi Nguyên (`KhoiNguyen`):** `4` non-merge commits (`4983182`, `4534a99` ngày `02/11`; `96a559a`, `a4a990d` ngày `09/11`).

### 2.2. Giải trình minh bạch từng hạng mục Tuần 5–6: Ai làm gì & Phần nào Tuấn An commit hộ

| Hạng mục / Nghiệp vụ trong Tuần 5–6 | Người thực hiện chính | Commit gốc của tác giả | Commit tích hợp đứng tên Tuấn An (do gộp batch / chỉnh sửa đồng bộ khi deploy) | Giải thích kỹ thuật |
|---|---|---|---|---|
| **Hóa đơn PDF QR (`QRCoder`), lọc Báo cáo kỳ/hạng phòng, xuất Excel/PDF (`ClosedXML`/`QuestPDF`)** | **Nguyễn Khôi Nguyên** | `4983182` (`02/11`), `96a559a` (`09/11`), `a4a990d` (`09/11`) | Tích hợp vào chuỗi ổn định hóa build/CI & test (`5789f46`, `b087766`, `eb317be`) | Nguyên tự commit phân hệ gốc qua nhánh `feature/nguyen-week4-invoicing-export` và `feature/nguyen-week5-invoice-reporting-pref`. |
| **Bộ tải k6 (`signalr-hub.k6.js`, `vnpay-checkout-ipn.k6.js`) & siết RBAC/dữ liệu `ReportsController`** | **Nguyễn Khôi Nguyên** *(thiết kế, đối soát chỉ số)* phối hợp **Ngô Võ Tuấn An** *(chạy benchmark & đóng gói CI/VPS)* | `d86b069` (`22/11`, PR #29 của Nguyên về sau) | `a634207` (`15/11` - An commit gộp đợt `feat(ops)`) & `e57aa4a` (`18/11` - An commit gộp) | **Phần An commit hộ:** Ở đợt `15/11`, An chạy và đóng gói các file k6 + cấu hình cùng đợt PLG Observability/VPS nên lịch sử chỉ hiện tên An mà **chưa có `Co-authored-by: Nguyen Khoi Nguyen`**. Từ PR #29 (`d86b069`, `22/11`), Nguyên đã tự commit phần rà soát k6 & `GetGroupAnalyticsQueryHandler`. |
| **Hoàn tiền D23 (`pg_advisory_xact_lock`), SignalR `NotificationHub` & chuông thông báo, kịch bản E2E Demo** | **Trần Trọng Tân** | `1e82fb1` (`08/11`), `65951f6` (`08/11`), `f74bb52` (`09/11`), `02c96fc` (`09/11`) | `48184cc` (`18/11` - An sửa flake ca 22:00 VN ở `RefundApprovalManagementTests`) | Tân tự commit code Tuần 5 trên `feature/tan-week5-refund-realtime-demo`; An sửa lỗi biên múi giờ `22:00 UTC+7` trước khi merge ổn định. |
| **`CrossBranchSecurityE2ETests.cs` & cập nhật bộ test API Bruno (`tests/bruno/hotel-saas/`)** | **Trần Trọng Tân** *(viết testcase/Bruno)* phối hợp **Ngô Võ Tuấn An** *(chỉnh pipeline Docker test & đóng gói chung)* | Các commit trên nhánh `origin/feature/tan-week6-security-e2e-d23` (`807a3ae..71daa2f` chưa merge trực tiếp) | `28dc013` (`10/11` - Bruno), `a634207` (`15/11` - `CrossBranchSecurityE2ETests`), `e57aa4a` (`18/11` - Bruno `Staging.bru` & frontend guards) | **Phần An commit hộ:** Nhánh `tan-week6-security-e2e-d23` chưa merge kịp quy chuẩn CI nên An đưa mã vào nhánh tích hợp `develop` trong các commit `28dc013`, `a634207`, `e57aa4a` mà **thiếu trailer `Co-authored-by`**. |
| **Hạ tầng PLG (`Prometheus`/`Grafana`/`Loki`/`Promtail`), `Caddyfile`, `cd-vps.yml`, Dual-Verification Email/Firebase OTP, 34 Tỉnh/Thành & Waves 1–6** | **Ngô Võ Tuấn An** | `57586f1`, `ec05c2b`, `55b6c2b` (`04–05/11`), `b087766`, `5789f46`, `eb317be`, `706c3ac`, `4938464`, `2c76cb5`, `b79400d`, `b5b696c` | Tự thực hiện | Lưu ý: 3 commit ngày `04–05/11` dùng git config local `AI Engineer` của máy An (đã đổi lại `Tuan An` từ `05/11` về sau). |

### 2.3. Rà soát sau ngày `18/11` & Quy chuẩn bắt buộc từ Tuần 7–9
- **Ghi nhận sau `18/11`:**
  - **Trần Trọng Tân** đã tự commit bằng tài khoản riêng: `965439e` (nhánh `feature/tan-week8-playwright-housekeeping-crm` đã merge vào `develop @ 62dbd29` — 59 file gồm Playwright E2E, Housekeeping SignalR, `RbacPermissionMatrixE2ETests.cs`, Guest CRM) cùng 3 commit báo cáo `fe7f7d6`, `f87d014`, `999428a`.
  - **Nguyễn Khôi Nguyên** có commit `d86b069` (PR #29 ngày `22/11`), tuy nhiên phần `GAP-05` (`InvoicesController`, `GetRevenueSummaryQueryHandler`, `InvoiceLedgerComponent`) ở commit `97a0bbd` (`29/11`) vẫn do An thực hiện/commit gộp do sát lịch nghiệm thu PR #42.
- **Quy tắc bắt buộc từ nay (Tuần 7–9 trở đi):**
  1. Mỗi thành viên bắt buộc tự `git commit` & mở PR trên nhánh `feature/<ten>-week<so>-...` bằng tài khoản GitHub cá nhân (`GinNgo`, `khoinguyen1310`, `trantrongtan096`).
  2. Mọi commit làm chung, hỗ trợ sửa lỗi trên phần việc của bạn khác, hoặc cherry-pick/tổng hợp **bắt buộc** gắn trailer cuối commit message:
     ```text
     Co-authored-by: Nguyen Khoi Nguyen <nguyendev13@gmail.com>
     Co-authored-by: Tran Trong Tan <trantrongtan096@gmail.com>
     Co-authored-by: Ngo Vo Tuan An <ngovotuananh@gmail.com>
     ```

---

## 3. Việc 2 — Khắc Phục Root `/metrics` & `/swagger` Trên Production Trả Về `HTTP 403`

### 3.1. Nguyên nhân
1. File [`deploy/Caddyfile`](../../deploy/Caddyfile#L19-L26) trong repo đã có quy tắc `@blocked { path /metrics /metrics/* /swagger* } handle @blocked { respond 403 }`, nhưng VPS Staging đang dùng Shared-VPS edge Caddy container (`treeseo-production-caddy-1`) đọc trực tiếp file `/opt/treeseo/docker/caddy/conf.d/luxustay.caddy`.
2. Trước đây [`deploy/vps-rolling-update.sh`](../../deploy/vps-rolling-update.sh) mới vá tự động header `Permissions-Policy: geolocation=(self)`, chưa vá khối chặn `/metrics` và `/swagger*`.
3. Ở lần thử đầu (PR #43, commit `d50cd72`), chèn lệnh `respond @blocked_internal 403` đơn lẻ không nằm trong `handle { ... }` vẫn trả `200` vì trong Caddy v2 **directive `handle` có thứ tự ưu tiên trước `respond` đơn lẻ**, khiến khối `handle { reverse_proxy frontend:80 }` bắt request về SPA trước.

### 3.2. Cách khắc phục & Bằng chứng kiểm chứng live trên Production
- **Giải pháp (PR #44, commit `4fe77be`, merge vào `main @ a1b1d8d`, CD run [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) PASS):**
  Cập nhật hàm `patch_caddyfile_luxustay()` trong [`deploy/vps-rolling-update.sh`](../../deploy/vps-rolling-update.sh) chèn khối `handle @blocked_internal { respond 403 }` ở đầu site block `luxustay.duckdns.org`, kèm sao lưu bản cũ trước khi sửa, chạy `caddy validate --config /etc/caddy/Caddyfile`, reload an toàn và tự động fail-closed bước `[6/6]` nếu `/metrics` hoặc `/swagger` không trả `403`.
- **Kết quả kiểm tra trực tiếp lên `https://luxustay.duckdns.org` lúc `16:30 UTC+7` ngày `30/11/2026` (sau CD run `46390407914`):**

| URL kiểm tra | Trước khi sửa | Sau PR #44 (`main @ a1b1d8d`) | Ghi chú |
|---|:---:|:---:|---|
| `GET https://luxustay.duckdns.org/metrics` | `200` (SPA HTML) | **`HTTP 403`** | Đã chặn từ lớp Caddy edge proxy |
| `GET https://luxustay.duckdns.org/swagger` | `200` (SPA HTML) | **`HTTP 403`** | Đã chặn từ lớp Caddy edge proxy |
| `GET https://luxustay.duckdns.org/swagger/index.html` | `200` (SPA HTML) | **`HTTP 403`** | Khớp pattern `/swagger*` |
| `GET https://luxustay.duckdns.org/api/metrics` | `401` | **`HTTP 401`** | Fail-closed yêu cầu `X-Metrics-Api-Key` |
| `GET https://luxustay.duckdns.org/api/swagger` | `401` | **`HTTP 401`** | Fail-closed phía WebApi |
| `GET https://luxustay.duckdns.org/health` | `200` | **`HTTP 200`** | `status: healthy` |
| `GET https://luxustay.duckdns.org/health/ready` | `200` | **`HTTP 200`** | Sẵn sàng phục vụ & kết nối DB OK |

---

## 4. Việc 3 — Chuẩn Ghi Số Lượng Test Theo Từng Mốc Commit (Chống Lệch Số Liệu)

Từ Báo cáo Tuần 07 trở đi, mọi số liệu kiểm thử **bắt buộc ghi kèm Commit SHA + Ngày kiểm tra + Lệnh chạy** theo mẫu chuẩn sau:

| Mốc báo cáo | Commit SHA (nhánh) | Ngày kiểm chứng | Kết quả Backend (`dotnet test`) | Kết quả Frontend (`ng test --watch=false`) | Ghi chú |
|---|---|---|---|---|---|
| **Tuần 5 (ban đầu)** | Trước `11a996c` | `11/11/2026` | `—` | `640/640` (`52` files) | Mốc trước khi thêm Waves 1–6 & PR #29. |
| **Tuần 6 (GVHD verify)** | `5cf0a78` / `b5b696c` | `20/11/2026` | `682/683` ở `5cf0a78`, lên **`683/683`** sau fix `b5b696c` | **`831/831`** | Bao gồm các spec bổ sung trong Waves 1–6. |
| **Hợp nhất Tuần 8 + Mở đầu Tuần 9** | `develop @ 62dbd29` *(kế thừa sang `4fe77be` / `main @ a1b1d8d`)* | `30/11/2026` | **`994/994`** *(1 Domain + 177 WebApi + 816 Application)* | **`849/849`** (`71/71` files) | Gồm thêm bộ Invoices/AI/Print/RBAC Matrix (`RbacPermissionMatrixE2ETests` + Guest CRM). |

> **Lưu ý khi chạy `dotnet test` trên máy dev cùng Docker PostgreSQL local:** Chạy `dotnet test` tuần tự (không chạy song song đồng thời với `ng build` + `vitest`) để tránh nghẽn CPU/connection pool làm timeout test concurrency PostgreSQL (`P2B02_BtreeGistLifecycleAndConcurrencyTests`).

---

## 5. Checklist Chuẩn Bị Nộp Báo Cáo Tuần 07 Lên Hệ Thống Trường

- [x] Đã gắn bảng giải trình minh bạch Tuần 5–6 (`02/11–18/11`) có đối chiếu commit gốc của từng thành viên và các commit An tích hợp/commit hộ.
- [x] Đã ban hành quy tắc tự commit bằng tài khoản riêng + trailer `Co-authored-by` từ Tuần 7 trở đi.
- [x] Đã vá live Caddyfile trên VPS qua PR #44 (`main @ a1b1d8d`, CD run `46390407914`): `/metrics`, `/swagger`, `/swagger/index.html` đều trả **`HTTP 403`**.
- [x] Đã chuẩn hóa bảng số lượng test gắn Commit SHA (mốc mới nhất `62dbd29`/`4fe77be`/`a1b1d8d`: Backend `994/994`, Frontend `849/849`).
- [ ] Gửi thêm phần giải trình ở Mục 2–4 vào bản nộp **Báo cáo Tuần 7** ([`BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md`](BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md) / file PDF/DOCX nộp trường) đúng hạn để GVHD duyệt tuần 7/15.
