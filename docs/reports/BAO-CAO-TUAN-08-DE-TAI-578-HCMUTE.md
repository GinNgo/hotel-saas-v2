**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 08 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 25/11/2026 – 30/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo Tuần 08:** `develop` [680ce83](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), `main` [a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 07

Sau khi nhận được góp ý của giảng viên hướng dẫn đối với báo cáo Tuần 07, nhóm tiếp tục rà soát việc ghi nhận đóng góp của từng thành viên, bổ sung minh chứng công việc cá nhân và điều chỉnh quy trình quản lý mã nguồn.

### 1.1. Bổ sung minh chứng công việc của Trần Trọng Tân

Trong Tuần 07, bạn Tân chủ yếu thực hiện việc rà soát mã nguồn và chuẩn bị các nội dung kiểm thử nên chưa có commit mã nguồn trong thời gian chốt báo cáo.

Sang Tuần 08, bạn Tân đã triển khai các hạng mục được phân công, gồm kiểm thử Playwright E2E, thông báo SignalR cho phân hệ buồng phòng, ma trận kiểm thử phân quyền và hoàn thiện phân hệ quản lý khách hàng.

Các thay đổi được ghi nhận trên tài khoản GitHub cá nhân `trantrongtan096` như sau:

| Commit | Thời gian | Nội dung thực hiện |
| :--- | :---: | :--- |
| [dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) | 26/11/2026 | Triển khai các chức năng và bài kiểm thử Playwright E2E, Housekeeping SignalR, RBAC và Guest CRM trên nhánh cá nhân. |
| [965439e](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) | 29/11/2026 | Hoàn thiện các chức năng Tuần 08, sửa lỗi tích hợp, bổ sung kiểm thử và báo cáo cá nhân cùng 24 ảnh minh chứng. |
| [62dbd29](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29) | 30/11/2026 | Nhóm trưởng tích hợp phần công việc Tuần 08 của Tân vào nhánh `develop`. |

Commit `965439e` được thực hiện trên nhánh `feature/tan-week8-playwright-housekeeping-crm`, gồm 59 file thay đổi liên quan đến mã nguồn, kiểm thử, báo cáo và minh chứng giao diện.

Sau khi tích hợp vào nhánh `develop`, lịch sử commit gốc của Tân vẫn được giữ nguyên. Nhờ đó, phần công việc cá nhân có thể được đối chiếu trực tiếp thông qua lịch sử GitHub.

### 1.2. Bổ sung giải trình thông tin tác giả commit trong Tuần 05–06

Trong quá trình đối chiếu lịch sử Git, nhóm ghi nhận ba commit ngày 04–05/11/2026 sử dụng tên tác giả `AI Engineer` do cấu hình Git trên máy của An chưa được chuẩn hóa.

| Commit | Tên tác giả được ghi nhận trên Git |
| :--- | :--- |
| [57586f1](https://github.com/GinNgo/hotel-saas-v2/commit/57586f1) | AI Engineer |
| [ec05c2b](https://github.com/GinNgo/hotel-saas-v2/commit/ec05c2b) | AI Engineer |
| [55b6c2b](https://github.com/GinNgo/hotel-saas-v2/commit/55b6c2b) | AI Engineer |

Theo nội dung giải trình của nhóm, ba commit trên thuộc phần công việc của An và đã được tính trong tổng số 71 commit của An trong giai đoạn từ ngày 02/11/2026 đến ngày 18/11/2026.

Nhóm bổ sung nội dung này trực tiếp trong báo cáo để làm rõ thông tin tác giả và tránh nhầm lẫn khi đối chiếu lịch sử commit.

Chi tiết được trình bày tại [GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md](GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md).

### 1.3. Duy trì quy trình quản lý mã nguồn và ghi nhận đóng góp cá nhân

Trong Tuần 08, các thành viên tiếp tục sử dụng tài khoản GitHub cá nhân để thực hiện và ghi nhận phần công việc được phân công.

Nhóm thống kê các commit trong khoảng thời gian từ ngày 25/11/2026 đến ngày 30/11/2026 tại mốc `680ce83` trên nhánh `develop`, không tính các merge commit.

| Thành viên | Số lượng commit | Nội dung chính |
| :--- | :---: | :--- |
| Ngô Võ Tuấn An | 30 | Bảo mật, hạ tầng, triển khai hệ thống, tích hợp AI, hóa đơn và báo cáo. |
| Nguyễn Khôi Nguyên | 2 | Bổ sung kịch bản kiểm thử tải k6 và cập nhật báo cáo cá nhân. |
| Trần Trọng Tân | 4 | Hoàn thiện các chức năng Tuần 08, kiểm thử và cập nhật tài liệu. |
| **Tổng cộng** | **36** | Không bao gồm merge commit. |

Số liệu trên chỉ phản ánh các commit nằm trong lịch sử của nhánh `develop` tại mốc chốt báo cáo, bao gồm cả commit mã nguồn và tài liệu.

Đối với những công việc được tích hợp từ nhánh cá nhân, nhóm trưởng thực hiện rà soát và hợp nhất mã nguồn, đồng thời giữ nguyên thông tin tác giả của các commit gốc.

Riêng hạng mục `GAP-05` về hóa đơn và báo cáo ban đầu được phân công cho Nguyên. Tuy nhiên, để bảo đảm tiến độ tích hợp trong Tuần 08, An đã trực tiếp triển khai phần công việc này tại commit [97a0bbd](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd). Nhóm ghi nhận phần triển khai này theo đúng tác giả trên GitHub.

Qua quá trình kiểm tra, nhóm nhận thấy việc sử dụng `Co-authored-by` vẫn chưa được thực hiện đầy đủ. Trong các commit được thống kê ở trên, chưa ghi nhận commit sử dụng thông tin đồng tác giả.

Từ góp ý của giảng viên, nhóm tiếp tục duy trì các quy định sau:

- Mỗi thành viên sử dụng đúng thông tin tài khoản GitHub cá nhân khi commit mã nguồn.
- Chủ động commit, push và tạo Pull Request cho phần công việc được phân công.
- Khi có nhiều thành viên cùng đóng góp vào một commit hoặc thực hiện commit thay, bổ sung `Co-authored-by` để ghi nhận đúng phần đóng góp.
- Nhóm trưởng rà soát và tích hợp mã nguồn, đồng thời bảo đảm lịch sử công việc của từng thành viên được thể hiện rõ ràng.

---

## 2. Kết quả công việc Tuần 08 (25/11/2026 – 30/11/2026)

Trong Tuần 08, nhóm tập trung hoàn thiện những nội dung còn tồn đọng từ Tuần 07, bao gồm bảo mật đăng nhập, tích hợp AI hỗ trợ tìm kiếm phòng, phân hệ hóa đơn, kiểm thử tải, Playwright E2E, thông báo thời gian thực và quản lý khách hàng.

Bên cạnh các chức năng đã được triển khai, nhóm tiếp tục kiểm tra những lỗi phát sinh trong quá trình tích hợp và điều chỉnh các nội dung chưa phù hợp với yêu cầu nghiệp vụ.

### 2.1. Ngô Võ Tuấn An (24TX810001)

#### Khắc phục lỗi và ổn định môi trường Staging

- Cập nhật cấu hình `JWT_SECRET_KEY` trên VPS, đồng thời điều chỉnh quy trình đồng bộ các biến môi trường SePay và SMTP để không ghi đè những giá trị đang được sử dụng.
- Khắc phục lỗi HTTP 401 khi Prometheus thu thập dữ liệu giám sát, bổ sung cấu hình theo dõi hoạt động hệ thống và che thông tin nhạy cảm trong nhật ký HTTP.
- Điều chỉnh cấu hình Caddy trong `deploy/vps-rolling-update.sh` để hỗ trợ quyền truy cập vị trí địa lý và chặn các đường dẫn nội bộ `/metrics` và `/swagger`.
- Hoàn thành việc khắc phục cấu hình bảo mật qua PR #44. Kết quả triển khai ngày 30/11/2026 ghi nhận `/metrics` và `/swagger` trả về HTTP 403, trong khi `/health` và `/health/ready` vẫn trả về HTTP 200.

**Minh chứng:** [PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31) đến [PR #40](https://github.com/GinNgo/hotel-saas-v2/pull/40), [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44), [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

#### Hoàn thiện bảo mật đăng nhập và kiểm tra quyền truy cập

- Bổ sung hai trường `FailedLoginCount` và `LockoutEndUtc` để theo dõi số lần đăng nhập sai. Tài khoản bị khóa tạm thời trong 15 phút sau 5 lần đăng nhập sai liên tiếp, đáp ứng yêu cầu nghiệp vụ `BR-SEC03`.
- Bổ sung `PlatformLegalOptions` để quản lý thông tin pháp lý sử dụng trong hợp đồng và xây dựng các bài kiểm thử liên quan.
- Hoàn thiện kiểm tra quyền truy cập đối với `AuditLogsController`, trang hồ sơ khách hàng và các chức năng hiển thị trên thanh điều hướng.
- Bổ sung bước kiểm tra lỗ hổng thư viện trong quy trình CI bằng `dotnet list --vulnerable` và `npm audit`.
- Rà soát lại cấu hình Gitleaks, thu hẹp phạm vi ngoại lệ nhằm hạn chế bỏ sót thông tin nhạy cảm trong mã nguồn.

**Minh chứng:** [74b3ac9](https://github.com/GinNgo/hotel-saas-v2/commit/74b3ac9), [0d7ff14](https://github.com/GinNgo/hotel-saas-v2/commit/0d7ff14), [6c095f5](https://github.com/GinNgo/hotel-saas-v2/commit/6c095f5), [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41).

#### Tích hợp Gemini AI hỗ trợ tìm kiếm và gợi ý phòng

- Xây dựng `GeminiOptions`, `IGeminiAiClient` và `GeminiAiClient` để tích hợp Gemini 2.5 Flash từ phía Backend.
- Bổ sung cơ chế giới hạn độ dài nội dung yêu cầu, xử lý thông tin cá nhân trước khi gửi đến dịch vụ AI và sử dụng phương án dự phòng khi dịch vụ AI không khả dụng.
- Kết hợp nội dung yêu cầu của khách hàng với dữ liệu phòng, giá và tình trạng đặt phòng thực tế trong PostgreSQL để hạn chế việc AI đưa ra thông tin không phù hợp.
- Tích hợp kết quả gợi ý vào giao diện hỗ trợ khách hàng và chức năng tìm kiếm phòng trên trang `/booking`.
- Loại bỏ các thành phần xử lý AI giả lập trước đó, đồng thời chuẩn hóa cấu hình proxy và tài liệu kỹ thuật.

Phần mã nguồn tích hợp Gemini đã được triển khai. Việc cấu hình API Key thực tế và kiểm chứng đầy đủ khả năng hoạt động trên Staging được tiếp tục thực hiện trong Tuần 09.

**Minh chứng:** [bcffca1](https://github.com/GinNgo/hotel-saas-v2/commit/bcffca1), [a9777e6](https://github.com/GinNgo/hotel-saas-v2/commit/a9777e6), [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41).

#### Hoàn thiện phân hệ hóa đơn và báo cáo

- Trực tiếp triển khai `InvoicesController`, chức năng quản lý hóa đơn, tổng hợp công nợ theo tháng và tối ưu truy vấn doanh thu bằng SQL `GroupBy`.
- Bổ sung API tổng hợp dữ liệu báo cáo hỗ trợ AI tại `/api/reports/ai-summary`.
- Bổ sung cấu hình số tiền thanh toán 2.000 đồng trên môi trường Dev/Staging để hỗ trợ kiểm tra giao dịch VietQR.
- Xây dựng chức năng gửi hóa đơn PDF qua email và bổ sung cơ chế gửi email sau khi phát hành hóa đơn.
- Hoàn thiện giao diện xem trước và in hóa đơn khổ A4, sử dụng chung tại các màn hình thu ngân, đặt phòng, quản lý phòng, sổ hóa đơn và hồ sơ khách hàng.

Phần triển khai chính của hạng mục `GAP-05` được ghi nhận dưới tên An tại commit `97a0bbd`. Việc đối soát các chức năng hóa đơn và thanh toán trên Staging được tiếp tục thực hiện trong Tuần 09.

**Minh chứng:** [97a0bbd](https://github.com/GinNgo/hotel-saas-v2/commit/97a0bbd), [cd7bf3d](https://github.com/GinNgo/hotel-saas-v2/commit/cd7bf3d), [9cedb62](https://github.com/GinNgo/hotel-saas-v2/commit/9cedb62), [901942a](https://github.com/GinNgo/hotel-saas-v2/commit/901942a), [PR #42](https://github.com/GinNgo/hotel-saas-v2/pull/42).

### 2.2. Nguyễn Khôi Nguyên (24TX810011)

#### N01 – Xây dựng kịch bản kiểm thử tải tìm kiếm phòng

Trong Tuần 08, em tập trung xây dựng kịch bản kiểm thử tải cho chức năng tìm kiếm cơ sở lưu trú công khai trên hệ thống.

Em bổ sung file `public-search.k6.js` để mô phỏng các yêu cầu tìm kiếm của khách hàng tại 34 tỉnh/thành. Các yêu cầu kiểm thử bao gồm địa điểm, ngày nhận phòng, ngày trả phòng, số lượng khách và khoảng giá.

Kịch bản được chia thành ba mức tải:

| Mức kiểm thử | Số lượng người dùng ảo |
| :--- | :--- |
| Smoke | 5 VUs |
| Load | Tăng từ 10 đến 50 VUs |
| Stress | Tăng từ 10 đến 100 VUs |

Trong quá trình xây dựng kịch bản, em bổ sung cơ chế thống kê riêng các phản hồi HTTP 429 do hệ thống giới hạn tần suất gửi yêu cầu. Những phản hồi này không được tính chung với lỗi máy chủ, đồng thời thời gian phản hồi được đo trên các yêu cầu HTTP 200.

Em cũng tích hợp kịch bản mới vào hai file `run-load-tests.sh` và `run-load-tests.ps1` để thuận tiện khi thực hiện kiểm thử.

Kết quả kiểm tra cú pháp bằng `node --check` và `bash -n` đều thành công theo kết quả ghi nhận trong báo cáo cá nhân.

**Minh chứng:** [Commit 1380283](https://github.com/GinNgo/hotel-saas-v2/commit/1380283).

#### N02 – Rà soát phân hệ hóa đơn và báo cáo

Hạng mục `GAP-05` về phân hệ hóa đơn và tối ưu truy vấn báo cáo ban đầu nằm trong phần công việc được giao cho em.

Tuy nhiên, trong quá trình tích hợp Tuần 08, phần triển khai chính được An trực tiếp thực hiện tại commit `97a0bbd`. Em ghi nhận rõ nội dung này để phân biệt phần công việc của mình với phần mã nguồn do An triển khai.

Việc kiểm tra kết quả xuất hóa đơn PDF, mã QR, gửi hóa đơn qua email và đối soát thanh toán VietQR trên Staging chưa được hoàn thành đầy đủ trong tuần này.

#### Công việc chuyển tiếp

Trong Tuần 08, em đã hoàn thành việc xây dựng kịch bản kiểm thử tải tìm kiếm phòng nhưng chưa thực hiện đầy đủ các mức tải load và stress trên VPS Staging.

Em sẽ tiếp tục điều chỉnh cách đọc header `x-total-count`, thực hiện kiểm thử tải trên Staging và đối chiếu kết quả hoạt động của phân hệ hóa đơn trong Tuần 09.

**Minh chứng:**

- [Commit 1380283 – Kịch bản kiểm thử tải tìm kiếm phòng](https://github.com/GinNgo/hotel-saas-v2/commit/1380283).
- [Commit 680ce83 – Báo cáo cá nhân Tuần 08](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83).
- [Báo cáo cá nhân của Nguyễn Khôi Nguyên](BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md).

### 2.3. Trần Trọng Tân (24TX810025)

Trong Tuần 08, em tiếp tục triển khai các nội dung đã rà soát trong Tuần 07, tập trung vào bốn nhiệm vụ chính gồm Playwright E2E, thông báo SignalR cho phân hệ buồng phòng, kiểm thử phân quyền và hoàn thiện chức năng quản lý khách hàng.

#### T01 – Hoàn thiện kiểm thử Playwright E2E

Em xây dựng cấu hình Playwright và bổ sung các kịch bản kiểm thử cho những luồng nghiệp vụ chính của hệ thống, bao gồm tìm kiếm phòng, đặt phòng, thanh toán, quản lý đặt phòng, hoàn tiền, phân quyền và quản lý khách hàng.

Trong quá trình thực hiện, em điều chỉnh lại kịch bản thanh toán để phù hợp với quy trình VietQR và SePay thay cho luồng VNPay trước đó.

Em bổ sung các trường hợp kiểm thử token không hợp lệ, ngăn chặn xác nhận hoàn tiền trùng lặp, kiểm tra thông báo SignalR giữa hai phiên trình duyệt và kiểm tra chức năng quản lý khách hàng.

Kết quả được ghi nhận trong báo cáo kiểm thử cá nhân:

- Môi trường Local: 12/12 kịch bản Playwright thành công, không có bài kiểm thử thất bại hoặc bị bỏ qua, thời gian thực hiện 54,5 giây.
- Môi trường Staging: 3/3 kịch bản công khai thành công, thời gian thực hiện 6,5 giây.

Các kịch bản yêu cầu đăng nhập hoặc thay đổi dữ liệu trên Staging chưa được kiểm thử đầy đủ do chưa có bộ tài khoản và dữ liệu kiểm thử phù hợp. Em không sử dụng kết quả kiểm thử Local để kết luận toàn bộ các luồng trên Staging đã hoạt động thành công.

#### T02 – Hoàn thiện thông báo thời gian thực cho phân hệ buồng phòng

Qua quá trình rà soát ở Tuần 07, em nhận thấy giao diện buồng phòng vẫn phụ thuộc vào cơ chế cập nhật định kỳ, khiến trạng thái công việc chưa được cập nhật ngay khi có thay đổi từ các phân hệ khác.

Trong Tuần 08, em kết nối `NotificationService` vào `housekeeping.page.ts` để tiếp nhận các thông báo `ReceiveHousekeepingAlert` và `ReceiveReservationStatusUpdated`.

Em bổ sung điều kiện kiểm tra doanh nghiệp, chi nhánh và cơ chế hạn chế xử lý thông báo trùng lặp. Khi kết nối SignalR bị gián đoạn, hệ thống sử dụng cơ chế cập nhật định kỳ mỗi 10 giây để duy trì hoạt động.

Trong quá trình kiểm thử, em phát hiện tài khoản nhân viên buồng phòng bị chuyển hướng sang trang `/forbidden` do giao diện gọi một số API ngoài phạm vi được cấp quyền.

Em điều chỉnh lại cơ chế kiểm tra quyền trong `notification.service.ts` và `dashboard.page.ts` để chỉ thực hiện các yêu cầu phù hợp với quyền của tài khoản đang đăng nhập.

Sau khi sửa, em kiểm tra lại luồng đăng nhập, nhận công việc, thực hiện dọn phòng và hoàn tất công việc. Theo kết quả ghi nhận trên môi trường Local, các luồng kiểm thử này hoạt động đúng với quyền của nhân viên buồng phòng.

#### T03 – Xây dựng ma trận kiểm thử phân quyền RBAC

Em xây dựng `RbacPermissionMatrixE2ETests.cs` để kiểm tra quyền truy cập của 6 vai trò đối với 19 nhóm chức năng trong hệ thống.

Các bài kiểm thử sử dụng HTTP, JWT và PostgreSQL trên môi trường kiểm thử, nhằm đối chiếu quyền truy cập API với ma trận phân quyền đã được xác định.

Trong quá trình thực hiện, em phát hiện sự chưa thống nhất giữa quyền `ROLES` và `STAFF` tại một số endpoint trong `StaffController.cs`.

Em điều chỉnh lại các điều kiện phân quyền để những thao tác quản lý vai trò sử dụng đúng nhóm quyền tương ứng, đồng thời giữ các quyền đọc cần thiết cho chức năng phân công nhân sự.

Ngoài ra, khi kiểm thử phân hệ hóa đơn, em phát hiện lỗi HTTP 500 do EF Core không thể chuyển đổi một số biểu thức truy vấn sang SQL PostgreSQL.

Em điều chỉnh cách ánh xạ dữ liệu trong `InvoiceLedgerScope.cs`, `GetInvoicesQueryHandler.cs` và `GetMonthlyArSummaryQueryHandler.cs` để khắc phục lỗi mà không cần tải toàn bộ dữ liệu về bộ nhớ.

Kết quả được ghi nhận trong báo cáo cá nhân:

- Ma trận phân quyền: 114/114 tổ hợp kiểm tra thành công, tương ứng 19 nhóm chức năng và 6 vai trò.
- `RbacPermissionMatrixE2ETests`: 15/15 bài kiểm thử thành công.
- `CrossBranchSecurityE2ETests`: 7/7 bài kiểm thử thành công.

#### T04 – Hoàn thiện chức năng quản lý khách hàng

Qua quá trình rà soát, em nhận thấy danh sách khách hàng trước đó có thể bỏ sót những khách không có số điện thoại và chưa xử lý đầy đủ trạng thái VIP hoặc danh sách đen.

Em bổ sung cơ chế `GuestIdentity` để xác định khách hàng dựa trên những thông tin hiện có, bao gồm số điện thoại, email, tài khoản người dùng hoặc thông tin đặt phòng.

Việc sử dụng các thông tin định danh này giúp hạn chế trường hợp bỏ sót khách hàng hoặc gộp nhầm những khách hàng trùng tên.

Em cũng bổ sung chức năng cập nhật trạng thái VIP, danh sách đen và ghi chú khách hàng thông qua `ReservationSnapshot` JSON. Phương án này giúp hoàn thiện chức năng trong phạm vi Tuần 08 mà không cần thay đổi cấu trúc cơ sở dữ liệu.

Sau khi triển khai, em kiểm tra lại việc hiển thị khách không có số điện thoại, cập nhật thông tin khách hàng và lưu trạng thái sau khi tải lại trang.

Hiện tại, việc quản lý thông tin khách hàng vẫn dựa trên dữ liệu đặt phòng. Phần kế thừa trạng thái VIP và danh sách đen sang những đơn đặt phòng mới sẽ tiếp tục được hoàn thiện trong Tuần 09 thông qua việc xây dựng bảng `GuestProfile`.

#### Kết quả kiểm thử và tích hợp mã nguồn cá nhân

Sau khi hoàn thành các nhiệm vụ trên, em thực hiện kiểm thử lại trên môi trường Local và ghi nhận kết quả trong báo cáo cá nhân.

| Hạng mục | Kết quả ghi nhận |
| :--- | :--- |
| Backend Build | Thành công, không có lỗi hoặc cảnh báo |
| Backend Tests | 992/992 PASS |
| Frontend Build | Thành công |
| Frontend Vitest | 846/846 PASS trên 70 file |
| RBAC Matrix | 114/114 tổ hợp |
| Playwright Local | 12/12 PASS |
| Playwright Staging công khai | 3/3 PASS |
| Minh chứng giao diện | 24 ảnh |

Các kết quả trên thuộc đợt kiểm thử trên nhánh cá nhân, trước khi nhóm hoàn tất việc tích hợp và kiểm thử lại toàn bộ hệ thống.

Em đã commit phần công việc tại `965439e` ngày 29/11/2026 trên nhánh `feature/tan-week8-playwright-housekeeping-crm`.

Ngày 30/11/2026, phần mã nguồn được nhóm trưởng tích hợp vào nhánh `develop` tại commit `62dbd29`, đồng thời giữ nguyên commit gốc trên tài khoản GitHub cá nhân của em.

**Minh chứng:**

- [Commit dea8bb8 – Triển khai bổ sung ngày 26/11/2026](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8).
- [Commit 965439e – Hoàn thiện công việc Tuần 08](https://github.com/GinNgo/hotel-saas-v2/commit/965439e).
- [Commit 62dbd29 – Tích hợp mã nguồn vào develop](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29).
- [Báo cáo cá nhân của Trần Trọng Tân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md).
- [Thư mục ảnh minh chứng Tuần 08](evidence/week8/).

---

## 3. Kết quả kiểm thử và triển khai Tuần 08

### 3.1. Kết quả kiểm thử sau khi tích hợp mã nguồn

Sau khi tích hợp phần công việc của các thành viên, nhóm thực hiện kiểm thử tự động trên GitHub Actions để kiểm tra hoạt động của toàn bộ hệ thống.

Kết quả được ghi nhận tại commit `680ce83` ngày 30/11/2026 như sau:

| Hạng mục | Mốc mã nguồn | Kết quả | Minh chứng |
| :--- | :--- | :--- | :--- |
| Backend | `680ce83` | 994/994 bài kiểm thử thành công, gồm 816 Application, 1 Domain và 177 WebApi. | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |
| Frontend | `680ce83` | Build thành công, 849/849 bài kiểm thử trên 71 file. | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |
| RBAC HTTP E2E | `965439e` | 114/114 tổ hợp phân quyền, 15/15 bài kiểm thử RBAC thành công theo báo cáo cá nhân. | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) |
| Playwright Local | `965439e` | 12/12 kịch bản thành công theo kết quả kiểm thử cá nhân. | [Ảnh kết quả Playwright](evidence/week8/TEST-02-playwright-final-summary.png) |
| Playwright Staging | `965439e` | 3/3 kịch bản công khai thành công theo báo cáo cá nhân. Các luồng có xác thực chưa được kiểm thử đầy đủ. | [Báo cáo cá nhân của Tân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) |
| k6 Public Search | `1380283` | Kiểm tra cú pháp thành công, chưa thực hiện đầy đủ kiểm thử tải trên Staging. | [Báo cáo cá nhân của Nguyên](BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md) |

Nhóm phân biệt kết quả kiểm thử trên nhánh cá nhân với kết quả kiểm thử sau khi tích hợp mã nguồn để tránh nhầm lẫn về số lượng bài kiểm thử.

### 3.2. Đối chiếu kết quả kiểm thử giữa Tuần 07 và Tuần 08

| Giai đoạn | Commit SHA | Backend | Frontend | Minh chứng |
| :--- | :--- | :---: | :---: | :--- |
| Tuần 07 (24/11/2026) | `0ef301d` | 875/875 | 757/757 (60 file) | [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) |
| Kiểm thử cá nhân của Tân (29/11/2026) | `965439e` | 992/992 | 846/846 (70 file) | [Báo cáo kiểm thử cá nhân](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) |
| Tuần 08 (30/11/2026) | `680ce83` | 994/994 | 849/849 (71 file) | [CI Run 46431228415](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46431228415) |

So với mốc kiểm thử Tuần 07, tổng số bài kiểm thử Backend tăng thêm 119 và Frontend tăng thêm 92 bài.

Sự thay đổi về số lượng bài kiểm thử phản ánh các nội dung được bổ sung trong quá trình phát triển và tích hợp chức năng. Nhóm ghi nhận riêng từng mốc mã nguồn và kết quả kiểm thử để thuận tiện cho việc đối chiếu.

### 3.3. Kết quả triển khai trên VPS

Ngày 30/11/2026, nhóm tích hợp PR #44 vào nhánh `main` tại commit `a1b1d8d` và thực hiện triển khai lên VPS thông qua GitHub Actions.

Kết quả triển khai được ghi nhận thành công tại CD Run `46390407914`.

Nhóm kiểm tra lại các đường dẫn liên quan đến bảo mật và tình trạng hoạt động của hệ thống sau khi triển khai.

| Đường dẫn | Kết quả kiểm tra |
| :--- | :---: |
| `/metrics` | HTTP 403 |
| `/swagger` | HTTP 403 |
| `/swagger/index.html` | HTTP 403 |
| `/api/metrics` | HTTP 401 |
| `/api/swagger` | HTTP 401 |
| `/health` | HTTP 200 |
| `/health/ready` | HTTP 200 |

Trong đó, log triển khai xác nhận kết quả của `/metrics`, `/swagger`, `/health` và `/health/ready`. Các đường dẫn còn lại được tổng hợp theo kết quả kiểm tra trực tiếp của nhóm.

Kết quả trên cho thấy việc điều chỉnh cấu hình Caddy đã khắc phục được vấn đề truy cập các đường dẫn nội bộ, đồng thời các endpoint kiểm tra tình trạng hệ thống vẫn hoạt động bình thường.

**Minh chứng:**

- [Commit 4fe77be](https://github.com/GinNgo/hotel-saas-v2/commit/4fe77be).
- [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [Commit triển khai a1b1d8d](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d).
- [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

Việc triển khai thành công không đồng nghĩa với toàn bộ các luồng nghiệp vụ đã được kiểm thử trên Staging. Nhóm tiếp tục thực hiện các nội dung kiểm thử còn thiếu trong Tuần 09.

---

## 4. Khai báo sử dụng AI

Trong Tuần 08, các thành viên tiếp tục sử dụng AI để hỗ trợ phân tích mã nguồn, xây dựng chức năng, tìm nguyên nhân lỗi và bổ sung các trường hợp kiểm thử.

### 4.1. Ngô Võ Tuấn An

AI hỗ trợ rà soát cấu hình triển khai, cơ chế bảo mật đăng nhập, tích hợp Gemini, truy vấn báo cáo và xây dựng chức năng hóa đơn.

Trong quá trình thực hiện, một số nội dung cần được kiểm tra lại liên quan đến cấu hình Caddy, phạm vi truy cập dữ liệu, xử lý thông tin cá nhân khi sử dụng AI và sự phù hợp giữa kết quả gợi ý phòng với dữ liệu thực tế.

An đã điều chỉnh các nội dung liên quan và bổ sung kiểm thử trước khi tích hợp mã nguồn vào nhánh chung.

### 4.2. Nguyễn Khôi Nguyên

Em sử dụng AI để hỗ trợ xây dựng kịch bản kiểm thử tải cho chức năng tìm kiếm phòng và rà soát các tham số kiểm thử.

Trong quá trình thực hiện, em nhận thấy cần phân biệt phản hồi HTTP 429 do giới hạn tần suất gửi yêu cầu với lỗi máy chủ, đồng thời điều chỉnh cách đo thời gian phản hồi cho phù hợp.

Em đã cập nhật kịch bản kiểm thử và kiểm tra lại cú pháp. Phần kiểm thử tải thực tế trên Staging được tiếp tục thực hiện trong Tuần 09.

### 4.3. Trần Trọng Tân

Em sử dụng AI để hỗ trợ rà soát kiến trúc, triển khai các chức năng được phân công và xây dựng các trường hợp kiểm thử Playwright, SignalR, RBAC và Guest CRM.

Trong quá trình kiểm thử, em phát hiện một số vấn đề liên quan đến quyền truy cập của nhân viên buồng phòng, sự chưa thống nhất giữa quyền `ROLES` và `STAFF`, cũng như lỗi chuyển đổi truy vấn hóa đơn sang SQL PostgreSQL.

Em đối chiếu các đề xuất của AI với yêu cầu nghiệp vụ, xác định phạm vi cần điều chỉnh và sử dụng các kết quả kiểm thử để kiểm tra lại những thay đổi.

Các công việc có sử dụng AI hỗ trợ triển khai được ghi nhận trong báo cáo cá nhân và tài liệu khai báo AI của tuần. Em chịu trách nhiệm rà soát kết quả, quyết định phạm vi thay đổi và thực hiện commit trên nhánh cá nhân.

Chi tiết công cụ AI, phiên bản sử dụng, nội dung prompt và phần sinh viên đã sửa được trình bày tại [KHAI-BAO-AI-TUAN-08-DE-TAI-578.md](KHAI-BAO-AI-TUAN-08-DE-TAI-578.md).

---

## 5. Những công việc chưa hoàn thành và kế hoạch Tuần 09

### 5.1. Những nội dung cần tiếp tục thực hiện

Qua quá trình triển khai và kiểm thử trong Tuần 08, nhóm xác định một số nội dung cần tiếp tục hoàn thiện:

- Cấu hình Gemini API Key thực tế và kiểm chứng chức năng tìm kiếm, gợi ý phòng bằng AI trên Staging.
- Thực hiện đầy đủ kiểm thử tải k6 ở mức load và stress trên Staging.
- Kiểm tra lại chức năng xuất hóa đơn PDF, gửi hóa đơn qua email và đối soát thanh toán VietQR.
- Bổ sung tài khoản và dữ liệu kiểm thử phù hợp để thực hiện các kịch bản Playwright có xác thực trên Staging.
- Hoàn thiện cơ chế quản lý thông tin khách hàng độc lập với dữ liệu đặt phòng.
- Tiếp tục thực hiện quy trình commit cá nhân và ghi nhận đồng tác giả khi nhiều thành viên cùng đóng góp.

### 5.2. Kế hoạch thực hiện Tuần 09

| Thành viên | Công việc dự kiến |
| :--- | :--- |
| Ngô Võ Tuấn An | Cấu hình Gemini API Key trên Staging; chuẩn bị migration cho `GuestProfile`, `CashierShift`, `SmartLockDevice` và `SmartLockAccessLog`; xây dựng chức năng đa ngôn ngữ, chế độ giao diện sáng/tối và bổ sung Playwright vào quy trình CI. |
| Nguyễn Khôi Nguyên | Hoàn thiện kịch bản kiểm thử tải tìm kiếm phòng; chạy k6 trên Staging; đối soát hóa đơn PDF, email và thanh toán VietQR; nâng cấp biểu đồ doanh thu, hỗ trợ định giá bằng AI và rà soát khả năng tiếp cận giao diện. |
| Trần Trọng Tân | Xây dựng chức năng đóng/mở ca thu ngân; chuyển thông tin khách hàng sang bảng `GuestProfile`; phát triển chức năng quản lý khóa phòng thông minh; bổ sung các kịch bản Playwright liên quan đến in hóa đơn, gửi email và giao diện trên thiết bị di động; hoàn thiện nội dung đa ngôn ngữ cho phân hệ vận hành. |

Đối với các chức năng cần thay đổi cấu trúc cơ sở dữ liệu, nhóm sẽ phối hợp thống nhất entity, migration và các thành phần dùng chung trước khi triển khai trên nhánh cá nhân nhằm hạn chế xung đột khi tích hợp.

Chi tiết kế hoạch được trình bày tại:

- [KE-HOACH-CHI-TIET-TUAN-9.md](../team/KE-HOACH-CHI-TIET-TUAN-9.md).
- [GIAO-VIEC-VA-PROMPT-TUAN-9.txt](../team/GIAO-VIEC-VA-PROMPT-TUAN-9.txt).

---

## 6. Tổng kết

Trong Tuần 08, nhóm đã tiếp tục hoàn thiện các chức năng còn tồn đọng từ Tuần 07 và khắc phục những vấn đề phát sinh trong quá trình tích hợp mã nguồn.

Các thành viên đã có commit mã nguồn bằng tài khoản GitHub cá nhân. Riêng phần công việc của Tân về Playwright E2E, SignalR buồng phòng, ma trận kiểm thử phân quyền và Guest CRM đã được triển khai trên nhánh cá nhân và tích hợp vào nhánh `develop`.

Nhóm cũng bổ sung nội dung giải trình ba commit đứng tên `AI Engineer`, đối chiếu lại số liệu kiểm thử theo từng mốc mã nguồn và ghi nhận rõ các nội dung chưa hoàn thành.

Kết quả kiểm thử tự động tại mốc chốt Tuần 08 ghi nhận Backend đạt 994/994 và Frontend đạt 849/849 bài kiểm thử thành công. Việc triển khai qua PR #44 cũng đã khắc phục vấn đề truy cập các đường dẫn nội bộ theo góp ý của giảng viên.

Bên cạnh những kết quả đạt được, nhóm nhận thấy cần tiếp tục hoàn thiện việc kiểm thử trên Staging và thực hiện đầy đủ quy định ghi nhận đồng tác giả khi có nhiều thành viên cùng đóng góp vào một commit.

Trong Tuần 09, nhóm sẽ tiếp tục thực hiện các nhiệm vụ theo kế hoạch, đồng thời duy trì quy trình quản lý mã nguồn và ghi nhận kết quả kiểm thử theo góp ý của giảng viên hướng dẫn.
