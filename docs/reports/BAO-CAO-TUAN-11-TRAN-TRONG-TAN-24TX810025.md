**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO CÁ NHÂN TUẦN 11

| Hạng mục | Thông tin |
| - | - |
| Mã đề tài | 578 |
| Tên đề tài | Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 – LuxeStay Cloud) |
| Giảng viên hướng dẫn | Huỳnh Xuân Phụng |
| Sinh viên thực hiện | Trần Trọng Tân |
| MSSV | 24TX810025 |
| GitHub | [trantrongtan096](https://github.com/trantrongtan096) |
| Thời gian thực hiện | 17/12/2026 – 25/12/2026 |
| Ngày cập nhật báo cáo | 25/12/2026 |
| Kho mã nguồn | [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2) |
| Môi trường triển khai | [LuxeStay Cloud](https://luxustay.duckdns.org/) |
| Nhánh công việc | [feature/tan-week11-human-uat-kpi-sus-thesis](https://github.com/GinNgo/hotel-saas-v2/tree/feature/tan-week11-human-uat-kpi-sus-thesis) |

## 1. Công việc được phân công

Căn cứ [Kế hoạch công việc Tuần 11](../team/KE-HOACH-CHI-TIET-TUAN-11.md) và [Bản cam kết sản phẩm cuối cùng và bộ chỉ số đánh giá](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), các công việc được phân công gồm:

| STT | Công việc | Chỉ tiêu liên quan |
| - | - | - |
| 1 | Kiểm tra chức năng ghi nhận lỗi phía Client, Correlation ID và phân quyền truy cập hệ thống giám sát. | OPS-01, M13 |
| 2 | Kiểm thử hồi quy Backend, Frontend và Playwright trên Local và Staging. | M19 |
| 3 | Đối chiếu dữ liệu tồn phòng, kiểm tra quy tắc chống đặt phòng trùng và thời gian đệm dọn phòng 30 phút. | M03 |
| 4 | Chuẩn bị và kiểm chứng các kịch bản UAT dành cho lễ tân, thu ngân và nhân viên buồng phòng. | M04, M06, M08 |
| 5 | Chuẩn bị công cụ đo KPI và khảo sát SUS; phối hợp với Nguyễn Khôi Nguyên tổng hợp dữ liệu. | M01, M02, M05, M07 |
| 6 | Hoàn thiện tài liệu kiểm thử, báo cáo cá nhân, hình ảnh minh chứng và nội dung được phân công trong báo cáo cuối kỳ. | Hồ sơ đề tài |

## 2. Kết quả thực hiện

### 2.1. Kiểm tra chức năng giám sát và phân quyền

Sau khi chức năng giám sát được Ngô Võ Tuấn An tích hợp qua [PR #78](https://github.com/GinNgo/hotel-saas-v2/pull/78), thực hiện rà soát độc lập các thành phần `ClientErrorTelemetryHandler`, `CorrelationInterceptor` và cấu hình `app.config.ts`.

Các nội dung kiểm tra gồm:

- Cơ chế ghi nhận và gửi thông tin lỗi từ Frontend.

- Khởi tạo, truyền và duy trì `X-Correlation-Id` giữa các thành phần hệ thống.

- Ngăn vòng lặp gửi lỗi khi API giám sát gặp sự cố.

- Xử lý thông tin nhạy cảm trước khi gửi nhật ký lỗi.

- Kiểm soát quyền truy cập giao diện và API giám sát.

Kết quả kiểm tra đạt 10/10 tiêu chí. Hai nhóm kiểm thử liên quan đến `ClientErrorTelemetryHandler` và `CorrelationInterceptor` đạt 16/16 bài. API ghi nhận lỗi phía Client trả về HTTP 202 trên môi trường Local.

| Nội dung kiểm tra phân quyền | Kết quả |
| - | - |
| SuperAdmin truy cập chức năng giám sát trên Local | HTTP 200 |
| Người dùng chưa đăng nhập truy cập API giám sát | HTTP 401 |
| Lễ tân truy cập chức năng giám sát trên Local | HTTP 403 |
| Owner truy cập API quản trị trên Staging | HTTP 403 |
| Điều hướng người dùng không có quyền | `/forbidden` |

Không phát hiện lỗi cần sửa trong phạm vi kiểm tra. Mã nguồn chức năng giám sát được giữ nguyên.

### 2.2. Kiểm thử hồi quy hệ thống

Thực hiện kiểm thử ngày 22/12/2026 trên phiên bản mã nguồn [`4ac78fa`](https://github.com/GinNgo/hotel-saas-v2/commit/4ac78fa6e8483fcfe7cd9df5a337e1ea501336bb).

| Hạng mục | Kết quả |
| - | - |
| Backend Build | Thành công, 0 cảnh báo, 0 lỗi |
| Backend xUnit | 1.148/1.148 PASS |
| Frontend Build | Thành công |
| Frontend Vitest | 1.224/1.224 PASS trên 95 file |
| TypeScript Strict Check | 0 lỗi |
| Playwright Local | 19/19 PASS |
| Playwright Staging Read-Only | 5/5 PASS |
| Kiểm tra lỗ hổng npm và NuGet | Không ghi nhận lỗ hổng tại thời điểm kiểm tra |
| Kiểm tra Git diff, secret và đường dẫn tài liệu | PASS |

Kết quả Playwright theo từng đợt:

| Ngày | Môi trường | Người thực hiện | Kết quả | Thời lượng |
| - | - | - | - | - |
| 17/12/2026 | Staging | Ngô Võ Tuấn An | 19/19 PASS | 102,79 giây |
| 22/12/2026 | Local | Trần Trọng Tân | 19/19 PASS | 79,53 giây |
| 22/12/2026 | Staging Read-Only | Trần Trọng Tân | 5/5 PASS | 19,67 giây |

Trong đợt kiểm thử độc lập ngày 22/12, còn 14 kịch bản Staging chưa thực hiện do chưa đủ tài khoản đúng vai trò và điều kiện cho phép thay đổi dữ liệu kiểm thử. Các kịch bản này được ghi nhận là chưa chạy, không phải kiểm thử thất bại.

**Minh chứng:** [Biên bản kiểm thử Playwright Staging Tuần 11](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

### 2.3. Đối chiếu dữ liệu tồn phòng và thời gian đệm 30 phút

Thực hiện truy vấn chỉ đọc trên cơ sở dữ liệu PostgreSQL Staging ngày 22/12/2026, đối chiếu với kết quả do An ghi nhận ngày 17/12 và logic xử lý trong `ReservationTimeHelper.cs`.

| Nội dung | Ngày 17/12 | Ngày 22/12 |
| - | -: | -: |
| Doanh nghiệp đang hoạt động | 12 | 13 |
| Tổng số cơ sở | 47 | 48 |
| Cơ sở cấu hình thời gian đệm 30 phút | 47/47 | 48/48 |
| Hạng phòng | 79 | 80 |
| Phòng đang hoạt động | 171 | 174 |
| Đơn giữ phòng quá hạn còn trạng thái PendingPayment | 14 | 15 |
| Xung đột đặt phòng trong phạm vi kiểm tra | 0 | 0 |

Tại mốc kiểm tra ngày 22/12:

- 39/39 đơn đặt phòng có dữ liệu thời gian hợp lệ trong JSON snapshot.

- Không phát hiện xung đột thời gian trên 3 đơn đang chặn phòng.

- Một cặp đơn sử dụng cùng phòng liên tiếp có khoảng cách 88,1 phút, lớn hơn thời gian đệm quy định.

- Bài kiểm thử tích hợp `TurnoverBufferAndConflict_RejectsOverlappingStay_AllowsNonOverlappingStay` đạt PASS trên PostgreSQL cục bộ.

Kết quả xác nhận cấu hình thời gian đệm và quy tắc chống trùng phòng hoạt động đúng trong phạm vi dữ liệu đã kiểm tra. Do số lượng đơn đang chặn phòng trên Staging còn ít, chưa kết luận toàn bộ chỉ tiêu M03 đạt ngưỡng 99% chỉ từ kết quả truy vấn SQL.

**Minh chứng:** [Biên bản đối chiếu dữ liệu M03 Tuần 11](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).

### 2.4. Kiểm chứng các kịch bản nghiệp vụ vận hành

Thực hiện diễn tập tự động bằng Playwright trên môi trường Local đối với 29 kịch bản thuộc ba vai trò vận hành.

| Vai trò | Nội dung kiểm tra | Kết quả |
| - | - | -: |
| Lễ tân | Đặt phòng tại quầy, hồ sơ khách hàng, nhận phòng, trả phòng, SmartLock mô phỏng và phân quyền chéo chi nhánh. | 9/9 PASS |
| Thu ngân | Mở ca, thu tiền mặt, thu chuyển khoản, hoàn tiền D23, đối soát, đóng ca và kiểm tra hóa đơn. | 11/11 PASS |
| Buồng phòng | Tiếp nhận nhiệm vụ, bắt đầu và hoàn tất dọn phòng, đồng bộ trạng thái phòng, SignalR và giới hạn quyền truy cập. | 9/9 PASS |
| **Tổng cộng** | | **29/29 PASS** |

Lượt kiểm thử đầu tiên hoàn thành trong 38,38 giây. Sau khi bổ sung các điều kiện xác minh nghiệp vụ, lượt kiểm thử thứ hai đạt 29/29 ca trong 56,81 giây.

Các kết quả đáng chú ý:

- Thu tiền mặt 500.000 đồng làm số dư két tăng từ 1.500.000 đồng lên 2.000.000 đồng.

- Thu chuyển khoản 700.000 đồng không làm thay đổi số dư tiền mặt trong két.

- Quy trình phê duyệt và xác nhận chi hoàn tiền D23 hoạt động đúng, có kiểm soát thao tác trùng lặp.

- Kết quả đối soát ca thu ngân có chênh lệch bằng 0 đồng.

- Kiểm chứng SignalR bằng hai phiên trình duyệt song song: sau khi lễ tân trả phòng, nhân viên buồng phòng nhận nhiệm vụ mới mà không cần tải lại trang.

- Quy tắc BR-HK01 chặn nhận phòng khi phòng chưa được dọn sạch, trả về HTTP 409.

- Giao diện buồng phòng không bị tràn ngang tại kích thước 375×812.

Đây là kết quả kiểm chứng kỹ thuật tự động, không phải kết quả UAT do người dùng tham gia trực tiếp.

### 2.5. Chuẩn bị đo KPI và khảo sát SUS

Thực hiện đo thử tự động các nghiệp vụ trên giao diện Local nhằm kiểm tra quy trình và chuẩn bị cho đợt thu thập dữ liệu thực tế.

| Nghiệp vụ | Số lượt đạt | Thấp nhất | Cao nhất | Trung bình |
| - | -: | -: | -: | -: |
| Tìm kiếm và giữ phòng | 10/10 | 1,40 giây | 1,58 giây | 1,47 giây |
| Nhận phòng | 5/5 | 1,09 giây | 1,23 giây | 1,17 giây |
| Trả phòng, quyết toán và kiểm tra hóa đơn | 5/5 | 1,24 giây | 1,40 giây | 1,32 giây |

Ở lượt đo tìm kiếm và giữ phòng đầu tiên, 8/10 lượt thực hiện thành công; hai lượt còn lại gặp giới hạn tần suất yêu cầu và timeout. Lượt chạy lại sử dụng khoảng nghỉ phù hợp giữa các nhóm yêu cầu, không thay đổi cơ chế giới hạn của hệ thống, đạt 10/10 lượt.

Các thời lượng trên là thời gian thực thi tự động, không sử dụng thay thế số liệu KPI người dùng thật.

Công tác chuẩn bị thực nghiệm gồm:

- Chuẩn bị biểu mẫu ghi nhận kết quả 29 ca nghiệp vụ vận hành.

- Chuẩn bị công cụ bấm giờ, ghi nhận lỗi và số lần cần hỗ trợ.

- Chuẩn bị phiếu khảo sát SUS gồm 10 câu hỏi và biểu mẫu xuất dữ liệu CSV.

- Kiểm tra công cụ tính chỉ số và tổng hợp kết quả.

- Rà soát khả năng sử dụng của giao diện theo 10 nội dung đánh giá SUS.

- Phối hợp với Nguyễn Khôi Nguyên chuẩn bị thực nghiệm trên cổng khách hàng.

Tại thời điểm báo cáo, chưa có dữ liệu thực nghiệm người dùng thật được xác nhận.

| Chỉ tiêu | Phạm vi đánh giá | Trạng thái |
| - | - | - |
| M01 | Thời gian tìm kiếm đến khi giữ phòng thành công | Chưa có số liệu thực nghiệm |
| M02 | Thời gian nhận phòng và trả phòng | Chưa có số liệu thực nghiệm |
| M04 | 29 ca UAT thuộc ba vai trò vận hành | 0/29 ca thực hiện bởi người dùng |
| M05 | Khảo sát SUS | 0/5 phiếu cá nhân; 0/10 phiếu toàn nhóm |
| M06 | Thời gian hoàn thành quy trình dọn phòng | Chưa có số liệu thực nghiệm |
| M07 | Tỷ lệ đơn đặt phòng được xác nhận trên tổng số phiên tìm kiếm hợp lệ | Chưa có số liệu thực nghiệm |

M04 trong báo cáo cá nhân chỉ bao gồm ba vai trò vận hành. Khi đánh giá M04 toàn nhóm, cần tổng hợp thêm kết quả của vai trò khách hàng.

**Minh chứng:** [Biên bản UAT, KPI và SUS Tuần 11](uat/HUMAN-UAT-KPI-SUS-WEEK11.md).

### 2.6. Hoàn thiện tài liệu báo cáo

- Rà soát và cập nhật báo cáo tiến độ, khai báo sử dụng AI Tuần 10 qua 13 commit tài liệu ngày 17/12, gồm 7 commit báo cáo nhóm, 5 commit file điền form AI và 1 commit tài liệu khai báo AI.

- Cập nhật biên bản kiểm thử Playwright, đối chiếu SQL M03 và biên bản UAT/KPI/SUS Tuần 11.

- Hoàn thiện báo cáo cá nhân và bổ sung 10 ảnh minh chứng kiểm thử.

- Rà soát nội dung các phần nghiệp vụ phụ trách trong báo cáo cuối kỳ, gồm buồng phòng, thu ngân, hoàn tiền D23, CRM, SmartLock mô phỏng, SignalR và kiểm thử hệ thống.

- Đối chiếu số liệu báo cáo với lịch sử commit và các tài liệu liên quan.

## 3. Các vấn đề ghi nhận trong quá trình kiểm thử

| Mã | Nội dung | Trạng thái tại mốc kiểm tra |
| - | - | - |
| BUG-W10-02 | Cảnh báo NuGet NU1903 | Không còn ghi nhận khi kiểm tra ngày 22/12 |
| BUG-W10-04, BUG-W10-05 | Các vấn đề ảnh hưởng đến kiểm thử nghiệp vụ trên Staging | Đã được nhóm xử lý; W9-03 đạt PASS trên Local |
| OBS-W11-01 | Đơn giữ phòng hết hạn vẫn còn trạng thái PendingPayment | Ghi nhận 14 đơn ngày 17/12 và 15 đơn ngày 22/12; cần rà soát tác vụ cập nhật trạng thái |
| OBS-W11-02 | Dữ liệu của 5 doanh nghiệp kiểm thử tải k6 còn xuất hiện trên cổng khách | Đề xuất nhóm trưởng tách khỏi dữ liệu phục vụ trình diễn |
| OBS-W11-03 | Vấn đề nhãn hỗ trợ truy cập tại admin-layout.ts | Ghi nhận theo biên bản WCAG, chuyển thành viên phụ trách xử lý |
| OBS-W11-04 | Thiếu tài khoản đúng vai trò và điều kiện kiểm thử trên Staging | Còn 14 kịch bản chưa chạy trong đợt kiểm thử độc lập ngày 22/12 |

## 4. Minh chứng hình ảnh

Các hình ảnh dưới đây ghi nhận kết quả kiểm thử và công tác chuẩn bị thực nghiệm ngày 22/12/2026.

### 4.1. Giao diện giám sát hệ thống

![Giao diện giám sát hệ thống dành cho SuperAdmin]\(evidence/week11/e2e-01-platform-monitoring-superadmin.png)

### 4.2. Kiểm tra phân quyền truy cập

![Kết quả kiểm tra phân quyền và điều hướng Forbidden]\(evidence/week11/e2e-02-platform-monitoring-rbac-forbidden.png)

### 4.3. Kiểm tra cổng khách hàng trên Staging

![Kiểm tra chức năng tìm kiếm khách sạn trên Staging]\(evidence/week11/e2e-03-staging-public-b2c-discovery.png)

### 4.4. Công cụ hỗ trợ thu thập UAT, KPI và SUS

![Biểu mẫu hỗ trợ thực nghiệm]\(evidence/week11/e2e-04-uat-helper-tool-empty-template.png)

### 4.5. Kết quả kiểm thử Backend, Frontend và Playwright

![Tổng hợp kết quả kiểm thử hệ thống]\(evidence/week11/e2e-05-quality-gate-cli-summary.png)

### 4.6. Kiểm chứng nghiệp vụ lễ tân

![Kiểm tra nghiệp vụ đặt phòng tại quầy]\(evidence/week11/e2e-dryrun-01-receptionist-walkin.png)

### 4.7. Kiểm chứng nghiệp vụ thu ngân

![Kiểm tra chức năng mở ca thu ngân]\(evidence/week11/e2e-dryrun-02-cashier-shift-open.png)

### 4.8. Kiểm tra hóa đơn

![Kiểm tra nội dung hóa đơn A4]\(evidence/week11/e2e-dryrun-03-invoice-a4-modal.png)

### 4.9. Kiểm tra giao diện buồng phòng trên thiết bị di động

![Giao diện buồng phòng tại kích thước 375x812]\(evidence/week11/e2e-dryrun-04-housekeeper-mobile-375x812.png)

### 4.10. Kết quả đo thử KPI tự động

![Kết quả Automated KPI Benchmark]\(evidence/week11/e2e-06-automated-kpi-benchmark.png)

## 5. Lịch sử commit và phạm vi thay đổi

Nhánh công việc: [feature/tan-week11-human-uat-kpi-sus-thesis](https://github.com/GinNgo/hotel-saas-v2/tree/feature/tan-week11-human-uat-kpi-sus-thesis).

| Ngày | Commit | Nội dung |
| - | - | - |
| 22/12/2026 | [6d5a80b](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b) | Cập nhật kết quả kiểm thử Local, Playwright, đối chiếu SQL M03, kiểm chứng 29 ca nghiệp vụ, đo thử KPI và hình ảnh minh chứng. |
| 22/12/2026 | [47b6f5d](https://github.com/GinNgo/hotel-saas-v2/commit/47b6f5d) | Hoàn thiện nội dung báo cáo cá nhân Tuần 11. |
| 23/12/2026 | [273a19c](https://github.com/GinNgo/hotel-saas-v2/commit/273a19c) | Cập nhật báo cáo cá nhân Tuần 11. |

Cả ba commit thuộc tài khoản `trantrongtan096` và đã có trên nhánh `develop`.

Phạm vi thay đổi tập trung vào báo cáo, biên bản kiểm thử và hình ảnh minh chứng. Các chức năng giám sát được tích hợp trước đó qua commit [9261af2](https://github.com/GinNgo/hotel-saas-v2/commit/9261af2), các biên bản kiểm chứng ngày 17/12 được công bố qua commit [5ab9796](https://github.com/GinNgo/hotel-saas-v2/commit/5ab9796), đều thuộc phần thực hiện của Ngô Võ Tuấn An.

## 6. Khai báo sử dụng AI

| Công cụ | Model | Nội dung hỗ trợ |
| - | - | - |
| ChatGPT | GPT-6.2 Sol | Phân tích yêu cầu công việc, chuẩn bị prompt, rà soát báo cáo, đối chiếu số liệu, commit và đường dẫn minh chứng. |
| Google Antigravity | Gemini 4 Neon | Hỗ trợ rà soát mã nguồn, thực hiện kiểm thử hồi quy, xây dựng truy vấn SQL, chuẩn bị kịch bản kiểm chứng nghiệp vụ, công cụ UAT/KPI/SUS và tài liệu minh chứng. |

**Phần sinh viên thực hiện:**

- Xác định phạm vi công việc và môi trường kiểm thử.

- Chuẩn bị môi trường Local, kiểm tra tài khoản và điều kiện thực hiện trên Staging.

- Rà soát kết quả kiểm thử, dữ liệu truy vấn và các trường hợp chưa thực hiện được.

- Điều chỉnh yêu cầu kiểm chứng nghiệp vụ, kiểm tra kết quả và lựa chọn minh chứng đưa vào báo cáo.

- Chỉnh sửa nội dung báo cáo, xác nhận và đưa tài liệu lên GitHub.

Chi tiết được ghi nhận trong [Khai báo sử dụng AI Tuần 11](KHAI-BAO-AI-TUAN-11-DIEN-FORM.md).

## 7. Đánh giá kết quả và công việc còn lại

Trong Tuần 11, đã thực hiện kiểm tra chức năng giám sát, kiểm thử hồi quy hệ thống, đối chiếu dữ liệu tồn phòng và kiểm chứng các nghiệp vụ vận hành. Kết quả Backend, Frontend và Playwright trên Local đều đạt yêu cầu trong phạm vi kiểm thử. Các biên bản kỹ thuật, biểu mẫu thực nghiệm và hình ảnh minh chứng đã được chuẩn bị.

Các công việc còn lại:

- Phối hợp nhóm trưởng bổ sung điều kiện cần thiết để chạy lại 14 kịch bản Playwright Staging chưa thực hiện.

- Tổ chức thực nghiệm với người dùng, ghi nhận kết quả UAT, KPI và khảo sát SUS.

- Phối hợp xử lý các vấn đề tồn đọng đã ghi nhận trong quá trình kiểm thử.

- Hoàn thiện nội dung được phân công trong báo cáo cuối kỳ và thực hiện kiểm tra đạo văn theo yêu cầu của Khoa.
