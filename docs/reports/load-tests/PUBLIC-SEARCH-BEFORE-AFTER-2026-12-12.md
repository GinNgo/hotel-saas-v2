# Public Search Stress Test — Before and After Province Response Optimization

## Test setup

| Item | Details |
| :--- | :--- |
| Target | Staging: `https://luxustay.duckdns.org` |
| Script | `scripts/load-tests/public-search.k6.js` |
| Profiles | `load` — up to 50 VUs, approximately 6 minutes; `stress` — up to 100 VUs, approximately 5 minutes |
| AI setting for load/stress profiles | Disabled; AI was tested separately in smoke |
| Before run | 2026-12-12; before deployment of the optimization. Exact Staging commit was not captured. |
| After runs | 2026-12-12; load and stress profiles after deploying commit `d2bec821d5eaedef2a4f9833951ddde2e0ccc93c` |
| Deployment evidence | [CD workflow run 48937792111](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48937792111), all jobs succeeded |
| k6 runtime | Docker image `grafana/k6:latest`; exact k6 version was not captured in the terminal output |

The after-run time and raw k6 summary artifact were not recorded. Results below were transcribed from the terminal summaries.

## Stress results: before and after

| Metric | Before | After | Threshold | After result |
| :--- | ---: | ---: | ---: | :---: |
| Provinces API p95 | 265.52 ms | **54.09 ms** | `< 200 ms` | Pass |
| Provinces API p99 | 510.54 ms | **213.66 ms** | `< 400 ms` | Pass |
| Provinces API max | 6.37 s | **461.55 ms** | — | Improved |
| Property search p95 | 257.47 ms | 292.29 ms | `< 800 ms` | Pass |
| Property search p99 | 462.05 ms | 376.89 ms | `< 1,500 ms` | Pass |
| HTTP failure rate | 0.00% | 0.00% | `< 1%` | Pass |
| Checks passed | 100.00% | 100.00% | `> 99%` | Pass |
| Completed iterations | 7,827 | 7,931 | — | — |
| HTTP requests | 15,655 | 15,863 | — | — |
| Search rate-limited responses | 7,227 / 7,827 (92.33%) | 7,331 / 7,931 (92.43%) | Tracked separately | Expected under shared-IP rate limit |

The provinces API p95 decreased by approximately **79.6%** and p99 by approximately **58.2%**. Its maximum observed latency decreased from 6.37 seconds to 461.55 ms. All configured thresholds passed in the after run.

## Load profile after optimization

The 50-VU load profile was run after deploying the same commit. A pre-optimization load summary was not included in this comparison.

| Metric | Result | Threshold | Outcome |
| :--- | ---: | ---: | :---: |
| Provinces API p95 | 112.98 ms | `< 200 ms` | Pass |
| Provinces API p99 | 299.43 ms | `< 400 ms` | Pass |
| Provinces API max | 872.61 ms | — | — |
| Property search p95 | 106.47 ms | `< 800 ms` | Pass |
| Property search p99 | 401.60 ms | `< 1,500 ms` | Pass |
| HTTP failure rate | 0.00% | `< 1%` | Pass |
| Checks passed | 100.00% | `> 99%` | Pass |
| Completed iterations | 4,576 | — | — |
| HTTP requests | 9,153 | — | — |
| Search rate-limited responses | 3,856 / 4,576 (84.26%) | Tracked separately | Expected under shared-IP rate limit |

All configured thresholds passed for the 50-VU load profile. The maximum province request took 872.61 ms, while the profile's p95 and p99 remained within their configured thresholds.

## AI Smart Search smoke after optimization

| Item | Result |
| :--- | :--- |
| Profile | `smoke`, 5 VUs for 30 seconds |
| `AI_SMART_SEARCH` | `true`; at most one AI request per VU |
| AI requests | 5 |
| AI Smart Search HTTP 200 and response-shape checks | Passed |
| AI rate-limited responses | 0 / 5 |
| AI response latency | avg 1.24 s; min 1.08 s; median 1.21 s; max 1.40 s; p95 1.40 s |
| Overall checks | 315 / 315 passed |
| HTTP failure rate | 0.00% |

The AI smoke confirms the endpoint returned HTTP 200 with a property list for all five calls. The script does not currently report fallback state or provider quota usage, so these results do not confirm whether Gemini handled every response or how much provider quota was consumed. The five-call sample is a smoke check, not an AI load test.

## Finance acceptance on Staging — partial

### Invoice PDF export

| Item | Result |
| :--- | :--- |
| Target | Staging: `https://luxustay.duckdns.org` |
| Invoice | `INV-20261211-RES-65KMN7` (`RES-65KMN7`) |
| Reservation status / invoice status | Checked out / issued |
| Expected and PDF total | 1,040,000 VND / 1,040,000 VND |
| Export response | HTTP 200; `application/pdf`; 37,695 bytes; one A4 page |
| PDF opens and text is readable | Pass |
| QR code present and readable | **Fail** — no QR code appears on the rendered invoice |
| Other data issue | Property tax code is shown as “Chưa cập nhật” |
| Screenshot evidence | `docs/reports/evidence/week10/finance-invoice-qr-missing.png` |

The PDF is a valid, readable document and its invoice number and total match Staging data. The Week 10 acceptance criterion also requires a readable QR code, which this export does not satisfy. The exported PDF is available at `/tmp/finance-invoice-INV-20261211-RES-65KMN7.pdf` in the test environment.

### Invoice email

The invoice's stored recipient uses the reserved `example.test` domain, so the send-email API was called with the user's explicitly supplied Gmail test recipient (`n***@gmail.com`).

| Check | Result |
| :--- | :--- |
| API | `POST /api/invoices/send-email` |
| HTTP response | 200; `success: true` |
| `sent` | `true` |
| `hasPdfAttachment` | `true` |
| Invoice | `INV-20261211-RES-65KMN7` |
| Actual inbox receipt | Confirmed by the user's Gmail screenshot; the message and attachment indicator are visible |
| Attachment opened | Confirmed by the user; PDF opens successfully |

The API reported a successful send with a PDF attachment, the user-provided screenshot confirms receipt in Gmail, and the user confirmed that the attached PDF opens. The PDF's lookup QR is still missing, as noted in the export results above.

## SignalR notification hub smoke on Staging

| Item | Result |
| :--- | :--- |
| Target | Staging: `https://luxustay.duckdns.org` |
| Script | `scripts/load-tests/signalr-hub.k6.js` |
| Profile | `smoke`, 5 VUs for 30 seconds |
| Scenario | Authenticated SignalR connections join an authorized property's notification group, then attempt to join a property in another tenant |
| WebSocket connections | 303 / 303 succeeded (100.00%) |
| Authorized `JoinProperty` | 303 / 303 succeeded |
| Cross-tenant join blocked | 303 / 303 (100.00%) |
| Negotiate latency | p95 41.46 ms; p99 116.15 ms (thresholds `< 200 ms` / `< 400 ms`) |
| `JoinProperty` latency | p95 95.89 ms; p99 191.14 ms (thresholds `< 150 ms` / `< 300 ms`) |
| HTTP request failures | 0 / 305 (0.00%) |
| Checks | 1,515 / 1,515 passed |

All configured SignalR smoke thresholds passed. The isolation check used a property from a different tenant, so this run verifies cross-tenant rejection. It does not establish same-tenant, cross-branch isolation or measure delivery of business notification events. An earlier attempt using the script's self-provisioning setup stopped before SignalR execution because the Staging Starter plan rejected creation of a second branch (`ERR_QUOTA_EXCEEDED`); the successful run used existing Staging account/property data.

## Interpretation and limits

- The after run was executed after the successful Staging deployment of commit `d2bec82` and is consistent with the serialized-response cache improving the provinces endpoint under this stress profile.
- These are two individual runs, not a controlled repeated benchmark. Staging load can vary; repeat the run to confirm the improvement is stable.
- About 92% of property searches returned HTTP 429 because all virtual users share the load generator's IP and the public API rate limit applies per IP. The script tracks these expected responses separately, so `http_req_failed: 0%` does not mean every search returned HTTP 200.
- This report covers Public Search load and stress after optimization, a before/after comparison for stress, AI Smart Search smoke, SignalR notification hub smoke, and partial invoice PDF/email acceptance. VietQR/SePay and VNPay payment scenarios are not covered here.
- Exact k6 version, after-run timestamp, and machine-readable summary artifacts were not captured.
