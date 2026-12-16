# NHẬT KÝ LỖI & QUAN SÁT NGOÀI PHẠM VI (OPERATIONS, E2E, I18N & MOBILE) — TUẦN 10
## LuxeStay Cloud — Hotel SaaS Platform v2 (Đề tài 578 — HCMUTE)

> **Sinh viên ghi nhận:** Trần Trọng Tân — MSSV `24TX810025` (`trantrongtan096`)
> **Baseline kiểm thử:** `origin/develop @ 973be449df67e0f9a9edb6db59501944824ab63f`
> **Ngày ghi nhận:** `11/12/2026`
> **Nguyên tắc phạm vi:** Toàn bộ lỗi dưới đây nằm trong `FORBIDDEN FILES` của Tân (`backend/src/**`, `.csproj`, `frontend/src/**`, `.github/workflows/**`). Tân **KHÔNG** tự ý chỉnh sửa mã nguồn ngoài phạm vi; chỉ ghi nhận bằng chứng tái hiện và đề xuất người phụ trách xử lý.

---

## 1. Danh Sách Lỗi & Cảnh Báo Ngoài Phạm Vi

### `BUG-W10-01` — Cold-Boot Crash Khi Khởi Tạo `SeedData` Trên Cơ Sở Dữ Liệu PostgreSQL Rỗng Hoàn Toàn

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **High (P1)** — Chặn việc khởi tạo tự động một database kiểm thử trống hoàn toàn (`CREATE DATABASE` + `dotnet run` với `SkipStartupDatabaseInit=false`) |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** (`Infrastructure/Persistence` & `SeedData`) |
| **Commit / Môi trường phát hiện** | `973be449df67e0f9a9edb6db59501944824ab63f` — Local PostgreSQL 17 (`hotel_saas_dev_week10_e2e` trống) |
| **Vị trí nghi ngờ** | `backend/src/HotelSaas.Infrastructure/Persistence/SeedData.cs:199` và `backend/src/HotelSaas.Infrastructure/Persistence/Interceptors/AuditSaveChangesInterceptor.cs:523` |
| **Điều kiện tái hiện** | 1. Tạo DB PostgreSQL 17 rỗng (`CREATE DATABASE hotel_saas_dev_empty;`).<br>2. Chạy `dotnet run --project backend/src/HotelSaas.WebApi/HotelSaas.WebApi.csproj` với `SkipStartupDatabaseInit=false`. |
| **Expected Result** | `MigrateAsync()` chạy toàn bộ migrations, sau đó `SeedData.SeedDefaultRolesAndPermissions()` chèn 5 system `AccessRoles` (`TenantId = null`) và hoàn tất khởi động ứng dụng bình thường. |
| **Actual Result** | Ứng dụng crash khi gọi `context.SaveChangesAsync()` tại `SeedData.cs:199` với lỗi:<br>`Unhandled exception. HotelSaas.Application.Common.Exceptions.ForbiddenException: Không thể ghi dữ liệu khi thiếu Tenant context.`<br>`at AuditSaveChangesInterceptor.ValidateAndResolveScopeAsync (line 523)` |
| **Phương án khắc phục đề xuất** | Bỏ qua (bypass) yêu cầu Tenant context trong `AuditSaveChangesInterceptor` đối với entity hệ thống cấp platform (`TenantId == null` trên `AccessRole`/`Permission` trong lúc startup seed) hoặc chạy startup seeding với `DbContext` options không gắn `AuditSaveChangesInterceptor` fail-closed cho system roles. |
| **Workaround tạm thời trên Local E2E** | Bootstrap DB tạm `hotel_saas_dev_week10_e2e` từ DB dev cục bộ đã có sẵn system `AccessRoles`, sau đó để EF Core tự áp dụng migration Tuần 9 `20261205102429_AddGuestProfileCashierShiftAndSmartLock`. |

---

### `BUG-W10-02` — Cảnh Báo Bảo Mật NuGet `NU1903` (High Severity) Khi Build Backend

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **Medium/High (Security Advisory)** — Không chặn build (`0 Error(s)`), nhưng sinh `8 Warning(s)` khi `dotnet build` |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** (`GAP-W10-05` — Xử lý lỗ hổng thư viện) |
| **Commit / Môi trường phát hiện** | `973be449df67e0f9a9edb6db59501944824ab63f` — Local `.NET 10.0.401` |
| **Vị trí nghi ngờ** | `HotelSaas.Infrastructure.csproj`, `HotelSaas.WebApi.csproj`, `HotelSaas.Application.Tests.csproj`, `HotelSaas.WebApi.Tests.csproj` |
| **Actual Result** | `warning NU1903: Package 'Microsoft.Bcl.Cryptography' 10.0.2 has a known high severity vulnerability, https://github.com/advisories/GHSA-jhxf-6qff-p2jg` (lặp trên 4 project → 8 warnings tổng cộng). |
| **Phương án khắc phục đề xuất** | Nâng gói `Microsoft.Bcl.Cryptography` (hoặc gói cha kéo theo nó) lên bản vá an toàn không còn `GHSA-jhxf-6qff-p2jg` và chạy lại `dotnet test`. |

---

### `OBS-W10-03` — Auth Rate Limiter (`HTTP 429`) Khi Chạy Nối Tiếp 17 Kịch Bản E2E Từ Cùng 1 IP

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **Low (Test Infrastructure Observation)** — Cơ chế bảo vệ rate limit của Backend hoạt động đúng thiết kế |
| **Người phụ trách đề xuất** | **Trần Trọng Tân** *(đã xử lý lịch sự ở tầng `frontend/e2e/support.ts`)* & **Ngô Võ Tuấn An** *(tham khảo khi chạy full 17 specs trên GitHub Actions runner)* |
| **Mô tả** | Khi 17 kịch bản Playwright chạy liên tiếp trong ~90 giây từ cùng 1 IP (`127.0.0.1` hoặc 1 GitHub Actions runner), tổng số lần gọi `POST /api/auth/login` + `POST /api/auth/switch-context` vượt ngưỡng 1 phút dẫn tới `HTTP 429 Too Many Requests` ở các kịch bản cuối (`W9-04`/`W9-05`). |
| **Xử lý trong phạm vi E2E** | Không tắt hay nới lỏng rate limit Backend; bổ sung cơ chế tôn trọng header `Retry-After` trong `frontend/e2e/support.ts` (`login()`) và khởi tạo listener `console.error` ngay sau khi hoàn tất đăng nhập trong `week9-operations.spec.ts` → đạt `17/17 PASS` ổn định. |

---

### `BUG-W10-03` — Thanh Tiêu Đề `AdminLayout` Mobile (`375×812`) Bị Chồng Nhẹ Giữa Nút Chi Nhánh (`CN-Q1`) Và Nút Chuyển Ngôn Ngữ (`VI`)

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **Low / Medium (Mobile UI Polish)** — Không gây tràn ngang (`scrollWidth = 375px = clientWidth`) và không chặn thao tác chính, nhưng che khuất phần cuối mã chi nhánh `CN-Q1` trên màn hình hẹp `375px` |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** (`AdminLayout` header + `LanguageSwitcherComponent`) |
| **Commit / Môi trường phát hiện** | `973be449df67e0f9a9edb6db59501944824ab63f` — Local Chromium `375×812` (`/housekeeping`, `/guests`, `/rooms`, `/payments`, `/reservations`) |
| **Điều kiện tái hiện** | Đăng nhập tài khoản quản trị (`MANAGER`) trên viewport `375×812` và mở bất kỳ màn hình PMS nào trong `AdminLayout`. |
| **Expected Result** | Nút chọn chi nhánh (`CN-Q1`) và nút chuyển ngôn ngữ (`VI`) hiển thị tách bạch, không chồng lấp lên nhau. |
| **Actual Result** | Nút `VI` chồng nhẹ lên cạnh phải của pill `CN-Q1` (phần `Q1` bị che bởi hộp `VI`). |
| **Minh chứng** | `docs/reports/evidence/week10/e2e-local-14-housekeeping-mobile.png`, `e2e-local-17-guests-mobile.png` |
| **Phương án khắc phục đề xuất** | Thu gọn padding/gap hoặc cho nút chọn chi nhánh `min-w-0 shrink truncate` trong thanh topbar của `AdminLayout` tại breakpoint `< 640px`. |

---

### `OBS-W10-04` — Tài Khoản Seed Staging Lệch Vai Trò Thực Tế (`Seed Account M` & `Seed Account S` Đều Là `OWNER` Trên Tenant 1 Chi Nhánh Riêng)

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **High (Staging E2E & UAT Blocker)** — Chặn kiểm thử `Flow 06`, `Flow 07`, `Flow 08`, `Flow 10`, `Flow 11`, `Flow 12`, `W9-01..W9-05` trên Staging vì không thể dùng `OWNER` để thay thế `MANAGER`/`RECEPTIONIST`/`HOUSEKEEPER` trong kiểm định RBAC và truy cập chéo chi nhánh |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** (phê duyệt Mức 2 để Tân tạo bộ tài khoản E2E tách biệt qua `POST /api/staff` & thêm chi nhánh thứ 2) |
| **Môi trường phát hiện** | Staging `https://luxustay.duckdns.org/` (Audit read-only qua `POST /api/auth/login`, `GET /api/auth/me/memberships`, `GET /api/staff/roles`, `GET /api/staff`, `GET /api/properties` ngày `11/12/2026`) |
| **Thực trạng xác minh** | 1. `Seed Account M` (tên hiển thị `Lê Minh Quản Lý (Manager)`) thực chất mang vai trò **`Hotel Owner` (`OWNER`, `IsTenantWide=True`, `19/19` quyền đầy đủ `127`)** trên Tenant riêng `Saigon Star Boutique Hotel` (`2d90a17a-f10c-4f61-861e-c6f49a74beb8`, chỉ có `1` chi nhánh `MAIN`, `0` dữ liệu nghiệp vụ).<br>2. `Seed Account S` (tên hiển thị `Phạm Thu Hà (Lễ tân CN-Q1)`) thực chất cũng mang vai trò **`Hotel Owner` (`OWNER`, `IsTenantWide=True`, `19/19` quyền đầy đủ `127`)** trên Tenant riêng `Grand Hotel Phú Nhuận` (`af6ab9ee-756f-424b-8ae6-098b0d00b7f4`, chỉ có `1` chi nhánh `MAIN`, `0` dữ liệu nghiệp vụ).<br>3. Cả 4 Tenant có chủ sở hữu trong danh sách đều chỉ có **1 chi nhánh (`MAIN`)** và **1 nhân sự (`OWNER`)**, chưa có `MANAGER`, `RECEPTIONIST`, `HOUSEKEEPER` thật và chưa có `Invoices`, `HousekeepingTasks`, `SmartLockDevices`, hay `CashierShifts` nào.<br>4. `Guest Test` (`STG-GUEST-01`) có `GlobalRole=Customer`, `HasPhone=True`, nhưng `EmailVerified=False` và `PhoneVerified=False` nên chưa đủ điều kiện vượt xác thực Firebase OTP của Flow 03. |
| **Phương án khắc phục đề xuất** | **Không sửa 6 tài khoản cũ và không thay đổi RBAC.** Sau khi xác nhận Mức 2, sử dụng Tenant `Khach San Sai Gon Central Luxury` (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`) + thêm chi nhánh thứ 2 `E2E-W10-B`, sau đó gọi API chính thức `POST /api/staff` để tạo `E2E Manager` (`MANAGER`), `E2E Receptionist` (`RECEPTIONIST`), và `E2E Housekeeper` (`HOUSEKEEPER`). *(Ánh xạ email vận hành chi tiết lưu riêng ngoài Git.)* |

---

### `BUG-W10-04` — Trở Ngại Trong Luồng Xác Nhận Nâng Cấp Thuê Bao Qua `POST /api/subscriptions/payments/{id}/confirm` (Chưa Xác Nhận Nguyên Nhân Gốc)

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **High (Cần điều tra luồng quản trị thuê bao)** — Ảnh hưởng đến khả năng nâng cấp gói thử nghiệm từ `Starter` lên gói cao hơn qua API khi kiểm thử đa chi nhánh (`W8-10`) và tài khoản thứ 4 (`W8-07`) |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** (đối chiếu API contract, chính sách phân quyền và luồng quản trị thuê bao chính thức) |
| **Môi trường phát hiện** | Staging `https://luxustay.duckdns.org/` ngày `11/12/2026` — Tenant `Khach San Sai Gon Central Luxury` (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`), yêu cầu nâng cấp `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945` |
| **Hành vi đúng theo thiết kế nghiệp vụ** | Gói `Starter (Tier 1)` hiện giới hạn tối đa `1` chi nhánh (`1/1`) và `3` nhân viên hoạt động (`3/3`). Khi gọi `POST /api/properties` tạo chi nhánh thứ 2 (`E2E-W10-B`) và `POST /api/staff` tạo tài khoản thứ 4 (`E2E Housekeeper`), hệ thống trả `HTTP 403 ERR_QUOTA_EXCEEDED`. Đây là cơ chế thực thi hạn mức gói cước hoạt động đúng thiết kế hiện tại. |
| **Vấn đề cần điều tra** | Khi thử luồng nâng cấp gói (`POST /api/subscriptions/upgrade` tạo `SubscriptionPaymentId = 609768f8-d5cf-4598-8a08-e2c65f929945`, sau đó gọi `POST /api/subscriptions/payments/{id}/confirm` bằng tài khoản `SuperAdmin`), API trả `HTTP 403 ERR_FORBIDDEN` (`Platform Admin không được phép truy cập trực tiếp dữ liệu nghiệp vụ của khách hàng`). **Nguyên nhân gốc chưa được xác nhận hoàn toàn:** chưa đủ căn cứ khẳng định middleware bảo vệ Tenant có lỗi hay `POST /api/subscriptions/payments/{id}/confirm` có phải là luồng quản trị thuê bao chính thức dành cho `SuperAdmin` hay không. |
| **Trạng thái yêu cầu nâng cấp đã tạo** | Kiểm tra chỉ đọc qua `GET /api/subscriptions/current` lúc `11/12/2026 10:06 +07:00` ghi nhận bản ghi `609768f8-d5cf-4598-8a08-e2c65f929945` đang ở trạng thái **`Pending`** (`targetTier = 2`, `billingCycle = Annual`, `method = VNPay`, `amount = 6.990.000 VND`, `createdAtUtc = 2026-12-11T02:48:06Z`). Không có giao dịch tiền thật; cần nhóm trưởng kiểm tra và xử lý bản ghi này. |
| **Hướng xử lý đề xuất** | Phát hiện trở ngại khi kiểm thử luồng xác nhận nâng cấp thuê bao; cần nhóm trưởng đối chiếu API contract (`SubscriptionsController.cs:125`), chính sách phân quyền và luồng quản trị thuê bao chính thức để xác định nguyên nhân và hướng nâng cấp/đối chiếu hạn mức thực tế cho Tenant kiểm thử. **Không** đề xuất vô hiệu hóa middleware hay bỏ qua cơ chế cách ly Tenant. |

---

### `BUG-W10-05` — Nút SmartLock & Sửa Phòng (`44×44px`) Tràn Ra Ngoài Thẻ Phòng Trên `/rooms` Và Bị Thẻ Kế Bên Che Chặn Click (Gây `W9-03` FAIL Trên Staging)

| Trường thông tin | Chi tiết |
|---|---|
| **Mức độ ảnh hưởng (Severity)** | **High (Functional UI Regression — Chặn mở SmartLock Drawer bằng chuột trên Desktop `1280px`)** |
| **Người phụ trách đề xuất** | **Ngô Võ Tuấn An** / **Nguyễn Khôi Nguyên** (`RoomsPage` + bố cục nút chạm WCAG `min-h-11 min-w-11`) |
| **Môi trường & phạm vi kiểm thử** | Staging `https://luxustay.duckdns.org/rooms` (`1280×800`, Chromium, tài khoản `E2E Manager`, `11/12/2026`). Tái hiện trên cả mã phòng `W10-101` (7 ký tự) lẫn mã phòng tiêu chuẩn `101` (3 ký tự) khi cùng tầng có ≥ 2 phòng. Kết quả `W9-03`: **Local PASS**, **Staging FAIL** (phạm vi kiểm thử SmartLock chỉ ở chế độ mô phỏng `MockVirtual`, chưa kiểm chứng phần cứng thật). |
| **Vị trí nghi ngờ** | `frontend/src/app/features/rooms/rooms.page.ts:360` (trong khối dòng `355–415`): `<button class="flex-1 text-left ...">` không có `min-w-0` trong lưới `xl:grid-cols-6` kết hợp 2 nút `min-h-11 min-w-11` (`44×44px` mỗi nút). |
| **Điều kiện tái hiện** | Đăng nhập `MANAGER`, mở `/rooms` khi tầng 1 có từ 2 phòng trở lên (VD: `101`, `W10-101..W10-104`) ở viewport `1280×720` hoặc `1280×800`, sau đó bấm nút `[data-testid="room-smartlock-btn"]` ở thẻ phòng đầu tiên. |
| **Expected Result** | Nút biểu tượng khóa SmartLock nằm gọn trong thẻ phòng và mở được SmartLock Drawer khi người dùng bấm. |
| **Actual Result** | Khối 2 nút SmartLock + Edit tràn khỏi mép phải thẻ phòng và nằm chồng dưới thẻ kế bên; Playwright `W9-03` timeout `15s` với lỗi `<span> W10-102 / W10-101 </span> subtree intercepts pointer events`. Kiểm tra chẩn đoán riêng trên thẻ ngoài cùng bên phải (`W10-104`, không bị thẻ kế bên che) cho thấy API SmartLock Upsert (`MockVirtual`) trả `HTTP 200`; kết quả E2E `W9-03` trên Staging vẫn giữ nguyên là **FAIL**. |
| **Minh chứng** | `docs/reports/evidence/week10/e2e-staging-09-w9-smartlock-bug-w10-05.png`, `docs/reports/evidence/week10/e2e-staging-10-w9-smartlock-drawer-diagnostic.png` |
| **Hướng sửa đề xuất** | Xem xét bổ sung `min-w-0` kết hợp điều chỉnh flex sizing, mật độ cột lưới (`xl:grid-cols-6`) hoặc bố trí hàng nút thao tác `44×44px` riêng trong thẻ phòng để vẫn đạt vùng chạm WCAG 2.1 AA mà không tràn viền; cần kiểm thử lại trên Desktop (`1280px`) và Mobile (`375px`) sau khi chỉnh sửa vì chỉ thêm `min-w-0` có thể chưa đủ nếu chiều rộng thẻ vẫn hẹp hơn tổng kích thước 2 nút. |

---

## 2. Kết Quả Audit Đa Ngôn Ngữ (VI → EN) & Responsive Mobile (`375×812`) — Phase 11

Thực hiện tự động bằng Chromium thật trên Local Stack (`11/12/2026`, tài khoản `MANAGER` cho các trang nội bộ + khách công khai `/booking`):

| Route | Chuyển sang tiếng Anh (`EN`) | Số raw i18n key bị lộ (`operations.*`, `core.*`, ...) | Tràn ngang Desktop EN | Tràn ngang Mobile VI `375×812` (`scrollWidth / clientWidth`) | Đánh giá |
|---|:---:|---:|---:|---|---|
| `/housekeeping` | Có (`app-language-switcher`) | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |
| `/rooms` | Có | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |
| `/payments` | Có | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |
| `/guests` | Có | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |
| `/reservations` | Có | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |
| `/booking` | Có | `0` | `0px` | `375 / 375` (`0px`) | **PASS** |

> **Giới hạn kiểm định:** Đây là kiểm tra thực tế ở phạm vi vận hành (chuyển ngôn ngữ VI/EN, không lộ raw key, không tràn ngang `0px`, không HTTP 403 ngoài dự kiến, nút/modal tương tác tốt trong 17 kịch bản Playwright). **Không** thay thế cho đợt kiểm định chuyên sâu WCAG 2.1 AA do Nguyễn Khôi Nguyên phụ trách (`docs/reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md`).
