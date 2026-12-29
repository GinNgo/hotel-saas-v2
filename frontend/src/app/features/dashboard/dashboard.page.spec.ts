import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nService } from '../../core/i18n';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './dashboard.page';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoomService } from '../../core/services/room.service';
import { ReservationService } from '../../core/services/reservation.service';
import { PaymentService } from '../../core/services/payment.service';
import { PropertyManagementService } from '../../core/services/property-management.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import { PlatformGovernanceService } from '../../core/services/platform-governance.service';
import { ReservationDto } from '../../core/models/reservation.model';
import { PaymentSummaryDto } from '../../core/models/payment.model';
import { TenantPropertySummaryDto } from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized in shared test runner
}

describe('DashboardPage — Permission-Gating & Context Isolation Regression (Week 08 P1)', () => {
  const PROP_A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const PROP_B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

  function setupDashboard(initialPermissions: Set<string>, initialPropId: string | null = PROP_A) {
    const granted = new Set(initialPermissions);
    const activePropertyId = signal<string | null>(initialPropId);
    const currentUser$ = new BehaviorSubject({ id: 'user-1', fullName: 'Staff', globalRole: 'TenantStaff' });
    const memberships$ = new BehaviorSubject([{ propertyId: PROP_A, propertyName: 'Branch A', staffRole: 'Housekeeper' }]);

    const authMock = {
      activePropertyId,
      activePropertyName: signal<string | null>('Branch A'),
      activePropertyCode: signal<string | null>('CN-A'),
      currentUser$,
      currentUser: currentUser$.value,
      memberships$,
      memberships: memberships$.value,
      isTenantWide: false,
      hasPermission: vi.fn((code: string, action = 1) => action === 1 && granted.has(code)),
      setActivePropertyContext: vi.fn(),
      setHqContext: vi.fn()
    };

    const reservationSubject = new Subject<{ items: ReservationDto[]; totalCount: number }>();
    const reservationService = {
      getReservations: vi.fn(() => of({
        items: [{ id: 'res-a', confirmationCode: 'RES-A001', guestName: 'Guest A', totalAmount: 950000 } as ReservationDto],
        totalCount: 1
      }))
    };
    const paymentService = {
      getPaymentSummary: vi.fn(() => of({
        propertyId: PROP_A,
        date: '2026-11-29',
        totalCollected: 950000,
        cashCollected: 950000,
        bankTransferCollected: 0,
        creditCardCollected: 0,
        completedCount: 1
      } as PaymentSummaryDto))
    };
    const roomService = {
      getRooms: vi.fn(() => of({ items: [], totalCount: 0 }))
    };
    const platformGovernanceService = {
      getDashboardSummary: vi.fn(() => of({
        totalRooms: 10,
        readyRatePercent: 60,
        cleanRooms: 6,
        occupiedRooms: 2,
        dirtyRooms: 2,
        cleaningRooms: 0,
        outOfServiceRooms: 0,
        totalActiveReservations: 2
      }))
    };
    const auditLogService = {
      getAuditLogs: vi.fn(() => of({ data: { items: [] } }))
    };
    const propertyService = {
      getTenantProperties: vi.fn(() => of([]))
    };
    const subscriptionService = {
      getCurrentSubscription: vi.fn(() => of(null))
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        { provide: AuthService, useValue: authMock },
        provideRouter([]),
        { provide: NotificationService, useValue: { toastSuccess: vi.fn(), toastError: vi.fn(), toastInfo: vi.fn() } },
        { provide: RoomService, useValue: roomService },
        { provide: ReservationService, useValue: reservationService },
        { provide: PaymentService, useValue: paymentService },
        { provide: PropertyManagementService, useValue: propertyService },
        { provide: SubscriptionService, useValue: subscriptionService },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: PlatformGovernanceService, useValue: platformGovernanceService }
      ]
    });

    return {
      currentUser$,
      propertyService,
      subscriptionService,
      granted,
      activePropertyId,
      reservationService,
      reservationSubject,
      paymentService,
      roomService,
      platformGovernanceService,
      auditLogService
    };
  }

  function createDashboard(initialPermissions: Set<string>, initialPropId: string | null = PROP_A) {
    const services = setupDashboard(initialPermissions, initialPropId);
    const page = TestBed.runInInjectionContext(() => new DashboardPage());
    return { ...services, page };
  }

  it('updates room and payment labels without refetching when the locale changes', () => {
    const { paymentService, platformGovernanceService } = setupDashboard(new Set(['DASHBOARD', 'PAYMENTS']));
    const fixture = TestBed.createComponent(DashboardPage);
    const i18n = TestBed.inject(I18nService);
    const initial = i18n.locale();
    const root: HTMLElement = fixture.nativeElement;
    try {
      for (const [locale, chain, room, cashier, cash] of [
        ['vi', 'Chuỗi khách sạn', 'Sạch', 'Thu ngân hôm nay', 'Tiền mặt'],
        ['en', 'Hotel chain', 'Clean', 'Cashier today', 'Cash'],
        ['vi', 'Chuỗi khách sạn', 'Sạch', 'Thu ngân hôm nay', 'Tiền mặt']
      ] as const) {
        i18n.setLocale(locale);
        fixture.detectChanges();
        expect(fixture.componentInstance.tenantBrandName()).toBe(chain);
        expect(root.querySelector('.legend')?.textContent).toContain(room);
        expect(root.textContent).toContain(cashier);
        expect(Array.from(root.querySelectorAll('dt'), el => el.textContent?.trim())).toContain(cash);
      }
      expect(platformGovernanceService.getDashboardSummary).toHaveBeenCalledTimes(1);
      expect(paymentService.getPaymentSummary).toHaveBeenCalledTimes(1);
    } finally {
      i18n.setLocale(initial);
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('cancels property work and skips branch and HQ requests in SuperAdmin mode', () => {
    const {
      page, currentUser$, activePropertyId, reservationSubject, reservationService,
      platformGovernanceService, propertyService, paymentService
    } = createDashboard(new Set(['DASHBOARD', 'PROPERTIES', 'RESERVATIONS', 'PAYMENTS']));
    reservationService.getReservations.mockReturnValueOnce(reservationSubject.asObservable());
    TestBed.tick();
    expect(reservationSubject.observed).toBe(true);
    expect(page.propertySummary()).not.toBeNull();
    expect(page.paymentSummary()).not.toBeNull();

    currentUser$.next({ ...currentUser$.value, globalRole: 'SuperAdmin' });
    TestBed.tick();
    expect(page.isSuperAdmin()).toBe(true);
    expect(reservationSubject.observed).toBe(false);
    expect(page.propertySummary()).toBeNull();
    expect(page.paymentSummary()).toBeNull();

    activePropertyId.set(PROP_B);
    page.viewMode.set('HQ');
    TestBed.tick();
    expect(platformGovernanceService.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(reservationService.getReservations).toHaveBeenCalledTimes(1);
    expect(paymentService.getPaymentSummary).toHaveBeenCalledTimes(1);
    expect(propertyService.getTenantProperties).not.toHaveBeenCalled();
  });

  it('HOUSEKEEPER never calls /api/reservations or /api/payments/summary and still loads DASHBOARD & ROOMS', () => {
    const { page, reservationService, paymentService, roomService, platformGovernanceService } = createDashboard(
      new Set(['DASHBOARD', 'ROOMS', 'HOUSEKEEPING'])
    );

    page.loadDashboardData();

    expect(platformGovernanceService.getDashboardSummary).toHaveBeenCalledWith(PROP_A);
    expect(roomService.getRooms).toHaveBeenCalledTimes(1);
    expect(reservationService.getReservations).not.toHaveBeenCalled();
    expect(paymentService.getPaymentSummary).not.toHaveBeenCalled();
    expect(page.recentReservations()).toEqual([]);
    expect(page.paymentSummary()).toBeNull();
  });

  it('RECEPTIONIST calls authorized RESERVATIONS & PAYMENTS but never calls unauthorized AUDIT_LOGS', () => {
    const { page, reservationService, paymentService, auditLogService } = createDashboard(
      new Set(['DASHBOARD', 'ROOMS', 'RESERVATIONS', 'PAYMENTS'])
    );

    page.loadDashboardData();
    page.loadChainHqData();

    expect(reservationService.getReservations).toHaveBeenCalledWith({ propertyId: PROP_A, page: 1, pageSize: 6 });
    expect(paymentService.getPaymentSummary).toHaveBeenCalledWith(PROP_A);
    expect(auditLogService.getAuditLogs).not.toHaveBeenCalled();
    expect(page.recentReservations().length).toBe(1);
    expect(page.paymentSummary()?.totalCollected).toBe(950000);
  });

  it('MANAGER/OWNER receives reservations, payment summary, and audit logs when granted', () => {
    const { page, reservationService, paymentService, auditLogService } = createDashboard(
      new Set(['DASHBOARD', 'ROOMS', 'RESERVATIONS', 'PAYMENTS', 'AUDIT_LOGS', 'PROPERTIES'])
    );

    page.loadDashboardData();
    page.loadChainHqData();

    expect(reservationService.getReservations).toHaveBeenCalledTimes(1);
    expect(paymentService.getPaymentSummary).toHaveBeenCalledTimes(1);
    expect(auditLogService.getAuditLogs).toHaveBeenCalledTimes(1);
    expect(page.recentReservations().length).toBe(1);
    expect(page.paymentSummary()?.totalCollected).toBe(950000);
  });

  it('builds the HQ revenue and occupancy chart series from branch summaries', () => {
    const { page } = createDashboard(new Set(['PROPERTIES']), null);
    const properties: TenantPropertySummaryDto[] = [
      {
        id: PROP_A,
        name: 'Branch A',
        code: 'CN-A',
        slug: 'branch-a',
        address: 'Address A',
        city: 'HCMC',
        propertyType: 1,
        propertyTypeName: 'Hotel',
        totalRooms: 20,
        occupiedRooms: 15,
        todayRevenue: 2400000,
        allowHourlyBooking: true,
        allowOvernightBooking: true,
        allowDailyBooking: true,
        isActive: true
      },
      {
        id: PROP_B,
        name: 'Branch B',
        code: 'CN-B',
        slug: 'branch-b',
        address: 'Address B',
        city: 'Da Lat',
        propertyType: 1,
        propertyTypeName: 'Hotel',
        totalRooms: 10,
        occupiedRooms: 4,
        todayRevenue: 900000,
        allowHourlyBooking: true,
        allowOvernightBooking: true,
        allowDailyBooking: true,
        isActive: true
      }
    ];
    page.chainProperties.set(properties);

    expect(page.hqBranchChartLabels()).toEqual(['CN-A', 'CN-B']);
    expect(page.hqBranchRevenueValues()).toEqual([2400000, 900000]);
    expect(page.hqBranchOccupancyValues()).toEqual([75, 40]);
  });

  it('switching to an unprivileged role or context clears sensitive data and drops stale in-flight responses', () => {
    const { page, granted, activePropertyId, reservationService, reservationSubject, paymentService } = createDashboard(
      new Set(['DASHBOARD', 'ROOMS', 'RESERVATIONS', 'PAYMENTS'])
    );

    // 1. Initial load populates sensitive reservations & payment summary
    page.loadOperationalMetrics();
    expect(page.recentReservations().length).toBe(1);
    expect(page.paymentSummary()).not.toBeNull();

    // 2. Revoke RESERVATIONS & PAYMENTS (e.g., switching account to HOUSEKEEPER) -> clears sensitive signals immediately
    granted.delete('RESERVATIONS');
    granted.delete('PAYMENTS');
    reservationService.getReservations.mockClear();
    paymentService.getPaymentSummary.mockClear();

    page.loadOperationalMetrics();
    expect(reservationService.getReservations).not.toHaveBeenCalled();
    expect(paymentService.getPaymentSummary).not.toHaveBeenCalled();
    expect(page.recentReservations()).toEqual([]);
    expect(page.paymentSummary()).toBeNull();

    // 3. Stale in-flight response from Branch A arriving after switching to Branch B is discarded
    granted.add('RESERVATIONS');
    reservationService.getReservations.mockReturnValueOnce(reservationSubject.asObservable() as never);
    page.loadOperationalMetrics();
    activePropertyId.set(PROP_B);
    reservationSubject.next({
      items: [{ id: 'stale-branch-a', confirmationCode: 'RES-STALE', guestName: 'Stale Guest' } as ReservationDto],
      totalCount: 99
    });
    expect(page.recentReservations()).toEqual([]);
  });

  it('fails closed when permissions are not loaded yet (empty permission set)', () => {
    const { page, reservationService, paymentService, roomService, platformGovernanceService } = createDashboard(new Set());

    page.loadDashboardData();

    expect(platformGovernanceService.getDashboardSummary).not.toHaveBeenCalled();
    expect(roomService.getRooms).not.toHaveBeenCalled();
    expect(reservationService.getReservations).not.toHaveBeenCalled();
    expect(paymentService.getPaymentSummary).not.toHaveBeenCalled();
  });

  it('defers chain queries until opening HQ, then cancels the previous context', () => {
    const { page, propertyService, subscriptionService, platformGovernanceService } = createDashboard(
      new Set(['DASHBOARD', 'ROOMS', 'PROPERTIES', 'SUBSCRIPTIONS'])
    );
    TestBed.tick();
    expect(platformGovernanceService.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(propertyService.getTenantProperties).not.toHaveBeenCalled();
    expect(subscriptionService.getCurrentSubscription).not.toHaveBeenCalled();
    page.viewMode.set('HQ');
    TestBed.tick();
    expect(propertyService.getTenantProperties).toHaveBeenCalledTimes(1);
    expect(subscriptionService.getCurrentSubscription).toHaveBeenCalledTimes(1);
    expect(page.propertySummary()).toBeNull();
  });

  it('does not replace whole-property totals with a partial room preview', () => {
    const { page, roomService } = createDashboard(new Set(['ROOMS']));
    roomService.getRooms.mockReturnValueOnce(of({ items: [], totalCount: 48 }));
    page.loadDashboardData();
    expect(page.error()).toBeTruthy();
    expect(page.loading()).toBe(false);
  });
});
