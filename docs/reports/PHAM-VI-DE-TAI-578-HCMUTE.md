# PHẠM VI THỰC HIỆN CỦA ĐỀ TÀI

**Trường:** Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh - Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm
**Mã đề tài:** 578
**Tên đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)
**Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
**Nhóm thực hiện:** Ngô Võ Tuấn An (`24TX810001` - Nhóm trưởng), Nguyễn Khôi Nguyên (`24TX810011`), Trần Trọng Tân (`24TX810025`)
**Kho mã nguồn:** https://github.com/GinNgo/hotel-saas-v2 | **Môi trường thử nghiệm:** https://luxustay.duckdns.org

---

## 1. Mục đích xác định phạm vi

Bản phạm vi này cụ thể hóa **Bản Mục tiêu của đề tài 578** thành danh mục đối tượng sử dụng, các phân hệ chức năng cam kết hoàn thiện, giới hạn ngoài phạm vi và căn cứ kiểm chứng để sinh viên và Giảng viên hướng dẫn thống nhất đánh giá sản phẩm cuối kỳ.

---

## 2. Phạm vi đối tượng sử dụng (Actors)

| STT | Nhóm người dùng | Phạm vi thao tác trong hệ thống |
| :-: | :--- | :--- |
| 1 | **Khách đặt phòng (Guest)** | Tìm phòng theo tỉnh/thành hoặc vị trí GPS, xem giá và chính sách, giữ chỗ 15 phút, thanh toán, tra cứu/hủy/đổi lịch, xem hóa đơn và gửi đánh giá (hỗ trợ cả khách vãng lai qua `LookupToken` và tài khoản thành viên). |
| 2 | **Nhân viên chi nhánh (Lễ tân, Buồng phòng)** | Thao tác trong phạm vi chi nhánh được phân công: tạo đơn tại quầy, nhận/trả phòng, thu tiền hoặc đối soát thanh toán, nhận việc và cập nhật trạng thái dọn phòng. |
| 3 | **Quản lý chi nhánh (Property Manager)** | Quản lý danh mục hạng phòng, phòng vật lý, bảng giá, khuyến mãi, chính sách chi nhánh, phê duyệt hoàn tiền, phản hồi đánh giá và xem báo cáo chi nhánh. |
| 4 | **Chủ doanh nghiệp (Tenant Owner)** | Đăng ký đối tác, quản lý nhiều chi nhánh, phân quyền nhân sự bằng Bitmask RBAC, quản lý gói dịch vụ SaaS, cấp quyền hỗ trợ kỹ thuật có thời hạn (`SupportAccessGrant`) và xem báo cáo toàn chuỗi. |
| 5 | **Quản trị nền tảng (Platform SuperAdmin)** | Quản trị vòng đời doanh nghiệp thuê bao, duyệt xuất bản cơ sở, quản lý tài khoản quản trị nền tảng, gói cước, thông báo hệ thống và nhật ký kiểm toán mức nền tảng. |

---

## 3. Phạm vi chức năng cam kết thực hiện (In-Scope)

### 3.1. Quản trị đa chi nhánh, xác thực và phân quyền RBAC
* Quản lý phân cấp từ Doanh nghiệp (`Tenant`) đến từng Chi nhánh (`Property`) gắn chuẩn địa giới hành chính Việt Nam 2 cấp (34 tỉnh/thành phố và danh mục xã/phường/đặc khu).
* Đăng ký, đăng nhập qua Email/mật khẩu, Google Identity Services (GIS) và xác thực số điện thoại bằng Firebase SMS OTP; hỗ trợ quên mật khẩu, đổi mật khẩu, mời nhân sự qua email và lưu mã băm SHA-256 cho `RefreshToken`.
* Phân quyền chi tiết theo nhóm chức năng và phạm vi chi nhánh bằng **Bitmask RBAC**; tách biệt dữ liệu theo `TenantId` và `PropertyId` từ tầng Middleware, EF Core Query Filter đến SaveChangesInterceptor.

### 3.2. Danh mục buồng phòng, bảng giá và chính sách lưu trú
* Quản lý hạng phòng (`RoomType`), phòng vật lý (`Room`), hình ảnh thực tế, sức chứa tối đa và chính sách phụ thu nhận sớm/trả trễ, thuế/phí dịch vụ theo từng chi nhánh.
* Cấu hình bảng giá theo khoảng ngày hiệu lực (tự xử lý tách khoảng giao cắt, lưu lịch sử thay đổi giá và lưu giá snapshot cố định tại thời điểm đặt phòng).
* Quản lý chương trình khuyến mãi, mã giảm giá (`Promotion`) và tích điểm thành viên cho khách quay lại.

### 3.3. Đặt phòng dùng chung tồn kho (Giờ & Đêm) và điều phối buồng phòng
* Cổng đặt phòng trực tuyến (B2C) và quầy lễ tân (PMS) dùng chung một nguồn tồn phòng thực tế cho cả **thuê theo giờ** và **thuê qua đêm**.
* Giữ chỗ trực tuyến tối đa 15 phút (tác vụ nền tự động nhả phòng khi quá hạn), kiểm tra khoảng đệm dọn phòng tối thiểu 30 phút giữa hai lượt khách và dùng khóa giao dịch PostgreSQL chống đặt trùng phòng trong tình huống đồng thời.
* Điều phối buồng phòng theo luồng trạng thái (`Dirty -> Cleaning -> Clean`), tự tạo công việc dọn phòng khi khách trả phòng, cập nhật thông báo thời gian thực qua `SignalR`, chạy tác vụ kiểm toán đêm xử lý `NoShow` và quản lý vòng đời mã PIN khóa phòng trên phần mềm.

### 3.4. Thanh toán, hóa đơn, hoàn tiền và báo cáo
* Hỗ trợ thanh toán chuyển khoản **VietQR tích hợp webhook SePay tự động** (cấu hình chung nền tảng hoặc riêng từng chi nhánh, xác thực chữ ký `HMAC-SHA256` / `Apikey`) song song với đối soát thu ngân tại quầy và hỗ trợ cổng **VNPay Sandbox** (`HMAC-SHA512` + IPN).
* Tự động tạo hóa đơn khi trả phòng, hỗ trợ in và xuất hóa đơn PDF có mã QR tra cứu đơn phòng, kiểm soát quyền xem thông tin cá nhân trên chứng từ in.
* Tự tính phí hủy theo mốc thời gian chính sách; quy trình phê duyệt và xác nhận chi hoàn tiền cọc tại quầy có khóa PostgreSQL (`pg_advisory_xact_lock`) tránh chi trùng.
* Cung cấp bảng điều khiển KPI vận hành (Công suất phòng, ADR, RevPAR, Doanh thu thực thu), báo cáo theo chi nhánh/toàn chuỗi, xuất file Excel/PDF, đánh giá lưu trú và nhật ký kiểm toán (`Audit Log`) cho các thao tác nhạy cảm.

### 3.5. Tìm kiếm thông minh, quản trị nền tảng và triển khai thực nghiệm
* Hỗ trợ khách tìm phòng bằng câu hỏi tiếng Việt và gợi ý điều chỉnh giá dựa trực tiếp trên dữ liệu tồn phòng và bảng giá thực tế trong cơ sở dữ liệu.
* Cổng quản trị nền tảng (`Platform Admin`) tách biệt để duyệt cơ sở, quản lý tài khoản, theo dõi gói cước, kiểm soát hạn mức (`SubscriptionQuotaGuard`) và cấp quyền hỗ trợ kỹ thuật có thời hạn (`SupportAccessGrant`).
* Đóng gói hệ thống bằng Docker, triển khai trên VPS thử nghiệm (`https://luxustay.duckdns.org`), tích hợp quy trình kiểm thử tự động CI/CD trên GitHub Actions (Unit Test, Integration Test, kiểm thử cô lập chéo chi nhánh, kiểm thử tải k6) và cụm giám sát log cấu trúc Prometheus/Loki/Grafana.

---

## 4. Phạm vi công nghệ và cơ sở đánh giá nghiệm thu

| Hạng mục | Phạm vi cam kết | Căn cứ đánh giá khi nghiệm thu |
| :--- | :--- | :--- |
| **Kiến trúc & Công nghệ** | `.NET 10` (Clean Architecture + CQRS), `PostgreSQL 17`, `SignalR`, `Angular 22` Web Responsive | Tách tầng rõ ràng, thao tác mượt trên máy tính lễ tân và màn hình điện thoại nhân viên buồng phòng |
| **An toàn & Cô lập dữ liệu** | Tách biệt `TenantId`/`PropertyId`, RBAC theo chi nhánh, khóa giao dịch chống trùng đặt phòng và hoàn tiền | Bộ kiểm thử tự động chứng minh chặn truy cập chéo chi nhánh/doanh nghiệp và `0` trùng lặp khi thao tác đồng thời |
| **Hiệu năng & Chất lượng** | Thao tác giữ phòng `<= 3` phút, check-in/out `<= 2` phút, phản hồi API `P95 <= 300ms` theo kịch bản tải chốt | Kết quả chạy thử thực tế, báo cáo k6 và trạng thái vượt qua cổng kiểm tra tự động CI/CD |
| **Triển khai thực tế** | Môi trường Staging công khai kèm log cấu trúc và dashboard giám sát | Demo trực tiếp luồng B2C -> PMS -> Quản trị nền tảng trên VPS và tra cứu được log xử lý |

---

## 5. Giới hạn ngoài phạm vi thực hiện (Out-of-Scope)

Để tập trung bảo đảm chất lượng các phân hệ nghiệp vụ cốt lõi trong thời lượng đồ án, đề tài thống nhất **không thực hiện** các nội dung sau:
* **Không đồng bộ kênh OTA bên ngoài:** Không xây dựng kết nối đồng bộ tồn phòng hai chiều với Booking.com, Agoda, Traveloka hay các Channel Manager trung gian.
* **Không phát triển ứng dụng di động gốc và chế độ ngoại tuyến:** Không làm app riêng cho iOS/Android và không hỗ trợ vận hành khi mất kết nối mạng; thiết bị di động thao tác qua giao diện Web Responsive.
* **Không tích hợp phần cứng IoT vật lý:** Tính năng Smart Lock PIN dừng ở việc sinh, hiển thị, gia hạn và thu hồi mã PIN gắn với đơn đặt phòng trên phần mềm, không kết nối phần cứng ổ khóa thực tế.
* **Không tích hợp thẻ thanh toán quốc tế và hóa đơn điện tử cơ quan thuế:** Không tích hợp Stripe hay cổng thẻ quốc tế trực tiếp; chứng từ/PDF hóa đơn phục vụ quản lý nội bộ và tra cứu lưu trú, không phát hành hóa đơn điện tử kết nối cổng Tổng cục Thuế.
