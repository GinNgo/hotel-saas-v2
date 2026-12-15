# Tác nhân Hệ thống & Chân dung Người dùng (Actors & Personas)

> **Tài liệu:** `SRS-02` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC1` (Phân tích tác nhân, phân tách vai trò vận hành và chân dung người dùng thực tế)

---

## 1. Sơ đồ Ngữ cảnh Tác nhân Hệ thống (System Actors)

```mermaid
flowchart TD
    subgraph External["Nhóm Người dùng Hệ thống"]
        Guest["Khách đặt phòng (Guest)<br/>Khách vãng lai OTP hoặc thành viên đã đăng nhập"]
        Staff["Nhân sự Chi nhánh (Branch Staff)<br/>Lễ tân, Thu ngân, Nhân viên buồng phòng"]
        PManager["Quản lý Chi nhánh (Property Manager)<br/>Điều hành phòng, giá, duyệt hoàn tiền D23"]
        TOwner["Chủ Doanh nghiệp (Tenant Owner / Admin)<br/>Quản lý chuỗi chi nhánh, phân quyền, gói SaaS"]
        Admin["Quản trị Nền tảng (Platform SuperAdmin)<br/>Quản lý vòng đời Tenant & giám sát 4 tầng"]
        PSupport["Hỗ trợ Kỹ thuật (Platform Support)<br/>Truy cập có thời hạn qua SupportAccessGrant D24"]
    end

    subgraph System["Hotel SaaS Platform v2 (LuxeStay Cloud)"]
        Public["Cổng Đặt phòng B2C (Public Portal)<br/>Tìm kiếm 34 tỉnh/thành, giữ chỗ 15 phút, VietQR"]
        Mgmt["Cổng Vận hành PMS & Chuỗi (Management Portal)<br/>Sơ đồ phòng, lễ tân, ca thu ngân, buồng phòng, CRM"]
        AdminP["Cổng Quản trị SaaS (Platform Portal)<br/>Quản lý thuê bao, gói cước, nhật ký & PLG"]
    end

    subgraph ExtSys["Dịch vụ Tích hợp Bên ngoài"]
        SePay["SePay & VietQR<br/>Đối soát chuyển khoản tự động qua Webhook"]
        VNPay["VNPay Sandbox<br/>Kiểm thử kỹ thuật cổng thanh toán IPN"]
        FirebaseGoogle["Firebase Auth & Google OAuth<br/>SMS OTP xác thực SĐT & Đăng nhập Google GIS"]
        GeminiAI["Google Gemini API<br/>Mô hình gemini-3.5-flash-lite"]
        EmailMaps["Gmail SMTP & OpenStreetMap<br/>Gửi hóa đơn PDF/QR & Bản đồ Leaflet"]
    end

    Guest --> Public
    Staff --> Mgmt
    PManager --> Mgmt
    TOwner --> Mgmt
    Admin --> AdminP
    PSupport -.->|"Bắt buộc có SupportAccessGrant"| Mgmt

    System --> SePay
    System --> VNPay
    System --> FirebaseGoogle
    System --> GeminiAI
    System --> EmailMaps
```

---

## 2. Định nghĩa Chi tiết các Tác nhân

| Tác nhân | Vai trò & Phạm vi dữ liệu | Phương thức Xác thực & Kiểm soát Truy cập |
| :--- | :--- | :--- |
| **Guest (Khách đặt phòng)** | Tìm kiếm phòng theo 34 tỉnh/thành, nhận báo giá 5 phút, giữ chỗ **15 phút**, đặt cọc `30%` qua VietQR, tra cứu đơn và tải hóa đơn qua mã QR. | Không bắt buộc tạo tài khoản (xác thực SĐT bằng Firebase SMS OTP + `LookupToken`), hoặc đăng nhập bằng Email/SĐT/Google GIS để tự động điền thông tin và đặt hộ người khác. |
| **Branch Staff (Lễ tân / Thu ngân / Buồng phòng)** | Thực hiện nghiệp vụ hằng ngày trong phạm vi chi nhánh được phân công (`Property-scoped`): nhận/trả phòng, mở/đóng ca thu ngân, cập nhật dọn phòng `Dirty -> Cleaning -> Clean`, thao tác khóa mô phỏng `SmartLock`. | Đăng nhập hợp nhất + xác minh kép (Email & Firebase Phone OTP cho nhân sự PMS) + kiểm tra quyền Bitmask RBAC theo `X-Property-Id`. |
| **Property Manager (Quản lý Chi nhánh)** | Quản lý danh mục hạng phòng, phòng vật lý, bảng giá giờ/đêm, xem xét gợi ý giá AI, xử lý hồ sơ khách VIP/Blacklist và phê duyệt hoàn tiền theo quy tắc `D23`. | Đăng nhập + vai trò `Property Manager` gắn với một hoặc nhiều chi nhánh cụ thể. |
| **Tenant Owner / Admin (Chủ Doanh nghiệp)** | Quản lý thông tin pháp nhân, cấu hình tài khoản ngân hàng VietQR & `SepayApiKey` cho từng chi nhánh, tạo vai trò RBAC tùy biến, quản lý gói thuê bao SaaS và cấp `SupportAccessGrant`. | Đăng nhập + vai trò `Owner` phạm vi toàn doanh nghiệp (`Tenant-wide`). |
| **Platform SuperAdmin** | Quản trị danh mục gói cước SaaS, duyệt/tạm ngưng Tenant, xác nhận thanh toán gói thuê bao và theo dõi sức khỏe cụm máy chủ. Không mặc định đọc dữ liệu vận hành của khách sạn (`D24`). | Đăng nhập + `GlobalRole = SuperAdmin`. |
| **Platform Support** | Hỗ trợ chẩn đoán kỹ thuật trong phạm vi `READ_ONLY` hoặc `DIAGNOSTIC` khi chủ doanh nghiệp chủ động cấp quyền có thời hạn (tối đa 8 giờ). | Tài khoản nằm trong Support Allowlist + `SupportAccessGrant` còn hiệu lực + ghi vết `SupportAuditLog`. |
| **SePay Webhook (VietQR)** | Đẩy thông báo biến động số dư tức thì về `POST /api/webhooks/sepay/{propertyId}` khi khách quét mã VietQR chuyển khoản tiền cọc hoặc phí thuê bao. | Đối chiếu khóa `SepayApiKey` hằng thời gian (`CryptographicOperations.FixedTimeEquals`) và kiểm tra chống ghi trùng giao dịch. |
| **VNPay Sandbox** | Môi trường thử nghiệm kỹ thuật cho luồng chuyển hướng thanh toán và callback `GET /api/payments/vnpay/ipn`. | Chữ ký số `HMAC-SHA512` và khóa `IdempotencyKey`. |
| **Firebase Auth & Google OAuth** | Cung cấp dịch vụ xác thực SMS OTP số điện thoại thực và đăng nhập một chạm bằng tài khoản Google. | Xác minh chữ ký RS256 ID Token qua Firebase Admin SDK (kèm JWKS RS256 fallback) và Google Identity Services. |
| **Google Gemini (`gemini-3.5-flash-lite`)** | Phân tích truy vấn tìm phòng tiếng Việt tự nhiên, trả lời tư vấn thông tin cơ sở lưu trú và đề xuất giá tham khảo dựa trên dữ liệu Backend. | Khóa `GEMINI_API_KEY` phía máy chủ + hạn ngạch theo gói + cơ chế dự phòng `rule-fallback`. |
| **Gmail SMTP & OpenStreetMap** | Gửi email xác nhận đặt phòng, liên kết khôi phục mật khẩu và hóa đơn PDF đính kèm mã QR; hiển thị bản đồ vị trí chi nhánh. | Cấu hình SMTP TLS (`smtp.gmail.com:587`) và dữ liệu tọa độ/hành chính nội bộ. |

---

## 3. Chân dung Người dùng Điển hình (User Personas)

### Persona 1: Chị Nguyễn Thị Hằng - Chủ khách sạn mini gia đình (Đà Lạt, 15 phòng)
- **Bối cảnh:** Kinh doanh lưu trú 8 năm, vừa nhận khách nghỉ qua đêm cuối tuần vừa nhận khách thuê theo giờ trong tuần; trước đây ghi sổ tay và kiểm tra chuyển khoản qua ảnh chụp Zalo.
- **Khó khăn thực tế:** Mùa cao điểm dễ nhận trùng phòng khi khách nhắn Zalo cùng lúc với khách vào quầy; cuối tháng mất nhiều giờ cộng sổ tiền mặt và chuyển khoản của 2 ca trực.
- **Mục tiêu sử dụng trên LuxeStay Cloud:** Xem sơ đồ phòng trống/bận theo thời gian thực trên điện thoại; khách đặt trực tuyến tự quét mã VietQR cọc `30%` và hệ thống tự xác nhận qua SePay; xem ngay doanh thu và chênh lệch tiền mặt từng ca thu ngân.

### Persona 2: Anh Trần Minh Tuấn - Quản lý chi nhánh khách sạn 3 sao (Nha Trang, 45 phòng, 8 nhân sự)
- **Bối cảnh:** Điều hành đội ngũ gồm 3 lễ tân, 1 thu ngân, 3 nhân viên buồng phòng và 1 kế toán; cần tách quyền rạch ròi giữa người lập phiếu thu và người duyệt hoàn tiền.
- **Khó khăn thực tế:** Lễ tân ca đêm giao phòng vừa trả khi buồng phòng chưa dọn xong; nhân viên kế toán không được phép tự ý duyệt chi hoàn tiền nhưng phần mềm cũ gộp chung quyền tài chính.
- **Mục tiêu sử dụng trên LuxeStay Cloud:** Thiết lập Bitmask RBAC riêng cho từng vị trí (tuân thủ quy tắc `D23`: chỉ Quản lý/Chủ mới duyệt hoàn tiền); khóa cứng khoảng đệm dọn phòng **30 phút**; theo dõi nhật ký cấp mã PIN khóa phòng mô phỏng và báo cáo công suất ADR/RevPAR.

### Persona 3: Bạn Lê Thùy Linh - Khách du lịch tự túc (28 tuổi, đặt phòng trên điện thoại)
- **Bối cảnh:** Thường tìm khách sạn địa phương theo khu vực du lịch, muốn biết chắc chắn còn phòng trống và hoàn tất giữ chỗ nhanh trên trình duyệt di động.
- **Khó khăn thực tế:** Nhắn tin fanpage phải chờ phản hồi lâu; ngại nhập thông tin thẻ tín dụng trên các trang web lạ; hay quên nhập lại họ tên, số điện thoại khi đặt nhiều chuyến.
- **Mục tiêu sử dụng trên LuxeStay Cloud:** Tìm phòng trên bản đồ 34 tỉnh/thành hoặc gõ câu tiếng Việt tự nhiên vào ô AI Smart Search; đăng nhập nhanh bằng Google hoặc xác thực SMS OTP để giữ phòng **15 phút** trong vòng dưới 3 phút; quét mã VietQR ứng dụng ngân hàng quen thuộc và nhận hóa đơn PDF có mã QR qua email.

### Persona 4: Bạn Võ Thanh Phương - Lễ tân kiêm trực ca đêm & Nhân viên buồng phòng phối hợp
- **Bối cảnh:** Trực quầy một mình ca `22:00 - 06:00` trên máy tính để bàn với giao diện chế độ tối (Dark Mode), phối hợp với nhân viên buồng phòng dùng điện thoại màn hình `375x812`.
- **Khó khăn thực tế:** Khách đến nhận phòng khuya hoặc khách vãng lai (Walk-in) cần làm thủ tục nhanh dưới 2 phút; cần phân biệt ngay khách VIP hay khách nằm trong danh sách cảnh báo của chuỗi.
- **Mục tiêu sử dụng trên LuxeStay Cloud:** Tra cứu đơn bằng mã đặt phòng hoặc SĐT trong vài giây; nhận phòng 1 chạm kèm cấp mã PIN khóa phòng mô phỏng; khi bấm trả phòng, hệ thống tự động đẩy nhiệm vụ dọn phòng qua SignalR xuống điện thoại của buồng phòng và phát hành hóa đơn PDF có đủ mã số thuế cùng mã QR.

---

## 4. Ma trận Phân quyền Chức năng theo Tác nhân (Actor-Feature Matrix)

| Nhóm chức năng | Guest | Lễ tân | Thu ngân / Kế toán | Buồng phòng | Quản lý Chi nhánh | Chủ Doanh nghiệp | Platform SuperAdmin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Tìm kiếm 34 tỉnh/thành, bản đồ & AI Smart Search | Có | - | - | - | - | - | - |
| Giữ phòng B2C 15 phút (OTP / Thẻ đã đăng nhập / Đặt hộ) | Có | - | - | - | - | - | - |
| Tạo đặt phòng tại quầy (Walk-in), Check-in & Check-out | - | Có | - | - | Có | Có | - |
| Xem sơ đồ trạng thái phòng thời gian thực (`NotificationHub`) | - | Có | Có | Có | Có | Có | - |
| Tự nhận việc & cập nhật buồng phòng (`Dirty -> Cleaning -> Clean`) | - | - | - | Có | Có | Có | - |
| Cấp / đổi / thu hồi PIN khóa phòng mô phỏng (`SmartLock`) | - | Có | - | - | Có | Có | - |
| Quản lý hồ sơ khách CRM (gắn nhãn VIP / Blacklist) | - | Có | - | - | Có | Có | - |
| Mở ca, đóng ca thu ngân (`CashierShift`) & ghi nhận thu tiền | - | - | Có | - | Có | Có | - |
| Thanh toán cọc VietQR (SePay) & tra cứu hóa đơn PDF/QR | Có | Có | Có | - | Có | Có | - |
| **Phê duyệt hoàn tiền (`D23` - tách biệt khỏi Kế toán/Thu ngân)** | - | - | **Không** | - | **Có** | **Có** | - |
| Xuất hóa đơn PDF gắn mã QR & gửi email qua Gmail SMTP | - | Có | Có | - | Có | Có | - |
| Quản lý hạng phòng, bảng giá giờ/đêm & duyệt gợi ý giá AI | - | - | - | - | Có | Có | - |
| Quản lý chi nhánh, cấu hình VietQR/SePay, tạo vai trò RBAC | - | - | - | - | - | Có | - |
| Cấp / thu hồi quyền hỗ trợ kỹ thuật (`SupportAccessGrant` `D24`) | - | - | - | - | - | Có | - |
| Quản trị vòng đời Tenant, xác nhận gói SaaS & giám sát PLG | - | - | - | - | - | - | Có |

---

*Tài liệu này thuộc bộ hồ sơ Đặc tả Yêu cầu Phần mềm (SRS), phục vụ Tiêu chí Rubric `TC1`.*
