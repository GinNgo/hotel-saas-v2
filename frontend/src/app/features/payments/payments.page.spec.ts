import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  (globalThis as any).window = win;
  (globalThis as any).document = win.document;
  (globalThis as any).HTMLElement = win.HTMLElement;
  (globalThis as any).customElements = win.customElements;
  (globalThis as any).Node = win.Node;
  (globalThis as any).MutationObserver = win.MutationObserver;
}

import '@angular/compiler';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { signal, WritableSignal } from '@angular/core';
import { of, throwError, Subject } from 'rxjs';
import {
  PaymentsPage,
  getTodayVietnamDateString,
  formatUtcDateTimeString
} from './payments.page';
import { CashierShiftService } from '../../core/services/cashier-shift.service';
import { CashierShiftDto, CurrentCashierShiftResponse } from '../../core/models/cashier-shift.model';
import { PaymentService } from '../../core/services/payment.service';
import { ServiceCatalogService } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReservationService } from '../../core/services/reservation.service';
import { AlertService } from '../../core/services/alert.service';
import { ReservationStatus } from '../../core/models/reservation.model';
import { NotificationItem } from '../../shared/components/notification-bell/notification-bell.model';
import {
  PaymentMethod,
  PaymentStatus,
  PaymentSummaryDto,
  PaymentDto,
  FolioDto,
  ShiftReportDto,
  ShiftType,
  SHIFT_TYPE_LABELS
} from '../../core/models/payment.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized in test environment
}

describe('PaymentsPage — Mounted Component & Behavioral Acceptance Tests (FE-CASHIER-PAYMENTS-01)', () => {
  let fixture: ComponentFixture<PaymentsPage>;
  let component: PaymentsPage;
  let mockPaymentService: any;
  let mockAuthService: any;
  let mockReservationService: {
    getReservations: ReturnType<typeof vi.fn>;
    adjustFolioItem: ReturnType<typeof vi.fn>;
    addFolioItem: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    toastSuccess: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
  };
  let mockNotificationService: { notifications: WritableSignal<readonly NotificationItem[]> };
  let notificationsSignal: WritableSignal<readonly NotificationItem[]>;
  let activePropertyIdSignal: WritableSignal<string | null>;
  let activePropertyNameSignal: WritableSignal<string | null>;
  let hasPermissionMock: ReturnType<typeof vi.fn>;
  let currentUserSubject: Subject<any>;

  const sampleSummary: PaymentSummaryDto = {
    propertyId: 'prop-1111',
    date: '2026-10-12',
    totalCollected: 2500000,
    cashCollected: 1500000,
    bankTransferCollected: 1000000,
    creditCardCollected: 0,
    completedCount: 3
  };

  const samplePayments: PaymentDto[] = [
    {
      id: 'pay-001-aaaa',
      reservationId: 'res-001-bbbb',
      amount: 1500000,
      currency: 'VND',
      method: PaymentMethod.Cash,
      methodName: 'Tiền mặt',
      status: PaymentStatus.Completed,
      statusName: 'Thành công',
      transactionRef: 'REC-001',
      notes: 'Khách cọc tiền mặt tại quầy',
      createdAtUtc: '2026-10-12T02:00:00Z'
    },
    {
      id: 'pay-002-cccc',
      reservationId: 'res-002-dddd',
      amount: 1000000,
      currency: 'VND',
      method: PaymentMethod.BankTransfer,
      methodName: 'Chuyển khoản',
      status: PaymentStatus.Completed,
      statusName: 'Thành công',
      transactionRef: 'TX-BANK-999',
      notes: 'Chuyển khoản VCB',
      createdAtUtc: '2026-10-12T02:30:00Z'
    }
  ];

  const sampleFolio: FolioDto = {
    reservationId: 'res-001-bbbb',
    confirmationCode: 'CONF-12345',
    guestName: 'Nguyễn Văn A',
    guestEmail: 'nguyenvana@example.com',
    guestPhone: '0901234567',
    roomId: 'room-101',
    roomNumber: '101',
    roomTypeId: 'rt-deluxe',
    roomTypeName: 'Deluxe Ocean View',
    status: 2,
    statusName: 'Đã xác nhận',
    rentalType: 1,
    checkInDate: '2026-10-12',
    checkOutDate: '2026-10-14',
    startAtUtc: '2026-10-12T07:00:00Z',
    endAtUtc: '2026-10-14T05:00:00Z',
    totalAmount: 2000000,
    paidAmount: 500000,
    remainingBalance: 1500000,
    isFullyPaid: false,
    depositRequired: 500000,
    depositPaid: 500000,
    baseRoomAmount: 2000000,
    surchargesAmount: 0,
    servicesAmount: 0,
    breakdown: [
      {
        description: 'Tiền phòng 2 đêm',
        unitPrice: 1000000,
        quantity: 2,
        amount: 2000000
      }
    ],
    payments: [
      {
        id: 'pay-001-aaaa',
        reservationId: 'res-001-bbbb',
        amount: 500000,
        currency: 'VND',
        method: PaymentMethod.Cash,
        methodName: 'Tiền mặt',
        status: PaymentStatus.Completed,
        statusName: 'Thành công',
        transactionRef: 'REC-001',
        createdAtUtc: '2026-10-12T02:00:00Z'
      }
    ]
  };

  const sampleShiftReport: ShiftReportDto = {
    propertyId: 'prop-1111',
    date: '2026-10-12',
    shiftType: ShiftType.Morning,
    shiftName: 'Ca 1 - Sáng (06:00 - 14:00)',
    shiftStartUtc: '2026-10-11T23:00:00Z',
    shiftEndUtc: '2026-10-12T06:59:59.999Z',
    totalCollected: 1500000,
    cashCollected: 1500000,
    bankTransferCollected: 0,
    creditCardCollected: 0,
    completedCount: 1,
    payments: [
      {
        ...samplePayments[0],
        id: 'shift-pay-001',
        transactionRef: 'SHIFT-TX-001'
      }
    ]
  };

  const samplePaymentCreated: PaymentDto = {
    id: 'pay-new-999',
    reservationId: 'res-001-bbbb',
    amount: 1500000,
    currency: 'VND',
    method: PaymentMethod.Cash,
    methodName: 'Tiền mặt',
    status: PaymentStatus.Completed,
    statusName: 'Thành công',
    transactionRef: 'REC-999',
    createdAtUtc: '2026-10-12T04:00:00Z'
  };

  beforeEach(async () => {
    activePropertyIdSignal = signal<string | null>('prop-1111');
    activePropertyNameSignal = signal<string | null>('Khách sạn Biển Đông');
    hasPermissionMock = vi.fn((code: string, mask: number) => {
      if (code === 'PAYMENTS' && (mask === 1 || mask === 2)) return true;
      return false;
    });
    currentUserSubject = new Subject<any>();

    mockAuthService = {
      activeRoleName: signal('Manager'),
      activePropertyId: activePropertyIdSignal,
      activePropertyName: activePropertyNameSignal,
      hasPermission: hasPermissionMock,
      currentUser$: currentUserSubject.asObservable()
    };

    mockPaymentService = {
      getPaymentSummary: vi.fn().mockReturnValue(of(sampleSummary)),
      getShiftReport: vi.fn().mockReturnValue(of(sampleShiftReport)),
      getPayments: vi.fn().mockReturnValue(of({
        items: samplePayments,
        totalCount: 2,
        page: 1,
        pageSize: 10
      })),
      getFolio: vi.fn().mockReturnValue(of(sampleFolio)),
      createPayment: vi.fn().mockReturnValue(of(samplePaymentCreated))
    };

    notificationsSignal = signal<readonly NotificationItem[]>([]);
    mockNotificationService = {
      notifications: notificationsSignal
    };

    mockReservationService = {
      getReservations: vi.fn().mockReturnValue(of({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 50
      })),
      adjustFolioItem: vi.fn(),
      addFolioItem: vi.fn()
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn()
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [PaymentsPage],
      providers: [
        { provide: ServiceCatalogService, useValue: { list: () => of([{ isActive: true, code: 'MINI-AQUA', name: 'Nước suối', unitPrice: 15000, category: 'Minibar', unit: 'chai' }, { isActive: false, code: 'DISABLED' }]) } },
        { provide: AuthService, useValue: mockAuthService },
        { provide: PaymentService, useValue: mockPaymentService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: ReservationService, useValue: mockReservationService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    }).compileComponents();
  });

  describe('Live cashier reconciliation', () => {
    const shift: CashierShiftDto = {
      id: 'shift-01', tenantId: 'tenant-01', propertyId: 'prop-1111',
      cashierUserId: 'u1', cashierName: 'Thu ngân', shiftCode: 'CS-01',
      status: 'Open', openedAtUtc: '2026-12-26T01:00:00Z',
      openingFloatVnd: 500000, cashRevenueVnd: 0, transferRevenueVnd: 0,
      refundPayoutVnd: 0, expectedCashVnd: 500000
    };
    const opened = { hasActiveShift: true, shift };
    const closed = { hasActiveShift: false, shift: null };
    const close = { actualCountedCashVnd: 500000 };
    const current = vi.fn();
    const openShift = vi.fn();
    const closeShift = vi.fn();
    const history = vi.fn();

    beforeEach(() => {
      current.mockReset().mockReturnValue(of(opened));
      openShift.mockReset().mockReturnValue(of(shift));
      closeShift.mockReset().mockReturnValue(of({ ...shift, status: 'Closed' }));
      history.mockReset().mockReturnValue(of({ items: [shift] }));
      TestBed.overrideProvider(CashierShiftService, {
        useValue: { getCurrentShift: current, getHistory: history, openShift, closeShift }
      });
      hasPermissionMock.mockReturnValue(true);
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('sorts and searches scoped history without invalidating the live drawer on failure', () => {
      component.historyList.resize(20);
      component.historyList.setSearch('  CS-01 ');
      component.historyList.setSort('varianceVnd', 'desc');
      component.historyList.page.set(2);
      history.mockReturnValueOnce(of({ items: [shift], totalCount: 21 }));
      component.loadShiftHistory();
      expect(history).toHaveBeenLastCalledWith(2, 20, {
        search: 'CS-01', sortBy: 'varianceVnd', sortDirection: 'desc'
      });
      expect(component.historyCount()).toBe(21);
      history.mockReturnValueOnce(throwError(() => new Error('offline')));
      component.loadShiftHistory();
      expect(component.historyCount()).toBe(0);
      expect(component.historyError()).toBeTruthy();
      expect(component.cashierShiftError()).toBeNull();
      expect(component.activeCashierShift()).toEqual(shift);
    });

    it('combines transaction filters, rejects reversed dates and resets to page one', () => {
      component.list.setSearch('  HD-01 ');
      component.list.setSort('amount', 'asc');
      component.filterMethod = PaymentMethod.Cash;
      component.filterDateFrom = '2026-11-10';
      component.filterDateTo = '2026-11-08';
      mockPaymentService.getPayments.mockClear();
      component.loadPayments();
      expect(mockPaymentService.getPayments).not.toHaveBeenCalled();
      expect(component.paymentsError()).toContain('Ngày bắt đầu');
      component.filterDateTo = '2026-11-11';
      component.loadPayments();
      expect(mockPaymentService.getPayments).toHaveBeenLastCalledWith(expect.objectContaining({
        method: PaymentMethod.Cash, dateFrom: '2026-11-10', dateTo: '2026-11-11',
        search: 'HD-01', sortBy: 'amount', sortDirection: 'asc'
      }));
      component.resetFilters();
      expect(mockPaymentService.getPayments).toHaveBeenLastCalledWith({
        propertyId: 'prop-1111', page: 1, pageSize: 10
      });
    });

    it.each([PaymentMethod.Cash, PaymentMethod.BankTransfer])('refreshes the server balance after method %s', method => {
      component.loadFolio(sampleFolio.reservationId);
      component.paymentAmount = 500000;
      component.paymentMethod.set(method);
      component.isBankTransferConfirmed.set(true);
      const expected = method === PaymentMethod.Cash ? 1000000 : 500000;
      current.mockReturnValueOnce(of({ ...opened, shift: { ...shift, expectedCashVnd: expected } }));
      mockPaymentService.createPayment.mockReturnValueOnce(of({ ...samplePaymentCreated, method, amount: 500000 }));
      component.submitPayment(sampleFolio.reservationId);
      expect(current).toHaveBeenCalledTimes(2);
      expect(history).toHaveBeenCalledTimes(2);
      expect(component.activeCashierShift()?.expectedCashVnd).toBe(expected);
      expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(1);
    });

    it('refreshes after payout in this property only, ignoring a superseded read', () => {
      const pending = new Subject<CurrentCashierShiftResponse>();
      current.mockReturnValueOnce(pending);
      component.loadCashierShiftData();
      component.onCloseCashierShift(close);
      expect(closeShift).not.toHaveBeenCalled();
      component.onRefundPaid('prop-2222');
      expect(current).toHaveBeenCalledTimes(2);
      current.mockReturnValueOnce(of({ ...opened, shift: { ...shift, expectedCashVnd: 400000 } }));
      component.onRefundPaid('prop-1111');
      pending.next(opened);
      expect(component.activeCashierShift()?.expectedCashVnd).toBe(400000);
      expect(mockPaymentService.getPaymentSummary).toHaveBeenCalledTimes(2);
    });

    it('never closes against stale cash after a failed read, and can retry without another payment', () => {
      current.mockReturnValueOnce(throwError(() => ({ status: 503 })));
      component.loadCashierShiftData();
      fixture.detectChanges();
      component.onCloseCashierShift(close);
      component.onOpenCashierShift({ openingFloatVnd: 500000 });
      expect(closeShift).not.toHaveBeenCalled();
      expect(openShift).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('[data-testid="expected-cash-value"]')).toBeNull();
      fixture.nativeElement.querySelector('[data-testid="retry-shift-btn"]').click();
      expect(component.activeCashierShift()).toEqual(shift);
      expect(component.cashierShiftError()).toBeNull();
      expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
    });

    it('cancels previous reads on branch changes and rejects a mismatched shift', () => {
      const pending = new Subject<CurrentCashierShiftResponse>();
      current.mockReturnValueOnce(pending);
      component.loadCashierShiftData();
      activePropertyIdSignal.set('prop-2222');
      fixture.detectChanges();
      pending.next(opened);
      expect(component.activeCashierShift()).toBeNull();
      expect(component.cashierShiftHistory()).toEqual([]);
      component.onCloseCashierShift(close);
      expect(closeShift).not.toHaveBeenCalled();
    });

    it('requires a new count if the expected balance changed before confirmation', () => {
      current.mockReturnValueOnce(of({ ...opened, shift: { ...shift, expectedCashVnd: 1700000 } }));
      component.onCloseCashierShift(close);
      expect(closeShift).not.toHaveBeenCalled();
      expect(component.activeCashierShift()?.expectedCashVnd).toBe(1700000);
      expect(component.cashierShiftError()).toContain('kiểm đếm lại');
    });

    it('reloads after close and reopen, with no concurrent close during collection', () => {
      component.isSubmittingPayment.set(true);
      component.onCloseCashierShift(close);
      expect(closeShift).not.toHaveBeenCalled();
      component.isSubmittingPayment.set(false);
      current.mockReturnValueOnce(of(opened)).mockReturnValueOnce(of(closed));
      component.onCloseCashierShift(close);
      expect(closeShift).toHaveBeenCalledWith(shift.id, close);
      expect(component.activeCashierShift()).toBeNull();
      component.onOpenCashierShift({ openingFloatVnd: 500000 });
      expect(openShift).toHaveBeenCalledTimes(1);
      expect(component.activeCashierShift()).toEqual(shift);
      expect(current).toHaveBeenCalledTimes(4);
    });
  });

  // =========================================================================
  // BAC 1: RENDERED DTO FIELDS & DATA SEPARATION
  // =========================================================================
  it('BAC 1: should mount component, automatically trigger effect, and render actual DTO fields in template', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Verify DTO signals populated via automatic effect
    expect(component.summary()).not.toBeNull();
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.summary()?.cashCollected).toBe(1500000);
    expect(component.summary()?.bankTransferCollected).toBe(1000000);
    expect(component.summary()?.creditCardCollected).toBe(0);
    expect(component.summary()?.completedCount).toBe(3);

    expect(component.payments().length).toBe(2);
    expect(component.payments()[0].transactionRef).toBe('REC-001');
    expect(component.payments()[1].transactionRef).toBe('TX-BANK-999');

    // Verify rendered DOM elements
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent || '';

    // Summary block rendered text
    expect(text).toContain('Thu trong ngày (UTC+7)');
    expect(text).toContain('2.500.000');
    expect(text).toContain('1.500.000');
    expect(text).toContain('1.000.000');
    expect(text).toContain('3');

    // Payments list table rendered text
    expect(text).toContain('Nhật ký giao dịch (UTC)');
    expect(text).toContain('REC-001');
    expect(text).toContain('TX-BANK-999');
    expect(text).toContain('Tiền mặt');
    expect(text).toContain('Chuyển khoản');
    expect(text).toContain('Thành công');
    expect(text).toContain('UTC');

    // Disclaimer banner rendered text
    expect(text).toContain('Số liệu có thể khác nhau');
    expect(text).toContain('giờ thanh toán (UTC+7)');
    expect(text).toContain('giờ tạo (UTC)');
  }, 15000);

  // =========================================================================
  // BAC 2: PROPERTY SWITCH (A -> B) & STALE RESPONSE REJECTION + DISPOSAL
  // =========================================================================
  it('BAC 2: should cancel/unsubscribe active requests and reject stale late responses (success & error) on A -> B', () => {
    // Setup in-flight delayed responses for Property A
    const delayedSummarySubjectA = new Subject<PaymentSummaryDto>();
    const delayedPaymentsSubjectA = new Subject<any>();

    mockPaymentService.getPaymentSummary.mockReturnValueOnce(delayedSummarySubjectA.asObservable());
    mockPaymentService.getPayments.mockReturnValueOnce(delayedPaymentsSubjectA.asObservable());

    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isLoadingSummary()).toBe(true);
    expect(component.isLoadingPayments()).toBe(true);
    expect(delayedSummarySubjectA.observed).toBe(true);
    expect(delayedPaymentsSubjectA.observed).toBe(true);

    // Switch to Property B before Property A completes
    const summaryB: PaymentSummaryDto = {
      propertyId: 'prop-2222',
      date: '2026-10-12',
      totalCollected: 999999,
      cashCollected: 999999,
      bankTransferCollected: 0,
      creditCardCollected: 0,
      completedCount: 1
    };
    const paymentsB = [
      {
        id: 'pay-B-001',
        amount: 999999,
        currency: 'VND',
        method: PaymentMethod.Cash,
        methodName: 'Tiền mặt',
        status: PaymentStatus.Completed,
        statusName: 'Thành công',
        transactionRef: 'REC-PROP-B',
        notes: 'Prop B note',
        createdAtUtc: '2026-10-12T05:00:00Z'
      }
    ];

    mockPaymentService.getPaymentSummary.mockReturnValueOnce(of(summaryB));
    mockPaymentService.getPayments.mockReturnValueOnce(of({
      items: paymentsB,
      totalCount: 1,
      page: 1,
      pageSize: 10
    }));

    activePropertyIdSignal.set('prop-2222');
    fixture.detectChanges();

    // Assert that in-flight subscriptions for Property A were unsubscribed
    expect(delayedSummarySubjectA.observed).toBe(false);
    expect(delayedPaymentsSubjectA.observed).toBe(false);

    // If Property A emits late responses (success or error), they must be rejected/ignored
    delayedSummarySubjectA.next(sampleSummary);
    delayedPaymentsSubjectA.error({ status: 500, error: { message: 'Late failure from Property A' } });

    // Assert state strictly reflects Property B
    expect(component.summary()?.propertyId).toBe('prop-2222');
    expect(component.summary()?.totalCollected).toBe(999999);
    expect(component.payments().length).toBe(1);
    expect(component.payments()[0].transactionRef).toBe('REC-PROP-B');
    expect(component.summaryError()).toBeNull();
    expect(component.paymentsError()).toBeNull();

    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('999.999');
    expect(text).toContain('REC-PROP-B');
    expect(text).not.toContain('REC-001');
  });

  // =========================================================================
  // BAC 3: POPULATED -> NONE (FAIL-CLOSED & DOM CLEANUP)
  // =========================================================================
  it('BAC 3: should fail-closed and clear DOM when property transitions from populated to none', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Verify initial populated state on Prop A
    expect(component.summary()).not.toBeNull();
    expect(component.payments().length).toBe(2);

    // Clear mock call history
    mockPaymentService.getPaymentSummary.mockClear();
    mockPaymentService.getPayments.mockClear();

    // Property becomes null
    activePropertyIdSignal.set(null);
    fixture.detectChanges();

    // Assert state cleared
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.totalCount()).toBe(0);
    expect(component.isLoadingSummary()).toBe(false);
    expect(component.isLoadingPayments()).toBe(false);

    // No new HTTP calls made
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    // DOM displays empty state for missing property
    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('Vui lòng chọn cơ sở hoạt động');
    expect(text).not.toContain('2.500.000');
    expect(text).not.toContain('REC-001');
  });

  // =========================================================================
  // BAC 4: PERMISSION GATING & CENTRALIZED 403 INVALIDATION
  // =========================================================================
  it('BAC 4a: should hide forms/data and show permission denied empty state when PAYMENTS:Read is denied before mount', () => {
    hasPermissionMock.mockReturnValue(false);

    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // HTTP calls must NOT be issued
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    // State is empty
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);

    // DOM displays permission empty state
    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('Không có quyền truy cập');
    expect(text).toContain('PAYMENTS:Read');
    expect(text).not.toContain('Thu trong ngày (UTC+7)');
    expect(text).not.toContain('Nhật ký giao dịch (UTC)');
  });

  it('BAC 4b: should clear both streams, cancel pending requests, and show empty state on mounted allowed -> denied same-property transition', () => {
    // 1. Mount with valid permission and populated state
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.summary()).not.toBeNull();
    expect(component.payments().length).toBe(2);

    // 2. Setup in-flight requests on Property A
    const delayedSummary = new Subject<PaymentSummaryDto>();
    const delayedPayments = new Subject<any>();
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(delayedSummary.asObservable());
    mockPaymentService.getPayments.mockReturnValueOnce(delayedPayments.asObservable());

    component.loadSummary();
    component.loadPayments();
    expect(delayedSummary.observed).toBe(true);
    expect(delayedPayments.observed).toBe(true);

    // 3. Permission revoked while mounted on same property
    hasPermissionMock.mockReturnValue(false);
    currentUserSubject.next({ id: 'user-1', email: 'user@test.com' });
    fixture.detectChanges();

    // Assert: In-flight requests cancelled immediately
    expect(delayedSummary.observed).toBe(false);
    expect(delayedPayments.observed).toBe(false);

    // Assert: Both streams cleared completely
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.totalCount()).toBe(0);

    // Late emission must be rejected
    delayedSummary.next(sampleSummary);
    delayedPayments.next({ items: samplePayments, totalCount: 2 });
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);

    // DOM displays permission denied empty state
    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('Không có quyền truy cập');
    expect(text).toContain('PAYMENTS:Read');
    expect(text).not.toContain('Thu trong ngày (UTC+7)');
  });

  it('BAC 4c: populated summary + list 403 should clear BOTH streams, cancel pending summary requests, and reject late responses', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Summary is populated
    expect(component.summary()?.totalCollected).toBe(2500000);

    // Setup in-flight delayed summary refresh and a 403 error on payments list
    const delayedSummary = new Subject<PaymentSummaryDto>();
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(delayedSummary.asObservable());
    component.loadSummary();
    expect(delayedSummary.observed).toBe(true);

    // Payments returns 403 Forbidden
    mockPaymentService.getPayments.mockReturnValueOnce(throwError(() => ({
      status: 403,
      error: { message: 'Forbidden' }
    })));
    component.loadPayments();
    fixture.detectChanges();

    // Assert: In-flight summary subscription was cancelled immediately
    expect(delayedSummary.observed).toBe(false);

    // Assert: BOTH streams cleared
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.totalCount()).toBe(0);
    expect(component.summaryError()).toContain('403 Forbidden');
    expect(component.paymentsError()).toContain('403 Forbidden');

    // Late emission on summary must NOT repopulate
    delayedSummary.next(sampleSummary);
    expect(component.summary()).toBeNull();

    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('403 Forbidden');
    expect(text).not.toContain('2.500.000');
  });

  it('BAC 4d: populated list + summary 403 should clear BOTH streams, cancel pending payments requests, and reject late responses', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Payments list is populated
    expect(component.payments().length).toBe(2);

    // Setup in-flight delayed payments refresh and a 403 error on summary
    const delayedPayments = new Subject<any>();
    mockPaymentService.getPayments.mockReturnValueOnce(delayedPayments.asObservable());
    component.loadPayments();
    expect(delayedPayments.observed).toBe(true);

    // Summary returns 403 Forbidden
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(throwError(() => ({
      status: 403,
      error: { message: 'Forbidden' }
    })));
    component.loadSummary();
    fixture.detectChanges();

    // Assert: In-flight payments subscription was cancelled immediately
    expect(delayedPayments.observed).toBe(false);

    // Assert: BOTH streams cleared
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.totalCount()).toBe(0);
    expect(component.summaryError()).toContain('403 Forbidden');
    expect(component.paymentsError()).toContain('403 Forbidden');

    // Late emission on payments must NOT repopulate
    delayedPayments.next({ items: samplePayments, totalCount: 2 });
    expect(component.payments()).toEqual([]);

    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('403 Forbidden');
    expect(text).not.toContain('REC-001');
  });

  it('BAC 4e: initial context load with synchronous summary 403 blocks list loading, latches access-denied, and gates template from populating', () => {
    // Summary endpoint returns 403 Forbidden synchronously
    mockPaymentService.getPaymentSummary.mockReturnValue(throwError(() => ({
      status: 403,
      error: { message: 'Forbidden' }
    })));
    // Payments mock returns successful data
    mockPaymentService.getPayments.mockReturnValue(of({
      items: samplePayments,
      totalCount: 2,
      page: 1,
      pageSize: 10
    }));

    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Assert: access-denied latch is set
    expect(component.isAccessDenied()).toBe(true);
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.totalCount()).toBe(0);

    // Assert: getPayments was blocked by the latch during initial context load
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    // Template displays permission denied empty state
    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('Không có quyền truy cập');
    expect(text).toContain('403 Forbidden');
    expect(text).not.toContain('REC-001');
    expect(text).not.toContain('2.500.000');
  });

  it('BAC 4f: populated summary + list 403 latches access-denied: blocks subsequent refresh/filter/retry, and recovers only on deliberate validated authority recovery', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Both streams initially populated
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.payments().length).toBe(2);

    // List encounters 403 Forbidden
    mockPaymentService.getPayments.mockReturnValueOnce(throwError(() => ({
      status: 403,
      error: { message: 'Forbidden' }
    })));
    component.loadPayments();
    fixture.detectChanges();

    // Assert: Both streams cleared and latch engaged
    expect(component.isAccessDenied()).toBe(true);
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);

    // Reset mocks with valid observables
    mockPaymentService.getPaymentSummary.mockClear();
    mockPaymentService.getPayments.mockClear();
    mockPaymentService.getPaymentSummary.mockReturnValue(of(sampleSummary));
    mockPaymentService.getPayments.mockReturnValue(of({ items: samplePayments, totalCount: 2 }));

    // Subsequent user actions: refresh, filter, page, retry MUST BE BLOCKED by latch
    component.loadSummary();
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();
    expect(component.summary()).toBeNull();

    component.onSummaryDateChange();
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();

    component.retrySummary();
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();

    component.retryPayments();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.onFilterChange();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.resetFilters();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.onPageChange(2);
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.isAccessDenied()).toBe(true);

    // Deliberate validated authority recovery
    component.recoverAccess();
    fixture.detectChanges();

    expect(component.isAccessDenied()).toBe(false);
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.payments().length).toBe(2);

    const text = fixture.nativeElement.textContent || '';
    expect(text).not.toContain('Không có quyền truy cập');
    expect(text).toContain('2.500.000');
    expect(text).toContain('REC-001');
  });

  it('BAC 4g: populated list + summary 403 latches access-denied: blocks subsequent refresh/filter/retry, and recovers only on deliberate validated authority recovery', () => {
    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Both streams initially populated
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.payments().length).toBe(2);

    // Summary encounters 403 Forbidden
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(throwError(() => ({
      status: 403,
      error: { message: 'Forbidden' }
    })));
    component.loadSummary();
    fixture.detectChanges();

    // Assert: Both streams cleared and latch engaged
    expect(component.isAccessDenied()).toBe(true);
    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);

    // Reset mocks with valid observables
    mockPaymentService.getPaymentSummary.mockClear();
    mockPaymentService.getPayments.mockClear();
    mockPaymentService.getPaymentSummary.mockReturnValue(of(sampleSummary));
    mockPaymentService.getPayments.mockReturnValue(of({ items: samplePayments, totalCount: 2 }));

    // Subsequent user actions: refresh, filter, page, retry MUST BE BLOCKED by latch
    component.loadPayments();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.retryPayments();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.retrySummary();
    expect(mockPaymentService.getPaymentSummary).not.toHaveBeenCalled();

    component.onFilterChange();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.resetFilters();
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    component.onPageChange(2);
    expect(mockPaymentService.getPayments).not.toHaveBeenCalled();

    expect(component.summary()).toBeNull();
    expect(component.payments()).toEqual([]);
    expect(component.isAccessDenied()).toBe(true);

    // Deliberate validated context recovery (switching property with valid permission)
    activePropertyIdSignal.set('prop-2222');
    activePropertyNameSignal.set('Khách sạn Sài Gòn');
    fixture.detectChanges();

    expect(component.isAccessDenied()).toBe(false);
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.payments().length).toBe(2);

    const text = fixture.nativeElement.textContent || '';
    expect(text).not.toContain('Không có quyền truy cập');
    expect(text).toContain('2.500.000');
    expect(text).toContain('REC-001');
  });

  // =========================================================================
  // BAC 5: INDEPENDENT ORDINARY ERRORS & SUBSCRIPTION DISPOSAL ON DESTROY
  // =========================================================================
  it('BAC 5a: ordinary 500 error on summary preserves payments list, and retry recovers', () => {
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(throwError(() => ({
      status: 500,
      error: { message: 'Lỗi máy chủ khi tính tổng kết' }
    })));

    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Summary has error
    expect(component.summary()).toBeNull();
    expect(component.summaryError()).toBe('Lỗi máy chủ khi tính tổng kết');

    // Payments list is intact (ordinary 500 maintains stream isolation)
    expect(component.payments().length).toBe(2);
    expect(component.paymentsError()).toBeNull();

    // Retry summary recovers
    mockPaymentService.getPaymentSummary.mockReturnValueOnce(of(sampleSummary));
    component.retrySummary();
    fixture.detectChanges();

    expect(component.summary()).not.toBeNull();
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.summaryError()).toBeNull();
  });

  it('BAC 5b: ordinary 500 error on payments preserves summary, and retry recovers', () => {
    mockPaymentService.getPayments.mockReturnValueOnce(throwError(() => ({
      status: 500,
      error: { message: 'Lỗi máy chủ khi tải danh sách' }
    })));

    fixture = TestBed.createComponent(PaymentsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Payments has error
    expect(component.payments()).toEqual([]);
    expect(component.paymentsError()).toBe('Lỗi máy chủ khi tải danh sách');

    // Summary is intact (ordinary 500 maintains stream isolation)
    expect(component.summary()).not.toBeNull();
    expect(component.summary()?.totalCollected).toBe(2500000);
    expect(component.summaryError()).toBeNull();

    // Retry payments recovers
    mockPaymentService.getPayments.mockReturnValueOnce(of({
      items: samplePayments,
      totalCount: 2,
      page: 1,
      pageSize: 10
    }));
    component.retryPayments();
    fixture.detectChanges();

    expect(component.payments().length).toBe(2);
    expect(component.paymentsError()).toBeNull();
  });

  it('BAC 5c: should cancel all ongoing HTTP subscriptions on component destroy', () => {
    const delayedSummarySubject = new Subject<PaymentSummaryDto>();
    const delayedPaymentsSubject = new Subject<any>();

    mockPaymentService.getPaymentSummary.mockReturnValueOnce(delayedSummarySubject.asObservable());
    mockPaymentService.getPayments.mockReturnValueOnce(delayedPaymentsSubject.asObservable());

    fixture = TestBed.createComponent(PaymentsPage);
    fixture.detectChanges();

    expect(delayedSummarySubject.observed).toBe(true);
    expect(delayedPaymentsSubject.observed).toBe(true);

    // Destroy component
    fixture.destroy();

    // Subscriptions must be cancelled immediately
    expect(delayedSummarySubject.observed).toBe(false);
    expect(delayedPaymentsSubject.observed).toBe(false);
  });

  // =========================================================================
  // BAC 6: TIMEZONE BOUNDARY FUNCTIONS & FILTER PAGINATION RESET
  // =========================================================================
  describe('BAC 6: Timezone Boundary Functions & Filter Reset', () => {
    it('should map 18:00 UTC (after 17:00 UTC boundary) to the next calendar date in Vietnam (UTC+7)', () => {
      const utcDate = new Date('2026-10-12T18:00:00.000Z');
      const vnDateString = getTodayVietnamDateString(utcDate);
      expect(vnDateString).toBe('2026-10-13');
    });

    it('should map 10:00 UTC (before 17:00 UTC boundary) to the same calendar date in Vietnam (UTC+7)', () => {
      const utcDate = new Date('2026-10-12T10:00:00.000Z');
      const vnDateString = getTodayVietnamDateString(utcDate);
      expect(vnDateString).toBe('2026-10-12');
    });

    it('keeps the selected calendar day unchanged for shift and transaction filters', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();
      const picked = new Date(2028, 1, 29, 23, 59);
      component.onShiftDateObjChange(picked);
      component.onSummaryDateObjChange(picked);
      component.onFilterDateFromChange(picked);
      component.onFilterDateToChange(picked);
      expect([component.shiftDate, component.summaryDate, component.filterDateFrom, component.filterDateTo])
        .toEqual(Array(4).fill('2028-02-29'));
      component.onFilterDateFromChange(null);
      component.onFilterDateToChange(null);
      expect([component.filterDateFrom, component.filterDateTo]).toEqual(['', '']);
    });

    it('should format UTC timestamp clearly with explicit UTC suffix', () => {
      const formatted = formatUtcDateTimeString('2026-10-12T02:30:45Z');
      expect(formatted).toBe('12/10/2026 02:30:45 UTC');
    });

    it('should reset currentPage to 1 when filters change or are cleared', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.currentPage.set(3);
      expect(component.currentPage()).toBe(3);

      component.onFilterChange();
      expect(component.currentPage()).toBe(1);

      component.currentPage.set(4);
      component.resetFilters();
      expect(component.currentPage()).toBe(1);
    });
  });

  // =========================================================================
  // BAC 7: FOLIO STATEMENT & CASHIER COLLECTION (CASH, VIETQR, RECEIPT VOUCHER)
  // =========================================================================
  describe('BAC 7: Folio Statement & Cashier Payment Collection', () => {
    it('clears the old order immediately, even if the previous request completes late', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();
      component.loadFolio(sampleFolio.reservationId);
      component.isBankTransferConfirmed.set(true);
      component.searchReservationId = 'CONF-999';
      expect(component.folio()).toBeNull();
      expect(component.isBankTransferConfirmed()).toBe(false);
      component.paymentAmount = 200000;
      component.submitPayment(sampleFolio.reservationId);
      expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
      const late = new Subject<FolioDto>();
      mockPaymentService.getFolio.mockReturnValueOnce(late);
      component.loadFolio(sampleFolio.reservationId);
      component.searchReservationId = '';
      late.next(sampleFolio);
      expect(component.folio()).toBeNull();
      expect(component.isLoadingFolio()).toBe(false);
    });

    it('rejects a mismatched folio and never asks for a QR above the outstanding balance', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();
      mockPaymentService.generateVietQr = vi.fn();
      component.loadFolio('res-other');
      expect(component.folio()).toBeNull();
      component.loadFolio(sampleFolio.reservationId);
      component.paymentAmount = sampleFolio.remainingBalance + 1;
      component.loadCashierVietQr();
      mockPaymentService.getFolio.mockReturnValueOnce(of({ ...sampleFolio, remainingBalance: 0, isFullyPaid: true }));
      component.loadFolio(sampleFolio.reservationId);
      component.paymentMethod.set(PaymentMethod.BankTransfer);
      fixture.detectChanges();
      expect(mockPaymentService.generateVietQr).not.toHaveBeenCalled();
      expect(component.cashierVietQr()).toBeNull();
    });

    it('should load Folio statement for a reservation and populate financial breakdown', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-001-bbbb', 'prop-1111');
      expect(component.folio()).not.toBeNull();
      expect(component.folio()?.confirmationCode).toBe('CONF-12345');
      expect(component.folio()?.remainingBalance).toBe(1500000);
      expect(component.paymentAmount).toBe(1500000);

      const text = fixture.nativeElement.textContent || '';
      expect(text).toContain('CONF-12345');
      expect(text).toContain('Deluxe Ocean View');
      expect(text).toContain('2.000.000');
      expect(text).toContain('1.500.000');
    });

    it('should fast-fill remaining balance when fillRemainingBalance is triggered', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.paymentAmount = 0;
      component.fillRemainingBalance(1500000);
      expect(component.paymentAmount).toBe(1500000);
    });

    it('should display unconfigured bank notice with /policies link when BankTransfer is selected without VietQR configuration or auto-paying', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentMethod.set(PaymentMethod.BankTransfer);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Chưa cấu hình tài khoản ngân hàng VietQR');
      expect(compiled.querySelector('a[href="/policies"]')).not.toBeNull();
      expect(compiled.textContent).not.toContain('VCB-9876543210');
      // Must not auto-complete payment merely on selecting BankTransfer
      expect(mockPaymentService.createPayment).not.toHaveBeenCalled();
    });

    it('should render dynamic VietQR image, bank details, and copyable transfer memo when generateVietQr succeeds', () => {
      mockPaymentService.generateVietQr = vi.fn().mockReturnValue(of({
        qrImageUrl: 'https://img.vietqr.io/image/970422-0345678910-compact2.png',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'KHACH SAN BIEN DONG',
        amount: 1500000,
        description: 'DATPHONG CONF12345',
        confirmationCode: 'CONF-12345',
        quickPayDeepLink: 'vietqr://pay'
      }));

      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentMethod.set(PaymentMethod.BankTransfer);
      fixture.detectChanges();

      expect(mockPaymentService.generateVietQr).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 1500000,
          confirmationCode: 'CONF-12345',
          reservationId: 'res-001-bbbb',
          propertyId: 'prop-1111'
        }),
        'prop-1111'
      );

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="cashier-vietqr-panel"]')).not.toBeNull();
      expect(compiled.textContent).toContain('MB Bank');
      expect(compiled.textContent).toContain('0345678910');
      expect(compiled.textContent).toContain('KHACH SAN BIEN DONG');
      expect(compiled.textContent).toContain('DATPHONG CONF12345');
    });

    it('should display honest unconfigured bank notice + /policies link when backend returns 422 ERR_BANK_ACCOUNT_NOT_CONFIGURED', () => {
      mockPaymentService.generateVietQr = vi.fn().mockReturnValue(throwError(() => ({
        status: 422,
        error: { errorCode: 'ERR_BANK_ACCOUNT_NOT_CONFIGURED', message: 'Chưa cấu hình tài khoản ngân hàng.' }
      })));

      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentMethod.set(PaymentMethod.BankTransfer);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="cashier-vietqr-unconfigured"]')).not.toBeNull();
      expect(compiled.textContent).toContain('Chưa cấu hình tài khoản ngân hàng VietQR');
      expect(compiled.querySelector('a[href="/policies"]')).not.toBeNull();
    });

    it('should render cashier VietQR image src and copyable fields inside [data-testid="cashier-vietqr-panel"]', () => {
      // Arrange
      mockPaymentService.generateVietQr = vi.fn().mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=1500000&des=DATPHONG%20CONF12345',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'KHACH SAN BIEN DONG',
        amount: 1500000,
        description: 'DATPHONG CONF12345',
        confirmationCode: 'CONF-12345',
        quickPayDeepLink: 'vietqr://pay'
      }));
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      // Act
      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();
      component.paymentMethod.set(PaymentMethod.BankTransfer);
      fixture.detectChanges();

      // Assert
      const compiled = fixture.nativeElement as HTMLElement;
      const panel = compiled.querySelector('[data-testid="cashier-vietqr-panel"]');
      expect(panel).not.toBeNull();
      const qrImg = panel?.querySelector('img[alt="Mã VietQR thanh toán"]') as HTMLImageElement | null;
      expect(qrImg).not.toBeNull();
      expect(qrImg?.getAttribute('src')).toBe(
        'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=1500000&des=DATPHONG%20CONF12345'
      );
      expect(panel?.textContent).toContain('VietQR 24/7 — Tự động đối soát SePay');
      expect(panel?.textContent).toContain('1.500.000 ₫');
    });

    it('should render only All, Cash, and VietQR/SePay options in #filterMethodSelect when enableVnpay is false', () => {
      // Arrange
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;

      // Act
      fixture.detectChanges();

      // Assert
      expect(component.showVnpay).toBe(false);
      const compiled = fixture.nativeElement as HTMLElement;
      const select = compiled.querySelector('#filterMethodSelect') as HTMLSelectElement | null;
      expect(select).not.toBeNull();
      const optionLabels = Array.from(select!.querySelectorAll('option')).map(o => o.textContent?.trim());
      expect(optionLabels).toEqual([
        'Tất cả phương thức',
        'Tiền mặt',
        'VietQR / Chuyển khoản (SePay)'
      ]);
      expect(optionLabels).not.toContain('Thẻ tín dụng');
      expect(optionLabels).not.toContain('VNPay');
    });

    it('should expose only Cash and VietQR/SePay collection buttons on Folio when enableVnpay is false', () => {
      // Arrange
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      // Act
      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      // Assert
      expect(component.showVnpay).toBe(false);
      const compiled = fixture.nativeElement as HTMLElement;
      const text = compiled.textContent ?? '';
      expect(text).toContain('Tiền mặt');
      expect(text).toContain('VietQR / CK (SePay)');
      expect(text).not.toContain('Thẻ tín dụng');
      expect(text).not.toContain('Thanh toán VNPay');
    });

    it('should submit payment, refresh Folio, trigger Receipt Voucher Modal, and allow printing/closing', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentAmount = 1500000;
      component.paymentMethod.set(PaymentMethod.Cash);
      component.paymentTransactionRef = 'REC-999';

      component.submitPayment('res-001-bbbb');
      fixture.detectChanges();

      expect(mockPaymentService.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'res-001-bbbb',
          amount: 1500000,
          method: PaymentMethod.Cash,
          transactionRef: 'REC-999'
        }),
        'prop-1111'
      );

      // Receipt Voucher Modal triggered
      expect(component.receiptVoucher()).not.toBeNull();
      expect(component.receiptVoucher()?.amount).toBe(1500000);
      expect(component.receiptVoucher()?.guestName).toBe('Nguyễn Văn A');

      const text = fixture.nativeElement.textContent || '';
      expect(text).toContain('Phiếu Xác Nhận Thu Tiền Nội Bộ');
      expect(text).toContain('GIAO DỊCH THÀNH CÔNG');
      expect(text).toContain('1.500.000 ₫');
      expect(text).toContain('Phiếu xác nhận thu tiền nội bộ, không phải hóa đơn VAT');

      // Test print call
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
      component.printReceipt();
      expect(printSpy).toHaveBeenCalled();
      printSpy.mockRestore();

      // Test close receipt modal
      component.closeReceiptModal();
      fixture.detectChanges();
      expect(component.receiptVoucher()).toBeNull();
    });

    it('should display itemized charges from snapshot and separate required deposit from paid deposit', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent || '';
      expect(text).toContain('Chi tiết các khoản phí');
      expect(text).toContain('Cọc yêu cầu: 500.000 ₫');
      expect(text).toContain('Cọc đã thực thu: 500.000 ₫');
      expect(text).toContain('Tiền phòng 2 đêm');
      expect(text).toContain('Đã thanh toán');
    });

    it('should display "Chưa xác định" when depositPaid or baseRoomAmount is null (no structured breakdown or deposit tag)', () => {
      const indeterminateFolio: FolioDto = {
        ...sampleFolio,
        depositRequired: 500000,
        depositPaid: null,
        baseRoomAmount: null,
        surchargesAmount: null,
        servicesAmount: null,
        breakdown: []
      };
      mockPaymentService.getFolio.mockReturnValue(of(indeterminateFolio));

      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent || '';
      expect(text).toContain('Cọc yêu cầu: 500.000 ₫');
      expect(text).toContain('Cọc đã thực thu: Chưa xác định');
      expect(text).toContain('Phân bổ chi tiết:');
      expect(text).toContain('Chưa có chi tiết tiền phòng');
    });

    it('should submit payment with isDeposit: true when deposit tag checkbox is checked', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentAmount = 500000;
      component.paymentMethod.set(PaymentMethod.Cash);
      component.paymentTransactionRef = 'DEP-001';
      component.toggleDepositPayment();
      expect(component.isDepositPayment()).toBe(true);

      component.submitPayment('res-001-bbbb');
      fixture.detectChanges();

      expect(mockPaymentService.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'res-001-bbbb',
          amount: 500000,
          method: PaymentMethod.Cash,
          isDeposit: true
        }),
        'prop-1111'
      );
      expect(component.isDepositPayment()).toBe(false);
    });

    it('should require bank confirmation for BankTransfer method and auto-fill VIETQR-MANUAL when transactionRef is blank', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();

      component.paymentAmount = 1500000;
      component.paymentMethod.set(PaymentMethod.BankTransfer);
      component.paymentTransactionRef = '';

      // 1. Without transaction ref and without confirmation checkbox
      component.submitPayment('res-001-bbbb');
      expect(component.folioError()).toContain('Vui lòng nhập mã giao dịch ngân hàng');
      expect(mockPaymentService.createPayment).not.toHaveBeenCalled();

      // 2. With ref but without confirmation checkbox
      component.paymentTransactionRef = 'FT241016-1234';
      component.submitPayment('res-001-bbbb');
      expect(component.folioError()).toContain('Thu ngân phải xác nhận tiền đã vào tài khoản');
      expect(mockPaymentService.createPayment).not.toHaveBeenCalled();

      // 3. With confirmation checkbox checked and explicit ref
      component.toggleBankTransferConfirmed();
      expect(component.isBankTransferConfirmed()).toBe(true);

      component.submitPayment('res-001-bbbb');
      expect(mockPaymentService.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'res-001-bbbb',
          amount: 1500000,
          method: PaymentMethod.BankTransfer,
          transactionRef: 'FT241016-1234'
        }),
        'prop-1111'
      );
      // Confirmation reset after submission
      expect(component.isBankTransferConfirmed()).toBe(false);

      // 4. With confirmation checkbox checked and blank ref -> auto-fills VIETQR-MANUAL
      mockPaymentService.createPayment.mockClear();
      component.paymentAmount = 500000;
      component.paymentMethod.set(PaymentMethod.BankTransfer);
      component.paymentTransactionRef = '';
      component.toggleBankTransferConfirmed();
      expect(component.isBankTransferConfirmed()).toBe(true);

      component.submitPayment('res-001-bbbb');
      expect(mockPaymentService.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'res-001-bbbb',
          amount: 500000,
          method: PaymentMethod.BankTransfer,
          transactionRef: 'VIETQR-MANUAL'
        }),
        'prop-1111'
      );
    });

    it('should automatically refresh active Folio, Summary, Payments, and Shift Report when SignalR BookingPaymentConfirmed notification arrives', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.loadFolio('res-001-bbbb');
      fixture.detectChanges();
      expect(component.folio()?.remainingBalance).toBe(1500000);

      mockPaymentService.getFolio.mockClear();
      mockPaymentService.getPaymentSummary.mockClear();
      mockPaymentService.getPayments.mockClear();
      mockPaymentService.getShiftReport.mockClear();

      const paidFolio: FolioDto = {
        ...sampleFolio,
        paidAmount: 2000000,
        remainingBalance: 0,
        isFullyPaid: true
      };
      mockPaymentService.getFolio.mockReturnValue(of(paidFolio));

      notificationsSignal.set([
        {
          id: 'notif-sepay-live-1',
          tenantId: 'tenant-1',
          propertyId: 'prop-1111',
          type: 'BookingPaymentConfirmed',
          title: 'SePay đã nhận tiền chuyển khoản',
          message: 'Đơn CONF-12345 vừa được thanh toán 1.500.000 ₫ qua VietQR SePay.',
          createdAtUtc: '2026-10-12T06:00:00Z',
          isRead: false,
          metadata: {
            reservationId: 'res-001-bbbb',
            confirmationCode: 'CONF-12345',
            amount: 1500000
          }
        }
      ]);
      fixture.detectChanges();

      expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-001-bbbb', 'prop-1111');
      expect(mockPaymentService.getPaymentSummary).toHaveBeenCalled();
      expect(mockPaymentService.getPayments).toHaveBeenCalled();
      expect(mockPaymentService.getShiftReport).toHaveBeenCalled();
      expect(component.folio()?.remainingBalance).toBe(0);
      expect(component.paymentAmount).toBe(0);
    });

    it('should display shift report as "Báo cáo thu theo ca" with 06-14, 14-22, 22-06 shift options and note demo convention', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent || '';
      expect(text).toContain('Báo cáo thu theo ca');
      expect(text).toContain('khung giờ cố định (UTC+7)');
      expect(text).not.toContain('chốt ca');
      expect(text).not.toContain('bàn giao ca');

      // Verify shift options
      expect(SHIFT_TYPE_LABELS[ShiftType.Morning]).toContain('06:00 - 14:00');
      expect(SHIFT_TYPE_LABELS[ShiftType.Afternoon]).toContain('14:00 - 22:00');
      expect(SHIFT_TYPE_LABELS[ShiftType.Night]).toContain('22:00 - 06:00');
    });

    it('should inspect folio when clicking reservation ID from table', () => {
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.inspectReservationFolio('res-001-bbbb');
      expect(component.searchReservationId).toBe('res-001-bbbb');
      expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-001-bbbb', 'prop-1111');
    });

    describe('Payment Retry Idempotency & Shift Report 403 Latch (TAN-OPS-FIX-01)', () => {
      it('1. should reuse stable Idempotency-Key when retrying same payment intent after network failure', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        component.paymentAmount = 500000;
        component.paymentMethod.set(PaymentMethod.Cash);

        // First attempt fails with network/timeout error (status: 0)
        mockPaymentService.createPayment.mockReturnValueOnce(
          throwError(() => ({ status: 0, error: { message: 'Network Timeout' } }))
        );

        component.submitPayment('res-001-bbbb');
        expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(1);
        const firstKey = mockPaymentService.createPayment.mock.calls[0][0].idempotencyKey;
        expect(firstKey).toBeTruthy();
        expect(component.folioError()).toContain('Network Timeout');

        // Retry same payment intent with same payload
        mockPaymentService.createPayment.mockReturnValueOnce(of({
          id: 'pay-new-1',
          reservationId: 'res-001-bbbb',
          amount: 500000,
          method: PaymentMethod.Cash,
          status: PaymentStatus.Completed,
          createdAtUtc: '2026-10-17T10:00:00Z'
        }));

        component.submitPayment('res-001-bbbb');
        expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(2);
        const retryKey = mockPaymentService.createPayment.mock.calls[1][0].idempotencyKey;

        // Idempotency key MUST be reused to protect against duplicate charging
        expect(retryKey).toBe(firstKey);
      });

      it('2. should generate a new Idempotency-Key when payment succeeds and a new transaction is created', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        component.paymentAmount = 500000;
        component.paymentMethod.set(PaymentMethod.Cash);

        mockPaymentService.createPayment.mockReturnValueOnce(of({
          id: 'pay-new-1',
          reservationId: 'res-001-bbbb',
          amount: 500000,
          method: PaymentMethod.Cash,
          status: PaymentStatus.Completed,
          createdAtUtc: '2026-10-17T10:00:00Z'
        }));

        component.submitPayment('res-001-bbbb');
        const firstKey = mockPaymentService.createPayment.mock.calls[0][0].idempotencyKey;

        // Subsequent new payment on refreshed folio
        component.paymentAmount = 300000;
        component.paymentMethod.set(PaymentMethod.Cash);

        mockPaymentService.createPayment.mockReturnValueOnce(of({
          id: 'pay-new-2',
          reservationId: 'res-001-bbbb',
          amount: 300000,
          method: PaymentMethod.Cash,
          status: PaymentStatus.Completed,
          createdAtUtc: '2026-10-17T10:05:00Z'
        }));

        component.submitPayment('res-001-bbbb');
        const secondKey = mockPaymentService.createPayment.mock.calls[1][0].idempotencyKey;

        expect(secondKey).not.toBe(firstKey);
      });

      it('3. should generate a new Idempotency-Key if amount or method changes before retry', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        component.paymentAmount = 500000;
        component.paymentMethod.set(PaymentMethod.Cash);

        mockPaymentService.createPayment.mockReturnValueOnce(
          throwError(() => ({ status: 0, error: { message: 'Timeout' } }))
        );
        component.submitPayment('res-001-bbbb');
        const key1 = mockPaymentService.createPayment.mock.calls[0][0].idempotencyKey;

        // User edits amount to 700000
        component.paymentAmount = 700000;
        mockPaymentService.createPayment.mockReturnValueOnce(of({
          id: 'pay-new-1',
          reservationId: 'res-001-bbbb',
          amount: 700000,
          method: PaymentMethod.Cash,
          status: PaymentStatus.Completed,
          createdAtUtc: '2026-10-17T10:00:00Z'
        }));
        component.submitPayment('res-001-bbbb');
        const key2 = mockPaymentService.createPayment.mock.calls[1][0].idempotencyKey;

        expect(key2).not.toBe(key1);
      });

      it('4. should guard against double-click/concurrent submissions', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        component.paymentAmount = 500000;
        component.paymentMethod.set(PaymentMethod.Cash);

        const pendingSubject = new Subject<any>();
        mockPaymentService.createPayment.mockReturnValueOnce(pendingSubject);

        // First click
        component.submitPayment('res-001-bbbb');
        expect(component.isSubmittingPayment()).toBe(true);
        expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(1);

        // Second click while in flight
        component.submitPayment('res-001-bbbb');
        expect(mockPaymentService.createPayment).toHaveBeenCalledTimes(1); // blocked!
      });

      it('5. should refresh all 4 groups (Folio, Summary, Payments, ShiftReport) and preserve shift date and shift type on payment success', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio(sampleFolio.reservationId);
        // User selects a specific shift type (e.g. Afternoon) and custom date
        component.selectShiftType(ShiftType.Afternoon);
        component.shiftDate = '2026-10-15';
        mockPaymentService.getShiftReport.mockClear();
        mockPaymentService.getPaymentSummary.mockClear();
        mockPaymentService.getPayments.mockClear();
        mockPaymentService.getFolio.mockClear();

        component.paymentAmount = 500000;
        component.paymentMethod.set(PaymentMethod.Cash);

        mockPaymentService.createPayment.mockReturnValueOnce(of({
          id: 'pay-new-1',
          reservationId: 'res-001-bbbb',
          amount: 500000,
          method: PaymentMethod.Cash,
          status: PaymentStatus.Completed,
          createdAtUtc: '2026-10-17T10:00:00Z'
        }));

        component.submitPayment('res-001-bbbb');

        // All 4 groups refreshed independently
        expect(mockPaymentService.getFolio).toHaveBeenCalledWith('res-001-bbbb', 'prop-1111');
        expect(mockPaymentService.getPaymentSummary).toHaveBeenCalledWith('prop-1111', expect.any(String));
        expect(mockPaymentService.getPayments).toHaveBeenCalled();
        expect(mockPaymentService.getShiftReport).toHaveBeenCalledWith('prop-1111', '2026-10-15', ShiftType.Afternoon);
      });

      it('6. should latch access-denied, clear all financial data, and block retry when Shift Report returns 403', () => {
        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        expect(component.summary()).not.toBeNull();
        expect(component.payments().length).toBeGreaterThan(0);

        // Shift report returns 403 Forbidden
        mockPaymentService.getShiftReport.mockReturnValueOnce(
          throwError(() => ({ status: 403, error: { message: 'Quyền xem ca bị từ chối' } }))
        );

        component.loadShiftReport();
        fixture.detectChanges();

        // Latch engaged and all financial data cleared
        expect(component.isAccessDenied()).toBe(true);
        expect(component.summary()).toBeNull();
        expect(component.payments()).toEqual([]);
        expect(component.shiftReport()).toBeNull();
        expect(component.folio()).toBeNull();

        // Retry blocked by latch
        mockPaymentService.getShiftReport.mockClear();
        component.retryShiftReport();
        expect(mockPaymentService.getShiftReport).not.toHaveBeenCalled();
      });

      it('7. should render totalRefunded, netCollected, and negative rose amount for refund rows in Shift Report', () => {
        const shiftReportWithRefund = {
          ...sampleShiftReport,
          totalCollected: 1500000,
          totalRefunded: 300000,
          netCollected: 1200000,
          payments: [
            {
              ...samplePayments[0],
              id: 'shift-pay-001',
              amount: 1500000,
              transactionRef: 'SHIFT-TX-001'
            },
            {
              ...samplePayments[0],
              id: 'shift-refund-001',
              amount: 300000,
              status: PaymentStatus.Refunded,
              statusName: 'Đã hoàn tiền',
              transactionRef: 'REFUND-COMPLETED-001'
            }
          ]
        };
        mockPaymentService.getShiftReport.mockReturnValue(of(shiftReportWithRefund));

        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        const refundedCard = el.querySelector('[data-testid="shift-total-refunded"]');
        const netCard = el.querySelector('[data-testid="shift-net-collected"]');
        expect(refundedCard?.textContent).toContain('Tổng hoàn tiền');
        expect(refundedCard?.textContent).toContain('300.000 ₫');
        expect(netCard?.textContent).toContain('Thực thu ròng');
        expect(netCard?.textContent).toContain('1.200.000 ₫');

        const amountCells = Array.from(el.querySelectorAll('[data-testid="shift-payment-amount"]'));
        expect(amountCells.length).toBe(2);
        expect(amountCells[0].textContent?.trim()).toBe('+1.500.000 ₫');
        expect(amountCells[1].textContent?.trim()).toBe('-300.000 ₫');
        expect(amountCells[1].className).toContain('text-rose-600');
      });

      it('8. should render negative rose amount styling for refund rows in main payment history and display daily summary totalRefunded/netCollected', () => {
        const summaryWithRefund = {
          ...sampleSummary,
          totalCollected: 2500000,
          totalRefunded: 300000,
          netCollected: 2200000
        };
        const paymentsWithRefund: PaymentDto[] = [
          samplePayments[0],
          {
            ...samplePayments[1],
            id: 'pay-refund-001',
            amount: 300000,
            status: PaymentStatus.Refunded,
            statusName: 'Đã hoàn tiền',
            transactionRef: 'REFUND-COMPLETED-002'
          }
        ];
        mockPaymentService.getPaymentSummary.mockReturnValue(of(summaryWithRefund));
        mockPaymentService.getPayments.mockReturnValue(of({
          items: paymentsWithRefund,
          totalCount: 2,
          page: 1,
          pageSize: 10
        }));

        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        const summaryRefunded = el.querySelector('[data-testid="summary-total-refunded"]');
        const summaryNet = el.querySelector('[data-testid="summary-net-collected"]');
        expect(summaryRefunded?.textContent).toContain('300.000 ₫');
        expect(summaryNet?.textContent).toContain('2.200.000 ₫');

        const desktopCells = Array.from(el.querySelectorAll('[data-testid="history-payment-amount"]'));
        expect(desktopCells.length).toBe(2);
        expect(desktopCells[0].textContent).toContain('1.500.000 ₫');
        expect(desktopCells[0].className).toContain('text-slate-900');
        expect(desktopCells[1].textContent).toContain('-300.000 ₫');
        expect(desktopCells[1].textContent).toContain('Hoàn tiền');
        expect(desktopCells[1].className).toContain('text-rose-600');

        const mobileCells = Array.from(el.querySelectorAll('[data-testid="history-payment-amount-mobile"]'));
        expect(mobileCells.length).toBe(2);
        expect(mobileCells[1].textContent?.trim()).toBe('-300.000 ₫');
        expect(mobileCells[1].className).toContain('text-rose-600');
      });
    });

    it.each([true, false])('adjusts an eligible sale once, void=%s', voidSale => {
      mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
      mockAuthService.activeStaffRole = 'Manager';
      fixture = TestBed.createComponent(PaymentsPage);
      component = fixture.componentInstance;
      fixture.detectChanges();
      const item = { description: 'Nước', quantity: 2, unitPrice: 15000, amount: 30000, folioLineId: 'sale-1' };
      const f = { ...sampleFolio, status: ReservationStatus.CheckedIn, breakdown: [item] };
      component.folio.set(f);
      expect(component.canAdjust(f, item)).toBe(true);
      expect(component.canAdjust({ ...f, remainingBalance: 0 }, item)).toBe(false);
      expect(component.canAdjust(f, { ...item, discountAmount: 10 })).toBe(false);
      mockAuthService.activeStaffRole = 'Receptionist';
      expect(component.canAdjust(f, item)).toBe(false);
      mockAuthService.activeStaffRole = 'Owner';
      component.openAdjustment(item, voidSale);
      component.submitAdjustment(f, item);
      expect(mockReservationService.adjustFolioItem).not.toHaveBeenCalled();
      component.saleReason = 'Sai giá';
      component.saleDiscount = 5000;
      const pending = new Subject<FolioDto>();
      mockReservationService.adjustFolioItem.mockReturnValue(pending);
      component.submitAdjustment(f, item);
      component.submitAdjustment(f, item);
      expect(mockReservationService.adjustFolioItem).toHaveBeenCalledTimes(1);
      expect(mockReservationService.adjustFolioItem).toHaveBeenCalledWith(f.reservationId, 'sale-1',
        { reason: 'Sai giá', void: voidSale, discountAmount: voidSale ? 0 : 5000 });
      pending.next({ ...f, remainingBalance: 10000 });
      pending.complete();
      expect(component.paymentAmount).toBe(10000);
      expect(component.adjustingLine()).toBeNull();
    });

    describe('Cashier Quick-Charge Inline Folio Item Form', () => {
      it.each([
        { unitPrice: 18000 },
        { category: 'Laundry' },
        { name: 'Nước khoáng' },
        { unit: 'lon' }
      ])('requires a new selection after a catalog refresh changes %o', change => {
        mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
        component = TestBed.createComponent(PaymentsPage).componentInstance;
        component.loadFolio('res-001-bbbb');
        component.toggleAddFolioItemForm();
        const original = component.catalog.items()[0];
        component.applyFolioItemPreset(original);
        const updated = { ...original, ...change };
        vi.spyOn(TestBed.inject(ServiceCatalogService), 'list').mockReturnValue(of([updated]));
        component.catalog.load();
        component.submitAddFolioItem('res-001-bbbb');
        expect(mockReservationService.addFolioItem).not.toHaveBeenCalled();
        expect(component.folioItemError()).toContain('chọn lại');
        expect(component.selectedPresetItemCode).toBeNull();

        component.applyFolioItemPreset(updated);
        component.folioItemUnitPrice = 1;
        mockReservationService.addFolioItem.mockReturnValueOnce(of(sampleFolio));
        component.submitAddFolioItem('res-001-bbbb');
        expect(mockReservationService.addFolioItem).toHaveBeenCalledWith('res-001-bbbb', expect.objectContaining({
          itemCode: updated.code, description: updated.name, category: updated.category, unitPrice: updated.unitPrice
        }));
      });

      it('requires one whole unit in stock only for tracked items', () => {
        component = TestBed.createComponent(PaymentsPage).componentInstance;
        component.toggleAddFolioItemForm();
        const item = component.catalog.items()[0];
        vi.spyOn(TestBed.inject(ServiceCatalogService), 'list').mockReturnValue(of([
          { ...item, code: 'LOW', trackStock: true, stockQuantity: 0.99 },
          { ...item, code: 'ONE', trackStock: true, stockQuantity: 1 },
          { ...item, code: 'FEE', trackStock: false, stockQuantity: 0 }
        ]));
        component.catalog.load();
        expect(component.catalog.items().map(row => row.code)).toEqual(['ONE', 'FEE']);
      });

      it('should toggle + Phụ thu / Minibar form, submit preset Minibar and custom Surcharge items, update folio() signal, and guard double-submit', () => {
        mockAuthService.hasPermission = vi.fn().mockReturnValue(true);
        const updatedMinibarFolio: FolioDto = {
          ...sampleFolio,
          totalAmount: 2030000,
          remainingBalance: 1530000,
          servicesAmount: 30000,
          breakdown: [
            ...(sampleFolio.breakdown ?? []),
            { description: 'Nước suối (x2)', unitPrice: 15000, quantity: 2, amount: 30000, category: 'Minibar' }
          ]
        };
        const updatedSurchargeFolio: FolioDto = {
          ...updatedMinibarFolio,
          totalAmount: 2230000,
          remainingBalance: 1730000,
          surchargesAmount: 200000,
          breakdown: [
            ...(updatedMinibarFolio.breakdown ?? []),
            { description: 'Phụ thu trả muộn (x1)', unitPrice: 200000, quantity: 1, amount: 200000, category: 'Surcharge' }
          ]
        };
        mockReservationService.addFolioItem
          .mockReturnValueOnce(of(updatedMinibarFolio))
          .mockReturnValueOnce(of(updatedSurchargeFolio));

        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        const toggleBtn = el.querySelector('[data-testid="toggle-add-folio-item-btn"]') as HTMLButtonElement | null;
        expect(toggleBtn).not.toBeNull();
        expect(toggleBtn?.textContent).toContain('+ Phụ thu / Minibar');
        expect(el.querySelector('[data-testid="add-folio-item-form"]')).toBeNull();

        // Open inline form
        toggleBtn!.click();
        fixture.detectChanges();
        expect(component.showAddFolioItemForm()).toBe(true);
        expect(el.querySelector('[data-testid="add-folio-item-form"]')).not.toBeNull();

        // Click quick preset chip "Nước suối 15k" and adjust quantity to 2
        const aquaBtn = el.querySelector('[data-testid="folio-preset-MINI-AQUA"]') as HTMLButtonElement | null;
        expect(aquaBtn).not.toBeNull();
        expect(aquaBtn!.textContent).toContain('/ chai');
        aquaBtn!.click();
        component.folioItemUnitPrice = 1;
        component.folioItemQuantity = 2;
        fixture.detectChanges();

        component.submitAddFolioItem('res-001-bbbb');
        fixture.detectChanges();

        expect(mockReservationService.addFolioItem).toHaveBeenNthCalledWith(1, 'res-001-bbbb', {
          propertyId: 'prop-1111',
          itemCode: 'MINI-AQUA',
          description: 'Nước suối',
          quantity: 2,
          unitPrice: 15000,
          category: 'Minibar'
        });
        expect(component.folio()?.totalAmount).toBe(2030000);
        expect(component.folio()?.servicesAmount).toBe(30000);
        expect(component.paymentAmount).toBe(updatedMinibarFolio.remainingBalance);
        component.paymentAmount = 100000;
        expect(component.showAddFolioItemForm()).toBe(false);
        expect(mockAlertService.toastSuccess).toHaveBeenCalled();

        // Re-open form and submit custom Surcharge item (auto-generated CASHIER-SURCHARGE itemCode)
        component.toggleAddFolioItemForm();
        component.folioItemDescription = 'Phụ thu thêm giờ';
        component.onFolioItemFieldEdited();
        component.onFolioItemCategoryChange('Surcharge');
        component.folioItemQuantity = 1;
        component.folioItemUnitPrice = 200000;
        fixture.detectChanges();

        component.submitAddFolioItem('res-001-bbbb');
        fixture.detectChanges();

        expect(mockReservationService.addFolioItem).toHaveBeenNthCalledWith(2, 'res-001-bbbb', {
          propertyId: 'prop-1111',
          itemCode: 'CASHIER-SURCHARGE',
          description: 'Phụ thu thêm giờ',
          quantity: 1,
          unitPrice: 200000,
          category: 'Surcharge'
        });
        expect(component.folio()?.surchargesAmount).toBe(200000);
        expect(component.paymentAmount).toBe(100000);

        // Verify double-submit guard while request is in flight
        const pendingSubject = new Subject<FolioDto>();
        mockReservationService.addFolioItem.mockReturnValueOnce(pendingSubject.asObservable());
        component.toggleAddFolioItemForm();
        component.folioItemDescription = 'Giặt ủi nhanh';
        component.onFolioItemCategoryChange('Incidental');
        component.folioItemQuantity = 1;
        component.folioItemUnitPrice = 50000;
        component.submitAddFolioItem('res-001-bbbb');
        expect(component.isAddingFolioItem()).toBe(true);
        component.submitAddFolioItem('res-001-bbbb');
        expect(mockReservationService.addFolioItem).toHaveBeenCalledTimes(3);
      });

      it('should hide + Phụ thu / Minibar button when folio status is CheckedOut or Cancelled', () => {
        const checkedOutFolio: FolioDto = {
          ...sampleFolio,
          status: ReservationStatus.CheckedOut,
          statusName: 'Đã trả phòng'
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(checkedOutFolio));

        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        let el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('[data-testid="toggle-add-folio-item-btn"]')).toBeNull();

        const cancelledFolio: FolioDto = {
          ...sampleFolio,
          status: ReservationStatus.Cancelled,
          statusName: 'Đã hủy'
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(cancelledFolio));

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();

        el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('[data-testid="toggle-add-folio-item-btn"]')).toBeNull();
      });

      it('should hide + Phụ thu / Minibar button for string-serialized "CheckedOut" / "Cancelled" status and show it for "CheckedIn", while resetting inline form on reservation switch', () => {
        const stringCheckedOutFolio: FolioDto = {
          ...sampleFolio,
          status: 'CheckedOut' as unknown as number,
          statusName: 'Đã trả phòng'
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(stringCheckedOutFolio));

        fixture = TestBed.createComponent(PaymentsPage);
        component = fixture.componentInstance;
        fixture.detectChanges();

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();
        expect(component.canAddFolioItem(component.folio())).toBe(false);
        expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="toggle-add-folio-item-btn"]')).toBeNull();

        const stringCancelledFolio: FolioDto = {
          ...sampleFolio,
          status: 'Cancelled' as unknown as number,
          statusName: 'Đã hủy'
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(stringCancelledFolio));

        component.loadFolio('res-001-bbbb');
        fixture.detectChanges();
        expect(component.canAddFolioItem(component.folio())).toBe(false);
        expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="toggle-add-folio-item-btn"]')).toBeNull();

        const stringCheckedInFolio: FolioDto = {
          ...sampleFolio,
          reservationId: 'res-002-dddd',
          confirmationCode: 'CONF-22222',
          status: 'CheckedIn' as unknown as number,
          statusName: 'Đang lưu trú'
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(stringCheckedInFolio));

        component.loadFolio('res-002-dddd');
        fixture.detectChanges();
        expect(component.canAddFolioItem(component.folio())).toBe(true);
        expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="toggle-add-folio-item-btn"]')).not.toBeNull();

        // Open form & populate draft on res-002-dddd, then switch to res-003-eeee
        component.toggleAddFolioItemForm();
        component.folioItemDescription = 'Draft item';
        expect(component.showAddFolioItemForm()).toBe(true);

        const nextFolio: FolioDto = {
          ...sampleFolio,
          reservationId: 'res-003-eeee',
          confirmationCode: 'CONF-33333',
          status: 'Confirmed' as unknown as number
        };
        mockPaymentService.getFolio.mockReturnValueOnce(of(nextFolio));

        component.loadFolio('res-003-eeee');
        fixture.detectChanges();

        expect(component.showAddFolioItemForm()).toBe(false);
        expect(component.folioItemDescription).toBe('');
      });
    });
  });
});
