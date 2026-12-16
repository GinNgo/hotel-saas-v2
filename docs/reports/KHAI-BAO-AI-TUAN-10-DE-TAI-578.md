**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO KHAI BÁO SỬ DỤNG AI CHI TIẾT TUẦN 10 (10/12/2026 - 16/12/2026)

- **Mã và tên đề tài:** `578` - Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)
- **Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)
- **Nhóm sinh viên thực hiện:** Ngô Võ Tuấn An (`24TX810001`), Nguyễn Khôi Nguyên (`24TX810011`), Trần Trọng Tân (`24TX810025`)
- **Mốc đối chiếu trên GitHub:** `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) ([PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), image Staging `sha-776a48088e28`) và `develop` tại [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae) ([PR #51](https://github.com/GinNgo/hotel-saas-v2/pull/51) đến [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71), đóng kỳ qua `PR #72 -> develop` và `PR #73 -> main`)
- **Báo cáo tiến độ liên kết:** [BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md) · Bản điền biểu mẫu 5 ô: [KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt](KHAI-BAO-AI-TUAN-10-DIEN-FORM.txt)

> **Nguyên tắc bảo mật và phân tách vai trò AI:**
> 1. Toàn bộ khóa bí mật (`firebase-adminsdk.json`, `SEPAY_API_KEY`, `SMTP_PASSWORD`, `GEMINI_API_KEY`, khóa SSH, mật khẩu tài khoản, JWT, `lookupToken` và mã `SmartLockPin`) cùng dữ liệu cá nhân của khách hàng tuyệt đối không đưa vào nội dung prompt hoặc tệp theo dõi bởi Git.
> 2. Mô hình `gemini-3.5-flash-lite` là thành phần chạy bên trong tính năng nghiệp vụ của sản phẩm trên Staging (`AiController`), tách biệt hoàn toàn với các công cụ AI hỗ trợ lập trình của sinh viên được khai báo dưới đây.

---

## Phiên #W10-01 - Tối ưu bộ nhớ đệm phản hồi JSON cho API 34 tỉnh/thành và đối chứng tải k6 (`Public Search` & `SignalR 50/100 VUs`)

1. **Sinh viên thực hiện & Công cụ AI:** Nguyễn Khôi Nguyên (`24TX810011`) - `ChatGPT / Codex (GPT-6 Codex)` và `Kiro (Claude Opus 5.5)`.
2. **Mục đích & Tóm tắt Prompt:** Yêu cầu phân tích nguyên nhân API `GET /api/locations/provinces` có độ trễ đuôi `p99 = 488,31 ms` dưới tải `100 VUs` ở cuối Tuần 09 dù danh mục tỉnh/thành đã nạp sẵn trong bộ nhớ, đề xuất cơ chế lưu đệm phản hồi JSON đã tuần tự hóa trong `LocationsController.cs`, và tổng hợp số liệu đối chứng cho `public-search.k6.js` cùng `signalr-hub.k6.js` (`Smoke`, `Load 50 VUs`, `Stress 100 VUs`).
3. **Đầu ra chính của AI:** Gợi ý lưu chuỗi JSON đã tuần tự hóa để tránh cấp phát bộ nhớ lặp lại trên mỗi yêu cầu HTTP, dựng bảng so sánh trước/sau và mẫu trích xuất kết quả từ tệp JSON `--summary-export` của k6.
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:**
   - Sinh viên kiểm tra lại định dạng phản hồi và cơ chế khóa đồng bộ đa luồng trong `LocationsController.cs`, bổ sung bài test đơn vị, triển khai lên VPS Staging ([CD Run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111)) và đo thực tế ngày `12/12/2026`: ở mức `Stress 100 VUs`, `p99` giảm từ `488,31 ms` (`exit 99`) xuống **`213,66 ms`** (`exit 0`, giảm `56,24%`); ở mức `Load 50 VUs`, tìm kiếm phòng thành công đạt `p95 = 106,47 ms <= 300 ms` (`KPI-04`).
   - Khi chạy đối chứng cuối kỳ từ máy Windows qua mạng WAN dân dụng lên bản `sha-776a48088e28` ngày `17/12/2026`, sinh viên xóa sạch trường `setup_data.token` thành `"<redacted>"` trong cả 3 tệp JSON trước khi đưa vào kho, ghi nhận trung thực cả phần đạt (`25.544` phiên WebSocket SignalR với `0,00%` lỗi HTTP, `99,98%` kết nối thành công, `100,00%` chặn chéo chi nhánh cùng Tenant; `provinces p95 = 185,44 ms` đạt `< 200 ms`) lẫn các ngưỡng vượt trên đường truyền WAN (`provinces p99 = 446,82 ms` vượt `+46,82 ms`, `SignalR negotiate/join p95` vượt ngưỡng loopback dưới tải đóng/mở TLS liên tục).
5. **Commit / PR đối chiếu:** [`d2bec82`](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c), [`04f3c76`](https://github.com/GinNgo/hotel-saas-v2/commit/04f3c762c483b9f56d06aec20f176f837d8884e0), [`e37d2df`](https://github.com/GinNgo/hotel-saas-v2/commit/e37d2dff7c4ee2a592a743581a1183efb987693a) ([PR #52](https://github.com/GinNgo/hotel-saas-v2/pull/52), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71)).

---

## Phiên #W10-02 - Khắc phục lỗi khởi tạo Firebase Admin trên Staging và xác minh dự phòng JWKS RS256

1. **Sinh viên thực hiện & Công cụ AI:** Ngô Võ Tuấn An (`24TX810001`) - `Google Antigravity (Gemini 4 Neon & Gemini 4 Carbon)`.
2. **Mục đích & Tóm tắt Prompt:** Yêu cầu đối chiếu cấu hình gắn ổ đĩa bí mật giữa `deploy/docker-compose.staging.yml`, `deploy/docker-compose.staging.override.yml` và nhánh xử lý ngoại lệ trong `FirebaseAuthService.cs` khi ca nghiệm thu giữ phòng `AC1.2` ngày `13/12/2026` trả lỗi chưa khởi tạo dịch vụ Firebase.
3. **Đầu ra chính của AI:** Chỉ ra sự thiếu đồng bộ biến `FIREBASE_CONFIG_PATH` và volume `/app/secrets:ro` trong tệp Compose override được workflow CD sao chép lên VPS, đồng thời dựng khung xác minh chữ ký JWT `RS256` dựa trên bộ khóa công khai Google JWKS.
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:** Sinh viên phát hiện mã khởi tạo cũ để lọt `ArgumentNullException` khi thiếu tệp khóa và chưa tách rõ lỗi cấu hình hạ tầng (`HTTP 503`) với lỗi token không hợp lệ (`HTTP 401`). Sinh viên tự cấp tệp `firebase-adminsdk.json` ngoài Git lên VPS với quyền `0400` cho UID `1654:1654`, kiểm tra bằng `docker exec` đạt `exit 0`, bổ sung kiểm tra chặt `iss`, `aud`, `exp`, cờ `phone_number` cùng bộ unit test, sau đó nghiệm thu thực tế hai đơn giữ chỗ `RES-R6NF7V` (`***5751`) và `RES-Q366VG` (đúng số thử đuôi `***9786`, thời lượng giữ chỗ chính xác `899,98 giây` = `15 phút 00 giây`).
5. **Commit / PR đối chiếu:** [`a458469`](https://github.com/GinNgo/hotel-saas-v2/commit/a45846900dfcfbfb323dc3478ec7b858d5e3ddb0) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53) -> [PR #51](https://github.com/GinNgo/hotel-saas-v2/pull/51)).

---

## Phiên #W10-03 - Bổ sung mã QR, Mã số thuế dự phòng trên PDF hóa đơn, vá `NU1903` và cổng duyệt gói Pro

1. **Sinh viên thực hiện & Công cụ AI:** Ngô Võ Tuấn An (`24TX810001`) phối hợp Nguyễn Khôi Nguyên & Trần Trọng Tân - `Google Antigravity (Gemini 4 Neon)`.
2. **Mục đích & Tóm tắt Prompt:** Yêu cầu khắc phục 4 lỗi phát hiện khi kiểm thử Staging ngày `11-12/12/2026`: (a) hóa đơn PDF đơn tại quầy thiếu mã QR và thiếu Mã số thuế; (b) cảnh báo lỗ hổng bắc cầu `NU1903`; (c) lỗi khóa ngoại khi khởi tạo DB rỗng (`BUG-W10-01`); và (d) bổ sung API quản trị nền tảng xác nhận nâng cấp gói thuê bao mà không vi phạm quy tắc cô lập `D24` (`BUG-W10-04`).
3. **Đầu ra chính của AI:** Sinh hàm tạo đường dẫn tra cứu dự phòng `?code=RES-...`, chuỗi kế thừa Mã số thuế từ `PrintTemplateConfigs`, route `POST /api/platform/subscriptions/payments/{paymentId}/confirm` trên `PlatformTenantsController` và bộ test hồi quy `Week10BackendP0RegressionTests.cs`.
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:** Sinh viên kiểm tra lại bằng `dotnet list package --vulnerable --include-transitive` xác nhận `0` gói dính lỗ hổng trên cả 7 project, kiểm chứng trên Staging xác nhận `SuperAdmin` gọi nhầm route tenant `/api/subscriptions/...` vẫn bị chặn `HTTP 403` đúng quy tắc `D24`, còn gọi đúng route `/api/platform/...` nâng cấp thành công doanh nghiệp lên gói `Pro`; xuất hóa đơn `INV-20261216-RES-X3YB5P` có đủ `PropertyTaxCode = 0318928374`, `VAT 8%` (`59.259 ₫`), ảnh QR `360x360` mã hóa `?code=RES-X3YB5P` trong PDF (`41.350 bytes`) và gửi thành công qua `smtp.gmail.com:587` tới `ng***@gmail.com`.
5. **Commit / PR đối chiếu:** [`1c9364e`](https://github.com/GinNgo/hotel-saas-v2/commit/1c9364e7a691cc862ce5db140cb9357911259f5b) ([PR #53](https://github.com/GinNgo/hotel-saas-v2/pull/53)).

---

## Phiên #W10-04 - Khắc phục tương phản màu WCAG 2.1 AA, tràn nút SmartLock `/rooms` và đạt Playwright E2E `17/17` trên cả Local & Staging

1. **Sinh viên thực hiện & Công cụ AI:** Trần Trọng Tân (`24TX810025`) & Ngô Võ Tuấn An (`24TX810001`) - `Google Antigravity (Gemini 4 Neon)`.
2. **Mục đích & Tóm tắt Prompt:** Yêu cầu xử lý các lỗi từ biên bản quét `axe-core 4.14.1` của Nguyên và đợt chạy Playwright Đợt 1 của Tân: nâng độ tương phản huy hiệu trạng thái (`3,76:1 < 4,5:1`), sửa lỗi tràn hai nút vùng chạm `44x44px` trên thẻ phòng `/rooms` (`BUG-W10-05`), sửa chồng lấn topbar `375x812` (`BUG-W10-03`), thay giờ cố định `14:00` ở `Flow 06` bằng lịch động theo `Asia/Ho_Chi_Minh`, tham số hóa SMTP ở `W9-04` và đồng bộ `W8-03`/`W8-06` cho đợt tái kiểm định Staging.
3. **Đầu ra chính của AI:** Đề xuất bảng màu `bg-emerald-700` (`5,48:1`), `text-slate-600` (`7,1:1`), cấu trúc `min-w-0` trên thẻ phòng, gắn tiêu đề tuyến riêng cho 5 trang quản trị, helper `buildWalkInSchedule()` theo `Asia/Ho_Chi_Minh` và `resolveInvoiceEmailConfig()`.
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:** Sinh viên chạy xác nhận toàn bộ `17/17` kịch bản Playwright PASS trên Local Stack, sau đó chạy lại trọn bộ `17/17` kịch bản trong một lượt duy nhất trực tiếp trên Staging `sha-776a48088e28` đạt **`17 / 17` (`100%`) PASS trong `111,98 giây`** (`0 Failed`, `0 Skipped`), kích hoạt thành công GitHub Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) (`success`), hoàn tất kiểm chứng kỹ thuật `29/29` ca nghiệp vụ 3 vai trò và giữ nguyên trạng thái chờ người tham gia thật cho UAT / KPI / SUS.
5. **Commit / PR đối chiếu:** [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501), [`042304f`](https://github.com/GinNgo/hotel-saas-v2/commit/042304f4285e37f41bc349bf2682902ff3b28adb), [`b1b302a`](https://github.com/GinNgo/hotel-saas-v2/commit/b1b302afbb05c433f37f52fb246bd12c4b013ebc) ([PR #54](https://github.com/GinNgo/hotel-saas-v2/pull/54), [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70)).

---

## Phiên #W10-05 - Đăng nhập hợp nhất, đặt lại mật khẩu 2 kênh, thẻ giữ phòng tự điền và biểu trưng v3

1. **Sinh viên thực hiện & Công cụ AI:** Ngô Võ Tuấn An (`24TX810001`) - `Google Antigravity (Gemini 4 Neon)`.
2. **Mục đích & Tóm tắt Prompt:** Yêu cầu vá lỗi `HTTP 500` (`23505`) khi đăng nhập Google OAuth trùng định danh, hợp nhất ô đăng nhập Email/Username/SĐT, thêm tùy chọn ghi nhớ phiên và đặt lại mật khẩu qua SMS OTP, tự động điền hồ sơ khách đã đăng nhập trên `/booking/hold` kèm công tắc *"Đặt phòng hộ"* và cập nhật bộ biểu trưng + favicon LuxeStay v3.
3. **Đầu ra chính của AI:** Dựng logic `Upsert` cho `SocialIdentity`, giao diện đăng nhập theo token thiết kế, thẻ nhận diện khách đã đăng nhập và tệp SVG biểu trưng v3.
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:** Sinh viên phát hiện 3 lỗi trong mã AI gợi ý ban đầu và sửa dứt điểm kèm unit test: (1) đổi tên control sang `identifier` làm gãy bộ chọn `formControlName="email"` của Playwright E2E (khôi phục tương thích tại [`312d484`](https://github.com/GinNgo/hotel-saas-v2/commit/312d484a7556cb6bbea724c36f0cc89501f8ec37)); (2) dùng `router.navigate([returnUrl])` làm hỏng chuỗi query `?slug=...` và nạp nháp `sessionStorage` cũ đè hồ sơ hội viên (sửa sang `navigateByUrl` có bộ lọc chống Open-Redirect tại [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b)); (3) gộp `ico|png|svg` vào quy tắc cache `immutable` 1 năm của Nginx khiến trình duyệt giữ mãi icon cũ (tách khối `max-age=300, must-revalidate` tại [`a1e24cf`](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb)).
5. **Commit / PR đối chiếu:** [`3d4c8ed`](https://github.com/GinNgo/hotel-saas-v2/commit/3d4c8ed36a16d08c333a7f5d21c3f079a5611448), [`c9bc203`](https://github.com/GinNgo/hotel-saas-v2/commit/c9bc20346b1d538d863bc7b04b6fb8aee7e62579), [`312d484`](https://github.com/GinNgo/hotel-saas-v2/commit/312d484a7556cb6bbea724c36f0cc89501f8ec37), [`7663f97`](https://github.com/GinNgo/hotel-saas-v2/commit/7663f970cb53e74f699a04cc85075fa823ff5d09), [`419e822`](https://github.com/GinNgo/hotel-saas-v2/commit/419e8224db3c284cd755b96f5aa215fe4bc3ef6b), [`6ef4fa0`](https://github.com/GinNgo/hotel-saas-v2/commit/6ef4fa0d2e51cc8ccf9bf115d3c86561a77e95a9), [`a1e24cf`](https://github.com/GinNgo/hotel-saas-v2/commit/a1e24cfc9afb257bc30d1060848936ac208c62eb) ([PR #55](https://github.com/GinNgo/hotel-saas-v2/pull/55) -> [PR #63](https://github.com/GinNgo/hotel-saas-v2/pull/63)).

---

## Phiên #W10-06 - Lựa chọn Cọc 30% / Thanh toán 100%, tái cấu trúc bảo mật SmartLock, vá `vite@8.3.8`, `mirror.gcr.io` và kiểm toán Cobertura `M18`

1. **Sinh viên thực hiện & Công cụ AI:** Ngô Võ Tuấn An (`24TX810001`) - `Google Antigravity (Gemini 4 Neon & Gemini 4 Carbon)`.
2. **Mục đích & Tóm tắt Prompt:**
   - Bổ sung bộ chọn giữa `[ Đặt cọc giữ chỗ 30% ]` và `[ Thanh toán toàn bộ 100% ]` trên trang thanh toán B2C kèm quy đổi giao dịch demo `2.000 ₫` minh bạch trên Staging.
   - Tái cấu trúc khẩn cấp luồng `SmartLock` sau khi sinh viên phát hiện trang `/booking/status/:token` của đơn `RES-FZETVH` hiển thị mã PIN mở cửa 6 chữ số ngay sau khi chuyển khoản đặt cọc trực tuyến.
   - Nâng cấp `vite` vá advisory `GHSA-p4f5-76q4-ffq7`, chuyển ảnh cơ sở Docker sang `mirror.gcr.io`, đồng bộ 26 tệp `SRS/SDD` và tổng hợp độ bao phủ `M18` từ artifact Cobertura XML của CI.
3. **Đầu ra chính của AI:** Triển khai lựa chọn `Deposit` / `Full` trong `GenerateVietQrQuery` và `ProcessSepayWebhookCommandHandler`; xây dựng `SmartLockLifecycleService` gỡ hoàn toàn trường PIN khỏi B2C và khóa việc cấp mã PIN vào bước `CheckIn` tại quầy PMS; cập nhật `frontend/package-lock.json` (`vite@8.3.8`), cấu hình `mirror.gcr.io` và trích xuất bảng độ bao phủ `M18` ([COVERAGE-M18-BACKEND-WEEK10.md](COVERAGE-M18-BACKEND-WEEK10.md)).
4. **Kiểm chứng, phát hiện lỗi và chỉnh sửa của sinh viên:**
   - **Chặn lỗi nghiệp vụ và cảnh báo quét bí mật:** Sinh viên trực tiếp bác bỏ thiết kế cũ phát mã mở khóa ra liên kết công khai trước khi đối chiếu giấy tờ tại quầy; đồng thời khi `gitleaks` trên CI [PR #68](https://github.com/GinNgo/hotel-saas-v2/pull/68) cảnh báo hằng chuỗi kiểm thử `IdempotencyKey` giống mẫu khóa API, sinh viên giữ nguyên cấu hình nghiêm ngặt của `.gitleaks.toml` và đổi dữ liệu test sang `Guid.NewGuid().ToString()`.
   - **Xác nhận sau triển khai:** Toàn bộ `1.135/1.135` bài test Backend xUnit và `1.195/1.195` bài test Frontend Vitest đạt `100%` PASS, `0` lỗ hổng NuGet và `0` lỗ hổng npm ([CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523)); kiểm tra trực tiếp `GET https://luxustay.duckdns.org/api/public/bookings/RES-FZETVH` trả `"smartLockPin": null`, và báo cáo `M18` ghi nhận trung thực cả Line Coverage (`81,18%`, đạt `4/4 >= 70%`) lẫn Branch Coverage (`60,19%`).
5. **Commit / PR đối chiếu:** [`9f34488`](https://github.com/GinNgo/hotel-saas-v2/commit/9f34488a41ede64167862754030e2e1c63a382d0), [`af4bb07`](https://github.com/GinNgo/hotel-saas-v2/commit/af4bb07d9cc096593c96527501756db7887f9b49), [`4b53549`](https://github.com/GinNgo/hotel-saas-v2/commit/4b5354946229083ae691424a8726379c7c76a24d), [`365033e`](https://github.com/GinNgo/hotel-saas-v2/commit/365033e708c0ef43e3f7b3b36e4a8ce97dc7ecf1), [`5947e42`](https://github.com/GinNgo/hotel-saas-v2/commit/5947e423e9a5add041e503d5a23d64e915248f19), [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b), [`bd506b5`](https://github.com/GinNgo/hotel-saas-v2/commit/bd506b5e979e3a0fb41bc53fcae33b8f19c46167) ([PR #64](https://github.com/GinNgo/hotel-saas-v2/pull/64) đến [PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70)).
