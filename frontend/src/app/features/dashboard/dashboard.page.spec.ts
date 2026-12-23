import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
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
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { AdminContractsService } from '../../core/services/admin-contracts.service';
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

  function createDashboard(initialPermissions: Set<string>, initialPropId: string | null = PROP_A) {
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
        { provide: ActivatedRoute, useValue: { queryParams: of({}), snapshot: { queryParams: {} } } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: NotificationService, useValue: { toastSuccess: vi.fn(), toastError: vi.fn(), toastInfo: vi.fn() } },
        { provide: RoomService, useValue: roomService },
        { provide: ReservationService, useValue: reservationService },
        { provide: PaymentService, useValue: paymentService },
        { provide: PropertyManagementService, useValue: propertyService },
        { provide: SubscriptionService, useValue: subscriptionService },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: AdminPlansService, useValue: { getPlans: vi.fn(() => of([])) } },
        { provide: AdminContractsService, useValue: { getContracts: vi.fn(() => of([])) } },
        { provide: PlatformGovernanceService, useValue: platformGovernanceService }
      ]
    });

    const page = TestBed.runInInjectionContext(() => new DashboardPage());
    return {
      page,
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

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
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

  it('uses branch counts for the shift instead of extrapolating from the first page', () => {
    const { page, platformGovernanceService } = createDashboard(new Set(['DASHBOARD']));
    platformGovernanceService.getDashboardSummary.mockReturnValueOnce(of({
      totalRooms: 40, cleanRooms: 10, occupiedRooms: 20, dirtyRooms: 8, cleaningRooms: 2,
      outOfServiceRooms: 0, totalActiveReservations: 35, todayCheckInsCount: 13,
      todayCheckOutsCount: 0, pendingDepositsCount: 7
    }));
    page.loadDashboardData();
    expect(page.propertyRoomChartLabels()[0]).toBe('Sẵn sàng');
    expect(page.shiftMetrics().map(item => item.count)).toEqual([13, 0, 8, 7]);
    expect(page.shiftActions()).toEqual([]);
  });

  it('shows only outstanding shift actions for authorized teams', () => {
    const { page, platformGovernanceService } = createDashboard(new Set(['DASHBOARD', 'HOUSEKEEPING', 'RESERVATIONS']));
    platformGovernanceService.getDashboardSummary.mockReturnValueOnce(of({
      occupiedRooms: 0, cleaningRooms: 0, outOfServiceRooms: 0, totalActiveReservations: 0,
      totalRooms: 10, dirtyRooms: 3, cleanRooms: 7, pendingDepositsCount: 2
    }));
    page.loadDashboardData();
    expect(page.shiftActions().map(action => action.route)).toEqual(['/housekeeping', '/reservations']);
    expect(page.shiftActions()[1].queryParams).toEqual({ status: 'pending-payment' });
    page.propertySummary.update(summary => summary && { ...summary, dirtyRooms: 0, pendingDepositsCount: 0 });
    expect(page.shiftActions()).toEqual([]);
  });

  it('drops the previous shift while the next branch is loading and distinguishes failure from an empty list', () => {
    const { page, reservationSubject, activePropertyId, reservationService } = createDashboard(new Set(['RESERVATIONS', 'PAYMENTS']));
    page.loadOperationalMetrics();
    expect(page.recentReservations()).toHaveLength(1);
    activePropertyId.set(PROP_B);
    reservationService.getReservations.mockReturnValueOnce(reservationSubject.asObservable() as never);
    page.loadOperationalMetrics();
    expect(page.recentReservations()).toEqual([]);
    expect(page.reservationsFailed()).toBe(false);
    reservationSubject.error(new Error('offline'));
    expect(page.reservationsFailed()).toBe(true);
    page.loadOperationalMetrics();
    expect(page.reservationsFailed()).toBe(false);
  });

  it('fails closed when permissions are not loaded yet (empty permission set)', () => {
    const { page, reservationService, paymentService, roomService, platformGovernanceService } = createDashboard(new Set());

    page.loadDashboardData();

    expect(platformGovernanceService.getDashboardSummary).not.toHaveBeenCalled();
    expect(roomService.getRooms).not.toHaveBeenCalled();
    expect(reservationService.getReservations).not.toHaveBeenCalled();
    expect(paymentService.getPaymentSummary).not.toHaveBeenCalled();
  });
});
