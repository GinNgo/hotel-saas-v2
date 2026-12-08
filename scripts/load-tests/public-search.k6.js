/**
 * ============================================================================
 * Hotel SaaS Platform v2 — Public OTA Search Load Test (k6)
 * ============================================================================
 * Simulates anonymous B2C guests searching for stays across the 34
 * standardized Vietnamese provinces:
 *   - GET /api/locations/provinces          (province picker, no rate limit)
 *   - GET /api/public/properties?...        (search, "public-api" rate limit)
 *   - POST /api/ai/smart-search             (optional, "ai-chat" rate limit)
 *
 * Rate limiting:
 *   /api/public/* is protected by the "public-api" fixed-window policy
 *   (RateLimiting:PublicApiPermitLimit, default 120 req / 60s per client IP).
 *   A single k6 host shares one IP, so HTTP 429 is expected under load.
 *   429 responses are tracked separately (public_search_rate_limited) and are
 *   NOT counted as failures. Latency thresholds only use HTTP 200 responses.
 *   To measure raw search capacity, temporarily raise
 *   RateLimiting__PublicApiPermitLimit on the target environment.
 *
 * Tiers (TEST_TIER / PROFILE):
 *   - smoke  : 5 VUs for 30s
 *   - load   : ramp 10 -> 50 VUs over 2m, hold 3m, ramp down 1m
 *   - stress : ramp to 100 VUs over 1m, hold 3m, ramp down 1m
 *
 * Optional env:
 *   BASE_URL     (default https://luxustay.duckdns.org)
 *   PAGE_SIZE    (default 12, matches the B2C explore grid)
 *   THINK_TIME_S (default 1, seconds between guest actions)
 *   AI_SMART_SEARCH (default false; when true, each VU calls AI search once)
 *   ALLOW_REMOTE_LOAD_TEST (must be true for remote HTTPS load/stress tiers)
 *
 * AI note: smart-search may call the configured AI provider. It is opt-in and
 * limited to one request per VU so load/stress runs do not call it every loop.
 * The endpoint has its own rate limit; HTTP 429 is measured separately.
 *
 * Run:
 *   k6 run -e TEST_TIER=smoke scripts/load-tests/public-search.k6.js
 *   k6 run -e TEST_TIER=load -e ALLOW_REMOTE_LOAD_TEST=true \
 *          scripts/load-tests/public-search.k6.js
 * ============================================================================
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const TEST_TIER = (__ENV.TEST_TIER || __ENV.PROFILE || 'smoke').trim().toLowerCase();
const BASE_URL = (__ENV.BASE_URL || 'https://luxustay.duckdns.org').replace(/\/+$/, '');
const PAGE_SIZE = Math.max(1, parseInt(__ENV.PAGE_SIZE || '12', 10) || 12);
const THINK_TIME_S = Math.max(0, parseFloat(__ENV.THINK_TIME_S || '1') || 0);
const AI_SMART_SEARCH = (__ENV.AI_SMART_SEARCH || 'false').trim().toLowerCase() === 'true';
const ALLOW_REMOTE_LOAD_TEST = (__ENV.ALLOW_REMOTE_LOAD_TEST || 'false').trim().toLowerCase() === 'true';
const EXPECTED_PROVINCE_COUNT = 34;

if (/^https:\/\//i.test(BASE_URL) && TEST_TIER !== 'smoke' && !ALLOW_REMOTE_LOAD_TEST) {
  throw new Error(
    'Remote HTTPS load/stress is disabled by default. Set ALLOW_REMOTE_LOAD_TEST=true to confirm.'
  );
}

function buildScenario(tier) {
  switch (tier) {
    case 'smoke':
      return {
        public_search_smoke: {
          executor: 'constant-vus',
          vus: 5,
          duration: '30s',
          gracefulStop: '5s',
        },
      };
    case 'load':
      return {
        public_search_load: {
          executor: 'ramping-vus',
          startVUs: 10,
          stages: [
            { duration: '2m', target: 50 },
            { duration: '3m', target: 50 },
            { duration: '1m', target: 0 },
          ],
          gracefulRampDown: '5s',
        },
      };
    case 'stress':
      return {
        public_search_stress: {
          executor: 'ramping-vus',
          startVUs: 10,
          stages: [
            { duration: '1m', target: 100 },
            { duration: '3m', target: 100 },
            { duration: '1m', target: 0 },
          ],
          gracefulRampDown: '5s',
        },
      };
    default:
      throw new Error(`Unsupported TEST_TIER='${tier}'. Expected 'smoke', 'load', or 'stress'.`);
  }
}

// 429 is an expected outcome of the public-api rate limiter, not a server failure.
http.setResponseCallback(http.expectedStatuses(200, 429));

const provincesDuration = new Trend('public_provinces_duration_ms', true);
const searchDuration = new Trend('public_search_duration_ms', true);
const searchRateLimited = new Rate('public_search_rate_limited');
const searchServerErrors = new Counter('public_search_server_errors_total');
const searchResultCount = new Trend('public_search_result_count');
const aiSearchDuration = new Trend('ai_smart_search_duration_ms', true);
const aiSearchRateLimited = new Rate('ai_smart_search_rate_limited');
const aiSearchServerErrors = new Counter('ai_smart_search_server_errors_total');

export const options = {
  scenarios: buildScenario(TEST_TIER),
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    public_provinces_duration_ms: ['p(95)<200', 'p(99)<400'],
    public_search_duration_ms: ['p(95)<800', 'p(99)<1500'],
  },
};

function isoDate(daysFromToday) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function extractList(res) {
  let body;
  try {
    body = res.json();
  } catch (_) {
    return null;
  }
  if (Array.isArray(body)) {
    return body;
  }
  if (body && Array.isArray(body.data)) {
    return body.data;
  }
  if (body && body.data && Array.isArray(body.data.items)) {
    return body.data.items;
  }
  return null;
}

function fetchProvinces(tag) {
  return http.get(`${BASE_URL}/api/locations/provinces`, {
    headers: { 'X-Correlation-Id': `k6-pub-${tag}-${Date.now()}` },
    tags: { endpoint: 'provinces' },
  });
}

export function setup() {
  const res = fetchProvinces('setup');
  if (res.status !== 200) {
    throw new Error(`GET /api/locations/provinces failed with HTTP ${res.status}: ${res.body}`);
  }
  const provinces = extractList(res) || [];
  const codes = provinces.map((p) => p && p.code).filter((c) => c !== undefined && c !== null).map(String);
  if (codes.length === 0) {
    throw new Error('GET /api/locations/provinces returned no province codes.');
  }
  if (codes.length !== EXPECTED_PROVINCE_COUNT) {
    console.warn(`Expected ${EXPECTED_PROVINCE_COUNT} provinces but received ${codes.length}.`);
  }
  return { provinceCodes: codes };
}

function buildSearchQuery(provinceCode) {
  const checkInOffset = randomInt(1, 30);
  const nights = randomInt(1, 3);
  const params = [
    `provinceCode=${encodeURIComponent(provinceCode)}`,
    `checkInDate=${isoDate(checkInOffset)}`,
    `checkOutDate=${isoDate(checkInOffset + nights)}`,
    `guests=${randomInt(1, 4)}`,
    'onlyPublished=true',
    'page=1',
    `pageSize=${PAGE_SIZE}`,
  ];
  // Roughly a third of guests also set a budget ceiling (VND per night).
  if (Math.random() < 0.33) {
    params.push(`maxPrice=${pick([500000, 1000000, 2000000, 5000000])}`);
  }
  return params.join('&');
}

function searchWithNaturalLanguage(correlationId) {
  return http.post(
    `${BASE_URL}/api/ai/smart-search`,
    JSON.stringify({ query: 'Khách sạn ở Đà Nẵng cho 2 người, giá dưới 2 triệu' }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Correlation-Id': correlationId,
      },
      tags: { endpoint: 'ai_smart_search' },
    }
  );
}

export default function (data) {
  const correlationId = `k6-pub-${__VU}-${__ITER}-${Date.now()}`;

  group('open province picker', function () {
    const res = fetchProvinces(`${__VU}-${__ITER}`);
    provincesDuration.add(res.timings.duration);
    check(res, {
      'provinces status is 200': (r) => r.status === 200,
      'provinces returns 34 entries': (r) => {
        const list = r.status === 200 ? extractList(r) : null;
        return Array.isArray(list) && list.length === EXPECTED_PROVINCE_COUNT;
      },
    });
  });

  sleep(THINK_TIME_S);

  group('search properties by province', function () {
    const provinceCode = pick(data.provinceCodes);
    const res = http.get(`${BASE_URL}/api/public/properties?${buildSearchQuery(provinceCode)}`, {
      headers: { 'X-Correlation-Id': correlationId },
      tags: { endpoint: 'public_properties' },
    });

    const rateLimited = res.status === 429;
    searchRateLimited.add(rateLimited);

    if (res.status >= 500) {
      searchServerErrors.add(1);
    }

    if (rateLimited) {
      check(res, {
        'rate-limited search returns ERR_RATE_LIMITED': (r) => {
          try {
            return r.json('errorCode') === 'ERR_RATE_LIMITED';
          } catch (_) {
            return false;
          }
        },
      });
      return;
    }

    searchDuration.add(res.timings.duration);
    const list = res.status === 200 ? extractList(res) : null;
    if (Array.isArray(list)) {
      searchResultCount.add(list.length);
    }
    check(res, {
      'search status is 200': (r) => r.status === 200,
      'search returns a property list': () => Array.isArray(list),
      'search respects pageSize': () => Array.isArray(list) && list.length <= PAGE_SIZE,
      'search exposes X-Total-Count': (r) => r.headers['X-Total-Count'] !== undefined || r.headers['x-total-count'] !== undefined,
    });
  });

  sleep(THINK_TIME_S);

  // Keep AI calls bounded: at most one optional smart-search request per VU.
  if (AI_SMART_SEARCH && __ITER === 0) {
    group('search properties with natural language', function () {
      const res = searchWithNaturalLanguage(`${correlationId}-ai`);
      const rateLimited = res.status === 429;
      aiSearchRateLimited.add(rateLimited);

      if (res.status >= 500) {
        aiSearchServerErrors.add(1);
      }

      if (rateLimited) {
        check(res, {
          'AI rate limit returns ERR_RATE_LIMITED': (r) => {
            try {
              return r.json('errorCode') === 'ERR_RATE_LIMITED';
            } catch (_) {
              return false;
            }
          },
        });
        return;
      }

      aiSearchDuration.add(res.timings.duration);
      let properties = null;
      let totalResults = null;
      if (res.status === 200) {
        try {
          properties = res.json('properties');
          totalResults = res.json('totalResults');
        } catch (_) {
          // The checks below report a malformed or non-JSON response.
        }
      }

      check(res, {
        'AI smart-search status is 200': (r) => r.status === 200,
        'AI smart-search returns a property list': () => Array.isArray(properties),
        'AI smart-search result count matches properties': () =>
          Array.isArray(properties) && totalResults === properties.length,
      });
    });
  }

  sleep(THINK_TIME_S);
}
