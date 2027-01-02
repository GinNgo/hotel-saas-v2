# THƯ VIỆN TÀI LIỆU KỸ THUẬT DỰ ÁN (DOCUMENTATION INDEX)

> **Đề tài:** `578` - Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (**Hotel SaaS Platform v2 - LuxeStay Cloud**)  
> **Đơn vị:** Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm - Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE)  
> **Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
> **Nhóm thực hiện:** Ngô Võ Tuấn An (`24TX810001`), Nguyễn Khôi Nguyên (`24TX810011`), Trần Trọng Tân (`24TX810025`)  
> **Mốc đồng bộ kiến trúc:** `origin/main @ d88ed2b` (`origin/develop @ 64213c3`, Tuần 10/15)

---

## SƠ ĐỒ CÂY THƯ MỤC TÀI LIỆU (DOCUMENTATION TREE)

Hệ thống tài liệu kỹ thuật và hồ sơ kiểm chứng của dự án được tổ chức thành **10 thư mục chuyên đề** trong `docs/`:

```text
docs/
├── srs/              # 1. Đặc tả Yêu cầu Phần mềm (8 tài liệu SRS 01..08)
├── sdd/              # 2. Thiết kế Kiến trúc Hệ thống (10 tài liệu SDD 01..10: ERD, C4, Sequence, RBAC, API, Deployment...)
├── reports/          # 3. Mục tiêu Đề tài 578, Báo cáo Tiến độ & Khai báo AI (Tuần 01..10), Biên bản k6 & WCAG
├── design/           # 4. Hồ sơ Thiết kế Chuyên sâu (Booking Marketplace, Experience Foundation, Platform 360 Audit)
├── guidelines/       # 5. Quy chuẩn Lập trình, Git Workflow (--no-ff) & Danh mục 55 Tài liệu Tham khảo
├── team/             # 6. Lộ trình 3 Thành viên, Kế hoạch Tuần 02..10, Checklist Review & Đặc tả Phân hệ
├── ai-usage-log/     # 7. Sổ Tổng hợp Nhật ký Sử dụng AI & Phản biện Lỗi/Ảo giác (Tuần 01..10)
├── test-plan/        # 8. Chiến lược & Thống kê Thực thi Kiểm thử Tự động Đa tầng
├── legacy-analysis/  # 9. Phân tích Nghiệp vụ Tham chiếu từ Hệ thống Cũ sang Kiến trúc SaaS v2
└── resources/        # 10. Dữ liệu Hành chính Việt Nam 2 Cấp (34 tỉnh/thành và 3.321 đơn vị cấp xã)
```

---

## 1. ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS - SOFTWARE REQUIREMENTS SPECIFICATION)

Thư mục: [`docs/srs/`](srs/)

| STT | Tài liệu | Nội dung chính |
|:---:|:---|:---|
| 01 | [`01-market-research.md`](srs/01-market-research.md) | Khảo sát thị trường khách sạn Việt Nam, đối sánh 5 nền tảng PMS quốc tế, định vị VietQR + SePay (chính) và VNPay Sandbox. |
| 02 | [`02-actors-personas.md`](srs/02-actors-personas.md) | Phân tích 9 tác nhân hệ thống (người dùng và dịch vụ tích hợp ngoài) cùng 4 chân dung người dùng (Personas). |
| 03 | [`03-user-stories.md`](srs/03-user-stories.md) | Danh mục User Stories kèm tiêu chí nghiệm thu `Given/When/Then` (Gói A Auth, giữ phòng 15 phút, VietQR/SePay, Ca thu ngân, CRM, SmartLock mô phỏng). |
| 04 | [`04-business-processes.md`](srs/04-business-processes.md) | Sơ đồ quy trình nghiệp vụ: đăng ký đối tác, giữ chỗ B2C 15 phút qua OTP, check-in/out, buồng phòng thời gian thực, đối soát hóa đơn QR. |
| 05 | [`05-business-rules.md`](srs/05-business-rules.md) | Bộ quy tắc nghiệp vụ chuẩn hóa theo quyết định `D01-D25` (nhận/trả 12:00, đệm dọn phòng 30 phút, cọc 30%, hoàn tiền `D23`, Zero-Trust `D24`). |
| 06 | [`06-data-dictionary.md`](srs/06-data-dictionary.md) | Từ điển dữ liệu phân nhóm theo phạm vi cô lập dữ liệu, đồng bộ tên trường với 38 thực thể Domain. |
| 07 | [`07-non-functional-requirements.md`](srs/07-non-functional-requirements.md) | Yêu cầu phi chức năng định lượng: hiệu năng (`P99 < 400 ms` cho danh mục tỉnh), rate-limit `120 req/phút/IP`, tiền tệ `VND`, WCAG 2.1 AA, giám sát PLG. |
| 08 | [`08-kpi-commitment.md`](srs/08-kpi-commitment.md) | Cam kết chỉ số KPI nghiệp vụ, KPI kỹ thuật và phạm vi bàn giao của nhóm 3 thành viên. |

---

## 2. THIẾT KẾ KIẾN TRÚC HỆ THỐNG (SDD - SOFTWARE DESIGN DESCRIPTION)

Thư mục: [`docs/sdd/`](sdd/)

| STT | Tài liệu | Nội dung chính |
|:---:|:---|:---|
| 01 | [`01-erd.md`](sdd/01-erd.md) | Sơ đồ quan hệ thực thể PostgreSQL 17 (**38 Domain Entities**, **17 EF Core Migrations**, 5 sơ đồ `erDiagram` phân tách theo miền nghiệp vụ). |
| 02 | [`02-architecture-overview.md`](sdd/02-architecture-overview.md) | Tổng quan Clean Architecture 4 tầng (`.NET 10`), Angular 22 Standalone Signals, bộ nhớ đệm nội bộ trong tiến trình, cụm PLG và 5 quyết định kiến trúc (ADR). |
| 03 | [`03-c4-diagrams.md`](sdd/03-c4-diagrams.md) | Biểu đồ C4 Model (`C1 Context`, `C2 Container`, `C3 Backend & Frontend`): Caddy 2, Backend API, Angular SPA, PostgreSQL 17, PLG Stack và 1 `NotificationHub` duy nhất. |
| 04 | [`04-sequence-diagrams.md`](sdd/04-sequence-diagrams.md) | 8 sơ đồ tuần tự: đăng nhập hợp nhất Gói A, đặt phòng B2C (báo giá 5 phút -> OTP -> giữ chỗ 15 phút -> VietQR/SePay), buồng phòng, hóa đơn QR/SMTP, RBAC. |
| 05 | [`05-rbac-design.md`](sdd/05-rbac-design.md) | Kiến trúc phân quyền Bitmask RBAC 3 tầng (`Platform`, `Tenant`, `Property`), `PermissionAction` (`1..64`), quy tắc hoàn tiền `D23` và Zero-Trust `D24`. |
| 06 | [`06-api-design.md`](sdd/06-api-design.md) | Đặc tả **33 Concrete REST Controllers** (`34` tệp controller), hợp đồng lỗi fail-closed, SignalR `/hubs/notifications`, SePay Webhook và AI `gemini-3.5-flash-lite`. |
| 07 | [`07-ui-ux-design.md`](sdd/07-ui-ux-design.md) | Hệ thống thiết kế LuxeStay Cloud v3 (Warm Obsidian dark mode, tương phản chuẩn WCAG 2.1 AA `5,48:1`), bố cục đáp ứng `375x812` và mẫu hóa đơn A4 tích hợp mã QR. |
| 08 | [`08-deployment-diagram.md`](sdd/08-deployment-diagram.md) | Hạ tầng triển khai Docker Compose trên VPS `luxustay.duckdns.org` (Caddy 2, API, SPA, PostgreSQL 17, cụm PLG `Prometheus + Loki + Promtail + Grafana`, CI/CD 3 workflows). |
| 09 | [`09-security-design.md`](sdd/09-security-design.md) | Thiết kế bảo mật: `TokenStorageService` theo `rememberMe`, Firebase Admin SDK + JWKS RS256 fallback, SePay Constant-time Apikey, Zero-Trust `D24`, che CCCD và mã PIN. |
| 10 | [`10-payment-subscription.md`](sdd/10-payment-subscription.md) | Kiến trúc thanh toán cọc 30% qua VietQR + đối soát tự động SePay Webhook đa chi nhánh, phạm vi VNPay Sandbox, hóa đơn PDF đính mã QR/SMTP và vòng đời gói thuê bao SaaS. |

---

## 3. HỒ SƠ MỤC TIÊU ĐỀ TÀI, BÁO CÁO TIẾN ĐỘ & BIÊN BẢN KIỂM ĐỊNH

Thư mục: [`docs/reports/`](reports/)

### 3.1. Văn bản Định hướng & Giải trình Chuẩn hóa
* [`MUC-TIEU-DE-TAI-578-HCMUTE.md`](reports/MUC-TIEU-DE-TAI-578-HCMUTE.md): Mục tiêu, phạm vi chức năng, giới hạn hệ thống và tiêu chí đánh giá của Đề tài 578.
* [`GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md`](reports/GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md): Giải trình góp ý GVHD và chuẩn hóa quy trình Git `--no-ff`, định danh kiểm thử 6 trường thông tin.

### 3.2. Báo cáo Tiến độ Tổng hợp & Khai báo AI Hàng Tuần (Tuần 01 - Tuần 10)
* **Tuần 01 - Tuần 04:**
  * [`BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md) · [`BAO-CAO-TUAN-1-NGO-VO-TUAN-AN-24TX810001.md`](reports/BAO-CAO-TUAN-1-NGO-VO-TUAN-AN-24TX810001.md)
  * [`BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md) · [`BAO-CAO-TUAN-2-TRAN-TRONG-TAN-24TX810025.md`](reports/BAO-CAO-TUAN-2-TRAN-TRONG-TAN-24TX810025.md)
  * [`BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md) · [`BAO-CAO-MINH-CHUNG-HINH-ANH-TUAN-3.md`](reports/BAO-CAO-MINH-CHUNG-HINH-ANH-TUAN-3.md)
  * [`BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md) · [`KHAI-BAO-AI-TUAN-4-NGAN-GON.md`](reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md)
* **Tuần 05 - Tuần 06:**
  * [`BAO-CAO-TUAN-05-06-DE-TAI-578-HCMUTE.md`](reports/BAO-CAO-TUAN-05-06-DE-TAI-578-HCMUTE.md) · [`KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md`](reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md)
  * [`BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md) · [`BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md)
* **Tuần 07:**
  * [`BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md`](reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md) · [`KHAI-BAO-AI-TUAN-07-DE-TAI-578.md`](reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md) · [`BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md`](reports/BAO-CAO-NOP-TUAN-7-VA-KHAI-BAO-AI-CHINH-THUC.md)
* **Tuần 08:**
  * [`BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md`](reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md) · [`KHAI-BAO-AI-TUAN-08-DE-TAI-578.md`](reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md)
  * Báo cáo cá nhân: [`Nguyên`](reports/BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md) · [`Tân`](reports/BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md)
* **Tuần 09:**
  * [`BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md`](reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md) · [`KHAI-BAO-AI-TUAN-09-DE-TAI-578.md`](reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md)
  * Báo cáo cá nhân: [`An`](reports/BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md) · [`Nguyên`](reports/BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md) · [`Tân`](reports/BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md)
* **Tuần 10 (đã hợp nhất lên `main`):**
  * [`BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md`](reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md)

### 3.3. Biên bản Kiểm thử Hiệu năng (`k6`) & Khả năng Tiếp cận (`WCAG 2.1 AA`)
* [`reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md`](reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md): Đối chiếu hiệu năng k6 Load/Stress trước và sau tối ưu cache byte UTF-8 (`p99` giảm từ `488,31 ms` xuống `213,66 ms`).
* [`reports/load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md`](reports/load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md) & [`PUBLIC-SEARCH-STRESS-2026-12-05.md`](reports/load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md): Kết quả baseline k6 ngày `05/12/2026`.
* [`reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md`](reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md): Kiểm thử kết nối WebSocket `NotificationHub` và IPN VNPay Sandbox.
* [`reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md`](reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md): Biên bản kiểm toán khả năng tiếp cận WCAG 2.1 AA bằng `axe-core`.

---

## 4. HỒ SƠ THIẾT KẾ CHUYÊN SÂU & ĐÁNH GIÁ TOÀN DIỆN (`DESIGN SPECS`)

Thư mục: [`docs/design/`](design/)

| Chuyên đề | Tài liệu | Nội dung |
|:---|:---|:---|
| **Booking Marketplace** | [`design/booking-marketplace/spec.md`](design/booking-marketplace/spec.md) · [`implementation.md`](design/booking-marketplace/implementation.md) | Đặc tả và hiện thực sàn đặt phòng B2C, tra cứu đơn và tài khoản khách. |
| **Experience Foundation** | [`design/experience-foundation/README.md`](design/experience-foundation/README.md) · [`spec.md`](design/experience-foundation/spec.md) | Chuẩn hóa trải nghiệm tìm kiếm, bộ lọc địa lý, thư viện ảnh và biểu mẫu. |
| **Platform 360 Reassessment** | [`design/platform-360-reassessment/README.md`](design/platform-360-reassessment/README.md) · [`spec.md`](design/platform-360-reassessment/spec.md) | Rà soát đối chiếu 360 độ giữa cổng B2C, vận hành PMS B2B và quản trị Platform. |

---

## 5. QUY CHUẨN LẬP TRÌNH, GIT WORKFLOW & TÀI LIỆU THAM KHẢO

Thư mục: [`docs/guidelines/`](guidelines/)

* [`coding-convention.md`](guidelines/coding-convention.md): Quy chuẩn viết mã C# `.NET 10` (Clean Architecture, CQRS, FluentValidation) và TypeScript `Angular 22` (Standalone Components, Signals, `OnPush`).
* [`git-workflow.md`](guidelines/git-workflow.md): Quy trình nhánh `feature/* -> develop -> main`, định danh tài khoản GitHub cá nhân, quy tắc `Co-authored-by` và hợp nhất `Merge commit (--no-ff)`.
* [`references.md`](guidelines/references.md): Danh mục 55 nguồn tài liệu tham khảo học thuật, tiêu chuẩn quốc tế (ISO/IEC 25010, WCAG 2.1, OWASP ASVS, Brooke SUS) và tài liệu kỹ thuật chính thức.

---

## 6. HỒ SƠ PHỐI HỢP NHÓM & ĐẶC TẢ PHÂN HỆ (`TEAM WORKSPACE`)

Thư mục: [`docs/team/`](team/)

* [`team/README.md`](team/README.md) & [`ROADMAP-CHI-TIET-3-THANH-VIEN.md`](team/ROADMAP-CHI-TIET-3-THANH-VIEN.md): Tổng quan phân công và lộ trình phát triển song song của 3 thành viên.
* Kế hoạch chi tiết theo tuần: [`Tuần 2`](team/KE-HOACH-CHI-TIET-TUAN-2.md) · [`Tuần 3`](team/KE-HOACH-CHI-TIET-TUAN-3.md) · [`Tuần 4`](team/KE-HOACH-CHI-TIET-TUAN-4.md) · [`Tuần 7`](team/KE-HOACH-CHI-TIET-TUAN-7.md) · [`Tuần 8`](team/KE-HOACH-CHI-TIET-TUAN-8.md) · [`Tuần 9`](team/KE-HOACH-CHI-TIET-TUAN-9.md) · [`Tuần 10`](team/KE-HOACH-CHI-TIET-TUAN-10.md).
* [`task-board.md`](team/task-board.md) & [`review-checklist.md`](team/review-checklist.md): Bảng theo dõi đầu việc và danh mục kiểm tra chéo trước khi gộp Pull Request.
* **Đặc tả mô-đun vận hành ([`docs/team/modules/`](team/modules/)):**
  * [`property-policies.md`](team/modules/property-policies.md): Phân hệ chính sách phụ thu và quy định nhận/trả phòng cấp chi nhánh.
  * [`staff-management.md`](team/modules/staff-management.md): Phân hệ quản lý nhân sự và gán vai trò đa chi nhánh.

---

## 7. NHẬT KÝ SỬ DỤNG AI, KẾ HOẠCH KIỂM THỬ & ĐỐI CHIẾU HỆ THỐNG CŨ

* [`ai-usage-log/ai-usage-log.md`](ai-usage-log/ai-usage-log.md): Sổ tổng hợp nhật ký sử dụng AI toàn đồ án (Tuần 01 - Tuần 10), bảng mục lục khai báo AI từng tuần và 11 ca phát hiện, sửa lỗi mã AI thực tế kèm SHA commit đã hợp nhất.
* [`test-plan/01-test-strategy.md`](test-plan/01-test-strategy.md): Chiến lược kiểm thử tự động đa tầng (`1.119` Backend xUnit trên PostgreSQL 17 thật, `1.186` Frontend Vitest trên `91` tệp kiểm thử (`85` `.spec.ts` + `6` `.test.ts`), `17` kịch bản Playwright E2E trên `3` tệp spec, `3` kịch bản tải `k6` và bộ Bruno API).
* [`legacy-analysis/TONG-HOP-NGHIEP-VU-TU-DU-AN-CU.md`](legacy-analysis/TONG-HOP-NGHIEP-VU-TU-DU-AN-CU.md): Tổng hợp nghiệp vụ khách sạn cốt lõi và điểm khác biệt khi tái thiết kế sang kiến trúc Multi-Tenant SaaS v2.

---

## 8. TÀI NGUYÊN NGHIỆP VỤ THAM CHIẾU (`RESOURCES & DATA`)

Thư mục: [`docs/resources/`](resources/)

Danh mục hành chính hai cấp lấy từ [Cục Thống kê](https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx) với `DenNgay=02/01/2027`.

* [`DMTinhThanh_2Cap.csv`](resources/DMTinhThanh_2Cap.csv) chứa 25 tỉnh và 9 thành phố trực thuộc trung ương từ `DanhMucTinh`.
* [`DMXaPhuong_2Cap.csv`](resources/DMXaPhuong_2Cap.csv) chứa 3.321 đơn vị từ `DanhMucPhuongXa`, gồm 2.599 xã, 709 phường và 13 đặc khu. Mỗi dòng liên kết trực tiếp với tỉnh/thành qua `MaTinh`.

Khi cập nhật, giữ mã tỉnh và mã cấp xã ở dạng chuỗi 2 và 5 chữ số, chuẩn hóa tên theo Unicode NFC và bỏ khoảng trắng thừa. Đồng bộ hai tệp với bản nhúng trong `backend/src/HotelSaas.Infrastructure/Resources/Locations/` và tên tỉnh/thành dự phòng trên giao diện. Sau khi build lại API, đối chiếu `GET /api/locations/provinces` và `GET /api/locations/provinces/{provinceCode}/wards` theo mã, tên, loại và tỉnh/thành trực thuộc.
