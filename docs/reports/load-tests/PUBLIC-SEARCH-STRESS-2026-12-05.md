# Public Search Stress Test — 2026-12-05

## Run setup

- **Target:** Staging (`https://luxustay.duckdns.org`)
- **Scenario:** `stress`, ramp to 100 VUs, hold, then ramp down (5 minutes)
- **Script:** `scripts/load-tests/public-search.k6.js`
- **k6:** `v2.4.0` (Linux amd64)
- **AI smart-search:** disabled
- **Summary:** `public-search-summary-stress-2026-12-05.json`
- **Completed iterations:** 7,871; 0 interrupted

## Results

| Measure | Result |
|---|---:|
| Maximum VUs | 100 |
| HTTP requests | 15,743 (52.15 req/s) |
| Checks | 25,413 passed, 0 failed |
| HTTP failure rate | 0% |
| Province endpoint latency | avg 47.93 ms; p95 108.91 ms; p99 488.31 ms; max 1.27 s |
| Successful property search latency | avg 199.81 ms; p95 642.83 ms; p99 841.47 ms; max 871.06 ms |
| Property search rate limit | 7,271 of 7,871 requests returned expected `429 ERR_RATE_LIMITED` (92.37%) |

## Outcome

**Threshold result: failed.** The province endpoint's p99 latency was `488.31 ms`, exceeding the configured `<400 ms` threshold. Other configured thresholds passed: province p95 `<200 ms`, property search p95 `<800 ms` and p99 `<1,500 ms`, checks `100%`, and HTTP failure rate `0%`. k6 exited with code `99` because of the province p99 threshold.

The public property endpoint allows 120 requests per minute per client IP. Since all VUs shared the load generator's IP, the 600 successful searches over five minutes match that limit; most remaining searches were correctly rate-limited. This measures the rate-limited Staging path rather than uncapped search capacity.
