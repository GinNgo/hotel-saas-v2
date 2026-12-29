import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { TranslatePipe } from '../../core/i18n';
import { AdminListControlsComponent, ListHeadersComponent, TableList } from '../admin-list-controls';
import { ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { LocalListService } from '../../core/services/list-query.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import {
  StatusBadgeColor,
  StatusBadgeComponent
} from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { I18nService } from '../../core/i18n/i18n.service';
import { AlertService } from '../../core/services/alert.service';
import {
  AiUsageLogSnapshotDto,
  PendingSubscriptionPaymentItemDto,
  SepayTransactionSnapshotDto,
  CleanArchTierTraceDto,
  PlatformMonitoringHealthDto,
  PlatformMonitoringOverviewDto,
  PlatformMonitoringService,
  PlatformMonitoringTraceResultDto,
  PlatformServiceHealthItemDto,
  PlatformTraceSummaryDto
} from '../../core/services/platform-monitoring.service';

interface TierVisualMeta {
  tierNumber: number;
  tierKey: string;
  defaultLabel: string;
  englishLabel: string;
  icon: string;
}

const DEFAULT_FOUR_TIERS: readonly TierVisualMeta[] = [
  {
    tierNumber: 1,
    englishLabel: 'Tier 1 · Client (Angular)',
    tierKey: 'client',
    defaultLabel: 'Tầng 1 · Client (Angular)',
    icon: 'pi pi-desktop'
  },
  {
    tierNumber: 2,
    englishLabel: 'Tier 2 · Controller / Middleware',
    tierKey: 'controller',
    defaultLabel: 'Tầng 2 · Controller / Middleware',
    icon: 'pi pi-shield'
  },
  {
    tierNumber: 3,
    englishLabel: 'Tier 3 · Service / Business logic',
    tierKey: 'service',
    defaultLabel: 'Tầng 3 · Service / Nghiệp vụ',
    icon: 'pi pi-cog'
  },
  {
    tierNumber: 4,
    englishLabel: 'Tier 4 · Data (EF Core PostgreSQL)',
    tierKey: 'data',
    defaultLabel: 'Tầng 4 · Data (EF Core PostgreSQL)',
    icon: 'pi pi-database'
  }
];

const SERVICE_FALLBACKS: Record<string, { name: string; icon: string }> = {
  postgres: { name: 'PostgreSQL 17', icon: 'pi pi-database' },
  cache: { name: 'Bộ nhớ đệm (Cache)', icon: 'pi pi-bolt' },
  firebase: { name: 'Firebase Admin', icon: 'pi pi-lock' },
  smtp: { name: 'Gmail SMTP', icon: 'pi pi-envelope' },
  sepay: { name: 'SePay Webhook', icon: 'pi pi-qrcode' }
};

@Component({
  selector: 'app-platform-monitoring-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    AdminListControlsComponent,
    ListHeadersComponent,
    ListSortHeaderComponent,
    PaginationComponent,
    RouterLink,
    PageHeaderComponent,
    StatCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BusinessDateTimePipe,
    VndCurrencyPipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './platform-monitoring.page.html',
  styleUrl: './platform-monitoring.page.css'
})
export class PlatformMonitoringPage implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly monitoringService = inject(PlatformMonitoringService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loadingAll = signal<boolean>(false);
  readonly loadingTraces = signal<boolean>(false);
  readonly confirmingPaymentId = signal<string | null>(null);
  readonly actionNotice = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  readonly health = signal<PlatformMonitoringHealthDto | null>(null);
  readonly traceResult = signal<PlatformMonitoringTraceResultDto | null>(null);
  readonly overview = signal<PlatformMonitoringOverviewDto | null>(null);

  readonly traceCorrelationFilter = signal<string>('');
  readonly traceLevelFilter = signal<'ALL' | 'Error' | 'Warning'>('ALL');
  readonly traceWindowMinutes = signal<number>(120);
  readonly selectedCorrelationId = signal<string | null>(null);

  readonly showHealth = signal(false);
  readonly showGuide = signal(false);
  readonly showResults = signal(false);
  private readonly copyNoticeText = signal<(() => string) | null>(null);
  readonly copyNotice = computed(() => this.copyNoticeText()?.() ?? '');
  private readonly document = inject(DOCUMENT);
  readonly isStaging = this.document.location?.hostname === 'luxustay.duckdns.org';
  readonly sendingDemo = signal(false);
  private readonly demoNoticeText = signal<(() => string) | null>(null);
  readonly demoNotice = computed(() => this.demoNoticeText()?.() ?? '');
  readonly busy = computed(() => this.sendingDemo() || this.loadingAll() || this.loadingTraces() || !!this.confirmingPaymentId());

  readonly loadError = computed(() => {
    if (this.loadingAll()) return null;
    if (!this.health() && !this.traceResult() && !this.overview() && !this.loadingTraces()) {
      return this.i18n.pick('Không thể tải dữ liệu từ Trung tâm Giám sát 4 Tầng. Vui lòng kiểm tra kết nối và quyền SuperAdmin.', 'Could not load monitoring data. Check your connection and SuperAdmin permissions.');
    }
    const unavailable: string[] = [];
    if (!this.health()) unavailable.push(this.i18n.pick('tình trạng dịch vụ', 'service health'));
    if (!this.overview()) unavailable.push(this.i18n.pick('số liệu tổng hợp và giao dịch chờ duyệt', 'summary metrics and pending payments'));
    return unavailable.length ? this.i18n.pick('Không tải được ', 'Could not load ') + unavailable.join(', ') + '.' : null;
  });

  readonly selectedTrace = computed<PlatformTraceSummaryDto | null>(() => {
    const traces = this.traceResult()?.traces ?? [];
    if (traces.length === 0) {
      return null;
    }
    const chosenId = this.selectedCorrelationId();
    if (chosenId) {
      const found = traces.find(t => t.correlationId === chosenId);
      if (found) {
        return found;
      }
    }
    return traces[0];
  });

  readonly compactTraceId = computed(() => {
    const id = this.selectedTrace()?.correlationId ?? '';
    return id.length > 16 ? id.slice(0, 7) + '…' + id.slice(-6) : id;
  });

  // Trace searches don't reload HTTP metrics. Use the window returned with the counts.
  readonly httpAlert = computed(() => {
    const overview = this.overview();
    if (!overview || !(overview.httpSummary?.count5xx > 0)) return null;
    const count = overview.httpSummary.count5xx;
    const minutes = overview.windowMinutes;
    const duration = this.windowDuration(minutes);
    return this.i18n.pick(
      `${count} lỗi 5xx trong ${duration} qua`,
      `${count} 5xx ${count === 1 ? 'error' : 'errors'} in the last ${duration}`
    );
  });

  showHttpErrors(): void {
    const card = this.document.getElementById('http-errors');
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'center' });
  }

  readonly healthyCount = computed(() =>
    this.health()?.services.filter(s => this.isHealthy(s.status)).length ?? 0
  );
  readonly onlineCount = computed(() =>
    this.health()?.observabilityStack?.services.filter(s => s.status.toLowerCase() === 'up').length ?? 0
  );
  readonly stackReady = computed(() => {
    const stack = this.health()?.observabilityStack;
    return !!stack?.services.length && this.onlineCount() === stack.services.length &&
      (!stack.prometheusScrapeHealth || stack.prometheusScrapeHealth.toLowerCase() === 'up');
  });
  readonly healthIssues = computed(() => {
    const health = this.health();
    if (!health) return [];
    const issues = health.services
      .filter(s => !this.isHealthy(s.status))
      .map(s => this.serviceDisplayName(s) + ' (' + this.healthStatusLabel(s.status) + ')');
    if (!issues.length && !this.isHealthy(health.overallStatus)) {
      issues.push(this.i18n.pick('Hạ tầng (', 'Infrastructure (') + this.healthStatusLabel(health.overallStatus) + ')');
    }
    const stack = health.observabilityStack;
    for (const service of stack?.services ?? []) {
      if (service.status.toLowerCase() !== 'up') issues.push(service.name + ' (' + this.plgStatusLabel(service.status) + ')');
    }
    if (stack?.prometheusScrapeHealth && stack.prometheusScrapeHealth.toLowerCase() !== 'up') {
      issues.push(this.i18n.pick('Thu thập số liệu Prometheus', 'Prometheus metrics collection'));
    }
    return issues;
  });

  readonly displayTiers = computed(() => {
    const trace = this.selectedTrace();
    return trace ? this.normalizedTiers(trace) : [];
  });

  readonly pendingPayments = computed(() => this.overview()?.pendingSubscriptionPayments ?? []);

  readonly paymentsList = new TableList<PendingSubscriptionPaymentItemDto>(
    this.pendingPayments, [
      { key: 'tenantName', label: 'platformList.partner', value: row => row.tenantName },
      { key: 'targetTierName', label: 'platformList.plan', value: row => row.targetTierName },
      { key: 'amountVnd', label: 'platformList.amount', value: row => row.amountVnd },
      { key: 'referenceCode', label: 'platformList.ref', value: row => row.referenceCode },
      { key: 'status', label: 'common.status', value: row => row.status },
      { key: 'createdAtUtc', label: 'platformList.created', value: row => Date.parse(row.createdAtUtc) }
    ], row => [row.tenantName, row.targetTierName, row.referenceCode, row.amountVnd].join(' '),
    { label: 'platformList.plan', value: row => row.targetTierName }
  );
  readonly sepayList = new TableList<SepayTransactionSnapshotDto>(
    computed(() => this.overview()?.sepaySummary.recentTransactions ?? []), [
      { key: 'confirmationCode', label: 'platformList.code', value: row => row.confirmationCode },
      { key: 'amountVnd', label: 'platformList.amount', value: row => row.amountVnd },
      { key: 'maskedReference', label: 'platformList.ref', value: row => row.maskedReference },
      { key: 'paidAtUtc', label: 'platformList.time', value: row => Date.parse(row.paidAtUtc) }
    ], row => [row.confirmationCode, row.maskedReference, row.amountVnd].join(' ')
  );
  readonly aiList = new TableList<AiUsageLogSnapshotDto>(
    computed(() => this.overview()?.aiSummary.recentLogs ?? []), [
      { key: 'feature', label: 'platformList.feature', value: row => row.feature },
      { key: 'tokens', label: 'platformList.tokens', value: row => row.tokens },
      { key: 'durationMs', label: 'platformList.latency', value: row => row.durationMs },
      { key: 'isFallback', label: 'platformList.responseSource', value: row => Number(row.isFallback) }
    ], row => [row.feature, row.modelUsed, row.isFallback ? 'Fallback Dự phòng' : 'Gemini'].join(' '),
    { label: 'platformList.model', value: row => row.modelUsed }
  );

  readonly recentTraces = new LocalListService<PlatformTraceSummaryDto>(
    computed(() => this.traceResult()?.traces ?? [])
  );

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(this.i18n.t('nav.platformMonitoring') + ' — LuxeStay'));
  }

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    if (this.busy()) return;
    this.showResults.set(false);
    this.loadingAll.set(true);
    this.copyNoticeText.set(null);

    const overviewWindow = Math.min(1440, Math.max(15, this.traceWindowMinutes()));

    forkJoin({
      health: this.monitoringService.getHealth().pipe(catchError(() => of(null))),
      traces: this.queryTraces(),
      overview: this.monitoringService.getOverview(overviewWindow).pipe(catchError(() => of(null)))
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        this.loadingAll.set(false);
        this.health.set(result.health);
        this.traceResult.set(result.traces);
        this.syncSelectedTrace(result.traces?.traces ?? []);
        this.overview.set(result.overview);
      });
  }

  createDemoTrace(): void {
    if (!this.isStaging || this.busy()) return;
    this.sendingDemo.set(true);
    this.demoNoticeText.set(null);
    this.monitoringService.sendDemoEvent()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.sendingDemo.set(false);
          if (!result?.accepted || !result.correlationId?.trim()) {
            this.demoNoticeText.set(() => this.i18n.pick('Chưa nhận được mã truy vết. Vui lòng thử lại.', 'No trace ID received. Try again.'));
            return;
          }
          const id = result.correlationId.trim();
          this.traceWindowMinutes.set(15);
          this.traceLevelFilter.set('ALL');
          this.traceCorrelationFilter.set(id);
          this.selectedCorrelationId.set(id);
          this.demoNoticeText.set(() => this.i18n.pick('Đã tiếp nhận ', 'Received ') + id + this.i18n.pick('. Nếu chưa có kết quả, chờ vài giây rồi chọn “Truy vết”.', '. If no results appear, wait a few seconds and select “Trace”.'));
          this.searchTraces();
        },
        error: () => {
          this.sendingDemo.set(false);
          this.demoNoticeText.set(() => this.i18n.pick('Không gửi được sự kiện. Kiểm tra phiên đăng nhập hoặc chờ rồi thử lại.', 'Could not send the event. Check your session or try again later.'));
        }
      });
  }

  private queryTraces() {
    return this.monitoringService.getTraces({
      correlationId: this.traceCorrelationFilter(),
      level: this.traceLevelFilter(),
      minutes: this.traceWindowMinutes(),
      limit: 50
    }).pipe(catchError(() => of(null)));
  }

  searchTraces(): void {
    if (this.busy()) return;
    this.showResults.set(false);
    this.copyNoticeText.set(null);
    this.loadingTraces.set(true);
    this.queryTraces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        this.loadingTraces.set(false);
        this.traceResult.set(res);
        this.syncSelectedTrace(res?.traces ?? []);
      });
  }

  resetTraceFilters(): void {
    if (this.busy()) return;
    this.traceCorrelationFilter.set('');
    this.traceLevelFilter.set('ALL');
    this.demoNoticeText.set(null);
    this.traceWindowMinutes.set(120);
    this.selectedCorrelationId.set(null);
    this.searchTraces();
  }

  expandTraceWindow24h(): void {
    if (this.busy()) return;
    this.traceWindowMinutes.set(1440);
    this.searchTraces();
  }

  changeTracePage(page: number): void {
    this.recentTraces.page.set(page);
    const rows = this.recentTraces.rows();
    if (!rows.some(row => row.correlationId === this.selectedCorrelationId())) {
      this.selectedCorrelationId.set(rows[0]?.correlationId ?? null);
      this.copyNoticeText.set(null);
    }
  }

  selectTrace(correlationId: string, toggle?: HTMLButtonElement): void {
    this.copyNoticeText.set(null);
    this.selectedCorrelationId.set(correlationId);
    if (this.showResults()) {
      this.showResults.set(false);
      if (toggle?.offsetWidth) toggle.focus();
    }
  }

  async copyTraceId(id: string): Promise<void> {
    let message: () => string;
    try {
      const clipboard = this.document.defaultView?.navigator.clipboard;
      if (!clipboard) throw new Error('Clipboard unavailable');
      await clipboard.writeText(id);
      message = () => this.i18n.pick('Đã sao chép mã truy vết.', 'Trace ID copied.');
    } catch {
      message = () => this.i18n.pick('Không thể sao chép tự động. Hãy chọn mã và sao chép thủ công.', 'Automatic copy failed. Select and copy the ID manually.');
    }
    if (id === this.selectedTrace()?.correlationId) this.copyNoticeText.set(message);
  }

  private windowDuration(minutes: number): string {
    if (minutes % 60 === 0) {
      const hours = minutes / 60;
      return this.i18n.pick(`${hours} giờ`, hours === 1 ? 'hour' : `${hours} hours`);
    }
    return this.i18n.pick(`${minutes} phút`, minutes === 1 ? 'minute' : `${minutes} minutes`);
  }

  recentWindow(minutes: number): string {
    const duration = this.windowDuration(minutes);
    return this.i18n.pick(`${duration} gần đây`, `Last ${duration}`);
  }

  statusIcon(status: string): string {
    switch (this.healthStatusColor(status)) {
      case 'emerald': return 'pi pi-check-circle text-[var(--status-success-fg)]';
      case 'rose': return 'pi pi-times-circle text-[var(--status-danger-fg)]';
      default: return 'pi pi-exclamation-triangle text-[var(--status-warning-fg)]';
    }
  }

  confirmPendingPayment(item: { paymentId: string; tenantName: string; targetTierName: string; referenceCode: string }): void {
    if (this.busy()) {
      return;
    }
    this.confirmingPaymentId.set(item.paymentId);
    this.actionNotice.set(null);

    this.monitoringService
      .confirmPendingSubscriptionPayment(item.paymentId, item.referenceCode || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.confirmingPaymentId.set(null);
          const msg =
            res.message ||
            this.i18n.pick(`Đã duyệt kích hoạt gói ${res.newTierName || item.targetTierName} cho đối tác ${item.tenantName}.`, `Approved ${res.newTierName || item.targetTierName} activation for ${item.tenantName}.`);
          this.actionNotice.set({ type: 'success', message: msg });
          this.alertService.toastSuccess(msg, this.i18n.pick('Kích hoạt gói SaaS thành công', 'SaaS plan activated'));
          this.refreshAll();
        },
        error: () => {
          this.confirmingPaymentId.set(null);
          const msg = this.i18n.pick(`Không thể duyệt thanh toán cho ${item.tenantName}. Vui lòng kiểm tra trạng thái đơn hàng.`, `Could not approve payment for ${item.tenantName}. Check the order status.`);
          this.actionNotice.set({ type: 'error', message: msg });
          this.alertService.toastError(msg, this.i18n.pick('Duyệt gói thất bại', 'Plan approval failed'));
        }
      });
  }

  normalizedTiers(trace: PlatformTraceSummaryDto): CleanArchTierTraceDto[] {
    const severity = trace.highestLevel.toLowerCase();
    const summaryStatus = severity === 'warning' || severity === 'warn' ? 'warn'
      : severity === 'error' || severity === 'fatal' ? 'error' : 'idle';
    const existingByNumber = new Map<number, CleanArchTierTraceDto>();
    for (const tier of trace.tiers ?? []) {
      existingByNumber.set(tier.tierNumber, tier);
    }
    return DEFAULT_FOUR_TIERS.map(meta => {
      const found = existingByNumber.get(meta.tierNumber);
      if (found) {
        return found;
      }
      return {
        tierNumber: meta.tierNumber,
        tierKey: meta.tierKey,
        tierLabel: this.i18n.pick(meta.defaultLabel, meta.englishLabel),
        // A summary can identify the affected tier even when event details are missing.
        status: trace.failedTier === meta.tierNumber ? summaryStatus : 'idle',
        eventCount: 0,
        events: []
      };
    });
  }

  displayTierLabel(label?: string | null): string {
    if (!label || !this.i18n.isEnglish() || !label.startsWith('Tầng ')) return label ?? '';
    // Keep the API's technology names, separators and version information.
    return label.replace(/^Tầng ([1-4])(?=[: ·])/, 'Tier $1').replace('Nghiệp vụ', 'Business logic');
  }

  serviceDisplayName(svc: PlatformServiceHealthItemDto): string {
    if (svc.key === 'cache' && this.i18n.isEnglish()) return 'Cache';
    return SERVICE_FALLBACKS[svc.key]?.name || svc.name;
  }

  serviceIcon(key: string): string {
    return SERVICE_FALLBACKS[key]?.icon || 'pi pi-server';
  }

  private isHealthy(status: string): boolean {
    return ['healthy', 'up'].includes(status.toLowerCase());
  }

  healthStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case 'healthy':
      case 'up':
        return this.i18n.pick('Ổn định', 'Healthy');
      case 'degraded':
        return this.i18n.pick('Suy giảm', 'Degraded');
      case 'down':
        return this.i18n.pick('Gián đoạn', 'Down');
      case 'error':
        return this.i18n.pick('Lỗi', 'Error');
      case 'unknown':
        return this.i18n.pick('Chưa rõ', 'Unknown');
      case 'unconfigured':
        return this.i18n.pick('Chưa cấu hình', 'Unconfigured');
      default:
        return status;
    }
  }

  healthStatusColor(status: string): StatusBadgeColor {
    switch (status.toLowerCase()) {
      case 'healthy':
      case 'up':
        return 'emerald';
      case 'degraded':
        return 'amber';
      case 'down':
      case 'error':
        return 'rose';
      default:
        return 'slate';
    }
  }

  plgStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case 'up':
        return this.i18n.pick('Hoạt động', 'Online');
      case 'unconfigured':
        return this.i18n.pick('Chưa bật', 'Disabled');
      default:
        return this.i18n.pick('Lỗi kết nối', 'Connection error');
    }
  }

  traceLevelLabel(level: string): string {
    switch (level.toLowerCase()) {
      case 'error':
      case 'fatal':
        return this.i18n.pick('Lỗi', 'Error');
      case 'warning':
      case 'warn':
        return this.i18n.pick('Cảnh báo', 'Warning');
      default:
        return this.i18n.pick('Bình thường', 'Normal');
    }
  }

  traceLevelColor(level: string): StatusBadgeColor {
    switch (level.toLowerCase()) {
      case 'error':
      case 'fatal':
        return 'rose';
      case 'warning':
      case 'warn':
        return 'amber';
      default:
        return 'emerald';
    }
  }

  tierIcon(tierNumber: number): string {
    return DEFAULT_FOUR_TIERS.find(t => t.tierNumber === tierNumber)?.icon || 'pi pi-layers';
  }

  tierStatusLabel(tier: CleanArchTierTraceDto): string {
    switch (tier.status) {
      case 'error': return this.i18n.pick('Phát sinh lỗi', 'Error');
      case 'warn': return this.i18n.pick('Cảnh báo', 'Warning');
      case 'ok': return this.i18n.pick('Thông suốt', 'OK');
      default: return this.i18n.pick('Chưa có dữ liệu', 'No data');
    }
  }

  private syncSelectedTrace(traces: PlatformTraceSummaryDto[]): void {
    const current = this.selectedCorrelationId();
    const index = traces.findIndex(t => t.correlationId === current);
    if (index >= 0) {
      this.recentTraces.page.set(Math.floor(index / this.recentTraces.pageSize()) + 1);
      return;
    }
    this.recentTraces.page.set(1);
    this.selectedCorrelationId.set(traces[0]?.correlationId ?? null);
  }
}
