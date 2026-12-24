# 29. Phân công và kết quả công việc theo từng sprint

**[Đề tài 578][cong578] · Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)**  
Tên sản phẩm theo [bản cam kết][sanpham] **Hotel SaaS Platform v2 - LuxeStay Cloud**  
Giảng viên hướng dẫn **[TS. Huỳnh Xuân Phụng][gvhd]**  
Trường Đại học Công nghệ Kỹ thuật TP. Hồ Chí Minh · Khoa Công nghệ Thông tin  
Cập nhật đến ngày **24/12/2026**

## Phạm vi phụ trách

Báo cáo tổng hợp công việc của ba thành viên từ ngày 03/10 đến ngày 24/12/2026. Mỗi thành viên phụ trách một phần nghiệp vụ xuyên suốt và phối hợp kiểm tra các bước bàn giao giữa khách đặt phòng, lễ tân và thu ngân.

| Thành viên | MSSV | Trách nhiệm xuyên suốt |
|---|---|---|
| **Ngô Võ Tuấn An** · Trưởng nhóm | 24TX810001 | Thiết kế kiến trúc, tách dữ liệu theo chi nhánh, tích hợp dịch vụ, triển khai hệ thống và tổng hợp báo cáo hội đồng. |
| **Nguyễn Khôi Nguyên** | 24TX810011 | Quản lý danh mục, bảng giá, hóa đơn và báo cáo doanh thu. Đo tải tìm kiếm và chuẩn bị khảo sát trải nghiệm đặt phòng. |
| **Trần Trọng Tân** | 24TX810025 | Phát triển nghiệp vụ lễ tân, thu ngân và buồng phòng. Kiểm thử liên thông và chuẩn bị nghiệm thu với nhân viên. |

Bảng tổng hợp 11 sprint đầu của [lộ trình nhóm][lotrinh]. Mỗi khoảng ngày trong tiêu đề có liên kết tới dòng ghi thời gian của sprint. Sprint 01–10 dùng thời gian ghi trong báo cáo tuần. Ngày 02/11 xuất hiện trong cả [tuần 04][t04] và [tuần 05][t05]. Riêng tuần 06, nhóm dùng [báo cáo của Tân][tan06] để xác định ngày vì báo cáo chung gộp hai tuần 05 và 06.

Theo [kế hoạch tuần 11][kh11], sprint 11 kéo dài từ 17 đến 25/12/2026. Kết quả trong bảng được cập nhật đến [ngày 24/12][ngaycapnhat]. Lịch nộp trên [cổng trường][cong578] được tính riêng.

Trong mỗi bảng, **nhấn vào tên thành viên** để mở phần báo cáo hoặc minh chứng tương ứng. Các mã như C01, N01 và T01 là mã công việc trong kế hoạch của từng tuần.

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
| **[Nguyên][nguyen-w02]** | Lập lịch phòng cho lễ tân | Kết nối dữ liệu phòng với lưới lịch và biểu mẫu đặt tại quầy. Lễ tân có thể kiểm tra sức chứa và hiệu lực của báo giá trước khi xác nhận. |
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
| **[Tân][tan-w04]** | Cảnh báo hết hạn và xử lý hủy đơn | Gửi thông báo cho lễ tân khi còn ba phút giữ chỗ. Cho phép gia hạn một lần thêm năm phút và bổ sung cách tính phí khi khách hủy đơn. |

**Minh chứng** · [Báo cáo tuần 04][t04]

### Sprint 05 · [02–09/11][ngay05] · Xác thực tài khoản, tra cứu hóa đơn và hoàn tiền

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][an-w05]** | Xác thực khách hàng và tự động triển khai | Kết hợp xác minh email với mã OTP điện thoại, bổ sung đăng nhập Google và thiết lập quy trình đưa phiên bản mới lên máy chủ thử nghiệm. |
| **[Nguyên][nguyen-w05]** | Bổ sung mã tra cứu hóa đơn | Nhúng mã QR vào hóa đơn PDF để khách mở lại thông tin giao dịch. Lưu phương thức thanh toán ưu tiên và thêm bộ lọc cho báo cáo doanh thu. |
| **[Tân][tan-w05]** | Kiểm soát phê duyệt và chi hoàn tiền | Tách bước duyệt khỏi bước chi theo quy trình D23. Dùng khóa giao dịch để ngăn hai thu ngân cùng chi một khoản, đồng thời gửi thông báo đến đúng chi nhánh. |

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
| **[An][an-w08]** | Tích hợp Gemini và ổn định máy chủ | Kết nối tính năng gợi ý phòng với Gemini. Sửa lỗi thu thập chỉ số trên máy chủ và che dữ liệu nhạy cảm trong nhật ký yêu cầu. |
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
| **[Nguyên][nguyen-w10]** | Tối ưu API danh mục tỉnh | Lưu đệm danh mục tỉnh để giảm thời gian xử lý mỗi yêu cầu. Trong hai lần đo đối chứng ở mức 100 người dùng ảo, p99 giảm từ 510,54 ms xuống 213,66 ms, đạt ngưỡng dưới 400 ms. |
| **[Tân][tan-w10]** | Kiểm tra lại quy trình tại quầy | Điều chỉnh ca kiểm thử nhận phòng để giờ chạy không làm sai kết quả. Chuẩn bị 29 tình huống cho lễ tân, thu ngân và buồng phòng. |

**Minh chứng** · [Báo cáo tuần 10][t10] · [Số đo k6 trước và sau tối ưu][k6] · [Kết quả chạy lại 17/17 kịch bản ngày 17/12][e2e]

### Sprint 11 · [17–25/12][ngay11] · Giám sát vận hành và chuẩn bị nghiệm thu

| Thành viên | Nhiệm vụ | Kết quả thực hiện |
|---|---|---|
| **[An][giamsat]** | Tích hợp bản phát hành và đối chiếu lỗi | Bổ sung [cảnh báo HTTP][canhbao] và kiểm tra quyền xem màn hình giám sát. Tích hợp [lịch sử trò chuyện, hỗ trợ khách và bàn giao ca][hotro] vào bản phát hành ngày 24/12. |
| **[Nguyên][nguyen11]** | Kiểm tra giao diện và chuẩn bị đo trải nghiệm | Sửa nhãn liên kết giám sát và chạy lại 11/11 ca kiểm thử bố cục quản trị trên máy cá nhân. Bàn giao [bảng đo thời gian tìm và giữ phòng][mau] cùng [phiếu khảo sát SUS][khaosat]. |
| **[Tân][tan11]** | Diễn tập và đối chiếu tồn phòng | [Diễn tập tự động][tapduot] 29 tình huống gồm 9 ca lễ tân, 11 ca thu ngân và 9 ca buồng phòng. Đối chiếu dữ liệu tồn phòng và khoảng đệm 30 phút dành cho dọn phòng. |

**Minh chứng** · [Kế hoạch tuần 11][kh11] · [Kiểm thử trang giám sát][giamsat] · [Báo cáo của Nguyên][nguyen11] · [Báo cáo của Tân][tan11] · [Biên bản tồn phòng][tonphong]

## Phối hợp và bàn giao đến ngày 24/12

Có thể đối chiếu phần việc của cả ba thành viên qua luồng giữ chỗ. Nguyên duy trì ngày ở và giá phòng khi khách chuyển trang. An xử lý bước xác thực bằng OTP. Khi có mã giữ chỗ, phần giao diện do Tân phụ trách hiển thị thời gian còn lại và cho phép khách tra cứu trạng thái đơn.

| Nội dung | Kết quả và trách nhiệm còn lại |
|---|---|
| Bản chạy thử | Nhóm hợp nhất mã nguồn tại [PR #93][pr93]. [Kiểm thử tự động][ci] và [triển khai lên máy chủ][cd] đều thành công ngày 24/12. |
| Báo cáo hội đồng | Theo [phân công viết báo cáo][phancong], An tổng hợp các chương và đối chiếu minh chứng. Nguyên viết phần hiệu năng, giao diện và phương pháp phân tích khảo sát. Tân tổng hợp nghiệp vụ vận hành, kiểm thử và tồn phòng. |
| Nghiệm thu với người dùng | Tân chuẩn bị kịch bản thao tác tại quầy. Nguyên phối hợp đo thời gian đặt phòng và thu phiếu khảo sát. Nhóm đã có [biểu mẫu nghiệm thu][uat] và đang chờ dữ liệu thực tế để tính thời gian thao tác và điểm dễ sử dụng (SUS). |

Trong [bảng theo dõi 19 chỉ số][chiso], nhóm tách kết quả kiểm thử tự động khỏi số đo của người dùng. Điểm SUS sẽ được tính khi nhóm thu đủ tối thiểu 10 phiếu hợp lệ.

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
