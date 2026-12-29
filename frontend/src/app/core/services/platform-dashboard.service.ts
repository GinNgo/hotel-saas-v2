import { HttpContext } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { defer, finalize, Observable, timeout } from 'rxjs';
import { LOCAL_LOADING, LOADING_OVERLAY_WATCHDOG_MS } from '../interceptors/loading.interceptor';
import { ListQueryService } from './list-query.service';
import { AdminContractsService, ContractPreviewField } from './admin-contracts.service';
import { AdminPlansService } from './admin-plans.service';
import { PlatformGovernanceService } from './platform-governance.service';

// Each section owns its request. A slow response never blocks the other two.
function dashboardSection<T>(request: (context: HttpContext) => Observable<T>) {
  const destroyRef = inject(DestroyRef);
  const data = signal<T | null>(null);
  const loading = signal(false);
  const failed = signal(false);

  function load() {
    if (loading()) return;
    loading.set(true);
    failed.set(false);
    defer(() => request(new HttpContext().set(LOCAL_LOADING, true))).pipe(
      timeout({ first: LOADING_OVERLAY_WATCHDOG_MS }),
      takeUntilDestroyed(destroyRef),
      finalize(() => loading.set(false))
    ).subscribe({
      next: value => data.set(value),
      error: () => {
        data.set(null);
        failed.set(true);
      }
    });
  }

  return { data: data.asReadonly(), loading: loading.asReadonly(), failed: failed.asReadonly(), load };
}

@Injectable()
export class PlatformDashboardService {
  private readonly governance = inject(PlatformGovernanceService);
  private readonly plansApi = inject(AdminPlansService);
  private readonly contractsApi = inject(AdminContractsService);

  readonly overview = dashboardSection(ctx => this.governance.getPlatformOverview(ctx));
  readonly plans = dashboardSection(ctx => this.plansApi.getAllPlans(ctx));
  readonly contractOrder = new ListQueryService<ContractPreviewField>([], 'contractValue', 'desc');
  readonly contracts = dashboardSection(ctx => this.contractsApi.getContractPreview(
    this.contractOrder.sortBy() ?? 'contractValue', this.contractOrder.direction(), ctx
  ));
  readonly loading = computed(() => this.overview.loading() || this.plans.loading() || this.contracts.loading());

  readonly hasOverviewPlans = computed(() => !!this.overview.data()?.planBreakdown?.length);
  private readonly breakdown = computed(() => {
    const rows = this.overview.data()?.planBreakdown;
    if (rows?.length) return rows;
    return (this.plans.data() ?? []).map(plan => ({
      name: plan.name,
      activeTenantsCount: plan.activeTenantsCount,
      estimatedMrr: plan.estimatedMonthlyRevenue
    }));
  });

  readonly revenueByPlan = computed(() => this.breakdown().flatMap(plan =>
    plan.estimatedMrr == null ? [] : [{ name: plan.name, value: plan.estimatedMrr }]
  ).sort((a, b) => b.value - a.value));

  readonly partnersByPlan = computed(() => this.breakdown().flatMap(plan =>
    plan.activeTenantsCount == null ? [] : [{ name: plan.name, value: plan.activeTenantsCount }]
  ).sort((a, b) => b.value - a.value));

  sortContracts(field: ContractPreviewField) {
    if (this.contracts.loading()) return;
    this.contractOrder.sort(field, field === 'contractValue' ? 'desc' : 'asc');
    this.contracts.load();
  }

  refresh() {
    if (this.loading()) return;
    this.overview.load();
    this.contracts.load();
    this.plans.load();
  }
}
