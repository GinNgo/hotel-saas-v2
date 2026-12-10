**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 09 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn Tuần 09:** `develop` tại [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09) – [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452).  
**Mốc triển khai Tuần 09:** `main` tại [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642) – [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48), [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).

Sau khi chốt mã nguồn, nhóm tiếp tục cập nhật báo cáo tiến độ, khai báo sử dụng AI và kế hoạch Tuần 10 qua các commit [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18), [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89), [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95) và [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9). Các tài liệu này được tích hợp lên nhánh `main` tại [`a711ddf`](https://github.com/GinNgo/hotel-saas-v2/commit/a711ddf) thông qua [PR #50](https://github.com/GinNgo/hotel-saas-v2/pull/50).

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 08

### 1.1. Giải trình thông tin tác giả của ba commit ngày 04–05/11/2026

Nhóm xác nhận ba commit [`57586f1`](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1), [`ec05c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b) và [`55b6c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b) ngày 04–05/11/2026 thuộc phần công việc do Ngô Võ Tuấn An (MSSV `24TX810001`, GitHub `GinNgo`) trực tiếp thực hiện.

Tại thời điểm đó, cấu hình Git trên máy của An vẫn sử dụng thông tin tác giả `AI Engineer <developer@hotelsaaspms.local>`, dẫn đến tên tác giả hiển thị trên ba commit chưa thống nhất với tài khoản GitHub cá nhân.

Từ ngày 08/12/2026, An đã chuẩn hóa cấu hình Git thành `GinNgo <90098665+GinNgo@users.noreply.github.com>`. Tám commit thực hiện trong khoảng ngày 01–03/12 vẫn hiển thị thông tin `Tuan An <ngovotuananh@gmail.com>` do được tạo trước khi thay đổi cấu hình.

Nhóm giữ nguyên lịch sử commit và ghi nhận sự thay đổi thông tin tác giả để giảng viên thuận tiện đối chiếu.

### 1.2. Ghi nhận đồng tác giả và thống kê đóng góp cá nhân

Trong Tuần 09, các thành viên tiếp tục sử dụng tài khoản GitHub cá nhân để ghi nhận công việc. Khi tích hợp các nhánh cá nhân vào `develop`, nhóm sử dụng `--no-ff` để giữ nguyên lịch sử commit gốc.

Thông tin `Co-authored-by` được bổ sung tại 10 commit có sự phối hợp hoặc tích hợp công việc giữa các thành viên.

| STT | Commit | Nội dung | Đồng tác giả |
| :---: | :--- | :--- | :--- |
| 1 | [`79ce34e`](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e) | Tích hợp nhánh cá nhân Tuần 09 của Nguyên, từ `e4c4d37` đến `8c89a1d`. | Nguyễn Khôi Nguyên |
| 2 | [`352ec1f`](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f) | Tích hợp công việc giai đoạn 1 của Tân tại commit `0791dbb`. | Trần Trọng Tân |
| 3 | [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375) | Hoàn thiện đa ngôn ngữ, hộp thoại xác nhận giá do AI đề xuất và cách đọc header `x-total-count` trong k6. | Nguyễn Khôi Nguyên |
| 4 | [`a7e8892`](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892) | Tích hợp công việc giai đoạn 2 của Nguyên vào `develop`. | Nguyễn Khôi Nguyên |
| 5 | [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae) | Hoàn thiện ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, Operations i18n và các kịch bản Playwright `W9-01` đến `W9-03`. | Trần Trọng Tân |
| 6 | [`7feaa16`](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) | Tích hợp công việc giai đoạn 2 của Tân vào `develop`. | Trần Trọng Tân |
| 7 | [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18) | Bổ sung báo cáo tiến độ và khai báo sử dụng AI Tuần 09. | Nguyễn Khôi Nguyên, Trần Trọng Tân |
| 8 | [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89) | Cập nhật kết quả kiểm tra Gemini trên Staging và kế hoạch Tuần 10. | Nguyễn Khôi Nguyên, Trần Trọng Tân |
| 9 | [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95) | Bổ sung nội dung khai báo AI theo biểu mẫu của trường. | Nguyễn Khôi Nguyên, Trần Trọng Tân |
| 10 | [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9) | Rà soát báo cáo tiến độ và khai báo AI Tuần 09 theo góp ý của GVHD. | Nguyễn Khôi Nguyên, Trần Trọng Tân |

Nhóm thống kê số lượng commit trong lịch sử nhánh `develop` tại mốc `94e6fc9`, từ ngày 01/12/2026 đến ngày 09/12/2026 theo múi giờ Việt Nam (UTC+7), không tính merge commit.

| Thành viên | Số lượng commit | Nội dung đóng góp |
| :--- | :---: | :--- |
| Ngô Võ Tuấn An | **20** | 8 commit từ ngày 01–03/12 và 12 commit từ ngày 08–09/12, gồm mã nguồn, tích hợp hệ thống và cập nhật tài liệu. |
| Nguyễn Khôi Nguyên | **5** | Kiểm thử tải k6, biểu đồ doanh thu, AI Dynamic Pricing, cải thiện khả năng tiếp cận giao diện và báo cáo cá nhân. |
| Trần Trọng Tân | **24** | 23 commit cập nhật tài liệu Tuần 07–08 và 1 commit triển khai mã nguồn giai đoạn 1 Tuần 09 tại `0791dbb`. |
| **Tổng cộng** | **49** | Không tính merge commit. |

Ngoài số commit cá nhân trên, nhóm ghi nhận 10 commit có thông tin `Co-authored-by`, bao gồm cả commit triển khai và merge commit.

Số liệu thống kê gồm cả mã nguồn và tài liệu. Nội dung đóng góp cụ thể của từng thành viên được trình bày tại mục 2 để tránh đánh giá khối lượng công việc chỉ dựa trên số lượng commit.

### 1.3. Đối chiếu các hạng mục còn thiếu từ Tuần 08

| Hạng mục | Trạng thái Tuần 09 | Kết quả và minh chứng |
| :--- | :--- | :--- |
| Cấu hình `GEMINI_API_KEY` và kiểm tra AI trên Staging | Đã thực hiện trên 3 API AI | Cấu hình API Key trong GitHub Secrets, chuyển model mặc định sang `gemini-3.5-flash-lite` và triển khai tại `main @ 82fd642`. Theo kết quả kiểm tra ngày 09/12/2026, ba API `/api/ai/smart-search`, `/api/ai/concierge` và `/api/ai/chat` đều trả HTTP 200 với `isFallback: false`. |
| Kiểm thử tải k6 trên Staging | Hoàn thành một phần | Kiểm thử tìm kiếm phòng ở mức load 50 VUs đạt các ngưỡng đặt ra. Mức stress 100 VUs chưa đạt ngưỡng `p99` của API danh mục tỉnh, ghi nhận 488,31 ms so với ngưỡng 400 ms. Kiểm thử tải SignalR được chuyển sang Tuần 10. |
| Xuất hóa đơn PDF có mã QR, gửi email và đối soát VietQR | Chưa hoàn tất | Kết quả kiểm tra cơ sở dữ liệu Staging ở chế độ chỉ đọc ngày 05/12/2026 ghi nhận 15 đơn đặt phòng, 6 giao dịch thanh toán và 0 bản ghi hóa đơn. Do chưa có dữ liệu hóa đơn mẫu và tài khoản kiểm thử phù hợp, nhóm chưa nghiệm thu đầy đủ các chức năng này. |

Các hạng mục chưa hoàn thành được đưa vào kế hoạch ưu tiên của Tuần 10.

---

## 2. Kết quả công việc của từng thành viên

### 2.1. Ngô Võ Tuấn An (`24TX810001`)

#### a. Hoàn thiện giao diện đặt phòng trực tuyến

- Rà soát và loại bỏ các cơ sở lưu trú giả lập phục vụ kiểm thử k6 khỏi danh sách hiển thị trên trang đặt phòng công khai.
- Bổ sung bộ lọc theo bán kính và chức năng hiển thị bản đồ OpenStreetMap.
- Khắc phục lỗi tràn thanh tiêu đề trên màn hình điện thoại và đồng bộ các bộ lọc tìm kiếm.
- Cải thiện giao diện đặt phòng và xử lý các nội dung hình ảnh liên quan.
- Sửa lỗi xác định tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ hóa đơn.

**Minh chứng:** [`4e4f18d`](https://github.com/GinNgo/hotel-saas-v2/commit/4e4f18d), [`114ba4b`](https://github.com/GinNgo/hotel-saas-v2/commit/114ba4b), [`a2707b2`](https://github.com/GinNgo/hotel-saas-v2/commit/a2707b2), [`e327407`](https://github.com/GinNgo/hotel-saas-v2/commit/e327407), [`e0459fe`](https://github.com/GinNgo/hotel-saas-v2/commit/e0459fe), [`a9ae747`](https://github.com/GinNgo/hotel-saas-v2/commit/a9ae747), [`994ee3f`](https://github.com/GinNgo/hotel-saas-v2/commit/994ee3f), [`3d00abb`](https://github.com/GinNgo/hotel-saas-v2/commit/3d00abb).

#### b. Chuẩn bị cấu trúc cơ sở dữ liệu nền tảng – Bước 0

Bổ sung bốn thực thể phục vụ các chức năng vận hành mới:

| Thực thể | Mục đích |
| :--- | :--- |
| `GuestProfile` | Quản lý hồ sơ khách hàng độc lập với dữ liệu đặt phòng. |
| `CashierShift` | Quản lý ca thu ngân và đối soát tiền cuối ca. |
| `SmartLockDevice` | Quản lý thiết bị khóa thông minh theo từng phòng. |
| `SmartLockAccessLog` | Lưu nhật ký cấp lại và thu hồi mã PIN khóa phòng. |

- Bổ sung 3 enum và 4 cấu hình EF Core.
- Cập nhật `ApplicationDbContext` và bộ lọc truy vấn theo doanh nghiệp.
- Tạo migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock` cho các thực thể mới.
- Chuẩn bị cơ sở dữ liệu để các thành viên tiếp tục triển khai những chức năng phụ thuộc vào Bước 0.

**Minh chứng:** [`10de337`](https://github.com/GinNgo/hotel-saas-v2/commit/10de337).

#### c. Xây dựng chức năng đa ngôn ngữ và cải thiện giao diện sáng/tối

- Xây dựng `I18nService`, `TranslatePipe` và thành phần chuyển đổi ngôn ngữ `LanguageSwitcherComponent`.
- Tổ chức từ điển tiếng Việt và tiếng Anh theo ba nhóm: `core`, `operations` và `catalog-reports`.
- Bổ sung kiểm thử đối chiếu khóa dịch và tham số giữa hai ngôn ngữ. Kết quả `i18n.service.spec.ts` đạt 22/22 bài kiểm thử.
- Tích hợp chức năng chuyển đổi ngôn ngữ vào `AdminLayout`, `GuestLayout` và `AuthLayout`.
- Áp dụng bản dịch cho các trang xác thực, quản trị tài khoản, quản lý doanh nghiệp, nhật ký kiểm toán, kiểm tra tình trạng hệ thống, ảnh quảng cáo, hợp đồng và gói dịch vụ.
- Điều chỉnh `PageHeaderComponent` và `StatusBadgeComponent` sử dụng các biến màu CSS phù hợp với giao diện sáng/tối.

**Minh chứng:** [`796977c`](https://github.com/GinNgo/hotel-saas-v2/commit/796977c), [`09fb24f`](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f), [`f3544ee`](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee).

#### d. Bổ sung Playwright CI, cập nhật tài liệu thiết kế và khắc phục lỗ hổng bảo mật

- Xây dựng workflow `.github/workflows/playwright-e2e.yml` để hỗ trợ thực hiện kiểm thử Playwright trên GitHub Actions.
- Cập nhật ba tài liệu thiết kế hệ thống:
  - `docs/sdd/01-erd.md`.
  - `docs/sdd/06-api-design.md`.
  - `docs/sdd/08-deployment-diagram.md`.
- Khắc phục lỗ hổng bảo mật mức Critical `GHSA-v36f-rjg3-3v46` liên quan đến thư viện `websocket-driver`.
- Sử dụng `npm audit fix` mà không dùng tùy chọn `--force` để duy trì khả năng tương thích với Firebase.

Kết quả kiểm tra bằng `npm audit --audit-level=critical` ghi nhận mã thoát `0` và không còn lỗ hổng mức Critical. Các cảnh báo bảo mật mức High còn lại được tiếp tục xử lý trong Tuần 10.

Workflow Playwright đã được bổ sung vào mã nguồn nhưng chưa nghiệm thu đầy đủ trên GitHub Actions với các tài khoản kiểm thử Staging.

**Minh chứng:** [`b85500f`](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f), [`18a17ab`](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab).

#### e. Cấu hình Gemini AI trên Staging

Trong quá trình kiểm tra API Key thực tế từ Google AI Studio, model `gemini-2.5-flash` trả về HTTP 404. Khi chuyển sang `gemini-3.5-flash-lite`, yêu cầu tiếp tục gặp lỗi HTTP 400 do tham số `thinkingConfig` chưa phù hợp với model mới.

Các nội dung được điều chỉnh gồm:

- Chuyển model mặc định sang `gemini-3.5-flash-lite`.
- Cập nhật `GeminiAiClient.cs`, `GeminiOptions.cs`, `appsettings.json`, các file Docker Compose và script `vps-rolling-update.sh`.
- Chỉ gửi tham số `thinkingConfig` đối với các model thuộc dòng `gemini-2.5-*`.
- Bổ sung bài kiểm thử để kiểm tra khả năng tương thích với cấu hình model trước đó.
- Cấu hình `GEMINI_API_KEY` trong GitHub Secrets và triển khai mã nguồn lên VPS.

Theo kết quả kiểm tra trực tiếp của nhóm ngày 09/12/2026, cả ba API AI trên Staging đều trả về HTTP 200, sử dụng `gemini-3.5-flash-lite` và không sử dụng cơ chế dự phòng (`isFallback: false`).

**Minh chứng:**

- [Commit 283ec09](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09).
- [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48).
- [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).
- [Báo cáo cá nhân Ngô Võ Tuấn An](BAO-CAO-TUAN-9-NGO-VO-TUAN-AN-24TX810001.md).

---

### 2.2. Nguyễn Khôi Nguyên (`24TX810011`)

Trong Tuần 09, em tập trung thực hiện kiểm thử tải chức năng tìm kiếm phòng trên Staging, bổ sung biểu đồ doanh thu và xây dựng giao diện áp dụng mức giá do AI đề xuất.

Bên cạnh những công việc thực hiện trên nhánh cá nhân, phần đa ngôn ngữ và các chức năng còn thiếu được tiếp tục hoàn thiện cùng An sau khi Bước 0 được tích hợp vào `develop`.

#### a. Kiểm thử tải chức năng tìm kiếm phòng bằng k6

Tiếp tục công việc từ Tuần 08, em thực hiện kiểm thử kịch bản `public-search.k6.js` trên môi trường Staging ở hai mức tải load và stress.

**Kết quả kiểm thử ngày 05/12/2026:**

| Chỉ số | Load | Stress |
| :--- | :---: | :---: |
| Số người dùng ảo tối đa | 50 VUs | 100 VUs |
| Số lượt lặp | 4.580 | 7.871 |
| Tổng số yêu cầu HTTP | 9.161 | 15.743 |
| API danh mục tỉnh – p95 | 79,86 ms | 108,91 ms |
| API danh mục tỉnh – p99 | Đạt ngưỡng | 488,31 ms |
| Kết quả ngưỡng kiểm thử | Đạt | Chưa đạt |

Ở mức load 50 VUs, thời gian phản hồi `p95` của các yêu cầu tìm kiếm phòng thành công đạt 114,79 ms. Trong 4.580 yêu cầu tìm kiếm, có 720 yêu cầu trả HTTP 200 và 3.860 yêu cầu trả HTTP 429 do hệ thống giới hạn 120 yêu cầu/phút trên mỗi địa chỉ IP.

Các phản hồi HTTP 429 được ghi nhận riêng, không tính chung với lỗi HTTP theo cấu hình k6 hiện tại.

Ở mức stress 100 VUs, thời gian phản hồi `p99` của API danh mục tỉnh đạt 488,31 ms, vượt ngưỡng 400 ms. Kịch bản kết thúc với mã thoát `99` do không đạt ngưỡng này.

Kết quả trên phản ánh hiệu năng của hệ thống trong điều kiện có áp dụng rate limit theo IP, chưa đại diện cho khả năng chịu tải khi không giới hạn tần suất. Hai lần kiểm thử cũng chưa bật chức năng AI Smart Search.

Phần tối ưu API danh mục tỉnh và kiểm thử tải SignalR trên Staging được tiếp tục thực hiện trong Tuần 10.

**Minh chứng:**

- [Commit e4c4d37](https://github.com/GinNgo/hotel-saas-v2/commit/e4c4d37).
- [PUBLIC-SEARCH-LOAD-2026-12-05.md](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md).
- [PUBLIC-SEARCH-STRESS-2026-12-05.md](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

#### b. Xây dựng biểu đồ doanh thu và giao diện AI Dynamic Pricing

- Sử dụng Chart.js để xây dựng `RevenueChartsComponent` và tích hợp vào hai trang Dashboard và Reports.
- Bổ sung bảng dữ liệu thay thế nhằm hỗ trợ người dùng sử dụng trình đọc màn hình.
- Khắc phục lỗi kiểu dữ liệu `number | null` tại phần hiển thị thông tin biểu đồ bằng cách sử dụng dấu gạch ngang khi giá trị không tồn tại.
- Xây dựng khu vực hiển thị mức giá phòng do AI đề xuất trên trang Rates.
- Bổ sung chức năng áp dụng mức giá đề xuất vào quá trình quản lý giá phòng.

**Minh chứng:** [`4f59ac5`](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5), [`eaaf722`](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722), [`8c89a1d`](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d).

#### c. Cải thiện khả năng tiếp cận giao diện

- Bổ sung và điều chỉnh các thuộc tính ARIA tại những thành phần giao diện liên quan.
- Rà soát thứ tự di chuyển giữa các thành phần bằng phím `Tab`.
- Cải thiện khả năng thao tác bằng bàn phím và hỗ trợ trình đọc màn hình.

Các thay đổi mới tập trung vào những màn hình thuộc phạm vi công việc Tuần 09. Nhóm chưa có biên bản đánh giá đầy đủ theo chuẩn WCAG 2.1 AA cho toàn bộ các màn hình trong kế hoạch.

**Minh chứng:** [`6c9f1f8`](https://github.com/GinNgo/hotel-saas-v2/commit/6c9f1f8).

#### d. Phối hợp hoàn thiện sau khi Bước 0 được tích hợp

Sau khi khung `core/i18n` được đưa vào nhánh `develop`, An và Nguyên tiếp tục phối hợp hoàn thiện các nội dung còn thiếu:

- Xây dựng hai file từ điển `catalog-reports.vi.ts` và `catalog-reports.en.ts`.
- Áp dụng đa ngôn ngữ cho năm màn hình: Reports, Dashboard, Rates, Room Types và Promotions.
- Bổ sung hộp thoại xác nhận trước khi áp dụng mức giá do AI đề xuất.
- Hiển thị cảnh báo khi mức thay đổi giá từ 20% trở lên.
- Hỗ trợ đóng hộp thoại bằng phím `Escape` và quản lý vùng focus khi thao tác bằng bàn phím.
- Điều chỉnh cách đọc header `x-total-count` trong `public-search.k6.js` để không phân biệt chữ hoa và chữ thường.

Kết quả kiểm thử trong phạm vi thay đổi:

| Hạng mục | Kết quả |
| :--- | :--- |
| Kiểm tra cú pháp `public-search.k6.js` bằng `node --check` | Không phát hiện lỗi |
| Vitest | 67/67 PASS |

Phần công việc phối hợp được ghi nhận tại commit [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375), có thông tin `Co-authored-by: Nguyễn Khôi Nguyên`, và được tích hợp vào `develop` tại [`a7e8892`](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892).

#### e. Những nội dung chưa hoàn thành

Qua kiểm tra cơ sở dữ liệu Staging ngày 05/12/2026, hệ thống có 15 đơn đặt phòng và 6 giao dịch thanh toán nhưng chưa có bản ghi hóa đơn.

Do chưa có dữ liệu và tài khoản kiểm thử phù hợp, em chưa thực hiện đầy đủ các nội dung:

- Kiểm tra xuất hóa đơn PDF có mã QR.
- Gửi email đính kèm hóa đơn PDF qua SMTP.
- Đối soát giao dịch VietQR 2.000 đồng thông qua SePay.
- Kiểm thử tải SignalR trên Staging.
- Hoàn thiện biên bản đánh giá WCAG 2.1 AA.

Các nội dung này được chuyển sang Tuần 10 để tiếp tục thực hiện.

**Minh chứng:**

- [Commit 8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d).
- [Commit 79ce34e – Tích hợp công việc trên nhánh cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e).
- [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md).

---

### 2.3. Trần Trọng Tân (`24TX810025`)

Trong Tuần 09, em phụ trách triển khai chức năng quản lý ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đa ngôn ngữ cho các phân hệ vận hành và mở rộng kiểm thử Playwright E2E.

Tại thời điểm bắt đầu thực hiện, các thực thể và cấu trúc cơ sở dữ liệu mới thuộc Bước 0 chưa được tích hợp vào nhánh `develop`. Vì vậy, công việc được chia thành hai giai đoạn: chuẩn bị các thành phần có thể triển khai độc lập và phối hợp hoàn thiện sau khi cấu trúc cơ sở dữ liệu nền tảng được tích hợp.

#### a. Giai đoạn 1 – Công việc thực hiện trên nhánh cá nhân

**T01 – Quản lý ca thu ngân (CashierShift)**

- Xây dựng `CashierShiftReconciliationCalculator` để tính toán số tiền đối soát cuối ca.
- Xây dựng `CashierShiftValidationRules` để kiểm tra dữ liệu đầu vào của các thao tác mở và đóng ca.
- Rà soát cách xử lý giao dịch thanh toán, hoàn tiền và các trường hợp trùng lặp giao dịch.
- Chuẩn bị giao diện `CashierShiftPanelComponent` phục vụ việc quản lý ca thu ngân.
- Bổ sung 14 bài kiểm thử xUnit và 4 bài kiểm thử Vitest.

Các thành phần trong giai đoạn này được xây dựng độc lập với cơ sở dữ liệu, chưa kết nối với API quản lý ca thu ngân.

**T02 – Quản lý hồ sơ khách hàng (GuestProfile)**

- Xây dựng `GuestProfileValidationRules` để kiểm tra dữ liệu hồ sơ khách hàng.
- Hỗ trợ trường hợp khách hàng không có số điện thoại.
- Bổ sung cơ chế che thông tin căn cước công dân và hộ chiếu theo dạng `********1234` khi người dùng không có quyền xem đầy đủ.
- Chuẩn bị giao diện `GuestProfileFormComponent` để nhập và cập nhật thông tin khách hàng, trạng thái VIP và danh sách đen.
- Bổ sung 14 bài kiểm thử xUnit và 4 bài kiểm thử Vitest.

Việc lưu trữ hồ sơ khách hàng vào bảng `GuestProfiles` được thực hiện ở giai đoạn tiếp theo sau khi Bước 0 hoàn thành.

**T03 – Quản lý khóa phòng thông minh (SmartLock)**

- Xây dựng `SmartLockPinMasker` để che mã PIN trước khi hiển thị.
- Xây dựng `SmartLockDeviceValidationRules` nhằm kiểm tra thông tin thiết bị khóa phòng.
- Chuẩn bị giao diện `SmartLockDrawerComponent` phục vụ quản lý thiết bị khóa và các thao tác liên quan đến mã PIN.
- Bảo đảm giao diện không hiển thị mã PIN nguyên bản.
- Bổ sung 36 bài kiểm thử xUnit và 4 bài kiểm thử Vitest.

Phần chức năng trong giai đoạn này sử dụng cơ chế mô phỏng, chưa kiểm chứng với thiết bị khóa vật lý thực tế.

**T04 – Đa ngôn ngữ, kiểm tra giao diện điện thoại và Playwright E2E**

- Rà soát 1.143 chuỗi văn bản trên 26 file giao diện thuộc các phân hệ vận hành.
- Chuẩn bị bản nháp từ điển gồm 353 cặp khóa dịch tiếng Việt và tiếng Anh, bảo đảm các khóa tương ứng giữa hai ngôn ngữ.
- Kiểm tra sáu màn hình vận hành trên kích thước điện thoại `375×812`. Kết quả ghi nhận không có hiện tượng tràn ngang (`0 px`).
- Xây dựng file `frontend/e2e/week9-operations.spec.ts` với hai kịch bản `W9-04` và `W9-05`.
- Chuẩn bị các nội dung kiểm thử còn phụ thuộc vào API và cơ sở dữ liệu mới.

Trong giai đoạn này, bản nháp từ điển được giữ riêng để tránh xung đột với khung `core/i18n` do An phụ trách.

**Kết quả kiểm thử giai đoạn 1**

| Hạng mục | Kết quả |
| :--- | :--- |
| Số file thay đổi | 17 file |
| Backend Unit Tests bổ sung | 64/64 PASS |
| Frontend Unit Tests bổ sung | 12/12 PASS |
| Tổng số Unit Tests bổ sung | 76 bài |
| Backend Regression Tests | 1.065/1.065 PASS |
| Frontend Vitest | 922/922 PASS trên 78 file |
| Playwright Tuần 09 – W9-04 và W9-05 | 2/2 PASS |
| Playwright tổng hợp Tuần 08 và Tuần 09 | 13/14 PASS |
| Responsive Mobile `375×812` | 6/6 màn hình, không tràn ngang |

Trong quá trình kiểm thử, hai giới hạn được ghi nhận:

- Kịch bản Flow 06 trong `core-flows.spec.ts:177` sử dụng giờ nhận phòng cố định `14:00`, khiến kết quả có thể không ổn định khi chạy sau 14:30.
- Kịch bản `W9-04` đạt các điều kiện kiểm thử trong phạm vi hiện tại nhưng phản hồi gửi email ghi nhận `sent: false`. Vì vậy, chưa thể xác nhận chức năng gửi email qua SMTP thực tế đã thành công.

Phần công việc giai đoạn 1 được commit bằng tài khoản GitHub cá nhân `trantrongtan096` tại commit [`0791dbb`](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb) ngày 07/12/2026 trên nhánh `feature/tan-week9-shift-guestprofile-smartlock`.

Ngày 08/12/2026, An tích hợp phần công việc này vào `develop` tại commit [`352ec1f`](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f), giữ nguyên lịch sử commit gốc và bổ sung thông tin đồng tác giả.

#### b. Giai đoạn 2 – Phối hợp hoàn thiện sau Bước 0

Sau khi các thực thể và migration thuộc Bước 0 được tích hợp, An và Tân tiếp tục phối hợp hoàn thiện các chức năng đã chuẩn bị ở giai đoạn 1.

**Quản lý ca thu ngân**

- Xây dựng các Command, Query và Handler theo mô hình CQRS.
- Bổ sung `CashierShiftsController` để cung cấp API quản lý ca thu ngân.
- Áp dụng kiểm tra quyền thuộc nhóm chức năng `PAYMENTS`.
- Kết nối chức năng quản lý ca với cơ sở dữ liệu và giao diện tại trang `/payments`.

**Quản lý hồ sơ khách hàng**

- Cập nhật `GuestsController` để đọc và ghi dữ liệu từ bảng `GuestProfiles`.
- Kết nối các chức năng xử lý hồ sơ khách hàng với cơ sở dữ liệu.
- Tích hợp dịch vụ và giao diện quản lý hồ sơ khách hàng tại trang `/guests`.

**Quản lý khóa phòng thông minh**

- Bổ sung `SmartLocksController` để quản lý thiết bị khóa phòng.
- Ghi nhận nhật ký vào `SmartLockAccessLogs` khi thực hiện cấp lại hoặc thu hồi mã PIN.
- Duy trì cơ chế che mã PIN trong dữ liệu trả về và trên giao diện.
- Tích hợp chức năng quản lý khóa thông minh tại trang `/rooms`.

**Đa ngôn ngữ và Playwright E2E**

- Hoàn thiện hai file từ điển `operations.vi.ts` và `operations.en.ts`, bảo đảm các khóa dịch tương ứng giữa hai ngôn ngữ.
- Kết nối các dịch vụ và giao diện đã chuẩn bị với hệ thống.
- Bổ sung ba kịch bản Playwright:
  - `W9-01` – Quản lý ca thu ngân.
  - `W9-02` – Quản lý hồ sơ khách hàng.
  - `W9-03` – Quản lý khóa phòng thông minh.

**Kết quả kiểm thử trong phạm vi giai đoạn 2**

| Hạng mục | Kết quả |
| :--- | :--- |
| Application.Tests | 206/206 PASS |
| WebApi.Tests | 8/8 PASS |
| Frontend Vitest | 102/102 PASS trên 8 file |

Các kết quả trên được ghi nhận trong quá trình phối hợp triển khai, không cộng gộp vào tổng số kiểm thử CI của nhánh `develop`.

Phần công việc giai đoạn 2 được ghi nhận tại commit [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae), do An thực hiện commit tích hợp và có thông tin `Co-authored-by: Trần Trọng Tân`. Sau đó, mã nguồn được hợp nhất vào `develop` tại [`7feaa16`](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).

#### c. Rà soát và chuẩn hóa báo cáo Tuần 07–08

Ngoài công việc triển khai mã nguồn, em tiếp tục rà soát các báo cáo tiến độ, tài liệu giải trình và khai báo sử dụng AI của Tuần 07–08.

Từ ngày 01/12 đến ngày 04/12/2026, phần công việc này được ghi nhận qua 23 commit trên nhánh `develop`, bao gồm:

- Chuẩn hóa văn phong và bố cục báo cáo.
- Đối chiếu thông tin đóng góp của các thành viên.
- Kiểm tra số liệu và liên kết minh chứng.
- Điều chỉnh nội dung khai báo AI theo biểu mẫu của trường.

Các commit trên thuộc nhóm công việc cập nhật tài liệu, được thống kê riêng với commit triển khai mã nguồn Tuần 09.

#### d. Những nội dung cần tiếp tục thực hiện

Các chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh đã được tích hợp vào mã nguồn chung. Tuy nhiên, việc nghiệm thu các chức năng trên Staging vẫn cần thực hiện thêm.

Trong Tuần 10, các nội dung cần tiếp tục gồm:

- Khắc phục lỗi phụ thuộc vào giờ nhận phòng cố định trong Flow 06.
- Chạy lại đầy đủ 17 kịch bản Playwright của Tuần 08 và Tuần 09.
- Thực hiện kiểm thử Playwright có xác thực trên Staging.
- Kiểm chứng chức năng gửi email hóa đơn qua SMTP thực tế.
- Nghiệm thu các nghiệp vụ lễ tân, thu ngân và buồng phòng trên Staging.
- Tiếp tục kiểm chứng các chức năng liên quan đến khóa phòng thông minh trong phạm vi môi trường thử nghiệm.

**Minh chứng:**

- [Commit 0791dbb – Công việc trên nhánh cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb).
- [Commit 352ec1f – Tích hợp giai đoạn 1](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f).
- [Commit 1ab6aae – Phối hợp hoàn thiện giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [Commit 7feaa16 – Tích hợp giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).
- [Báo cáo cá nhân Trần Trọng Tân – Giai đoạn 1](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).

---

## 3. Kết quả kiểm thử và triển khai Tuần 09

### 3.1. Đối chiếu kết quả kiểm thử giữa Tuần 08 và Tuần 09

Kết quả kiểm thử tự động Tuần 09 được ghi nhận tại commit `283ec09` trên nhánh `develop` thông qua [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452).

Kết quả triển khai trên VPS được ghi nhận riêng tại commit `82fd642` trên nhánh `main` thông qua [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).

| Hạng mục | Tuần 08 (`680ce83`) | Tuần 09 (`283ec09`) | Thay đổi |
| :--- | :---: | :---: | :--- |
| Backend Build (.NET 10) | Thành công, 0 lỗi, 0 cảnh báo | Thành công, 0 lỗi, 0 cảnh báo | Duy trì |
| Backend Tests | 994/994 PASS | **1.074/1.074 PASS** | +80 bài kiểm thử |
| Frontend Build (Angular 22) | Thành công | Thành công | Duy trì |
| Frontend Vitest | 849/849 PASS trên 71 file | **955/955 PASS trên 81 file** | +106 bài kiểm thử, +10 file |
| Kiểm tra bảo mật mức Critical | Còn lỗ hổng `websocket-driver` | Không còn lỗ hổng mức Critical theo kết quả npm audit | Đã khắc phục |

Chi tiết kết quả Backend Tests Tuần 09:

| Nhóm kiểm thử | Kết quả |
| :--- | :---: |
| Application.Tests | 896/896 PASS |
| Domain.Tests | 1/1 PASS |
| WebApi.Tests | 177/177 PASS |
| **Tổng cộng** | **1.074/1.074 PASS** |

Kết quả Frontend ghi nhận 81/81 file kiểm thử thành công, tương ứng 955/955 bài Vitest.

Các bài kiểm thử được thực hiện trên nhánh cá nhân hoặc trong phạm vi từng giai đoạn triển khai được trình bày riêng tại mục 2, không cộng vào số liệu CI của nhóm.

### 3.2. Kết quả triển khai và kiểm tra Staging

Mã nguồn Tuần 09 được triển khai từ nhánh `main` tại commit `82fd642` thông qua [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48).

Kết quả [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) ghi nhận cả ba bước triển khai đều thành công:

| Bước triển khai | Kết quả |
| :--- | :---: |
| Kiểm tra phân tách dữ liệu giữa doanh nghiệp và chi nhánh | Thành công |
| Build và Push Docker Images | Thành công |
| Rolling Deploy trên VPS | Thành công |

Theo kết quả kiểm tra trực tiếp của nhóm trên `https://luxustay.duckdns.org` ngày 09/12/2026:

| Endpoint | Phương thức | HTTP Status | Kết quả |
| :--- | :---: | :---: | :--- |
| `/health` | GET | 200 | API phản hồi thành công. |
| `/health/ready` | GET | 200 | Kết nối PostgreSQL sẵn sàng. |
| `/metrics` | GET | 403 | Caddy chặn truy cập công khai. |
| `/swagger` | GET | 403 | Caddy chặn truy cập công khai. |
| `/api/metrics` | GET | 401 | Yêu cầu xác thực. |
| `/api/swagger` | GET | 401 | Yêu cầu xác thực. |
| `/api/ai/smart-search` | POST | 200 | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`. |
| `/api/ai/concierge` | POST | 200 | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`. |
| `/api/ai/chat` | POST | 200 | `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`. |

Kết quả kiểm tra của nhóm cho thấy ba API AI đã sử dụng model Gemini thực tế thay cho cơ chế dự phòng.

**Minh chứng:**

- [CI Run 48111831452 – Backend Tests](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452/job/147638651010).
- [CI Run 48111831452 – Frontend Tests](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452/job/147638650677).
- [CD Run 48126592681 – Rolling Deploy VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681/job/147693892123).

### 3.3. Phạm vi và giới hạn kiểm thử

Mặc dù các bài kiểm thử Backend và Frontend trên CI đều thành công, nhóm chưa nghiệm thu đầy đủ các chức năng trên Staging.

Kết quả kiểm thử tải tìm kiếm phòng ở mức load đạt các ngưỡng đặt ra, nhưng mức stress vẫn chưa đạt ngưỡng `p99` của API danh mục tỉnh. Chỉ số 0% lỗi HTTP trong kết quả k6 không đồng nghĩa với toàn bộ yêu cầu đều trả HTTP 200, do các phản hồi HTTP 429 được xử lý riêng.

Ngoài ra, nhóm chưa hoàn thành kiểm thử tải SignalR, gửi email hóa đơn qua SMTP thực tế, đối soát VietQR và toàn bộ các kịch bản Playwright có xác thực trên Staging.

Những nội dung này được ghi nhận để tiếp tục thực hiện trong Tuần 10.

---

## 4. Khai báo sử dụng AI

Trong Tuần 09, các thành viên sử dụng AI để hỗ trợ phân tích mã nguồn, triển khai chức năng, rà soát cấu hình, xử lý lỗi và xây dựng các bài kiểm thử.

Kết quả do AI hỗ trợ được kiểm tra và điều chỉnh theo yêu cầu nghiệp vụ, kiến trúc hệ thống và kết quả kiểm thử thực tế. Mỗi thành viên chịu trách nhiệm đối với phần công việc được phân công.

| Thành viên | Công cụ AI | Phiên bản / Model |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon |
| Nguyễn Khôi Nguyên | ChatGPT / Codex và Kiro | GPT-6 (Codex) và Claude Opus 5.5 |
| Trần Trọng Tân | Google Antigravity | Gemini 4 Neon |

Các công cụ và model AI trong bảng trên được ghi nhận theo khai báo của từng thành viên, phục vụ quá trình phát triển đề tài.

Riêng `gemini-3.5-flash-lite` là model được tích hợp trực tiếp vào hệ thống để hỗ trợ khách hàng, không phải model AI được khai báo cho công việc lập trình của các thành viên.

Nội dung prompt được tổng hợp theo từng nhiệm vụ đã thực hiện, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI.

Chi tiết công cụ, model, prompt, nội dung AI tạo ra và phần sinh viên đã sửa hoặc hoàn thiện được trình bày tại:

- [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md).
- [KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt](KHAI-BAO-AI-TUAN-9-DIEN-FORM.txt).

---

## 5. Các công việc còn lại và kế hoạch thực hiện Tuần 10

### 5.1. Các hạng mục ưu tiên chuyển tiếp từ Tuần 09

**Tối ưu hiệu năng và kiểm thử tải trên Staging**

- Rà soát và bổ sung bộ nhớ đệm cho API `GET /api/locations/provinces`.
- Tối ưu thời gian phản hồi `p99` ở mức stress 100 VUs từ 488,31 ms xuống dưới 400 ms.
- Chạy kiểm thử tải SignalR ở hai mức load và stress trên Staging.
- Thực hiện thêm kiểm thử tìm kiếm phòng có bật AI Smart Search (`AI_SMART_SEARCH=true`).
- Đối chiếu kết quả với tiêu chí `Q-03` và mục tiêu `KPI-04`: thời gian phản hồi `p95 <= 300 ms` ở mức load 50 VUs.

**Chuẩn bị dữ liệu và tài khoản kiểm thử trên Staging**

- Tạo tài khoản kiểm thử riêng cho các vai trò khách hàng, lễ tân, thu ngân, nhân viên buồng phòng, quản lý, chủ khách sạn và quản trị viên hệ thống theo phạm vi phân quyền hiện tại.
- Chuẩn bị dữ liệu đặt phòng, hóa đơn, thanh toán, hoàn tiền, hồ sơ khách hàng và phòng phục vụ kiểm thử các luồng nghiệp vụ.
- Bổ sung dữ liệu phục vụ kiểm thử phân quyền và truy cập chéo chi nhánh.
- Chuẩn bị hộp thư kiểm thử để xác nhận chức năng gửi và nhận email hóa đơn qua SMTP.
- Bảo đảm dữ liệu kiểm thử được quản lý riêng và có thể khôi phục trạng thái phù hợp sau mỗi lần kiểm thử.
- Kiểm tra xuất hóa đơn PDF có mã QR.
- Kiểm tra gửi email đính kèm hóa đơn PDF qua SMTP, xác nhận `sent: true`.
- Thực hiện đối soát giao dịch VietQR 2.000 đồng qua webhook SePay với dữ liệu trong bảng `Payments` và `Reservations`, phục vụ nghiệm thu tiêu chí `Q-02`.
- Lưu kết quả và ảnh minh chứng thực tế.

**Hoàn thiện kiểm thử Playwright E2E**

- Khắc phục lỗi giờ nhận phòng cố định trong `core-flows.spec.ts:177`, bảo đảm kịch bản không phụ thuộc vào thời điểm chạy trong ngày.
- Điều chỉnh kịch bản `W9-04` để hỗ trợ cấu hình địa chỉ email kiểm thử và phân biệt kết quả tạo hóa đơn PDF với kết quả gửi email qua SMTP.
- Kiểm thử lại toàn bộ 17 kịch bản Playwright trên Local.
- Thực hiện các kịch bản công khai và yêu cầu xác thực trên Staging sau khi có tài khoản và dữ liệu kiểm thử phù hợp.
- Kiểm chứng workflow `.github/workflows/playwright-e2e.yml` trên GitHub Actions.
- Ghi nhận số lượng kịch bản thành công, thất bại, bị bỏ qua hoặc chưa thể thực hiện, kèm theo kết quả kiểm thử và minh chứng.

### 5.2. Phân công công việc Tuần 10

#### a. Ngô Võ Tuấn An (`24TX810001`)

- Ưu tiên chuẩn bị tài khoản và dữ liệu kiểm thử trên Staging ngay đầu Tuần 10 để Nguyên và Tân có thể thực hiện các công việc nghiệm thu.
- Bổ sung dữ liệu phục vụ kiểm thử đặt phòng, hóa đơn, thanh toán, hoàn tiền, quản lý khách hàng, buồng phòng và phân quyền giữa các chi nhánh.
- Chuẩn bị hộp thư kiểm thử và cấu hình SMTP phục vụ việc kiểm chứng chức năng gửi email hóa đơn.
- Quản lý thông tin đăng nhập và các cấu hình nhạy cảm bằng GitHub Secrets hoặc biến môi trường phù hợp, không đưa trực tiếp vào mã nguồn.
- Phối hợp với Nguyên và Tân thống nhất cách sử dụng dữ liệu kiểm thử, tránh ảnh hưởng giữa các kịch bản.
- Hoàn thiện workflow Playwright E2E, bổ sung các cấu hình cần thiết và kiểm chứng các kịch bản yêu cầu xác thực trên Staging.
- Khắc phục các lỗ hổng bảo mật mức High còn lại liên quan đến `ws`, `vite` và `@grpc/grpc-js`.
- Thực hiện quét bảo mật bằng OWASP ZAP Baseline và ghi nhận kết quả.
- Diễn tập sao lưu và khôi phục PostgreSQL 17 bằng `pg_dump` và `pg_restore` trên cơ sở dữ liệu thử nghiệm.
- Đối chiếu dữ liệu trước và sau khi khôi phục, ghi nhận thời gian khôi phục và mức mất dữ liệu thực tế để đánh giá theo mục tiêu RTO/RPO.
- Rà soát nhánh giao diện thử nghiệm tại `593e83b` và đánh giá ảnh hưởng của các thay đổi đối với chức năng hiện tại. Chỉ tích hợp những nội dung cần thiết sau khi thống nhất với nhóm và kiểm thử lại.
- Chuẩn bị kịch bản tạo dữ liệu trình diễn cho 34 tỉnh/thành, tách biệt với dữ liệu phục vụ kiểm thử k6.
- Chuẩn bị phiên bản v2.0, khung báo cáo tổng kết và nội dung trình chiếu phục vụ bảo vệ đề tài.

#### b. Nguyễn Khôi Nguyên (`24TX810011`)

- Tối ưu bộ nhớ đệm trong `LocationsController.cs` và `LocationLookupService.cs`, hướng đến mục tiêu `p99 < 400 ms` ở mức stress 100 VUs.
- Bổ sung các bài kiểm thử đơn vị cho phần tối ưu hiệu năng.
- Chạy lại k6 Public Search ở hai mức load và stress sau khi tối ưu API danh mục tỉnh, đối chiếu kết quả trước và sau khi thay đổi.
- Thực hiện kiểm thử có bật AI Smart Search, theo dõi thời gian phản hồi, tỷ lệ lỗi, giới hạn tần suất và mức sử dụng API Gemini.
- Chạy kiểm thử tải SignalR ở mức load và stress trên Staging, bảo đảm không để lộ token trong file kết quả.
- Rà soát phạm vi hỗ trợ thanh toán VNPay trong hệ thống và thực hiện kiểm thử các chức năng còn thuộc phạm vi nghiệm thu của đề tài. Ưu tiên kiểm chứng quy trình thanh toán VietQR và đối soát giao dịch qua SePay.
- Nghiệm thu chức năng xuất hóa đơn PDF có mã QR và đối chiếu thông tin hóa đơn với dữ liệu trên hệ thống.
- Kiểm tra chức năng gửi email đính kèm hóa đơn PDF qua SMTP, xác nhận phản hồi gửi thành công và kiểm tra email thực tế tại hộp thư kiểm thử.
- Thực hiện đối soát giao dịch VietQR 2.000 đồng qua SePay, kiểm tra trạng thái thanh toán và dữ liệu đặt phòng sau khi hệ thống xử lý webhook.
- Lưu kết quả và ảnh minh chứng theo từng chức năng đã nghiệm thu.
- Hoàn thiện bảng kiểm tra WCAG 2.1 AA cho các màn hình chính, tập trung vào độ tương phản, thao tác bàn phím và thuộc tính ARIA.
- Thu thập tối thiểu 5 phiếu khảo sát SUS từ người dùng đóng vai khách đặt phòng và quản lý khách sạn.

#### c. Trần Trọng Tân (`24TX810025`)

**Hoàn thiện kiểm thử Playwright E2E**

- Khắc phục lỗi sử dụng giờ nhận phòng cố định tại `frontend/e2e/core-flows.spec.ts:177`, bảo đảm kịch bản kiểm thử không phụ thuộc vào thời điểm chạy trong ngày.
- Rà soát kịch bản `W9-04` trong `week9-operations.spec.ts`, bổ sung cấu hình địa chỉ email kiểm thử thông qua biến môi trường và phân biệt kết quả tạo hóa đơn PDF với kết quả gửi email qua SMTP.
- Kiểm thử lại toàn bộ 17 kịch bản Playwright, gồm 12 kịch bản Tuần 08 và 5 kịch bản Tuần 09, với mục tiêu đạt 17/17 trên Local.
- Thực hiện các kịch bản Playwright yêu cầu xác thực trên Staging sau khi An cung cấp tài khoản và dữ liệu kiểm thử phù hợp.
- Phối hợp với An kiểm chứng workflow Playwright E2E trên GitHub Actions.
- Ghi nhận đầy đủ số lượng kịch bản thành công, thất bại, bị bỏ qua hoặc chưa thể thực hiện.
- Lưu ảnh minh chứng và kết quả kiểm thử theo từng luồng nghiệp vụ.

**Nghiệm thu các nghiệp vụ vận hành**

Thực hiện kiểm thử chấp nhận người dùng (UAT) trên Staging đối với ba nhóm nghiệp vụ vận hành:

| Vai trò | Nội dung kiểm thử |
| :--- | :--- |
| Lễ tân | Đặt phòng tại quầy, nhận phòng, trả phòng, đổi mã PIN khóa phòng và kiểm tra cảnh báo khách thuộc danh sách đen. |
| Thu ngân | Mở ca, thu tiền, hoàn tiền, kiểm tra trường hợp trùng lặp giao dịch, đóng ca, đối soát tiền cuối ca và in hóa đơn A4. |
| Nhân viên buồng phòng | Nhận thông báo SignalR, cập nhật trạng thái dọn phòng và kiểm tra thời gian đệm dọn phòng 30 phút trên giao diện điện thoại `375×812`. |

Đối với chức năng khóa phòng thông minh, kết quả kiểm thử và nghiệm thu được ghi nhận trong phạm vi mô phỏng nếu chưa có thiết bị khóa vật lý thực tế.

Trong quá trình kiểm thử, các lỗi thuộc phạm vi công việc được rà soát và xử lý trên nhánh cá nhân. Những lỗi cần thay đổi mã nguồn ngoài phạm vi được ghi nhận kèm minh chứng và trao đổi với nhóm trưởng trước khi thực hiện.

**Đo thời gian thực hiện nghiệp vụ và khảo sát người dùng**

- Đo thời gian thao tác thực tế đối với chức năng tìm kiếm và giữ phòng trực tuyến, đối chiếu với mục tiêu `KPI-01 <= 3 phút`.
- Đo thời gian thực hiện nghiệp vụ nhận phòng và trả phòng tại quầy, đối chiếu với mục tiêu `KPI-02 <= 2 phút`.
- Ghi nhận thời gian thực hiện, kết quả hoàn thành và các lỗi phát sinh theo từng lượt thao tác.
- Thu thập tối thiểu 5 phiếu khảo sát SUS từ người dùng trực tiếp trải nghiệm các nghiệp vụ lễ tân, thu ngân và buồng phòng.
- Tổng hợp và phân tích kết quả khảo sát. Kết hợp với phần khảo sát của Nguyên, nhóm đặt mục tiêu thu thập ít nhất 10 phiếu và đạt điểm SUS từ 80 trở lên.

Kết quả đo KPI và khảo sát SUS được ghi nhận theo quá trình trải nghiệm thực tế của người dùng, tách biệt với thời gian thực thi các bài kiểm thử tự động.

**Tổng hợp kết quả và báo cáo**

- Tổng hợp kết quả kiểm thử Local, Staging, UAT, KPI và khảo sát SUS.
- Ghi nhận các chức năng đã nghiệm thu, những lỗi đã khắc phục và những nội dung chưa hoàn thành.
- Lưu ảnh minh chứng và biên bản kiểm thử, bảo đảm không để lộ thông tin đăng nhập hoặc dữ liệu cá nhân.
- Cập nhật báo cáo cá nhân và khai báo sử dụng AI Tuần 10.
- Ghi nhận công việc bằng tài khoản GitHub cá nhân và phối hợp với An để tích hợp mã nguồn vào nhánh `develop`.

Chi tiết phạm vi file, yêu cầu triển khai và tiêu chí nghiệm thu của từng thành viên được trình bày tại:

- [KE-HOACH-CHI-TIET-TUAN-10.md](../team/KE-HOACH-CHI-TIET-TUAN-10.md).
- [GIAO-VIEC-VA-PROMPT-TUAN-10.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-10.txt).

---

## 6. Tổng kết

Trong Tuần 09, nhóm đã triển khai các hạng mục về cấu trúc cơ sở dữ liệu, đa ngôn ngữ Việt/Anh, quản lý ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, biểu đồ doanh thu và giao diện áp dụng mức giá do AI đề xuất.

Nhóm đã bổ sung nội dung giải trình và thông tin đồng tác giả theo góp ý của giảng viên hướng dẫn, đồng thời duy trì việc ghi nhận công việc bằng tài khoản GitHub cá nhân.

Kết quả CI tại mốc `develop @ 283ec09` ghi nhận Backend đạt 1.074/1.074 và Frontend đạt 955/955 bài kiểm thử thành công. Mã nguồn được triển khai trên VPS tại `main @ 82fd642`. Theo kết quả kiểm tra của nhóm, cả ba API Gemini trên Staging đã sử dụng model `gemini-3.5-flash-lite` và không sử dụng cơ chế dự phòng.

Các nội dung chưa hoàn thành gồm tối ưu hiệu năng ở mức stress, kiểm thử tải SignalR, nghiệm thu xuất hóa đơn PDF có mã QR, gửi email hóa đơn, đối soát VietQR và kiểm thử Playwright có xác thực trên Staging.

Trong Tuần 10, nhóm tiếp tục hoàn thiện các nội dung trên, thực hiện nghiệm thu nghiệp vụ vận hành, kiểm tra bảo mật và chuẩn bị báo cáo tổng kết phục vụ bảo vệ đề tài.
