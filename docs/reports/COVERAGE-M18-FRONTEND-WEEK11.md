**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO ĐỘ BAO PHỦ KIỂM THỬ TỰ ĐỘNG FRONTEND (CHỈ TIÊU M18 - VITEST V8 COVERAGE)

- **Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)
- **GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
- **Nhánh thực hiện:** `feat/week11-platform-monitoring-ui-coverage` (nền từ `origin/develop` @ `7fcd792`)
- **Công cụ đo đạc:** `Vitest v5.1.2` + `@vitest/coverage-v8@^5.1.2` qua builder `@angular/build:unit-test` (`Angular 22.2.1`)
- **Lệnh thu thập chính thức:**
  `npm --prefix frontend run test -- --watch=false --coverage --coverage-reporters=text --coverage-reporters=json-summary`
- **Tài liệu đối chứng Backend:** [COVERAGE-M18-BACKEND-WEEK10.md](COVERAGE-M18-BACKEND-WEEK10.md) · [MUC-TIEU-DE-TAI-578-HCMUTE.md](MUC-TIEU-DE-TAI-578-HCMUTE.md)

---

## 1. Tổng quan kết quả chạy Unit Test & Độ bao phủ Toàn bộ Frontend

- **Tổng số tệp kiểm thử chạy qua (`--watch=false`):** **`93 / 93` tệp PASS (`1.208 / 1.208` test cases PASS, thời gian chạy `92.61s`)**
- **Tổng số tệp mã nguồn Frontend được đo (`frontend/src/**`):** **`161` tệp**

| Chỉ số Vitest V8 Coverage | Đã bao phủ (`Covered`) | Tổng hợp lệ (`Total`) | Tỷ lệ `%` |
| :--- | ---: | ---: | ---: |
| **Line Coverage** | `26.317` | `38.329` | **`68,66%`** |
| **Statements Coverage** | `32.187` | `49.329` | **`65,24%`** |
| **Branch Coverage** | `13.050` | `21.977` | **`59,38%`** |
| **Functions Coverage** | `3.038` | `5.642` | **`53,84%`** |

*(Ghi chú: Giá trị trích xuất trực tiếp từ `coverage-summary.json` do `@vitest/coverage-v8` xuất ra sau lần chạy cuối cùng với `1.208 / 1.208` bài kiểm thử đạt).*

---

## 2. Độ bao phủ theo 4 Nhóm Phân hệ Cốt lõi Frontend (`M18`)

| STT | Nhóm phân hệ Frontend | Phạm vi mã nguồn | Số tệp | Line `%` (`Covered/Total`) | Statements `%` (`Covered/Total`) | Branch `%` (`Covered/Total`) | Functions `%` (`Covered/Total`) |
| :---: | :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **1** | **Auth, Guards & Interceptors** | `core/guards/**`, `core/interceptors/**`, `core/services/{auth,token-storage,firebase-auth,social-auth}.service.ts`, `features/auth/**` | `18` | **`75,15%`** (`2.461 / 3.275`) | **`73,68%`** (`2.990 / 4.058`) | **`60,01%`** (`1.178 / 1.963`) | **`61,40%`** (`299 / 487`) |
| **2** | **Public Booking & VietQR** | `features/public-booking/**`, `core/services/{public-booking,location}.service.ts` | `18` | **`82,73%`** (`9.444 / 11.416`) | **`80,94%`** (`11.452 / 14.148`) | **`67,15%`** (`5.228 / 7.785`) | **`65,57%`** (`1.019 / 1.554`) |
| **3** | **Reservations, Rooms, Payments & Housekeeping** | `features/{reservations,rooms,payments,housekeeping}/**`, `core/services/{reservation,room,room-type,payment,invoice,cashier-shift,housekeeping,smart-lock}.service.ts` | `15` | **`55,63%`** (`4.463 / 8.022`) | **`51,14%`** (`5.444 / 10.646`) | **`48,94%`** (`1.784 / 3.645`) | **`41,25%`** (`488 / 1.183`) |
| **4** | **Platform Monitoring & Core i18n** | `features/{platform-monitoring,ops-readiness}/**`, `core/services/{platform-monitoring,system-health}.service.ts`, `core/i18n/**` | `15` | **`89,27%`** (`1.231 / 1.379`) | **`89,01%`** (`1.692 / 1.901`) | **`74,24%`** (`415 / 559`) | **`73,94%`** (`105 / 142`) |
| **—** | **Shared Components & Pipes (Tham chiếu)** | `src/app/shared/**` (`app-page-header`, `app-stat-card`, `app-status-badge`, `app-empty-state`, `vndCurrency`, `businessDateTime`, v.v.) | `31` | **`81,55%`** (`3.311 / 4.060`) | **`79,79%`** (`4.122 / 5.166`) | **`68,14%`** (`1.621 / 2.379`) | **`67,71%`** (`411 / 607`) |

### Đánh giá nhanh theo ngưỡng `>= 70%`:
1. **3 / 4 nhóm phân hệ cốt lõi đạt ngưỡng `>= 70%` theo Line & Statements Coverage:**
   - **Platform Monitoring & Core i18n (`89,27%` Line / `89,01%` Statements / `74,24%` Branch / `73,94%` Functions):** Đạt vượt ngưỡng trên cả 4 chỉ số.
   - **Public Booking & VietQR (`82,73%` Line / `80,94%` Statements):** Phủ sâu luồng giữ phòng (`booking-hold`), tra cứu & SePay VietQR (`booking-status`), bản đồ & tìm kiếm 34 tỉnh/thành (`explore-search`).
   - **Auth, Guards & Interceptors (`75,15%` Line / `73,68%` Statements):** Bảo đảm các chốt chặn `authGuard`, `platformAdminGuard`, `permissionGuard`, `authInterceptor`, `errorInterceptor` và `LoginPage`.
2. **Nhóm Reservations, Rooms, Payments & Housekeeping (`55,63%` Line):**
   - Các phân hệ trọng tâm tài chính & khóa thông minh có độ phủ cao gồm `cashier-shift-panel.component.ts` (`93,26%` Line), `smart-lock-drawer.component.ts` (`91,71%` Line), `payment.service.ts` (`80,30%` Line), `payments.page.ts` (`79,06%` Line), `reservation.service.ts` (`71,76%` Line).
   - Tỷ lệ chung của nhóm bị kéo xuống bởi các tệp giao diện vận hành nội bộ chưa có nhiều component spec chuyên biệt như `housekeeping.page.ts` (`37,09%`), `rooms.page.ts` (`39,24%`) và các service CRUD đơn giản (`room.service.ts` `8,33%`, `housekeeping.service.ts` `9,61%`, `invoice.service.ts` `11,53%`), vốn được kiểm chứng tích hợp ở tầng Playwright E2E Staging.

---

## 3. Chi tiết độ bao phủ cho `/platform-monitoring` & Core i18n (Tuần 11)

| Tệp mã nguồn | Line `%` (`Covered/Total`) | Statements `%` | Branch `%` | Functions `%` |
| :--- | ---: | ---: | ---: | ---: |
| `src/app/core/services/platform-monitoring.service.ts` | **`100,00%`** (`24 / 24`) | **`100,00%`** | **`84,00%`** | **`100,00%`** |
| `src/app/features/platform-monitoring/platform-monitoring.page.ts` | **`92,22%`** (`498 / 540`) | **`92,09%`** | **`68,00%`** | **`77,08%`** |
| `src/app/features/ops-readiness/ops-readiness.page.ts` | **`83,73%`** (`489 / 584`) | **`84,87%`** | **`72,26%`** | **`35,00%`** |
| `src/app/core/i18n/i18n.service.ts` | **`97,14%`** (`68 / 70`) | **`97,29%`** | **`92,98%`** | **`100,00%`** |
| `src/app/core/i18n/translate.pipe.ts` | **`93,75%`** (`30 / 32`) | **`93,93%`** | **`92,30%`** | **`100,00%`** |
| `src/app/core/i18n/core.vi.ts` & `core.en.ts` | **`100,00%`** (`2 / 2` mỗi tệp) | **`100,00%`** | **`100,00%`** | **`100,00%`** |

---

## 4. Xác minh Lockfile Docker Node 22 & Bảo mật npm

Để bảo đảm `npm ci` trên GitHub Actions (`ubuntu-latest`, Node `22`) tương thích tuyệt đối với `@vitest/coverage-v8@^5.1.2`:
- Đã cập nhật `frontend/package.json` và `frontend/package-lock.json` bên trong container `mirror.gcr.io/library/node:22` (`npm 10.9.9`) với cờ `--include=optional`.
- Đã kiểm chứng `npm ci --ignore-scripts` (exit `0`) và `npm audit --audit-level=critical` (`0` lỗ hổng mức `critical`) cả trong Docker Linux Node `22` lẫn môi trường cục bộ.
- Đã kiểm chứng `npm --prefix frontend run build` (`0` lỗi, `0` cảnh báo).

---

## 5. Lệnh tái lập kiểm chứng

```powershell
# 1. Cài đặt phụ thuộc khớp lockfile
npm --prefix frontend ci --ignore-scripts

# 2. Kiểm tra build production
npm --prefix frontend run build

# 3. Chạy toàn bộ unit test + xuất V8 coverage (stdout + coverage-summary.json)
npm --prefix frontend run test -- --watch=false --coverage --coverage-reporters=text --coverage-reporters=json-summary

# 4. Kiểm tra lỗ hổng nghiêm trọng (critical)
npm --prefix frontend audit --audit-level=critical
```
