# 29. Phân công và kết quả công việc theo từng sprint

**[Đề tài 578][cong578] · Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)**  
Tên sản phẩm theo [bản cam kết][sanpham] **Hotel SaaS Platform v2 - LuxeStay Cloud**  
Giảng viên hướng dẫn **[Huỳnh Xuân Phụng][gvhd]**\
Trường Đại học Công nghệ Kỹ thuật TP. Hồ Chí Minh · Khoa Công nghệ Thông tin  
Cập nhật đến ngày **25/12/2026**

## Phạm vi phụ trách

Ba thành viên thực hiện các nhiệm vụ dưới đây theo [lộ trình nhóm][lotrinh]. Báo cáo tổng hợp kết quả của 11 sprint từ ngày 03/10/2026 đến hết ngày 25/12/2026.

| Thành viên | MSSV | Trách nhiệm xuyên suốt |
|---|---|---|
| **Ngô Võ Tuấn An** · Trưởng nhóm | 24TX810001 | Thiết kế kiến trúc, tách dữ liệu theo chi nhánh, tích hợp dịch vụ, triển khai hệ thống và tổng hợp báo cáo hội đồng. |
| **Nguyễn Khôi Nguyên** | 24TX810011 | Quản lý danh mục, bảng giá, hóa đơn và báo cáo doanh thu. Đo tải tìm kiếm và chuẩn bị khảo sát trải nghiệm đặt phòng. |
| **Trần Trọng Tân** | 24TX810025 | Phát triển nghiệp vụ lễ tân, thu ngân và buồng phòng. Kiểm thử liên thông và chuẩn bị nghiệm thu với nhân viên. |

Thời gian của các sprint 01–10 lấy theo báo cáo tuần. Ngày 02/11 xuất hiện trong cả [tuần 04][t04] và [tuần 05][t05]. Riêng sprint 06 dùng mốc trong [báo cáo của Tân][tan06] vì báo cáo nhóm gộp hai tuần 05 và 06.

Sprint 11 diễn ra từ ngày 17 đến 25/12/2026 theo [kế hoạch][kh11]. [Báo cáo nhóm][ky11] ghi công việc đến ngày 25/12. Nhóm giữ các mốc kiểm thử riêng của từng thành viên để đối chiếu.

Nhấn vào **tên thành viên** để xem minh chứng cho từng nhiệm vụ hoặc **khoảng ngày** để đối chiếu lịch sprint. C01, N01 và T01 là mã công việc trong kế hoạch tuần.

## Công việc và kết quả theo tuần

### Sprint 01 · [03–10/10][ngay01] · Nền tảng và danh mục phòng

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w01]** | Thiết lập kiến trúc và quyền truy cập | Tổ chức mã nguồn .NET thành bốn tầng. Khi nhân viên đăng nhập hoặc chuyển chi nhánh, hệ thống xác định quyền và giới hạn dữ liệu theo đơn vị đang chọn. |
| **[Nguyên][nguyen-w01]** | Quản lý hạng phòng, phòng và giá | Xây dựng màn hình thêm, sửa, tìm kiếm và phân trang. Mỗi hạng phòng có lịch sử giá theo thời gian áp dụng để nhân viên tra cứu đúng kỳ. |
| **[Tân][tan-w01]** | Theo dõi tình trạng buồng phòng | Quy định các bước chuyển trạng thái và kiểm tra trạng thái cũ trước khi lưu. Nếu hai nhân viên sửa cùng một phòng, hệ thống phát hiện xung đột. |

**Minh chứng** · [Báo cáo tuần 01][t01]

### Sprint 02 · [12–18/10][ngay02] · Đặt phòng trực tuyến và tại quầy

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w02]** | Xây dựng cổng đặt phòng cho khách | Tách trang tìm phòng khỏi giao diện quản trị. Khách có thể tìm cơ sở theo địa danh hoặc khoảng cách từ vị trí của mình. |
| **[Nguyên][nguyen-w02]** | Lập lịch phòng cho lễ tân | Lễ tân xem phòng trống trên lưới lịch và lập đơn tại quầy. Khi lễ tân đổi hạng phòng, thời gian lưu trú hoặc số khách, hệ thống tính lại giá dự kiến. |
| **[Tân][tan-w02]** | Xử lý nhận phòng, thu tiền và trả phòng | Ghi nhận khoản thu bằng tiền mặt hoặc chuyển khoản. Khi trả phòng, hệ thống kiểm tra số dư trên bảng kê để lễ tân xử lý khoản còn thiếu. |

**Minh chứng** · [Báo cáo tuần 02][t02]

### Sprint 03 · [19–25/10][ngay03] · Từ kết quả tìm kiếm đến mã giữ phòng

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w03]** | C01–C03 · Thống nhất dữ liệu thử nghiệm | Đưa PostgreSQL lên máy chủ dùng chung và nạp danh mục 34 tỉnh, thành. Ba thành viên có thể đối chiếu cùng một cơ sở khi kiểm tra hành trình đặt phòng. |
| **[Nguyên][nguyen-w03]** | N01–N04 · Giữ điều kiện tìm kiếm | Giữ lại ngày ở và bộ lọc khi khách mở trang chi tiết rồi quay về danh sách. Đối chiếu giá hiển thị với dữ liệu phòng trống của đúng cơ sở. |
| **[Tân][tan-w03]** | T01–T05 · Giữ chỗ và tra cứu đơn | Hiển thị thời gian giữ phòng còn lại trong 15 phút. Khách tra cứu bằng mã riêng, xem trạng thái đơn và thông tin cá nhân đã được che bớt. |

**Minh chứng** · [Kế hoạch và mã công việc][kh03] · [Báo cáo tuần 03][t03]

### Sprint 04 · [26/10–02/11][ngay04] · Thanh toán, xuất chứng từ và hủy đơn

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w04]** | Kết nối VNPay Sandbox | Kiểm tra chữ ký trên thông báo thanh toán gửi về máy chủ. Khi cổng xác nhận giao dịch hợp lệ, hệ thống cập nhật trạng thái đơn đặt phòng. |
| **[Nguyên][nguyen-w04]** | Xuất báo cáo và hóa đơn | Tạo bảng kê doanh thu, đơn đặt phòng trong Excel và hóa đơn PDF có chi tiết dịch vụ. Giới hạn số liệu xuất theo phạm vi nhân viên được phép xem. |
| **[Tân][tan-w04]** | Cảnh báo hết hạn giữ phòng và xử lý hủy đơn | Trang giữ phòng hiển thị cảnh báo khi còn tối đa ba phút. Khách có thể gia hạn một lần thêm năm phút và xem trước phí hủy đơn. |

**Minh chứng** · [Báo cáo tuần 04][t04]

### Sprint 05 · [02–09/11][ngay05] · Xác thực tài khoản, tra cứu đơn từ hóa đơn và hoàn tiền

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w05]** | Xác thực tài khoản và tự động triển khai | Khách xác thực số điện thoại bằng OTP trước khi giữ phòng. Tài khoản nhân viên cần có email hoặc số điện thoại đã xác thực để đăng nhập. An bổ sung đăng nhập Google và tự động hóa việc triển khai lên máy chủ thử nghiệm. |
| **[Nguyên][nguyen-w05]** | Tra cứu đơn đặt phòng từ hóa đơn | Khách quét mã QR trên hóa đơn PDF để xem thông tin và trạng thái đơn đặt phòng. Hệ thống lưu phương thức thanh toán khách chọn và cho phép lọc doanh thu theo kỳ và loại phòng. |
| **[Tân][tan-w05]** | Kiểm soát duyệt và chi hoàn tiền theo quy trình D23 | Tách bước duyệt khỏi bước chi và gửi thông báo theo chi nhánh. Khi nhóm mô phỏng hai thu ngân cùng xác nhận chi cho một hồ sơ, hệ thống chỉ ghi nhận một lần. |

**Minh chứng** · [Báo cáo tuần 05][t05]

### Sprint 06 · [10–18/11][ngay06] · Giám sát và kiểm tra dữ liệu giữa các chi nhánh

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w06]** | Theo dõi hệ thống trên máy chủ | Cấu hình Prometheus để thu thập chỉ số, Loki để lưu nhật ký và Grafana để theo dõi. Nhóm có thể tra cứu tình trạng máy chủ khi kiểm tra giao dịch. |
| **[Nguyên][nguyen-w06]** | Kiểm tra số liệu báo cáo và chuẩn bị thử tải | Bổ sung kiểm tra quyền xem báo cáo, loại bỏ số liệu giả và cấu hình kịch bản k6 cho kết nối thời gian thực SignalR và thông báo thanh toán VNPay. |
| **[Tân][tan-w06]** | Kiểm thử cách ly chi nhánh | Viết bảy ca kiểm thử qua HTTP để kiểm tra quyền truy cập. Kiểm tra xem nhân viên có đọc hoặc thay đổi được dữ liệu ngoài chi nhánh được phân quyền hay không. |

**Minh chứng** · [Báo cáo gộp tuần 05–06][t06] · [Mốc thời gian và bảy ca kiểm thử][tan06]

### Sprint 07 · [19–24/11][ngay07] · Phân quyền báo cáo và rà soát quy trình tại quầy

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w07]** | Rà soát quyền và kết nối SePay | Bảo vệ mã làm mới phiên đăng nhập, rà soát truy cập theo chi nhánh và tiếp nhận thông báo giao dịch chuyển khoản từ SePay. |
| **[Nguyên][nguyen-w07]** | Kiểm tra quyền xem báo cáo toàn chuỗi | Từ chối yêu cầu thiếu thông tin chi nhánh hoặc quyền xem báo cáo cấp doanh nghiệp. Chuẩn hóa ba mức tải cho các kịch bản k6. |
| **[Tân][tan-w07]** | Đối chiếu 19 chức năng với sáu vai trò | Lập ma trận phân quyền. Ghi nhận bảng buồng phòng còn cập nhật theo chu kỳ và hồ sơ khách chưa xử lý đủ trường hợp thiếu số điện thoại. Chuyển hai việc sang sprint 08. |

**Minh chứng** · [Báo cáo tuần 07 và phần việc chuyển tiếp][t07]

### Sprint 08 · [25–30/11][ngay08] · Gợi ý phòng, mô phỏng tìm kiếm và cập nhật buồng phòng

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w08]** | Tích hợp Gemini và ổn định máy chủ | Viết mã gợi ý phòng bằng Gemini, sửa lỗi thu thập chỉ số và che dữ liệu nhạy cảm trong nhật ký. Nhóm chuyển việc cấu hình khóa API và kiểm tra tính năng trên máy chủ thử nghiệm sang sprint 09. |
| **[Nguyên][nguyen-w08]** | Xây dựng kịch bản tìm phòng bằng k6 | Mô phỏng tìm kiếm tại 34 tỉnh, thành với ngày nhận phòng, ngày trả phòng, số khách và khoảng giá. Chuẩn bị hai mức tải chính cho lần đo tuần sau. |
| **[Tân][tan-w08]** | Xử lý hai vấn đề từ sprint 07 | Kết nối bảng buồng phòng với SignalR để nhân viên nhận thay đổi ngay. Bổ sung xử lý hồ sơ khách thiếu số điện thoại và kiểm tra các luồng chính bằng Playwright. |

**Minh chứng** · [Báo cáo tuần 08][t08]

### Sprint 09 · [01–09/12][ngay09] · Bản đồ, thử tải tìm kiếm và quản lý ca

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w09]** | Cải thiện tìm kiếm trên bản đồ | Bổ sung bộ lọc bán kính, bản đồ và giao diện đa ngôn ngữ. Loại các cơ sở dùng riêng cho thử tải khỏi kết quả mà khách nhìn thấy. |
| **[Nguyên][nguyen-w09]** | Đo hiệu năng và trực quan hóa doanh thu | Bổ sung biểu đồ doanh thu và màn hình gợi ý giá. Thử tải với 50 người dùng ảo đạt yêu cầu. Trong lần chạy ngày 05/12 với 100 người dùng ảo, thời gian phản hồi ở phân vị 99 (p99) của API danh mục tỉnh là 488,31 ms, vượt ngưỡng 400 ms. |
| **[Tân][tan-w09]** | Mở rộng nghiệp vụ lưu trú | Bổ sung quản lý ca thu ngân và hồ sơ khách. Mô phỏng khóa phòng để kiểm tra việc cấp mã mở cửa trong thời gian lưu trú. |

**Minh chứng** · [Báo cáo tuần 09 và kết quả thử tải][t09]

### Sprint 10 · [10–16/12][ngay10] · Khắc phục lỗi giữ chỗ và kiểm thử lại

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w10]** | Khắc phục lỗi sau xác thực OTP | Tìm ra nguyên nhân khách đã xác thực nhưng chưa nhận mã giữ phòng. Sửa cấu hình Firebase trên máy chủ và kiểm tra lại thao tác đặt phòng. |
| **[Nguyên][nguyen-w10]** | Tối ưu API danh mục tỉnh | Ngày 12/12, với 100 người dùng ảo, p99 giảm từ 510,54 ms xuống 213,66 ms sau khi bổ sung bộ nhớ đệm. Khi [nhóm đo lại ngày 17/12][do17], p99 là 446,82 ms, vượt ngưỡng 400 ms. |
| **[Tân][tan-w10]** | Kiểm tra lại quy trình tại quầy | Điều chỉnh ca kiểm thử nhận phòng để giờ chạy không làm sai kết quả. Chuẩn bị 29 tình huống cho lễ tân, thu ngân và buồng phòng. |

**Minh chứng** · [Báo cáo tuần 10][t10] · [Số đo k6 trước và sau tối ưu][k6] · [Kết quả chạy lại 17/17 kịch bản ngày 17/12][e2e]

### Sprint 11 · [17–25/12][ngay11] · Giám sát vận hành và chuẩn bị nghiệm thu

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w11]** | Kiểm tra hệ thống giám sát và tồn phòng | Ngày 17/12, An kiểm tra quyền truy cập và chạy thành công [19/19 kịch bản Playwright][giamsat] trên bản `2db3912`. An xác nhận [47/47 cơ sở][dem17] đặt thời gian đệm dọn phòng 30 phút. An cũng bổ sung [cảnh báo HTTP][canhbao]. |
| **[Nguyên][nguyen-w11]** | Sửa nhãn liên kết giám sát và chuẩn bị khảo sát | Sau khi sửa nhãn, Nguyên chạy lại bộ kiểm thử bố cục quản trị trên máy cá nhân và [đạt 11/11 ca][nhan11]. Trang giám sát còn chờ quét lại trên máy chủ thử nghiệm. Nguyên chuẩn bị [bảng đo thời gian tìm và giữ phòng][mau] và [phiếu khảo sát SUS][khaosat]. |
| **[Tân][tan-w11]** | Diễn tập nghiệp vụ và kiểm tra lại tồn phòng | Ngày 22/12, Tân [kiểm tra lại tồn phòng][dem22] và xác nhận 48/48 cơ sở đặt thời gian đệm 30 phút. Trên máy cá nhân, [29/29 ca kiểm thử tự động][tapduot] đều đạt, gồm 9 ca lễ tân, 11 ca thu ngân và 9 ca buồng phòng. |

**Minh chứng** · [Báo cáo nhóm ngày 25/12][t11] · [Báo cáo của Tân ngày 22/12][tan11] · [Báo cáo của Nguyên ngày 24/12][nguyen11] · [Biên bản đối chiếu tồn phòng][tonphong]

### Kiểm tra bổ sung ngày 25/12

Nhóm tích hợp [bản phát hành qua PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98). Nguyên đã chuẩn bị [bảng đo thời gian](https://github.com/GinNgo/hotel-saas-v2/commit/698d105) và [phiếu khảo sát](https://github.com/GinNgo/hotel-saas-v2/commit/378b83d). Tân ghi lại [kết quả diễn tập trên máy cá nhân](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b). Trong lượt kiểm tra tự động bổ sung trên Staging, [28/29 ca đạt](../uat/STAGING-ROLE-HANDOFF-WEEK11-578.md). Ca REC-07 còn thiếu cảnh báo khách ở bước nhận phòng. Nhóm chưa ghi nhận người tham gia trực tiếp.

## Phối hợp và bàn giao đến ngày 24/12

Có thể đối chiếu phần việc của cả ba thành viên qua luồng giữ chỗ. Nguyên duy trì ngày ở và giá phòng khi khách chuyển trang. An xử lý bước xác thực bằng OTP. Khi có mã giữ chỗ, phần giao diện do Tân phụ trách hiển thị thời gian còn lại và cho phép khách tra cứu trạng thái đơn.

| Nội dung | Kết quả và trách nhiệm còn lại |
|---|---|
| Bản chạy thử | An tích hợp [lịch sử trò chuyện, hỗ trợ khách và bàn giao ca][hotro]. Ngày 24/12, nhóm hợp nhất [PR #93][pr93]. Cả [kiểm thử tự động][ci] và [triển khai lên máy chủ][cd] đều thành công trên bản `8356a94b`. |
| Báo cáo hội đồng | Theo [phân công][phancong], An tổng hợp các chương và đối chiếu minh chứng. Nguyên [đã gửi đủ 7 mục][giaonhan] về kỹ thuật và phương pháp phân tích khảo sát. Tân [đã soạn phần vận hành, kiểm thử và tồn phòng][banthao]. |
| Nghiệm thu với người dùng | Tân chuẩn bị công cụ bấm giờ và kịch bản cho lễ tân, thu ngân và nhân viên buồng phòng. Nguyên chuẩn bị đo thời gian đặt phòng và thu phiếu khảo sát. [Biên bản ngày 22/12][uat] ghi nhận chưa có người dùng thực hiện 29 ca nghiệm thu. Nhóm chưa có số đo thời gian hay phiếu SUS hợp lệ. |

Nhóm theo dõi riêng kiểm thử tự động và nghiệm thu với người dùng trong [bảng 19 chỉ số][chiso]. Đến [ngày 24/12][tinhtrang], nhóm vẫn đang chờ dữ liệu thực tế. Để tính điểm khả dụng (SUS), nhóm cần ít nhất 10 phiếu hợp lệ.

[lotrinh]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/ROADMAP-CHI-TIET-3-THANH-VIEN.md
[phancong]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/PHAN-CONG-HOI-DONG-TUAN-11.md
[chiso]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md
[t01]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md
[t02]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md
[t03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md
[t04]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md
[t05]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md
[t06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md
[t07]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md
[t08]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md
[t09]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md
[t10]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md
[kh03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/KE-HOACH-CHI-TIET-TUAN-3.md
[kh11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md
[tan06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-6-TRAN-TRONG-TAN-24TX810025.md
[k6]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md
[e2e]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md
[giamsat]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md
[nguyen11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md
[tan11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md
[tonphong]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md
[uat]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md
[pr93]: https://github.com/GinNgo/hotel-saas-v2/pull/93
[ci]: https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913213
[cd]: https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913144
[hotro]: https://github.com/GinNgo/hotel-saas-v2/commit/950eaf650c7eb3baccd23a1d1f177a823e3ae6a9
[canhbao]: https://github.com/GinNgo/hotel-saas-v2/commit/38e537b5624095093208354e05adfa22125fb07d
[mau]: https://github.com/GinNgo/hotel-saas-v2/commit/698d1059683513b4f9ae2b16416ce639677bd0c2
[khaosat]: https://github.com/GinNgo/hotel-saas-v2/commit/378b83dc11ed7b72892d7bbdf31b569def9e3b58
[tapduot]: https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80bf543830ff4854b780088d5d050574886f
[an-w01]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L28-L34
[nguyen-w01]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L36-L41
[tan-w01]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L43-L48
[an-w02]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L34-L46
[nguyen-w02]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L50-L63
[tan-w02]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L67-L79
[an-w03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L52-L66
[nguyen-w03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L70-L83
[tan-w03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L87-L102
[an-w04]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L34-L50
[nguyen-w04]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L54-L65
[tan-w04]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L69-L82
[an-w05]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L42-L58
[nguyen-w05]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L62-L72
[tan-w05]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L76-L88
[an-w06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L19-L23
[nguyen-w06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L25-L28
[tan-w06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-6-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L30-L33
[an-w07]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md?plain=1#L116-L126
[nguyen-w07]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md?plain=1#L128-L136
[tan-w07]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md?plain=1#L138-L148
[an-w08]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md?plain=1#L72-L115
[nguyen-w08]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md?plain=1#L117-L158
[tan-w08]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md?plain=1#L160-L254
[an-w09]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md?plain=1#L82-L158
[nguyen-w09]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md?plain=1#L162-L257
[tan-w09]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md?plain=1#L261-L409
[an-w10]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md?plain=1#L67-L130
[nguyen-w10]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md?plain=1#L132-L160
[tan-w10]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md?plain=1#L162-L208
[cong578]: https://projects-fit.hcmute.edu.vn/?view=student-mytopic&topic=578
[gvhd]: https://fit.hcmute.edu.vn/bai-viet/giang-vien-bo-mon-cong-nghe-phan-mem
[ngay01]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L11
[ngay02]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L13
[ngay03]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L13
[ngay04]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-4-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L14
[ngay05]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-NOP-TUAN-5-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L14
[ngay06]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-6-TRAN-TRONG-TAN-24TX810025.md?plain=1#L17
[ngay07]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md?plain=1#L8
[ngay08]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md?plain=1#L8
[ngay09]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md?plain=1#L8
[ngay10]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md?plain=1#L8
[ngay11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/KE-HOACH-CHI-TIET-TUAN-11.md?plain=1#L13
[sanpham]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md?plain=1#L5
[ngaycapnhat]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md?plain=1#L5
[t11]: https://github.com/GinNgo/hotel-saas-v2/blob/0b9d1b0eaa4886495066cff315a9864ade4efafc/docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md
[ky11]: https://github.com/GinNgo/hotel-saas-v2/blob/0b9d1b0eaa4886495066cff315a9864ade4efafc/docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md
[an-w11]: https://github.com/GinNgo/hotel-saas-v2/blob/0b9d1b0eaa4886495066cff315a9864ade4efafc/docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md
[nguyen-w11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md?plain=1#L8-L17
[tan-w11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md?plain=1#L103-L123
[do17]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md?plain=1#L138-L142
[giaonhan]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/team/PHAN-CONG-HOI-DONG-TUAN-11.md?plain=1#L7-L13
[dem17]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md?plain=1#L12-L19
[dem22]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md?plain=1#L99-L116
[nhan11]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md?plain=1#L31-L45
[banthao]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md?plain=1#L208
[tinhtrang]: https://github.com/GinNgo/hotel-saas-v2/blob/8356a94be36d06faecc185f1795726a07601d752/docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md?plain=1#L8-L10
