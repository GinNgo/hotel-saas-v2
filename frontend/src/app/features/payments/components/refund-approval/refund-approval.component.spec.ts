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
import { of, Subject, throwError } from 'rxjs';

import { RefundApprovalComponent } from './refund-approval.component';
import { PaymentService } from '../../../../core/services/payment.service';
import { AuthService } from '../../../../core/services/auth.service';
import { AlertService } from '../../../../core/services/alert.service';
import {
  RefundRequestDto,
  RefundRequestDetailDto,
  PaymentMethod
} from '../../../../core/models/payment.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('RefundApprovalComponent — Task Week 05 T01 (Decision D23 Verification)', () => {
  let fixture: ComponentFixture<RefundApprovalComponent>;
  let component: RefundApprovalComponent;
  let mockPaymentService: any;
  let mockAuthService: any;
  let mockAlertService: any;
  let activePropertyIdSignal: WritableSignal<string | null>;
  let activePropertyNameSignal: WritableSignal<string | null>;
  let hasPermissionMock: ReturnType<typeof vi.fn>;

  const mockRefundItems: RefundRequestDto[] = [
    {
      paymentId: 'pay-001',
      tenantId: 'tenant-1',
      propertyId: 'prop-1',
      propertyName: 'LuxeStay Saigon',
      reservationId: 'res-001',
      confirmationCode: 'REF-BOOK-01',
      guestName: 'Tran Trong Tan',
      guestEmail: 't***@example.com',
      guestPhone: '098***321',
      totalAmount: 2000000,
      paidAmount: 2000000,
      cancellationFee: 400000,
      refundableAmount: 1600000,
      method: 'BankTransfer',
      status: 'PendingApproval',
      statusName: 'Chờ phê duyệt',
      transactionRef: 'REFUND-PENDING-REF-BOOK-01',
      bankTransactionRef: null,
      approvedByUserId: null,
      approvedByUserName: null,
      approvedAtUtc: null,
      paidAtUtc: null,
      rejectionReason: null,
      notes: null,
      createdAtUtc: new Date().toISOString()
    },
    {
      paymentId: 'pay-002',
      tenantId: 'tenant-1',
      propertyId: 'prop-1',
      propertyName: 'LuxeStay Saigon',
      reservationId: 'res-002',
      confirmationCode: 'REF-BOOK-02',
      guestName: 'Nguyen Van B',
      guestEmail: 'b***@example.com',
      guestPhone: '091***456',
      totalAmount: 1000000,
      paidAmount: 1000000,
      cancellationFee: 0,
      refundableAmount: 1000000,
      method: 'BankTransfer',
      status: 'Approved',
      statusName: 'Đã duyệt - Chờ chi trả',
      transactionRef: 'REFUND-APPROVED-REF-BOOK-02',
      bankTransactionRef: null,
      approvedByUserId: 'mgr-001',
      approvedByUserName: 'Manager Jane',
      approvedAtUtc: new Date().toISOString(),
      paidAtUtc: null,
      rejectionReason: null,
      notes: 'Đồng ý hoàn 100%',
      createdAtUtc: new Date().toISOString()
    }
  ];

  const mockDetail: RefundRequestDetailDto = {
    paymentId: 'pay-001',
    tenantId: 'tenant-1',
    propertyId: 'prop-1',
    propertyName: 'LuxeStay Saigon',
    reservationId: 'res-001',
    confirmationCode: 'REF-BOOK-01',
    guestName: 'Tran Trong Tan',
    guestEmail: 't***@example.com',
    guestPhone: '098***321',
    roomTypeName: 'Deluxe Ocean View',
    roomNumber: '101',
    checkInDate: '2026-11-10',
    checkOutDate: '2026-11-12',
    startAtUtc: '2026-11-10T07:00:00Z',
    endAtUtc: '2026-11-12T05:00:00Z',
    totalAmount: 2000000,
    paidAmount: 2000000,
    cancellationFee: 400000,
    refundableAmount: 1600000,
    method: 'BankTransfer',
    status: 'PendingApproval',
    statusName: 'Chờ phê duyệt',
    transactionRef: 'REFUND-PENDING-REF-BOOK-01',
    bankTransactionRef: null,
    policyDescription: 'Hủy phòng trước 24 giờ nhận phòng được miễn phí hủy.',
    isFreeCancellation: false,
    hoursUntilCheckIn: 18,
    approvedByUserId: null,
    approvedByUserName: null,
    approvedAtUtc: null,
    paidAtUtc: null,
    rejectionReason: null,
    notes: null,
    createdAtUtc: new Date().toISOString(),
    canApprove: true,
    originalPayments: [
      {
        id: 'orig-pay-01',
        amount: 2000000,
        methodName: 'BankTransfer',
        statusName: 'Completed',
        transactionRef: 'VCB-ORIG-12345',
        paidAtUtc: new Date().toISOString(),
        createdAtUtc: new Date().toISOString()
      }
    ],
    auditTrail: [
      {
        stepTitle: 'Khách yêu cầu hủy phòng',
        description: 'Khách gửi yêu cầu hủy online.',
        performedBy: 'Khách hàng',
        timestampUtc: new Date().toISOString(),
        state: 'completed'
      },
      {
        stepTitle: 'Quản lý phê duyệt (D23)',
        description: 'Đang chờ Quản lý chi nhánh xét duyệt.',
        performedBy: null,
        timestampUtc: null,
        state: 'current'
      },
      {
        stepTitle: 'Chi trả qua ngân hàng',
        description: 'Chi trả tiền và lưu mã bút toán đối soát.',
        performedBy: null,
        timestampUtc: null,
        state: 'upcoming'
      }
    ]
  };

  const approved: RefundRequestDetailDto = {
    ...mockDetail,
    ...mockRefundItems[1],
    hoursUntilCheckIn: 72,
    isFreeCancellation: true,
    originalPayments: [{ ...mockDetail.originalPayments[0], amount: mockRefundItems[1].paidAmount }]
  };

  beforeEach(async () => {
    activePropertyIdSignal = signal<string | null>('prop-1');
    activePropertyNameSignal = signal<string | null>('LuxeStay Saigon');
    hasPermissionMock = vi.fn().mockImplementation((func: string, action: number) => {
      // Default to Manager permissions (has PAYMENTS:Approve bit 16)
      if (func === 'PAYMENTS') return (action & 16) === 16 || action === 1;
      return false;
    });

    mockAuthService = {
      activePropertyId: activePropertyIdSignal,
      activePropertyName: activePropertyNameSignal,
      hasPermission: hasPermissionMock
    };

    mockPaymentService = {
      getRefundRequests: vi.fn().mockReturnValue(of({
        items: mockRefundItems,
        totalCount: 2,
        page: 1,
        pageSize: 10
      })),
      getRefundRequestDetail: vi.fn((id: string) => of(id === approved.paymentId ? approved : mockDetail)),
      approveRefund: vi.fn().mockReturnValue(of({
        ...mockRefundItems[0],
        status: 'Approved',
        statusName: 'Đã duyệt - Chờ chi trả'
      })),
      rejectRefund: vi.fn().mockReturnValue(of({
        ...mockRefundItems[0],
        status: 'Rejected',
        statusName: 'Đã từ chối'
      })),
      confirmRefundPayout: vi.fn().mockReturnValue(of({
        ...mockRefundItems[1],
        status: 'Completed',
        statusName: 'Đã hoàn tiền',
        bankTransactionRef: 'VCB-998877'
      }))
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn(),
      toastWarning: vi.fn(),
      toastInfo: vi.fn()
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RefundApprovalComponent],
      providers: [
        { provide: PaymentService, useValue: mockPaymentService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RefundApprovalComponent);
    component = fixture.componentInstance;
  });

  it('1. should load pending refunds on init and correctly calculate KPI metrics', () => {
    component.ngOnInit();
    fixture.detectChanges();

    expect(mockPaymentService.getRefundRequests).toHaveBeenCalledWith(
      expect.objectContaining({
        propertyId: 'prop-1',
        page: 1,
        pageSize: 10
      })
    );

    expect(component.items().length).toBe(2);
    expect(component.totalCount()).toBe(2);
    expect(component.totalPendingCount()).toBe(1);
    expect(component.totalApprovedCount()).toBe(1);
    expect(component.totalCompletedCount()).toBe(0);
    expect(component.totalRefundAmount()).toBe(2600000);
  });

  it('clears old rows and pending reads when switching branches during a filtered search', () => {
    fixture.detectChanges();
    const previous = new Subject<{ items: RefundRequestDto[]; totalCount: number }>();
    mockPaymentService.getRefundRequests.mockReturnValueOnce(previous);
    component.searchTerm = '  REF-BOOK-01  ';
    component.list.setSort('amount', 'desc');
    component.onFilterStatusChange('PendingApproval');
    expect(mockPaymentService.getRefundRequests).toHaveBeenLastCalledWith(expect.objectContaining({
      propertyId: 'prop-1', status: 'PendingApproval', searchTerm: 'REF-BOOK-01',
      sortBy: 'amount', sortDirection: 'desc', page: 1
    }));
    mockPaymentService.getRefundRequests.mockReturnValueOnce(of({ items: [], totalCount: 0 }));
    activePropertyIdSignal.set('prop-2');
    fixture.detectChanges();
    previous.next({ items: mockRefundItems, totalCount: 2 });
    expect(mockPaymentService.getRefundRequests).toHaveBeenLastCalledWith(expect.objectContaining({
      propertyId: 'prop-2', page: 1, status: undefined, searchTerm: undefined
    }));
    expect(component.items()).toEqual([]);
    expect(component.totalCount()).toBe(0);
  });

  it('2. should filter by status when status tab changes', () => {
    component.onFilterStatusChange('PendingApproval');

    expect(component.statusFilter()).toBe('PendingApproval');
    expect(component.pageIndex).toBe(1);
    expect(mockPaymentService.getRefundRequests).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'PendingApproval'
      })
    );
  });

  it('3. should open detail modal and display financial breakdown and 3-step D23 stepper', () => {
    component.openDetail(mockRefundItems[0]);

    expect(mockPaymentService.getRefundRequestDetail).toHaveBeenCalledWith('pay-001', 'prop-1');
    expect(component.isDetailOpen()).toBe(true);
    expect(component.selectedDetail()).toBeDefined();

    const detail = component.selectedDetail()!;
    expect(detail.confirmationCode).toBe('REF-BOOK-01');
    expect(detail.totalAmount).toBe(2000000);
    expect(detail.paidAmount).toBe(2000000);
    expect(detail.cancellationFee).toBe(400000);
    expect(detail.refundableAmount).toBe(1600000);

    // D23 Stepper steps
    expect(detail.auditTrail.length).toBe(3);
    expect(detail.auditTrail[0].state).toBe('completed');
    expect(detail.auditTrail[1].state).toBe('current');
    expect(detail.auditTrail[2].state).toBe('upcoming');
  });

  it('4. Manager with PAYMENTS:Approve (16) should be permitted to approve refund', () => {
    expect(component.canApproveRefund()).toBe(true);

    component.openDetail(mockRefundItems[0]);
    component.promptApprove();

    expect(component.isActionModalOpen()).toBe(true);
    expect(component.actionModalType()).toBe('approve');

    component.actionNotes = 'Duyệt hoàn tiền đúng quy định';
    component.submitAction();

    expect(mockPaymentService.approveRefund).toHaveBeenCalledWith('pay-001', 'prop-1', 'Duyệt hoàn tiền đúng quy định');
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('phê duyệt thành công'));
  });

  it('5. Receptionist without PAYMENTS:Approve should NOT have approval permission (canApproveRefund=false)', () => {
    // Override hasPermission to return false for Approve bit 16
    hasPermissionMock.mockImplementation((func: string, action: number) => {
      if (func === 'PAYMENTS' && action === 1) return true; // Can Read only
      return false; // No Approve (bit 16)
    });

    expect(component.canApproveRefund()).toBe(false);
  });

  it('6. Confirm payout requires bankTransactionRef and calls service with mandatory reference', () => {
    component.openDetail(mockRefundItems[1]); // Approved item
    component.promptConfirmPayout();

    // Empty bank ref validation check
    component.bankTransactionRef = '   ';
    component.submitAction();
    expect(mockAlertService.toastWarning).toHaveBeenCalledWith(expect.stringContaining('mã đối soát'));
    expect(mockPaymentService.confirmRefundPayout).not.toHaveBeenCalled();

    // Valid submission with bank ref
    component.bankTransactionRef = 'VCB-998877';
    component.actionNotes = 'Đã đối soát';
    component.submitAction();

    expect(mockPaymentService.confirmRefundPayout).toHaveBeenCalledWith('pay-002', 'prop-1', {
      payoutMethod: PaymentMethod.BankTransfer,
      bankTransactionRef: 'VCB-998877',
      notes: 'Đã đối soát'
    });
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('xác nhận chi trả'));
  });

  it('7. Rejection requires a mandatory reason', () => {
    component.openDetail(mockRefundItems[0]);
    component.promptReject();

    component.rejectionReason = '  ';
    component.submitAction();

    expect(mockAlertService.toastWarning).toHaveBeenCalledWith(expect.stringContaining('lý do từ chối'));
    expect(mockPaymentService.rejectRefund).not.toHaveBeenCalled();

    component.rejectionReason = 'Khách hủy quá muộn so với quy định';
    component.submitAction();

    expect(mockPaymentService.rejectRefund).toHaveBeenCalledWith('pay-001', 'prop-1', 'Khách hủy quá muộn so với quy định');
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(expect.stringContaining('từ chối yêu cầu'));
  });

  it('8. Double-click prevention: isSubmitting flag prevents duplicate API requests', () => {
    component.openDetail(mockRefundItems[0]);
    component.promptApprove();
    component.isSubmitting.set(true);

    component.submitAction();

    expect(mockPaymentService.approveRefund).not.toHaveBeenCalled();
  });

  it('9. Handles API error gracefully and displays SweetAlert2 toast', () => {
    mockPaymentService.getRefundRequests.mockReturnValue(
      throwError(() => ({ error: { message: 'Máy chủ bận' } }))
    );

    component.loadRefundRequests();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toBe('Máy chủ bận');
    expect(mockAlertService.toastError).toHaveBeenCalledWith('Máy chủ bận');
  });

  it('10. should cleanly sanitize technical idempotency/actor metadata from transactionRef', () => {
    // Pure technical metadata without user ref
    const res1 = component.parseTxRef('[IK:pay_1793846266644_zcwrkix][BY:9dbc31d3-9d3d-4558-8b1b-8df29eb54beb]');
    expect(res1.businessRef).toBeNull();
    expect(res1.idempotencyKey).toBe('pay_1793846266644_zcwrkix');
    expect(res1.actorUserId).toBe('9dbc31d3-9d3d-4558-8b1b-8df29eb54beb');
    expect(res1.isDeposit).toBe(false);

    // Metadata with deposit tag and business reference
    const res2 = component.parseTxRef('[PURPOSE:DEPOSIT][IK:key_999][BY:usr_888] VCB-987654321');
    expect(res2.businessRef).toBe('VCB-987654321');
    expect(res2.idempotencyKey).toBe('key_999');
    expect(res2.isDeposit).toBe(true);
  });

  it('11. should cleanly parse bank reference eliminating trailing |Notes:', () => {
    // Legacy faulty composite "a|Notes:"
    expect(component.cleanBankRef('a|Notes:')).toBe('a');
    expect(component.cleanBankRef('FT240918239|Notes:ghi chu')).toBe('FT240918239');
    expect(component.cleanBankRef('BankRef:VCB-998877|Notes:')).toBe('VCB-998877');
    expect(component.cleanBankRef('')).toBeNull();
    expect(component.cleanBankRef(null)).toBeNull();
  });

  it('12. should automatically trigger debounced search on input without pressing enter', async () => {
    vi.useFakeTimers();

    component.onSearchChange('REF-BOOK-01');
    expect(component.searchTerm).toBe('REF-BOOK-01');

    // Before timer completes, shouldn't call with new term
    vi.advanceTimersByTime(200);

    // After 300ms completes, search is executed
    vi.advanceTimersByTime(150);
    expect(mockPaymentService.getRefundRequests).toHaveBeenCalledWith(
      expect.objectContaining({
        searchTerm: 'REF-BOOK-01',
        page: 1
      })
    );

    vi.useRealTimers();
  });

  it('13. should support Cash payout method and validate cash voucher reference requirement', () => {
    component.openDetail(mockRefundItems[1]); // Approved item
    component.promptConfirmPayout();

    // Select Cash method
    component.payoutMethod = PaymentMethod.Cash;
    component.bankTransactionRef = '';

    component.submitAction();
    expect(mockAlertService.toastWarning).toHaveBeenCalledWith('Vui lòng nhập số phiếu chi tiền mặt / chứng từ nội bộ.');
    expect(mockPaymentService.confirmRefundPayout).not.toHaveBeenCalled();

    // Fill valid cash receipt number
    component.bankTransactionRef = 'PC-2026-10-001';
    component.submitAction();

    expect(mockPaymentService.confirmRefundPayout).toHaveBeenCalledWith(
      'pay-002',
      'prop-1',
      expect.objectContaining({
        payoutMethod: PaymentMethod.Cash,
        bankTransactionRef: 'PC-2026-10-001'
      })
    );
  });

  it('14. should format policy description with bold tags on key thresholds', () => {
    const raw = 'Miễn phí hủy Ít nhất 24 giờ trước giờ nhận phòng. Trong vòng 24 giờ tính Phí phạt 30% tổng giá trị đơn đặt phòng.';
    const formatted = component.formatPolicyDescription(raw);

    expect(formatted).toContain('<strong class="text-emerald-700 font-bold">Miễn phí hủy</strong>');
    expect(formatted).toContain('<strong class="text-slate-900 font-bold">Ít nhất 24 giờ trước giờ nhận phòng</strong>');
    expect(formatted).toContain('<strong class="text-rose-700 font-bold">Trong vòng 24 giờ</strong>');
    expect(formatted).toContain('<strong class="text-rose-700 font-bold">Phí phạt 30% tổng giá trị đơn đặt phòng</strong>');
  });

  describe('Refund desk', () => {
    const root = (): HTMLElement => fixture.nativeElement;
    const dialog = () => root().querySelector<HTMLElement>('[role="dialog"]')!;
    function button(label: string, scope: HTMLElement = root()) {
      return Array.from(scope.querySelectorAll('button')).find(
        b => (b.getAttribute('aria-label') || b.textContent.trim()) === label
      );
    }

    function click(label: string) {
      const target = button(label);
      expect(target, label).toBeDefined();
      target!.click();
      fixture.detectChanges();
    }

    function enter(id: string, value: string) {
      const field = root().querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      return field;
    }

    it('refreshes the approval and permits payout only after the server confirms approval', () => {
      const response = new Subject<RefundRequestDto>();
      mockPaymentService.approveRefund.mockReturnValueOnce(response);
      fixture.detectChanges();
      click('Xét duyệt');
      expect(dialog().textContent).toContain('Áp dụng phí phạt');
      expect(button('Xác nhận chi trả')).toBeUndefined();
      click('Phê duyệt yêu cầu');
      enter('approveNotesInput', '   ');
      click('Xác nhận Duyệt');
      expect(mockPaymentService.approveRefund).toHaveBeenCalledWith('pay-001', 'prop-1', undefined);
      expect(button('Đang xử lý...')?.disabled).toBe(true);
      expect(button('Hủy bỏ')?.disabled).toBe(true);
      expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();

      const updated = { ...mockDetail, status: 'Approved', statusName: 'Đã duyệt' };
      mockPaymentService.getRefundRequestDetail.mockReturnValueOnce(of(updated));
      mockPaymentService.getRefundRequests.mockReturnValueOnce(of({ items: [updated], totalCount: 1 }));
      response.next(updated);
      response.complete();
      fixture.detectChanges();
      expect(component.totalPendingCount()).toBe(0);
      expect(dialog().textContent).toContain('Sẵn sàng chi trả');
      expect(button('Xác nhận chi trả')?.disabled).toBe(false);
      expect(button('Phê duyệt yêu cầu')).toBeUndefined();
    });

    it('requires a reason and makes the rejected request read-only after refresh', () => {
      const reason = 'Thiếu chứng từ gốc';
      fixture.detectChanges();
      click('Xét duyệt');
      click('Từ chối');
      click('Xác nhận Từ chối');
      expect(mockPaymentService.rejectRefund).not.toHaveBeenCalled();
      enter('rejectReasonInput', '  ' + reason + '  ');
      mockPaymentService.getRefundRequestDetail.mockReturnValueOnce(of({
        ...mockDetail, status: 'Rejected', statusName: 'Đã từ chối', rejectionReason: reason
      }));
      click('Xác nhận Từ chối');
      expect(mockPaymentService.rejectRefund).toHaveBeenCalledWith('pay-001', 'prop-1', reason);
      expect(dialog().textContent).toContain(reason);
      expect(button('Phê duyệt yêu cầu')).toBeUndefined();
      expect(button('Xác nhận chi trả')).toBeUndefined();
    });

    it('records a cash voucher against the approved booking and shows only its business reference', () => {
      fixture.detectChanges();
      click('Chi tiết');
      expect(dialog().textContent).toContain('REF-BOOK-02');
      expect(dialog().textContent).toContain('Đủ điều kiện miễn phí hủy');
      click('Xác nhận chi trả');
      click('Tiền mặt (Cash)');
      expect(root().textContent).toContain('Số phiếu chi tiền mặt');
      enter('payoutBankRefInput', ' PC-45 ');
      enter('payoutNotesInput', '  ');
      const completed = {
        ...approved, status: 'Completed', statusName: 'Đã hoàn tiền', method: 'Cash',
        bankTransactionRef: 'BankRef:PC-45|Notes:internal', paidAtUtc: '2026-11-09T14:00:00Z'
      };
      mockPaymentService.getRefundRequestDetail.mockReturnValueOnce(of(completed));
      mockPaymentService.getRefundRequests.mockReturnValueOnce(of({ items: [completed], totalCount: 1 }));
      const paid = vi.fn();
      component.payoutConfirmed.subscribe(paid);
      click('Xác nhận Đã Chi Trả');
      expect(paid).toHaveBeenCalledWith('prop-1');
      expect(mockPaymentService.confirmRefundPayout).toHaveBeenCalledWith('pay-002', 'prop-1', {
        payoutMethod: PaymentMethod.Cash, bankTransactionRef: 'PC-45', notes: undefined
      });
      expect(component.totalCompletedCount()).toBe(1);
      expect(dialog().textContent).toContain('Chứng từ: PC-45');
      expect(dialog().textContent).not.toContain('internal');
      expect(button('Xác nhận chi trả')).toBeUndefined();
    });

    it.each([
      ['approveRefund', 'Xét duyệt', 'Phê duyệt yêu cầu', 'approveNotesInput', 'Xác nhận Duyệt'],
      ['rejectRefund', 'Xét duyệt', 'Từ chối', 'rejectReasonInput', 'Xác nhận Từ chối'],
      ['confirmRefundPayout', 'Chi tiết', 'Xác nhận chi trả', 'payoutBankRefInput', 'Xác nhận Đã Chi Trả']
    ] as const)('retains the input on %s failure and unlocks the form', async (action, open, prompt, id, submit) => {
      const error = 'Không thể chuyển trạng thái';
      mockPaymentService[action].mockReturnValueOnce(throwError(() => ({ error: { detail: error } })));
      fixture.detectChanges();
      click(open);
      click(prompt);
      await fixture.whenStable();
      const field = enter(id, 'VCB-123');
      click(submit);
      expect(mockAlertService.toastError).toHaveBeenCalledWith(error);
      expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
      expect(field.value).toBe('VCB-123');
      expect(button(submit)?.disabled).toBe(false);
      expect(mockPaymentService.getRefundRequestDetail).toHaveBeenCalledTimes(1);
      click('Hủy bỏ');
      expect(root().querySelectorAll('[role="dialog"]')).toHaveLength(1);
    });

    it('hides approval and payout controls from a read-only receptionist', () => {
      hasPermissionMock.mockImplementation((_func: string, action: number) => action === 1);
      fixture.detectChanges();
      expect(button('Xét duyệt')).toBeUndefined();
      for (const detailButton of root().querySelectorAll<HTMLButtonElement>('tbody button')) {
        detailButton.click();
        fixture.detectChanges();
        expect(dialog().textContent).toContain('Cần quyền Quản lý chi nhánh');
        expect(button('Từ chối')).toBeUndefined();
        expect(button('Phê duyệt yêu cầu')).toBeUndefined();
        expect(button('Xác nhận chi trả')).toBeUndefined();
        click('Đóng');
      }
      expect(mockPaymentService.getRefundRequestDetail).toHaveBeenCalledTimes(2);
    });

    it('opens the notification target by reservation id and leaves ambiguous search results closed', () => {
      fixture.detectChanges();
      component.onFilterStatusChange('PendingApproval');
      component.onPageChange(3);
      fixture.componentRef.setInput('initialSearchCode', '  #res-002 ');
      fixture.detectChanges();
      expect(mockPaymentService.getRefundRequests).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, searchTerm: 'res-002', status: undefined })
      );
      expect(dialog().textContent).toContain('REF-BOOK-02');
      click('Đóng');
      fixture.componentRef.setInput('initialSearchCode', '#REF-BOOK');
      fixture.detectChanges();
      expect(dialog()).toBeNull();
      expect(mockPaymentService.getRefundRequestDetail).toHaveBeenCalledTimes(1);
    });

    it('displays payment history without exposing technical actor or purpose tags', () => {
      const payment = mockDetail.originalPayments[0];
      mockPaymentService.getRefundRequestDetail.mockReturnValueOnce(of({
        ...mockDetail, hoursUntilCheckIn: -2, originalPayments: [
          { ...payment, amount: 500000, transactionRef: '[PURPOSE:DEPOSIT][BY:actor-1] VCB-001' },
          { ...payment, id: 'cash', amount: 1500000, methodName: 'Cash', transactionRef: null }
        ]
      }));
      fixture.detectChanges();
      click('Xét duyệt');
      const details = dialog().textContent;
      expect(details).toContain('Sau thời điểm nhận phòng');
      expect(details).toContain('Đặt cọc');
      expect(details).toContain('VCB-001');
      expect(details).toContain('Thu tiền mặt tại quầy');
      expect(details).not.toMatch(/PURPOSE|actor-1/);
    });

    it('does not fetch or open a request without an active property', () => {
      activePropertyIdSignal.set(null);
      fixture.componentRef.setInput('initialSearchCode', '#REF-BOOK-01');
      fixture.detectChanges();
      component.loadRefundRequests();
      component.openDetail(mockRefundItems[0]);
      expect(mockPaymentService.getRefundRequests).not.toHaveBeenCalled();
      expect(mockPaymentService.getRefundRequestDetail).not.toHaveBeenCalled();
      expect(dialog()).toBeNull();
      expect(root().textContent).toContain('Không tìm thấy yêu cầu hoàn tiền nào');
    });

    it('recovers from a list error and keeps approval unavailable when detail fails', () => {
      mockPaymentService.getRefundRequests.mockReturnValueOnce(throwError(() => new Error('offline')));
      mockPaymentService.getRefundRequestDetail.mockReturnValueOnce(throwError(() => new Error('offline')));
      fixture.detectChanges();
      expect(root().textContent).toContain('Không thể tải danh sách yêu cầu hoàn tiền');
      click('Làm mới');
      expect(component.errorMessage()).toBeNull();
      click('Xét duyệt');
      expect(mockAlertService.toastError).toHaveBeenLastCalledWith('Không thể tải chi tiết yêu cầu hoàn tiền.');
      expect(component.isLoadingDetail()).toBe(false);
      expect(button('Phê duyệt yêu cầu')).toBeUndefined();
      click('Đóng chi tiết yêu cầu hoàn tiền');
      expect(dialog()).toBeNull();
    });

    it('uses calendar dates and clears all criteria when the filters are reset', () => {
      fixture.detectChanges();
      component.onPageSizeChange(20);
      component.onPageChange(2);
      component.dateFromObj = new Date(2026, 0, 2);
      component.dateToObj = new Date(2026, 10, 29);
      component.onDateFilterChange();
      expect(mockPaymentService.getRefundRequests).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, pageSize: 20, dateFrom: '2026-01-02', dateTo: '2026-11-29' })
      );
      click('Đã từ chối');
      enter('refundSearchInput', 'REF');
      click('Đặt lại bộ lọc hoàn tiền');
      expect(mockPaymentService.getRefundRequests).toHaveBeenLastCalledWith({
        propertyId: 'prop-1', page: 1, pageSize: 20, status: undefined,
        dateFrom: undefined, dateTo: undefined, searchTerm: undefined
      });
    });

    it('opens the matching notification and Escape cancels the action before closing its detail', () => {
      fixture.componentRef.setInput('initialSearchCode', '#ref-book-01');
      fixture.detectChanges();
      expect(dialog().textContent).toContain('REF-BOOK-01');
      click('Phê duyệt yêu cầu');
      const escape = () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        fixture.detectChanges();
      };
      escape();
      expect(root().querySelectorAll('[role="dialog"]')).toHaveLength(1);
      expect(button('Phê duyệt yêu cầu')).toBeDefined();
      escape();
      expect(dialog()).toBeNull();
      expect(mockPaymentService.approveRefund).not.toHaveBeenCalled();
    });

    it('sends only the final trimmed search on Enter and cancels pending refreshes on destroy', () => {
      fixture.detectChanges();
      vi.useFakeTimers();
      try {
        mockPaymentService.getRefundRequests.mockClear();
        enter('refundSearchInput', 'REF-');
        const search = enter('refundSearchInput', ' REF-BOOK-02 ');
        search.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
        fixture.detectChanges();
        expect(mockPaymentService.getRefundRequests).toHaveBeenCalledWith(
          expect.objectContaining({ page: 1, searchTerm: 'REF-BOOK-02' })
        );
        vi.advanceTimersByTime(350);
        expect(mockPaymentService.getRefundRequests).toHaveBeenCalledTimes(1);
        enter('refundSearchInput', 'new');
        fixture.destroy();
        vi.advanceTimersByTime(350);
        expect(mockPaymentService.getRefundRequests).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
