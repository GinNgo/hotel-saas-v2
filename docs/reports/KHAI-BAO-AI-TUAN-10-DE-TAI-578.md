**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 10

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 10/12/2026 – 16/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc tích hợp kiểm thử:** `develop` tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae).  
**Mốc triển khai:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9).  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md).

Trong Tuần 10, nhóm sử dụng AI để hỗ trợ tìm nguyên nhân các lỗi còn lại từ Tuần 09, điều chỉnh mã nguồn và chuẩn bị các bài kiểm thử. Nhóm bổ sung kết quả chạy lại Playwright và k6 ngày 17/12/2026 vào phần công việc của từng thành viên.

Các prompt dưới đây được nhóm tóm tắt theo từng nhiệm vụ đã thực hiện. Tên công cụ và phiên bản được ghi theo khai báo của từng thành viên.

[Bản điền biểu mẫu theo từng thành viên](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt).

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách triển khai hệ thống trên VPS, xác thực người dùng, đặt phòng, thanh toán, hóa đơn và tích hợp mã nguồn của các thành viên.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon và Gemini 4 Carbon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Khắc phục lỗi giữ phòng sau khi xác thực OTP**

- Kiểm tra trường hợp khách nhập đúng OTP nhưng hệ thống báo chưa khởi tạo Firebase Admin khi gửi yêu cầu giữ phòng.
- Đối chiếu đường dẫn đến tệp cấu hình Firebase trong Docker Compose với đường dẫn ứng dụng sử dụng trên VPS.
- Bổ sung cách xác minh chữ ký bằng khóa công khai của Google và các bài kiểm thử cho trường hợp thiếu cấu hình, token hết hạn hoặc không hợp lệ.

**Prompt 2 – Hoàn thiện chức năng xuất hóa đơn tại quầy**

- Kiểm tra nguyên nhân hóa đơn PDF của khách đặt tại quầy thiếu mã QR và mã số thuế.
- Bổ sung đường dẫn tra cứu theo mã đặt phòng và lấy mã số thuế từ cấu hình mẫu in khi cần.
- Rà soát cảnh báo NU1903 và kiểm tra quyền xác nhận thanh toán gói dịch vụ của SuperAdmin.

**Prompt 3 – Khắc phục lỗi hiển thị trên giao diện quản lý**

- Dựa trên kết quả kiểm tra của Nguyên, điều chỉnh độ tương phản của nhãn trạng thái và phần chữ phụ trên trang bảng giá.
- Kiểm tra lỗi hai nút thao tác bị tràn trên thẻ phòng mà Tân ghi nhận khi chạy Playwright.
- Điều chỉnh thanh tiêu đề trên màn hình điện thoại và bổ sung tiêu đề riêng cho từng trang quản trị.

**Prompt 4 – Điều chỉnh chức năng đăng nhập và giữ phòng**

- Kiểm tra lỗi trùng dữ liệu khi khách đăng nhập lại bằng tài khoản Google.
- Cho phép đăng nhập bằng email, tên đăng nhập hoặc số điện thoại và đặt lại mật khẩu qua email hoặc SMS OTP.
- Giữ lại thông tin phòng đã chọn khi khách đăng nhập và điền thông tin của khách đã xác thực vào trang giữ phòng.
- Kiểm tra trường hợp trình duyệt vẫn hiển thị biểu tượng cũ sau khi cập nhật giao diện.

**Prompt 5 – Kiểm tra thanh toán, cấp mã mở cửa và triển khai hệ thống**

- Bổ sung lựa chọn đặt cọc 30% hoặc thanh toán toàn bộ tiền phòng qua VietQR.
- Kiểm tra nguyên nhân khách xem được mã mở cửa ngay sau khi đặt cọc. Chỉ cấp mã khi lễ tân thực hiện thủ tục nhận phòng cho khách.
- Rà soát các thư viện Frontend, kiểm tra lỗi tải ảnh Docker khi chạy CI và tổng hợp độ bao phủ kiểm thử Backend từ kết quả Cobertura.

### Ô 4. Nội dung AI tạo ra

- Phần xử lý xác thực trong `FirebaseAuthService.cs` và các bài kiểm thử liên quan đến Firebase.
- Phần tạo mã QR trên hóa đơn, lấy mã số thuế từ mẫu in và xử lý xác nhận thanh toán gói dịch vụ.
- Mã giao diện đăng nhập, giữ phòng, thẻ phòng và phần điều chỉnh màu chữ trên các trang quản lý.
- Phần xử lý lựa chọn số tiền thanh toán, tiếp nhận thông báo từ SePay và cấp, thu hồi mã mở cửa trong `SmartLockLifecycleService`.
- Cấu hình phục vụ quá trình build, bảng tổng hợp độ bao phủ kiểm thử và bản dự thảo cập nhật tài liệu thiết kế.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Kiểm tra lỗi xác thực trên Staging**

Khi đối chiếu cấu hình trên máy với cấu hình trên VPS, em phát hiện ứng dụng trên Staging chưa đọc được tệp cấu hình Firebase. Sau khi bổ sung tệp trên máy chủ và chỉnh lại Docker Compose, ứng dụng đã đọc được tệp theo đúng đường dẫn trong container.

Phần xử lý lỗi cũng được điều chỉnh để trả về HTTP 503 khi dịch vụ chưa được cấu hình và HTTP 401 khi thông tin xác thực không hợp lệ. Trong hai lần kiểm tra lại ngày 15/12 và 16/12, hệ thống đều giữ phòng trong 15 phút cho các đơn `RES-R6NF7V` và `RES-Q366VG`.

**Điều chỉnh phần đăng nhập và giao diện**

Sau khi đổi tên ô nhập email, Playwright không còn tìm được ô đăng nhập theo bộ chọn cũ. Em chỉnh lại tên ô nhập để các kịch bản trước đó vẫn chạy được.

Một lỗi khác xảy ra khi khách đăng nhập rồi quay lại trang đặt phòng. Đường dẫn bị mất tham số của phòng đã chọn, còn dữ liệu lưu từ lần trước lại ghi đè lên thông tin của khách. Để xử lý hai trường hợp này, em sửa cách chuyển trang và kiểm tra dữ liệu trước khi điền vào biểu mẫu.

- Tách riêng cấu hình lưu đệm biểu tượng trang web trên Nginx để trình duyệt cập nhật được biểu tượng mới.
- Điều chỉnh thẻ phòng và thanh tiêu đề theo các lỗi Tân và Nguyên đã ghi nhận.

**Kiểm tra thanh toán và hóa đơn**

Ngày 16/12, em chuyển khoản 2.000 đồng qua VietQR cho đơn `RES-FZETVH`. Sau khi SePay gửi thông báo, đơn chuyển sang trạng thái `Confirmed`.

Lúc kiểm tra lại đơn, trang tra cứu đã hiển thị mã mở cửa dù khách chưa nhận phòng. Em bỏ phần hiển thị mã trên trang này và chuyển bước cấp mã sang lúc lễ tân làm thủ tục nhận phòng tại quầy. Chức năng này chỉ áp dụng cho phòng có đăng ký thiết bị khóa.

Hóa đơn PDF của đơn `RES-X3YB5P` sau khi sửa đã có mã QR, mã số thuế và thuế GTGT 8%. Sau khi gửi hóa đơn qua email, em đối chiếu số tiền cuối ca `SH-20261216-01`. Số tiền kiểm đếm và số tiền trên hệ thống đều là 3.098.000 đồng.

**Kiểm tra phân quyền và tích hợp mã nguồn**

Khi dùng tài khoản SuperAdmin để duyệt gói dịch vụ qua đường dẫn dành cho doanh nghiệp, hệ thống trả về HTTP 403. Với đường dẫn dành cho quản trị nền tảng, giao dịch nâng cấp gói Pro được xác nhận thành công.

- Rà soát các thư viện NuGet và npm, cập nhật Vite lên phiên bản 8.3.8 và điều chỉnh nguồn tải ảnh Docker.
- Đối chiếu kết quả CI sau khi tích hợp mã nguồn với báo cáo kiểm thử và cập nhật tài liệu liên quan.

**Minh chứng**

- [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0), [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b), [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501), [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b), [`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19), [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71).
- [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) tại [`c5e498f`](https://github.com/GinNgo/hotel-saas-v2/commit/c5e498f) của PR #71.
- [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780) triển khai [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) lên Staging.

---

## 2. Nguyễn Khôi Nguyên (24TX810011)

**Vai trò:** Phụ trách kiểm thử tải chức năng tìm kiếm phòng, thông báo SignalR, kiểm tra hóa đơn và khả năng tiếp cận giao diện.

### Ô 1. Công cụ AI

ChatGPT và OpenAI Codex.

### Ô 2. Phiên bản/model

GPT-6.2 Astra.

### Ô 3. Prompt đã dùng

**Prompt 1 – Cải thiện thời gian phản hồi của API danh mục tỉnh**

- Rà soát phần xử lý trong `LocationsController` và kết quả kiểm thử k6 ở Tuần 09.
- Kiểm tra những bước hệ thống phải thực hiện lại mỗi lần lấy danh mục 34 tỉnh, thành phố.
- Lưu kết quả đã chuyển sang JSON vào bộ nhớ đệm và bổ sung bài kiểm thử để đối chiếu dữ liệu trả về trước và sau khi thay đổi.

**Prompt 2 – Kiểm thử tải chức năng tìm kiếm phòng và SignalR**

- So sánh thời gian phản hồi trước và sau khi bổ sung bộ nhớ đệm với cùng kịch bản kiểm thử.
- Phân biệt các yêu cầu bị giới hạn tần suất với các yêu cầu gặp lỗi máy chủ.
- Kiểm tra chức năng tìm kiếm có hỗ trợ AI và kết nối SignalR ở các mức tải khác nhau.
- Kiểm tra trường hợp lễ tân của một chi nhánh yêu cầu nhận thông báo của chi nhánh khác trong cùng doanh nghiệp.

**Prompt 3 – Rà soát hóa đơn và giao diện**

- Kiểm tra nội dung hóa đơn trong tệp PDF đính kèm email của khách đặt phòng tại quầy.
- Sử dụng `axe-core` để kiểm tra độ tương phản, tên các thành phần trên giao diện và thứ tự di chuyển khi sử dụng phím Tab.
- Chuẩn bị phiếu khảo sát SUS bằng tiếng Việt để sử dụng khi tổ chức cho khách hàng và người quản lý trải nghiệm hệ thống.

### Ô 4. Nội dung AI tạo ra

- Phần lưu kết quả trả về của API danh mục tỉnh và các bài kiểm thử liên quan.
- Bảng đối chiếu thời gian phản hồi của chức năng tìm phòng và kết quả kết nối SignalR theo từng mức tải.
- Kịch bản kiểm tra giao diện bằng `axe-core` và danh sách các vị trí cần kiểm tra lại.
- Bản dự thảo phiếu khảo sát SUS gồm 10 câu hỏi và hướng dẫn tính điểm.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Đối chiếu kết quả kiểm thử tải**

Ở Tuần 09, p99 của API danh mục tỉnh là 488,31 ms khi chạy với 100 người dùng ảo. Ngày 12/12, em dùng lại cùng kịch bản để so sánh hai lần đo. Trước khi bổ sung bộ nhớ đệm, p99 là 510,54 ms. Sau khi bổ sung, p99 giảm còn 213,66 ms.

Với 50 người dùng ảo, p95 của chức năng tìm phòng là 106,47 ms. Trong lần kiểm tra thêm chức năng tìm kiếm có hỗ trợ AI, cả 5 yêu cầu đều trả về HTTP 200.

Ngày 17/12, khi kiểm tra lại cùng An trên phiên bản `776a480`, p99 của API danh mục tỉnh tăng lên 446,82 ms, vượt ngưỡng 400 ms. Do điều kiện chạy khác nhau, em ghi riêng kết quả của từng ngày để tiếp tục đối chiếu.

**Kiểm tra thông báo giữa hai chi nhánh**

Khi tổng hợp kết quả SignalR, em tách số phiên kết nối khỏi số lượt yêu cầu tham gia nhóm thông báo của chi nhánh khác. Trong hai lần chạy với 50 và 100 người dùng ảo, hệ thống từ chối đủ 25.533/25.533 yêu cầu sai chi nhánh.

Tuy nhiên, thời gian thiết lập kết nối và tham gia nhóm thông báo đều vượt ngưỡng quy định. Cả hai lần chạy k6 đều trả về mã thoát `99`.

**Kiểm tra hóa đơn và giao diện**

Khi mở tệp PDF đính kèm email của đơn đặt tại quầy, em phát hiện hóa đơn thiếu mã QR và mã số thuế nên đã chụp lại và chuyển cho An kiểm tra.

Qua kiểm tra sáu màn hình bằng `axe-core` và thử di chuyển bằng phím Tab, em ghi nhận các nội dung cần điều chỉnh sau.

- Độ tương phản của chữ trên nhãn trạng thái chỉ đạt 3,76:1, phần chữ phụ trên trang bảng giá đạt 4,42:1.
- Năm trang quản trị sử dụng chung tiêu đề với trang đặt phòng.

Phiếu khảo sát SUS đã được chuẩn bị để lấy ý kiến của khách hàng và người quản lý trong Tuần 11.

**Minh chứng**

- [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c), [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c762c483b9f56d06aec20f176f837d8884e0), [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52), [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71).
- [CD Run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111).
- [Kết quả chạy k6 ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) và [kết quả kiểm tra lại ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

---

## 3. Trần Trọng Tân (24TX810025)

**Vai trò:** Phụ trách kiểm thử Playwright E2E, kiểm tra các nghiệp vụ vận hành, chuẩn bị nội dung nghiệm thu và khảo sát người dùng.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Khắc phục lỗi nhận phòng tại quầy và kiểm tra gửi hóa đơn**

- Xem lại trường hợp Flow 06 bị lỗi khi chạy sau giờ nhận phòng cố định 14 giờ ở Tuần 09.
- Điều chỉnh ngày và giờ nhận phòng theo thời điểm chạy kiểm thử với múi giờ Việt Nam.
- Cập nhật kịch bản W9-04 để kiểm tra việc gửi hóa đơn trên Local và trên Staging có cấu hình Gmail SMTP.

**Prompt 2 – Kiểm tra lại các kịch bản Playwright trên Staging**

- Đối chiếu kết quả của 12 kịch bản Tuần 08 và 5 kịch bản Tuần 09 trên hai môi trường.
- Rà soát từng trường hợp chưa thực hiện được trên Staging, xác định tài khoản, dữ liệu và cấu hình còn thiếu.
- Điều chỉnh cách chọn thẻ thông tin của khách đã đăng nhập và cách lọc phòng đã dọn.
- Chạy lại các kịch bản sau khi nhóm cập nhật giao diện và bổ sung dữ liệu kiểm thử.

**Prompt 3 – Chuẩn bị nội dung kiểm thử nghiệp vụ và khảo sát người dùng**

- Xây dựng các trường hợp kiểm thử theo công việc của lễ tân, thu ngân và nhân viên buồng phòng.
- Bổ sung bước thực hiện và kết quả mong đợi cho từng trường hợp. Kiểm tra thêm giao diện buồng phòng trên điện thoại.
- Chuẩn bị bảng ghi thời gian tìm và giữ phòng, nhận phòng, trả phòng kèm xuất hóa đơn và phiếu khảo sát SUS bằng tiếng Việt.

### Ô 4. Nội dung AI tạo ra

- Phần tính ngày, giờ nhận phòng và cấu hình gửi email trong các tệp `support.ts`, `core-flows.spec.ts` và `week9-operations.spec.ts`.
- Phần điều chỉnh cách chọn thông tin khách và phòng đã dọn trong các kịch bản Playwright, trong đó có `housekeeping-crm.spec.ts`.
- Bảng tổng hợp các vấn đề gặp trong lần chạy đầu trên Staging, từ `BUG-W10-01` đến `BUG-W10-05`.
- Bản dự thảo 29 trường hợp kiểm thử nghiệp vụ, bảng ghi thời gian thao tác và phiếu khảo sát SUS.

### Ô 5. Phần bạn đã sửa / hoàn thiện

**Khắc phục lỗi còn lại từ Tuần 09**

Ở Tuần 09, Flow 06 gặp lỗi khi chạy sau giờ nhận phòng. Qua kiểm tra, em thấy kịch bản luôn chọn 14 giờ làm giờ nhận phòng, kể cả khi thời điểm chạy thử đã qua 14 giờ.

- Điều chỉnh hàm `buildWalkInSchedule()` để tính ngày và giờ nhận phòng theo thời điểm chạy kiểm thử với múi giờ `Asia/Ho_Chi_Minh`.
- Bổ sung địa chỉ nhận hóa đơn cho kịch bản W9-04 và kiểm tra việc gửi email theo cấu hình SMTP của từng môi trường.

Ngày 11/12, cả 17 kịch bản đều chạy thành công trên Local.

**Kiểm tra các trường hợp chưa đạt trên Staging**

Cùng ngày, chỉ 10/17 kịch bản chạy thành công đầy đủ trên Staging. Khi kiểm tra 7 kịch bản còn lại, em ghi nhận các vấn đề sau.

- W8-04 chỉ thực hiện được một phần các bước kiểm tra thanh toán.
- W9-03 gặp lỗi do hai nút thao tác trên thẻ phòng bị tràn ra ngoài.
- W8-03 thiếu tài khoản khách đã xác thực số điện thoại.
- W8-07 và W8-10 chưa thực hiện được do giới hạn số nhân sự và chi nhánh của gói Starter.
- W8-08 thiếu đơn đặt phòng dùng để kiểm tra hoàn tiền D23.
- W9-04 chưa có cấu hình gửi email trên Staging.

Sau khi trao đổi với An và có đủ tài khoản, dữ liệu kiểm thử, em chỉnh lại cách chọn thông tin khách đã đăng nhập ở W8-03 và bộ lọc phòng đã dọn ở W8-06.

Ngày 17/12, cả 17 kịch bản đều thành công trong 111,98 giây khi chạy trực tiếp trên Staging. Lần chạy riêng trên GitHub Actions chỉ gồm 3 kịch bản có nhãn `@public` và cả 3 đều thành công.

**Chuẩn bị nội dung nghiệm thu và minh chứng**

Em đã kiểm tra đủ 29 trường hợp trên Staging, gồm 9 trường hợp của lễ tân, 11 trường hợp của thu ngân và 9 trường hợp của nhân viên buồng phòng. Riêng giao diện buồng phòng còn được kiểm tra ở kích thước màn hình 375 × 812 px.

Do nhóm chưa tổ chức cho người dùng thực hiện, phần ghi thời gian thao tác và kết quả khảo sát SUS vẫn để trống, chờ bổ sung trong Tuần 11.

Trước khi đưa 26 ảnh minh chứng lên GitHub, em rà soát và che thông tin cá nhân, đồng thời cập nhật báo cáo, kế hoạch và tài liệu mục tiêu của đề tài.

**Minh chứng**

- [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb), [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) và [`ac73798`](https://github.com/GinNgo/hotel-saas-v2/commit/ac737989b79e5d3386734377fd3dd95abe5e4f03).
- [Các vấn đề gặp ở lần chạy đầu](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/WEEK10-OPERATIONS-ISSUES.md).
- [Biên bản chạy trực tiếp 17/17 kịch bản trên Staging](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md).
- [GitHub Actions Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) với 3/3 kịch bản `@public`.
- [Biên bản UAT và bảng đo KPI](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md), [phiếu khảo sát SUS](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/uat/SUS-OPERATIONS-WEEK10.md).

---

## 4. Tổng hợp minh chứng GitHub Tuần 10

| Thành viên | Nội dung thực hiện | Commit và Pull Request |
| :--- | :--- | :--- |
| Ngô Võ Tuấn An | Giao diện đặt phòng, xác thực OTP và Firebase Admin | [`3d4c8ed`](https://github.com/GinNgo/hotel-saas-v2/commit/3d4c8ed36a16d08c333a7f5d21c3f079a5611448), [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0), [PR #51](https://github.com/GinNgo/hotel-saas-v2/pull/51), [PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) |
| Ngô Võ Tuấn An | Hóa đơn, phân quyền và giao diện quản lý | [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b), [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501), [PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54) |
| Ngô Võ Tuấn An | Đăng nhập, giữ phòng và cập nhật biểu tượng trang web | [`c9bc203`](https://github.com/GinNgo/hotel-saas-v2/commit/c9bc20346b1d538d863bc7b04b6fb8aee7e62579), [`312d484`](https://github.com/GinNgo/hotel-saas-v2/commit/312d484a7556cb6bbea724c36f0cc89501f8ec37), [`7663f97`](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09), [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b), [`6ef4fa0`](https://github.com/GinNgo/hotel-saas-v2/commit/6ef4fa0d2e51cc8ccf9bf115d3c86561a77e95a9), [`a1e24cf`](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb), [PR #55](https://github.com/GinNgo/hotel-saas-v2/pull/55), [PR #63](https://github.com/GinNgo/hotel-saas-v2/pull/63) |
| Ngô Võ Tuấn An | Tài liệu thiết kế, thanh toán và mã mở cửa | [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488a41ede64167862754030e2e1c63a382d0), [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07d9cc096593c96527501756db7887f9b49), [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b5354946229083ae691424a8726379c7c76a24d), [`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19), [PR #64](https://github.com/GinNgo/hotel-saas-v2/pull/64), [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68), [PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69) |
| Ngô Võ Tuấn An | Cập nhật thư viện và cấu hình CI | [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b), [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5e979e3a0fb41bc53fcae33b8f19c46167), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) |
| Nguyễn Khôi Nguyên | Bộ nhớ đệm API danh mục tỉnh, kiểm thử tải và kiểm tra hóa đơn | [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c), [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c762c483b9f56d06aec20f176f837d8884e0), [PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52) |
| Trần Trọng Tân | Kiểm thử Playwright, chuẩn bị UAT, KPI, SUS và cập nhật tài liệu | [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb), [`ac73798`](https://github.com/GinNgo/hotel-saas-v2/commit/ac737989b79e5d3386734377fd3dd95abe5e4f03), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) |
| An và Tân | Kiểm tra lại Playwright và 29 trường hợp nghiệp vụ | [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) |
| An và Nguyên | Kiểm thử tải SignalR và kiểm tra lại chức năng tìm phòng | [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71) |
| Cả nhóm | Cập nhật báo cáo, khai báo AI và kế hoạch Tuần 11 | [`2681060`](https://github.com/GinNgo/hotel-saas-v2/commit/2681060), [`9342c76`](https://github.com/GinNgo/hotel-saas-v2/commit/9342c767f5751a51839bc6ca921ace9c3c63e64c), [PR #72](https://github.com/GinNgo/hotel-saas-v2/pull/72), [PR #73](https://github.com/GinNgo/hotel-saas-v2/pull/73) |

Từ sau [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9) đến [`433d1ba`](https://github.com/GinNgo/hotel-saas-v2/commit/433d1ba), nhóm có 47 commit không tính các commit hợp nhất, gồm 21 commit của An, 2 commit của Nguyên và 24 commit của Tân. Các commit có ghi nhận đồng tác giả chỉ được tính một lần theo tài khoản tác giả chính.

---

## 5. Tổng hợp kết quả kiểm thử và triển khai

| Nội dung | Kết quả |
| :--- | :--- |
| Backend | 1.135/1.135 bài kiểm thử thành công. |
| Frontend | 1.195/1.195 bài kiểm thử thành công trên 91 tệp. |
| [Độ bao phủ kiểm thử Backend](https://github.com/GinNgo/hotel-saas-v2/blob/main/docs/reports/COVERAGE-M18-BACKEND-WEEK10.md) | 81,18% số dòng mã và 60,19% số nhánh. |
| Playwright trên Local và Staging | 17/17 kịch bản trên mỗi môi trường. Lần chạy trực tiếp trên Staging mất 111,98 giây. |
| Playwright trên GitHub Actions | 3/3 kịch bản có nhãn `@public`. |
| Nghiệp vụ vận hành | Nhóm đã kiểm tra 29/29 trường hợp về mặt chức năng. Chưa có kết quả nghiệm thu và khảo sát của người dùng. |
| API danh mục tỉnh | Ở mức 100 người dùng ảo, p99 ngày 12/12 sau khi tối ưu là 213,66 ms và ngày 17/12 là 446,82 ms. Ngưỡng yêu cầu dưới 400 ms. |
| SignalR | Đã chặn 25.533/25.533 yêu cầu sai chi nhánh ở hai mức tải 50 và 100 người dùng ảo. Độ trễ kết nối và tham gia nhóm còn vượt ngưỡng. |

Nhóm đối chiếu kết quả tại [`d273de2`](https://github.com/GinNgo/hotel-saas-v2/commit/d273de2) với [CI Run 49804816124](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49804816124) và tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) với [CI Run 49806602599](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602599). Phiên bản [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) được triển khai qua [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780).

Đối với [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70) và [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71), nhóm kiểm tra kết quả CI trên hai nhánh trước khi hợp nhất vào `develop`, lần lượt tại [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5e979e3a0fb41bc53fcae33b8f19c46167) ([CI Run 49897402076](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49897402076)) và [`c5e498f`](https://github.com/GinNgo/hotel-saas-v2/commit/c5e498f) ([CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523)).

---

## 6. Nhận xét về việc sử dụng AI

Trong Tuần 10, nhóm sử dụng AI để rà soát các đoạn mã liên quan đến lỗi và chuẩn bị thêm các trường hợp kiểm thử. Khi áp dụng vào hệ thống, nhóm vẫn phải điều chỉnh một số nội dung. Chẳng hạn, việc đổi tên ô đăng nhập làm cho kịch bản Playwright cũ không tìm được ô nhập liệu. Nhóm chỉ phát hiện trường hợp này khi chạy lại bài kiểm thử.

Một số kịch bản đã chạy thành công trên Local nhưng chưa thực hiện được trên Staging do thiếu tài khoản, dữ liệu đặt phòng và cấu hình gửi email. Vì vậy, nhóm ghi nhận kết quả theo từng môi trường và từng lần chạy.

Model `gemini-3.5-flash-lite` được sử dụng trong chức năng tìm kiếm phòng của hệ thống. Các công cụ hỗ trợ lập trình và kiểm thử được từng thành viên khai báo ở các mục trên.

Mỗi thành viên chịu trách nhiệm về phần mã nguồn, kết quả kiểm thử và nội dung khai báo AI của mình.
