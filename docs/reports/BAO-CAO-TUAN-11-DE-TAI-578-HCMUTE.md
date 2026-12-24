**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 11 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**Tên đăng ký gốc trên hệ thống:** Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web *(phạm vi mở rộng đa chi nhánh SaaS đã được GVHD xác nhận trong 3 hạng mục Mục tiêu, Phạm vi và Bản cam kết)*  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**GVPB:** Thầy Phùng Quang Ngọc  
**Thời gian báo cáo:** `17/12/2026 - 21/12/2026`  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [https://luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc triển khai Tuần 11 trên `origin/main`:** [`a340817`](https://github.com/GinNgo/hotel-saas-v2/commit/a34081760d94127e8b67a767656341c4404c7356) ([PR #84](https://github.com/GinNgo/hotel-saas-v2/pull/84), [CI 50063280022](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50063280022) `4/4` PASS, [CD 50063279857](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50063279857) `3/3` PASS)

| STT | Họ và tên | MSSV | GitHub | Vai trò chính trong Tuần 11 |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) | Gói A (`PR #74` đến `#76`), `/platform-monitoring`, vá `.rollback_state`, kiểm định `OWASP ZAP`/DR/WCAG/`M03`/`M16`, Gói C Khóa luận |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) | Chuẩn bị khảo sát `SUS` và theo dõi tái kiểm tra khả năng tiếp cận WCAG sau `PR #84` |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) | Đối soát hồ sơ Tuần 10 (`12` commit tài liệu) và chuẩn bị bộ phiếu UAT/KPI thực tế 4 vai trò |

---

## 1. Kết quả thực hiện kế hoạch từ Tuần 10

### 1.1. Đối chiếu các hạng mục đã đặt ra cuối Tuần 10

| Hạng mục từ kế hoạch Tuần 10 | Trạng thái Tuần 11 | Kết quả thực tế |
| :--- | :--- | :--- |
| Trang `/platform-monitoring` (giám sát 4 tầng) | Hoàn thành | Đã triển khai backend + UI tiếng Việt cho `SuperAdmin`, telemetry lỗi Client và khử PII (`PR #77` đến `#79`) |
| Đo độ phủ Frontend (`M18`) | Hoàn thành | Cài `@vitest/coverage-v8@5.1.2`; dòng toàn FE `68,66%`, `3/4` nhóm lõi đạt `>= 70%` |
| Kiểm tra bảo mật `OWASP ZAP` (`M15`) | Hoàn thành | `ZAP 2.17.1` quét `15` URL: `0` High, `2` Medium (`CSP`/`SRI`), `/metrics` và `/swagger` trả `403` |
| Diễn tập DR & Rollback (`M12`) | Hoàn thành | `pg_dump`/`pg_restore` khớp `8/8` bảng (`710/710` dòng); rollback `9,923s`, phục hồi tiến `8,661s` |
| Chạy lại Playwright trên Staging sau giám sát | Hoàn thành | `19/19` PASS (`102,79s`), gồm `17` ca cũ và `2` ca `/platform-monitoring` |
| Tái quét WCAG 2.1 AA (`M08`) | Hoàn thành | `6/6` màn hình gốc đạt `0` lỗi; ghi nhận minh bạch `1` lỗi nhẹ `wcag253` trên `/platform-monitoring` |
| Đối soát SQL `M03` & AI Grounding `M16` | Hoàn thành | `47/47` cơ sở `BufferMinutes=30`, `0` đặt trùng; `8/8` truy vấn AI HTTP `200`, `0` ảo giác |
| Dự thảo Khóa luận Mẫu 5 (Gói C) | Hoàn thành bản nháp | `21/21` sơ đồ, `7/7` ảnh sạch PII, `95` trang nội dung Ch 1-9 (`3,46 MB`), giữ `22/22` nhãn `[CHỜ ...]` |
| UAT, `KPI-01`, `KPI-02`, `SUS` người thật (`M04`-`M07`) | Đang thực hiện | Đã chốt bộ phiếu `09-` cho `>= 10` người thật; tiếp tục thu thập đến `25/12/2026` |

### 1.2. Đối chiếu đóng góp của từng thành viên trên GitHub

Thống kê commit không tính merge trong khoảng Tuần 11 ([`433d1ba..a340817`](https://github.com/GinNgo/hotel-saas-v2/compare/433d1ba...a340817)) và tích lũy toàn kho tại `origin/main @ a340817` (`471` commit = `357` non-merge + `114` merge, gộp alias cùng tác giả):

| Thành viên | Commit Tuần 11 (non-merge) | Tích lũy toàn kho (non-merge) | Nội dung chính trong Tuần 11 |
| :--- | ---: | ---: | :--- |
| Ngô Võ Tuấn An (`24TX810001`) | `9` | `242` | Mã nguồn Gói A/B (`PR #74` đến `#82`), báo cáo kiểm định Đợt 3 (`PR #83`, `#84`) *(gộp `Tuan An 191`, `GinNgo 42`, `AnNgo 6`, `AI Engineer 3` đã giải trình Tuần 9)* |
| Nguyễn Khôi Nguyên (`24TX810011`) | `0` | `18` | Chưa phát sinh commit Git mới trong `433d1ba..a340817`; tập trung chuẩn bị khảo sát `SUS` và theo dõi WCAG sau `PR #84` *(tích lũy gồm `KhoiNguyen 14`, `nguyencd 4`)* |
| Trần Trọng Tân (`24TX810025`) | `12` | `97` | `12` commit tài liệu đối soát báo cáo và khai báo AI Tuần 10 (`267c7e69..7bb9d3e7`) *(tích lũy gồm `Trần Trọng Tân 77`, `Tan 20`)* |
| **Tổng cộng** | **`21`** | **`357`** | `11/11` Pull Request Tuần 11 (`PR #74` đến `#84`) hợp nhất `--no-ff`, `100%` CI/CD xanh |

---

## 2. Kết quả công việc của từng thành viên

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

#### a. Gói A: Chuẩn hóa log Gemini, phụ thu Folio và đồng bộ tài liệu

- Nâng mức log khi gọi Gemini lỗi lên `LogWarning` trong `GeminiAiClient` để dễ truy vết qua Loki.
- Bổ sung phân loại phụ thu trong `GetFolioQueryHandler`, xử lý đúng `FolioDto.Status` dạng chuỗi và thêm nút `+ Phụ thu / Minibar` trên `/payments`.
- Đồng bộ `SRS/SDD`, kế hoạch Tuần 11, ảnh `AC1.2` đã che PII và danh sách `8` bảng diễn tập khôi phục dữ liệu.

**Minh chứng:** [`e577498b`](https://github.com/GinNgo/hotel-saas-v2/commit/e577498b), [`8d660cb1`](https://github.com/GinNgo/hotel-saas-v2/commit/8d660cb1), [`ced85617`](https://github.com/GinNgo/hotel-saas-v2/commit/ced85617), [PR #74](https://github.com/GinNgo/hotel-saas-v2/pull/74), [PR #75](https://github.com/GinNgo/hotel-saas-v2/pull/75), [PR #76](https://github.com/GinNgo/hotel-saas-v2/pull/76) (`main @ 15cd2e6`).

#### b. Gói B Đợt 1-2: Bảng giám sát 4 tầng `/platform-monitoring`, độ phủ FE và vá rollback

- Mở API `/api/platform/monitoring/{health,traces,overview,client-errors}` dành riêng cho `SuperAdmin`, kiểm tra `PostgreSQL 17`, cache, `Firebase`, `Gmail SMTP`, `SePay`, `Loki` và `Prometheus`.
- Xây dựng giao diện `/platform-monitoring` bằng Angular 22 Signals/`OnPush` tiếng Việt truy vết theo `CorrelationId`, bổ sung `ClientErrorTelemetryHandler`, `correlationInterceptor` và `platform-monitoring.spec.ts`.
- Cài `@vitest/coverage-v8@5.1.2`, xuất [COVERAGE-M18-FRONTEND-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/COVERAGE-M18-FRONTEND-WEEK11.md).
- Thêm `inspect_container_field()` trong `deploy/deploy.sh` và `deploy/vps-rolling-update.sh` để khắc phục lỗi ký tự xuống dòng trong `/opt/hotel-saas/.rollback_state` khi nạp dưới `set -euo pipefail`.

**Minh chứng:** [`679f2d8e`](https://github.com/GinNgo/hotel-saas-v2/commit/679f2d8e), [`5b405114`](https://github.com/GinNgo/hotel-saas-v2/commit/5b405114), [`940c718a`](https://github.com/GinNgo/hotel-saas-v2/commit/940c718a), [`9261af27`](https://github.com/GinNgo/hotel-saas-v2/commit/9261af27), [`9a76bf8b`](https://github.com/GinNgo/hotel-saas-v2/commit/9a76bf8b), [PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77) đến [PR #82](https://github.com/GinNgo/hotel-saas-v2/pull/82) (`main @ 2db3912`).

#### c. Gói B Đợt 3: Kiểm định bảo mật, DR, WCAG, M03, M16 và Playwright Staging

- Trực tiếp chạy và xuất báo cáo kiểm định trên bản `sha-2db3912d01c5`: Playwright `19/19`, RBAC và khử PII `/client-errors`, `OWASP ZAP 2.17.1`, `pg_dump`/`pg_restore` và `deploy.sh --rollback`, tái quét `axe-core`, đối soát SQL `M03` và AI Grounding `M16`. Chi tiết số liệu tại mục 3.2.

**Minh chứng:** [`5ab9796d`](https://github.com/GinNgo/hotel-saas-v2/commit/5ab9796d), [PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83), [PR #84](https://github.com/GinNgo/hotel-saas-v2/pull/84) (`main @ a340817`).

#### d. Gói C: Hoàn thiện dự thảo Khóa luận Hội đồng 9 chương và bộ nộp cổng

- Đồng bộ Khóa luận lên mốc `a340817`, kết xuất `21/21` sơ đồ Mermaid (`Hình 3.1` đến `Hình 7.2`), gắn logo `FIT - HCMUTE` và `7/7` ảnh Staging sạch PII vào Phụ lục J (loại `PW-04-booking-confirmed.png` vì hiển thị mã PIN `588770`).
- Xuất đồng bộ `.md`, `.tex`, `.docx`, `.pdf` (`3,46 MB < 5 MB`, tổng `137` trang A4, trong đó Chương 1 đến Chương 9 dài `95` trang đạt khung `50-100` trang Mẫu 5) và `578_BaoCao_Overleaf.zip`.
- Đạt kiểm định văn phong `plain-writing` (`0` em/en dash, `0` ngoặc cong, `0` cụm từ AI bị cấm) và giữ nguyên `22/22` nhãn `[CHỜ ...]` của người dùng thật.

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

- Ghi nhận trung thực: chưa phát sinh commit Git mới trong khoảng `433d1ba..a340817`.
- Phụ trách chuẩn bị kịch bản hướng dẫn và thu thập khảo sát `SUS` (`>= 10` phiếu người thật) cho giai đoạn `21/12 - 25/12/2026`.
- Theo dõi đối chiếu kết quả tái quét WCAG 2.1 AA sau `PR #84`, trong đó có `1` lỗi nhẹ `wcag253` (`label-content-name-mismatch`) tại `admin-layout.ts:472` trên trang `/platform-monitoring`.

### 2.3. Trần Trọng Tân (`24TX810025`)

#### a. Hoàn thiện và đối soát hồ sơ Tuần 10

- Thực hiện `12` commit tài liệu từ [`267c7e69`](https://github.com/GinNgo/hotel-saas-v2/commit/267c7e69) đến [`7bb9d3e7`](https://github.com/GinNgo/hotel-saas-v2/commit/7bb9d3e7), rà soát và cập nhật `BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md`, `KHAI-BAO-AI-TUAN-10-DE-TAI-578.md` và `KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt`.

#### b. Chuẩn bị kịch bản UAT thực tế 4 vai trò và bộ phiếu thu thập

- Phối hợp chốt bộ phiếu `09-BO-PHIEU-THU-THAP-UAT-KPI-SUS-NGUOI-THAT.md` để triển khai đo `KPI-01`, `KPI-02`, UAT `29` ca nghiệp vụ và khảo sát `SUS` từ `21/12` đến `25/12/2026`.

---

## 3. Kết quả kiểm thử và triển khai Tuần 11

### 3.1. Đối chiếu kết quả kiểm thử tự động và độ bao phủ (`M17`, `M18`)

| Hạng mục | Tuần 10 | Tuần 11 (`a340817`) | Thay đổi |
| :--- | ---: | ---: | :--- |
| Backend xUnit (`PostgreSQL 17`) | `1.135/1.135` | `1.135/1.135` | Giữ nguyên |
| Frontend Vitest | `1.195/1.195` (`91` tệp) | `1.224/1.224` (`95` tệp) | Tăng `29` bài, `4` tệp |
| Playwright E2E Staging | `17/17` (`111,98s`) | `19/19` (`102,79s`) | Tăng `2` ca `/platform-monitoring` |
| **Tổng kiểm thử tự động** | **`2.347/2.347`** | **`2.378/2.378`** | **Tăng `31` ca (`98,75%` tự động hóa)** |

- **Độ phủ `M18`:** Backend lõi giữ mức `81,18%` (`4/4` nhóm đạt `>= 70%`). Frontend đo bằng V8 đạt `68,66%` độ phủ dòng (`26.317/38.329`), `65,24%` câu lệnh, `59,38%` nhánh, `53,84%` hàm trên `161` tệp; `3/4` nhóm lõi đạt `>= 70%` (`Monitoring & Core i18n 89,27%`, `Public Booking & VietQR 82,73%`, `Auth & Guards 75,15%`; `Ops & Payments 55,63%`).

### 3.2. Kết quả kiểm định bảo mật, khôi phục dữ liệu, WCAG, `M03` và AI Grounding

| Hạng mục kiểm định | Kết quả thực tế đã xác minh | Báo cáo trên GitHub `main` |
| :--- | :--- | :--- |
| **Playwright & RBAC/PII** | `19/19` PASS (`102,79s`); `ANON -> 401`, `OWNER/RECEPTIONIST -> 403`, `SUPERADMIN -> 200` (`5/5` kiểm tra khỏe mạnh, `lokiAvailable: true`); `/client-errors` khử email/SĐT/JWT thành `[REDACTED]` | [PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) |
| **OWASP ZAP Baseline (`M15`)** | `ZAP 2.17.1` quét `15` URL (`PASS: 61`, `FAIL-NEW: 0`, `WARN-NEW: 7`): `0` High, `2` Medium (`CSP [10038]`, `SRI [90003]`), `5` Low, `3` Info; `/metrics` và `/swagger` trả `403` | [OWASP-ZAP-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/security/OWASP-ZAP-WEEK11.md) |
| **DR & Rollback (`M12`)** | `pg_dump -Fc` (`295.282` B, `0,356s`) -> `pg_restore` độc lập (`1,132s`) khớp `8/8` bảng (`710/710` dòng); `--rollback` `9,923s`, phục hồi tiến `8,661s` | [DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) |
| **WCAG 2.1 AA (`M08`)** | `axe-core 4.14.1`: `6/6` màn hình gốc `0` vi phạm (`5/5` `<title>` quản trị riêng, `0 px` tràn ngang `375x812`). Trang mới `/platform-monitoring`: `1` lỗi nhẹ `wcag253` tại `admin-layout.ts:472` | [WCAG-21-AA-RETEST-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md) |
| **Đối soát SQL `M03`** | `47/47` cơ sở `BufferMinutes = 30`, `171` phòng hoạt động, `0` cặp đặt trùng hiệu lực (`100% >= 99%`) *(ghi chú `14` hold hết hạn `Status=1` không khóa phòng)* | [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) |
| **AI Grounding `M16`** | `8/8` truy vấn tiếng Việt trả HTTP `200` (`7/8` `gemini-3.5-flash-lite`, `1/8` `rule-fallback`, `772,9 - 2.897,5 ms`), `0` cơ sở/giá ảo | [M16-AI-GROUNDING-VERIFICATION-WEEK11.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md) |

### 3.3. Các mốc tích hợp và triển khai CI/CD Tuần 11

| Gói công việc | PR / Commit | Lần chạy CI/CD | Trạng thái |
| :--- | :--- | :--- | :--- |
| Gói A (log AI, phụ thu Folio, tài liệu) | `PR #74` đến `#76`, `main @ 15cd2e6` | `CI 50022963157`, `50023825400`, `50027045969`; `CD 50027046035` | `4/4` CI, `3/3` CD PASS |
| Gói B Đợt 1-2 (`/platform-monitoring`, V8, E2E) | `PR #77` đến `#79` | `CI 50036335646`, `50037639388`, `50040877340` | `4/4` CI PASS |
| Vá `.rollback_state` | `PR #81` đến `#82`, `main @ 2db3912` | `CI 50051330306`; `CD 50051330293` | `4/4` CI, `3/3` CD PASS |
| Gói B Đợt 3 (báo cáo kiểm định Staging) | `PR #83` đến `#84`, `main @ a340817` | `CI 50063280022`; `CD 50063279857` | `4/4` CI, `3/3` CD PASS |

---

## 4. Khai báo sử dụng AI

Trong Tuần 11, nhóm sử dụng AI hỗ trợ viết mã `/platform-monitoring`, bản vá script triển khai, soạn báo cáo kiểm định và biên tập văn phong Khóa luận. Nhóm trực tiếp kiểm tra mọi thay đổi bằng CI/CD, diễn tập rollback thật trên VPS và loại bỏ các ảnh có lộ PIN/PII trước khi đưa vào báo cáo.

| Thành viên | Công cụ AI | Phiên bản / Model |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Google Antigravity | `Gemini 4 Neon`, `Gemini 4 Carbon`, `Gemini 4 Hydrogen` (API Staging: `Gemini 3.5 Flash Lite`) |
| Nguyễn Khôi Nguyên | Google Antigravity | Hỗ trợ rà soát checklist khảo sát `SUS` và WCAG (chưa phát sinh commit mã nguồn Tuần 11) |
| Trần Trọng Tân | Google Antigravity | `Gemini 4 Neon` (hỗ trợ rà soát hồ sơ Tuần 10 và bộ phiếu UAT) |

Bản khai báo đầy đủ 5 ô dùng để điền form trên cổng `projects-fit.hcmute.edu.vn` được lưu tại tệp đi kèm [KHAI-BAO-AI-TUAN-11-DIEN-FORM.md](KHAI-BAO-AI-TUAN-11-DIEN-FORM.md).

---

## 5. Các công việc còn lại và kế hoạch thực hiện Tuần 12 (`21/12 - 28/12/2026`)

### 5.1. Các mốc hạn chót cần hoàn tất

| Hạn chót | Hạng mục cần nộp / hoàn thành | Yêu cầu kiểm định |
| :---: | :--- | :--- |
| `25/12/2026` | `10` hạng mục minh chứng trên cổng (tệp `01-` đến `10-`) | Ghép kết quả người dùng thật (`>= 10` người) và tệp PDF quét trùng lặp chính thức (`<= 20%`) |
| `09:54 26/12/2026` | Báo cáo Khóa luận bản cuối (`BaoCao.pdf`) | Thay đủ `22/22` nhãn `[CHỜ ...]`, dung lượng `<= 5 MB`, có xác nhận GVHD |
| `28/12/2026` | Bảo vệ trước Hội đồng và nộp `BC tuần 12` | Slide 14 trang, demo 5 phút, chuẩn bị trả lời 5 câu gợi ý của GVPB Thầy Phùng Quang Ngọc |

### 5.2. Phân công công việc cho từng thành viên

#### a. Ngô Võ Tuấn An (`24TX810001`)

- Rà soát và nộp bộ hồ sơ kỹ thuật (`01-` đến `08-`), quét trùng lặp bản Khóa luận PDF (`<= 20%`) và hoàn thiện `BaoCao.pdf` cuối sau khi có số đo thật.
- Vá lỗi nhẹ `wcag253` tại `admin-layout.ts:472` (tùy chọn), chuẩn bị tài khoản demo sạch cho Hội đồng và kiểm tra vận hành Staging trước buổi bảo vệ `28/12`.

#### b. Nguyễn Khôi Nguyên (`24TX810011`)

- Thu tối thiểu `5` phiếu khảo sát `SUS` và lượt đo `KPI-01` của nhóm khách hàng/quản lý trên Staging.
- Đối chiếu lại các phần trình bày về hiệu năng, AI Grounding và khả năng tiếp cận WCAG trên slide thuyết trình.

#### c. Trần Trọng Tân (`24TX810025`)

- Tổ chức thu `KPI-02`, UAT `29` ca nghiệp vụ và tối thiểu `5` phiếu `SUS` của nhóm vận hành (lễ tân, thu ngân, buồng phòng).
- Tổng hợp file CSV/Excel sạch PII vào thư mục thu thập để cả nhóm hoàn tất Hạng mục `09-`, điền `22/22` số liệu vào Khóa luận và Slide 12.

---

## 6. Tổng kết

Trong Tuần 11, nhóm đã hoàn tất trọn vẹn phần kỹ thuật và kiểm định của Gói A và Gói B trên `origin/main @ a340817`, nổi bật là bảng giám sát 4 tầng `/platform-monitoring`, bản vá `.rollback_state`, diễn tập DR/rollback thực tế, quét bảo mật `OWASP ZAP` không có lỗi mức High và đối soát `M03`/`M16`.

Hệ thống đạt **`2.378/2.378` ca kiểm thử tự động thành công** (`98,75%` tự động hóa), gồm `1.135` xUnit, `1.224` Vitest và `19/19` Playwright Staging. Dự thảo Khóa luận Gói C đã đồng bộ số liệu mới nhất (`95` trang Chương 1 đến Chương 9, `3,46 MB`, đạt chuẩn `plain-writing`).

Trong Tuần 12, nhóm tập trung thu thập dữ liệu người dùng thật (`KPI-01`, `KPI-02`, UAT, `SUS`), hoàn tất quét trùng lặp chính thức (`<= 20%`), nộp Báo cáo cuối hạn `26/12` và diễn tập demo phục vụ buổi bảo vệ Hội đồng ngày `28/12/2026`.
