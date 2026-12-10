**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KẾ HOẠCH CHI TIẾT TUẦN 10 – HOTEL SAAS PLATFORM V2

## Hoàn thiện kiểm thử, nghiệm thu nghiệp vụ, bảo mật và chuẩn bị phiên bản v2.0

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**Tên hệ thống:** LuxeStay Cloud  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Báo cáo tham chiếu:** [Báo cáo tiến độ Tuần 09](../reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md).

Trong Tuần 10, nhóm tập trung hoàn thiện những nội dung chưa được nghiệm thu trong Tuần 09, kiểm thử hồi quy hệ thống, kiểm chứng các nghiệp vụ trên Staging, cải thiện hiệu năng và bảo mật, đồng thời chuẩn bị tài liệu phục vụ bảo vệ đề tài.

Các chức năng đã hoàn thành trong những tuần trước được giữ ổn định. Việc bổ sung hoặc thay đổi chức năng ngoài kế hoạch chỉ được thực hiện khi cần xử lý lỗi ảnh hưởng đến quá trình nghiệm thu và đã thống nhất với nhóm trưởng.

---

## 1. Mốc mã nguồn và kết quả thực hiện Tuần 09

### 1.1. Mốc mã nguồn tham chiếu

| Hạng mục | Thông tin |
| :--- | :--- |
| Mốc chốt mã nguồn Tuần 09 | `develop @ 283ec09` |
| Mốc triển khai Tuần 09 | `main @ 82fd642` |
| Pull Request triển khai | [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) |
| CI Run | [48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) |
| CD Run | [48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) |
| Backend Tests | 1.074/1.074 PASS |
| Frontend Vitest | 955/955 PASS trên 81 file |
| Triển khai VPS | 3/3 job thành công |
| Kiểm tra npm audit | Không còn lỗ hổng mức Critical tại mốc kiểm tra Tuần 09 |
| Nhánh giao diện thử nghiệm | `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`, chưa tích hợp vào `develop` |

Theo kết quả kiểm tra của nhóm ngày 09/12/2026, ba API AI trên Staging sử dụng model `gemini-3.5-flash-lite` và trả về `isFallback: false`.

Các commit trên là mốc tham chiếu của Tuần 09, không phải khẳng định đây là commit mới nhất của các nhánh tại thời điểm bắt đầu Tuần 10.

Trước khi triển khai, mỗi thành viên cần đồng bộ `origin/develop`, kiểm tra các thay đổi mới và ghi nhận commit thực tế dùng làm mốc bắt đầu công việc.

### 1.2. Danh sách thành viên và nhánh làm việc

| STT | Họ và tên | MSSV | GitHub | Vai trò Tuần 10 |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An | 24TX810001 | `GinNgo` | Chuẩn bị môi trường Staging, CI/CD, bảo mật, sao lưu và khôi phục, chuẩn bị phiên bản v2.0. |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | `khoinguyen1310` | Tối ưu hiệu năng, kiểm thử tải k6, nghiệm thu tài chính, WCAG 2.1 AA và khảo sát SUS. |
| 3 | Trần Trọng Tân | 24TX810025 | `trantrongtan096` | Hoàn thiện Playwright E2E, nghiệm thu nghiệp vụ vận hành, đo KPI và khảo sát SUS. |

| Thành viên | Nhánh làm việc Tuần 10 |
| :--- | :--- |
| An | `feature/an-week10-security-dr-demo` |
| Nguyên | `feature/nguyen-week10-k6-invoice-wcag-sus` |
| Tân | `feature/tan-week10-e2e-staging-uat-sus` |

---

## 2. Đối chiếu các nội dung đã triển khai trong Tuần 09

Những nội dung dưới đây đã được tích hợp vào mã nguồn chung. Tuần 10 tập trung kiểm chứng, khắc phục lỗi phát sinh và hoàn thiện nghiệm thu, không triển khai lại từ đầu.

| Hạng mục | Kết quả Tuần 09 | Định hướng Tuần 10 |
| :--- | :--- | :--- |
| Cấu trúc cơ sở dữ liệu nền tảng | Bốn thực thể `GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`; ba enum; bốn cấu hình EF Core và migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`. | Giữ ổn định cấu trúc cơ sở dữ liệu, chỉ thay đổi khi phát hiện lỗi cần thiết và được thống nhất. |
| Đa ngôn ngữ Việt/Anh | `I18nService`, `TranslatePipe`, `LanguageSwitcherComponent` và ba cặp từ điển `core`, `catalog-reports`, `operations`. | Rà soát lỗi dịch và nội dung hiển thị trong quá trình UAT/E2E. Không đồng nhất sự tương ứng giữa khóa dịch với độ phủ dịch thuật toàn bộ hệ thống. |
| Quản lý ca thu ngân | `CashierShiftsController`, các thành phần CQRS, Service và giao diện `/payments`. | Kiểm chứng mở ca, thu tiền, hoàn tiền, đóng ca và đối soát cuối ca. |
| Quản lý hồ sơ khách hàng | `GuestsController`, bảng `GuestProfiles` và giao diện `/guests`. | Kiểm chứng cập nhật hồ sơ, trạng thái VIP, danh sách đen và bảo vệ thông tin cá nhân. |
| Quản lý khóa phòng thông minh | `SmartLocksController`, nhật ký `SmartLockAccessLogs` và giao diện `/rooms`. | Kiểm chứng thiết bị, nhật ký thao tác và cơ chế che mã PIN trong phạm vi mô phỏng. |
| Biểu đồ doanh thu và AI Pricing | `RevenueChartsComponent`, giao diện đề xuất giá và hộp thoại xác nhận thay đổi giá. | Kiểm tra tính ổn định, khả năng tiếp cận và hiển thị dữ liệu. |
| k6 Public Search | Mức load 50 VUs đạt các ngưỡng đã cấu hình; mức stress 100 VUs chưa đạt ngưỡng p99 API danh mục tỉnh. | Tối ưu API và chạy lại cả hai mức kiểm thử. |
| Playwright E2E | Có đủ mã nguồn 12 kịch bản Tuần 08 và năm kịch bản Tuần 09. | Khắc phục lỗi Flow 06, kiểm thử lại toàn bộ 17 kịch bản và chạy các kịch bản phù hợp trên Staging. |
| Workflow Playwright | Đã bổ sung `.github/workflows/playwright-e2e.yml`. | Cấu hình tài khoản, dữ liệu kiểm thử và xác nhận phạm vi chạy thực tế trên GitHub Actions. |
| Bảo mật thư viện | Đã xử lý lỗ hổng mức Critical liên quan đến `websocket-driver`. | Tiếp tục xử lý các cảnh báo mức High và thực hiện OWASP ZAP Baseline. |
| Gemini trên Staging | Theo kết quả kiểm tra của nhóm, ba API AI sử dụng `gemini-3.5-flash-lite`, không sử dụng cơ chế dự phòng. | Kiểm thử hiệu năng có bật AI Smart Search, theo dõi lỗi, quota và giới hạn tần suất. |

### Minh chứng mã nguồn

- [10de337 – Cấu trúc cơ sở dữ liệu nền tảng](https://github.com/GinNgo/hotel-saas-v2/commit/10de337).
- [796977c – Khung đa ngôn ngữ](https://github.com/GinNgo/hotel-saas-v2/commit/796977c).
- [09fb24f – Tích hợp đa ngôn ngữ và giao diện](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f).
- [f3544ee – Tích hợp thay đổi đa ngôn ngữ](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee).
- [4f59ac5 – Biểu đồ doanh thu](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5).
- [eaaf722 – AI Dynamic Pricing](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722).
- [0791dbb – Công việc giai đoạn 1 của Tân](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb).
- [8f46375 – Phối hợp hoàn thiện công việc của Nguyên](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375).
- [1ab6aae – Phối hợp hoàn thiện công việc của Tân](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [7feaa16 – Tích hợp các nghiệp vụ vận hành](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).
- [b85500f – Workflow Playwright và tài liệu thiết kế](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f).
- [18a17ab – Khắc phục lỗ hổng thư viện](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab).

---

## 3. Các nội dung còn thiếu và mục tiêu nghiệm thu Tuần 10

| Mã nhiệm vụ | Ưu tiên | Nội dung cần hoàn thiện | Người phụ trách |
| :--- | :---: | :--- | :--- |
| GAP-W10-01 | P0 | Chuẩn bị tài khoản, dữ liệu kiểm thử, hóa đơn mẫu, SMTP và workflow Playwright trên Staging. | An |
| GAP-W10-02 | P0 | Tối ưu API danh mục tỉnh, chạy lại k6 Public Search, SignalR, AI Smart Search và kiểm thử VNPay theo phạm vi được thống nhất. | Nguyên |
| GAP-W10-03 | P0 | Nghiệm thu xuất hóa đơn PDF có mã QR, gửi và nhận email hóa đơn qua SMTP, đối soát VietQR qua SePay. | Nguyên |
| GAP-W10-04 | P0 | Sửa Flow 06, điều chỉnh W9-04, kiểm thử Playwright, UAT nghiệp vụ vận hành và đo KPI-01/KPI-02. | Tân |
| GAP-W10-05 | P1 | Xử lý lỗ hổng mức High, OWASP ZAP Baseline và diễn tập sao lưu, khôi phục PostgreSQL 17. | An |
| GAP-W10-06 | P1 | Hoàn thiện WCAG 2.1 AA, khảo sát SUS, rà soát nhánh giao diện thử nghiệm, dữ liệu trình diễn và chuẩn bị phiên bản v2.0. | Cả nhóm |

Trong đó:

- P0: Những nội dung ưu tiên hoàn thành để phục vụ nghiệm thu và kiểm chứng các chức năng chính.
- P1: Những nội dung hoàn thiện chất lượng hệ thống và chuẩn bị bảo vệ đề tài.

Nếu một nhiệm vụ chưa thể thực hiện do thiếu tài khoản, dữ liệu hoặc điều kiện hạ tầng, thành viên phụ trách cần ghi nhận rõ nguyên nhân và trạng thái chưa hoàn thành. Không sử dụng kết quả kiểm thử mô phỏng hoặc kết quả của môi trường khác để thay thế minh chứng còn thiếu.

---

## 4. Trình tự thực hiện và điều kiện phối hợp

### 4.1. Giai đoạn 1 – Thực hiện song song

Ngay khi bắt đầu Tuần 10, cả ba thành viên có thể đồng thời triển khai những nội dung độc lập trên nhánh cá nhân.

| Thành viên | Công việc có thể thực hiện ngay |
| :--- | :--- |
| An | Chuẩn bị tài khoản, dữ liệu Staging, hộp thư kiểm thử và rà soát workflow Playwright. |
| Nguyên | Rà soát API danh mục tỉnh, tối ưu bộ nhớ đệm, bổ sung bài kiểm thử đơn vị và chuẩn bị các kịch bản k6. |
| Tân | Sửa Flow 06, điều chỉnh W9-04, chuẩn bị dữ liệu kiểm thử Local và chạy lại toàn bộ 17 kịch bản Playwright. |

Nguyên và Tân không cần chờ An hoàn thành toàn bộ nhiệm vụ Tuần 10 mới bắt đầu công việc.

Các nội dung chưa phụ thuộc vào Staging được thực hiện trước và ghi nhận bằng commit trên nhánh cá nhân.

### 4.2. Điều kiện sẵn sàng kiểm thử Staging

An ưu tiên chuẩn bị các điều kiện sau để Nguyên và Tân có thể thực hiện nghiệm thu:

#### a. Tài khoản kiểm thử

- Khách hàng (Guest).
- Lễ tân (Receptionist).
- Nhân viên buồng phòng (Housekeeper).
- Quản lý (Manager).
- Chủ khách sạn (Owner).
- Quản trị viên hệ thống (SuperAdmin).
- Tài khoản có quyền thực hiện nghiệp vụ thu ngân theo ma trận phân quyền hiện tại.

Không tự tạo thêm vai trò hoặc thay đổi kiến trúc phân quyền chỉ để phục vụ kiểm thử nếu hệ thống đã có tài khoản với quyền tương ứng.

#### b. Dữ liệu kiểm thử

- Cơ sở lưu trú và phòng có thể sử dụng để kiểm thử.
- Dữ liệu đặt phòng, giữ phòng, nhận phòng và trả phòng.
- Ít nhất một đơn đặt phòng đã trả phòng và có hóa đơn hợp lệ.
- Dữ liệu thanh toán và hoàn tiền.
- Dữ liệu đối soát VietQR.
- Hồ sơ khách hàng phục vụ kiểm thử CRM và danh sách đen.
- Thiết bị khóa phòng mô phỏng.
- Phòng và đơn đặt phòng phục vụ kiểm thử thông báo SignalR và nghiệp vụ buồng phòng.
- Dữ liệu phục vụ kiểm thử phân quyền và truy cập chéo doanh nghiệp, chi nhánh.

Các dữ liệu kiểm thử cần được quản lý riêng với dữ liệu trình diễn và dữ liệu sử dụng thông thường.

Nhóm thống nhất cách tạo, sử dụng, đặt lại hoặc khôi phục dữ liệu sau mỗi lần kiểm thử để hạn chế các kịch bản ảnh hưởng lẫn nhau.

#### c. Cấu hình SMTP và Playwright

- Chuẩn bị hộp thư có khả năng nhận email kiểm thử.
- Xác nhận cấu hình SMTP phù hợp với môi trường Staging.
- Chuẩn bị các biến môi trường và GitHub Secrets cần thiết cho các kịch bản Playwright.
- Phối hợp giữa An và Tân để thống nhất tên biến môi trường dùng cho W9-04.
- Kiểm tra đầy đủ những điều kiện được khai báo trong `frontend/e2e/support.ts`, các file kiểm thử và workflow Playwright.

Thông tin đăng nhập, API Key, token và dữ liệu nhạy cảm không được đưa trực tiếp vào mã nguồn hoặc tài liệu báo cáo.

### 4.3. Giai đoạn 2 – Kiểm thử và nghiệm thu trên Staging

Sau khi môi trường kiểm thử đáp ứng các điều kiện cần thiết:

- An thực hiện kiểm chứng workflow, bảo mật và các nhiệm vụ vận hành hệ thống.
- Nguyên thực hiện kiểm thử tải và nghiệm thu các nghiệp vụ tài chính.
- Tân thực hiện Playwright có xác thực, UAT và đo KPI nghiệp vụ.

Các bài kiểm thử tạo hoặc thay đổi dữ liệu chỉ được thực hiện trên dữ liệu kiểm thử đã thống nhất.

Những bài kiểm thử tải có thể ảnh hưởng đến tài nguyên VPS, quota AI, thanh toán hoặc kết quả UAT cần được bố trí thời điểm thực hiện phù hợp, tránh gây ảnh hưởng đến nhau.

---

## 5. Phân công chi tiết Ngô Võ Tuấn An

**MSSV:** 24TX810001  
**GitHub:** `GinNgo`  
**Nhánh:** `feature/an-week10-security-dr-demo`

### 5.1. GAP-W10-01 – Chuẩn bị môi trường Staging và Playwright CI

**Ưu tiên:** P0.

Các nhiệm vụ thực hiện:

- Ưu tiên cung cấp tài khoản và dữ liệu kiểm thử ngay đầu Tuần 10.
- Kiểm tra các tài khoản theo từng vai trò và phạm vi phân quyền.
- Chuẩn bị dữ liệu hóa đơn, thanh toán, hoàn tiền, hồ sơ khách hàng, phòng và dữ liệu phục vụ kiểm thử phân quyền.
- Chuẩn bị hộp thư kiểm thử và cấu hình SMTP để nghiệm thu gửi email hóa đơn.
- Phối hợp với Nguyên và Tân thống nhất các bộ dữ liệu kiểm thử riêng.
- Bổ sung cấu hình cần thiết vào `.github/workflows/playwright-e2e.yml`.
- Cấu hình các GitHub Secrets thuộc nhóm `E2E_*` theo yêu cầu thực tế của các kịch bản.
- Bổ sung các biến môi trường phục vụ kiểm chứng gửi email tại W9-04 sau khi thống nhất với Tân.
- Chạy workflow Playwright trên Staging và lưu liên kết kết quả.

#### Tiêu chí nghiệm thu

- Tài khoản kiểm thử đăng nhập được và có quyền phù hợp.
- Dữ liệu kiểm thử đáp ứng phạm vi các kịch bản được thực hiện.
- Có dữ liệu hóa đơn phục vụ kiểm thử PDF, SMTP và VietQR.
- Có phương án quản lý và khôi phục trạng thái dữ liệu kiểm thử.
- Workflow Playwright có kết quả chạy thực tế trên GitHub Actions.
- Báo cáo ghi nhận commit SHA, phạm vi chạy, số kịch bản thành công, thất bại, bị bỏ qua và chưa thể thực hiện.
- Lưu HTML Report hoặc artifact kết quả kiểm thử phù hợp.

Workflow chạy thành công ở phạm vi `@public` không được sử dụng để kết luận các kịch bản có xác thực hoặc thay đổi dữ liệu đã được kiểm thử đầy đủ.

### 5.2. GAP-W10-05 – Khắc phục lỗ hổng thư viện và kiểm tra bảo mật

**Ưu tiên:** P1.

Các nhiệm vụ thực hiện:

- Rà soát các cảnh báo mức High còn lại liên quan đến `ws`, `vite` và `@grpc/grpc-js`.
- Cập nhật các thư viện và lockfile theo phương án phù hợp, hạn chế thay đổi gây mất khả năng tương thích.
- Không sử dụng `npm audit fix --force` một cách tự động khi chưa đánh giá ảnh hưởng.
- Chạy lại Backend Build, Frontend Build và các bài kiểm thử hồi quy liên quan.
- Thực hiện OWASP ZAP Baseline Scan trên môi trường Staging đã được phép kiểm thử.
- Rà soát các cảnh báo về security headers, cookies, CORS và những cấu hình bảo mật liên quan.
- Xử lý các vấn đề thuộc phạm vi được giao.
- Ghi nhận nguyên nhân và hướng xử lý đối với những cảnh báo chưa thể khắc phục.

#### Tài liệu kết quả

`docs/reports/security/OWASP-ZAP-WEEK10.md`

#### Tiêu chí nghiệm thu

- Có kết quả npm audit trước và sau khi cập nhật.
- Không phát sinh lỗ hổng mức Critical tại mốc chốt kiểm tra.
- Các cảnh báo High còn tồn tại được ghi nhận và giải trình.
- Có kết quả OWASP ZAP Baseline và phân loại các cảnh báo.
- Không sử dụng kết quả Baseline Scan để khẳng định toàn bộ hệ thống không còn lỗ hổng bảo mật.

### 5.3. GAP-W10-05 – Diễn tập sao lưu và khôi phục PostgreSQL 17

**Ưu tiên:** P1.

Các nhiệm vụ thực hiện:

- Sao lưu cơ sở dữ liệu bằng `pg_dump` với định dạng custom.
- Sử dụng `pg_restore` để khôi phục vào cơ sở dữ liệu kiểm thử độc lập.
- Kiểm tra khả năng truy cập và tính toàn vẹn dữ liệu sau khi khôi phục.
- Đối chiếu số lượng bản ghi và dữ liệu nghiệp vụ quan trọng trước và sau khi khôi phục.
- Ghi nhận thời điểm sao lưu, thời điểm bắt đầu khôi phục và thời điểm hệ thống có thể sử dụng trở lại.
- Đo thời gian khôi phục thực tế để đối chiếu với mục tiêu RTO.
- Đánh giá điểm dữ liệu được khôi phục và mức mất dữ liệu theo thời gian để đối chiếu với mục tiêu RPO.

Các bảng cần đối chiếu:

- `Properties`.
- `Rooms`.
- `Reservations`.
- `Payments`.
- `Invoices`.
- `GuestProfiles`.
- `CashierShifts`.

Có thể bổ sung các bảng liên quan nếu cần kiểm chứng tính toàn vẹn của nghiệp vụ.

Không thực hiện ghi đè hoặc khôi phục trực tiếp vào cơ sở dữ liệu đang phục vụ hệ thống nếu chưa có phương án được phê duyệt.

#### Tài liệu kết quả

`docs/reports/ops/DR-BACKUP-RESTORE-WEEK10.md`

#### Tiêu chí nghiệm thu

- Có biên bản sao lưu và khôi phục.
- Có kết quả đối chiếu dữ liệu trước và sau.
- Có số liệu RTO/RPO thực tế hoặc ghi rõ những điều kiện chưa đủ để đo.
- Không đưa file sao lưu chứa dữ liệu nhạy cảm lên GitHub.

### 5.4. GAP-W10-06 – Chuẩn bị dữ liệu trình diễn và phiên bản v2.0

**Ưu tiên:** P1.

Các nhiệm vụ thực hiện:

- Rà soát nhánh `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`.
- Đánh giá ảnh hưởng của các thay đổi giao diện đối với đa ngôn ngữ, chế độ sáng/tối và Playwright E2E.
- Thống nhất với nhóm việc tích hợp có chọn lọc hoặc giữ lại làm nhánh tham khảo.
- Không hợp nhất hàng loạt thay đổi giao diện chưa được kiểm chứng.
- Chuẩn bị kịch bản tạo dữ liệu trình diễn cho 34 tỉnh/thành.
- Tách biệt dữ liệu trình diễn với dữ liệu phục vụ kiểm thử tải k6.
- Chuẩn bị khung báo cáo tổng kết đề tài.
- Chuẩn bị nội dung trình chiếu và phương án trình diễn khi bảo vệ.
- Tổng hợp kết quả các thành viên trước khi chốt phiên bản v2.0.

Việc chốt phiên bản v2.0 được thực hiện sau khi rà soát kết quả kiểm thử và những nội dung còn tồn tại của nhóm.

### 5.5. Phạm vi file được phép chỉnh sửa

`ALLOWED FILES`:

- `.github/workflows/**`
- `frontend/package.json`
- `frontend/package-lock.json`
- `deploy/**`
- `scripts/demo/**`
- `docs/reports/security/**`
- `docs/reports/ops/**`
- `docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md`
- `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md`

`FORBIDDEN FILES`:

- `scripts/load-tests/**`
- `docs/reports/load-tests/**`
- `frontend/e2e/**`
- `backend/src/HotelSaas.Application/Locations/**`
- `backend/src/HotelSaas.WebApi/Controllers/LocationsController.cs`
- `backend/src/HotelSaas.Infrastructure/Services/LocationLookupService.cs`
- `docs/reports/a11y/**`
- `docs/reports/uat/**`
- Các file kiểm thử và báo cáo cá nhân do Nguyên hoặc Tân phụ trách.

Các file cần thiết cho việc khắc phục bảo mật hoặc tích hợp giao diện nhưng nằm ngoài phạm vi trên phải được thống nhất với nhóm trước khi chỉnh sửa.

### 5.6. Lệnh kiểm chứng

```powershell
dotnet build backend/HotelSaas.slnx --verbosity minimal
dotnet test backend/HotelSaas.slnx --no-build
npm --prefix frontend run build
npm --prefix frontend test -- --watch=false
npm --prefix frontend audit --audit-level=high
npm --prefix frontend audit --audit-level=critical
```

---

## 6. Phân công chi tiết Nguyễn Khôi Nguyên

**MSSV:** 24TX810011  
**GitHub:** `khoinguyen1310`  
**Nhánh:** `feature/nguyen-week10-k6-invoice-wcag-sus`

### 6.1. GAP-W10-02 – Tối ưu API danh mục tỉnh và kiểm thử tải k6

**Ưu tiên:** P0.

#### a. Tối ưu API danh mục tỉnh

Rà soát hai thành phần:

- `LocationsController.cs`.
- `LocationLookupService.cs`.

Đánh giá cách truy vấn và lưu trữ dữ liệu danh mục tỉnh hiện tại. Xem xét sử dụng `IMemoryCache`, danh sách dữ liệu bất biến hoặc cơ chế cache phản hồi phù hợp với đặc điểm của API.

Bổ sung các bài kiểm thử đơn vị để kiểm chứng kết quả sau khi tối ưu.

Mục tiêu hiệu năng:

- Giảm `p99` của `GET /api/locations/provinces` từ 488,31 ms xuống dưới 400 ms ở mức stress 100 VUs.
- Duy trì kết quả kiểm thử ở mức load 50 VUs.
- Đối chiếu mục tiêu `KPI-04: p95 <= 300 ms` trên kịch bản tải chuẩn theo phạm vi yêu cầu `Q-03`.

Không làm thay đổi nội dung dữ liệu trả về hoặc cơ chế phân quyền chỉ để cải thiện số liệu hiệu năng.

#### b. Kiểm thử k6 Public Search

Chạy lại `scripts/load-tests/public-search.k6.js` trên Staging ở hai mức:

| Mức kiểm thử | Số người dùng ảo |
| :--- | ---: |
| Load | 50 VUs |
| Stress | 100 VUs |

Kết quả cần ghi nhận:

- Commit mã nguồn được triển khai trên Staging.
- Thời điểm và thời lượng chạy kiểm thử.
- Số người dùng ảo.
- Tổng số yêu cầu.
- Thời gian phản hồi p95 và p99.
- Số phản hồi HTTP 200.
- Số phản hồi HTTP 429.
- Các lỗi HTTP khác nếu phát sinh.
- Kết quả từng ngưỡng kiểm thử.
- Kết quả so sánh trước và sau tối ưu.

Phân biệt rõ phản hồi HTTP 429 với lỗi máy chủ. Không sử dụng chỉ số 0% lỗi HTTP của k6 để kết luận tất cả yêu cầu tìm kiếm đều thành công.

#### c. Kiểm thử có bật AI Smart Search

Thực hiện kiểm thử với cấu hình:

`AI_SMART_SEARCH=true`

Theo dõi:

- Thời gian phản hồi của chức năng có sử dụng AI.
- Tỷ lệ yêu cầu thành công và thất bại.
- Tình trạng sử dụng cơ chế dự phòng nếu có.
- Giới hạn tần suất gọi API.
- Mức sử dụng quota và chi phí phát sinh trong phạm vi kiểm thử.

Thống nhất giới hạn tải và điều kiện dừng kiểm thử trước khi thực hiện để tránh sử dụng quá mức tài nguyên hoặc quota AI.

Kết quả kiểm thử có bật AI được ghi nhận riêng với kết quả kiểm thử tìm kiếm thông thường.

#### d. Kiểm thử tải SignalR

Thực hiện kiểm thử:

`scripts/load-tests/signalr-hub.k6.js`

Chạy ở mức load và stress trên Staging sau khi có tài khoản, token và dữ liệu kiểm thử phù hợp.

Ghi nhận khả năng kết nối, duy trì kết nối, nhận thông báo và những lỗi phát sinh trong phạm vi kịch bản đã xây dựng.

#### e. Kiểm thử VNPay theo phạm vi được thống nhất

Rà soát:

`scripts/load-tests/vnpay-checkout-ipn.k6.js`

Thống nhất với nhóm trưởng về việc VNPay còn thuộc phạm vi nghiệm thu chính thức của đề tài hay là chức năng được duy trì tương thích.

Nếu VNPay vẫn thuộc phạm vi nghiệm thu:

- Thực hiện kiểm thử load và stress với cấu hình và dữ liệu kiểm thử phù hợp.
- Kiểm tra cơ chế tạo URL thanh toán và xử lý IPN trong phạm vi kịch bản.
- Sử dụng môi trường hoặc dữ liệu thanh toán thử nghiệm đã được thống nhất.
- Không tạo hàng loạt giao dịch thanh toán thật trong quá trình kiểm thử tải.

Nếu VNPay không còn thuộc phạm vi nghiệm thu chính thức, ghi nhận lý do và phạm vi kiểm thử thực tế trong báo cáo, không kết luận đã nghiệm thu đầy đủ VNPay.

Ưu tiên hoàn thiện quy trình VietQR và đối soát qua SePay.

#### Tài liệu kết quả

- `docs/reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md`
- Các báo cáo kiểm thử tải Public Search sau tối ưu.
- Báo cáo kiểm thử AI Smart Search.

Các file JSON và nhật ký kết quả phải được kiểm tra để không chứa token, API Key, thông tin đăng nhập hoặc dữ liệu cá nhân.

### 6.2. GAP-W10-03 – Nghiệm thu nghiệp vụ tài chính trên Staging

**Ưu tiên:** P0.

Sử dụng tài khoản và dữ liệu kiểm thử do An chuẩn bị để thực hiện các nội dung sau.

#### a. Xuất hóa đơn PDF có mã QR

- Sử dụng đơn đặt phòng đã trả phòng và có hóa đơn hợp lệ.
- Thực hiện xuất hóa đơn PDF.
- Kiểm tra file PDF có thể mở được.
- Kiểm tra mã QR có xuất hiện và đọc được.
- Đối chiếu thông tin hóa đơn, mã đơn đặt phòng và số tiền với dữ liệu hệ thống.
- Lưu minh chứng kết quả kiểm thử.

#### b. Gửi email hóa đơn qua SMTP

Thực hiện chức năng gửi email qua API:

`POST /api/invoices/send-email`

Kiểm chứng riêng các điều kiện:

- API trả về kết quả phù hợp.
- Phản hồi có `hasPdfAttachment: true`.
- Phản hồi có `sent: true`.
- Hộp thư kiểm thử thực tế nhận được email.
- File PDF đính kèm có thể mở và đối chiếu được thông tin hóa đơn.

Phản hồi `sent: true` không thay thế việc kiểm tra email thực tế tại hộp thư nhận.

#### c. Đối soát VietQR qua SePay

- Chuẩn bị giao dịch kiểm thử VietQR với số tiền 2.000 đồng theo phương án đã thống nhất với nhóm trưởng.
- Kiểm tra thông tin giao dịch và mã tham chiếu.
- Kiểm chứng cơ chế xác thực webhook SePay theo cấu hình hiện tại.
- Kiểm tra dữ liệu trong bảng `Payments` và `Reservations` sau khi xử lý giao dịch.
- Kiểm tra việc cập nhật trạng thái thanh toán.
- Lưu kết quả đối chiếu phục vụ nghiệm thu tiêu chí `Q-02`.

Phân biệt rõ kết quả giao dịch thực tế với kết quả webhook mô phỏng. Không sử dụng kết quả mô phỏng để khẳng định đã đối soát thành công giao dịch thật.

#### Tiêu chí nghiệm thu

| Hạng mục | Điều kiện |
| :--- | :--- |
| PDF | File mở được, có mã QR và thông tin phù hợp với hóa đơn. |
| SMTP | Phản hồi gửi thành công và hộp thư thực tế nhận được PDF. |
| VietQR | Có minh chứng giao dịch và kết quả đối chiếu dữ liệu sau khi xử lý webhook. |
| Minh chứng | Có thời điểm, dữ liệu kiểm thử đã che thông tin nhạy cảm và kết quả theo từng nghiệp vụ. |

### 6.3. GAP-W10-06 – Kiểm tra WCAG 2.1 AA

**Ưu tiên:** P1.

Thực hiện kiểm tra khả năng tiếp cận giao diện đối với các màn hình:

- Dashboard.
- Reports.
- Rates.
- Room Types.
- Promotions.
- B2C Booking.

Các nội dung kiểm tra:

- Độ tương phản giữa chữ và nền.
- Tỷ lệ tương phản tối thiểu 4,5:1 đối với văn bản thông thường và các ngưỡng phù hợp theo từng tiêu chí áp dụng.
- Khả năng thao tác bằng bàn phím.
- Thứ tự di chuyển bằng phím Tab.
- Trạng thái focus.
- Các thuộc tính ARIA và nhãn biểu mẫu.
- Khả năng nhận biết và xử lý thông báo lỗi.
- Khả năng sử dụng hộp thoại xác nhận và các thành phần tương tác.

Ghi nhận kết quả đạt, chưa đạt hoặc chưa kiểm tra theo từng tiêu chí.

Không khẳng định toàn bộ hệ thống đạt WCAG 2.1 AA nếu chỉ thực hiện kiểm tra một nhóm tiêu chí hoặc một số màn hình.

#### Tài liệu kết quả

`docs/reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md`

### 6.4. GAP-W10-06 – Khảo sát SUS

Thu thập tối thiểu năm phiếu khảo sát từ người dùng trực tiếp trải nghiệm các nghiệp vụ:

- Khách hàng đặt phòng trực tuyến.
- Người dùng đóng vai quản lý khách sạn hoặc quản lý doanh thu.

Phối hợp với Tân để thống nhất nội dung bảng khảo sát SUS và phương pháp tính điểm.

Ghi nhận số lượng người tham gia, nhóm nghiệp vụ đã trải nghiệm và kết quả khảo sát thực tế.

Không tự tạo câu trả lời hoặc điều chỉnh kết quả khảo sát nhằm đạt mục tiêu điểm SUS.

### 6.5. Phạm vi file được phép chỉnh sửa

`ALLOWED FILES`:

- `backend/src/HotelSaas.WebApi/Controllers/LocationsController.cs`
- `backend/src/HotelSaas.Infrastructure/Services/LocationLookupService.cs`
- `backend/tests/HotelSaas.WebApi.Tests/Controllers/LocationsAndAiChatTests.cs`
- `scripts/load-tests/**`
- `docs/reports/load-tests/**`
- `docs/reports/a11y/**`
- `docs/reports/evidence/week10/finance-*.png`
- `docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md`

`FORBIDDEN FILES`:

- `.github/workflows/**`
- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/e2e/**`
- `deploy/**`
- `scripts/demo/**`
- `docs/reports/security/**`
- `docs/reports/ops/**`
- `docs/reports/uat/**`
- `docs/reports/evidence/week10/e2e-*.png`
- `docs/reports/evidence/week10/uat-*.png`
- Các file báo cáo cá nhân của An và Tân.

Nếu phát hiện lỗi nghiệp vụ tài chính hoặc khả năng tiếp cận giao diện cần thay đổi mã nguồn ngoài phạm vi trên, ghi nhận lỗi và thống nhất với nhóm trưởng trước khi chỉnh sửa.

### 6.6. Lệnh kiểm chứng

```powershell
dotnet build backend/HotelSaas.slnx --verbosity minimal

dotnet test backend/HotelSaas.slnx --no-build --filter "FullyQualifiedName~LocationsAndAiChat|FullyQualifiedName~Invoice|FullyQualifiedName~SepayWebhook|FullyQualifiedName~VnpayIntegration"

node --check scripts/load-tests/public-search.k6.js

node --check scripts/load-tests/signalr-hub.k6.js

node --check scripts/load-tests/vnpay-checkout-ipn.k6.js
```

---

## 7. Phân công chi tiết Trần Trọng Tân

**MSSV:** 24TX810025  
**GitHub:** `trantrongtan096`  
**Nhánh:** `feature/tan-week10-e2e-staging-uat-sus`

### 7.1. GAP-W10-04 – Hoàn thiện kiểm thử Playwright E2E

**Ưu tiên:** P0.

#### a. Khắc phục lỗi Flow 06

Rà soát:

`frontend/e2e/core-flows.spec.ts:177`

Kịch bản Flow 06 hiện sử dụng giờ nhận phòng cố định `14:00` trong ngày hiện tại. Khi thực hiện kiểm thử sau 14:30, Backend có thể từ chối yêu cầu do vượt quá khoảng thời gian cho phép của quy tắc nghiệp vụ.

Các nội dung thực hiện:

- Rà soát cách tạo dữ liệu ngày và giờ nhận phòng.
- Đối chiếu quy tắc nhận phòng tại quầy của Backend.
- Xây dựng thời điểm nhận phòng phù hợp với thời gian thực hiện kiểm thử.
- Kiểm tra múi giờ Việt Nam và múi giờ của môi trường CI.
- Kiểm tra trường hợp chạy vào cuối ngày hoặc gần thời điểm chuyển sang ngày mới.
- Bảo đảm dữ liệu ngày trả phòng phù hợp với ngày và giờ nhận phòng.
- Chạy lại Flow 06 để kiểm chứng kết quả.

Không thay đổi quy tắc nghiệp vụ Backend, xóa điều kiện kiểm thử hoặc sử dụng `test.skip` chỉ để đạt kết quả PASS.

#### b. Điều chỉnh kịch bản W9-04

Rà soát:

`frontend/e2e/week9-operations.spec.ts`

Kịch bản W9-04 hiện sử dụng địa chỉ email kiểm thử cố định:

`e2e.invoice.sink@example.test`

Việc kiểm chứng SMTP thực tế phụ thuộc vào biến môi trường:

`E2E_EXPECT_SMTP_DELIVERY`

Các nội dung thực hiện:

- Bổ sung khả năng cấu hình địa chỉ email kiểm thử thông qua biến môi trường.
- Đề xuất sử dụng `E2E_INVOICE_EMAIL` cho địa chỉ nhận email và thống nhất với An trước khi áp dụng.
- Giữ khả năng kiểm thử chức năng tạo hóa đơn PDF trên Local khi chưa có SMTP.
- Sử dụng `E2E_EXPECT_SMTP_DELIVERY` để phân biệt chế độ kiểm thử có yêu cầu gửi email thực tế.
- Kiểm tra phản hồi API, thông tin hóa đơn và trạng thái `hasPdfAttachment`.
- Khi kiểm thử SMTP thực tế, kiểm tra `sent: true` và phối hợp xác nhận email tại hộp thư nhận.
- Ghi nhận rõ các điều kiện chưa đáp ứng nếu môi trường chưa có cấu hình SMTP phù hợp.

Tân phụ trách sửa nội dung kịch bản kiểm thử. An phụ trách cấu hình SMTP, GitHub Secrets và workflow Playwright. Nguyên phụ trách nghiệm thu nghiệp vụ tài chính thực tế.

Không đưa thông tin đăng nhập SMTP vào file kiểm thử.

#### c. Kiểm thử hồi quy trên Local

Thực hiện kiểm thử toàn bộ 17 kịch bản Playwright:

| Bộ kiểm thử | Số kịch bản |
| :--- | ---: |
| `core-flows.spec.ts` và `housekeeping-crm.spec.ts` – Tuần 08 | 12 |
| `week9-operations.spec.ts` – Tuần 09 | 5 |
| **Tổng cộng** | **17** |

Các kịch bản Tuần 09:

| Mã kịch bản | Nội dung |
| :--- | :--- |
| W9-01 | Quản lý ca thu ngân, mở ca, đối soát và đóng ca. |
| W9-02 | Quản lý hồ sơ khách hàng, lưu dữ liệu và cảnh báo danh sách đen. |
| W9-03 | Quản lý thiết bị khóa phòng, kiểm tra kết nối mô phỏng và nhật ký mã PIN. |
| W9-04 | Kiểm thử hóa đơn A4, tạo PDF và gửi email theo điều kiện môi trường. |
| W9-05 | Kiểm tra giao diện điện thoại và quyền truy cập các trang nghiệp vụ. |

Mục tiêu đạt 17/17 kịch bản trên Local.

Nếu vẫn còn kịch bản chưa đạt, ghi nhận đầy đủ nguyên nhân, điều kiện chạy và kết quả thực tế. Không bỏ qua kịch bản thất bại để thay đổi tổng số kiểm thử.

#### d. Kiểm thử trên Staging

Sau khi An cung cấp tài khoản và dữ liệu kiểm thử:

- Kiểm tra các chức năng công khai với nhóm `@public`.
- Thực hiện các kịch bản yêu cầu xác thực phù hợp với dữ liệu Staging.
- Kiểm chứng các chức năng vận hành đã tích hợp trong Tuần 09.
- Chỉ bật `E2E_ALLOW_MUTATIONS=true` khi sử dụng dữ liệu kiểm thử đã được thống nhất.
- Phối hợp với An thực hiện workflow Playwright trên GitHub Actions.
- Lưu báo cáo HTML, ảnh minh chứng và các thông tin cần thiết về kết quả kiểm thử.

Kết quả Playwright trên Local và Staging được trình bày riêng.

#### Tiêu chí nghiệm thu Playwright

| Hạng mục | Yêu cầu |
| :--- | :--- |
| Commit SHA | Ghi rõ mốc mã nguồn được kiểm thử. |
| Môi trường | Phân biệt Local và Staging. |
| Tổng số kịch bản | Ghi rõ số kịch bản thuộc phạm vi thực hiện. |
| Passed | Ghi số kịch bản thành công. |
| Failed | Ghi số kịch bản thất bại. |
| Skipped/Blocked | Ghi số lượng và nguyên nhân. |
| HTML Report | Lưu kết quả hoặc liên kết artifact phù hợp. |
| CI Run URL | Lưu liên kết GitHub Actions nếu chạy trên CI. |
| Minh chứng | Lưu ảnh theo từng nhóm nghiệp vụ, đã loại bỏ thông tin nhạy cảm. |

### 7.2. GAP-W10-04 – Nghiệm thu nghiệp vụ vận hành

**Ưu tiên:** P0.

Thực hiện kiểm thử chấp nhận người dùng (UAT) trên Staging đối với ba nhóm nghiệp vụ vận hành.

#### a. Nghiệp vụ lễ tân

- Đặt phòng tại quầy.
- Kiểm tra thông tin khách hàng.
- Thực hiện nhận phòng.
- Thực hiện trả phòng.
- Đổi mã PIN khóa phòng.
- Kiểm tra cảnh báo khách thuộc danh sách đen.
- Kiểm tra quyền truy cập vào những chức năng lễ tân được phép thực hiện.

#### b. Nghiệp vụ thu ngân

- Mở ca thu ngân với số tiền đầu ca `OpeningFloatVnd`.
- Ghi nhận giao dịch thu tiền.
- Thực hiện hoàn tiền theo dữ liệu kiểm thử.
- Kiểm tra trường hợp thao tác hoặc giao dịch trùng lặp.
- Đối chiếu số tiền dự kiến và số tiền kiểm đếm thực tế.
- Kiểm tra chênh lệch cuối ca `VarianceVnd`.
- Thực hiện đóng ca.
- Kiểm tra xuất và in hóa đơn A4.

Rà soát cơ chế xử lý đồng thời và chống trùng lặp giao dịch trong phạm vi nghiệp vụ. Không khẳng định cơ chế khóa `pg_advisory_xact_lock` đã được kiểm chứng đầy đủ nếu chỉ thực hiện thao tác giao diện thông thường.

#### c. Nghiệp vụ buồng phòng

Thực hiện trên giao diện điện thoại với kích thước `375×812`.

Các nội dung kiểm thử:

- Nhận thông báo công việc thông qua SignalR.
- Tiếp nhận công việc dọn phòng.
- Cập nhật trạng thái theo luồng `Dirty -> Cleaning -> Clean`.
- Kiểm tra sự đồng bộ trạng thái giữa các màn hình liên quan.
- Kiểm tra thời gian đệm dọn phòng 30 phút theo quy tắc `BR-HK01`.
- Kiểm tra bố cục giao diện và khả năng thực hiện thao tác trên điện thoại.

#### d. Giới hạn nghiệm thu SmartLock

Đối với chức năng khóa phòng thông minh, kết quả kiểm thử được ghi nhận trong phạm vi mô phỏng nếu chưa có thiết bị khóa vật lý thực tế.

Không sử dụng kết quả mô phỏng để khẳng định đã nghiệm thu kết nối với thiết bị khóa phòng vật lý.

#### Biên bản UAT

`docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md`

Mỗi trường hợp kiểm thử cần ghi nhận:

- Mã trường hợp kiểm thử.
- Vai trò thực hiện.
- Điều kiện ban đầu.
- Các bước thao tác.
- Kết quả mong đợi.
- Kết quả thực tế.
- Trạng thái PASS, FAIL hoặc BLOCKED.
- Lỗi phát sinh nếu có.
- Ảnh minh chứng tương ứng.

### 7.3. GAP-W10-04 – Đo thời gian thực hiện nghiệp vụ

Thực hiện đo thời gian thao tác của người dùng thực tế theo các mục tiêu:

| Mã KPI | Nội dung | Mục tiêu |
| :--- | :--- | :--- |
| KPI-01 | Tìm kiếm và giữ phòng trực tuyến. | Không quá 3 phút. |
| KPI-02 | Nhận phòng hoặc trả phòng tại quầy. | Không quá 2 phút cho từng nghiệp vụ. |

Đối với KPI-01, cần bố trí người dùng đóng vai khách hàng thực hiện tìm kiếm và giữ phòng. Có thể phối hợp với Nguyên để sử dụng cùng nhóm người dùng thử nghiệm B2C.

Phương pháp ghi nhận:

- Xác định rõ thời điểm bắt đầu và kết thúc của từng nghiệp vụ.
- Sử dụng cùng quy trình đo giữa các lượt kiểm thử tương ứng.
- Ghi nhận thời gian thực hiện theo từng người tham gia.
- Ghi nhận các lượt hoàn thành, chưa hoàn thành và lỗi phát sinh.
- Tổng hợp kết quả thực tế và đối chiếu với mục tiêu KPI.

Không lấy thời gian chạy Playwright thay thế cho thời gian thao tác của người dùng.

Nếu kết quả chưa đạt mục tiêu, ghi nhận số liệu thực tế và phân tích nguyên nhân.

### 7.4. GAP-W10-06 – Thu thập khảo sát SUS

**Ưu tiên:** P1.

Thu thập tối thiểu năm phiếu khảo sát từ người dùng trực tiếp trải nghiệm các nghiệp vụ:

- Lễ tân.
- Thu ngân.
- Nhân viên buồng phòng.

Sử dụng cùng bảng câu hỏi và phương pháp tính điểm SUS với phần khảo sát của Nguyên.

Ghi nhận kết quả thực tế, tổng hợp điểm theo từng người tham gia và phối hợp với Nguyên để đánh giá điểm SUS chung của nhóm.

Mục tiêu chung:

- Thu thập ít nhất 10 phiếu hợp lệ từ nhóm người dùng thử nghiệm.
- Điểm SUS mục tiêu từ 80 trở lên.

Không tự tạo phiếu khảo sát, không tính trùng người tham gia để đạt số lượng yêu cầu và không điều chỉnh số liệu nhằm đạt điểm mục tiêu.

### 7.5. Tổng hợp minh chứng và báo cáo cá nhân

Các nội dung cần hoàn thành:

- Báo cáo kết quả sửa Flow 06 và W9-04.
- Kết quả Playwright trên Local và Staging.
- Biên bản UAT ba nhóm nghiệp vụ vận hành.
- Kết quả đo KPI-01 và KPI-02.
- Kết quả khảo sát SUS.
- Danh sách lỗi đã xử lý và lỗi chưa hoàn thành.
- Ảnh minh chứng theo từng nhóm nghiệp vụ.
- Báo cáo cá nhân và nội dung khai báo AI Tuần 10.

File báo cáo cá nhân:

`docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md`

Các ảnh minh chứng được đặt trong:

`docs/reports/evidence/week10/`

Quy tắc đặt tên:

- `e2e-*.png` đối với minh chứng Playwright.
- `uat-*.png` đối với minh chứng UAT.

Kiểm tra ảnh không chứa thông tin đăng nhập, token, API Key, mã PIN nguyên bản hoặc dữ liệu cá nhân trước khi đưa vào kho mã nguồn.

Các đường dẫn ảnh trong báo cáo phải sử dụng đường dẫn tương đối và chỉ được bổ sung khi file ảnh thực tế đã tồn tại trong repository.

### 7.6. Phạm vi file được phép chỉnh sửa

`ALLOWED FILES`:

- `frontend/e2e/**`
- `docs/reports/evidence/week10/e2e-*.png`
- `docs/reports/evidence/week10/uat-*.png`
- `docs/reports/uat/**`
- `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md`

`FORBIDDEN FILES`:

- `.github/workflows/**`
- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/src/**`
- `backend/src/**`
- `backend/tests/**`
- `scripts/load-tests/**`
- `scripts/demo/**`
- `deploy/**`
- `docs/reports/security/**`
- `docs/reports/ops/**`
- `docs/reports/a11y/**`
- `docs/reports/load-tests/**`
- `docs/reports/evidence/week10/finance-*.png`
- Các file báo cáo cá nhân của An và Nguyên.

Nếu phát hiện lỗi Backend hoặc Frontend ngoài phạm vi kiểm thử:

1. Ghi nhận lỗi và điều kiện tái hiện.
2. Lưu kết quả kiểm thử hoặc ảnh minh chứng.
3. Xác định mức độ ảnh hưởng.
4. Trao đổi với nhóm trưởng và thành viên phụ trách.
5. Chỉ mở rộng phạm vi chỉnh sửa sau khi được thống nhất.
6. Kiểm thử lại sau khi lỗi được xử lý.

Không tự ý thay đổi các quy tắc nghiệp vụ hoặc mã nguồn ngoài phạm vi để làm bài kiểm thử thành công.

### 7.7. Lệnh kiểm chứng

Chạy từ thư mục gốc của repository:

```powershell
npm --prefix frontend run build

npm --prefix frontend run e2e -- --list

npm --prefix frontend run e2e -- e2e/core-flows.spec.ts e2e/housekeeping-crm.spec.ts e2e/week9-operations.spec.ts
```

Trước khi thực hiện kiểm thử, cần kiểm tra cấu hình `frontend/playwright.config.ts`, các biến môi trường và trạng thái Backend/Frontend.

Ví dụ cấu hình chạy Local trong PowerShell:

Chỉ thực hiện các kịch bản thay đổi dữ liệu trên cơ sở dữ liệu kiểm thử cục bộ độc lập. Chuẩn bị đầy đủ tài khoản, biến môi trường và dữ liệu kiểm thử theo yêu cầu của từng kịch bản trước khi chạy.

```powershell
$env:BASE_URL = "http://localhost:4200"
$env:E2E_ALLOW_MUTATIONS = "true"
$env:E2E_EXPECT_SMTP_DELIVERY = "false"

npm --prefix frontend run e2e -- e2e/core-flows.spec.ts e2e/housekeeping-crm.spec.ts e2e/week9-operations.spec.ts
```

Sau khi kiểm thử hoàn thành, tắt chế độ cho phép thay đổi dữ liệu:

```powershell
$env:E2E_ALLOW_MUTATIONS = "false"
```

Cấu hình trên áp dụng cho môi trường Local sử dụng dữ liệu kiểm thử riêng và chưa yêu cầu gửi email SMTP thực tế. Nếu thiếu tài khoản hoặc dữ liệu kiểm thử, ghi nhận các kịch bản bị bỏ qua và không kết luận đã đạt mục tiêu 17/17.

Ví dụ chạy các kịch bản công khai trên Staging:

```powershell
$env:BASE_URL = "https://luxustay.duckdns.org"

$env:E2E_ALLOW_MUTATIONS = "false"

npm --prefix frontend run e2e -- --grep "@public"
```

Đối với các kịch bản có xác thực hoặc thay đổi dữ liệu, sử dụng tài khoản, biến môi trường và dữ liệu kiểm thử được An cung cấp.

Không chạy các kịch bản thay đổi dữ liệu trên Staging khi chưa đáp ứng đầy đủ điều kiện kiểm thử.

---

## 8. Quy tắc phân chia phạm vi và phối hợp xử lý lỗi

### 8.1. Phân chia phạm vi file

| Phạm vi | Người phụ trách |
| :--- | :--- |
| `.github/workflows/**` | An |
| `frontend/package*.json` | An |
| `deploy/**` | An |
| `scripts/demo/**` | An |
| `docs/reports/security/**` | An |
| `docs/reports/ops/**` | An |
| API danh mục tỉnh và bài kiểm thử liên quan | Nguyên |
| `scripts/load-tests/**` | Nguyên |
| `docs/reports/load-tests/**` | Nguyên |
| `docs/reports/a11y/**` | Nguyên |
| `docs/reports/evidence/week10/finance-*.png` | Nguyên |
| `frontend/e2e/**` | Tân |
| `docs/reports/uat/**` | Tân |
| `docs/reports/evidence/week10/e2e-*.png` | Tân |
| `docs/reports/evidence/week10/uat-*.png` | Tân |
| Báo cáo cá nhân | Thành viên tương ứng |
| Báo cáo chung, khai báo AI và báo cáo tổng kết | Cả nhóm phối hợp, An tổng hợp và tích hợp |

Quy tắc phân chia nhằm hạn chế xung đột khi nhiều thành viên cùng làm việc.

Những file không nằm trong phạm vi được phép chỉnh sửa cần được trao đổi trước khi thay đổi.

### 8.2. Quy trình xử lý lỗi ngoài phạm vi

Khi phát hiện lỗi không thuộc phạm vi được phân công:

- Ghi nhận mô tả lỗi, commit mã nguồn và môi trường phát hiện lỗi.
- Cung cấp các bước tái hiện và kết quả thực tế.
- Xác định file hoặc nhóm chức năng liên quan.
- Thống nhất người phụ trách xử lý.
- Kiểm tra các thay đổi trước khi tích hợp.
- Chạy lại những bài kiểm thử bị ảnh hưởng.

Không tự ý mở rộng phạm vi hoặc sửa file do thành viên khác đang phụ trách.

### 8.3. Quy tắc sử dụng môi trường kiểm thử

- Tách dữ liệu kiểm thử khỏi dữ liệu trình diễn.
- Không xóa hoặc thay đổi dữ liệu ngoài phạm vi đã thống nhất.
- Không chạy đồng thời các bài kiểm thử tải lớn với hoạt động UAT nếu có nguy cơ làm sai lệch kết quả.
- Kiểm soát các giao dịch tài chính và mức sử dụng API AI.
- Sử dụng tài khoản có quyền phù hợp với từng kịch bản.
- Ghi nhận rõ khi kết quả chỉ được kiểm chứng trên Local hoặc môi trường mô phỏng.

---

## 9. Phương pháp khảo sát SUS và tổng hợp kết quả

Nhóm sử dụng bảng khảo sát System Usability Scale (SUS) gồm 10 câu hỏi, mỗi câu có năm mức độ đánh giá từ 1 đến 5.

### 9.1. Phân công thu thập khảo sát

| Thành viên | Nhóm người dùng | Số phiếu mục tiêu |
| :--- | :--- | ---: |
| Nguyên | Khách đặt phòng và quản lý khách sạn. | Tối thiểu 5 |
| Tân | Lễ tân, thu ngân và nhân viên buồng phòng. | Tối thiểu 5 |
| **Tổng cộng** | | **Tối thiểu 10** |

Người tham gia cần trực tiếp trải nghiệm những chức năng tương ứng trước khi thực hiện khảo sát.

### 9.2. Phương pháp tính điểm

- Các câu hỏi số lẻ: Lấy điểm lựa chọn trừ 1.
- Các câu hỏi số chẵn: Lấy 5 trừ điểm lựa chọn.
- Cộng điểm đã điều chỉnh của 10 câu hỏi.
- Nhân tổng điểm với 2,5 để thu được điểm SUS trên thang 100.

Tính điểm trung bình từ các phiếu hợp lệ.

Điểm mục tiêu của nhóm là SUS từ 80 trở lên. Đây là mục tiêu nghiệm thu, không phải kết quả đã đạt tại thời điểm lập kế hoạch.

Nếu điểm khảo sát thấp hơn mục tiêu, cần ghi nhận kết quả thực tế, phân tích những vấn đề người dùng gặp phải và đề xuất hướng cải thiện.

---

## 10. Quy trình Git và tích hợp mã nguồn

### 10.1. Chuẩn bị nhánh cá nhân

Trước khi bắt đầu:

- Kiểm tra `git status`.
- Kiểm tra tài khoản Git đang được cấu hình.
- Đồng bộ thông tin từ remote.
- Kiểm tra trạng thái nhánh cá nhân Tuần 10.
- Ghi nhận commit thực tế dùng làm mốc bắt đầu.
- Không làm mất những thay đổi chưa commit hoặc mã nguồn của các tuần trước.

Nếu nhánh Tuần 10 chưa tồn tại, tạo nhánh theo tên đã phân công từ mốc `origin/develop` phù hợp đã thống nhất.

Nếu nhánh đã tồn tại, kiểm tra lịch sử và tiếp tục trên nhánh hiện tại, không tạo nhánh trùng lặp hoặc ghi đè lịch sử.

### 10.2. Quy tắc commit cá nhân

Mỗi thành viên sử dụng đúng tài khoản GitHub đăng ký:

- An: `GinNgo`.
- Nguyên: `khoinguyen1310`.
- Tân: `trantrongtan096`.

Các commit cần có nội dung mô tả rõ công việc thực hiện.

Phân biệt commit triển khai mã nguồn, commit kiểm thử và commit cập nhật tài liệu.

Trước khi commit:

- Kiểm tra `git status`.
- Kiểm tra `git diff`.
- Kiểm tra danh sách file thay đổi.
- Kiểm tra phạm vi file được phân công.
- Rà soát thông tin nhạy cảm.
- Ghi nhận kết quả kiểm thử phù hợp.

Không commit mật khẩu, token, API Key, file sao lưu cơ sở dữ liệu hoặc thông tin đăng nhập tài khoản kiểm thử.

### 10.3. Quy tắc ghi nhận đồng tác giả

Đối với các phần công việc có sự phối hợp giữa nhiều thành viên, bổ sung trailer:

`Co-authored-by:`

Thông tin đồng tác giả phải phản ánh đúng sự tham gia thực tế.

Khi tích hợp nhánh cá nhân, sử dụng phương án hợp nhất giữ nguyên lịch sử commit gốc theo quy trình nhóm đã thống nhất, ưu tiên `--no-ff` khi phù hợp.

Không sửa hoặc thay đổi thông tin tác giả của những commit đã thực hiện.

### 10.4. Thứ tự tích hợp

Thứ tự dự kiến:

1. An chuẩn bị môi trường và các cấu hình cần thiết cho kiểm thử.
2. Nguyên và Tân tiếp tục thực hiện những nội dung độc lập trên nhánh cá nhân.
3. Tích hợp các thay đổi cần thiết để kiểm chứng phiên bản thực tế trên Staging.
4. Thực hiện kiểm thử tải, Playwright có xác thực và nghiệm thu nghiệp vụ.
5. Tích hợp các phần công việc đã được kiểm tra.
6. Chạy kiểm thử hồi quy toàn bộ mã nguồn chung.
7. Tổng hợp báo cáo và chuẩn bị phiên bản v2.0.

Không bắt buộc chờ An hoàn thành toàn bộ công việc bảo mật, sao lưu và chuẩn bị trình diễn mới cho phép Nguyên hoặc Tân tích hợp những nội dung độc lập đã sẵn sàng.

Thứ tự hợp nhất thực tế được nhóm trưởng quyết định dựa trên sự phụ thuộc giữa các thay đổi, tình trạng CI và nhu cầu kiểm chứng trên Staging.

---

## 11. Danh sách sản phẩm bàn giao Tuần 10

| STT | Tài liệu hoặc sản phẩm | Người phụ trách |
| :---: | :--- | :--- |
| 1 | Tài khoản và dữ liệu kiểm thử Staging. | An |
| 2 | Kết quả workflow Playwright E2E trên GitHub Actions. | An, phối hợp Tân |
| 3 | Báo cáo OWASP ZAP Baseline. | An |
| 4 | Biên bản sao lưu và khôi phục PostgreSQL 17. | An |
| 5 | Kịch bản tạo dữ liệu trình diễn. | An |
| 6 | Báo cáo tối ưu API danh mục tỉnh. | Nguyên |
| 7 | Báo cáo kiểm thử tải Public Search, SignalR, AI Smart Search và VNPay theo phạm vi thống nhất. | Nguyên |
| 8 | Minh chứng PDF, SMTP và đối soát VietQR. | Nguyên |
| 9 | Biên bản kiểm tra WCAG 2.1 AA. | Nguyên |
| 10 | Mã nguồn sửa Flow 06 và W9-04. | Tân |
| 11 | Kết quả kiểm thử Playwright Local và Staging. | Tân |
| 12 | Biên bản UAT ba nhóm nghiệp vụ vận hành. | Tân |
| 13 | Kết quả đo KPI-01 và KPI-02. | Tân |
| 14 | Kết quả khảo sát SUS. | Nguyên và Tân |
| 15 | Báo cáo cá nhân Tuần 10. | Cả ba thành viên |
| 16 | Báo cáo tiến độ chung Tuần 10. | Cả nhóm |
| 17 | Khai báo sử dụng AI Tuần 10. | Cả nhóm |
| 18 | Khung báo cáo tổng kết và nội dung trình chiếu bảo vệ. | An, phối hợp cả nhóm |

### Các file báo cáo chính

- `docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md`
- `docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md`
- `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md`
- `docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md`
- `docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md`
- `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md`

Các tài liệu trên được tạo hoặc cập nhật theo tiến độ thực hiện thực tế.

---

## 12. Checklist kiểm chứng trước khi chốt phiên bản v2.0

### 12.1. Mã nguồn và kiểm thử tự động

- [ ] Backend Build thành công.
- [ ] Backend Build không phát sinh lỗi hoặc cảnh báo chưa được giải trình.
- [ ] Backend Tests được thực hiện đầy đủ.
- [ ] Frontend Build thành công.
- [ ] Frontend Vitest được thực hiện đầy đủ.
- [ ] Playwright Local đạt mục tiêu 17/17 hoặc ghi nhận rõ các trường hợp chưa đạt.
- [ ] Playwright Staging có kết quả theo phạm vi kiểm thử đã thống nhất.
- [ ] Các kịch bản bị bỏ qua hoặc chưa thể thực hiện được giải trình.
- [ ] Có liên kết CI/CD tương ứng với commit mã nguồn được kiểm chứng.

### 12.2. Hiệu năng

- [ ] Chạy lại k6 Public Search ở mức load và stress.
- [ ] Đối chiếu mục tiêu `p99 < 400 ms` của API danh mục tỉnh ở mức stress.
- [ ] Đối chiếu `KPI-04: p95 <= 300 ms` ở mức load chuẩn.
- [ ] Có kết quả kiểm thử SignalR.
- [ ] Có kết quả kiểm thử AI Smart Search.
- [ ] Có kết quả kiểm thử VNPay hoặc giải trình phạm vi không thực hiện.
- [ ] Ghi nhận đầy đủ phản hồi HTTP 429 và những giới hạn của môi trường kiểm thử.

### 12.3. Nghiệp vụ tài chính

- [ ] Xuất được hóa đơn PDF có mã QR.
- [ ] Đối chiếu thông tin hóa đơn với dữ liệu hệ thống.
- [ ] Kiểm chứng SMTP trả kết quả `sent: true`.
- [ ] Hộp thư thử nghiệm nhận được file PDF hợp lệ.
- [ ] Có minh chứng đối soát VietQR qua SePay.
- [ ] Phân biệt kết quả kiểm thử thực tế và mô phỏng.

### 12.4. Nghiệm thu nghiệp vụ vận hành

- [ ] UAT lễ tân.
- [ ] UAT thu ngân.
- [ ] UAT nhân viên buồng phòng.
- [ ] Kiểm tra giao diện điện thoại `375×812`.
- [ ] Kiểm chứng giới hạn mô phỏng của SmartLock.
- [ ] Có biên bản đo KPI-01.
- [ ] Có biên bản đo KPI-02.
- [ ] Có kết quả khảo sát SUS thực tế.
- [ ] Có minh chứng cho các nghiệp vụ đã nghiệm thu.

### 12.5. Bảo mật và vận hành

- [ ] Không còn lỗ hổng mức Critical theo kết quả npm audit tại mốc kiểm tra.
- [ ] Các cảnh báo High được xử lý hoặc giải trình.
- [ ] Có kết quả OWASP ZAP Baseline.
- [ ] Có biên bản sao lưu và khôi phục PostgreSQL.
- [ ] Có kết quả đánh giá RTO/RPO.
- [ ] Không phát hiện thông tin nhạy cảm trong các file và minh chứng mới theo phạm vi kiểm tra.
- [ ] Có phương án tạo và quản lý dữ liệu trình diễn.

### 12.6. Báo cáo và minh chứng

- [ ] Báo cáo cá nhân của ba thành viên.
- [ ] Báo cáo tiến độ chung Tuần 10.
- [ ] Khai báo sử dụng AI Tuần 10.
- [ ] Thông tin commit cá nhân và đồng tác giả.
- [ ] Liên kết minh chứng GitHub.
- [ ] Kết quả kiểm thử theo từng mốc mã nguồn.
- [ ] Danh sách công việc chưa hoàn thành và hướng xử lý.
- [ ] Khung báo cáo tổng kết.
- [ ] Nội dung trình chiếu và kịch bản bảo vệ.

Đối chiếu các yêu cầu `FR-01..08`, `NFR-01..04`, `QA-01`, `OPS-01`, `KPI-01..05` và các nội dung `Q-01..03` theo tài liệu `YEU-CAU-DE-TAI-578-HCMUTE.md`.

Chỉ đánh dấu hoàn thành đối với những nội dung có kết quả kiểm chứng và minh chứng phù hợp. Các nội dung chưa đạt phải được ghi nhận rõ trước khi quyết định chốt phiên bản v2.0.

---

## 13. Tổng kết kế hoạch

Tuần 10 tập trung vào hoàn thiện chất lượng và nghiệm thu những chức năng đã được triển khai trong các tuần trước.

An phụ trách chuẩn bị môi trường, kiểm thử bảo mật, sao lưu và khôi phục, đồng thời điều phối việc tích hợp mã nguồn và chuẩn bị phiên bản v2.0.

Nguyên phụ trách tối ưu hiệu năng, kiểm thử tải, nghiệm thu các nghiệp vụ tài chính và kiểm tra khả năng tiếp cận giao diện.

Tân phụ trách hoàn thiện Playwright E2E, nghiệm thu các nghiệp vụ vận hành, đo thời gian thao tác và khảo sát người dùng.

Các thành viên thực hiện những nội dung độc lập song song trên nhánh cá nhân. Các nhiệm vụ phụ thuộc vào Staging được thực hiện sau khi môi trường đáp ứng điều kiện kiểm thử.

Kết quả thực hiện được ghi nhận bằng commit cá nhân, thông tin đồng tác giả, kết quả kiểm thử và minh chứng phù hợp. Nhóm không sử dụng số liệu chưa kiểm chứng hoặc kết quả mô phỏng để thay thế minh chứng nghiệm thu thực tế.

Kế hoạch này là cơ sở để triển khai công việc Tuần 10, tổng hợp báo cáo tiến độ và chuẩn bị các nội dung phục vụ bảo vệ đề tài.
