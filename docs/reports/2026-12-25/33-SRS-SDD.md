# 33. Đặc tả yêu cầu và thiết kế hệ thống

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:33 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

Nhóm đặc tả **73 ca sử dụng** cho 15 nhóm nghiệp vụ, với 175 tiêu chí cần kiểm tra. Mỗi ca có một sơ đồ hoạt động, một sơ đồ tuần tự và một ca kiểm thử nghiệp vụ tương ứng. Mốc lập sơ đồ là [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99). Bảng liên kết dưới đây cho phép đi từ yêu cầu đến mã xử lý, điều kiện kiểm tra và ngoại lệ.

- [Ma trận 73 ca sử dụng và đường dẫn đến mã](33A-Truy-vet.md)
- [Danh mục 198 sơ đồ và mã PlantUML](33B-So-do.md)
- [Điều kiện, thao tác và tiêu chí kiểm tra của 73 ca](35A-Ca-nghiep-vu.md)

## 1. Nhu cầu và ràng buộc

Khách cần tìm phòng đúng ngày, biết tổng giá trước khi giữ chỗ và tra cứu trạng thái sau khi thanh toán. Trong cùng thời gian đó, lễ tân có thể nhận một yêu cầu tại quầy cho chính phòng khách đang xem. Hệ thống phải kiểm tra lại lịch trước khi ghi đơn. Kết quả tìm kiếm trước đó chỉ cho biết tình trạng phòng tại thời điểm tra cứu.

| Tác nhân | Yêu cầu | Tình huống phải kiểm tra |
|---|---|---|
| Khách đặt trực tuyến | Tìm kiếm, xem giá, xác thực số điện thoại, giữ phòng và theo dõi đơn | Giá thay đổi, mã xác thực sai, yêu cầu gửi lặp hoặc lượt giữ đã quá hạn. |
| Lễ tân và buồng phòng | Nhận phòng, trả phòng, tạo việc dọn và cập nhật trạng thái phòng | Phòng còn khách, phòng chưa dọn hoặc còn trong khoảng đệm. |
| Thu ngân và người duyệt | Ghi nhận thu tiền, đối soát, xử lý hoàn và xuất hóa đơn | Thông báo giao dịch lặp, thao tác hoàn đồng thời, đổi lịch làm thay đổi giảm giá. |
| Chủ cơ sở và quản trị viên | Quản lý phòng, giá, nhân sự và quyền theo phạm vi | Người dùng có vai trò hợp lệ ở cơ sở A nhưng truy cập dữ liệu cơ sở B. |

Nhóm dùng [đặc tả quy trình](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/04-business-processes.md), [quy tắc nghiệp vụ](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs/05-business-rules.md) và [cam kết 19 chỉ số](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) để xác định kết quả cần đạt. Trong đó, nhóm đo thời gian thao tác của khách riêng với độ trễ của API.

## 2. Kiến trúc xử lý

```mermaid
flowchart LR
  G["Khách đặt phòng"] --> W["Giao diện Angular"]
  E["Nhân viên cơ sở"] --> W
  W --> A["Web API .NET"]
  A --> C["Xác thực và kiểm tra quyền"]
  C --> H["Bộ xử lý nghiệp vụ"]
  H --> D["Mô hình miền"]
  H --> I["Hạ tầng và EF Core"]
  I --> P[("PostgreSQL")]
  I --> F["Xác thực số điện thoại"]
  S["SePay"] --> A
```

Giao diện gửi yêu cầu qua dịch vụ HTTP. Máy chủ xác định danh tính và phạm vi được phép trước khi truy cập dữ liệu nội bộ. Truy vấn đọc trả về dữ liệu phù hợp với quyền. Các lệnh thay đổi lịch phòng hoặc số tiền phải kiểm tra điều kiện nghiệp vụ ngay trước khi lưu. Phần [thiết kế phân quyền](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/05-rbac-design.md) mô tả vai trò và quyền. Phần [mô hình dữ liệu](https://github.com/GinNgo/hotel-saas-v2/blob/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd/01-erd.md) mô tả quan hệ lưu trữ.

## 3. Trường hợp giữ chỗ UC-44

```mermaid
sequenceDiagram
    actor K as Khách
    participant U as Giao diện
    participant F as Firebase
    participant H as Máy chủ
    participant P as PostgreSQL
    K->>U: Nhập thông tin và mã OTP
    U->>F: Xác thực số điện thoại
    F-->>U: Trả kết quả xác thực
    U->>H: Gửi yêu cầu giữ phòng
    H->>F: Kiểm tra thông tin xác thực
    alt Xác thực không hợp lệ
        H-->>U: Từ chối yêu cầu
    else Đúng số điện thoại
        H->>P: Chọn phòng, khóa dòng và đọc lại lịch
        P-->>H: Trả lịch mới nhất
        H->>H: Kiểm tra trùng lịch và tính lại giá
        alt Phòng đã bận hoặc giá không khớp
            H->>P: Hoàn tác giao dịch
            H-->>U: Yêu cầu chọn lại
        else Đủ điều kiện
            H->>P: Lưu đơn chờ thanh toán
            H-->>U: Mã đơn và hạn giữ 15 phút
        end
    end
```

Sơ đồ mô tả một lần giữ mới. Nếu trình duyệt gửi lại cùng khóa và dữ liệu phù hợp, máy chủ có thể trả về đơn đã tạo. Muốn kiểm tra chống đặt trùng, cần dùng **hai yêu cầu độc lập** cùng nhắm tới phòng cuối, sau đó đối chiếu số đơn có hiệu lực. Thực hiện một lần gửi lặp cùng khóa chỉ kiểm tra khả năng xử lý yêu cầu lặp.

Xem [hoạt động AD-44](33B-So-do.md#ad-44), [tuần tự SD-44](33B-So-do.md#sd-44) và [ca thử tương ứng](35A-Ca-nghiep-vu.md#tc-44).

## 4. Thay đổi sau khi lập sơ đồ

| Phiên bản | Thay đổi | Cách đối chiếu |
|---|---|---|
| [2da218d](https://github.com/GinNgo/hotel-saas-v2/commit/2da218d67a10d17537abf6cf5b62b19b8d3043a5) | Lưu cơ sở trong phiên và so sánh tối đa ba cơ sở. | Lưu bốn cơ sở khác nhau. Bỏ chọn một cơ sở, chọn cơ sở thứ tư và kiểm tra bảng vẫn có ba cột. |
| [9dc57ab](https://github.com/GinNgo/hotel-saas-v2/commit/9dc57ab927f411676327dc1dba55ceaad1aa8657) | Tính lại số đêm đủ điều kiện hưởng ưu đãi khi đổi lịch. | Đổi kỳ lưu trú qua ngày hết hạn ưu đãi, so tiền từng đêm và tổng cuối. |
| [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Hiển thị riêng ưu đãi, điểm quy đổi và giảm khác trên hóa đơn. | Đối chiếu dòng giảm và tổng tiền để phát hiện trường hợp trừ hai lần. |

Hai nhánh về giao diện và nghiệm thu có thay đổi riêng. Trước khi kiểm tra mã QR, cần xác minh bản triển khai, môi trường và chế độ thanh toán mô phỏng. Các kết quả thử trên phiên bản trước chỉ có hiệu lực trong phạm vi đã đo.

## 5. Tài liệu gốc

- [Tám tài liệu SRS](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/srs) bao gồm khảo sát thị trường, tác nhân, câu chuyện người dùng, quy trình, quy tắc, từ điển dữ liệu, yêu cầu phi chức năng và chỉ số.
- [Mười tài liệu SDD](https://github.com/GinNgo/hotel-saas-v2/tree/ccedbb99a96e36a97254b9259399adf28b11ae99/docs/sdd) mô tả mô hình dữ liệu, kiến trúc, sơ đồ C4, luồng tuần tự, phân quyền, API, giao diện, triển khai, bảo mật và thanh toán.

---

[Danh mục báo cáo ngày 25/12](README.md)
