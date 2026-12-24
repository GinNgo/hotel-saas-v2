# Week 8 Playwright E2E Checks

Run from `frontend`: `npm run e2e` (all 12 flows: 10 core flows + 2 Housekeeping SignalR / Guest CRM UI flows) or `npm run e2e:public` (public discovery, property detail, and read-only VietQR/SePay checks).
Install Chromium once with `npx playwright install chromium`.

Set `BASE_URL` (or `PLAYWRIGHT_BASE_URL`) to an approved test deployment (default `http://localhost:4200`, or Staging `https://luxustay.duckdns.org`).
For an isolated local API, set `E2E_START_LOCAL_SERVER=true`, `BASE_URL=http://127.0.0.1:4200` and `BACKEND_API_URL=http://127.0.0.1:5283` before running `npm run e2e`. Playwright launches Angular with the repository proxy, including WebSocket upgrades on `/hubs`. Start the API separately and leave the frontend port free. For an existing deployment, leave the flag off and ensure its proxy forwards WebSocket upgrades.
Flow 05 runs with Remember Me both off and on. The login helper verifies that both credentials are stored exclusively in the chosen browser storage.
No HTTP responses are mocked. Missing mutation fixtures are reported as **skipped/BLOCKED**, never passed.

Supply credentials through process environment or an untracked local configuration; never commit secrets.

| Flow | Required Configuration |
|---|---|
| 01–02 discovery/detail | Published property inventory; `/api/locations/provinces` returns 34 entries; `app-booking-filter-bar` present |
| 03 promotion/hold | `E2E_ALLOW_MUTATIONS=true`, `E2E_GUEST_EMAIL`, `E2E_GUEST_PASSWORD`, `E2E_GUEST_NAME`, `E2E_GUEST_PHONE`, `E2E_HOLD_URL`, `E2E_PROMO_CODE` |
| 04 VietQR / SePay | Read-only security & route compatibility (`/api/webhooks/sepay` 401 checks + `/booking/vnpay-return`) run automatically under `@public`. Full webhook HMAC-SHA256 / Apikey confirmation & `/booking/status/:token` require disposable test vars: `E2E_ALLOW_MUTATIONS=true`, `E2E_SEPAY_API_KEY`, `E2E_SEPAY_ACCOUNT`, `E2E_SEPAY_RESERVATION_CODE`, `E2E_SEPAY_LOOKUP_TOKEN`, `E2E_SEPAY_AMOUNT` |
| 05 Owner HQ & invalid session | `E2E_OWNER_EMAIL`, `E2E_OWNER_PASSWORD` (with tenant-wide HQ access) |
| 06 walk-in/check-in/out | `E2E_ALLOW_MUTATIONS=true`, `E2E_RECEPTIONIST_EMAIL`, `E2E_RECEPTIONIST_PASSWORD` |
| 07 housekeeping | `E2E_ALLOW_MUTATIONS=true`, `E2E_HOUSEKEEPER_EMAIL`, `E2E_HOUSEKEEPER_PASSWORD`, `E2E_HOUSEKEEPING_ROOM` |
| 08 refund D23 | `E2E_ALLOW_MUTATIONS=true`, `E2E_MANAGER_EMAIL`, `E2E_MANAGER_PASSWORD`, `E2E_REFUND_BOOKING_CODE` (disposable pending D23 request; never touch `RES-PDWVMU` on Staging) |
| 09 SuperAdmin & guard | `E2E_SUPERADMIN_EMAIL`, `E2E_SUPERADMIN_PASSWORD` (optional `E2E_RECEPTIONIST_*` for `/forbidden` check) |
| 10 cross-branch security | `E2E_RECEPTIONIST_*`, `E2E_PROPERTY_ID`, `E2E_FORBIDDEN_PROPERTY_ID` |
| 11 HK 2-browser realtime | `E2E_ALLOW_MUTATIONS=true`, `E2E_MANAGER_*` (or `E2E_HK_REALTIME_ROLE`), `E2E_RECEPTIONIST_*`, `E2E_REALTIME_CHECKOUT_CODE`, `E2E_REALTIME_ROOM_NUMBER` |
| 12 Guest CRM UI | `E2E_ALLOW_MUTATIONS=true`, `E2E_RECEPTIONIST_*`, `E2E_CRM_PHONELESS_EMAIL` |

Screenshots, traces, and HTML reports go to OS temp directories (`hotelsaas-week8-playwright`, `hotelsaas-week8-playwright-report`) — never commit session artifacts into Git.
Type check: `npx tsc --ignoreConfig --noEmit --strict --types node --target ES2022 --module nodenext --moduleResolution nodenext --skipLibCheck playwright.config.ts e2e/support.ts e2e/core-flows.spec.ts e2e/housekeeping-crm.spec.ts`.
