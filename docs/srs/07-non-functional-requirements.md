# Yêu cầu Phi Chức năng Định lượng (Non-Functional Requirements)

> **Tài liệu:** `SRS-07` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ ngưỡng kiểm định thực tế tại `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (`>= 5` nhóm yêu cầu phi chức năng có ràng buộc định lượng đo kiểm được)

---

## Tổng quan

Tài liệu này quy định **9 nhóm yêu cầu phi chức năng (`NFR-01` - `NFR-09`)** với ngưỡng định lượng cụ thể và công cụ đo thực tế đang vận hành trên CI/CD cùng môi trường Staging (`https://luxustay.duckdns.org`).

---

## `NFR-01`: Hiệu năng Phản hồi (`Performance`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Công cụ & Kết quả kiểm chứng thực tế (Tuần 10) |
| :--- | :--- | :--- |
| API Tìm kiếm cơ sở lưu trú (`GET /api/public/properties`) ở tải chuẩn `50 VUs` | `P95 <= 300 ms`, `0%` lỗi HTTP `5xx` | `k6` (`public-search.k6.js` profile `load`): đạt `P95 = 106,47 ms` trên Staging (`d2bec82`) |
| API Danh mục 34 Tỉnh/Thành (`GET /api/locations/provinces`) ở tải cao `100 VUs` | `P95 < 200 ms` và **`P99 < 400 ms`** | `k6` (`public-search.k6.js` profile `stress`): sau cache byte UTF-8 đạt `P95 = 54,09 ms`, **`P99 = 213,66 ms`** (giảm từ `488,31 ms`) |
| Kết nối thời gian thực SignalR `NotificationHub` (`/hubs/notifications`) | `Negotiate P95 < 100 ms`, `JoinProperty P95 < 200 ms` | `k6` (`signalr-hub.k6.js`): smoke Staging đạt `41,46 ms` và `95,89 ms` |
| Xử lý callback đối soát thanh toán (Webhook / IPN Sandbox) | `P95 < 300 ms`, `0%` lỗi HTTP `5xx` | `k6` (`vnpay-checkout-ipn.k6.js`) & giám sát Prometheus/Loki |

---

## `NFR-02`: Khả năng Chịu tải & Mở rộng (`Scalability`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Phương pháp kiểm chứng |
| :--- | :--- | :--- |
| Tải người dùng ảo đồng thời (Load / Stress) | Chịu tải ổn định ở `50 VUs` (`6 phút`) và `100 VUs` (`5 phút`) không sập tiến trình | Thực thi kịch bản `k6` trực tiếp hướng vào Staging VPS |
| Đa doanh nghiệp & Đa chi nhánh trên cùng cụm DB | Hỗ trợ `>= 20` doanh nghiệp hoạt động song song trên một schema PostgreSQL 17 chung | Chỉ mục tổ hợp `(TenantId, PropertyId, ...)` và Global Query Filters |
| Tối ưu đọc dữ liệu danh mục tĩnh tần suất cao | Không truy vấn lặp đĩa/JSON tuần tự hóa lại trên mỗi request | Lưu đệm mảng byte UTF-8 trong bộ nhớ tiến trình (`LocationsController`) |

---

## `NFR-03`: An toàn Bảo mật & Cô lập Dữ liệu (`Security`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Cơ chế kỹ thuật & Công cụ xác thực |
| :--- | :--- | :--- |
| Cách ly dữ liệu Đa doanh nghiệp & Đa chi nhánh | `100%` truy cập chéo trái quyền bị từ chối (`401`/`403`/`404`), `0` bản ghi rò rỉ | `CrossBranchSecurityE2ETests`, `114` RBAC Matrix tests, SignalR `JoinProperty` guard |
| Quản trị Zero-Trust cấp Nền tảng (`D24`) | `SuperAdmin` không đọc được dữ liệu vận hành nếu không có `SupportAccessGrant` hợp lệ | Middleware thẩm định grant còn hạn (`<= 8h`) + ghi vết `SupportAuditLog` |
| Giới hạn tần suất chống lạm dụng (`Rate Limiting`) | **`120 req/phút/IP`** trên nhóm API tìm kiếm công khai; trả mã chuẩn `HTTP 429` khi vượt ngưỡng | ASP.NET Core Rate Limiting Middleware (phân tách rõ `HTTP 200` và `HTTP 429` khi đo `k6`) |
| Chống vét cạn mật khẩu & Bảo vệ phiên đăng nhập | Băm mật khẩu `BCrypt`; sai `5` lần khóa `15 phút`; xoay vòng `RefreshToken` | `TokenStorageService` theo chế độ `rememberMe`, kiểm thử `AuthGoiAUpgradeTests` |
| Xác thực tích hợp ngoài (Firebase & SePay) | Xác minh chữ ký RS256 ID Token; so khớp khóa SePay hằng thời gian | Firebase Admin SDK + **JWKS RS256 fallback**; `CryptographicOperations.FixedTimeEquals` |
| Bề mặt phơi nhiễm hạ tầng & Lỗ hổng phụ thuộc | `/metrics` và `/swagger*` trả **`HTTP 403`** từ Internet; `0` secret trong Git; `0` lỗi npm `Critical` / NuGet `High` | Cấu hình `Caddyfile`, cổng quét `gitleaks` fail-closed trên CI, `npm audit`, vá `NU1903` |
| Che giấu dữ liệu nhạy cảm trên UI & Log | `0` lần lộ mã PIN khóa phòng dạng rõ trên nhật ký/danh sách; che số CCCD | Trường `MaskedPin` (`******`) trong `SmartLockAccessLog`, che CCCD dạng `********1234` |

---

## `NFR-04`: Tính Sẵn sàng, Giám sát & Phục hồi (`Availability & Observability`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Cơ chế vận hành thực tế trên VPS |
| :--- | :--- | :--- |
| Cổng kiểm tra sức khỏe tự động (`Health Probes`) | `/health`, `/health/ready` và `/grafana/api/health` trả `HTTP 200` trong `< 5 giây` | Cổng kiểm chứng 6 bước tự động sau mỗi lần chạy workflow `cd-vps.yml` |
| Giám sát tập trung & Truy vết lỗi (`Observability`) | Thu thập metrics, nhật ký cấu trúc JSON gắn `CorrelationId` và bảng điều khiển trực quan | Cụm **PLG Stack** nội bộ gồm `Prometheus + Loki + Promtail + Grafana` và `/platform-monitoring` |
| Quay lui phiên bản & Sao lưu dữ liệu (`Rollback & Backup`) | Hỗ trợ quay lui nhanh về image tag liền trước (`--rollback`) và sao lưu/phục hồi PostgreSQL | Kịch bản `deploy.sh --rollback` cùng quy trình `pg_dump` / `pg_restore` |

---

## `NFR-05`: Khả năng Sử dụng & Tốc độ Thao tác Nghiệp vụ (`Usability`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Phương pháp đo kiểm nghiệm thu |
| :--- | :--- | :--- |
| Thời gian tìm kiếm đến giữ phòng thành công B2C (`KPI-01` / `M01`) | `<= 3 phút` (`180 giây`) mỗi lượt | Bấm giờ trực tiếp với người dùng thực tế trên Staging (`>= 10` lượt) |
| Thời gian Nhận phòng / Trả phòng tại quầy (`KPI-02` / `M02`) | `<= 2 phút` (`120 giây`) cho riêng từng thao tác Check-in và Check-out | Bấm giờ phiên UAT vai trò Lễ tân trên Staging |
| Tỷ lệ hoàn thành tác vụ UAT đa vai trò (`M04`) | `>= 85%` tác vụ hoàn thành đúng trên 4 vai trò (Khách, Lễ tân, Thu ngân, Buồng phòng) | Bộ kịch bản UAT vận hành & đặt phòng B2C trên Staging |
| Điểm khảo sát Khả năng Sử dụng Hệ thống (`SUS` / `M05`) | Trung bình **`>= 68 / 100`** (mục tiêu hướng tới `>= 80 / 100`) | Khảo sát 10 câu chuẩn Brooke (1996) với `>= 10` người dùng thực tế độc lập |

---

## `NFR-06`: Khả năng Tiếp cận & Tương thích Thiết bị (`Accessibility & Responsive`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Công cụ & Kết quả kiểm chứng |
| :--- | :--- | :--- |
| Tuân thủ tiêu chuẩn tiếp cận Web | Đạt chuẩn **WCAG 2.1 Level AA** trên tập màn hình trọng tâm được kiểm định | Quét tự động bằng **`axe-core`** (`docs/reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md`) |
| Độ tương phản màu chữ & Huy hiệu trạng thái | `>= 4,5:1` cho văn bản thường (WCAG 1.4.3) | Đã nâng huy hiệu sang `bg-emerald-700` (`5,48:1`) và chữ phụ lên `text-slate-600` (`7,1:1`) |
| Tiêu đề trang, Nhãn ARIA & Vùng chạm cảm ứng | Mỗi tuyến có `title` riêng (WCAG 2.4.2), `aria-label` khớp nhãn hiển thị (2.5.3), nút `>= 44x44px` | Đã kiểm thử bằng Vitest (`app.routes.spec.ts`, `rooms.page.spec.ts`) và Playwright |
| Hiển thị trên màn hình di động nhỏ (`375x812`) | **`0px` tràn ngang** trên 6 màn hình vận hành và cổng đặt phòng B2C | Kiểm thử tự động kích thước khung nhìn `375x812` trên cả Local và Staging |

---

## `NFR-07`: Đa ngôn ngữ & Bản địa hóa Việt Nam (`Internationalization & Localization`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Hiện thực kỹ thuật |
| :--- | :--- | :--- |
| Ngôn ngữ giao diện hỗ trợ | Song ngữ **Tiếng Việt (`vi`)** và **Tiếng Anh (`en`)**, chuyển đổi tức thì không tải lại trang | `I18nService` xây dựng bằng Angular Signals + `TranslatePipe` (`22/22` bài test đối xứng khóa dịch) |
| Chuẩn tiền tệ & Múi giờ kinh doanh (`D11`) | Duy nhất tiền tệ **`VND (₫)`** làm tròn `1 đồng`; múi giờ chuẩn **`Asia/Ho_Chi_Minh`** | `VndCurrencyPipe`, `BusinessDatePipe` và chuẩn hóa ngày nghiệp vụ tại Backend |
| Địa giới hành chính & Tìm kiếm tiếng Việt | Hỗ trợ tìm kiếm có dấu và không dấu trong danh mục hai cấp gồm **34 tỉnh/thành** và **3.321 đơn vị cấp xã** | Bộ dữ liệu CSV nhúng trong `HotelSaas.Infrastructure` + chuẩn hóa bỏ dấu tiếng Việt |

---

## `NFR-08`: Khả năng Bảo trì & Chất lượng Mã nguồn (`Maintainability`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Công cụ kiểm soát trên CI Pipeline |
| :--- | :--- | :--- |
| Biên dịch sạch không cảnh báo | `0` Build Errors, `0` Build Warnings trên cả `.NET 10` và `Angular 22` | `dotnet build --verbosity minimal` & `npm --prefix frontend run build` (`ci.yml`) |
| Độ bao phủ kiểm thử phân hệ lõi (`M18`) | **`>= 70%`** Line Coverage trên 4 nhóm lõi (`Booking`, `Pricing`, `Payments/Refunds`, `Isolation/RBAC`) | **Coverlet** (`XPlat Code Coverage` Cobertura) cho Backend và **Vitest V8 Coverage** cho Frontend |
| Quản lý lịch sử mã nguồn minh bạch | `100%` thay đổi qua Pull Request có CI xanh, gộp nhánh bằng `Merge commit (--no-ff)` | Quy tắc nhánh GitHub + kiểm toán `git shortlog --no-merges` theo tài khoản cá nhân |

---

## `NFR-09`: Độ Tin cậy, Đồng thời & Chịu lỗi (`Reliability`)

| Chỉ số đo | Ngưỡng ràng buộc cam kết | Bằng chứng kiểm thử tự động |
| :--- | :--- | :--- |
| Chống đặt trùng phòng đồng thời (`M14`) | `0` trường hợp hai đơn cùng giữ hoặc đặt trùng một phòng vật lý trong cùng khung giờ + đệm 30 phút | Kiểm thử đồng thời đa luồng trên PostgreSQL 17 thật với `pg_advisory_xact_lock` |
| Chống thu trùng & Chi hoàn tiền kép (`M14`, `D23`) | `0` bản ghi cộng tiền lặp khi gọi lại Webhook/IPN; `0` lần duyệt hoàn tiền kép khi gửi song song | `75/75` bài kiểm thử IPN/SePay idempotency và `15/15` bài kiểm thử đồng thời hoàn tiền `D23` |
| Suy giảm nhẹ nhàng khi dịch vụ AI lỗi (`M16`) | `100%` yêu cầu AI trả về kết quả dự phòng (`rule-fallback`) hợp lệ khi Gemini API không phản hồi | Unit test & smoke test kiểm chứng nhánh `isFallback` trên `GeminiAiClient` |

---

## Ma trận Truy vết `NFR -> Công cụ Kiểm chứng Thực tế`

| Mã NFR | Nhóm chất lượng (ISO/IEC 25010) | Bộ công cụ đo kiểm trong dự án |
| :---: | :--- | :--- |
| `NFR-01`, `NFR-02` | Hiệu năng & Chịu tải | `k6` (`public-search.k6.js`, `signalr-hub.k6.js`, `vnpay-checkout-ipn.k6.js`), Prometheus, Grafana |
| `NFR-03` | Bảo mật & Cô lập dữ liệu | `xUnit` Security/RBAC Suite, `gitleaks`, `npm audit`, NuGet Audit, Caddyfile edge rules, OWASP ZAP |
| `NFR-04` | Tính sẵn sàng & Giám sát | Cụm `Prometheus + Loki + Promtail + Grafana`, GitHub Actions `cd-vps.yml`, `deploy.sh --rollback` |
| `NFR-05` | Tính khả dụng người dùng | Phiên bấm giờ UAT đa vai trò trên Staging & Bảng khảo sát `SUS` 10 câu (Brooke, 1996) |
| `NFR-06` | Khả năng tiếp cận & Đáp ứng | `axe-core`, Playwright E2E viewport `375x812`, Vitest route/ARIA regression specs |
| `NFR-07` | Đa ngôn ngữ & Bản địa hóa | Vitest `i18n.service.spec.ts`, kiểm thử E2E chuyển đổi `VI/EN`, kiểm thử danh mục 34 tỉnh/thành |
| `NFR-08`, `NFR-09` | Bảo trì & Độ tin cậy | GitHub Actions `ci.yml` (`1.119` xUnit + `1.186` Vitest), Coverlet, Vitest V8, Bruno API |

---

*Tài liệu này thuộc bộ hồ sơ Đặc tả Yêu cầu Phần mềm (SRS), phục vụ Tiêu chí Rubric `TC2.1` Mức 5 và `TC2.5`.*
