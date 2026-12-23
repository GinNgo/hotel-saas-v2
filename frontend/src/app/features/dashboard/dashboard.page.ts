import {
  Component,
  DestroyRef,
  inject,
  signal,
  effect,
  computed,
  untracked,
  OnInit,
  ChangeDetectionStrategy
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AuthService } from '../../core/services/auth.service';
import { RoomService } from '../../core/services/room.service';
import { ReservationService } from '../../core/services/reservation.service';
import { PaymentService } from '../../core/services/payment.service';
import { PropertyManagementService } from '../../core/services/property-management.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { AdminContractsService } from '../../core/services/admin-contracts.service';
import {
  DashboardSummaryDto,
  PlatformGovernanceService,
  PlatformOverviewDto
} from '../../core/services/platform-governance.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoomDto } from '../../core/models/room.model';
import { RoomStatus } from '../../core/models/enums';
import { ReservationDto } from '../../core/models/reservation.model';
import { PaymentSummaryDto } from '../../core/models/payment.model';
import { TenantPropertySummaryDto } from '../../core/models/public-booking.model';
import { TenantSubscriptionDto } from '../../core/models/subscription.model';
import { AuditLogListItem } from '../../core/models/audit-log.model';
import { AdminSubscriptionPlanDto } from '../../core/models/admin-plan.model';
import { TenantContractDto } from '../../core/models/admin-contract.model';
import { ChartCardComponent, ChartCardDataset } from '../../shared/components/chart-card/chart-card.component';
import { RevenueChartsComponent } from '../../shared/components/revenue-charts/revenue-charts.component';
import { BusinessDatePipe } from '../../shared/pipes/business-date.pipe';
import {
  computePlatformMetrics,
  computeChainHqMetrics,
  computePropertyRoomMetrics
} from '../../core/utils/dashboard-metrics.util';
import {
  getAuditActionBadgeClass,
  getAuditActionLabel,
  getAuditEntityDisplayLabel,
  getFriendlyAuditSummary
} from '../../core/utils/audit-log-display.util';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { I18nService, TranslatePipe } from '../../core/i18n';

export type DashboardViewMode = 'PLATFORM' | 'HQ' | 'PROPERTY';
type PlatformContractSortField = 'contractNumber' | 'tenantName' | 'contractValue' | 'status';

/**
 * Trang Dashboard Đa Ngữ Cảnh (Multi-Context Executive & Operational Dashboard):
 * 1. PLATFORM (SuperAdmin): Tổng quan Nền tảng SaaS, Hợp đồng Đối tác, Doanh số cam kết & Cấu hình Gói cước.
 * 2. HQ (Chủ cơ sở / Cơ sở tổng - Chuỗi): Tổng quan toàn chuỗi khách sạn, KPI hợp nhất các chi nhánh, Gói cước SaaS & Nhật ký kiểm toán chuỗi.
 * 3. PROPERTY (Vận hành Cơ sở / Chi nhánh cụ thể): Sơ đồ buồng phòng, tỷ lệ phòng sạch, đơn đặt phòng & thu ngân ca trực tiếp.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, PageHeaderComponent, EmptyStateComponent, StatusBadgeComponent, ChartCardComponent, RevenueChartsComponent, BusinessDatePipe, VndCurrencyPipe, TranslatePipe],
  templateUrl: './dashboard.page.html',
  styleUrls: ['../management.css', './dashboard.page.css']
})
export class DashboardPage implements OnInit {
  readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly cancelProperty = new Subject<void>();
  private readonly cancelHq = new Subject<void>();
  private readonly cancelOperations = new Subject<void>();
  readonly hqError = signal(false);
  readonly paymentError = signal(false);
  readonly roomListError = signal(false);
  readonly reservationError = signal(false);
  readonly loadingRoomList = signal(false);
  readonly loadingPayments = signal(false);
  readonly loadingReservations = signal(false);
  readonly lastUpdated = signal<Date | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notification = inject(NotificationService);
  private readonly roomService = inject(RoomService);
  private readonly reservationService = inject(ReservationService);
  private readonly paymentService = inject(PaymentService);
  private readonly propertyService = inject(PropertyManagementService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly auditLogService = inject(AuditLogService);
  private readonly adminPlansService = inject(AdminPlansService);
  private readonly adminContractsService = inject(AdminContractsService);
  private readonly platformGovernanceService = inject(PlatformGovernanceService, { optional: true });

  readonly currentUser = toSignal(this.authService.currentUser$, {
    initialValue: this.authService.currentUser
  });
  readonly membershipsSignal = toSignal(this.authService.memberships$, {
    initialValue: this.authService.memberships
  });

  readonly isSuperAdmin = computed(() => this.currentUser()?.globalRole === 'SuperAdmin');

  readonly branchMemberships = computed(() =>
    (this.membershipsSignal() || []).filter(m => !!m.propertyId)
  );

  readonly canViewChainHq = computed(() => {
    if (this.isSuperAdmin()) return false;
    const role = this.currentUser()?.globalRole;
    if (role === 'Owner' || this.authService.isTenantWide) return true;
    if (this.branchMemberships().length > 1) return true;
    return this.authService.hasPermission('PROPERTIES', 1);
  });

  readonly tenantBrandName = computed(() => {
    const first = (this.membershipsSignal() || [])[0];
    return first?.tenantName || 'Chuỗi Khách Sạn';
  });

  readonly viewMode = signal<'HQ' | 'PROPERTY'>('PROPERTY');
  readonly switchingBranchId = signal<string | null>(null);

  // Platform SuperAdmin state
  readonly loadingPlatform = signal(false);
  readonly platformOverview = signal<PlatformOverviewDto | null>(null);
  readonly platformPlans = signal<AdminSubscriptionPlanDto[]>([]);
  readonly platformContracts = signal<TenantContractDto[]>([]);
  readonly contractSortField = signal<PlatformContractSortField>('contractValue');
  readonly contractSortDir = signal<'asc' | 'desc'>('desc');
  readonly platformMetrics = computed(() =>
    computePlatformMetrics(this.platformPlans(), this.platformContracts())
  );

  readonly sortedPlatformContracts = computed<TenantContractDto[]>(() => {
    const list = [...this.platformContracts()];
    const field = this.contractSortField();
    const dir = this.contractSortDir() === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      if (field === 'contractValue') {
        return ((a.contractValue ?? 0) - (b.contractValue ?? 0)) * dir;
      }
      return String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'vi') * dir;
    });
  });

  readonly platformPlanChartLabels = computed<readonly string[]>(() => {
    const breakdown = this.platformOverview()?.planBreakdown ?? [];
    if (breakdown.length > 0) {
      return breakdown.map(p => `${p.name} (${p.activeTenantsCount} Tenant)`);
    }
    return this.platformPlans().map(p => p.name);
  });

  readonly platformPlanChartDatasets = computed<readonly ChartCardDataset[]>(() => {
    const breakdown = this.platformOverview()?.planBreakdown ?? [];
    if (breakdown.length > 0) {
      return [
        {
          label: 'MRR ước tính',
          data: breakdown.map(p => p.estimatedMrr),
          backgroundColor: '#4f46e5',
          borderColor: '#4338ca'
        }
      ];
    }
    const plans = this.platformPlans();
    if (plans.length === 0) return [];
    return [
      {
        label: 'MRR ước tính',
        data: plans.map(p => p.estimatedMonthlyRevenue ?? 0),
        backgroundColor: '#4f46e5',
        borderColor: '#4338ca'
      }
    ];
  });

  // Chain HQ state
  readonly loadingHq = signal(false);
  readonly chainProperties = signal<TenantPropertySummaryDto[]>([]);
  readonly subscription = signal<TenantSubscriptionDto | null>(null);
  readonly chainAuditLogs = signal<AuditLogListItem[]>([]);
  readonly chainMetrics = computed(() => computeChainHqMetrics(this.chainProperties()));

  readonly hqBranchChartLabels = computed<readonly string[]>(() =>
    this.chainProperties().map(p => p.code || p.name)
  );

  readonly hqBranchRevenueValues = computed<readonly number[]>(() =>
    this.chainProperties().map(property => property.todayRevenue || 0)
  );

  readonly hqBranchOccupancyValues = computed<readonly number[]>(() =>
    this.chainProperties().map(property => property.totalRooms > 0
      ? (property.occupiedRooms / property.totalRooms) * 100
      : 0)
  );

  // Property Operational state
  readonly propertySummary = signal<DashboardSummaryDto | null>(null);
  canManageRooms(): boolean { return this.authService.hasPermission('ROOMS', 1); }
  canManageRoomTypes(): boolean { return this.authService.hasPermission('ROOM_TYPES', 1); }

  readonly todayDateString = computed(() =>
    (this.lastUpdated() ?? new Date()).toLocaleDateString(this.i18n.isVietnamese() ? 'vi-VN' : 'en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    })
  );
  readonly loading = signal(true);
  error = signal<string | null>(null);
  rooms = signal<RoomDto[]>([]);
  totalRooms = signal(0);
  cleanRooms = signal(0);
  occupiedRooms = signal(0);
  dirtyRooms = signal(0);
  cleaningRooms = signal(0);
  oosRooms = signal(0);

  readonly readyRate = computed(() => {
    const summary = this.propertySummary();
    if (summary) return Math.round(summary.readyRatePercent);
    const total = this.totalRooms();
    if (total <= 0) return 0;
    return Math.round((this.cleanRooms() / total) * 100);
  });

  readonly roomSegments = computed(() => [
    { key: RoomStatus.Occupied, count: this.occupiedRooms(), color: '#3976bd' },
    { key: RoomStatus.Clean, count: this.cleanRooms(), color: '#059669' },
    { key: RoomStatus.Dirty, count: this.dirtyRooms(), color: '#dc5366' },
    { key: RoomStatus.Cleaning, count: this.cleaningRooms(), color: '#d99722' },
    { key: RoomStatus.OutOfService, count: this.oosRooms(), color: '#8492a6' }
  ]);

  readonly recentReservations = signal<ReservationDto[]>([]);
  readonly paymentSummary = signal<PaymentSummaryDto | null>(null);
  readonly otherCollections = computed(() => {
    const p = this.paymentSummary();
    return p ? p.totalCollected - p.cashCollected - p.bankTransferCollected - p.creditCardCollected : 0;
  });

  constructor() {
    effect(() => {
      const platform = this.isSuperAdmin();
      const propertyId = this.authService.activePropertyId();
      const mode = this.viewMode();
      untracked(() => {
        if (platform) {
          this.loadPlatformDashboard();
        } else if (mode === 'HQ') {
          this.clearProperty();
          this.loadChainHqData();
        } else if (!propertyId && this.canViewChainHq()) {
          this.viewMode.set('HQ');
        } else {
          this.cancelHq.next();
          this.chainProperties.set([]);
          this.chainAuditLogs.set([]);
          this.subscription.set(null);
          this.loadDashboardData();
        }
      });
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      if (params.get('mode') === 'hq' && this.canViewChainHq()) {
        this.viewMode.set('HQ');
      } else if (params.get('mode') === 'property' && this.authService.activePropertyId()) {
        this.viewMode.set('PROPERTY');
      }
    });
  }

  toggleContractSort(field: PlatformContractSortField): void {
    if (this.contractSortField() === field) {
      this.contractSortDir.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.contractSortField.set(field);
      this.contractSortDir.set(field === 'contractValue' ? 'desc' : 'asc');
    }
  }

  getContractAriaSort(field: PlatformContractSortField): 'ascending' | 'descending' | 'none' {
    if (this.contractSortField() !== field) return 'none';
    return this.contractSortDir() === 'asc' ? 'ascending' : 'descending';
  }

  quickSwitchBranch(propertyId: string): void {
    if (!propertyId || this.switchingBranchId()) return;
    if (this.authService.activePropertyId() === propertyId) {
      this.viewMode.set('PROPERTY');
      return;
    }
    this.switchingBranchId.set(propertyId);
    this.authService.switchContext(propertyId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.switchingBranchId.set(null);
          this.viewMode.set('PROPERTY');
        },
        error: () => {
          this.switchingBranchId.set(null);
          this.notification.error(this.i18n.t('dashboard.desk.switchError'));
        }
      });
  }

  loadPlatformDashboard(): void {
    this.loadingPlatform.set(true);

    this.platformGovernanceService
      ?.getPlatformOverview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: overview => {
          this.platformOverview.set(overview);
        },
        error: () => {
          this.platformOverview.set(null);
        }
      });

    this.adminPlansService
      .getAllPlans()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: plans => {
          this.platformPlans.set(plans || []);
          this.loadingPlatform.set(false);
        },
        error: () => {
          this.loadingPlatform.set(false);
        }
      });

    this.adminContractsService
      .getAllContracts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: contracts => {
          this.platformContracts.set(contracts || []);
        },
        error: () => {}
      });
  }

  loadChainHqData(): void {
    if (this.isSuperAdmin()) return;
    this.cancelHq.next();
    this.hqError.set(false);
    this.lastUpdated.set(null);
    this.chainProperties.set([]);
    this.subscription.set(null);
    this.chainAuditLogs.set([]);

    if (this.authService.hasPermission('PROPERTIES', 1)) {
      this.loadingHq.set(true);
      this.propertyService
        .getTenantProperties()
        .pipe(takeUntil(this.cancelHq), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: props => {
            this.chainProperties.set(props || []);
            this.lastUpdated.set(new Date());
            this.loadingHq.set(false);
          },
          error: () => {
            this.hqError.set(true);
            this.loadingHq.set(false);
          }
        });
    } else {
      this.chainProperties.set([]);
      this.loadingHq.set(false);
    }

    if (this.authService.hasPermission('SUBSCRIPTIONS', 1)) {
      this.subscriptionService
        .getCurrentSubscription()
        .pipe(takeUntil(this.cancelHq), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: sub => {
            this.subscription.set(sub);
          },
          error: () => {}
        });
    }

    const propId = this.authService.activePropertyId();
    if (propId && this.authService.hasPermission('AUDIT_LOGS', 1)) {
      this.auditLogService
        .getAuditLogs({ propertyId: propId, page: 1, pageSize: 6 })
        .pipe(takeUntil(this.cancelHq), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: res => {
            if (this.authService.activePropertyId() !== propId) return;
            const items = res?.data?.items || [];
            this.chainAuditLogs.set(items);
          },
          error: () => {}
        });
    } else {
      this.chainAuditLogs.set([]);
    }
  }

  private clearProperty(): void {
    this.cancelProperty.next();
    this.cancelOperations.next();
    this.propertySummary.set(null);
    this.rooms.set([]);
    this.paymentSummary.set(null);
    this.recentReservations.set([]);
    this.lastUpdated.set(null);
    this.totalRooms.set(0);
    this.cleanRooms.set(0);
    this.occupiedRooms.set(0);
    this.dirtyRooms.set(0);
    this.cleaningRooms.set(0);
    this.oosRooms.set(0);
  }

  loadDashboardData(): void {
    if (this.isSuperAdmin()) return;
    this.clearProperty();
    const id = this.authService.activePropertyId();
    const summary = id && this.authService.hasPermission('DASHBOARD', 1)
      ? this.platformGovernanceService?.getDashboardSummary(id) : null;
    const list = id && this.authService.hasPermission('ROOMS', 1)
      ? this.roomService.getRooms({ page: 1, pageSize: 12 }) : null;

    this.error.set(null);
    this.roomListError.set(false);
    this.loading.set(!!summary || !!list);
    this.loadingRoomList.set(!!list);
    const unavailable = () => {
      this.loading.set(false);
      this.error.set(this.i18n.t('dashboard.desk.summaryError'));
    };
    summary?.pipe(takeUntil(this.cancelProperty), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        if (this.authService.activePropertyId() !== id) return;
        this.propertySummary.set(data);
        this.setRoomCounts(data.totalRooms, data.cleanRooms, data.occupiedRooms, data.dirtyRooms,
          data.cleaningRooms, data.outOfServiceRooms);
      },
      error: unavailable
    });
    list?.pipe(takeUntil(this.cancelProperty), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        if (this.authService.activePropertyId() !== id) return;
        this.loadingRoomList.set(false);
        this.rooms.set(res.items);
        // A preview page cannot establish property-wide counts.
        if (!summary) {
          if (res.totalCount !== res.items.length) return unavailable();
          const counts = computePropertyRoomMetrics(res.items);
          this.setRoomCounts(counts.totalRooms, counts.cleanRooms, counts.occupiedRooms,
            counts.dirtyRooms, counts.cleaningRooms, counts.oosRooms);
        }
      },
      error: () => {
        this.loadingRoomList.set(false);
        this.roomListError.set(true);
        if (!summary) unavailable();
      }
    });
    this.loadOperationalMetrics();
  }

  private setRoomCounts(total: number, clean: number, occupied: number, dirty: number,
    cleaning: number, outOfService: number): void {
    this.totalRooms.set(total);
    this.cleanRooms.set(clean);
    this.occupiedRooms.set(occupied);
    this.dirtyRooms.set(dirty);
    this.cleaningRooms.set(cleaning);
    this.oosRooms.set(outOfService);
    this.loading.set(false);
    this.lastUpdated.set(new Date());
  }

  loadOperationalMetrics(): void {
    this.cancelOperations.next();
    this.recentReservations.set([]);
    this.paymentSummary.set(null);
    this.paymentError.set(false);
    this.reservationError.set(false);
    const propertyId = this.authService.activePropertyId();
    const reservations = !!propertyId && this.authService.hasPermission('RESERVATIONS', 1);
    const payments = !!propertyId && this.authService.hasPermission('PAYMENTS', 1);
    this.loadingReservations.set(reservations);
    this.loadingPayments.set(payments);

    if (reservations) {
      this.reservationService.getReservations({ propertyId, page: 1, pageSize: 6 })
        .pipe(takeUntil(this.cancelOperations), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: res => {
            this.loadingReservations.set(false);
            if (this.authService.activePropertyId() === propertyId && this.authService.hasPermission('RESERVATIONS', 1)) {
              this.recentReservations.set(res.items);
            }
          },
          error: () => {
            this.loadingReservations.set(false);
            this.reservationError.set(true);
          }
        });
    }
    if (payments) {
      this.paymentService.getPaymentSummary(propertyId)
        .pipe(takeUntil(this.cancelOperations), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: data => {
            this.loadingPayments.set(false);
            if (this.authService.activePropertyId() === propertyId && this.authService.hasPermission('PAYMENTS', 1)) {
              this.paymentSummary.set(data);
            }
          },
          error: () => {
            this.loadingPayments.set(false);
            this.paymentError.set(true);
          }
        });
    }
  }

  getAuditEntityLabel(entityName?: string | null): string {
    return getAuditEntityDisplayLabel(entityName);
  }

  getAuditActionLabel(action?: string | null): string {
    return getAuditActionLabel(action);
  }

  getAuditActionBadgeClass(action?: string | null): string {
    return getAuditActionBadgeClass(action);
  }

  getAuditSummary(log: AuditLogListItem): string {
    if (log.changeSummary?.trim()) {
      return getFriendlyAuditSummary(log.changeSummary, log.action, log.entityName);
    }
    return `Thay đổi bởi ${log.userFullName || log.userEmail || 'Hệ thống'}`;
  }
}
