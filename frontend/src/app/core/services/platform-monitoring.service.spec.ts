import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  (globalThis as Record<string, unknown>)['window'] = win;
  (globalThis as Record<string, unknown>)['document'] = win.document;
  (globalThis as Record<string, unknown>)['HTMLElement'] = win.HTMLElement;
  (globalThis as Record<string, unknown>)['customElements'] = win.customElements;
  (globalThis as Record<string, unknown>)['Node'] = win.Node;
  (globalThis as Record<string, unknown>)['MutationObserver'] = win.MutationObserver;
}

import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  PlatformMonitoringHealthDto,
  PlatformMonitoringOverviewDto,
  PlatformMonitoringService,
  PlatformMonitoringTraceResultDto
} from './platform-monitoring.service';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('PlatformMonitoringService', () => {
  let service: PlatformMonitoringService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlatformMonitoringService]
    });
    service = TestBed.inject(PlatformMonitoringService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('sends a fixed demo warning without user data and uses the assigned correlation ID', () => {
    let id = '';
    service.sendDemoEvent().subscribe(res => id = res.correlationId);
    const req = httpMock.expectOne('/api/platform/monitoring/client-errors');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      route: '/booking/lookup', errorCode: 'DEMO_BOOKING_LOOKUP', message: expect.stringMatching(/^\[DEMO\]/)
    });
    req.flush({ accepted: true, correlationId: 'cli-test' }, { status: 202, statusText: 'Accepted' });
    expect(id).toBe('cli-test');
  });

  it('fetches 5 infrastructure health cards and PLG stack status from GET /api/platform/monitoring/health', () => {
    let actual: PlatformMonitoringHealthDto | undefined;
    service.getHealth().subscribe(res => {
      actual = res;
    });

    const req = httpMock.expectOne('/api/platform/monitoring/health');
    expect(req.request.method).toBe('GET');
    req.flush({
      checkedAtUtc: '2026-12-17T10:00:00.000Z',
      overallStatus: 'healthy',
      services: [
        { key: 'postgres', name: 'PostgreSQL 17', status: 'healthy', latencyMs: 12, details: 'Connected' },
        { key: 'cache', name: 'Bộ nhớ đệm Cache', status: 'healthy', latencyMs: 1, details: 'IMemoryCache OK' },
        { key: 'firebase', name: 'Firebase Admin', status: 'healthy', latencyMs: 3, details: 'Configured' },
        { key: 'smtp', name: 'Gmail SMTP', status: 'healthy', latencyMs: 4, details: 'smtp.gmail.com:587' },
        { key: 'sepay', name: 'SePay Webhook', status: 'healthy', latencyMs: 6, details: '3 tx / 24h' }
      ],
      observabilityStack: {
        checkedAtUtc: '2026-12-17T10:00:00.000Z',
        settings: {
          minimumLogLevel: 'Information',
          metricsExportEnabled: true,
          structuredRequestLoggingEnabled: true,
          payloadLoggingEnabled: false,
          lokiConfigured: true,
          prometheusConfigured: true,
          grafanaConfigured: true
        },
        services: [
          { name: 'Loki', status: 'up', latencyMs: 5, details: 'Ready' },
          { name: 'Prometheus', status: 'up', latencyMs: 4, details: 'Up' },
          { name: 'Grafana', status: 'up', latencyMs: 7, details: 'OK', version: '11.2.0' }
        ],
        prometheusScrapeHealth: 'up',
        prometheusScrapeError: null,
        lokiLabels: ['container', 'level']
      }
    });

    expect(actual?.overallStatus).toBe('healthy');
    expect(actual?.services.length).toBe(5);
    expect(actual?.observabilityStack.prometheusScrapeHealth).toBe('up');
  });

  it('queries 4-tier traces with correlationId, level, minutes, and limit parameters', () => {
    let actual: PlatformMonitoringTraceResultDto | undefined;
    service
      .getTraces({ correlationId: 'req-403-test', level: 'Error', minutes: 60, limit: 25 })
      .subscribe(res => {
        actual = res;
      });

    const req = httpMock.expectOne(
      r =>
        r.url === '/api/platform/monitoring/traces' &&
        r.params.get('correlationId') === 'req-403-test' &&
        r.params.get('level') === 'Error' &&
        r.params.get('minutes') === '60' &&
        r.params.get('limit') === '25'
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      data: {
        checkedAtUtc: '2026-12-17T10:05:00.000Z',
        lokiAvailable: true,
        lokiError: null,
        windowMinutes: 60,
        totalTraces: 1,
        traces: [
          {
            correlationId: 'req-403-test',
            startedAtUtc: '2026-12-17T10:04:50.000Z',
            lastEventAtUtc: '2026-12-17T10:04:51.000Z',
            httpMethod: 'GET',
            path: '/api/rooms',
            statusCode: 403,
            elapsedMs: 14,
            highestLevel: 'Warning',
            failedTier: 2,
            failedTierLabel: 'Tầng 2 · Controller / Middleware',
            vietnameseDiagnosis: 'Thiếu quyền truy cập hoặc sai context Tenant/Property.',
            suggestedAction: 'Kiểm tra header X-Tenant-Id / X-Property-Id và permission bitmask.',
            tiers: []
          }
        ]
      }
    });

    expect(actual?.totalTraces).toBe(1);
    expect(actual?.traces[0]?.correlationId).toBe('req-403-test');
    expect(actual?.traces[0]?.failedTier).toBe(2);
  });

  it('normalizes ALL level to empty string on traces query and fetches overview metrics', () => {
    service.getTraces({ correlationId: '  ', level: 'ALL', minutes: 120, limit: 50 }).subscribe();
    const traceReq = httpMock.expectOne(
      r =>
        r.url === '/api/platform/monitoring/traces' &&
        r.params.get('correlationId') === '' &&
        r.params.get('level') === '' &&
        r.params.get('minutes') === '120' &&
        r.params.get('limit') === '50'
    );
    traceReq.flush({
      checkedAtUtc: '2026-12-17T10:05:00.000Z',
      lokiAvailable: false,
      lokiError: 'Loki timeout',
      windowMinutes: 120,
      totalTraces: 0,
      traces: []
    });

    let overview: PlatformMonitoringOverviewDto | undefined;
    service.getOverview(15).subscribe(res => {
      overview = res;
    });
    const ovReq = httpMock.expectOne(
      r => r.url === '/api/platform/monitoring/overview' && r.params.get('minutes') === '15'
    );
    expect(ovReq.request.method).toBe('GET');
    ovReq.flush({
      checkedAtUtc: '2026-12-17T10:06:00.000Z',
      windowMinutes: 15,
      httpSummary: {
        totalRequests: 120,
        count2xx: 115,
        count4xx: 4,
        count429: 1,
        count5xx: 0,
        avgLatencyMs: 24,
        p95LatencyMs: 78,
        p99LatencyMs: 145
      },
      sepaySummary: {
        recent24hCount: 2,
        totalAmount24hVnd: 1500000,
        recentTransactions: []
      },
      aiSummary: {
        modelName: 'gemini-2.5-flash',
        calls24h: 18,
        totalTokens24h: 9400,
        fallbackCount24h: 0,
        recentLogs: []
      },
      pendingSubscriptionPayments: [],
      recentSecurityAuditLogs: []
    });

    expect(overview?.httpSummary.p95LatencyMs).toBe(78);
    expect(overview?.aiSummary.modelName).toBe('gemini-2.5-flash');
  });

  it('confirms pending SaaS subscription payment via POST /api/platform/subscriptions/payments/{id}/confirm', () => {
    let confirmedTier = '';
    service.confirmPendingSubscriptionPayment('pay-123', 'SEPAY-TX-999').subscribe(res => {
      confirmedTier = res.newTierName;
    });

    const req = httpMock.expectOne('/api/platform/subscriptions/payments/pay-123/confirm');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ gatewayTransactionNo: 'SEPAY-TX-999' });
    req.flush({
      paymentId: 'pay-123',
      subscriptionId: 'sub-1',
      tenantId: 'tenant-1',
      paymentStatus: 'Completed',
      alreadyConfirmed: false,
      transactionRef: 'SEPAY-TX-999',
      newTier: 2,
      newTierName: 'Pro',
      billingCycle: 'Monthly',
      currentPeriodStartUtc: '2026-12-17T00:00:00.000Z',
      currentPeriodEndUtc: '2027-01-17T00:00:00.000Z',
      message: 'Đã kích hoạt gói Pro thành công'
    });

    expect(confirmedTier).toBe('Pro');
  });
});
