# BÁO CÁO TUẦN 9 — NGUYỄN KHÔI NGUYÊN

- **MSSV:** 24TX810011
- **Nhánh:** `feature/nguyen-week9-k6-staging-charts-a11y` (PR #49 — đã tích hợp vào develop)
- **Thời điểm tổng hợp:** 05/12/2026
- **Phạm vi:** k6 Staging, biểu đồ doanh thu, AI Dynamic Pricing, accessibility, i18n và nghiệm thu hóa đơn/thanh toán.

## 1. Tóm tắt

Các hạng mục giao diện Chart.js và AI Dynamic Pricing đã có phần triển khai trong nhánh. Public Search đã chạy load 50 VUs và stress 100 VUs trên Staging. Load đạt các ngưỡng được cấu hình; stress chưa đạt ngưỡng p99 của API tỉnh. Nghiệm thu PDF hóa đơn QR, email hóa đơn và giao dịch VietQR/SePay chưa hoàn tất do Staging chưa có hóa đơn để dùng làm fixture. Từ điển i18n Catalog/Reports và bằng chứng kiểm toán WCAG 2.1 AA cũng chưa hoàn tất.

**Kết quả chung: hoàn thành một phần; chưa đạt Definition of Done tuần 9.**

## 2. Công việc đã triển khai

### 2.1. Public Search và k6

- Cập nhật `scripts/load-tests/public-search.k6.js` cùng runner shell/PowerShell để chạy các tier kiểm thử.
- Chạy tier `load` với tối đa 50 VUs và tier `stress` với tối đa 100 VUs trên `https://luxustay.duckdns.org/`.
- Lưu summary JSON và báo cáo tại `docs/reports/load-tests/`.
- Trong các kiểm tra công khai đã thực hiện: Playwright `@public` đạt **3/3**, API tỉnh trả **34 mục**, và webhook không có xác thực trả **401**.

### 2.2. Biểu đồ và AI Dynamic Pricing

- Thêm component dùng Chart.js tại `frontend/src/app/shared/components/revenue-charts/`, tích hợp vào Dashboard và Reports; có nhãn truy cập cho canvas và phần bảng số liệu thay thế.
- Sửa tooltip biểu đồ để hiển thị an toàn khi giá trị trục Y là `null`.
- Thêm panel gợi ý giá động và thao tác áp dụng đề xuất trên trang Rates.
- Bổ sung/cập nhật unit spec cho component biểu đồ, Dashboard, Reports và Rates.

Đây là xác nhận dựa trên mã nguồn trong nhánh. Backend/frontend build đã chạy; kết quả backend tests được ghi ở mục 6.

### 2.3. Accessibility

- Có các chỉnh sửa trong phạm vi Dashboard, Reports, Rates, Room Types và Promotions, gồm nhãn ARIA và trạng thái focus nhìn thấy được ở các thành phần liên quan.
- Chưa có biên bản kiểm toán WCAG 2.1 AA bao phủ toàn bộ các màn hình theo kế hoạch.

## 3. Kết quả kiểm thử k6

### Public Search — Load, 50 VUs

Theo [`PUBLIC-SEARCH-LOAD-2026-12-05.md`](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md):

- 4.580 iterations; 9.161 HTTP requests.
- 0% HTTP failure và các threshold đã cấu hình đều đạt.
- API tỉnh: p95 **79,86 ms**.
- Tìm kiếm cơ sở lưu trú: 720 request trả 200; 3.860 request trả 429 do rate limit 120 request/phút/IP. p95 của các request thành công là **114,79 ms**.
- AI smart search bị tắt trong lần chạy này; do đó kịch bản chưa đo endpoint AI.

### Public Search — Stress, 100 VUs

Theo [`PUBLIC-SEARCH-STRESS-2026-12-05.md`](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md):

- 7.871 iterations; 15.743 HTTP requests; 0% HTTP failure.
- API tỉnh: p95 **108,91 ms**, p99 **488,31 ms**. Threshold p99 dưới 400 ms **không đạt**; k6 kết thúc với mã 99.
- Tìm kiếm cơ sở lưu trú: p95 **642,83 ms**; 7.271/7.871 request trả 429 theo rate limit.

> Kết quả tìm kiếm chịu giới hạn rate limit theo IP của máy phát tải; số liệu này phản ánh đường đi có rate limit trên Staging, chưa đại diện cho năng lực tìm kiếm không bị giới hạn.

### SignalR và VNPay

[`BENCHMARK-SIGNALR-VNPAY-REPORT.md`](load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md) ghi nhận các bài smoke đạt trên môi trường local. Báo cáo nêu rõ load/stress cho SignalR và VNPay chưa chạy trên Staging.

## 4. Hóa đơn, VietQR và thanh toán trên Staging

- Đã kết nối profile PostgreSQL `hotel-saas-staging` ở chế độ read-only và chỉ chạy truy vấn `SELECT`.
- Staging có 15 reservations và 6 payment records, nhưng **không có invoice** tại thời điểm kiểm tra.
- Cấu hình in có bật `ShowVietQrCode`; đây chỉ là kiểm tra cấu hình, chưa xác nhận QR render đúng trên PDF.
- Chưa kiểm tra PDF hóa đơn có QR, gửi email PDF, VietQR 2.000 VND, webhook SePay có chữ ký hợp lệ, hoặc đối soát cuối cùng giữa Payments và Reservations.
- Không có dữ liệu database nào bị thay đổi trong quá trình kiểm tra.

## 5. Hạng mục còn lại

1. Điều tra độ trễ p99 **488,31 ms** của API tỉnh trong stress test, sau đó chạy lại để xác nhận ngưỡng.
2. Chạy load/stress SignalR và VNPay trên Staging; bảo đảm kết quả và summary không chứa token/secret.
3. Bật/kiểm tra AI smart search trong kịch bản phù hợp và bổ sung kết quả thực tế.
4. Có invoice fixture trên Staging và tài khoản test để nghiệm thu PDF QR, email PDF, VietQR/SePay với webhook hợp lệ và đối soát Payments/Reservations. Hiện chưa có dữ liệu invoice và chưa đăng nhập được vào Staging.
5. Hoàn thiện từ điển `catalog-reports.vi.ts` / `catalog-reports.en.ts` và tích hợp dịch cho các màn hình thuộc phạm vi. Trong nhánh hiện tại chưa thấy thư mục `frontend/src/app/core/i18n/`.
6. Hoàn tất kiểm toán WCAG 2.1 AA cho contrast, keyboard và ARIA; lưu lại kết quả.
7. Chạy lại backend tests sau khi có PostgreSQL test local; xử lý hoặc phân loại các test thất bại và cập nhật kết quả để hoàn tất quality gate.

## 6. Quality gates trong lần chuẩn bị PR

- `dotnet build backend/HotelSaas.slnx --verbosity minimal`: **PASS**, 0 warning, 0 error.
- `npm --prefix frontend run build`: **PASS** sau khi sửa xử lý giá trị `null` trong tooltip.
- `dotnet test backend/HotelSaas.slnx --no-build`: **FAIL do môi trường test local**. Domain: 1/1 pass; WebApi: 143/177 pass; Application: 592/823 pass. Tổng cộng 736/1.001 pass và 265 fail do không kết nối được PostgreSQL tại `127.0.0.1:5435` (`Connection refused`). Không kết nối hoặc ghi dữ liệu vào Staging trong bước này.

## 7. Tài liệu bằng chứng

- [`PUBLIC-SEARCH-LOAD-2026-12-05.md`](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md)
- [`PUBLIC-SEARCH-STRESS-2026-12-05.md`](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md)
- [`BENCHMARK-SIGNALR-VNPAY-REPORT.md`](load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md)
- [`KE-HOACH-CHI-TIET-TUAN-9.md`](../team/KE-HOACH-CHI-TIET-TUAN-9.md)
