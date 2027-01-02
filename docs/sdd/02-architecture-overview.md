# Tổng quan Kiến trúc Hệ thống & Biện luận Lựa chọn Công nghệ

> **Tài liệu:** `SDD-02` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (Phân tích các phương án kiến trúc đã cân nhắc và 5 hồ sơ quyết định kiến trúc ADR)  
> **Lộ trình phối hợp nhóm:** [`../team/ROADMAP-CHI-TIET-3-THANH-VIEN.md`](../team/ROADMAP-CHI-TIET-3-THANH-VIEN.md)

---

## 1. Kiến trúc Phân tầng Clean Architecture (4 Layers)

### 1.1. Đối sánh các phương án kiến trúc tổng thể

| Phương án kiến trúc | Ưu điểm | Hạn chế trong bối cảnh đồ án | Quyết định |
| :--- | :--- | :--- | :---: |
| **Modular Monolith theo Clean Architecture (4 tầng)** | Tách biệt rõ miền nghiệp vụ (`Domain`) khỏi cơ sở dữ liệu và giao vận HTTP; dễ kiểm thử tự động và triển khai gọn trên 1 cụm Docker VPS | Số lượng lớp Command/Query/DTO nhiều hơn mô hình 3 tầng truyền thống | **CHỌN** |
| N-Layer truyền thống (3 tầng Controller - Service - DAL) | Ít tệp khởi tạo ban đầu | Logic nghiệp vụ dễ dính chặt vào EF Core `DbContext`, khó cô lập kiểm thử | Không chọn |
| Vertical Slice thuần túy không có tầng Domain chung | Linh hoạt theo từng màn hình lẻ | Khó cưỡng chế đồng nhất luật cách ly Multi-Tenant và máy trạng thái đặt phòng xuyên phân hệ | Không chọn |
| Microservices phân tán | Độc lập mở rộng từng dịch vụ ở quy mô rất lớn | Chi phí vận hành mạng, giao dịch phân tán và tốn RAM vượt quá nhu cầu thực tế của đồ án | Không chọn |

### 1.2. Quy tắc phụ thuộc một chiều (Dependency Inversion)

```mermaid
flowchart TD
    subgraph Domain["HotelSaas.Domain (Tầng Lõi - 0 phụ thuộc ngoài)"]
        E["38 Domain Entities"]
        EN["Enums & Domain Exceptions"]
        SC["ITenantScopedEntity / IPropertyScopedEntity"]
    end

    subgraph Application["HotelSaas.Application (Tầng Ứng dụng)"]
        CMD["CQRS Commands & Handlers"]
        QRY["CQRS Queries (AsNoTracking)"]
        VAL["FluentValidation Validators"]
        AB["Interfaces (IApplicationDbContext, IFirebaseAuthService...)"]
    end

    subgraph Infra["HotelSaas.Infrastructure (Tầng Hạ tầng)"]
        DB["EF Core 10 + PostgreSQL 17 (17 Migrations)"]
        INT["TenantProperty & Audit SaveChanges Interceptors"]
        EXT["GeminiAiClient, FirebaseAuthService, ReportExportService, GmailSmtp"]
        BG["ExpiredHoldSweepBackgroundService"]
    end

    subgraph API["HotelSaas.WebApi (Tầng Trình diễn & Giao vận)"]
        CTR["33 Concrete REST Controllers (+ BaseApiController)"]
        MW["TenantPropertyContext & Exception Middlewares"]
        HUB["1 Unified SignalR NotificationHub (/hubs/notifications)"]
    end

    API -->|"gửi Command/Query"| Application
    API -->|"đăng ký DI"| Infra
    Application -->|"phụ thuộc"| Domain
    Infra -->|"hiện thực Interfaces"| Application
    Infra -->|"ánh xạ thực thể"| Domain

    style Domain fill:#ecfdf5,stroke:#047857
    style Application fill:#eff6ff,stroke:#1d4ed8
    style Infra fill:#fffbeb,stroke:#b45309
    style API fill:#fdf2f8,stroke:#be185d
```

---

## 2. Mẫu CQRS + MediatR kết hợp Khóa Đồng thời PostgreSQL

| Phương án xử lý nghiệp vụ | Ưu điểm | Hạn chế | Quyết định |
| :--- | :--- | :--- | :---: |
| **CQRS qua MediatR + FluentValidation Pipeline** | Tách biệt hoàn toàn luồng đọc (`Query` dùng `AsNoTracking()`) và luồng ghi (`Command` có kiểm tra dữ liệu đầu vào tự động); giữ Controller mỏng | Phải khai báo cặp Request/Handler riêng cho từng ca sử dụng | **CHỌN** |
| Fat Service Class dùng chung đọc/ghi | Viết nhanh ở giai đoạn đầu | Tệp dịch vụ phình to hàng nghìn dòng, dễ xung đột Git khi 3 thành viên cùng sửa | Không chọn |

```mermaid
sequenceDiagram
    participant C as REST Controller
    participant M as MediatR Pipeline
    participant V as ValidationBehavior
    participant H as Command / Query Handler
    participant DB as ApplicationDbContext (PostgreSQL 17)

    C->>M: Send(CreateGuestHoldCommand)
    M->>V: Kiểm tra quy tắc FluentValidation
    alt Dữ liệu đầu vào không hợp lệ
        V-->>C: HTTP 400 Bad Request (ApiResponse lỗi chi tiết)
    end
    V->>H: Chuyển tiếp Command hợp lệ
    H->>DB: pg_advisory_xact_lock + Kiểm tra tồn kho & Buffer 30 phút
    DB-->>H: Lưu Reservation (PendingPayment 15 phút)
    H-->>C: HTTP 201 Created (ApiResponse<HoldDto>)
```

---

## 3. Bảng Biện luận Lựa chọn Công nghệ Thực tế (`origin/main @ d88ed2b`)

| Hạng mục | Công nghệ sử dụng trong sản phẩm | Phương án thay thế đã xét | Lý do kỹ thuật lựa chọn |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | **.NET 10 (ASP.NET Core Web API)** | Spring Boot 3, NestJS | Hiệu năng xử lý bất đồng bộ cao, kiểm tra kiểu nghiêm ngặt, hỗ trợ sẵn Rate Limiting và SignalR |
| **Frontend Framework** | **Angular 22 (Standalone + Signals + `OnPush`)** | React 19, Vue 3 | Quản lý trạng thái phản ứng mịn bằng `signal()`/`computed()`, phân tách DI rõ ràng, không phụ thuộc `NgModule` cũ |
| **UI & Design System** | **Tailwind CSS + LuxeStay Design System v3** | PrimeNG, Angular Material | Kiểm soát chính xác token màu sáng/tối (Warm Obsidian), đạt độ tương phản WCAG 2.1 AA (`5,48:1`) và gọn nhẹ trên mobile `375x812` |
| **Cơ sở dữ liệu** | **PostgreSQL 17** | SQL Server, MySQL 8 | Hỗ trợ `jsonb`, Partial Unique Index, khóa tư vấn giao dịch `pg_advisory_xact_lock`, tiêu tốn ít RAM trên container VPS |
| **ORM & Cô lập dữ liệu** | **EF Core 10** | Dapper, ADO.NET thuần | Hỗ trợ Global Query Filters và `SaveChangesInterceptor` cưỡng chế cách ly `TenantId`/`PropertyId` tự động |
| **Bộ nhớ đệm danh mục** | **In-process UTF-8 Serialized Byte Cache** | Redis 7 rời | Danh mục 34 tỉnh/thành tĩnh có kích thước nhỏ; lưu sẵn mảng byte JSON trong tiến trình API giúp kéo `p99` ở 100 VUs từ `488,31 ms` xuống **`213,66 ms`** mà không tốn thêm RAM vận hành container Redis |
| **Thời gian thực** | **SignalR (`1` `NotificationHub` duy nhất)** | Socket.io, Polling | Hợp nhất toàn bộ sự kiện buồng phòng, đặt phòng và đối soát thanh toán trên `/hubs/notifications`, chặn chéo Tenant ngay tại `JoinProperty` |
| **Đa ngôn ngữ (i18n)** | **Custom `I18nService` (Angular Signals) + `TranslatePipe`** | `ngx-translate`, `@angular/localize` | Đổi ngôn ngữ `VI/EN` tức thì ở runtime không cần build 2 bản rời, kiểm thử đối xứng khóa dịch 100% bằng Vitest |
| **Bản đồ & Địa giới** | **Leaflet + OpenStreetMap + Bộ CSV 34 Tỉnh/Thành 2 cấp** | Google Maps JS API, Mapbox | Không phụ thuộc khóa thanh toán thẻ quốc tế, hiển thị ghim tọa độ mượt và khớp danh mục 34 tỉnh/thành, 3.321 đơn vị cấp xã Việt Nam |
| **Xác thực & Định danh** | **JWT Rotation + Firebase Phone OTP (Admin SDK & JWKS RS256) + Google GIS** | Keycloak, Session Cookie | Hỗ trợ đăng nhập 1 ô định danh, `rememberMe` (`TokenStorageService`), xác thực SĐT thực chống giữ phòng ảo và dự phòng JWKS khi thiếu file khóa dịch vụ |
| **Thanh toán & Hóa đơn** | **VietQR + SePay Webhook (chính) & VNPay Sandbox; QuestPDF + `QRCoder` + Gmail SMTP** | Cổng thẻ quốc tế Stripe | Phù hợp thói quen quét QR chuyển khoản tại Việt Nam; xuất PDF A4 nhúng mã QR tra cứu cho cả B2C lẫn Walk-in và gửi email thật |
| **Trí tuệ nhân tạo** | **Google Gemini (`gemini-3.5-flash-lite`) + `rule-fallback`** | OpenAI API, Claude API | Gọi trực tiếp qua `GeminiAiClient` C#, độ trễ thấp (`p95 ~ 1,40s`), bám dữ liệu DB thật và luôn có nhánh dự phòng xác định |
| **Kiểm thử tự động** | **xUnit (`1.119`), Vitest (`1.186`), Playwright (`17`), k6 (`3`), Bruno** | NUnit, Karma/Jasmine, Cypress | Chạy Integration Test trực tiếp trên PostgreSQL 17 thật + `WebApplicationFactory`, Vitest chạy nhanh cho Signals, Playwright kiểm chứng trình duyệt thực |
| **Reverse Proxy & Giám sát** | **Caddy 2 + Cụm PLG (`Prometheus + Loki + Promtail + Grafana`)** | Nginx lẻ + ELK / Seq | Tự động cấp phát TLS Let's Encrypt, chặn `/metrics` & `/swagger*` trả `403`, gom log JSON theo `CorrelationId` với tổng RAM toàn cụm ~`1,1 GB` |

---

## 4. Chiến lược Đa Doanh nghiệp & Đa Chi nhánh (`Multi-Tenant / Multi-Branch`)

| Mô hình lưu trữ | Ưu điểm | Hạn chế | Quyết định |
| :--- | :--- | :--- | :---: |
| **Shared Database + Shared Schema (kèm Discriminator `TenantId` / `PropertyId`)** | Triển khai gọn trên một cụm PostgreSQL 17, chạy EF Migration thống nhất, truy vấn cổng B2C xuyên doanh nghiệp nhanh | Đòi hỏi kỷ luật kiểm soát bộ lọc nghiêm ngặt ở tầng ứng dụng | **CHỌN** |
| Schema riêng cho từng Tenant | Tách mức schema DB | Phức tạp khi nâng cấp 17 migrations đồng loạt cho hàng chục doanh nghiệp | Không chọn |
| Database rời cho từng Tenant | Cô lập vật lý hoàn toàn | Chi phí tài nguyên VPS cao, không phù hợp phân khúc khách sạn vừa và nhỏ | Không chọn |

**Ba lớp bảo vệ chống rò rỉ dữ liệu chéo đang vận hành:**
1. **`TenantPropertyContextMiddleware`:** Thẩm định JWT claims đối chiếu với `X-Tenant-Id` và `X-Property-Id` theo nguyên tắc Fail-Closed; cưỡng chế quy tắc Zero-Trust `D24` đối với `SuperAdmin`.
2. **`ApplicationDbContext` Global Query Filters:** Tự động gắn điều kiện lọc `TenantId` / `PropertyId` cho mọi truy vấn đọc vận hành; các truy vấn cổng đặt phòng B2C chỉ chiếu (`Projection`) lên các chi nhánh có `Tenant.Status == Active` và `Property.IsPublished == true`.
3. **`TenantPropertySaveChangesInterceptor`:** Kiểm tra và khóa phạm vi sở hữu trước mọi lệnh `INSERT` / `UPDATE` / `DELETE` xuống PostgreSQL.

---

## 5. Hồ sơ Quyết định Kiến trúc (`Architecture Decision Records - ADR`)

### `ADR-001`: Áp dụng Clean Architecture 4 tầng kết hợp CQRS
- **Trạng thái:** Đã nghiệm thu (`Accepted & Implemented`).
- **Quyết định:** Tổ chức Backend thành 4 project `Domain`, `Application`, `Infrastructure`, `WebApi`; mọi ca nghiệp vụ đi qua MediatR Command/Query và FluentValidation.
- **Hệ quả:** Tách bạch rõ quy tắc nghiệp vụ và hạ tầng, cho phép xây dựng `1.119` bài kiểm thử tự động ổn định.

### `ADR-002`: Sử dụng PostgreSQL 17 làm cơ sở dữ liệu giao dịch và kiểm thử tích hợp thật
- **Trạng thái:** Đã nghiệm thu (`Accepted & Implemented`).
- **Quyết định:** Dùng PostgreSQL 17 cho cả môi trường phát triển, CI Pipeline và VPS Staging; sử dụng `pg_advisory_xact_lock` để chống đặt trùng phòng và chống duyệt hoàn tiền kép (`D23`).
- **Hệ quả:** Bài kiểm thử tích hợp phát hiện chính xác các lỗi ràng buộc khóa duy nhất (`23505`), chỉ mục bộ phận và tranh chấp đồng thời mà cơ sở dữ liệu giả lập trong bộ nhớ không mô phỏng được.

### `ADR-003`: Phân quyền Bitmask RBAC 3 tầng (`19` Chức năng x `7` Hành động) & Zero-Trust `D24`
- **Trạng thái:** Đã nghiệm thu (`Accepted & Implemented`).
- **Quyết định:** Biểu diễn quyền trên mỗi `PermissionFunction` (`19` mã trong `SeedData`) bằng số nguyên bitmask `PermissionAction` (`Read=1, Create=2, Update=4, Delete=8, Approve=16, Export=32, Manage=64`); loại bỏ hoàn toàn quyền vượt rào mặc định của `SuperAdmin` trên dữ liệu khách sạn (`D24`).
- **Hệ quả:** Phép kiểm tra quyền đạt độ phức tạp `O(1)`, hỗ trợ chủ khách sạn tạo vai trò tùy biến linh hoạt và bảo vệ quyền riêng tư dữ liệu doanh nghiệp.

### `ADR-004`: Lưu đệm byte UTF-8 trong tiến trình & Giám sát tập trung bằng cụm PLG thay cho Redis/Seq
- **Trạng thái:** Đã nghiệm thu (`Accepted & Implemented` - tối ưu tại commit `d2bec82`).
- **Quyết định:** Không chạy container Redis hay Seq trên VPS Staging để tiết kiệm bộ nhớ; dùng bộ đệm byte UTF-8 tuần tự hóa sẵn trên `LocationsController` cho dữ liệu hành chính 2 cấp và triển khai cụm `Prometheus + Loki + Promtail + Grafana` sau `Caddy 2`.
- **Hệ quả:** Độ trễ `p99` của API danh mục tỉnh dưới tải 100 VUs giảm từ `488,31 ms` xuống **`213,66 ms`** (`-56,24%`), trong khi toàn bộ 7 container trên VPS chỉ tiêu thụ khoảng `1.104 MB` RAM.

### `ADR-005`: Tích hợp `gemini-3.5-flash-lite` bám dữ liệu Backend kèm cơ chế `rule-fallback`
- **Trạng thái:** Đã nghiệm thu (`Accepted & Implemented` - nâng cấp tại commit `283ec09`).
- **Quyết định:** Kết nối REST trực tiếp từ `GeminiAiClient.cs` tới mô hình **`gemini-3.5-flash-lite`** (xử lý tương thích cấu hình suy luận theo dòng model), chỉ dùng AI để trích xuất ý định / giải thích trên tập dữ liệu phòng trống thật từ PostgreSQL, bắt buộc quản lý duyệt trước khi áp dụng giá gợi ý và tự động rơi về `rule-fallback` khi API ngoài gặp sự cố.
- **Hệ quả:** Chấm dứt lỗi `HTTP 404/400` từ model cũ, đảm bảo `0` trường hợp AI bịa giá hoặc phòng không tồn tại và giữ hệ thống hoạt động liên tục ngay cả khi mất kết nối tới dịch vụ AI bên ngoài.

---

*Tài liệu này thuộc bộ Thiết kế Kiến trúc Hệ thống (SDD), phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
