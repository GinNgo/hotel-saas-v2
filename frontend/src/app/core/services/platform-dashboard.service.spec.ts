import '@angular/compiler';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadingInterceptor, LOADING_OVERLAY_WATCHDOG_MS } from '../interceptors/loading.interceptor';
import { LoadingOverlayService } from './loading-overlay.service';
import { PlatformDashboardService } from './platform-dashboard.service';

describe('PlatformDashboardService', () => {
  let dashboard: PlatformDashboardService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PlatformDashboardService, provideHttpClient(withInterceptors([loadingInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    dashboard = TestBed.inject(PlatformDashboardService);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
    TestBed.resetTestingModule();
  });

  function start() {
    dashboard.refresh();
    return {
      plans: http.expectOne(req => req.url.endsWith('/admin/plans')),
      contracts: http.expectOne(req => req.url.endsWith('/admin/contracts/preview')),
      overview: http.expectOne(req => req.url.endsWith('/platform/overview'))
    };
  }

  it('renders independently without blocking the shell or issuing overlapping refreshes', () => {
    vi.useFakeTimers();
    const { plans, contracts, overview } = start();
    plans.flush({ data: [] });
    dashboard.refresh();
    vi.advanceTimersByTime(500);
    expect(TestBed.inject(LoadingOverlayService).isLoading()).toBe(false);
    expect(dashboard.loading()).toBe(true);
    expect(dashboard.contracts.data()).toBeNull();
    expect(dashboard.plans.data()).toEqual([]);
    overview.flush({ mrrVnd: 0, planBreakdown: [] });
    expect(dashboard.overview.data()?.mrrVnd).toBe(0);
    contracts.flush([]);
    expect(dashboard.loading()).toBe(false);
  });

  it('requests the six-row preview and reloads only that section on sort', () => {
    const { plans, overview, contracts } = start();
    plans.flush([]);
    overview.flush({ mrrVnd: 100 });
    expect(contracts.request.params.get('sortBy')).toBe('contractValue');
    expect(contracts.request.params.get('sortDirection')).toBe('desc');
    contracts.flush([{ id: 'top', contractValue: 100 }]);
    dashboard.sortContracts('contractValue');
    const next = http.expectOne(req => req.url.endsWith('/contracts/preview'));
    expect(next.request.params.get('sortDirection')).toBe('asc');
    expect(dashboard.contracts.data()?.[0].id).toBe('top');
    dashboard.sortContracts('tenantName');
    expect(dashboard.contractOrder.sortBy()).toBe('contractValue');
    next.flush({ data: [{ id: 'low', contractValue: 10 }] });
    expect(dashboard.contracts.data()?.[0].id).toBe('low');
    dashboard.sortContracts('tenantName');
    http.expectOne(req => req.params.get('sortBy') === 'tenantName' && req.params.get('sortDirection') === 'asc').flush([]);
    expect(dashboard.overview.data()?.mrrVnd).toBe(100);
    expect(dashboard.loading()).toBe(false);
  });

  it('retries only the failed section and retains the other results', () => {
    const { plans, contracts, overview } = start();
    plans.flush([]);
    contracts.flush([{ contractValue: 100 }]);
    overview.flush(null, { status: 503, statusText: 'Unavailable' });
    expect(dashboard.overview.failed()).toBe(true);
    expect(dashboard.overview.data()).toBeNull();
    dashboard.overview.load();
    http.expectOne(req => req.url.endsWith('/platform/overview')).flush({ data: { mrrVnd: 20 } });
    expect(dashboard.overview.failed()).toBe(false);
    expect(dashboard.overview.data()?.mrrVnd).toBe(20);
    expect(dashboard.contracts.data()).toHaveLength(1);
  });

  it('keeps revenue and adoption independent and uses the overview over catalog estimates', () => {
    const { plans, contracts, overview } = start();
    plans.flush([{ name: 'Fallback', estimatedMonthlyRevenue: 0 }, { name: 'Free', activeTenantsCount: 3 }]);
    expect(dashboard.revenueByPlan()).toEqual([{ name: 'Fallback', value: 0 }]);
    expect(dashboard.partnersByPlan()).toEqual([{ name: 'Free', value: 3 }]);
    overview.flush({ planBreakdown: [
      { name: 'Basic', estimatedMrr: 10, activeTenantsCount: 6 },
      { name: 'Pro', estimatedMrr: 40, activeTenantsCount: 2 }
    ] });
    contracts.flush([]);
    expect(dashboard.revenueByPlan()[0]).toEqual({ name: 'Pro', value: 40 });
    expect(dashboard.partnersByPlan()[0]).toEqual({ name: 'Basic', value: 6 });
  });

  it('ends a stalled request and allows recovery', () => {
    vi.useFakeTimers();
    const { plans, contracts, overview } = start();
    plans.flush([]);
    overview.flush({ mrrVnd: 0 });
    vi.advanceTimersByTime(LOADING_OVERLAY_WATCHDOG_MS);
    expect(contracts.cancelled).toBe(true);
    expect(dashboard.contracts.failed()).toBe(true);
    expect(dashboard.loading()).toBe(false);
  });

  it('cancels pending requests when the dashboard is destroyed', () => {
    const requests = start();
    TestBed.resetTestingModule();
    expect(Object.values(requests).every(req => req.cancelled)).toBe(true);
  });
});
