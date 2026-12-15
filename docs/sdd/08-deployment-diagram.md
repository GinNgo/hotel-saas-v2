# 🚀 Deployment Diagram & CI/CD Pipeline

> **Tài liệu:** SDD-08 | **Phiên bản:** 2.2 (Week 10 Staging VPS & PLG Sync) | **Cập nhật:** 2026-12-16
> **Git Baseline:** `origin/main @ d88ed2b` (`origin/develop @ 64213c3`)
> **Staging VPS Live URL:** `https://luxustay.duckdns.org`
> **Nguồn đối soát:** `deploy/Caddyfile`, `deploy/docker-compose.staging.yml`, `deploy/docker-compose.staging.override.yml`, `deploy/vps-rolling-update.sh`, `docker/docker-compose.observability.yml`, `docker/observability/prometheus.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `.github/workflows/{ci,cd-vps,playwright-e2e}.yml`.
> **Rubric mapping:** TC2.1 (deployment diagram), TC2.6 (CI/CD ≥4 stages)

---

## 1. Staging VPS Deployment Topology (`luxustay.duckdns.org`)

```mermaid
flowchart TD
    subgraph Internet["Public Internet & Clients"]
        Browser["Browser - Guest B2C & PMS Portal"]
        OpsAdmin["SRE / SuperAdmin Browser"]
        SepayCloud["SePay VietQR Cloud"]
    end

    subgraph VPS["Staging VPS - /opt/hotel-saas (Docker Bridge: hotelsaas-staging-network)"]
        Caddy["Caddy 2 - caddy:2-alpine\nhotelsaas-caddy - Ports 80, 443, 443/udp\nAuto-TLS + HSTS + CSP + geolocation=(self)"]
        Blocked["HTTP 403 Forbidden\n/metrics, /metrics/*, /swagger*"]

        subgraph AppStack["Application Containers (GHCR Immutable sha-12 Images)"]
            FE["Frontend SPA - nginx:1.27-alpine\nhotelsaas-frontend-spa - Port 80\nAngular 22 Standalone Production Bundle"]
            BE["Backend WebApi - dotnet/aspnet:10.0\nhotelsaas-backend-api - Port 5000\nNon-root UID 1654 - REST + SignalR /hubs/notifications"]
            SecretsVol["Read-only Host Volume\n/opt/hotel-saas/secrets -> /app/secrets:ro\nfirebase-adminsdk.json"]
        end

        subgraph PLG["PLG Observability Stack (docker-compose.observability.yml)"]
            Prom["Prometheus v2.55.1\nhotelsaas-prometheus - 127.0.0.1:9090\nRetention 7d / 256MB"]
            PromKey["Read-only Secret File\nmetrics_api_key -> X-Metrics-Key"]
            Promtail["Promtail 3.1.1\nhotelsaas-promtail\nReads Docker JSON Logs"]
            Loki["Grafana Loki 3.1.1\nhotelsaas-loki - 127.0.0.1:3100\nStructured Log Store"]
            Grafana["Grafana 11.2.0\nhotelsaas-grafana - 127.0.0.1:3001->3000\nSubpath /grafana/ - Sign-up Disabled"]
        end
    end

    subgraph DataLayer["Database Layer"]
        PG["PostgreSQL 17\nSTAGING_DB_CONNECTION via env\n38 Implemented Tables (17 EF Migrations)"]
    end

    subgraph External["External Integrations"]
        Gemini["Google Gemini 3.5 Flash Lite\n(gemini-3.5-flash-lite + rule-fallback)"]
        Firebase["Firebase Auth / Phone OTP\n(Admin SDK + RS256 JWKS Fallback)\n& Google Identity Services"]
        SMTP["SMTP Gmail - smtp.gmail.com:587\nTransactional & PDF/QR Invoice Email"]
        VNPay["VNPay Sandbox\nTechnical Integration Testing Only"]
    end

    Browser -->|"HTTPS :443 / HTTP3"| Caddy
    OpsAdmin -->|"HTTPS :443 /grafana/*"| Caddy
    SepayCloud -->|"POST /api/webhooks/sepay"| Caddy

    Caddy -->|"Deny Public Access"| Blocked
    Caddy -->|"/* SPA fallback"| FE
    Caddy -->|"/api/*, /health*"| BE
    Caddy -->|"/hubs/* WebSocket"| BE
    Caddy -->|"/grafana, /grafana/*"| Grafana

    SecretsVol -.->|"ro mount"| BE
    PromKey -.->|"ro mount"| Prom

    BE -->|"TCP :5432 Npgsql TLS"| PG
    Prom -->|"Scrape :5000/metrics every 10s"| BE
    Promtail -->|"Docker container logs"| Loki
    Grafana -->|"PromQL"| Prom
    Grafana -->|"LogQL"| Loki
    BE -.->|"PlatformObservability API"| Loki
    BE -.->|"PlatformObservability API"| Prom

    BE -->|"HTTPS API"| Gemini
    BE -->|"Admin SDK Verify"| Firebase
    BE -->|"STARTTLS :587"| SMTP
    BE -->|"VietQR / Webhook"| SepayCloud
    BE -->|"Redirect / IPN"| VNPay
```

### Quy Tắc Reverse Proxy & Bảo Mật Biên (`deploy/Caddyfile`)

| Route Pattern | Hành vi tại Caddy 2 (`luxustay.duckdns.org`) | Upstream / Mã trả về |
|---|---|---|
| `/metrics`, `/metrics/*`, `/swagger*` | **Chặn tuyệt đối từ Internet** (`@blocked`) | **`HTTP 403`** |
| `/hubs/*` | Proxy WebSocket & SignalR negotiate (`Host`, `X-Real-IP`, `X-Forwarded-*`) | `backend:5000` |
| `/grafana`, `/grafana/*` | Proxy subpath Grafana (`GF_SERVER_SERVE_FROM_SUB_PATH=true`) | `hotelsaas-grafana:3000` |
| `/api/*`, `/health*` | Proxy REST API & liveness/readiness probes | `backend:5000` |
| `/*` (fallback) | Phục vụ Angular 22 SPA bundle | `frontend:80` |

- **Security Headers gắn tại Caddy:** `Strict-Transport-Security` (`max-age=31536000; includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`, `Content-Security-Policy`, và xóa header `-Server`.
- **Internal Metrics Defense-in-Depth:** Ngoài việc Caddy trả `403` cho `/metrics` từ bên ngoài, `TenantPropertyContextMiddleware.IsAuthorizedMetricsRequest` tại Backend yêu cầu header `X-Metrics-Key` khớp `Metrics:ApiKey` (hoặc Bearer JWT `SuperAdmin`) khi Prometheus scrape qua mạng Docker nội bộ.

---

## 2. CI/CD & E2E Workflows (3 GitHub Actions Pipelines)

```mermaid
flowchart LR
    subgraph Triggers["Workflow Triggers"]
        T_PR["Push / PR\nmain, develop"]
        T_Push["Push main / develop\nor manual dispatch"]
        T_Manual["workflow_dispatch\nbase_url, grep, project"]
    end

    subgraph CI["ci.yml - Required PR Gate"]
        CI_BE["Backend .NET 10\nPostgres 17 + xUnit + Cobertura"]
        CI_FE["Frontend Angular 22\nLint + Prod Build + Vitest"]
        CI_SEC["Security Scan\nGitleaks + dotnet audit + npm audit"]
        CI_GATE["CI Status Gate\nAll green required"]
        CI_BE --> CI_SEC
        CI_FE --> CI_SEC
        CI_SEC --> CI_GATE
    end

    subgraph CD["cd-vps.yml - Immutable Release"]
        CD_ISO["1. Multi-Tenant & Branch\nIsolation Gate"]
        CD_IMG["2. Build & Push GHCR\nsha-12 + latest"]
        CD_DEP["3. SCP + SSH Rolling Update\nmain or manual only"]
        CD_SMOKE["6-Step Live Verification\nhealth, ready, VietQR, 403 block"]
        CD_ISO --> CD_IMG --> CD_DEP --> CD_SMOKE
    end

    subgraph E2E["playwright-e2e.yml - Manual E2E"]
        PW_SETUP["Node 22 + npm ci\nPlaywright Chromium"]
        PW_RUN["playwright test\ndefault @public"]
        PW_ART["Upload HTML Report & Traces\nif: always - 14d retention"]
        PW_SETUP --> PW_RUN --> PW_ART
    end

    T_PR --> CI_BE
    T_PR --> CI_FE
    T_Push --> CD_ISO
    T_Manual --> PW_SETUP
```

### Tóm Tắt 3 Workflow Trong `.github/workflows/`

1. **`ci.yml` (`CI Pipeline`):**
   - Trigger: `push` và `pull_request` tới `main`, `develop`.
   - Stages: `backend` (.NET 10 + `postgres:17-alpine` service, Release build, serial xUnit + `XPlat Code Coverage` upload) || `frontend` (Node 22, `npm ci`, lint, production build, Vitest) → `security` (`gitleaks/gitleaks-action@v2` với `.gitleaks.toml`, `dotnet list --vulnerable --include-transitive`, `npm audit` chặn `critical`) → `ci-status`.
2. **`cd-vps.yml` (`CD — Deploy to Production VPS`):**
   - Trigger: `push` tới `main`/`develop` và `workflow_dispatch`.
   - **Stage 1 (`isolation-gate`):** Chạy bộ test cô lập Multi-Tenant, Cross-Branch, SignalR Hub Security, VNPay, SePay Webhook, Wave 10 Security Hardening, Observability Metrics.
   - **Stage 2 (`build-and-push`):** Build & push Docker image gắn tag bất biến `sha-<12-hex>` (và `latest`) lên `ghcr.io/ginngo/hotel-saas-backend` và `ghcr.io/ginngo/hotel-saas-frontend`.
   - **Stage 3 (`deploy-vps`, chỉ chạy trên `main` hoặc `workflow_dispatch`):** SCP `docker-compose.observability.yml`, `docker/observability/`, `deploy/Caddyfile`, `deploy/docker-compose.staging.override.yml`, `deploy/vps-rolling-update.sh` lên `/opt/hotel-saas`, chạy script `vps-rolling-update.sh` (6 bước: kiểm tra `.env` hygiene → `docker login ghcr.io` → pull `IMAGE_TAG` → rolling update `backend` & `frontend` → đồng bộ PLG observability & `metrics_api_key` → vá/validate/reload Caddy → smoke check `/health == healthy`, `/health/ready == 200`, VietQR `200/422`, `/metrics == 403`, `/swagger == 403`).
3. **`playwright-e2e.yml` (`Playwright E2E` — `3` tệp spec / `17` kịch bản):**
   - Trigger: **chỉ `workflow_dispatch`** (không làm gián đoạn required checks của `ci.yml`, không chạy cron gây nhiễu).
   - Quyền tối thiểu: `permissions: { contents: read }`.
   - Inputs: `base_url` (mặc định `https://luxustay.duckdns.org`), `grep` (mặc định `@public`), `project` (`chromium`), `allow_mutations` (mặc định `false`).
   - Nạp tùy chọn các biến `E2E_*` từ GitHub Secrets (bao gồm `E2E_INVOICE_EMAIL`, `E2E_EXPECT_SMTP_DELIVERY`, `E2E_CASHIER_ROLE`; thiếu fixture → `support.ts` tự đánh dấu `BLOCKED`, không hardcode mật khẩu).
   - Luôn upload **Playwright HTML Report** và **Traces / Test Results** (`if: always()`, `retention-days: 14`) từ `${{ runner.temp }}`.

---

## 3. Phân Bổ Tài Nguyên Container Trên Staging VPS

| Container | Image | Port nội bộ / Host | `mem_limit` | `cpus` | Logging rotation |
|---|---|---|:---:|:---:|---|
| `hotelsaas-caddy` | `caddy:2-alpine` | `80`, `443`, `443/udp` | `64 MB` | `0.15` | `20m × 5` |
| `hotelsaas-backend-api` | `ghcr.io/ginngo/hotel-saas-backend:<sha>` | expose `5000` | `384 MB` | `0.75` | `20m × 5` |
| `hotelsaas-frontend-spa` | `ghcr.io/ginngo/hotel-saas-frontend:<sha>` | expose `80` | `48 MB` | `0.15` | `20m × 5` |
| `hotelsaas-prometheus` | `prom/prometheus:v2.55.1` | `127.0.0.1:9090:9090` | `192 MB` | `0.25` | `10m × 3` |
| `hotelsaas-loki` | `grafana/loki:3.1.1` | `127.0.0.1:3100:3100` | `192 MB` | `0.25` | `10m × 3` |
| `hotelsaas-promtail` | `grafana/promtail:3.1.1` | internal | `64 MB` | `0.10` | `10m × 3` |
| `hotelsaas-grafana` | `grafana/grafana:11.2.0` | `127.0.0.1:3001:3000` | `160 MB` | `0.20` | `10m × 3` |
| **Tổng giới hạn App + PLG** | — | — | **`1,104 MB`** | **`1.85`** | — |

- **Tối ưu RAM .NET 10 trên VPS nhỏ:** `DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimitPercent=70`.
- **An toàn seeding:** `AllowCloudStartupDatabaseInit=true`, `SkipStartupDatabaseInit=false`, **`AllowCloudDevSeed=false`**, **`AllowStagingDevSeed=false`**.
- **Dashboard Grafana cấp sẵn:** `hotelsaas-ops-logs-vn.json` (mặc định trang chủ tiếng Việt) và `hotelsaas-sre-security-dashboard.json` (kèm `alert-rules.yml` Prometheus).

---

## 4. Tóm Tắt Multi-Stage Dockerfiles Thực Tế

- **Backend (`backend/Dockerfile`):**
  - Stage `build`: `mcr.microsoft.com/dotnet/sdk:10.0`, copy `HotelSaas.slnx` + 4 `.csproj`, `dotnet restore`, `dotnet publish -c Release -o /app/publish --no-restore`.
  - Stage `runtime`: `mcr.microsoft.com/dotnet/aspnet:10.0`, cài `curl` cho `HEALTHCHECK` (`http://localhost:5000/health`), chạy với non-root **`USER app`** (`UID 1654`), `EXPOSE 5000`.
- **Frontend (`frontend/Dockerfile`):**
  - Stage `build`: `node:22-alpine`, `npm ci --legacy-peer-deps`, `npm run build -- --configuration production`.
  - Stage `runtime`: `nginx:1.27-alpine`, copy `/app/dist/frontend/browser` → `/usr/share/nginx/html`, nạp `nginx.conf`, `HEALTHCHECK` (`wget -qO- http://localhost/health`), `EXPOSE 80`.

---

## 5. Chiến Lược Môi Trường & Quản Lý Bí Mật (Zero-Secrets Policy)

| Môi trường | Database | Dịch vụ phụ trợ | URL |
|---|---|---|---|
| **Local Dev** (`docker/docker-compose.yml`) | `postgres:17-alpine` (`localhost:5435`) | Redis 7 (`6381`), pgAdmin (`5050`), Seq (`5341`/`5342`) | `http://localhost:4200` (API `:5000`) |
| **CI Runner** (`ci.yml` / `cd-vps.yml`) | Ephemeral `postgres:17-alpine` (`localhost:5432`) | Không mở ra Internet | Runner nội bộ |
| **Staging VPS** (`deploy/docker-compose.staging.yml`) | PostgreSQL 17 (`STAGING_DB_CONNECTION`) | Caddy 2 + PLG Stack (`/grafana/`) | `https://luxustay.duckdns.org` |

### Danh Mục Biến Môi Trường Nhạy Cảm (Chỉ Truyền Qua Secrets / `.env` Trên Host — Không Commit Git)

| Nhóm | Tên biến / tệp | Cơ chế bảo vệ |
|---|---|---|
| Database & JWT | `STAGING_DB_CONNECTION`, `JWT_SECRET_KEY` | `/opt/hotel-saas/.env` (`chmod 600`); script `vps-rolling-update.sh` từ chối & tự xoay khóa nếu phát hiện placeholder dev |
| Thanh toán SePay | `SEPAY_API_KEY`, `SEPAY_PLATFORM_BANK_NAME`, `SEPAY_PLATFORM_ACCOUNT`, `SEPAY_PLATFORM_ACCOUNT_HOLDER`, `SEPAY_OVERRIDE_AMOUNT_VND` (mặc định `2000` ở Staging) | GitHub Secrets → SSH env → VPS `.env` (khóa riêng từng chi nhánh lưu tại `PrintTemplateConfig.SepayApiKey`) |
| AI (Gemini) | `GEMINI_API_KEY`, `GEMINI_MODEL` (**`gemini-3.5-flash-lite`**) | Tùy chọn; nếu bỏ trống hoặc dịch vụ ngoài lỗi, hệ thống hạ cấp an toàn sang `rule-fallback` |
| Email PDF (SMTP) | `SMTP_HOST` (`smtp.gmail.com`), `SMTP_PORT` (`587`), `SMTP_USERNAME`, `SMTP_PASSWORD` | GitHub Secrets → VPS `.env`, phục vụ email xác thực & đính kèm PDF hóa đơn có mã QR |
| Firebase Admin & JWKS | `/opt/hotel-saas/secrets/firebase-adminsdk.json` (`chmod 0400`, `FIREBASE_CONFIG_PATH`), `Firebase:ProjectId` | Volume host mount read-only (`:ro`) vào container backend (`UID 1654`); tự động dùng cơ chế dự phòng xác minh chữ ký **RS256 JWKS** (`FirebaseAuthService`) khi chạy không có tệp khóa dịch vụ và trả `503` rõ ràng nếu cấu hình rỗng |
| Observability | `METRICS_API_KEY` (đồng bộ ra `/etc/hotelsaas/metrics_api_key`), `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD` | Không có password mặc định cho Grafana (`:?required` trong compose) |
| Playwright E2E | `E2E_*` (`E2E_OWNER_*`, `E2E_RECEPTIONIST_*`, `E2E_CASHIER_ROLE`, `E2E_INVOICE_EMAIL`, `E2E_EXPECT_SMTP_DELIVERY`, `E2E_SEPAY_*`, ...) | GitHub Secrets tùy chọn cho `playwright-e2e.yml` |
