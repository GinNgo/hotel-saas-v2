**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 11

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**GVHD:** Huỳnh Xuân Phụng ([phunghx@hcmute.edu.vn](mailto\:phunghx@hcmute.edu.vn))\
**Thời gian báo cáo:** 17/12/2026 – 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Báo cáo tiến độ:** [Báo cáo Tuần 11](BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md)

Trong Tuần 11, nhóm sử dụng AI để hỗ trợ lập trình, kiểm thử, tìm nguyên nhân lỗi, chuẩn bị biểu mẫu thực nghiệm người dùng và hoàn thiện tài liệu báo cáo.

Nội dung prompt được tóm tắt theo nhiệm vụ của từng thành viên.

## 1. Công cụ AI (Ô 1)

| Thành viên | MSSV | Công cụ AI |
| - | - | - |
| Ngô Võ Tuấn An | 24TX810001 | Google Antigravity |
| Nguyễn Khôi Nguyên | 24TX810011 | ChatGPT, OpenAI Codex |
| Trần Trọng Tân | 24TX810025 | ChatGPT, Google Antigravity |

## 2. Phiên bản/model (Ô 2)

| Thành viên | Công cụ AI | Phiên bản/model |
| - | - | - |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen |
| Nguyễn Khôi Nguyên | ChatGPT, OpenAI Codex | GPT-6.3 Astra |
| Trần Trọng Tân | ChatGPT, Google Antigravity | GPT-6.2 Sol, Gemini 4 Neon |

## 3. Prompt đã dùng (Ô 3)

### 3.1. Ngô Võ Tuấn An

**Hoàn thiện chức năng và giám sát hệ thống**

- Kiểm tra cách ghi nhật ký lỗi Gemini, bổ sung chức năng quản lý phụ thu và minibar tại trang thanh toán.

- Xây dựng API và giao diện giám sát theo CorrelationId dành cho SuperAdmin.

- Kiểm tra phân quyền, xử lý thông tin nhạy cảm trong nhật ký và bổ sung các bài kiểm thử liên quan.

**Kiểm tra bảo mật và khôi phục hệ thống**

- Thực hiện kiểm tra bảo mật bằng OWASP ZAP và phân loại các cảnh báo.

- Sao lưu và khôi phục dữ liệu PostgreSQL trên cơ sở dữ liệu kiểm thử riêng.

- Kiểm tra nguyên nhân lỗi lưu trạng thái rollback và chạy lại quá trình khôi phục phiên bản.

**Hoàn thiện tài liệu báo cáo**

- Cập nhật tài liệu SRS/SDD, sơ đồ thiết kế và hình ảnh minh chứng.

- Tổng hợp nội dung của các thành viên, đối chiếu số liệu kiểm thử và hoàn thiện dự thảo báo cáo cuối kỳ.

### 3.2. Nguyễn Khôi Nguyên

**Kiểm tra giao diện và khả năng tiếp cận**

- Đối chiếu kết quả đo độ phủ kiểm thử Frontend và chức năng giám sát.

- Kiểm tra lỗi không khớp giữa nội dung hiển thị và thuộc tính `aria-label` theo WCAG 2.1 AA.

- Bổ sung bài kiểm thử hồi quy cho giao diện tiếng Việt và tiếng Anh.

**Chuẩn bị khảo sát SUS và đo KPI-01**

- Xây dựng kịch bản trải nghiệm dành cho khách hàng và người quản lý.

- Chuẩn bị phiếu khảo sát SUS, mã tạo Google Forms và bảng tính tổng hợp kết quả.

- Xây dựng biểu mẫu ghi nhận thời gian từ khi khách tìm kiếm phòng đến khi giữ phòng thành công.

**Chuẩn bị báo cáo cuối kỳ**

- Tổng hợp kết quả kiểm thử hiệu năng, SignalR, độ phủ Frontend và khả năng tiếp cận.

- Đối chiếu số liệu với các biên bản kiểm thử đã có và biên soạn nội dung báo cáo theo phần được phân công.

### 3.3. Trần Trọng Tân

**Kiểm tra chức năng giám sát và kiểm thử hồi quy**

- Rà soát `ClientErrorTelemetryHandler`, `CorrelationInterceptor` và cơ chế xử lý thông tin nhạy cảm trong nhật ký.

- Kiểm tra phân quyền truy cập chức năng giám sát đối với từng vai trò.

- Chạy lại các bài kiểm thử Backend, Frontend và Playwright trên Local; kiểm tra các kịch bản Playwright chỉ đọc trên Staging.

**Kiểm tra quy tắc chống đặt phòng trùng**

- Thực hiện truy vấn chỉ đọc để đối chiếu dữ liệu đặt phòng trên Staging.

- Kiểm tra quy tắc thời gian đệm 30 phút giữa các lượt lưu trú và các trường hợp đặt phòng trùng.

**Chuẩn bị UAT, KPI và SUS**

- Chuẩn bị 29 kịch bản nghiệp vụ dành cho lễ tân, thu ngân và nhân viên buồng phòng.

- Chuẩn bị công cụ ghi nhận thời gian thao tác, khảo sát SUS và tổng hợp dữ liệu CSV.

- Diễn tập các kịch bản bằng Playwright và ghi nhận kết quả kiểm thử kỹ thuật.

**Hoàn thiện tài liệu báo cáo**

- Rà soát nội dung báo cáo tiến độ và khai báo sử dụng AI.

- Đối chiếu số liệu, lịch sử commit và kiểm tra các đường dẫn minh chứng.

## 4. Nội dung AI tạo ra (Ô 4)

### 4.1. Ngô Võ Tuấn An

- Mã nguồn và bài kiểm thử cho chức năng quản lý phụ thu, giám sát hệ thống và ghi nhận lỗi phía Client.

- Đề xuất chỉnh sửa kịch bản triển khai và khôi phục phiên bản.

- Bản dự thảo biên bản kiểm tra bảo mật, sao lưu và khôi phục dữ liệu.

- Sơ đồ thiết kế, nội dung cập nhật tài liệu và dự thảo báo cáo cuối kỳ.

### 4.2. Nguyễn Khôi Nguyên

- Đề xuất chỉnh sửa thuộc tính `aria-label` và các bài kiểm thử hồi quy.

- Phiếu khảo sát SUS, mã tạo Google Forms và bảng tính tổng hợp kết quả.

- Biểu mẫu ghi nhận thời gian thực hiện KPI-01.

- Bản dự thảo nội dung báo cáo về hiệu năng, SignalR và khả năng tiếp cận.

### 4.3. Trần Trọng Tân

- Danh mục kiểm tra chức năng giám sát, phân quyền và xử lý thông tin nhạy cảm.

- Truy vấn SQL đối chiếu dữ liệu đặt phòng và cấu hình thời gian đệm.

- Kịch bản diễn tập nghiệp vụ, công cụ hỗ trợ UAT, biểu mẫu KPI, SUS và mã tổng hợp dữ liệu CSV.

- Bảng tổng hợp kết quả kiểm thử, dự thảo báo cáo cá nhân và đề xuất chỉnh sửa báo cáo tiến độ, khai báo sử dụng AI.

## 5. Phần sinh viên đã kiểm tra, chỉnh sửa và hoàn thiện (Ô 5)

### 5.1. Ngô Võ Tuấn An

- Phát hiện lỗi xử lý trạng thái Folio do không thống nhất kiểu dữ liệu và biểu mẫu còn lưu thông tin cũ khi chuyển hóa đơn. Đã điều chỉnh và kiểm thử lại chức năng phụ thu.

- Khắc phục lỗi ký tự xuống dòng trong tệp `.rollback_state`. Kết quả diễn tập rollback sau khi sửa đạt 9,923 giây.

- Đối chiếu kết quả sao lưu và khôi phục, ghi nhận dữ liệu khớp 8/8 bảng và 710/710 dòng.

- Rà soát hình ảnh minh chứng, loại bỏ ảnh có thông tin nhạy cảm và đối chiếu số liệu trước khi đưa vào báo cáo.

- Kiểm tra kết quả CI/CD và triển khai phiên bản ngày 25/12/2026 trên VPS.

**Minh chứng:**

- [PR #75 – Chức năng phụ thu](https://github.com/GinNgo/hotel-saas-v2/pull/75).

- [PR #78 – Giám sát và ghi nhận lỗi](https://github.com/GinNgo/hotel-saas-v2/pull/78).

- [PR #84 – Tích hợp kết quả Tuần 11](https://github.com/GinNgo/hotel-saas-v2/pull/84).

- [Biên bản sao lưu và khôi phục](dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

### 5.2. Nguyễn Khôi Nguyên

- Phát hiện tên truy cập của liên kết đến trang giám sát thiếu nội dung “4-Tier” so với nhãn hiển thị. Đã chỉnh sửa và bổ sung bài kiểm thử hồi quy.

- Kết quả kiểm thử bố cục quản trị đạt 11/11 bài. Cần tiếp tục kiểm tra lại toàn trang trên Staging.

- Kiểm tra công thức tính điểm SUS, xử lý câu trả lời thiếu, mã người tham gia trùng và kết quả ngoài thang điểm.

- Kiểm tra các trường hợp đạt hoặc vượt ngưỡng 180 giây đối với KPI-01.

- Đối chiếu số liệu kiểm thử tải ngày 17/12 và giữ nguyên kết quả chưa đạt ngưỡng thời gian phản hồi.

Các biểu mẫu khảo sát đã được chuẩn bị nhưng chưa có dữ liệu người dùng thực tế để tính điểm SUS và KPI-01.

**Minh chứng:**

- [PR #88 – Công việc Tuần 11](https://github.com/GinNgo/hotel-saas-v2/pull/88).

- [Bộ tài liệu khảo sát SUS và KPI-01](../../SUS-Nguyen-Week11).

- [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md).

### 5.3. Trần Trọng Tân

- Đối chiếu mã nguồn chức năng ghi nhận lỗi phía Client đã được nhóm tích hợp, kết quả kiểm tra đạt 10/10 tiêu chí.

- Chạy lại kiểm thử ngày 22/12, ghi nhận Backend 1.148/1.148, Frontend 1.224/1.224 và Playwright Local 19/19 bài đạt.

- Kiểm tra 5/5 kịch bản chỉ đọc trên Staging. Còn 14 kịch bản chưa thực hiện trong đợt kiểm thử này do điều kiện tài khoản và quyền truy cập.

- Đối chiếu dữ liệu Staging, xác nhận 48/48 cơ sở có cấu hình thời gian đệm 30 phút và không phát hiện trường hợp đặt phòng trùng trong phạm vi kiểm tra.

- Điều chỉnh các bước kiểm tra trong kịch bản diễn tập UAT, xác minh kết quả 29/29 ca nghiệp vụ trên Local.

- Rà soát công cụ đo KPI, phiếu SUS và dữ liệu xuất CSV trước khi sử dụng trong thực nghiệm.

- Rà soát và chỉnh sửa báo cáo tiến độ, khai báo sử dụng AI; đối chiếu nội dung với lịch sử commit và kết quả kiểm thử.

Kết quả kiểm thử tự động được ghi nhận riêng với kết quả thực nghiệm người dùng. Nhóm chưa có phiếu SUS hợp lệ để tổng hợp điểm đánh giá.

**Minh chứng:**

- [Commit 6d5a80b](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b).

- [Báo cáo cá nhân Trần Trọng Tân](BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

- [Biên bản kiểm thử Playwright Tuần 11](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Biên bản đối chiếu dữ liệu M03](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).

- [Biên bản UAT, KPI và SUS Tuần 11](uat/HUMAN-UAT-KPI-SUS-WEEK11.md).

## Tài liệu đối chiếu

- [Phân công nhiệm vụ và bộ prompt thực hiện Tuần 11](../team/GIAO-VIEC-VA-PROMPT-TUAN-11.txt).

- [Báo cáo kế hoạch và kết quả kiểm thử](2026-12-25/35-Kiem-thu.md).

- [Nhật ký sử dụng AI của nhóm](../ai-usage-log/ai-usage-log.md).
