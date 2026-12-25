**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO PHÂN TÍCH TĨNH MÃ NGUỒN, QUÉT SECRET VÀ QUY ƯỚC LẬP TRÌNH

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 25/12/2026\
**Hạn nộp:** 22:34 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

**Bản đối chiếu ngày 25/12/2026**

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium. Xem [nhật ký triển khai](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36-CI-CD.md) và [kết quả trình duyệt](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35B-Playwright.md).

### Kiểm tra mã K7

[CI #625](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724) trên `d81fb015` ghi nhận [1.455/1.455 ca Frontend trong 111 tệp](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724/job/159656413310) và [1.461 ca Backend đạt, một ca bỏ qua, không có lỗi](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724/job/159656413625).

[CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750) kiểm tra đúng phiên bản `f5653e52` trên `main`. [Frontend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662525113) đạt 1.455/1.455 ca trong 111 tệp. [Backend](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159662524856) đạt 1.212 ca Application, 4 ca Domain và 245 ca Web API. Tổng cộng 1.461 ca đạt, 1 ca Web API bỏ qua và 0 ca lỗi. [Security Scan](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159666991691) đã đạt trong phạm vi cấu hình của lượt này. Các kết quả phân tích tĩnh và quét thư viện ở những phần sau giữ nguyên phạm vi từng lần chạy.

## 1. Phạm vi và công cụ kiểm tra

[CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) triển khai [644f454e](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18) lên Staging lúc 22:55:18 ngày 24/12/2026 (giờ Việt Nam). [CI #623](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013350) trên nhánh develop đạt cả bốn bước chính ở phiên bản 04ad3b7d. [CD #255](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51646013427/job/159642266779) bỏ qua bước triển khai VPS. Nhóm giữ riêng kết quả của bản 644f454e trước khi triển khai K7.

Ngày 23/12/2026, nhóm phân tích mã nguồn tại commit [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8), gồm 1.602 mục do Git quản lý. Phạm vi không bao gồm tệp chưa commit, cấu hình bí mật trên máy chủ và dữ liệu giao dịch. Kết quả CI được đối chiếu ngày 24/12/2026.

| Công cụ | Phiên bản | Mục đích |
| :- | :- | :- |
| .NET SDK | 10.0.301 | Biên dịch và phân tích mã nguồn C#. |
| .NET Analyzers | Theo .NET SDK | Kiểm tra các quy tắc và cảnh báo mã nguồn. |
| dotnet format | Theo .NET SDK | Kiểm tra quy tắc lập trình C#. |
| TypeScript | 6.0.3 | Kiểm tra kiểu dữ liệu Frontend. |
| Angular Compiler CLI | 22.2.3 | Kiểm tra mã nguồn và mẫu giao diện Angular. |
| Gitleaks | 8.30.1 (cục bộ), 8.24.3 (CI) | Quét secret trong mã nguồn và lịch sử Git. |
| NuGet Dependency Audit | Theo .NET SDK | Kiểm tra lỗ hổng thư viện .NET. |
| npm audit | Theo môi trường Node.js | Kiểm tra lỗ hổng thư viện Frontend. |
| GitHub Actions | CI Pipeline | Tự động hóa các bước kiểm tra. |

## 2. Kết quả phân tích tĩnh mã nguồn

### 2.1. Backend

| Nội dung kiểm tra | Kết quả |
| :- | :- |
| Số dự án .NET | 7 |
| Số dự án biên dịch thành công | 7/7 |
| Chế độ biên dịch | Release |
| Lỗi biên dịch | 0 |
| Cảnh báo biên dịch | 0 |
| Kiểm tra Nullable Reference Types | 7/7 dự án được bật |
| Kiểm tra C# bằng dotnet format analyzers (mức cảnh báo trở lên) | Exit code 0 |

### 2.2. Frontend

| Nội dung kiểm tra | Kết quả |
| :- | :- |
| TypeScript – cấu hình ứng dụng | PASS |
| TypeScript – cấu hình kiểm thử | PASS |
| Angular Template Compiler | PASS |
| Số tệp mã nguồn ứng dụng được phân tích | 211 |
| Số tệp kiểm thử được phân tích | 100 |
| Thành phần khai báo OnPush | 93/93 |
| Thành phần nhập trực tiếp HttpClient theo tên | 0 |
| Số nút khai báo kiểu any trong mã ứng dụng | 0 |
| Số nút khai báo kiểu any trong mã kiểm thử | 289 |

Các số liệu `any`, `OnPush` và `HttpClient` được lấy từ cây cú pháp của phiên bản b0cad3e. Cần bổ sung kiểu dữ liệu cho các đối tượng mô phỏng trong mã kiểm thử. Cấu hình TypeScript bật `skipLibCheck`.

### 2.3. Kết quả GitHub Actions

Ngày 24/12/2026, quy trình CI #597 tại phiên bản [1f0ba35](https://github.com/GinNgo/hotel-saas-v2/commit/1f0ba35c8eb470862d4a71b30c14a6b78b4657de) ghi nhận:

| Nội dung | Kết quả |
| :- | :- |
| Backend Build | PASS |
| Lỗi biên dịch Backend | 0 |
| Cảnh báo biên dịch Backend | 0 |
| Backend Tests | 1.236/1.236 PASS |
| Frontend Build | PASS |
| Frontend Lint (bước CI) | PASS |
| Frontend Tests | 1.375/1.375 PASS |
| Security Scan | PASS |
| CI Status | PASS |

Bước Lint thực hiện `npm run lint --if-present` và trả về PASS. Frontend chưa khai báo script `lint` trong `package.json` nên ESLint chưa được chạy.

**Minh chứng:**

- [Backend CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159144161083).

- [Frontend CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159144160607).

- [Kết quả tổng hợp CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292).

- [Cấu hình CI Pipeline](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/.github/workflows/ci.yml).

- [Cấu hình Frontend package.json](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/package.json).

### 2.4. Đối chiếu mã nguồn Staging ngày 25/12/2026

Bản sửa 644f454e thay đổi bốn tệp ở cổng đặt phòng công khai. Nhóm đối chiếu [giao diện](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/booking.page.ts), [quy tắc hiển thị ảnh](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking-display.util.ts) và [ca kiểm thử](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts#L1086-L1160). Khi ảnh không tải được, giao diện cần giữ đúng tên và liên kết của cơ sở nổi bật trong lúc chuyển sang ảnh dự phòng.

Ngày 25/12, nhóm biên dịch Frontend cục bộ tại 644f454e bằng lệnh `npm --prefix frontend run build`. Angular tạo gói thành công sau 165,936 giây. [Cấu hình npm](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/package.json) vẫn thiếu script lint. Lần biên dịch này chưa đo lại số khai báo `any`, tỷ lệ OnPush hay phạm vi sử dụng HttpClient.

## 3. Báo cáo quét secret

### 3.1. Kết quả quét ngày 23/12/2026

Quét bằng Gitleaks 8.30.1 tại phiên bản b0cad3e, sử dụng cấu hình của dự án và che các giá trị phát hiện.

| Phạm vi kiểm tra | Khối lượng quét | Số cảnh báo | Exit code |
| :- | :- | -: | -: |
| Cây mã nguồn được xuất từ Git | 21,17 MB | 3 | 1 |
| Lịch sử Git đến b0cad3e | 356 commit, 26,54 MB | 3 | 1 |

Git ghi nhận 459 commit có thể truy cập từ mốc này; Gitleaks xử lý 356 commit. Hai số liệu có phạm vi đếm khác nhau. Phép quét không bảo đảm đọc được mọi tệp nhị phân hoặc tệp nén.

**Minh chứng:** [Cấu hình Gitleaks tại phiên bản b0cad3e](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/.gitleaks.toml).

### 3.2. Danh sách cảnh báo

| Mã | Vị trí phát hiện | Nội dung | Trạng thái |
| :-: | :- | :- | :- |
| S01 | [policies.page.spec.ts – dòng 78](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/policies/policies.page.spec.ts#L78) | Trường SePay API Key nằm trong đối tượng mô phỏng của mã kiểm thử chính sách. | Cần xác minh nguồn gốc giá trị. |
| S02 | [saved-properties.service.spec.ts – dòng 7](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.spec.ts#L7) | Tên khóa lưu danh sách cơ sở trong sessionStorage của mã kiểm thử. | Đã xác định không phải thông tin xác thực và bổ sung ngoại lệ có giới hạn. |
| S03 | [saved-properties.service.ts – dòng 6](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.ts#L6) | Tên khóa lưu danh sách cơ sở trong sessionStorage của trình duyệt. | Đã xác định không phải thông tin xác thực và bổ sung ngoại lệ có giới hạn. |

Commit [2ce34df](https://github.com/GinNgo/hotel-saas-v2/commit/2ce34dfc9044ada30405468bc6e55a3569c1c45c) bổ sung ngoại lệ Gitleaks cho S02 và S03, giới hạn theo đúng hai tệp và tên khóa lưu trữ. S01 vẫn cần xác minh nguồn gốc giá trị.

**Minh chứng:** [Cấu hình Gitleaks tại phiên bản đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/blob/2ce34dfc9044ada30405468bc6e55a3569c1c45c/.gitleaks.toml).

### 3.3. Đối chiếu phạm vi quét

| Cách thực hiện | Số cảnh báo |
| :- | -: |
| Quét từ thư mục gốc bằng đường dẫn tương đối | 3 |
| Quét bằng đường dẫn tuyệt đối | 29 |

Chênh lệch 26 vị trí gồm 23 vị trí kiểm thử Backend, 2 vị trí cấu hình Firebase Web và 1 tên khóa lưu trữ Frontend. Một số quy tắc ngoại lệ không khớp với đường dẫn tuyệt đối; các vị trí này vẫn cần được đối chiếu.

### 3.4. Kết quả quét Gitleaks trên CI

| Lần chạy | Nhánh | Phiên bản | Số commit được quét | Kết quả bước Gitleaks |
| :- | :- | :- | -: | :- |
| [CI #595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040) | main | 6356be1 | 0 | PASS |
| [CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273) | develop | 395ca4d | 1 | PASS |
| [CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292) | develop | 1f0ba35 | 1 | PASS |
| [CI #625](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51650908724/job/159660734438) | develop | d81fb015 | 40 | PASS |
| [CI #627](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738750/job/159666991691) | main | f5653e52 | 0 | PASS |

CI #595 và #627 không xử lý commit nào, #596 và #597 chỉ quét một commit mỗi lượt. CI #625 sử dụng Gitleaks 8.24.3 và không phát hiện secret trong 40 commit được quét. Các kết quả này không thay thế việc quét lại toàn bộ lịch sử Git tại phiên bản mới.

**Minh chứng:**

- [Security Scan – CI #595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040/job/158980260054).

- [Security Scan – CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273/job/159123934240).

- [Security Scan – CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159147573763).

## 4. Kiểm tra lỗ hổng thư viện phụ thuộc

Kết quả kiểm tra các thư viện trực tiếp và gián tiếp tại CI #597 ngày 24/12/2026:

| Nội dung | Kết quả |
| :- | -: |
| Lỗ hổng NuGet (.NET) | 0 |
| npm – Low | 0 |
| npm – Moderate | 0 |
| npm – High | 0 |
| npm – Critical | 0 |
| **Tổng lỗ hổng npm** | **0** |

Pipeline chặn lỗ hổng .NET, kết quả kiểm tra .NET không hợp lệ và lỗ hổng npm mức Critical; cảnh báo npm mức High được ghi nhận riêng. CI #625 và #627 cũng hoàn tất kiểm tra phụ thuộc, không ghi nhận lỗ hổng .NET hoặc npm trong phạm vi kiểm tra.

**Minh chứng:** [Security Scan – CI #597 ngày 24/12/2026](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159147573763).

## 5. Quy ước lập trình (Coding Convention)

### 5.1. Backend

| Nội dung | Quy ước |
| :- | :- |
| Đặt tên Class, Method, Property, Enum | PascalCase |
| Đặt tên biến và tham số | camelCase |
| Đặt tên trường private | \_camelCase |
| Đặt tên hằng số | UPPER_SNAKE_CASE |
| Tổ chức mã nguồn | Clean Architecture |
| Xử lý nghiệp vụ | Application Layer, CQRS và MediatR |
| Trao đổi dữ liệu qua API | Sử dụng DTO |
| Xử lý bất đồng bộ | Sử dụng async/await cho các tác vụ I/O |
| Kiểm tra giá trị null | Bật Nullable Reference Types |
| Controller | Tiếp nhận và chuyển yêu cầu; xử lý nghiệp vụ tại Application Layer. |

### 5.2. Frontend

| Nội dung | Quy ước |
| :- | :- |
| Tên Component, Service, Interface và Type | PascalCase |
| Tên biến, hàm và thuộc tính | camelCase |
| Tên tệp | kebab-case |
| Tổ chức thư mục | Theo từng nhóm chức năng |
| Kiến trúc Component | Standalone Components |
| Quản lý trạng thái | Angular Signals |
| Kiểm tra thay đổi | ChangeDetectionStrategy.OnPush |
| Quản lý API | Thực hiện thông qua Service |
| Kiểu dữ liệu | TypeScript strict mode |
| Thành phần giao diện dùng chung | Sử dụng thư mục shared |

### 5.3. Thiết kế API

- RESTful API, đường dẫn kebab-case, JSON camelCase và mã trạng thái HTTP phù hợp.

- Kiểm tra dữ liệu đầu vào, phân quyền theo vai trò, doanh nghiệp và chi nhánh; không trả thông tin xác thực trong phản hồi API.

### 5.4. Quản lý mã nguồn

| Nội dung | Quy ước |
| :- | :- |
| Phát triển chức năng | feature/ |
| Sửa lỗi | bugfix/ |
| Sửa lỗi khẩn cấp | hotfix/ |
| Cập nhật tài liệu | docs/ |
| Quy ước commit | Conventional Commits |
| Nhánh tích hợp | develop |
| Nhánh chính | main |
| Tích hợp mã nguồn | Pull Request và Code Review |
| Kiểm tra trước khi tích hợp | CI Pipeline |

Cấu trúc commit theo quy ước:

```text
<type>(<scope>): <subject>
```

Các loại commit thường dùng gồm `feat`, `fix`, `docs`, `refactor`, `test`, `chore` và `ci`.

### 5.5. Bảo mật mã nguồn

- Không lưu thông tin xác thực thật trong Git. Sử dụng biến môi trường hoặc cấu hình cục bộ không được Git quản lý.

- Kiểm tra thay đổi trước commit/push; chỉ bổ sung ngoại lệ Gitleaks cho tệp và mẫu đã xác minh.

- Không ghi secret vào tài liệu, nhật ký kiểm thử. Kiểm tra phạm vi dữ liệu và quét lại sau khi xử lý cảnh báo.

### 5.6. Tài liệu quy ước lập trình

| Tài liệu | Nội dung |
| :- | :- |
| [coding-convention.md](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/guidelines/coding-convention.md) | Quy ước C#, TypeScript, Git và thiết kế API. |
| [AGENTS.md](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/AGENTS.md) | Quy định kỹ thuật, kiến trúc, bảo mật và kiểm tra mã nguồn. |
| [.gitleaks.toml](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/.gitleaks.toml) | Cấu hình và quy tắc ngoại lệ khi quét secret. |
| [ci.yml](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/.github/workflows/ci.yml) | Cấu hình kiểm tra tự động trong CI Pipeline. |

## 6. Lệnh kiểm tra

Thực hiện từ thư mục gốc của bản sao đúng phiên bản, sau khi khôi phục các gói phụ thuộc.

### 6.1. Backend

```bash
dotnet build backend/HotelSaas.slnx -c Release --no-restore --no-incremental -p:EnableNETAnalyzers=true -p:RunAnalyzersDuringBuild=true -p:UseSharedCompilation=false -maxcpucount:2

dotnet format analyzers backend/HotelSaas.slnx --no-restore --verify-no-changes --severity warn
```

### 6.2. Frontend

```bash
node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.app.json --noEmit

node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.spec.json --noEmit

node frontend/node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p frontend/tsconfig.app.json --noEmit
```

### 6.3. Quét secret

Để thực hiện lại phép quét ngày 23/12/2026, sử dụng Gitleaks 8.30.1 và tệp cấu hình tương ứng với phiên bản b0cad3e.

Quét thư mục mã nguồn được xuất sạch từ Git:

```bash
gitleaks dir . --config .gitleaks.toml --redact=100
```

Quét lịch sử trên bản sao Git đầy đủ:

```bash
gitleaks git . --config .gitleaks.toml --redact=100 --log-opts=b0cad3e9c1863c2f74122034436988ec396909f8
```

### 6.4. Kiểm tra thư viện phụ thuộc

**Backend:**

```bash
dotnet restore backend/HotelSaas.slnx -warnaserror:NU1900,NU1905

dotnet list backend/HotelSaas.slnx package --vulnerable --include-transitive --no-restore
```

**Frontend:**

```bash
npm --prefix frontend ci --ignore-scripts

npm --prefix frontend audit --audit-level=high

npm --prefix frontend audit --audit-level=critical
```

Phép phân tích tĩnh ngày 23/12 dùng bộ nhớ đệm NuGet và tắt NuGetAudit khi khôi phục gói. Kết quả kiểm tra lỗ hổng thư viện lấy từ Security Scan trên CI ngày 24/12.

## 7. Kết luận

Bản 644f454e biên dịch Frontend thành công. Lúc 02:04 ngày 25/12, [tệp JavaScript chính trên Staging](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/36-CI-CD.md) có cùng mã SHA-256 với bản dựng cục bộ. [Mục 35](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/35-Kiem-thu.md) ghi nhận 1.423/1.423 ca Vitest đạt ở lần chạy lại.

CI #597 tại 1f0ba35 không ghi nhận lỗ hổng thư viện .NET hoặc npm. Các lượt CI #625 và #627 cũng hoàn tất kiểm tra thư viện .NET và npm với kết quả không ghi nhận lỗ hổng trong phạm vi kiểm tra. Chỉ số Critical npm đạt ngưỡng cam kết M15.

Chưa có kết quả quét lại toàn bộ lịch sử đến phiên bản f5653e52 trong hồ sơ này. S01 vẫn cần xác minh nguồn gốc. S02 và S03 đã bổ sung ngoại lệ có giới hạn, cần đối chứng bằng phép quét lại cây mã nguồn và toàn bộ lịch sử Git. Chưa kết luận đạt toàn bộ M15.

---

[Danh mục báo cáo ngày 25/12/2026](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/reports/2026-12-25/README.md)
