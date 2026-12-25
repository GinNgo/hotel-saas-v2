**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN ĐỐI CHIẾU TỒN PHÒNG VÀ THỜI GIAN ĐỆM DỌN PHÒNG 30 PHÚT – TUẦN 11 (M03)

**Mã đề tài:** 578\
**Tên đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 – LuxeStay Cloud)\
**Giảng viên hướng dẫn:** Huỳnh Xuân Phụng\
**Sinh viên thực hiện:** Ngô Võ Tuấn An (24TX810001), Trần Trọng Tân (24TX810025)\
**Ngày cập nhật:** 25/12/2026

## 1. Mục đích và phương pháp kiểm tra

Căn cứ [Bản cam kết sản phẩm cuối cùng và bộ chỉ số đánh giá](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), chỉ tiêu M03 đánh giá độ chính xác của dữ liệu tồn phòng và quy tắc thời gian đệm dọn phòng 30 phút, với ngưỡng cam kết tối thiểu 99%.

Nhóm thực hiện đối chiếu dữ liệu đặt phòng, trạng thái phòng, thời hạn giữ phòng và cấu hình thời gian đệm trên cơ sở dữ liệu Staging.

| Hạng mục | Thông tin |
| - | - |
| Môi trường | [Staging – LuxeStay Cloud](https://luxustay.duckdns.org/) |
| Cơ sở dữ liệu | PostgreSQL 17.11 – `hotel_saas_staging` |
| Đợt kiểm tra thứ nhất | 17/12/2026, lúc 19:32 và 19:51 (UTC+7) |
| Người thực hiện | Ngô Võ Tuấn An |
| Đợt kiểm tra thứ hai | 22/12/2026, lúc 18:16 (UTC+7) |
| Người thực hiện | Trần Trọng Tân |
| Phương pháp | Truy vấn SQL chỉ đọc, đối chiếu với logic nghiệp vụ và kết quả kiểm thử tích hợp |

Các truy vấn được thực hiện trong chế độ chỉ đọc, không thay đổi dữ liệu và không trích xuất thông tin định danh cá nhân.

## 2. Kết quả đối chiếu ngày 17/12/2026

Đợt kiểm tra thứ nhất được thực hiện trên phiên bản Staging tại commit [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5), kết hợp với đợt kiểm thử Playwright và diễn tập sao lưu, khôi phục dữ liệu.

### 2.1. Thống kê dữ liệu hệ thống

| Nội dung | Số lượng | Kết quả kiểm tra |
| - | -: | - |
| Doanh nghiệp | 12 | 12/12 đang hoạt động |
| Cơ sở lưu trú | 47 | 43 công bố, 4 chưa công bố |
| Cấu hình thời gian đệm 30 phút | 47/47 | 100% đúng cấu hình |
| Hạng phòng | 79 | 79/79 có phòng hoạt động |
| Phòng | 171 | 166 phòng Available, 5 phòng Dirty/Cleaning |
| Đơn đặt phòng trước kiểm thử E2E | 34 | Không ghi nhận RoomId bị thiếu hoặc khoảng ngày không hợp lệ theo truy vấn kiểm tra |
| Đơn đặt phòng sau kiểm thử E2E | 39 | Đối chiếu với kết quả kiểm thử và diễn tập khôi phục dữ liệu |

### 2.2. Phân bổ trạng thái đơn đặt phòng trước kiểm thử E2E

| Trạng thái | Số lượng | Tỷ lệ |
| - | -: | -: |
| PendingPayment – Chờ thanh toán | 14 | 41,18% |
| Confirmed – Đã xác nhận | 3 | 8,82% |
| CheckedIn – Đã nhận phòng | 0 | 0,00% |
| CheckedOut – Đã trả phòng | 8 | 23,53% |
| Cancelled – Đã hủy | 5 | 14,71% |
| NoShow – Không đến nhận phòng | 4 | 11,76% |
| **Tổng cộng** | **34** | **100%** |

### 2.3. Kiểm tra đặt phòng trùng

Thực hiện truy vấn đối chiếu các đơn đặt cùng `RoomId` có khoảng thời gian lưu trú giao nhau.

| Phạm vi kiểm tra | Kết quả |
| - | - |
| Đơn Confirmed và CheckedIn | Không phát hiện cặp đơn trùng lịch |
| Đơn đang chặn phòng và lượt giữ phòng còn hạn | Không phát hiện cặp đơn trùng lịch |
| Đối chiếu lịch sử, bao gồm đơn đã trả phòng | Ghi nhận 1 cặp đơn sử dụng cùng phòng liên tiếp |

Cặp đơn sử dụng cùng phòng liên tiếp được ghi nhận tại phòng 101, thuộc cơ sở Khach San Sai Gon Central Luxury:

- Đơn `RES-X3YB5P` hoàn tất trả phòng lúc 17:37 UTC ngày 16/12/2026.

- Đơn `RES-BDU79U` được tạo lúc 19:05 UTC cùng ngày.

- Khoảng cách giữa hai thời điểm là 88 phút, lớn hơn thời gian đệm quy định 30 phút. Không ghi nhận hai đơn đồng thời chặn phòng.

Kết quả kiểm tra ngày 17/12 được công bố tại [PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83).

## 3. Kết quả kiểm tra độc lập ngày 22/12/2026

Trần Trọng Tân thực hiện truy vấn chỉ đọc trên Staging và đối chiếu với logic xử lý trong `ReservationTimeHelper.cs`, gồm:

- `GetEffectiveStayUtcInterval`: xác định khoảng thời gian lưu trú thực tế.

- `HasOverlap`: kiểm tra khoảng thời gian giao nhau.

- `IsBlockingReservation`: xác định đơn đặt phòng đang chặn tồn phòng.

- Dữ liệu `StartAtUtc`, `EndAtUtc` và `HoldExpiresAtUtc` trong JSON snapshot của `Reservation.Notes`.

### 3.1. So sánh kết quả giữa hai đợt kiểm tra

| Nội dung | 17/12/2026 | 22/12/2026 |
| - | -: | -: |
| Doanh nghiệp đang hoạt động | 12/12 | 13/13 |
| Tổng số cơ sở | 47 | 48 |
| Cơ sở đã công bố | 43 | 44 |
| Cơ sở cấu hình `BufferMinutes = 30` | 47/47 | 48/48 |
| Hạng phòng | 79 | 80 |
| Phòng đang hoạt động | 171 | 174 |
| Đơn có JSON snapshot hợp lệ | Chưa đối chiếu | 39/39 |
| Đơn PendingPayment đã quá hạn | 14/14 | 15/15 |
| Lượt giữ phòng còn hạn | 0 | 0 |
| Xung đột giữa các đơn đang chặn phòng | 0 | 0 |
| Cặp đơn sử dụng cùng phòng liên tiếp | 1 | 1 |
| Khoảng cách giữa hai thời điểm của cặp đơn liên tiếp | 88 phút | 88,1 phút |
| Doanh nghiệp kiểm thử k6 đang công bố | 5 | 5 |

### 3.2. Kiểm tra thời gian đệm và xung đột đặt phòng

Kết quả truy vấn ngày 22/12 ghi nhận:

- 48/48 cơ sở được cấu hình thời gian đệm 30 phút, không phát hiện sai lệch cấu hình.

- 39/39 đơn đặt phòng có JSON snapshot hợp lệ, không ghi nhận khoảng thời gian lưu trú UTC không hợp lệ.

- 15/15 đơn PendingPayment có thông tin thời hạn giữ phòng và đều đã quá hạn.

- Không phát hiện xung đột trên 3 đơn Confirmed hoặc CheckedIn đang chặn phòng.

- Khi mở rộng phạm vi đối chiếu thêm 5 đơn NoShow theo logic `IsBlockingReservation`, không phát hiện xung đột trên tập 8 đơn.

- Cặp đơn sử dụng cùng phòng liên tiếp đã ghi nhận ngày 17/12 có khoảng cách 88,1 phút, lớn hơn thời gian đệm quy định.

Kết quả xác nhận dữ liệu và cấu hình trong phạm vi kiểm tra phù hợp với quy tắc nghiệp vụ chống đặt phòng trùng.

## 4. Kiểm thử tích hợp quy tắc thời gian đệm

Bên cạnh việc đối chiếu dữ liệu Staging, thực hiện kiểm thử tích hợp trên PostgreSQL 17 cục bộ để xác minh cơ chế chặn xung đột trong khoảng thời gian đệm 30 phút.

| Nội dung | Kết quả |
| - | - |
| File kiểm thử | [P3_RealDatabaseBookingAndConcurrencyTests.cs](../../backend/tests/HotelSaas.Application.Tests/Reservations/P3_RealDatabaseBookingAndConcurrencyTests.cs) |
| Bài kiểm thử | `TurnoverBufferAndConflict_RejectsOverlappingStay_AllowsNonOverlappingStay` |
| Môi trường | Local, PostgreSQL 17 |
| Ngày thực hiện | 22/12/2026 |
| Kết quả | PASS |
| Kiểm thử Backend tổng hợp | 1.148/1.148 PASS |

Bài kiểm thử xác nhận hệ thống từ chối các lượt lưu trú gây xung đột và cho phép các lượt lưu trú không trùng trong phạm vi quy tắc được kiểm tra.

Kết quả kiểm thử tích hợp được sử dụng bổ sung cho kết quả truy vấn SQL trên Staging.

## 5. Các vấn đề ghi nhận trong quá trình kiểm tra

### 5.1. Đơn giữ phòng quá hạn chưa cập nhật trạng thái

Ngày 17/12 ghi nhận 14/14 đơn PendingPayment đã quá hạn. Đến ngày 22/12, số lượng là 15/15 đơn.

Các đơn này không tiếp tục chặn tồn phòng theo điều kiện kiểm tra thời hạn giữ phòng. Tuy nhiên, trạng thái PendingPayment vẫn còn lưu trong cơ sở dữ liệu.

Nhóm cần rà soát tác vụ nền xử lý đơn giữ phòng hết hạn để bảo đảm trạng thái đơn và dữ liệu thống kê được cập nhật phù hợp.

### 5.2. Dữ liệu kiểm thử hiệu năng còn xuất hiện trên cổng khách hàng

Tại mốc 17/12, nhóm ghi nhận các doanh nghiệp và cơ sở lưu trú trên Staging như sau:

| Nhóm dữ liệu | Doanh nghiệp | Tổng số cơ sở | Cơ sở đã công bố |
| - | -: | -: | -: |
| Chuỗi khách sạn demo tại 34 tỉnh/thành | 3 | 34 | 34 |
| Doanh nghiệp phục vụ E2E và kiểm thử nội bộ | 4 | 5 | 1 |
| Doanh nghiệp phục vụ kiểm thử tải k6 | 5 | 8 | 8 |
| **Tổng cộng** | **12** | **47** | **43** |

Danh sách doanh nghiệp phục vụ kiểm thử tải:

| Mã doanh nghiệp | Nhóm kiểm thử | Cơ sở đã công bố | Số phòng |
| - | - | -: | -: |
| `dc56a429` | K6 SignalR | 2 | 6 |
| `a0787e1d` | K6 SignalR | 2 | 6 |
| `0376e35b` | K6 SignalR | 2 | 6 |
| `addd9044` | K6 SignalR | 1 | 3 |
| `7f57a271` | K6 VNPay | 1 | 3 |
| **Tổng cộng** | | **8** | **24** |

Tại mốc kiểm tra ngày 22/12, cả 5 doanh nghiệp với 8 cơ sở vẫn đang ở trạng thái công bố.

Đề xuất nhóm trưởng rà soát và tách dữ liệu kiểm thử tải khỏi danh mục tìm kiếm công khai trước khi tổ chức thực nghiệm người dùng và trình diễn sản phẩm.

### 5.3. Điều kiện kiểm thử trên Staging

Cơ sở thử nghiệm Khach San Sai Gon Central Luxury được ghi nhận đang sử dụng gói Pro, gồm 2 chi nhánh, 10 phòng hoạt động và 4 nhân sự hoạt động.

Trong đợt kiểm thử độc lập ngày 22/12, còn 14 kịch bản Playwright Staging chưa thực hiện do chưa đủ tài khoản đúng vai trò và điều kiện kiểm thử có thay đổi dữ liệu.

Chi tiết tại [Biên bản kiểm thử Playwright Staging Tuần 11](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

## 6. Kết luận

Qua hai đợt đối chiếu cơ sở dữ liệu Staging và kiểm thử tích hợp, nhóm ghi nhận:

| Nội dung đánh giá | Kết quả |
| - | - |
| Cấu hình thời gian đệm ngày 17/12 | 47/47 cơ sở, đạt 100% |
| Cấu hình thời gian đệm ngày 22/12 | 48/48 cơ sở, đạt 100% |
| Dữ liệu thời gian lưu trú ngày 22/12 | 39/39 JSON snapshot hợp lệ |
| Xung đột đặt phòng đang hoạt động | Không phát hiện trong phạm vi kiểm tra |
| Kiểm thử tích hợp quy tắc thời gian đệm | PASS |

Kết quả kiểm tra cho thấy cấu hình thời gian đệm và cơ chế chống đặt phòng trùng hoạt động đúng trong phạm vi dữ liệu và kịch bản đã kiểm chứng.

Do số lượng đơn đang chặn phòng trên Staging còn ít, kết quả truy vấn SQL chưa đủ để kết luận toàn bộ chỉ tiêu M03 đạt ngưỡng 99%. Việc đánh giá đầy đủ chỉ tiêu cần tiếp tục đối chiếu dữ liệu phòng trống, đơn đặt phòng và trạng thái phòng trên hệ thống với dữ liệu đối chứng trong các kịch bản bổ sung.

## 7. Tài liệu và minh chứng liên quan

- [Bản cam kết sản phẩm cuối cùng và bộ chỉ số đánh giá](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md).

- [PR #83 – Kết quả kiểm chứng kỹ thuật ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/pull/83).

- [Commit 6d5a80b – Kết quả kiểm chứng ngày 22/12](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b).

- [Báo cáo cá nhân Trần Trọng Tân Tuần 11](BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

- [Biên bản sao lưu, khôi phục dữ liệu và Rollback](dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

- [Biên bản kiểm thử Playwright Staging Tuần 11](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Biên bản UAT, KPI và SUS Tuần 11](uat/HUMAN-UAT-KPI-SUS-WEEK11.md).
