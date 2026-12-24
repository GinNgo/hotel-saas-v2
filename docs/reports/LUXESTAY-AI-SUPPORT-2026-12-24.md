# LuxeStay · Trợ lý khách và hỗ trợ cơ sở

Ngày kiểm tra 24/12/2026 · Nhánh `feature/luxestay-ai-support` · Mốc so sánh `5d8436b8`

**Đã qua kiểm thử cục bộ.** Chưa phát hành lên máy chủ. Thoại mặc định tắt trong `appsettings.json`. Cần nghiệm thu HTTPS trên thiết bị thật trước khi mở cho cơ sở.

## Bảy giai đoạn

| Giai đoạn | Kết quả và phạm vi kiểm chứng |
| --- | --- |
| 1. Trò chuyện | Đèn lồng ở góc dưới, hỗ trợ giảm chuyển động. Khung di động mở từ dưới lên, cao 85% vùng nhìn thấy. Chromium kiểm tra trước và sau khi gửi ở 320, 390 và 1.440 px. “Chào bạn” nhận lời chào ngắn. Câu hỏi biển Đà Nẵng gợi ý Mỹ Khê, câu tiếp theo “Có phòng nào gần đó?” giữ địa danh để tra phòng. Lời chào và tư vấn danh mục dùng câu viết sẵn. |
| 2. Hình ảnh | Có chú thích và chế độ xem lớn. Dùng [danh mục ảnh](../../backend/src/HotelSaas.Application/Ai/Common/DestinationAdvice.cs) từ thư viện hiện có của LuxeStay. Ảnh ven biển Mỹ Khê, Trần Phú và khu phố cổ Hà Nội đều gắn nhãn minh họa. Đây là ảnh khu vực, chưa xác minh là ảnh chụp chính xác địa danh. Ảnh phòng lấy từ thẻ phòng, chỉ hiện đường dẫn nội bộ hợp lệ dưới `/images/`. Ảnh lỗi vẫn còn chữ và liên kết. |
| 3. Tài khoản | Chỉ lưu hội thoại đăng nhập. Phân biệt tin khách đã hỏi, đơn đã trả phòng và đơn sắp tới đã xác nhận. Đọc, mở ảnh hay gửi lại cùng mã không gia hạn. Hết 90 ngày từ tin cuối lưu thành công của từng cuộc, máy chủ chặn truy cập ngay. Tác vụ dọn chạy khi khởi động và mỗi 15 phút, theo lô 200 cuộc, tối đa 50 lô mỗi lượt. Khách xóa được sớm. Hạn này không áp dụng cho đơn đặt phòng hoặc yêu cầu hỗ trợ. |
| 4. Hộp thư | Mở **Hỗ trợ hệ thống** tại `/support-inbox`. Nhân viên chọn cơ sở đang được phân công. Quản trị viên nhận yêu cầu trước khi đọc và trả lời. Kiểm tra hai người cùng nhận, chống gửi trùng, đọc lại sau tải trang và từ chối truy cập chéo cơ sở. SignalR kết hợp tải bù bằng HTTP. |
| 5. Thoại | Gọi từ yêu cầu đã có người xử lý, nhận máy, báo bận, hẹn, đổi, hủy, xác nhận và gọi lại trong khung giờ. Giao diện dùng giờ Việt Nam UTC+7. Sau 45 giây không trả lời, phiên hết thời gian đổ chuông. Gọi trên Chromium qua ứng dụng và API thật với micro mô phỏng. Không lưu bản ghi âm. |
| 6. Bàn giao | Lan chuyển một yêu cầu cho Huy đủ quyền cùng cơ sở. Huy nhận tin đã gửi và lịch hẹn. Bản nháp không chuyển. Lan mất quyền, các yêu cầu khác giữ nguyên. Minh phải làm mới nếu thao tác trên phiên bản cũ. Máy chủ chọn chủ hiện tại khi gọi lại, chặn bàn giao khi đang đổ chuông hoặc đang gọi. Hai thiết bị cùng nghe chỉ một thiết bị nhận thành công. |
| 7. Phát hành | Có công tắc riêng, migration bổ sung, kịch bản kiểm thử và hướng dẫn quay lui dưới đây. Chưa qua CI trên nhánh tích hợp, chưa nghiệm thu trên mạng di động hoặc phát hành production. |

## Kết quả trên máy phát triển

| Phép kiểm tra | Kết quả |
| --- | --- |
| .NET 10 Release | Build thành công, 0 lỗi và 0 cảnh báo. 1.076 Application, 1 Domain và 215 Web API đều đạt, tổng 1.292. |
| Angular production | Build thành công. 106 tệp với 1.404 bài kiểm thử đều đạt. |
| Playwright Chromium | 7 ca [trợ lý khách](../../frontend/e2e/experience-guest.spec.ts) và 4 ca [hỗ trợ](../../frontend/e2e/experience-support.spec.ts) đều đạt với API mô phỏng. |
| Tích hợp thật | [HTTP, PostgreSQL, SignalR và WebRTC](../../backend/tests/HotelSaas.WebApi.Tests/SupportInboxHttpPipelineTests.cs) có 6 ca nằm trong 215 Web API. Bài Chromium dùng tài khoản thử riêng và [bản dựng Angular](../../frontend/e2e/experience-live.cjs). Sau chỉnh giao diện, chạy lại cuộc gọi trực tiếp và qua TURN. |
| PostgreSQL 17.10 | Migration `20261224030733_GuestConversationsAndSupportTickets` thêm 7 bảng, 8 khóa ngoại và 19 chỉ mục tường minh. Thử trên DB mới và nâng cấp từ `20261223015306_GuestReviewPhotos` có bản ghi kiểm chứng. EF không có thay đổi mô hình đang chờ. Công cụ EF 10.0.10 cảnh báo phiên bản runtime 10.0.12 mới hơn. |
| Khôi phục | Đã dùng pg_dump và pg_restore vào DB mới. Giữ 33 bản ghi mẫu và 2 cặp hỏi đáp tiếng Việt có khóa ngoại trong hai bảng kiểm chứng riêng. Bảy bảng nghiệp vụ mới trống trong bản sao này. Quyền và giao dịch có dữ liệu được thử riêng ở bộ tích hợp. |

### Thoại hai chiều

Số gói RTP âm thanh nhận được tại thời điểm kiểm tra. Mỗi bên phải có hơn 20 gói, số byte và năng lượng âm thanh đều dương. Cả hai vẫn nhắn được khi gọi. Sau khi kết thúc, các track micro dừng và tải lại chỉ thấy một bản tin.

| Đường truyền | Cơ sở | Quản trị | Tuyến thực tế ở hai đầu |
| --- | ---: | ---: | --- |
| Trực tiếp | 21 | 22 | host / host |
| coturn 4.7.0 qua UDP | 46 | 46 | relay / relay |
| coturn 4.7.0 qua TCP | 65 | 65 | relay / relay |

Trình duyệt dùng micro mô phỏng và hai phiên riêng trên cùng máy. Lần đầu TURN/UDP không tìm thấy ứng viên. Khi cho phép loopback trong Chromium thử nghiệm, cả hai đầu đã đi qua relay. Cờ trình duyệt chỉ dùng cho bài thử. Số gói là mẫu xác nhận đường tiếng, không dùng để so sánh chất lượng mạng.

### Tốc độ trả lời

Mỗi ô ghi phân vị 50 / phân vị 95 bằng mili giây theo thứ hạng gần nhất (mẫu thứ 10 và 19 sau khi sắp tăng dần), 20 yêu cầu mỗi câu cho mỗi phiên bản qua HTTP cục bộ. Các lượt chạy ở thời điểm khác nhau, kho phòng trống, không gọi Gemini thật. Đây là số đo tham khảo trên máy thử.

| Câu hỏi | Trước | Sau | Cách trả lời sau thay đổi |
| --- | ---: | ---: | --- |
| Chào bạn | 49,35 / 59,34 | 3,65 / 5,10 | Danh mục cục bộ |
| Ở Đà Nẵng nên đi biển nào? | 43,23 / 57,38 | 6,99 / 43,38 | Danh mục cục bộ |
| Có phòng nào gần đó? | 49,62 / 63,55 | 42,46 / 62,65 | Quy tắc dự phòng, giữ ngữ cảnh Mỹ Khê |

Bản cũ dùng dự phòng ở 60/60 lượt, bản mới ở 20/60 lượt. Chưa đo độ trễ với Gemini thật hoặc kho phòng có tải.

## Kiểm tra lại và mở thử

1. Dùng PostgreSQL thử nghiệm riêng. Cấu hình `TEST_DB_CONNECTION` và `ConnectionStrings__DefaultConnection` trong môi trường thử. Cài Chromium của Playwright, chạy các lệnh sau từ gốc kho mã. Kiểm tra số bài bỏ qua nếu thiếu biến môi trường. Không trỏ bộ kiểm thử vào dữ liệu khách thật.

```powershell
npm --prefix frontend ci
npm --prefix frontend run build -- --configuration production
npm --prefix frontend test -- --watch=false
dotnet build backend/HotelSaas.slnx -c Release
$env:LUXE_QA_ROOT = (Get-Location).Path
dotnet test backend/HotelSaas.slnx -c Release --no-build -m:1 --settings backend/.runsettings -- RunConfiguration.DisableParallelization=true xunit.parallelizeAssembly=false xunit.parallelizeTestCollections=false xunit.maxParallelThreads=1
```

2. Với giao diện thử đang chạy, đặt `BASE_URL` và chạy `npm --prefix frontend run e2e -- experience-guest.spec.ts experience-support.spec.ts --workers=1`. Để lưu ảnh và số liệu cho kịch bản Web API, đặt `LUXE_EVIDENCE` vào thư mục riêng ngoài mã nguồn trước khi chạy. Chỉ dùng dữ liệu giả lập.
3. Sao lưu cơ sở dữ liệu, chạy migration trước API rồi đến giao diện. Kiểm tra `GET /api/experience/features`. Các biến cấu hình máy chủ gồm `Experience__Chat`, `Experience__Images`, `Experience__History`, `Experience__Support`, `Experience__Voice` và `Experience__Handover`. Khởi động lại API và tải lại trình duyệt sau khi đổi. Chat chi phối ảnh và lịch sử. Hộp thư chi phối thoại và bàn giao.
4. Để thử thoại, dùng HTTPS, cho phép WebSocket tại `/hubs/support`, cấu hình `SupportIce__Urls__0` và các URL bổ sung của TURN. Cấp `SupportIce__SharedSecret` từ kho bí mật trên máy chủ, đồng bộ đồng hồ và đặt `Experience__Voice=true` cho môi trường thử. Tài khoản TURN tạm mặc định 600 giây. Dùng `SupportIce__RelayOnly=true` để kiểm tra relay, đối chiếu tuyến ở cả hai đầu. Tránh ghi chuỗi truy vấn WebSocket vào nhật ký proxy.
5. Trước khi mở rộng, kiểm tra bàn phím, xoay màn hình và quyền micro trên Safari iOS, Chrome Android, gọi giữa Wi-Fi và mạng di động, kiểm tra Gemini thật, giá và tồn phòng có dữ liệu, CI và giao diện đặt phòng trên môi trường tích hợp. Theo dõi lỗi gửi, thời gian đáp, tỷ lệ dự phòng, cuộc gọi nhỡ và lỗi kết nối. Chỉ ghi mã lỗi, thời gian và mã tương quan.
6. Nếu có sự cố, tắt phần liên quan. Tắt thoại vẫn cho nhắn tin và xử lý lịch đang chờ. Tắt lịch sử chặn đọc và ghi cá nhân, tác vụ xóa quá hạn vẫn chạy. Khi cần quay lui, dùng phiên bản ứng dụng tương thích và giữ các bảng đã có dữ liệu. Dừng mở rộng nếu có lộ nội dung, sai người nhận, sai giá, mất tin hoặc gián đoạn đặt phòng.
