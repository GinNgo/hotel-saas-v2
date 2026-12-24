import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  untracked,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { forkJoin, Subject, takeUntil } from 'rxjs';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ReportService } from '../../core/services/report.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import {
  AiRevenueSummaryDto,
  RevenueSummaryDto,
  PmsKpiDto,
  GroupAnalyticsDto,
  PropertyPerformanceDto
} from '../../core/models/report.model';
import { DateRangeFilterComponent, DateRangeFilterValue } from '../../shared/components/date-range-filter/date-range-filter.component';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { ChartCardComponent, ChartCardDataset } from '../../shared/components/chart-card/chart-card.component';
import { RevenueChartsComponent } from '../../shared/components/revenue-charts/revenue-charts.component';
import { InvoiceLedgerComponent } from './components/invoice-ledger/invoice-ledger.component';
import { BUSINESS_TIMEZONE_OFFSET_HOURS, formatCalendarDate, parseCalendarDate } from '../../core/utils/date-time.util';
import { BusinessDatePipe } from '../../shared/pipes/business-date.pipe';
import { I18nService, TranslatePipe } from '../../core/i18n';

type PropertySortField = 'propertyName' | 'totalRooms' | 'revenue' | 'occupancyRate' | 'adr' | 'revPar';
type ReportsTab = 'group' | 'branch' | 'invoices';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    CommonModule,
    DateRangeFilterComponent,
    VndCurrencyPipe,
    PageHeaderComponent,
    ChartCardComponent,
    RevenueChartsComponent,
    InvoiceLedgerComponent,
    BusinessDatePipe,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reports.page.html',
  styleUrls: ['../management.css', './reports.page.css']
})
export class ReportsPage implements OnInit {
  private readonly reportService = inject(ReportService);
  readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly i18n = inject(I18nService);
  private readonly cancelData = new Subject<void>();
  private readonly cancelComparison = new Subject<void>();
  readonly periods = ['week', 'month', 'quarter', 'year'] as const;
  readonly calendarPeriod = signal('');
  readonly customPeriod = signal(false);
  readonly columns = computed<readonly PropertySortField[]>(() => this.advancedReports()
    ? ['propertyName', 'totalRooms', 'revenue', 'occupancyRate', 'adr', 'revPar']
    : ['propertyName', 'totalRooms', 'revenue', 'occupancyRate']);
  readonly activeTab = signal<ReportsTab>(this.resolveInitialTab());
  isLoading = signal(false);
  isExporting = signal(false);
  loadError = signal<string | null>(null);
  aiSummary = signal<AiRevenueSummaryDto | null>(null);
  isLoadingAiSummary = signal(false);
  aiSummaryError = signal<string | null>(null);
  readonly prioritizing = signal(false);
  private readonly subscriptions = inject(SubscriptionService);
  readonly advancedReports = signal(false);
  readonly canPrioritize = computed(() => this.advancedReports() && this.authService.hasPermission('AI_FEATURES', 1));
  readonly priorityStatus = signal<'reports.summary.priorityFailed' | 'reports.summary.priorityUnavailable' | null>(null);
  selectedDays = signal(30);
  roomTypes = signal<Array<{ id: string; name: string }>>([]);
  selectedRoomTypeId = signal('');

  readonly propertySortField = signal<PropertySortField>('revenue');
  readonly propertySortDirection = signal<'asc' | 'desc'>('desc');

  fromDate = '';
  toDate = '';

  kpi = signal<PmsKpiDto | null>(null);
  revenueSummary = signal<RevenueSummaryDto | null>(null);
  groupAnalytics = signal<GroupAnalyticsDto | null>(null);

  readonly sortedProperties = computed<PropertyPerformanceDto[]>(() => {
    const props = [...(this.groupAnalytics()?.properties ?? [])];
    const field = this.propertySortField();
    const dir = this.propertySortDirection() === 'asc' ? 1 : -1;

    return props.sort((a, b) => {
      if (field === 'propertyName') {
        return a.propertyName.localeCompare(b.propertyName, 'vi') * dir;
      }
      return ((a[field] ?? 0) - (b[field] ?? 0)) * dir;
    });
  });

  readonly overview = computed(() => {
    const group = this.groupAnalytics();
    if (group) return {
      ...group,
      occupancyRate: group.averageOccupancyRate,
      averageDailyRate: group.portfolioAdr,
      revPAR: group.portfolioRevPar
    };
    return this.kpi();
  });

  readonly payments = computed(() => {
    const rows = this.groupAnalytics()?.paymentDistribution ?? this.revenueSummary()?.paymentBreakdown ?? [];
    const amount = rows.reduce((sum, row) => sum + row.amount, 0);
    const count = rows.reduce((sum, row) => sum + row.count, 0);
    return {
      amount, count,
      rows: [...rows].sort((a, b) => b.amount - a.amount).map(row => ({
        ...row, share: amount > 0 ? row.amount / amount * 100 : 0
      }))
    };
  });

  readonly trend = computed(() => {
    const days = this.groupAnalytics()?.dailyTrends ?? this.revenueSummary()?.dailySeries ?? [];
    const monthly = days.length > 92;
    const values = new Map<string, number>();
    for (const day of days) {
      const key = monthly ? day.date.slice(0, 7) : day.date;
      const amount = 'revenue' in day ? day.revenue : day.totalRevenue;
      values.set(key, (values.get(key) ?? 0) + amount);
    }
    const labels = [...values.keys()].map(key =>
      monthly ? key.split('-').reverse().join('/') : key.slice(5).split('-').reverse().join('/'));
    const datasets: ChartCardDataset[] = [{
      label: this.i18n.t('reports.summary.revenue'),
      data: [...values.values()],
      backgroundColor: '#059669',
      borderColor: '#047857'
    }];
    return { monthly, labels, datasets };
  });

  readonly groupPerformanceLabels = computed(() => this.sortedProperties().map(property => property.propertyName));
  readonly groupPerformanceRevenue = computed(() => this.sortedProperties().map(property => property.revenue));
  readonly groupPerformanceOccupancy = computed(() => this.sortedProperties().map(property => property.occupancyRate));
  readonly groupPaymentLabels = computed(() => (this.groupAnalytics()?.paymentDistribution ?? []).map(item => item.method));
  readonly groupPaymentValues = computed(() => (this.groupAnalytics()?.paymentDistribution ?? []).map(item => item.amount));
  readonly groupSourceLabels = computed(() => (this.groupAnalytics()?.channelDistribution ?? []).map(item => item.channel));
  readonly groupSourceValues = computed(() => (this.groupAnalytics()?.channelDistribution ?? []).map(item => item.bookingsCount));
  readonly branchPaymentLabels = computed(() => (this.revenueSummary()?.paymentBreakdown ?? []).map(item => item.method));
  readonly branchPaymentValues = computed(() => (this.revenueSummary()?.paymentBreakdown ?? []).map(item => item.amount));

  private roomTypesRequested = false;
  private readonly cancelTypes = new Subject<void>();
  private readonly route = inject(ActivatedRoute, { optional: true });
  private scopeId = this.authService.activePropertyId();

  constructor() {
    effect(() => {
      const id = this.authService.activePropertyId();
      if (id === this.scopeId) return;
      untracked(() => {
        this.scopeId = id;
        this.cancelTypes.next();
        this.roomTypes.set([]);
        this.roomTypesRequested = false;
        this.selectedRoomTypeId.set('');
        if (this.activeTab() !== 'invoices') this.activeTab.set(this.resolveInitialTab());
        this.loadData();
      });
    });
  }

  private resolveInitialTab(): 'group' | 'branch' {
    return !this.authService.isTenantWide || !!this.authService.activePropertyId()
      ? 'branch'
      : 'group';
  }

  private getScopedPropertyId(): string | undefined {
    const activePropId = this.authService.activePropertyId();
    if (!this.authService.isTenantWide || this.activeTab() === 'branch') {
      return activePropId || undefined;
    }
    return undefined;
  }

  ngOnInit(): void {
    this.scopeId = this.authService.activePropertyId();
    const group = this.authService.isTenantWide && this.route?.snapshot.queryParamMap.get('scope') === 'group';
    this.activeTab.set(group ? 'group' : this.resolveInitialTab());
    this.selectQuickPeriod(30);
  }

  togglePropertySort(field: PropertySortField): void {
    if (this.propertySortField() === field) {
      this.propertySortDirection.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.propertySortField.set(field);
      this.propertySortDirection.set(field === 'propertyName' ? 'asc' : 'desc');
    }
  }

  getPropertyAriaSort(field: PropertySortField): 'ascending' | 'descending' | 'none' {
    if (this.propertySortField() !== field) return 'none';
    return this.propertySortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  getSortIcon(isActive: boolean, dir: 'asc' | 'desc'): string {
    if (!isActive) return 'pi-sort-alt text-slate-400';
    return dir === 'asc' ? 'pi-sort-amount-up-alt' : 'pi-sort-amount-down';
  }

  onRoomTypeChange(roomTypeId: string): void {
    this.selectedRoomTypeId.set(roomTypeId);
    this.loadData();
  }

  switchTab(tab: ReportsTab): void {
    if (tab === 'group' && !this.authService.isTenantWide) {
      return;
    }
    if (tab === this.activeTab()) return;
    this.activeTab.set(tab);
    this.loadData();
  }

  private businessToday(): Date {
    const today = new Date(Date.now() + BUSINESS_TIMEZONE_OFFSET_HOURS * 3600000);
    return new Date(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 12);
  }

  selectQuickPeriod(days: number): void {
    this.customPeriod.set(false);
    this.calendarPeriod.set('');
    this.selectedDays.set(days);
    const end = this.businessToday();
    const start = new Date(end);
    start.setDate(end.getDate() - (days - 1));

    this.toDate = formatCalendarDate(end);
    this.fromDate = formatCalendarDate(start);
    this.loadData();
  }

  selectCalendarPeriod(period: 'week' | 'month' | 'quarter' | 'year'): void {
    this.customPeriod.set(false);
    this.calendarPeriod.set(period);
    const today = this.businessToday();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    let start: Date;
    if (period === 'week') {
      start = new Date(end);
      const daysSinceMonday = (end.getDay() + 6) % 7;
      start.setDate(end.getDate() - daysSinceMonday);
    } else if (period === 'month') {
      start = new Date(end.getFullYear(), end.getMonth(), 1, 12);
    } else if (period === 'quarter') {
      start = new Date(end.getFullYear(), Math.floor(end.getMonth() / 3) * 3, 1, 12);
    } else {
      start = new Date(end.getFullYear(), 0, 1, 12);
    }
    this.fromDate = formatCalendarDate(start);
    this.toDate = formatCalendarDate(end);
    this.selectedDays.set(0);
    this.loadData();
  }

  onReportDateFilterChange(val: DateRangeFilterValue | null): void {
    if (!val) {
      if (this.selectedDays() !== 30) this.selectQuickPeriod(30);
      return;
    }
    if (val.fromDate && val.toDate && (this.fromDate !== val.fromDate || this.toDate !== val.toDate)) {
      this.calendarPeriod.set('');
      this.fromDate = val.fromDate;
      this.toDate = val.toDate;
      this.selectedDays.set(0);
      this.loadData();
    }
  }

  choosePeriod(value: string): void {
    const period = this.periods.find(key => key === value);
    if (period) this.selectCalendarPeriod(period);
  }

  readonly revenueDelta = computed(() => {
    const value = this.aiSummary()?.comparison?.percentageChange?.revenue;
    return value != null && Number.isFinite(value) ? value : null;
  });

  readonly comparisonRows = computed(() => {
    const data = this.overview();
    if (!data) return [];
    const comparison = this.aiSummary()?.comparison;
    const metrics = {
      revenue: data.totalRevenue,
      occupancy: data.occupancyRate,
      adr: data.averageDailyRate,
      revPar: data.revPAR,
      bookings: data.totalBookings,
      cancellationRate: data.cancellationRate
    };
    return (Object.keys(metrics) as (keyof typeof metrics)[])
      .filter(key => this.advancedReports() || (key !== 'adr' && key !== 'revPar'))
      .map(key => ({
        key, current: metrics[key],
        previous: comparison?.previousPeriod?.[key],
        delta: comparison?.percentageChange?.[key] ?? null,
        money: key === 'revenue' || key === 'adr' || key === 'revPar',
        unit: key === 'occupancy' || key === 'cancellationRate' ? '%' : ''
      }));
  });

  previousRange(): string {
    const start = parseCalendarDate(this.fromDate);
    const end = parseCalendarDate(this.toDate);
    if (!start || !end) return '';
    const days = 1 + Math.round((end.getTime() - start.getTime()) / 86400000);
    end.setTime(start.getTime());
    end.setDate(end.getDate() - 1);
    start.setDate(start.getDate() - days);
    const format = (date: Date) => formatCalendarDate(date).split('-').reverse().join('/');
    return format(start) + ' – ' + format(end);
  }

  loadData(): void {
    this.cancelData.next();
    this.cancelComparison.next();
    this.prioritizing.set(false);
    this.priorityStatus.set(null);
    this.kpi.set(null);
    this.revenueSummary.set(null);
    this.groupAnalytics.set(null);
    this.loadError.set(null);
    this.aiSummary.set(null);
    this.aiSummaryError.set(null);
    this.isLoadingAiSummary.set(false);

    if (this.activeTab() === 'invoices') {
      this.isLoading.set(false);
      return;
    }
    if (!this.authService.isTenantWide) this.activeTab.set('branch');
    this.isLoading.set(true);
    this.advancedReports.set(false);
    this.subscriptions.getFeatures()
      .pipe(takeUntil(this.cancelData), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: features => {
          if (features?.hasAdvancedReports === true) {
            this.advancedReports.set(true);
            this.loadAiSummary();
          }
        },
        error: () => this.advancedReports.set(false)
      });
    const failed = () => {
      this.isLoading.set(false);
      this.loadError.set(this.i18n.t('reports.summary.failed'));
    };
    if (this.activeTab() === 'group') {
      this.reportService.getGroupAnalytics(this.fromDate, this.toDate)
        .pipe(takeUntil(this.cancelData), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: group => {
            this.groupAnalytics.set(group);
            this.isLoading.set(false);
          },
          error: failed
        });
      return;
    }
    const propertyId = this.getScopedPropertyId();
    if (!this.roomTypesRequested) {
      this.roomTypesRequested = true;
      this.reportService.getRoomTypes(propertyId)
        .pipe(takeUntil(this.cancelTypes), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: types => this.roomTypes.set(types),
          error: () => { this.roomTypesRequested = false; }
        });
    }

    const roomType = this.selectedRoomTypeId();
    forkJoin({
      kpi: this.reportService.getPmsKpi(this.fromDate, this.toDate, propertyId, roomType),
      revenue: this.reportService.getRevenueSummary(this.fromDate, this.toDate, propertyId, roomType)
    }).pipe(takeUntil(this.cancelData), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.kpi.set(result.kpi);
          this.revenueSummary.set(result.revenue);
          this.isLoading.set(false);
        },
        error: failed
      });
  }

  /** Loads the AI period-comparison narrative and KPI deltas independently of raw chart queries. */
  loadAiSummary(prioritize = false): void {
    if (!this.advancedReports() || this.activeTab() === 'invoices') return;
    if (prioritize && (this.prioritizing() || !this.canPrioritize())) return;
    this.cancelComparison.next();
    const isGroupTab = this.activeTab() === 'group' && this.authService.isTenantWide;
    const propertyId = isGroupTab ? undefined : (this.authService.activePropertyId() || undefined);
    const roomTypeId = isGroupTab ? undefined : (this.selectedRoomTypeId() || undefined);

    this.prioritizing.set(prioritize);
    this.priorityStatus.set(null);
    this.isLoadingAiSummary.set(!prioritize);
    this.aiSummaryError.set(null);

    this.reportService
      .getAiRevenueSummary(this.fromDate, this.toDate, propertyId, roomTypeId, prioritize)
      .pipe(takeUntil(this.cancelComparison), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: summary => {
          this.aiSummary.set(summary);
          this.prioritizing.set(false);
          if (prioritize && summary.isFallback) this.priorityStatus.set('reports.summary.priorityUnavailable');
          this.isLoadingAiSummary.set(false);
        },
        error: () => {
          this.prioritizing.set(false);
          if (prioritize && this.aiSummary()) {
            this.priorityStatus.set('reports.summary.priorityFailed');
            return;
          }
          this.aiSummary.set(null);
          this.aiSummaryError.set(this.i18n.t('reports.summary.compareError'));
          this.isLoadingAiSummary.set(false);
        }
      });
  }

  /** Formats relative percentage change against the prior period. */
  formatDeltaPercent(value: number | null | undefined): string {
    if (value == null || !Number.isFinite(value)) {
      return this.i18n.t('reports.summary.noBase');
    }
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toLocaleString(this.i18n.isVietnamese() ? 'vi-VN' : 'en-US')}%`;
  }

  /** Maps positive or negative period delta to semantic trend colors. */
  getDeltaClass(value: number | null | undefined, invert = false): string {
    if (value == null || !Number.isFinite(value) || value === 0) {
      return 'text-slate-500 dark:text-slate-400';
    }
    return (invert ? value < 0 : value > 0)
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-rose-600 dark:text-rose-400';
  }

  getMaxRevenue(): number {
    const series = this.revenueSummary()?.dailySeries ?? [];
    if (series.length === 0) return 1;
    return Math.max(...series.map(s => s.revenue), 1);
  }

  getMaxGroupDailyRevenue(): number {
    const trends = this.groupAnalytics()?.dailyTrends ?? [];
    if (trends.length === 0) return 1;
    return Math.max(...trends.map(t => t.totalRevenue), 1);
  }

  private getExportRoomTypeId(): string | undefined {
    return this.activeTab() === 'branch' ? this.selectedRoomTypeId() || undefined : undefined;
  }

  exportCsv(): void {
    const { fromDate, toDate } = this;
    this.isExporting.set(true);
    this.reportService
      .exportCsv(this.fromDate, this.toDate, this.getScopedPropertyId(), this.getExportRoomTypeId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.isExporting.set(false);
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `BaoCao_DoanhThu_${fromDate}_${toDate}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          this.alertService.toastSuccess('File CSV (UTF-8 BOM) đã được tải về máy tính, sẵn sàng mở bằng Excel.', 'Xuất file thành công');
        },
        error: () => {
          this.isExporting.set(false);
          this.alertService.toastError('Không thể tạo file báo cáo. Vui lòng thử lại sau.', 'Lỗi xuất báo cáo');
        }
      });
  }

  exportExcel(): void {
    const { fromDate, toDate } = this;
    this.isExporting.set(true);
    this.reportService
      .exportExcel(this.fromDate, this.toDate, this.getScopedPropertyId(), this.getExportRoomTypeId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.isExporting.set(false);
          this.downloadBlob(blob, `BaoCao_DoanhThu_${fromDate}_${toDate}.xlsx`);
          this.alertService.toastSuccess('Báo cáo Excel đã được tải về.', 'Xuất file thành công');
        },
        error: () => {
          this.isExporting.set(false);
          this.alertService.toastError('Không thể tạo file Excel. Vui lòng thử lại sau.', 'Lỗi xuất báo cáo');
        }
      });
  }

  exportPdf(): void {
    const { fromDate, toDate } = this;
    this.isExporting.set(true);
    this.reportService
      .exportPdf(this.fromDate, this.toDate, this.getScopedPropertyId(), this.getExportRoomTypeId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: blob => {
          this.isExporting.set(false);
          this.downloadBlob(blob, `BaoCao_DoanhThu_${fromDate}_${toDate}.pdf`);
          this.alertService.toastSuccess('Báo cáo PDF đã được tải về.', 'Xuất file thành công');
        },
        error: () => {
          this.isExporting.set(false);
          this.alertService.toastError('Không thể tạo file PDF. Vui lòng thử lại sau.', 'Lỗi xuất báo cáo');
        }
      });
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(url);
  }
}
