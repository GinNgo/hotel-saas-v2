**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 07

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 19/11/2026 – 24/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo:** `develop` [369537f](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), `main` [0ef301d](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d)  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md)

Trong Tuần 07, các thành viên sử dụng AI để hỗ trợ rà soát mã nguồn, hoàn thiện bảo mật, tích hợp thanh toán SePay, xây dựng hệ thống giám sát và chuẩn bị các trường hợp kiểm thử.

Trong quá trình thực hiện, mỗi thành viên kiểm tra lại nội dung do AI đề xuất và điều chỉnh cho phù hợp với kiến trúc, yêu cầu nghiệp vụ và tình trạng thực tế của hệ thống.

Các prompt dưới đây được tổng hợp theo nội dung công việc đã thực hiện, không phải bản sao nguyên văn toàn bộ lịch sử trao đổi với AI. Những công việc bổ sung sau ngày 24/11/2026 được ghi nhận riêng để tránh nhầm lẫn với kết quả của Tuần 07.

---

## 1. Ngô Võ Tuấn An (24TX810001)

**Vai trò:** Nhóm trưởng, phụ trách kiến trúc hệ thống, bảo mật, thanh toán SePay, giám sát hệ thống và CI/CD.

### Ô 1. Công cụ AI

Google Antigravity IDE.

### Ô 2. Phiên bản / model

Gemini 4 Neon.

### Ô 3. Prompt đã dùng

1. **Rà soát kiến trúc và bảo mật:** Kiểm tra cơ chế lưu trữ RefreshToken, phân quyền người dùng và phạm vi truy cập dữ liệu giữa các doanh nghiệp, chi nhánh. Chuyển sang lưu mã băm SHA-256 cho RefreshToken, loại bỏ cơ chế bỏ qua phân quyền của SuperAdmin và khắc phục các trường hợp truy cập dữ liệu không đúng phạm vi. Bổ sung giới hạn tần suất gửi yêu cầu, chặn dữ liệu seed và token mock trên môi trường Production.

2. **Tích hợp thanh toán SePay:** Xây dựng webhook tiếp nhận thông báo thanh toán từ SePay, bổ sung API Key riêng cho từng chi nhánh và cơ chế xác thực bằng HMAC-SHA256. Điều chỉnh quy trình thanh toán B2C sang VietQR, đồng thời sử dụng SignalR để cập nhật trạng thái thanh toán trên giao diện thu ngân.

3. **Hoàn thiện hệ thống giám sát:** Chuẩn hóa nhật ký hệ thống theo định dạng JSON, bổ sung Audit Log cấp nền tảng và các bài kiểm thử liên quan. Xây dựng dashboard Grafana tiếng Việt và đưa cấu hình giám sát vào quy trình triển khai tự động trên VPS.

4. **Rà soát góp ý của giảng viên:** Đối chiếu lịch sử commit của các thành viên trong Tuần 05–06, bổ sung nội dung giải trình và kiểm tra cấu hình Caddy đối với hai đường dẫn `/metrics` và `/swagger`. Phần khắc phục cấu hình trên VPS được thực hiện bổ sung trong Tuần 08.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Phần xử lý ban đầu trong `GetPrintableInvoiceQueryHandler` vẫn cho phép truy cập đầy đủ thông tin hóa đơn chỉ bằng mã xác nhận gồm 6 ký tự. Điều này có thể làm lộ thông tin cá nhân của khách hàng.
- Cách cập nhật trạng thái bất đồng bộ trong `copySepayWebhookUrl` khiến bài kiểm thử tại `policies.page.spec.ts` không ổn định giữa các lần chạy.
- Cấu hình Gitleaks ban đầu nhận diện nhầm API Key công khai của Firebase Web Client và một số khóa lưu trữ trạng thái giao diện là thông tin nhạy cảm.
- Trong quá trình khắc phục bổ sung ở Tuần 08, quy tắc chặn `/metrics` và `/swagger` do AI đề xuất chưa phù hợp với thứ tự xử lý của Caddy, khiến các đường dẫn vẫn trả về HTTP 200.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Điều chỉnh `GetPrintableInvoiceQueryHandler.cs` để yêu cầu phiên xác thực hợp lệ hoặc `LookupToken` đầy đủ, chưa bị thu hồi khi truy cập thông tin hóa đơn. Bổ sung `GetPrintableInvoiceTests.cs` để kiểm tra lại các trường hợp truy cập.
- Sửa cơ chế cập nhật trạng thái trong `copySepayWebhookUrl` từ bất đồng bộ sang đồng bộ tại commit [369537f](https://github.com/GinNgo/hotel-saas-v2/commit/369537f).
- Rà soát và điều chỉnh allowlist trong `.gitleaks.toml`, chỉ áp dụng ngoại lệ đối với những cấu hình công khai cần thiết.
- Kiểm tra lại các thay đổi sau khi tích hợp PR #30. Kết quả CI ngày 24/11/2026 ghi nhận Backend đạt 875/875 và Frontend đạt 757/757 bài kiểm thử thành công.
- Ngày 30/11/2026, nhóm tiếp tục điều chỉnh cấu hình Caddy bằng khối `handle` tại commit `4fe77be`. Sau khi triển khai qua PR #44, kết quả kiểm tra xác nhận `/metrics` và `/swagger` trả về HTTP 403. Đây là nội dung bổ sung trong Tuần 08 để khắc phục góp ý của giảng viên, không tính vào kết quả hoàn thành của Tuần 07.

**Minh chứng:**

- [PR #30 – Tích hợp mã nguồn Tuần 07](https://github.com/GinNgo/hotel-saas-v2/pull/30).
- [Commit 369537f – Sửa lỗi kiểm thử frontend](https://github.com/GinNgo/hotel-saas-v2/commit/369537f).
- [CI Run 45266821566 – Kết quả kiểm thử Tuần 07](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566).
- [PR #44 – Khắc phục cấu hình Caddy](https://github.com/GinNgo/hotel-saas-v2/pull/44).
- [CD Run 46390407914 – Kết quả triển khai ngày 30/11](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

---

## 2. Nguyễn Khôi Nguyên (24TX810011)

**Vai trò:** Phụ trách phân hệ hóa đơn, báo cáo, tối ưu truy vấn dữ liệu và kiểm thử hiệu năng k6.

### Ô 1. Công cụ AI

OpenAI Codex.

### Ô 2. Phiên bản / model

GPT-6 Astra.

### Ô 3. Prompt đã dùng

1. **N01 – Rà soát bộ kiểm thử tải k6:** Kiểm tra các kịch bản `vnpay-checkout-ipn.k6.js` và `signalr-hub.k6.js`. Loại bỏ secret mặc định và token mock khỏi mã nguồn. Điều chỉnh cấu hình kiểm thử theo ba mức tải smoke, load và stress để thuận tiện cho việc kiểm tra hiệu năng của hệ thống.

2. **N02 – Kiểm tra phân quyền báo cáo:** Rà soát `GetGroupAnalyticsQueryHandler.cs` để bảo đảm người dùng chỉ được truy cập dữ liệu báo cáo trong phạm vi được cấp quyền. Kiểm tra điều kiện `IsTenantWide` và ngữ cảnh chi nhánh trước khi thực hiện truy vấn.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Các kịch bản k6 trước đó vẫn sử dụng secret dự phòng và token mock để thuận tiện khi kiểm thử trên máy cá nhân. Cách xử lý này chưa phù hợp khi đưa mã nguồn vào quy trình CI hoặc thực hiện kiểm thử trên Staging.
- Phần kiểm tra quyền trong `GetGroupAnalyticsQueryHandler` chưa phân biệt đầy đủ giữa quyền xem báo cáo của một chi nhánh và quyền xem báo cáo toàn doanh nghiệp.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Em rà soát và loại bỏ secret VNPay mặc định cùng `dev-mock-token` khỏi các kịch bản k6. Đồng thời, em điều chỉnh lại cấu hình theo ba mức tải smoke, load và stress.
- Em bổ sung điều kiện kiểm tra phạm vi truy cập trong `GetGroupAnalyticsQueryHandler.cs`, bảo đảm các yêu cầu không đủ quyền hoặc không có ngữ cảnh chi nhánh hợp lệ sẽ bị từ chối.
- Các thay đổi được thực hiện tại commit [d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ngày 22/11/2026 và tích hợp qua PR #29.
- Trong Tuần 07, em mới hoàn thành phần rà soát và điều chỉnh kịch bản kiểm thử, chưa thực hiện đầy đủ kiểm thử tải trên VPS Staging. Vì vậy, em chưa sử dụng các kết quả này để kết luận về khả năng chịu tải thực tế của hệ thống.

**Công việc chuyển tiếp:** Hoàn thiện `InvoicesController`, tối ưu truy vấn `GetRevenueSummaryQueryHandler`, xây dựng `public-search.k6.js` và thực hiện kiểm thử tải trên Staging trong Tuần 08.

**Minh chứng:**

- [Commit d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069).
- [PR #29 – Rà soát k6 và bảo mật báo cáo](https://github.com/GinNgo/hotel-saas-v2/pull/29).
- [Kế hoạch thực hiện Tuần 08](../team/KE-HOACH-CHI-TIET-TUAN-8.md).

---

## 3. Trần Trọng Tân (24TX810025)

**Vai trò:** Phụ trách nghiệp vụ vận hành PMS, quản lý buồng phòng, quản lý khách hàng, kiểm thử E2E và phân quyền.

### Ô 1. Công cụ AI

- Google Antigravity IDE.

### Ô 2. Phiên bản / model

- Gemini 4 Neon.

### Ô 3. Prompt đã dùng

1. **Rà soát phân hệ buồng phòng:** Kiểm tra mã nguồn `housekeeping.page.ts` và cơ chế nhận thông báo hiện tại. Đề xuất cách kết nối với `NotificationService` để giao diện tự động cập nhật khi trạng thái phòng thay đổi, đồng thời hạn chế phụ thuộc vào cơ chế cập nhật định kỳ.

2. **Rà soát phân hệ quản lý khách hàng:** Kiểm tra `GetGuestDirectoryQuery.cs`, `UpdateGuestNotesCommand.cs` và các dữ liệu liên quan đến khách hàng. Xác định cách xử lý trường hợp khách không có số điện thoại, tránh gộp nhầm khách hàng trùng tên và bổ sung trạng thái VIP, danh sách đen mà không làm thay đổi cấu trúc cơ sở dữ liệu hiện tại.

3. **Chuẩn bị kiểm thử Playwright E2E:** Rà soát các luồng đặt phòng, nhận phòng, trả phòng và thanh toán sau những thay đổi của hệ thống. Điều chỉnh kịch bản kiểm thử theo quy trình thanh toán VietQR và SePay thay cho luồng VNPay trước đó.

4. **Rà soát ma trận phân quyền:** Kiểm tra các quyền truy cập tương ứng với 19 chức năng và 6 vai trò trong hệ thống. Xác định các trường hợp người dùng không được phép truy cập API hoặc dữ liệu ngoài phạm vi chi nhánh được cấp quyền.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Kịch bản Playwright E2E ban đầu vẫn sử dụng luồng thanh toán VNPay, trong khi nhóm đã chuyển giao diện thanh toán B2C sang VietQR và SePay.
- Một số trường hợp kiểm thử phân quyền chưa phù hợp với quyền thực tế của tài khoản `HOUSEKEEPER`, đặc biệt là quyền truy cập `/api/reservations`.
- Khi rà soát phân hệ quản lý khách hàng, em nhận thấy nếu chỉ sử dụng tên hoặc số điện thoại để xác định khách hàng thì có thể bỏ sót khách không có số điện thoại hoặc gộp nhầm những khách hàng trùng tên.
- Các đề xuất về buồng phòng và quản lý khách hàng cần được đối chiếu thêm với mã nguồn hiện tại để tránh ảnh hưởng đến những chức năng đã được các thành viên khác triển khai.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Em kiểm tra lại các đề xuất của AI dựa trên mã nguồn tại commit `369537f` để xác định những chức năng còn thiếu hoặc cần điều chỉnh.
- Đối với phần kiểm thử thanh toán, em cập nhật các kịch bản theo quy trình VietQR và SePay, đồng thời loại bỏ những trường hợp không còn phù hợp với nghiệp vụ hiện tại.
- Về phân quyền, em rà soát quyền truy cập của từng vai trò để chuẩn bị ma trận kiểm thử, trong đó chú trọng các trường hợp liên quan đến quyền truy cập của nhân viên buồng phòng.
- Đối với phân hệ quản lý khách hàng, em tìm hiểu cách xác định danh tính khách hàng nhằm tránh bỏ sót khách không có số điện thoại hoặc gộp nhầm những khách hàng trùng tên. Em ưu tiên lựa chọn phương án phù hợp với cấu trúc cơ sở dữ liệu hiện tại.

Trong Tuần 07, em tập trung vào việc rà soát mã nguồn và xác định những nội dung cần triển khai. Các chức năng và bài kiểm thử chưa được hoàn thành đầy đủ trong thời gian báo cáo.

Ngày 26/11/2026, em tiếp tục triển khai Playwright E2E, Housekeeping SignalR, ma trận phân quyền và Guest CRM trên nhánh cá nhân tại commit [dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8), gồm 29 file thay đổi.

Phần triển khai này không thay đổi `ApplicationDbContext`, `SeedData` hoặc bổ sung migration mới. Kết quả được ghi nhận trong Tuần 08, không tính là công việc đã hoàn thành trong Tuần 07.

**Minh chứng:**

- [Commit 369537f – Mốc mã nguồn dùng để đối chiếu](https://github.com/GinNgo/hotel-saas-v2/commit/369537f).
- [Commit dea8bb8 – Triển khai bổ sung ngày 26/11/2026](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8).
- [Kế hoạch thực hiện Tuần 08](../team/KE-HOACH-CHI-TIET-TUAN-8.md).

---

## 4. Tổng hợp minh chứng GitHub

Nhóm tổng hợp các commit, Pull Request và kết quả kiểm thử liên quan đến nội dung sử dụng AI trong Tuần 07 như sau:

| Thành viên | Minh chứng | Nội dung | Thời gian |
| :--- | :--- | :--- | :--- |
| Nguyễn Khôi Nguyên | [d86b069](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069), [PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29) | Rà soát k6 và bổ sung kiểm tra phân quyền báo cáo. | 22/11/2026 |
| Ngô Võ Tuấn An | [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30), [369537f](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), [0ef301d](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d) | Hoàn thiện kiến trúc, bảo mật, thanh toán SePay, giám sát hệ thống và tích hợp mã nguồn. | 24/11/2026 |
| Nhóm | [CI Run 45266821566](https://github.com/GinNgo/hotel-saas-v2/actions/runs/45266821566) | Backend 875/875 và Frontend 757/757 bài kiểm thử thành công. | 24/11/2026 |

### Minh chứng bổ sung sau Tuần 07

| Thành viên | Minh chứng | Nội dung | Thời gian |
| :--- | :--- | :--- | :--- |
| Trần Trọng Tân | [dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) | Triển khai Playwright E2E, Housekeeping SignalR, ma trận phân quyền và Guest CRM trên nhánh cá nhân. | 26/11/2026 |
| Ngô Võ Tuấn An | [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44), [CD Run 46390407914](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) | Khắc phục cấu hình Caddy theo góp ý của giảng viên trong Tuần 06. | 30/11/2026 |

Các minh chứng bổ sung được trình bày để làm rõ quá trình thực hiện và khắc phục những nội dung còn thiếu. Nhóm không sử dụng kết quả của Tuần 08 để thay thế kết quả đã chốt trong Tuần 07.

---

## 5. Nhận xét chung về việc sử dụng AI

Trong quá trình thực hiện đề tài, AI giúp nhóm tiết kiệm thời gian rà soát mã nguồn, tìm nguyên nhân lỗi và xây dựng các trường hợp kiểm thử.

Tuy nhiên, một số nội dung do AI đề xuất chưa phù hợp với kiến trúc, nghiệp vụ hoặc yêu cầu bảo mật của hệ thống. Các thành viên cần kiểm tra lại những nội dung này trước khi sử dụng, đặc biệt đối với các chức năng liên quan đến phân quyền, thanh toán và dữ liệu khách hàng.

Nhóm tiếp tục sử dụng AI như một công cụ hỗ trợ trong quá trình phát triển. Các thành viên chịu trách nhiệm rà soát, điều chỉnh và kiểm thử phần mã nguồn thuộc phạm vi công việc được phân công.
