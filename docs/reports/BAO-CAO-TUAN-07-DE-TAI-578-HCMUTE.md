**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 07 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 19/11/2026 – 24/11/2026 *(kèm đối soát khắc phục 3 góp ý Tuần 06 đến ngày 30/11/2026)*  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo Tuần 07:** `develop` [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), `main` [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d) ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29) & [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30))

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả khắc phục các góp ý của giảng viên hướng dẫn trong Tuần 06

Sau buổi báo cáo Tuần 06, nhóm nhận được ba góp ý từ giảng viên hướng dẫn liên quan đến việc ghi nhận đóng góp của từng thành viên trên GitHub, cấu hình bảo mật trên máy chủ và sự chênh lệch số lượng bài kiểm thử giữa các báo cáo.

### 1.1. Phân công công việc và ghi nhận đóng góp trên GitHub

Trong Tuần 05 và Tuần 06, các thành viên thực hiện công việc theo từng phân hệ được giao. Tuy nhiên, trong quá trình tích hợp mã nguồn, một số thay đổi được nhóm trưởng tổng hợp và commit chung nên lịch sử trên GitHub chưa thể hiện đầy đủ phần đóng góp của từng thành viên.

Nhóm đã thống kê lại số lượng commit từ ngày 02/11/2026 đến ngày 18/11/2026 tại mốc `369537f` trên nhánh `develop`, không tính các merge commit.

| Thành viên | Số lượng commit | Nội dung chính |
| :--- | :---: | :--- |
| Ngô Võ Tuấn An | 71 | Kiến trúc, xác thực, bảo mật, hạ tầng, tích hợp mã nguồn và tài liệu. |
| Nguyễn Khôi Nguyên | 4 | 2 commit mã nguồn và 2 commit báo cáo. |
| Trần Trọng Tân | 17 | 2 commit mã nguồn, kiểm thử và 15 commit tài liệu, báo cáo. |

Số liệu trên bao gồm cả các lần cập nhật mã nguồn và tài liệu. Vì vậy, nhóm đối chiếu thêm nội dung thay đổi trong từng commit để làm rõ phần công việc của mỗi thành viên.

Để làm rõ phần công việc của từng thành viên, nhóm đã đối chiếu các nhiệm vụ được phân công với những thay đổi trên GitHub.

| Hạng mục | Thành viên phụ trách | Minh chứng GitHub | Nội dung thực hiện |
| :--- | :--- | :--- | :--- |
| Xuất hóa đơn PDF, mã QR và bộ lọc báo cáo | Nguyễn Khôi Nguyên | [`4983182`](https://github.com/GinNgo/hotel-saas-v2/commit/4983182), [`96a559a`](https://github.com/GinNgo/hotel-saas-v2/commit/96a559a) | Triển khai chức năng xuất báo cáo Excel/PDF từ cuối Tuần 04, tiếp tục bổ sung mã QR trên hóa đơn và bộ lọc báo cáo trong Tuần 05. |
| Kiểm thử tải k6 và phân quyền báo cáo | Nguyễn Khôi Nguyên, Ngô Võ Tuấn An | [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a), [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) | Các thay đổi trong Tuần 06 được tích hợp dưới tên An. Sang Tuần 07, Nguyên tiếp tục hoàn thiện kịch bản k6 và phân quyền báo cáo trên tài khoản cá nhân. |
| Hoàn tiền D23, SignalR và kiểm thử E2E | Trần Trọng Tân | [`1e82fb1`](https://github.com/GinNgo/hotel-saas-v2/commit/1e82fb1), [`f74bb52`](https://github.com/GinNgo/hotel-saas-v2/commit/f74bb52) | Tân triển khai nghiệp vụ hoàn tiền, thông báo thời gian thực và bổ sung kiểm thử đồng thời. An hỗ trợ sửa lỗi kiểm thử liên quan đến mốc chuyển ca 22:00 tại commit [`48184cc`](https://github.com/GinNgo/hotel-saas-v2/commit/48184cc). |
| Kiểm thử bảo mật chéo chi nhánh và Bruno | Trần Trọng Tân, Ngô Võ Tuấn An | [`807a3ae`](https://github.com/GinNgo/hotel-saas-v2/commit/807a3ae), [`28dc013`](https://github.com/GinNgo/hotel-saas-v2/commit/28dc013), [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a) | Tân thực hiện phần kiểm thử trên nhánh cá nhân. Các thay đổi liên quan đến HTTP E2E và Bruno trên nhánh chung được ghi nhận dưới tên An. |
| Xác thực, kiến trúc, bảo mật và hạ tầng | Ngô Võ Tuấn An | [`57586f1`](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1), [`ec05c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b), [`55b6c2b`](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b), [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207) | Triển khai xác thực, phân quyền, nhật ký kiểm toán, hệ thống giám sát và cấu hình máy chủ. |

Trong Tuần 06, bạn Tân đã thực hiện việc sửa lỗi và hoàn thiện các hạng mục được phân công, bao gồm kiểm thử bảo mật chéo chi nhánh, kiểm thử API bằng Bruno, xử lý thông báo giữ phòng hết hạn và cải thiện tính ổn định của các bài kiểm thử. Những thay đổi này được ghi nhận tại commit [807a3ae](https://github.com/GinNgo/hotel-saas-v2/commit/807a3ae) ngày 15/11/2026 trên nhánh cá nhân.

Do commit này chưa nằm trong lịch sử nhánh `develop` tại thời điểm chốt báo cáo Tuần 07 nên không được tính vào bảng thống kê commit trên nhánh chung. Nhóm bổ sung minh chứng này để phản ánh đầy đủ phần công việc mà thành viên đã thực hiện trong Tuần 06.

Qua góp ý của giảng viên hướng dẫn, nhóm nhận thấy việc quản lý mã nguồn và ghi nhận đóng góp của từng thành viên còn một số hạn chế. Vì vậy, nhóm đã thống nhất điều chỉnh quy trình làm việc từ Tuần 07 nhằm giúp việc theo dõi tiến độ và đánh giá kết quả thực hiện của từng thành viên được rõ ràng, chính xác hơn.

Từ Tuần 07, nhóm thống nhất:

- Mỗi thành viên thực hiện công việc trên nhánh cá nhân và sử dụng đúng thông tin tài khoản GitHub.
- Chủ động commit, push và tạo Pull Request cho phần công việc được giao.
- Khi nhiều thành viên cùng thực hiện một nội dung, sử dụng `Co-authored-by` để ghi nhận đóng góp.
- Nhóm trưởng chịu trách nhiệm rà soát và tích hợp mã nguồn vào nhánh chung.

Chi tiết nội dung giải trình được trình bày tại [GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md).

### 1.2. Khắc phục cấu hình bảo mật trên máy chủ

Theo góp ý của giảng viên, nhóm kiểm tra lại hai đường dẫn `/metrics` và `/swagger` trên môi trường triển khai. Kết quả cho thấy các đường dẫn này vẫn trả về HTTP 200 do yêu cầu được chuyển đến giao diện frontend thay vì bị chặn tại Caddy.

Nguyên nhân là cấu hình Caddy trên VPS chưa được đồng bộ đầy đủ trong quá trình triển khai. Nhóm đã điều chỉnh script `deploy/vps-rolling-update.sh` và bổ sung khối `handle` để trả về HTTP 403 khi truy cập các đường dẫn nội bộ.

Thay đổi được tích hợp qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) và triển khai lên VPS ngày 30/11/2026.

**Kết quả kiểm tra trước và sau khi sửa do nhóm ghi nhận:**

| Đường dẫn | Trước khi sửa | Sau khi sửa |
| :--- | :---: | :---: |
| `/metrics` | HTTP 200 (Frontend) | HTTP 403 |
| `/swagger` | HTTP 200 (Frontend) | HTTP 403 |
| `/swagger/index.html` | HTTP 200 (Frontend) | HTTP 403 |
| `/api/metrics` | HTTP 401 | HTTP 401 |
| `/api/swagger` | HTTP 401 | HTTP 401 |
| `/health` | HTTP 200 | HTTP 200 |
| `/health/ready` | HTTP 200 | HTTP 200 |

Sau khi điều chỉnh, các đường dẫn cần bảo vệ đã trả về mã HTTP phù hợp. Các endpoint kiểm tra tình trạng hệ thống vẫn hoạt động bình thường.

**Minh chứng:**

- [Commit 4fe77be](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be).
- [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [Commit triển khai a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).
- [Kết quả triển khai VPS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).
### 1.3. Đối chiếu số lượng bài kiểm thử

Trong các báo cáo trước, nhóm chưa ghi rõ phiên bản mã nguồn tương ứng với từng kết quả kiểm thử. Do hệ thống liên tục được bổ sung chức năng và test case, số lượng bài kiểm thử tại các thời điểm không giống nhau.

Nhóm đã tổng hợp lại các kết quả kiểm thử được ghi nhận trong từng giai đoạn như sau:

| Giai đoạn | Mốc mã nguồn hoặc minh chứng | Backend | Frontend |
| :--- | :--- | :--- | :--- |
| Tuần 05 | [PR #22](https://github.com/GinNgo/hotel-saas-v2/pull/22) | 600/600 PASS | 628/628 PASS (51 file) |
| Tuần 06 | [CI Backend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44152640902), [CI Frontend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44169213642) | 633/633 PASS | 640/640 PASS (52 file) |
| Kiểm tra bổ sung ngày 20/11/2026 | [`b5b696c`](https://github.com/GinNgo/hotel-saas-v2/commit/b5b696c) | 682/683, sau khi sửa đạt 683/683 PASS | 831/831 PASS |
| Tuần 07 (24/11/2026) | [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d), [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) | 875/875 PASS | 757/757 PASS (60 file) |
| Kiểm tra bổ sung ngày 30/11/2026 | [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) | 994/994 PASS | 849/849 PASS (71 file) |

Các số liệu kiểm tra bổ sung được tổng hợp theo kết quả nhóm ghi nhận. Một số kết quả vẫn cần đối chiếu với log gốc để xác định chính xác phiên bản mã nguồn được sử dụng khi chạy kiểm thử.

Kết quả sau ngày 24/11/2026 được bổ sung để phản ánh quá trình khắc phục góp ý của giảng viên, không tính vào tiến độ chính thức của Tuần 07.

Từ các tuần tiếp theo, nhóm sẽ ghi rõ commit SHA, môi trường thực hiện, số lượng test thành công, thất bại và liên kết kết quả kiểm thử trong báo cáo.

---

## 2. Kết quả công việc Tuần 07 (19/11/2026 – 24/11/2026)

Trong Tuần 07, nhóm tập trung hoàn thiện kiến trúc, bảo mật, nghiệp vụ thanh toán và các chức năng quản lý hệ thống. Các thay đổi được tích hợp thông qua PR #29 và PR #30.

Một số công việc trong kế hoạch ban đầu chưa hoàn thành, gồm giới hạn số lần đăng nhập sai, tích hợp AI, hoàn thiện phân hệ hóa đơn, kiểm thử tải trên Staging và Playwright E2E. Nhóm đã rà soát và đưa các nội dung này vào kế hoạch thực hiện Tuần 08.

### 2.1. Ngô Võ Tuấn An (24TX810001)

- **Kiến trúc và bảo mật (Waves 1–8):** Chuẩn hóa dữ liệu 34 tỉnh/thành và 10.060 xã/phường; bổ sung băm RefreshToken bằng SHA-256, rà soát phân quyền và khắc phục lỗi truy cập dữ liệu không đúng phạm vi. Tái cấu trúc các controller theo Clean Architecture, hoàn thiện bảng giá, Night Audit và chức năng quản trị nền tảng.

- **Thanh toán và xác thực (Waves 9–10):** Tích hợp SePay Webhook, chuyển đăng nhập Google sang Google Identity Services, rà soát bảo mật tra cứu hóa đơn và bổ sung cơ chế giới hạn tần suất gửi yêu cầu. Chặn dữ liệu seed và token mock trên môi trường Production, đồng thời bổ sung Gitleaks vào quy trình CI.

- **Giám sát hệ thống (Wave 11):** Chuẩn hóa nhật ký hệ thống theo định dạng JSON, bổ sung Audit Log cấp nền tảng, xây dựng dashboard Grafana tiếng Việt và các bài kiểm thử liên quan.

- **Hoàn thiện thanh toán (Wave 12):** Bổ sung API Key SePay theo từng chi nhánh, xác thực webhook bằng HMAC-SHA256 và API Key. Chuẩn hóa thanh toán B2C bằng VietQR và cập nhật giao diện thu ngân thông qua SignalR.

**Minh chứng:** [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30), [commit 369537f](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), [commit tích hợp 0ef301d](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d).

### 2.2. Nguyễn Khôi Nguyên (24TX810011)

- **N01 – Kiểm thử tải k6:** Em rà soát lại các kịch bản kiểm thử SignalR và VNPay, loại bỏ secret mặc định và token mock. Đồng thời, em chuẩn hóa cấu hình theo ba mức tải smoke, load và stress.

- **N02 – Bảo mật báo cáo:** Em bổ sung điều kiện kiểm tra trong `GetGroupAnalyticsQueryHandler.cs` để từ chối các yêu cầu không có ngữ cảnh chi nhánh hợp lệ hoặc không có quyền truy cập báo cáo cấp doanh nghiệp.

Các nội dung trên được thực hiện tại [commit d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ngày 22/11/2026 và tích hợp qua [PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29).

**Công việc chuyển tiếp:** Phần hoàn thiện `InvoicesController`, tối ưu truy vấn doanh thu, xây dựng kịch bản kiểm thử tải tìm kiếm phòng và chạy k6 trên Staging chưa hoàn thành trong tuần này. Em sẽ tiếp tục thực hiện theo kế hoạch Tuần 08.

### 2.3. Trần Trọng Tân (24TX810025)

Trong Tuần 07, em tập trung rà soát các chức năng được phân công sau khi nhóm cập nhật kiến trúc và nghiệp vụ của hệ thống.

Qua quá trình rà soát, em nhận thấy phân hệ buồng phòng vẫn sử dụng cơ chế cập nhật định kỳ, chưa nhận thông báo trực tiếp thông qua SignalR. Phần quản lý khách hàng còn bỏ sót trường hợp khách không có số điện thoại và chưa xử lý đầy đủ trạng thái danh sách đen.

Em cũng rà soát lại các kịch bản Playwright E2E để phù hợp với những thay đổi trong quy trình đặt phòng, thanh toán VietQR và SePay, đồng thời chuẩn bị ma trận kiểm thử phân quyền gồm 19 chức năng và 6 vai trò.

Các nội dung trên được chuyển tiếp sang Tuần 08 để hoàn thiện và kiểm thử.

Ngày 26/11/2026, em tiếp tục triển khai các chức năng và bài kiểm thử trên nhánh cá nhân tại [commit dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8). Kết quả triển khai này được ghi nhận trong giai đoạn thực hiện Tuần 08.

---

## 3. Kết quả kiểm thử và triển khai Tuần 07

Nhóm đã thực hiện kiểm thử tự động trên GitHub Actions sau khi tích hợp các thay đổi của Tuần 07. Kết quả được ghi nhận tại commit `0ef301d` ngày 24/11/2026 như sau:

| Hạng mục | Kết quả |
| :--- | :--- |
| Backend | 875/875 bài kiểm thử thành công, gồm 729 Application, 1 Domain và 145 WebApi. |
| Frontend | 757/757 bài kiểm thử thành công trên 60 file. |
| Kiểm thử cô lập dữ liệu | Multi-Tenant & Branch Isolation Gate thành công. |
| Build Docker image | Backend và Frontend được build và đưa lên GHCR thành công. |
| Triển khai VPS | Chưa hoàn tất tại mốc Tuần 07 do lỗi Health Check. |

**Minh chứng:**

- [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566): Kết quả build và kiểm thử.
- [CD Run 45266821487](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821487): Kết quả triển khai tại mốc Tuần 07.

Sau Tuần 07, nhóm tiếp tục xử lý các vấn đề phát sinh và ghi nhận triển khai thành công vào ngày 26/11/2026 tại [CD Run 45742508748](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45742508748).

Ngày 30/11/2026, nhóm hoàn thành việc điều chỉnh cấu hình Caddy qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44). Kết quả triển khai xác nhận `/metrics` và `/swagger` trả về HTTP 403, trong khi các đường dẫn kiểm tra tình trạng hệ thống vẫn trả về HTTP 200.

Các kết quả sau ngày 24/11 được trình bày bổ sung, không tính vào tiến độ chính thức của Tuần 07.

---

## 4. Khai báo sử dụng AI

Trong Tuần 07, các thành viên tiếp tục sử dụng AI để hỗ trợ xây dựng chức năng, rà soát mã nguồn và đề xuất các trường hợp kiểm thử.

### 4.1. Ngô Võ Tuấn An

AI hỗ trợ rà soát kiến trúc, xác thực, thanh toán SePay và hệ thống giám sát. Một số vấn đề phát sinh liên quan đến điều kiện xác thực hóa đơn, cấu hình Grafana và xử lý bất đồng bộ trong kiểm thử frontend.

An đã điều chỉnh mã nguồn và bổ sung các bài kiểm thử liên quan đến SePay Webhook, hóa đơn và Audit Log trước khi tích hợp PR #30.

### 4.2. Nguyễn Khôi Nguyên

AI hỗ trợ rà soát kịch bản k6 và phân quyền báo cáo. Em phát hiện các kịch bản vẫn còn sử dụng secret mặc định và token mock.

Em đã loại bỏ các giá trị này, điều chỉnh cấu hình kiểm thử và bổ sung điều kiện kiểm tra phạm vi truy cập báo cáo.

### 4.3. Trần Trọng Tân

Em sử dụng AI để hỗ trợ phân tích mã nguồn, rà soát nghiệp vụ buồng phòng, quản lý khách hàng và xây dựng các trường hợp kiểm thử E2E.

Em đối chiếu các đề xuất của AI với mã nguồn và yêu cầu nghiệp vụ thực tế, từ đó xác định những nội dung cần tiếp tục hoàn thiện trong Tuần 08.

Chi tiết công cụ AI, phiên bản sử dụng, nội dung prompt và phần sinh viên đã chỉnh sửa được trình bày tại [KHAI-BAO-AI-TUAN-07-DE-TAI-578.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md).

---

## 5. Kế hoạch thực hiện Tuần 08

| Thành viên | Công việc dự kiến |
| :--- | :--- |
| Ngô Võ Tuấn An | Hoàn thiện cơ chế giới hạn đăng nhập sai, tích hợp AI và bổ sung kiểm tra lỗ hổng bảo mật trong CI. |
| Nguyễn Khôi Nguyên | Hoàn thiện phân hệ hóa đơn, tối ưu truy vấn báo cáo, xây dựng kịch bản kiểm thử tải tìm kiếm phòng và kiểm thử k6 trên Staging. |
| Trần Trọng Tân | Hoàn thiện Playwright E2E, thông báo SignalR cho phân hệ buồng phòng, ma trận kiểm thử phân quyền và chức năng quản lý khách hàng. |

Nhóm tiếp tục phối hợp rà soát, kiểm thử và tích hợp các chức năng còn lại, đồng thời thực hiện quy trình commit đã thống nhất sau góp ý của giảng viên.

Chi tiết công việc được trình bày tại [KE-HOACH-CHI-TIET-TUAN-8.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/team/KE-HOACH-CHI-TIET-TUAN-8.md).
