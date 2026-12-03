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

Trong Tuần 08, các thành viên tiếp tục sử dụng AI để hỗ trợ phân tích mã nguồn, triển khai chức năng, khắc phục lỗi và xây dựng các trường hợp kiểm thử. Mỗi thành viên chịu trách nhiệm rà soát kết quả do AI đề xuất và ghi nhận phần công việc được phân công bằng tài khoản GitHub cá nhân.

Nội dung prompt dưới đây được tổng hợp theo từng nhiệm vụ thực tế, không phải bản sao nguyên văn toàn bộ các cuộc trao đổi với AI.

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách kiến trúc, bảo mật, tích hợp AI, thanh toán, hóa đơn và CI/CD.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản/model

Gemini của Google DeepMind (sử dụng thông qua Google Antigravity, chưa xác nhận phiên bản model cụ thể).

### Ô 3. Prompt đã dùng

**Prompt 1 – Hoàn thiện bảo mật đăng nhập và quy trình CI**

- Rà soát cơ chế xác thực hiện tại và bổ sung chức năng giới hạn số lần đăng nhập sai theo yêu cầu nghiệp vụ `BR-SEC03`.
- Bổ sung `FailedLoginCount` và `LockoutEndUtc` để khóa tài khoản tạm thời trong 15 phút sau 5 lần đăng nhập sai liên tiếp.
- Kiểm tra quyền truy cập đối với nhật ký kiểm toán, trang hồ sơ khách hàng và các chức năng trên thanh điều hướng.
- Bổ sung cấu hình thông tin pháp lý cho hợp đồng và các bài kiểm thử liên quan.
- Rà soát cấu hình Gitleaks và bổ sung bước kiểm tra lỗ hổng thư viện trong quy trình CI.

**Prompt 2 – Tích hợp Gemini hỗ trợ tìm kiếm và gợi ý phòng**

- Xây dựng các thành phần `GeminiOptions`, `IGeminiAiClient` và `GeminiAiClient` để tích hợp Gemini 2.5 Flash vào hệ thống.
- Kết hợp yêu cầu của khách hàng với dữ liệu phòng, giá và tình trạng đặt phòng thực tế trong PostgreSQL.
- Bổ sung cơ chế xử lý thông tin cá nhân, giới hạn độ dài nội dung yêu cầu và phương án dự phòng khi dịch vụ AI không khả dụng.
- Tích hợp kết quả gợi ý phòng vào giao diện hỗ trợ khách hàng và chức năng tìm kiếm trên trang `/booking`.
- Loại bỏ các thành phần AI giả lập trước đó và cập nhật tài liệu kỹ thuật.

Gemini 2.5 Flash trong nội dung này là model được tích hợp vào sản phẩm, không phải thông tin xác nhận phiên bản model dùng để hỗ trợ lập trình trong Google Antigravity.

**Prompt 3 – Hoàn thiện phân hệ hóa đơn và thanh toán**

- Xây dựng `InvoicesController`, chức năng quản lý hóa đơn và tổng hợp công nợ theo tháng.
- Tối ưu truy vấn doanh thu bằng SQL `GroupBy` và bổ sung API tổng hợp dữ liệu báo cáo hỗ trợ AI.
- Bổ sung cấu hình thanh toán 2.000 đồng trên môi trường Dev/Staging để hỗ trợ kiểm tra giao dịch VietQR.
- Xây dựng chức năng gửi hóa đơn PDF qua email và giao diện xem trước khi in hóa đơn khổ A4.
- Rà soát các bài kiểm thử Backend và Frontend liên quan đến những thay đổi trên.

**Prompt 4 – Tích hợp mã nguồn và khắc phục cấu hình bảo mật trên VPS**

- Rà soát và tích hợp phần công việc Tuần 08 của Tân vào nhánh `develop`.
- Kiểm tra các lỗi phát sinh sau khi tích hợp và thực hiện lại các bài kiểm thử liên quan.
- Điều chỉnh script `deploy/vps-rolling-update.sh` để đồng bộ cấu hình Caddy trên VPS.
- Bảo đảm các đường dẫn nội bộ `/metrics` và `/swagger` bị chặn truy cập, đồng thời không ảnh hưởng đến các endpoint kiểm tra tình trạng hệ thống.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong `InvoiceLedgerComponent`, việc cập nhật trang hiện tại và gọi lại hàm tải dữ liệu trực tiếp trong `effect()` gây ảnh hưởng đến chức năng phân trang và lọc hóa đơn.
- Một số đoạn mã trong `SendInvoiceEmailCommandHandler` chưa phù hợp với kiểu dữ liệu của `IssuedAtUtc`. Các bài kiểm thử hóa đơn cũng sử dụng chưa đúng tên enum và kiểu ngoại lệ, dẫn đến lỗi khi build.
- Khi tích hợp `InvoicePrintModalService` vào các màn hình sử dụng chức năng in hóa đơn, một số bài kiểm thử Frontend bị lỗi do chưa cung cấp đầy đủ service cần thiết.
- Cấu hình Caddy tại PR #43 chưa chặn đúng các đường dẫn nội bộ do thứ tự xử lý yêu cầu chưa phù hợp. Các yêu cầu đến `/metrics` và `/swagger` vẫn có thể được chuyển đến Frontend.
- Trong quá trình kiểm thử trên máy phát triển, việc chạy đồng thời nhiều tác vụ Backend và Frontend gây ảnh hưởng đến thời gian thực hiện của một số bài kiểm thử PostgreSQL.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Điều chỉnh cách sử dụng `untracked(...)` trong `InvoiceLedgerComponent` để khắc phục lỗi phân trang, đồng thời cập nhật dữ liệu và các thành phần phục vụ kiểm thử.
- Rà soát lại kiểu dữ liệu, tên enum và các trường hợp xử lý ngoại lệ trong phân hệ hóa đơn.
- Điều chỉnh cách khởi tạo `InvoicePrintModalService` tại năm màn hình sử dụng chức năng in hóa đơn, bổ sung phương án xử lý khi service chưa được cung cấp.
- Sửa cấu hình Caddy bằng cách sử dụng khối `handle` để chặn các đường dẫn nội bộ tại PR #44.
- Theo kết quả kiểm thử trên máy phát triển, hai bài kiểm thử PostgreSQL gặp lỗi khi chạy đồng thời đã được kiểm tra lại theo thứ tự tuần tự và ghi nhận thành công.

Kết quả kiểm thử tự động được đối chiếu theo từng mốc mã nguồn:

| Mốc kiểm thử | Backend | Frontend | Minh chứng |
| :--- | :---: | :---: | :--- |
| PR #42 tại `d0738a5` | 973/973 PASS | 831/831 PASS (67 file) | [CI Run 46247876474](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46247876474) |
| Mốc chốt Tuần 08 tại `680ce83` | 994/994 PASS | 849/849 PASS (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |

Kết quả triển khai tại `main @ a1b1d8d` ngày 30/11/2026 xác nhận `/metrics` và `/swagger` trả về HTTP 403, trong khi `/health` và `/health/ready` vẫn trả về HTTP 200.

Phần mã nguồn tích hợp Gemini đã được triển khai. Việc cấu hình API Key thực tế và kiểm chứng đầy đủ chức năng AI trên Staging được tiếp tục thực hiện trong Tuần 09.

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

Claude của Anthropic (sử dụng thông qua Kiro, chưa xác nhận phiên bản model cụ thể).

### Ô 3. Prompt đã dùng

**Prompt 1 – Xây dựng kịch bản kiểm thử tải tìm kiếm phòng**

- Đối chiếu kế hoạch công việc Tuần 08 với các API công khai trong `PublicController`, `LocationsController` và cấu hình hệ thống.
- Xây dựng file `public-search.k6.js` để mô phỏng hoạt động tìm kiếm cơ sở lưu trú của khách hàng tại 34 tỉnh/thành.
- Bổ sung các tham số kiểm thử gồm địa điểm, ngày nhận phòng, ngày trả phòng, số lượng khách và khoảng giá.
- Xây dựng ba mức kiểm thử smoke, load và stress.
- Bổ sung các chỉ số theo dõi thời gian phản hồi, tỷ lệ lỗi và số lượng yêu cầu bị giới hạn tần suất.
- Phân biệt phản hồi HTTP 429 với lỗi máy chủ để tránh ảnh hưởng đến việc đánh giá kết quả kiểm thử.

**Prompt 2 – Tích hợp kịch bản vào quy trình kiểm thử**

- Tích hợp `public-search.k6.js` vào `run-load-tests.sh` và `run-load-tests.ps1`.
- Bổ sung cơ chế xuất kết quả kiểm thử riêng cho từng kịch bản.
- Kiểm tra cú pháp các file đã thay đổi trước khi commit.
- Tổng hợp những nội dung đã thực hiện và những công việc chưa hoàn thành trong báo cáo cá nhân Tuần 08.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong kịch bản ban đầu, các phản hồi HTTP 429 có thể bị tính chung với lỗi của chức năng tìm kiếm phòng. Điều này chưa phù hợp vì hệ thống đang giới hạn số lượng yêu cầu gửi từ cùng một địa chỉ IP.
- Cách kiểm tra header `X-Total-Count` hiện tại chưa xử lý trường hợp tên header được trả về dưới dạng chữ thường `x-total-count` khi sử dụng HTTP/2.
- Kịch bản kiểm thử do AI hỗ trợ xây dựng mới được kiểm tra cú pháp, chưa có kết quả chạy thực tế để đánh giá thời gian phản hồi và khả năng chịu tải của hệ thống.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Em điều chỉnh kịch bản để xử lý riêng các phản hồi HTTP 429, không tính chung những phản hồi này với lỗi máy chủ.
- Em bổ sung chỉ số `public_search_rate_limited` để theo dõi số lượng yêu cầu bị giới hạn tần suất và chỉ ghi nhận thời gian phản hồi tìm kiếm đối với các yêu cầu HTTP 200.
- Em tích hợp kịch bản kiểm thử vào hai file `run-load-tests.sh` và `run-load-tests.ps1`.
- Em kiểm tra cú pháp `public-search.k6.js` bằng `node --check` và kiểm tra file PowerShell, kết quả không phát hiện lỗi cú pháp.
- An hỗ trợ kiểm tra bổ sung file `run-load-tests.sh` bằng lệnh `bash -n` và đối chiếu cấu trúc dữ liệu trả về từ API công khai.

Trong Tuần 08, em chưa thực hiện kiểm thử tải thực tế trên Local hoặc Staging do môi trường làm việc chưa có đầy đủ công cụ cần thiết. Vì vậy, em chưa sử dụng các số liệu về thời gian phản hồi hoặc khả năng chịu tải để đánh giá hiệu năng hệ thống.

Riêng hạng mục `GAP-05` về phân hệ hóa đơn và báo cáo được An trực tiếp triển khai tại commit `97a0bbd`. Em ghi nhận nội dung này để phân biệt phần công việc của mình với phần mã nguồn do An thực hiện.

Trong Tuần 09, em sẽ điều chỉnh cách đọc header `x-total-count`, thực hiện kiểm thử smoke trên Local trước khi chạy load và stress trên Staging, đồng thời kiểm tra lại chức năng xuất hóa đơn PDF, gửi email và đối soát thanh toán VietQR.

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

Gemini 4 Neon của Google DeepMind.

### Ô 3. Prompt đã dùng

**Prompt 1 – Hoàn thiện kiểm thử Playwright E2E**

- Rà soát các kịch bản Playwright đã chuẩn bị trong Tuần 07 và điều chỉnh cho phù hợp với những thay đổi trong mã nguồn hiện tại.
- Xây dựng các bài kiểm thử cho những luồng nghiệp vụ chính gồm tìm kiếm phòng, đặt phòng, thanh toán, nhận phòng, trả phòng, hoàn tiền và quản lý khách hàng.
- Cập nhật kịch bản thanh toán theo quy trình VietQR và SePay, kiểm tra các trường hợp xác thực webhook hợp lệ và không hợp lệ.
- Bổ sung kiểm thử đối với token không hợp lệ, truy cập trái quyền, xác nhận hoàn tiền trùng lặp và truy cập dữ liệu chéo chi nhánh.
- Kiểm thử thông báo SignalR giữa hai phiên trình duyệt và chức năng quản lý khách hàng.
- Thực hiện các bài kiểm thử trên môi trường Local với dữ liệu kiểm thử riêng, không giả lập phản hồi HTTP.

**Prompt 2 – Hoàn thiện thông báo SignalR cho phân hệ buồng phòng**

- Rà soát cơ chế cập nhật trạng thái công việc trong `housekeeping.page.ts`.
- Kết nối `NotificationService` để nhận các thông báo `ReceiveHousekeepingAlert` và `ReceiveReservationStatusUpdated`.
- Bổ sung điều kiện kiểm tra doanh nghiệp và chi nhánh, hạn chế xử lý thông báo trùng lặp.
- Thực hiện đồng bộ lại dữ liệu khi kết nối SignalR được khôi phục.
- Chỉ sử dụng cơ chế cập nhật định kỳ mỗi 10 giây khi kết nối SignalR bị gián đoạn.
- Kiểm tra lại quyền truy cập của tài khoản nhân viên buồng phòng và các luồng nhận việc, thực hiện dọn phòng, hoàn tất công việc.

**Prompt 3 – Xây dựng ma trận kiểm thử phân quyền RBAC**

- Rà soát 19 nhóm chức năng và quyền truy cập tương ứng của 6 vai trò trong hệ thống.
- Xây dựng `RbacPermissionMatrixE2ETests.cs` để kiểm tra quyền truy cập API bằng HTTP, JWT và PostgreSQL trên môi trường kiểm thử.
- Kiểm tra các trường hợp được phép truy cập, không có quyền truy cập và không có thông tin xác thực.
- Đối chiếu các quyền được khai báo tại `StaffController.cs` với ma trận phân quyền.
- Bổ sung kiểm tra để bảo đảm các yêu cầu bị từ chối không làm thay đổi dữ liệu.
- Rà soát các lỗi phát sinh khi kiểm thử phân hệ hóa đơn và đề xuất phương án sửa phù hợp với EF Core và PostgreSQL.

**Prompt 4 – Hoàn thiện phân hệ quản lý khách hàng**

- Rà soát nguyên nhân danh sách khách hàng bỏ sót những khách không có số điện thoại.
- Xây dựng cơ chế định danh khách hàng dựa trên số điện thoại, email, tài khoản người dùng hoặc thông tin đặt phòng.
- Hạn chế việc gộp nhầm những khách hàng trùng tên.
- Bổ sung chức năng cập nhật trạng thái VIP, danh sách đen và ghi chú khách hàng.
- Sử dụng `ReservationSnapshot` JSON để lưu thông tin bổ sung mà không cần thay đổi cấu trúc cơ sở dữ liệu trong Tuần 08.
- Kiểm tra việc hiển thị và lưu thông tin khách hàng sau khi tải lại trang.

**Prompt 5 – Khắc phục lỗi phát sinh khi tích hợp và bổ sung minh chứng**

- Phân tích nguyên nhân tài khoản `HOUSEKEEPER` bị chuyển hướng sang trang `/forbidden`.
- Rà soát sự chưa thống nhất giữa quyền `ROLES` và `STAFF` tại các API quản lý vai trò.
- Kiểm tra lỗi HTTP 500 khi truy vấn hóa đơn trên PostgreSQL 17.
- Bổ sung các bài kiểm thử hồi quy cho những nội dung đã sửa.
- Thực hiện kiểm thử lại trên môi trường Local và ghi nhận kết quả trước và sau khi sửa.
- Bổ sung ảnh minh chứng giao diện và tổng hợp kết quả vào báo cáo cá nhân Tuần 08.

### Ô 4. Nội dung AI tạo ra còn sai sót

**Lỗi 1 – Kiểm tra quyền truy cập của nhân viên buồng phòng**

Trong quá trình thực hiện các bài kiểm thử Playwright, em phát hiện luồng đăng nhập và thực hiện công việc của nhân viên buồng phòng chưa hoạt động đúng.

`NotificationService` và `DashboardPage` vẫn gọi một số API liên quan đến đặt phòng, thanh toán và tổng quan hệ thống mặc dù tài khoản `HOUSEKEEPER` không được cấp những quyền này.

Các yêu cầu bị từ chối với HTTP 403, khiến giao diện chuyển hướng sang trang `/forbidden`. Kết quả kiểm thử Playwright trước khi sửa ghi nhận 11/12 kịch bản thành công, còn một kịch bản buồng phòng thất bại.

**Lỗi 2 – Chưa thống nhất giữa quyền ROLES và STAFF**

Qua quá trình xây dựng ma trận kiểm thử phân quyền, em phát hiện một số endpoint quản lý vai trò trong `StaffController.cs` đang sử dụng quyền `STAFF` thay vì quyền `ROLES`.

Điều này khiến kết quả kiểm thử chưa phù hợp với ma trận phân quyền. Một số tài khoản có quyền quản lý nhân sự có thể thực hiện thao tác quản lý vai trò ngoài phạm vi được phân công.

**Lỗi 3 – Truy vấn hóa đơn chưa tương thích với PostgreSQL**

Khi kiểm thử các API thuộc phân hệ hóa đơn, em phát hiện lỗi HTTP 500 liên quan đến cách xây dựng biểu thức truy vấn trong `InvoiceLedgerScope.cs`.

Cách sử dụng positional record `InvoiceLedgerRow` khiến EF Core không thể chuyển đổi một số biểu thức sắp xếp và tổng hợp dữ liệu sang SQL PostgreSQL.

Lỗi này ảnh hưởng đến ba trường hợp kiểm thử phân quyền liên quan đến nhóm chức năng `INVOICES`.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

**Khắc phục lỗi quyền truy cập của nhân viên buồng phòng**

- Em rà soát lại các quyền được cấp cho tài khoản `HOUSEKEEPER` và đối chiếu với những API được gọi khi tải giao diện.
- Em điều chỉnh `notification.service.ts` và `dashboard.page.ts` để kiểm tra quyền trước khi thực hiện yêu cầu đến Backend.
- Em bổ sung điều kiện kiểm tra ngữ cảnh chi nhánh nhằm hạn chế việc sử dụng dữ liệu không còn phù hợp khi người dùng chuyển đổi chi nhánh.
- Phương án xử lý không cấp thêm quyền ngoài phạm vi của nhân viên buồng phòng.
- Em bổ sung 10 bài kiểm thử hồi quy để kiểm tra lại những trường hợp liên quan.

Sau khi sửa, luồng đăng nhập, nhận việc và hoàn tất công việc của nhân viên buồng phòng được kiểm tra lại thành công trên môi trường Local.

**Khắc phục sự chưa thống nhất giữa quyền ROLES và STAFF**

- Em điều chỉnh các endpoint quản lý vai trò trong `StaffController.cs` để sử dụng đúng nhóm quyền `ROLES`.
- Riêng endpoint đọc danh sách vai trò phục vụ việc phân công nhân sự vẫn cho phép truy cập khi tài khoản có quyền đọc phù hợp thuộc `ROLES` hoặc `STAFF`.
- Em bổ sung kiểm thử đối với các trường hợp tài khoản được phép và không được phép tạo hoặc truy cập thông tin vai trò.
- Em kiểm tra lại để bảo đảm các yêu cầu bị từ chối không làm thay đổi dữ liệu trong cơ sở dữ liệu.

**Khắc phục lỗi truy vấn hóa đơn**

- Em điều chỉnh `InvoiceLedgerRow` và `InvoiceCollectionRow` sang cách khởi tạo đối tượng thông qua các thuộc tính.
- Em cập nhật các truy vấn liên quan trong `InvoiceLedgerScope.cs`, `GetInvoicesQueryHandler.cs` và `GetMonthlyArSummaryQueryHandler.cs`.
- Phương án này cho phép thực hiện phân trang, sắp xếp và tổng hợp dữ liệu trực tiếp bằng SQL PostgreSQL, không cần tải toàn bộ dữ liệu về bộ nhớ.
- Em thực hiện lại các bài kiểm thử liên quan đến danh sách hóa đơn, chi tiết hóa đơn và tổng hợp công nợ.

**Hoàn thiện quản lý khách hàng**

- Em đối chiếu cách định danh khách hàng do AI đề xuất với dữ liệu đặt phòng hiện tại, ưu tiên sử dụng số điện thoại, email, tài khoản người dùng hoặc mã định danh đặt phòng thay vì chỉ dựa vào tên khách hàng.
- Em kiểm tra lại việc hiển thị khách không có số điện thoại và cập nhật trạng thái VIP, danh sách đen cùng ghi chú khách hàng.
- Em giữ nguyên cấu trúc cơ sở dữ liệu trong phạm vi Tuần 08 và ghi nhận phần quản lý hồ sơ khách hàng độc lập để tiếp tục thực hiện trong Tuần 09.

**Kết quả kiểm thử trên nhánh cá nhân**

Sau khi điều chỉnh các nội dung trên, em thực hiện kiểm thử lại và ghi nhận kết quả trong báo cáo cá nhân Tuần 08:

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

Các kết quả Backend, Frontend, RBAC và Playwright Local được ghi nhận trong quá trình kiểm thử trên nhánh cá nhân.

Đối với Staging, em chỉ kiểm tra các kịch bản công khai trên phiên bản hệ thống đã được triển khai tại thời điểm kiểm tra. Những kịch bản yêu cầu xác thực hoặc thay đổi dữ liệu chưa được thực hiện do chưa có tài khoản và dữ liệu kiểm thử phù hợp.

Em đã thực hiện commit mã nguồn bằng tài khoản GitHub cá nhân `trantrongtan096` tại commit `965439e` ngày 29/11/2026 trên nhánh `feature/tan-week8-playwright-housekeeping-crm`.

Ngày 30/11/2026, nhóm trưởng tích hợp phần công việc của em vào nhánh `develop` tại commit `62dbd29`, đồng thời giữ nguyên lịch sử commit gốc.

Trong quá trình sử dụng AI, em chịu trách nhiệm xác định phạm vi công việc, rà soát các đề xuất, kiểm tra kết quả thực hiện và quyết định những thay đổi được đưa vào nhánh cá nhân.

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

## 5. Tổng hợp kết quả kiểm thử và triển khai

| Giai đoạn | Commit SHA | Backend | Frontend | Minh chứng |
| :--- | :--- | :---: | :---: | :--- |
| Mốc chốt Tuần 07 | `0ef301d` | 875/875 | 757/757 (60 file) | [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) |
| PR #42 | `d0738a5` | 973/973 | 831/831 (67 file) | [CI Run 46247876474](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46247876474) |
| Kiểm thử cá nhân của Tân | `965439e` | 992/992 | 846/846 (70 file) | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) |
| Mốc chốt Tuần 08 | `680ce83` | 994/994 | 849/849 (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |

Kết quả triển khai trên VPS được ghi nhận tại `main @ a1b1d8d` thông qua [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

Nhóm trình bày riêng kết quả kiểm thử trên nhánh cá nhân, kết quả CI và mốc triển khai trên VPS để tránh nhầm lẫn giữa các phiên bản mã nguồn.

---

## 6. Nhận xét về việc sử dụng AI

Trong Tuần 08, AI hỗ trợ nhóm trong quá trình phân tích mã nguồn, triển khai chức năng, phát hiện lỗi và xây dựng các trường hợp kiểm thử. Tuy nhiên, một số đề xuất vẫn cần được điều chỉnh để phù hợp với yêu cầu nghiệp vụ, kiến trúc và môi trường thực tế của hệ thống.

Các thành viên đối chiếu kết quả do AI hỗ trợ với mã nguồn, yêu cầu nghiệp vụ và kết quả kiểm thử trước khi tích hợp vào nhánh chung.

Nhóm ghi nhận riêng các nội dung đã triển khai, các kết quả đã kiểm thử và những công việc chưa hoàn thành. Những chức năng chưa được kiểm chứng đầy đủ trên Staging sẽ tiếp tục được thực hiện trong Tuần 09.

Việc sử dụng AI không thay thế trách nhiệm của từng thành viên đối với phần công việc được phân công. Mỗi thành viên chịu trách nhiệm về nội dung mã nguồn, kết quả kiểm thử và các thông tin được trình bày trong báo cáo.
