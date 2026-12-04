**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 08

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 25/11/2026 – 30/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo:** `develop` [680ce83](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), `main` [a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md).

Trong Tuần 08, nhóm sử dụng AI để hỗ trợ phân tích mã nguồn, triển khai chức năng, xử lý lỗi và xây dựng các bài kiểm thử. Từng thành viên thực hiện rà soát kết quả và ghi nhận phần công việc của mình bằng tài khoản GitHub cá nhân.

Các prompt dưới đây được tổng hợp theo từng nhiệm vụ thực tế, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI.

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách kiến trúc, bảo mật, tích hợp AI, thanh toán, hóa đơn và CI/CD.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Hoàn thiện bảo mật đăng nhập và quy trình CI**

- Rà soát cơ chế xác thực và bổ sung chức năng giới hạn số lần đăng nhập sai theo yêu cầu nghiệp vụ `BR-SEC03`.
- Bổ sung `FailedLoginCount` và `LockoutEndUtc` để khóa tài khoản trong 15 phút sau 5 lần đăng nhập sai liên tiếp.
- Kiểm tra quyền truy cập nhật ký kiểm toán, trang hồ sơ khách hàng và các chức năng trên thanh điều hướng.
- Bổ sung cấu hình thông tin pháp lý cho hợp đồng và các bài kiểm thử liên quan.
- Rà soát cấu hình Gitleaks và bổ sung bước kiểm tra lỗ hổng thư viện trong quy trình CI.

**Prompt 2 – Tích hợp Gemini hỗ trợ tìm kiếm và gợi ý phòng**

- Xây dựng `GeminiOptions`, `IGeminiAiClient` và `GeminiAiClient` để tích hợp Gemini 2.5 Flash vào hệ thống.
- Kết hợp yêu cầu của khách hàng với dữ liệu phòng, giá và tình trạng đặt phòng thực tế trong PostgreSQL.
- Bổ sung cơ chế xử lý thông tin cá nhân, giới hạn độ dài nội dung yêu cầu và phương án dự phòng khi dịch vụ AI không khả dụng.
- Tích hợp kết quả gợi ý phòng vào giao diện hỗ trợ khách hàng và chức năng tìm kiếm trên trang `/booking`.
- Loại bỏ các thành phần AI giả lập trước đó và cập nhật tài liệu kỹ thuật.

**Prompt 3 – Hoàn thiện phân hệ hóa đơn và thanh toán**

- Xây dựng `InvoicesController`, chức năng quản lý hóa đơn và tổng hợp công nợ theo tháng.
- Tối ưu truy vấn doanh thu bằng SQL `GroupBy` và bổ sung API tổng hợp dữ liệu báo cáo hỗ trợ AI.
- Bổ sung cấu hình thanh toán 2.000 đồng trên môi trường Dev/Staging để kiểm tra giao dịch VietQR.
- Xây dựng chức năng gửi hóa đơn PDF qua email và giao diện xem trước khi in hóa đơn khổ A4.
- Rà soát các bài kiểm thử Backend và Frontend liên quan.

**Prompt 4 – Tích hợp mã nguồn và khắc phục cấu hình bảo mật trên VPS**

- Rà soát và tích hợp phần công việc Tuần 08 của Tân vào nhánh `develop`.
- Xử lý các lỗi phát sinh sau khi tích hợp và thực hiện lại những bài kiểm thử liên quan.
- Điều chỉnh script `deploy/vps-rolling-update.sh` để đồng bộ cấu hình Caddy trên VPS.
- Chặn truy cập các đường dẫn nội bộ `/metrics` và `/swagger`, đồng thời bảo đảm các endpoint kiểm tra tình trạng hệ thống vẫn hoạt động.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn giới hạn số lần đăng nhập sai và khóa tài khoản tạm thời theo yêu cầu nghiệp vụ `BR-SEC03`.
- Cấu hình kiểm tra phân quyền, thông tin pháp lý của hợp đồng và kiểm tra lỗ hổng thư viện trong quy trình CI.
- Các thành phần `GeminiOptions`, `IGeminiAiClient` và `GeminiAiClient` phục vụ tích hợp Gemini 2.5 Flash vào hệ thống, kết hợp dữ liệu phòng, giá và tình trạng đặt phòng thực tế để hỗ trợ tìm kiếm và gợi ý phòng.
- Mã nguồn quản lý hóa đơn, tổng hợp công nợ theo tháng, truy vấn doanh thu bằng SQL và API tổng hợp dữ liệu báo cáo.
- Chức năng gửi hóa đơn PDF qua email, giao diện xem trước khi in hóa đơn khổ A4 và cấu hình thanh toán VietQR với số tiền 2.000 đồng trên môi trường Dev/Staging.
- Các phương án điều chỉnh script triển khai trên VPS, cấu hình Caddy và những bài kiểm thử liên quan đến quá trình tích hợp mã nguồn.
  
### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Điều chỉnh cách sử dụng `untracked(...)` trong `InvoiceLedgerComponent` để khắc phục lỗi phân trang, đồng thời cập nhật dữ liệu phục vụ kiểm thử.
- Rà soát lại kiểu dữ liệu, tên enum và các trường hợp xử lý ngoại lệ trong phân hệ hóa đơn.
- Điều chỉnh cách khởi tạo `InvoicePrintModalService` tại năm màn hình sử dụng chức năng in hóa đơn, bổ sung phương án xử lý khi service chưa được cung cấp.
- Sửa cấu hình Caddy bằng khối `handle` để chặn các đường dẫn nội bộ tại PR #44.
- Chạy lại tuần tự hai bài kiểm thử PostgreSQL từng gặp lỗi khi chạy đồng thời trên máy phát triển. Cả hai đều ghi nhận kết quả thành công.

Kết quả kiểm thử tự động được đối chiếu theo từng mốc mã nguồn:

| Mốc kiểm thử | Backend | Frontend | Minh chứng |
| :--- | :---: | :---: | :--- |
| PR #42 tại `d0738a5` | 973/973 PASS | 831/831 PASS (67 file) | [CI Run 46247876474](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46247876474) |
| Mốc chốt Tuần 08 tại `680ce83` | 994/994 PASS | 849/849 PASS (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |

Kết quả triển khai tại `main @ a1b1d8d` ngày 30/11/2026 ghi nhận `/metrics` và `/swagger` trả về HTTP 403, trong khi `/health` và `/health/ready` vẫn trả về HTTP 200.

Mã nguồn tích hợp Gemini đã được triển khai. Việc cấu hình API Key thực tế và kiểm chứng đầy đủ chức năng AI trên Staging được tiếp tục thực hiện trong Tuần 09.

**Minh chứng:**

- [Commit 74b3ac9](https://github.com/GinNgo/hotel-saas-v2/commit/74b3ac9).
- [Commit bcffca1](https://github.com/GinNgo/hotel-saas-v2/commit/bcffca1).
- [Commit 97a0bbd](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd).
- [Commit 901942a](https://github.com/GinNgo/hotel-saas-v2/commit/901942a).
- [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41).
- [PR #42](https://github.com/GinNgo/hotel-saas-v2/pull/42).
- [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

---

## 2. Nguyễn Khôi Nguyên (24TX810011)

**Vai trò:** Phụ trách danh mục, hóa đơn, báo cáo và kiểm thử hiệu năng bằng k6.

### Ô 1. Công cụ AI

Kiro.

### Ô 2. Phiên bản/model

Claude Opus 5.5.

### Ô 3. Prompt đã dùng

**Prompt 1 – Xây dựng kịch bản kiểm thử tải tìm kiếm phòng**

- Đối chiếu kế hoạch Tuần 08 với các API công khai trong `PublicController`, `LocationsController` và cấu hình hệ thống.
- Xây dựng file `public-search.k6.js` để mô phỏng hoạt động tìm kiếm cơ sở lưu trú tại 34 tỉnh/thành.
- Bổ sung các tham số kiểm thử gồm địa điểm, ngày nhận phòng, ngày trả phòng, số lượng khách và khoảng giá.
- Xây dựng ba mức kiểm thử smoke, load và stress.
- Theo dõi thời gian phản hồi, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ để tránh ảnh hưởng đến kết quả đánh giá.

**Prompt 2 – Tích hợp kịch bản vào quy trình kiểm thử**

- Tích hợp `public-search.k6.js` vào `run-load-tests.sh` và `run-load-tests.ps1`.
- Bổ sung cơ chế xuất kết quả riêng cho từng kịch bản.
- Kiểm tra cú pháp các file đã thay đổi trước khi commit.
- Tổng hợp kết quả thực hiện và những công việc còn lại trong báo cáo cá nhân Tuần 08.

### Ô 4. Nội dung AI tạo ra

- Kịch bản `public-search.k6.js` mô phỏng hoạt động tìm kiếm cơ sở lưu trú tại 34 tỉnh/thành, sử dụng các tham số về địa điểm, ngày nhận phòng, ngày trả phòng, số lượng khách và khoảng giá.
- Cấu hình ba mức kiểm thử tải gồm smoke, load và stress.
- Các chỉ số theo dõi thời gian phản hồi, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phương án phân biệt phản hồi HTTP 200 và HTTP 429 trong quá trình kiểm thử tải.
- Mã nguồn tích hợp kịch bản tìm kiếm phòng vào `run-load-tests.sh` và `run-load-tests.ps1`, hỗ trợ xuất kết quả riêng cho từng kịch bản.
- Nội dung hỗ trợ tổng hợp kết quả thực hiện, những hạn chế và công việc cần tiếp tục trong báo cáo cá nhân Tuần 08.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

Sau khi rà soát kịch bản do AI hỗ trợ xây dựng, em thực hiện các điều chỉnh và kiểm tra sau:

- Xử lý riêng phản hồi HTTP 429, không tính chung với lỗi máy chủ.
- Bổ sung chỉ số `public_search_rate_limited` để theo dõi số lượng yêu cầu bị giới hạn tần suất.
- Chỉ ghi nhận thời gian phản hồi tìm kiếm đối với các yêu cầu HTTP 200.
- Tích hợp kịch bản kiểm thử vào `run-load-tests.sh` và `run-load-tests.ps1`.
- Kiểm tra cú pháp `public-search.k6.js` bằng `node --check` và kiểm tra file PowerShell. Kết quả không phát hiện lỗi cú pháp.

An hỗ trợ kiểm tra bổ sung file `run-load-tests.sh` bằng lệnh `bash -n` và đối chiếu cấu trúc dữ liệu trả về từ API công khai.

Trong Tuần 08, em chưa thực hiện kiểm thử tải trên Local hoặc Staging do môi trường làm việc chưa có đầy đủ công cụ cần thiết. Vì vậy, chưa có số liệu thực tế về thời gian phản hồi và khả năng chịu tải của hệ thống.

Hạng mục `GAP-05` về phân hệ hóa đơn và báo cáo do An trực tiếp triển khai tại commit `97a0bbd`, không tính vào phần mã nguồn do Nguyên thực hiện.

Trong Tuần 09, các nội dung cần tiếp tục thực hiện gồm:

- Điều chỉnh cách đọc header `x-total-count`.
- Chạy kiểm thử smoke trên Local trước khi thực hiện load và stress trên Staging.
- Kiểm tra chức năng xuất hóa đơn PDF, gửi email và đối soát thanh toán VietQR.

**Minh chứng:**

- [Commit 1380283 – Xây dựng kịch bản kiểm thử tải tìm kiếm phòng](https://github.com/GinNgo/hotel-saas-v2/commit/1380283).
- [Commit 680ce83 – Báo cáo cá nhân Tuần 08](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83).
- [Commit 97a0bbd – Phần hóa đơn và báo cáo do An thực hiện](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd).
- [BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md](BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md).

---

## 3. Trần Trọng Tân (24TX810025)

**Vai trò:** Phụ trách các nghiệp vụ vận hành PMS, quản lý khách hàng, thông báo SignalR, kiểm thử Playwright E2E và phân quyền RBAC.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

**Prompt 1 – Hoàn thiện kiểm thử Playwright E2E**

- Rà soát các kịch bản Playwright đã chuẩn bị trong Tuần 07 và điều chỉnh theo mã nguồn hiện tại.
- Xây dựng các bài kiểm thử cho những luồng nghiệp vụ chính gồm tìm kiếm phòng, đặt phòng, thanh toán, nhận phòng, trả phòng, hoàn tiền và quản lý khách hàng.
- Cập nhật kịch bản thanh toán theo quy trình VietQR và SePay, kiểm tra các trường hợp xác thực webhook hợp lệ và không hợp lệ.
- Kiểm tra token không hợp lệ, truy cập trái quyền, xác nhận hoàn tiền trùng lặp và truy cập dữ liệu chéo chi nhánh.
- Kiểm thử thông báo SignalR giữa hai phiên trình duyệt và chức năng quản lý khách hàng.
- Sử dụng dữ liệu kiểm thử riêng trên môi trường Local, không giả lập phản hồi HTTP.

**Prompt 2 – Hoàn thiện thông báo SignalR cho phân hệ buồng phòng**

- Rà soát cơ chế cập nhật trạng thái công việc trong `housekeeping.page.ts`.
- Kết nối `NotificationService` để nhận các thông báo `ReceiveHousekeepingAlert` và `ReceiveReservationStatusUpdated`.
- Kiểm tra phạm vi doanh nghiệp và chi nhánh, hạn chế xử lý thông báo trùng lặp.
- Đồng bộ lại dữ liệu khi kết nối SignalR được khôi phục.
- Chỉ cập nhật định kỳ mỗi 10 giây khi kết nối SignalR bị gián đoạn.
- Kiểm tra quyền truy cập của nhân viên buồng phòng và các luồng nhận việc, dọn phòng, hoàn tất công việc.

**Prompt 3 – Xây dựng ma trận kiểm thử phân quyền RBAC**

- Rà soát 19 nhóm chức năng và quyền truy cập tương ứng của 6 vai trò trong hệ thống.
- Xây dựng `RbacPermissionMatrixE2ETests.cs` để kiểm tra quyền truy cập API bằng HTTP, JWT và PostgreSQL.
- Kiểm tra các trường hợp được phép truy cập, không có quyền truy cập và không có thông tin xác thực.
- Đối chiếu quyền được khai báo tại `StaffController.cs` với ma trận phân quyền.
- Bảo đảm những yêu cầu bị từ chối không làm thay đổi dữ liệu.
- Phân tích các lỗi phát sinh khi kiểm thử phân hệ hóa đơn và đề xuất phương án sửa phù hợp với EF Core và PostgreSQL.

**Prompt 4 – Hoàn thiện phân hệ quản lý khách hàng**

- Rà soát nguyên nhân danh sách khách hàng bỏ sót những khách không có số điện thoại.
- Xây dựng cơ chế định danh dựa trên số điện thoại, email, tài khoản người dùng hoặc thông tin đặt phòng.
- Hạn chế gộp nhầm những khách hàng trùng tên.
- Bổ sung chức năng cập nhật trạng thái VIP, danh sách đen và ghi chú khách hàng.
- Sử dụng `ReservationSnapshot` JSON để lưu thông tin bổ sung mà không thay đổi cấu trúc cơ sở dữ liệu trong Tuần 08.
- Kiểm tra việc hiển thị và lưu thông tin khách hàng sau khi tải lại trang.

**Prompt 5 – Khắc phục lỗi phát sinh khi tích hợp và bổ sung minh chứng**

- Phân tích nguyên nhân tài khoản `HOUSEKEEPER` bị chuyển hướng sang trang `/forbidden`.
- Rà soát sự chưa thống nhất giữa quyền `ROLES` và `STAFF` tại các API quản lý vai trò.
- Kiểm tra lỗi HTTP 500 khi truy vấn hóa đơn trên PostgreSQL 17.
- Bổ sung các bài kiểm thử hồi quy cho những nội dung đã sửa.
- Kiểm thử lại trên môi trường Local và ghi nhận kết quả trước và sau khi sửa.
- Bổ sung ảnh minh chứng giao diện và tổng hợp kết quả vào báo cáo cá nhân Tuần 08.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn Playwright E2E kiểm thử các luồng nghiệp vụ chính của hệ thống, gồm tìm kiếm phòng, đặt phòng, thanh toán VietQR, nhận phòng, trả phòng, hoàn tiền, phân quyền và quản lý khách hàng. Các kịch bản sử dụng API thực tế, không giả lập phản hồi HTTP.
- Mã nguồn tích hợp `NotificationService` vào `housekeeping.page.ts` để tiếp nhận các sự kiện `ReceiveHousekeepingAlert` và `ReceiveReservationStatusUpdated`. Bổ sung cơ chế kiểm tra phạm vi doanh nghiệp, chi nhánh, hạn chế xử lý thông báo trùng lặp và đồng bộ dữ liệu khi kết nối SignalR được khôi phục.
- Ma trận kiểm thử phân quyền trong `RbacPermissionMatrixE2ETests.cs`, gồm 19 nhóm chức năng tương ứng với 6 vai trò. Các bài kiểm thử sử dụng HTTP, JWT và PostgreSQL để kiểm tra quyền truy cập API và khả năng bảo vệ dữ liệu giữa các chi nhánh.
- Mã nguồn định danh khách hàng `GuestIdentity` dựa trên số điện thoại, email, tài khoản người dùng hoặc thông tin đặt phòng. Bổ sung chức năng xử lý khách hàng không có số điện thoại, cập nhật trạng thái VIP, danh sách đen và ghi chú thông qua `ReservationSnapshot` JSON mà không thay đổi cấu trúc cơ sở dữ liệu trong Tuần 08.
- Các phương án phân tích và khắc phục lỗi tài khoản `HOUSEKEEPER` bị chuyển hướng sang trang `/forbidden`, sự chưa thống nhất giữa quyền `ROLES` và `STAFF`, cùng lỗi truy vấn hóa đơn trên EF Core và PostgreSQL.
- Mã nguồn các bài kiểm thử hồi quy, hỗ trợ thực hiện kiểm thử tự động, tạo 24 ảnh minh chứng giao diện và tổng hợp nội dung báo cáo cá nhân Tuần 08.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

Sau khi xác định nguyên nhân, em rà soát các phương án do AI đề xuất, điều chỉnh mã nguồn và kiểm thử lại theo từng nhóm lỗi.

**Khắc phục lỗi quyền truy cập của nhân viên buồng phòng**

- Đối chiếu quyền của tài khoản `HOUSEKEEPER` với các API được gọi khi tải giao diện.
- Bổ sung cơ chế kiểm tra quyền trong `notification.service.ts` và `dashboard.page.ts` trước khi gửi yêu cầu đến Backend.
- Kiểm tra ngữ cảnh chi nhánh để tránh sử dụng dữ liệu không còn phù hợp khi người dùng chuyển đổi chi nhánh.
- Giữ nguyên phạm vi quyền của nhân viên buồng phòng, không cấp thêm quyền để xử lý lỗi.
- Bổ sung 10 bài kiểm thử hồi quy.

Sau khi sửa, các luồng đăng nhập, nhận việc và hoàn tất công việc của nhân viên buồng phòng được kiểm tra lại thành công trên môi trường Local.

**Khắc phục sự chưa thống nhất giữa quyền ROLES và STAFF**

- Điều chỉnh các endpoint quản lý vai trò trong `StaffController.cs` sang nhóm quyền `ROLES`.
- Giữ quyền đọc phù hợp thuộc `ROLES` hoặc `STAFF` đối với endpoint lấy danh sách vai trò phục vụ phân công nhân sự.
- Bổ sung kiểm thử cho những trường hợp được phép và không được phép tạo hoặc truy cập thông tin vai trò.
- Kiểm tra để bảo đảm các yêu cầu bị từ chối không làm thay đổi dữ liệu trong cơ sở dữ liệu.

**Khắc phục lỗi truy vấn hóa đơn**

- Chuyển `InvoiceLedgerRow` và `InvoiceCollectionRow` sang cách khởi tạo đối tượng thông qua các thuộc tính.
- Cập nhật các truy vấn trong `InvoiceLedgerScope.cs`, `GetInvoicesQueryHandler.cs` và `GetMonthlyArSummaryQueryHandler.cs`.
- Thực hiện phân trang, sắp xếp và tổng hợp trực tiếp bằng SQL PostgreSQL, không cần tải toàn bộ dữ liệu về bộ nhớ.
- Chạy lại các bài kiểm thử liên quan đến danh sách hóa đơn, chi tiết hóa đơn và tổng hợp công nợ.

**Hoàn thiện quản lý khách hàng**

- Đối chiếu cách định danh do AI đề xuất với dữ liệu đặt phòng hiện tại.
- Ưu tiên định danh bằng số điện thoại, email, tài khoản người dùng hoặc mã định danh đặt phòng thay vì chỉ dựa vào tên khách hàng.
- Kiểm tra việc hiển thị khách không có số điện thoại và cập nhật trạng thái VIP, danh sách đen, ghi chú.
- Giữ nguyên cấu trúc cơ sở dữ liệu trong Tuần 08. Phần quản lý hồ sơ khách hàng độc lập được tiếp tục thực hiện trong Tuần 09.

**Kết quả kiểm thử trên nhánh cá nhân**

Kết quả kiểm thử sau khi sửa được ghi nhận trong báo cáo cá nhân Tuần 08 như sau:

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend Build | Thành công, không có lỗi hoặc cảnh báo |
| Backend Tests | 992/992 PASS |
| Frontend Build | Thành công |
| Frontend Vitest | 846/846 PASS trên 70 file |
| Ma trận RBAC | 114/114 tổ hợp, tương ứng 19 nhóm chức năng và 6 vai trò |
| RbacPermissionMatrixE2ETests | 15/15 PASS |
| CrossBranchSecurityE2ETests | 7/7 PASS |
| Playwright Local | 12/12 PASS, thời gian 54,5 giây |
| Playwright Staging công khai | 3/3 PASS, thời gian 6,5 giây |
| Minh chứng giao diện | 24 ảnh |

Các kết quả Backend, Frontend, RBAC và Playwright Local được ghi nhận trên nhánh cá nhân trước khi nhóm tích hợp mã nguồn.

Trên Staging, em mới thực hiện kiểm thử các kịch bản công khai của phiên bản hệ thống đã được triển khai tại thời điểm kiểm tra. Các kịch bản yêu cầu xác thực hoặc thay đổi dữ liệu chưa được thực hiện do thiếu tài khoản và dữ liệu kiểm thử phù hợp.

Mã nguồn được commit bằng tài khoản GitHub cá nhân `trantrongtan096` tại commit `965439e` ngày 29/11/2026 trên nhánh `feature/tan-week8-playwright-housekeeping-crm`.

Ngày 30/11/2026, nhóm trưởng tích hợp phần công việc này vào nhánh `develop` tại commit `62dbd29`, đồng thời giữ nguyên lịch sử commit gốc.

AI hỗ trợ triển khai mã nguồn, phân tích lỗi và xây dựng các bài kiểm thử. Em chịu trách nhiệm xác định phạm vi công việc, rà soát những thay đổi, kiểm tra kết quả và quyết định nội dung đưa vào nhánh cá nhân.

**Minh chứng:**

- [Commit dea8bb8 – Triển khai bổ sung ngày 26/11/2026](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8).
- [Commit 965439e – Hoàn thiện công việc Tuần 08](https://github.com/GinNgo/hotel-saas-v2/commit/965439e).
- [Commit 62dbd29 – Tích hợp mã nguồn vào develop](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29).
- [BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md).
- [Thư mục ảnh minh chứng Tuần 08](evidence/week8/).
- [Kết quả Playwright trước khi sửa](evidence/week8/TEST-01-playwright-summary.png).
- [Kết quả Playwright sau khi sửa](evidence/week8/TEST-02-playwright-final-summary.png).

---

## 4. Tổng hợp minh chứng GitHub Tuần 08

| PR hoặc Commit | Tác giả hoặc thành viên thực hiện | Nội dung chính | Minh chứng |
| :--- | :--- | :--- | :--- |
| PR #31–#40 | Ngô Võ Tuấn An | Khắc phục lỗi triển khai VPS, đồng bộ cấu hình, hoàn thiện hệ thống giám sát và nhật ký hoạt động. | [PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31) – [PR #40](https://github.com/GinNgo/hotel-saas-v2/pull/40) |
| PR #41 | Ngô Võ Tuấn An | Bảo mật đăng nhập, phân quyền, kiểm tra lỗ hổng thư viện và tích hợp Gemini. | [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41) |
| PR #42 | Ngô Võ Tuấn An | Phân hệ hóa đơn, tổng hợp công nợ, truy vấn báo cáo, VietQR và gửi hóa đơn PDF qua email. | [PR #42](https://github.com/GinNgo/hotel-saas-v2/pull/42) |
| `dea8bb8` | Trần Trọng Tân (`trantrongtan096`) | Triển khai bổ sung Playwright E2E, SignalR buồng phòng, RBAC và Guest CRM trên nhánh cá nhân. | [dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) |
| `965439e` | Trần Trọng Tân (`trantrongtan096`) | Hoàn thiện công việc Tuần 08, khắc phục lỗi tích hợp, bổ sung kiểm thử và ảnh minh chứng. | [965439e](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) |
| `62dbd29` | Ngô Võ Tuấn An | Tích hợp công việc Tuần 08 của Tân vào nhánh `develop`, giữ nguyên lịch sử commit gốc. | [62dbd29](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29) |
| PR #43–#44 | Ngô Võ Tuấn An | Điều chỉnh cấu hình Caddy, chặn các đường dẫn nội bộ và triển khai lên VPS. | [PR #43](https://github.com/GinNgo/hotel-saas-v2/pull/43), [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) |
| `1380283` | Nguyễn Khôi Nguyên (`khoinguyen1310`) | Xây dựng kịch bản kiểm thử tải tìm kiếm phòng và cập nhật các file thực hiện kiểm thử k6. | [1380283](https://github.com/GinNgo/hotel-saas-v2/commit/1380283) |
| `680ce83` | Nguyễn Khôi Nguyên (`khoinguyen1310`) | Cập nhật báo cáo cá nhân Tuần 08. | [680ce83](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83) |

---

## 5. Tổng hợp kết quả kiểm thử và triển khai

| Giai đoạn | Commit SHA | Backend | Frontend | Minh chứng |
| :--- | :--- | :---: | :---: | :--- |
| Mốc chốt Tuần 07 | `0ef301d` | 875/875 | 757/757 (60 file) | [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) |
| PR #42 | `d0738a5` | 973/973 | 831/831 (67 file) | [CI Run 46247876474](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46247876474) |
| Kiểm thử cá nhân của Tân | `965439e` | 992/992 | 846/846 (70 file) | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) |
| Mốc chốt Tuần 08 | `680ce83` | 994/994 | 849/849 (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |

Kết quả triển khai trên VPS được ghi nhận tại `main @ a1b1d8d` thông qua [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

Nhóm phân biệt kết quả kiểm thử trên nhánh cá nhân, kết quả CI và mốc triển khai trên VPS để tránh nhầm lẫn giữa các phiên bản mã nguồn.

---

## 6. Nhận xét về việc sử dụng AI

Trong Tuần 08, AI hỗ trợ nhóm phân tích mã nguồn, triển khai chức năng, phát hiện lỗi và xây dựng các bài kiểm thử. Một số đề xuất cần được điều chỉnh để phù hợp với yêu cầu nghiệp vụ, kiến trúc và môi trường thực tế của hệ thống.

Trước khi tích hợp mã nguồn, các thành viên đối chiếu kết quả do AI hỗ trợ với yêu cầu nghiệp vụ và kết quả kiểm thử. Những chức năng chưa được kiểm chứng đầy đủ trên Staging được ghi nhận để tiếp tục thực hiện trong Tuần 09.

Mỗi thành viên chịu trách nhiệm về mã nguồn, kết quả kiểm thử và nội dung khai báo sử dụng AI thuộc phần công việc được phân công.
