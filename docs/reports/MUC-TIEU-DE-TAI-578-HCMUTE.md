# MỤC TIÊU CỦA ĐỀ TÀI

**Trường:** Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh – Khoa Công nghệ Thông tin – Bộ môn Công nghệ Phần mềm  
**Mã đề tài:** 578  
**Tên đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**Giảng viên hướng dẫn:** Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  

**Nhóm sinh viên thực hiện:**

- Ngô Võ Tuấn An (`24TX810001` - Nhóm trưởng)
- Nguyễn Khôi Nguyên (`24TX810011`)
- Trần Trọng Tân (`24TX810025`)

**Kho mã nguồn GitHub:** [https://github.com/GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [https://luxustay.duckdns.org](https://luxustay.duckdns.org)

---

## 1. Bối cảnh và vấn đề cần giải quyết

Các cơ sở lưu trú vừa và nhỏ tại Việt Nam như khách sạn mini, nhà nghỉ và homestay có nhu cầu quản lý phòng, đặt phòng, khách hàng, thanh toán và hoạt động của nhân viên. Một số cơ sở vẫn sử dụng sổ sách, Excel hoặc các ứng dụng nhắn tin để theo dõi thông tin.

Khi số lượng phòng và giao dịch tăng lên hoặc doanh nghiệp mở rộng sang nhiều chi nhánh, việc quản lý bằng những phương pháp riêng lẻ có thể dẫn đến sai lệch dữ liệu, đặt trùng phòng, khó kiểm soát doanh thu và mất nhiều thời gian đối chiếu giữa các bộ phận.

Đề tài tập trung giải quyết các vấn đề:

- Đồng bộ dữ liệu đặt phòng trực tuyến và đặt phòng tại quầy.
- Quản lý đồng thời hình thức thuê phòng theo giờ và qua đêm.
- Hạn chế đặt trùng phòng khi có nhiều yêu cầu phát sinh cùng thời điểm.
- Quản lý tập trung nhiều chi nhánh nhưng vẫn bảo đảm phân quyền và cách ly dữ liệu.
- Hỗ trợ phối hợp giữa lễ tân, thu ngân và nhân viên buồng phòng.
- Kiểm soát thanh toán, công nợ, hoàn tiền và đối soát giao dịch.
- Ứng dụng trí tuệ nhân tạo nhằm hỗ trợ tìm kiếm phòng và nâng cao trải nghiệm khách hàng.

Từ những vấn đề trên, nhóm lựa chọn xây dựng một nền tảng quản lý khách sạn theo mô hình SaaS, kết hợp các nghiệp vụ vận hành nội bộ với dịch vụ đặt phòng trực tuyến trên cùng một hệ thống.

---

## 2. Mục tiêu tổng quát

Xây dựng Hotel SaaS Platform v2 (LuxeStay Cloud), nền tảng quản lý khách sạn đa chi nhánh theo mô hình phần mềm dịch vụ (Software as a Service – SaaS), hướng đến các cơ sở lưu trú vừa và nhỏ tại Việt Nam.

Hệ thống kết hợp phần mềm quản lý khách sạn (Property Management System – PMS) với cổng đặt phòng trực tuyến (B2C), sử dụng chung dữ liệu phòng trống, bảng giá và thông tin đặt phòng nhằm hạn chế đặt trùng, giảm sai sót trong quá trình vận hành và hỗ trợ quản lý tập trung.

Bên cạnh các nghiệp vụ quản lý phòng, lễ tân, buồng phòng, khách hàng, thu ngân và thanh toán, đề tài nghiên cứu ứng dụng trí tuệ nhân tạo trong tìm kiếm phòng bằng ngôn ngữ tự nhiên, hỗ trợ tư vấn khách hàng và đề xuất giá phòng.

Sản phẩm hướng đến khả năng triển khai thực nghiệm, bảo mật dữ liệu giữa các doanh nghiệp và chi nhánh, thuận tiện khi sử dụng và có khả năng mở rộng trong tương lai.

Mức độ đáp ứng mục tiêu được đánh giá thông qua kết quả kiểm thử chức năng, bảo mật, hiệu năng, các chỉ số nghiệp vụ và trải nghiệm thực tế của người dùng.

---

## 3. Mục tiêu cụ thể

### 3.1. Xây dựng nền tảng quản lý khách sạn đa chi nhánh

- Hỗ trợ nhiều doanh nghiệp và chi nhánh hoạt động trên cùng một nền tảng SaaS.
- Tổ chức dữ liệu theo mô hình doanh nghiệp (Tenant) và chi nhánh (Property).
- Quản lý hạng phòng, phòng vật lý, bảng giá, chương trình khuyến mãi và chính sách lưu trú.
- Hỗ trợ thuê phòng theo giờ và qua đêm trên cùng một lịch phòng.
- Lưu thông tin giá và chính sách tại thời điểm đặt phòng, tránh ảnh hưởng đến đơn phòng đã được ghi nhận khi bảng giá thay đổi.
- Cung cấp công cụ theo dõi và quản lý tập trung cho chủ khách sạn.

### 3.2. Phát triển cổng đặt phòng trực tuyến

- Cho phép khách hàng tìm kiếm cơ sở lưu trú theo địa điểm, thời gian, mức giá và nhu cầu sử dụng.
- Hỗ trợ xem thông tin phòng, hình ảnh, bản đồ, giá phòng và tình trạng phòng trống.
- Đồng bộ dữ liệu đặt phòng trực tuyến với hệ thống quản lý nội bộ.
- Hỗ trợ giữ phòng tạm thời trong 15 phút và giải phóng phòng khi hết thời hạn theo quy định nghiệp vụ.
- Kiểm soát các yêu cầu đặt phòng đồng thời nhằm hạn chế tình trạng đặt trùng.
- Hỗ trợ khách hàng theo dõi thông tin và trạng thái đơn đặt phòng.

### 3.3. Hỗ trợ các nghiệp vụ vận hành khách sạn

- Quản lý quy trình đặt phòng, nhận phòng, trả phòng và tình trạng lưu trú của khách hàng.
- Hỗ trợ phân công công việc, theo dõi và cập nhật trạng thái buồng phòng theo quy trình Dirty → Cleaning → Clean.
- Kiểm soát thời gian đệm dọn phòng tối thiểu 30 phút giữa hai lượt khách.
- Quản lý hồ sơ khách hàng, thông tin liên hệ, lịch sử lưu trú, trạng thái VIP và danh sách đen.
- Hỗ trợ mở ca, đóng ca thu ngân, theo dõi các khoản thu, hoàn tiền và đối soát số tiền cuối ca.
- Quản lý thông tin thiết bị khóa phòng thông minh, cấp lại và thu hồi mã PIN trong phạm vi mô phỏng phần mềm.
- Cập nhật thông báo và trạng thái nghiệp vụ theo thời gian thực thông qua SignalR, phù hợp với quyền truy cập của từng người dùng.

### 3.4. Quản lý thanh toán, hóa đơn và doanh thu

- Hỗ trợ ghi nhận thanh toán bằng tiền mặt, chuyển khoản và VietQR.
- Tích hợp SePay để tiếp nhận webhook, ghi nhận và đối soát giao dịch chuyển khoản tự động khi được cấu hình đầy đủ.
- Tích hợp VNPay trong phạm vi Sandbox và kiểm thử kỹ thuật, không xem đây là phương thức thanh toán đang cung cấp trực tiếp trên cổng B2C.
- Quản lý tiền cọc, công nợ, phí hủy và quy trình duyệt, xác nhận hoàn tiền.
- Kiểm soát các giao dịch được gửi lại hoặc thực hiện đồng thời nhằm tránh ghi nhận thanh toán và hoàn tiền trùng lặp.
- Hỗ trợ xuất hóa đơn PDF có mã QR, xem trước bản in và gửi hóa đơn qua email.
- Xây dựng Dashboard, biểu đồ doanh thu và báo cáo phục vụ việc theo dõi hoạt động kinh doanh của từng chi nhánh.

### 3.5. Ứng dụng trí tuệ nhân tạo

- Phát triển chức năng AI Smart Search, cho phép khách hàng tìm kiếm phòng bằng ngôn ngữ tự nhiên tiếng Việt.
- Phân tích nhu cầu tìm kiếm dựa trên địa điểm, thời gian lưu trú, số lượng khách và khoảng giá mong muốn.
- Sử dụng dữ liệu phòng trống và mức giá từ Backend, hạn chế việc AI cung cấp thông tin không có trong hệ thống.
- Nghiên cứu AI Concierge và AI Chat nhằm hỗ trợ tư vấn, giải đáp thắc mắc và hướng dẫn khách hàng sử dụng nền tảng.
- Phát triển AI Dynamic Pricing như một chức năng mở rộng, hỗ trợ đề xuất mức giá để người quản lý xem xét trước khi áp dụng.
- Xây dựng cơ chế xử lý dự phòng khi dịch vụ AI gặp lỗi hoặc không khả dụng.

AI đóng vai trò hỗ trợ tìm kiếm, tư vấn và đề xuất. Những quyết định liên quan đến thay đổi giá phòng, giao dịch tài chính và các thao tác quan trọng vẫn thuộc quyền của người dùng có thẩm quyền.

### 3.6. Xây dựng kiến trúc, phân quyền và bảo mật hệ thống

- Phát triển Backend bằng .NET 10 theo Clean Architecture kết hợp CQRS.
- Sử dụng PostgreSQL 17 để lưu trữ và quản lý dữ liệu nghiệp vụ.
- Xây dựng giao diện web bằng Angular 22.
- Áp dụng kiến trúc Multi-Tenant để cách ly dữ liệu giữa các doanh nghiệp và chi nhánh.
- Sử dụng Bitmask RBAC nhằm phân quyền theo chức năng và phạm vi công việc.
- Hỗ trợ xác thực người dùng bằng Email, Google OAuth và xác minh số điện thoại thông qua Firebase SMS OTP.
- Kiểm soát các giao dịch đồng thời nhằm hạn chế xung đột và sai lệch dữ liệu.
- Ghi nhật ký kiểm toán (Audit Log) đối với những thao tác quan trọng.
- Bảo vệ thông tin cá nhân, thông tin xác thực và dữ liệu nhạy cảm của khách hàng.

### 3.7. Nâng cao khả năng sử dụng và tiếp cận giao diện

- Xây dựng giao diện Responsive, hỗ trợ thao tác trên máy tính, máy tính bảng và điện thoại.
- Hỗ trợ chuyển đổi ngôn ngữ giữa tiếng Việt và tiếng Anh.
- Cung cấp chế độ giao diện sáng và tối phù hợp với nhu cầu sử dụng.
- Cải thiện độ tương phản, khả năng điều hướng bằng bàn phím, trạng thái focus và hỗ trợ trình đọc màn hình.
- Sử dụng các tiêu chí phù hợp của WCAG 2.1 AA để đánh giá khả năng tiếp cận trong phạm vi các màn hình được kiểm tra.
- Thực hiện kiểm thử chấp nhận người dùng (UAT) và khảo sát System Usability Scale (SUS) để đánh giá mức độ dễ sử dụng của sản phẩm.

### 3.8. Kiểm thử và triển khai thực nghiệm

- Xây dựng Unit Test, Integration Test và End-to-End Test cho các nghiệp vụ chính bằng xUnit, Vitest và Playwright.
- Kiểm thử khả năng phân quyền, cách ly dữ liệu giữa doanh nghiệp, chi nhánh và xử lý các giao dịch đồng thời.
- Sử dụng Bruno để kiểm tra các API theo từng luồng nghiệp vụ.
- Sử dụng k6 để đánh giá hiệu năng và khả năng chịu tải của hệ thống trong những kịch bản được xác định.
- Thiết lập quy trình CI/CD bằng GitHub Actions nhằm tự động hóa quá trình build, kiểm thử và triển khai.
- Đóng gói hệ thống bằng Docker và triển khai trên VPS để phục vụ kiểm thử, trình diễn.
- Xây dựng cơ chế giám sát, ghi log, kiểm tra tình trạng hoạt động, sao lưu và phục hồi dữ liệu.
- Tổng hợp kết quả thực nghiệm để đánh giá mức độ đáp ứng các mục tiêu đã đặt ra.

---

## 4. Các chỉ tiêu đánh giá kết quả (KPI)

Nhóm sử dụng các chỉ số định lượng và tiêu chí nghiệm thu để đánh giá hiệu quả nghiệp vụ, hiệu năng, khả năng sử dụng và chất lượng của hệ thống.

### 4.1. Chỉ tiêu nghiệp vụ và trải nghiệm người dùng

| STT | Chỉ tiêu đánh giá | Mục tiêu hướng đến | Phương pháp đánh giá |
| :---: | :--- | :--- | :--- |
| 1 | Thời gian tìm kiếm và giữ phòng trực tuyến | Không quá 3 phút | Đo thời gian từ khi người dùng bắt đầu tìm kiếm đến khi giữ phòng thành công |
| 2 | Thời gian nhận phòng hoặc trả phòng tại quầy | Không quá 2 phút cho từng nghiệp vụ | Thực hiện kịch bản Check-in và Check-out với người dùng thử nghiệm |
| 3 | Thời gian phản hồi API (P95) | Không quá 300 ms trong kịch bản tải chuẩn | Đo bằng k6, ghi nhận mức tải và điều kiện môi trường |
| 4 | Độ chính xác dữ liệu tồn phòng | Hướng đến tối thiểu 99% | Đối chiếu dữ liệu phòng trống, lịch đặt phòng và trạng thái phòng với dữ liệu đối chứng |
| 5 | Tỷ lệ hoàn thành thao tác | Tối thiểu 85% | Tính tỷ lệ nhiệm vụ được hoàn thành thành công trong quá trình UAT |
| 6 | Điểm đánh giá khả năng sử dụng SUS | Tối thiểu 68, hướng đến 80 điểm trở lên | Khảo sát SUS với ít nhất 10 người tham gia |
| 7 | Thời gian hoàn thành công việc buồng phòng | Hướng đến không quá 30 phút | Đo từ khi công việc được tạo đến khi hoàn thành trong điều kiện thử nghiệm |
| 8 | Tỷ lệ chuyển đổi đặt phòng | Hướng đến tối thiểu 60% | Đối chiếu số lượt đặt phòng được xác nhận với số phiên tìm kiếm hợp lệ |

### 4.2. Tiêu chí chất lượng và bảo mật hệ thống

| STT | Tiêu chí | Mục tiêu hướng đến |
| :---: | :--- | :--- |
| 1 | Chống đặt trùng phòng | Không phát sinh đặt trùng trong các kịch bản đồng thời được kiểm thử |
| 2 | Chống thanh toán và hoàn tiền trùng | Không ghi nhận trùng giao dịch đối với cùng một yêu cầu hợp lệ |
| 3 | Cách ly dữ liệu | Từ chối các yêu cầu truy cập trái quyền trong bộ kịch bản Cross-Tenant và Cross-Branch |
| 4 | Kiểm thử tự động | 100% bài kiểm thử thuộc phạm vi nghiệm thu phải PASS |
| 5 | Độ bao phủ kiểm thử | Hướng đến tối thiểu 70% đối với các phân hệ cốt lõi |
| 6 | Khả năng sử dụng trên thiết bị di động | Các chức năng chính hiển thị và thao tác được trên kích thước màn hình thuộc phạm vi kiểm thử |
| 7 | Độ chính xác của AI Smart Search | Giá phòng và tình trạng phòng được lấy từ dữ liệu Backend, không tự tạo thông tin ngoài hệ thống |
| 8 | Khả năng triển khai | Có môi trường VPS, quy trình CI/CD và cơ chế giám sát hoạt động |

Các chỉ tiêu trên là mục tiêu hướng đến trong quá trình thực hiện đồ án, không phải kết quả đã đạt được. Phạm vi nghiệm thu chính thức được xác định theo nội dung đã thống nhất với giảng viên hướng dẫn.

Kết quả kiểm thử trên Local, CI/CD và Staging được ghi nhận riêng. Những chỉ tiêu chưa đạt hoặc chưa có đủ điều kiện đánh giá cần được trình bày rõ trong báo cáo nghiệm thu.

---

## 5. Phạm vi và giới hạn của đề tài

Trong thời gian thực hiện đồ án, nhóm ưu tiên các nghiệp vụ quản lý khách sạn, đặt phòng trực tuyến, vận hành đa chi nhánh, thanh toán, bảo mật và ứng dụng AI hỗ trợ tìm kiếm phòng.

Những nội dung sau được giới hạn hoặc xem xét phát triển ở giai đoạn tiếp theo:

1. **Kết nối nền tảng OTA:** Chưa xây dựng chức năng đồng bộ hai chiều dữ liệu phòng trống và đơn đặt phòng với Booking.com, Agoda hoặc Traveloka.

2. **Ứng dụng di động:** Không phát triển ứng dụng riêng cho iOS và Android. Người dùng sử dụng hệ thống thông qua giao diện web Responsive.

3. **Chế độ ngoại tuyến:** Chưa hỗ trợ vận hành nghiệp vụ khi thiết bị không có kết nối Internet.

4. **Khóa phòng thông minh:** Chức năng SmartLock được thực hiện trong phạm vi mô phỏng phần mềm, chưa kết nối hoặc điều khiển thiết bị khóa cửa vật lý.

5. **Kết nối ngân hàng:** Sử dụng SePay để hỗ trợ đối soát giao dịch chuyển khoản. Không xây dựng kết nối API trực tiếp với từng ngân hàng.

6. **VNPay:** Giới hạn trong môi trường Sandbox và kiểm thử tích hợp kỹ thuật.

7. **Trí tuệ nhân tạo:** AI hỗ trợ tìm kiếm, tư vấn và đề xuất, không tự quyết định các giao dịch tài chính hoặc thay đổi giá phòng khi chưa được người có thẩm quyền xác nhận.

8. **Chức năng mở rộng:** Quản lý thuê bao SaaS, báo cáo nâng cao, AI Concierge, AI Chat, AI Dynamic Pricing và các chức năng bổ sung được triển khai theo tiến độ và phạm vi thống nhất với giảng viên hướng dẫn.

9. **Hạ tầng thực nghiệm:** Hệ thống được triển khai nhằm phục vụ kiểm thử và trình diễn đồ án. Kết quả đánh giá chưa đại diện cho khả năng vận hành thương mại ở quy mô lớn hoặc những điều kiện tải chưa được kiểm chứng.

---

## 6. Kết quả mong đợi

### 6.1. Sản phẩm phần mềm

| STT | Nhóm chức năng | Kết quả mong đợi |
| :---: | :--- | :--- |
| 1 | Nền tảng SaaS | Quản lý tập trung nhiều doanh nghiệp và chi nhánh trên cùng hệ thống |
| 2 | Quản lý khách sạn | Quản lý hạng phòng, phòng vật lý, bảng giá và chính sách lưu trú |
| 3 | Đặt phòng trực tuyến | Hỗ trợ tìm kiếm, giữ phòng và đặt phòng dựa trên dữ liệu tồn phòng dùng chung |
| 4 | Vận hành lễ tân | Hỗ trợ nhận phòng, trả phòng và cập nhật tình trạng lưu trú |
| 5 | Quản lý buồng phòng | Theo dõi tình trạng vệ sinh, phân công công việc và cập nhật tiến độ |
| 6 | Quản lý ca thu ngân | Hỗ trợ mở ca, đóng ca, ghi nhận giao dịch và đối soát tiền cuối ca |
| 7 | Quản lý khách hàng | Lưu trữ hồ sơ, lịch sử lưu trú, trạng thái VIP và danh sách đen |
| 8 | Thanh toán và hóa đơn | Hỗ trợ VietQR, SePay, thanh toán tại quầy, hóa đơn PDF và quy trình hoàn tiền |
| 9 | Khóa phòng thông minh | Quản lý thiết bị và mã PIN trong phạm vi mô phỏng |
| 10 | Dashboard và báo cáo | Cung cấp dữ liệu tổng hợp về phòng, doanh thu và hoạt động kinh doanh |
| 11 | Ứng dụng AI | Hỗ trợ tìm kiếm phòng bằng tiếng Việt dựa trên dữ liệu thực của hệ thống |
| 12 | Bảo mật và phân quyền | Cách ly dữ liệu theo Tenant, Property và quyền của từng người dùng |
| 13 | Giao diện người dùng | Hỗ trợ Responsive, đa ngôn ngữ Việt/Anh và chế độ sáng/tối |
| 14 | Thông báo thời gian thực | Cập nhật các sự kiện nghiệp vụ thông qua SignalR theo đúng phạm vi truy cập |
| 15 | Kiểm thử và triển khai | Có bộ kiểm thử tự động, quy trình CI/CD và môi trường VPS phục vụ thực nghiệm |

### 6.2. Tài liệu và kết quả đánh giá

- Tài liệu phân tích yêu cầu phần mềm (SRS).
- Tài liệu thiết kế hệ thống (SDD), bao gồm kiến trúc, cơ sở dữ liệu, API và sơ đồ triển khai.
- Tài liệu hướng dẫn cài đặt, cấu hình, sử dụng và vận hành hệ thống.
- Báo cáo kiểm thử chức năng, bảo mật và hiệu năng.
- Kết quả kiểm thử chấp nhận người dùng (UAT).
- Kết quả đo KPI nghiệp vụ và khảo sát khả năng sử dụng theo phương pháp SUS.
- Báo cáo đánh giá mức độ đáp ứng các mục tiêu, những hạn chế còn tồn tại và hướng phát triển tiếp theo.

---

## 7. Kết luận

Đề tài hướng đến xây dựng một nền tảng quản lý khách sạn đa chi nhánh có tính ứng dụng thực tiễn, phù hợp với những nghiệp vụ lưu trú phổ biến tại Việt Nam.

Việc kết hợp hệ thống PMS với cổng đặt phòng trực tuyến trên cùng nền tảng SaaS nhằm hạn chế sai lệch dữ liệu, giảm thao tác thủ công, hỗ trợ quản lý tập trung và cải thiện khả năng phối hợp giữa các bộ phận.

Thông qua quá trình thực hiện, nhóm vận dụng kiến thức về phân tích yêu cầu, kiến trúc phần mềm, lập trình, cơ sở dữ liệu, bảo mật, trí tuệ nhân tạo, kiểm thử và triển khai hệ thống vào một sản phẩm hoàn chỉnh.

Kết quả cuối cùng được đánh giá dựa trên chức năng đã triển khai, mức độ đáp ứng yêu cầu nghiệp vụ, kết quả kiểm thử thực nghiệm và trải nghiệm của người dùng.

---

**Tài liệu tham chiếu:**

- [Kho mã nguồn Hotel SaaS Platform v2](https://github.com/GinNgo/hotel-saas-v2).
- [SRS-08 – KPI nghiệp vụ và bản cam kết sản phẩm](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/srs/08-kpi-commitment.md).
- [Lộ trình triển khai hệ thống](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/implementation-phases.md).
