**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 07 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 19/11/2026 – 24/11/2026 *(kèm đối soát khắc phục 3 góp ý Tuần 06 đến ngày 30/11/2026)*  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo Tuần 07:** `develop` [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), `main` [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d) ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29) & [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30))

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Hoàn Tất 3 Yêu Cầu Của GVHD Từ Nhận Xét Tuần 06

Sau buổi báo cáo Tuần 06, nhóm nhận được ba góp ý từ giảng viên hướng dẫn liên quan đến việc ghi nhận đóng góp của từng thành viên trên GitHub, cấu hình bảo mật trên máy chủ và sự chênh lệch số lượng bài kiểm thử giữa các báo cáo.

### 1.1. Việc 1 — Giải trình phân công Tuần 5–6 (`02/11–18/11`) & quy chuẩn commit từ Tuần 7

Trong Tuần 05 và Tuần 06, các thành viên thực hiện công việc theo từng phân hệ được giao. Tuy nhiên, trong quá trình tích hợp mã nguồn, một số thay đổi được nhóm trưởng tổng hợp và commit chung nên lịch sử trên GitHub chưa thể hiện đầy đủ phần đóng góp của từng thành viên.

Nhóm đã thống kê lại số lượng commit từ ngày 02/11/2026 đến ngày 18/11/2026 tại mốc `369537f` trên nhánh `develop`, không tính các merge commit.

| Thành viên | Số lượng commit | Nội dung chính |
| :--- | :---: | :--- |
| Ngô Võ Tuấn An | 71 | Kiến trúc, xác thực, bảo mật, hạ tầng, tích hợp mã nguồn và tài liệu. |
| Nguyễn Khôi Nguyên | 4 | 2 commit mã nguồn và 2 commit báo cáo. |
| Trần Trọng Tân | 17 | 2 commit mã nguồn, kiểm thử và 15 commit tài liệu, báo cáo. |

Bảng phân định rõ **ai thực hiện** và **phần nào Tuấn An đã commit hộ / gộp batch trong Tuần 5–6**:

Để làm rõ phần công việc của từng thành viên, nhóm đã đối chiếu các nhiệm vụ được phân công với những thay đổi trên GitHub.

| Hạng mục | Thành viên phụ trách | Minh chứng GitHub | Nội dung thực hiện |
| :--- | :--- | :--- | :--- |
| Xuất hóa đơn PDF, mã QR và bộ lọc báo cáo | Nguyễn Khôi Nguyên | [`4983182`](https://github.com/GinNgo/hotel-saas-v2/commit/4983182), [`96a559a`](https://github.com/GinNgo/hotel-saas-v2/commit/96a559a) | Triển khai chức năng xuất báo cáo Excel/PDF từ cuối Tuần 04, tiếp tục bổ sung mã QR trên hóa đơn và bộ lọc báo cáo trong Tuần 05. |
| Kiểm thử tải k6 và phân quyền báo cáo | Nguyễn Khôi Nguyên, Ngô Võ Tuấn An | [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a), [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) | Các thay đổi trong Tuần 06 được tích hợp dưới tên An. Sang Tuần 07, Nguyên tiếp tục hoàn thiện kịch bản k6 và phân quyền báo cáo trên tài khoản cá nhân. |
| Hoàn tiền D23, SignalR và kiểm thử E2E | Trần Trọng Tân | [`1e82fb1`](https://github.com/GinNgo/hotel-saas-v2/commit/1e82fb1), [`f74bb52`](https://github.com/GinNgo/hotel-saas-v2/commit/f74bb52) | Tân triển khai nghiệp vụ hoàn tiền, thông báo thời gian thực và bổ sung kiểm thử đồng thời. An hỗ trợ sửa lỗi kiểm thử liên quan đến mốc chuyển ca 22:00 tại commit [`48184cc`](https://github.com/GinNgo/hotel-saas-v2/commit/48184cc). |
| Kiểm thử bảo mật chéo chi nhánh và Bruno | Trần Trọng Tân, Ngô Võ Tuấn An | [`807a3ae`](https://github.com/GinNgo/hotel-saas-v2/commit/807a3ae), [`28dc013`](https://github.com/GinNgo/hotel-saas-v2/commit/28dc013), [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a) | Tân thực hiện phần kiểm thử trên nhánh cá nhân. Các thay đổi liên quan đến HTTP E2E và Bruno trên nhánh chung được ghi nhận dưới tên An. |
| Xác thực, kiến trúc, bảo mật và hạ tầng | Ngô Võ Tuấn An | [`57586f1`](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1), [`ec05c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b), [`55b6c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b), [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207) | Triển khai xác thực, phân quyền, nhật ký kiểm toán, hệ thống giám sát và cấu hình máy chủ. |

Qua góp ý của giảng viên, nhóm nhận thấy cần cải thiện cách quản lý mã nguồn để việc theo dõi tiến độ và đánh giá đóng góp cá nhân được rõ ràng hơn.

Từ Tuần 07, nhóm thống nhất:

- Mỗi thành viên thực hiện công việc trên nhánh cá nhân và sử dụng đúng thông tin tài khoản GitHub.
- Chủ động commit, push và tạo Pull Request cho phần công việc được giao.
- Khi nhiều thành viên cùng thực hiện một nội dung, sử dụng `Co-authored-by` để ghi nhận đóng góp.
- Nhóm trưởng chịu trách nhiệm rà soát và tích hợp mã nguồn vào nhánh chung.

Chi tiết nội dung giải trình được trình bày tại [GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md).

### 1.2. Khắc phục cấu hình bảo mật trên máy chủ

Theo góp ý của giảng viên, nhóm kiểm tra lại hai đường dẫn `/metrics` và `/swagger` trên môi trường triển khai. Kết quả cho thấy các đường dẫn này vẫn trả về HTTP 200 do yêu cầu được chuyển đến giao diện frontend thay vì bị chặn tại Caddy.

Nguyên nhân là cấu hình Caddy trên VPS chưa được đồng bộ đầy đủ trong quá trình triển khai. Nhóm đã điều chỉnh script `deploy/vps-rolling-update.sh` và bổ sung khối `handle` để trả về HTTP 403 khi truy cập các đường dẫn nội bộ.

Thay đổi được tích hợp qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) và triển khai lên VPS ngày 30/11/2026.

**Kết quả kiểm tra trước và sau khi sửa do nhóm ghi nhận:**

| Đường dẫn | Trước khi sửa | Sau khi sửa |
| :--- | :---: | :---: |
| `/metrics` | HTTP 200 (Frontend) | HTTP 403 |
| `/swagger` | HTTP 200 (Frontend) | HTTP 403 |
| `/swagger/index.html` | HTTP 200 (Frontend) | HTTP 403 |
| `/api/metrics` | HTTP 401 | HTTP 401 |
| `/api/swagger` | HTTP 401 | HTTP 401 |
| `/health` | HTTP 200 | HTTP 200 |
| `/health/ready` | HTTP 200 | HTTP 200 |

Sau khi điều chỉnh, các đường dẫn cần bảo vệ đã trả về mã HTTP phù hợp. Các endpoint kiểm tra tình trạng hệ thống vẫn hoạt động bình thường.

**Minh chứng:**

- [Commit 4fe77be](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be).
- [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [Commit triển khai a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).
- [Kết quả triển khai VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).
### 1.3. Đối chiếu số lượng bài kiểm thử

Trong các báo cáo trước, nhóm chưa ghi rõ phiên bản mã nguồn tương ứng với từng kết quả kiểm thử. Do hệ thống liên tục được bổ sung chức năng và test case, số lượng bài kiểm thử tại các thời điểm không giống nhau.

Nhóm đã tổng hợp lại các kết quả kiểm thử được ghi nhận trong từng giai đoạn như sau:

| Giai đoạn | Mốc mã nguồn hoặc minh chứng | Backend | Frontend |
| :--- | :--- | :--- | :--- |
| Tuần 05 | [PR #22](https://github.com/GinNgo/hotel-saas-v2/pull/22) | 600/600 PASS | 628/628 PASS (51 file) |
| Tuần 06 | [CI Backend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44152640902), [CI Frontend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44169213642) | 633/633 PASS | 640/640 PASS (52 file) |
| Kiểm tra bổ sung ngày 20/11/2026 | [`b5b696c`](https://github.com/GinNgo/hotel-saas-v2/commit/b5b696c) | 682/683, sau khi sửa đạt 683/683 PASS | 831/831 PASS |
| Tuần 07 (24/11/2026) | [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30) | 915/915 PASS | Build thành công, chưa xác định số lượng test chính xác |
| Kiểm tra bổ sung đến ngày 30/11/2026 | Mốc tổng hợp [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), [`a1b1d8d`](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d) | 994/994 PASS | 849/849 PASS (71 file) |

Các số liệu kiểm tra bổ sung được tổng hợp theo kết quả nhóm ghi nhận. Một số kết quả vẫn cần đối chiếu với log gốc để xác định chính xác phiên bản mã nguồn được sử dụng khi chạy kiểm thử.

Kết quả sau ngày 24/11/2026 được bổ sung để phản ánh quá trình khắc phục góp ý của giảng viên, không tính vào tiến độ chính thức của Tuần 07.

Từ các tuần tiếp theo, nhóm sẽ ghi rõ commit SHA, môi trường thực hiện, số lượng test thành công, thất bại và liên kết kết quả kiểm thử trong báo cáo.

---

## 2. Kết Quả Công Việc Tuần 07 (`19/11/2026 – 24/11/2026`)

Trong Tuần 07, nhóm ưu tiên triển khai hoàn thiện **Waves 1–12** và phát hành lên Production/Staging qua **PR #29** & **PR #30**. Các đầu việc lớn trong kế hoạch dự kiến Tuần 07 (`BR-SEC03`, Gemini 2.5 Flash 3-Stage, `InvoicesController`, k6 Staging, Playwright E2E) đã được rà soát và chuyển tiếp sang **Tuần 08** (`KE-HOACH-CHI-TIET-TUAN-8.md`).

### 2.1. Ngô Võ Tuấn An (`24TX810001` — `GinNgo`)

- **Waves 1–8 (`55da312..3ee927d`):** Chuẩn hóa 34 tỉnh/thành – 10.060 xã/phường 2 cấp (`DMTinhThanh_2Cap.csv`, `DMXaPhuong_2Cap.csv`); băm `RefreshToken` SHA-256; xóa SuperAdmin bypass ở `PermissionAuthorizationHandler`; khắc phục IDOR tại `PublicController.CreateHold`; kiểm tra sở hữu `UserId` ở Loyalty/GuestPortal; tái cấu trúc `30` controllers sạch `IApplicationDbContext`; tách bảng giá 4 trường hợp và `NightAuditBackgroundService`; hoàn thiện `/platform-users`, `/platform-tenants`, `SupportAccessGrant`, `SubscriptionQuotaGuard`.
- **Waves 9–10 (`672dc28..0125249`, `a035261`, `67210a5`):** Tích hợp `WebhooksController` (`POST /api/webhooks/sepay`, `ProcessSepayWebhookCommand`, `GetSubscriptionVietQrQuery`, `SepayWebhookTests`); chuyển đăng nhập Google sang Google Identity Services và gỡ Facebook auth cũ; đóng bypass `ConfirmationCode` 6 ký tự trong `GetPrintableInvoiceQueryHandler`; bật `AddRateLimiter`/`UseRateLimiter`; chặn seed dev ở Production (`allowDevPlatformBootstrap`); chặn `dev-mock-token` trên `Release`; bật `gitleaks` blocking trong `.github/workflows/ci.yml`.
- **Wave 11 (`d1fefe1` / `aadf7aa`):** Structured JSON Logging (`RenderedJsonFormatter`), migration `20261123000000_AllowPlatformScopeAuditLogs`, `Wave11AuditCompletenessTests`, Grafana Dashboard tiếng Việt (`hotelsaas-ops-logs-vn.json`) và auto-deploy VPS observability trong `cd-vps.yml`.
- **Wave 12 (`d561630..369537f`):** Migration `20261123120000_AddPerPropertySepayApiKey`, xác thực kép webhook `HMAC-SHA256` (`X-SePay-Signature`) + `Apikey`, chuẩn hóa B2C checkout chỉ dùng VietQR, Cashier SignalR auto-refresh (`payments.page.ts`) và merge **[PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30)** lên `main @ 0ef301d`.

### 2.2. Nguyễn Khôi Nguyên (`24TX810011` — `khoinguyen1310`)

- **Kiểm toán k6 & Bảo mật Báo cáo ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29), commit [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ngày `22/11/2026`):**
  - Gỡ secret VNPay mặc định và `dev-mock-token` ra khỏi các kịch bản k6.
  - Chuẩn hóa cấu hình 3 mức tải `smoke`/`load`/`stress` cho `signalr-hub.k6.js` và `vnpay-checkout-ipn.k6.js`.
  - Siết guard trong `GetGroupAnalyticsQueryHandler.cs` từ chối truy vấn khi thiếu ngữ cảnh property hoặc thiếu cờ `IsTenantWide`.
- **Phần chuyển tiếp sang Tuần 08 (ghi nhận trung thực):** Các hạng mục `InvoicesController`, tối ưu SQL `GetRevenueSummaryQueryHandler`, `public-search.k6.js` và chạy k6 `load`/`stress` trên Staging chưa kịp thực hiện trong Tuần 07 và đã được chuyển thành `GAP-05` / `GAP-06` trong kế hoạch Tuần 08.

### 2.3. Trần Trọng Tân (`24TX810025` — `trantrongtan096`)

- **Chuẩn bị kỹ thuật & rà soát tồn đọng Tuần 07:** Đối chiếu mã nguồn sau Waves 1–12 để chốt đặc tả kỹ thuật và tạo nhánh `origin/feature/tan-week7-playwright-housekeeping-crm` ([`dea8bb8`](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) ngày `26/11`, làm nền trực tiếp cho bản hoàn chỉnh Tuần 08):
  - Xác định `housekeeping.page.ts` còn dùng `setInterval` chưa nối push trực tiếp `NotificationService`.
  - Xác định `GetGuestDirectoryQuery` còn bỏ sót khách không có SĐT và gán cứng `IsBlacklisted = false`.
  - Lập danh sách 10+ luồng Playwright E2E (cập nhật Flow 04 theo VietQR-only & SePay) và ma trận 19 `PermissionFunction` × 6 vai trò để hoàn thiện trong Tuần 08.

---

## 3. Kết Quả Kiểm Thử & Triển Khai Tuần 07

| Hạng mục | Kết quả / Bằng chứng |
| :--- | :--- |
| **Backend Build & Tests** | `dotnet build` **0 Warning / 0 Error**; toàn bộ `SepayWebhookTests`, `GetPrintableInvoiceTests`, `NotificationHubSecurityTests`, `Wave11AuditCompletenessTests`, `ObservabilityMetricsAndLoggingTests` PASS trên CI ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29), [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30)). |
| **Frontend Build & Vitest** | `npm --prefix frontend run build` PASS (`79/79` components `OnPush`, `0` kiểu `any`); sửa race condition `copySepayWebhookUrl` ở `369537f` giúp Vitest PASS 100%. |
| **Triển khai Staging VPS** | [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30) merge `develop -> main` tại `0ef301d`, deploy thành công lên `https://luxustay.duckdns.org`. |
| **Xử lý bổ sung góp ý Tuần 06** | Đã đồng bộ live Caddyfile qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) (`a1b1d8d`, CD run `46390407914`): `/metrics` và `/swagger*` trả `HTTP 403`. |

---

## 4. Khai Báo Sử Dụng AI & Kế Hoạch Chuyển Tiếp Tuần 08

Chi tiết 5 ô khai báo AI và danh mục prompt từng thành viên Tuần 07 được ghi đầy đủ tại:
- [`KHAI-BAO-AI-TUAN-07-DE-TAI-578.md`](KHAI-BAO-AI-TUAN-07-DE-TAI-578.md)

**Tóm tắt kiểm soát AI Tuần 07:**
- **Ngô Võ Tuấn An:** AI từng để lộ nhánh bypass 6 ký tự ở Print Invoice, cấu hình Grafana chưa khóa Scrape 401 và lỗi race microtask trong test `copySepayWebhookUrl`; sinh viên đã tự rà soát, viết test `SepayWebhookTests` / `GetPrintableInvoiceTests` / `Wave11AuditCompletenessTests` và sửa dứt điểm trước khi merge PR #30.
- **Nguyễn Khôi Nguyên:** Rà soát và gỡ bỏ secret/token mock khỏi script k6 do AI sinh trước đó, siết guard multi-tenant ở `GetGroupAnalyticsQueryHandler` (`d86b069`).
- **Trần Trọng Tân:** Đối soát mã nguồn Waves 1–12 để chỉ rõ các điểm UI/test còn thiếu (`housekeeping` SignalR, Guest CRM, Playwright E2E, RBAC Matrix `19×6`), chốt sang nhánh Tuần 08 không sửa `DbContext` hay `SeedData`.

**Chuyển tiếp sang Tuần 08 (`KE-HOACH-CHI-TIET-TUAN-8.md`):** Hoàn tất khóa brute-force `BR-SEC03`, Gemini 2.5 Flash 3-Stage Grounding, CI CVE scan, `InvoicesController` + tối ưu SQL `GroupBy`, `public-search.k6.js` + k6 Staging, Playwright E2E, Housekeeping SignalR, Ma trận RBAC `19×6` và sửa Guest CRM.
