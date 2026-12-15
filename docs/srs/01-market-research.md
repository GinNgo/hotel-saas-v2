# Nghiên cứu Thị trường & Xu hướng Thiết kế PMS Khách sạn

> **Tài liệu:** `SRS-01` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC1` (Tính thực tiễn, bối cảnh Việt Nam, so sánh `>= 5` giải pháp) và `TC4` (`>= 5` tài liệu ngoại ngữ)

---

## 1. Bối cảnh Thị trường Lưu trú Việt Nam

### 1.1. Quy mô ngành lưu trú vừa và nhỏ

| Chỉ số khảo sát | Số liệu tham chiếu | Nguồn dữ liệu |
| :--- | :--- | :--- |
| Lượt khách quốc tế đến Việt Nam (2025) | ~21,2 triệu lượt | Cục Du lịch Quốc gia Việt Nam |
| Cơ sở lưu trú tại Hà Nội | 3.761 cơ sở / 71.256 phòng | Sở Du lịch Hà Nội (2025) |
| Cơ sở lưu trú tại TP. Hồ Chí Minh | 4.849 cơ sở / 102.137 phòng | Sở Du lịch TP.HCM (2025) |
| Tỷ trọng khách sạn mini, nhà nghỉ, homestay | > 70% tổng số cơ sở lưu trú | Tổng hợp thống kê ngành lưu trú nội địa |
| Nhóm khách sạn 4-5 sao tại TP.HCM | 84 cơ sở / 17.730 phòng | Sở Du lịch TP.HCM (2025) |

### 1.2. Bài toán thực tế tại các cơ sở lưu trú nhỏ và chuỗi mini

```mermaid
flowchart TD
    A["Cơ sở lưu trú vừa và nhỏ tại Việt Nam<br/>(5-45 phòng, 1-3 chi nhánh)"] --> P1["Ghi chép bằng sổ tay hoặc bảng tính Excel rời rạc"]
    A --> P2["Nhận giữ phòng thủ công qua điện thoại, Zalo, Facebook"]
    A --> P3["Đối soát chuyển khoản ngân hàng bằng ảnh chụp màn hình"]
    A --> P4["Phần mềm PMS quốc tế chi phí cao (50-500 USD/tháng)"]

    P1 --> I1["Lệch tồn phòng giữa thuê giờ và qua đêm,<br/>dễ xảy ra đặt trùng phòng"]
    P2 --> I2["Khách chờ xác nhận lâu,<br/>không tự động nhả phòng khi khách bỏ cọc"]
    P3 --> I3["Thất thoát công nợ ca thu ngân,<br/>thiếu hóa đơn có mã QR tra cứu"]
    P4 --> I4["Giao diện phức tạp, thiếu tiếng Việt<br/>và thiếu phân quyền theo chi nhánh"]

    I1 --> S["Hotel SaaS Platform v2 (LuxeStay Cloud)"]
    I2 --> S
    I3 --> S
    I4 --> S

    style S fill:#047857,color:#fff
```

---

## 2. Đối sánh với 5 Giải pháp PMS Hiện có (`TC1` Mức 5)

### 2.1. Bảng so sánh tính năng và mô hình triển khai

| Tiêu chí | **Cloudbeds** | **Mews** | **Hotelogix** | **eZee Frontdesk** | **RoomRaccoon** | **LuxeStay Cloud (Đề tài 578)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Phân khúc mục tiêu** | Boutique, B&B | Khách sạn tầm trung - lớn | Khách sạn phổ thông | Đa quy mô | Khách sạn nhỏ châu Âu | Khách sạn mini, nhà nghỉ, chuỗi nhỏ VN |
| **Kiến trúc triển khai** | Cloud SaaS | Cloud-native, API-first | Cloud SaaS | Cloud / On-premise | Cloud SaaS | Multi-Tenant Cloud SaaS |
| **Quản lý đa chi nhánh** | Có | Có | Có | Có | Có | Có (`Tenant` -> `Property` fail-closed) |
| **Kết nối OTA 2 chiều** | 450+ OTA | 1.000+ tích hợp | Có | Có | Có | Định hướng giai đoạn sau (ngoài phạm vi hiện tại) |
| **Phân quyền tùy biến** | Vai trò cố định | Chi tiết | Vai trò cố định | Vai trò cố định | Cơ bản | Bitmask RBAC (`19` chức năng x `7` quyền) |
| **Trợ lý AI tìm phòng / giá** | Giới hạn | AI hồ sơ khách | Không | Không | Cơ bản | `gemini-3.5-flash-lite` bám dữ liệu DB + fallback |
| **Giao diện song ngữ VI/EN** | Không | Không | Không | Hạn chế | Không | Song ngữ Việt / Anh gốc (`I18nService` Signals) |
| **Thanh toán nội địa VN** | Không | Không | Không | Không | Không | **VietQR + SePay Webhook** (chính) & **VNPay Sandbox** |
| **Thuê giờ + Qua đêm chung kho** | Hạn chế | Có (Hourly slots) | Hạn chế | Có | Không | Có (cùng lịch phòng + đệm dọn phòng 30 phút) |
| **Chế độ ngoại tuyến (Offline)** | Không | Không | Có | Bản cài đặt cục bộ | Không | Không (Web Responsive trực tuyến) |
| **Chi phí thuê bao / tháng** | 150 - 500 USD | 200 - 600 USD | 50 - 200 USD | 30 - 150 USD | 100 - 350 USD | Gói Starter / Pro / Enterprise phù hợp SME Việt Nam |

### 2.2. Nhận xét từng giải pháp đối chứng

- **Cloudbeds (`cloudbeds.com`):** Mạnh về hệ sinh thái đồng bộ kênh bán OTA quốc tế, nhưng chi phí vượt ngân sách của nhà nghỉ và khách sạn mini Việt Nam; không hỗ trợ đối soát chuyển khoản VietQR nội địa.
- **Mews (`mews.com`):** Kiến trúc đám mây hiện đại, hỗ trợ đặt phòng theo khung giờ linh hoạt, nhưng quy trình cấu hình phức tạp đối với lễ tân phổ thông và chưa bản địa hóa tiếng Việt.
- **Hotelogix (`hotelogix.com`):** Phù hợp các thị trường đang phát triển và quản lý nhiều cơ sở, nhưng giao diện thế hệ cũ, thiếu phân quyền mặt nạ bit linh hoạt và chưa tích hợp tìm kiếm ngôn ngữ tự nhiên tiếng Việt.
- **eZee Frontdesk (`ezeeabsolute.com`):** Giá cạnh tranh và nhiều nghiệp vụ quầy truyền thống, nhưng trải nghiệm di động cho nhân viên buồng phòng còn nặng nề.
- **RoomRaccoon (`roomraccoon.com`):** Có công cụ gợi ý giá phòng theo công suất, nhưng tập trung vào chuẩn thuế và cổng thanh toán châu Âu (SEPA, Stripe).

### 2.3. Khoảng trống thực tiễn mà Đề tài 578 tập trung giải quyết

| # | Khoảng trống tại thị trường Việt Nam | Cách tiếp cận của LuxeStay Cloud (`origin/main @ d88ed2b`) |
| :---: | :--- | :--- |
| 1 | Khách nội địa ưa chuộng quét mã chuyển khoản ngân hàng hơn nhập thẻ trên cổng trung gian | Sử dụng **VietQR + đối soát tự động SePay Webhook (`30%` tiền cọc)** theo tài khoản ngân hàng riêng của từng chi nhánh làm luồng B2C chính; duy trì **VNPay** ở phạm vi Sandbox kiểm thử kỹ thuật. |
| 2 | Xung đột lịch giữa khách thuê theo giờ tại quầy và khách đặt qua đêm trực tuyến | Hợp nhất một kho phòng thời gian thực (`StartAtUtc`, `EndAtUtc`), áp dụng khóa giao dịch PostgreSQL, giữ chỗ B2C **15 phút** và bắt buộc khoảng đệm dọn phòng tối thiểu **30 phút**. |
| 3 | Phân quyền cứng nhắc khiến chủ cơ sở khó tách bạch lễ tân, thu ngân, kế toán và buồng phòng | Xây dựng **Bitmask RBAC 3 tầng** với **`19` `PermissionFunction` x `7` `PermissionAction` (`1..64`)**, tách quyền duyệt hoàn tiền (`D23`) và áp dụng Zero-Trust cho quản trị nền tảng (`D24`). |
| 4 | Đặt phòng vãng lai dễ bị spam giữ chỗ ảo | Xác thực số điện thoại qua **Firebase SMS OTP** (hoặc dùng SĐT đã xác thực của tài khoản đăng nhập / Google OAuth) trước khi khóa phòng 15 phút. |
| 5 | Nhân viên ca đêm và buồng phòng thao tác trên điện thoại màn hình nhỏ | Hệ thống thiết kế **LuxeStay v3** trên Tailwind CSS + Angular 22 Signals, hỗ trợ chế độ tối Warm Obsidian, đạt tương phản WCAG 2.1 AA và không tràn ngang ở khung nhìn `375x812`. |

---

## 3. Định hướng Thiết kế UI/UX Áp dụng trong Hệ thống

| Nguyên tắc thiết kế | Mô tả kỹ thuật | Hiện thực cụ thể trong LuxeStay Cloud |
| :--- | :--- | :--- |
| **Giao diện thích ứng theo vai trò** | Điều hướng và nút thao tác ẩn/hiện theo quyền Bitmask RBAC | Lễ tân làm việc trên lịch phòng & nhận/trả khách; Buồng phòng nhận việc trên thẻ di động `375x812`; Thu ngân quản lý ca và sổ cái. |
| **Ngăn thao tác trượt (Side-panel Drawers)** | Xử lý tác vụ nhanh ngay trên ngữ cảnh sơ đồ phòng mà không chuyển trang | `SmartLockDrawerComponent` trên `/rooms` và ngăn chi tiết hóa đơn PDF/SMTP trên `/reports`. |
| **Minh bạch thuật toán AI** | Hiển thị rõ nguồn dữ liệu và lý do đề xuất, không tự ý sửa dữ liệu gốc | AI Smart Search chỉ lọc trên tồn kho thật của Backend; AI Dynamic Pricing yêu cầu quản lý bấm xác nhận trước khi tạo bản ghi giá mới. |
| **Khả năng tiếp cận & Đa ngôn ngữ** | Đáp ứng WCAG 2.1 AA và chuyển đổi ngôn ngữ tức thì không tải lại trang | Huy hiệu trạng thái `bg-emerald-700` đạt tương phản `5,48:1`, tiêu đề tuyến riêng biệt, `I18nService` chuyển đổi VI/EN bằng Signals. |

```mermaid
flowchart LR
    subgraph Dashboard["Bố cục Bảng điều khiển Vận hành PMS"]
        direction TB
        KPI["Thanh chỉ số KPI<br/>Công suất phòng | Doanh thu | Nhận & Trả phòng hôm nay"]
        OPS["Danh sách Tác vụ Ca trực<br/>Đơn sắp đến, phòng chờ dọn, ca thu ngân đang mở"]
        RACK["Sơ đồ Phòng & Khóa thông minh<br/>Trạng thái thời gian thực qua SignalR NotificationHub"]
        REV["Biểu đồ Doanh thu & Hóa đơn QR<br/>Xu hướng theo kỳ, xuất PDF A4 & gửi Gmail SMTP"]
    end
```

---

## 4. Nguồn Tài liệu Tham khảo Ngoại ngữ Trọng tâm (`TC4` - xem đầy đủ 55 nguồn tại [`../guidelines/references.md`](../guidelines/references.md))

| # | Tài liệu tham khảo | Ngôn ngữ | Phân loại |
| :---: | :--- | :---: | :--- |
| 1 | Robert C. Martin, *Clean Architecture: A Craftsman's Guide to Software Structure and Design*, Prentice Hall, 2017 | EN | Sách chuyên khảo kiến trúc |
| 2 | Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, Addison-Wesley, 2003 | EN | Sách chuyên khảo DDD |
| 3 | Microsoft Azure Architecture Center, *Architectural considerations for a multi-tenant solution* | EN | Tài liệu kỹ thuật chính thức |
| 4 | OWASP Foundation, *Application Security Verification Standard (ASVS) 4.0.3* & *OWASP Top 10* | EN | Tiêu chuẩn bảo mật ứng dụng |
| 5 | W3C, *Web Content Accessibility Guidelines (WCAG) 2.1* | EN | Tiêu chuẩn khả năng tiếp cận Web |
| 6 | ISO/IEC 25010:2023, *Systems and software engineering - Systems and software Quality Requirements and Evaluation (SQuaRE)* | EN | Tiêu chuẩn chất lượng phần mềm |
| 7 | John Brooke, *SUS: A 'Quick and Dirty' Usability Scale*, Usability Evaluation in Industry, CRC Press, 1996 | EN | Thang đo khả năng sử dụng chuẩn |

---

*Tài liệu này thuộc bộ hồ sơ Đặc tả Yêu cầu Phần mềm (SRS), phục vụ trực tiếp Tiêu chí Rubric `TC1` và `TC4`.*
