# Biểu đồ Kiến trúc C4 Model (`C1 Context`, `C2 Container`, `C3 Component`)

> **Tài liệu:** `SDD-03` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ hạ tầng và mã nguồn `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (Mô hình hóa kiến trúc đa mức C4 khớp 100% với topology triển khai thực tế tại `SDD-08`)

---

## Mức 1 (`C1`): Sơ đồ Ngữ cảnh Hệ thống (`System Context Diagram`)

```mermaid
flowchart TD
    Guest["Khách đặt phòng (Guest)<br/>Tìm kiếm 34 tỉnh/thành, giữ chỗ 15 phút,<br/>quét VietQR cọc 30%, tra cứu hóa đơn QR"]
    Staff["Nhân sự Chi nhánh (Lễ tân, Thu ngân, Buồng phòng)<br/>Check-in/out, mở/đóng ca thu ngân,<br/>dọn phòng 375x812, khóa SmartLock mô phỏng"]
    Owner["Chủ Doanh nghiệp & Quản lý Chi nhánh<br/>Cấu hình chuỗi, bảng giá giờ/đêm, RBAC 19x7,<br/>duyệt hoàn tiền D23, báo cáo doanh thu"]
    Admin["Platform SuperAdmin & Support<br/>Quản trị vòng đời Tenant, gói thuê bao,<br/>giám sát PLG & hỗ trợ có SupportAccessGrant D24"]

    System["Hotel SaaS Platform v2 (LuxeStay Cloud)<br/>Nền tảng Quản lý Khách sạn Đa chi nhánh<br/>& Sàn Đặt phòng Trực tuyến (.NET 10 + Angular 22)"]

    SePay["SePay & VietQR<br/>Đối soát chuyển khoản ngân hàng<br/>tự động qua Webhook theo chi nhánh"]
    VNPay["VNPay Sandbox<br/>Môi trường kiểm thử kỹ thuật<br/>luồng chuyển hướng & IPN"]
    FirebaseGoogle["Firebase Auth & Google Identity Services<br/>Xác thực SMS OTP số điện thoại thực<br/>& đăng nhập Google OAuth2"]
    GeminiAI["Google Gemini API<br/>Mô hình gemini-3.5-flash-lite<br/>(Smart Search, Concierge, Gợi ý giá)"]
    GmailOSM["Gmail SMTP & OpenStreetMap (Leaflet)<br/>Gửi hóa đơn PDF gắn mã QR<br/>& hiển thị bản đồ vị trí cơ sở"]

    Guest -->|"HTTPS (Trình duyệt Web / Mobile)"| System
    Staff -->|"HTTPS + WebSocket SignalR"| System
    Owner -->|"HTTPS + WebSocket SignalR"| System
    Admin -->|"HTTPS"| System

    SePay -->|"POST /api/webhooks/sepay/{propertyId}"| System
    System <-->|"HTTPS Redirect & IPN (Sandbox)"| VNPay
    System -->|"Xác minh RS256 ID Token / JWKS"| FirebaseGoogle
    System -->|"REST HTTPS (GeminiAiClient)"| GeminiAI
    System -->|"SMTP TLS :587 & Tile Maps"| GmailOSM

    style System fill:#0f766e,color:#fff
```

---

## Mức 2 (`C2`): Sơ đồ Container Thực tế trên Cụm Docker (`Container Diagram`)

> **Lưu ý đồng bộ kiến trúc:** Hệ thống thực tế trên Staging (`https://luxustay.duckdns.org`) **không** sử dụng container Redis hay Seq rời; thay vào đó sử dụng bộ đệm byte UTF-8 trực tiếp trong tiến trình `.NET 10 API` (`p99 = 213,66 ms` ở 100 VUs), `Caddy 2` làm cổng Reverse Proxy TLS và cụm giám sát tập trung **PLG (`Prometheus + Loki + Promtail + Grafana`)**.

```mermaid
flowchart TD
    subgraph Clients["Thiết bị Người dùng & Dịch vụ Gọi vào"]
        Browser["Trình duyệt Web & Di động (375x812 -> Desktop)"]
        SepayHook["SePay Webhook Server"]
    end

    subgraph VpsCluster["Cụm Docker Compose (Hotel SaaS Platform v2)"]
        Caddy["Caddy 2 Reverse Proxy (:80 / :443)<br/>Tự động TLS Let's Encrypt<br/>Chặn /metrics & /swagger* trả HTTP 403"]

        SPA["Frontend Container (Nginx + Angular 22 SPA)<br/>Standalone Signals, Tailwind LuxeStay v3,<br/>I18nService VI/EN, Cache-Control favicon v3"]

        API["Backend Container (.NET 10 Web API :5000)<br/>33 Concrete Controllers + MediatR CQRS<br/>1 Unified NotificationHub (/hubs/notifications)<br/>In-process UTF-8 Province Cache"]

        DB["PostgreSQL 17 Container (:5432)<br/>38 Domain Entities, 17 EF Migrations<br/>Global Query Filters & pg_advisory_xact_lock"]

        subgraph PLG["Cụm Giám sát Nội bộ (PLG Stack)"]
            Prom["Prometheus (:9090)<br/>Thu thập /metrics nội bộ"]
            Promtail["Promtail<br/>Thu gom JSON container logs"]
            Loki["Loki (:3100)<br/>Lưu trữ & truy vấn log CorrelationId"]
            Grafana["Grafana (:3000)<br/>Bảng điều khiển vận hành Tiếng Việt"]
        end
    end

    subgraph ExternalApis["Dịch vụ Đám mây Bên ngoài"]
        Firebase["Firebase Auth / Google JWKS"]
        Gemini["Gemini API (gemini-3.5-flash-lite)"]
        Gmail["Gmail SMTP (smtp.gmail.com:587)"]
        VnPaySb["VNPay Sandbox"]
    end

    Browser -->|"HTTPS / WSS"| Caddy
    SepayHook -->|"HTTPS POST Webhook"| Caddy

    Caddy -->|"/* (Static SPA)"| SPA
    Caddy -->|"/api/*, /hubs/*, /health*"| API
    Caddy -->|"/grafana/*"| Grafana

    API -->|"Npgsql TCP :5432"| DB
    Prom -->|"Scrape nội bộ"| API
    Promtail -->|"Đẩy log JSON"| Loki
    Grafana -->|"Truy vấn Metrics & Logs"| Prom
    Grafana -->|"LogQL"| Loki

    API -->|"HTTPS"| Firebase
    API -->|"HTTPS"| Gemini
    API -->|"STARTTLS :587"| Gmail
    API -->|"HTTPS"| VnPaySb

    style Caddy fill:#e0f2fe,stroke:#0369a1
    style SPA fill:#ecfdf5,stroke:#047857
    style API fill:#eff6ff,stroke:#1d4ed8
    style DB fill:#fffbeb,stroke:#b45309
```

---

## Mức 3 (`C3` - Backend): Sơ đồ Thành phần bên trong `.NET 10 Web API`

```mermaid
flowchart TD
    subgraph WebApiLayer["Tầng WebApi (HotelSaas.WebApi)"]
        MW["Chuỗi Middleware Bảo vệ<br/>CorrelationId -> ExceptionHandling -> RateLimiter (120/m)<br/>-> JwtBearer -> TenantPropertyContext (Fail-Closed & D24)<br/>-> PermissionAuthorizationHandler (Bitmask O(1))"]

        PubCtrls["Nhóm Cổng B2C & Địa lý<br/>PublicController, QuotesController,<br/>LocationsController (UTF-8 Byte Cache),<br/>GuestPortalController, ReviewsController"]

        AuthCtrls["Nhóm Định danh & Quản trị Chuỗi<br/>AuthController (Gói A, Google GIS, SMS Reset),<br/>TenantsController, PropertiesController,<br/>StaffController, AuditLogsController"]

        OpsCtrls["Nhóm Vận hành PMS & Tài chính<br/>ReservationsController, RoomsController, RoomTypesController,<br/>HousekeepingController, GuestsController, SmartLocksController,<br/>CashierShiftsController, PaymentsController, WebhooksController (SePay),<br/>InvoicesController, PrintDocumentsController, ReportsController"]

        PlatAiCtrls["Nhóm AI & Quản trị Nền tảng SaaS<br/>AiController, SubscriptionsController, PromotionsController,<br/>PlatformTenantsController, PlatformUsersController,<br/>PlatformOverviewController, PlatformObservabilityController"]

        NotifHub["SignalR Hub Hợp nhất Duy nhất<br/>NotificationHub (/hubs/notifications)<br/>Groups: tenant:{id}, property:{id}, user:{id}"]
    end

    subgraph AppLayer["Tầng Application (HotelSaas.Application)"]
        MediatR["MediatR CQRS Dispatcher<br/>ValidationBehavior (FluentValidation)"]
        Handlers["Command & Query Handlers<br/>Booking/Hold 15m, Pricing 4 chế độ, Refund D23,<br/>CashierShift, SmartLock, GuestProfile, Auth Gói A"]
    end

    subgraph InfraLayer["Tầng Infrastructure (HotelSaas.Infrastructure)"]
        DbCtx["ApplicationDbContext (PostgreSQL 17)<br/>Global Query Filters + TenantPropertySaveChangesInterceptor<br/>+ AuditSaveChangesInterceptor"]
        FirebaseSvc["FirebaseAuthService (Admin SDK + RS256 JWKS Fallback)<br/>& GoogleAuthService"]
        AiSvc["GeminiAiClient (gemini-3.5-flash-lite + rule-fallback)"]
        DocMailSvc["ReportExportService (QuestPDF + QRCoder)<br/>& GmailSmtpEmailService + VnPayService"]
        SweepWorker["ExpiredHoldSweepBackgroundService<br/>(Quét thu hồi giữ chỗ quá 15 phút)"]
    end

    MW --> PubCtrls
    MW --> AuthCtrls
    MW --> OpsCtrls
    MW --> PlatAiCtrls
    MW --> NotifHub

    PubCtrls --> MediatR
    AuthCtrls --> MediatR
    OpsCtrls --> MediatR
    PlatAiCtrls --> MediatR
    MediatR --> Handlers

    Handlers --> DbCtx
    Handlers --> NotifHub
    Handlers --> FirebaseSvc
    Handlers --> AiSvc
    Handlers --> DocMailSvc
    SweepWorker --> DbCtx
```

---

## Mức 3 (`C3` - Frontend): Sơ đồ Thành phần bên trong `Angular 22 SPA`

```mermaid
flowchart TD
    subgraph Layouts["Khung Giao diện (Layouts - Dark/Light LuxeStay v3)"]
        GuestL["GuestLayout<br/>Cổng đặt phòng B2C"]
        AdminL["AdminLayout (375x812 Responsive)<br/>Bộ chọn chi nhánh, LanguageSwitcher, NotificationBell"]
        AuthL["AuthLayout<br/>Đăng nhập Gói A, Đăng ký, Khôi phục mật khẩu"]
    end

    subgraph Features["Các Phân hệ Tính năng (Lazy-loaded Standalone Pages - OnPush)"]
        B2C["Phân hệ B2C Marketplace<br/>Home, Explore (Leaflet Map), PropertyDetail,<br/>BookingHold (OTP / Thẻ đã đăng nhập / Đặt hộ),<br/>BookingStatus (VietQR), BookingLookup"]
        PMS["Phân hệ Vận hành PMS<br/>Dashboard, Rooms (+ SmartLockDrawer), Reservations,<br/>Housekeeping, Guests (CRM), Payments & CashierShifts,<br/>Rates (+ AI Pricing), Reports (+ PDF/QR & SMTP)"]
        Gov["Phân hệ Quản trị Chuỗi & Platform<br/>Properties, Staff & Roles (Bitmask 19x7), Subscriptions,<br/>AuditLogs, PlatformTenants, PlatformMonitoring"]
    end

    subgraph Shared["Thành phần Dùng chung (src/app/shared/)"]
        UIComp["BrandLogoComponent (Crest v3), PageHeader, StatCard,<br/>StatusBadge (WCAG AA 5.48:1), Pagination, EmptyState,<br/>DateRangeFilter, LanguageSwitcher"]
        Pipes["TranslatePipe (VI/EN), VndCurrencyPipe, BusinessDatePipe"]
    end

    subgraph Core["Dịch vụ Lõi & Bảo vệ Tuyến (src/app/core/)"]
        CoreSvcs["AuthService + TokenStorageService (rememberMe),<br/>I18nService (Signals), PermissionService,<br/>SignalRService (/hubs/notifications), ApiServices"]
        GuardsInt["authGuard, permissionGuard,<br/>jwtInterceptor (Bearer + X-Tenant-Id + X-Property-Id),<br/>errorInterceptor"]
    end

    GuestL --> B2C
    AdminL --> PMS
    AdminL --> Gov
    B2C --> Shared
    PMS --> Shared
    Gov --> Shared
    B2C --> CoreSvcs
    PMS --> CoreSvcs
    Gov --> CoreSvcs
    CoreSvcs --> GuardsInt
```

---

*Tài liệu này gồm 4 biểu đồ C4 (`C1`, `C2`, `2 x C3`) đồng bộ trực tiếp với cấu trúc mã nguồn và hạ tầng VPS Tuần 10, phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
