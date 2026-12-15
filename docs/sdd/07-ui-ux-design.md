# Thiết kế Hệ thống Giao diện, Trải nghiệm Người dùng & Khả năng Tiếp cận (UI/UX Design)

> **Tài liệu:** `SDD-07` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ hệ thống nhận diện **LuxeStay Cloud v3**, chuẩn tương phản **WCAG 2.1 AA** và `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.2` (Giao diện nhất quán, Responsive `375x812`, Dark/Light mode, Đa ngôn ngữ `VI/EN`, Accessibility WCAG 2.1 AA) và `TC3` (Demo trực quan)

---

## 1. Định hướng Nghệ thuật & Nhận diện Thương hiệu (`LuxeStay Cloud v3`)

| Yếu tố thiết kế | Quyết định kỹ thuật trên `origin/main @ d88ed2b` | Cơ sở trải nghiệm thực tế |
| :--- | :--- | :--- |
| **Thương hiệu & Biểu trưng** | Huy hiệu 5 sao **LuxeStay Crest v3** (`BrandLogoComponent`, `luxestay-mark.svg`, bộ favicon trình duyệt `-v3` kèm cấu hình `Cache-Control: must-revalidate`) | Tạo nhận diện đồng bộ trên thanh tiêu đề trình duyệt, cổng đặt phòng B2C, trang xác thực và khung quản trị PMS |
| **Ngôn ngữ thị giác** | *Calm Hospitality & Warm Obsidian*: bề mặt sáng dịu ở chế độ ban ngày, nền đá đen ấm (`Warm Obsidian`) ở chế độ ban đêm | Giảm chói mắt cho lễ tân trực ca đêm (`22:00 - 06:00`) và giữ độ rõ nét của các thẻ trạng thái phòng |
| **Kiến trúc CSS & Token** | **Tailwind CSS + Hệ thống biến CSS 3 tầng** (Primitive -> Semantic -> Component / Layer 3 Auth Tokens) | Không phụ thuộc thư viện UI nặng; đồng bộ tự động màu nền, viền và chữ khi chuyển đổi Light/Dark |
| **Đa ngôn ngữ tức thì** | Song ngữ **Tiếng Việt (`vi`) / Tiếng Anh (`en`)** qua `I18nService` (Angular Signals) và `TranslatePipe` | Nhân viên và khách du lịch quốc tế đổi ngôn ngữ ngay lập tức không tải lại trang (`0` khóa dịch thô trên 6 tuyến vận hành) |
| **Tiêu chuẩn tiếp cận** | Đạt chuẩn **WCAG 2.1 Level AA** (kiểm toán bằng `axe-core` và vá triệt để tại PR #54 `4752e4b`) | Độ tương phản văn bản thường `>= 4,5:1`, vùng chạm tối thiểu `44x44px`, mỗi tuyến có `title` riêng và `aria-label` khớp nhãn hiển thị |

---

## 2. Hệ thống Bảng màu & Tương phản Chuẩn WCAG 2.1 AA

### 2.1. Bảng Token Màu Ngữ nghĩa (`Light Mode` & `Warm Obsidian Dark Mode`)

| Nhóm Token | Light Mode | Dark Mode (`Warm Obsidian`) | Tỷ lệ Tương phản / Ứng dụng |
| :--- | :--- | :--- | :--- |
| **Thương hiệu & Điểm nhấn (`Brand / Accent`)** | `#0F766E` (`Teal 700`) / `#B45309` (`Amber Gold`) | `#2DD4BF` (`Teal 400`) / `#F59E0B` (`Crest Gold`) | Nút hành động chính, huy hiệu thương hiệu LuxeStay v3 |
| **Thành công / Phòng sạch (`Clean / Confirmed`)** | **`#047857` (`Emerald 700`)** trên chữ trắng `#FFFFFF` | `#34D399` (`Emerald 400`) trên nền tối `#064E3B` | **Đạt tương phản `5,48:1`** (nâng từ `bg-emerald-600` `3,76:1` để vượt ngưỡng `4,5:1` của WCAG 1.4.3) |
| **Đang có khách (`Occupied / Info`)** | `#0369A1` (`Sky 700`) | `#38BDF8` (`Sky 400`) | Thẻ phòng đang lưu trú, thông báo điều phối |
| **Cảnh báo / Đang dọn / Chờ cọc (`Pending / Cleaning`)** | `#B45309` (`Amber 700`) | `#FBBF24` (`Amber 400`) | Đơn `PendingPayment` đếm ngược 15 phút, phòng `Cleaning` |
| **Khẩn cấp / Phòng bẩn / Hủy (`Dirty / Danger`)** | `#B91C1C` (`Red 700`) | `#F87171` (`Red 400`) | Phòng `Dirty` chờ dọn, cảnh báo `Blacklist`, lỗi biểu mẫu |
| **Bề mặt & Nền trang (`Surface / Background`)** | `#FFFFFF` / `#F8FAFC` (`Stone/Slate 50`) | `#18181B` / `#0C0A09` (`Warm Obsidian`) | Thẻ nội dung, ngăn trượt (Drawer), nền bảng điều khiển |
| **Văn bản chính & Văn bản phụ (`Text Primary / Muted`)** | `#0F172A` (`Slate 900`) / **`#475569` (`Slate 600`)** | `#F4F4F5` (`Zinc 100`) / `#A1A1AA` (`Zinc 400`) | Chữ phụ `11px - 12px` trên trang bảng giá đạt tương phản **`7,1:1`** |

### 2.2. Bảng Màu Trạng thái Phòng trên Sơ đồ `/rooms`

| Trạng thái (`RoomStatus`) | Nhãn Tiếng Việt / Tiếng Anh | Lớp màu chuẩn WCAG AA | Ý nghĩa vận hành |
| :--- | :--- | :--- | :--- |
| `Clean` | Sạch / Clean | `bg-emerald-700 text-white` (`5,48:1`) | Phòng đã dọn xong, sẵn sàng nhận khách (khi đủ đệm 30 phút) |
| `Occupied` | Có khách / Occupied | `bg-sky-700 text-white` | Khách đang lưu trú, có thể mở `SmartLockDrawer` quản lý mã PIN |
| `Dirty` | Cần dọn / Dirty | `bg-rose-700 text-white` | Khách vừa trả phòng, đã sinh nhiệm vụ buồng phòng |
| `Cleaning` | Đang dọn / Cleaning | `bg-amber-700 text-white` | Nhân viên buồng phòng đang thực hiện vệ sinh |
| `OutOfService` | Bảo trì / Out of Service | `bg-slate-600 text-white` | Tạm ngưng khai thác, khóa khỏi kết quả tìm kiếm |

---

## 3. Hệ thống Chữ viết & Định dạng Bản địa (`Typography & Formatting`)

| Cấp độ chữ | Phông chữ | Kích thước / Độ đậm | Quy tắc hiển thị |
| :--- | :--- | :--- | :--- |
| Chỉ số KPI lớn (`Display`) | `Plus Jakarta Sans` / `Inter` | `30px - 36px` (`700`) | Bật `tabular-nums` để các chữ số tiền tệ `VND` thẳng cột |
| Tiêu đề trang (`H1`) | `Inter` | `24px - 28px` (`700`) | Đặt qua `<app-page-header>` đồng bộ với `title` của Angular Route (WCAG 2.4.2) |
| Tiêu đề khu vực / thẻ (`H2 / H3`) | `Inter` | `16px - 20px` (`600`) | Phân nhóm rõ ràng trên biểu mẫu và ngăn trượt |
| Nội dung chuẩn (`Body`) | `Inter` | `14px` (`400 / 500`) | Hỗ trợ đầy đủ dấu tiếng Việt trên mọi trình duyệt |
| Mã đơn, Mã hóa đơn & Đồng hồ | `JetBrains Mono` | `13px` (`500`) | Hiển thị mã `RES-R6NF7V`, `INV-...`, đồng hồ giữ chỗ `15:00` và `MaskedPin` `******` |

---

## 4. Bố cục Khung Giao diện & Thiết kế Đáp ứng (`375x812` -> Desktop)

### 4.1. Khung Quản trị PMS (`AdminLayout`)
```text
+--------------------------------------------------------------------------+
| TopBar (chống va chạm ở 375px với flex-1 min-w-0 overflow-hidden)        |
| [Menu] [Chi nhánh: Sài Gòn Central v]     [Chuông] [VI/EN] [Sáng/Tối]    |
+---------------+----------------------------------------------------------+
| SideNav       | Vùng Nội dung Chính (OnPush Standalone Page)             |
| (Lọc tự động  | +------------------------------------------------------+ |
| theo Bitmask  | | <app-page-header> Tiêu đề trang + Nút tác vụ chính   | |
| RBAC 19x7)    | +------------------------------------------------------+ |
| - Tổng quan   | | Hàng thẻ <app-stat-card> (Doanh thu | Công suất...)  | |
| - Đặt phòng   | +------------------------------------------------------+ |
| - Sơ đồ phòng | | Lưới thẻ phòng (grid-cols-1 .. xl:4 .. 2xl:5)        | |
| - Buồng phòng | | Mỗi thẻ có min-w-0 overflow-hidden & hàng nút 44x44  | |
| - Khách (CRM) | | [101 Sạch] [102 Có khách | Nút SmartLock | Sửa]      | |
| - Thu ngân    | +------------------------------------------------------+ |
| - Bảng giá AI |                                                          |
| - Báo cáo/HĐ  |                         [Ngăn trượt SmartLockDrawer ->]  |
+---------------+----------------------------------------------------------+
```

### 4.2. Khung Đặt phòng Trực tuyến B2C (`GuestLayout`)
- **Thanh tìm kiếm địa lý:** Gợi ý 34 tỉnh/thành, chọn ngày nhận/trả, số khách và chế độ **AI Smart Search** tiếng Việt.
- **Trang khám phá (`/explore`):** Chia đôi danh sách thẻ cơ sở lưu trú và bản đồ tương tác **Leaflet / OpenStreetMap**.
- **Trang giữ phòng (`/booking/hold`):** Hiển thị đồng hồ báo giá `05:00`; nếu khách đã đăng nhập có SĐT đã xác thực thì hiện **Thẻ nhận diện khách hàng** tự động điền thông tin kèm công tắc **"Đặt phòng hộ cho người khác"**; nếu là khách vãng lai thì xác thực Firebase SMS OTP trước khi giữ chỗ **15 phút** (`PendingPayment`).
- **Trang trạng thái & Thanh toán (`/booking/status/:token`):** Hiển thị đồng hồ giữ phòng `15:00`, mã **VietQR** số tiền cọc `30%` và tự động chuyển sang `Đã xác nhận` ngay khi nhận sự kiện SignalR từ SePay Webhook.

### 4.3. Điểm gãy Đáp ứng (`Responsive Breakpoints`)

| Khung nhìn | Độ rộng | Quy tắc bố cục đã kiểm chứng thực tế |
| :--- | :--- | :--- |
| **Mobile chuẩn kiểm định** | **`375 x 812 px`** | Ẩn nhãn phụ dài trên thanh chọn chi nhánh để không chạm nút `VI/EN`; lưới 1 cột; ngăn kéo toàn màn hình; **`0px` tràn ngang** trên cả 6 tuyến vận hành và cổng B2C |
| **Tablet** | `768 - 1279 px` | Thanh bên thu gọn linh hoạt, lưới thẻ phòng 2-3 cột, thao tác chạm `>= 44x44px` cho lễ tân và buồng phòng |
| **Desktop / Màn hình rộng** | `>= 1280 px` | Hiển thị đầy đủ thanh điều hướng bên trái, lưới phòng 4-5 cột cân đối và bản đồ đôi B2C |

---

## 5. Mẫu Hóa đơn Lưu trú A4 Tích hợp Mã QR Tra cứu (`QuestPDF` & In Trình duyệt)

```text
======================================================================
                     HÓA ĐƠN DỊCH VỤ LƯU TRÚ
                        OFFICIAL INVOICE
======================================================================
  ĐƠN VỊ CUNG CẤP: KHÁCH SẠN SÀI GÒN CENTRAL LUXURY
  Địa chỉ: Quận 1, TP. Hồ Chí Minh
  Điện thoại: 028-3822-xxxx        | Mã số thuế (MST): 0318928374
----------------------------------------------------------------------
  Số hóa đơn : INV-20261216-RES-xxxxxx   | Mã đặt phòng: RES-xxxxxx
  Ngày xuất  : 16/12/2026 12:05 (UTC+7)
  Khách hàng : Nguyễn Văn A              | CCCD: ********8901
----------------------------------------------------------------------
  STT | Nội dung dịch vụ                 | SL |  Đơn giá  | Thành tiền
  ----+----------------------------------+----+-----------+-----------
   1  | Phòng Garden View Balcony (1 đêm)|  1 | 1.850.000 | 1.850.000 ₫
  ----+----------------------------------+----+-----------+-----------
      | Tổng thanh toán (Grand Total)                     | 1.850.000 ₫
      | Đã thu cọc VietQR (SePay đối soát tự động)        |  -555.000 ₫
      | Đã thu tất toán tại quầy (Ca thu ngân)            |-1.295.000 ₫
      | Dư nợ còn lại (Balance)                           |         0 ₫
----------------------------------------------------------------------
  Cảm ơn quý khách đã lưu trú tại hệ thống LuxeStay Cloud!
                                                  +------------------+
                                                  | [MÃ QR QRCODER]  |
                                                  | Quét tra cứu đơn |
                                                  | ?token=... hoặc  |
                                                  | ?code=RES-xxxxxx |
                                                  +------------------+
======================================================================
```
*(Ghi chú kỹ thuật: `ReportExportService.cs` tự động nhúng ảnh mã QR cho cả đơn đặt trực tuyến có `LookupToken` lẫn đơn Walk-in tại quầy qua tham số dự phòng `?code=RES-...`, đồng thời lấy fallback `TaxNumber` từ `PrintTemplateConfig` để không bị trống mã số thuế).*

---

## 6. Phản hồi Giao diện Thời gian thực qua `NotificationHub` (`/hubs/notifications`)

| Sự kiện SignalR (`INotificationClient`) | Hiệu ứng cập nhật trên Giao diện Angular Signals |
| :--- | :--- |
| `ReceiveNewReservation` | Tăng bộ đếm trên `NotificationBellComponent` và hiển thị thông báo đơn mới cho lễ tân chi nhánh |
| `ReceiveReservationStatusUpdated` | Cập nhật tức thì trạng thái thẻ phòng trên `/rooms` và danh sách `/reservations` |
| `ReceiveHousekeepingAlert` | Làm mới bảng công việc `/housekeeping` trên điện thoại nhân viên buồng phòng |
| `ReceiveBookingPaymentConfirmed` | Tự động chuyển màn hình chờ VietQR của khách và sổ thu ngân sang trạng thái `Đã xác nhận` không cần nhấn F5 |
| `ReceiveBookingCancellationRequested` | Hiển thị cảnh báo yêu cầu hủy / chờ quản lý phê duyệt hoàn tiền theo quy tắc `D23` |
| `ReceiveHoldExpired` | Thông báo đơn giữ chỗ quá **15 phút** đã hết hạn và trả phòng về kho trống |

---

## 7. Danh mục Thành phần Giao diện Dùng chung (`Shared Component Registry`)

Theo quy chuẩn `AGENTS.md` §3, toàn bộ trang tính năng tái sử dụng hệ thống Standalone Components và Pipes thống nhất tại `frontend/src/app/shared/`:

| Thành phần / Pipe | Đường dẫn trong `frontend/src/app/shared/` | Vai trò chuẩn hóa UI |
| :--- | :--- | :--- |
| `<app-brand-logo>` | `components/brand-logo/brand-logo.component.ts` | Huy hiệu LuxeStay Crest v3 đồng bộ kích thước trên Header, Auth và Bản in |
| `<app-page-header>` | `components/page-header/` | Khung tiêu đề trang chuẩn kèm khe đặt nút thao tác chính |
| `<app-stat-card>` | `components/stat-card/` | Thẻ hiển thị chỉ số KPI doanh thu, công suất, số ca nhận/trả phòng |
| `<app-status-badge>` | `components/status-badge/` | Huy hiệu trạng thái đơn, phòng và thanh toán đạt độ tương phản WCAG 2.1 AA |
| `<app-pagination>` | `components/pagination/` | Điều khiển phân trang chuẩn cho bảng dữ liệu và danh sách thẻ |
| `<app-empty-state>` | `components/empty-state/` | Trạng thái rỗng có hướng dẫn hành động tiếp theo |
| `<app-language-switcher>` | `components/language-switcher/` | Nút chuyển đổi ngôn ngữ `VI / EN` có `aria-label` đồng bộ nhãn hiển thị |
| `<app-date-range-filter>` | `components/date-range-filter/` | Bộ lọc khoảng ngày dùng chung cho báo cáo và lịch sử giao dịch |
| `<app-notification-bell>` | `components/notification-bell/` | Chuông thông báo thời gian thực kết nối `NotificationHub` |
| `translate` / `vndCurrency` / `businessDate` | `core/i18n/` & `shared/pipes/` | Pipe dịch song ngữ, định dạng tiền tệ `VND (₫)` và ngày giờ múi giờ `Asia/Ho_Chi_Minh` |

---

## 8. Đối chiếu Học hỏi Mẫu Thiết kế Thực tiễn (`UI/UX Benchmark`)

Các mẫu tương tác trên cổng B2C và bảng điều khiển PMS được đúc kết từ việc khảo sát các nền tảng đặt phòng (Booking.com, Agoda, Traveloka, Airbnb) và phần mềm quản lý khách sạn đám mây (Mews, Cloudbeds). Danh mục đầy đủ 55 nguồn tài liệu và chuẩn thiết kế (bao gồm W3C WCAG 2.1 và thang đo Brooke SUS) được trình bày tại [`../guidelines/references.md`](../guidelines/references.md).

---

*Tài liệu này thuộc bộ Thiết kế Kiến trúc Hệ thống (SDD), phục vụ trực tiếp Tiêu chí Rubric `TC2.2` và `TC3`.*
