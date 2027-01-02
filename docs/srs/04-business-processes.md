# Sơ đồ Quy trình Nghiệp vụ (Business Process Diagrams)

> **Tài liệu:** `SRS-04` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (Mô hình hóa quy trình nghiệp vụ cốt lõi bằng sơ đồ luồng chuẩn)

---

## Flow 1: Đăng ký Doanh nghiệp -> Thiết lập Chi nhánh -> Xuất bản lên Cổng B2C

```mermaid
flowchart TD
    Start(["Chủ cơ sở đăng ký đối tác"]) --> Register["Tạo tài khoản Owner & hồ sơ Tenant"]
    Register --> DualVerify["Xác minh kép Email + Firebase SMS OTP"]
    DualVerify --> CreateProp["Khởi tạo Chi nhánh (Property)<br/>Chọn địa chỉ từ 34 tỉnh/thành và 3.321 đơn vị cấp xã"]

    CreateProp --> C1["Tạo Hạng phòng & Bảng giá<br/>(Gói 2 giờ đầu, giờ thêm, giá qua đêm)"]
    CreateProp --> C2["Tạo danh sách Phòng vật lý<br/>& gắn SmartLockDevice mô phỏng"]
    CreateProp --> C3["Cấu hình Chính sách Chi nhánh<br/>(Nhận/trả 12:00, đệm dọn phòng >= 30 phút)"]
    CreateProp --> C4["Cấu hình PrintTemplateConfig<br/>(Ngân hàng VietQR, MST, SepayApiKey)"]
    CreateProp --> C5["Thiết lập Bitmask RBAC 19x7<br/>& phân công nhân sự theo chi nhánh"]

    C1 --> PublishCheck{"Đủ điều kiện<br/>xuất bản B2C?"}
    C2 --> PublishCheck
    C3 --> PublishCheck
    C4 --> PublishCheck
    C5 --> PublishCheck

    PublishCheck -->|Thiếu thông tin| RejectPub["Báo rõ trường còn thiếu<br/>Giữ trạng thái nội bộ"]
    RejectPub --> CreateProp
    PublishCheck -->|Đầy đủ & Tenant Active| Ready(["Chi nhánh xuất hiện trên Cổng B2C<br/>& sẵn sàng vận hành PMS"])
```

---

## Flow 2: Đặt phòng Trực tuyến B2C (Báo giá 5 Phút -> OTP -> Giữ chỗ 15 Phút -> VietQR / SePay)

```mermaid
flowchart TD
    Start(["Khách truy cập cổng đặt phòng B2C"]) --> Search["Tìm kiếm theo tỉnh/thành, bản đồ<br/>hoặc AI Smart Search"]
    Search --> Select["Chọn chi nhánh & hạng phòng khả dụng"]
    Select --> Quote["POST /api/public/quotes/calculate<br/>Khóa báo giá tạm thời 5 phút (cọc 30%)"]

    Quote --> AuthCheck{"Đã đăng nhập &<br/>xác thực SĐT?"}
    AuthCheck -->|"Đã xác thực (đặt cho mình)"| LoggedCard["Thẻ giữ phòng tự động điền<br/>(Có tùy chọn Đặt hộ người khác)"]
    AuthCheck -->|"Khách vãng lai / chưa xác thực"| FirebaseOTP["Xác thực SĐT qua Firebase SMS OTP<br/>(Admin SDK / RS256 JWKS fallback)"]

    LoggedCard --> CreateHold["POST /api/public/bookings/hold<br/>Khóa pg_advisory_xact_lock & phân bổ phòng"]
    FirebaseOTP --> CreateHold

    CreateHold --> HoldState["Đơn PendingPayment + cấp LookupToken<br/>Thời hạn giữ chỗ đúng 15 phút (900 giây)"]
    HoldState --> RenderQR["Sinh mã VietQR theo tài khoản chi nhánh<br/>(Số tiền cọc 30% + nội dung mã đặt phòng)"]

    RenderQR --> WaitPay{"Nhận SePay Webhook<br/>trong 15 phút?"}
    WaitPay -->|"Có (POST /api/webhooks/sepay)"| VerifyHook["Kiểm tra SepayApiKey hằng thời gian<br/>& khóa chống ghi trùng giao dịch"]
    VerifyHook --> Confirmed(["Payment -> Completed<br/>Reservation -> Confirmed + đẩy SignalR & Email"])

    WaitPay -->|"Quá 15 phút chưa thanh toán"| AutoSweep(["ExpiredHoldSweepBackgroundService<br/>Tự động hủy giữ chỗ & giải phóng tồn phòng"])
```

---

## Flow 3: Nhận phòng (`Check-in`) -> Lưu trú -> Quyết toán -> Trả phòng (`Check-out`)

```mermaid
flowchart TD
    Start(["Khách đến quầy lễ tân"]) --> HasBooking{"Có đơn đặt trước?"}

    HasBooking -->|Có| Lookup["Tra cứu đơn theo mã RES-xxxxxx,<br/>họ tên hoặc số điện thoại"]
    HasBooking -->|"Không (Khách Walk-in)"| WalkIn["Tạo đơn mới (Thuê giờ / Qua đêm)<br/>Kiểm tra trùng lịch & đệm >= 30 phút"]

    Lookup --> CheckGuest["Đối chiếu hồ sơ GuestProfile<br/>(Nhận diện nhãn VIP / cảnh báo Blacklist)"]
    WalkIn --> CheckGuest

    CheckGuest --> RoomReady{"Phòng ở trạng thái Clean<br/>& đủ đệm 30 phút?"}
    RoomReady -->|Chưa| HoldWait["Chờ buồng phòng hoàn tất Clean<br/>hoặc điều chuyển phòng sạch cùng hạng"]
    RoomReady -->|Đạt| CheckIn["Nhận phòng (Check-in)<br/>Reservation -> CheckedIn | Room -> Occupied"]

    CheckIn --> IssuePin["Cấp mã PIN khóa phòng mô phỏng<br/>Ghi SmartLockAccessLog (MaskedPin)"]
    IssuePin --> BroadcastIn["Phát sự kiện qua NotificationHub"]
    BroadcastIn --> Stay["Khách lưu trú & phát sinh phụ phí/dịch vụ"]

    Stay --> CheckOutReq["Khách yêu cầu trả phòng (Check-out)"]
    CheckOutReq --> ReviewBalance{"Dư nợ còn lại<br/>Balance = 0?"}
    ReviewBalance -->|"Còn dư nợ (> 0)"| CollectDiff["Thu ngân thu phần còn lại vào CashierShift<br/>(Tiền mặt / Chuyển khoản VietQR)"]
    CollectDiff --> DoCheckOut
    ReviewBalance -->|"Đã tất toán (= 0)"| DoCheckOut["Hoàn tất trả phòng<br/>Reservation -> CheckedOut | Room -> Dirty"]

    DoCheckOut --> RevokePin["Thu hồi PIN khóa phòng cũ"]
    DoCheckOut --> SpawnHK["Tự động sinh HousekeepingTask (Pending)"]
    DoCheckOut --> IssueInv(["Phát hành Invoice (có MST + mã QR tra cứu)<br/>Tải PDF A4 & gửi Gmail SMTP"])
```

---

## Flow 4: Chu trình Điều phối Buồng phòng Thời gian thực (`Housekeeping`)

```mermaid
flowchart TD
    Trigger(["Sự kiện kích hoạt dọn phòng"]) --> Source{"Nguồn phát sinh?"}
    Source -->|"Tự động sau Check-out"| AutoTask["Tạo HousekeepingTask<br/>Status: Pending | Room: Dirty"]
    Source -->|"Quản lý tạo thủ công"| ManualTask["Tạo HousekeepingTask theo mức ưu tiên"]

    AutoTask --> ClaimMode{"Cách phân công?"}
    ManualTask --> ClaimMode

    ClaimMode -->|"Quản lý giao việc"| ManagerAssign["Gán AssignedToUserId<br/>Đẩy thông báo NotificationHub"]
    ClaimMode -->|"Nhân viên tự nhận trên di động 375px"| SelfClaim["Housekeeper bấm Nhận việc (Claimed)"]

    ManagerAssign --> StartClean["Bắt đầu dọn phòng<br/>Task -> InProgress | Room -> Cleaning<br/>Lưu StartedAtUtc"]
    SelfClaim --> StartClean

    StartClean --> FinishClean["Hoàn tất kiểm tra buồng phòng<br/>Task -> Completed | Room -> Clean<br/>Lưu CompletedAtUtc"]
    FinishClean --> NotifyDesk(["Phát sự kiện RoomStatusChanged qua NotificationHub<br/>Phòng sẵn sàng sau khi đủ đệm 30 phút"])
```

---

## Flow 5: Thanh toán Đa kênh, Ca Thu ngân & Phê duyệt Hoàn tiền (`D23`)

```mermaid
flowchart TD
    PayReq(["Phát sinh giao dịch tài chính"]) --> Channel{"Kênh giao dịch?"}

    Channel -->|"B2C / Quét mã chuyển khoản (Chính)"| VietQR["Sinh VietQR chi nhánh -> Khách chuyển khoản<br/>SePay gọi POST /api/webhooks/sepay/{propertyId}"]
    Channel -->|"Tại quầy lễ tân / thu ngân"| CounterPay["Ghi nhận Tiền mặt / Chuyển khoản<br/>Cộng dồn vào CashierShift đang Open"]
    Channel -->|"Kiểm thử tích hợp Sandbox"| VnPaySandbox["Tạo URL HMAC-SHA512 -> VNPay Sandbox<br/>Xử lý GET /api/payments/vnpay/ipn"]

    VietQR --> IdemCheck{"Kiểm tra chống ghi trùng<br/>(Idempotency / TransactionRef)"}
    CounterPay --> IdemCheck
    VnPaySandbox --> IdemCheck

    IdemCheck -->|"Giao dịch mới hợp lệ"| RecordDone["Ghi Payment -> Completed<br/>Cập nhật trạng thái Đơn & Sổ cái ca"]
    IdemCheck -->|"Đã xử lý trước đó"| IgnoreDup["Trả kết quả thành công idempotent<br/>Không cộng tiền lần 2"]

    subgraph RefundD23["Quy trình Duyệt Hoàn tiền Phân tách Thẩm quyền (D23)"]
        RReq["Yêu cầu hủy đơn / hoàn tiền theo chính sách"] --> CheckRole{"Người duyệt là Owner<br/>hoặc Property Manager?"}
        CheckRole -->|"Không (Lễ tân / Kế toán / Thu ngân)"| Block403["Từ chối 403 Forbidden (Quy tắc D23)"]
        CheckRole -->|"Đúng thẩm quyền"| LockApprove["Khóa pg_advisory_xact_lock chống duyệt kép<br/>Cập nhật Payment -> Refunded & ghi AuditLog"]
    end
```

---

## Flow 6: Tìm kiếm Thông minh & Tư vấn AI (`gemini-3.5-flash-lite` + Dự phòng)

```mermaid
flowchart TD
    Start(["Khách hoặc Quản lý gửi yêu cầu AI"]) --> Mode{"Phân hệ AI?"}

    Mode -->|"AI Smart Search (B2C)"| ParseIntent["Trích xuất địa điểm, ngày ở,<br/>số khách, ngân sách từ câu tiếng Việt"]
    Mode -->|"AI Concierge / Chat"| LoadPropCtx["Nạp thông tin tiện ích, chính sách<br/>của chi nhánh từ PostgreSQL"]
    Mode -->|"AI Dynamic Pricing (PMS)"| LoadMetrics["Tổng hợp công suất phòng,<br/>mùa vụ & lịch sử giá chi nhánh"]

    ParseIntent --> CallGemini["Gọi GeminiAiClient (gemini-3.5-flash-lite)<br/>Kiểm tra quota gói thuê bao"]
    LoadPropCtx --> CallGemini
    LoadMetrics --> CallGemini

    CallGemini --> ApiOk{"Gemini phản hồi<br/>hợp lệ?"}
    ApiOk -->|Có| GroundDB["Đối chiếu kết quả với dữ liệu thật trên DB<br/>(Không tự tạo phòng hoặc giá ảo)"]
    ApiOk -->|"Lỗi mạng / Timeout"| RuleFallback["Kích hoạt bộ xử lý dự phòng (rule-fallback)<br/>Gắn cờ isFallback: true"]

    GroundDB --> WriteLog["Ghi nhật ký AiUsageLog<br/>(ModelUsed, InputTokens, OutputTokens, DurationMs)"]
    RuleFallback --> WriteLog

    WriteLog --> Deliver(["Trả kết quả cho người dùng<br/>(Với gợi ý giá: chờ Quản lý bấm xác nhận mới áp dụng)"])
```

---

## Bảng Tổng hợp 6 Quy trình Nghiệp vụ Cốt lõi

| # | Quy trình | Tác nhân tham gia | Sự kiện kích hoạt | Đầu ra xác thực trên Hệ thống |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Đăng ký & Thiết lập Chi nhánh | Tenant Owner, SuperAdmin | Đăng ký đối tác mới | `Tenant`, `Property`, `PrintTemplateConfig`, bảng giá & xuất bản B2C |
| 2 | Đặt phòng Trực tuyến B2C | Guest, Firebase Auth, SePay | Tìm phòng & giữ chỗ | Báo giá 5 phút -> Giữ chỗ **15 phút** -> VietQR `30%` -> `Confirmed` |
| 3 | Nhận phòng - Lưu trú - Trả phòng | Lễ tân, Thu ngân, Guest | Khách nhận/trả phòng | PIN `SmartLock` mô phỏng, `HousekeepingTask` tự động, `Invoice` PDF/QR + SMTP |
| 4 | Điều phối Buồng phòng | Quản lý, Buồng phòng | Sau trả phòng / tạo tay | Chu trình `Dirty -> Cleaning -> Clean` đồng bộ tức thì qua `NotificationHub` |
| 5 | Thanh toán, Ca Thu ngân & Hoàn tiền | Guest, Thu ngân, Quản lý, SePay | Thu cọc / tất toán / hủy đơn | Đối soát không ghi trùng, chốt `CashierShift`, duyệt hoàn tiền đúng quy tắc `D23` |
| 6 | Trợ lý AI & Gợi ý Giá | Guest, Quản lý, `gemini-3.5-flash-lite` | Truy vấn ngôn ngữ tự nhiên | Kết quả bám dữ liệu DB thật, cơ chế `rule-fallback` và bản ghi `AiUsageLog` |

---

*Tài liệu này gồm 6 sơ đồ quy trình nghiệp vụ đồng bộ trực tiếp với mã nguồn Tuần 10 (`origin/main @ d88ed2b`), phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
