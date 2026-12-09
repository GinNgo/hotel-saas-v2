**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 09 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Software as a Service – phần mềm cung cấp dạng dịch vụ) — Hotel SaaS Platform v2  
**GVHD (Giảng viên hướng dẫn):** ThS. Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm (Staging):** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn và triển khai Tuần 09:** `develop` [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642) ([PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) đã hợp nhất, [Lần chạy CI 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452), [Lần triển khai CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681)).  
**Mốc cập nhật tài liệu Tuần 09:** Sau khi chốt mã nguồn, nhóm cập nhật báo cáo tiến độ, khai báo sử dụng AI (Artificial Intelligence – trí tuệ nhân tạo) và kế hoạch Tuần 10 trên `develop` qua các commit [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18), [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89), [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95), [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9), và hợp nhất lên `main` tại [`a711ddf`](https://github.com/GinNgo/hotel-saas-v2/commit/a711ddf) ([PR #50](https://github.com/GinNgo/hotel-saas-v2/pull/50)).

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 08

### 1.1. Giải trình tác giả của ba commit ngày 04–05/11 (yêu cầu 1)

Nhóm xác nhận ba commit [`57586f1`](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1), [`ec05c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b) và [`55b6c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b) ngày 04–05/11/2026 đều do Ngô Võ Tuấn An (MSSV `24TX810001`, GitHub `GinNgo`) trực tiếp thực hiện và đẩy lên GitHub. Tại thời điểm đó, máy tính của An còn giữ cấu hình Git cục bộ là `AI Engineer <developer@hotelsaaspms.local>`, nên tên tác giả hiển thị trên ba commit khác với tài khoản cá nhân.

Từ ngày 08/12/2026, An đã thống nhất lại cấu hình tác giả Git thành `GinNgo <90098665+GinNgo@users.noreply.github.com>`. Tám commit từ ngày 01–03/12 vẫn hiển thị `Tuan An <ngovotuananh@gmail.com>` do được tạo trước khi đổi cấu hình. Nhóm giữ nguyên lịch sử Git, không viết lại lịch sử và ghi nhận rõ trong báo cáo để GVHD tiện đối chiếu.

### 1.2. Ghi nhận đồng tác giả (`Co-authored-by:`) và thống kê commit (yêu cầu 2)

Trong Tuần 09, các thành viên tiếp tục làm việc trên nhánh cá nhân bằng tài khoản GitHub của mình. Khi hợp nhất vào `develop`, nhóm dùng cờ `--no-ff` (giữ nguyên lịch sử nhánh gốc) và gắn thẻ đồng tác giả `Co-authored-by:` cho toàn bộ 10 commit có sự phối hợp hoặc tích hợp mã nguồn/tài liệu:

| STT | Commit trên `develop` | Nội dung thực hiện | Thông tin đồng tác giả (`Co-authored-by:`) |
| :---: | :--- | :--- | :--- |
| 1 | [`79ce34e`](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e) | Hợp nhất nhánh cá nhân Tuần 09 của Nguyên (`e4c4d37`..`8c89a1d`) | `Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| 2 | [`352ec1f`](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f) | Hợp nhất nhánh cá nhân giai đoạn 1 của Tân (`0791dbb`) | `Trần Trọng Tân <trantrongtan096@gmail.com>` |
| 3 | [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375) | Phối hợp hoàn thiện bản dịch danh mục/báo cáo, hộp thoại xác nhận áp dụng giá do AI đề xuất (`>= 20%`) và kiểm tra tiêu đề `x-total-count` trong kịch bản k6 | `Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| 4 | [`a7e8892`](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892) | Hợp nhất phần phối hợp giai đoạn 2 của Nguyên vào `develop` | `Nguyễn Khôi Nguyên <nguyendev13@gmail.com>` |
| 5 | [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae) | Phối hợp hoàn thiện giai đoạn 2 của Tân: ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, bản dịch vận hành và kịch bản Playwright `W9-01..03` | `Trần Trọng Tân <trantrongtan096@gmail.com>` |
| 6 | [`7feaa16`](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) | Hợp nhất phần phối hợp giai đoạn 2 của Tân vào `develop` | `Trần Trọng Tân <trantrongtan096@gmail.com>` |
| 7 | [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18) | Bổ sung bộ báo cáo tiến độ và khai báo sử dụng AI Tuần 09 | `Nguyễn Khôi Nguyên` và `Trần Trọng Tân` |
| 8 | [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89) | Cập nhật kết quả kiểm tra Gemini thực tế trên Staging và lập kế hoạch Tuần 10 | `Nguyễn Khôi Nguyên` và `Trần Trọng Tân` |
| 9 | [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95) | Bổ sung tệp văn bản khai báo AI Tuần 09 theo mẫu biểu mẫu | `Nguyễn Khôi Nguyên` và `Trần Trọng Tân` |
| 10 | [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9) | Đối soát, chỉnh sửa báo cáo Tuần 09 và khai báo AI theo góp ý của GVHD | `Nguyễn Khôi Nguyên` và `Trần Trọng Tân` |

Thống kê số lượng commit trên nhánh `develop` từ `01/12/2026` đến `09/12/2026` (múi giờ `+07:00`, không tính commit hợp nhất `--no-merges`):

| Thành viên | Số lượng commit | Chi tiết đóng góp theo lịch sử `git log` |
| :--- | :---: | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | **20** | 8 commit ngày `01–03/12` (`Tuan An`: lọc dữ liệu kiểm thử k6, cải thiện giao diện đặt phòng, xử lý hình ảnh và lỗi múi giờ) + 12 commit ngày `08–09/12` (`GinNgo`: chuẩn bị cơ sở dữ liệu Bước 0, khung đa ngôn ngữ, quy trình Playwright, cập nhật tài liệu thiết kế, sửa lỗ hổng bảo mật mức nghiêm trọng, cấu hình `gemini-3.5-flash-lite`, phối hợp giai đoạn 2 có `Co-authored-by:` và hoàn thiện báo cáo Tuần 09). |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | **5** | 5 commit ngày `05/12` (`KhoiNguyen`: `e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d` — chạy kiểm thử tải tìm kiếm phòng trên Staging, biểu đồ doanh thu Chart.js, khu vực gợi ý giá bằng AI, cải thiện khả năng tiếp cận giao diện và báo cáo cá nhân Tuần 09). |
| **Trần Trọng Tân** (`24TX810025`) | **24** | 23 commit ngày `01–04/12` (`Trần Trọng Tân`: rà soát và chuẩn hóa bộ báo cáo, khai báo AI Tuần 07–08) + 1 commit ngày `07/12` (`Tan`: `0791dbb` — phần chuẩn bị giai đoạn 1 Tuần 09 gồm 17 tệp, 76 bài kiểm thử đơn vị mới và báo cáo cá nhân Tuần 09). |
| **Tổng cộng** | **49** | Không tính các commit hợp nhất (`--no-merges`); số commit có `Co-authored-by:` trên `develop` là **10**. |

Số lượng commit trên bao gồm cả mã nguồn và tài liệu, do đó nhóm trình bày kèm nội dung cụ thể từng phần việc để không đánh giá khối lượng lập trình chỉ qua số commit.

### 1.3. Đối chiếu ba hạng mục còn thiếu từ Tuần 08 (yêu cầu 3)

| Hạng mục còn thiếu từ Tuần 08 | Trạng thái Tuần 09 | Bằng chứng đối chiếu thực tế |
| :--- | :---: | :--- |
| **1. Cấu hình `GEMINI_API_KEY` và kiểm tra AI thực tế trên Staging** | **Đã hoàn thành trên 3 API AI** | Lưu khóa `GEMINI_API_KEY` trong GitHub Secrets, chuyển mô hình mặc định sang `gemini-3.5-flash-lite` (`283ec09`), triển khai từ `main @ 82fd642` ([CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681)). Kiểm tra trực tiếp ngày `09/12/2026` trên `https://luxustay.duckdns.org`: cả 3 đường dẫn `/api/ai/smart-search`, `/api/ai/concierge`, `/api/ai/chat` đều trả `HTTP 200`, `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` (không rơi về chế độ dự phòng). |
| **2. Kiểm thử tải mức thường (`load`) và mức cao (`stress`) bằng k6 trên Staging** | **Hoàn thành phần tìm kiếm phòng; còn thiếu SignalR** | Đã chạy k6 (công cụ kiểm thử tải) cho chức năng tìm kiếm phòng công khai: mức tải thường (`load`, 50 người dùng ảo) đạt toàn bộ ngưỡng (`p95` API danh mục tỉnh là `79,86 ms`; `p95` tìm kiếm thành công là `114,79 ms`). Mức tải cao (`stress`, 100 người dùng ảo) có `p99` API danh mục tỉnh là `488,31 ms`, vượt ngưỡng `400 ms` (ghi nhận tại `PUBLIC-SEARCH-STRESS-2026-12-05.md`). Phần kiểm thử tải thông báo thời gian thực qua SignalR được chuyển sang ưu tiên cao nhất (P0) đầu Tuần 10. |
| **3. Đối soát hóa đơn PDF có mã QR, gửi thư điện tử qua SMTP và thanh toán VietQR trên Staging** | **Chưa hoàn tất (chuyển P0 Tuần 10)** | Kiểm tra cơ sở dữ liệu PostgreSQL trên Staging ở chế độ chỉ đọc ngày `05/12/2026` ghi nhận có 15 đơn đặt phòng, 6 giao dịch thanh toán nhưng **0 bản ghi hóa đơn (`Invoices`)**. Do chưa tạo dữ liệu hóa đơn mẫu và tài khoản kiểm thử có đăng nhập trên Staging nên nhóm chưa nghiệm thu xuất hóa đơn PDF (Portable Document Format) có mã QR (Quick Response), gửi thư điện tử qua SMTP (Simple Mail Transfer Protocol – giao thức gửi thư điện tử) và đối soát giao dịch VietQR `2.000 ₫` qua SePay. |

---

## 2. Kết quả công việc của từng thành viên (01/12/2026 – 09/12/2026)

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

1. **Ổn định giao diện đặt phòng trực tuyến và lọc dữ liệu kiểm thử k6 (`4e4f18d`, `114ba4b`, `a2707b2`, `e327407`, `e0459fe`, `a9ae747`, `994ee3f`, `3d00abb`):**
   - Lọc và loại các cơ sở lưu trú giả lập dùng cho k6 khỏi danh sách hiển thị trên trang đặt phòng công khai (`a2707b2`, `a9ae747`).
   - Bổ sung bộ lọc theo bán kính, hiển thị bản đồ OpenStreetMap, xử lý lỗi tràn thanh tiêu đề trên màn hình điện thoại và đồng bộ bộ lọc tìm kiếm (`e0459fe`, `e327407`, `3d00abb`).
   - Sửa lỗi lệch tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ hóa đơn (`114ba4b`).
2. **Chuẩn bị cấu trúc cơ sở dữ liệu nền tảng – Bước 0 (`10de337`):**
   - Bổ sung 4 bảng/thực thể theo mô hình đa doanh nghiệp: `GuestProfile` (hồ sơ khách hàng độc lập), `CashierShift` (ca thu ngân), `SmartLockDevice` (thiết bị khóa phòng thông minh) và `SmartLockAccessLog` (nhật ký cấp/thu hồi mã PIN khóa phòng).
   - Bổ sung 3 kiểu liệt kê (enum), 4 tệp cấu hình EF Core (Entity Framework Core – thư viện ánh xạ cơ sở dữ liệu), cập nhật bộ lọc truy vấn theo doanh nghiệp trong `ApplicationDbContext` và tạo bản cập nhật cấu trúc cơ sở dữ liệu (migration) `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
3. **Xây dựng chức năng đa ngôn ngữ Tiếng Việt/Tiếng Anh và chế độ giao diện sáng/tối (`796977c`, `09fb24f`, `f3544ee`):**
   - Xây dựng dịch vụ `I18nService` (i18n: Internationalization – đa ngôn ngữ hóa giao diện), bộ lọc hiển thị `TranslatePipe` (`| t`), nút chuyển ngôn ngữ `<app-language-switcher>` và cấu trúc 3 nhóm từ điển (`core`, `operations`, `catalog-reports`) kèm bài kiểm thử đối chiếu 100% khóa dịch và tham số giữa hai ngôn ngữ (`22/22` bài đạt).
   - Gắn nút chuyển ngôn ngữ vào 3 khung giao diện chính (`AdminLayout`, `GuestLayout`, `AuthLayout`) và chuyển nhãn hiển thị sang từ điển dịch trên các trang đăng nhập/đăng ký, quản trị tài khoản nền tảng, doanh nghiệp, nhật ký kiểm toán, kiểm tra trạng thái sẵn sàng, ảnh quảng cáo, hợp đồng và gói dịch vụ.
   - Chuyển hai thành phần dùng chung `PageHeaderComponent` và `StatusBadgeComponent` sang dùng biến màu CSS theo ngữ nghĩa để hiển thị ổn định ở cả chế độ Sáng và Tối.
4. **Bổ sung quy trình kiểm thử Playwright tự động, cập nhật tài liệu thiết kế và sửa lỗ hổng bảo mật thư viện (`b85500f`, `18a17ab`):**
   - Tạo quy trình `.github/workflows/playwright-e2e.yml` để chạy kiểm thử đầu cuối (E2E – End-to-End) bằng Playwright trên GitHub Actions, đồng thời cập nhật 3 tài liệu thiết kế phần mềm (SDD – Software Design Document): sơ đồ thực thể (`01-erd.md`), thiết kế API (`06-api-design.md`) và sơ đồ triển khai (`08-deployment-diagram.md`).
   - Cập nhật thư viện `websocket-driver` trong `frontend/package-lock.json` bằng `npm audit fix` (không dùng `--force` để giữ tương thích với Firebase) nhằm khắc phục lỗ hổng bảo mật mức nghiêm trọng `GHSA-v36f-rjg3-3v46` (`npm audit --audit-level=critical` trả mã thoát `0`, không còn cảnh báo mức nghiêm trọng).
5. **Cấu hình Gemini AI trên Staging và chuyển mô hình mặc định sang `gemini-3.5-flash-lite` (`283ec09`, `main @ 82fd642`):**
   - Trong quá trình thử với khóa API thực tế của Google AI Studio, mô hình cũ `gemini-2.5-flash` trả lỗi `HTTP 404`, còn `gemini-3.5-flash-lite` gặp lỗi `HTTP 400` nếu gửi kèm tham số `thinkingConfig`.
   - An đã sửa `GeminiAiClient.cs`, `GeminiOptions.cs`, `appsettings.json`, các tệp Docker Compose và kịch bản triển khai `vps-rolling-update.sh` để dùng mặc định `gemini-3.5-flash-lite` và chỉ gửi `thinkingConfig` khi cấu hình dòng `gemini-2.5-*`, đồng thời thêm bài kiểm thử đơn vị cho trường hợp tương thích ngược.
   - Sau khi lưu `GEMINI_API_KEY` trong GitHub Secrets và triển khai qua [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48) ([CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) đạt 3/3 bước), kiểm tra trực tiếp trên Staging xác nhận cả 3 API AI trả `modelUsed: "gemini-3.5-flash-lite"` và `isFallback: false`.

**Minh chứng:** [Báo cáo cá nhân Ngô Võ Tuấn An](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

---

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

#### a. Công việc thực hiện trên nhánh cá nhân (`e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d` — hợp nhất qua `79ce34e`)
1. **Chạy kiểm thử tải chức năng tìm kiếm phòng công khai trên Staging bằng k6 (`e4c4d37`, `8c89a1d`):**
   - Thực thi kịch bản `public-search.k6.js` trực tiếp lên `https://luxustay.duckdns.org` ở hai mức tải:
     - **Mức tải thường (`load` – 50 người dùng ảo):** 4.580 lượt lặp, 9.161 yêu cầu HTTP, **0% lỗi HTTP theo cách cấu hình k6 hiện tại**, đạt các ngưỡng đặt ra: `p95` (mốc thời gian phản hồi của 95% yêu cầu) của API danh mục tỉnh đạt **79,86 ms**, `p95` của tìm kiếm phòng trả `HTTP 200` đạt **114,79 ms**. Hệ thống ghi nhận riêng 3.860 phản hồi `HTTP 429` do cơ chế giới hạn tốc độ 120 yêu cầu/phút/địa chỉ IP.
     - **Mức tải cao (`stress` – 100 người dùng ảo):** 7.871 lượt lặp, 15.743 yêu cầu HTTP; `p95` API danh mục tỉnh đạt **108,91 ms**, nhưng `p99` (mốc 99% yêu cầu) lên tới **488,31 ms**, vượt ngưỡng 400 ms (mã thoát 99), cần tối ưu thêm bộ nhớ đệm ở Tuần 10.
2. **Xây dựng biểu đồ doanh thu, khu vực gợi ý giá bằng AI và cải thiện khả năng tiếp cận giao diện (`4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d`):**
   - Dùng thư viện Chart.js xây dựng `RevenueChartsComponent` tích hợp vào trang tổng quan (`Dashboard`) và báo cáo (`Reports`), kèm bảng số liệu thay thế để hỗ trợ trình đọc màn hình.
   - Sửa lỗi kiểu dữ liệu TypeScript khi giá trị trục Y trong chú thích biểu đồ bị rỗng (`number | null`) bằng cách hiển thị dấu gạch ngang (`8c89a1d`).
   - Bổ sung khu vực gợi ý giá phòng và nút áp dụng trên trang quản lý giá (`Rates`), điều chỉnh nhãn ARIA (Accessible Rich Internet Applications – thuộc tính hỗ trợ trình đọc màn hình) và thứ tự di chuyển bằng phím `Tab`.
   - Trong báo cáo cá nhân ngày `05/12/2026`, Nguyên ghi rõ các phần chưa xong gồm: bản dịch đa ngôn ngữ (phải chờ khung `core/i18n` từ Bước 0), biên bản đánh giá chuẩn tiếp cận WCAG 2.1 AA (Web Content Accessibility Guidelines – tiêu chuẩn khả năng tiếp cận giao diện web mức AA) và kiểm tra hóa đơn/VietQR trên Staging do chưa có bản ghi hóa đơn.

#### b. Phối hợp hoàn thiện sau Bước 0 (`8f46375` / hợp nhất tại `a7e8892` — `Co-authored-by: Nguyễn Khôi Nguyên`)
- Sau khi Bước 0 được hợp nhất, An và Nguyên cùng hoàn thiện phần còn thiếu: xây dựng bộ từ điển đối xứng `catalog-reports.{vi,en}.ts` và áp dụng dịch cho 5 màn hình (`reports`, `dashboard`, `rates`, `room-types`, `promotions`); bổ sung hộp thoại xác nhận trước khi áp dụng giá do AI đề xuất (hỗ trợ đóng bằng phím `Escape`, giữ vùng chọn bàn phím và cảnh báo khi mức thay đổi giá `>= 20%`); chỉnh cách đọc tiêu đề phản hồi `x-total-count` không phân biệt chữ hoa/thường trong `public-search.k6.js`. Kết quả kiểm tra thuộc phạm vi thay đổi: `node --check` không lỗi cú pháp, `67/67` bài kiểm thử Vitest đạt.

**Minh chứng:** [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md), [PUBLIC-SEARCH-LOAD-2026-12-05.md](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md), [PUBLIC-SEARCH-STRESS-2026-12-05.md](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

---

### 2.3. Trần Trọng Tân (`24TX810025`)

#### a. Công việc trên nhánh cá nhân và chuẩn hóa báo cáo (`0791dbb`, hợp nhất qua `352ec1f`)
1. **Giai đoạn 1 – Chuẩn bị phần xử lý nghiệp vụ và giao diện khi chưa có Bước 0 (`0791dbb`, 17 tệp, 76 bài kiểm thử đơn vị mới):**
   - **T01 – Ca thu ngân:** Viết bộ tính đối chiếu tiền cuối ca `CashierShiftReconciliationCalculator`, bộ kiểm tra dữ liệu đầu vào `CashierShiftValidationRules` (`14/14` bài xUnit) và giao diện `CashierShiftPanelComponent` (`4/4` bài Vitest).
   - **T02 – Hồ sơ khách hàng:** Viết bộ kiểm tra `GuestProfileValidationRules` cho phép lưu khách không có số điện thoại và tự động che số căn cước công dân/hộ chiếu theo dạng `********1234` (`14/14` bài xUnit), cùng biểu mẫu `GuestProfileFormComponent` (`4/4` bài Vitest).
   - **T03 – Khóa phòng thông minh:** Viết `SmartLockPinMasker` và `SmartLockDeviceValidationRules` bảo đảm không trả mã PIN (Personal Identification Number – mã số định danh cá nhân) nguyên bản ra giao diện (`36/36` bài xUnit) và ngăn kéo quản lý khóa `SmartLockDrawerComponent` (`4/4` bài Vitest).
   - **T04 – Chuẩn bị đa ngôn ngữ vận hành, kiểm tra giao diện điện thoại và kịch bản Playwright:** Rà soát 1.143 chuỗi văn bản trên 26 tệp giao diện, chuẩn bị 353 cặp khóa dịch Việt/Anh đối xứng 100%, kiểm tra 6 trang vận hành trên khổ màn hình điện thoại `375×812` không bị tràn ngang (`0 px`) và viết `frontend/e2e/week9-operations.spec.ts` cho 2 kịch bản `W9-04`, `W9-05` (`2/2` đạt ở môi trường cục bộ).
   - Kết quả kiểm thử trên nhánh cá nhân giai đoạn 1: `1.065/1.065` bài kiểm thử máy chủ và `922/922` bài kiểm thử giao diện Vitest đạt. Tân ghi rõ đây mới là phần chuẩn bị, chưa nối đầu cuối với cơ sở dữ liệu và còn hai giới hạn: kịch bản `core-flows.spec.ts:177` (Luồng 06) bị cố định giờ nhận phòng `14:00` (dễ lỗi nếu chạy sau 14:30) và kịch bản `W9-04` ghi nhận gửi email `sent: false`.
2. **Rà soát và chuẩn hóa báo cáo Tuần 07–08 (`01–04/12/2026`, `23` commit trên `develop`):** Rà soát, chỉnh sửa chi tiết và đối chiếu minh chứng các tệp báo cáo tiến độ và khai báo AI Tuần 07–08 trước khi nộp GVHD.

#### b. Phối hợp hoàn thiện giai đoạn 2 sau Bước 0 (`1ab6aae` / hợp nhất tại `7feaa16` — `Co-authored-by: Trần Trọng Tân`)
- Sau khi Bước 0 có mặt trên `develop`, An và Tân phối hợp kết nối hoàn chỉnh từ máy chủ đến giao diện: xây dựng các lệnh ghi và truy vấn đọc theo mô hình CQRS (Command Query Responsibility Segregation – tách lệnh ghi và truy vấn đọc), bổ sung 3 bộ điều khiển API (`CashierShiftsController` gắn phân quyền `[RequirePermission("PAYMENTS", ...)]`, nâng cấp `GuestsController` đọc/ghi bảng `GuestProfiles`, `SmartLocksController` tự động ghi nhật ký `SmartLockAccessLogs` khi cấp lại hoặc thu hồi mã PIN); nối 3 dịch vụ và 3 giao diện vào các trang `/payments`, `/guests`, `/rooms`; đưa bộ từ điển vào `operations.{vi,en}.ts` (đối xứng 100% khóa) và viết thêm 3 kịch bản Playwright `W9-01`, `W9-02`, `W9-03`. Kiểm thử thuộc phạm vi thay đổi đạt `206/206` bài tầng ứng dụng (`Application.Tests`), `8/8` bài API (`WebApi.Tests`) và `102/102` bài Vitest trên 8 tệp.

**Minh chứng:** [Báo cáo cá nhân Trần Trọng Tân](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).

---

## 3. Kết quả kiểm thử và triển khai Tuần 09

### 3.1. Đối chiếu kết quả biên dịch và kiểm thử tự động giữa Tuần 08 và Tuần 09

Số liệu dưới đây được ghi nhận từ [Lần chạy CI 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) (CI – Continuous Integration: kiểm thử tự động) trên GitHub Actions tại mốc `develop @ 283ec09` và triển khai tại `main @ 82fd642`:

| Hạng mục | Tuần 08 (`680ce83`) | Tuần 09 (`283ec09` / `82fd642`) | Thay đổi |
| :--- | :---: | :---: | :---: |
| Biên dịch máy chủ (`.NET 10`) | 0 cảnh báo, 0 lỗi | **0 cảnh báo, 0 lỗi** | Đạt chuẩn |
| Kiểm thử máy chủ (`xUnit` – CI `48111831452`) | 994/994 đạt | **1.074/1.074 đạt** (`Domain`: 1, `Application`: 896, `WebApi`: 177) | **+80 bài kiểm thử** |
| Biên dịch giao diện (`Angular 22`) | Đạt | **Đạt** (0 lỗi, 0 cảnh báo) | Đạt chuẩn |
| Kiểm thử giao diện (`Vitest` – CI `48111831452`) | 849/849 (71 tệp) | **955/955 (81 tệp)** | **+106 bài (+10 tệp)** |
| Rà soát lỗ hổng mức nghiêm trọng (`npm audit --audit-level=critical`) | Còn 1 lỗi (`websocket-driver`) | **0 lỗi mức nghiêm trọng (mã thoát 0)** | Đã khắc phục |
| Kiểm tra Gemini AI trên Staging (`luxustay.duckdns.org`) | Chưa cấu hình khóa API (`rule-fallback`) | **`gemini-3.5-flash-lite` (`isFallback: false`)** qua [CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) | Hoàn thành |

### 3.2. Kết quả kiểm tra trực tiếp trên môi trường Staging (`https://luxustay.duckdns.org`, ngày `09/12/2026`)

| Đường dẫn kiểm tra | Phương thức | Mã HTTP | Kết quả thực tế |
| :--- | :---: | :---: | :--- |
| `/health` | `GET` | **200** | Dịch vụ API hoạt động ổn định |
| `/health/ready` | `GET` | **200** | Kết nối PostgreSQL 17 sẵn sàng (`database: connected`) |
| `/metrics` | `GET` | **403** | Máy chủ Caddy chặn truy cập công khai |
| `/swagger` | `GET` | **403** | Máy chủ Caddy chặn truy cập công khai |
| `/api/metrics` | `GET` | **401** | Yêu cầu xác thực nội bộ |
| `/api/swagger` | `GET` | **401** | Yêu cầu xác thực nội bộ |
| `/api/ai/smart-search` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |
| `/api/ai/concierge` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |
| `/api/ai/chat` | `POST` | **200** | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false` |

**Lưu ý về số liệu kiểm thử:** Trong kết quả k6 tìm kiếm phòng, chỉ số `0% lỗi HTTP` là cách cấu hình tách riêng 3.860 phản hồi giới hạn tốc độ `HTTP 429`, không đồng nghĩa 100% yêu cầu đều nhận `HTTP 200`; ngoài ra mức tải cao vẫn chưa đạt ngưỡng `p99` của API danh mục tỉnh. Các bài kiểm thử chạy riêng trên nhánh cá nhân hoặc trong phạm vi giai đoạn 2 không được cộng gộp vào tổng số kiểm thử CI.

---

## 4. Khai báo sử dụng AI

Trong Tuần 09, nhóm sử dụng AI để hỗ trợ viết mã lặp lại, rà soát cấu hình, viết bài kiểm thử và tổng hợp tài liệu. Từng thành viên tự kiểm tra kết quả đầu ra, điều chỉnh lại theo đúng nghiệp vụ, chạy kiểm thử xác nhận và ghi nhận thẳng các phần chưa hoàn thiện.

| Thành viên | Công cụ AI | Phiên bản / mô hình theo khai báo |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon |
| Nguyễn Khôi Nguyên | ChatGPT / Codex và Kiro | GPT-6 (Codex) và Claude Opus 5.5 |
| Trần Trọng Tân | Google Antigravity và OpenAI Codex | Gemini 4 Neon và GPT-6 Astra |

Tên mô hình trong bảng trên là công cụ hỗ trợ lập trình do từng thành viên khai báo; còn `gemini-3.5-flash-lite` là mô hình AI được tích hợp bên trong ứng dụng để phục vụ khách hàng. Các câu lệnh trong tài liệu đi kèm được tóm tắt theo từng nhiệm vụ thực tế, không phải bản chép nguyên văn toàn bộ cuộc hội thoại.

Chi tiết câu lệnh, nội dung AI tạo ra và phần sinh viên tự chỉnh sửa/kiểm chứng được trình bày đầy đủ tại: [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) (bản điền biểu mẫu: [KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt](KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt)).

---

## 5. Các việc còn lại và kế hoạch thực hiện Tuần 10

### 5.1. Các hạng mục ưu tiên cao nhất (P0) chuyển từ Tuần 09 sang Tuần 10

1. **Tối ưu API danh mục tỉnh và chạy kiểm thử tải k6 đầy đủ trên Staging:**
   - Rà soát và bổ sung bộ nhớ đệm (in-memory cache) cho `GET /api/locations/provinces` để hạ thời gian phản hồi `p99` ở mức tải cao 100 người dùng ảo từ `488,31 ms` xuống dưới `400 ms`.
   - Chạy kiểm thử tải mức thường (`load`) và mức cao (`stress`) trên Staging cho thông báo thời gian thực qua SignalR (`signalr-hub.k6.js`) và chạy thêm 1 lượt tìm kiếm phòng có bật AI (`AI_SMART_SEARCH=true` với `gemini-3.5-flash-lite`).
   - Cập nhật báo cáo đo hiệu năng và chốt tiêu chí `Q-03` (mốc `KPI-04`: thời gian phản hồi `p95 <= 300 ms` đo trên mức tải tiêu chuẩn `load` 50 người dùng ảo).
2. **Tạo dữ liệu hóa đơn mẫu, tài khoản kiểm thử và nghiệm thu thanh toán/E2E trên Staging:**
   - Khởi tạo bộ tài khoản kiểm thử sạch (Khách hàng, Lễ tân, Buồng phòng, Quản lý, Chủ khách sạn) và tối thiểu 1 đơn đặt phòng đã trả phòng có phát sinh hóa đơn trên Staging.
   - Chạy và chụp minh chứng thực tế trên Staging cho 3 luồng tài chính: xuất hóa đơn PDF có mã QR (`QRCoder`), gửi thư điện tử đính kèm PDF qua SMTP (`sent === true`) và đối soát 1 giao dịch chuyển khoản VietQR `2.000 ₫` qua webhook SePay khớp bảng `Payments` và `Reservations` (chốt tiêu chí `Q-02`).
   - Sửa lỗi cố định giờ trong `core-flows.spec.ts:177`, chạy kiểm thử Playwright có đăng nhập lên Staging và bảo đảm quy trình `.github/workflows/playwright-e2e.yml` chạy thành công trên GitHub Actions.

### 5.2. Phân công chi tiết Tuần 10 (nghiệm thu vận hành, bảo mật, khôi phục dữ liệu và chuẩn bị bảo vệ)

| Thành viên | Nhiệm vụ cụ thể trong Tuần 10 |
| :--- | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | 1. Tạo bộ tài khoản kiểm thử và hóa đơn mẫu trên Staging (lưu thông tin đăng nhập trong GitHub Secrets, không đưa vào Git); chạy thành công quy trình `.github/workflows/playwright-e2e.yml` lên Staging.<br>2. Xử lý các cảnh báo bảo mật mức cao (`high`) còn lại trong `frontend/package-lock.json` (`ws`, `vite`, `@grpc/grpc-js`); chạy quét bảo mật bằng OWASP ZAP Baseline (công cụ quét lỗ hổng cấu hình web cơ bản) lên Staging và lưu biên bản xử lý.<br>3. Diễn tập sao lưu và khôi phục cơ sở dữ liệu PostgreSQL 17 bằng `pg_dump` và `pg_restore` sang cơ sở dữ liệu thử nghiệm, đối chiếu đủ số bản ghi các bảng chính, đo thực tế RTO (thời gian khôi phục tối đa) và RPO (mức mất dữ liệu cho phép).<br>4. Rà soát nhánh giao diện sao lưu `593e83b` để chốt phương án xử lý; viết kịch bản tạo dữ liệu trình diễn sạch 34 tỉnh bằng 1 lệnh (không lẫn dữ liệu k6); chốt phiên bản bảo vệ v2.0 và chuẩn bị khung báo cáo tổng kết, bài trình chiếu. |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | 1. Tối ưu bộ nhớ đệm trong `LocationsController.cs` / `LocationLookupService.cs` để `GET /api/locations/provinces` đạt `p99 < 400 ms` ở mức tải cao 100 người dùng ảo, viết thêm bài kiểm thử đơn vị xác nhận.<br>2. Chạy k6 thực tế trên Staging cho `public-search.k6.js` (tải cao sau tối ưu và 1 lượt bật `AI_SMART_SEARCH=true`) và `signalr-hub.k6.js` (mức tải thường và tải cao, ẩn toàn bộ token trong tệp kết quả JSON).<br>3. Nghiệm thu thực tế trên Staging: xuất hóa đơn PDF có mã QR, gửi email đính kèm PDF (`sent === true`) và đối soát 1 giao dịch VietQR `2.000 ₫` qua SePay, lưu ảnh chụp minh chứng.<br>4. Lập bảng kiểm tra khả năng tiếp cận giao diện theo chuẩn WCAG 2.1 AA (độ tương phản màu chữ `>= 4.5:1`, thao tác bàn phím, nhãn ARIA) cho các màn hình chính; thu thập tối thiểu 5 phiếu khảo sát độ dễ sử dụng SUS (System Usability Scale) từ người dùng đóng vai khách đặt phòng và quản lý. |
| **Trần Trọng Tân** (`24TX810025`) | 1. Sửa lỗi cố định `checkInTime = '14:00'` tại `frontend/e2e/core-flows.spec.ts:177` sang tính giờ hợp lệ theo thời điểm chạy để bài kiểm thử không bị lỗi khi chạy sau 14:30; chạy đạt 100% toàn bộ 17 kịch bản Playwright (12 kịch bản Tuần 08 + 5 kịch bản Tuần 09) trên máy cục bộ.<br>2. Chạy bộ kịch bản Playwright có đăng nhập lên Staging bằng tài khoản kiểm thử do An cung cấp và lưu ảnh chụp minh chứng.<br>3. Thực hiện kiểm thử chấp nhận người dùng UAT (User Acceptance Testing) trực tiếp trên Staging cho 3 vai trò: Lễ tân (đặt phòng tại quầy, nhận/trả phòng, đổi mã PIN khóa phòng, cảnh báo khách trong danh sách đen), Thu ngân (mở ca, thu/hoàn tiền không bị trùng, đóng ca chốt két, in hóa đơn A4) và Buồng phòng trên màn hình điện thoại `375×812` (nhận thông báo SignalR, cập nhật trạng thái dọn phòng, kiểm tra thời gian đệm dọn phòng 30 phút).<br>4. Đo thời gian thao tác thực tế xác nhận đạt `KPI-01 <= 3 phút` (tìm và giữ phòng trực tuyến) và `KPI-02 <= 2 phút` (nhận/trả phòng tại quầy); thu thập tối thiểu 5 phiếu khảo sát SUS từ nhóm nhân viên vận hành (gộp cùng Nguyên đạt `>= 10` phiếu, mục tiêu điểm SUS `>= 80`). |

Chi tiết danh sách tệp được phép chỉnh sửa của từng thành viên và câu lệnh giao việc được lưu tại: [KE-HOACH-CHI-TIET-TUAN-10.md](../team/KE-HOACH-CHI-TIET-TUAN-10.md) và [GIAO-VIEC-VA-PROMPT-TUAN-10.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-10.txt).

---

## 6. Tổng kết

Trong Tuần 09, nhóm đã giải quyết trực tiếp các góp ý về quản lý lịch sử Git của GVHD (giải trình 3 commit ngày `04–05/11` và gắn `Co-authored-by:` trên 10 commit tích hợp/phối hợp), đồng thời hoàn thiện cấu trúc cơ sở dữ liệu Bước 0, hệ thống đa ngôn ngữ Việt/Anh, kết nối đầu cuối cho ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh, biểu đồ doanh thu, cảnh báo khi áp dụng giá đề xuất bằng AI và xử lý lỗi bảo mật mức nghiêm trọng của thư viện `websocket-driver`.

Tại mốc chốt mã nguồn `develop @ 283ec09`, kiểm thử tự động trên CI đạt **1.074/1.074** bài phía máy chủ và **955/955** bài phía giao diện; bản triển khai `main @ 82fd642` trên Staging xác nhận cả 3 API AI chạy thực tế bằng `gemini-3.5-flash-lite` không rơi về chế độ dự phòng.

Những phần còn thiếu gồm: tối ưu `p99` API danh mục tỉnh dưới 400 ms ở mức tải cao, chạy k6 cho SignalR, tạo dữ liệu hóa đơn mẫu để nghiệm thu xuất PDF có mã QR, gửi email hóa đơn, đối soát VietQR qua SePay và chạy trọn bộ Playwright có đăng nhập trên Staging. Nhóm đưa toàn bộ các hạng mục này vào ưu tiên cao nhất (P0) đầu Tuần 10 trước khi chốt phiên bản v2.0 và chuẩn bị bảo vệ.
