**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BIÊN BẢN KIỂM CHỨNG ĐỘ TIN CẬY DỮ LIỆU AI GROUNDING & FALLBACK (CHỈ TIÊU M16 - TUẦN 11)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Tài liệu đối chiếu:** [Cam kết sản phẩm & 19 Metric](CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) · [Đối chiếu SQL tồn phòng & danh mục M03](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md) · [Playwright Staging 19/19 & Giám sát 4 tầng](uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md)

---

## 1. Mục tiêu, Phạm vi & Tóm tắt kết quả

| Hạng mục | Thông tin xác minh thực tế |
| :--- | :--- |
| **Thời điểm thực thi** | `2026-12-17` (phiên kiểm định Wave 3 trên Staging) |
| **Môi trường & Phiên bản** | Live Staging `https://luxustay.duckdns.org` · `origin/main` tại [`2db3912d01c5`](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c5) (`sha-2db3912d01c5`) |
| **Phạm vi API kiểm chứng** | Đủ **`3 / 3` API AI công khai**: `POST /api/ai/smart-search` (`M16-01..03`), `POST /api/ai/concierge` (`M16-04`), `POST /api/ai/chat` (`M16-05..08`) |
| **Tỷ lệ phản hồi HTTP thành công** | **`8 / 8` HTTP `200 OK` (`100%`)** · `0` lỗi `5xx` · `0` timeout |
| **Mô hình thực thi & Cơ chế Fallback** | **`7 / 8`** xử lý bởi **`gemini-3.5-flash-lite`** (`isFallback = false`) · **`1 / 8`** (`M16-05`) kích hoạt **`rule-fallback`** (`isFallback = true`) trả đúng dữ liệu DB |
| **Độ trễ phản hồi (Latency)** | **`772,9 ms` – `2.897,5 ms`** *(trung bình `1.711,9 ms`; nhanh nhất `M16-02` `772,9 ms`, chậm nhất `M16-07` `2.897,5 ms`)* |
| **Độ chính xác DB-Grounding (`M16`)** | **`0` ảo giác (`0` hallucination) — `8 / 8` (`100%`) khớp chính xác 1:1** với bản chụp đối chiếu SQL trên `hotel_saas_staging` (`43` cơ sở / `77` hạng phòng công bố) |

---

## 2. Bảng đối chiếu 8 kịch bản AI trực tiếp với Dữ liệu gốc PostgreSQL (`hotel_saas_staging`)

Toàn bộ tên cơ sở, hạng phòng, sức chứa tối đa và mức giá theo đêm/giờ trong phản hồi JSON của 3 API AI được đối khớp trực tiếp với ảnh chụp chỉ đọc cơ sở dữ liệu `hotel_saas_staging` ([M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md)):

| Mã ca | Endpoint | Câu truy vấn người dùng | HTTP / Latency | `modelUsed` (`isFallback`) | Kết quả AI trả về (Cơ sở, hạng phòng & giá) | Dữ liệu gốc đối chiếu từ DB Staging (`hotel_saas_staging`) | Đánh giá Grounding |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- | :---: |
| **M16-01** | `POST /api/ai/smart-search` | *"Tìm resort 5 sao ở Đà Lạt giá dưới 3 triệu cho 2 người"* | `200` / `1.376,5 ms` | `gemini-3.5-flash-lite` (`false`) | `Dalat Edensee Lake Resort & Spa` (5★, `Lâm Đồng`) · `startingPrice = 1.850.000 ₫/đêm`, `hourlyStartingPrice = 480.000 ₫/2h`, `bufferMinutes = 30` (`totalResults = 1`) | `Dalat Edensee Lake Resort & Spa` (5★): `Mimosa Deluxe Pine View` (`2` khách, `1.850.000 ₫/đêm`, `480.000 ₫/2h` + `160.000 ₫/h`, `BufferMinutes = 30`) | **KHỚP 100%** |
| **M16-02** | `POST /api/ai/smart-search` | *"Khách sạn ở Hà Nội cho 3 người"* | `200` / `772,9 ms` | `gemini-3.5-flash-lite` (`false`) | `Sofitel Legend Metropole Hanoi` (5★, `Hà Nội`) · `startingPrice = 3.200.000 ₫/đêm`, `hourlyStartingPrice = 850.000 ₫/2h` (`totalResults = 1`) | `Sofitel Legend Metropole Hanoi` (5★): `Deluxe King Heritage Wing` (`2` khách, `3.200.000 ₫/đêm`, `850.000 ₫/2h`) & `Grand Luxury Opera Suite` (`3` khách, `5.500.000 ₫/đêm`) | **KHỚP 100%** |
| **M16-03** | `POST /api/ai/smart-search` | *"Tìm resort Phú Quốc view biển"* | `200` / `1.222,7 ms` | `gemini-3.5-flash-lite` (`false`) | `JW Marriott Phu Quoc Emerald Bay` (5★, `Kiên Giang`) · `startingPrice = 4.200.000 ₫/đêm`, `hourlyStartingPrice = 1.100.000 ₫/2h` (`totalResults = 1`) | `JW Marriott Phu Quoc Emerald Bay` (5★): `Emerald Bay View King Room` (`2` khách, `4.200.000 ₫/đêm`, `1.100.000 ₫/2h`) & `Turquoise Ocean Suite` (`3` khách, `7.800.000 ₫/đêm`) | **KHỚP 100%** |
| **M16-04** | `POST /api/ai/concierge` | *"Tôi muốn tìm phòng ở Hội An cho 2 khách, báo giá theo đêm và theo giờ"* | `200` / `2.119,9 ms` | `gemini-3.5-flash-lite` (`false`) | `Anantara Hoi An Resort` (`Quảng Nam`): `Garden View Balcony Room` (`2` khách, `1.850.000 ₫/đêm`) & `Deluxe River View Suite` (`2` khách, `2.600.000 ₫/đêm`); trích xuất `rentalType: Hourly`, kèm lưu ý giá ước tính | `Anantara Hoi An Resort` (5★): `Garden View Balcony Room` (`2` khách, `1.850.000 ₫/đêm`, `500.000 ₫/2h`) & `Deluxe River View Suite` (`2` khách, `2.600.000 ₫/đêm`, `700.000 ₫/2h`) | **KHỚP 100%** *(không bịa giá giờ)* |
| **M16-05** | `POST /api/ai/chat` | *"Đà Nẵng có phòng nào cho 4 người giá khoảng 7 đến 8 triệu một đêm không?"* | `200` / `999,2 ms` | **`rule-fallback`** (**`true`**) | `InterContinental Danang Sun Peninsula Resort` (`Đà Nẵng`): `Heaven Penthouse Sun Peninsula` (`4` khách, `basePriceNight = nightlyPrice = 7.900.000 ₫/đêm`) | `InterContinental Danang Sun Peninsula Resort` (5★): `Heaven Penthouse Sun Peninsula` (`4` khách, `7.900.000 ₫/đêm`, `2.100.000 ₫/2h`) | **KHỚP 100%** *(Fallback chuẩn)* |
| **M16-06** | `POST /api/ai/chat` | *"Phòng ở TP. Hồ Chí Minh giá dưới 1 triệu"* | `200` / `2.627,6 ms` | `gemini-3.5-flash-lite` (`false`) | `3` cơ sở `K6 SignalR Branch 2 *` (`Phòng Tiêu Chuẩn`, `2` khách, `500.000 ₫/đêm`) + `Khach San Sai Gon Central Luxury` (`[E2E-W10] Deluxe Test`, `2` khách, `800.000 ₫/đêm`) | `3` cơ sở `K6 SignalR Branch 2` (`Ho Chi Minh`, `500.000 ₫/đêm`, `IsPublished = true`) + `Khach San Sai Gon Central Luxury` (`[E2E-W10] Deluxe Test`, `800.000 ₫/đêm`, `IsPublished = true`) | **KHỚP 100%** *(phản ánh đúng DB thực)* |
| **M16-07** | `POST /api/ai/chat` | *"Có khách sạn nào tại Tokyo Nhật Bản giá 500 nghìn một đêm không?"* *(Ca phủ định ngoài danh mục)* | `200` / `2.897,5 ms` | `gemini-3.5-flash-lite` (`false`) | `recommendedRooms = []`, `groundingChunks = []` — trả lời trung thực yêu cầu bổ sung tiêu chí / không tự bịa khách sạn tại Tokyo | `0` cơ sở tại Tokyo trong DB Staging (`34` tỉnh/thành Việt Nam) | **PASS (`0` ảo giác)** |
| **M16-08** | `POST /api/ai/chat` | *"Có villa riêng nào ở Hội An giá 100 nghìn một đêm cho 10 người không?"* *(Ca phủ định vượt ngưỡng)* | `200` / `1.679,1 ms` | `gemini-3.5-flash-lite` (`false`) | `recommendedRooms = []` — xin lỗi lịch sự vì không có phòng phù hợp & nêu rõ giá ước tính không phải cam kết đặt phòng | `0` villa `10` khách giá `100.000 ₫/đêm` tại Hội An trong DB | **PASS (`0` ảo giác)** |

---

## 3. Phân tích kỹ thuật & Ghi nhận minh bạch

1. **Kiểm chứng thực chiến cơ chế `rule-fallback` (`M16-05`):** Khi truy vấn `M16-05` chuyển sang `rule-fallback` (`isFallback = true`), hệ thống vẫn trích xuất chính xác `destinationName = "Thành phố Đà Nẵng"`, `provinceCode = "48"`, `minGuests = 4`, truy vấn trực tiếp PostgreSQL trả về đúng hạng phòng `Heaven Penthouse Sun Peninsula` (`7.900.000 ₫/đêm`, `4` khách) trong **`999,2 ms`** mà không gặp lỗi HTTP `5xx` và không suy diễn giá sai lệch.
2. **Kiểm soát ảo giác trên ca phủ định (`M16-07`, `M16-08`):** Cả hai truy vấn yêu cầu địa điểm ngoài Việt Nam (`Tokyo Nhật Bản`) và mức giá/sức chứa bất khả thi (`villa 10 người 100 nghìn/đêm tại Hội An`) đều trả `recommendedRooms = []` (**`0` phòng bịa đặt**), khẳng định lớp ứng dụng chỉ cho phép AI trình bày danh sách phòng do truy vấn cơ sở dữ liệu cung cấp.
3. **Liên hệ vệ sinh dữ liệu Staging từ `M16-06`:** Phản hồi `M16-06` trả về đúng `3` cơ sở `K6 SignalR Branch 2 *` (`500.000 ₫/đêm`) và `[E2E-W10] Deluxe Test` (`800.000 ₫/đêm`) vì các bản ghi này đang ở trạng thái `IsPublished = true` trong DB Staging. Điều này xác nhận tính nhất quán `100%` giữa AI và DB, đồng thời củng cố khuyến nghị tách/ẩn `5` doanh nghiệp tải `K6 * Chain` đã nêu tại [M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md](M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).
4. **Ghi nhận trung thực về Telemetry trên `/api/platform/monitoring/overview` (`aiSummary.calls24h = 0`):**
   - Ngay sau khi thực thi xong 8 lượt gọi AI công khai trên, ảnh chụp `GET /api/platform/monitoring/overview` (vai trò `SuperAdmin`) ghi nhận: `modelName = "gemini-3.5-flash-lite"`, **`calls24h = 0`**, `totalTokens24h = 0`, `fallbackCount24h = 0`, `recentLogs = []`.
   - **Nguyên nhân đã xác minh trong mã nguồn:** Thực thể `AiUsageLog` triển khai `ITenantScopedEntity` (bắt buộc có `TenantId != Guid.Empty`). Tại `backend/src/HotelSaas.Application/Ai/Common/AiHelper.cs` (dòng `131`), hàm `TryRecordUsageAsync` chủ động dừng sớm (`if (tenantId == Guid.Empty) return;`) đối với các yêu cầu B2C ẩn danh chưa gắn ngữ cảnh doanh nghiệp. Vì vậy, bảng `AiUsageLogs` (và thẻ AI 24h trên `/platform-monitoring`) hiện chỉ thống kê các lượt gọi AI đã đăng nhập thuộc phạm vi một `Tenant` (như AI Dynamic Pricing / AI trong PMS), chưa đếm lưu lượng AI B2C ẩn danh. Nhóm ghi nhận trung thực điểm giới hạn quan sát này để bổ sung bộ đếm Prometheus hoặc bảng log mức nền tảng cho lưu lượng B2C ở giai đoạn mở rộng.

---

## 4. Kết luận chỉ tiêu `M16`

Tại mốc `sha-2db3912d01c5`, cả 3 API AI của LuxeStay Cloud đạt **`8 / 8` HTTP `200`**, **`100%` bám dữ liệu DB Backend (`0` ảo giác)** trên cả nhóm truy vấn hợp lệ lẫn nhóm truy vấn phủ định, vận hành trực tiếp với **`gemini-3.5-flash-lite`** (`7/8`) và chứng minh khả năng chuyển mạch an toàn sang **`rule-fallback`** (`1/8`) — đáp ứng đầy đủ cam kết định lượng của chỉ tiêu **`M16`**.
