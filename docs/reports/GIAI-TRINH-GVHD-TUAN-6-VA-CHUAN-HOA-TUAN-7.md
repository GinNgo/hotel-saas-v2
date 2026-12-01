**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO GIẢI TRÌNH VÀ KHẮC PHỤC CÁC GÓP Ý CỦA GIẢNG VIÊN HƯỚNG DẪN TRONG TUẦN 06

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Ngày cập nhật nội dung giải trình:** 30/11/2026  
**Mốc mã nguồn khắc phục bảo mật:** `develop` [4fe77be](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be), `main` [a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d)

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Nội dung góp ý của giảng viên hướng dẫn

Sau khi nhận được nhận xét của giảng viên hướng dẫn về báo cáo Tuần 06, nhóm đã rà soát lại quá trình thực hiện đề tài, đặc biệt là cách ghi nhận đóng góp của từng thành viên, cấu hình bảo mật trên máy chủ và kết quả kiểm thử.

Các nội dung giảng viên yêu cầu nhóm làm rõ và khắc phục gồm:

| STT | Nội dung góp ý | Kết quả xử lý |
| :---: | :--- | :--- |
| 1 | Làm rõ phần công việc của từng thành viên trong Tuần 05–06 và những nội dung được nhóm trưởng tổng hợp, commit chung. | Đã thống kê lại lịch sử commit, bổ sung minh chứng công việc cá nhân và điều chỉnh quy trình quản lý mã nguồn từ Tuần 07. |
| 2 | Kiểm tra các đường dẫn `/metrics` và `/swagger` trên môi trường triển khai đang trả về HTTP 200 thay vì HTTP 403. | Đã điều chỉnh cấu hình Caddy, triển khai lại qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) và kiểm tra kết quả sau triển khai. |
| 3 | Làm rõ sự chênh lệch số lượng bài kiểm thử giữa các báo cáo, đặc biệt là kết quả 640/640 và 831/831. | Đã tổng hợp lại số liệu theo từng giai đoạn và bổ sung các mốc mã nguồn liên quan. Một số kết quả cần tiếp tục đối chiếu với log kiểm thử gốc. |

Nhóm trình bày chi tiết quá trình rà soát và khắc phục từng nội dung trong các mục dưới đây.

---

## 2. Giải trình phân công công việc và đóng góp của từng thành viên

### 2.1. Thống kê lịch sử commit trong Tuần 05–06

Trong Tuần 05 và Tuần 06, nhóm phân chia công việc theo từng phân hệ. Tuy nhiên, khi tích hợp mã nguồn, một số thay đổi được nhóm trưởng tổng hợp cùng các nội dung về kiến trúc, hạ tầng và kiểm thử.

Do chưa ghi nhận đầy đủ thông tin đồng tác giả trong các commit chung, lịch sử trên GitHub chưa thể hiện rõ phần đóng góp của từng thành viên.

Nhóm đã thống kê lại lịch sử commit từ ngày 02/11/2026 đến ngày 18/11/2026 tại mốc `369537f` trên nhánh `develop`, không tính các merge commit.

| Thành viên | Số lượng commit | Nội dung đóng góp |
| :--- | :---: | :--- |
| Ngô Võ Tuấn An | 71 | Kiến trúc hệ thống, xác thực, phân quyền, thanh toán, hạ tầng triển khai, tích hợp mã nguồn và tài liệu. |
| Nguyễn Khôi Nguyên | 4 | Gồm 2 commit mã nguồn và 2 commit tài liệu, tập trung vào hóa đơn và phân hệ báo cáo. |
| Trần Trọng Tân | 17 | Gồm 2 commit mã nguồn, kiểm thử và 15 commit tài liệu, báo cáo. |

Số lượng trên bao gồm cả các lần cập nhật tài liệu. Vì vậy, nhóm sử dụng thêm nội dung thay đổi trong từng commit và các hạng mục được phân công để đối chiếu phần đóng góp thực tế.

Trong quá trình kiểm tra, nhóm cũng ghi nhận ba commit ngày 04–05/11 sử dụng tên tác giả `AI Engineer` do cấu hình Git trên máy của An chưa được chuẩn hóa:

- [57586f1](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1): Xác thực và phân quyền.
- [ec05c2b](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b): Bổ sung hệ thống nhật ký kiểm toán.
- [55b6c2b](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b): Xuất dữ liệu nhật ký kiểm toán.

Thông tin tác giả đã được điều chỉnh lại cho các commit tiếp theo.

### 2.2. Đối chiếu công việc và minh chứng của từng thành viên

Nhóm đã rà soát lại các nhiệm vụ được giao trong Tuần 05–06, đồng thời đối chiếu với các commit trên nhánh cá nhân và nhánh tích hợp.

#### Nguyễn Khôi Nguyên – 24TX810011

Nguyên phụ trách phân hệ hóa đơn, báo cáo, kiểm thử tải và phân quyền truy cập báo cáo.

| Hạng mục | Minh chứng GitHub | Nội dung thực hiện |
| :--- | :--- | :--- |
| Xuất báo cáo Excel/PDF | [4983182](https://github.com/GinNgo/hotel-saas-v2/commit/4983182) | Triển khai chức năng xuất báo cáo bằng ClosedXML và QuestPDF từ cuối Tuần 04. |
| Hóa đơn PDF có QR và bộ lọc báo cáo | [96a559a](https://github.com/GinNgo/hotel-saas-v2/commit/96a559a) | Bổ sung QRCoder, phương thức thanh toán và bộ lọc báo cáo trong Tuần 05. |
| Kiểm thử tải k6 và phân quyền báo cáo | [a634207](https://github.com/GinNgo/hotel-saas-v2/commit/a634207), [e57aa4a](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a) | Các thay đổi liên quan đến k6 và bảo mật báo cáo được tích hợp vào nhánh chung dưới tên An trong Tuần 06. |
| Rà soát k6 và bảo mật báo cáo | [d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) | Nguyên trực tiếp commit ngày 22/11, bổ sung kiểm tra phân quyền và điều chỉnh các kịch bản kiểm thử tải. |

Trong Tuần 06, Nguyên phối hợp với An thực hiện kiểm thử tải và rà soát phân quyền báo cáo. Các thay đổi được tổng hợp cùng phần cấu hình giám sát và hạ tầng triển khai nên một số commit trên nhánh chung chỉ ghi nhận tên nhóm trưởng.

Sang Tuần 07, Nguyên tiếp tục thực hiện công việc trên nhánh cá nhân và tạo [PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29).

#### Trần Trọng Tân – 24TX810025

Tân phụ trách nghiệp vụ hoàn tiền D23, thông báo thời gian thực, kiểm thử bảo mật và kiểm thử API.

| Hạng mục | Minh chứng GitHub | Nội dung thực hiện |
| :--- | :--- | :--- |
| Hoàn tiền D23 và SignalR | [1e82fb1](https://github.com/GinNgo/hotel-saas-v2/commit/1e82fb1) | Xây dựng quy trình duyệt, từ chối và xác nhận chi hoàn tiền; bổ sung thông báo thời gian thực. |
| Kiểm thử đồng thời và xử lý đơn hết hạn | [f74bb52](https://github.com/GinNgo/hotel-saas-v2/commit/f74bb52) | Bổ sung khóa giao dịch PostgreSQL, kiểm thử chống chi hoàn trùng và cập nhật kịch bản E2E. |
| Kiểm thử bảo mật và Bruno Staging | [807a3ae](https://github.com/GinNgo/hotel-saas-v2/commit/807a3ae) | Triển khai các nhiệm vụ Tuần 06 trên nhánh `feature/tan-week6-security-e2e-d23`. |
| Cập nhật báo cáo cá nhân | [65951f6](https://github.com/GinNgo/hotel-saas-v2/commit/65951f6), [71daa2f](https://github.com/GinNgo/hotel-saas-v2/commit/71daa2f) | Bổ sung kết quả thực hiện, kết quả kiểm thử và các minh chứng liên quan. |

Trong quá trình tích hợp, An hỗ trợ xử lý lỗi kiểm thử hoàn tiền liên quan đến mốc chuyển ca 22:00 giờ Việt Nam tại commit [48184cc](https://github.com/GinNgo/hotel-saas-v2/commit/48184cc).

Đối với phần kiểm thử bảo mật chéo chi nhánh và Bruno, các thay đổi trên nhánh chung được ghi nhận tại các commit:

- [28dc013](https://github.com/GinNgo/hotel-saas-v2/commit/28dc013): Bổ sung bộ kiểm thử API Bruno.
- [a634207](https://github.com/GinNgo/hotel-saas-v2/commit/a634207): Bổ sung kiểm thử cô lập dữ liệu giữa các chi nhánh.
- [e57aa4a](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a): Cập nhật Bruno Staging và các kiểm tra bảo mật frontend.

Các commit trên nhánh chung đứng tên An. Riêng commit `807a3ae` ghi nhận phần triển khai của Tân trên nhánh cá nhân và chưa nằm trong lịch sử của mốc chốt Tuần 07.

Nhóm trình bày riêng các minh chứng này để phân biệt phần công việc được thực hiện trên nhánh cá nhân với những thay đổi đã được tích hợp.

#### Ngô Võ Tuấn An – 24TX810001

An phụ trách kiến trúc hệ thống, xác thực, phân quyền, bảo mật, hạ tầng triển khai và tích hợp mã nguồn của nhóm.

Các nội dung chính gồm:

- Tích hợp Firebase Phone OTP, Google OAuth và chính sách xác thực tài khoản.
- Hoàn thiện cơ chế phân quyền và cách ly dữ liệu giữa các doanh nghiệp, chi nhánh.
- Triển khai hệ thống giám sát Prometheus, Loki, Promtail và Grafana.
- Cấu hình GitHub Actions, Docker, Caddy và quy trình triển khai tự động lên VPS.
- Rà soát lỗi phát sinh trong quá trình tích hợp mã nguồn và hỗ trợ các thành viên hoàn thiện kiểm thử.

**Minh chứng GitHub:**

- [57586f1](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1).
- [ec05c2b](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b).
- [55b6c2b](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b).
- [a634207](https://github.com/GinNgo/hotel-saas-v2/commit/a634207).
- [e57aa4a](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a).

Ngoài các nhiệm vụ được phân công, An thực hiện rà soát và tích hợp mã nguồn của nhóm. Việc chưa ghi nhận đầy đủ thông tin đồng tác giả trong những lần tích hợp là một thiếu sót trong quá trình quản lý mã nguồn mà nhóm cần khắc phục.

### 2.3. Điều chỉnh quy trình quản lý mã nguồn từ Tuần 07

Sau khi nhận được góp ý của giảng viên, nhóm đã thống nhất điều chỉnh cách quản lý mã nguồn để việc theo dõi tiến độ và đánh giá đóng góp cá nhân được rõ ràng hơn.

Từ Tuần 07, nhóm thực hiện theo quy trình sau:

- Mỗi thành viên thực hiện công việc trên nhánh cá nhân và sử dụng đúng thông tin tác giả Git.
- Chủ động commit, push và tạo Pull Request cho các nhiệm vụ được phân công.
- Nội dung commit cần mô tả rõ chức năng được triển khai, lỗi được sửa hoặc tài liệu được cập nhật.
- Khi nhiều thành viên cùng thực hiện một nội dung, bổ sung thông tin `Co-authored-by` cho những người thực tế có đóng góp.
- Nhóm trưởng thực hiện rà soát, kiểm tra và tích hợp mã nguồn vào nhánh chung.

### 2.4. Kết quả ghi nhận sau Tuần 06

Trong các tuần tiếp theo, nhóm tiếp tục áp dụng quy trình trên và ghi nhận một số kết quả:

- **Nguyễn Khôi Nguyên:** Thực hiện commit [d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ngày 22/11 và tạo [PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29) để hoàn thiện kiểm thử tải k6 và bảo mật báo cáo.
- **Trần Trọng Tân:** Thực hiện commit [965439e](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) ngày 29/11 trên nhánh cá nhân Tuần 08, gồm 59 file thay đổi liên quan đến Playwright E2E, Housekeeping SignalR, ma trận phân quyền và Guest CRM. Công việc được tích hợp vào `develop` tại commit [62dbd29](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29).
- **Ngô Võ Tuấn An:** Thực hiện commit [97a0bbd](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd) ngày 29/11 để bổ sung phân hệ hóa đơn, tổng hợp công nợ và tối ưu truy vấn báo cáo.

Nhóm nhận thấy cách thực hiện này giúp việc theo dõi công việc của từng thành viên thuận tiện hơn. Tuy nhiên, nhóm vẫn cần duy trì việc ghi nhận đồng tác giả đối với những nội dung có sự phối hợp giữa các thành viên.

Các kết quả sau Tuần 07 được bổ sung nhằm minh chứng cho việc điều chỉnh quy trình làm việc, không tính vào khối lượng công việc của Tuần 05–06.

---

## 3. Khắc phục cấu hình bảo mật trên môi trường triển khai

### 3.1. Nguyên nhân

Theo góp ý của giảng viên, nhóm kiểm tra lại khả năng truy cập hai đường dẫn `/metrics` và `/swagger` trên máy chủ.

Mặc dù mã nguồn đã có cấu hình giới hạn truy cập tại `deploy/Caddyfile`, cấu hình Caddy đang hoạt động trên VPS dùng chung chưa được cập nhật đầy đủ. Vì vậy, khi truy cập các đường dẫn trên, yêu cầu được chuyển đến giao diện frontend và trả về HTTP 200 thay vì HTTP 403.

Nhóm đã thử bổ sung quy tắc chặn tại [PR #43](https://github.com/GinNgo/hotel-saas-v2/pull/43). Tuy nhiên, do thứ tự xử lý các directive trong Caddy, quy tắc này chưa hoạt động như mong muốn.

### 3.2. Nội dung khắc phục

Nhóm điều chỉnh hàm `patch_caddyfile_luxustay()` trong file `deploy/vps-rolling-update.sh`, bổ sung quy tắc chặn `/metrics` và `/swagger*` vào khối `handle` của Caddy.

Trước khi cập nhật, script tạo bản sao lưu cấu hình cũ. Sau khi chỉnh sửa, hệ thống kiểm tra tính hợp lệ của cấu hình bằng `caddy validate` rồi mới thực hiện reload.

Nhóm cũng bổ sung bước kiểm tra mã phản hồi HTTP sau triển khai để phát hiện trường hợp các đường dẫn nội bộ chưa được chặn đúng.

Thay đổi được thực hiện tại commit [4fe77be](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be), tích hợp qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) và triển khai lên VPS ngày 30/11/2026.

### 3.3. Kết quả kiểm tra sau khi triển khai

Sau khi cập nhật cấu hình Caddy, nhóm kiểm tra lại các đường dẫn trên môi trường [luxustay.duckdns.org](https://luxustay.duckdns.org).

| Đường dẫn | Trước khi sửa | Sau khi sửa | Ghi chú |
| :--- | :---: | :---: | :--- |
| `/metrics` | HTTP 200 (Frontend) | HTTP 403 | Đã chặn tại Caddy. |
| `/swagger` | HTTP 200 (Frontend) | HTTP 403 | Đã chặn tại Caddy. |
| `/swagger/index.html` | HTTP 200 (Frontend) | HTTP 403 | Áp dụng quy tắc chặn `/swagger*`. |
| `/api/metrics` | HTTP 401 | HTTP 401 | Yêu cầu thông tin xác thực. |
| `/api/swagger` | HTTP 401 | HTTP 401 | Được bảo vệ tại backend. |
| `/health` | HTTP 200 | HTTP 200 | Hệ thống hoạt động bình thường. |
| `/health/ready` | HTTP 200 | HTTP 200 | Hệ thống sẵn sàng phục vụ. |

Kết quả triển khai trên GitHub Actions xác nhận hai đường dẫn `/metrics` và `/swagger` đã trả về HTTP 403. Các đường dẫn `/health` và `/health/ready` vẫn trả về HTTP 200.

Các đường dẫn còn lại trong bảng được tổng hợp theo kết quả kiểm tra trực tiếp của nhóm ngày 30/11/2026.

**Minh chứng:**

- [Commit 4fe77be – Điều chỉnh cấu hình Caddy](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be).
- [PR #44 – Tích hợp thay đổi bảo mật](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [Commit triển khai a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).
- [Kết quả triển khai trên GitHub Actions](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

---

## 4. Đối chiếu số lượng bài kiểm thử theo từng giai đoạn

### 4.1. Nguyên nhân chênh lệch số lượng kiểm thử

Trong các báo cáo trước, nhóm chưa ghi rõ phiên bản mã nguồn tương ứng với từng kết quả kiểm thử. Trong khi đó, hệ thống liên tục được bổ sung chức năng và các trường hợp kiểm thử mới.

Điều này dẫn đến sự khác nhau giữa số lượng bài kiểm thử tại thời điểm nhóm lập báo cáo và thời điểm giảng viên kiểm tra mã nguồn.

Nhóm nhận thấy đây là thiếu sót trong cách ghi nhận kết quả kiểm thử và cần bổ sung thông tin về thời điểm, phiên bản mã nguồn và môi trường thực hiện.

### 4.2. Tổng hợp kết quả kiểm thử

Nhóm đã rà soát lại kết quả được ghi nhận trong các báo cáo và những lần kiểm tra bổ sung.

| Giai đoạn | Mốc mã nguồn hoặc minh chứng | Backend | Frontend |
| :--- | :--- | :--- | :--- |
| Tuần 05 | [PR #22](https://github.com/GinNgo/hotel-saas-v2/pull/22) | 600/600 PASS | 628/628 PASS (51 file) |
| Tuần 06 | [CI Backend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44152640902), [CI Frontend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/44169213642) | 633/633 PASS | 640/640 PASS (52 file) |
| Kiểm tra bổ sung ngày 20/11/2026 | [5cf0a78](https://github.com/GinNgo/hotel-saas-v2/commit/5cf0a78), [b5b696c](https://github.com/GinNgo/hotel-saas-v2/commit/b5b696c) | 682/683, sau khi sửa fixture đạt 683/683 PASS | 831/831 PASS |
| Tuần 07 (24/11/2026) | [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d), [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) | 875/875 PASS | 757/757 PASS (60 file) |
| Kiểm tra bổ sung ngày 30/11/2026 | [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) | 994/994 PASS | 849/849 PASS (71 file) |

Kết quả kiểm thử bổ sung ngày 30/11 được nhóm ghi nhận gồm 1 bài kiểm thử Domain, 177 bài kiểm thử WebApi và 816 bài kiểm thử Application.

Số liệu kiểm thử trong bảng được tổng hợp từ các báo cáo của nhóm. Đối với những kết quả chưa có đầy đủ log gốc, nhóm sẽ tiếp tục đối chiếu để xác định chính xác commit được sử dụng khi thực hiện kiểm thử.

Các kết quả sau ngày 24/11/2026 được trình bày bổ sung nhằm phản ánh quá trình khắc phục góp ý của giảng viên, không tính vào tiến độ chính thức của Tuần 07.

### 4.3. Điều chỉnh cách ghi nhận kết quả kiểm thử

Từ Tuần 07, nhóm thống nhất bổ sung các thông tin sau khi trình bày kết quả kiểm thử:

- Commit SHA và tên nhánh được sử dụng.
- Ngày thực hiện kiểm thử.
- Môi trường thực hiện: Local, CI hoặc Staging.
- Lệnh kiểm thử được sử dụng.
- Số lượng bài kiểm thử thành công, thất bại và bỏ qua.
- Liên kết GitHub Actions hoặc file kết quả kiểm thử tương ứng.

Khi thực hiện kiểm thử trên máy cá nhân, nhóm chạy lần lượt các bộ kiểm thử backend và frontend để hạn chế tình trạng quá tải tài nguyên hoặc ảnh hưởng đến các bài kiểm thử đồng thời sử dụng PostgreSQL.

Việc ghi nhận đầy đủ các thông tin trên giúp nhóm và giảng viên thuận tiện hơn khi đối chiếu kết quả tại từng phiên bản mã nguồn.

---

## 5. Tổng kết

Qua các góp ý của giảng viên hướng dẫn trong Tuần 06, nhóm nhận thấy còn một số thiếu sót trong quá trình quản lý mã nguồn, ghi nhận đóng góp cá nhân, đồng bộ cấu hình triển khai và trình bày kết quả kiểm thử.

Nhóm đã rà soát lại lịch sử commit, bổ sung minh chứng cho các công việc được phân công và điều chỉnh quy trình làm việc từ Tuần 07. Mỗi thành viên cần chủ động quản lý nhánh cá nhân, thực hiện commit và tạo Pull Request cho phần công việc của mình.

Đối với vấn đề bảo mật trên máy chủ, nhóm đã điều chỉnh cấu hình Caddy và triển khai thành công qua PR #44. Kết quả kiểm tra sau triển khai xác nhận các đường dẫn `/metrics` và `/swagger` đã được chặn theo yêu cầu.

Nhóm cũng đã tổng hợp lại số lượng bài kiểm thử theo từng giai đoạn và bổ sung các mốc mã nguồn liên quan. Những kết quả chưa có đầy đủ log kiểm thử sẽ tiếp tục được rà soát để bảo đảm tính chính xác khi trình bày trong các báo cáo tiếp theo.

Nhóm xin tiếp thu các góp ý của giảng viên và sẽ chú trọng hơn đến việc quản lý mã nguồn, ghi nhận kết quả thực hiện và kiểm tra minh chứng trước khi nộp báo cáo.

Nội dung giải trình được sử dụng làm tài liệu bổ sung cho [Báo cáo tiến độ Tuần 07](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md).
