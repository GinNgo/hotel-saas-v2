import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/services/auth.service';
import { GuestAccountService } from '../../../core/services/guest-account.service';
import { InvoicePrintModalService } from '../../../core/services/invoice-print-modal.service';
import { PublicBookingService } from '../../../core/services/public-booking.service';
import { AlertService } from '../../../core/services/alert.service';
import { UserDto } from '../../../core/models/auth.model';
import {
  GuestInvoiceRecordDto,
  GuestPagedBookingsDto,
  GuestProfileResponseDto,
  LoyaltyPointLedgerItemDto
} from '../../../core/models/guest-account.model';
import { PublicPropertyDto } from '../../../core/models/public-booking.model';
import { GuestProfilePageComponent } from './guest-profile.page';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document, HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); } catch {}

describe('Real-session guest account', () => {
  const users = new BehaviorSubject<UserDto | null>(null);
  const logout = vi.fn(() => users.next(null));
  const mockGuestService = {
    getMe: vi.fn(() => of({ id: 'u1', fullName: 'Khách Test', email: 'test@example.com', emailVerified: true, capabilities: { canEditName: true, canViewBookings: true } })),
    updateMe: vi.fn((name: string) => of({ id: 'u1', fullName: name, email: 'test@example.com', emailVerified: true, capabilities: { canEditName: true, canViewBookings: true } })),
    getBookings: vi.fn(() => of<GuestPagedBookingsDto>({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 })),
    getLoyaltyProfile: vi.fn(() => of<GuestProfileResponseDto | null>(null)),
    getLoyaltyLedger: vi.fn(() => of<LoyaltyPointLedgerItemDto[]>([])),
    getInvoices: vi.fn(() => of<GuestInvoiceRecordDto[]>([])),
    updateVatProfile: vi.fn(() => of(true)),
  };
  const mockAlertService = {
    success: vi.fn(),
    error: vi.fn(),
  };
  const mockInvoicePrintModal = {
    open: vi.fn(),
  };
  const mockPublicBookingService = {
    getProperties: vi.fn(() => of<PublicPropertyDto[]>([])),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGuestService.getBookings.mockReturnValue(of({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 }));
    mockGuestService.getLoyaltyProfile.mockReturnValue(of(null));
    mockGuestService.getLoyaltyLedger.mockReturnValue(of([]));
    mockGuestService.getInvoices.mockReturnValue(of([]));
    mockPublicBookingService.getProperties.mockReturnValue(of([]));
    users.next(null); logout.mockClear();
    TestBed.configureTestingModule({
      imports: [GuestProfilePageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser$: users, currentUser: null, logout, updateCurrentUser: vi.fn() } },
        { provide: GuestAccountService, useValue: mockGuestService },
        { provide: InvoicePrintModalService, useValue: mockInvoicePrintModal },
        { provide: PublicBookingService, useValue: mockPublicBookingService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });
  });
  afterEach(() => TestBed.resetTestingModule());
  it('discards late bookings and drafts from a previous session', () => {
    const pending = new Subject<GuestPagedBookingsDto>();
    mockGuestService.getBookings.mockReturnValueOnce(pending);
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    comp.startEditing();
    comp.editFullName = 'Riêng tư';
    users.next({ id: 'u2', fullName: 'Khách B', email: 'b@example.com', globalRole: 'Customer', tenantId: null });
    pending.next({ items: [], page: 1, totalCount: 26, totalPages: 2, pageSize: 20, netPaidVnd: 9000000 });
    fixture.detectChanges();
    expect(comp.bookingPage()?.totalCount).toBe(0);
    expect(comp.isEditing()).toBe(false);
    expect(comp.editFullName).toBe('');
    expect(mockGuestService.getBookings).toHaveBeenCalledTimes(2);
  });

  it('preserves totals and the featured hourly stay across page loads, errors and retries', async () => {
    const stay = {
      id: 'r1', reference: 'LS1001', property: { id: 'p1', name: 'Hải Vân', slug: 'hai-van' },
      roomTypeName: 'Suite', rentalType: 'Hourly', status: 'PendingPayment', currency: 'VND',
      checkInDate: '2027-01-21', checkOutDate: '2027-01-21', totalAmount: 4760000,
      checkInTime: '2027-01-20T18:30:00Z', checkOutTime: '2027-01-20T21:00:00Z',
    };
    const page = { items: [stay], totalCount: 26, page: 1, pageSize: 20, totalPages: 2,
      netPaidVnd: 0, activeCount: 1, featuredBooking: stay };
    mockGuestService.getBookings.mockReturnValueOnce(of(page))
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValueOnce(of({ ...page, page: 2, items: [{ ...stay, id: 'r26', reference: 'LS1026' }] }));
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-testid="net-paid"]')?.textContent).toContain('0 ₫');
    expect(root.textContent).toContain('21/01/2027 01:30');
    expect(root.textContent).toContain('21/01/2027 04:00');
    const viewAll = Array.from(root.querySelectorAll('button')).find(btn => btn.textContent?.includes('Xem tất cả'));
    expect(viewAll?.textContent).toContain('(26)');
    viewAll!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement?.textContent).toContain('Đặt phòng và hóa đơn');
    comp.loadBookings(2);
    fixture.detectChanges();
    expect(root.textContent).toContain('Chưa tải được đặt phòng');
    expect(root.textContent).toContain('LS1001');
    comp.retryBookings();
    fixture.detectChanges();
    expect(mockGuestService.getBookings).toHaveBeenLastCalledWith(2, 20, {});
    expect(root.textContent).toContain('LS1026');
    expect(comp.overviewStay()?.reference).toBe('LS1001');
    expect(comp.totalSpentVnd()).toBe(0);
    expect(comp.activeBookingsCount()).toBe(1);
  });

  it('searches and sorts the entire booking history without changing the account overview', () => {
    const recent = {
      id: 'r1', reference: 'LS1001', property: { id: 'p1', name: 'Hải Vân', slug: 'hai-van' },
      roomTypeName: 'Suite', rentalType: 'Daily', status: 'CheckedOut', currency: 'VND',
      checkInDate: '2027-01-21', checkOutDate: '2027-01-22', totalAmount: 760000,
    };
    const page = { items: [recent], totalCount: 26, page: 1, pageSize: 10, totalPages: 3,
      netPaidVnd: 760000, activeCount: 0 };
    const pending = new Subject<GuestPagedBookingsDto>();
    mockGuestService.getBookings.mockReturnValueOnce(of(page)).mockReturnValueOnce(pending)
      .mockReturnValueOnce(of({ ...page, items: [], totalCount: 0, totalPages: 0 }))
      .mockReturnValueOnce(of(page));
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    comp.selectTab('bookings');
    comp.loadBookings(2);
    comp.bookingList.setSort('totalAmount', 'desc');
    comp.bookingList.setSearch('  LS9999  ');
    comp.loadBookings();
    pending.next({ ...page, page: 2 });
    fixture.detectChanges();
    expect(mockGuestService.getBookings).toHaveBeenLastCalledWith(1, 10,
      { search: 'LS9999', sortBy: 'totalAmount', sortDirection: 'desc' });
    expect(fixture.nativeElement.textContent).toContain('Không tìm thấy đặt phòng phù hợp.');
    expect(comp.bookingPage()?.totalCount).toBe(0);
    expect(comp.accountBookingCount()).toBe(26);
    expect(comp.overviewStay()?.reference).toBe('LS1001');
    expect(comp.totalSpentVnd()).toBe(760000);
    comp.selectTab('account');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Chưa có đơn liên kết');
    comp.viewAllBookings();
    expect(mockGuestService.getBookings).toHaveBeenLastCalledWith(1, 10, {});
    expect(comp.bookingPage()?.totalCount).toBe(26);
  });

  it('filters all invoices and point transactions before paging and clears filters when switching accounts', () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    comp.invoices.set(Array.from({ length: 12 }, (_, index) =>
      ({ invoiceNumber: 'INV-' + index, grandTotal: index, propertyName: 'Hải Vân' } as GuestInvoiceRecordDto)));
    comp.invoiceList.page.set(2);
    comp.invoiceList.setSearch('inv-11');
    expect(comp.invoiceList.current()).toBe(1);
    expect(comp.invoiceList.rows().map(i => i.invoiceNumber)).toEqual(['INV-11']);
    comp.invoiceList.setSearch('hai van');
    comp.invoiceList.setSort('grandTotal', 'desc');
    expect(comp.invoiceList.count()).toBe(12);
    expect(comp.invoiceList.rows()[0].grandTotal).toBe(11);
    comp.loyaltyLedger.set(Array.from({ length: 12 }, (_, index) =>
      ({ reservationCode: 'LS-' + index, pointsDelta: index } as LoyaltyPointLedgerItemDto)));
    comp.ledgerList.page.set(2);
    comp.ledgerList.setSearch('LS-11');
    expect(comp.ledgerList.rows().map(item => item.pointsDelta)).toEqual([11]);
    comp.ledgerList.setSearch('');
    comp.loyaltyLedger.set([
      { createdAt: '31/12/2026 13:05', description: 'A' } as LoyaltyPointLedgerItemDto,
      { createdAt: '01/01/2027 08:30', description: 'B' } as LoyaltyPointLedgerItemDto,
    ]);
    comp.ledgerList.setSort('createdAt', 'desc');
    expect(comp.ledgerList.rows().map(item => item.description)).toEqual(['B', 'A']);
    comp.ledgerList.setSearch('B');
    comp.bookingList.setSearch('LS-11');
    users.next({ id: 'u2', fullName: 'Khách B', email: 'b@example.com', globalRole: 'Customer', tenantId: null });
    expect(comp.invoiceList.search()).toBe('');
    expect(comp.ledgerList.search()).toBe('');
    expect(comp.bookingList.search()).toBe('');
  });

  it('shows independent errors instead of empty bookings, a zero balance or unverified contact details', () => {
    const offline = throwError(() => new Error('offline'));
    mockGuestService.getMe.mockReturnValueOnce(offline);
    mockGuestService.getBookings.mockReturnValueOnce(offline);
    mockGuestService.getLoyaltyProfile.mockReturnValueOnce(offline);
    mockGuestService.getLoyaltyLedger.mockReturnValueOnce(offline);
    mockGuestService.getInvoices.mockReturnValueOnce(offline);
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;
    expect(root.textContent).not.toMatch(/Đặt phòng mới|Tìm phòng ngay|Email chưa xác thực|Chưa liên kết|Gửi lại email/);
    expect(root.querySelector('[data-testid="available-points"]')?.textContent).not.toContain('0');
    expect(root.querySelector('[data-testid="net-paid"]')?.textContent).not.toContain('0 ₫');
    root.querySelector<HTMLButtonElement>('[data-testid="retry-profile"]')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Email đã xác thực');
    comp.selectTab('loyalty');
    fixture.detectChanges();
    expect(comp.ledgerError()).toBe(true);
    expect(root.textContent).not.toContain('Chưa có biến động điểm');
    comp.selectTab('bookings');
    fixture.detectChanges();
    expect(comp.invoicesError()).toBe(true);
    expect(root.textContent).not.toMatch(/Chưa có hóa đơn lưu trú|Chưa có đơn liên kết/);
    comp.retryBookings();
    fixture.detectChanges();
    expect(root.textContent).toContain('Tìm phòng ngay');
  });

  it('explains numeric names, rejects malformed URLs and preserves a failed save for retry', () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    comp.startEditing();
    comp.editFullName = '123456';
    expect(comp.nameError).toContain('chữ cái');
    comp.editFullName = 'Nguyễn Lan';
    comp.editAvatarUrl = 'khong-phai-url';
    comp.saveProfile();
    expect(mockGuestService.updateMe).not.toHaveBeenCalled();
    comp.editAvatarUrl = 'https://example.test/anh.jpg';
    comp.previewUnavailable.set(true);
    mockGuestService.updateMe.mockReturnValueOnce(throwError(() => new Error('offline')));
    comp.saveProfile();
    fixture.detectChanges();
    expect(comp.saveProfileError()).toBe(true);
    expect(comp.editFullName).toBe('Nguyễn Lan');
    expect(comp.editAvatarUrl).toBe('https://example.test/anh.jpg');
    expect(comp.isEditing()).toBe(true);
  });

  it('shows sign-in with returnUrl instead of a demo account', () => {
    const fixture = TestBed.createComponent(GuestProfilePageComponent); fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('a[href*="returnUrl"]')).not.toBeNull();
    expect(element.textContent).toContain('Không gian Hội viên');
    expect(element.textContent).not.toContain('Dashboard Khách hàng');
    expect(element.textContent).not.toContain('Nguyễn Minh Quân');
  });
  it('switches identity and clears private account content on logout', () => {
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    mockGuestService.getMe.mockReturnValueOnce(of({
      id: 'a', fullName: 'Khách A', email: 'a@example.com', emailVerified: true,
      capabilities: { canEditName: true, canViewBookings: true },
    }));
    users.next({ id: 'a', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null }); fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('a@example.com');
    fixture.componentInstance.logout(); fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('a@example.com');
    mockGuestService.getMe.mockReturnValueOnce(of({
      id: 'b', fullName: 'Khách B', email: 'b@example.com', emailVerified: true,
      capabilities: { canEditName: true, canViewBookings: true },
    }));
    users.next({ id: 'b', fullName: 'Khách B', email: 'b@example.com', globalRole: 'Customer', tenantId: null }); fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('#member-name')?.textContent?.trim()).toBe('Khách B');
    expect(root.textContent).not.toContain('Khách A');
    expect(root.textContent).toContain('b@example.com');
    expect(root.textContent).not.toContain('a@example.com');
    expect(logout).toHaveBeenCalledOnce();
  });

  it('opens the profile editor from security, keeps a draft across tabs and returns focus on cancel', async () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    const element: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    comp.selectTab('security');
    fixture.detectChanges();
    const edit = element.querySelector<HTMLButtonElement>('button[title]')!;
    edit.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(comp.activeTab()).toBe('account');
    expect(document.activeElement).toBe(element.querySelector('#profile-full-name'));
    comp.editFullName = 'Bản nháp';
    comp.selectTab('bookings');
    fixture.detectChanges();
    edit.click();
    fixture.detectChanges();
    expect(comp.editFullName).toBe('Bản nháp');
    comp.cancelEditing();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.querySelector('#profile-full-name')).toBeNull();
    expect(document.activeElement?.textContent).toContain('Sửa hồ sơ');
    expect(mockGuestService.updateMe).not.toHaveBeenCalled();
  });

  it('isolates failed previews, validates a trimmed name, and sends an explicit photo removal', () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    const element: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    comp.currentAvatarUrl.set('https://example.test/old.jpg');
    comp.startEditing();
    comp.editAvatarUrl = 'https://example.test/broken.jpg';
    fixture.detectChanges();
    element.querySelector('form img')!.dispatchEvent(new window.Event('error'));
    fixture.detectChanges();
    expect(element.querySelector('form img')).toBeNull();
    expect(comp.currentAvatarUrl()).toBe('https://example.test/old.jpg');
    comp.cancelEditing();
    comp.startEditing();
    expect(comp.editAvatarUrl).toBe('https://example.test/old.jpg');
    comp.clearAvatarUrl();
    comp.editFullName = ' A ';
    fixture.detectChanges();
    expect(element.querySelector<HTMLButtonElement>('form button[type="submit"]')!.disabled).toBe(true);
    comp.saveProfile();
    expect(mockGuestService.updateMe).not.toHaveBeenCalled();
    comp.editFullName = ' Khách B ';
    comp.saveProfile();
    expect(mockGuestService.updateMe).toHaveBeenCalledWith('Khách B', '');
    expect(comp.currentAvatarUrl()).toBe('');
    expect(comp.isEditing()).toBe(false);
  });

  it('preserves a photo returned while the guest was already editing their name', () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'phone_user@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    expect(comp.isSyntheticEmail()).toBe(false);
    comp.startEditing();
    comp.currentAvatarUrl.set('https://example.test/late.jpg');
    comp.editFullName = 'Khách B';
    comp.saveProfile();
    expect(mockGuestService.updateMe).toHaveBeenCalledWith('Khách B', null);
  });

  it('keeps four account destinations together and leaves partner registration in the shell', () => {
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    fixture.detectChanges();
    const nav = fixture.nativeElement.querySelector('nav[aria-label="Các mục tài khoản"]');
    expect(nav.querySelectorAll('button')).toHaveLength(4);
    expect(nav.querySelector('a[href="/auth/partner-register"]')).toBeNull();
    fixture.componentInstance.selectTab('bookings');
    fixture.detectChanges();
    expect(nav.querySelector('[aria-current="page"]').textContent).toContain('Đặt phòng');
  });

  it('links booking details using lookupToken or reference instead of reservation GUID id', () => {
    mockGuestService.getBookings.mockReturnValue(of({
      items: [
        {
          id: 'res-guid-9999',
          reference: 'RES-XYZ789',
          lookupToken: 'secure-lookup-tok-123',
          property: { id: 'p1', name: 'Hotel Đà Lạt', slug: 'hotel-da-lat' },
          roomTypeName: 'Deluxe',
          rentalType: 'Daily',
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-03',
          status: 'Confirmed',
          totalAmount: 1500000,
          currency: 'VND'
        }
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1
    }));

    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const detailLink = Array.from(element.querySelectorAll('a')).find(a => a.textContent?.includes('Chi tiết'));
    expect(detailLink?.getAttribute('href')).toBe('/booking/status/secure-lookup-tok-123');
    expect(detailLink?.getAttribute('href')).not.toContain('res-guid-9999');
    expect(element.textContent).toContain('1.500.000 ₫');
    const spentKpi = Array.from(element.querySelectorAll('div')).find(el => el.textContent?.trim() === '1.500.000 ₫');
    expect(spentKpi?.className).not.toContain('truncate');
    expect(spentKpi?.className).toContain('break-words');

    fixture.componentInstance.selectTab('bookings');
    fixture.detectChanges();
    const tabDetailLink = Array.from(element.querySelectorAll('a')).find(a => a.textContent?.includes('Xem chi tiết'));
    expect(tabDetailLink?.getAttribute('href')).toBe('/booking/status/secure-lookup-tok-123');
    expect(tabDetailLink?.getAttribute('href')).not.toContain('res-guid-9999');
  });

  it('loads and renders loyalty ledger, invoices, and updates VAT profile', () => {
    mockGuestService.getLoyaltyProfile.mockReturnValue(of({
      userId: 'u1',
      fullName: 'Khách Test',
      phone: '0901234567',
      email: 'test@example.com',
      companyName: 'ABC Corp',
      companyTaxCode: '0101234567',
      companyAddress: 'Hà Nội',
      totalPoints: 250,
      pointsValueVnd: 250000,
      totalPointsRefunded: 0,
      memberships: [
        {
          membershipId: 'm1',
          tenantId: 't1',
          tenantBrandName: 'LuxeStay',
          enrolledPropertyId: 'p1',
          enrolledPropertyName: 'LuxeStay Đà Lạt',
          memberCode: 'MEM-001',
          tier: 'Silver',
          pointsBalance: 250,
          pendingPoints: 0,
          totalStays: 2,
          discountPercent: 5,
          nextTierName: 'Gold',
          staysToNextTier: 3,
          joinedAt: '2026-01-01'
        }
      ]
    }));

    mockGuestService.getLoyaltyLedger.mockReturnValue(of([
      {
        id: 'led-1',
        createdAt: '2026-11-01',
        tenantBrandName: 'LuxeStay',
        propertyName: 'LuxeStay Đà Lạt',
        reservationCode: 'RES-XYZ789',
        type: 'Earned',
        pointsDelta: 100,
        balanceAfter: 250,
        description: 'Tích điểm sau trả phòng'
      }
    ]));

    mockGuestService.getInvoices.mockReturnValue(of([
      {
        invoiceId: 'inv-1',
        invoiceNumber: 'INV-2026-001',
        reservationId: 'res-guid-9999',
        reservationCode: 'RES-XYZ789',
        tenantBrandName: 'LuxeStay',
        propertyName: 'LuxeStay Đà Lạt',
        propertyType: 'Hotel',
        propertyAddress: 'Đà Lạt',
        propertyTaxCode: '0300000000',
        rentalType: 'Daily',
        checkInTime: '2026-11-01',
        checkOutTime: '2026-11-02',
        roomName: 'Deluxe',
        roomNumber: '101',
        status: 'Paid',
        subTotal: 1000000,
        surchargeTotal: 0,
        discountTotal: 0,
        pointsUsed: 0,
        pointsDiscountAmount: 0,
        pointsEarned: 100,
        pointsRefunded: 0,
        taxAmount: 80000,
        grandTotal: 1080000,
        paidAmount: 1080000,
        paymentMethod: 'VNPay',
        issuedAt: '2026-11-02',
        lineItems: []
      }
    ]));

    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    users.next({ id: 'u1', fullName: 'Khách Test', email: 'test@example.com', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    expect(mockGuestService.getLoyaltyLedger).toHaveBeenCalled();
    expect(mockGuestService.getInvoices).toHaveBeenCalled();

    fixture.componentInstance.selectTab('bookings');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('INV-2026-001');
    expect(element.textContent).toContain('1.080.000 ₫');

    fixture.componentInstance.vatCompanyName = 'New Co';
    fixture.componentInstance.saveVatProfile();
    expect(mockGuestService.updateVatProfile).toHaveBeenCalledWith({
      companyName: 'New Co',
      companyTaxCode: '0101234567',
      companyAddress: 'Hà Nội'
    });

    fixture.componentInstance.selectTab('loyalty');
    fixture.detectChanges();
    expect(element.textContent).toContain('Tích điểm sau trả phòng');
    expect(element.textContent).toContain('MEM-001');
    const preview = element.querySelector('[data-testid="vip-preview"]')!;
    expect(preview.getAttribute('data-tier')).toBe('Silver');
    expect(preview.querySelectorAll('.wing')).toHaveLength(2);
    element.querySelector<HTMLButtonElement>('[data-rank="Gold"]')!.click();
    fixture.detectChanges();
    expect(preview.getAttribute('data-tier')).toBe('Gold');
    expect(preview.querySelectorAll('.wing')).toHaveLength(4);
    expect(preview.querySelectorAll('.plumes')).toHaveLength(0);
    element.querySelector<HTMLButtonElement>('[data-rank="Diamond"]')!.click();
    fixture.detectChanges();
    expect(preview.getAttribute('data-tier')).toBe('Diamond');
    expect(preview.querySelectorAll('.wing')).toHaveLength(4);
    expect(preview.querySelectorAll('.plumes')).toHaveLength(2);
    expect(element.querySelector('[data-testid="guest-profile-avatar"]')?.getAttribute('data-tier')).toBe('Silver');
    expect(element.querySelector('[data-rank="Diamond"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(element.textContent).toContain('250.000 ₫');
  });

  it('localizes booking statuses, rental types, and invoice statuses to Vietnamese across tabs and modal', () => {
    mockGuestService.getBookings.mockReturnValue(of({
      items: [
        {
          id: 'res-loc-1',
          reference: 'RES-LOC-001',
          lookupToken: 'tok-loc-001',
          property: { id: 'p1', name: 'Hotel Đà Lạt', slug: 'hotel-da-lat' },
          roomTypeName: 'Deluxe',
          rentalType: 'Daily',
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-03',
          status: 'PendingPayment',
          totalAmount: 1500000,
          currency: 'VND'
        }
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1
    }));

    mockGuestService.getInvoices.mockReturnValue(of([
      {
        invoiceId: 'inv-loc-1',
        invoiceNumber: 'INV-LOC-001',
        reservationId: 'res-loc-1',
        reservationCode: 'RES-LOC-001',
        tenantBrandName: 'LuxeStay',
        propertyName: 'LuxeStay Đà Lạt',
        propertyType: 'Hotel',
        propertyAddress: 'Đà Lạt',
        propertyTaxCode: '0300000000',
        rentalType: 'Daily',
        checkInTime: '2026-12-01',
        checkOutTime: '2026-12-03',
        roomName: 'Deluxe',
        roomNumber: '101',
        status: 'Paid',
        subTotal: 1500000,
        surchargeTotal: 0,
        discountTotal: 0,
        pointsUsed: 0,
        pointsDiscountAmount: 0,
        pointsEarned: 0,
        pointsRefunded: 0,
        taxAmount: 120000,
        grandTotal: 1620000,
        paidAmount: 1620000,
        paymentMethod: 'VietQR',
        issuedAt: '2026-12-01',
        lineItems: []
      }
    ]));

    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    users.next({ id: 'u1', fullName: 'Khách Test', email: 'test@example.com', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    expect(comp.getBookingStatusLabel('PendingPayment')).toBe('Chờ thanh toán');
    expect(comp.getBookingStatusLabel('Confirmed')).toBe('Đã xác nhận');
    expect(comp.getBookingStatusLabel('CheckedIn')).toBe('Đang lưu trú');
    expect(comp.getBookingStatusLabel('CheckedOut')).toBe('Đã trả phòng');
    expect(comp.getBookingStatusLabel('Cancelled')).toBe('Đã hủy');
    expect(comp.getBookingStatusLabel('NoShow')).toBe('Không đến');
    expect(comp.getBookingStatusLabel('Expired')).toBe('Hết hạn');

    expect(comp.getRentalTypeLabel('Hourly')).toBe('Theo giờ');
    expect(comp.getRentalTypeLabel('Overnight')).toBe('Qua đêm');
    expect(comp.getRentalTypeLabel('Daily')).toBe('Theo ngày');

    expect(comp.getInvoiceStatusLabel('Issued')).toBe('Đã xuất');
    expect(comp.getInvoiceStatusLabel('Paid')).toBe('Đã thanh toán');
    expect(comp.getInvoiceStatusLabel('Draft')).toBe('Nháp');
    expect(comp.getInvoiceStatusLabel('Voided')).toBe('Đã hủy');
    expect(comp.getInvoiceStatusLabel('Cancelled')).toBe('Đã hủy');

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Chờ thanh toán');
    expect(element.textContent).not.toContain('PendingPayment');

    comp.selectTab('bookings');
    fixture.detectChanges();
    expect(element.textContent).toContain('Chờ thanh toán');
    expect(element.textContent).toContain('Theo ngày');
    expect(element.textContent).toContain('Đã thanh toán');
    expect(element.textContent).not.toContain('(Daily)');

    const invoiceBtn = Array.from(element.querySelectorAll('button')).find(btn => btn.textContent?.includes('Xem & In hóa đơn'));
    expect(invoiceBtn).toBeDefined();
    invoiceBtn!.click();
    fixture.detectChanges();
    expect(element.querySelector('#invoice-preview-title')).toBeNull();
    expect(mockInvoicePrintModal.open).toHaveBeenCalledWith('res-loc-1', {
      invoiceId: 'inv-loc-1',
      email: 'test@example.com'
    });
  });

  it('filters synthetic k6 load-test listings out of openEnrollModal()', () => {
    mockPublicBookingService.getProperties.mockReturnValue(of([
      {
        propertyId: 'prop-k6',
        tenantId: 'tenant-k6',
        tenantBrandName: 'k6-signalr-chain',
        tenantSlug: 'k6-signalr-tenant',
        name: 'K6 SignalR Hotel',
        slug: 'k6-signalr-hotel',
      } as PublicPropertyDto,
      {
        propertyId: 'prop-real',
        tenantId: 'tenant-real',
        tenantBrandName: 'LuxeStay',
        tenantSlug: 'luxestay',
        name: 'LuxeStay Hội An',
        slug: 'luxestay-hoi-an',
      } as PublicPropertyDto,
    ]));

    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    fixture.componentInstance.openEnrollModal();
    fixture.detectChanges();

    expect(fixture.componentInstance.enrollProperties().map(p => p.propertyId)).toEqual(['prop-real']);
    expect(fixture.componentInstance.selectedEnrollPropertyId()).toBe('prop-real');
  });

  it('uses dark-mode semantic tokens, Lora font-display headings, font-sans tabular-nums metrics, and omits English eyebrow (F1, F15)', () => {
    mockGuestService.getBookings.mockReturnValue(of({
      items: [
        {
          id: 'res-tok-1',
          reference: 'RES-TOK-001',
          lookupToken: 'tok-001',
          property: { id: 'p1', name: 'Hotel Đà Lạt', slug: 'hotel-da-lat' },
          roomTypeName: 'Deluxe',
          rentalType: 'Daily',
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-03',
          status: 'Confirmed',
          totalAmount: 2500000,
          currency: 'VND'
        }
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1
    }));

    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    users.next({ id: 'u1', fullName: 'Khách A', email: 'a@example.com', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).not.toContain('GUEST MEMBER DASHBOARD');

    const h1 = element.querySelector('h1');
    expect(h1?.className).toContain('font-display');
    const sectionH2 = Array.from(element.querySelectorAll('h2'));
    expect(sectionH2.length).toBeGreaterThan(0);
    for (const h2 of sectionH2) {
      expect(h2.className).toContain('font-display');
    }

    const spentKpi = Array.from(element.querySelectorAll('div')).find(el => el.textContent?.trim() === '2.500.000 ₫');
    expect(spentKpi?.className).toContain('font-sans');
    expect(spentKpi?.className).toContain('tabular-nums');
    expect(spentKpi?.className).not.toContain('font-mono');

    const codeSpan = Array.from(element.querySelectorAll('span')).find(el => el.textContent?.trim() === 'RES-TOK-001');
    expect(codeSpan?.className).toContain('font-mono');

    expect(element.querySelector('app-status-badge')).not.toBeNull();
  });

  it('binds explicit for/id pairs on profile inputs, omits border-dashed empty-state wrappers, updates copy, and restores focus on enroll modal backdrop close', async () => {
    const fixture = TestBed.createComponent(GuestProfilePageComponent);
    const comp = fixture.componentInstance;
    users.next({ id: 'u1', fullName: 'Khách A', email: 'phone_0901@phone.hotelsaas.local', globalRole: 'Customer', tenantId: null });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const breadcrumb = element.querySelector('[data-testid="app-breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-home')).not.toBeNull();
    expect(breadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).toBeNull();
    expect(breadcrumb?.textContent).toContain('Trang chủ');
    expect(breadcrumb?.textContent).toContain('Tài khoản & Chuyến lưu trú');
    expect(element.querySelector('h1')?.textContent).toContain('Tài khoản & Chuyến lưu trú');
    expect(element.textContent).not.toContain('Bảng điều khiển Khách hàng');
    expect(element.textContent).not.toContain('@phone.hotelsaas.local');
    expect(element.textContent).not.toContain('Cập nhật Email ngay');
    expect(element.textContent).toContain('Hóa đơn lưu trú PDF');
    expect(element.textContent).not.toContain('hóa đơn VAT điện tử');
    expect(element.innerHTML).not.toContain('border-dashed');

    comp.startEditing();
    fixture.detectChanges();
    expect(element.querySelector('label[for="profile-avatar-url"]')).not.toBeNull();
    expect(element.querySelector('input#profile-avatar-url')).not.toBeNull();
    expect(element.querySelector('label[for="profile-full-name"]')).not.toBeNull();
    expect(element.querySelector('input#profile-full-name')).not.toBeNull();

    comp.selectTab('bookings');
    fixture.detectChanges();
    expect(element.textContent).toContain('Hóa đơn lưu trú PDF');
    expect(element.innerHTML).not.toContain('border-dashed');

    comp.selectTab('security');
    fixture.detectChanges();
    expect(element.innerHTML).not.toContain('border-dashed');

    comp.selectTab('loyalty');
    fixture.detectChanges();
    expect(element.innerHTML).not.toContain('border-dashed');

    const enrollBtn = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(b =>
      b.textContent?.includes('Đăng ký thẻ hội viên')
    );
    expect(enrollBtn).toBeDefined();
    enrollBtn!.focus();
    enrollBtn!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const backdrop = element.querySelector<HTMLElement>('[data-testid="enroll-modal-backdrop"]');
    expect(backdrop).not.toBeNull();
    backdrop!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="enroll-modal-backdrop"]')).toBeNull();
    expect(document.activeElement).toBe(enrollBtn);
  });
});
