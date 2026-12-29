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
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingStatusPage } from './booking-status.page';
import { routes } from '../../app.routes';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { GuestBookingDetailDto } from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('BookingStatusPage (T02 — Theo dõi trạng thái đặt phòng không lẫn đơn)', () => {
  let fixture: ComponentFixture<BookingStatusPage>;
  let component: BookingStatusPage;
  let mockBookingService: any;
  let mockAlertService: any;

  const sampleBookingA: GuestBookingDetailDto = {
    reservationId: 'res-111-aaa',
    confirmationCode: 'RES-A111',
    lookupToken: 'tok-token-aaa',
    propertyId: 'prop-dalat-1',
    propertyName: 'Khách sạn LuxeStay Đà Lạt',
    propertyAddress: '12 Hoàng Hoa Thám, TP. Đà Lạt',
    roomTypeName: 'Phòng Deluxe Hướng Núi',
    rentalType: 'Daily',
    startAtUtc: '2099-10-20T07:00:00Z',
    endAtUtc: '2099-10-22T05:00:00Z',
    checkInDate: '2099-10-20',
    checkOutDate: '2099-10-22',
    numberOfGuests: 2,
    totalAmount: 1500000,
    depositRequired: 450000,
    paidAmount: 0,
    remainingBalance: 1500000,
    isFullyPaid: false,
    status: 'PendingPayment',
    maskedGuestName: 'Ng*** H***',
    maskedGuestEmail: 'h***@example.com',
    maskedGuestPhone: '090****567',
    holdExpiresAtUtc: '2099-10-20T07:15:00Z',
    secondsRemaining: 900,
    createdAtUtc: '2099-10-20T07:00:00Z',
    breakdown: []
  };

  const sampleBookingB: GuestBookingDetailDto = {
    reservationId: 'res-222-bbb',
    confirmationCode: 'RES-B222',
    lookupToken: 'tok-token-bbb',
    propertyId: 'prop-saigon-1',
    propertyName: 'LuxeStay Suites Sài Gòn',
    propertyAddress: '88 Nguyễn Huệ, Quận 1',
    roomTypeName: 'Phòng Suite Executive',
    rentalType: 'Hourly',
    startAtUtc: '2099-11-01T03:00:00Z',
    endAtUtc: '2099-11-01T07:00:00Z',
    numberOfGuests: 1,
    totalAmount: 600000,
    depositRequired: 0,
    paidAmount: 600000,
    remainingBalance: 0,
    isFullyPaid: true,
    status: 'Confirmed',
    maskedGuestName: 'Tr*** A***',
    maskedGuestEmail: 'a***@example.com',
    smartLockPin: '123456',
    smartLockStatus: 'Active',
    createdAtUtc: '2099-11-01T02:00:00Z',
    breakdown: []
  };

  beforeEach(async () => {
    mockBookingService = {
      getBookingByToken: vi.fn().mockReturnValue(of(sampleBookingA)),
      generateVietQr: vi.fn().mockReturnValue(of({
        qrImageUrl: 'https://example.test/vietqr.png',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 450000,
        description: 'DAT PHONG RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      })),
      verifyVnpayReturn: vi.fn().mockReturnValue(of({
        success: false,
        rspCode: '99',
        message: 'Chưa xác nhận'
      })),
      extendHold: vi.fn(),
      getCancellationPreview: vi.fn(),
      cancelBooking: vi.fn()
    };

    mockAlertService = {
      error: vi.fn(),
      success: vi.fn(),
      warning: vi.fn(),
      toastWarning: vi.fn(),
      toastSuccess: vi.fn(),
      info: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [BookingStatusPage],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of({ get: (key: string) => (key === 'token' ? 'tok-token-aaa' : null) })
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BookingStatusPage);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('refreshes the QR after a partial payment in another tab and clears it once settled', () => {
    fixture.detectChanges();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const refresh = () => document.dispatchEvent(new document.defaultView!.Event('visibilitychange'));
    const partial = { ...sampleBookingA, paidAmount: 100000, remainingBalance: 1400000 };
    mockBookingService.getBookingByToken.mockReturnValue(of(partial));
    refresh();
    expect(mockBookingService.generateVietQr).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 350000 })
    );
    mockBookingService.generateVietQr.mockClear();
    mockBookingService.getBookingByToken.mockReturnValue(of({ ...partial, isFullyPaid: true, remainingBalance: 0 }));
    refresh();
    expect(component.vietQr()).toBeNull();
    expect(mockBookingService.generateVietQr).not.toHaveBeenCalled();
    visibility.mockRestore();
  });

  it('omits payment requests on a free cancellation even with a stale stay balance', () => {
    mockBookingService.getBookingByToken.mockReturnValue(of({
      ...sampleBookingA,
      status: 'Cancelled',
      cancellationFee: 0,
      remainingBalance: sampleBookingA.totalAmount,
    }));
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const sheet = page.querySelector('.print-sheet');
    expect(sheet?.textContent).toContain('Phí hủy phòng');
    expect(sheet?.textContent).toContain('không có giá trị nhận phòng');
    expect(sheet?.textContent).not.toContain('xuất trình phiếu');
    expect(sheet?.textContent).not.toContain('LUXESTAY — XÁC NHẬN ĐẶT PHÒNG');
    expect(sheet?.textContent).toContain('0 ₫');
    expect(page.textContent).not.toContain('Tổng còn phải thanh toán');
    expect(page.textContent).not.toContain('Khoản đặt cọc yêu cầu');
    expect(page.textContent).not.toContain('Đã thanh toán đủ 100%');
    expect(mockBookingService.generateVietQr).not.toHaveBeenCalled();
  });

  it.each([
    ['PendingApproval', 'Chờ đối soát & duyệt hoàn tiền'],
    ['Approved', 'Đã duyệt, chờ chi trả'],
    ['Rejected', 'Đã từ chối hoàn tiền'],
    ['Refunded', 'Đã hoàn tiền (Đã chi trả)'],
  ])('shows the current refund stage for a cancelled booking (%s)', (refundStatus, label) => {
    mockBookingService.getBookingByToken.mockReturnValue(of({
      ...sampleBookingA,
      status: 'Cancelled',
      paidAmount: 450000,
      cancellationFee: 50000,
      refundableAmount: 400000,
      refundStatus,
    }));
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(label);
    const sheet = (fixture.nativeElement as HTMLElement).querySelector('.print-sheet');
    expect(sheet?.textContent).toMatch(/Phí hủy phòng\s*50[,.]000 ₫/);
    expect(sheet?.textContent).toMatch(/Số tiền yêu cầu hoàn\s*400[,.]000 ₫/);
    expect(sheet?.textContent).not.toContain('Tổng còn phải thanh toán');
    if (refundStatus !== 'PendingApproval') expect(text).not.toContain('Chờ đối soát & duyệt hoàn tiền');
  });

  // 1. Khởi tạo và tự động tải booking theo route param token
  it('1. should automatically fetch and load booking by route token param on init', () => {
    component.ngOnInit();

    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-token-aaa');
    expect(component.booking()).toEqual(sampleBookingA);
  });

  // 2. Mapping các trạng thái tiếng Việt chuẩn xác
  it('2. should map all backend statuses accurately to Vietnamese labels and badge classes', () => {
    expect(component.getStatusLabel('PendingPayment')).toBe('Chờ thanh toán');
    expect(component.getStatusLabel('Expired')).toBe('Đã hết hạn giữ phòng');
    expect(component.getStatusLabel('Confirmed')).toBe('Đã xác nhận');
    expect(component.getStatusLabel('CheckedIn')).toBe('Đã nhận phòng');
    expect(component.getStatusLabel('CheckedOut')).toBe('Đã trả phòng');
    expect(component.getStatusLabel('Cancelled')).toBe('Đã hủy');
    expect(component.getStatusLabel('OtherStatus')).toBe('Đang cập nhật trạng thái');
    expect(component.getStatusLabel(undefined)).toBe('Đang cập nhật trạng thái');

    expect(component.getStatusBadgeClass('PendingPayment')).toContain('var(--status-warning-bg)');
    expect(component.getStatusBadgeClass('Confirmed')).toContain('var(--status-success-bg)');
    expect(component.getStatusBadgeClass('CheckedIn')).toContain('var(--status-info-bg)');
    expect(component.getStatusBadgeClass('CheckedOut')).toContain('var(--surface-subtle)');
    expect(component.getStatusBadgeClass('Expired')).toContain('var(--status-danger-bg)');
    expect(component.getStatusBadgeClass('Cancelled')).toContain('var(--status-danger-bg)');
  });

  // 3. Fallback search box: Token rỗng hiển thị inline validation
  it('3. should validate empty token with inline error and not call API in search fallback', () => {
    component.searchToken = '';
    component.onSearch();

    expect(component.tokenError()).toBe('Vui lòng nhập mã tra cứu đặt phòng.');
    expect(mockBookingService.getBookingByToken).not.toHaveBeenCalled();
  });

  // 4. Fallback search box: Token lỗi hiển thị error panel, booking reset thành null
  it('4. should handle token not found gracefully with friendly error and clear booking', () => {
    mockBookingService.getBookingByToken.mockReturnValue(throwError(() => ({ status: 404 })));

    component.searchToken = 'tok-not-found';
    component.onSearch();

    expect(component.booking()).toBeNull();
    expect(component.searchError()?.title).toBe('Không tìm thấy thông tin đặt phòng');
    expect(mockAlertService.error).not.toHaveBeenCalled();
  });

  // 5. Ngăn lẫn dữ liệu: A thành công -> B lỗi KHÔNG giữ lại dữ liệu A
  it('5. should clear previous booking A when new fetch B fails (no data leakage)', () => {
    component.booking.set(sampleBookingA);

    mockBookingService.getBookingByToken.mockReturnValue(throwError(() => ({ status: 404 })));
    component.fetchBooking('tok-token-bbb-invalid');

    expect(component.booking()).toBeNull();
    expect(component.searchError()?.title).toBe('Không tìm thấy thông tin đặt phòng');
  });

  // 6. Race condition guard: A gửi trước, B gửi sau, A về muộn KHÔNG đè B
  it('6. should reject stale response from request A and never overwrite fresh request B', () => {
    const subjectA = new Subject<GuestBookingDetailDto>();
    const subjectB = new Subject<GuestBookingDetailDto>();

    mockBookingService.getBookingByToken.mockReturnValue(subjectA);
    component.fetchBooking('tok-token-aaa');

    mockBookingService.getBookingByToken.mockReturnValue(subjectB);
    component.fetchBooking('tok-token-bbb');

    // B về trước
    subjectB.next(sampleBookingB);
    expect(component.booking()?.lookupToken).toBe('tok-token-bbb');

    // A về trễ
    subjectA.next(sampleBookingA);
    expect(component.booking()?.lookupToken).toBe('tok-token-bbb');
  });

  // 7. Hiển thị đúng chi tiết thanh toán và nhãn "Tổng còn phải thanh toán"
  it('7. should accurately render financial summary and label "Tổng còn phải thanh toán"', () => {
    component.booking.set(sampleBookingA);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Tổng tiền lưu trú');
    expect(compiled.textContent).toMatch(/1[,.]500[,.]000 ₫/);
    expect(compiled.textContent).toContain('Khoản đặt cọc yêu cầu');
    expect(compiled.textContent).toMatch(/450[,.]000 ₫/);
    expect(compiled.textContent).toContain('Số tiền đã thanh toán');
    expect(compiled.textContent).toContain('0 ₫');
    expect(compiled.textContent).toContain('Tổng còn phải thanh toán');
    expect(compiled.textContent).not.toContain('Còn lại thu tại quầy');
  });

  // 8. Đếm ngược thời gian giữ phòng an toàn không bị âm/NaN
  it('8. should calculate hold countdown safely without negative or NaN values', () => {
    expect(component.formatCountdown(150)).toBe('02:30');
    expect(component.formatCountdown(0)).toBe('00:00');
    expect(component.formatCountdown(-5)).toBe('00:00');
    expect(component.formatCountdown(NaN)).toBe('00:00');

    const futureDate = new Date(Date.now() + 120000).toISOString();
    component.startHoldCountdown(futureDate, 'PendingPayment');
    expect(component.remainingSeconds()).toBeGreaterThan(100);
    expect(component.isHoldExpired()).toBe(false);

    component.startHoldCountdown(futureDate, 'Expired');
    expect(component.remainingSeconds()).toBe(0);
    expect(component.isHoldExpired()).toBe(true);
  });

  // 9. Nút in thay đổi nhãn theo trạng thái đơn
  it('9. should adjust print button label according to booking confirmation status', () => {
    expect(component.getPrintButtonLabel('PendingPayment')).toBe('In thông tin đặt phòng');
    expect(component.getPrintButtonLabel('Expired')).toBe('In thông tin đặt phòng');
    expect(component.getPrintButtonLabel('Cancelled')).toBe('In thông tin đặt phòng');

    expect(component.getPrintButtonLabel('Confirmed')).toBe('In phiếu xác nhận');
    expect(component.getPrintButtonLabel('CheckedIn')).toBe('In phiếu xác nhận');
    expect(component.getPrintButtonLabel('CheckedOut')).toBe('In phiếu xác nhận');
  });

  // 10. B2C Bảo mật tuyệt đối: KHÔNG BAO GIỜ hiển thị Smart Lock PIN trên web công khai ở bất kỳ trạng thái nào
  it('10. should NEVER render smart-lock-pin-card or raw smartLockPin digits across PendingPayment, Confirmed, CheckedIn, and CheckedOut', () => {
    fixture.detectChanges();
    for (const status of ['PendingPayment', 'Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled'] as const) {
      component.booking.set({
        ...sampleBookingB,
        status,
        smartLockPin: '849271',
        smartLockStatus: 'Active'
      });
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('849271');
      expect(compiled.textContent).not.toContain('886912');
      expect(compiled.textContent).not.toContain('Sao chép PIN');
      expect(compiled.textContent).not.toContain('Mã Mở Khóa Cửa Điện Tử');
      expect(compiled.textContent).not.toContain('Mã PIN Mở Cửa');
      expect(compiled.textContent).not.toContain('Chạm NFC');
    }
  });

  // 11. Hướng dẫn bước tiếp theo phù hợp từng trạng thái (không trùng lặp với card tài chính)
  it('11. should provide informative Next Steps guidelines matching status', () => {
    expect(component.getNextStepMessage('PendingPayment')).toContain('Đơn đang được giữ tạm thời');
    expect(component.getNextStepMessage('Confirmed')).toContain('Đặt phòng đã được xác nhận');
    expect(component.getNextStepMessage('CheckedIn')).toContain('Bạn đã nhận phòng thành công');
    expect(component.getNextStepMessage('CheckedOut')).toContain('Bạn đã hoàn tất trả phòng');
    expect(component.getNextStepMessage('Expired')).toContain('Thời gian giữ phòng đã kết thúc');
    expect(component.getNextStepMessage('Cancelled')).toContain('Đơn đặt phòng đã được hủy');
  });

  // 12. Dọn dẹp timer và subscriptions khi component bị Destroy
  it('12. should cleanup timers and event listeners on destroy', () => {
    const removeListenerSpy = vi.spyOn(document, 'removeEventListener');
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');

    component.ngOnInit();
    component.startHoldCountdown(new Date(Date.now() + 60000).toISOString(), 'PendingPayment');
    component.ngOnDestroy();

    expect(removeListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  // 13. FIX 01: Khi PendingPayment, KHÔNG hiển thị Fast Check-in hay QR nhận phòng giả
  it('13. should NOT display Fast Check-in banner or QR code box when status is PendingPayment', () => {
    component.booking.set(sampleBookingA); // PendingPayment
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Thủ tục nhận phòng nhanh (Fast Check-in)');
    expect(compiled.textContent).not.toContain('Mã xác nhận phòng');
    expect(compiled.querySelector('.pi-qrcode')).toBeNull(); // Không có QR code giả

    // Phải hiển thị banner giữ phòng tạm thời
    expect(compiled.textContent).toContain('Phòng của bạn đang được giữ tạm thời');
    expect(compiled.textContent).toContain('Vui lòng hoàn tất đặt cọc trước khi thời hạn giữ phòng kết thúc để xác nhận đặt phòng ngay.');
  });

  // 14. FIX 01 / V3: Khi Confirmed, hiển thị Confirmation Hero với Mã đặt phòng nổi bật, KHÔNG tự bịa mã QR Fast Check-in
  it('14. should display confirmation code prominently in Confirmation Hero on Confirmed status without fake QR Fast Check-in box', () => {
    mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
    component.fetchBooking('tok-token-bbb');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Đặt phòng đã được xác nhận');
    expect(compiled.textContent).toContain('MÃ ĐẶT PHÒNG');
    expect(compiled.textContent).toContain('Vui lòng cung cấp mã này tại quầy lễ tân');
    expect(compiled.textContent).toContain('RES-B222');

    // Không có hộp Fast Check-in QR
    expect(compiled.textContent).not.toContain('Thủ tục nhận phòng nhanh (Fast Check-in)');
    expect(compiled.querySelector('.pi-qrcode')).toBeNull();
  });

  // 15. FIX 01: Khi Expired hoặc Cancelled, ẩn hoàn toàn chức năng nhận phòng
  it('15. should hide check-in actions and display invalidity notices when Expired or Cancelled', () => {
    // Expired
    mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'Expired' }));
    component.fetchBooking('tok-token-expired');
    fixture.detectChanges();
    let compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('article')?.textContent).toContain('Đã hết hạn giữ phòng');
    expect(compiled.querySelector('[data-testid="expired-hold-notice"] [role="status"]')?.textContent).toContain('Mã này không còn dùng để nhận phòng');
    expect(compiled.textContent).not.toContain('Xuất trình Mã đặt phòng tại quầy Lễ tân');
    expect(compiled.querySelector('.pi-qrcode')).toBeNull();

    // Cancelled
    mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'Cancelled' }));
    component.fetchBooking('tok-token-cancelled');
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Đơn đặt phòng đã bị hủy');
    expect(compiled.textContent).not.toContain('Xuất trình Mã đặt phòng tại quầy Lễ tân');
    expect(compiled.querySelector('.pi-qrcode')).toBeNull();
  });

  // 16. FIX 02: Không hiển thị trùng lặp thông báo thanh toán trong card tài chính
  it('16. should not render duplicate PendingPayment instructions inside financial card', () => {
    component.booking.set(sampleBookingA);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const financialCard = compiled.querySelector('[data-testid="financial-summary-card"]');
    expect(financialCard).not.toBeNull();
    expect(financialCard?.textContent).not.toContain('Đơn đang chờ thanh toán. Vui lòng thực hiện bước tiếp theo');
    expect(financialCard?.textContent).not.toContain('Chưa tất toán (Thanh toán số tiền còn lại khi làm thủ tục nhận phòng)');
  });

  // 17. FIX 05: Kiểm tra chức năng Chỉ đường an toàn và không rò rỉ thông tin riêng tư
  it('17. should build safe Google Maps search URL from property info and not leak tokens or PINs', () => {
    fixture.detectChanges();
    expect(component.hasValidDirections(component.booking())).toBe(true);

    const url = component.getDirectionsUrl();
    expect(url).toContain('https://www.google.com/maps/search');
    expect(url).toContain(encodeURIComponent('Khách sạn LuxeStay Đà Lạt, 12 Hoàng Hoa Thám, TP. Đà Lạt'));
    expect(url).not.toContain('tok-token-aaa');
    expect(url).not.toContain('res-111-aaa');

    // Thiếu địa chỉ an toàn
    component.booking.set({ ...sampleBookingA, propertyAddress: '', propertyName: '' });
    expect(component.hasValidDirections(component.booking())).toBe(false);
    expect(component.getDirectionsUrl()).toBe('#');
  });

  // 18. FIX 04 + Cognitive Load: "Tra cứu / Đặt khác" không phải là nút nổi bật nhất và footer PendingPayment <= 4 nút
  it('18. should keep PendingPayment footer actions <= 4 and style "Tra cứu / Đặt khác" as non-competing secondary link', () => {
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('phút : giây');
    expect(compiled.textContent).not.toContain('MM:SS');
    const footer = compiled.querySelector('[data-testid="booking-status-footer"]');
    const pendingFooterControls = Array.from(footer?.querySelectorAll('button, a') ?? []);
    expect(pendingFooterControls.length).toBeLessThanOrEqual(4);

    const allLinks = Array.from(compiled.querySelectorAll('a'));
    const rebookBtn = allLinks.find(el => el.textContent?.includes('Tra cứu / Đặt khác'));
    expect(rebookBtn).toBeTruthy();
    // Khi PendingPayment: nút có styling liên kết phụ gọn gàng, không phải bg-[var(--brand-primary)] hay button viền cạnh tranh VietQR
    expect(rebookBtn?.className).not.toContain('bg-[var(--brand-primary)]');
    expect(rebookBtn?.className).not.toContain('bg-[var(--surface-card)]');
    expect(rebookBtn?.className).toContain('text-[var(--text-secondary)]');

    // Khi Expired: nút Đặt phòng khác trở thành nút nổi bật theo thương hiệu
    mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'Expired' }));
    component.fetchBooking('tok-token-expired');
    fixture.detectChanges();
    const expiredLinks = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a'));
    const expiredRebookBtn = expiredLinks.find(el => el.textContent?.includes('Đặt phòng khác'));
    expect(expiredRebookBtn?.className).toContain('bg-[var(--brand-primary)]');
    expect(expiredRebookBtn?.closest('[data-testid="expired-hold-notice"]')).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="booking-status-footer"] a')).toBeNull();
  });

  it('shows a single rebooking action while local expiry awaits the updated booking status', () => {
    fixture.detectChanges();
    component.isHoldExpired.set(true);
    fixture.detectChanges();
    const article = (fixture.nativeElement as HTMLElement).querySelector('article')!;
    expect(article.textContent).toContain('Đã hết hạn giữ phòng');
    expect(article.textContent).not.toContain('Chờ thanh toán');
    expect(article.querySelector('[data-testid="pending-payment-hub"]')).toBeNull();
    expect(article.querySelector('[data-testid="expired-hold-notice"] a')?.textContent).toContain('Đặt phòng khác');
    expect(article.querySelector('[data-testid="booking-status-footer"] a')).toBeNull();
    const sheet = (fixture.nativeElement as HTMLElement).querySelector('.print-sheet');
    expect(sheet?.textContent).toContain('THÔNG TIN ĐẶT PHÒNG — ĐÃ HẾT HẠN');
    expect(sheet?.textContent).not.toContain('Hạn thanh toán giữ phòng:');
  });

  // 19. FIX 07: In ấn an toàn, tiêu đề đúng và không bao giờ hiển thị Smart Lock PIN trên màn hình hoặc bản in
  it('19. should distinguish print header title and never render smart lock PIN on screen or print sheet', () => {
    expect(component.isConfirmedStatus('Confirmed')).toBe(true);
    expect(component.isConfirmedStatus('CheckedIn')).toBe(true);
    expect(component.isConfirmedStatus('PendingPayment')).toBe(false);

    mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedIn', smartLockPin: '123456', smartLockStatus: 'Active' }));
    component.fetchBooking('tok-token-bbb');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
    expect(compiled.textContent).not.toContain('123456');
  });

  // 20. Đổi route param token A -> B trong cùng component: dọn dữ liệu A, tải B, bỏ qua phản hồi A về muộn
  it('20. should handle route param token transition A -> B: clear A data immediately, load B, and ignore late response from A', () => {
    const paramMap$ = new Subject<any>();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingStatusPage],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$,
            snapshot: { paramMap: { get: () => null } }
          }
        }
      ]
    });

    const dynamicFixture = TestBed.createComponent(BookingStatusPage);
    const dynamicComp = dynamicFixture.componentInstance;
    dynamicComp.ngOnInit();

    const subjectA = new Subject<GuestBookingDetailDto>();
    const subjectB = new Subject<GuestBookingDetailDto>();

    mockBookingService.getBookingByToken.mockImplementation((tok: string) => {
      if (tok === 'tok-token-aaa') return subjectA;
      if (tok === 'tok-token-bbb') return subjectB;
      return of(sampleBookingA);
    });

    // 1. Chuyển sang token A
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-token-aaa' : null) });
    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-token-aaa');
    expect(dynamicComp.isSearching()).toBe(true);
    expect(dynamicComp.booking()).toBeNull();

    // 2. Chuyển tiếp sang token B khi A chưa phản hồi
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-token-bbb' : null) });
    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-token-bbb');
    expect(dynamicComp.booking()).toBeNull();

    // 3. Phản hồi A về muộn
    subjectA.next(sampleBookingA);
    // Bỏ qua A, booking vẫn null chờ B
    expect(dynamicComp.booking()).toBeNull();

    // 4. Phản hồi B về
    subjectB.next(sampleBookingB);
    expect(dynamicComp.booking()).toEqual(sampleBookingB);
    expect(dynamicComp.booking()?.lookupToken).toBe('tok-token-bbb');
  });

  // 21. Xóa token khỏi URL khi request A đang chờ: vô hiệu hóa request, xóa dữ liệu và timer, dừng loading
  it('21. should handle token removal from URL: invalidate pending request, clear data, timers, and stop loading', () => {
    const paramMap$ = new Subject<any>();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingStatusPage],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$,
            snapshot: { paramMap: { get: () => null } }
          }
        }
      ]
    });

    const dynamicFixture = TestBed.createComponent(BookingStatusPage);
    const dynamicComp = dynamicFixture.componentInstance;
    dynamicComp.ngOnInit();

    const subjectA = new Subject<GuestBookingDetailDto>();
    mockBookingService.getBookingByToken.mockReturnValue(subjectA);

    // Bắt đầu với token A
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-token-aaa' : null) });
    expect(dynamicComp.isSearching()).toBe(true);

    // Xóa token khỏi URL
    paramMap$.next({ get: () => null });
    expect(dynamicComp.searchToken).toBe('');
    expect(dynamicComp.isSearching()).toBe(false);
    expect(dynamicComp.booking()).toBeNull();

    // Phản hồi A về trễ sau khi đã xóa token
    subjectA.next(sampleBookingA);
    expect(dynamicComp.booking()).toBeNull();
    expect(dynamicComp.isSearching()).toBe(false);
  });

  // 22. Reset trạng thái khi người dùng gọi resetToSearch và bỏ qua phản hồi cũ đang chờ
  it('22. should reset status view when user calls resetToSearch and ignore late in-flight response', () => {
    const subjectA = new Subject<GuestBookingDetailDto>();
    mockBookingService.getBookingByToken.mockReturnValue(subjectA);

    component.fetchBooking('tok-token-aaa');
    expect(component.isSearching()).toBe(true);

    // Gọi resetToSearch (khi bấm "Tra cứu mã khác")
    component.resetToSearch();
    expect(component.isSearching()).toBe(false);
    expect(component.booking()).toBeNull();
    expect(component.searchToken).toBe('');

    // Request cũ trả về muộn
    subjectA.next(sampleBookingA);
    expect(component.booking()).toBeNull();
    expect(component.isSearching()).toBe(false);
  });

  // 23. Lỗi trễ từ fetch A không làm hỏng fetch B đang chờ
  it('23. should discard late error from fetch A when fetch B is in progress', () => {
    const subjectA = new Subject<GuestBookingDetailDto>();
    const subjectB = new Subject<GuestBookingDetailDto>();

    mockBookingService.getBookingByToken.mockImplementation((tok: string) => {
      if (tok === 'tok-token-aaa') return subjectA;
      if (tok === 'tok-token-bbb') return subjectB;
      return of(sampleBookingA);
    });

    component.fetchBooking('tok-token-aaa');
    component.fetchBooking('tok-token-bbb');

    // Request A báo lỗi 500 trễ
    subjectA.error({ status: 500 });

    // Không hiển thị lỗi của A
    expect(component.searchError()).toBeNull();
    expect(component.isSearching()).toBe(true);

    // Request B thành công
    subjectB.next(sampleBookingB);
    expect(component.isSearching()).toBe(false);
    expect(component.booking()?.lookupToken).toBe('tok-token-bbb');
  });

  // --- T03 REGRESSION TESTS: CLIPBOARD, NFC/PIN SAFETY, VNPAY GUARD & PRINT SAFETY ---
  describe('T03 — Safety & Non-Fake-Success Verification in Status Page', () => {
    let originalClipboard: any;

    beforeEach(() => {
      originalClipboard = (navigator as any).clipboard;
    });

    afterEach(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        configurable: true,
        writable: true
      });
    });

    // 24. B2C Zero-PIN Invariant: Không tồn tại nút Sao chép PIN hay hàm copyPin trên trang B2C công khai
    it('24. should expose zero door PIN copy buttons or PIN disclosure on public B2C page even when DTO carries smartLockPin', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedIn', smartLockPin: '849271', smartLockStatus: 'Active' }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect('copyPin' in component).toBe(false);
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('849271');
      const pinCopyBtn = Array.from(compiled.querySelectorAll('button')).find(b => b.textContent?.includes('Sao chép PIN'));
      expect(pinCopyBtn).toBeUndefined();
      const lookupCopyBtn = Array.from(compiled.querySelectorAll('button')).find(b => b.textContent?.includes('Sao chép mã tra cứu'));
      expect(lookupCopyBtn).toBeDefined();
    });

    // 25. B2C Confirmed Hero: Chỉ hiển thị Mã đặt phòng RES-XXXXXX và hướng dẫn xuất trình CCCD/Hộ chiếu nhận chìa khóa / thẻ phòng tại lễ tân
    it('25. should render only Confirmation Code and front-desk CCCD/Passport keycard instructions on Confirmed status', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'Confirmed', smartLockPin: '849271', smartLockStatus: 'Active' }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('RES-B222');
      expect(compiled.textContent).toContain(
        'Vui lòng xuất trình mã đặt phòng và giấy tờ tùy thân (CCCD/Hộ chiếu) tại quầy lễ tân để làm thủ tục nhận phòng và nhận chìa khóa / thẻ phòng.'
      );
      expect(compiled.textContent).not.toContain('849271');
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
    });

    // 26. B2C CheckedIn & CheckedOut: Không bao giờ hiển thị chữ số PIN hoặc trạng thái SmartLock
    it('26. should never render smartLockPin digits or SmartLock status badges on CheckedIn or CheckedOut', () => {
      fixture.detectChanges();
      for (const status of ['CheckedIn', 'CheckedOut'] as const) {
        component.booking.set({ ...sampleBookingB, status, smartLockPin: '654321', smartLockStatus: 'Active' });
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        expect(compiled.textContent).not.toContain('654321');
        expect(compiled.textContent).not.toContain('Mã Mở Khóa Cửa Điện Tử');
        expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      }
    });

    // 27. Copy Token: resolve -> isCopied true
    it('27. should set isCopied to true when copyToken resolves', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingB);
      component.copyToken('tok-token-bbb');

      expect(writeTextMock).toHaveBeenCalledWith('tok-token-bbb');
      await Promise.resolve();

      expect(component.isCopied()).toBe(true);
    });

    // 28. Copy Token: reject -> isCopied false, không báo thành công giả
    it('28. should not report fake success when copyToken rejects', async () => {
      const writeTextMock = vi.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingB);
      component.copyToken('tok-token-bbb');

      await Promise.resolve();
      await Promise.resolve();

      expect(component.isCopied()).toBe(false);
      expect(mockAlertService.toastWarning).toHaveBeenCalledWith('Không thể tự động sao chép mã tra cứu. Vui lòng chọn và sao chép thủ công.');
      expect(mockAlertService.toastWarning).not.toHaveBeenCalledWith(expect.stringContaining('tok-token-bbb'));
    });

    // 29a. Copy ConfirmationCode: hai đơn khác nhau không nhận callback sao chép trễ của nhau
    it('29a. should isolate copyConfirmationCode callbacks when switching between two bookings', async () => {
      let resolveA!: () => void;
      const deferredA = new Promise<void>((resolve) => {
        resolveA = resolve;
      });
      const writeTextMock = vi.fn().mockImplementation(() => deferredA);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      const bookingA = { ...sampleBookingB, lookupToken: 'tok-token-aaa', confirmationCode: 'RES-A111' };
      const bookingB = { ...sampleBookingB, lookupToken: 'tok-token-bbb', confirmationCode: 'RES-B222' };

      component.booking.set(bookingA);
      component.copyConfirmationCode('RES-A111');

      component.fetchBooking('tok-token-bbb');
      component.booking.set(bookingB);

      resolveA();
      await deferredA;

      expect(component.isCodeCopied()).toBe(false);
      expect(mockAlertService.success).not.toHaveBeenCalled();
    });

    // 29b. Copy ConfirmationCode: resetToSearch vô hiệu hóa callback đang chờ
    it('29b. should discard in-flight copyConfirmationCode callback when resetToSearch is called', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingB);
      component.copyConfirmationCode('RES-B222');

      component.resetToSearch();
      expect(component.booking()).toBeNull();

      resolvePromise();
      await deferred;

      expect(component.isCodeCopied()).toBe(false);
      expect(mockAlertService.success).not.toHaveBeenCalled();
    });

    // 29c. Copy ConfirmationCode: hủy component trước khi Promise hoàn tất
    it('29c. should not show toast or update state if destroyed before copyConfirmationCode finishes', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingB);
      component.copyConfirmationCode('RES-B222');

      component.ngOnDestroy();

      resolvePromise();
      await deferred;

      expect(component.isCodeCopied()).toBe(false);
      expect(mockAlertService.success).not.toHaveBeenCalled();
    });

    // 29d. Copy Token: bỏ qua phản hồi trễ nếu booking đã đổi (cả resolve và reject)
    it('29d. should discard late copyToken resolve and reject when booking changes', async () => {
      let resolveA!: () => void;
      const deferredA = new Promise<void>((resolve) => {
        resolveA = resolve;
      });
      const writeTextMock = vi.fn().mockImplementation((tok: string) => {
        if (tok === 'tok-token-aaa') return deferredA;
        return Promise.resolve();
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingA);
      component.copyToken('tok-token-aaa');

      // Chuyển sang đơn B
      component.booking.set(sampleBookingB);
      resolveA();
      await deferredA;

      expect(component.isCopied()).toBe(false);
      expect(mockAlertService.toastWarning).not.toHaveBeenCalled();

      // Kiểm tra reject muộn
      let rejectLate!: (err: any) => void;
      const deferredLate = new Promise<void>((_, rej) => {
        rejectLate = rej;
      });
      writeTextMock.mockReturnValue(deferredLate);

      component.booking.set(sampleBookingA);
      component.copyToken('tok-token-aaa');

      component.booking.set(sampleBookingB);
      rejectLate(new Error('late error'));
      await Promise.resolve();
      await Promise.resolve();

      expect(mockAlertService.toastWarning).not.toHaveBeenCalled();
    });

    // 29e. Copy Token: resetToSearch vô hiệu hóa callback đang chờ
    it('29e. should discard in-flight copyToken callback when resetToSearch is called', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingA);
      component.copyToken('tok-token-aaa');

      component.resetToSearch();
      expect(component.booking()).toBeNull();

      resolvePromise();
      await deferred;

      expect(component.isCopied()).toBe(false);
      expect(mockAlertService.toastWarning).not.toHaveBeenCalled();
    });

    // 29f. Copy Token: hủy component trước khi Promise hoàn tất
    it('29f. should not update signals, show toast or create timers when destroyed before copyToken finishes', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingA);
      component.copyToken('tok-token-aaa');

      component.ngOnDestroy();

      resolvePromise();
      await deferred;

      expect(component.isCopied()).toBe(false);
      expect(mockAlertService.toastWarning).not.toHaveBeenCalled();
      expect((component as any).copyTimeout).toBeUndefined();
    });

    // 29g. Hai thao tác copy liên tiếp hoàn tất ngược thứ tự: lần trước không đè lần sau
    it('29g. should handle out-of-order completion for consecutive copy clicks without overwriting state', async () => {
      let resolveClick1!: () => void;
      const deferred1 = new Promise<void>((resolve) => {
        resolveClick1 = resolve;
      });
      let resolveClick2!: () => void;
      const deferred2 = new Promise<void>((resolve) => {
        resolveClick2 = resolve;
      });

      let callCount = 0;
      const writeTextMock = vi.fn().mockImplementation(() => {
        callCount++;
        return callCount === 1 ? deferred1 : deferred2;
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingA);

      // Bấm copy token 2 lần
      component.copyToken('tok-token-aaa');
      component.copyToken('tok-token-aaa');

      // Lần 2 hoàn tất trước
      resolveClick2();
      await deferred2;
      expect(component.isCopied()).toBe(true);

      // Lần 1 hoàn tất sau
      resolveClick1();
      await deferred1;
      expect(component.isCopied()).toBe(true);
    });

    // 29h. Dọn timer khi đổi đơn hoặc rời trang
    it('29h. should clear copy timer when switching booking or destroying component', () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingA);
      component.copyToken('tok-token-aaa');

      component.ngOnDestroy();
      expect((component as any).copyTimeout).toBeUndefined();
    });

    // 30. Loại bỏ PIN giả / NFC giả lập
    it('30. should not render fallback PIN (e.g. 886912) or NFC simulation button', () => {
      // Đơn Confirmed nhưng không có smartLockPin từ server
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingB,
        smartLockPin: undefined,
        smartLockStatus: undefined
      }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('886912');
      expect(compiled.textContent).not.toContain('Chạm NFC');
      expect(compiled.querySelector('.pi-bolt')).toBeNull();
    });

    // 31. Đơn PendingPayment không hiển thị mã PIN mở khóa dù có giá trị
    it('31. should not display smartLockPin when status is PendingPayment', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        smartLockPin: '999888'
      }));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('999888');
      expect(compiled.textContent).not.toContain('Mã Mở Khóa Cửa Điện Tử');
    });

    // 32. Phương thức thanh toán: Hiển thị VietQR NAPAS 24/7 (SePay), ẩn cổng VNPay khi tắt cờ enableVnpay và không hiển thị hướng dẫn nộp tiền mặt tại quầy trên đơn online
    it('32. should display VietQR NAPAS 24/7 (SePay) and hide VNPay UI and manual front-desk cash prompt when enableVnpay is false', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Thanh toán qua VietQR NAPAS 24/7 (SePay)');
      expect(compiled.textContent).toContain('Hệ thống tự động xác nhận trong 2–5 giây sau khi chuyển khoản thành công qua SePay');
      expect(compiled.textContent).toContain('MB Bank');
      expect(compiled.textContent).toContain('Sao chép STK 0345678910');
      expect(compiled.textContent).not.toContain('Thanh toán Cổng VNPAY');
      expect(compiled.textContent).not.toContain('TIỀN MẶT TẠI QUẦY');
      expect(compiled.querySelector('[data-testid="vnpay-sandbox-test-card"]')).toBeNull();

      mockBookingService.simulateSepayWebhook = vi.fn().mockReturnValue(of({ success: true, status: 'confirmed', message: 'OK' }));
      component.simulateSepayPayment(sampleBookingA);
      expect(mockBookingService.simulateSepayWebhook).toHaveBeenCalledWith({
        confirmationCode: 'RES-A111',
        amount: 450000
      });
    });

    // 33. Query string VNPay không tự ý thay đổi trạng thái booking thành đã thanh toán
    it('33. should not mark booking as confirmed or paid based on URL query string', () => {
      const paramMap$ = new Subject<any>();

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: paramMap$,
              queryParams: of({ vnp_ResponseCode: '00', vnp_TransactionStatus: '00' })
            }
          }
        ]
      });

      const dynamicFixture = TestBed.createComponent(BookingStatusPage);
      const dynamicComp = dynamicFixture.componentInstance;
      dynamicComp.ngOnInit();

      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      paramMap$.next({ get: (k: string) => (k === 'token' ? 'tok-token-aaa' : null) });

      // Trạng thái vẫn là PendingPayment theo server response, query string vnp_ResponseCode=00 bị bỏ qua
      expect(dynamicComp.booking()?.status).toBe('PendingPayment');
      expect(dynamicComp.booking()?.isFullyPaid).toBe(false);
      expect(dynamicComp.booking()?.paidAmount).toBe(0);
      dynamicFixture.destroy();
    });

    // 34. In phiếu xác nhận: Tuyệt đối không render smart-lock-pin-card hoặc mã PIN trên màn hình và bản in
    it('34. should never render smart-lock-pin-card or raw PIN digits on screen or print sheet when CheckedIn', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedIn', smartLockPin: '123456', smartLockStatus: 'Active' }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('123456');
      expect(compiled.querySelector('.print-sheet')?.textContent).not.toContain('123456');
    });

    // 35. In phiếu xác nhận: Gọi window.print và phân biệt nhãn in theo trạng thái
    it('35. should differentiate print button label based on confirmation status and trigger print', () => {
      expect(component.getPrintButtonLabel('Confirmed')).toBe('In phiếu xác nhận');
      expect(component.getPrintButtonLabel('CheckedIn')).toBe('In phiếu xác nhận');
      expect(component.getPrintButtonLabel('CheckedOut')).toBe('In phiếu xác nhận');
      expect(component.getPrintButtonLabel('PendingPayment')).toBe('In thông tin đặt phòng');
      expect(component.getPrintButtonLabel('Expired')).toBe('In thông tin đặt phòng');
      expect(component.getPrintButtonLabel('Cancelled')).toBe('In thông tin đặt phòng');

      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
      component.printConfirmation();
      expect(printSpy).toHaveBeenCalled();
    });

    // 36. Tiêu đề chứng từ in chuẩn A4 theo từng trạng thái
    it('36. should return accurate print document titles according to booking status', () => {
      expect(component.getPrintDocumentTitle('PendingPayment')).toBe('THÔNG TIN ĐẶT PHÒNG — CHỜ THANH TOÁN');
      expect(component.getPrintDocumentTitle('Confirmed')).toBe('PHIẾU XÁC NHẬN ĐẶT PHÒNG');
      expect(component.getPrintDocumentTitle('CheckedIn')).toBe('THÔNG TIN LƯU TRÚ — ĐÃ NHẬN PHÒNG');
      expect(component.getPrintDocumentTitle('CheckedOut')).toBe('THÔNG TIN LƯU TRÚ — ĐÃ TRẢ PHÒNG');
      expect(component.getPrintDocumentTitle('Expired')).toBe('THÔNG TIN ĐẶT PHÒNG — ĐÃ HẾT HẠN');
      expect(component.getPrintDocumentTitle('Cancelled')).toBe('THÔNG TIN ĐẶT PHÒNG — ĐÃ HỦY');
      expect(component.getPrintDocumentTitle(undefined)).toBe('THÔNG TIN ĐẶT PHÒNG');
    });

    // 37. Ghi chú nghiệp vụ chứng từ in theo từng trạng thái
    it('37. should provide correct print status notes avoiding false validity', () => {
      expect(component.getPrintStatusNote('PendingPayment')).toContain('Đơn đang được giữ phòng tạm thời');
      expect(component.getPrintStatusNote('Confirmed')).toContain('Đơn đặt phòng đã được xác nhận');
      expect(component.getPrintStatusNote('CheckedIn')).toContain('Khách đã hoàn tất thủ tục nhận phòng');
      expect(component.getPrintStatusNote('CheckedOut')).toContain('Khách đã hoàn tất thủ tục trả phòng');
      expect(component.getPrintStatusNote('Expired')).toContain('không còn hiệu lực giữ chỗ');
      expect(component.getPrintStatusNote('Cancelled')).toContain('đã bị hủy');
    });

    // 38. Cấu trúc DOM bản in A4: Có print-sheet, không rò rỉ PIN, không chứa token, ẩn màn hình chính
    it('38. should render dedicated A4 print sheet without leaking PIN or token', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      // Màn hình chính phải có print:hidden
      const screenArticle = compiled.querySelector('article');
      expect(screenArticle?.classList.contains('print:hidden')).toBe(true);

      // Bản in A4 chuyên biệt
      const printSheet = compiled.querySelector('.print-sheet');
      expect(printSheet).not.toBeNull();
      expect(printSheet?.classList.contains('hidden')).toBe(true);

      // Không chứa PIN thô trong bản in
      expect(printSheet?.textContent).not.toContain('123456');
      // Không chứa lookup token trong bản in
      expect(printSheet?.textContent).not.toContain('tok-token-bbb');
      // Chứa mã đặt phòng và số tiền
      expect(printSheet?.textContent).toContain('RES-B222');
      expect(printSheet?.textContent).toContain('600.000 ₫');
    });

    // 39. Định dạng thời hạn giữ phòng tuyệt đối cho PendingPayment trong bản in
    it('39. should format absolute deadline for PendingPayment without countdown MM:SS', () => {
      const deadline = component.formatAbsoluteDeadline('2099-10-20T07:15:00Z');
      expect(deadline).toMatch(/\d{2}:\d{2} ngày \d{2}\/\d{2}\/\d{4}/);
      expect(deadline).not.toContain(':00:');
    });

    // 40. Redesign V2: PendingPayment chỉ hiển thị duy nhất MỘT card Hero và MỘT countdown
    it('40. should render exactly one Booking Status Hero and one countdown timer for PendingPayment', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      // Header Hero có tiêu đề chuẩn V2
      expect(compiled.textContent).toContain('Phòng của bạn đang được giữ tạm thời');
      expect(compiled.textContent).toContain('Vui lòng hoàn tất đặt cọc trước khi thời hạn giữ phòng kết thúc để xác nhận đặt phòng ngay.');

      // Chỉ có duy nhất 1 nhãn "Thời gian giữ phòng còn lại"
      const countdownLabels = Array.from(compiled.querySelectorAll('*'))
        .filter(el => el.textContent?.trim() === 'Thời gian giữ phòng còn lại');
      expect(countdownLabels.length).toBe(1);

      // Không còn thanh thông báo "Thời hạn giữ phòng tạm thời" trùng lặp trên cùng
      expect(compiled.textContent).not.toContain('Thời hạn giữ phòng tạm thời');
      // Không còn khối "Bước tiếp theo" trùng lặp trên cùng
      expect(compiled.textContent).not.toContain('Bước tiếp theo');
    });

    // 41. Redesign V2: Tính toán chính xác cọc còn thiếu để xác nhận (getRemainingDeposit)
    it('41. should accurately calculate remaining deposit and highlight it when deposit is not yet met', () => {
      // Đơn A: cọc yêu cầu 450,000, đã trả 0 -> còn thiếu 450,000
      expect(component.getRemainingDeposit(sampleBookingA)).toBe(450000);

      // Đã trả một phần 200,000 -> còn thiếu 250,000
      const partialBooking = { ...sampleBookingA, paidAmount: 200000 };
      expect(component.getRemainingDeposit(partialBooking)).toBe(250000);

      // Đã trả đủ hoặc vượt cọc -> còn thiếu 0
      const fullDepositBooking = { ...sampleBookingA, paidAmount: 450000 };
      expect(component.getRemainingDeposit(fullDepositBooking)).toBe(0);

      expect(component.getRemainingDeposit(null)).toBe(0);

      // Kiểm tra hiển thị trên DOM
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Cọc còn thiếu để xác nhận:');
      expect(compiled.textContent).toContain('450.000 ₫');
    });

    // 42. Redesign V2: Confirmed và CheckedIn KHÔNG hiển thị countdown giữ phòng
    it('42. should NOT display hold countdown timer when status is Confirmed or CheckedIn', () => {
      // Confirmed
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('Thời gian giữ phòng còn lại');
      expect(compiled.textContent).not.toContain('MM:SS');

      // CheckedIn
      const checkedInBooking = { ...sampleBookingB, status: 'CheckedIn' };
      mockBookingService.getBookingByToken.mockReturnValue(of(checkedInBooking));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('Thời gian giữ phòng còn lại');
      expect(compiled.textContent).not.toContain('MM:SS');
    });

    // 43. Redesign V2: Bố cục 2 cột Desktop (lg:grid-cols-2) cho thông tin lưu trú và chi tiết thanh toán
    it('43. should utilize responsive two-column grid on desktop for stay info and payment details', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const gridContainer = compiled.querySelector('.grid.grid-cols-1.lg\\:grid-cols-2');
      expect(gridContainer).not.toBeNull();
      expect(compiled.textContent).toContain('Thông tin lưu trú');
      expect(compiled.textContent).toContain('Chi tiết thanh toán');
    });

    // 44. Đồng bộ trạng thái: startHoldCountdown dừng ngay khi status không phải PendingPayment
    it('44. should clear timer and reset remaining seconds when status is not PendingPayment', () => {
      component.startHoldCountdown('2099-10-20T07:15:00Z', 'Confirmed');
      expect(component.remainingSeconds()).toBe(0);
      expect(component.isHoldExpired()).toBe(false);

      component.startHoldCountdown('2099-10-20T07:15:00Z', 'CheckedIn');
      expect(component.remainingSeconds()).toBe(0);
      expect(component.isHoldExpired()).toBe(false);

      component.startHoldCountdown('2099-10-20T07:15:00Z', 'Expired');
      expect(component.remainingSeconds()).toBe(0);
      expect(component.isHoldExpired()).toBe(true);
    });

    // 45. Đồng bộ trạng thái: Khi fetchBooking trả về Confirmed, dừng countdown và polling
    it('45. should clear countdown and not poll when fetched booking is Confirmed', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('RES-FVC9ZK');
      fixture.detectChanges();

      expect(component.booking()?.status).toBe('Confirmed');
      expect(component.remainingSeconds()).toBe(0);
      expect(component.isHoldExpired()).toBe(false);
      expect((component as any).pollingInterval).toBeUndefined();
    });

    // 46. V3 Redesign: Confirmed renders modern Confirmation Hero with big checkmark, stay badges, and prominent confirmation code box
    it('46. should render V3 Confirmation Hero with checkmark, stay info badges, and prominent code box on Confirmed', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đặt phòng đã được xác nhận');
      expect(compiled.textContent).toContain('Vui lòng xuất trình mã đặt phòng và giấy tờ tùy thân (CCCD/Hộ chiếu) tại quầy lễ tân để làm thủ tục nhận phòng và nhận chìa khóa / thẻ phòng.');
      expect(compiled.textContent).toContain('MÃ ĐẶT PHÒNG');
      expect(compiled.textContent).toContain(sampleBookingB.confirmationCode);
      expect(compiled.textContent).toContain('Vui lòng cung cấp mã này tại quầy lễ tân');

      // Stay summary badges
      expect(compiled.textContent).toContain('Nhận phòng');
      expect(compiled.textContent).toContain('Trả phòng');
      expect(compiled.textContent).toContain('Số lượng khách');
    });

    // 47. V3 Redesign: Confirmation code is dynamically rendered from backend DTO, not hardcoded
    it('47. should dynamically render confirmation code from backend DTO without hardcoding', () => {
      const dynamicBooking = { ...sampleBookingB, confirmationCode: 'RES-CUSTOM-999' };
      mockBookingService.getBookingByToken.mockReturnValue(of(dynamicBooking));
      component.fetchBooking('tok-custom');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('RES-CUSTOM-999');
      expect(compiled.textContent).not.toContain('RES-4M3SQB');
    });

    // 48. V3 Redesign: copyConfirmationCode copies confirmation code (not lookupToken) and updates isCodeCopied
    it('48. should copy confirmation code and set isCodeCopied to true when copyConfirmationCode succeeds', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      component.copyConfirmationCode(sampleBookingB.confirmationCode);
      expect(writeTextMock).toHaveBeenCalledWith(sampleBookingB.confirmationCode);
      expect(writeTextMock).not.toHaveBeenCalledWith(sampleBookingB.lookupToken);

      await Promise.resolve();
      expect(component.isCodeCopied()).toBe(true);
      expect(mockAlertService.success).toHaveBeenCalledWith('Mã đặt phòng đã được sao chép.', 'Sao chép thành công');
    });

    // 49. V3 Redesign: copyConfirmationCode handles clipboard failure safely without leaking sensitive data
    it('49. should handle clipboard failure safely in copyConfirmationCode', async () => {
      const writeTextMock = vi.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      component.copyConfirmationCode(sampleBookingB.confirmationCode);
      await Promise.resolve();
      await Promise.resolve();

      expect(component.isCodeCopied()).toBe(false);
      expect(mockAlertService.toastWarning).toHaveBeenCalledWith('Không thể tự động sao chép mã đặt phòng. Vui lòng chọn và sao chép thủ công.');
      expect(document.body.querySelector('textarea')).toBeNull();
      expect(document.activeElement?.tagName).not.toBe('TEXTAREA');
    });

    // 50. V3 Redesign: Stepper rendering for Confirmed (Step 1 complete, Steps 2 & 3 pending)
    it('50. should display Stepper with Step 1 complete and Steps 2/3 pending for Confirmed status', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('RES-FVC9ZK');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đã xác nhận');
      expect(compiled.textContent).toContain('Đặt phòng thành công');
      expect(compiled.textContent).toContain('Nhận phòng');
      expect(compiled.textContent).toContain('Làm thủ tục tại lễ tân');
      expect(compiled.textContent).toContain('Đang lưu trú');
      expect(compiled.textContent).toContain('Sử dụng phòng');

      const stepper = compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]');
      expect(stepper).not.toBeNull();
    });

    // 51. V3 Redesign: Stepper rendering for CheckedIn (Steps 1 & 2 complete, Step 3 active)
    it('51. should display Stepper with Step 1 & 2 complete and Step 3 active for CheckedIn status', () => {
      const checkedInBooking = { ...sampleBookingB, status: 'CheckedIn' };
      mockBookingService.getBookingByToken.mockReturnValue(of(checkedInBooking));
      component.fetchBooking('tok-checkedin');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const stepper = compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]');
      expect(stepper).not.toBeNull();
      expect(compiled.textContent).toContain('Đã nhận phòng');
    });

    // 52. V3 Redesign: Stepper rendering for CheckedOut (Step 3 shows Đã trả phòng / Hoàn tất kỳ lưu trú)
    it('52. should display Stepper with Đã trả phòng / Hoàn tất kỳ lưu trú for CheckedOut status', () => {
      const checkedOutBooking = { ...sampleBookingB, status: 'CheckedOut' };
      mockBookingService.getBookingByToken.mockReturnValue(of(checkedOutBooking));
      component.fetchBooking('tok-checkedout');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const stepper = compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]');
      expect(stepper).not.toBeNull();
      expect(compiled.textContent).toContain('Đã trả phòng');
      expect(compiled.textContent).toContain('Hoàn tất kỳ lưu trú');
      expect(compiled.textContent).not.toContain('Sử dụng phòng');
    });

    // 53. V3 Redesign: Stepper is completely hidden for PendingPayment, Expired, and Cancelled
    it('53. should completely hide Stepper for PendingPayment, Expired, and Cancelled statuses', () => {
      // PendingPayment
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-pending');
      fixture.detectChanges();
      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]')).toBeNull();

      // Expired
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'Expired' }));
      component.fetchBooking('tok-expired');
      fixture.detectChanges();
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]')).toBeNull();

      // Cancelled
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'Cancelled' }));
      component.fetchBooking('tok-cancelled');
      fixture.detectChanges();
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('section[aria-label="Tiến trình đặt phòng"]')).toBeNull();
    });

    // 54. Bảo mật B2C: Luôn ẩn hoàn toàn Smart Lock PIN ở mọi trạng thái kể cả khi DTO chứa smartLockPin Active
    it('54. should never display Smart Lock PIN on B2C status page across Confirmed, CheckedIn, and CheckedOut even if DTO carries active PIN', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'Confirmed', smartLockPin: '123456', smartLockStatus: 'Active' }));
      component.fetchBooking('tok-confirmed');
      fixture.detectChanges();

      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('123456');
      expect(compiled.textContent).not.toContain('Sao chép PIN');
      expect(compiled.textContent).toContain('RES-B222');

      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedIn', smartLockPin: '123456', smartLockStatus: 'Active' }));
      component.fetchBooking('tok-checkedin-pin');
      fixture.detectChanges();

      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('123456');
      expect(compiled.textContent).not.toContain('Sao chép PIN');

      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedOut', smartLockPin: '123456', smartLockStatus: 'Expired' }));
      component.fetchBooking('tok-checkedout');
      fixture.detectChanges();

      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="smart-lock-pin-card"]')).toBeNull();
      expect(compiled.textContent).not.toContain('123456');
      expect(compiled.textContent).not.toContain('Sao chép PIN');
    });

    // 55. V3 Redesign: Resetting state resets isCodeCopied
    it('56. should show 3-minute warning and extend hold by +5 minutes once on BookingStatusPage when <= 3 minutes remain', () => {
      const under3MinMs = Date.now() + 120000;
      const under3MinIso = new Date(under3MinMs).toISOString();
      const extendedIso = new Date(under3MinMs + 300000).toISOString();

      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        holdExpiresAtUtc: under3MinIso,
        secondsRemaining: 120,
        holdExtensionCount: 0,
        status: 'PendingPayment'
      }));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      expect(component.isExpiringSoon()).toBe(true);
      expect(component.canExtendHold()).toBe(true);
      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Thời gian giữ phòng sắp hết. Vui lòng hoàn tất đặt phòng để tránh mất phòng.');
      expect(compiled.textContent).toContain('Gia hạn thêm 5 phút');

      mockBookingService.extendHold.mockReturnValue(of({
        ...sampleBookingA,
        holdExpiresAtUtc: extendedIso,
        secondsRemaining: 420,
        holdExtensionCount: 1,
        canExtendHold: false,
        status: 'PendingPayment'
      }));

      component.extendHold();
      fixture.detectChanges();

      expect(mockBookingService.extendHold).toHaveBeenCalledWith('tok-token-aaa');
      expect(component.booking()?.holdExtensionCount).toBe(1);
      expect(component.isHoldExtended()).toBe(true);
      expect(component.canExtendHold()).toBe(false);
      expect(component.remainingSeconds()).toBeGreaterThan(400);

      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đã gia hạn (+5 phút)');
      expect(compiled.textContent).not.toContain('Gia hạn thêm 5 phút');
    });

    it('57. should verify status with backend when countdown reaches 00:00 on BookingStatusPage', () => {
      vi.useFakeTimers();
      const baseNow = new Date('2099-10-20T07:14:58Z').getTime();
      vi.setSystemTime(baseNow);

      const expireIso = '2099-10-20T07:15:00Z';
      component.booking.set({
        ...sampleBookingA,
        holdExpiresAtUtc: expireIso,
        status: 'PendingPayment'
      });
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        holdExpiresAtUtc: expireIso,
        status: 'Expired',
        secondsRemaining: 0
      }));

      component.startHoldCountdown(expireIso, 'PendingPayment');
      expect(component.remainingSeconds()).toBe(2);

      vi.advanceTimersByTime(2500);
      fixture.detectChanges();

      expect(component.remainingSeconds()).toBe(0);
      expect(component.isHoldExpired()).toBe(true);
      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-token-aaa');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="expired-hold-notice"]')?.textContent).toContain('Chọn ngày lưu trú để xem phòng trống và giá hiện tại.');
      vi.useRealTimers();
    });

    it('55. should reset isCodeCopied signal when resetToSearch is called', () => {
      component.isCodeCopied.set(true);
      expect(component.isCodeCopied()).toBe(true);

      component.resetToSearch();
      expect(component.isCodeCopied()).toBe(false);
    });

// 56. Guest Reviews: Hiển thị form đánh giá xác thực khi status là CheckedOut
    it('56. should render guest review submission form when status is CheckedOut and handle submission', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedOut' }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đánh giá kỳ nghỉ của bạn');
      expect(compiled.textContent).toContain('Đánh giá xác thực 100%');
      expect(compiled.textContent).toContain('Gửi đánh giá xác thực');

      // Test submit review
      mockBookingService.submitReview = vi.fn().mockReturnValue(of({
        id: 'rev-1',
        guestName: 'Nguyễn Văn A',
        rating: 5,
        comment: 'Phòng rất đẹp và sạch sẽ!',
        createdAt: new Date().toISOString(),
        rentalType: 'Daily'
      }));

      component.reviewComment.set('Phòng rất đẹp và sạch sẽ!');
      component.submitGuestReview();
      fixture.detectChanges();

      expect(component.reviewSubmitted()).toBe(true);
      expect(mockAlertService.success).toHaveBeenCalledWith(
        expect.stringContaining('Đánh giá của bạn đã được ghi nhận'),
        expect.any(String)
      );
      expect(compiled.textContent).toContain('Cảm ơn bạn đã gửi đánh giá!');
    });

  describe('Voucher on reschedule', () => {
    const current = {
      ...sampleBookingA, status: 'Confirmed', paidAmount: 450000, promoCode: 'SALE',
      promoDiscountAmount: 100000, promoEndsAtUtc: '2001-01-01T00:00:00Z'
    };
    const revised = {
      ...current, totalAmount: 1550000, promoDiscountAmount: 50000,
      breakdown: [true, false].map((promoEligible, i) => ({
        description: 'Tiền phòng đêm 2027-01-0' + (i + 1),
        unitPrice: 800000, quantity: 1, amount: 800000, category: 'Room', promoEligible
      }))
    };

    beforeEach(() => {
      mockBookingService.getBookingByToken.mockReturnValue(of(current));
      mockBookingService.rescheduleBooking = vi.fn().mockReturnValue(of(revised));
      fixture.detectChanges();
      component.openRescheduleModal();
      component.rescheduleCheckInDate = component.dateToIso(new Date(Date.now() + 86400000 * 5));
      component.rescheduleCheckOutDate = component.dateToIso(new Date(Date.now() + 86400000 * 7));
    });

    it('previews server totals, paid balance and night eligibility before confirming the reviewed request', () => {
      component.submitReschedule();
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      const summary = page.querySelector('[data-testid="reschedule-preview"]')?.textContent;
      for (const text of ['1.500.000 ₫', '1.550.000 ₫', '+50.000 ₫', '450.000 ₫', '1.100.000 ₫',
        '100.000 ₫', 'Thuộc lịch ưu đãi', 'Ngoài lịch ưu đãi', '01/01/2027', '02/01/2027']) {
        expect(summary).toContain(text);
      }
      expect(page.querySelector('[data-testid="reschedule-submit"]')?.textContent).toContain('Xác nhận đổi lịch');
      expect(mockBookingService.rescheduleBooking).toHaveBeenCalledTimes(1);
      const request = mockBookingService.rescheduleBooking.mock.calls[0][1];
      expect(request.previewOnly).toBe(true);
      expect(component.booking()).toEqual(current);
      expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
      component.submitReschedule();
      expect(mockBookingService.rescheduleBooking).toHaveBeenLastCalledWith(current.lookupToken, {
        ...request, previewOnly: false, expectedTotalAmount: 1550000, expectedPromoDiscountAmount: 50000
      });
      expect(component.booking()).toEqual(revised);
      expect(component.isRescheduleModalOpen()).toBe(false);
    });

    it('warns when the expired voucher no longer applies and blocks stale confirmation after payment', () => {
      mockBookingService.rescheduleBooking.mockReturnValue(of({ ...revised, promoCode: null, promoDiscountAmount: 0 }));
      component.submitReschedule();
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      expect(page.querySelector('[data-testid="reschedule-voucher-loss"]')?.textContent).toContain('Mã đã hết hạn');
      component.booking.set({ ...current, paidAmount: 500000 });
      component.submitReschedule();
      expect(component.reschedulePreview()).toBeNull();
      expect(component.rescheduleError()).toContain('Đơn đã thay đổi');
      expect(mockBookingService.rescheduleBooking).toHaveBeenCalledTimes(1);
    });

    it('ignores a delayed preview after reopening and requests a new preview after server conflicts', () => {
      const delayed = new Subject<GuestBookingDetailDto>();
      mockBookingService.rescheduleBooking.mockReturnValueOnce(delayed);
      component.submitReschedule();
      component.submitReschedule();
      expect(mockBookingService.rescheduleBooking).toHaveBeenCalledTimes(1);
      const dates = [component.rescheduleCheckInDate, component.rescheduleCheckOutDate];
      component.closeRescheduleModal();
      component.openRescheduleModal();
      delayed.next(revised);
      expect(component.reschedulePreview()).toBeNull();
      [component.rescheduleCheckInDate, component.rescheduleCheckOutDate] = dates;
      component.submitReschedule();
      mockBookingService.rescheduleBooking.mockReturnValueOnce(throwError(() => ({ status: 409 })));
      component.submitReschedule();
      expect(component.reschedulePreview()).toBeNull();
      expect(component.rescheduleError()).toBeTruthy();
      component.submitReschedule();
      expect(mockBookingService.rescheduleBooking).toHaveBeenLastCalledWith(current.lookupToken,
        expect.objectContaining({ previewOnly: true }));
    });
  });

describe('T04-B — Guest Booking Cancellation Workflow & Preview UI', () => {
    const samplePreviewFree: any = {
      reservationId: 'res-111-aaa',
      confirmationCode: 'RES-A111',
      status: 'PendingPayment',
      rentalType: 'Daily',
      startAtUtc: '2099-10-20T07:00:00Z',
      endAtUtc: '2099-10-22T05:00:00Z',
      totalAmount: 1500000,
      paidAmount: 450000,
      depositRequired: 450000,
      cancellationFee: 0,
      refundableAmount: 450000,
      pointsRedeemed: 100,
      pointsRefundable: 100,
      isFreeCancellation: true,
      hoursUntilCheckIn: 72,
      freeCancellationThresholdHours: 24,
      policyDescription: 'Miễn phí hủy trước 24h nhận phòng. Hoàn 100% tiền cọc.',
      canCancel: true
    };

    const samplePreviewWithFee: any = {
      reservationId: 'res-222-bbb',
      confirmationCode: 'RES-B222',
      status: 'Confirmed',
      rentalType: 'Daily',
      startAtUtc: '2099-11-01T07:00:00Z',
      endAtUtc: '2099-11-02T05:00:00Z',
      totalAmount: 2000000,
      paidAmount: 2000000,
      depositRequired: 0,
      cancellationFee: 500000,
      refundableAmount: 1500000,
      pointsRedeemed: 0,
      pointsRefundable: 0,
      isFreeCancellation: false,
      hoursUntilCheckIn: 12,
      freeCancellationThresholdHours: 24,
      policyDescription: 'Hủy phòng muộn (trong vòng 24h). Áp dụng phí hủy 500.000 ₫.',
      canCancel: true
    };

    const samplePreviewIneligible: any = {
      reservationId: 'res-333-ccc',
      confirmationCode: 'RES-C333',
      status: 'Confirmed',
      rentalType: 'Daily',
      startAtUtc: '2099-11-01T07:00:00Z',
      endAtUtc: '2099-11-02T05:00:00Z',
      totalAmount: 1000000,
      paidAmount: 1000000,
      depositRequired: 0,
      cancellationFee: 1000000,
      refundableAmount: 0,
      pointsRedeemed: 0,
      pointsRefundable: 0,
      isFreeCancellation: false,
      hoursUntilCheckIn: 1,
      freeCancellationThresholdHours: 24,
      policyDescription: 'Không hoàn tiền khi hủy quá sát giờ nhận phòng.',
      canCancel: false,
      ineligibilityReason: 'Đã quá thời hạn cho phép hủy trực tuyến theo chính sách của khách sạn.'
    };

    // 1. Nút hủy hiển thị tương ứng theo trạng thái: PendingPayment unpaid là "Hủy giữ phòng", Confirmed là "Yêu cầu hủy đặt phòng"
    it('1. should show cancellation button when booking is PendingPayment (not expired) and Confirmed', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isHoldExpired.set(false);
      fixture.detectChanges();

      expect(component.canRequestCancellation(sampleBookingA)).toBe(true);
      expect(component.isUnpaidHold(sampleBookingA)).toBe(true);
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Hủy giữ phòng');

      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();
      expect(component.canRequestCancellation(sampleBookingB)).toBe(true);
      expect(component.isUnpaidHold(sampleBookingB)).toBe(false);
      expect(compiled.textContent).toContain('Yêu cầu hủy đặt phòng');
    });

    // 2. Nút "Yêu cầu hủy đặt phòng" ẩn hoàn toàn khi CheckedIn, CheckedOut, Cancelled, Expired hoặc hold hết hạn
    it('2. should hide cancellation button when booking is CheckedIn, CheckedOut, Cancelled, Expired, or hold expired', () => {
      const nonCancellableStatuses = ['CheckedIn', 'CheckedOut', 'Cancelled', 'Expired'];
      for (const st of nonCancellableStatuses) {
        const b = { ...sampleBookingA, status: st };
        expect(component.canRequestCancellation(b)).toBe(false);
      }

      // Trường hợp PendingPayment nhưng hold đã hết hạn
      const expiredHold = { ...sampleBookingA, status: 'PendingPayment' };
      component.booking.set(expiredHold);
      component.isHoldExpired.set(true);
      expect(component.canRequestCancellation(expiredHold)).toBe(false);
    });

    // 3. Bấm nút hủy mở modal và gọi getCancellationPreview
    it('3. should open cancel modal and fetch cancellation preview when clicked', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      mockBookingService.getCancellationPreview.mockReturnValue(of(samplePreviewFree));

      component.openCancelModal();
      expect(component.isCancelModalOpen()).toBe(true);
      expect(mockBookingService.getCancellationPreview).toHaveBeenCalledWith('tok-token-aaa');
      expect(component.cancelPreview()).toEqual(samplePreviewFree);
    });

    it('distinguishes expired, still valid and late cancellation voucher conditions', () => {
      fixture.detectChanges();
      component.isCancelModalOpen.set(true);
      const page = fixture.nativeElement as HTMLElement;
      const voucher = { ...sampleBookingB, promoCode: 'SALE' };
      component.booking.set({ ...voucher, promoEndsAtUtc: '2001-01-01T00:00:00Z' });
      component.cancelPreview.set(samplePreviewFree);
      fixture.detectChanges();
      const message = () => page.querySelector('[data-testid="cancel-voucher"]')?.textContent;
      expect(message()).toContain('đã hết hạn');
      component.booking.set({ ...voucher, promoEndsAtUtc: '2099-01-01T00:00:00Z' });
      fixture.detectChanges();
      expect(message()).toContain('nếu mã còn hạn');
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();
      expect(message()).toContain('không được hoàn lượt');
    });

    // 4. Hiển thị thông tin xem trước tài chính minh bạch (total, paid, fee, refundable, points)
    it('4. should render financial breakdown in preview modal', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đối soát tài chính & Hoàn trả');
      expect(compiled.textContent).toContain('Miễn phí hủy phòng');
      expect(compiled.textContent).toContain('1.500.000 ₫'); // Tổng tiền
      expect(compiled.textContent).toContain('450.000 ₫'); // Đã trả & Tiền hoàn
      expect(compiled.textContent).toContain('100'); // Điểm loyalty
    });

    // 5. Trường hợp có phí hủy: hiển thị đúng phí hủy và khoản hoàn dự kiến
    it('5. should display cancellation fee and adjusted refundable amount when not free cancellation', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('500.000 ₫'); // Phí hủy
      expect(compiled.textContent).toContain('1.500.000 ₫'); // Tiền hoàn
      expect(compiled.textContent).toContain('Hủy phòng muộn (trong vòng 24h)');
    });

    // 6. Trường hợp không đủ điều kiện hủy: hiển thị cảnh báo ineligibility và vô hiệu hóa nút xác nhận
    it('6. should display warning and disable confirm button when canCancel is false', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewIneligible);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Không thể thực hiện hủy phòng trực tuyến');
      expect(compiled.textContent).toContain('Đã quá thời hạn cho phép hủy trực tuyến');

      const confirmBtn = compiled.querySelector('[data-testid="confirm-cancel-booking-btn"]') as HTMLButtonElement;
      expect(confirmBtn?.disabled).toBe(true);
      expect(confirmBtn?.className).toContain('bg-[var(--status-danger-fg)]');
      expect(confirmBtn?.className).not.toContain('bg-rose-600');
    });

    // 7. Cho phép nhập lý do hủy và thông tin xác thực
    it('7. should capture cancel reason and verification email/phone', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);

      component.cancelReason = 'Chuyến bay bị hoãn';
      component.cancelVerification = '0901234567';

      expect(component.cancelReason).toBe('Chuyến bay bị hoãn');
      expect(component.cancelVerification).toBe('0901234567');
    });

    // 8. Đóng modal khi bấm "Giữ lại đặt phòng" và không gọi API hủy
    it('8. should close modal when dismissed without calling cancelBooking', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);

      component.closeCancelModal();
      expect(component.isCancelModalOpen()).toBe(false);
      expect(mockBookingService.cancelBooking).not.toHaveBeenCalled();
    });

    // 9. Xác nhận hủy thành công cho đơn Confirmed: gọi API, cập nhật booking sang Cancelled, hiển thị thông báo phân biệt hoàn tiền (Section 7)
    it('9. should confirm cancellation successfully and notify pending refund per Decision D23', () => {
      const confirmedBooking: GuestBookingDetailDto = {
        ...sampleBookingA,
        status: 'Confirmed',
        paidAmount: 450000
      };
      mockBookingService.getBookingByToken.mockReturnValue(of(confirmedBooking));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      component.cancelReason = 'Thay đổi lịch';
      component.cancelVerification = 'h***@example.com';

      const cancelledResult: GuestBookingDetailDto = {
        ...confirmedBooking,
        status: 'Cancelled',
        cancelledAtUtc: '2099-10-18T10:00:00Z',
        cancellationReason: 'Thay đổi lịch',
        cancellationFee: 0,
        refundableAmount: 450000
      };
      mockBookingService.cancelBooking.mockReturnValue(of(cancelledResult));

      component.confirmCancellation();

      expect(mockBookingService.cancelBooking).toHaveBeenCalledWith(
        'tok-token-aaa',
        expect.objectContaining({
          reason: 'Thay đổi lịch',
          verificationEmailOrPhone: 'h***@example.com'
        })
      );
      expect(component.booking()?.status).toBe('Cancelled');
      expect(component.isCancelModalOpen()).toBe(false);
      expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
        expect.stringContaining('Khoản tiền hoàn dự kiến 450.000 ₫ đã được ghi nhận và đang chờ khách sạn đối soát, xử lý theo phương thức hoàn tiền được xác nhận')
      );
    });

    // 9b. Trường hợp không có tiền hoàn (refundableAmount = 0) cho đơn Confirmed: thông báo đơn giản, không nói chờ chuyển khoản
    it('9b. should notify simple success message when refundableAmount is 0 for Confirmed booking', () => {
      const confirmedBooking: GuestBookingDetailDto = {
        ...sampleBookingA,
        status: 'Confirmed',
        paidAmount: 450000
      };
      mockBookingService.getBookingByToken.mockReturnValue(of(confirmedBooking));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set({ ...samplePreviewFree, refundableAmount: 0 });

      const cancelledNoRefund: GuestBookingDetailDto = {
        ...confirmedBooking,
        status: 'Cancelled',
        cancelledAtUtc: '2099-10-18T10:00:00Z',
        cancellationFee: 450000,
        refundableAmount: 0
      };
      mockBookingService.cancelBooking.mockReturnValue(of(cancelledNoRefund));

      component.confirmCancellation();

      expect(component.booking()?.status).toBe('Cancelled');
      expect(mockAlertService.toastSuccess).toHaveBeenCalledWith('Đặt phòng đã được hủy thành công.');
    });

    // 9c. Trường hợp hủy lượt giữ phòng PendingPayment chưa thanh toán: thông báo hủy giữ phòng
    it('9c. should notify "Lượt giữ phòng đã được hủy thành công." when cancelling unpaid PendingPayment hold', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set({
        ...samplePreviewFree,
        paidAmount: 0,
        cancellationFee: 0,
        refundableAmount: 0,
        isHold: true
      });

      const cancelledHold: GuestBookingDetailDto = {
        ...sampleBookingA,
        status: 'Cancelled',
        cancelledAtUtc: '2099-10-18T10:00:00Z',
        cancellationFee: 0,
        refundableAmount: 0
      };
      mockBookingService.cancelBooking.mockReturnValue(of(cancelledHold));

      component.confirmCancellation();

      expect(component.booking()?.status).toBe('Cancelled');
      expect(mockAlertService.toastSuccess).toHaveBeenCalledWith('Lượt giữ phòng đã được hủy thành công.');
    });

    // 9d. Modal hiển thị tiêu đề và nội dung phân biệt giữa PendingPayment unpaid và Confirmed
    it('9d. should render modal title and banner distinguishing unpaid hold vs confirmed booking', () => {
      // PendingPayment unpaid
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('#modal-cancel-title')?.textContent).toContain('Xác nhận hủy giữ phòng');
      expect(compiled.textContent).toContain('Đơn của bạn chưa được xác nhận và chưa phát sinh thanh toán. Bạn có thể hủy lượt giữ phòng này.');

      // Confirmed
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();
      expect(compiled.querySelector('#modal-cancel-title')?.textContent).toContain('Xác nhận yêu cầu hủy đặt phòng');
    });

    // 9e. Vô hiệu hóa và chặn hủy khi lượt giữ phòng hết hạn trong lúc modal đang mở
    it('9e. should guard against cancelling when hold expires while modal is open', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      // Initialize the route before expiring the hold, otherwise the first render reloads it.
      fixture.detectChanges();
      component.clearTimer();
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      component.isHoldExpired.set(true);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Thời gian giữ phòng đã hết hạn. Lượt giữ phòng đã tự động được giải phóng.');

      const confirmBtn = compiled.querySelector('[data-testid="confirm-cancel-booking-btn"]') as HTMLButtonElement;
      expect(confirmBtn?.disabled).toBe(true);

      component.confirmCancellation();
      expect(component.cancelError()).toBe('Thời gian giữ phòng đã hết hạn. Lượt giữ phòng đã tự động được giải phóng.');
      expect(mockBookingService.cancelBooking).not.toHaveBeenCalled();
    });

    it('blocks a stale cancellation preview after the server marks the hold expired', () => {
      fixture.detectChanges();
      component.clearTimer();
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      component.booking.set({ ...sampleBookingA, status: 'Expired' });
      component.isHoldExpired.set(true);
      fixture.detectChanges();
      const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        '[data-testid="confirm-cancel-booking-btn"]'
      );
      expect(button?.disabled).toBe(true);
      component.confirmCancellation();
      expect(component.cancelError()).toContain('hết hạn');
      expect(mockBookingService.cancelBooking).not.toHaveBeenCalled();
    });

    // 10. Xử lý lỗi khi hủy thất bại (400, 401/403, 409)
    it('10. should handle cancel errors gracefully and show informative Vietnamese messages', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);

      // 400 Bad Request
      mockBookingService.cancelBooking.mockReturnValue(throwError(() => ({
        status: 400,
        error: { message: 'Đơn đặt phòng không hợp lệ để hủy.' }
      })));
      component.confirmCancellation();
      expect(component.isCancelling()).toBe(false);
      expect(component.cancelError()).toBe('Đơn đặt phòng không hợp lệ để hủy.');

      // 403 Forbidden
      mockBookingService.cancelBooking.mockReturnValue(throwError(() => ({ status: 403 })));
      component.confirmCancellation();
      expect(component.cancelError()).toContain('Thông tin xác nhận email hoặc số điện thoại không trùng khớp');

      // 409 Conflict
      mockBookingService.cancelBooking.mockReturnValue(throwError(() => ({ status: 409 })));
      component.confirmCancellation();
      expect(component.cancelError()).toContain('Trạng thái đơn đặt phòng đã thay đổi');
    });

    // 11. Trạng thái Cancelled hiển thị chi tiết thời điểm hủy, lý do, phí hủy và khoản hoàn dự kiến
    it('11. should display cancellation metadata (date, reason, fee, refund) in Cancelled Hero Card', () => {
      const cancelledBooking: GuestBookingDetailDto = {
        ...sampleBookingA,
        status: 'Cancelled',
        cancelledAtUtc: '2099-10-18T10:00:00Z',
        cancellationReason: 'Đổi lịch công tác sang tuần sau',
        cancellationFee: 100000,
        refundableAmount: 350000
      };

      mockBookingService.getBookingByToken.mockReturnValue(of(cancelledBooking));
      component.fetchBooking('tok-token-cancelled');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Đơn đặt phòng đã được hủy trên hệ thống');
      expect(compiled.textContent).toContain('Đổi lịch công tác sang tuần sau');
      expect(compiled.textContent).toContain('100.000 ₫');
      expect(compiled.textContent).toContain('350.000 ₫');
      expect(compiled.textContent).toContain('Chờ đối soát & duyệt hoàn tiền');
      expect(component.canRequestCancellation(cancelledBooking)).toBe(false);
      expect(compiled.querySelector('button[title*="hủy đặt phòng"]')).toBeNull();
      expect(compiled.textContent).toContain('Tìm và đặt phòng khác');
    });

    // 12. Reset trạng thái cancel modal khi resetToSearch
    it('12. should reset cancel modal state when resetToSearch is called', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewFree);
      component.cancelReason = 'Some reason';

      component.resetToSearch();

      expect(component.isCancelModalOpen()).toBe(false);
      expect(component.cancelPreview()).toBeNull();
      expect(component.cancelReason).toBe('');
      expect(component.cancelError()).toBe('');
    });

    // 13. Tải preview lỗi: hiển thị nút thử lại và không cho xác nhận
    it('13. should handle preview load failure with retry button', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      mockBookingService.getCancellationPreview.mockReturnValue(throwError(() => ({
        error: { message: 'Không thể kết nối đến máy chủ.' }
      })));

      component.openCancelModal();
      fixture.detectChanges();

      expect(component.isLoadingCancelPreview()).toBe(false);
      expect(component.cancelPreviewError()).toBe('Không thể kết nối đến máy chủ.');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Không thể tải chính sách hủy');
    });

    // 14. [Ba điểm kiểm tra - Điểm 1]: Hiển thị thời điểm nhận phòng, thời điểm yêu cầu hủy và mốc đối chiếu
    it('14. should format timeline date/time and display check-in, request time and remaining hours in cancel modal', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Mốc thời gian đối soát');
      expect(compiled.textContent).toContain('Nhận phòng:');
      expect(compiled.textContent).toContain('Yêu cầu hủy:');
      expect(compiled.textContent).toContain('Còn 12 giờ trước nhận phòng — Áp dụng phí hủy 25%.');

      // Helper check
      expect(component.formatTimelineDateTime('2026-10-31T07:00:00Z')).toBe('31/10/2026 — 14:00');
      expect(component.formatTimelineDateTime(null)).toBe('');
    });

    // 15. [Ba điểm kiểm tra - Điểm 2]: Thông báo rõ ràng hủy phòng và hoàn tiền là hai bước riêng biệt
    it('15. should display notice stating cancellation and refund are two separate steps', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Quy trình hủy phòng & hoàn tiền:');
      expect(compiled.textContent).toContain('Đặt phòng sẽ được hủy sau khi bạn xác nhận.');
      expect(compiled.textContent).toContain('Khoản hoàn dự kiến 1.500.000 ₫ sẽ được khách sạn kiểm tra và xử lý theo quy trình hoàn tiền. Đây chưa phải khoản tiền đã được hoàn.');
    });

    // 16. [Ba điểm kiểm tra - Điểm 3]: Không mặc định hoàn tiền bằng chuyển khoản
    it('16. should state refund processed by confirmed refund method and not default to bank transfer', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Khoản hoàn dự kiến sẽ được khách sạn đối soát và xử lý theo phương thức hoàn tiền được xác nhận.');
      expect(compiled.textContent).not.toContain('xử lý chuyển khoản');
    });

    // 17. In đậm các cụm thời hạn hủy miễn phí, thời điểm bị tính phí và mức phí phạt
    it('17. should bold free cancellation threshold, fee-incurring time window, and penalty percentage', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set(samplePreviewWithFee);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;

      // 1. Kiểm tra formatPolicyDescription in đậm các cụm từ
      const policyHtml = component.formatPolicyDescription(
        'Miễn phí hủy phòng trước ngày nhận phòng ít nhất 24 giờ. Hủy phòng trong vòng 24 giờ trước giờ nhận phòng áp dụng phí phạt 30% tổng giá trị đơn đặt phòng.'
      );
      expect(policyHtml).toContain('<strong class="font-bold text-[var(--text-primary)] underline decoration-blue-400 underline-offset-2">trước ngày nhận phòng ít nhất 24 giờ</strong>');
      expect(policyHtml).toContain('<strong class="font-bold text-[var(--text-primary)] underline decoration-amber-400 underline-offset-2">trong vòng 24 giờ trước giờ nhận phòng</strong>');
      expect(policyHtml).toContain('phí phạt 30% tổng giá trị đơn đặt phòng</strong>');

      // 2. Kiểm tra timeline HTML in đậm thời điểm và phí phạt
      const timelineHtml = component.getCancellationTimelineFormattedHtml(samplePreviewWithFee);
      expect(timelineHtml).toContain('<strong class="font-bold text-[var(--status-danger-fg)] underline decoration-[var(--status-danger-border)] underline-offset-2">12 giờ trước nhận phòng</strong>');
      expect(timelineHtml).toContain('phí hủy 25%</strong>');

      // 3. Kiểm tra getStatusBadgeClass sử dụng semantic dark-mode-safe status tokens
      expect(component.getStatusBadgeClass('Confirmed')).toContain('var(--status-success-bg)');
      expect(component.getStatusBadgeClass('PendingPayment')).toContain('var(--status-warning-bg)');
      expect(component.getStatusBadgeClass('CheckedIn')).toContain('var(--status-info-bg)');
      expect(component.getStatusBadgeClass('Cancelled')).toContain('var(--status-danger-bg)');

      // 3. Kiểm tra DOM thực tế trong modal chứa thẻ strong cho các thông tin quan trọng này
      const strongs = Array.from(compiled.querySelectorAll('strong')).map(s => s.textContent);
      expect(strongs.some(t => t?.includes('12 giờ trước nhận phòng'))).toBe(true);
      expect(strongs.some(t => t?.includes('phí hủy 25%'))).toBe(true);
      expect(strongs.some(t => t?.includes('1.500.000 ₫'))).toBe(true);
    });
  });

  describe('Wave 1 P0 VNPay Return, BankTransfer, Copy & Voucher Link', () => {
    it('should verify vnp_* callback params via backend API, show immediate feedback, and refresh booking state', () => {
      mockBookingService.verifyVnpayReturn.mockReturnValue(of({
        success: true,
        rspCode: '00',
        message: 'Giao dịch thanh toán thành công.',
        txnRef: 'TXN-999',
        transactionNo: '145678',
        amount: 450000
      }));

      const paramMap$ = new Subject<{ get: (k: string) => string | null }>();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: paramMap$,
              queryParams: of({
                vnp_ResponseCode: '00',
                vnp_TxnRef: 'TXN-999',
                vnp_SecureHash: 'validhash'
              })
            }
          }
        ]
      });

      const vnpFixture = TestBed.createComponent(BookingStatusPage);
      const vnpComp = vnpFixture.componentInstance;
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));

      vnpFixture.detectChanges();
      paramMap$.next({ get: (k: string) => (k === 'token' ? 'tok-token-bbb' : null) });
      vnpFixture.detectChanges();

      expect(mockBookingService.verifyVnpayReturn).toHaveBeenCalledWith({
        vnp_ResponseCode: '00',
        vnp_TxnRef: 'TXN-999',
        vnp_SecureHash: 'validhash'
      });
      expect(vnpComp.vnpayReturnResult()?.success).toBe(true);
      expect((vnpFixture.nativeElement as HTMLElement).textContent).toContain('Thanh toán VNPay hợp lệ');
      vnpFixture.destroy();
    });

    it('should preserve BankTransfer paymentMethod from query params and highlight automatic SePay confirmation', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of({ get: (k: string) => (k === 'token' ? 'tok-token-aaa' : null) }),
              queryParams: of({ paymentMethod: 'BankTransfer' })
            }
          }
        ]
      });

      const btFixture = TestBed.createComponent(BookingStatusPage);
      const btComp = btFixture.componentInstance;
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      btFixture.detectChanges();

      expect(btComp.selectedPaymentMethod()).toBe('BankTransfer');
      const text = (btFixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('CHUYỂN KHOẢN / VIETQR');
      expect(text).toContain('tự động xác nhận trong 2–5 giây');
      btFixture.destroy();
    });

    it('should render Voucher print link pointing to /print/voucher/:token', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const voucherLink = Array.from(el.querySelectorAll('a')).find(a =>
        a.textContent?.includes('In phiếu xác nhận (Voucher)')
      );
      expect(voucherLink).toBeDefined();
      expect(voucherLink?.getAttribute('href')).toContain('/print/voucher/tok-token-bbb');
    });
  });

  describe('T015 — B2C Review State Synchronization (CheckedIn/CheckedOut & F5 Hydration)', () => {
    it('should hydrate hasReviewed and existingReview including ownerReply on reload and hide duplicate submit form', () => {
      const reviewedBooking: GuestBookingDetailDto = {
        ...sampleBookingB,
        status: 'CheckedOut',
        hasReviewed: true,
        existingReview: {
          id: 'rev-existing-1',
          photoIds: ['existing-photo'],
          rating: 4,
          cleanlinessRating: 5,
          locationRating: 4,
          serviceRating: 4,
          valueRating: 4,
          comment: 'Phòng sạch, nhân viên thân thiện.',
          ownerReply: 'Cảm ơn quý khách đã ghé thăm LuxeStay!',
          repliedAtUtc: '2026-11-18T10:00:00Z',
          createdAtUtc: '2026-11-18T08:00:00Z'
        }
      };

      mockBookingService.getBookingByToken.mockReturnValue(of(reviewedBooking));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(component.reviewSubmitted()).toBe(true);
      expect(component.isAlreadyReviewed()).toBe(true);
      expect(compiled.textContent).toContain('Cảm ơn bạn đã gửi đánh giá!');
      expect(compiled.textContent).toContain('4/5 sao');
      expect(compiled.querySelector('app-review-photos')).not.toBeNull();
      expect(compiled.textContent).toContain('Phòng sạch, nhân viên thân thiện.');
      expect(compiled.textContent).toContain('Phản hồi từ cơ sở lưu trú');
      expect(compiled.textContent).toContain('Cảm ơn quý khách đã ghé thăm LuxeStay!');
      expect(compiled.textContent).not.toContain('Gửi đánh giá xác thực');

      // Guard prevents duplicate API submission
      mockBookingService.submitReview = vi.fn();
      component.submitGuestReview();
      expect(mockBookingService.submitReview).not.toHaveBeenCalled();
    });

    it('should render guest review form when status is CheckedIn and not yet reviewed (G0-06)', () => {
      const checkedInBooking: GuestBookingDetailDto = {
        ...sampleBookingB,
        status: 'CheckedIn',
        hasReviewed: false,
        existingReview: null
      };

      mockBookingService.getBookingByToken.mockReturnValue(of(checkedInBooking));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('#review-section')).not.toBeNull();
      expect(compiled.textContent).toContain('Đánh giá kỳ nghỉ của bạn');
      expect(compiled.textContent).toContain('Gửi đánh giá xác thực');
    });

    describe('Guest review photos', () => {
      const createUrl = vi.fn();
      const revokeUrl = vi.fn();
      let input: HTMLInputElement;
      let root: HTMLElement;

      function select(...files: File[]): void {
        Object.defineProperty(input, 'files', { value: files, configurable: true });
        input.dispatchEvent(new window.Event('change', { bubbles: true }));
        fixture.detectChanges();
      }

      function jpeg(name: string): File {
        return new File(['jpeg'], name, { type: 'image/jpeg' });
      }

      beforeEach(() => {
        createUrl.mockReset().mockImplementation((file: File) => 'blob:' + file.name);
        revokeUrl.mockReset();
        vi.stubGlobal('URL', class extends URL {
          static override createObjectURL = createUrl;
          static override revokeObjectURL = revokeUrl;
        });
        mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedOut' }));
        mockBookingService.submitReview = vi.fn();
        fixture.detectChanges();
        root = fixture.nativeElement;
        input = root.querySelector<HTMLInputElement>('app-review-photo-picker input')!;
      });

      afterEach(() => {
        fixture.destroy();
        vi.unstubAllGlobals();
      });

      it('previews, removes, sends selected images, and renders the published IDs', () => {
        const photo = new File(['webp'], 'balcony.webp', { type: 'image/webp' });
        select(jpeg('room.jpg'), photo);
        expect(root.querySelectorAll('app-review-photo-picker img')).toHaveLength(2);
        root.querySelector<HTMLButtonElement>('[aria-label="Xóa ảnh 1"]')!.click();
        fixture.detectChanges();
        expect(revokeUrl).toHaveBeenCalledWith('blob:room.jpg');
        const request = new Subject<{ id: string; photoIds: string[] }>();
        mockBookingService.submitReview.mockReturnValue(request);
        component.submitGuestReview();
        fixture.detectChanges();
        expect(input.disabled).toBe(true);
        expect(mockBookingService.submitReview).toHaveBeenCalledWith(
          expect.objectContaining({ lookupToken: sampleBookingB.lookupToken }), [photo]
        );
        request.next({ id: 'rev-new', photoIds: ['photo-one'] });
        fixture.detectChanges();
        expect(component.booking()?.existingReview?.photoIds).toEqual(['photo-one']);
        expect(root.querySelector('app-review-photos')).not.toBeNull();
        expect(revokeUrl).toHaveBeenCalledWith('blob:balcony.webp');
        expect(revokeUrl).toHaveBeenCalledTimes(2);
      });

      it('rejects invalid batches and keeps previously accepted photos for retry', () => {
        select(jpeg('one.jpg'));
        select(new File(['bad'], 'file.svg', { type: 'image/svg+xml' }));
        expect(root.querySelector('app-review-photo-picker [role=alert]')?.textContent).toContain('JPEG');
        select(new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }));
        expect(root.querySelector('app-review-photo-picker [role=alert]')?.textContent).toContain('4 MB');
        select(...Array.from({ length: 5 }, (_, i) => jpeg(i + '.jpg')));
        expect(root.querySelector('app-review-photo-picker [role=alert]')?.textContent).toContain('4 ảnh');
        expect(createUrl).toHaveBeenCalledTimes(1);
        component.submitGuestReview();
        expect(mockBookingService.submitReview).not.toHaveBeenCalled();
        select(jpeg('two.jpg'));
        mockBookingService.submitReview.mockReturnValue(throwError(() => ({ status: 413 })));
        component.submitGuestReview();
        fixture.detectChanges();
        expect(root.textContent).toContain('Dung lượng ảnh quá lớn');
        expect(root.querySelectorAll('app-review-photo-picker img')).toHaveLength(2);
        expect(input.disabled).toBe(false);
        fixture.destroy();
        expect(revokeUrl).toHaveBeenCalledTimes(2);
      });

      it('clears the preview on a new lookup and ignores a delayed response for the old reservation', () => {
        select(jpeg('previous.jpg'));
        const request = new Subject<{ id: string; photoIds: string[] }>();
        mockBookingService.submitReview.mockReturnValue(request);
        component.submitGuestReview();
        mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, status: 'CheckedIn' }));
        component.fetchBooking(sampleBookingA.lookupToken);
        request.next({ id: 'stale', photoIds: ['previous-photo'] });
        fixture.detectChanges();
        expect(revokeUrl).toHaveBeenCalledWith('blob:previous.jpg');
        expect(component.booking()?.reservationId).toBe(sampleBookingA.reservationId);
        expect(component.isAlreadyReviewed()).toBe(false);
        expect(root.querySelector('app-review-photo-picker img')).toBeNull();
        expect(mockAlertService.success).not.toHaveBeenCalled();
      });
    });

    it('should sync booking state when submitGuestReview fails with ERR_ALREADY_REVIEWED', () => {
      const unreviewedBooking: GuestBookingDetailDto = {
        ...sampleBookingB,
        status: 'CheckedOut',
        hasReviewed: false
      };
      const syncedBooking: GuestBookingDetailDto = {
        ...unreviewedBooking,
        hasReviewed: true,
        existingReview: {
          id: 'rev-server-99',
          rating: 5,
          comment: 'Đã gửi từ tab khác',
          createdAtUtc: '2026-11-18T09:00:00Z'
        }
      };

      mockBookingService.getBookingByToken.mockReturnValue(of(unreviewedBooking));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      mockBookingService.submitReview = vi.fn().mockReturnValue(
        throwError(() => ({
          status: 400,
          error: {
            errorCode: 'ERR_ALREADY_REVIEWED',
            message: 'Đơn đặt phòng này đã được gửi đánh giá xác thực.'
          }
        }))
      );
      mockBookingService.getBookingByToken.mockReturnValue(of(syncedBooking));

      component.submitGuestReview();
      fixture.detectChanges();

      expect(component.isAlreadyReviewed()).toBe(true);
      expect(component.booking()?.existingReview?.comment).toBe('Đã gửi từ tab khác');
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Đã gửi từ tab khác');
    });

    it('should explicitly invoke stopPolling during ngOnDestroy to prevent timer leaks', () => {
      const stopPollingSpy = vi.spyOn(component as unknown as { stopPolling(): void }, 'stopPolling');
      component.ngOnDestroy();
      expect(stopPollingSpy).toHaveBeenCalled();
    });

    it('should render print sheet amounts using canonical vndCurrency dot format', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const printSheet = (fixture.nativeElement as HTMLElement).querySelector('.print-sheet');
      expect(printSheet?.textContent).toContain('1.500.000 ₫');
      expect(printSheet?.textContent).toContain('450.000 ₫');
      expect(printSheet?.textContent).not.toContain('1,500,000 đ');
    });

    it('should show min-h-11 VietQR retry button on error and reload QR on click, and apply dark-mode header contrast classes', () => {
      mockBookingService.generateVietQr
        .mockReturnValueOnce(throwError(() => ({ status: 503, error: { message: 'Dịch vụ VietQR tạm gián đoạn.' } })))
        .mockReturnValueOnce(of({
          qrImageUrl: 'https://example.test/vietqr-retry.png',
          bankBin: '970422',
          bankName: 'MB Bank',
          accountNumber: '0345678910',
          accountName: 'HOTEL SAAS',
          amount: 450000,
          description: 'DATPHONG RES-A111',
          confirmationCode: 'RES-A111',
          quickPayDeepLink: 'vietqr://pay'
        }));

      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const codeBadge = Array.from(compiled.querySelectorAll('span')).find(s =>
        s.textContent?.includes('Mã đơn: RES-A111')
      );
      expect(codeBadge?.className).toContain('bg-black/15');
      expect(codeBadge?.className).toContain('dark:bg-white/25');

      const addressEl = Array.from(compiled.querySelectorAll('p')).find(p =>
        p.textContent?.includes(sampleBookingA.propertyAddress!)
      );
      expect(addressEl?.className).toContain('opacity-95');
      expect(addressEl?.className).not.toContain('opacity-85');

      const retryBtn = compiled.querySelector('[data-testid="vietqr-retry-btn"]') as HTMLButtonElement | null;
      expect(retryBtn).not.toBeNull();
      expect(retryBtn?.textContent?.trim()).toBe('Tải lại mã QR');
      expect(retryBtn?.className).toContain('min-h-11');

      retryBtn?.click();
      fixture.detectChanges();

      expect(mockBookingService.generateVietQr).toHaveBeenCalledTimes(2);
      expect(component.vietQrError()).toBe('');
      expect(component.vietQr()?.qrImageUrl).toBe('https://example.test/vietqr-retry.png');
    });

    it('checks payment without a second QR or duplicate requests, and retires a settled QR', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();
      const pending = new Subject<GuestBookingDetailDto>();
      mockBookingService.getBookingByToken.mockClear().mockReturnValueOnce(pending);
      mockBookingService.generateVietQr.mockClear();
      const btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="check-payment"]')!;
      btn.click();
      component.checkPayment();
      expect(mockBookingService.getBookingByToken).toHaveBeenCalledTimes(1);
      pending.next(sampleBookingA);
      expect(component.paymentCheck()).toBe('pending');
      expect(mockBookingService.generateVietQr).not.toHaveBeenCalled();
      mockBookingService.getBookingByToken.mockReturnValueOnce(throwError(() => new Error('offline')));
      component.checkPayment();
      expect(component.paymentCheck()).toBe('offline');
      expect(component.vietQr()).toBeTruthy();
      mockBookingService.getBookingByToken.mockReturnValueOnce(of({ ...sampleBookingA, status: 'Confirmed' }));
      component.checkPayment();
      fixture.detectChanges();
      expect(component.vietQr()).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-testid="pending-payment-hub"]')).toBeNull();
    });

    it('ignores late manual payment checks after a new lookup', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();
      const pending = new Subject<GuestBookingDetailDto>();
      mockBookingService.getBookingByToken.mockReturnValueOnce(pending).mockReturnValueOnce(of(sampleBookingB));
      component.checkPayment();
      component.fetchBooking(sampleBookingB.lookupToken);
      pending.next(sampleBookingA);
      expect(component.booking()?.reservationId).toBe(sampleBookingB.reservationId);
      expect(component.checkingPayment()).toBe(false);
      expect(component.paymentCheck()).toBeNull();
    });

    it('should render VietQR/SePay QR image, bank account details, amount, transfer memo, and copy buttons when generateVietQr succeeds', () => {
      // Arrange
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=450000&des=DATPHONG%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 450000,
        description: 'DATPHONG RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));

      // Act
      fixture.detectChanges();

      // Assert
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 450000,
        confirmationCode: 'RES-A111',
        reservationId: 'res-111-aaa',
        description: 'DATCOC RES-A111'
      });
      const compiled = fixture.nativeElement as HTMLElement;
      const qrImg = compiled.querySelector('img[alt="Mã thanh toán VietQR"]') as HTMLImageElement | null;
      expect(qrImg).not.toBeNull();
      expect(qrImg?.getAttribute('src')).toBe(
        'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=450000&des=DATPHONG%20RES-A111'
      );
      const text = compiled.textContent ?? '';
      expect(text).toContain('VIETQR 24/7 (SEPAY)');
      expect(text).toContain('MB Bank');
      expect(text).toContain('CTK: HOTEL SAAS');
      expect(text).toContain('450.000 ₫');
      expect(text).toContain('DATPHONG RES-A111');
      expect(text).toContain('Sao chép STK 0345678910');
      expect(text).toContain('Sao chép nội dung CK');
    });

    it('should display 422 ERR_BANK_ACCOUNT_NOT_CONFIGURED message and retry button without rendering QR image', () => {
      // Arrange
      mockBookingService.generateVietQr.mockReturnValue(throwError(() => ({
        status: 422,
        error: {
          errorCode: 'ERR_BANK_ACCOUNT_NOT_CONFIGURED',
          message: 'Cơ sở lưu trú chưa cấu hình tài khoản ngân hàng nhận VietQR.'
        }
      })));
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));

      // Act
      fixture.detectChanges();

      // Assert
      const compiled = fixture.nativeElement as HTMLElement;
      expect(component.vietQr()).toBeNull();
      expect(component.isVietQrLoading()).toBe(false);
      expect(component.vietQrError()).toBe('Cơ sở lưu trú chưa cấu hình tài khoản ngân hàng nhận VietQR.');
      expect(compiled.querySelector('img[alt="Mã thanh toán VietQR"]')).toBeNull();
      expect(compiled.textContent).toContain('Chưa có mã VietQR');
      expect(compiled.querySelector('[role="alert"]')?.textContent).toContain(
        'Cơ sở lưu trú chưa cấu hình tài khoản ngân hàng nhận VietQR.'
      );
      expect(compiled.querySelector('[data-testid="vietqr-retry-btn"]')).not.toBeNull();
    });

    it('should display fallback unconfigured bank message without VNPay prompt when 422 ERR_BANK_ACCOUNT_NOT_CONFIGURED omits message and enableVnpay is false', () => {
      // Arrange
      mockBookingService.generateVietQr.mockReturnValue(throwError(() => ({
        status: 422,
        error: { errorCode: 'ERR_BANK_ACCOUNT_NOT_CONFIGURED' }
      })));
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));

      // Act
      fixture.detectChanges();

      // Assert
      expect(component.showVnpay).toBe(false);
      expect(component.vietQrError()).toBe(
        'Chưa tạo được mã VietQR. Cơ sở lưu trú có thể chưa cấu hình tài khoản ngân hàng, vui lòng liên hệ lễ tân hoặc thanh toán tại quầy.'
      );
      const alertEl = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
      expect(alertEl?.textContent).toContain('Chưa tạo được mã VietQR');
      expect(alertEl?.textContent).not.toContain('VNPay');
    });

    it('should promote PendingPayment SePay VietQR hub before Stay Details with 160px+ QR and working download button', async () => {
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=450000&des=DATPHONG%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 450000,
        description: 'DATPHONG RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const hub = el.querySelector('[data-testid="pending-payment-hub"]');
      const stayDetailsHeading = Array.from(el.querySelectorAll('h3')).find(h => h.textContent?.includes('Thông tin lưu trú'));
      expect(hub).not.toBeNull();
      expect(stayDetailsHeading).toBeDefined();
      expect(
        Boolean(hub && stayDetailsHeading && (hub.compareDocumentPosition(stayDetailsHeading) & Node.DOCUMENT_POSITION_FOLLOWING))
      ).toBe(true);

      const qrImg = hub?.querySelector('img[alt="Mã thanh toán VietQR"]') as HTMLImageElement | null;
      expect(qrImg?.className).toContain('w-40');
      expect(qrImg?.className).toContain('h-40');

      const downloadBtn = hub?.querySelector('[data-testid="vietqr-download-btn"]') as HTMLButtonElement | null;
      expect(downloadBtn).not.toBeNull();

      const originalFetch = globalThis.fetch;
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      globalThis.fetch = vi.fn().mockRejectedValue(new Error('CORS fallback')) as unknown as typeof fetch;
      try {
        downloadBtn?.click();
        await Promise.resolve();
        await Promise.resolve();
        expect(openSpy).toHaveBeenCalledWith(
          'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=450000&des=DATPHONG%20RES-A111',
          '_blank',
          'noopener,noreferrer'
        );
      } finally {
        globalThis.fetch = originalFetch;
        openSpy.mockRestore();
      }
    });

    it('uses semantic dark-mode surface tokens, keeps VietQR wrapper white, and applies font-sans tabular-nums on VND amounts (F4, F10)', () => {
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?acc=0345678910&bank=MBBank&amount=450000&des=DATPHONG%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 450000,
        description: 'DATPHONG RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const article = el.querySelector('article');
      expect(article?.className).toContain('bg-[var(--surface-card)]');
      expect(article?.className).not.toContain('bg-white');

      const qrImg = el.querySelector('img[alt="Mã thanh toán VietQR"]');
      expect(qrImg?.parentElement?.className).toContain('bg-[#ffffff]');

      const financialCard = el.querySelector('[data-testid="financial-summary-card"]');
      expect(financialCard?.className).toContain('bg-[var(--surface-card)]');
      const vndSpans = Array.from(financialCard?.querySelectorAll('span') ?? []).filter(s => s.textContent?.includes('₫'));
      expect(vndSpans.length).toBeGreaterThan(0);
      for (const span of vndSpans) {
        expect(span.className).toContain('tabular-nums');
        expect(span.className).not.toContain('font-mono');
      }
    });

    it('should redirect /booking/status to lookup before status/:token and align tokenless search state with font-display & disabled contrast (F6, F11)', () => {
      const bookingRoute = routes.find(r => r.path === 'booking');
      const children = bookingRoute?.children ?? [];
      const statusIdx = children.findIndex(r => r.path === 'status');
      const statusTokenIdx = children.findIndex(r => r.path === 'status/:token');
      expect(statusIdx).toBeGreaterThanOrEqual(0);
      expect(statusTokenIdx).toBeGreaterThan(statusIdx);
      expect(children[statusIdx]).toEqual({
        path: 'status',
        redirectTo: 'lookup',
        pathMatch: 'full'
      });

      fixture.detectChanges();
      component.resetToSearch();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const heading = compiled.querySelector('h1');
      expect(heading?.className).toContain('font-display');
      expect(heading?.textContent).toContain('Theo dõi trạng thái đơn đặt phòng');
      const submitBtn = compiled.querySelector('button[type="submit"]') as HTMLButtonElement | null;
      expect(submitBtn?.className).toContain('bg-[var(--brand-primary)]');
      expect(submitBtn?.className).toContain('text-[var(--brand-primary-fg)]');
      expect(submitBtn?.className).toContain('disabled:bg-[var(--surface-subtle)]');
      expect(submitBtn?.className).toContain('disabled:text-[var(--text-muted)]');
      expect(submitBtn?.className).toContain('disabled:border-[var(--border-strong)]');
      expect(submitBtn?.className).toContain('disabled:opacity-100');
      expect(submitBtn?.className).toContain('disabled:shadow-none');
      expect(submitBtn?.className).toContain('disabled:cursor-not-allowed');
      expect(submitBtn?.className).not.toContain('disabled:opacity-50');
      const tokenInput = compiled.querySelector('#status-token-input') as HTMLInputElement | null;
      expect(tokenInput?.className).toContain('placeholder:font-sans');
      expect(tokenInput?.className).toContain('min-h-11');
      expect(tokenInput?.getAttribute('aria-describedby')).toContain('lookup-token-hint');
      expect(tokenInput?.getAttribute('placeholder')).toBe('Ví dụ RES-AB3K7M');
      expect(compiled.querySelector('#lookup-token-hint')?.textContent).toContain('mã tra cứu bảo mật');
      const label = compiled.querySelector('label[for="status-token-input"]');
      expect(label?.textContent).toContain('Mã đặt phòng hoặc mã tra cứu bảo mật');
      const emptySection = compiled.querySelector('section');
      expect(emptySection?.className).toContain('border');
      expect(emptySection?.className).not.toContain('border-2');
      // F9 + F18 + F12: Shared <app-breadcrumb> (pi-home, no back button on /booking/lookup search form) and unified single 3-card recovery strip
      const lookupBreadcrumb = compiled.querySelector('[data-testid="app-breadcrumb"]');
      expect(lookupBreadcrumb).not.toBeNull();
      expect(lookupBreadcrumb?.querySelector('.pi-home')).not.toBeNull();
      expect(lookupBreadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).toBeNull();
      expect(compiled.querySelector('[data-testid="lookup-forgot-code-recovery"]')).toBeNull();
      const strip = compiled.querySelector('[data-testid="lookup-help-recovery-strip"]');
      expect(strip).not.toBeNull();
      expect(strip?.querySelector('h2')?.className).toContain('font-display');
      expect(strip?.querySelector('h2 app-guest-icon[name="help"] svg[aria-hidden="true"]')).not.toBeNull();
      expect(strip?.querySelector('i.pi-life-ring')).toBeNull();
      expect(strip?.textContent).toContain('Quên hoặc mất mã tra cứu?');
      expect(strip?.textContent).toContain('Tìm trong Email / SMS');
      expect(strip?.textContent).toContain('Xác nhận đặt phòng LuxeStay');
      const phraseStrong = Array.from(strip?.querySelectorAll('strong') ?? []).find(s =>
        s.textContent?.includes('Xác nhận đặt phòng LuxeStay')
      );
      expect(phraseStrong?.className).toContain('font-sans');
      expect(phraseStrong?.className).toContain('font-semibold');
      expect(phraseStrong?.className).not.toContain('font-mono');
      expect(strip?.textContent).toContain('VietQR');
      expect(strip?.textContent).toContain('1900');
      expect(strip?.querySelector('[data-testid="copy-email-phrase-btn"]')).not.toBeNull();
      const recoveryLoginLink = strip?.querySelector('[data-testid="lookup-login-recovery-link"]');
      expect(recoveryLoginLink?.getAttribute('href')).toContain('/auth/login');
      expect(recoveryLoginLink?.getAttribute('href')).toContain('portal=guest');
      expect(recoveryLoginLink?.getAttribute('href')).toContain('returnUrl=%2Fbooking%2Fprofile');
      const aiBtn = strip?.querySelector('[data-testid="lookup-ai-concierge-btn"]');
      expect(aiBtn).not.toBeNull();
      expect(aiBtn?.className).toContain('whitespace-nowrap');
      expect(strip?.querySelector('[data-testid="lookup-hotline-recovery-link"]')?.getAttribute('href')).toBe('tel:19006868');
    });

    it('should keep confirmed booking footer actions <= 4 and trigger AI concierge / copy email phrase in empty state (F10, F12)', async () => {
      // Confirmed view footer action count <= 4
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const copyBtn = Array.from(compiled.querySelectorAll('button')).find(b => b.textContent?.includes('Sao chép mã tra cứu'));
      const footerRow = copyBtn?.closest('.border-t');
      const footerActions = Array.from(footerRow?.querySelectorAll('button, a') ?? []);
      expect(footerActions.length).toBeLessThanOrEqual(4);

      // Empty state self-service recovery actions
      component.resetToSearch();
      fixture.detectChanges();

      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });
      const copyPhraseBtn = compiled.querySelector('[data-testid="copy-email-phrase-btn"]') as HTMLButtonElement | null;
      copyPhraseBtn?.click();
      expect(writeTextMock).toHaveBeenCalledWith('Xác nhận đặt phòng LuxeStay');
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.isEmailPhraseCopied()).toBe(true);

      // AI Concierge trigger forwards click to docked header button when present
      const fakeHeaderBtn = document.createElement('button');
      fakeHeaderBtn.setAttribute('data-testid', 'header-ai-concierge-btn');
      const clickSpy = vi.spyOn(fakeHeaderBtn, 'click');
      document.body.appendChild(fakeHeaderBtn);
      try {
        (compiled.querySelector('[data-testid="lookup-ai-concierge-btn"]') as HTMLButtonElement | null)?.click();
        expect(clickSpy).toHaveBeenCalledTimes(1);
      } finally {
        fakeHeaderBtn.remove();
      }
    });

    it('should configure Reschedule modal with z-[100], backdrop dismiss, stopPropagation on dialog card, Escape keydown, and disabled submit tokens (F8, F11)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.openRescheduleModal();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const backdrop = compiled.querySelector('[aria-labelledby="reschedule-modal-title"]') as HTMLElement | null;
      expect(backdrop).not.toBeNull();
      expect(backdrop?.className).toContain('z-[100]');
      expect(backdrop?.className).not.toContain('z-50');

      const dialogCard = backdrop?.firstElementChild as HTMLElement | null;
      expect(dialogCard).not.toBeNull();

      // Clicking inside dialog card must NOT close modal
      dialogCard?.click();
      fixture.detectChanges();
      expect(component.isRescheduleModalOpen()).toBe(true);

      // Clicking backdrop closes modal
      backdrop?.click();
      fixture.detectChanges();
      expect(component.isRescheduleModalOpen()).toBe(false);

      // Escape keydown closes modal
      component.openRescheduleModal();
      fixture.detectChanges();
      const reopenedBackdrop = compiled.querySelector('[aria-labelledby="reschedule-modal-title"]') as HTMLElement | null;
      reopenedBackdrop?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      expect(component.isRescheduleModalOpen()).toBe(false);

      // Submit button uses high-clarity disabled tokens
      component.openRescheduleModal();
      fixture.detectChanges();
      const submitRescheduleBtn = Array.from(compiled.querySelectorAll('button')).find(b =>
        b.textContent?.includes('Xem báo giá mới')
      );
      expect(submitRescheduleBtn?.className).toContain('disabled:bg-[var(--surface-subtle)]');
      expect(submitRescheduleBtn?.className).toContain('disabled:opacity-100');
      expect(submitRescheduleBtn?.className).not.toContain('disabled:opacity-50');
    });

    it('should provide radiogroup/radio ARIA roles, aria-checked state, and unified text-amber-500 active fill across all 5 review criteria (F8, F11)', () => {
      fixture.detectChanges();
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedOut', hasReviewed: false }));
      component.fetchBooking('tok-token-bbb');
      component.setReviewRating(4);
      component.reviewCleanliness.set(3);
      component.reviewLocation.set(5);
      component.reviewService.set(2);
      component.reviewValue.set(4);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const groups = [
        { label: 'Số sao', expectedChecked: '4 sao' },
        { label: 'Vệ sinh', expectedChecked: 'Vệ sinh 3 sao' },
        { label: 'Vị trí', expectedChecked: 'Vị trí 5 sao' },
        { label: 'Dịch vụ', expectedChecked: 'Dịch vụ 2 sao' },
        { label: 'Đáng giá tiền', expectedChecked: 'Đáng giá 4 sao' }
      ];

      for (const group of groups) {
        const rg = compiled.querySelector(`[role="radiogroup"][aria-label="${group.label}"]`);
        expect(rg).not.toBeNull();
        const radios = Array.from(rg?.querySelectorAll('button[role="radio"]') ?? []);
        expect(radios.length).toBe(5);
        for (const radio of radios) {
          const isChecked = radio.getAttribute('aria-label') === group.expectedChecked;
          expect(radio.getAttribute('aria-checked')).toBe(String(isChecked));
        }
        const filledStars = Array.from(rg?.querySelectorAll('i.pi-star-fill') ?? []);
        expect(filledStars.length).toBeGreaterThan(0);
        for (const icon of filledStars) {
          expect(icon.className).toContain('text-amber-500');
          expect(icon.className).not.toContain('text-emerald-500');
          expect(icon.className).not.toContain('text-rose-500');
        }
      }

      const reviewSubmitBtn = Array.from(compiled.querySelectorAll('button')).find(b =>
        b.textContent?.includes('Gửi đánh giá xác thực')
      );
      expect(reviewSubmitBtn?.className).toContain('disabled:bg-[var(--surface-subtle)]');
      expect(reviewSubmitBtn?.className).toContain('disabled:opacity-100');
      expect(reviewSubmitBtn?.className).not.toContain('disabled:opacity-50');
    });

    it('should consolidate cancellation policy and refund process into a single card without duplicate disclaimer (F12)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      component.fetchBooking('tok-token-bbb');
      component.isCancelModalOpen.set(true);
      component.cancelPreview.set({
        reservationId: 'res-222-bbb',
        confirmationCode: 'RES-B222',
        status: 'Confirmed',
        rentalType: 'Daily',
        startAtUtc: '2099-11-01T07:00:00Z',
        endAtUtc: '2099-11-02T05:00:00Z',
        totalAmount: 2000000,
        paidAmount: 2000000,
        depositRequired: 0,
        cancellationFee: 500000,
        refundableAmount: 1500000,
        pointsRedeemed: 0,
        pointsRefundable: 0,
        isFreeCancellation: false,
        hoursUntilCheckIn: 12,
        freeCancellationThresholdHours: 24,
        policyDescription: 'Hủy phòng muộn (trong vòng 24h). Áp dụng phí hủy 500.000 ₫.',
        canCancel: true
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const consolidatedCards = compiled.querySelectorAll('[data-testid="cancel-policy-refund-card"]');
      expect(consolidatedCards.length).toBe(1);
      expect(consolidatedCards[0].textContent).toContain('Chính sách hủy áp dụng:');
      expect(consolidatedCards[0].textContent).toContain('Quy trình hủy phòng & hoàn tiền:');
      expect(compiled.textContent).not.toContain('* Lưu ý: Khoản hoàn dự kiến sẽ được khách sạn đối soát');
      const cancelVerificationInput = compiled.querySelector('#cancel-verification-input');
      expect(cancelVerificationInput?.className).toContain('min-h-11');
    });

    it('should render skeleton loading state, standardized header actions without competing fills, and dd/MM/yyyy reschedule date preview (F2, F8, F14)', () => {
      const pending$ = new Subject<GuestBookingDetailDto>();
      mockBookingService.getBookingByToken.mockReturnValue(pending$);
      component.fetchBooking('tok-loading');
      fixture.detectChanges();

      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="status-loading-skeleton"]')).not.toBeNull();
      expect(compiled.querySelector('.border-4')).toBeNull();

      pending$.next({ ...sampleBookingB, rentalType: 'Daily', checkInDate: '2099-11-05', checkOutDate: '2099-11-07' });
      fixture.detectChanges();
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.bg-emerald-700')).toBeNull();
      expect(compiled.querySelector('.bg-slate-900')).toBeNull();

      component.openRescheduleModal();
      fixture.detectChanges();
      expect(compiled.querySelector('[data-testid="reschedule-checkin-date-preview"]')?.textContent).toContain('05/11/2099');
      expect(compiled.querySelector('[data-testid="reschedule-checkout-date-preview"]')?.textContent).toContain('07/11/2099');
      expect(compiled.querySelector('p-datepicker input#reschedule-checkin-date')).not.toBeNull();
      expect(compiled.querySelector('p-datepicker input#reschedule-checkout-date')).not.toBeNull();
      expect(compiled.querySelector('input[type="date"]')).toBeNull();
    });

    it('should restrict Voucher link to Confirmed/CheckedIn/CheckedOut, restyle VietQR ghost buttons, use 1px borders, and use font-display on loaded h1 (F2, F11, F15)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      fixture.detectChanges();

      let el = fixture.nativeElement as HTMLElement;
      const article = el.querySelector('article');
      expect(article?.className).not.toContain('border-2');
      const loadedH1 = article?.querySelector('h1');
      expect(loadedH1?.className).toContain('font-display');
      expect(loadedH1?.className).toContain('font-bold');

      // PendingPayment must NOT show duplicate Voucher link
      const voucherPending = Array.from(el.querySelectorAll('a')).find(a =>
        a.textContent?.includes('In phiếu xác nhận (Voucher)')
      );
      expect(voucherPending).toBeUndefined();

      // VietQR buttons: Tải mã QR primary, copy buttons neutral ghost (no bg-blue-50 / bg-amber-100)
      const hub = el.querySelector('[data-testid="pending-payment-hub"]');
      expect(hub?.querySelector('.border-2')).toBeNull();
      const downloadBtn = el.querySelector('[data-testid="vietqr-download-btn"]');
      expect(downloadBtn?.className).toContain('bg-[var(--brand-primary)]');
      const copyStkBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Sao chép STK'));
      const copyCkBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Sao chép nội dung CK'));
      expect(copyStkBtn?.className).toContain('bg-[var(--surface-card)]');
      expect(copyStkBtn?.className).not.toContain('bg-blue-50');
      expect(copyCkBtn?.className).toContain('bg-[var(--surface-card)]');
      expect(copyCkBtn?.className).not.toContain('bg-amber-100');

      // CheckedIn and CheckedOut show Voucher link
      for (const status of ['Confirmed', 'CheckedIn', 'CheckedOut'] as const) {
        component.booking.set({ ...sampleBookingB, status });
        fixture.detectChanges();
        el = fixture.nativeElement as HTMLElement;
        const voucherLink = Array.from(el.querySelectorAll('a')).find(a =>
          a.textContent?.includes('In phiếu xác nhận (Voucher)')
        );
        expect(voucherLink).toBeDefined();
      }
    });

    it('should auto-load booking from queryParams code/token on unified lookup route (F8)', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of({ get: () => null }),
              queryParamMap: of({
                keys: ['code'],
                get: (k: string) => (k === 'code' ? 'LS-2026-CODE' : null)
              })
            }
          }
        ]
      });

      const queryFixture = TestBed.createComponent(BookingStatusPage);
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingB));
      queryFixture.detectChanges();

      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('LS-2026-CODE');
      expect(queryFixture.componentInstance.booking()?.confirmationCode).toBe('RES-B222');
      queryFixture.destroy();
    });

    it('should render hourly reschedule select controls, dynamic deposit percent, and non-competing PendingPayment footer (F7, F8, F13)', () => {
      // Hourly reschedule modal uses styled 30-min time select & duration select (no raw input[type=time]/number) and dynamic deposit %
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        rentalType: 'Hourly',
        totalAmount: 1000000,
        depositRequired: 500000
      }));
      component.fetchBooking('tok-token-hourly');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const footer = compiled.querySelector('[data-testid="booking-status-footer"]');
      expect(footer).not.toBeNull();
      const boxedFooterButtons = Array.from(footer?.querySelectorAll('button, a') ?? []).filter(el =>
        el.classList.contains('bg-[var(--surface-card)]') || el.classList.contains('bg-[var(--brand-primary)]')
      );
      expect(boxedFooterButtons.length).toBeLessThanOrEqual(4);
      expect(boxedFooterButtons.length).toBe(1);
      expect(boxedFooterButtons[0].textContent).toContain('Sao chép mã tra cứu');

      component.openRescheduleModal();
      fixture.detectChanges();

      expect(compiled.querySelector('input[type="time"]')).toBeNull();
      expect(compiled.querySelector('#reschedule-hourly-hours[type="number"]')).toBeNull();
      const timeSelect = compiled.querySelector('select#reschedule-hourly-time') as HTMLSelectElement | null;
      const hoursSelect = compiled.querySelector('select#reschedule-hourly-hours') as HTMLSelectElement | null;
      expect(timeSelect).not.toBeNull();
      expect(timeSelect?.className).toContain('min-h-11');
      expect(Array.from(timeSelect?.querySelectorAll('option') ?? []).some(o => o.value === '14:30')).toBe(true);
      expect(hoursSelect).not.toBeNull();
      expect(hoursSelect?.className).toContain('min-h-11');
      expect(Array.from(hoursSelect?.querySelectorAll('option') ?? []).length).toBe(12);

      expect(compiled.querySelector('[data-testid="reschedule-policy-note"]')?.textContent).toContain('mức đặt cọc (50%)');

      // When depositRequired is 0, fallback to policy wording instead of hardcoded 30%
      component.booking.set({ ...sampleBookingB, status: 'Confirmed', depositRequired: 0, totalAmount: 600000 });
      fixture.detectChanges();
      expect(compiled.querySelector('[data-testid="reschedule-policy-note"]')?.textContent).toContain('mức đặt cọc theo chính sách cơ sở');
      expect(compiled.querySelector('[data-testid="reschedule-policy-note"]')?.textContent).not.toContain('(30%)');
    });

    it('collapses 4 sub-criteria star groups inside optional details disclosure and syncs unedited sub-ratings with overall rating (F17)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingB, status: 'CheckedOut', hasReviewed: false }));
      component.fetchBooking('tok-token-bbb');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const disclosure = compiled.querySelector('[data-testid="review-subcriteria-details"]') as HTMLDetailsElement | null;
      expect(disclosure).not.toBeNull();
      expect(disclosure?.open).toBe(false);
      expect(disclosure?.querySelector('summary')?.textContent).toContain('Chấm điểm chi tiết từng hạng mục (tùy chọn)');

      // Selecting overall 4 stars updates all unedited sub-ratings to 4
      component.setReviewRating(4);
      expect(component.reviewCleanliness()).toBe(4);
      expect(component.reviewLocation()).toBe(4);
      expect(component.reviewService()).toBe(4);
      expect(component.reviewValue()).toBe(4);

      // Editing cleanliness to 5 preserves 5 when overall changes to 3, while unedited criteria follow 3
      component.setSubRating('cleanliness', 5);
      component.setReviewRating(3);
      expect(component.reviewCleanliness()).toBe(5);
      expect(component.reviewLocation()).toBe(3);
      expect(component.reviewService()).toBe(3);
      expect(component.reviewValue()).toBe(3);
    });

    it('formats breakdown ISO dates to DD/MM/YYYY on screen and print sheet and renders unified "khách" guest count (Run-12 F14, F16)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        numberOfGuests: 3,
        breakdown: [
          { description: 'Tiền phòng đêm 2026-12-08', unitPrice: 750000, quantity: 1, amount: 750000 },
          { description: 'Tiền phòng đêm 2026-12-09', unitPrice: 750000, quantity: 1, amount: 750000 },
        ],
      }));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const screenArticleText = compiled.querySelector('article')?.textContent ?? '';
      const printSheetText = compiled.querySelector('.print-sheet')?.textContent ?? '';

      expect(screenArticleText).toContain('3 khách');
      expect(screenArticleText).not.toContain('3 người');
      expect(screenArticleText).toContain('Tiền phòng đêm 08/12/2026');
      expect(screenArticleText).toContain('Tiền phòng đêm 09/12/2026');
      expect(screenArticleText).not.toContain('2026-12-08');

      expect(printSheetText).toContain('3 khách');
      expect(printSheetText).toContain('Tiền phòng đêm 08/12/2026');
      expect(printSheetText).not.toContain('2026-12-08');
    });

    it('renders searchError alert as a flat borderless/shadowless tinted banner without inner bordered icon card (Run-13 F16)', () => {
      mockBookingService.getBookingByToken.mockReturnValue(throwError(() => ({ status: 404 })));
      component.booking.set(null);
      component.searchToken = 'LS-2026-DEMO';
      component.onSearch();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const banner = compiled.querySelector<HTMLElement>('[data-testid="status-search-error-banner"]');
      expect(banner).not.toBeNull();
      expect(banner?.getAttribute('role')).toBe('alert');
      expect(banner?.className).toContain('bg-[var(--status-danger-bg)]');
      expect(banner?.className).not.toContain('border');
      expect(banner?.className).not.toContain('shadow');
      expect(banner?.querySelector('.bg-\\[var\\(--surface-card\\)\\]')).toBeNull();
      expect(banner?.textContent).toContain('Không tìm thấy thông tin đặt phòng');
    });

    it('keeps payment instructions out of expired or settled pending bookings and restores them on a fresh hold', () => {
      const el = fixture.nativeElement as HTMLElement;
      const panel = () => el.querySelector('[data-testid="pending-payment-hub"]');
      fixture.detectChanges();
      mockBookingService.generateVietQr.mockClear();
      for (const changes of [
        { holdExpiresAtUtc: '2001-01-01T00:00:00Z' },
        { remainingBalance: 0, paidAmount: sampleBookingA.totalAmount }
      ]) {
        mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, ...changes }));
        component.fetchBooking(sampleBookingA.lookupToken);
        fixture.detectChanges();
        expect(panel()).toBeNull();
        expect(mockBookingService.generateVietQr).not.toHaveBeenCalled();
      }
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      component.fetchBooking(sampleBookingA.lookupToken);
      fixture.detectChanges();
      const outlook = () => panel()?.querySelector('[data-testid="status-payment-outlook"]')?.textContent;
      expect(outlook()).toContain('1.050.000 ₫');
      component.selectPaymentScope('full');
      fixture.detectChanges();
      expect(outlook()).toContain('0 ₫');
      expect(outlook()).not.toContain('1.050.000 ₫');
    });

    it('toggles status-payment-scope-selector between deposit (DATCOC) and full (THANHTOAN) when calling generateVietQr and aligns VNPay amount', () => {
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      mockBookingService.createVnpayPaymentUrl = vi.fn().mockReturnValue(of({
        paymentUrl: '',
        transactionRef: 'TXN-FULL'
      }));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const selector = compiled.querySelector('[data-testid="status-payment-scope-selector"]');
      expect(selector).not.toBeNull();
      expect(component.paymentScope()).toBe('deposit');
      expect(selector?.textContent).toContain('Đặt cọc giữ chỗ');
      expect(selector?.textContent).toMatch(/450[.,]000/);
      expect(selector?.textContent).toContain('Thanh toán toàn bộ 100%');
      expect(selector?.textContent).toMatch(/1[.,]500[.,]000/);

      expect(mockBookingService.generateVietQr).toHaveBeenLastCalledWith({
        amount: 450000,
        confirmationCode: 'RES-A111',
        reservationId: 'res-111-aaa',
        description: 'DATCOC RES-A111'
      });

      // Toggle to 100% full payment -> regenerates VietQR with full remainingBalance & THANHTOAN memo
      mockBookingService.generateVietQr.mockClear();
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?amount=1500000&des=THANHTOAN%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 1500000,
        description: 'THANHTOAN RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));

      compiled.querySelector<HTMLElement>('[data-testid="status-payment-scope-full"]')?.click();
      fixture.detectChanges();

      expect(component.paymentScope()).toBe('full');
      expect(mockBookingService.generateVietQr).toHaveBeenCalledTimes(1);
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 1500000,
        confirmationCode: 'RES-A111',
        reservationId: 'res-111-aaa',
        description: 'THANHTOAN RES-A111'
      });
      expect(compiled.textContent).toContain('THANHTOAN RES-A111');

      // VNPay redirect amount also aligns with full scope (1,500,000)
      component.payWithVnpay();
      expect(mockBookingService.createVnpayPaymentUrl).toHaveBeenCalledWith(
        'res-111-aaa',
        'RES-A111',
        expect.any(String),
        1500000
      );

      // Toggle back to deposit -> regenerates VietQR with deposit amount & DATCOC memo
      mockBookingService.generateVietQr.mockClear();
      compiled.querySelector<HTMLElement>('[data-testid="status-payment-scope-deposit"]')?.click();
      fixture.detectChanges();

      expect(component.paymentScope()).toBe('deposit');
      expect(mockBookingService.generateVietQr).toHaveBeenCalledTimes(1);
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 450000,
        confirmationCode: 'RES-A111',
        reservationId: 'res-111-aaa',
        description: 'DATCOC RES-A111'
      });
    });

    it('initializes paymentScope to full when detail.preferFullPayment is true or paymentScope=full queryParam is provided, and falls back to full when remaining deposit <= 0', () => {
      // 1. detail.preferFullPayment === true
      mockBookingService.generateVietQr.mockClear();
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        reservationId: 'res-prefer-full-1',
        confirmationCode: 'RES-FULL1',
        preferFullPayment: true
      }));
      component.fetchBooking('tok-prefer-full-1');
      fixture.detectChanges();

      expect(component.paymentScope()).toBe('full');
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 1500000,
        confirmationCode: 'RES-FULL1',
        reservationId: 'res-prefer-full-1',
        description: 'THANHTOAN RES-FULL1'
      });

      // 2. Remaining deposit <= 0 falls back to full and hides selector
      mockBookingService.generateVietQr.mockClear();
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        reservationId: 'res-no-dep-1',
        confirmationCode: 'RES-NODEP1',
        depositRequired: 0,
        remainingBalance: 800000,
        totalAmount: 800000,
        preferFullPayment: false
      }));
      component.fetchBooking('tok-no-dep-1');
      fixture.detectChanges();

      expect(component.paymentScope()).toBe('full');
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="status-payment-scope-selector"]')).toBeNull();
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 800000,
        confirmationCode: 'RES-NODEP1',
        reservationId: 'res-no-dep-1',
        description: 'THANHTOAN RES-NODEP1'
      });

      // 3. queryParamMap paymentScope=full initializes full even when detail.preferFullPayment is false
      TestBed.resetTestingModule();
      mockBookingService.generateVietQr.mockClear();
      mockBookingService.getBookingByToken.mockReturnValue(of({
        ...sampleBookingA,
        reservationId: 'res-qp-full-1',
        confirmationCode: 'RES-QPFULL',
        preferFullPayment: false
      }));
      TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of({ get: (k: string) => (k === 'token' ? 'tok-qp-full' : null) }),
              queryParamMap: of({
                keys: ['paymentScope'],
                get: (k: string) => (k === 'paymentScope' ? 'full' : null)
              })
            }
          }
        ]
      });

      const qpFixture = TestBed.createComponent(BookingStatusPage);
      qpFixture.detectChanges();
      expect(qpFixture.componentInstance.paymentScope()).toBe('full');
      expect(mockBookingService.generateVietQr).toHaveBeenCalledWith({
        amount: 1500000,
        confirmationCode: 'RES-QPFULL',
        reservationId: 'res-qp-full-1',
        description: 'THANHTOAN RES-QPFULL'
      });
      qpFixture.destroy();
    });

    it('does not bill the original total again when the balance reaches zero before the booking status updates', () => {
      const settled = { ...sampleBookingA, remainingBalance: 0, paidAmount: sampleBookingA.totalAmount };
      component.booking.set(settled);
      mockBookingService.generateVietQr.mockClear();
      component.loadVietQr(settled);
      expect(component.getSelectedTargetAmount(settled)).toBe(0);
      expect(mockBookingService.generateVietQr).not.toHaveBeenCalled();
      expect(component.vietQr()).toBeNull();
      expect(component.isVietQrLoading()).toBe(false);
      expect(component.vietQrError()).toContain('số dư');
    });

    it('does not suggest transferring the full booking price while the QR amount is pending or unavailable', () => {
      const pendingQr = new Subject<never>();
      mockBookingService.getBookingByToken.mockReturnValue(of({ ...sampleBookingA, preferFullPayment: true }));
      mockBookingService.generateVietQr.mockReturnValue(pendingQr);
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Vui lòng chờ mã QR');
      expect(compiled.textContent).not.toMatch(/Số tiền:\s*1[.,]500[.,]000 ₫/);
      expect(compiled.textContent).not.toContain('CK: THANHTOAN RES-A111');

      pendingQr.error({ status: 503 });
      fixture.detectChanges();
      expect(compiled.querySelector('[data-testid="vietqr-retry-btn"]')).not.toBeNull();
      expect(compiled.textContent).not.toContain('Vui lòng chờ mã QR');
      expect(compiled.textContent).not.toMatch(/Số tiền:\s*1[.,]500[.,]000 ₫/);
      expect(compiled.textContent).not.toContain('CK: THANHTOAN RES-A111');
    });

    it('renders Staging Demo Override amount and info pill only when isDemoOverride is true, and zero demo text in Production', () => {
      // Case 1: Demo Override ON (deposit scope)
      mockBookingService.getBookingByToken.mockReturnValue(of(sampleBookingA));
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?amount=2000&des=DATCOC%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 2000,
        targetAmount: 450000,
        isDemoOverride: true,
        description: 'DATCOC RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      component.fetchBooking('tok-token-aaa');
      fixture.detectChanges();

      let compiled = fixture.nativeElement as HTMLElement;
      let demoPill = compiled.querySelector('[data-testid="vietqr-demo-override-pill"]');
      expect(demoPill).not.toBeNull();
      expect(compiled.textContent).toMatch(/Số tiền quét thử \(Demo\):\s*2[.,]000 ₫/);
      expect(demoPill?.textContent?.replace(/\s+/g, ' ')).toMatch(
        /Ghi nhận mô phỏng: 450[.,]000 ₫ \(tiền cọc\)\. Còn lại sau khi xác nhận: 1[.,]050[.,]000 ₫/
      );

      // Toggle to full scope under Demo Override -> updates pill to (100% đơn) & 1.500.000 ₫
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?amount=2000&des=THANHTOAN%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 2000,
        targetAmount: 1500000,
        isDemoOverride: true,
        description: 'THANHTOAN RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      compiled.querySelector<HTMLElement>('[data-testid="status-payment-scope-full"]')?.click();
      fixture.detectChanges();

      demoPill = compiled.querySelector('[data-testid="vietqr-demo-override-pill"]');
      expect(demoPill?.textContent?.replace(/\s+/g, ' ')).toMatch(
        /Ghi nhận mô phỏng: 1[.,]500[.,]000 ₫ \(100% đơn\)\. Còn lại sau khi xác nhận: 0 ₫/
      );

      // Case 2: Production mode (isDemoOverride: false) -> normal amount & ZERO demo text
      mockBookingService.generateVietQr.mockReturnValue(of({
        qrImageUrl: 'https://qr.sepay.vn/img?amount=450000&des=DATCOC%20RES-A111',
        bankBin: '970422',
        bankName: 'MB Bank',
        accountNumber: '0345678910',
        accountName: 'HOTEL SAAS',
        amount: 450000,
        targetAmount: 450000,
        isDemoOverride: false,
        description: 'DATCOC RES-A111',
        confirmationCode: 'RES-A111',
        quickPayDeepLink: 'vietqr://pay'
      }));
      compiled.querySelector<HTMLElement>('[data-testid="status-payment-scope-deposit"]')?.click();
      fixture.detectChanges();

      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="vietqr-demo-override-pill"]')).toBeNull();
      expect(compiled.querySelector('[data-testid="vietqr-demo-amount"]')).toBeNull();
      expect(compiled.textContent).not.toContain('Số tiền quét thử (Demo)');
      expect(compiled.textContent).not.toContain('Ghi nhận mô phỏng');
      expect(compiled.textContent).toMatch(/Số tiền:\s*450[.,]000 ₫/);
    });
  });
});
});
