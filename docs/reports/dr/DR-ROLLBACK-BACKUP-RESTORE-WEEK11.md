**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN DIỄN TẬP SAO LƯU, KHÔI PHỤC CƠ SỞ DỮ LIỆU & LÙI PHIÊN BẢN ỨNG DỤNG (CHỈ TIÊU M12 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chiếu:** [Cam kết sản phẩm & 19 Metric](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [OWASP ZAP Baseline M15](../security/OWASP-ZAP-WEEK11.md) · [Đối chiếu SQL tồn phòng M03](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md)

---

## 1. Mục tiêu & Điều kiện thực hiện diễn tập

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời gian diễn tập (UTC / UTC+7)** | `2026-12-17T12:51:13Z -> 12:52:11Z` (`19:51:13 -> 19:52:11 UTC+7`) |
| **Môi trường đích** | VPS Staging — `https://luxustay.duckdns.org` (PostgreSQL `17.11` / `postgres:17-alpine`, Docker Compose + Caddy) |
| **Phiên bản trước & sau rollback** | Phiên bản hiện hành: `sha-2db3912d01c5` (`origin/main` @ [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5), [PR #82](https://github.com/GinNgo/hotel-saas-v2/pull/82)) · Phiên bản liền trước: `sha-03d08096ea51` ([PR #80](https://github.com/GinNgo/hotel-saas-v2/pull/80)) |
| **Cơ sở dữ liệu nguồn & đích kiểm chứng** | Nguồn: `hotel_saas_staging` (chỉ đọc khi dump) · Đích cô lập: `hotel_saas_dr_verify` trong container tạm `hotelsaas-dr-verify-pg` (không mở cổng host, tuyệt đối không ghi đè DB Staging) |
| **Kết quả tổng thể (`M12`)** | **PASS `100%`** — `8 / 8` bảng cốt lõi khớp tuyệt đối (`100%`), rollback `9,923s`, khôi phục tiến `8,661s`, dọn sạch tài nguyên tạm (`LEFT_CONTAINER=0`, `LEFT_DIR=NO`) |

---

## 2. Khắc phục lỗi chụp trạng thái `.rollback_state` trước diễn tập (`PR #81` -> `PR #82`)

Trong lượt kiểm tra đọc-chỉ trước diễn tập trên mốc `sha-03d08096ea51` ([PR #80](https://github.com/GinNgo/hotel-saas-v2/pull/80)), nhóm phát hiện một lỗi thực tế tại `deploy/deploy.sh` và `deploy/vps-rolling-update.sh`: lệnh `docker inspect` kiểm tra tên container cũ `hotelsaas-frontend-spa` trước `hotelsaas-frontend-app`. Khi `hotelsaas-frontend-spa` không tồn tại, Docker vẫn xuất một ký tự xuống dòng `\n` ra `stdout` trước khi thoát mã lỗi, khiến nhánh `||` ghi mã băm `sha256:...` sang một dòng riêng trong `/opt/hotel-saas/.rollback_state` (thành 4 dòng thay vì 3 dòng). Dưới chế độ `set -euo pipefail`, lệnh `source /opt/hotel-saas/.rollback_state` trong `deploy.sh --rollback` sẽ bị ngắt ngay lập tức.

Nhóm đã khắc phục triệt để trước khi tiến hành diễn tập DR thông qua [PR #81](https://github.com/GinNgo/hotel-saas-v2/pull/81) (`fix/deploy-rollback-newline` @ `9a76bf8`, merge `develop @ 3db1703`, [CI Run 50048113760](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50048113760) `4/4` PASS) và phát hành lên Staging qua [PR #82](https://github.com/GinNgo/hotel-saas-v2/pull/82) (`main @ 2db3912d01c5`, [CD Run 50051330293](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50051330293) PASS):

- Bổ sung hàm trợ giúp `inspect_container_field()` trong cả `deploy/deploy.sh` (dòng 52–58, 166–178) và `deploy/vps-rolling-update.sh` (dòng 91–97, 313–325), kiểm tra tồn tại bằng `docker container inspect "${container}" >/dev/null 2>&1` trước khi đọc và lọc sạch `\r\n` bằng `tr -d '\r\n'`.
- Ưu tiên kiểm tra `hotelsaas-frontend-app` trước rồi mới fallback sang `hotelsaas-frontend-spa`, đồng thời lọc `\r\n` cho `RepoTags` và `PREV_IMAGE_TAG`.
- Xác minh trực tiếp trên VPS sau triển khai `2db3912d01c5`: `/opt/hotel-saas/.rollback_state` có quyền `600`, đúng **`3` dòng** sạch (`PREV_BACKEND_IMG`, `PREV_FRONTEND_IMG`, `PREV_IMAGE_TAG=sha-03d08096ea51`), chạy thử `(set -euo pipefail; source /opt/hotel-saas/.rollback_state)` đạt **PASS**.

---

## 3. Phần 1 — Diễn tập Sao lưu & Khôi phục cô lập PostgreSQL 17 (`pg_dump -Fc` -> `pg_restore`)

### 3.1. Thông số thực thi & Toàn vẹn tệp sao lưu

| Bước diễn tập | Khung thời gian (UTC) | Thời lượng thực tế | Kết quả & Kiểm chứng |
| :--- | :--- | ---: | :--- |
| **1. Sao lưu nhị phân `pg_dump -Fc`** từ `hotel_saas_staging` | `12:51:13.347Z -> 12:51:13.708Z` | **`0,356s`** | Kích thước **`295.282` bytes** (~`288,4 KiB`) · SHA-256: `8d2200e1793185403e743780d614711a795bef3512cdfc040086fa1fc9e13c5f` |
| **2. Khởi tạo DB kiểm chứng cô lập** `hotelsaas-dr-verify-pg` (`postgres:17-alpine`, DB `hotel_saas_dr_verify`, `0` cổng publish) | `12:51:14Z -> 12:51:17Z` | `~3s` | Container sẵn sàng (`pg_isready`), cô lập hoàn toàn khỏi mạng và volume DB Staging |
| **3. Khôi phục `pg_restore --no-owner --no-privileges`** vào `hotel_saas_dr_verify` | `12:51:17.744Z -> 12:51:18.880Z` | **`1,132s`** | Mã thoát **`exit 0`**, luồng lỗi **`stderr` rỗng (`EMPTY`)** |
| **4. Dọn dẹp tài nguyên tạm sau kiểm chứng** | Ngay sau đối chiếu 8 bảng | `< 1s` | `docker rm -f hotelsaas-dr-verify-pg` -> **`LEFT_CONTAINER=0`**; `rm -rf /tmp/hotelsaas-dr-drill` -> **`LEFT_DIR=NO`**; không để lại tệp `.dump` trong `hotel_saas_staging_postgres` hay Git |

### 3.2. Đối chiếu số dòng `8 / 8` bảng cốt lõi (chỉ đọc `COUNT(*)`, không trích xuất PII)

| STT | Bảng dữ liệu cốt lõi | `hotel_saas_staging` (Nguồn) | `hotel_saas_dr_verify` (Bản khôi phục) | Độ khớp |
| :---: | :--- | ---: | ---: | :---: |
| 1 | `Tenants` | `12` | `12` | **100% (`12 == 12`)** |
| 2 | `Properties` | `47` | `47` | **100% (`47 == 47`)** |
| 3 | `Users` | `27` | `27` | **100% (`27 == 27`)** |
| 4 | `Rooms` | `171` | `171` | **100% (`171 == 171`)** |
| 5 | `Reservations` | `39` | `39` | **100% (`39 == 39`)** |
| 6 | `Payments` | `27` | `27` | **100% (`27 == 27`)** |
| 7 | `Invoices` | `9` | `9` | **100% (`9 == 9`)** |
| 8 | `AuditLogs` | `378` | `378` | **100% (`378 == 378`)** |
| — | **Tổng cộng (`8 / 8` bảng)** | **`710`** | **`710`** | **`8 / 8` KHỚP TUYỆT ĐỐI (`100%`)** |

*(Ghi chú: Số lượng `39` bản ghi `Reservations` phản ánh trạng thái sau khi hoàn tất bộ kiểm thử Playwright E2E `19/19` tạo thêm `5` đơn thử nghiệm so với mốc `34` đơn ở lượt đọc SQL `M03` trước E2E).*

---

## 4. Phần 2 — Diễn tập Lùi phiên bản (`deploy/deploy.sh --rollback`) & Khôi phục tiến

### 4.1. Mốc thời gian thực thi

| Giai đoạn | Lệnh / Thao tác trên VPS Staging | Khung thời gian (UTC) | Thời lượng | Trạng thái container & Probe HTTPS |
| :--- | :--- | :--- | ---: | :--- |
| **Trước diễn tập** | Kiểm tra `/opt/hotel-saas/.rollback_state` | `12:51:50Z` | — | `3` dòng hợp lệ (`PREV_IMAGE_TAG=sha-03d08096ea51`, `PREV_BACKEND_IMG=sha256:73501d4c...`, `PREV_FRONTEND_IMG=sha256:82ea9ca2...`) |
| **1. Rollback về bản liền trước** | `bash /opt/hotel-saas/deploy/deploy.sh --rollback` (-> `sha-03d08096ea51`) | `12:51:51.408Z -> 12:52:01.335Z` | **`9,923s`** (`exit 0`) | `hotelsaas-backend-api` & `hotelsaas-frontend-app` chạy `sha-03d08096ea51` (`State=running`, `Restarts=0`), Firebase check **PASS** (`exit 0`), `/health` **`200`**, `/health/ready` **`200`**, `/grafana/api/health` **`200`**, `/metrics` **`403`**, `/swagger` **`403`** |
| **2. Khôi phục tiến về bản hiện hành** | `IMAGE_TAG=sha-2db3912d01c5 docker compose --env-file .env -f docker-compose.staging.yml -f deploy/docker-compose.staging.override.yml up -d --no-deps backend frontend` | `12:52:02.576Z -> 12:52:11.241Z` | **`8,661s`** (sẵn sàng tại lượt poll `3`) | `hotelsaas-backend-api` & `hotelsaas-frontend-app` khôi phục `sha-2db3912d01c5` (`State=running`, `Restarts=0`, `10` dòng log khởi động, `0 Error / 0 Fatal`), Firebase check **PASS** (`exit 0`) |
| **3. Hậu kiểm cuối phiên** | Kiểm tra toàn bộ probe công khai & trạng thái `.rollback_state` | `12:52:11Z` | — | `/health` **`200`**, `/health/ready` **`200`**, `/grafana/api/health` **`200`**, `/metrics` **`403`**, `/swagger` **`403`**, ẩn danh `/api/platform/monitoring/health` **`401`**; `.rollback_state` còn nguyên `3` dòng (`PREV_IMAGE_TAG=sha-03d08096ea51`, `source` **PASS**) |

---

## 5. Đánh giá chỉ tiêu `RTO / RPO` & Giới hạn vận hành

| Chỉ số vận hành | Mục tiêu cam kết (`M12`) | Kết quả đo thực tế (`17/12/2026`) | Nhận định |
| :--- | :--- | :--- | :--- |
| **RTO lùi phiên bản ứng dụng (`--rollback`)** | `<= 15 phút` (`900s`) | **`9,923s`** *(khôi phục tiến `8,661s`)* | **Đạt vượt ngưỡng** trên ảnh container đã lưu cục bộ trên VPS |
| **Thời gian sao lưu + khôi phục DB (`pg_dump` + `pg_restore`)** | Đảm bảo khôi phục trọn vẹn `8` bảng lõi trong cửa sổ `RTO <= 15 phút` | **`0,356s` (dump) + `1,132s` (restore) = `1,488s`** | **Đạt `8 / 8` bảng khớp `100%`** đối với quy mô dữ liệu Staging `295.282` bytes |
| **RPO (Điểm khôi phục dữ liệu)** | Không mất dữ liệu trong snapshot đối chiếu; cần lịch sao lưu tự động cho sản xuất | **`0` dòng sai lệch** trên bản chụp tức thời (`710 / 710` dòng) | *Ghi nhận trung thực:* Staging hiện thực hiện sao lưu logic theo yêu cầu (`pg_dump -Fc`). Khi vận hành sản xuất thật, cần thiết lập lịch `cron` sao lưu định kỳ + đẩy sang lưu trữ ngoài VPS (hoặc lưu trữ WAL liên tục) để khóa ngưỡng `RPO` theo chu kỳ sao lưu thực tế. |
| **Độ sẵn sàng & bảo vệ biên sau diễn tập** | `/health`, `/health/ready`, `/grafana/api/health` == `200`; `/metrics`, `/swagger` == `403` | **Đạt `100%`** ở cả trạng thái rollback (`sha-03d08096ea51`) và trạng thái khôi phục (`sha-2db3912d01c5`), `Restarts = 0` | **Đạt toàn phần chỉ tiêu `M12`** |
