**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN TÁI KIỂM ĐỊNH KHẢ NĂNG TIẾP CẬN WCAG 2.1 AA (CHỈ TIÊU M08 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chứng Tuần 10:** [WCAG-21-AA-AUDIT-WEEK10.md](WCAG-21-AA-AUDIT-WEEK10.md) (`12/12/2026`, trước bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501))  
**Tài liệu liên quan:** [Cam kết sản phẩm & 19 Metric](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [Playwright Staging 19/19](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md)

---

## 1. Phạm vi & Phương pháp tái kiểm định

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời điểm thực thi** | `2026-12-17T12:48:40.680Z` (`19:48:40 UTC+7`) |
| **Môi trường & Phiên bản** | Live Staging `https://luxustay.duckdns.org` · `origin/main` tại [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5) (`sha-2db3912d01c5`) |
| **Công cụ & Bộ quy tắc** | `axe-core 4.14.1` chạy trên Chromium headless (Playwright) với bộ nhãn `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` |
| **Khung nhìn kiểm tra** | Desktop **`1365 × 900`** (quét `axe-core`, tiêu đề trang, ngôn ngữ `lang`, số thẻ `<h1>` hiển thị, `8` điểm dừng `Tab` đầu tiên) + Mobile **`375 × 812`** (đo `scrollWidth <= clientWidth`) |
| **Phạm vi tuyến màn hình** | **6 tuyến gốc Tuần 10** (`B2C Booking`, `Dashboard`, `Reports`, `Rates`, `Room Types`, `Promotions`) **+ tuyến mới thứ 7 Tuần 11** (`Platform Monitoring` `/platform-monitoring`, vai trò `SUPERADMIN`) |
| **Kết quả tổng quát** | **`6 / 6` tuyến gốc Tuần 10 đạt `0` vi phạm tự động WCAG 2.1 AA** (giảm từ `23` nút vi phạm về `0`); tuyến mới `/platform-monitoring` đạt `0` lỗi tương phản, `0 px` tràn ngang và ghi nhận minh bạch **`1` lỗi `serious` (`label-content-name-mismatch`)** đưa vào danh mục xử lý 1 dòng |

---

## 2. Đối chiếu Trước (Tuần 10 — `12/12/2026`) và Sau bản vá (Tuần 11 — `17/12/2026`) trên 6 tuyến gốc

| Tuyến màn hình (Vai trò) | Tuần 10: Lỗi tương phản (`color-contrast`) | Tuần 10: Lỗi khớp nhãn (`label-content-name-mismatch`) | Tuần 11 (`sha-2db3912d01c5`): Tổng vi phạm `axe-core` | Tuần 11: Hạng mục `incomplete` cần kiểm tra thủ công | Tuần 11: Tiêu đề `<title>` (WCAG 2.4.2) | Tuần 11: Focus `8` Tab đầu / Tràn ngang `375×812` / Lỗi HTTP & Console |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| **1. B2C Booking** (`/` -> `/booking`, Public) | `0` | `2` | **`0`** (`28` passes) | `30` (`28` `color-contrast` + `2` `label-content-name-mismatch`) | `LuxeStay — Đặt phòng khách sạn, resort & homestay` | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **2. Dashboard** (`/dashboard`, `OWNER`) | `1` | `2` | **`0`** (`27` passes) | `0` | `Tổng quan vận hành — LuxeStay` *(riêng biệt)* | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **3. Reports** (`/reports`, `OWNER`) | `2` | `3` | **`0`** (`34` passes) | `16` (`16` `color-contrast`) | `Báo cáo & Thống kê — LuxeStay` *(riêng biệt)* | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **4. Rates** (`/rates`, `OWNER`) | `2` | `5` | **`0`** (`28` passes) | `6` (`6` `color-contrast`) | `Bảng giá phòng & Lịch sử hiệu lực — LuxeStay` *(riêng biệt)* | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **5. Room Types** (`/room-types`, `OWNER`) | `1` | `2` | **`0`** (`27` passes) | `7` (`7` `color-contrast`) | `Danh mục loại phòng — LuxeStay` *(riêng biệt)* | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **6. Promotions** (`/promotions`, `OWNER`) | `1` | `2` | **`0`** (`28` passes) | `0` | `Khuyến mãi & Mã ưu đãi — LuxeStay` *(riêng biệt)* | `8/8` có viền focus · `0 px` (`375/375`) · `0` lỗi |
| **Tổng 6 tuyến gốc Tuần 10** | **`7`** | **`16`** | **`0` vi phạm (`6 / 6` sạch)** | **`59` nút `incomplete`** (`57` tương phản + `2` nhãn B2C) | **`5 / 5` tuyến quản trị có `<title>` tiếng Việt duy nhất** | **`48 / 48` điểm Tab có focus · `0 px` tràn ngang · `0` lỗi** |

### Các hạng mục Tuần 10 đã được xử lý triệt để:
1. **Tương phản màu văn bản (WCAG 1.4.3):** Toàn bộ `7` nút vi phạm tương phản ghi nhận ở Tuần 10 (`3,76:1` trên huy hiệu trắng-nền-xanh dùng chung, bộ lọc khoảng ngày ở `Reports` và chữ phụ `11px` `4,42:1` ở `Rates`) đều đã giảm về **`0` vi phạm tự động** trên cả `6/6` tuyến.
2. **Khớp nhãn hiển thị và tên tiếp cận (WCAG 2.5.3):** Toàn bộ `16` nút vi phạm `label-content-name-mismatch` trên thanh điều hướng quản trị và bộ điều khiển ngôn ngữ/vị trí B2C của Tuần 10 đã được khắc phục về **`0` vi phạm tự động**.
3. **Tiêu đề trang phân biệt theo tuyến (WCAG 2.4.2):** Cả `5/5` tuyến quản trị (`Dashboard`, `Reports`, `Rates`, `Room Types`, `Promotions`) không còn dùng chung tiêu đề B2C mà đã hiển thị tiêu đề tiếng Việt riêng biệt, kèm `lang="vi"` và đúng `1` thẻ `<h1>` hiển thị trên mỗi trang.
4. **Điều hướng bàn phím cơ bản & Responsive di động:** Điểm dừng `Tab` đầu tiên trên mọi tuyến là liên kết bỏ qua `"Đến nội dung chính"` (`2px solid` outline), `8/8` điểm dừng `Tab` đầu tiên đều có chỉ báo focus rõ (`outline` hoặc `box-shadow`), và `6/6` tuyến đạt `scrollWidth = 375px = clientWidth` (`0 px` tràn ngang tại `375 × 812`).

---

## 3. Kết quả kiểm định tuyến mới thứ 7: `/platform-monitoring` (`SUPERADMIN`)

| Tiêu chí kiểm tra trên `/platform-monitoring` | Kết quả đo thực tế (`sha-2db3912d01c5`) | Trạng thái |
| :--- | :--- | :---: |
| Ngôn ngữ tài liệu & cấu trúc đề mục | `lang="vi"`, `1` thẻ `<h1>` hiển thị (`"Trung tâm Giám sát & Truy vết 4 Tầng"`) | **PASS** |
| Tiêu đề trình duyệt (`<title>`, WCAG 2.4.2) | `"Trung tâm Giám sát 4 Tầng — LuxeStay"` (duy nhất) | **PASS** |
| Lỗi tương phản tự động (`color-contrast`) | **`0` vi phạm** (`1` nút `color-contrast` ở trạng thái `incomplete` cần rà soát thủ công) | **PASS (tự động)** |
| Số quy tắc `axe-core` đạt (`passes`) | `28` quy tắc | **PASS** |
| Chỉ báo tiêu điểm bàn phím (`8` bước `Tab` đầu) | **`8 / 8`** có chỉ báo rõ (`2px solid` outline hoặc `box-shadow`, bắt đầu từ `"Đến nội dung chính"`) | **PASS** |
| Tràn ngang di động (`375 × 812`) | `scrollWidth = 375`, `clientWidth = 375` (**`0 px` tràn ngang**) | **PASS** |
| Lỗi HTTP (`>= 400`) & lỗi Console trình duyệt | `0` lỗi HTTP · `0` lỗi Console | **PASS** |
| **Vi phạm tự động ghi nhận (`axe-core`)** | **`1` vi phạm mức `serious`: `label-content-name-mismatch` (`wcag253`, mục tiêu `.border-l-4`)** | **OPEN — Backlog 1 dòng** |

### Phân tích nguyên nhân gốc lỗi trên `/platform-monitoring` & Quyết định bảo toàn mốc kiểm chứng
- **Nguyên nhân đã xác minh trong mã nguồn:** Tại `frontend/src/app/layouts/admin-layout/admin-layout.ts` dòng **472**, liên kết thanh điều hướng `/platform-monitoring` gắn thuộc tính `[attr.aria-label]="'nav.platformMonitoring' | t"` (`"Giám sát 4 tầng"`), trong khi dòng **477** hiển thị nhãn trực quan bổ sung `4-Tier` (dù gắn `aria-hidden="true"`). Khi tuyến đang kích hoạt (có lớp `.border-l-4`), quy tắc `label-content-name-mismatch` của `axe-core` đối chiếu văn bản hiển thị với tên tiếp cận bị ghi đè bởi `aria-label` và báo không khớp. (Liên kết liền kề `/ops-readiness` tại dòng 456–465 không đặt `[attr.aria-label]` nên không bị cảnh báo).
- **Hướng khắc phục (1 dòng):** Xóa `[attr.aria-label]="'nav.platformMonitoring' | t"` tại dòng 472 của `admin-layout.ts` để trình đọc màn hình sử dụng trực tiếp nhãn văn bản nội tại trong thẻ `<a>`.
- **Lý do chưa vá ngay trong lượt chạy này:** Nhóm chủ động giữ đóng băng mốc `sha-2db3912d01c5` xuyên suốt toàn bộ đợt kiểm định Wave 3 (`OWASP ZAP`, `DR/Rollback`, `Playwright 19/19`, `M03`, `M16`, `WCAG`) để bảo toàn tính nhất quán tham chiếu chéo, và ghi nhận lỗi này minh bạch vào backlog xử lý hậu kiểm.

---

## 4. Thống kê hạng mục `incomplete` & Giới hạn kiểm định trung thực

Tổng cộng trên `7` tuyến màn hình có **`60` nút `incomplete`** do `axe-core` đánh dấu cần kiểm tra thủ công (chủ yếu vì văn bản nằm trên nền ảnh, gradient hoặc lớp phủ bán trong suốt mà thuật toán tự động không tính chính xác màu nền thực tế):

- `B2C Booking`: `28` nút `color-contrast` + `2` nút `label-content-name-mismatch` (`30` nút).
- `Reports`: `16` nút `color-contrast`.
- `Room Types`: `7` nút `color-contrast`.
- `Rates`: `6` nút `color-contrast`.
- `Platform Monitoring`: `1` nút `color-contrast`.
- `Dashboard` và `Promotions`: `0` nút `incomplete`.

**Giới hạn phạm vi:** Phiên tái kiểm định này xác nhận sự cải thiện rõ rệt từ `23` lỗi tự động xuống **`0` lỗi tự động trên `6/6` màn hình Tuần 10** cùng `0 px` tràn ngang trên cả `7/7` màn hình tại `375 × 812`. Tuy nhiên, kiểm tra tự động `axe-core` và kiểm tra `8` điểm dừng `Tab` đầu tiên **không thay thế** cho đánh giá thủ công toàn phần bằng trình đọc màn hình (NVDA/VoiceOver), kiểm tra bẫy tiêu điểm trên mọi hộp thoại/modal, thông báo lỗi biểu mẫu hay toàn bộ trạng thái chế độ Tối (Dark Mode).
