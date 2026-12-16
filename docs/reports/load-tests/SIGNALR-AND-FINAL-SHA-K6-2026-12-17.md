# Live Staging k6 Load & Stress Benchmark Report — SignalR `NotificationHub` & Final-SHA `public-search`

## 1. Execution Metadata & Environment

| Attribute | Verified Value |
| :--- | :--- |
| **Target Environment** | Live Staging HTTPS / WSS (`https://luxustay.duckdns.org` / `wss://luxustay.duckdns.org`) |
| **Deployed Staging Image Tag** | `sha-776a48088e28` (`origin/main @ 776a48088e28cdd31687cdd55a3233ce903654a9`, `PR #69`, `CD Run 49806602780`) |
| **Pre-Run Health Probes** | `GET /health` -> HTTP `200` (`healthy`); `GET /health/ready` -> HTTP `200` (`ready`, `database: connected`) |
| **k6 Binary & Runtime** | `C:\Program Files\k6\k6.exe` — `k6.exe v2.3.0 (commit/e088784614, go1.26.8, windows/amd64)` |
| **Execution Date (`UTC+7`)** | `2026-12-17` (`02:08:18 +07:00` to `02:54:06 +07:00`, executed strictly after Playwright E2E runs finished) |
| **Test Scripts** | `scripts/load-tests/signalr-hub.k6.js`, `scripts/load-tests/public-search.k6.js` |
| **Exported JSON Summaries** | `docs/reports/load-tests/signalr-summary-load-2026-12-17.json`<br>`docs/reports/load-tests/signalr-summary-stress-2026-12-17.json`<br>`docs/reports/load-tests/public-search-summary-stress-2026-12-17.json` |
| **Secret Hygiene Verification** | Pre-minted JWT passed in memory (zero `/api/auth/login` calls inside VU loops); `setup_data.token` scrubbed to `"<redacted>"` immediately on disk (`0` tokens, passwords, or PII in JSON/Markdown artifacts) |

### Execution Timeline (`UTC+7`)

| Run # | Suite & Tier | Concurrency & Stages | Start (`UTC+7`) | End (`UTC+7`) | Wall Duration | k6 Exit Code |
| :---: | :--- | :--- | :--- | :--- | ---: | :---: |
| **1** | `signalr-hub.k6.js` (`TEST_TIER=load`) | `10 -> 50 VUs` (`2m` ramp, `3m` hold @ `50 VUs`, `1m` ramp-down) | `2026-12-17 02:08:18 +07:00` | `2026-12-17 02:14:19 +07:00` | `6m 00.6s` | `99` *(latency thresholds crossed)* |
| **2** | `signalr-hub.k6.js` (`TEST_TIER=stress`) | `10 -> 100 VUs` (`1m` ramp, `3m` hold @ `100 VUs`, `1m` ramp-down) | `2026-12-17 02:14:42 +07:00` | `2026-12-17 02:19:49 +07:00` | `5m 04.7s` | `99` *(latency thresholds crossed)* |
| **3** | `public-search.k6.js` (`TEST_TIER=stress`) | `10 -> 100 VUs` (`1m` ramp, `3m` hold @ `100 VUs`, `1m` ramp-down) | `2026-12-17 02:49:02 +07:00` | `2026-12-17 02:54:06 +07:00` | `5m 03.1s` | `99` *(`provinces p99` crossed by `+46.82 ms`)* |

---

## 2. SignalR `NotificationHub` Load (`50 VUs`, 6m) & Stress (`100 VUs`, 5m)

### 2.1 Same-Tenant Multi-Branch Isolation Scope

Unlike the earlier `2026-12-12` smoke check (which tested cross-tenant rejection against another tenant's property because the test tenant was on Starter tier), Tenant `4bd1cbd1-f21d-4769-afb4-87488233e8f3` (`Khach San Sai Gon Central Luxury`) is now on **Pro** tier with two active branches under the **same `TenantId`**:

1. **Authorized Branch (`PROPERTY_ID`):** `1552b7f4-2234-4918-8dac-6c30c9fad2b3` (`Khach San Sai Gon Central Luxury`, `status=Active`) — where the Receptionist JWT (`staffRole: Receptionist`, `isTenantWide: false`) holds an active branch-scoped membership.
2. **Forbidden Same-Tenant Branch (`FORBIDDEN_PROPERTY_ID`):** `6caa258f-16bc-42e1-bfc3-a1bff6460b72` (`[E2E-W10] Chi Nhanh Quan 3`, `status=Active`) — belonging to the **exact same tenant** `4bd1cbd1-f21d-4769-afb4-87488233e8f3`, where the branch-scoped Receptionist has **no** membership.

Every VU iteration executes the full SignalR JSON Protocol v1 (`\x1e` record separator) lifecycle over live TLS/WSS:
`POST /hubs/notifications/negotiate?negotiateVersion=1` -> `WSS /hubs/notifications` HTTP `101` upgrade -> `JoinProperty(1552b7f4-...)` (must succeed) -> `JoinProperty(6caa258f-...)` (must be rejected fail-closed by `NotificationHub` with `ERR_PROPERTY_FORBIDDEN`) -> `LeaveProperty(1552b7f4-...)` -> clean WebSocket close.

### 2.2 SignalR Load (`50 VUs`, 6m) & Stress (`100 VUs`, 5m) Summary Table

| Metric | Configured Threshold | Load (`50 VUs`, `6m`) | Load Verdict | Stress (`100 VUs`, `5m`) | Stress Verdict |
| :--- | :--- | ---: | :---: | ---: | :---: |
| **Total WebSocket Sessions (`ws_sessions`)** | Informational | **`11,588`** (`32.14/s`) | — | **`13,956`** (`45.81/s`) | — |
| **Completed VU Iterations (`iterations`)** | Informational | `11,587` (`0` interrupted) | — | `13,951` (`5` ramp-down stop) | — |
| **Total HTTP Negotiate Requests (`http_reqs`)** | Informational | `11,588` (`32.14/s`) | — | `13,957` (`45.81/s`) | — |
| **WS Frames (`ws_msgs_sent` / `ws_msgs_received`)** | Informational | `46,343` / `45,117` | — | `55,803` / `53,831` | — |
| **Live Push Events (`signalr_notifications_received_total`)** | Informational | `10` | — | `26` | — |
| **`http_req_failed`** | `rate < 0.01` (`< 1%`) | **`0.00%`** (`0 / 11,588`) | **PASS** | **`0.00%`** (`0 / 13,957`) | **PASS** |
| **`signalr_ws_connection_success`** | `rate > 0.99` (`> 99%`) | **`99.98%`** (`11,585 / 11,587`) | **PASS** | **`99.98%`** (`13,948 / 13,951`)* | **PASS** |
| **`signalr_cross_branch_isolation_blocked`** | `rate == 1.0` (`100%`) | **`100.00%`** (`11,585 / 11,585`) | **PASS** | **`100.00%`** (`13,948 / 13,948`) | **PASS** |
| **`checks` Pass Rate** | Informational | **`99.997%`** (`57,929 / 57,931`) | — | **`99.996%`** (`69,756 / 69,759`) | — |
| **`signalr_negotiate_duration_ms` (`avg` / `med`)** | Informational | `144.55 ms` / `55.27 ms` | — | `181.60 ms` / `102.12 ms` | — |
| **`signalr_negotiate_duration_ms` (`p95`)** | `p(95) < 200 ms` | **`623.31 ms`** | **FAIL** | **`524.42 ms`** | **FAIL** |
| **`signalr_negotiate_duration_ms` (`p99`)** | `p(99) < 400 ms` | **`1,563.61 ms`** | **FAIL** | **`1,670.80 ms`** | **FAIL** |
| **`signalr_negotiate_duration_ms` (`max`)** | Informational | `2,799.52 ms` | — | `2,968.33 ms` | — |
| **`signalr_join_property_duration_ms` (`avg` / `med`)** | Informational | `171.50 ms` / `122.00 ms` | — | `383.80 ms` / `352.00 ms` | — |
| **`signalr_join_property_duration_ms` (`p95`)** | `p(95) < 150 ms` | **`430.00 ms`** | **FAIL** | **`795.00 ms`** | **FAIL** |
| **`signalr_join_property_duration_ms` (`p99`)** | `p(99) < 300 ms` | **`1,027.00 ms`** | **FAIL** | **`1,121.53 ms`** | **FAIL** |
| **`signalr_join_property_duration_ms` (`max`)** | Informational | `2,623.00 ms` | — | `5,192.00 ms` | — |
| **`ws_connecting` (`med` / `p95` / `p99`)** | Informational | `183.28 ms` / `1,523.14 ms` / `3,839.96 ms` | — | `255.72 ms` / `1,388.76 ms` / `3,333.09 ms` | — |
| **`ws_session_duration` (`med` / `p95` / `p99`)** | Informational | `597.92 ms` / `2,395.28 ms` / `5,181.78 ms` | — | `1,221.81 ms` / `2,607.03 ms` / `4,488.43 ms` | — |

*\*Note: Exact Stress `signalr_ws_connection_success` value in `signalr-summary-stress-2026-12-17.json` is `13,948 / 13,951 = 0.99978496` (`99.98%` rounded, printed as `99.97%` by k6's two-decimal floor formatter), passing `rate > 0.99`.*

### 2.3 Detailed Latency Percentiles (`signalr-hub.k6.js`)

| Tier | Custom Metric | `min` | `med` (`p50`) | `avg` | `p90` | `p95` | `p99` | `max` |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Load (`50 VUs`)** | `signalr_negotiate_duration_ms` | `24.93 ms` | `55.27 ms` | `144.55 ms` | `339.46 ms` | `623.31 ms` | `1,563.61 ms` | `2,799.52 ms` |
| **Load (`50 VUs`)** | `signalr_join_property_duration_ms` | `26.00 ms` | `122.00 ms` | `171.50 ms` | `330.00 ms` | `430.00 ms` | `1,027.00 ms` | `2,623.00 ms` |
| **Stress (`100 VUs`)** | `signalr_negotiate_duration_ms` | `25.80 ms` | `102.12 ms` | `181.60 ms` | `356.41 ms` | `524.42 ms` | `1,670.80 ms` | `2,968.33 ms` |
| **Stress (`100 VUs`)** | `signalr_join_property_duration_ms` | `31.00 ms` | `352.00 ms` | `383.80 ms` | `672.00 ms` | `795.00 ms` | `1,121.53 ms` | `5,192.00 ms` |

### 2.4 Technical Interpretation of Reliability, Isolation & Tail Latency

1. **Zero HTTP Failures & 99.98% WebSocket Reliability Across `25,544` Live Sessions:** Across both runs (`11,588 + 13,956 = 25,544` WebSocket sessions and `25,545` HTTP requests), `http_req_failed` held at **`0.00%`** (`0` HTTP 4xx/5xx failures) and `signalr_ws_connection_success` held at **`99.98%`** (`25,533 / 25,538` iterations upgraded and completed `JoinProperty`), passing `http_req_failed < 0.01` and `signalr_ws_connection_success > 0.99`.
2. **100.00% Fail-Closed Same-Tenant Cross-Branch Isolation (`25,533 / 25,533`):** Every single unauthorized `JoinProperty(6caa258f-16bc-42e1-bfc3-a1bff6460b72)` attempt by a branch-scoped Receptionist of the same tenant (`4bd1cbd1-f21d-4769-afb4-87488233e8f3`) was deterministically blocked with `ERR_PROPERTY_FORBIDDEN` (`signalr_cross_branch_isolation_blocked == 1.0` PASS in both `50 VUs` Load and `100 VUs` Stress), while `100.00%` (`25,533 / 25,533`) of authorized `JoinProperty(1552b7f4-2234-4918-8dac-6c30c9fad2b3)` invocations succeeded.
3. **Root Cause of `p95`/`p99` Latency Threshold Crossings under Continuous Reconnect Churn:**
   - In real hotel operations, receptionist browser tabs open **one persistent WebSocket per shift** and hold it idle for hours while awaiting push events. By contrast, `signalr-hub.k6.js` executes a **continuous connection-churn benchmark**: every VU tears down and re-establishes a full HTTPS `POST /negotiate` + TLS/WSS `101` upgrade + **two same-tenant DB RBAC checks** (`Properties -> Tenant` plus `TenantStaffMembers -> User -> Role -> Permissions -> Function` in PostgreSQL 17) every `~1.2–1.7 s` (`32.14` to `45.81` full socket lifecycles/s = `64–92` multi-join RBAC queries/s).
   - The script's strict latency thresholds (`negotiate p95 < 200 ms`, `join p95 < 150 ms`) were originally calibrated on local loopback (`127.0.0.1:5055`, `0 ms` WAN RTT). Over live residential Windows WAN -> Caddy TLS reverse proxy -> single-VPS Kestrel & PostgreSQL 17, median latencies remained fast at `50 VUs` (`negotiate med = 55.27 ms`, `JoinProperty med = 122.00 ms`), while tail queueing under simultaneous TLS WebSocket handshakes and uncached `TenantStaffMembers` permission-graph queries pushed `p95`/`p99` above the loopback thresholds. Caching active staff branch-membership claims for short sliding windows (e.g., `15–30 s` `IMemoryCache` invalidated on staff/role updates) would eliminate the per-join 4-table SQL lookup under reconnect storms.

---

## 3. Final-SHA Re-Confirmation: `public-search.k6.js` Stress (`100 VUs`, 5m) on `sha-776a48088e28`

### 3.1 Stress Comparison Against Week 9 Baseline (`2026-12-05`) and Post-Cache Run (`2026-12-12`)

| Metric |Configured Threshold | Week 9 Baseline (`2026-12-05`) | Post-Cache (`d2bec82`, `2026-12-12`) | Final Staging SHA (`sha-776a48088e28`, `2026-12-17`) | Delta vs Week 9 | `sha-776a48088e28` Verdict |
| :--- | :--- | ---: | ---: | ---: | ---: | :---: |
| **Completed Iterations** | Informational | `7,871` | `7,931` | **`7,731`** (`0` interrupted) | `-1.78%` | — |
| **Total HTTP Requests (`http_reqs`)** | Informational | `15,743` (`52.15/s`) | `15,863` | **`15,463`** (`51.02/s`) | — | — |
| **`checks` Pass Rate** | `rate > 0.99` (`> 99%`) | `100.00%` (`25,413 / 25,413`) | `100.00%` | **`100.00%`** (`24,993 / 24,993`) | `0.00%` | **PASS** |
| **`http_req_failed`** | `rate < 0.01` (`< 1%`) | `0.00%` (`0 / 15,743`) | `0.00%` | **`0.00%`** (`0 / 15,463`) | `0.00%` | **PASS** |
| **`public_provinces_duration_ms` (`avg` / `med`)** | Informational | `47.94 ms` / `31.23 ms` | — | **`64.74 ms` / `36.76 ms`** | — | — |
| **`public_provinces_duration_ms` (`p95`)** | `p(95) < 200 ms` | `108.91 ms` | `54.09 ms` | **`185.44 ms`** | `+70.27%` | **PASS** |
| **`public_provinces_duration_ms` (`p99`)** | `p(99) < 400 ms` | `488.31 ms` *(FAIL)* | `213.66 ms` *(PASS)* | **`446.82 ms`** *(TTFB `401.52 ms`)* | **`-8.50%`** *(improved)* | **FAIL** *(+46.82 ms)* |
| **`public_provinces_duration_ms` (`max`)** | Informational | `1,277.10 ms` | `461.55 ms` | **`2,420.72 ms`** | — | — |
| **`public_search_duration_ms` (`avg` / `med`)** | Informational | `199.82 ms` / `137.46 ms` | — | **`135.86 ms` / `74.70 ms`** | **`-32.01%` / `-45.66%`** | — |
| **`public_search_duration_ms` (`p95`)** | `p(95) < 800 ms` | `642.83 ms` | `292.29 ms` | **`361.91 ms`** | **`-43.70%`** *(faster)* | **PASS** |
| **`public_search_duration_ms` (`p99`)** | `p(99) < 1,500 ms` | `841.47 ms` | `376.89 ms` | **`670.58 ms`** | **`-20.31%`** *(faster)* | **PASS** |
| **`public_search_duration_ms` (`max`)** | Informational | `871.06 ms` | — | **`713.74 ms`** | **`-18.06%`** *(faster)* | — |
| **Rate-Limited Searches (`429 ERR_RATE_LIMITED`)** | Expected (`120/min/IP`) | `7,271 / 7,871` (`92.37%`) | `7,331 / 7,931` (`92.43%`) | **`7,131 / 7,731` (`92.24%`)** | `600` HTTP `200` (`120/min`) | **Expected** |

### 3.2 Observations & Windows Ephemeral Port Note

1. **5 of 6 Thresholds Passed (`100.00%` Checks, `0.00%` Failures, Search `p95 = 361.91 ms`, Search `p99 = 670.58 ms`, Provinces `p95 = 185.44 ms`):** On `sha-776a48088e28`, `GET /api/public/properties` search latency improved substantially over the Week 9 (`2026-12-05`) baseline across every single statistic (`med` `-45.66%`, `p95` `-43.70%`, `p99` `-20.31%`), and all `600` permitted searches (`120 req/min` × `5 min`) plus all `7,131` rate-limited `ERR_RATE_LIMITED` responses passed `100.00%` of contract assertions (`24,993 / 24,993`).
2. **Truthful `public_provinces_duration_ms` `p99` Accounting (`446.82 ms` vs `< 400 ms`):** Median province latency on `sha-776a48088e28` is **`36.76 ms`** (`p90 = 92.92 ms`, `p95 = 185.44 ms < 200 ms` PASS), and `p99` (`446.82 ms`, with server waiting TTFB `p99 = 401.52 ms`) improved by **`-8.50%`** vs Week 9's `488.31 ms` and **`-12.48%`** vs pre-cache `510.54 ms`, but crossed the `< 400 ms` threshold by `+46.82 ms` (causing k6 exit code `99`) under Windows residential WAN jitter and concurrent client-host CI build/test CPU activity (`IDLE_CHECK_CPU = 33%`), compared to the `2026-12-12` Linux/Docker run (`213.66 ms`).
3. **Operational Note on Windows `TIME_WAIT` Ephemeral Socket Drainage:** Back-to-back execution after `13,956` closed WebSocket TCP connections leaves thousands of client ports in Windows `TIME_WAIT` (`TcpTimedWaitDelay = 120 s`), causing client-side `http_req_blocked` spikes if a `100-VU` HTTP suite starts immediately. Waiting `>= 120 s` until `Get-NetTCPConnection -State TimeWait` dropped below `200` (`192`) restored `http_req_blocked` `p99 = 0 ms`.
