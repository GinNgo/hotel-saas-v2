**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO PHÂN TÍCH TĨNH MÃ NGUỒN, QUÉT SECRET VÀ QUY ƯỚC LẬP TRÌNH

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 24/12/2026\
**Hạn nộp:** 22:34 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Tổng quan

Trong quá trình phát triển hệ thống LuxeStay Cloud, nhóm thực hiện phân tích tĩnh mã nguồn, kiểm tra quy ước lập trình, quét thông tin xác thực và kiểm tra các thư viện phụ thuộc nhằm hạn chế lỗi, bảo đảm tính nhất quán của mã nguồn và nâng cao khả năng bảo trì hệ thống.

Các nội dung kiểm tra được thực hiện trên môi trường phát triển và tích hợp vào quy trình CI/CD thông qua GitHub Actions.

Báo cáo tổng hợp kết quả phân tích mã nguồn ngày 23/12/2026 và kết quả kiểm tra qua GitHub Actions ngày 24/12/2026.

### 1.1. Tổng hợp kết quả

| Nội dung | Kết quả |
| :- | :- |
| Phân tích tĩnh Backend | 7/7 dự án biên dịch thành công |
| Lỗi và cảnh báo biên dịch Backend | 0 lỗi, 0 cảnh báo |
| Kiểm tra quy tắc C# | PASS |
| Kiểm tra kiểu dữ liệu TypeScript | PASS |
| Kiểm tra mẫu giao diện Angular | PASS |
| Thành phần khai báo OnPush | 93/93 |
| Quét Gitleaks toàn bộ lịch sử đến ngày 23/12 | 3 cảnh báo cần rà soát |
| Quét Gitleaks theo phạm vi CI #597 ngày 24/12 | Không phát hiện secret trong phạm vi quét |
| Lỗ hổng thư viện .NET tại CI #597 | 0 |
| Lỗ hổng npm tại CI #597 | 0 |
| Tài liệu Coding Convention | Đã xây dựng |

## 2. Phạm vi và công cụ phân tích

### 2.1. Phạm vi phân tích

Nhóm thực hiện phân tích trên phiên bản [b0cad3e](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) ngày 23/12/2026.

Phạm vi kiểm tra gồm 1.602 mục do Git quản lý, bao gồm mã nguồn Backend, Frontend, mã nguồn kiểm thử, tài liệu và các tệp cấu hình của dự án.

Phép kiểm tra không bao gồm các tệp chưa được đưa vào Git, cấu hình riêng trên máy chủ và dữ liệu giao dịch thực tế.

### 2.2. Công cụ sử dụng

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

## 3. Kết quả phân tích tĩnh mã nguồn

### 3.1. Phân tích mã nguồn Backend

Backend được phát triển bằng .NET 10 theo kiến trúc Clean Architecture, kết hợp với các mô hình CQRS và Domain-Driven Design.

Nhóm sử dụng trình biên dịch .NET và các bộ phân tích mã nguồn để kiểm tra lỗi, cảnh báo và quy tắc lập trình.

Kết quả tại phiên bản b0cad3e ngày 23/12/2026:

| Nội dung kiểm tra | Kết quả |
| :- | :- |
| Số dự án .NET | 7 |
| Số dự án biên dịch thành công | 7/7 |
| Chế độ biên dịch | Release |
| Lỗi biên dịch | 0 |
| Cảnh báo biên dịch | 0 |
| Kiểm tra Nullable Reference Types | 7/7 dự án được bật |
| Kiểm tra quy tắc C# bằng dotnet format analyzers | Exit code 0 |

Kết quả kiểm tra bằng `dotnet format analyzers` không ghi nhận yêu cầu chỉnh sửa theo các quy tắc phân tích được bật ở mức cảnh báo trở lên.

### 3.2. Phân tích mã nguồn Frontend

Frontend được phát triển bằng Angular 22 và TypeScript, tổ chức theo từng nhóm chức năng nghiệp vụ.

Nhóm thực hiện kiểm tra kiểu dữ liệu, mẫu giao diện, cấu trúc thành phần và việc tuân thủ các quy ước phát triển Frontend.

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

Các số liệu về `any`, `OnPush` và `HttpClient` được ghi nhận từ việc phân tích cây cú pháp tại phiên bản b0cad3e.

Nhóm cần tiếp tục chuẩn hóa kiểu dữ liệu trong mã kiểm thử, đặc biệt đối với các đối tượng mô phỏng phản hồi API, nhằm hạn chế trường hợp sai lệch kiểu dữ liệu không được phát hiện.

Việc kiểm tra kiểu TypeScript sử dụng cấu hình có tùy chọn `skipLibCheck`, do đó không bao gồm kiểm tra đầy đủ các tệp khai báo kiểu của thư viện bên ngoài.

### 3.3. Kết quả kiểm tra trên GitHub Actions

Ngày 24/12/2026, quy trình CI #597 tại phiên bản [1f0ba35](https://github.com/GinNgo/hotel-saas-v2/commit/1f0ba35c8eb470862d4a71b30c14a6b78b4657de) ghi nhận:

| Nội dung | Kết quả |
| :- | :- |
| Backend Build | PASS |
| Lỗi biên dịch Backend | 0 |
| Cảnh báo biên dịch Backend | 0 |
| Backend Tests | 1.236/1.236 PASS |
| Frontend Build | PASS |
| Frontend Tests | 1.375/1.375 PASS |
| Security Scan | PASS |
| CI Status | PASS |

Bước Lint của pipeline sử dụng lệnh `npm run lint --if-present`. Tại phiên bản kiểm tra, Frontend chưa khai báo script `lint` trong `package.json`, vì vậy việc bước này hoàn thành không đồng nghĩa với ESLint đã được thực thi.

Kết quả phân tích tĩnh Frontend được đối chiếu từ trình biên dịch TypeScript, Angular Compiler và phép phân tích cây cú pháp đã ghi nhận.

**Minh chứng:**

- [Backend CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159144161083).

- [Frontend CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159144160607).

- [Kết quả tổng hợp CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292).

- [Cấu hình CI Pipeline](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.github/workflows/ci.yml).

- [Cấu hình Frontend package.json](https://github.com/GinNgo/hotel-saas-v2/blob/develop/frontend/package.json).

## 4. Báo cáo quét secret

### 4.1. Mục đích kiểm tra

Nhóm sử dụng Gitleaks để phát hiện các thông tin xác thực có nguy cơ bị đưa vào kho mã nguồn, bao gồm:

- API Key và Access Token.

- Mật khẩu và chuỗi kết nối cơ sở dữ liệu.

- JWT Secret Key.

- Thông tin xác thực của các dịch vụ tích hợp.

- Các thông tin cấu hình nhạy cảm khác.

Các giá trị được phát hiện trong quá trình quét được che để tránh phát tán thông tin xác thực trong báo cáo và nhật ký kiểm tra.

### 4.2. Kết quả quét ngày 23/12/2026

Nhóm sử dụng Gitleaks 8.30.1 với tệp cấu hình của dự án tại phiên bản b0cad3e.

| Phạm vi kiểm tra | Khối lượng quét | Số cảnh báo | Exit code |
| :- | :- | -: | -: |
| Cây mã nguồn được xuất từ Git | 21,17 MB | 3 | 1 |
| Lịch sử Git đến b0cad3e | 356 commit, 26,54 MB | 3 | 1 |

Tại phiên bản này, Git có 459 commit có thể truy cập từ mốc kiểm tra, trong khi Gitleaks ghi nhận 356 commit được xử lý. Hai số liệu được ghi nhận theo phạm vi và phương pháp đếm khác nhau.

Phép quét không bảo đảm kiểm tra đầy đủ nội dung của tất cả các tệp nhị phân hoặc tệp nén.

**Minh chứng:** [Cấu hình Gitleaks tại phiên bản b0cad3e](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/.gitleaks.toml).

### 4.3. Danh sách cảnh báo và trạng thái rà soát

| Mã | Vị trí phát hiện | Nội dung | Trạng thái |
| :-: | :- | :- | :- |
| S01 | [policies.page.spec.ts – dòng 78](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/policies/policies.page.spec.ts#L78) | Trường SePay API Key nằm trong đối tượng mô phỏng của mã kiểm thử chính sách. | Cần xác minh nguồn gốc giá trị. |
| S02 | [saved-properties.service.spec.ts – dòng 7](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.spec.ts#L7) | Tên khóa lưu danh sách cơ sở trong sessionStorage của mã kiểm thử. | Đã xác định không phải thông tin xác thực và bổ sung ngoại lệ có giới hạn. |
| S03 | [saved-properties.service.ts – dòng 6](https://github.com/GinNgo/hotel-saas-v2/blob/b0cad3e9c1863c2f74122034436988ec396909f8/frontend/src/app/features/public-booking/saved-properties.service.ts#L6) | Tên khóa lưu danh sách cơ sở trong sessionStorage của trình duyệt. | Đã xác định không phải thông tin xác thực và bổ sung ngoại lệ có giới hạn. |

Đối với S01, giá trị nằm trong đối tượng mô phỏng dùng cho kiểm thử. Tuy nhiên, cần xác minh nguồn gốc trước khi kết luận đây là dữ liệu giả lập hoặc đưa vào danh sách ngoại lệ.

Đối với S02 và S03, nhóm đã xác định đây là tên khóa lưu dữ liệu công khai trên trình duyệt, không phải API Key hoặc thông tin xác thực.

Tệp `.gitleaks.toml` được cập nhật tại commit [2ce34df](https://github.com/GinNgo/hotel-saas-v2/commit/2ce34dfc9044ada30405468bc6e55a3569c1c45c), giới hạn ngoại lệ theo đúng hai tệp liên quan và mẫu tên khóa lưu trữ tương ứng.

**Minh chứng:** [Cấu hình Gitleaks tại phiên bản đã cập nhật](https://github.com/GinNgo/hotel-saas-v2/blob/2ce34dfc9044ada30405468bc6e55a3569c1c45c/.gitleaks.toml).

### 4.4. Đối chiếu phạm vi quét

Trong quá trình thực hiện quét mã nguồn ngày 23/12/2026, nhóm ghi nhận sự khác biệt về kết quả khi sử dụng đường dẫn tương đối và đường dẫn tuyệt đối.

| Cách thực hiện | Số cảnh báo |
| :- | -: |
| Quét từ thư mục gốc bằng đường dẫn tương đối | 3 |
| Quét bằng đường dẫn tuyệt đối | 29 |

Chênh lệch 26 vị trí gồm:

- 23 vị trí trong mã kiểm thử Backend.

- 2 vị trí cấu hình Firebase Web.

- 1 vị trí tên khóa lưu trữ Frontend.

Nguyên nhân được ghi nhận là một số quy tắc ngoại lệ trong cấu hình Gitleaks không khớp khi sử dụng đường dẫn tuyệt đối.

Nhóm cần kiểm tra tính phù hợp của các quy tắc ngoại lệ trước khi xác nhận kết quả quét, không tự động xem toàn bộ các cảnh báo phát sinh là cảnh báo nhầm.

### 4.5. Kết quả quét Gitleaks trên CI

| Lần chạy | Nhánh | Phiên bản | Số commit được quét | Kết quả bước Gitleaks |
| :- | :- | :- | -: | :- |
| [CI #595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040) | main | 6356be1 | 0 | PASS |
| [CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273) | develop | 395ca4d | 1 | PASS |
| [CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292) | develop | 1f0ba35 | 1 | PASS |

Tại CI #597 ngày 24/12/2026, Gitleaks 8.24.3 ghi nhận không phát hiện secret trong phạm vi một commit được quét.

Các kết quả trên phản ánh phạm vi kiểm tra do GitHub Actions xác định. CI #595 không có commit được xử lý trong phạm vi quét của lần chạy này, còn CI #596 và #597 chỉ xử lý một commit.

Do đó, chưa thể sử dụng các kết quả CI trên để xác nhận toàn bộ lịch sử Git không chứa secret hoặc xác nhận cả ba cảnh báo trước đó đã được xử lý hoàn tất.

**Minh chứng:**

- [Security Scan – CI #595](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51446038040/job/158980260054).

- [Security Scan – CI #596](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51489358273/job/159123934240).

- [Security Scan – CI #597](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159147573763).

## 5. Kiểm tra lỗ hổng thư viện phụ thuộc

Ngoài việc quét secret, nhóm tích hợp các bước kiểm tra lỗ hổng thư viện Backend và Frontend vào quy trình CI.

### 5.1. Kiểm tra thư viện Backend

Các gói NuGet được kiểm tra bằng công cụ của .NET, bao gồm các thư viện được sử dụng trực tiếp và các thư viện phụ thuộc gián tiếp.

Tại CI #597 ngày 24/12/2026, bước kiểm tra thư viện .NET hoàn thành thành công và không ghi nhận lỗ hổng theo kết quả trả về của công cụ.

Pipeline được cấu hình để báo lỗi khi phát hiện lỗ hổng hoặc kết quả kiểm tra không hợp lệ.

### 5.2. Kiểm tra thư viện Frontend

Nhóm sử dụng npm audit để kiểm tra các thư viện Frontend dựa trên tệp khóa phụ thuộc của dự án.

Kết quả tại CI #597 ngày 24/12/2026:

| Mức độ lỗ hổng | Số lượng được ghi nhận |
| :- | -: |
| Low | 0 |
| Moderate | 0 |
| High | 0 |
| Critical | 0 |
| **Tổng cộng** | **0** |

Quy trình CI được cấu hình để ghi nhận cảnh báo ở mức High và chặn pipeline khi phát hiện lỗ hổng mức Critical.

Kết quả này phản ánh các lỗ hổng được công cụ kiểm tra ghi nhận tại thời điểm thực hiện, không phải xác nhận hệ thống không còn tồn tại bất kỳ lỗ hổng bảo mật nào.

**Minh chứng:** [Security Scan – CI #597 ngày 24/12/2026](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51496365292/job/159147573763).

## 6. Quy ước lập trình (Coding Convention)

Nhóm xây dựng tài liệu Coding Convention nhằm thống nhất cách tổ chức mã nguồn, quy tắc đặt tên, xử lý nghiệp vụ và quản lý thay đổi trong quá trình phát triển hệ thống.

### 6.1. Quy ước Backend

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

Controller có nhiệm vụ tiếp nhận yêu cầu và chuyển đến thành phần xử lý tương ứng, hạn chế đặt logic nghiệp vụ trực tiếp trong Controller.

Các tầng của hệ thống được tổ chức theo nguyên tắc phụ thuộc hướng vào trong nhằm hạn chế sự phụ thuộc giữa nghiệp vụ và hạ tầng.

### 6.2. Quy ước Frontend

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

Nhóm ưu tiên tái sử dụng các thành phần giao diện đã có, tách xử lý HTTP khỏi Component và khai báo kiểu dữ liệu cụ thể cho dữ liệu trao đổi giữa các thành phần.

### 6.3. Quy ước thiết kế API

- Xây dựng API theo quy ước RESTful.

- Sử dụng kebab-case cho đường dẫn API.

- Sử dụng camelCase cho dữ liệu JSON.

- Sử dụng mã trạng thái HTTP phù hợp với từng trường hợp xử lý.

- Kiểm tra dữ liệu đầu vào trước khi thực hiện nghiệp vụ.

- Kiểm tra quyền truy cập theo vai trò, doanh nghiệp và chi nhánh.

- Không trả về các thông tin xác thực hoặc dữ liệu nhạy cảm không cần thiết trong phản hồi API.

### 6.4. Quy ước quản lý mã nguồn

Nhóm sử dụng Git và GitHub để quản lý phiên bản mã nguồn, phân chia công việc và tích hợp các chức năng.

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

### 6.5. Quy ước bảo mật mã nguồn

- Không lưu thông tin xác thực thật trực tiếp trong mã nguồn.

- Sử dụng biến môi trường hoặc các tệp cấu hình cục bộ không được Git quản lý để lưu thông tin nhạy cảm.

- Kiểm tra các thay đổi trước khi commit và push.

- Giới hạn các ngoại lệ Gitleaks theo đúng tệp và mẫu dữ liệu đã xác minh.

- Không đưa giá trị thông tin xác thực vào tài liệu hoặc nhật ký kiểm thử.

- Kiểm tra phạm vi dữ liệu theo doanh nghiệp và chi nhánh.

- Thực hiện kiểm tra lại sau khi xử lý cảnh báo bảo mật.

### 6.6. Tài liệu quy ước lập trình

| Tài liệu | Nội dung |
| :- | :- |
| [coding-convention.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/docs/guidelines/coding-convention.md) | Quy ước C#, TypeScript, Git và thiết kế API. |
| [AGENTS.md](https://github.com/GinNgo/hotel-saas-v2/blob/develop/AGENTS.md) | Quy định kỹ thuật, kiến trúc, bảo mật và kiểm tra mã nguồn. |
| [.gitleaks.toml](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.gitleaks.toml) | Cấu hình và quy tắc ngoại lệ khi quét secret. |
| [ci.yml](https://github.com/GinNgo/hotel-saas-v2/blob/develop/.github/workflows/ci.yml) | Cấu hình kiểm tra tự động trong CI Pipeline. |

## 7. Thực hiện lại các bước kiểm tra

Các lệnh dưới đây được sử dụng để đối chiếu kết quả kiểm tra trên bản sao đúng phiên bản mã nguồn. Phụ thuộc Backend và Frontend cần được khôi phục trước khi thực hiện.

### 7.1. Phân tích tĩnh Backend

```bash
dotnet build backend/HotelSaas.slnx -c Release --no-restore --no-incremental -p:EnableNETAnalyzers=true -p:RunAnalyzersDuringBuild=true -p:UseSharedCompilation=false -maxcpucount:2

dotnet format analyzers backend/HotelSaas.slnx --no-restore --verify-no-changes --severity warn
```

### 7.2. Phân tích tĩnh Frontend

```bash
node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.app.json --noEmit

node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.spec.json --noEmit

node frontend/node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p frontend/tsconfig.app.json --noEmit
```

### 7.3. Quét secret

Để thực hiện lại phép quét ngày 23/12/2026, sử dụng Gitleaks 8.30.1 và tệp cấu hình tương ứng với phiên bản b0cad3e.

Quét thư mục mã nguồn được xuất sạch từ Git:

```bash
gitleaks dir . --config .gitleaks.toml --redact=100
```

Quét lịch sử trên bản sao Git đầy đủ:

```bash
gitleaks git . --config .gitleaks.toml --redact=100 --log-opts=b0cad3e9c1863c2f74122034436988ec396909f8
```

Để kiểm tra phiên bản đã cập nhật cấu hình quét, cần thực hiện lại trên cây mã nguồn và lịch sử Git của phiên bản tương ứng, sử dụng tệp `.gitleaks.toml` mới và đối chiếu từng cảnh báo.

### 7.4. Kiểm tra thư viện phụ thuộc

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

Phép phân tích tĩnh cục bộ ngày 23/12/2026 sử dụng bộ nhớ đệm NuGet và tắt NuGetAudit khi khôi phục gói. Vì vậy, kết quả kiểm tra lỗ hổng thư viện được đối chiếu riêng với bước Security Scan trên CI ngày 24/12/2026.

## 8. Đánh giá kết quả và hướng xử lý

| Nội dung | Kết quả đánh giá |
| :- | :- |
| Biên dịch Backend | Đạt tại phiên bản kiểm tra. |
| Phân tích quy tắc C# | Đạt trong phạm vi các quy tắc được bật. |
| Kiểm tra TypeScript và Angular | Đạt tại phiên bản kiểm tra. |
| Quy ước lập trình | Đã xây dựng tài liệu và thực hiện kiểm tra một số quy tắc. |
| Đối tượng mô phỏng sử dụng any | Cần tiếp tục chuẩn hóa. |
| ESLint | Chưa có script thực thi trong Frontend. |
| Lỗ hổng thư viện .NET | Không phát hiện tại CI #597. |
| Lỗ hổng Critical npm | 0 tại CI #597, đạt ngưỡng cam kết. |
| Cảnh báo Gitleaks S02 và S03 | Đã bổ sung ngoại lệ có giới hạn, cần đối chứng bằng phép quét lại. |
| Cảnh báo Gitleaks S01 | Cần xác minh nguồn gốc giá trị. |
| Secret trong toàn bộ lịch sử Git | Chưa có kết quả quét lại đầy đủ tại phiên bản mới. |

Đối với chỉ số M15, kết quả kiểm tra lỗ hổng Critical của npm đạt yêu cầu tại thời điểm kiểm tra.

Tuy nhiên, cần hoàn thành việc xác minh các cảnh báo Gitleaks và thực hiện quét lại toàn bộ lịch sử Git trước khi kết luận đạt yêu cầu không chứa secret trong kho mã nguồn.

Các nội dung khác của M15 liên quan đến kiểm soát cổng truy cập và hiển thị thông tin nhạy cảm được đánh giá thông qua các minh chứng kiểm thử và triển khai tương ứng.

## 9. Kết luận

Đến ngày 24/12/2026, nhóm đã thực hiện phân tích tĩnh mã nguồn, kiểm tra quy ước lập trình, quét secret và kiểm tra lỗ hổng thư viện phụ thuộc của hệ thống LuxeStay Cloud.

Kết quả phân tích tĩnh tại phiên bản b0cad3e ghi nhận cả bảy dự án Backend biên dịch thành công với 0 lỗi và 0 cảnh báo. Các bước kiểm tra kiểu TypeScript và mẫu giao diện Angular cũng hoàn thành thành công.

Tại CI #597, các bước biên dịch, kiểm thử tự động và Security Scan đều hoàn thành. Công cụ kiểm tra thư viện .NET và npm không ghi nhận lỗ hổng tại thời điểm kiểm tra.

Nhóm đã cập nhật cấu hình Gitleaks để xử lý hai cảnh báo liên quan đến tên khóa lưu trữ dữ liệu trình duyệt. Cảnh báo S01 và kết quả quét toàn bộ lịch sử Git vẫn cần tiếp tục đối chiếu.

Các tài liệu quy ước lập trình và cấu hình kiểm tra được lưu trong kho mã nguồn để phục vụ quá trình phát triển, kiểm tra và bảo trì hệ thống.

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
