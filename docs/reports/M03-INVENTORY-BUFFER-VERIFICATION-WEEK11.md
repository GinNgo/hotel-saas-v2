**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN ĐỐI CHIẾU SQL TỒN PHÒNG, ĐỆM DỌN PHÒNG 30 PHÚT & CHỐNG TRÙNG PHÒNG (CHỈ TIÊU M03 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chiếu:** [Cam kết sản phẩm & 19 Metric](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [Biên bản AI Grounding M16](M16-AI-GROUNDING-VERIFICATION-WEEK11.md) · [Biên bản DR & Rollback M12](dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md)

---

## 1. Phạm vi & Phương pháp kiểm toán cơ sở dữ liệu

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời điểm truy vấn (UTC+7)** | Đợt đọc SQL chính: `2026-12-17 19:32 +07:00` (trước lượt chạy Playwright `19/19`) · Đối chiếu hậu E2E trong diễn tập DR: `2026-12-17 19:51 +07:00` |
| **Môi trường & Phiên bản** | Cơ sở dữ liệu PostgreSQL `17.11` (`hotel_saas_staging`) trên VPS Staging `https://luxustay.duckdns.org` · `origin/main` tại [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5) (`sha-2db3912d01c5`) |
| **Chế độ thực thi an toàn** | Giao dịch chỉ đọc bắt buộc (`SET default_transaction_read_only = on`), chỉ thực thi `SELECT`, `0` thao tác ghi/xóa, không trích xuất dữ liệu định danh cá nhân (PII) |
| **Kết quả kiểm định `M03`** | **`100%` sạch trùng phòng (`0` cặp double-booking đang hoạt động hoặc giữ chỗ còn hạn)** · **`47 / 47` (`100%`) cơ sở cấu hình `BufferMinutes = 30`** *(vượt ngưỡng cam kết `M03 >= 99%` ở mức kiểm toán cơ sở dữ liệu)* |

---

## 2. Thống kê tồn kho cơ sở lưu trú & Cấu hình đệm dọn phòng 30 phút

| Thực thể (`hotel_saas_staging`) | Tổng số bản ghi | Chi tiết trạng thái & Toàn vẹn cấu hình |
| :--- | ---: | :--- |
| **`Tenants` (Doanh nghiệp)** | **`12`** | `12 / 12` đang hoạt động (`Status = 2` Active) |
| **`Properties` (Cơ sở / Chi nhánh)** | **`47`** | `47 / 47` đang hoạt động (`Status = 1`); **`43` Published** / `4` Unpublished; **`47 / 47` (`100%`) cấu hình `BufferMinutes = 30`** |
| **`RoomTypes` (Hạng phòng)** | **`79`** | `79 / 79` đều gắn phòng hoạt động (`77` hạng phòng thuộc `43` cơ sở đang công bố) |
| **`Rooms` (Phòng vật lý)** | **`171`** | `171 / 171` đang hoạt động (`IsActive = true`): `166` `Available` + `5` `Dirty/Cleaning` |
| **`Reservations` (Đơn đặt phòng)** | **`34`** *(trước E2E)* / **`39`** *(sau E2E)* | `0` bản ghi `NULL RoomId`, `0` đơn có khoảng ngày không hợp lệ hoặc trùng ngày nhận/trả (`CheckOutDate <= CheckInDate`) |

### Phân bổ trạng thái `34` đơn đặt phòng tại mốc đọc SQL trước E2E:

| Trạng thái (`Status`) | Số lượng | Tỷ trọng | Ghi chú kiểm chứng |
| :--- | ---: | ---: | :--- |
| `PendingPayment (1)` | `14` | `41,18%` | `14 / 14` đều có `HoldExpiresAtUtc` (`0` NULL); xem Mục 4.1 |
| `Confirmed (2)` | `3` | `8,82%` | Tham gia tập kiểm tra chặn trùng phòng đang hoạt động |
| `CheckedIn (3)` | `0` | `0,00%` | Không có lượt lưu trú trùng lịch |
| `CheckedOut (4)` | `8` | `23,53%` | Đơn lịch sử đã hoàn tất trả phòng |
| `Cancelled (5)` | `5` | `14,71%` | Đơn đã hủy, giải phóng phòng |
| `NoShow (6)` | `4` | `11,76%` | Đơn không đến nhận phòng |
| **Tổng cộng** | **`34`** | **`100,00%`** | *(Sau lượt Playwright `19/19`, bảng `Reservations` tăng lên `39` dòng — xác nhận trong [DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md](dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md))* |

---

## 3. Kiểm tra trùng phòng (`Double-Booking`) & Tuân thủ khoảng đệm 30 phút

Truy vấn tự nối trên bảng `Reservations` kiểm tra mọi cặp đơn khác nhau gán cùng `RoomId` có khoảng thời gian `[CheckInDate, CheckOutDate)` giao nhau:

| Tập phạm vi kiểm tra | Số cặp trùng lịch | Tỷ lệ sạch | Kết luận |
| :--- | ---: | ---: | :--- |
| **Đơn chặn phòng đang hoạt động** (`Status IN (2, 3)` — `Confirmed`, `CheckedIn`) | **`0` cặp** | **`100,00%`** | **ĐẠT (`>= 99%`)** |
| **Đơn đang hoạt động + Giữ chỗ còn hạn** (`Status IN (2, 3)` + `Status = 1` với `HoldExpiresAtUtc > NOW()`) | **`0` cặp** | **`100,00%`** | **ĐẠT (`>= 99%`)** |
| **Đối chiếu toàn lịch sử gồm đã trả phòng** (`Status IN (2, 3, 4)`) | `1` cặp tái sử dụng tuần tự | `100,00%` không trùng đồng thời | Xem phân tích chi tiết bên dưới |

### Giải trình 1 cặp tái sử dụng tuần tự lịch sử (không phải double-booking):
- **Phạm vi:** Phòng `101` thuộc cơ sở `Khach San Sai Gon Central Luxury`, cùng khoảng lịch ngày `2026-12-17..18`.
- **Trình tự thời gian xác minh từ DB:** Đơn `RES-X3YB5P` đã hoàn tất trả phòng (`CheckedOut`) vào lúc **`2026-12-16 17:37Z`**, **trước** khi đơn `RES-BDU79U` được khởi tạo vào lúc **`2026-12-16 19:05Z`** (khoảng cách thực tế **`88` phút**, lớn hơn ngưỡng đệm dọn phòng `30` phút và hoàn toàn không tồn tại song song).

---

## 4. Hai ghi nhận vận hành minh bạch trên dữ liệu Staging

Trong quá trình kiểm toán chỉ đọc, nhóm ghi nhận trung thực **2 vấn đề vệ sinh vận hành** trên cơ sở dữ liệu Staging (nhóm không can thiệp sửa mã nguồn hay xóa dữ liệu trong phiên kiểm toán này để giữ nguyên hiện trạng kiểm chứng):

### 4.1. Trạng thái các bản ghi giữ chỗ `PendingPayment` đã quá hạn (`14 / 14`)
- Toàn bộ **`14 / 14`** bản ghi `PendingPayment (Status = 1)` trong cơ sở dữ liệu đều có cột `HoldExpiresAtUtc` hợp lệ (`0` NULL), trong đó `0` giữ chỗ còn hạn và **`14 / 14` đã quá hạn (`HoldExpiresAtUtc <= NOW()`) nhưng vẫn giữ nguyên `Status = 1`**.
- **Đánh giá tác động:** Các bản ghi này **không gây khóa tồn phòng hoặc lỗi trùng phòng** vì truy vấn kiểm tra phòng trống lọc theo điều kiện `HoldExpiresAtUtc > NOW()`. Tuy nhiên, việc các giữ chỗ quá hạn chưa được background worker tự động chuyển sang trạng thái hết hạn/hủy cần được rà soát để giữ số liệu thống kê trạng thái đơn sạch hơn trong vận hành dài hạn.

### 4.2. Tồn dư 5 doanh nghiệp tải lịch sử `K6 * Chain` đang ở trạng thái công bố (`IsPublished = true`)

Phân loại toàn bộ `12` doanh nghiệp (`47` cơ sở) trên Staging cho thấy dữ liệu tải từ đợt kiểm thử hiệu năng `k6` trước đây vẫn đang công khai trên cổng B2C:

| Nhóm doanh nghiệp trên Staging | Số Tenant | Số Property (Published) | Số phòng hoạt động | Số đơn đặt phòng | Ghi chú |
| :--- | ---: | :--- | ---: | ---: | :--- |
| **Chuỗi Demo chính thức `34` tỉnh/thành** (`Sun Coast Hotels & Resorts` `18` CS, `Vietnam Eco & Heritage Resorts` `10` CS, `Grand Hotel Group` `6` CS) | `3` | `34` (`34 / 34` Published) | `136` (`68` hạng phòng) | — | Dữ liệu chuẩn `34` tỉnh/thành (`BufferMinutes = 30`, `FirstHours = 2`) |
| **Chuỗi E2E / Nội bộ Staging** (`Khach San Sai Gon Central Luxury` `1/2` Published + `3` khách sạn nội bộ chưa công bố tại TP.HCM) | `4` | `5` (`1 / 5` Published) | `10` *(CS công bố)* | `17` *(Sài Gòn Central)* | Phục vụ kiểm thử E2E & UAT cô lập |
| **Chuỗi tải lịch sử `K6 * Chain`** *(cần tách/ẩn trước demo)* | **`5`** | **`8` (`8 / 8` Published)** | **`24`** | **`2`** | Xuất hiện trên kết quả tìm kiếm B2C & AI (xem `M16-06`) |

Danh sách đọc-chỉ `5` doanh nghiệp `K6 * Chain` ghi nhận tại mốc `17/12/2026`:
- `dc56a429` — `K6 SignalR Chain 1794691589338-330608`: `2 / 2` Published (`Branch 1` Hà Nội, `Branch 2` Ho Chi Minh), `6` phòng, `0` đơn.
- `a0787e1d` — `K6 SignalR Chain 1794691900822-191520`: `2 / 2` Published (`Branch 1` Hà Nội, `Branch 2` Ho Chi Minh), `6` phòng, `0` đơn.
- `0376e35b` — `K6 SignalR Chain 1794691983499-895265`: `2 / 2` Published (`Branch 1` Hà Nội, `Branch 2` Ho Chi Minh), `6` phòng, `0` đơn.
- `addd9044` — `K6 SignalR Chain 1797057501640-286154`: `1 / 1` Published (`Branch 1` Hà Nội), `3` phòng, `0` đơn.
- `7f57a271` — `K6 VNPay Chain 1794692010293-982306`: `1 / 1` Published (`K6 VNPay Hotel` Hà Nội), `3` phòng, `2` đơn.

**Khuyến nghị:** Trước phiên demo Hội đồng và phiên trải nghiệm người dùng thật, thực hiện thao tác `IsPublished = false` (hoặc lưu trữ/vô hiệu hóa) có xác nhận của nhóm đối với `5` doanh nghiệp `K6 * Chain` trên để tách sạch danh mục tìm kiếm công khai `34` tỉnh/thành.

---

## 5. Kết luận & Ranh giới nghiệm thu

- **Mức kiểm toán SQL & dữ liệu hệ thống:** Đạt **`100%` độ chính xác tồn phòng không trùng lịch (`0` double-booking)** và **`47 / 47` (`100%`) cơ sở áp dụng `BufferMinutes = 30`**, đáp ứng ngưỡng định lượng **`M03 >= 99%`**.
- **Ranh giới nghiệm thu người thật:** Kết quả này xác minh tính toàn vẹn của dữ liệu và quy tắc đệm trong PostgreSQL Staging; việc đánh giá cảm nhận và đối chiếu trong kịch bản thao tác người tham gia thật vẫn thuộc phạm vi `GAP-W11-03` (`WAITING FOR HUMAN PARTICIPANTS`).
