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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { PlatformMonitoringPage } from './platform-monitoring.page';
import {
  PlatformMonitoringHealthDto,
  PlatformMonitoringOverviewDto,
  PlatformMonitoringService,
  PlatformMonitoringTraceResultDto
} from '../../core/services/platform-monitoring.service';
import { AlertService } from '../../core/services/alert.service';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('PlatformMonitoringPage — 4-Tier Vietnamese Console & WCAG AA', () => {
  let fixture: ComponentFixture<PlatformMonitoringPage>;
  let component: PlatformMonitoringPage;
  let mockService: {
    sendDemoEvent: ReturnType<typeof vi.fn>;
    getHealth: ReturnType<typeof vi.fn>;
    getTraces: ReturnType<typeof vi.fn>;
    getOverview: ReturnType<typeof vi.fn>;
    confirmPendingSubscriptionPayment: ReturnType<typeof vi.fn>;
  };
  let mockAlert: {
    toastSuccess: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
  };

  const healthDto: PlatformMonitoringHealthDto = {
    checkedAtUtc: '2026-12-17T10:15:00.000Z',
    overallStatus: 'healthy',
    services: [
      { key: 'postgres', name: 'PostgreSQL 17', status: 'healthy', latencyMs: 11, details: 'Kết nối ổn định' },
      { key: 'cache', name: 'Bộ nhớ đệm Cache', status: 'healthy', latencyMs: 1, details: 'IMemoryCache sẵn sàng' },
      { key: 'firebase', name: 'Firebase Admin', status: 'healthy', latencyMs: 4, details: 'Tệp cấu hình hợp lệ' },
      { key: 'smtp', name: 'Gmail SMTP', status: 'healthy', latencyMs: 6, details: 'smtp.gmail.com:587' },
      { key: 'sepay', name: 'SePay Webhook', status: 'healthy', latencyMs: 5, details: '2 giao dịch / 24h' }
    ],
    observabilityStack: {
      checkedAtUtc: '2026-12-17T10:15:00.000Z',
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
        { name: 'Loki', status: 'up', latencyMs: 4, details: 'Sẵn sàng' },
        { name: 'Prometheus', status: 'up', latencyMs: 5, details: 'Scrape UP' },
        { name: 'Grafana', status: 'up', latencyMs: 8, details: 'DB ok', version: '11.2.0' }
      ],
      prometheusScrapeHealth: 'up',
      prometheusScrapeError: null,
      lokiLabels: ['container', 'level']
    }
  };

  const tracesDto: PlatformMonitoringTraceResultDto = {
    checkedAtUtc: '2026-12-17T10:15:00.000Z',
    lokiAvailable: true,
    lokiError: null,
    windowMinutes: 120,
    totalTraces: 2,
    traces: [
      {
        correlationId: 'req-tier3-001',
        startedAtUtc: '2026-12-17T10:10:00.000Z',
        lastEventAtUtc: '2026-12-17T10:10:01.000Z',
        httpMethod: 'POST',
        path: '/api/reservations/123/checkout',
        statusCode: 400,
        elapsedMs: 32,
        highestLevel: 'Error',
        failedTier: 3,
        failedTierLabel: 'Tầng 3 · Service / Nghiệp vụ',
        vietnameseDiagnosis: 'Khách còn công nợ chưa thanh toán (ERR_OUTSTANDING_BALANCE).',
        suggestedAction: 'Thu đủ khoản còn thiếu tại Thu ngân trước khi trả phòng.',
        tiers: [
          {
            tierNumber: 1,
            tierKey: 'client',
            tierLabel: 'Tầng 1 · Client (Angular)',
            status: 'ok',
            eventCount: 1,
            events: [
              {
                timestampUtc: '2026-12-17T10:10:00.000Z',
                level: 'Information',
                source: 'CorrelationInterceptor',
                errorCode: null,
                message: 'Đính kèm X-Correlation-Id=req-tier3-001',
                statusCode: null,
                elapsedMs: null
              }
            ]
          },
          {
            tierNumber: 2,
            tierKey: 'controller',
            tierLabel: 'Tầng 2 · Controller / Middleware',
            status: 'ok',
            eventCount: 1,
            events: []
          },
          {
            tierNumber: 3,
            tierKey: 'service',
            tierLabel: 'Tầng 3 · Service / Nghiệp vụ',
            status: 'error',
            eventCount: 1,
            events: [
              {
                timestampUtc: '2026-12-17T10:10:01.000Z',
                level: 'Error',
                source: 'CheckOutCommandHandler',
                errorCode: 'ERR_OUTSTANDING_BALANCE',
                message: 'Folio còn dư nợ 500.000 VND',
                statusCode: 400,
                elapsedMs: 32
              }
            ]
          },
          {
            tierNumber: 4,
            tierKey: 'data',
            tierLabel: 'Tầng 4 · Data (EF Core PostgreSQL)',
            status: 'idle',
            eventCount: 0,
            events: []
          }
        ]
      },
      {
        correlationId: 'req-tier4-002',
        startedAtUtc: '2026-12-17T10:12:00.000Z',
        lastEventAtUtc: '2026-12-17T10:12:01.000Z',
        httpMethod: 'POST',
        path: '/api/public/booking/hold',
        statusCode: 409,
        elapsedMs: 45,
        highestLevel: 'Warning',
        failedTier: 4,
        failedTierLabel: 'Tầng 4 · Data (EF Core PostgreSQL)',
        vietnameseDiagnosis: 'Xung đột giữ phòng đồng thời (PostgreSQL 23P01).',
        suggestedAction: 'Đề xuất khách chọn phòng khác hoặc khung ngày trống.',
        tiers: []
      }
    ]
  };

  const overviewDto: PlatformMonitoringOverviewDto = {
    checkedAtUtc: '2026-12-17T10:15:00.000Z',
    windowMinutes: 120,
    httpSummary: {
      totalRequests: 480,
      count2xx: 465,
      count4xx: 12,
      count429: 2,
      count5xx: 1,
      avgLatencyMs: 28,
      p95LatencyMs: 95,
      p99LatencyMs: 210
    },
    sepaySummary: {
      recent24hCount: 2,
      totalAmount24hVnd: 2400000,
      recentTransactions: [
        {
          paymentId: 'sp-1',
          confirmationCode: 'RES-9988AA',
          amountVnd: 1200000,
          maskedReference: 'SEPAY-***88AA',
          paidAtUtc: '2026-12-17T09:00:00.000Z'
        }
      ]
    },
    aiSummary: {
      modelName: 'gemini-2.5-flash',
      calls24h: 34,
      totalTokens24h: 18500,
      fallbackCount24h: 1,
      recentLogs: [
        {
          id: 'ai-1',
          feature: 'HotelSearchAssistant',
          modelUsed: 'gemini-2.5-flash',
          tokens: 650,
          durationMs: 410,
          isFallback: false,
          createdAtUtc: '2026-12-17T09:45:00.000Z'
        }
      ]
    },
    pendingSubscriptionPayments: [
      {
        paymentId: 'pay-pro-001',
        tenantId: 'ten-1',
        tenantName: 'Saigon Emerald Resort',
        targetTier: 2,
        targetTierName: 'Pro',
        amountVnd: 1990000,
        referenceCode: 'SUB-PRO-001',
        createdAtUtc: '2026-12-17T08:30:00.000Z',
        status: 'Pending'
      }
    ],
    recentSecurityAuditLogs: [
      {
        id: 'aud-1',
        action: 'CONFIRM_SUBSCRIPTION',
        entityName: 'SubscriptionPayment',
        createdAtUtc: '2026-12-17T08:15:00.000Z'
      }
    ]
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    mockService = {
      sendDemoEvent: vi.fn().mockReturnValue(of({ accepted: true, correlationId: 'cli-test' })),
      getHealth: vi.fn().mockReturnValue(of(healthDto)),
      getTraces: vi.fn().mockReturnValue(of(tracesDto)),
      getOverview: vi.fn().mockReturnValue(of(overviewDto)),
      confirmPendingSubscriptionPayment: vi.fn().mockReturnValue(
        of({
          paymentId: 'pay-pro-001',
          subscriptionId: 'sub-1',
          tenantId: 'ten-1',
          paymentStatus: 'Completed',
          alreadyConfirmed: false,
          transactionRef: 'SUB-PRO-001',
          newTier: 2,
          newTierName: 'Pro',
          billingCycle: 'Monthly',
          currentPeriodStartUtc: '2026-12-17T10:15:00.000Z',
          currentPeriodEndUtc: '2027-01-17T10:15:00.000Z',
          message: 'Đã kích hoạt gói Pro cho Saigon Emerald Resort'
        })
      )
    };
    mockAlert = {
      toastSuccess: vi.fn(),
      toastError: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [PlatformMonitoringPage],
      providers: [
        provideRouter([]),
        { provide: PlatformMonitoringService, useValue: mockService },
        { provide: AlertService, useValue: mockAlert }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PlatformMonitoringPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('keeps the demo off other hosts and searches only an accepted server ID on staging', () => {
    expect(component.isStaging).toBe(false);
    component.createDemoTrace();
    expect(mockService.sendDemoEvent).not.toHaveBeenCalled();
    Object.defineProperty(component, 'isStaging', { value: true });
    fixture.detectChanges();
    const send = fixture.nativeElement.querySelector('[data-testid="mon-demo-send"]') as HTMLButtonElement;
    component.traceLevelFilter.set('Error');
    send.click();
    expect(mockService.sendDemoEvent).toHaveBeenCalledOnce();
    expect(mockService.getTraces).toHaveBeenLastCalledWith({
      correlationId: 'cli-test', level: 'ALL', minutes: 15, limit: 50
    });
    const pending = new Subject<{ accepted: boolean; correlationId: string }>();
    mockService.sendDemoEvent.mockReturnValue(pending);
    component.createDemoTrace();
    component.createDemoTrace();
    expect(mockService.sendDemoEvent).toHaveBeenCalledTimes(2);
    pending.error(new Error('rate limited'));
    expect(component.busy()).toBe(false);
    expect(component.demoNotice()).toContain('Không gửi');
    expect(component.traceCorrelationFilter()).toBe('cli-test');
    expect(mockService.confirmPendingSubscriptionPayment).not.toHaveBeenCalled();
  });

  it('renders single H1, 5 infrastructure service rows, PLG stack, and WCAG AA touch targets', () => {
    const el = fixture.nativeElement as HTMLElement;
    const h1s = el.querySelectorAll('h1');
    expect(h1s.length).toBe(1);
    expect(h1s[0].textContent).toContain('Giám sát và truy vết 4 tầng');

    for (const key of ['postgres', 'cache', 'firebase', 'smtp', 'sepay']) {
      expect(el.querySelector(`[data-testid="mon-health-card-${key}"]`)).not.toBeNull();
    }
    expect(el.querySelector('[data-testid="mon-plg-stack-bar"]')).not.toBeNull();

    const interactive = el.querySelectorAll('button, a, input, select');
    expect(interactive.length).toBeGreaterThan(5);
    interactive.forEach(ctrl => {
      expect(ctrl.className).toContain('min-h-11');
    });
  });

  it('surfaces 5xx even with healthy services and keeps the reported HTTP window during trace searches', () => {
    const el: HTMLElement = fixture.nativeElement;
    const alert = () => el.querySelector<HTMLButtonElement>('[data-testid="mon-http-alert"]');
    expect(alert()?.textContent).toContain('1 lỗi 5xx trong 2 giờ qua');
    component.traceWindowMinutes.set(15);
    component.searchTraces();
    fixture.detectChanges();
    expect(alert()?.textContent).toContain('1 lỗi 5xx trong 2 giờ qua');
    const card = el.querySelector<HTMLElement>('#http-errors')!;
    const scroll = vi.fn();
    card.scrollIntoView = scroll;
    alert()!.click();
    expect(el.ownerDocument.activeElement).toBe(card);
    expect(scroll).toHaveBeenCalledWith({ block: 'center' });
    component.overview.set({ ...overviewDto, httpSummary: { ...overviewDto.httpSummary, count5xx: 0 } });
    fixture.detectChanges();
    expect(alert()).toBeNull();
    component.overview.set(null);
    fixture.detectChanges();
    expect(alert()).toBeNull();
    expect(el.querySelector('#http-errors')).toBeNull();
    expect(el.textContent).not.toContain('Không ghi nhận lỗi 5xx');
  });

  it('updates controls, status and error counts in English while preserving the selected request and diagnosis', () => {
    const el: HTMLElement = fixture.nativeElement;
    component.selectTrace('req-tier4-002');
    component.overview.set({ ...overviewDto, windowMinutes: 15, httpSummary: { ...overviewDto.httpSummary, count5xx: 3 } });
    try {
      component.i18n.setLocale('en');
      fixture.detectChanges();
      expect(el.querySelector('h1')?.textContent).toContain('Four-tier request tracing');
      expect(el.querySelector('[data-testid="mon-refresh-all-btn"]')?.getAttribute('aria-label')).toBe('Refresh all');
      expect(el.querySelector('[data-testid="mon-http-alert"]')?.textContent).toContain('3 5xx errors in the last 15 minutes');
      expect(el.querySelector('[data-testid="mon-active-trace"]')?.textContent).toContain('req-tier4-002');
      expect(el.querySelector('#mon-trace-heading')?.textContent).toContain('Tier 4 · Data');
      expect(component.displayTierLabel('Tầng 3: Service / Nghiệp vụ (CQRS)')).toBe('Tier 3: Service / Business logic (CQRS)');
      expect(component.displayTierLabel('External gateway')).toBe('External gateway');
      expect(el.querySelector('[data-testid="mon-trace-diagnosis-box"] [lang="vi"]')?.textContent).toContain('23P01');
    } finally {
      component.i18n.setLocale('vi');
    }
  });

  it('keeps both ends of a long ID in the mobile picker and the full ID in the detail', () => {
    const el: HTMLElement = fixture.nativeElement;
    const correlationId = 'req-0234567890abcdef0123456789';
    component.traceResult.set({ ...tracesDto, traces: [{ ...tracesDto.traces[0], correlationId }] });
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mon-active-trace"] code')?.textContent).toBe('req-023…456789');
    expect(el.querySelector('#mon-trace-detail code')?.textContent).toBe(correlationId);
  });

  it('renders 4-tier pipeline, highlights failed tier, and switches selected trace on click', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="mon-tier-card-1"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="mon-tier-card-2"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="mon-tier-card-3"]')?.getAttribute('data-state')).toBe('error');
    expect(el.querySelector('[data-testid="mon-tier-card-4"]')).not.toBeNull();

    const diagnosisBox = el.querySelector('[data-testid="mon-trace-diagnosis-box"]');
    expect(diagnosisBox?.textContent).toContain('ERR_OUTSTANDING_BALANCE');

    const secondTraceBtn = el.querySelector<HTMLButtonElement>('[data-testid="mon-trace-item-req-tier4-002"]');
    expect(secondTraceBtn).not.toBeNull();
    secondTraceBtn?.click();
    fixture.detectChanges();

    expect(component.selectedTrace()?.correlationId).toBe('req-tier4-002');
    expect(el.querySelector('[data-testid="mon-trace-diagnosis-box"]')?.textContent).toContain('23P01');
    expect(el.querySelector('[data-testid="mon-tier-card-4"]')?.getAttribute('data-state')).toBe('warn');
    expect(el.querySelector('[data-testid="mon-tier-card-4"]')?.textContent).toContain('Cảnh báo');
  });

  it('keeps the selected tier amber for a warning and leaves unobserved tiers idle', () => {
    const trace = tracesDto.traces[0];
    const warning = { ...trace, highestLevel: 'Warning', failedTier: 1,
      tiers: [{ ...trace.tiers[0], status: 'warn' }] };
    component.traceResult.set({ ...tracesDto, traces: [warning] });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="mon-tier-card-1"]')?.textContent).toContain('Cảnh báo');
    expect(el.querySelector('[data-testid="mon-tier-card-1"] details')?.hasAttribute('open')).toBe(true);
    expect(el.querySelector('[data-testid="mon-tier-card-2"]')?.textContent).toContain('Chưa có dữ liệu');
    expect(el.querySelector('[data-testid="mon-four-tier-pipeline"]')?.textContent).not.toContain('Phát sinh lỗi');
  });

  it('shows affected services even before opening service details', () => {
    const stack = healthDto.observabilityStack;
    component.health.set({
      ...healthDto, overallStatus: 'degraded',
      services: healthDto.services.map(s => s.key === 'smtp' ? { ...s, status: 'down' } : s),
      observabilityStack: { ...stack, prometheusScrapeHealth: 'down',
        services: stack.services.map(s => s.name === 'Loki' ? { ...s, status: 'down' } : s) }
    });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector<HTMLButtonElement>('[data-testid="mon-health-toggle"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toContain('4/5');
    expect(toggle.textContent).toContain('2/3');
    const notice = el.querySelector('[data-testid="mon-health-issues"][role="status"]');
    expect(el.querySelector('[data-testid="mon-http-alert"]')?.textContent).toContain('1 lỗi 5xx');
    expect(notice?.textContent).toContain('Gmail SMTP');
    expect(notice?.textContent).toContain('Loki');
    expect(notice?.textContent).toContain('Prometheus');
    toggle.click();
    fixture.detectChanges();
    expect(el.querySelector('#service-details')?.hasAttribute('hidden')).toBe(false);
  });

  it('keeps the correlation ID and level when expanding a search to 24 hours', () => {
    component.traceCorrelationFilter.set('req-filtered');
    component.traceLevelFilter.set('Warning');
    component.expandTraceWindow24h();
    expect(mockService.getTraces).toHaveBeenLastCalledWith({
      correlationId: 'req-filtered', level: 'Warning', minutes: 1440, limit: 50
    });
  });

  it('collapses the mobile picker after selection and supports manual copying if the clipboard is blocked', async () => {
    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector<HTMLButtonElement>('[aria-controls="trace-results"]')!;
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    el.querySelector<HTMLButtonElement>('[data-testid="mon-trace-item-req-tier4-002"]')!.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(component.selectedTrace()?.correlationId).toBe('req-tier4-002');
    expect(el.querySelector('[data-testid="mon-active-trace"] code')?.textContent).toBe('req-tier4-002');
    expect(el.querySelector('[data-testid="mon-active-trace"] time')?.textContent).toBe('17:12');
    const view = el.ownerDocument.defaultView!;
    const original = Object.getOwnPropertyDescriptor(view.navigator, 'clipboard');
    const writeText = vi.fn().mockRejectedValue(new Error('permission denied'));
    Object.defineProperty(view.navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      await component.copyTraceId('req-tier4-002');
      expect(writeText).toHaveBeenCalledWith('req-tier4-002');
      expect(component.copyNotice()).toContain('sao chép thủ công');
      component.selectTrace('req-tier3-001');
      expect(component.copyNotice()).toBe('');
    } finally {
      if (original) Object.defineProperty(view.navigator, 'clipboard', original);
      else Reflect.deleteProperty(view.navigator, 'clipboard');
    }
  });

  it('queries traces with CorrelationId, level, and window filters', () => {
    component.traceCorrelationFilter.set('req-xyz');
    component.traceLevelFilter.set('Error');
    component.traceWindowMinutes.set(1440);
    component.searchTraces();

    expect(mockService.getTraces).toHaveBeenLastCalledWith({
      correlationId: 'req-xyz',
      level: 'Error',
      minutes: 1440,
      limit: 50
    });

    component.resetTraceFilters();
    expect(component.traceCorrelationFilter()).toBe('');
    expect(component.traceLevelFilter()).toBe('ALL');
    expect(component.traceWindowMinutes()).toBe(120);
  });

  it('renders HTTP traffic summary, SePay 24h reconciliation, and Gemini AI quota panels', () => {
    const el = fixture.nativeElement as HTMLElement;
    const overviewSection = el.querySelector('[data-testid="mon-overview-section"]');
    expect(overviewSection?.textContent).toContain('480');
    expect(overviewSection?.textContent).toContain('95 / 210');
    expect(overviewSection?.textContent).toContain('12 / 2 / 1');
    expect(overviewSection?.textContent).toContain('RES-9988AA');
    expect(overviewSection?.textContent).toContain('gemini-2.5-flash');
    expect(overviewSection?.textContent).toContain('18,500');
    expect(overviewSection?.textContent).toContain('Nguồn phản hồi');
    expect(overviewSection?.textContent).not.toContain('Chính xác');
    expect(overviewSection?.textContent).toContain('CONFIRM_SUBSCRIPTION');
  });

  it('filters payments by plan and normalized name, sorts both ways and keeps the original queue', () => {
    const first = overviewDto.pendingSubscriptionPayments[0];
    const other = { ...first, tenantName: 'Đông Hải', paymentId: 'new', amountVnd: 9000 };
    component.overview.set({ ...overviewDto, pendingSubscriptionPayments: [first, other] });
    fixture.detectChanges();
    const section: HTMLElement = fixture.nativeElement.querySelector('[data-testid="mon-pending-subscriptions-section"]');
    const th = section.querySelectorAll('th')[2];
    th.querySelector('button')!.click();
    fixture.detectChanges();
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    expect(section.querySelector('tbody tr')?.textContent).toContain('Đông Hải');
    th.querySelector('button')!.click();
    fixture.detectChanges();
    expect(th.getAttribute('aria-sort')).toBe('descending');
    expect(section.querySelector('tbody tr')?.textContent).toContain(first.tenantName);
    component.paymentsList.search.set('  dong  hai ');
    component.paymentsList.status.set(first.targetTierName);
    expect(component.paymentsList.rows()).toEqual([other]);
    component.paymentsList.search.set('no matching payment');
    fixture.detectChanges();
    expect(section.querySelector('tbody tr')).toBeNull();
    expect(section.textContent).toContain('Không có kết quả phù hợp');
    expect(component.pendingPayments()).toEqual([first, other]);
    component.paymentsList.reset();
    expect(component.paymentsList.rows()).toEqual([first, other]);
    expect(mockService.confirmPendingSubscriptionPayment).not.toHaveBeenCalled();
  });

  it('searches each recent snapshot independently and leaves 24-hour totals intact', () => {
    const ai = overviewDto.aiSummary.recentLogs[0];
    const fallback = { ...ai, id: 'ai-backup', isFallback: true, modelUsed: 'offline' };
    component.overview.set({
      ...overviewDto, aiSummary: { ...overviewDto.aiSummary, recentLogs: [ai, fallback] }
    });
    component.sepayList.search.set('***88aa');
    component.aiList.search.set('du phong');
    component.aiList.status.set('offline');
    expect(component.aiList.rows()).toEqual([fallback]);
    expect(component.sepayList.rows()).toEqual(overviewDto.sepaySummary.recentTransactions);
    expect(component.paymentsList.rows()).toEqual(overviewDto.pendingSubscriptionPayments);
    component.sepayList.search.set('unmatched');
    expect(component.sepayList.rows()).toEqual([]);
    expect(component.overview()?.sepaySummary.recent24hCount).toBe(2);
    expect(component.overview()?.aiSummary.calls24h).toBe(34);
    expect(mockService.getOverview).toHaveBeenCalledTimes(1);
  });

  it('finds payments outside the first page and keeps trace selection on the visible page', () => {
    const payments = Array.from({ length: 12 }, (_, i) => ({
      ...overviewDto.pendingSubscriptionPayments[0], paymentId: String(i), referenceCode: 'BILL-' + i
    }));
    component.overview.set({ ...overviewDto, pendingSubscriptionPayments: payments });
    expect(component.paymentsList.rows()).toHaveLength(10);
    component.paymentsList.paging.page.set(2);
    component.paymentsList.search.set('bill-11');
    expect(component.paymentsList.paging.current()).toBe(1);
    expect(component.paymentsList.rows()).toEqual([payments[11]]);
    const traces = payments.map(row => ({ ...tracesDto.traces[0], correlationId: row.referenceCode }));
    component.traceResult.set({ ...tracesDto, traces, totalTraces: traces.length });
    component.changeTracePage(2);
    expect(component.recentTraces.rows()).toEqual(traces.slice(10));
    expect(component.selectedTrace()?.correlationId).toBe('BILL-10');
    mockService.getTraces.mockReturnValueOnce(of({ ...tracesDto, traces }));
    component.searchTraces();
    expect(component.recentTraces.current()).toBe(2);
    expect(component.selectedTrace()?.correlationId).toBe('BILL-10');
  });

  it('executes 1-click pending SaaS subscription approval and immediately refreshes dashboard data', () => {
    const el = fixture.nativeElement as HTMLElement;
    const initialHealthCalls = mockService.getHealth.mock.calls.length;
    const btn = el.querySelector<HTMLButtonElement>('[data-testid="mon-confirm-payment-btn-pay-pro-001"]');
    expect(btn).not.toBeNull();
    btn?.click();
    fixture.detectChanges();

    expect(mockService.confirmPendingSubscriptionPayment).toHaveBeenCalledWith('pay-pro-001', 'SUB-PRO-001');
    expect(mockAlert.toastSuccess).toHaveBeenCalled();
    expect(el.querySelector('[data-testid="mon-action-notice"]')?.textContent).toContain('Đã kích hoạt gói Pro');
    expect(mockService.getHealth.mock.calls.length).toBe(initialHealthCalls + 1);
  });

  it('shows accessible error notice when confirming payment fails or all endpoints fail', () => {
    mockService.confirmPendingSubscriptionPayment.mockReturnValueOnce(
      throwError(() => new Error('Conflict'))
    );
    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelector<HTMLButtonElement>('[data-testid="mon-confirm-payment-btn-pay-pro-001"]');
    btn?.click();
    fixture.detectChanges();

    expect(mockAlert.toastError).toHaveBeenCalled();
    expect(el.querySelector('[data-testid="mon-action-notice"]')?.textContent).toContain('Không thể duyệt thanh toán');

    mockService.getHealth.mockReturnValueOnce(throwError(() => new Error('down')));
    mockService.getTraces.mockReturnValueOnce(throwError(() => new Error('down')));
    mockService.getOverview.mockReturnValueOnce(throwError(() => new Error('down')));
    component.refreshAll();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="mon-load-error-alert"]')?.textContent).toContain(
      'Không thể tải dữ liệu từ Trung tâm Giám sát 4 Tầng'
    );
  });

  it('removes stale payment actions and service status on a partial refresh failure', () => {
    const el = fixture.nativeElement as HTMLElement;
    mockService.getHealth.mockReturnValueOnce(throwError(() => new Error('down')));
    mockService.getOverview.mockReturnValueOnce(throwError(() => new Error('down')));
    component.refreshAll();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="mon-load-error-alert"]')?.textContent).toContain('tình trạng dịch vụ');
    expect(el.querySelector('[data-testid="mon-health-card-postgres"]')).toBeNull();
    expect(el.querySelector('[data-testid="mon-trace-detail-panel"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="mon-pending-payments-table"]')).toBeNull();
    expect(el.querySelector('[data-testid="mon-pending-unavailable"]')).not.toBeNull();
    expect(el.textContent).not.toContain('0 giao dịch chờ duyệt');

    component.refreshAll();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mon-load-error-alert"]')).toBeNull();
    expect(el.querySelector('[data-testid="mon-pending-payments-table"]')).not.toBeNull();
      for (const table of el.querySelectorAll('div.overflow-x-auto > table')) {
        expect(table.parentElement?.tabIndex).toBe(0);
        expect(table.parentElement?.getAttribute('aria-label')).toBeTruthy();
      }
  });

  it('distinguishes failed searches, WebAPI-only traces and a genuine empty result', () => {
    const el = fixture.nativeElement as HTMLElement;
    mockService.getTraces.mockReturnValueOnce(throwError(() => new Error('down')));
    component.searchTraces();
    fixture.detectChanges();
    expect(component.selectedTrace()).toBeNull();
    expect(el.querySelector('[data-testid="mon-trace-error"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="mon-trace-detail-panel"]')).toBeNull();

    const empty = { ...tracesDto, traces: [], totalTraces: 0 };
    mockService.getTraces.mockReturnValueOnce(of({ ...empty, lokiAvailable: false, lokiError: 'private URL' }));
    component.searchTraces();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mon-trace-error"]')).toBeNull();
    expect(el.querySelector('[data-testid="mon-loki-fallback-notice"]')).not.toBeNull();
    expect(el.textContent).toContain('Không có kết quả trong bộ đệm WebAPI');
    expect(el.textContent).not.toContain('private URL');

    mockService.getTraces.mockReturnValueOnce(of(empty));
    component.searchTraces();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mon-loki-fallback-notice"]')).toBeNull();
    expect(el.textContent).toContain('Chưa ghi nhận chuỗi truy vết phù hợp');
  });

  it('prevents overlapping refreshes and removes stale detail while searching', () => {
    const el = fixture.nativeElement as HTMLElement;
    const response = new Subject<PlatformMonitoringTraceResultDto>();
    mockService.getTraces.mockReturnValueOnce(response);
    component.searchTraces();
    component.refreshAll();
    fixture.detectChanges();
    expect(mockService.getHealth).toHaveBeenCalledTimes(1);
    expect(el.querySelector('[data-testid="mon-traces-section"]')?.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('[data-testid="mon-trace-detail-panel"]')).toBeNull();
    response.next(tracesDto);
    response.complete();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mon-tier-card-4"]')?.textContent).toContain('Chưa có dữ liệu');
    expect(el.querySelector('[data-testid="mon-traces-section"]')?.getAttribute('aria-busy')).toBe('false');
  });

  it('filters payments by plan and normalized name, sorts both ways and keeps the original queue', () => {
    const first = overviewDto.pendingSubscriptionPayments[0];
    const other = { ...first, tenantName: 'Đông Hải', paymentId: 'new', amountVnd: 9000 };
    component.overview.set({ ...overviewDto, pendingSubscriptionPayments: [first, other] });
    fixture.detectChanges();
    const section: HTMLElement = fixture.nativeElement.querySelector('[data-testid="mon-pending-subscriptions-section"]');
    const th = section.querySelectorAll('th')[2];
    th.querySelector('button')!.click();
    fixture.detectChanges();
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    expect(section.querySelector('tbody tr')?.textContent).toContain('Đông Hải');
    th.querySelector('button')!.click();
    fixture.detectChanges();
    expect(th.getAttribute('aria-sort')).toBe('descending');
    expect(section.querySelector('tbody tr')?.textContent).toContain(first.tenantName);
    component.paymentsList.search.set('  dong  hai ');
    component.paymentsList.status.set(first.targetTierName);
    expect(component.paymentsList.rows()).toEqual([other]);
    component.paymentsList.search.set('no matching payment');
    fixture.detectChanges();
    expect(section.querySelector('tbody tr')).toBeNull();
    expect(section.textContent).toContain('Không có kết quả phù hợp');
    expect(component.pendingPayments()).toEqual([first, other]);
    component.paymentsList.reset();
    expect(component.paymentsList.rows()).toEqual([first, other]);
    expect(mockService.confirmPendingSubscriptionPayment).not.toHaveBeenCalled();
  });

  it('runs the selected filters immediately and locks the controls during a pending trace query', async () => {
    await fixture.whenStable();
    const response = new Subject<PlatformMonitoringTraceResultDto>();
    mockService.getTraces.mockReturnValueOnce(response);
    const root = fixture.nativeElement as HTMLElement;
    const level = root.querySelector<HTMLSelectElement>('#trace-level-select')!;
    const minutes = root.querySelector<HTMLSelectElement>('#trace-window-select')!;
    level.value = 'Warning';
    level.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(mockService.getTraces).toHaveBeenLastCalledWith(expect.objectContaining({ level: 'Warning' }));
    expect(component.busy()).toBe(true);
    await fixture.whenStable();
    expect(minutes.disabled).toBe(true);
    response.next(tracesDto);
    response.complete();
    fixture.detectChanges();
    expect(component.busy()).toBe(false);
    await fixture.whenStable();
    expect(minutes.disabled).toBe(false);
    minutes.selectedIndex = 3;
    minutes.dispatchEvent(new Event('change'));
    expect(mockService.getTraces).toHaveBeenLastCalledWith(expect.objectContaining({ minutes: 1440, level: 'Warning' }));
  });
});
