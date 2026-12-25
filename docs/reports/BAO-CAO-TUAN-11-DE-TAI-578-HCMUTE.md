**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 11 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**GVHD:** Huỳnh Xuân Phụng ([phunghx@hcmute.edu.vn](mailto:phunghx@hcmute.edu.vn))\
**Thời gian báo cáo:** 17/12/2026 – 25/12/2026\
**Ngày cập nhật:** 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)\
**Mốc triển khai dùng để kiểm tra cổng đặt phòng:** `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/commit/f5653e525b3bf7eff302cb291cecebdb814178b3), [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98).

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Kết quả thực hiện các yêu cầu của giảng viên hướng dẫn từ Tuần 10

Sau khi báo cáo Tuần 10 được giảng viên hướng dẫn thông qua, nhóm tiếp tục thực hiện ba nội dung: kiểm thử lại hiệu năng bằng k6 trên Linux/CI, tổ chức thực nghiệm người dùng và nâng độ phủ nhánh kiểm thử Backend.

### 1.1. Kiểm thử lại hiệu năng bằng k6 trên Linux/CI

Kết quả đo thời gian phản hồi p99 của API danh mục tỉnh với 100 người dùng ảo:

| Thời điểm | Môi trường kiểm thử | p99 | Kết quả |
| :- | :- | -: | :- |
| 12/12/2026 | Docker | 213,66 ms | Đạt |
| 17/12/2026 | Windows | 446,82 ms | Chưa đạt |

Kết quả ngày 17/12 vượt ngưỡng 400 ms khoảng 46,82 ms. Kết quả này cao hơn mức [213,66 ms ngày 12/12](load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md) đúng 233,16 ms. Lần đầu dùng Docker, lần sau dùng k6 trên Windows qua mạng dân dụng. Chưa có dữ liệu đồng thời về mạng và tải CPU để tách ảnh hưởng của từng yếu tố.

Nhóm chưa có kết quả kiểm thử lại trên Linux/CI sau ngày 17/12 để xác định nguyên nhân chênh lệch. Hạng mục này cần tiếp tục thực hiện với cùng kịch bản và mức tải.

**Minh chứng:** [Báo cáo kiểm thử tải ngày 17/12/2026](load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md).

### 1.2. Thực nghiệm người dùng, đo KPI và khảo sát SUS

Ngày 25/12/2026, nhóm dùng AI và trình duyệt tự động để mô phỏng **5 hồ sơ khách và 5 hồ sơ nhân viên** trên Staging. Nhóm ghi nhận riêng kết quả bàn giao phòng 102 và kết quả tìm phòng của khách.

#### Bàn giao phòng 102

Trên Staging, **28/29 ca nghiệp vụ đạt (96,55%)**. Ở ca chưa đạt **REC-07**, cảnh báo trong hồ sơ khách không xuất hiện trên dòng đặt phòng hoặc trong hộp thoại nhận phòng. Lễ tân chỉ thấy lời nhắc thu cọc 253.500 đồng.

| Vai trò | Ca đạt trên Local ngày 22/12 | Ca đạt trên Staging ngày 25/12 |
| --- | ---: | ---: |
| Lễ tân | 9/9 | 8/9 |
| Thu ngân | 11/11 | 11/11 |
| Buồng phòng | 9/9 | 9/9 |
| **Tổng** | **29/29** | **28/29** |

Thu ngân thu 845.000 đồng tiền mặt. Cộng với 1.500.000 đồng đầu ca, quỹ cuối ca là 2.345.000 đồng, khớp với số tiền dự kiến. Sau khi trả phòng, nhân viên buồng phòng hoàn tất công việc và phòng 102 chuyển sang trạng thái sạch.

#### Mười lượt tìm phòng của khách

Mỗi hồ sơ khách thực hiện hai lượt tìm phòng. Năm lượt có báo giá trong ngân sách. Nhóm chưa xác nhận giữ chỗ thành công ở các lượt này.

| Kết quả tìm phòng | Số lượt | Tỷ lệ |
| --- | ---: | ---: |
| Báo giá trong ngân sách | 5 | 50% |
| Báo giá vượt ngân sách tại Phú Quốc và Nha Trang | 2 | 20% |
| Không tìm thấy phòng cho ba người tại Đà Nẵng | 1 | 10% |
| Trang kết quả hiển thị sai ngày và giờ thuê | 2 | 20% |
| **Tổng** | **10** | **100%** |

Ở hai lượt thuê theo giờ (KH03-A và KH03-B), khách chọn 14 giờ ngày 13/01/2027 tại TP.HCM và 14 giờ ngày 16/01/2027 tại Hà Nội. Cả hai trang kết quả đều hiển thị 12 giờ ngày 25/12/2026.

#### Hai tình huống kiểm tra bổ sung

- **Thu ngân (NV03)** — Khi nhập mã đơn phòng 101, bảng kê phòng 102 vẫn hiển thị đến khi nhấn Enter. Cả hai đơn thử đều đã thanh toán 650.000 đồng nên khó phân biệt nếu chỉ nhìn tổng tiền.
- **Buồng phòng (NV05)** — Trên màn hình 320 × 640 px, khi tăng cỡ chữ từ 16 lên 20 px, một phần nhãn trạng thái và mức ưu tiên bị cắt.

#### Tiến độ đo với người dùng trực tiếp

Đến ngày 25/12, nhóm chưa ghi nhận phiên thử trực tiếp hoặc phiếu SUS hợp lệ. Tỷ lệ 96,55% chỉ phản ánh kết quả kiểm thử kỹ thuật. Nhóm chưa có dữ liệu để tính thời gian thao tác, tỷ lệ hoàn thành tác vụ, tỷ lệ chuyển đổi đặt phòng và điểm SUS của người dùng.

Nhóm dự kiến mời ít nhất 5 khách và 5 nhân viên. Mỗi khách thực hiện hai yêu cầu. Người quan sát ghi thời gian, kết quả và số lần hỗ trợ, kể cả khi tác vụ bị chặn. Mỗi người tự điền một phiếu SUS sau khi thử. Mục tiêu là **ít nhất 85% tác vụ hoàn thành** và **điểm SUS trung bình từ 68/100**.

**Nguồn số liệu ngày 25/12** — *Báo cáo trải nghiệm người dùng* (`37-Bao-cao-thuc-nghiem.pdf`), trang 1–4.

[Biên bản diễn tập ngày 22/12](uat/HUMAN-UAT-KPI-SUS-WEEK11.md) · [Phương pháp đo tại mục 37](2026-12-25/37-Thuc-nghiem.md) · [Phiếu quan sát và phiếu SUS](2026-12-25/37A-Phieu-thu.md)

- [Kịch bản thực nghiệm và phiếu khảo sát](2026-12-25/37A-Phieu-thu.md).

### 1.3. Nâng độ phủ nhánh kiểm thử Backend

Kết quả đo độ phủ mã nguồn Backend ngày 16/12/2026:

| Phân hệ | Line Coverage | Branch Coverage |
| - | -: | -: |
| Đặt phòng | 84,17% | 62,82% |
| Định giá và ưu đãi | 76,12% | 53,22% |
| Thanh toán và hoàn tiền | 81,71% | 56,75% |
| Cách ly dữ liệu và phân quyền | 72,78% | 61,03% |
| **Tổng hợp** | **81,18%** | **60,19%** |

Ở lần đo ngày 16/12, cả bốn phân hệ đạt ngưỡng 70% về độ phủ dòng. Chưa phân hệ nào đạt 70% độ phủ nhánh.

Ngày 25/12, [lần đo cục bộ trên cùng 182 tệp M18](uat/COVERAGE-WEEK11-ROLE-TESTS.md) cho thấy độ phủ nhánh tăng từ 38,89% lên **74,78%** với tập kiểm thử đã chọn. Cả bốn phân hệ đều vượt 70% trên tập này. Cần chạy lại toàn bộ CI để có số liệu đối chiếu với bảng trên.

Đối với Frontend, độ phủ nhánh tăng từ 59,38% ngày 17/12 lên 60,37% ngày 23/12. Lần đo cục bộ ngày 25/12 đạt **63,41%** độ phủ nhánh và **74,01%** độ phủ dòng với 1.504 ca đạt. Kết quả Frontend được theo dõi riêng.

**Minh chứng:**

- [Báo cáo độ phủ Backend M18](COVERAGE-M18-BACKEND-WEEK10.md).

- [Báo cáo độ phủ Frontend M18](COVERAGE-M18-FRONTEND-WEEK11.md).

- [Báo cáo kế hoạch và kết quả kiểm thử](2026-12-25/35-Kiem-thu.md).

---

## 2. Kết quả công việc của từng thành viên

### 2.1. Ngô Võ Tuấn An (24TX810001)

#### a. Hoàn thiện chức năng và giám sát hệ thống

- Điều chỉnh mức ghi nhật ký khi phát sinh lỗi gọi Gemini.

- Bổ sung chức năng quản lý phụ thu và minibar tại trang thanh toán.

- Xây dựng API và giao diện giám sát `/platform-monitoring` dành cho SuperAdmin.

- Bổ sung cơ chế ghi nhận lỗi phía Client, truy vết theo CorrelationId và xử lý thông tin nhạy cảm trong nhật ký.

- Bổ sung hai kịch bản Playwright kiểm tra chức năng giám sát và phân quyền.

**Minh chứng:** [PR #75](https://github.com/GinNgo/hotel-saas-v2/pull/75), [PR #77](https://github.com/GinNgo/hotel-saas-v2/pull/77), [PR #78](https://github.com/GinNgo/hotel-saas-v2/pull/78), [PR #79](https://github.com/GinNgo/hotel-saas-v2/pull/79).

#### b. Kiểm tra bảo mật và triển khai hệ thống

- Kiểm tra bảo mật bằng OWASP ZAP.

- Khắc phục lỗi lưu trạng thái rollback, thực hiện sao lưu và khôi phục dữ liệu PostgreSQL.

- Tích hợp các chức năng đặt phòng, thanh toán, voucher, hình ảnh đánh giá, so sánh giá lưu trú và hỗ trợ khách hàng.

- Tích hợp các bản sửa liên quan đến gói dịch vụ, kỳ hạn thanh toán và nghiệp vụ đặt phòng.

- Triển khai phiên bản mới lên VPS ngày 25/12/2026.

**Minh chứng:** [PR #83](https://github.com/GinNgo/hotel-saas-v2/pull/83), [PR #84](https://github.com/GinNgo/hotel-saas-v2/pull/84), [PR #90](https://github.com/GinNgo/hotel-saas-v2/pull/90), [PR #92](https://github.com/GinNgo/hotel-saas-v2/pull/92), [PR #93](https://github.com/GinNgo/hotel-saas-v2/pull/93), [PR #98](https://github.com/GinNgo/hotel-saas-v2/pull/98).

#### c. Chuẩn bị báo cáo cuối kỳ

Tổng hợp nội dung của các thành viên, cập nhật tài liệu SRS/SDD, sơ đồ thiết kế, hình ảnh minh chứng và hoàn thiện bản dự thảo báo cáo cuối kỳ gồm 9 chương.

**Minh chứng:** [Báo cáo cuối kỳ](2026-12-25/55-Bao-cao-cuoi.md), [Commit 0b9d1b0e](https://github.com/GinNgo/hotel-saas-v2/commit/0b9d1b0e).

### 2.2. Nguyễn Khôi Nguyên (24TX810011)

#### a. Kiểm tra giao diện và khả năng tiếp cận

- Đối chiếu kết quả đo độ phủ kiểm thử Frontend và chức năng giám sát.

- Khắc phục lỗi không khớp giữa nội dung hiển thị và tên truy cập của liên kết đến trang giám sát.

- Bổ sung kiểm thử hồi quy cho thuộc tính `aria-label` trên giao diện tiếng Việt và tiếng Anh.

Kết quả kiểm thử bố cục quản trị đạt 11/11 bài. Bản sửa đã được tích hợp qua PR #88 và cần kiểm tra lại trên Staging.

#### b. Chuẩn bị khảo sát SUS và báo cáo cuối kỳ

- Xây dựng kịch bản trải nghiệm dành cho khách hàng và người quản lý.

- Chuẩn bị phiếu khảo sát SUS, mã tạo Google Forms và bảng tính tổng hợp kết quả.

- Xây dựng biểu mẫu đo thời gian tìm kiếm và giữ phòng theo KPI-01.

- Biên soạn nội dung báo cáo về hiệu năng, SignalR, biểu đồ doanh thu, đề xuất giá và khả năng tiếp cận.

**Minh chứng:**

- [PR #88 – Công việc Tuần 11](https://github.com/GinNgo/hotel-saas-v2/pull/88).

- [Bộ tài liệu khảo sát SUS và KPI-01](../../SUS-Nguyen-Week11).

- [Báo cáo cá nhân Nguyễn Khôi Nguyên](BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md).

### 2.3. Trần Trọng Tân (24TX810025)

#### a. Kiểm tra chức năng giám sát và kiểm thử hồi quy

Sau khi chức năng giám sát được tích hợp, Tân thực hiện kiểm tra độc lập cơ chế ghi nhận lỗi phía Client, truyền CorrelationId, xử lý thông tin nhạy cảm và phân quyền truy cập API.

Kết quả kiểm thử ngày 22/12/2026 tại phiên bản `4ac78fa`:

| Hạng mục | Kết quả |
| - | :-: |
| Backend xUnit | 1.148/1.148 PASS |
| Frontend Vitest | 1.224/1.224 PASS |
| Playwright Local | 19/19 PASS |
| Playwright Staging Read-Only | 5/5 PASS |
| Kiểm tra cơ chế ghi nhận lỗi phía Client | 10/10 tiêu chí đạt |

Còn 14 kịch bản Staging chưa thực hiện trong đợt kiểm thử này do chưa đủ điều kiện về tài khoản và quyền truy cập.

#### b. Kiểm tra quy tắc chống đặt phòng trùng

Thực hiện truy vấn chỉ đọc trên cơ sở dữ liệu Staging và kiểm tra cấu hình thời gian đệm giữa các lượt lưu trú.

Kết quả ghi nhận 48/48 cơ sở có cấu hình thời gian đệm 30 phút, không phát hiện trường hợp đặt phòng trùng trong phạm vi dữ liệu kiểm tra. Bài kiểm thử tích hợp liên quan đến quy tắc đệm cũng thực hiện thành công.

#### c. Chuẩn bị thử nghiệm, KPI và tài liệu minh chứng

- Chuẩn bị 29 kịch bản nghiệp vụ lễ tân, thu ngân và buồng phòng.

- Chuẩn bị công cụ ghi nhận thời gian thao tác, phiếu khảo sát SUS và biểu mẫu tổng hợp dữ liệu.

- Thực hiện diễn tập tự động 29/29 ca nghiệp vụ trên Local.

- Kiểm tra đồng bộ thông báo SignalR giữa các phiên sử dụng.

- Rà soát và cập nhật báo cáo Tuần 10 qua 13 commit tài liệu, gồm 7 commit báo cáo nhóm, 5 commit file điền form AI và 1 commit tài liệu khai báo AI.

- Cập nhật báo cáo cá nhân và hình ảnh minh chứng Tuần 11.

**Minh chứng:**

- [Commit 6d5a80b](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80b).

- [Biên bản kiểm thử Playwright Tuần 11](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Biên bản đối chiếu dữ liệu M03](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).

- [Báo cáo cá nhân Trần Trọng Tân](BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

- [Nhánh công việc Tuần 11](https://github.com/GinNgo/hotel-saas-v2/tree/feature/tan-week11-human-uat-kpi-sus-thesis).

---

## 3. Kết quả kiểm thử và triển khai hệ thống

### 3.1. Kết quả kiểm thử tự động

| Hạng mục | Tuần 10 | 17/12/2026 | 24/12/2026 | 25/12/2026 |
| - | -: | -: | -: | -: |
| Backend xUnit | 1.135/1.135 | 1.148/1.148 | 1.373 đạt, 1 bỏ qua | 1.461 đạt, 1 bỏ qua |
| Frontend Vitest | 1.195/1.195 | 1.224/1.224 | 1.421/1.421 | 1.455/1.455 |
| Số tệp kiểm thử Frontend | 91 | 95 | 109 | 111 |

Tại phiên bản `f5653e52` ngày 25/12/2026, CI không ghi nhận bài kiểm thử thất bại. Backend có một bài kiểm thử được bỏ qua.

Kết quả Playwright trên Staging ngày 17/12 đạt 19/19 kịch bản. Sau khi triển khai phiên bản ngày 25/12, nhóm kiểm tra lại bốn kịch bản công khai và cả bốn đều đạt.

### 3.2. Kết quả kiểm tra các chỉ số kỹ thuật

| Hạng mục | Kết quả | Minh chứng |
| - | - | - |
| Độ phủ dòng Frontend | 68,99% ngày 23/12 | [M18](2026-12-25/35-Kiem-thu.md) |
| Kiểm tra bảo mật OWASP ZAP | 0 High, 2 Medium, 5 Low, 3 Info | [M15](security/OWASP-ZAP-WEEK11.md) |
| Sao lưu và khôi phục dữ liệu | Khớp 8/8 bảng, 710/710 dòng; rollback 9,923 giây | [M12](dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md) |
| Khả năng tiếp cận | 6/6 màn hình cũ không còn vi phạm được phát hiện qua kiểm thử tự động | [M08](a11y/WCAG-21-AA-RETEST-WEEK11.md) |
| Gợi ý lưu trú bằng AI | 8/8 truy vấn phù hợp với dữ liệu đối chiếu, gồm 7 truy vấn Gemini và 1 truy vấn sử dụng cơ chế dự phòng | [M16](M16-AI-GROUNDING-VERIFICATION-WEEK11.md) |

### 3.3. Kết quả triển khai CI/CD

| Ngày | Commit | CI | CD |
| - | - | :-: | :-: |
| 17/12/2026 | `a340817` | [4/4 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50063280022) | [3/3 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/50063279857) |
| 24/12/2026 | `8356a94` | [4/4 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913213) | [3/3 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51535913144) |
| 25/12/2026 | `f5653e52` | [4/4 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750) | [3/3 PASS](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778) |

Phiên bản `f5653e52` được cập nhật lên VPS thành công lúc 02:33 ngày 25/12/2026.

**Tài liệu đối chiếu:**

- [Báo cáo kế hoạch và kết quả kiểm thử](2026-12-25/35-Kiem-thu.md).

- [Báo cáo tích hợp và triển khai liên tục](2026-12-25/36-CI-CD.md).

---

Sau mốc CD #257, [CD #259](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51660320661) đã cập nhật VPS từ nhánh main tại 7afb2ca8. [CD #264](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51706180437) trên develop tại 0b9d1b0e bỏ qua bước cập nhật VPS. Hai phiên bản này khác nhau ở sáu tệp báo cáo.

## 4. Khai báo sử dụng AI

Trong tuần 11, nhóm sử dụng AI để hỗ trợ phân tích yêu cầu, lập trình, kiểm thử, tìm nguyên nhân lỗi và rà soát tài liệu báo cáo. Ở mục 37, AI mô phỏng thao tác và viết nhận xét theo góc nhìn của 10 hồ sơ từ ảnh và nhật ký. Nhóm tách kết quả này khỏi phiếu khảo sát và thời gian do người tham gia trực tiếp thực hiện.

| Thành viên | Công cụ AI | Phiên bản/model |
| - | - | - |
| Ngô Võ Tuấn An | Google Antigravity | Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen |
| Nguyễn Khôi Nguyên | ChatGPT, OpenAI Codex | GPT-6.3 Astra |
| Trần Trọng Tân | ChatGPT, Google Antigravity | GPT-6.2 Sol, Gemini 4 Neon |

Nhóm kiểm tra lại các đề xuất của AI thông qua mã nguồn, kết quả kiểm thử và nhật ký triển khai.

---

## 5. Các công việc còn lại và kế hoạch thực hiện Tuần 12

### 5.1. Ngô Võ Tuấn An

- Phối hợp bổ sung kiểm thử các trường hợp ngoại lệ và đo lại độ phủ nhánh Backend.

- Hoàn thiện báo cáo cuối kỳ và kiểm tra trùng lặp.

- Kiểm tra hệ thống trên VPS, chuẩn bị môi trường trình diễn.

- Tổng hợp slide thuyết trình và hồ sơ minh chứng của nhóm.

### 5.2. Nguyễn Khôi Nguyên

- Phối hợp chạy lại k6 trên Linux/CI và đối chiếu kết quả kiểm thử hiệu năng.

- Kiểm tra lại khả năng tiếp cận trang giám sát trên Staging.

- Thu thập dữ liệu khảo sát SUS và đo thời gian thực hiện KPI-01.

- Hoàn thiện nội dung báo cáo và slide theo phần được phân công.

### 5.3. Trần Trọng Tân

- Phối hợp thử trực tiếp các nghiệp vụ lễ tân, thu ngân và buồng phòng.

- Thu thập dữ liệu KPI-02 và khảo sát SUS theo phạm vi phụ trách.

- Phối hợp bổ sung kiểm thử nghiệp vụ và đối chiếu độ phủ nhánh Backend.

- Tổng hợp kết quả kiểm thử, hình ảnh minh chứng và chuẩn bị nội dung trình diễn các phân hệ phụ trách.

---

## 6. Tổng kết

Theo [CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750), bản triển khai ngày 25/12 có 1.461 ca Backend đạt, một ca bỏ qua và 1.455 ca Frontend đạt. Bộ kiểm thử cục bộ sau bổ sung đạt 74,78% độ phủ nhánh Backend trong phạm vi đã chọn. Nhóm giữ riêng kết quả này cho đến khi chạy lại toàn bộ CI.

Trên Staging, 28/29 ca vận hành đạt (96,55%). Nhóm ưu tiên sửa cảnh báo bị thiếu khi nhận phòng (REC-07) và lỗi thay đổi ngày giờ ở cả hai lượt tìm phòng theo giờ. Nhóm cũng cần kiểm tra lại bảng kê khi đổi mã đơn và cách hiển thị bộ lọc trên điện thoại. Các lỗi D01–D04 vẫn cần kiểm tra lại. Chưa có kết quả đo lại k6 trên Linux sau ngày 17/12.

Nhóm còn phải tổ chức phiên thử trực tiếp, ghi thời gian thao tác và thu phiếu SUS. [Báo cáo thực nghiệm](2026-12-25/37-Thuc-nghiem.md) ghi riêng phần mô phỏng và mẫu phiếu để dùng trong phiên này.
