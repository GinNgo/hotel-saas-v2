# Public Search Load Test — 2026-12-05

## Run setup

- **Target:** Staging (`https://luxustay.duckdns.org`)
- **Scenario:** `load`, ramping to 50 VUs, holding, then ramping down (about 6 minutes)
- **Script:** `scripts/load-tests/public-search.k6.js`
- **k6:** `v2.4.0` (Linux amd64)
- **AI smart-search:** disabled
- **Summary:** `public-search-summary-load-2026-12-05.json`

## Results

| Measure | Result |
|---|---:|
| Maximum VUs | 50 |
| Completed iterations | 4,580 |
| HTTP requests | 9,161 (25.28 req/s) |
| Province requests | 4,580; all returned 200 and passed the 34-province check |
| Property search requests | 4,580 total: 720 returned 200, 3,860 returned 429 (`ERR_RATE_LIMITED`) |
| k6 checks | 15,900 passed, 0 failed |
| HTTP failure rate | 0 |
| Province latency | avg 40.62 ms; p95 79.86 ms; max 619.45 ms |
| Successful property search latency | avg 64.61 ms; p95 114.79 ms; max 699.26 ms |

The property search endpoint is rate-limited to 120 requests per minute per client IP. All VUs share the load generator's IP; the 720 successful property requests over the six-minute run match that limit, with the remaining requests correctly rejected. This run therefore measures the rate-limited Staging path, not uncapped search capacity.

## Threshold result

All configured thresholds passed for this run: checks were 100%, HTTP failure rate was 0%, and the exported threshold statuses were satisfied. The separate 100-VU stress run and its p99 province-latency failure are recorded in `PUBLIC-SEARCH-STRESS-2026-12-05.md`.
