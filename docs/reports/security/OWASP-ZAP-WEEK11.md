**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN KIỂM ĐỊNH BẢO MẬT ĐỘNG OWASP ZAP BASELINE & BỀ MẶT LỘ LỌT (CHỈ TIÊU M15 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chiếu:** [Cam kết sản phẩm & 19 Metric](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [Biên bản DR & Rollback M12](../dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) · [Playwright Staging 19/19 & Giám sát 4 tầng](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md)

---

## 1. Thông tin phiên kiểm định & Cấu hình quét

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời điểm thực thi** | `2026-12-17T12:33:28Z` (`19:33:28 UTC+7`) |
| **Môi trường đích** | Staging HTTPS trực tiếp — `https://luxustay.duckdns.org` |
| **Mốc mã nguồn & Ảnh container** | `origin/main` tại [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5) · Image tag `sha-2db3912d01c5` ([PR #82](https://github.com/GinNgo/hotel-saas-v2/pull/82)) |
| **Công cụ quét chính thức** | Docker `ghcr.io/zaproxy/zaproxy:stable` (`ZAP 2.17.1`, `zap-baseline.py`, spider tối đa `3` phút + passive scan) |
| **Phạm vi URL / Endpoint** | `15` URL được crawl và phân tích thụ động (`13` endpoint duy nhất trong ZAP Insights, `100%` phương thức `GET`, `100%` phản hồi `2xx`) |
| **Tổng kết quy tắc ZAP Baseline** | **`PASS: 61`** · **`FAIL-NEW: 0`** · **`WARN-NEW: 7`** *(mã thoát tiến trình `exit 2` theo quy ước mặc định của `zap-baseline.py` khi có cảnh báo ở mức `WARN` và `0` lỗi `FAIL`)* |
| **Phân bổ mức độ cảnh báo** | **High: `0`** · **Medium: `2`** · **Low: `5`** · **Informational: `3`** *(tổng `10` mục cảnh báo thuộc `7` plugin ID)* |
| **Kiểm soát bổ trợ `M15`** | **Gitleaks Secret Scan: `0` bí mật lộ lọt** ([CI Run 50051330306](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50051330306)) · **`/metrics` & `/swagger`: HTTP `403`** · **Ẩn danh `/api/platform/monitoring/*`: HTTP `401`** |

---

## 2. Tổng hợp cảnh báo theo mức độ rủi ro (OWASP ZAP 2.17.1)

| Mức độ rủi ro | Số mục cảnh báo | Đánh giá tuân thủ `M15` |
| :--- | ---: | :--- |
| **High** | **`0`** | Đạt — không phát hiện lỗ hổng mức cao trên bề mặt công khai |
| **Medium** | **`2`** | Ghi nhận 2 khuyến nghị tăng cường HTTP header (`CSP` tại biên VPS) và `SRI` cho tệp CSS Google Fonts |
| **Low** | **`5`** | 3 header cô lập trình duyệt (`COEP`/`COOP`/`CORP`), 1 chữ ký hàm trong bundle Angular và 1 cảnh báo số nguyên 10 chữ số (false positive) |
| **Informational** | **`3`** | Hành vi bình thường của Angular SPA và chính sách cache cố ý (`no-store` cho `index.html`, cache 5 phút cho biểu tượng thương hiệu) |

*(Giải thích đối khớp số liệu: Báo cáo ZAP liệt kê `10` mục cảnh báo chi tiết gồm `2` Medium, `5` Low và `3` Informational, tương ứng đúng **`7` mã plugin ZAP duy nhất** (`WARN-NEW: 7`): `10038`, `90003`, `90004` [3 cảnh báo con `COEP`/`COOP`/`CORP`], `10110`, `10096`, `10109` và `10049` [2 cảnh báo con cache]).*

### 2.1. Chi tiết toàn bộ 10 mục cảnh báo & Phân tích kỹ thuật

| STT | Plugin ID | Tên cảnh báo ZAP | Mức độ (Độ tin cậy) | CWE | Số vị trí | Phân tích thực tế trên `sha-2db3912d01c5` & Hướng xử lý |
| :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | `10038` | **Content Security Policy (CSP) Header Not Set** | **Medium** (High) | CWE-693 | Systemic (`5` mẫu) | Tệp mẫu `deploy/Caddyfile` trong kho mã nguồn đã khai báo header `Content-Security-Policy`, nhưng `frontend/nginx.conf` không gửi header này và cấu hình Caddy chia sẻ thực tế trên VPS hiện chưa bật `CSP` cho tên miền `luxustay.duckdns.org`. **Đề xuất:** Bổ sung header `Content-Security-Policy` đồng bộ vào cấu hình Caddy đang chạy trên VPS (và kiểm thử tương thích với Firebase Auth reCAPTCHA, Google Fonts, bản đồ OSM và WebSocket SignalR). |
| 2 | `90003` | **Sub Resource Integrity Attribute Missing** | **Medium** (High) | CWE-345 | Systemic (`5` mẫu) | Phát sinh từ thẻ `<link href="https://fonts.googleapis.com/css2?..." rel="stylesheet">` tại `frontend/src/index.html` (dòng 20). Google Fonts trả nội dung CSS biến thiên theo `User-Agent` nên không thể gắn thuộc tính `integrity="sha384-..."` tĩnh mà không gây lỗi tải font trên các trình duyệt khác nhau. **Đề xuất:** Tự lưu trữ bộ font (`@fontsource`) nội bộ trong bundle Frontend ở chặng sản phẩm hóa để loại bỏ phụ thuộc CSS bên ngoài. |
| 3 | `90004` (`-2`) | **Cross-Origin-Embedder-Policy Header Missing or Invalid** | **Low** (Medium) | CWE-693 | `3` | Thiếu header `COEP`. Cần cân nhắc cẩn thận trước khi bật `require-corp` vì trang B2C tải tài nguyên chéo nguồn (ảnh đại diện, tile bản đồ OSM, Google Fonts, Firebase SDK) không gửi `CORP`. |
| 4 | `90004` (`-3`) | **Cross-Origin-Opener-Policy Header Missing or Invalid** | **Low** (Medium) | CWE-693 | `3` | Thiếu header `COOP`. Nếu bật `same-origin` nghiêm ngặt cần kiểm thử kỹ luồng đăng nhập popup Firebase/Google OAuth (`same-origin-allow-popups` thường được dùng cho luồng OAuth popup). |
| 5 | `90004` (`-1`) | **Cross-Origin-Resource-Policy Header Missing or Invalid** | **Low** (Medium) | CWE-693 | `3` | Thiếu header `CORP` trên phản hồi tài liệu/tĩnh. Có thể bổ sung `Cross-Origin-Resource-Policy: same-origin` (hoặc `same-site`) cho các tuyến không cần nhúng chéo tên miền. |
| 6 | `10110` | **Dangerous JS Functions** | **Low** (Low) | CWE-749 | `1` (`/main-DAHQ4C2B.js`) | Bằng chứng ZAP là chuỗi `bypassSecurityTrustHtml(`. Rà soát trực tiếp mã nguồn ứng dụng (`git grep bypassSecurityTrustHtml frontend/src/`) cho kết quả **`0` lời gọi** — chuỗi này nằm trong mã nội bộ của framework Angular/thư viện được đóng gói vào `main-*.js`, không phải mã ứng dụng chèn HTML chưa lọc. |
| 7 | `10096` | **Timestamp Disclosure - Unix** | **Low** (Low) | CWE-497 | Systemic (`5` mẫu trên `/main-DAHQ4C2B.js`) | ZAP nhận diện các hằng số nguyên 10 chữ số trong bundle JavaScript thu gọn (ví dụ `1495990901`, `1899447441`, `2007800933`) là dấu thời gian Unix (nhiều giá trị tương ứng năm 2030–2033). Đây là cảnh báo dương tính giả (false positive) đặc trưng của bundle JS, không chứa dữ liệu thời gian nhạy cảm của máy chủ. |
| 8 | `10109` | **Modern Web Application** | **Informational** (Medium) | — | Systemic (`5` mẫu) | Xác nhận ứng dụng là SPA hiện đại (`<script src="polyfills-EZ4WMEN6.js" type="module">`), ghi chú rằng spider truyền thống không thực thi DOM như trình duyệt đầy đủ. |
| 9 | `10049` (`-1`) | **Non-Storable Content** | **Informational** (Medium) | CWE-524 | `5` | Bằng chứng `no-store`. Đây là cấu hình **chủ đích** tại `frontend/nginx.conf` (dòng 72: `Cache-Control "no-cache, no-store, must-revalidate"` cho `index.html`) nhằm ngăn trình duyệt giữ bản SPA cũ sau mỗi lần triển khai `sha-*` mới. |
| 10 | `10049` (`-3`) | **Storable and Cacheable Content** | **Informational** (Medium) | CWE-524 | Systemic (`5` mẫu) | Ghi nhận trên 5 tệp biểu tượng công khai (`apple-touch-icon-v3.png`, `luxestay-favicon-16-v3.png`, `luxestay-favicon-32-v3.png`, `luxestay-favicon-v3.ico`, `luxestay-favicon-v3.svg`) có `Cache-Control: public, max-age=300, must-revalidate` (`frontend/nginx.conf` dòng 53–59). Không chứa dữ liệu cá nhân hay phiên đăng nhập. |

---

## 3. Kiểm tra đối chiếu các tiêu chí bảo mật bổ trợ (`M15`) trên `sha-2db3912d01c5`

Ngoài bản quét thụ động OWASP ZAP, các chốt kiểm soát bề mặt tấn công khác thuộc chỉ tiêu `M15` đã được kiểm chứng đồng thời trên cùng mốc `origin/main @ 2db3912d01c5`:

| Hạng mục kiểm soát `M15` | Kết quả xác minh thực tế | Minh chứng nguồn |
| :--- | :--- | :--- |
| **Gitleaks Secret Scanning trên GitHub Actions** | **`0` khóa bí mật / mật khẩu / token** trong toàn bộ lịch sử PR `#77`–`#82` | Job `Security Scan` đạt xanh tại [CI Run 50051330306](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50051330306) (`main @ 2db3912d01c5`) |
| **Chặn cổng nội bộ `/metrics` từ Internet** | `GET https://luxustay.duckdns.org/metrics` -> **HTTP `403 Forbidden`** | Cấu hình `@blocked_internal` trong `deploy/vps-rolling-update.sh` & xác minh đọc-chỉ trên VPS Staging |
| **Chặn tài liệu `/swagger` từ Internet** | `GET https://luxustay.duckdns.org/swagger` -> **HTTP `403 Forbidden`** | Khẳng định đồng thời trước và sau diễn tập rollback ([DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md](../dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md)) |
| **Fail-closed nhóm API giám sát `/api/platform/monitoring/*`** | Yêu cầu ẩn danh -> **HTTP `401 Unauthorized`**; nhân viên không phải `SuperAdmin` -> **HTTP `403 Forbidden`** | Xác minh trực tiếp & qua `platform-monitoring.spec.ts` ([PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md)) |
| **Rà soát Header HTTP tại `deploy/Caddyfile` & `frontend/nginx.conf`** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self)`, `HSTS` đã hiện diện (`PASS` trong 61 quy tắc ZAP); riêng `CSP` và nhóm `COEP/COOP/CORP` ghi nhận tại Mục 2.1 | So sánh trực tiếp `deploy/Caddyfile`, `frontend/nginx.conf` và `zap-baseline.json` |
| **An toàn phụ thuộc Frontend & Backend** | `0` lỗ hổng mức `Critical` trên npm (`npm audit --audit-level=critical`) & `0` lỗi cảnh báo NuGet trong CI | [COVERAGE-M18-FRONTEND-WEEK11.md](../COVERAGE-M18-FRONTEND-WEEK11.md) & CI Pipeline |

---

## 4. Giới hạn phương pháp luận & Kết luận trung thực

1. **Phạm vi và giới hạn của ZAP Baseline Scan:** `zap-baseline.py` chỉ thực hiện crawl spider truyền thống và phân tích **thụ động (passive scan)** trên bề mặt công khai chưa đăng nhập (`15` URL, không chạy tấn công chủ động Active Scan như SQLi/XSS fuzzing để bảo vệ tính ổn định của Staging VPS và không thực thi phiên đăng nhập SPA sâu). Do đó, báo cáo này xác nhận mức vệ sinh cấu hình HTTP công khai, còn các kiểm thử phân quyền, cách ly đa doanh nghiệp/đa chi nhánh và chống giả mạo chữ ký webhook được bảo chứng bổ sung bởi bộ kiểm thử tự động xUnit (`CrossBranchSecurityE2ETests`, `M13`) và Playwright E2E `19/19` (`M19`).
2. **Tổng kết `M15`:** Tại mốc `sha-2db3912d01c5`, hệ thống đạt **`0` cảnh báo High**, **`0` `FAIL-NEW`**, **`61` quy tắc PASS**, **`0` secret rò rỉ trên Git** và chặn **`403`** triệt để đối với `/metrics` và `/swagger`. Hai cảnh báo mức `Medium` (`CSP` tại reverse proxy thực tế trên VPS và `SRI` cho Google Fonts CSS) đã được định vị rõ nguyên nhân gốc và lưu danh sách tăng cường bảo mật sau khi khóa bộ ảnh kiểm chứng Tuần 11.
