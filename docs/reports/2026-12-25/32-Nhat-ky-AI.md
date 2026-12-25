**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# 32. NHẬT KÝ SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày báo cáo:** 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)

| STT | Họ và tên | MSSV |
| :-: | - | :-: |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 |
| 3 | Trần Trọng Tân | 24TX810025 |

## 1. Tổng quan sử dụng AI

Trong quá trình thực hiện đề tài, nhóm sử dụng AI để hỗ trợ phân tích yêu cầu, thiết kế hệ thống, lập trình, kiểm thử, tìm nguyên nhân lỗi và hoàn thiện tài liệu.

Theo các bản khai từ Tuần 01 đến Tuần 11 tại phiên bản `76882dc`, nhóm đã tổng hợp:

| Nội dung | Số lượng |
| - | -: |
| Câu lệnh trích từ bản khai | 42 |
| Nội dung mô tả hoặc tóm tắt công việc | 74 |
| **Tổng số mục khai báo** | **116** |
| Tình huống kiểm tra và chỉnh sửa đầu ra AI được ghi riêng | 12 |

Một mục khai báo có thể bao gồm nhiều lượt trao đổi với AI. Số liệu trên không đại diện cho toàn bộ lịch sử hội thoại.

Chi tiết được lưu tại [Phụ lục 32A – Đối chiếu prompt theo tuần và thành viên](32A-Doi-chieu-prompt.md) và [Nhật ký sử dụng AI](../../ai-usage-log/ai-usage-log.md).

## 2. Nội dung sử dụng AI theo từng tuần

| Tuần | Ngô Võ Tuấn An | Nguyễn Khôi Nguyên | Trần Trọng Tân | Số mục |
| - | - | - | - | -: |
| [01](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-1-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L147-L225) | Gemini, ChatGPT/Codex: Kiến trúc, xác thực, phân quyền và CI/CD | ChatGPT/Codex: Hạng phòng, phòng và bảng giá | Gemini: Trạng thái và điều phối buồng phòng | 17 |
| [02](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-2-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L177-L206) | Antigravity, ChatGPT: Vị trí, phiên đăng nhập và tích điểm | Antigravity: Lịch phòng và đặt phòng tại quầy | ChatGPT: Nhận phòng, trả phòng và kiểm soát giao dịch trùng | 10 |
| [03](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/BAO-CAO-NOP-TUAN-3-VA-KHAI-BAO-AI-CHINH-THUC.md?plain=1#L180-L312) | Antigravity: Dữ liệu địa giới và báo cáo chuỗi | Antigravity: Bộ lọc, báo giá và cách ly chi nhánh | ChatGPT/Codex: Giữ phòng, tra cứu và bảo vệ dữ liệu khách | 10 |
| [04](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-4-NGAN-GON.md?plain=1#L10-L71) | Antigravity: VNPay, xác thực email và giao diện | Codex: Excel, hóa đơn PDF và VietQR | Antigravity: Thông báo, gia hạn giữ phòng và hủy đơn | 11 |
| [05–06](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-05-06-DE-TAI-578.md?plain=1#L18-L239) | Antigravity: OTP, triển khai và giám sát | Codex: Hóa đơn QR, báo cáo và kiểm thử tải | Antigravity, Codex: Hoàn tiền, SignalR và kiểm thử liên chi nhánh | 16 |
| [07](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-07-DE-TAI-578.md?plain=1#L18-L158) | Antigravity: Phân quyền, SePay và giám sát | Codex: Kiểm thử tải bằng k6 và phân quyền báo cáo | Antigravity: Hồ sơ khách, vận hành và kiểm thử E2E | 10 |
| [08](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-08-DE-TAI-578.md?plain=1#L16-L317) | Antigravity: Đăng nhập, tìm kiếm và CI/CD | Kiro: Kiểm thử tải chức năng tìm kiếm phòng | Antigravity: Buồng phòng, hồ sơ khách và Playwright | 11 |
| [09](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-09-DE-TAI-578.md?plain=1#L17-L443) | Antigravity: Dữ liệu kiểm thử, triển khai và tìm kiếm | Kiro (theo bản khai Tuần 09): Kiểm thử tải và biểu đồ doanh thu | Antigravity: Playwright và chuẩn bị nghiệm thu | 16 |
| [10](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-10-DE-TAI-578.md?plain=1#L17-L274) | Antigravity: Xác thực, thanh toán và giữ phòng | ChatGPT, OpenAI Codex: Danh mục tỉnh, kiểm thử tải và SignalR | Antigravity: Nhận phòng, hóa đơn và kịch bản nghiệm thu | 11 |
| [11](../KHAI-BAO-AI-TUAN-11-DIEN-FORM.md) | Antigravity: Giám sát, khôi phục và báo cáo khóa luận | ChatGPT, OpenAI Codex: Khả năng tiếp cận, SUS và KPI-01 | ChatGPT, Antigravity: Kiểm thử, đối chiếu dữ liệu và chuẩn bị UAT | 4 |
| **Tổng cộng** | | | | **116** |

Số mục Tuần 11 được giữ theo bản khai nhóm tại [phiên bản 76882dc](https://github.com/GinNgo/hotel-saas-v2/blob/76882dc3df82375e0bd474987e7acc23da67f2e9/docs/reports/KHAI-BAO-AI-TUAN-11-DIEN-FORM.md). Bản khai cập nhật ngày 25/12 đã phân chia nội dung theo từng thành viên và không được tính thêm vào số liệu trên.

Riêng Tuần 09, thông tin công cụ sử dụng để sửa biểu đồ doanh thu chưa thống nhất giữa bản khai của Nguyên và mục 005 trong nhật ký AI. Nội dung này cần được đối chiếu với lịch sử sử dụng của thành viên phụ trách.

## 3. Khai báo sử dụng AI Tuần 11

### 3.1. Công cụ và phiên bản/model

| Thành viên | Công cụ AI | Phiên bản/model |
| - | - | - |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen |
| Nguyễn Khôi Nguyên | ChatGPT, OpenAI Codex | GPT-6.3 Astra |
| Trần Trọng Tân | ChatGPT, Google Antigravity | GPT-6.2 Sol, Gemini 4 Neon |

Tên công cụ và mô hình được ghi theo khai báo của từng thành viên.

**Tài liệu đối chiếu:**

- [Báo cáo tiến độ Tuần 11](../BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md).

- [Khai báo sử dụng AI Tuần 11](../KHAI-BAO-AI-TUAN-11-DIEN-FORM.md).

### 3.2. Nội dung hỗ trợ và kết quả kiểm tra

| Thành viên | Nội dung AI hỗ trợ | Kết quả kiểm tra và chỉnh sửa |
| - | - | - |
| Ngô Võ Tuấn An | Quản lý phụ thu và minibar | Điều chỉnh cách xử lý trạng thái Folio và đặt lại biểu mẫu khi chuyển hóa đơn. |
| Ngô Võ Tuấn An | Giám sát hệ thống, sao lưu và khôi phục dữ liệu | Khắc phục lỗi tệp `.rollback_state`. Kết quả diễn tập rollback đạt 9,923 giây. |
| Ngô Võ Tuấn An | Sơ đồ thiết kế và báo cáo khóa luận | Đối chiếu số liệu, rà soát tài liệu và loại bỏ ảnh có thông tin nhạy cảm. |
| Nguyễn Khôi Nguyên | Kiểm tra khả năng tiếp cận giao diện | Sửa thuộc tính `aria-label` của liên kết giám sát. Kiểm thử hồi quy đạt 11/11 bài. |
| Nguyễn Khôi Nguyên | Phiếu SUS, Google Forms và biểu mẫu KPI-01 | Kiểm tra công thức tính điểm và thời gian thao tác. Chưa có dữ liệu người dùng thực tế. |
| Trần Trọng Tân | Kiểm tra chức năng giám sát, phân quyền và Playwright | Kiểm tra 10/10 tiêu chí ghi nhận lỗi phía Client. Playwright Local đạt 19/19 kịch bản. |
| Trần Trọng Tân | Truy vấn SQL và chuẩn bị công cụ UAT, KPI, SUS | Đối chiếu cấu hình thời gian đệm của 48/48 cơ sở. Diễn tập kỹ thuật 29/29 ca nghiệp vụ trên Local. |

**Minh chứng:**

- [PR #75 – Điều chỉnh chức năng phụ thu](https://github.com/GinNgo/hotel-saas-v2/pull/75).

- [PR #78 – Giám sát và ghi nhận lỗi](https://github.com/GinNgo/hotel-saas-v2/pull/78).

- [Biên bản sao lưu và khôi phục dữ liệu](../dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

- [PR #88 – Công việc Tuần 11 của Nguyên](https://github.com/GinNgo/hotel-saas-v2/pull/88).

- [Báo cáo cá nhân Nguyễn Khôi Nguyên](../BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md).

- [Báo cáo cá nhân Trần Trọng Tân](../BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

## 4. Các tình huống kiểm tra và chỉnh sửa đầu ra AI

Trong quá trình triển khai, nhóm phát hiện một số đề xuất của AI chưa phù hợp với kiến trúc, quy tắc nghiệp vụ hoặc môi trường vận hành. Các trường hợp đã được ghi nhận trong nhật ký sử dụng AI như sau:

| Mục | Thời gian | Thành viên | Vấn đề và cách xử lý | Minh chứng |
| :-: | - | - | - | - |
| 001 | 03/10 | An | Mẫu đăng ký MediatR cũ gây lỗi biên dịch. Điều chỉnh cách đăng ký và kiểm tra lại bản dựng .NET. | [4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) |
| 002 | 04/10 | An | Luồng gia hạn phiên chưa kiểm tra doanh nghiệp bị đình chỉ. Bổ sung bước kiểm tra trạng thái trước khi cấp phiên mới. | [4acf372](https://github.com/GinNgo/hotel-saas-v2/commit/4acf37263e15025b43ae894deea337980f18b8e1) |
| 003 | 06–08/10 | Nguyên | Xóa phòng đã phát sinh giao dịch có thể ảnh hưởng dữ liệu lịch sử. Bổ sung kiểm tra đặt phòng liên quan trước khi xóa. | [cafb63e](https://github.com/GinNgo/hotel-saas-v2/commit/cafb63ee7bb30b2f5ac7788dcff6389e3f6c08bd) |
| 004 | 09–12/10 | Tân | Phòng sau bảo trì chưa chuyển được về trạng thái sạch. Bổ sung quy tắc chuyển trạng thái và xử lý cập nhật đồng thời. | [5e39c97](https://github.com/GinNgo/hotel-saas-v2/commit/5e39c97b9ff6dce7e71f691c708530e5571732ca) |
| 005 | 05/12 | Nguyên | Giá trị rỗng trong biểu đồ doanh thu gây lỗi định dạng tiền. Bổ sung kiểm tra `null` và chạy lại bản dựng Angular. | [8c89a1d](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d76f2933c1c87859cc78efaa30a99a9773), [79ce34e](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e8adc825d80a4f6c22d6ff180bf0322d99) |
| 006 | 14/12 | An | Container chưa đọc được cấu hình Firebase. Điều chỉnh cấu hình triển khai và bổ sung bước xác minh chữ ký. | [a458469](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0) |
| 007 | 14/12 | An | Hóa đơn tại quầy thiếu mã QR và mã số thuế. Bổ sung thông tin theo dữ liệu đặt phòng và cấu hình mẫu in. | [1c9364e](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b) |
| 008 | 14/12 | An | Nút thao tác bị tràn khỏi thẻ phòng và màu chữ chưa đủ tương phản. Điều chỉnh bố cục, màu sắc và kiểm thử lại. | [4752e4b](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) |
| 009 | 15/12 | An | Trùng dữ liệu liên kết tài khoản khi đăng nhập Google. Bổ sung kiểm tra tài khoản hiện có và xử lý trùng tên đăng nhập. | [7663f97](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09) |
| 010 | 15/12 | An | Mất tham số khi quay lại trang giữ phòng sau đăng nhập. Điều chỉnh cách chuyển trang và xử lý dữ liệu bản nháp. | [419e822](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b) |
| 011 | 16/12 | An | Trình duyệt tiếp tục hiển thị biểu tượng cũ sau khi triển khai. Điều chỉnh cấu hình lưu đệm Nginx và khai báo biểu tượng. | [a1e24cf](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb) |
| 012 | 16/12 | An | Trang tra cứu công khai có thể hiển thị mã mở cửa trước khi khách nhận phòng. Giới hạn việc cấp mã theo trạng thái nhận phòng tại quầy. | [365033e](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [5947e42](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19) |

Chi tiết yêu cầu, đề xuất của AI và nội dung sinh viên chỉnh sửa được lưu trong [nhật ký kỹ thuật](../../ai-usage-log/ai-usage-log.md).

## 5. Kiểm tra và quản lý kết quả do AI hỗ trợ

- Mã nguồn do AI đề xuất được kiểm tra theo yêu cầu nghiệp vụ, kiến trúc hệ thống và quy ước lập trình của nhóm.

- Các thay đổi được kiểm tra thông qua build, kiểm thử tự động Backend, Frontend, Playwright E2E và các công cụ kiểm tra bảo mật.

- Số liệu báo cáo được đối chiếu với kết quả kiểm thử và nhật ký triển khai tại từng thời điểm.

- Kết quả diễn tập tự động không được sử dụng thay cho dữ liệu thực nghiệm người dùng.

- Thông tin đăng nhập, dữ liệu khách hàng và thông tin nhạy cảm được loại bỏ khỏi nội dung minh chứng.

Các lượt sử dụng AI để hỗ trợ tổng hợp hồ sơ ngày 23–25/12 được ghi riêng trong nhật ký và không tính thêm vào 116 mục đã thống kê.

Nhóm tiếp tục bổ sung lịch sử prompt gốc đối với những nội dung hiện chỉ lưu dưới dạng tóm tắt.

## 6. Tài liệu minh chứng

- [Nhật ký sử dụng AI của nhóm](../../ai-usage-log/ai-usage-log.md).

- [Phụ lục 32A – Đối chiếu prompt theo tuần và thành viên](32A-Doi-chieu-prompt.md).

- [Khai báo sử dụng AI Tuần 11](../KHAI-BAO-AI-TUAN-11-DIEN-FORM.md).

- [Báo cáo chất lượng mã nguồn](34-Chat-luong-ma.md).

- [Báo cáo kế hoạch và kết quả kiểm thử](35-Kiem-thu.md).

- [Báo cáo tích hợp và triển khai liên tục](36-CI-CD.md).
