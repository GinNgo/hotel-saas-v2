# Mức hoàn thiện của trợ lý đặt phòng và báo cáo quản lý

Ngày kiểm tra 24/12/2026 theo giờ Việt Nam. Mốc đối chiếu là `develop` tại `945bf58` (PR #89). Phạm vi gồm hai tình huống mới và các luồng liên quan trực tiếp.

## Kết quả theo tiêu chí nghiệm thu

| Tình huống | Kết quả mong đợi | Bằng chứng | Trạng thái |
| --- | --- | --- | --- |
| Khách hỏi cả giá giờ và giá đêm | Hiện giá gói đầu, phí giờ tiếp, ngày áp dụng và giá đêm tham khảo cùng bảng giá | Kiểm thử kho phòng, thẻ chat và Chrome | Đạt cục bộ |
| Cơ sở tắt thuê qua đêm hoặc khách chỉ hỏi giá giờ | Không đưa giá đêm vào thẻ giờ | Kiểm thử kho phòng | Đạt cục bộ |
| Thiếu giờ nhận và thời lượng | Chuyển tới kiểm tra phòng trống, không báo tổng tiền hoặc mời giữ phòng | Kiểm thử thẻ chat và Chrome | Đạt cục bộ |
| Người xem báo cáo thông thường | So sánh doanh thu, công suất, ADR, RevPAR, lượt đặt và tỷ lệ hủy mà không gọi Gemini | Kiểm thử truy vấn, quyền API và Chrome | Đạt cục bộ |
| Quản lý yêu cầu chọn việc ưu tiên | Chỉ chọn trong các hành động hợp lệ, giữ nguyên số liệu và lời nhận xét do máy chủ tính | Kiểm thử truy vấn với phản hồi mô phỏng, giao diện và Chrome | Đạt cục bộ |
| Mất kết nối, phản hồi không hợp lệ hoặc đang đổi kỳ | Giữ gợi ý theo quy tắc, cho thử lại, không ghi đè kỳ mới | Kiểm thử truy vấn và giao diện | Đạt cục bộ |

**6/6 tiêu chí chức năng đạt trong môi trường thử nghiệm.** Mỗi dòng là một tiêu chí, bất kể số lượng bài kiểm thử hỗ trợ. Kết quả này không đo độ chính xác của Gemini trên mọi câu hỏi hay tỷ lệ hoàn thiện của toàn bộ hệ thống.

## Cách kiểm tra lại

1. Chọn một cơ sở có cả hai hình thức thuê và một bảng giá VND đang hiệu lực. Trong trò chuyện, hỏi “Báo giá theo đêm và theo giờ” kèm địa điểm và ngày áp dụng. Đối chiếu thẻ với bảng giá của cùng cơ sở và hạng phòng. Ngân sách của truy vấn theo giờ áp dụng cho gói giờ đầu. Giá theo đêm chỉ để tham khảo.
2. Mở Báo cáo, chọn phạm vi và kỳ có dữ liệu rồi mở **Nhận xét và đề xuất**. Lần tải thường dùng `GET /api/reports/ai-summary`. Nếu kỳ trước có giá trị bằng 0, mức thay đổi tương đối không xác định.
3. Với quyền đọc `REPORTS` và `AI_FEATURES`, khi có từ hai đề xuất, chọn **Nhờ AI chọn việc ưu tiên**. Kiểm tra chỉ có một `POST /api/reports/ai-summary/prioritize` cho lần bấm đó. Gemini nhận hướng thay đổi của sáu chỉ số và tập mã hành động cho phép. Khi nhận mã hợp lệ, ứng dụng đưa đề xuất tương ứng lên đầu và in đậm. Thao tác này không tự sửa giá hay đơn đặt phòng.
4. Lặp lại với tài khoản chỉ được đọc báo cáo. Sáu chỉ số vẫn hiện và không có nút gọi Gemini. Thử đổi kỳ trong khi chờ phản hồi và xác nhận báo cáo chỉ còn số liệu của kỳ mới.

## Phạm vi bằng chứng

Chrome chạy trên bản dựng production ở 390 và 1.440 px với API mô phỏng, gồm trò chuyện, quản lý có quyền AI và người chỉ được đọc báo cáo. Bộ kiểm thử dùng phản hồi Gemini giả lập để kiểm tra mã hợp lệ, mã ngoài danh sách và lỗi nhà cung cấp. Chưa đo chất lượng lựa chọn hoặc độ trễ trên Gemini thật của phiên bản này.

Các kịch bản M16 trước đó nằm trong [biên bản AI tuần 11](M16-AI-GROUNDING-VERIFICATION-WEEK11.md). Khi nghiệm thu trên môi trường đã cấu hình Gemini, cần lưu riêng kết quả với mô hình thực và kết quả khi dùng quy tắc dự phòng.
