import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    HTMLElement: win.HTMLElement,
    Node: win.Node,
    MutationObserver: win.MutationObserver
  });
}

import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SubscriptionsPage } from './subscriptions.page';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ExperienceFlagsService } from '../../core/services/experience-flags.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import {
  SubscriptionPackageDto,
  SubscriptionVietQrDto,
  TenantSubscriptionDto
} from '../../core/models/subscription.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('SubscriptionsPage — SePay VietQR & VNPay Feature Flag', () => {
  const hasPermission = vi.fn();
  let fixture: ComponentFixture<SubscriptionsPage>;
  let component: SubscriptionsPage;
  let mockSubscriptionService: {
    getCurrentSubscription: ReturnType<typeof vi.fn>;
    getAvailablePlans: ReturnType<typeof vi.fn>;
    upgradeSubscription: ReturnType<typeof vi.fn>;
    confirmPayment: ReturnType<typeof vi.fn>;
    verifyVnpayReturn: ReturnType<typeof vi.fn>;
    getSubscriptionVietQr: ReturnType<typeof vi.fn>;
  };
  let mockAlertService: {
    error: ReturnType<typeof vi.fn>;
    toastSuccess: ReturnType<typeof vi.fn>;
    toastInfo: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
    toastWarning: ReturnType<typeof vi.fn>;
    confirmAction: ReturnType<typeof vi.fn>;
  };

  const samplePlans: SubscriptionPackageDto[] = [
    {
      tier: 1,
      name: 'Standard',
      description: 'Gói tiêu chuẩn',
      monthlyPrice: 990000,
      annualPrice: 9900000,
      maxRooms: 30,
      maxProperties: 1,
      maxStaff: 10,
      badge: '',
      isPopular: false,
      features: ['Quản lý đặt phòng']
    },
    {
      tier: 2,
      name: 'Pro',
      description: 'Gói chuyên nghiệp',
      monthlyPrice: 1990000,
      annualPrice: 19900000,
      maxRooms: 100,
      maxProperties: 5,
      maxStaff: 30,
      badge: 'Phổ biến nhất',
      isPopular: true,
      features: ['Đa chi nhánh', 'SePay VietQR']
    }
  ];

  const samplePendingSub: TenantSubscriptionDto = {
    subscriptionId: 'sub-1',
    tenantId: 'tenant-1',
    tier: 1,
    tierName: 'Standard',
    status: 'Active',
    billingCycle: 'Monthly',
    pricePerCycle: 990000,
    currency: 'VND',
    currentPeriodStartUtc: '2026-11-01T00:00:00Z',
    currentPeriodEndUtc: '2026-12-01T00:00:00Z',
    autoRenew: true,
    currentRoomCount: 10,
    maxRoomsAllowed: 30,
    currentPropertyCount: 1,
    maxPropertiesAllowed: 1,
    currentStaffCount: 4,
    maxStaffAllowed: 10,
    roomUsagePercentage: 33,
    features: [],
    isNearQuota: false,
    pendingPayment: {
      id: 'pay-sub-99',
      amount: 1990000,
      method: 'BankTransfer',
      status: 'Pending',
      transactionRef: 'SUB20261121ABC123',
      invoiceNumber: 'INV-SUB-001',
      createdAtUtc: '2026-11-21T08:00:00Z',
      targetTier: 2,
      billingCycle: 'Monthly'
    },
    recentPayments: []
  };

  const sampleVietQr: SubscriptionVietQrDto = {
    paymentId: 'pay-sub-99',
    transactionRef: 'SUB20261121ABC123',
    transferContent: 'NANGCAP SUB20261121ABC123',
    amount: 1990000,
    bankName: 'MBBank',
    bankBin: '970422',
    bankAccountNumber: '0999888777',
    bankAccountHolder: 'HOTEL SAAS PLATFORM',
    qrImageUrl: 'https://img.vietqr.io/image/970422-0999888777-compact2.png'
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    hasPermission.mockReset().mockImplementation((code: string, mask: number) => code === 'SUBSCRIPTIONS' && mask === 4);

    mockSubscriptionService = {
      getCurrentSubscription: vi.fn().mockReturnValue(of(samplePendingSub)),
      getAvailablePlans: vi.fn().mockReturnValue(of(samplePlans)),
      upgradeSubscription: vi.fn(),
      confirmPayment: vi.fn(),
      verifyVnpayReturn: vi.fn(),
      getSubscriptionVietQr: vi.fn().mockReturnValue(of(sampleVietQr))
    };

    mockAlertService = {
      error: vi.fn(),
      toastSuccess: vi.fn(),
      toastInfo: vi.fn(),
      toastError: vi.fn(),
      toastWarning: vi.fn(),
      confirmAction: vi.fn().mockResolvedValue(true)
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [SubscriptionsPage],
      providers: [
        provideRouter([]),
        { provide: ExperienceFlagsService, useValue: { support: vi.fn().mockReturnValue(false) } },
        { provide: AuthService, useValue: { hasPermission, activePropertyId: () => 'test-branch' } },
        { provide: SubscriptionService, useValue: mockSubscriptionService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SubscriptionsPage);
    component = fixture.componentInstance;
  });

  it('searches recent payments by invoice or reference and sorts amounts numerically', () => {
    const payment = samplePendingSub.pendingPayment!;
    component.currentSub.set({ ...samplePendingSub, recentPayments: [
      payment, { ...payment, id: 'second', amount: 90000, transactionRef: 'REF-2', invoiceNumber: 'INV-2' }
    ] });
    component.paymentList.sort('amount');
    expect(component.paymentList.results()[0].id).toBe('second');
    component.paymentList.search.set('ref-2');
    expect(component.paymentList.count()).toBe(1);
    component.paymentList.search.set('inv-sub');
    expect(component.paymentList.results()).toEqual([payment]);
  });

  it('offers a consultation without creating a payment or submitting a ticket', () => {
    vi.mocked(TestBed.inject(ExperienceFlagsService).support).mockReturnValue(true);
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('a[href*="support-inbox"]');
    expect(link?.getAttribute('href')).toContain('topic=custom-plan');
    expect(mockSubscriptionService.upgradeSubscription).not.toHaveBeenCalled();
  });

  it('provides a request template when the support inbox is disabled', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('textarea[readonly]')?.value).toContain('Số cơ sở');
    expect(fixture.nativeElement.querySelector('a[href*="support-inbox"]')).toBeNull();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('hides VNPay checkout button and loads SePay VietQR details for pending subscription upgrade', () => {
    component.lastInitiation.set({
      paymentId: 'pay-sub-99',
      subscriptionId: 'sub-1',
      tenantId: 'tenant-1',
      targetTier: 2,
      targetTierName: 'Pro',
      billingCycle: 'Monthly',
      amount: 1990000,
      currency: 'VND',
      paymentStatus: 'Pending',
      transactionRef: 'SUB20261121ABC123',
      invoiceNumber: 'INV-SUB-001',
      paymentUrl: 'https://sandbox.vnpayment.vn/pay',
      isImmediateActivation: false,
      message: 'Pending'
    });

    fixture.detectChanges();

    expect(component.showVnpay).toBe(false);
    expect(mockSubscriptionService.getSubscriptionVietQr).toHaveBeenCalledWith('pay-sub-99');

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Thanh toán qua VNPay');
    expect(text).toContain('VietQR (SePay)');
    expect(text).toContain('Bạn đang có hóa đơn');
    expect(text).toContain('MBBank');
    expect(text).toContain('0999888777');
    expect(text).toContain('HOTEL SAAS PLATFORM');
    expect(text).toContain('NANGCAP SUB20261121ABC123');
    expect(text).not.toContain('Bản demo chỉ yêu cầu chuyển');
  });

  it('distinguishes the plan price from the real transfer required by a demo QR', () => {
    mockSubscriptionService.getSubscriptionVietQr.mockReturnValue(of({ ...sampleVietQr, amount: 2000 }));
    fixture.detectChanges();
    const region = (fixture.nativeElement as HTMLElement).querySelector('[aria-label="Hóa đơn gói cước đang chờ thanh toán"]');
    const text = region?.textContent?.replace(/\s+/g, ' ');
    expect(text).toContain('Giá gói 1.990.000 ₫');
    expect(text).toContain('Số tiền cần chuyển 2.000 ₫');
    expect(text).toContain('Bản demo chỉ yêu cầu chuyển 2.000 ₫');
    expect(text).toContain('Giao dịch ngân hàng vẫn trừ tiền thật');
  });

  it('polls subscription status every 5 seconds and stops automatically when upgrade activates', () => {
    fixture.detectChanges();
    expect(mockSubscriptionService.getCurrentSubscription).toHaveBeenCalledTimes(1);

    const activatedSub: TenantSubscriptionDto = {
      ...samplePendingSub,
      tier: 2,
      tierName: 'Pro',
      pendingPayment: null
    };
    mockSubscriptionService.getCurrentSubscription.mockReturnValue(of(activatedSub));

    vi.advanceTimersByTime(5000);
    fixture.detectChanges();

    expect(mockSubscriptionService.getCurrentSubscription).toHaveBeenCalledTimes(2);
    expect(component.currentSub()?.tierName).toBe('Pro');
    expect(component.activePendingPayment()).toBeNull();
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Pro'),
      'Nâng cấp thành công'
    );

    // Further timer ticks must NOT keep polling after activation
    vi.advanceTimersByTime(15000);
    expect(mockSubscriptionService.getCurrentSubscription).toHaveBeenCalledTimes(2);
  });

  const active = { ...samplePendingSub, pendingPayment: null, currentPeriodEndUtc: '2099-01-01T00:00:00Z' };

  it('keeps billing read-only without requesting the QR or initiating a purchase', async () => {
    hasPermission.mockReturnValue(false);
    fixture.detectChanges();
    expect(mockSubscriptionService.getCurrentSubscription).toHaveBeenCalled();
    expect(mockSubscriptionService.getSubscriptionVietQr).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Bạn chỉ có quyền xem');
    expect(fixture.nativeElement.querySelector('img[alt*="VietQR"]')).toBeNull();
    component.currentSub.set(active);
    await component.upgradeTo(samplePlans[1]);
    expect(mockAlertService.confirmAction).not.toHaveBeenCalled();
    expect(mockSubscriptionService.upgradeSubscription).not.toHaveBeenCalled();
  });

  it('shows the actual usage above quota and preserves full and unlimited states', () => {
    fixture.detectChanges();
    component.currentSub.set({
      ...samplePendingSub, currentRoomCount: 30, maxRoomsAllowed: 15,
      currentPropertyCount: 8, maxPropertiesAllowed: 1, currentStaffCount: 3, maxStaffAllowed: 3
    });
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Đã dùng 200%');
    expect(text).toContain('Đã dùng 800%');
    expect(text).toContain('Đã dùng 100%');
    expect(text).toContain('Đã vượt hạn mức phòng (30/15)');
    expect(text).toContain('Đã vượt hạn mức cơ sở (8/1)');
    expect(component.computeQuotaUtilizationPercent(5, null)).toBeNull();
  });

  it('labels expiry, grace, disabled status and warnings for each finite quota', () => {
    vi.setSystemTime(new Date('2026-11-29T00:00:00Z'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Gói sắp hết hạn.');
    component.currentSub.set({ ...samplePendingSub, currentRoomCount: 24, currentStaffCount: 11 });
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Sắp hết hạn mức phòng (24/30)');
    expect(text).toContain('Đã dùng hết hạn mức cơ sở (1/1)');
    expect(text).toContain('Đã vượt hạn mức nhân viên (11/10)');
    vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));
    component.currentSub.set({ ...samplePendingSub });
    expect(component.subscriptionState().notice).toContain('Còn 7 ngày ân hạn');
    vi.setSystemTime(new Date('2026-12-08T00:00:00Z'));
    component.currentSub.set({ ...samplePendingSub });
    expect(component.subscriptionState().label).toBe('Hết hạn');
    component.currentSub.set({ ...active, isBlocked: true });
    expect(component.subscriptionState().label).toBe('Hết hạn');
    component.currentSub.set({ ...active, status: 'Suspended' });
    expect(component.subscriptionState().label).toBe('Tạm ngừng');
    expect(component.blockedReason(samplePlans[1])).toContain('Liên hệ hỗ trợ');
    component.currentSub.set({ ...active, status: 'Cancelled' });
    expect(component.subscriptionState().label).toBe('Đã hủy');
  });

  it('rejects plans below existing usage even after expiry and allows matching limits', async () => {
    vi.setSystemTime(new Date('2026-12-09T00:00:00Z'));
    fixture.detectChanges();
    const expired = { ...samplePendingSub, tier: 2, pendingPayment: null };
    for (const usage of [{ currentStaffCount: 11 }, { currentPropertyCount: 2 }, { currentRoomCount: 31 }]) {
      component.currentSub.set({ ...expired, ...usage });
      await component.upgradeTo(samplePlans[0]);
      expect(component.blockedReason(samplePlans[0])).toContain('vượt hạn mức');
      expect(component.blockedReason(samplePlans[1])).toBeNull();
    }
    expect(mockAlertService.confirmAction).not.toHaveBeenCalled();
    component.currentSub.set({ ...expired, currentStaffCount: 10, currentRoomCount: 30 });
    expect(component.blockedReason(samplePlans[0])).toBeNull();
  });

  it('quotes only legacy periods when prices are absent, including annual savings', () => {
    fixture.detectChanges();
    expect(component.availableTerms().map(t => t.months)).toEqual([1, 12]);
    expect(component.quote(samplePlans[0], 1)?.savings).toBe(1980000);
    expect(component.quote(samplePlans[0], 4)).toBeUndefined();
    expect(component.quote({ ...samplePlans[0], prices: [] }, 0)).toBeUndefined();
  });

  it('does not promise to extend an undated legacy entitlement', async () => {
    mockSubscriptionService.getCurrentSubscription.mockReturnValue(of({
      ...active, pricePerCycle: 0, currentPeriodEndUtc: '9999-12-31T23:59:59.9999999'
    }));
    mockAlertService.confirmAction.mockResolvedValue(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chưa có ngày hết hạn');
    await component.upgradeTo(samplePlans[0]);
    expect(mockAlertService.confirmAction.mock.calls[0][0].text).toContain('bắt đầu khi thanh toán thành công');
  });

  it('uses the server quote and plan code for a renewal', async () => {
    const plan: SubscriptionPackageDto = { ...samplePlans[0], planCode: 'STD', prices: [
      { billingCycle: 4, months: 24, amount: 18000000, originalAmount: 23760000,
        monthlyEquivalent: 750000, savings: 5760000, discountPercent: 24.24 }
    ] };
    mockSubscriptionService.getCurrentSubscription.mockReturnValue(of(active));
    mockSubscriptionService.getAvailablePlans.mockReturnValue(of([plan]));
    mockSubscriptionService.upgradeSubscription.mockReturnValue(of({ message: 'OK' }));
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('18.000.000 ₫');
    expect(text).toContain('750.000 ₫/tháng');
    expect(text).toContain('5.760.000 ₫');
    await component.upgradeTo(plan);
    expect(mockAlertService.confirmAction.mock.calls[0][0].text).toContain('cộng tiếp');
    expect(mockSubscriptionService.upgradeSubscription).toHaveBeenCalledWith(1, 4, expect.any(String), 18000000, 'STD');
  });

  it('blocks pending payments and active downgrades, and warns before replacing a paid term', async () => {
    fixture.detectChanges();
    await component.upgradeTo(samplePlans[1]);
    component.currentSub.set({ ...active, tier: 2 });
    await component.upgradeTo(samplePlans[0]);
    expect(mockAlertService.confirmAction).not.toHaveBeenCalled();
    mockAlertService.confirmAction.mockResolvedValue(false);
    component.currentSub.set(active);
    await component.upgradeTo(samplePlans[1]);
    expect(mockAlertService.confirmAction.mock.calls[0][0].text).toContain('mất toàn bộ thời gian còn lại');
    expect(mockSubscriptionService.upgradeSubscription).not.toHaveBeenCalled();
  });

  it('labels all cycle names and numeric values in Vietnamese', () => {
    const names = ['Monthly', 'Annual', 'Quarterly', 'SemiAnnual', 'Biennial', 'Triennial'];
    const months = [1, 12, 3, 6, 24, 36];
    names.forEach((name, id) => {
      expect(component.cycleLabel(name)).toBe(`${months[id]} tháng`);
      expect(component.cycleLabel(id)).toBe(component.cycleLabel(name));
    });
  });
});
