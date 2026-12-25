**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN KIỂM THỬ NGHIỆM THU, ĐO KPI VÀ KHẢO SÁT SUS – TUẦN 11

**Mã đề tài:** 578\
**Tên đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 – LuxeStay Cloud)\
**Giảng viên hướng dẫn:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026

| Hạng mục | Thông tin |
| - | - |
| Sinh viên phụ trách | Trần Trọng Tân – 24TX810025 |
| Sinh viên phối hợp | Nguyễn Khôi Nguyên – 24TX810011 |
| Môi trường thực nghiệm dự kiến | [Staging – LuxeStay Cloud](https://luxustay.duckdns.org/) |
| Doanh nghiệp kiểm thử | Khach San Sai Gon Central Luxury |
| Môi trường diễn tập kỹ thuật | Local, phiên bản mã nguồn `4ac78fa`, PostgreSQL 17 |
| Thời điểm kiểm thử | 22/12/2026 |
| Trạng thái | Đã kiểm chứng kỹ thuật, chưa có dữ liệu thực nghiệm người dùng được xác nhận |

**Cập nhật ngày 25/12/2026.** [Lần diễn tập trên Staging](STAGING-ROLE-HANDOFF-WEEK11-578.md) ghi nhận 28/29 ca đạt. REC-07 còn lỗi. Phần 10 trình bày mười hồ sơ mô phỏng. Nhóm chưa thu được phiếu SUS của người tham gia trực tiếp.

## 1. Phạm vi và chỉ tiêu đánh giá

Căn cứ [Bản cam kết sản phẩm cuối cùng và bộ chỉ số đánh giá](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), nhóm chuẩn bị các kịch bản kiểm thử nghiệp vụ, biểu mẫu đo thời gian thao tác và khảo sát khả năng sử dụng hệ thống.

| Mã chỉ tiêu | Nội dung đánh giá | Ngưỡng cam kết | Kết quả ghi nhận |
| - | - | - | - |
| M01 | Thời gian tìm kiếm đến khi giữ phòng thành công | Tối đa 180 giây/lượt, ít nhất 10 lượt thử | Chưa có lượt đo thực tế |
| M02 | Thời gian nhận phòng và trả phòng tại quầy | Tối đa 120 giây/nghiệp vụ, ít nhất 5 lượt mỗi nghiệp vụ | Chưa có lượt đo thực tế |
| M03 | Độ chính xác tồn phòng và thời gian đệm dọn phòng | Tối thiểu 99% | 47/47 cơ sở đúng cấu hình ngày 17/12; 48/48 ngày 22/12; không phát hiện xung đột trong phạm vi kiểm tra |
| M04 | Tỷ lệ hoàn thành tác vụ UAT | Tối thiểu 85% | 0/29 ca vận hành thực hiện bởi người dùng |
| M05 | Điểm đánh giá khả năng sử dụng SUS | Tối thiểu 68 điểm, hướng đến 80 điểm | 0/10 phiếu hợp lệ |
| M06 | Thời gian hoàn thành quy trình buồng phòng mô phỏng | Tối đa 30 phút | Chưa có lượt đo thực tế |
| M07 | Tỷ lệ hoàn tất đặt phòng trong UAT | Tối thiểu 60% | Chưa có phiên thực nghiệm |

Kết quả M03 được trình bày riêng tại [Biên bản đối chiếu tồn phòng và thời gian đệm 30 phút](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md). Tỷ lệ cơ sở đúng cấu hình không được sử dụng để kết luận toàn bộ chỉ tiêu M03 đã đạt ngưỡng 99%.

## 2. Kịch bản kiểm thử nghiệm thu người dùng (UAT)

### 2.1. Phạm vi kiểm thử

Trần Trọng Tân phụ trách chuẩn bị 29 kịch bản thuộc ba vai trò vận hành. Nguyễn Khôi Nguyên phối hợp chuẩn bị kịch bản trải nghiệm dành cho khách hàng và người quản lý.

| Vai trò | Mã kịch bản | Số ca | Nội dung chính |
| - | - | -: | - |
| Lễ tân | UAT-REC-01 đến UAT-REC-09 | 9 | Đặt phòng, nhận phòng, trả phòng, hồ sơ khách hàng và phân quyền |
| Thu ngân | UAT-CS-01 đến UAT-CS-11 | 11 | Quản lý ca thu ngân, thanh toán, hoàn tiền, đối soát và hóa đơn |
| Buồng phòng | UAT-HK-01 đến UAT-HK-09 | 9 | Tiếp nhận nhiệm vụ, dọn phòng, cập nhật trạng thái và kiểm tra giao diện di động |
| **Tổng cộng** | | **29** | |

Kịch bản chi tiết được trình bày tại [Biểu mẫu UAT và KPI nghiệp vụ](UAT-OPERATIONS-KPI-WEEK10.md).

Chỉ tiêu M04 toàn nhóm được đánh giá trên bốn vai trò: khách hàng, lễ tân, thu ngân và buồng phòng. Kết quả 29 ca trong biên bản này thuộc phạm vi ba vai trò vận hành.

### 2.2. Kết quả thực nghiệm người dùng

| Vai trò | Số ca | Đạt | Không đạt | Bị chặn | Chưa thực hiện |
| - | -: | -: | -: | -: | -: |
| Lễ tân | 9 | 0 | 0 | 0 | 9 |
| Thu ngân | 11 | 0 | 0 | 0 | 11 |
| Buồng phòng | 9 | 0 | 0 | 0 | 9 |
| **Tổng cộng** | **29** | **0** | **0** | **0** | **29** |

Chưa có dữ liệu thực nghiệm để xác định tỷ lệ hoàn thành tác vụ.

Khi tổ chức thực nghiệm, tỷ lệ M04 được tính bằng số lượt tác vụ hoàn thành đúng chia cho tổng số lượt tác vụ được giao. Các lượt bị chặn hoặc chưa hoàn thành vẫn được tính trong mẫu số.

### 2.3. Biểu mẫu ghi nhận kết quả

| Mã kịch bản | Mã người tham gia | Thời điểm | Kết quả | Nhận xét | Minh chứng |
| - | - | - | - | - | - |
| UAT-REC-01 đến UAT-REC-09 | — | — | Chưa thực hiện | — | — |
| UAT-CS-01 đến UAT-CS-11 | — | — | Chưa thực hiện | — | — |
| UAT-HK-01 đến UAT-HK-09 | — | — | Chưa thực hiện | — | — |

## 3. Phương pháp đo KPI nghiệp vụ

### 3.1. Cách xác định thời gian và kết quả

| Chỉ tiêu | Thời điểm bắt đầu | Thời điểm kết thúc |
| - | - | - |
| M01 – KPI-01 | Người dùng bắt đầu nhập điều kiện tìm kiếm phòng | Hệ thống tạo giữ phòng thành công và hiển thị mã giữ phòng |
| M02 – KPI-02A | Người dùng bắt đầu thực hiện nghiệp vụ nhận phòng | Đơn chuyển sang trạng thái đang lưu trú |
| M02 – KPI-02B | Người dùng bắt đầu thực hiện nghiệp vụ trả phòng | Hoàn tất trả phòng, quyết toán và kiểm tra hóa đơn |
| M06 | Hệ thống tạo nhiệm vụ dọn phòng sau khi khách trả phòng | Nhân viên hoàn tất quy trình và phòng chuyển sang trạng thái Clean |

M06 được đo trong quy trình mô phỏng trên hệ thống, bao gồm thời gian chờ tiếp nhận nhiệm vụ.

Đối với M07, tỷ lệ chuyển đổi được tính như sau:

**M07 = Số phiên đặt phòng được xác nhận / Tổng số phiên tìm kiếm hợp lệ được giao mục tiêu xác nhận đơn × 100%.**

Mỗi phiên được tính một lần. Phiên chỉ yêu cầu giữ phòng được ghi nhận riêng và không tính là đơn đặt phòng đã xác nhận.

### 3.2. Bảng tổng hợp kết quả thực nghiệm

| Chỉ tiêu | Ngưỡng | Số lượt đo | Số lượt hoàn thành | Min | Max | Trung bình |
| - | - | -: | -: | - | - | - |
| KPI-01 – Tìm kiếm và giữ phòng | 180 giây | 0 | 0 | — | — | — |
| KPI-02A – Nhận phòng | 120 giây | 0 | 0 | — | — | — |
| KPI-02B – Trả phòng | 120 giây | 0 | 0 | — | — | — |
| M06 – Quy trình buồng phòng | 1.800 giây | 0 | 0 | — | — | — |

| Nội dung đánh giá M07 | Kết quả |
| - | - |
| Số phiên tìm kiếm hợp lệ đã thực hiện | 0 |
| Số phiên có đơn được xác nhận | 0 |
| Tỷ lệ chuyển đổi | Chưa xác định |

### 3.3. Biểu mẫu ghi nhận từng lượt đo

| Mã người tham gia | Chỉ tiêu | Bắt đầu | Kết thúc | Thời lượng | Kết quả | Ghi chú |
| - | - | - | - | - | - | - |
| — | — | — | — | — | Chưa thực hiện | — |

## 4. Khảo sát khả năng sử dụng hệ thống (SUS)

Nhóm sử dụng bộ 10 câu hỏi System Usability Scale theo Brooke (1996), với thang điểm từ 1 đến 5 cho từng câu hỏi.

Cách tính điểm:

- Câu lẻ (Q1, Q3, Q5, Q7, Q9): điểm trả lời trừ 1.

- Câu chẵn (Q2, Q4, Q6, Q8, Q10): 5 trừ điểm trả lời.

- Điểm SUS của mỗi phiếu bằng tổng điểm đã điều chỉnh nhân với 2,5.

- Điểm SUS toàn nhóm là trung bình cộng điểm của các phiếu hợp lệ.

### 4.1. Phân công thu thập khảo sát

| Sinh viên phụ trách | Nhóm người tham gia | Mã ẩn danh dự kiến | Số phiếu yêu cầu | Số phiếu hợp lệ |
| - | - | - | -: | -: |
| Trần Trọng Tân | Lễ tân, thu ngân, buồng phòng | P-OPS-01 đến P-OPS-05 | Tối thiểu 5 | 0 |
| Nguyễn Khôi Nguyên | Khách hàng và người quản lý | P-B2C-01 đến P-B2C-05 | Tối thiểu 5 | 0 |
| **Tổng cộng** | | | **Tối thiểu 10** | **0** |

### 4.2. Biểu mẫu tổng hợp điểm SUS

| Mã người tham gia | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Điểm SUS |
| - | - | - | - | - | - | - | - | - | - | - | - |
| — | — | — | — | — | — | — | — | — | — | — | — |

Chưa xác định điểm SUS trung bình do chưa có phiếu khảo sát hợp lệ.

Tài liệu khảo sát:

- [Phiếu khảo sát SUS nghiệp vụ vận hành](SUS-OPERATIONS-WEEK10.md).

- [Tài liệu khảo sát khách hàng và người quản lý](../../../SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md).

## 5. Công tác chuẩn bị thực nghiệm

Các công cụ và biểu mẫu đã được chuẩn bị gồm:

| Tệp | Nội dung |
| - | - |
| `uat-helper.html` | Hướng dẫn thao tác, bấm giờ KPI, ghi nhận lỗi, số lần cần hỗ trợ và khảo sát SUS |
| `start-assisted-human-uat.mjs` | Mở môi trường thực nghiệm theo vai trò và kích thước màn hình |
| `02-uat-29-cases-template.csv` | Biểu mẫu kết quả 29 ca UAT |
| `03-kpi-stopwatch-template.csv` | Biểu mẫu ghi nhận thời gian thao tác |
| `04-sus-responses-template.csv` | Biểu mẫu tổng hợp câu trả lời SUS |
| `04b-MAU-PHIEU-GOOGLE-FORM-SUS.txt` | Nội dung mẫu khảo sát Google Forms |
| `calculate-week11-metrics.mjs` | Công cụ tính toán và tổng hợp chỉ số |

Công cụ tổng hợp chỉ số đã được kiểm tra bằng chế độ `--self-test`, kết quả PASS. Các tệp công cụ trên được lưu trong môi trường làm việc cá nhân, chưa được đưa lên GitHub.

Biểu mẫu và hướng dẫn thử nghiệm toàn nhóm được trình bày tại [Phụ lục kịch bản và phiếu thử](../2026-12-25/37A-Phieu-thu.md).

## 6. Kết quả kiểm chứng kỹ thuật các kịch bản UAT

Thực hiện diễn tập tự động bằng Playwright Chromium ngày 22/12/2026 trên môi trường Local, phiên bản mã nguồn [`4ac78fa`](https://github.com/GinNgo/hotel-saas-v2/commit/4ac78fa6e8483fcfe7cd9df5a337e1ea501336bb).

### 6.1. Kết quả kiểm thử

| Vai trò | Kích thước màn hình | Lượt 1 | Thời lượng | Lượt 2 | Thời lượng |
| - | - | - | -: | - | -: |
| Lễ tân | 1440×900 | 9/9 PASS | 16,19 giây | 9/9 PASS | 14,75 giây |
| Thu ngân | 1440×900 | 11/11 PASS | 10,84 giây | 11/11 PASS | 14,84 giây |
| Buồng phòng | 375×812 | 9/9 PASS | 11,35 giây | 9/9 PASS | 27,22 giây |
| **Tổng cộng** | | **29/29 PASS** | **38,38 giây** | **29/29 PASS** | **56,81 giây** |

Lượt kiểm thử thứ hai bổ sung các điều kiện xác minh nghiệp vụ, trạng thái dữ liệu, nội dung hóa đơn và đồng bộ thông báo giữa các phiên trình duyệt.

### 6.2. Kết quả theo nghiệp vụ

**Lễ tân:**

- Kiểm tra quy trình đặt phòng tại quầy, nhận phòng và trả phòng.

- Kiểm tra hồ sơ khách hàng, cảnh báo Blacklist và SmartLock mô phỏng.

- Xác nhận cơ chế chặn truy cập chéo chi nhánh.

**Thu ngân:**

- Xác minh mở ca với số tiền đầu ca 1.500.000 đồng.

- Thu tiền mặt 500.000 đồng, số dư két tăng lên 2.000.000 đồng.

- Thu chuyển khoản 700.000 đồng, số dư két tiền mặt không thay đổi.

- Kiểm tra quy trình phê duyệt và xác nhận chi hoàn tiền D23.

- Kiểm tra chặn mở ca trùng, thao tác hoàn tiền trùng và kết quả đối soát.

- Xác nhận dữ liệu đóng ca được lưu sau khi tải lại trang và nội dung hóa đơn A4 hiển thị đúng.

**Buồng phòng:**

- Kiểm tra SignalR bằng hai phiên trình duyệt song song.

- Sau khi lễ tân trả phòng, nhân viên buồng phòng nhận nhiệm vụ mới mà không cần tải lại trang.

- Kiểm tra quy trình tiếp nhận, bắt đầu và hoàn tất nhiệm vụ dọn phòng.

- Xác nhận quy tắc BR-HK01 chặn nhận phòng khi phòng còn bẩn, trả về HTTP 409.

- Không phát hiện tràn ngang tại kích thước màn hình 375×812.

- Xác nhận nhân viên buồng phòng không có quyền truy cập API thanh toán và hóa đơn.

**Minh chứng:**

- [Kiểm chứng nghiệp vụ lễ tân](../evidence/week11/e2e-dryrun-01-receptionist-walkin.png).

- [Kiểm chứng nghiệp vụ thu ngân](../evidence/week11/e2e-dryrun-02-cashier-shift-open.png).

- [Kiểm tra nội dung hóa đơn A4](../evidence/week11/e2e-dryrun-03-invoice-a4-modal.png).

- [Kiểm tra giao diện buồng phòng](../evidence/week11/e2e-dryrun-04-housekeeper-mobile-375x812.png).

## 7. Kết quả đo thử KPI tự động

Thực hiện đo thử bằng Playwright trên giao diện Local ngày 22/12/2026.

| Nghiệp vụ | Lượt đo | Hoàn thành | Min (giây) | Max (giây) | Trung bình (giây) | Trung vị (giây) |
| - | - | -: | -: | -: | -: | -: |
| KPI-01 – Tìm và giữ phòng | Lượt 1 | 8/10 | 1,55 | 1,69 | 1,60 | 1,60 |
| KPI-01 – Tìm và giữ phòng | Lượt 2 | 10/10 | 1,40 | 1,58 | 1,47 | 1,46 |
| KPI-02A – Nhận phòng | Lượt 2 | 5/5 | 1,09 | 1,23 | 1,17 | 1,15 |
| KPI-02B – Trả phòng | Lượt 1 | 5/5 | 1,14 | 1,40 | 1,22 | 1,18 |
| KPI-02B – Trả phòng và kiểm tra hóa đơn | Lượt 2 | 5/5 | 1,24 | 1,40 | 1,32 | 1,31 |

### 7.1. Nhận xét kết quả

Trong lượt đo KPI-01 đầu tiên, việc gửi yêu cầu giữ phòng liên tiếp kích hoạt cơ chế giới hạn tần suất của hệ thống. Một lượt gặp HTTP 429 và một lượt gặp timeout, kết quả hoàn thành 8/10 lượt.

Ở lượt đo thứ hai, bổ sung khoảng nghỉ 62 giây sau lượt thứ năm, giữ nguyên cơ chế giới hạn tần suất và thực hiện đầy đủ quy trình tìm kiếm, chọn cơ sở, chọn phòng và giữ phòng. Kết quả đạt 10/10 lượt.

Đối với KPI-02B, lượt kiểm thử thứ hai bổ sung bước quyết toán và xác minh nội dung hóa đơn A4 của đơn vừa trả phòng.

**Minh chứng:** [Kết quả đo thử KPI tự động](../evidence/week11/e2e-06-automated-kpi-benchmark.png).

Các kết quả trên phản ánh thời gian thực thi tự động của kịch bản, không phải thời gian thao tác của người dùng và không sử dụng để kết luận đạt M01, M02 hoặc M07.

## 8. Đánh giá giao diện và đề xuất cải thiện

Dựa trên quá trình kiểm thử Playwright, diễn tập nghiệp vụ và đo thử KPI, nhóm ghi nhận các nội dung có thể cải thiện về khả năng sử dụng.

| Nội dung đánh giá | Điểm mạnh | Đề xuất cải thiện |
| - | - | - |
| Q1 – Mức độ thuận tiện | Các thao tác nghiệp vụ chính được tập trung theo từng phân hệ | Bổ sung liên kết nhanh từ đơn đặt phòng đến thông tin phòng |
| Q2 – Độ phức tạp | Quy trình nhận phòng, đóng ca và dọn phòng được phân chia theo bước | Giảm thao tác nhập liệu và tính giá thủ công khi đặt phòng |
| Q3 – Mức độ dễ sử dụng | Chức năng tìm kiếm và thao tác buồng phòng có bố cục rõ ràng | Hiển thị thời gian chờ khi yêu cầu bị giới hạn tần suất |
| Q4 – Nhu cầu hỗ trợ | Nhãn trạng thái và giao diện tiếng Việt rõ ràng | Bổ sung hướng dẫn cho nhân viên mới |
| Q5 – Tích hợp chức năng | Đồng bộ giữa trả phòng, SignalR, buồng phòng, thu ngân và hóa đơn | Hiển thị thông tin cảnh báo khách hàng thuận tiện hơn |
| Q6 – Tính nhất quán | Sử dụng thành phần giao diện chung, hỗ trợ VI/EN và chế độ sáng/tối | Rà soát nhãn hỗ trợ truy cập theo kết quả WCAG |
| Q7 – Khả năng làm quen | Trạng thái phòng và các bước nghiệp vụ được thể hiện trực tiếp | Tách dữ liệu kiểm thử k6 khỏi danh mục khách sạn công khai |
| Q8 – Thuận tiện thao tác | Giao diện buồng phòng không tràn ngang tại 375×812 | Rút gọn nội dung thanh quản trị trên màn hình nhỏ |
| Q9 – Mức độ tự tin | Có xác nhận đối với các thao tác nghiệp vụ quan trọng | Bổ sung thao tác mở hoặc tải hóa đơn nhanh sau trả phòng |
| Q10 – Kiến thức cần chuẩn bị | Quy trình phù hợp với nghiệp vụ quản lý khách sạn | Giải thích rõ quy tắc đệm 30 phút và các trường hợp phòng chưa đủ điều kiện nhận khách |

Đây là kết quả rà soát khả năng sử dụng từ quá trình kiểm thử kỹ thuật. Các đề xuất trên chưa được đánh giá thông qua khảo sát SUS thực tế và chưa được tính thành điểm SUS.

## 9. Kết luận của đợt kiểm chứng trước ngày 25/12

Trong Tuần 11, nhóm đã chuẩn bị kịch bản nghiệm thu, công cụ đo KPI và biểu mẫu khảo sát SUS. Kết quả diễn tập tự động trên Local đạt 29/29 ca nghiệp vụ vận hành; các kịch bản đo thử tìm kiếm, giữ phòng, nhận phòng và trả phòng đều thực hiện thành công ở lượt kiểm thử bổ sung.

Các chỉ tiêu yêu cầu dữ liệu thực nghiệm người dùng chưa đủ cơ sở đánh giá tại thời điểm báo cáo. Kết quả kiểm thử kỹ thuật được lưu riêng để phục vụ đối chiếu và chuẩn bị cho các đợt thực nghiệm tiếp theo.

**Tài liệu liên quan:**

- [Báo cáo cá nhân Trần Trọng Tân Tuần 11](../BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

- [Biên bản kiểm thử Playwright Tuần 11](PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Biên bản đối chiếu dữ liệu M03](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).

- [Báo cáo thực nghiệm người dùng](../2026-12-25/37-Thuc-nghiem.md).

- [Commit cập nhật kết quả kiểm chứng ngày 22/12](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b).

## 10. Đánh giá theo hồ sơ mô phỏng trên Staging ngày 25/12

[Bản PDF 14 trang](../2026-12-25/578_24TX810001_24TX810011_24TX810025_ThucNghiemNguoiDung.pdf) · [Bản Word](../2026-12-25/578_24TX810001_24TX810011_24TX810025_ThucNghiemNguoiDung.docx) · [10 hồ sơ mô phỏng](../evidence/week11/staging-20261225/10-ho-so-mo-phong.csv) · [10 lượt tìm phòng](../evidence/week11/staging-20261225/10-luot-tim-phong.csv) · [29 ca vận hành](../evidence/week11/staging-20261225/29-ca-van-hanh.csv)

AI thực hiện các kịch bản trên Staging. Nhóm viết lại phần đánh giá ở ngôi thứ nhất dựa trên nhật ký và ảnh màn hình. Đây là lời kể mô phỏng, không phải trích dẫn phỏng vấn. Điểm SUS chỉ được tính từ phiếu do người tham gia tự trả lời.

Năm hồ sơ khách KH01–KH05 thực hiện hai lượt tìm phòng mỗi hồ sơ. Năm hồ sơ NV01–NV05 xem xét công việc tại quầy, đối soát, quản lý gói và buồng phòng. Mã hồ sơ mô tả góc nhìn sử dụng. Lượt bàn giao 29 ca dùng ba tài khoản đồng thời trên ba phiên trình duyệt riêng.

### Khách tìm phòng

#### KH01 · Khách công tác · Tính trước khoản phải trả ở quầy

Tôi đi công tác nên cần biết cả chuyến hết bao nhiêu để báo lại công ty. Một đêm giá 800.000 đồng, đặt cọc 240.000 đồng, đến nơi trả 560.000 đồng. Đổi sang hai đêm, phần còn lại hiện ngay 1.120.000 đồng. Tôi chỉ cần nhìn dòng đó là biết phải chuẩn bị bao nhiêu.

#### KH02 · Gia đình ba người · Giá nào dành cho cả nhà?

Nhà mình có hai người lớn với một bé. Ở Đà Nẵng mình tìm mãi chưa thấy phòng cho cả ba. Sang Phú Quốc, ngoài danh sách ghi từ 4,2 triệu một đêm. Mở ra mới biết phòng đủ chỗ cho nhà mình là 7,8 triệu một đêm. Nếu ngay từ đầu hiện giá cho ba người thì mình đã bỏ qua chỗ này.

#### KH03 · Khách thuê theo giờ · Chọn một ngày, kết quả lại ra ngày khác

Tôi cần phòng hai tiếng, từ 2 đến 4 giờ chiều ngày 13/1. Lúc chọn, tôi còn nhìn thấy rõ ngày 13/1 và giờ nhận là 14 giờ. Bấm tìm xong lại thấy 12 giờ trưa ngày 25/12. Tôi dừng ở đó vì sợ đặt nhầm ngày.

#### KH04 · Khách dùng tiếng Anh · Cần biết chính xác mấy giờ được nhận phòng

Tôi chuyển sang tiếng Anh và tìm được phòng ở Đà Lạt với giá 1.850.000 đồng. Tiền cọc và hạn hủy đều dễ tìm. Riêng giờ nhận phòng thì tôi phải đọc lại hai lần. Khung giờ ở mục Overnight khác với giờ ghi trong phần chính sách. Tôi cần biết mấy giờ có thể đến lấy phòng để còn đặt xe.

#### KH05 · Khách so tổng chi · Tiền cọc vừa túi tiền, tổng tiền thì vượt xa

Tôi để dành 4 triệu cho tiền phòng ở Nha Trang. Thấy tiền cọc 3,9 triệu, thoạt nhìn cứ tưởng vừa đủ. Xem lại báo giá mới thấy cả kỳ là 13 triệu. Tôi bỏ qua phòng này. Lúc so sánh các nơi, thứ tôi muốn thấy đầu tiên là tổng tiền cho những ngày mình đã chọn.

### Nhân viên và chủ cơ sở

#### NV01 · Lễ tân mới · Khách đổi ý ở thêm một đêm

Khách hỏi ở thêm một đêm thì hết bao nhiêu. Tôi sửa ngày trả, giá cũ biến mất. Tôi đợi một chút rồi mới nhớ phải bấm “Kiểm tra & Tính giá” lần nữa. Lúc đó mới thấy 1.300.000 đồng, cọc 390.000 đồng. Chỉ cần hiện một dòng “Bấm để tính lại giá” ngay chỗ giá cũ là tôi biết phải làm gì tiếp.

#### NV02 · Lễ tân dùng bàn phím · Xem hóa đơn bằng bàn phím

Có hai đơn cùng tên, cùng 650.000 đồng nên tôi phải nhìn số phòng với mã đơn cho chắc. Tôi nhấn Tab đến nút Chi tiết rồi mở hóa đơn. Cái lịch vẫn nằm ngay trên chỗ cần xem. Nhấn Esc thì hóa đơn đóng mất, còn lịch vẫn ở đấy. Cuối cùng tôi dùng chuột mở lại mới đối chiếu được mã đơn của phòng 102.

#### NV03 · Thu ngân tránh thu trùng · Đã đổi mã, bảng kê vẫn là của phòng trước

Tôi vừa xem xong phòng 102, chuyển sang gõ mã của phòng 101. Nhìn xuống dưới vẫn thấy phòng 102, nút in cũng còn nguyên. Phải nhấn Enter thì bảng kê mới đổi. Hai phòng này cùng số tiền, chỉ nhìn vào giá là dễ nhầm lắm. Tôi kiểm tra lại từng mã, cả hai đã trả đủ nên không thu thêm.

#### NV04 · Chủ cơ sở kiểm chi · Tìm hóa đơn sau khi mua gói

Tôi vào mục Gói cước để xem tiền đã được ghi nhận chưa. Trên điện thoại phải kéo qua cả ba gói mới đến lịch sử. Bấm làm mới thì thấy trạng thái “Đã thanh toán”, nhưng mã giao dịch dài quá, tôi không đọc được phần cuối. Tôi muốn bấm ngay vào gói đang dùng để xem hóa đơn mới nhất và sao chép mã khi cần đối chiếu.

#### NV05 · Buồng phòng dùng một tay · Tìm nhanh một phòng trên điện thoại nhỏ

Tôi chỉ cần xem phòng 101 đã dọn chưa. Mở mục Theo tầng, tôi phải kéo qua sáu ô thống kê mới thấy chỗ nhập số phòng. Tôi thử tăng cỡ chữ cho dễ đọc thì phần cuối của hai ô lọc lại bị mất. Nếu đưa ô tìm phòng lên đầu, tôi có thể gõ số phòng ngay khi mở màn hình.

### Những điểm cần sửa trước khi mời người dùng thử lại

| Mức ưu tiên | Vấn đề và tác động | Cách xác nhận sau khi sửa |
| --- | --- | --- |
| Cao | KH03 chọn ngày và giờ mới nhưng tìm theo giá trị cũ, có thể chọn sai lịch. | So sánh ô nhập, tóm tắt, yêu cầu tìm kiếm và báo giá ở cả hai điểm đến sau khi dùng cảm ứng hoặc bàn phím. |
| Cao | REC-07 có cảnh báo ở hồ sơ, bước giao phòng lại thiếu cảnh báo. | Mở cùng một đơn trước và sau khi bỏ cờ, rồi đổi khách để kiểm tra thông tin không lẫn giữa hai đơn. |
| Cao | NV03 thấy thao tác thu và in của đơn cũ sau khi gõ mã khác. | Khóa thao tác khi mã trên ô tìm khác mã của bảng kê, mở lại khi tra đúng đơn. Thử bằng hai đơn cùng số tiền. |
| Cao | NV04 thấy hóa đơn gói 699.000 ₫ trong khi mã thanh toán thử yêu cầu 2.000 ₫. | Tách giá gói và số tiền của giao dịch thử. Đối chiếu đúng một lần ghi nhận bằng mã giao dịch, không yêu cầu người dùng chuyển lại. |
| Vừa | KH02 cần giá theo số khách. KH04 cần giờ nhận phòng thống nhất. NV02 và NV05 gặp nội dung che khuất. | Đối chiếu giá cho ba khách, giờ qua đêm và chính sách. Thử lại lịch bằng Tab, Esc và bộ lọc ở 320 px với cỡ chữ 125%. |

### Đối chiếu nghiệp vụ

| Vai trò | Số ca chạy | Đạt | Chưa đạt | Bị chặn |
| --- | ---: | ---: | ---: | ---: |
| Lễ tân | 9 | 8 | 1 | 0 |
| Thu ngân | 11 | 11 | 0 | 0 |
| Buồng phòng | 9 | 9 | 0 | 0 |
| **Tổng** | **29** | **28** | **1** | **0** |

Kết quả kỹ thuật đạt **28/29 (96,55%)**. REC-07 là ca duy nhất chưa đạt. Phần kiểm tra khách đặt phòng dừng trước khi giữ chỗ. Thời gian máy, quyết định dừng và số ca đạt không được đưa vào mẫu đo KPI của người tham gia.

[Xem từng ca, ảnh đối chiếu và nhật ký](STAGING-ROLE-HANDOFF-WEEK11-578.md) · [Ghi chú giao diện](RESPONSIVE-WEEK11-578.md) · [Phương pháp và chỉ tiêu ở mục 37](../2026-12-25/37-Thuc-nghiem.md)
