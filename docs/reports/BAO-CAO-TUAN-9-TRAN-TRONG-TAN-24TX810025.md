**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO CÁ NHÂN TUẦN 09 – TRẦN TRỌNG TÂN

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**Tên hệ thống:** LuxeStay Cloud  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Sinh viên thực hiện:** Trần Trọng Tân  
**MSSV:** 24TX810025  
**GitHub:** [trantrongtan096](https://github.com/trantrongtan096)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

**Trạng thái cuối Tuần 09:** Đã hoàn thành giai đoạn chuẩn bị trên nhánh cá nhân và phối hợp tích hợp các chức năng nghiệp vụ vào mã nguồn chung. Các nội dung kiểm thử Playwright đầy đủ, gửi email qua SMTP thực tế và nghiệm thu nghiệp vụ trên Staging được tiếp tục thực hiện trong Tuần 10.

---

## 1. Phạm vi công việc được phân công

Trong Tuần 09, em phụ trách triển khai các chức năng quản lý ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh, đa ngôn ngữ cho các phân hệ vận hành và mở rộng kiểm thử Playwright E2E.

| Mã nhiệm vụ | Nội dung công việc |
| :---: | :--- |
| T01 | Xây dựng chức năng quản lý ca thu ngân (CashierShift), tính toán và đối soát tiền cuối ca. |
| T02 | Nâng cấp chức năng quản lý khách hàng, chuyển sang lưu trữ hồ sơ độc lập bằng GuestProfile. |
| T03 | Xây dựng chức năng quản lý thiết bị khóa phòng thông minh và nhật ký sử dụng mã PIN. |
| T04 | Hoàn thiện đa ngôn ngữ cho các phân hệ vận hành, kiểm tra giao diện điện thoại và bổ sung năm kịch bản Playwright E2E. |

Tại thời điểm bắt đầu thực hiện, các thực thể và cấu trúc cơ sở dữ liệu mới thuộc Bước 0 chưa được tích hợp vào nhánh `develop`. Do đó, công việc được chia thành hai giai đoạn:

- **Giai đoạn 1:** Xây dựng các thành phần xử lý nghiệp vụ, giao diện và bài kiểm thử có thể thực hiện độc lập với cơ sở dữ liệu mới.
- **Giai đoạn 2:** Phối hợp với An để hoàn thiện API, kết nối cơ sở dữ liệu, tích hợp giao diện và bổ sung các kịch bản kiểm thử còn thiếu sau khi Bước 0 hoàn thành.

Ngoài phần triển khai mã nguồn, em tiếp tục rà soát và cập nhật báo cáo tiến độ, tài liệu giải trình và khai báo sử dụng AI của Tuần 07–08.

**Tài liệu phân công:**

- [KE-HOACH-CHI-TIET-TUAN-9.md](../team/KE-HOACH-CHI-TIET-TUAN-9.md).
- [GIAO-VIEC-VA-PROMPT-TUAN-9.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-9.txt).

---

## 2. Quá trình thực hiện và ghi nhận công việc trên GitHub

### 2.1. Trạng thái mã nguồn tại thời điểm bắt đầu

Ngày 07/12/2026, trước khi triển khai công việc trên nhánh cá nhân, em kiểm tra trạng thái các nhánh và những nội dung phụ thuộc vào Bước 0.

| Hạng mục | Thông tin |
| :--- | :--- |
| Nhánh cá nhân Tuần 09 | `feature/tan-week9-shift-guestprofile-smartlock` |
| Mốc `origin/develop` khi tạo nhánh | [`f3ecf12`](https://github.com/GinNgo/hotel-saas-v2/commit/f3ecf120716e7dfc9dfc7a4773ec388e8c915242) |
| Mốc `origin/main` tại thời điểm kiểm tra | [`5cdb4bf`](https://github.com/GinNgo/hotel-saas-v2/commit/5cdb4bf790ac2b8e0b84f148f3192a0d5a4ebf71) |
| Công việc Tuần 08 | Commit `965439e` đã được tích hợp vào `develop`. |
| Bước 0 tại thời điểm tạo nhánh | Chưa được tích hợp vào `develop`. |
| Phương án thực hiện | Chuẩn bị các thành phần độc lập, không thay đổi những file nền tảng do thành viên khác phụ trách. |

Kết quả rà soát tại mốc `f3ecf12` cho thấy các thành phần sau chưa được tích hợp:

- Bốn thực thể `GuestProfile`, `CashierShift`, `SmartLockDevice` và `SmartLockAccessLog`.
- Các cấu hình EF Core và DbSet tương ứng trong `IApplicationDbContext`, `ApplicationDbContext`.
- Migration `AddGuestProfileCashierShiftAndSmartLock`.
- Khung đa ngôn ngữ tại `frontend/src/app/core/i18n` và `TranslatePipe`.

Vì vậy, trong giai đoạn 1, em chỉ thực hiện các nội dung nằm trong phạm vi file được phân công, không tự tạo lại các thực thể, migration hoặc khung đa ngôn ngữ do An phụ trách.

Các thành phần giao diện được xây dựng ở dạng độc lập, chưa gọi API giả trên các trang đang sử dụng dữ liệu thực tế của hệ thống.

### 2.2. Các mốc commit và tích hợp mã nguồn

| Commit | Nội dung | Ghi nhận đóng góp |
| :--- | :--- | :--- |
| [`0791dbb`](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb) | Hoàn thành phần công việc giai đoạn 1, gồm 17 file thay đổi. | Commit bằng tài khoản cá nhân `trantrongtan096` ngày 07/12/2026. |
| [`352ec1f`](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f) | Tích hợp phần công việc giai đoạn 1 vào `develop`. | An thực hiện tích hợp, giữ nguyên lịch sử commit gốc và bổ sung thông tin đồng tác giả. |
| [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae) | Hoàn thiện API, cơ sở dữ liệu, giao diện, Operations i18n và các kịch bản Playwright còn thiếu. | An thực hiện commit, có `Co-authored-by: Trần Trọng Tân`. |
| [`7feaa16`](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) | Tích hợp công việc giai đoạn 2 vào `develop`. | Ghi nhận công việc phối hợp giữa An và Tân. |

Công việc giai đoạn 1 được thực hiện trên nhánh cá nhân. Giai đoạn 2 được triển khai trong quá trình phối hợp với nhóm trưởng, không ghi nhận toàn bộ phần công việc này là đóng góp độc lập của cá nhân.

Mốc chốt mã nguồn chung Tuần 09 là `develop @ 283ec09`. Mốc triển khai trên VPS là `main @ 82fd642`.

---

## 3. Kết quả thực hiện giai đoạn 1

### 3.1. T01 – Quản lý ca thu ngân (CashierShift)

#### a. Rà soát dữ liệu thanh toán hiện tại

Kiểm tra các thành phần `Payment.cs`, `CreatePaymentCommandHandler.cs`, `GetShiftReportQueryHandler.cs` và `ConfirmRefundPayoutCommandHandler.cs` để xác định cách hệ thống lưu thông tin giao dịch và người thực hiện giao dịch.

Kết quả rà soát tại thời điểm triển khai giai đoạn 1:

- Bảng `Payments` chưa có các cột `CashierShiftId` và `CashierUserId`.
- Thông tin người thực hiện thanh toán được lưu trong `TransactionRef` theo dạng `[BY:{userId}]`.
- Thông tin người xác nhận chi trả hoàn tiền được ghi nhận theo dạng `|PaidBy:{userId}|`.

Từ cấu trúc dữ liệu hiện tại, em chuẩn bị các thành phần tính toán đối soát có thể sử dụng độc lập trước khi thực thể `CashierShift` được tích hợp.

#### b. Xây dựng thành phần xử lý nghiệp vụ

Các file được triển khai:

- `backend/src/HotelSaas.Application/CashierShifts/CashierShiftReconciliationCalculator.cs`.
- `backend/src/HotelSaas.Application/CashierShifts/CashierShiftValidationRules.cs`.

Công thức tính tiền dự kiến cuối ca:

```text
ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd
```

Công thức tính chênh lệch cuối ca:

```text
VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd
```

Bộ tính toán hỗ trợ hai phương án xác định giao dịch thuộc ca thu ngân:

| Phương án | Nội dung |
| :--- | :--- |
| `PropertyWindow` | Tổng hợp các giao dịch hoàn tất thuộc chi nhánh trong khoảng thời gian mở và đóng ca. Cần kiểm soát các ca mở đồng thời để tránh tính trùng doanh thu. |
| `CashierActorStrict` | Chỉ tổng hợp giao dịch có thông tin người thực hiện khớp với thu ngân của ca. Các giao dịch thiếu thông tin người thực hiện được ghi nhận riêng, không tự suy diễn dữ liệu. |

Các nội dung xử lý bổ sung:

- Loại bỏ giao dịch trùng lặp dựa trên `PaymentId`.
- Không tính các giao dịch ở trạng thái `Pending`, `Failed`, `Expired` hoặc yêu cầu hoàn tiền chưa được chi trả.
- Phân biệt giao dịch tiền mặt với giao dịch chuyển khoản, VNPay và thẻ.
- Kiểm tra số tiền không âm, không có phần thập phân và không vượt quá giới hạn `MaxCashAmountVnd`.
- Kiểm tra dữ liệu đầu vào của các thao tác mở và đóng ca.

#### c. Xây dựng giao diện quản lý ca thu ngân

Chuẩn bị `cashier-shift.model.ts` và `CashierShiftPanelComponent` phục vụ các thao tác:

- Nhập số tiền đầu ca.
- Hiển thị số tiền dự kiến cuối ca.
- Nhập số tiền kiểm đếm thực tế.
- Hiển thị chênh lệch khi đóng ca.
- Xử lý trạng thái đang tải và hạn chế gửi yêu cầu trùng lặp.

Thành phần sử dụng Angular Signals và `ChangeDetectionStrategy.OnPush`, không khai báo kiểu `any` trực tiếp.

Ở giai đoạn 1, giao diện được giữ ở dạng chuẩn bị độc lập, có thông báo chưa kết nối Backend và chưa tích hợp vào trang `/payments`.

#### d. Kết quả kiểm thử

| Hạng mục | Kết quả |
| :--- | :--- |
| `CashierShiftReconciliationCalculatorTests.cs` | 14/14 PASS |
| `cashier-shift-panel.component.spec.ts` | 4/4 PASS |
| **Tổng cộng** | **18/18 PASS** |

Các bài kiểm thử bao gồm trường hợp giao dịch trùng lặp, ca thu ngân có thời gian chồng lấn, giao dịch tại biên thời gian, hoàn tiền mặt nhiều lần và dữ liệu số tiền không hợp lệ.

---

### 3.2. T02 – Quản lý hồ sơ khách hàng (GuestProfile)

#### a. Xây dựng quy tắc kiểm tra dữ liệu

Triển khai file:

`backend/src/HotelSaas.Application/Guests/GuestProfileValidationRules.cs`.

Các nội dung thực hiện:

- Chuẩn hóa số điện thoại và email của khách hàng.
- Hỗ trợ hồ sơ khách hàng không có số điện thoại.
- Duy trì khả năng tương thích với cơ chế định danh `GuestIdentity` đã triển khai trong Tuần 08.
- Hạn chế gộp nhầm khách hàng trùng tên hoặc có `GuestUserId` khác nhau.
- Kiểm tra số căn cước công dân gồm 12 chữ số.
- Kiểm tra thông tin hộ chiếu theo định dạng linh hoạt, không giới hạn vào một độ dài cố định.
- Kiểm tra ngày sinh không nằm trong tương lai.

#### b. Bảo vệ thông tin cá nhân

Bổ sung các phương thức `MaskIdNumber` và `ContainsPlaintextIdNumber` để hỗ trợ kiểm tra và hạn chế việc hiển thị thông tin giấy tờ cá nhân không đúng phạm vi.

Ví dụ định dạng dữ liệu đã che:

```text
********1234
```

Việc hiển thị đầy đủ hoặc che thông tin được xử lý dựa trên quyền của người dùng và trạng thái của giao diện.

#### c. Xây dựng giao diện quản lý hồ sơ khách hàng

Triển khai `GuestProfileFormComponent` để hỗ trợ:

- Nhập và cập nhật thông tin hồ sơ khách hàng.
- Nhập thông tin căn cước công dân và hộ chiếu.
- Cập nhật trạng thái VIP và danh sách đen.
- Hỗ trợ khách hàng không có số điện thoại.
- Che thông tin giấy tờ khi người dùng không có quyền xem đầy đủ.
- Đặt lại biểu mẫu và xử lý thao tác hủy.

Giao diện sử dụng Angular Signals và `ChangeDetectionStrategy.OnPush`.

Ở giai đoạn 1, thành phần này chưa được tích hợp vào trang `/guests` và chưa thực hiện lưu trữ dữ liệu vào bảng `GuestProfiles`.

#### d. Kết quả kiểm thử

| Hạng mục | Kết quả |
| :--- | :--- |
| `GuestProfileValidationRulesTests.cs` | 14/14 PASS |
| `guest-profile-form.component.spec.ts` | 4/4 PASS |
| **Tổng cộng** | **18/18 PASS** |

Các bài kiểm thử tập trung vào kiểm tra dữ liệu đầu vào, định danh khách hàng, khách không có số điện thoại và cơ chế bảo vệ thông tin cá nhân.

---

### 3.3. T03 – Quản lý khóa phòng thông minh (SmartLock)

#### a. Xây dựng cơ chế xử lý mã PIN

Triển khai file:

`backend/src/HotelSaas.Application/SmartLocks/SmartLockPinMasker.cs`.

File này bao gồm hai thành phần:

- `SmartLockPinMasker`.
- `SmartLockDeviceValidationRules`.

Các nội dung thực hiện:

- Xây dựng phương thức `MaskPin` để che mã PIN trước khi hiển thị.
- Sử dụng giá trị `******` đối với mã PIN rỗng hoặc không hợp lệ.
- Kiểm tra giới hạn độ dài mã PIN thông qua `MaxSupportedPinLength`.
- Bổ sung `ContainsPlaintextPin` và `RedactPinFromMessage` để hỗ trợ phát hiện và loại bỏ mã PIN nguyên bản trong các thông điệp cần bảo vệ.
- Rà soát cách xử lý dữ liệu trước khi đưa thông tin khóa phòng ra giao diện.

#### b. Kiểm tra thông tin thiết bị khóa phòng

Bổ sung các quy tắc kiểm tra:

- Mã thiết bị `DeviceCode`.
- Mức pin của thiết bị trong khoảng từ 0% đến 100%.
- Cảnh báo mức pin thấp từ 20% trở xuống.
- Tên nhà cung cấp thiết bị và danh sách nhà cung cấp được hỗ trợ.

Các quy tắc được xây dựng độc lập để có thể tiếp tục sử dụng khi cấu trúc thực thể `SmartLockDevice` được tích hợp.

#### c. Xây dựng giao diện quản lý khóa phòng

Chuẩn bị `smart-lock.model.ts` và `SmartLockDrawerComponent` để hỗ trợ:

- Hiển thị thông tin thiết bị khóa phòng.
- Hiển thị trạng thái kết nối và mức pin.
- Thực hiện thao tác kiểm tra kết nối mô phỏng.
- Hiển thị kết quả và thông báo lỗi.
- Hạn chế thao tác kiểm tra kết nối trùng lặp.
- Hiển thị mã PIN đã được che.

Trong giai đoạn 1, giao diện được đánh dấu `SIMULATED`, chưa kết nối Backend và chưa được tích hợp vào trang `/rooms`.

Chức năng sử dụng cơ chế mô phỏng, chưa kết nối hoặc nghiệm thu với thiết bị khóa vật lý thực tế.

#### d. Kết quả kiểm thử

| Hạng mục | Kết quả |
| :--- | :--- |
| `SmartLockPinMaskerAndValidationTests.cs` | 36/36 PASS |
| `smart-lock-drawer.component.spec.ts` | 4/4 PASS |
| **Tổng cộng** | **40/40 PASS** |

---

### 3.4. T04 – Đa ngôn ngữ cho các phân hệ vận hành

#### a. Rà soát nội dung giao diện

Thực hiện rà soát 26 file TypeScript thuộc sáu phân hệ vận hành và đặt phòng công khai. Kết quả ghi nhận 1.143 chuỗi văn bản tiếng Việt cần xem xét chuyển sang sử dụng từ điển đa ngôn ngữ.

| Phân hệ | Số chuỗi được rà soát |
| :--- | ---: |
| Housekeeping | 71 |
| Guests | 49 |
| Payments | 231 |
| Rooms | 92 |
| Reservations | 203 |
| Public Booking | 497 |
| **Tổng cộng** | **1.143** |

#### b. Chuẩn bị bản nháp từ điển tiếng Việt và tiếng Anh

Xây dựng bản nháp gồm 353 cặp khóa dịch, phân chia theo các nhóm chức năng:

| Nhóm chức năng | Số cặp khóa dịch |
| :--- | ---: |
| Housekeeping | 55 |
| Guests | 66 |
| Payments | 50 |
| CashierShift | 30 |
| Rooms | 27 |
| SmartLock | 35 |
| Reservations | 39 |
| Booking | 51 |
| **Tổng cộng** | **353** |

Kết quả đối chiếu hai bộ từ điển:

- 353/353 khóa tương ứng giữa tiếng Việt và tiếng Anh.
- Không có khóa bị thiếu.
- Không có khóa trùng lặp.
- Không có giá trị rỗng.
- Không phát hiện sự khác biệt về tham số trong các chuỗi có sử dụng placeholder.

Kết quả 353/353 chỉ thể hiện sự tương ứng giữa hai bộ từ điển, không đồng nghĩa với việc đã dịch toàn bộ 1.143 chuỗi văn bản được rà soát.

Do khung `core/i18n` chưa được tích hợp tại thời điểm thực hiện, hai file từ điển được lưu riêng trên máy phát triển để tránh xung đột với phần công việc của An.

---

### 3.5. T04 – Kiểm tra giao diện trên máy tính và điện thoại

Thực hiện kiểm tra sáu trang trên trình duyệt Chromium với hai kích thước màn hình:

- Desktop: `1440×900`.
- Mobile: `375×812`.

Kết quả đo chiều rộng nội dung và chiều rộng vùng hiển thị:

| Trang | Desktop (scrollWidth/clientWidth) | Mobile (scrollWidth/clientWidth) | Tràn ngang |
| :--- | :---: | :---: | :---: |
| `/housekeeping` | 1440/1440 | 375/375 | 0 px |
| `/rooms` | 1440/1440 | 375/375 | 0 px |
| `/payments` | 1440/1440 | 375/375 | 0 px |
| `/guests` | 1440/1440 | 375/375 | 0 px |
| `/reservations` | 1440/1440 | 375/375 | 0 px |
| `/booking` | 1440/1440 | 375/375 | 0 px |

Kết quả kiểm tra ghi nhận 6/6 trang không có hiện tượng tràn ngang ở hai kích thước màn hình trên.

Kết quả này phản ánh trạng thái giao diện tại mốc kiểm thử giai đoạn 1, không thay thế việc kiểm tra lại sau khi các chức năng mới được tích hợp đầy đủ.

---

## 4. Kết quả kiểm thử Playwright giai đoạn 1

### 4.1. Phạm vi kiểm thử

Trong giai đoạn 1, em bổ sung file `frontend/e2e/week9-operations.spec.ts` với hai kịch bản có thể kiểm thử độc lập:

| Kịch bản | Nội dung |
| :--- | :--- |
| `W9-04` | Kiểm tra xem trước hóa đơn A4 và chức năng gửi email đính kèm hóa đơn PDF. |
| `W9-05` | Kiểm tra giao diện và các chức năng vận hành trên kích thước màn hình điện thoại. |

Ba kịch bản `W9-01`, `W9-02` và `W9-03` được chuẩn bị ở dạng bản nháp trong thời gian chờ API và cơ sở dữ liệu mới.

Các bài kiểm thử được thực hiện ngày 07/12/2026 trên môi trường Local, sử dụng PostgreSQL thử nghiệm riêng.

### 4.2. Kết quả kiểm thử

| Hạng mục | Kết quả |
| :--- | :--- |
| Playwright Tuần 08 | 11/12 PASS |
| `W9-04` – Hóa đơn A4 và email PDF | PASS, 3,3 giây |
| `W9-05` – Giao diện điện thoại | PASS, 11,3 giây |
| Playwright Tuần 09 giai đoạn 1 | 2/2 PASS |
| Playwright tổng hợp Tuần 08 và Tuần 09 | 13/14 PASS |
| Thời gian chạy hồi quy tổng hợp | Khoảng 1,3 phút |
| Kịch bản không ổn định (Flaky) | 0 |
| Kịch bản bị bỏ qua (Skipped) | 0 |

Ba kịch bản còn phụ thuộc vào Bước 0 chưa được đưa vào bộ kiểm thử đang thực thi tại thời điểm này. Vì vậy, tổng số kịch bản được chạy trong giai đoạn 1 là 14, không phải 17.

### 4.3. Lỗi phát sinh tại Flow 06

Kịch bản Flow 06 trong file `frontend/e2e/core-flows.spec.ts:177` sử dụng giờ nhận phòng cố định `14:00` trong ngày hiện tại.

Khi thực hiện kiểm thử lúc 18:51 ngày 07/12/2026 theo múi giờ Việt Nam, Backend từ chối yêu cầu nhận phòng do vượt quá khoảng thời gian cho phép của quy tắc nghiệp vụ.

Qua rà soát, lỗi liên quan đến cách thiết lập dữ liệu thời gian trong kịch bản kiểm thử.

File `core-flows.spec.ts` chưa được chỉnh sửa trong giai đoạn chuẩn bị do nằm ngoài phạm vi công việc tại thời điểm đó. Em giữ nguyên bài kiểm thử, không bỏ qua kịch bản hoặc thay đổi quy tắc nghiệp vụ của Backend để làm kết quả kiểm thử thành công.

Nội dung này được chuyển sang Tuần 10 để xử lý bằng cách xây dựng dữ liệu thời gian phù hợp với thời điểm thực hiện kiểm thử.

### 4.4. Giới hạn kiểm chứng chức năng gửi email hóa đơn

Kịch bản `W9-04` được kiểm tra theo từng mức:

| Mức kiểm tra | Nội dung | Kết quả |
| :---: | :--- | :--- |
| 1 | Hiển thị hộp thoại xem trước hóa đơn A4. | PASS |
| 2 | API `POST /api/invoices/send-email` trả HTTP 200. | PASS |
| 3 | Phản hồi có `hasPdfAttachment: true`. | PASS |
| 4 | Dịch vụ SMTP tiếp nhận email gửi đi. | Chưa kiểm chứng |
| 5 | Hộp thư kiểm thử nhận được email và file PDF. | Chưa kiểm chứng |

Phản hồi tại thời điểm kiểm thử ghi nhận `sent: false` do môi trường Local chưa có cấu hình SMTP phù hợp.

Qua rà soát `GmailSmtpEmailService.cs`, dịch vụ sử dụng `SecureSocketOptions.StartTls` và `AuthenticateAsync`. Việc sử dụng các công cụ nhận email cục bộ không hỗ trợ cấu hình tương ứng cần được xem xét cùng phần Infrastructure do An phụ trách.

Kịch bản `W9-04` được ghi nhận thành công trong phạm vi xem trước hóa đơn, gọi API và tạo file PDF. Kết quả này chưa chứng minh chức năng gửi và nhận email thực tế qua SMTP đã hoạt động thành công.

---

## 5. Tổng hợp kết quả kiểm thử giai đoạn 1

Kết quả được ghi nhận trên nhánh `feature/tan-week9-shift-guestprofile-smartlock` ngày 07/12/2026, tương ứng với phần công việc được commit tại `0791dbb`.

### 5.1. Kiểm thử Backend

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend Build | Thành công, 0 lỗi, 0 cảnh báo |
| Domain.Tests | 1/1 PASS |
| Application.Tests | 887/887 PASS |
| WebApi.Tests | 177/177 PASS |
| **Backend Regression Tests** | **1.065/1.065 PASS** |
| Backend Targeted Regression | 228/228 PASS |
| Ma trận kiểm thử RBAC | 114/114 PASS |
| Kiểm thử truy cập chéo chi nhánh | 7/7 PASS |

Chi tiết 64 bài kiểm thử Backend mới:

| Nhóm chức năng | Kết quả |
| :--- | :--- |
| CashierShift | 14/14 PASS |
| GuestProfile | 14/14 PASS |
| SmartLock | 36/36 PASS |
| **Tổng cộng** | **64/64 PASS** |

### 5.2. Kiểm thử Frontend

| Hạng mục | Kết quả |
| :--- | :--- |
| Frontend Build | Thành công |
| Frontend Vitest | 922/922 PASS trên 78 file |
| Kiểm tra TypeScript Strict | 0 lỗi |
| Thành phần Angular sử dụng OnPush | 3/3 |
| Kiểu `any` được khai báo trực tiếp trong các thành phần mới | 0 |

Chi tiết 12 bài kiểm thử Frontend mới:

| Thành phần | Kết quả |
| :--- | :--- |
| CashierShiftPanelComponent | 4/4 PASS |
| GuestProfileFormComponent | 4/4 PASS |
| SmartLockDrawerComponent | 4/4 PASS |
| **Tổng cộng** | **12/12 PASS** |

### 5.3. Tổng hợp các nội dung đã kiểm tra

| Hạng mục | Kết quả |
| :--- | :--- |
| Số file thay đổi trong commit cá nhân | 17 file |
| Backend Unit Tests mới | 64/64 PASS |
| Frontend Unit Tests mới | 12/12 PASS |
| Tổng Unit Tests mới | 76/76 PASS |
| Backend Regression Tests | 1.065/1.065 PASS |
| Frontend Vitest | 922/922 PASS |
| Playwright Tuần 09 giai đoạn 1 | 2/2 PASS |
| Playwright tổng hợp | 13/14 PASS |
| Responsive Mobile `375×812` | 6/6 trang, không tràn ngang |
| File thay đổi ngoài phạm vi | Không ghi nhận trong commit giai đoạn 1 |
| Kiểm tra thông tin nhạy cảm | Không phát hiện qua kiểm tra bằng biểu thức chính quy |

Tại thời điểm thực hiện, máy phát triển chưa cài Gitleaks CLI. Vì vậy, kết quả kiểm tra thông tin nhạy cảm chỉ được ghi nhận trong phạm vi phương pháp kiểm tra đã sử dụng, không thay thế kết quả quét Gitleaks hoặc kiểm tra bảo mật toàn bộ hệ thống.

Các số liệu kiểm thử ở trên có phạm vi chồng lặp. Những bài kiểm thử theo nhóm chức năng và kiểm thử hồi quy có chọn lọc không được cộng thêm vào tổng số Backend hoặc Frontend.

---

## 6. Danh sách file thay đổi trong commit cá nhân giai đoạn 1

Phần công việc giai đoạn 1 tại commit `0791dbb` gồm 17 file.

### 6.1. Backend – Mã nguồn xử lý nghiệp vụ (4 file)

1. `backend/src/HotelSaas.Application/CashierShifts/CashierShiftReconciliationCalculator.cs`.
2. `backend/src/HotelSaas.Application/CashierShifts/CashierShiftValidationRules.cs`.
3. `backend/src/HotelSaas.Application/Guests/GuestProfileValidationRules.cs`.
4. `backend/src/HotelSaas.Application/SmartLocks/SmartLockPinMasker.cs`.

### 6.2. Backend – Bài kiểm thử đơn vị (3 file)

5. `backend/tests/HotelSaas.Application.Tests/CashierShifts/CashierShiftReconciliationCalculatorTests.cs`.
6. `backend/tests/HotelSaas.Application.Tests/Guest/GuestProfileValidationRulesTests.cs`.
7. `backend/tests/HotelSaas.Application.Tests/SmartLocks/SmartLockPinMaskerAndValidationTests.cs`.

### 6.3. Frontend – Model (2 file)

8. `frontend/src/app/core/models/cashier-shift.model.ts`.
9. `frontend/src/app/core/models/smart-lock.model.ts`.

### 6.4. Frontend – Thành phần giao diện và bài kiểm thử (6 file)

10. `frontend/src/app/features/payments/components/cashier-shift-panel/cashier-shift-panel.component.ts`.
11. `frontend/src/app/features/payments/components/cashier-shift-panel/cashier-shift-panel.component.spec.ts`.
12. `frontend/src/app/features/guests/components/guest-profile-form/guest-profile-form.component.ts`.
13. `frontend/src/app/features/guests/components/guest-profile-form/guest-profile-form.component.spec.ts`.
14. `frontend/src/app/features/rooms/components/smart-lock-drawer/smart-lock-drawer.component.ts`.
15. `frontend/src/app/features/rooms/components/smart-lock-drawer/smart-lock-drawer.component.spec.ts`.

### 6.5. Playwright E2E và báo cáo cá nhân (2 file)

16. `frontend/e2e/week9-operations.spec.ts`.
17. `docs/reports/BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md`.

Các bản nháp từ điển đa ngôn ngữ, tài liệu chuẩn bị tích hợp, bản nháp ba kịch bản Playwright và chín ảnh minh chứng được lưu riêng trên máy phát triển, không đưa vào commit giai đoạn 1 do chưa thống nhất việc mở rộng phạm vi file.

**Minh chứng:** [Commit 0791dbb](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb).

---

## 7. Kết quả thực hiện giai đoạn 2 – Phối hợp hoàn thiện sau Bước 0

Sau khi An hoàn thành cấu trúc cơ sở dữ liệu nền tảng tại commit `10de337`, nhóm tiếp tục phối hợp tích hợp các chức năng nghiệp vụ đã được chuẩn bị ở giai đoạn 1.

Phần công việc giai đoạn 2 được ghi nhận tại commit `1ab6aae`, gồm 39 file thay đổi. Commit do An thực hiện, có thông tin `Co-authored-by: Trần Trọng Tân`, sau đó được tích hợp vào `develop` tại commit `7feaa16`.

### 7.1. Hoàn thiện quản lý ca thu ngân

Các nội dung được triển khai trong quá trình phối hợp:

- Xây dựng các Command, Query, Validator và thành phần xử lý nghiệp vụ theo mô hình CQRS.
- Bổ sung chức năng mở ca, đóng ca, xem ca hiện tại và lịch sử ca thu ngân.
- Xây dựng các DTO phục vụ trao đổi dữ liệu giữa Backend và Frontend.
- Bổ sung `CashierShiftsController` để cung cấp các API quản lý ca thu ngân.
- Áp dụng kiểm tra quyền thuộc nhóm chức năng `PAYMENTS`.
- Kết nối chức năng quản lý ca thu ngân với các thực thể và cơ sở dữ liệu mới.
- Cập nhật `cashier-shift.model.ts` và xây dựng `CashierShiftService`.
- Tích hợp chức năng quản lý ca thu ngân vào trang `/payments`.
- Bổ sung bài kiểm thử tại `CashierShiftHandlersTests.cs`.

Các thành phần Backend chính:

- `OpenCashierShiftCommand.cs`.
- `OpenCashierShiftCommandValidator.cs`.
- `CloseCashierShiftCommand.cs`.
- `CloseCashierShiftCommandValidator.cs`.
- `GetCurrentCashierShiftQuery.cs`.
- `GetCashierShiftHistoryQuery.cs`.
- `CashierShiftDtos.cs`.
- `CashierShiftsController.cs`.

Các thành phần Frontend chính:

- `cashier-shift.model.ts`.
- `cashier-shift.service.ts`.
- `payments.page.ts`.

Phần công việc này giúp kết nối các thành phần tính toán và giao diện đã chuẩn bị với luồng nghiệp vụ quản lý ca thu ngân trong hệ thống.

### 7.2. Hoàn thiện quản lý hồ sơ khách hàng

Các nội dung được triển khai trong quá trình phối hợp:

- Cập nhật chức năng truy vấn danh sách khách hàng và lịch sử đặt phòng.
- Hoàn thiện chức năng cập nhật thông tin, trạng thái VIP, danh sách đen và ghi chú khách hàng.
- Kết nối dữ liệu hồ sơ khách hàng với bảng `GuestProfiles`.
- Duy trì khả năng tương thích với dữ liệu khách hàng từ các đơn đặt phòng hiện có.
- Cập nhật `GuestsController` để cung cấp các chức năng quản lý hồ sơ khách hàng.
- Rà soát cơ chế phân quyền và bảo vệ thông tin cá nhân.
- Cập nhật `guest.model.ts` và `GuestService`.
- Tích hợp giao diện quản lý hồ sơ tại trang `/guests`.
- Bổ sung bài kiểm thử trong `GuestDirectoryAndNotesTests.cs`.

Các thành phần Backend chính:

- `GetGuestDirectoryQuery.cs`.
- `GetGuestHistoryQuery.cs`.
- `UpdateGuestNotesCommand.cs`.
- `UpdateGuestNotesCommandValidator.cs`.
- `GuestDirectoryDto.cs`.
- `GuestsController.cs`.

Các thành phần Frontend chính:

- `guest.model.ts`.
- `guest.service.ts`.
- `guests.page.ts`.

Việc kiểm chứng đầy đủ các trường hợp cảnh báo khách thuộc danh sách đen trong luồng đặt phòng và nhận phòng được tiếp tục thực hiện khi nghiệm thu nghiệp vụ trên Staging.

### 7.3. Hoàn thiện quản lý khóa phòng thông minh

Các nội dung được triển khai trong quá trình phối hợp:

- Bổ sung chức năng tạo và cập nhật thông tin thiết bị khóa phòng.
- Xây dựng chức năng truy vấn danh sách thiết bị và nhật ký thao tác.
- Bổ sung chức năng kiểm tra kết nối thiết bị theo cơ chế mô phỏng.
- Xây dựng `SmartLocksController` để cung cấp các API quản lý khóa phòng.
- Cập nhật `RegenerateSmartLockPinCommandHandler` và `RevokeSmartLockPinCommandHandler` để ghi nhận nhật ký thao tác vào `SmartLockAccessLogs`.
- Rà soát việc che mã PIN trong dữ liệu trả về và giao diện hiển thị.
- Cập nhật `smart-lock.model.ts` và xây dựng `SmartLockService`.
- Tích hợp chức năng quản lý khóa phòng vào trang `/rooms`.
- Bổ sung bài kiểm thử trong `SmartLockHandlersTests.cs`.

Các thành phần Backend chính:

- `UpsertSmartLockDeviceCommand.cs`.
- `UpsertSmartLockDeviceCommandValidator.cs`.
- `TriggerSmartLockTestCommand.cs`.
- `TriggerSmartLockTestCommandValidator.cs`.
- `GetSmartLockDevicesQuery.cs`.
- `GetSmartLockAccessLogsQuery.cs`.
- `SmartLockDtos.cs`.
- `SmartLocksController.cs`.

Các thành phần Frontend chính:

- `smart-lock.model.ts`.
- `smart-lock.service.ts`.
- `rooms.page.ts`.

Mặc dù chức năng quản lý thiết bị và nhật ký đã được tích hợp, hệ thống vẫn sử dụng cơ chế mô phỏng trong phạm vi kiểm thử. Chưa có kết quả nghiệm thu với thiết bị khóa vật lý thực tế.

### 7.4. Hoàn thiện đa ngôn ngữ cho các phân hệ vận hành

Sau khi khung đa ngôn ngữ của An được tích hợp, phần công việc chuẩn bị trước đó được tiếp tục hoàn thiện:

- Bổ sung `frontend/src/app/core/i18n/operations.vi.ts`.
- Bổ sung `frontend/src/app/core/i18n/operations.en.ts`.
- Điều chỉnh nội dung từ điển theo cấu trúc `core/i18n` chính thức.
- Kiểm tra sự tương ứng giữa các khóa tiếng Việt và tiếng Anh.
- Kết nối những nội dung đa ngôn ngữ liên quan đến các chức năng vận hành mới.

Kết quả rà soát 1.143 chuỗi và chuẩn bị 353 cặp khóa dịch thuộc giai đoạn 1. Việc tích hợp hai file từ điển chính thức thuộc giai đoạn 2.

Nhóm chưa sử dụng kết quả này để khẳng định đã hoàn thành 100% độ phủ dịch thuật trên toàn bộ các phân hệ được giao.

### 7.5. Bổ sung các kịch bản Playwright còn thiếu

Sau khi API và cơ sở dữ liệu được tích hợp, file `frontend/e2e/week9-operations.spec.ts` được bổ sung ba kịch bản:

| Kịch bản | Nội dung kiểm thử |
| :--- | :--- |
| `W9-01` | Kiểm tra mở ca, hiển thị số tiền dự kiến và đóng ca thu ngân. |
| `W9-02` | Kiểm tra quản lý hồ sơ khách hàng và cập nhật trạng thái danh sách đen. |
| `W9-03` | Kiểm tra cập nhật thiết bị khóa phòng, kết nối mô phỏng và nhật ký thao tác. |

Kết hợp với hai kịch bản `W9-04` và `W9-05` đã chuẩn bị trước đó, mã nguồn hiện có đủ năm kịch bản Playwright của Tuần 09.

Tuy nhiên, việc bổ sung đầy đủ mã nguồn kiểm thử không đồng nghĩa với việc toàn bộ 17 kịch bản Playwright của Tuần 08 và Tuần 09 đã được chạy thành công. Kết quả kiểm thử hồi quy đầy đủ được tiếp tục thực hiện trong Tuần 10.

### 7.6. Kết quả kiểm thử trong phạm vi công việc phối hợp

Theo kết quả kiểm thử được nhóm ghi nhận tại giai đoạn 2:

| Hạng mục | Kết quả |
| :--- | :--- |
| Application.Tests | 206/206 PASS |
| WebApi.Tests | 8/8 PASS |
| Frontend Vitest | 102/102 PASS trên 8 file |

Các số liệu trên phản ánh kết quả kiểm thử trong phạm vi công việc phối hợp giữa An và Tân. Đây không phải kết quả kiểm thử độc lập trên nhánh cá nhân giai đoạn 1 và không được cộng thêm vào tổng số bài kiểm thử CI của nhóm.

**Minh chứng:**

- [Commit 10de337 – Cấu trúc cơ sở dữ liệu nền tảng](https://github.com/GinNgo/hotel-saas-v2/commit/10de337).
- [Commit 1ab6aae – Phối hợp hoàn thiện giai đoạn 2](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae).
- [Commit 7feaa16 – Tích hợp giai đoạn 2 vào develop](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16).

---

## 8. Đối chiếu trạng thái công việc cuối Tuần 09

| Nhiệm vụ | Giai đoạn 1 | Giai đoạn 2 | Trạng thái cuối tuần |
| :--- | :--- | :--- | :--- |
| T01 – CashierShift | Thành phần tính toán, kiểm tra dữ liệu và giao diện độc lập. | Bổ sung CQRS, Controller, Service và kết nối cơ sở dữ liệu. | Đã tích hợp, cần nghiệm thu Staging. |
| T02 – GuestProfile | Quy tắc kiểm tra dữ liệu, bảo vệ thông tin cá nhân và giao diện độc lập. | Kết nối GuestProfiles, cập nhật API và giao diện quản lý hồ sơ. | Đã tích hợp, cần nghiệm thu Staging. |
| T03 – SmartLock | Cơ chế che mã PIN, kiểm tra thông tin thiết bị và giao diện mô phỏng. | Bổ sung API, Service, lưu nhật ký và tích hợp trang Rooms. | Đã tích hợp trong phạm vi mô phỏng. |
| T04 – Operations i18n | Rà soát 1.143 chuỗi, chuẩn bị 353 cặp khóa dịch. | Tích hợp từ điển tiếng Việt và tiếng Anh vào khung chính thức. | Đã tích hợp, chưa xác nhận độ phủ dịch thuật toàn bộ. |
| T04 – Responsive Mobile | Kiểm tra 6/6 trang, không tràn ngang. | Tiếp tục tích hợp các chức năng mới vào giao diện. | Cần kiểm tra lại sau tích hợp. |
| W9-01 đến W9-03 | Chuẩn bị bản nháp. | Đã bổ sung vào mã nguồn Playwright. | Chờ kết quả chạy hồi quy đầy đủ. |
| W9-04 | PASS trong phạm vi tạo PDF và gọi API, SMTP `sent: false`. | Giữ kịch bản trong bộ kiểm thử Tuần 09. | Chưa nghiệm thu gửi và nhận email thực tế. |
| W9-05 | PASS trên Local. | Giữ kịch bản trong bộ kiểm thử Tuần 09. | Cần kiểm thử lại sau tích hợp. |

Tại thời điểm kết thúc Tuần 09, các chức năng nghiệp vụ đã được tích hợp vào mã nguồn chung. Tuy nhiên, vẫn còn những nội dung cần kiểm chứng trên môi trường Staging trước khi nghiệm thu đầy đủ.

---

## 9. Rà soát và chuẩn hóa báo cáo Tuần 07–08

Bên cạnh việc triển khai các nhiệm vụ kỹ thuật, em thực hiện rà soát các báo cáo tiến độ, tài liệu giải trình và khai báo sử dụng AI của Tuần 07–08.

Các nội dung được điều chỉnh gồm:

- Chuẩn hóa bố cục và văn phong báo cáo.
- Rà soát thông tin đóng góp cá nhân của từng thành viên.
- Đối chiếu số liệu kiểm thử với các mốc commit và CI/CD.
- Kiểm tra các liên kết minh chứng.
- Điều chỉnh nội dung khai báo AI theo biểu mẫu của trường.
- Phân biệt nội dung AI tạo ra với phần sinh viên đã sửa, hoàn thiện và kiểm chứng.

Phần công việc này được ghi nhận qua 23 commit cập nhật tài liệu trên nhánh `develop` trong khoảng ngày 01–04/12/2026.

### 9.1. Thống kê đóng góp cá nhân

Theo thống kê tại mốc `develop @ 94e6fc9`, trong khoảng thời gian từ ngày 01/12 đến ngày 09/12/2026:

| Nhóm công việc | Số commit |
| :--- | ---: |
| Cập nhật tài liệu Tuần 07–08 | 23 |
| Triển khai mã nguồn giai đoạn 1 Tuần 09 | 1 |
| **Tổng số commit cá nhân, không tính merge commit** | **24** |

Ngoài 24 commit cá nhân, phần công việc phối hợp và tích hợp mã nguồn còn được ghi nhận thông qua thông tin `Co-authored-by` tại các commit liên quan.

Các commit cập nhật tài liệu được phân biệt với commit triển khai mã nguồn để tránh đánh giá khối lượng lập trình chỉ dựa trên tổng số commit.

---

## 10. Đối chiếu kết quả kiểm thử với mã nguồn chung

Nhóm ghi nhận kết quả kiểm thử Tuần 09 tại mốc `develop @ 283ec09` thông qua CI Run 48111831452.

| Phạm vi kiểm thử | Mốc commit | Backend | Frontend |
| :--- | :--- | :---: | :---: |
| Mốc chốt Tuần 08 | `680ce83` | 994/994 | 849/849 trên 71 file |
| Công việc cá nhân giai đoạn 1 | `0791dbb` | 1.065/1.065 | 922/922 trên 78 file |
| Mốc chốt Tuần 09 | `283ec09` | 1.074/1.074 | 955/955 trên 81 file |

Kết quả kiểm thử tại mốc chốt Tuần 09:

- Application.Tests: 896/896 PASS.
- Domain.Tests: 1/1 PASS.
- WebApi.Tests: 177/177 PASS.
- Tổng Backend Tests: 1.074/1.074 PASS.
- Frontend Vitest: 955/955 PASS trên 81 file.

Mã nguồn chung được triển khai trên VPS tại `main @ 82fd642` thông qua PR #48. CD Run 48126592681 ghi nhận 3/3 job thành công.

Các kết quả kiểm thử cá nhân, kiểm thử trong phạm vi công việc phối hợp và kết quả CI của nhóm được ghi nhận riêng theo từng mốc mã nguồn.

**Minh chứng:**

- [CI Run 46431228415 – Tuần 08](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415).
- [CI Run 48111831452 – Tuần 09](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452).
- [PR #48 – Triển khai Tuần 09](https://github.com/GinNgo/hotel-saas-v2/pull/48).
- [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681).

---

## 11. Những vấn đề phát hiện và nội dung cần tiếp tục kiểm chứng

| STT | Vấn đề | Hướng xử lý và trạng thái |
| :---: | :--- | :--- |
| 1 | Dữ liệu Payment tại giai đoạn 1 chưa có cột CashierShiftId và CashierUserId. | Đã chuẩn bị hai phương án xác định giao dịch thuộc ca thu ngân. Sau khi tích hợp, cần kiểm tra lại kết quả đối soát trên dữ liệu nghiệp vụ thực tế. |
| 2 | Nguy cơ tính trùng doanh thu khi có nhiều ca thu ngân mở đồng thời. | Cần kiểm chứng cơ chế giới hạn ca đang mở và các trường hợp thao tác đồng thời khi nghiệm thu. |
| 3 | Cảnh báo khách thuộc danh sách đen liên quan đến các luồng đặt phòng và nhận phòng. | Tiếp tục kiểm thử đầy đủ trên Staging, phối hợp với An nếu cần thay đổi mã nguồn ngoài phạm vi cá nhân. |
| 4 | Chức năng gửi email hóa đơn cần dữ liệu hóa đơn đã phát hành. | Chuẩn bị dữ liệu kiểm thử phù hợp, đối chiếu thông tin hóa đơn và xác nhận file PDF được tạo đúng. |
| 5 | SMTP trên Local chưa có cấu hình phù hợp, phản hồi ghi nhận `sent: false`. | Bổ sung cấu hình email kiểm thử và nghiệm thu gửi, nhận email thực tế trong Tuần 10. |
| 6 | Flow 06 sử dụng giờ nhận phòng cố định `14:00`. | Điều chỉnh dữ liệu thời gian trong kịch bản Playwright, không thay đổi quy tắc nghiệp vụ chỉ để bài kiểm thử thành công. |
| 7 | Chưa có kết quả chạy đầy đủ 17 kịch bản Playwright sau khi tích hợp giai đoạn 2. | Thực hiện kiểm thử hồi quy trên Local và các kịch bản phù hợp trên Staging. |
| 8 | Chức năng khóa phòng thông minh mới được kiểm tra trong phạm vi mô phỏng. | Ghi nhận rõ giới hạn khi nghiệm thu, không sử dụng kết quả mô phỏng để kết luận đã kiểm chứng thiết bị vật lý. |
| 9 | Chưa xác nhận độ phủ dịch thuật toàn bộ các phân hệ vận hành. | Tiếp tục rà soát những màn hình và nội dung chưa sử dụng từ điển đa ngôn ngữ khi kiểm thử giao diện. |

---

## 12. Danh mục ảnh minh chứng giao diện và kiểm thử

Trong giai đoạn 1, em đã thu thập chín ảnh minh chứng về giao diện và kết quả kiểm thử trên môi trường Local ngày 07/12/2026.

Các ảnh được bổ sung vào kho mã nguồn trên nhánh `develop` tại commit [`e864bd0`](https://github.com/GinNgo/hotel-saas-v2/commit/e864bd0) bằng tài khoản GitHub cá nhân `trantrongtan096`.

**Thư mục minh chứng:** [week9-tan](week9-tan/).

### 12.1. Minh chứng xem trước hóa đơn A4

![Hộp thoại xem trước hóa đơn A4](week9-tan/EARLY-INV-01-a4-print-preview.png)

*Hình 1. Hộp thoại xem trước hóa đơn A4 trong kịch bản W9-04.*

Kết quả kiểm thử xác nhận giao diện xem trước hóa đơn và phản hồi API ghi nhận có file PDF đính kèm. Chưa xác nhận gửi và nhận email thực tế qua SMTP.

### 12.2. Minh chứng Responsive Mobile (375×812)

#### a. Giao diện Housekeeping

![Housekeeping Mobile](week9-tan/EARLY-RESP-01-housekeeping-375.png)

*Hình 2. Giao diện quản lý buồng phòng trên điện thoại.*

#### b. Giao diện Rooms

![Rooms Mobile](week9-tan/EARLY-RESP-02-rooms-375.png)

*Hình 3. Giao diện quản lý phòng trên điện thoại.*

#### c. Giao diện Payments

![Payments Mobile](week9-tan/EARLY-RESP-03-payments-375.png)

*Hình 4. Giao diện quản lý thanh toán trên điện thoại.*

#### d. Giao diện Guests

![Guests Mobile](week9-tan/EARLY-RESP-04-guests-375.png)

*Hình 5. Giao diện quản lý khách hàng trên điện thoại.*

#### e. Giao diện Reservations

![Reservations Mobile](week9-tan/EARLY-RESP-05-reservations-375.png)

*Hình 6. Giao diện quản lý đặt phòng trên điện thoại.*

#### f. Giao diện Booking

![Booking Mobile](week9-tan/EARLY-RESP-06-booking-375.png)

*Hình 7. Giao diện đặt phòng công khai trên điện thoại.*

Kết quả kiểm thử Responsive ghi nhận 6/6 trang không bị tràn ngang tại kích thước màn hình 375×812.

### 12.3. Minh chứng kết quả kiểm thử Playwright

![Kết quả Playwright W9-04 và W9-05](week9-tan/EARLY-TEST-01-responsive-results.png)

*Hình 8. Kết quả hai kịch bản Playwright Tuần 09 giai đoạn 1 đạt 2/2 PASS.*

![Kết quả kiểm thử hồi quy Playwright](week9-tan/EARLY-TEST-02-playwright-full-14-regression.png)

*Hình 9. Kết quả kiểm thử tổng hợp Tuần 08 và Tuần 09 đạt 13/14 PASS.*

Kịch bản Flow 06 chưa đạt do dữ liệu thời gian nhận phòng cố định trong bài kiểm thử. Nội dung này được chuyển sang Tuần 10 để tiếp tục xử lý.

### 12.4. Tổng hợp minh chứng

| Hạng mục | Kết quả |
| :--- | :--- |
| Tổng số ảnh minh chứng | 9 ảnh |
| Môi trường kiểm thử | Local |
| Responsive Mobile | 6/6 trang không tràn ngang |
| Playwright Tuần 09 giai đoạn 1 | 2/2 PASS |
| Playwright tổng hợp | 13/14 PASS |
| Lưu trữ minh chứng | GitHub – nhánh `develop` |
| Commit bổ sung ảnh | [`e864bd0`](https://github.com/GinNgo/hotel-saas-v2/commit/e864bd0) |

Các ảnh trên phản ánh kết quả thực hiện giai đoạn 1, không được sử dụng để khẳng định toàn bộ chức năng đã nghiệm thu thành công trên Staging.

Trong Tuần 10, em tiếp tục thu thập minh chứng cho các chức năng đã tích hợp, bao gồm ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh và kiểm thử Playwright trên Staging.

---

## 13. Khai báo sử dụng AI

Trong Tuần 09, em sử dụng AI để hỗ trợ phân tích mã nguồn, xác định phạm vi công việc, triển khai các thành phần xử lý nghiệp vụ, xây dựng giao diện và bài kiểm thử.

| Công cụ AI | Phiên bản/model |
| :--- | :--- |
| Google Antigravity | Gemini 4 Neon |

### 13.1. Phạm vi hỗ trợ của AI

- Rà soát tài liệu phân công Tuần 09 và xác định các nội dung có thể triển khai trước khi Bước 0 hoàn thành.
- Phân tích cấu trúc dữ liệu thanh toán, hồ sơ khách hàng và khóa phòng thông minh.
- Hỗ trợ xây dựng các thành phần tính toán đối soát, kiểm tra dữ liệu và bảo vệ thông tin cá nhân.
- Hỗ trợ xây dựng ba thành phần giao diện Angular và các bài kiểm thử liên quan.
- Rà soát chuỗi văn bản giao diện, chuẩn bị từ điển đa ngôn ngữ.
- Xây dựng các kịch bản Playwright và hỗ trợ phân tích kết quả kiểm thử.
- Tổng hợp nội dung báo cáo và những giới hạn chưa được kiểm chứng.

### 13.2. Phần rà soát và hoàn thiện của sinh viên

- Kiểm tra trạng thái các nhánh Git và phạm vi file được phân công trước khi triển khai.
- Xác định các thành phần có thể thực hiện độc lập với Bước 0.
- Rà soát quy tắc tính toán tiền mặt, giao dịch trùng lặp và hoàn tiền.
- Kiểm tra cơ chế bảo vệ thông tin căn cước công dân, hộ chiếu và mã PIN khóa phòng.
- Đối chiếu kết quả kiểm thử Backend, Frontend và Playwright.
- Ghi nhận đầy đủ lỗi Flow 06, giới hạn gửi email SMTP và những chức năng chưa được nghiệm thu.
- Phối hợp với An trong quá trình hoàn thiện các chức năng sau Bước 0.
- Kiểm tra nội dung thay đổi trước khi commit bằng tài khoản GitHub cá nhân.

AI hỗ trợ quá trình phát triển và kiểm thử. Em chịu trách nhiệm đối với việc rà soát kết quả, phạm vi thay đổi, mã nguồn trên nhánh cá nhân và nội dung báo cáo công việc của mình.

Nội dung khai báo chi tiết theo năm ô của biểu mẫu được trình bày tại:

- [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md).

---

## 14. Kế hoạch thực hiện Tuần 10

### 14.1. Hoàn thiện kiểm thử Playwright E2E

- Khắc phục lỗi sử dụng giờ nhận phòng cố định tại `frontend/e2e/core-flows.spec.ts:177`, bảo đảm kịch bản không phụ thuộc vào thời điểm chạy trong ngày.
- Rà soát kịch bản `W9-04` trong `week9-operations.spec.ts`.
- Bổ sung cấu hình địa chỉ email kiểm thử thông qua biến môi trường.
- Phân biệt kết quả tạo hóa đơn PDF với kết quả gửi và nhận email thực tế qua SMTP.
- Kiểm thử lại toàn bộ 17 kịch bản Playwright, gồm 12 kịch bản Tuần 08 và năm kịch bản Tuần 09, với mục tiêu đạt 17/17 trên Local.
- Thực hiện các kịch bản Playwright yêu cầu xác thực trên Staging sau khi An cung cấp tài khoản và dữ liệu kiểm thử phù hợp.
- Phối hợp với An kiểm chứng workflow Playwright E2E trên GitHub Actions.
- Ghi nhận đầy đủ số lượng kịch bản thành công, thất bại, bị bỏ qua hoặc chưa thể thực hiện.
- Lưu kết quả kiểm thử và ảnh minh chứng theo từng luồng nghiệp vụ.

### 14.2. Nghiệm thu các nghiệp vụ vận hành

Thực hiện kiểm thử chấp nhận người dùng (UAT) trên Staging đối với ba nhóm nghiệp vụ:

| Vai trò | Nội dung kiểm thử |
| :--- | :--- |
| Lễ tân | Đặt phòng tại quầy, nhận phòng, trả phòng, đổi mã PIN khóa phòng và kiểm tra cảnh báo khách thuộc danh sách đen. |
| Thu ngân | Mở ca, thu tiền, hoàn tiền, kiểm tra giao dịch trùng lặp, đóng ca, đối soát tiền cuối ca và in hóa đơn A4. |
| Nhân viên buồng phòng | Nhận thông báo SignalR, cập nhật trạng thái dọn phòng và kiểm tra thời gian đệm dọn phòng 30 phút trên giao diện điện thoại `375×812`. |

Đối với chức năng khóa phòng thông minh, kết quả kiểm thử và nghiệm thu được ghi nhận trong phạm vi mô phỏng nếu chưa có thiết bị khóa vật lý thực tế.

Trong quá trình kiểm thử, những lỗi thuộc phạm vi công việc được rà soát và xử lý trên nhánh cá nhân. Các lỗi cần thay đổi mã nguồn ngoài phạm vi được ghi nhận kèm minh chứng và trao đổi với nhóm trưởng trước khi thực hiện.

### 14.3. Đo thời gian thực hiện nghiệp vụ và khảo sát người dùng

- Đo thời gian thực hiện chức năng tìm kiếm và giữ phòng trực tuyến, đối chiếu với mục tiêu `KPI-01 <= 3 phút`.
- Đo thời gian thực hiện nghiệp vụ nhận phòng và trả phòng tại quầy, đối chiếu với mục tiêu `KPI-02 <= 2 phút`.
- Ghi nhận thời gian thực hiện, kết quả hoàn thành và các lỗi phát sinh theo từng lượt thao tác.
- Thu thập tối thiểu năm phiếu khảo sát SUS từ người dùng trực tiếp trải nghiệm các nghiệp vụ lễ tân, thu ngân và buồng phòng.
- Tổng hợp kết quả khảo sát và phối hợp với Nguyên để đạt mục tiêu thu thập ít nhất 10 phiếu của nhóm.
- Đối chiếu kết quả khảo sát với mục tiêu điểm SUS từ 80 trở lên.

Kết quả đo KPI và khảo sát SUS được ghi nhận theo quá trình trải nghiệm thực tế của người dùng, tách biệt với thời gian thực thi các bài kiểm thử tự động.

### 14.4. Tổng hợp kết quả và báo cáo

- Tổng hợp kết quả kiểm thử Local, Staging, UAT, KPI và khảo sát SUS.
- Ghi nhận các chức năng đã nghiệm thu, những lỗi đã khắc phục và những nội dung chưa hoàn thành.
- Lưu ảnh minh chứng và biên bản kiểm thử, bảo đảm không để lộ thông tin đăng nhập hoặc dữ liệu cá nhân.
- Cập nhật báo cáo cá nhân và khai báo sử dụng AI Tuần 10.
- Ghi nhận công việc bằng tài khoản GitHub cá nhân và phối hợp với An để tích hợp mã nguồn vào nhánh `develop`.

Chi tiết kế hoạch và phạm vi triển khai được trình bày tại:

- [KE-HOACH-CHI-TIET-TUAN-10.md](../team/KE-HOACH-CHI-TIET-TUAN-10.md).
- [GIAO-VIEC-VA-PROMPT-TUAN-10.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-10.txt).

---

## 15. Tổng hợp minh chứng GitHub

| Nội dung | Minh chứng |
| :--- | :--- |
| Công việc cá nhân Tuần 08 đã tích hợp | [Commit 965439e](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) |
| Mốc mã nguồn bắt đầu Tuần 09 | [Commit f3ecf12](https://github.com/GinNgo/hotel-saas-v2/commit/f3ecf12) |
| Công việc cá nhân giai đoạn 1 | [Commit 0791dbb](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb) |
| Tích hợp giai đoạn 1 | [Commit 352ec1f](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f) |
| Cấu trúc cơ sở dữ liệu Bước 0 | [Commit 10de337](https://github.com/GinNgo/hotel-saas-v2/commit/10de337) |
| Phối hợp hoàn thiện giai đoạn 2 | [Commit 1ab6aae](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae) |
| Tích hợp giai đoạn 2 | [Commit 7feaa16](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) |
| Mốc chốt mã nguồn Tuần 09 | [Commit 283ec09](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09) |
| Mốc thống kê commit | [Commit 94e6fc9](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9) |
| Kết quả CI Tuần 09 | [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) |
| Kết quả CD Tuần 09 | [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) |
| Báo cáo tiến độ chung | [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md) |
| Khai báo sử dụng AI | [KHAI-BAO-AI-TUAN-09-DE-TAI-578.md](KHAI-BAO-AI-TUAN-09-DE-TAI-578.md) |

---

## 16. Tổng kết

Trong Tuần 09, em đã triển khai các thành phần xử lý nghiệp vụ, giao diện và bài kiểm thử cho chức năng quản lý ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh. Đồng thời, thực hiện rà soát nội dung đa ngôn ngữ, kiểm tra giao diện trên điện thoại và mở rộng bộ kiểm thử Playwright E2E.

Phần công việc giai đoạn 1 được ghi nhận tại commit `0791dbb` bằng tài khoản GitHub cá nhân, gồm 17 file thay đổi và 76 bài kiểm thử đơn vị mới. Kết quả kiểm thử ghi nhận Backend đạt 1.065/1.065, Frontend đạt 922/922 và Playwright tổng hợp đạt 13/14 kịch bản thành công.

Sau khi Bước 0 hoàn thành, nhóm tiếp tục phối hợp tích hợp các chức năng với Backend, cơ sở dữ liệu và giao diện chính thức. Phần công việc này được ghi nhận tại commit `1ab6aae` có thông tin đồng tác giả của Tân, sau đó được tích hợp vào `develop` tại commit `7feaa16`.

Ngoài công việc triển khai mã nguồn, em thực hiện 23 commit cập nhật báo cáo, tài liệu giải trình và khai báo sử dụng AI của Tuần 07–08.

Các chức năng nghiệp vụ mới đã được tích hợp vào mã nguồn chung. Tuy nhiên, việc chạy đầy đủ 17 kịch bản Playwright, kiểm chứng chức năng gửi email qua SMTP thực tế, kiểm thử trên Staging và nghiệm thu các nghiệp vụ vận hành vẫn cần tiếp tục thực hiện.

Trong Tuần 10, em tập trung hoàn thiện kiểm thử tự động, thực hiện UAT, đo thời gian thao tác nghiệp vụ, khảo sát người dùng và bổ sung các minh chứng phục vụ báo cáo tổng kết đề tài.
