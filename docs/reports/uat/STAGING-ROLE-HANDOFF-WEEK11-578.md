# Bàn giao giữa lễ tân, thu ngân và buồng phòng

**Staging ngày 25/12/2026 · 29/29 ca đã chạy, 28 đạt và 1 chưa đạt (96,55%).** Khách sạn An Nhiên 578, chi nhánh MAIN. Ba phiên Chromium độc lập dùng tài khoản lễ tân, quản lý làm thu ngân và nhân viên buồng phòng. Phiên buồng phòng mô phỏng cảm ứng 375 × 812. Mỗi mã được tính một lần trong lượt phòng 102 từ 11h25m47 đến 11h26m06 giờ Việt Nam. Bài kiểm thử Playwright tổng thể trả về lỗi vì REC-07.

| Người thao tác mô phỏng | Đã chạy | Đạt | Chưa đạt | Bị chặn |
| --- | ---: | ---: | ---: | ---: |
| Lễ tân | 9 | 8 | 1 | 0 |
| Thu ngân | 11 | 11 | 0 | 0 |
| Buồng phòng | 9 | 9 | 0 | 0 |
| **Cộng** | **29** | **28** | **1** | **0** |

[Bảng chi tiết 29 ca](../evidence/week11/staging-20261225/29-ca-van-hanh.csv) · [Nhật ký 29 bước](../evidence/week11/staging-20261225/steps.csv) · [HTTP đã bỏ tham số và định danh](../evidence/week11/staging-20261225/requests.csv) · [Kịch bản gốc](UAT-OPERATIONS-KPI-WEEK10.md) · [Mười vai mô phỏng](HUMAN-UAT-KPI-SUS-WEEK11.md#9-mo-phong-tren-staging) · [Mục 37](../2026-12-25/37-Thuc-nghiem.md)

## Cảnh báo thiếu ở bước nhận phòng

Trên RES-EBFKCA, lễ tân đánh dấu một hồ sơ thử duy nhất, kiểm tra huy hiệu và cảnh báo đỏ ở CRM rồi đọc lại trạng thái. Khi tìm đơn và mở nhận phòng, chỉ thấy nhắc thu cọc 253.500 ₫. Hàng đặt phòng cũng không có cảnh báo khách. Nhóm gỡ cờ và đọc lại thành công trước khi nhận khách. Ca này được chấm theo cả hai màn hình quy định trong [phụ lục 37A](../2026-12-25/37A-Phieu-thu.md).

| CRM, trước khi mở đơn | Nhận phòng, cùng khách |
| --- | --- |
| ![Có cờ và banner trong hồ sơ thử](../evidence/week11/staging-20261225/rec-07-crm.png) | ![Chỉ có nhắc thu cọc, thiếu cảnh báo khách](../evidence/week11/staging-20261225/rec-07-checkin.png) |

**Cách kiểm tra lại.** Với lễ tân có quyền đọc hồ sơ, cần thấy cảnh báo đúng khách ngay trong bước nhận phòng, kể cả khi chưa đủ cọc. Đổi sang đơn khác, mở lại sau khi gỡ cờ và chuyển chi nhánh để xác nhận không giữ cảnh báo cũ. Tạm thời tra CRM theo đúng thông tin liên hệ trước khi nhận phòng.

## Sổ kết quả theo mã

Thời điểm kết thúc dùng giờ Việt Nam. Thời lượng do máy đo có cả chờ mạng và chụp ảnh. Bước nhận thông báo chạy đồng thời với trả phòng. Thử đệm bao gồm nhiều bước bàn giao, nên không cộng thời lượng các dòng. Các mốc dưới đây chỉ đo kịch bản kỹ thuật. Chi nhánh MAIN thay cho mã minh họa CN-Q1. Thao tác qua API được dùng để dựng dữ liệu, ghi sổ chuyển khoản, đối chiếu trạng thái và thử các tình huống bị từ chối.

| Mã | Thao tác | Kết quả | Kết thúc | Giây máy | Đối chiếu |
| --- | --- | --- | --- | ---: | --- |
| REC-01 | Đăng nhập đúng vai | Đạt | 11:25:48,536 | 0,880 | Lễ tân vào đúng chi nhánh MAIN của cơ sở thử. |
| REC-02 | Kiểm tra giá và phòng | Đạt | 11:25:52,088 | 0,814 | Chọn đúng hạng và phòng 102, đối chiếu báo giá với đơn tạo ở bước sau. |
| REC-03 | Tạo đơn tại quầy | Đạt | 11:25:52,487 | 0,399 | Máy chủ trả 201. Mã RES-EBFKCA xuất hiện trong danh sách với trạng thái đã xác nhận. |
| REC-04 | Đối chiếu hồ sơ | Đạt | 11:25:58,019 | 0,616 | Tìm theo địa chỉ thử, đối chiếu tên và mã đơn. Bản xem trước giấy tờ giả chỉ lộ bốn ký tự cuối. Không lưu giấy tờ. |
| REC-05 | Nhận phòng | Đạt | 11:25:57,403 | 0,505 | Nút xác nhận bị khóa trước khi đối chiếu giấy tờ. Sau xác nhận, đơn chuyển sang đang lưu trú. |
| REC-06 | Kiểm tra khóa mô phỏng | Đạt | 11:25:58,822 | 0,802 | Cấp, đổi và thu hồi PIN trên MockVirtual. Giao diện che mặc định và nhật ký không lộ mã đầy đủ. |
| REC-07 | Cảnh báo danh sách đen | **Chưa đạt** | 11:25:56,897 | 4,409 | Hồ sơ hiện huy hiệu và cảnh báo. Cùng khách, cùng đơn nhưng hàng đặt phòng và hộp nhận phòng đều thiếu cảnh báo. Đã gỡ cờ thử và đọc lại. |
| REC-08 | Trả phòng | Đạt | 11:26:03,452 | 0,758 | Đơn đã tất toán, trả phòng thành công, việc dọn phòng 102 xuất hiện ở phiên buồng phòng. |
| REC-09 | Giới hạn quyền lễ tân | Đạt | 11:26:06,369 | 0,240 | Thử vào trang quản trị và truy vấn phòng ở chi nhánh ngoài phạm vi. API từ chối với HTTP 403. |
| CS-01 | Vào màn hình thu ngân | Đạt | 11:25:49,701 | 1,164 | Tài khoản quản lý vào Thu ngân và Giao dịch. Ca hiện tại, lịch sử và danh sách thanh toán trả 200. |
| CS-02 | Mở ca | Đạt | 11:25:59,033 | 0,210 | Ca SH-20261225-02 được mở với 1.500.000 ₫ đầu ca. |
| CS-03 | Thu tiền mặt | Đạt | 11:25:59,653 | 0,620 | Thu đủ 845.000 ₫ cho RES-EBFKCA. Tiền mặt dự kiến tăng lên 2.345.000 ₫. |
| CS-04 | Ghi sổ chuyển khoản | Đạt | 11:26:00,406 | 0,742 | Ghi 50.000 ₫ qua API cho đơn thử riêng RES-P5H5XN. Quỹ tiền mặt vẫn là 2.345.000 ₫. |
| CS-05 | Duyệt và ghi hoàn | Đạt | 11:26:01,807 | 1,401 | Hủy đơn phụ, duyệt và xác nhận chi hoàn 50.000 ₫. Trạng thái Completed. Chỉ ghi sổ thử. |
| CS-06 | Ngăn thao tác trùng | Đạt | 11:26:01,908 | 0,101 | Sau khi hoàn, nút duyệt và chi không còn. Mở thêm ca bị từ chối với HTTP 409. Không gửi lệnh chi lần hai. |
| CS-07 | Đối chiếu quỹ | Đạt | 11:26:02,033 | 0,125 | 1.500.000 ₫ đầu ca cộng 845.000 ₫ tiền mặt bằng 2.345.000 ₫. Khoản hoàn qua chuyển khoản tách riêng. |
| CS-08 | Nhập số kiểm đếm | Đạt | 11:26:02,092 | 0,059 | Nhập −1.000 ₫ hiện lỗi và khóa đóng ca. Nhập lại 2.345.000 ₫ thì có thể tiếp tục. |
| CS-09 | Thử ba mức chênh lệch | Đạt | 11:26:02,159 | 0,066 | Hiển thị đúng −10.000 ₫, +10.000 ₫ và 0 ₫ so với quỹ dự kiến. |
| CS-10 | Đóng ca | Đạt | 11:26:02,543 | 0,384 | Tải lại trang thấy đúng mã ca, số kiểm đếm 2.345.000 ₫, chênh lệch 0 ₫ và trạng thái Closed. |
| CS-11 | Xem trước hóa đơn A4 | Đạt | 11:26:06,128 | 0,543 | Hóa đơn INV-20261225-RES-EBFKCA hiển thị đủ 845.000 ₫ đã trả. Kiểm tra nút in, tải và ô gửi. Chưa in hay gửi. |
| HK-01 | Đăng nhập buồng phòng | Đạt | 11:25:51,273 | 1,274 | Tài khoản Housekeeper vào hàng đợi riêng trên màn hình cảm ứng mô phỏng 375 × 812. |
| HK-02 | Nhận việc mới qua SignalR | Đạt | 11:26:03,504 | 0,956 | Tắt làm mới theo chu kỳ. Việc dọn phòng 102 tự hiện ở phiên độc lập sau trả phòng. |
| HK-03 | Nhận việc cho mình | Đạt | 11:26:04,343 | 0,164 | Nhận thành công việc dọn đúng phòng, gắn với tài khoản buồng phòng đang đăng nhập. |
| HK-04 | Bắt đầu dọn | Đạt | 11:26:04,508 | 0,164 | Lệnh bắt đầu thành công. Phòng bẩn chuyển sang đang dọn. |
| HK-05 | Hoàn tất dọn | Đạt | 11:26:04,694 | 0,186 | Việc hoàn tất, ghi chú hiện trên bảng, phòng 102 chuyển sang sạch. |
| HK-06 | Bàn giao lại lễ tân | Đạt | 11:26:05,584 | 0,375 | Sơ đồ phòng của lễ tân hiển thị Sẵn sàng và cho phép thao tác khách tại quầy. |
| HK-07 | Kiểm tra đệm 30 phút | Đạt | 11:26:05,209 | 2,664 | Nhận khi phòng bẩn bị từ chối với 409. Lịch cách giờ kết thúc 29 phút bị chặn, đủ 30 phút thì có phòng. Đơn phụ đã hủy miễn phí. |
| HK-08 | Kiểm tra bộ lọc trên điện thoại | Đạt | 11:26:04,802 | 0,108 | Mở và đóng bộ lọc ở 375 × 812, kiểm tra chiều rộng và vùng chạm. Thử riêng ở 320 px có lỗi chữ lớn. |
| HK-09 | Giới hạn quyền buồng phòng | Đạt | 11:26:05,009 | 0,206 | Hàng đợi cá nhân trả 200. Hai truy vấn chủ động tới thanh toán và hóa đơn đều trả 403, không thấy 403 ngoài dự kiến. |

## Đối chiếu sau thử nghiệm

| Phòng | Đơn chính | Ca ngày 25/12 | Hóa đơn | Đơn ghi chuyển khoản rồi hoàn | Đơn kiểm tra đệm |
| --- | --- | --- | --- | --- | --- |
| 101 | RES-U89LTH | SH-20261225-01 | INV-20261225-RES-U89LTH | RES-NNYF62 | RES-J6Z552 |
| 102 | RES-EBFKCA | SH-20261225-02 | INV-20261225-RES-EBFKCA | RES-P5H5XN | RES-NPM4XC |

- Hai đơn chính đều đã trả phòng và có hóa đơn phát hành. Mỗi ca mở với 1.500.000 ₫, thu 845.000 ₫ tiền mặt và đóng với 2.345.000 ₫, chênh lệch 0 ₫. Mỗi ca ghi sổ một khoản chuyển 50.000 ₫ và một khoản hoàn chuyển khoản 50.000 ₫. Không chuyển tiền ngân hàng trong các bước thử thu ngân.
- Bốn đơn phụ đã hủy. Hai yêu cầu hoàn đã hoàn tất. Hai nhiệm vụ buồng phòng hoàn tất sau 1,398 và 1,497 giây tính từ lúc tạo việc trong hệ thống. Cả ba phòng 101, 102 và 103 có trạng thái Clean. Hai khóa MockVirtual vẫn ghép với 101 và 102, không còn PIN hoạt động.
- Phòng 101 dùng cặp lễ tân và thu ngân thứ nhất. Công cụ ban đầu hết thời gian chờ ở CS-05. Nhóm đối chiếu đúng khoản đang chờ, tiếp tục từ đó và hoàn tất ca. Lượt này kiểm tra cảnh báo ở CRM sau nhận khách. Phòng 102 dùng cặp thứ hai, cùng tài khoản buồng phòng, kiểm tra cảnh báo cả trước khi nhận khách và tại hộp thoại nhận phòng. Không gộp hai lượt thành một kết quả đạt tuyệt đối.
- HK-07 kiểm tra riêng hai điều kiện. Nhận phòng khi còn bẩn trả 409 ERR_ROOM_NOT_CLEAN. Trên lịch có mốc kết thúc 12h ngày 26/12, tra 12h29 bị chặn, 12h30 được phép. Không chờ 30 phút thực. Ba phản hồi 403 và hai phản hồi 409 trong nhật ký là các tình huống chủ động kiểm tra.
- Trang /booking phục vụ main-DHYURTMA.js khi đối chiếu sau lượt chạy. SHA-256 của tệp là `f2a87c37fdd844f2b1d4c7a7f5a8c4834a91f56c14ab0f014acca4ebaa0e3e81`. Mã này nhận diện tệp khởi động Frontend, chưa xác nhận phiên bản máy chủ.

## Điều kiện chạy lại đủ 29 ca

Dùng [kịch bản bàn giao](../../../frontend/e2e/role-handoff.spec.ts) cùng bộ tài khoản thử độc lập thuộc một chi nhánh. Cần đặt đúng BASE_URL, E2E_PROPERTY_ID, E2E_FORBIDDEN_PROPERTY_ID, E2E_ROOM_TYPE và E2E_ROOM_NUMBER. Cấp email, mật khẩu qua môi trường cho RECEPTIONIST, MANAGER và HOUSEKEEPER. Bật E2E_ROLE_HANDOFF, E2E_ALLOW_MUTATIONS và E2E_EXTENDED_ROLES. Tắt E2E_OWNER_OPERATIONS, E2E_START_LOCAL_SERVER và E2E_UI_REHEARSAL. Chỉ dùng phòng sạch, chưa có lịch xung đột, khóa MockVirtual và tài khoản chưa mở ca. Nếu phòng chưa có khóa mô phỏng, E2E_SIMULATED_LOCK_ROOM_ID phải khớp đúng phòng được phép ghép. Chạy `npm run e2e -- role-handoff.spec.ts --retries=0` từ frontend. Khi có gián đoạn, đối chiếu sổ cũ trước khi thực hiện lại. Ảnh tùy chọn E2E_ROLE_SCREENSHOTS cần được rà soát riêng tư trước khi chia sẻ.

---

## Lượt trước lúc 10h43 tại Khách sạn 578

**21/29 kịch bản có bước kiểm tra đạt trên Staging (72,4%).** Ba tài khoản thao tác trên ba phiên Chrome độc lập lúc 10h43–10h44 giờ Việt Nam. Lễ tân nhận khách, quản lý thu tiền và chủ cơ sở dọn phòng trực tiếp. Đây là kết quả kiểm thử tự động có điều chỉnh theo mô hình chi nhánh MAIN. Không quy đổi sang số người tham gia nghiệm thu, thời gian thao tác thực tế hoặc phiếu SUS.

### Phạm vi và bằng chứng

| Vai thao tác | Mã theo [danh sách tuần 10](UAT-OPERATIONS-KPI-WEEK10.md) | Đạt | Đã quan sát |
| --- | --- | ---: | --- |
| Lễ tân | REC-01, 02, 03, 04, 05, 08, 09 | 7/9 | Đúng chi nhánh, kiểm giá và phòng trống, tạo đơn 201, xem hồ sơ, nhận và trả phòng, chặn truy cập ngoài phạm vi 403 |
| Quản lý làm thu ngân | CS-01, 02, 03, 06, 07, 08, 09, 10, 11 | 9/11 | Mở ca, thu tiền mặt, từ chối mở ca thứ hai 409, kiểm đếm, tính chênh lệch, đóng ca, xem trước hóa đơn |
| Chủ cơ sở làm buồng phòng | HK-02, 04, 05, 06, 08 | 5/9 | SignalR báo việc khi tắt tự làm mới, dọn trực tiếp, bàn giao, lễ tân thấy phòng sẵn sàng, kiểm tra nút và chiều rộng trên 375 × 812 |

**Giới hạn từng bước.** CS-06 chỉ kiểm tra mở ca trùng, chưa thực hiện chi hoàn trùng. CS-11 kiểm tra bản xem trước cùng các nút in, tải và gửi, chưa in hay gửi email. HK-04 và HK-05 chạy trên luồng chủ cơ sở không cần nhận việc. HK-08 chỉ áp dụng cho màn hình buồng phòng. Mã đơn được đối chiếu trên bảng kê, nhưng bước tra cứu trong lượt bàn giao dùng ID nội bộ.

8 mã chưa tính gồm REC-06 (PIN mô phỏng), REC-07 (danh sách đen), CS-04 (chuyển khoản trong ca), CS-05 (chi hoàn), HK-01, HK-03, HK-09 (tài khoản buồng phòng riêng, nhận việc và phân quyền), HK-07 (quy tắc đệm 30 phút). Không gộp lần chạy mô phỏng cục bộ vào kết quả trên.

### Đối chiếu dữ liệu sau thử nghiệm

| Phòng | Mã đặt | Mã ca | Hóa đơn đã phát hành | Kết thúc |
| --- | --- | --- | --- | --- |
| 101 | RES-8NGY2S | SH-20261225-01 | INV-20261225-RES-8NGY2S | Đã trả, đã dọn, sẵn sàng |
| 102 | RES-XK32LF | SH-20261225-02 | INV-20261225-RES-XK32LF | Đã trả, đã dọn, sẵn sàng |

Mỗi ca có 1.500.000 ₫ đầu ca, thu 650.000 ₫ tiền mặt và đóng với 2.150.000 ₫, chênh lệch 0 ₫. API trả về hai giao dịch Cash hoàn tất. Đây là số liệu của hai giao dịch thử trên Staging. Phòng 101 dừng lần đầu ở bước chờ nút nhận việc vì chủ cơ sở được phép dọn thẳng. Nhóm hoàn tất việc dọn và kiểm tra lại, rồi chạy liền mạch trên phòng 102. Chỉ tính một lần mỗi mã trong lượt phòng 102.

### Đối chiếu chuyển khoản

Vào **Thu ngân & Nhật ký Giao dịch → Thu ngân & Ca trực**, tìm đúng đơn trên Folio, kiểm tra số tiền còn thiếu và chọn **VietQR / CK (SePay)**. Khi ngân hàng đã báo có, kiểm tra nhật ký và tải lại số dư trước khi xác nhận thủ công. Nếu hệ thống đã ghi thu, dừng tại đó. Khi cần ghi thủ công, đối chiếu ngân hàng, nhập mã giao dịch và chỉ tích xác nhận khi đã thấy tiền vào.

Khoản chuyển được phân bổ cho ca hiển thị ở **Chuyển khoản / QR**. Tiền mặt dự kiến trong két bằng tiền đầu ca cộng tiền mặt thu và trừ khoản hoàn bằng tiền mặt. Khi nhiều ca cùng mở và giao dịch tự động không gắn người thu, cần xem thêm nhật ký của chi nhánh. Với ca giả định chỉ thu 650.000 ₫ qua ngân hàng, tiền mặt dự kiến vẫn là 1.500.000 ₫.

### Chạy lại và đọc kết quả

- [Kịch bản bàn giao](../../../frontend/e2e/role-handoff.spec.ts) dùng ba phiên độc lập. Mặc định bỏ qua nếu chưa bật E2E_ROLE_HANDOFF. Trên Staging chỉ dùng phòng thử trống và tài khoản được phép. Cấu hình E2E_OWNER_OPERATIONS=true cho chế độ chủ cơ sở. E2E_ALLOW_MUTATIONS=true cho phép tạo dữ liệu thật trên môi trường đã chọn. Mỗi lượt tạo đơn, thu tiền và đóng ca. Không chạy lại trên một đơn đã thanh toán.
- Mô phỏng tại máy từ thư mục frontend bằng `npm run build` rồi `node tools/role-handoff-fixture.cjs`. Dữ liệu tổng hợp và API tại 127.0.0.1 dành cho nhánh nhân viên buồng phòng. Kết quả từng bước ở role-evidence.jsonl trong thư mục tạm được in ra khi chạy.
- [Ghi chú giao diện và thu ngân](RESPONSIVE-WEEK11-578.md) · [Độ phủ kiểm thử](COVERAGE-WEEK11-ROLE-TESTS.md) · [Biên bản người dùng thật](HUMAN-UAT-KPI-SUS-WEEK11.md)
