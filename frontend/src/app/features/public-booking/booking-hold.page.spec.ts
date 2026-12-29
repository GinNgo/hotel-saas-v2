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
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingHoldPageComponent, BookingHoldPage } from './booking-hold.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { GuestAccountService } from '../../core/services/guest-account.service';
import { PublicPropertyDto, GuestBookingDetailDto, GuestHoldDto } from '../../core/models/public-booking.model';
import { QuoteDto } from '../../core/models/reservation.model';
import { FormFieldComponent, FormControlDirective } from '../../shared/components/form-field/form-field.component';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('BookingHoldPageComponent (T01 — Giữ phòng, hết hạn và thử lại an toàn)', () => {
  let fixture: ComponentFixture<BookingHoldPageComponent>;
  let component: BookingHoldPageComponent;
  let mockBookingService: any;
  let mockAlertService: any;
  let mockRouter: any;

  const sampleProperty = {
    propertyId: 'prop-dalat-1',
    tenantId: 'tenant-1',
    tenantBrandName: 'LuxeStay Collection',
    name: 'Khách sạn LuxeStay Đà Lạt',
    slug: 'luxestay-da-lat',
    code: 'LSD01',
    propertyType: 'Hotel' as any,
    allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
    addressLine: '12 Hoàng Hoa Thám',
    wardName: 'Phường 10',
    provinceName: 'Lâm Đồng',
    provinceCode: 'VN-35',
    thumbnailUrl: '/images/prop.jpg',
    galleryUrls: ['/images/prop.jpg'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    allowDailyBooking: true,
    allowHourlyBooking: true,
    allowOvernightBooking: true,
    availableRoomTypes: []
  } as unknown as PublicPropertyDto;

  const sampleQuote: QuoteDto = {
    propertyId: 'prop-dalat-1',
    roomTypeId: 'rt-deluxe-1',
    roomTypeName: 'Phòng Deluxe Hướng Núi',
    rentalType: 'Daily',
    totalAmount: 1500000,
    currency: 'VND',
    expiresAtUtc: '2099-12-31T23:59:59Z',
    breakdown: [
      { description: 'Tiền phòng 2 đêm', unitPrice: 750000, quantity: 2, amount: 1500000 }
    ],
    appliedPolicies: {
      maxHourlyHours: 6,
      bufferMinutes: 30,
      checkInTime: '14:00' as any,
      checkOutTime: '12:00' as any
    }
  };

  const sampleBookingDetail: GuestBookingDetailDto = {
    reservationId: 'res-abc-001',
    confirmationCode: 'HOLD-001',
    lookupToken: 'tok-hold-abc-123',
    propertyId: 'prop-dalat-1',
    propertyName: 'Khách sạn LuxeStay Đà Lạt',
    propertyAddress: '12 Hoàng Hoa Thám',
    roomTypeName: 'Phòng Deluxe Hướng Núi',
    rentalType: 'Daily',
    startAtUtc: '2099-10-20T07:00:00Z',
    endAtUtc: '2099-10-22T05:00:00Z',
    numberOfGuests: 2,
    totalAmount: 1500000,
    depositRequired: 450000,
    paidAmount: 0,
    remainingBalance: 1500000,
    isFullyPaid: false,
    status: 'PendingPayment',
    maskedGuestName: 'Ng*** H***',
    maskedGuestEmail: 'h***@example.com',
    holdExpiresAtUtc: '2099-10-20T07:15:00Z',
    secondsRemaining: 900,
    createdAtUtc: '2099-10-20T07:00:00Z',
    breakdown: []
  };

  beforeEach(async () => {
    mockBookingService = {
      getPropertyBySlug: vi.fn().mockReturnValue(of(sampleProperty)),
      calculateQuote: vi.fn().mockReturnValue(of(sampleQuote)),
      createHold: vi.fn().mockReturnValue(of({
        reservationId: 'res-abc-001',
        lookupToken: 'tok-hold-abc-123',
        propertyName: sampleProperty.name,
        roomTypeName: sampleQuote.roomTypeName,
        totalAmount: 1500000,
        depositRequired: 450000,
        holdExpiresAtUtc: '2099-10-20T07:15:00Z',
        secondsRemaining: 900,
        status: 'PendingPayment'
      } as GuestHoldDto)),
      getBookingByToken: vi.fn().mockReturnValue(of(sampleBookingDetail)),
      extendHold: vi.fn().mockReturnValue(of({
        ...sampleBookingDetail,
        holdExpiresAtUtc: '2099-10-20T07:20:00Z',
        holdExtensionCount: 1,
        canExtendHold: false
      }))
    };

    mockAlertService = {
      error: vi.fn(),
      success: vi.fn(),
      info: vi.fn(),
      warning: vi.fn()
    };

    mockRouter = {
      navigate: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent, FormFieldComponent, FormControlDirective],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams: {
                propertySlug: 'luxestay-da-lat',
                roomTypeId: 'rt-deluxe-1',
                rentalType: 'Daily',
                checkInDate: '2099-10-20',
                checkOutDate: '2099-10-22',
                guests: 2
              },
              paramMap: {
                get: vi.fn().mockReturnValue(null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BookingHoldPageComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  function fillValidContactForm(): void {
    component.property.set(sampleProperty);
    component.quote.set(sampleQuote);
    component.guestName = 'Nguyễn Văn Hoàng';
    component.guestPhone = '0912345678';
    component.guestEmail = 'hoang.nguyen@example.com';
    component.verifiedFirebaseIdToken.set('mock-firebase-token');
  }

  // 1. Form validation: không gọi API khi thiếu thông tin, focus field lỗi, KHÔNG hiển thị Toast (chỉ inline validation)
  it('1. should not call createHold API when contact form is invalid and focus the first invalid field without toast', () => {
    component.property.set(sampleProperty);
    component.quote.set(sampleQuote);
    component.guestName = '';
    component.guestPhone = '';
    component.guestEmail = '';

    component.confirmBooking();

    expect(mockBookingService.createHold).not.toHaveBeenCalled();
    // Không dùng popup lỗi lớn từ alertService
    expect(mockAlertService.error).not.toHaveBeenCalled();
    // Không dùng Toast cho lỗi form validation thông thường (tránh che Header/Navigation)
    expect(component.toast()).toBeNull();
    // Lỗi hiển thị inline ngay dưới từng input
    expect(component.fieldError('name', true)).toBe('Vui lòng nhập họ và tên.');
    expect(component.fieldError('phone', true)).toBe('Vui lòng nhập số điện thoại.');
    expect(mockRouter.navigate).not.toHaveBeenCalled();

    // Xóa trạng thái lỗi khi dữ liệu đã hợp lệ
    component.guestName = 'Nguyễn Văn Hoàng';
    expect(component.fieldError('name', true)).toBe('');
    component.guestPhone = '0912345678';
    expect(component.fieldError('phone', true)).toBe('');
  });

  // 1a. Toast chỉ dùng cho sự cố hệ thống/API, có nút đóng và tự ẩn
  it('1a. should use toast only for system/API errors, allow dismissing manually', () => {
    component.showToast('Lỗi kết nối máy chủ', 'Không thể kết nối đến máy chủ. Vui lòng thử lại.', 'error');
    expect(component.toast()).toBeTruthy();
    expect(component.toast()?.title).toBe('Lỗi kết nối máy chủ');
    expect(component.toast()?.type).toBe('error');

    component.dismissToast();
    expect(component.toast()).toBeNull();
  });

  // 1b. Validation số điện thoại: hỗ trợ VN mobile, số quốc tế hợp lệ, từ chối số sai cấu trúc
  it('1b. should validate phone numbers according to hotel business rules (VN domestic, intl format, reject malformed)', () => {
    // 1. Số điện thoại di động Việt Nam hợp lệ (0xxxxxxxxx và +84xxxxxxxxx)
    component.guestPhone = '0912345678';
    expect(component.fieldError('phone', true)).toBe('');
    expect(component.isValidPhoneNumber('0912345678')).toBe(true);

    component.guestPhone = '+84912345678';
    expect(component.fieldError('phone', true)).toBe('');
    expect(component.isValidPhoneNumber('+84912345678')).toBe(true);

    component.guestPhone = '0387654321';
    expect(component.fieldError('phone', true)).toBe('');
    component.guestPhone = '0701234567';
    expect(component.fieldError('phone', true)).toBe('');
    component.guestPhone = '0812345678';
    expect(component.fieldError('phone', true)).toBe('');
    component.guestPhone = '0581234567';
    expect(component.fieldError('phone', true)).toBe('');

    // Cho phép định dạng có dấu cách / gạch nối ngăn cách thông thường
    expect(component.isValidPhoneNumber('0912 345 678')).toBe(true);
    expect(component.isValidPhoneNumber('+84 912 345 678')).toBe(true);

    // 2. Định dạng quốc tế hợp lệ cho khách quốc tế đặt phòng (E.164: +1, +81, +44,...)
    component.guestPhone = '+14155552671';
    expect(component.fieldError('phone', true)).toBe('');
    expect(component.isValidPhoneNumber('+14155552671')).toBe(true);

    component.guestPhone = '+819012345678';
    expect(component.fieldError('phone', true)).toBe('');
    expect(component.isValidPhoneNumber('+819012345678')).toBe(true);

    component.guestPhone = '+442071838750';
    expect(component.fieldError('phone', true)).toBe('');
    expect(component.isValidPhoneNumber('+442071838750')).toBe(true);

    // 3. Từ chối chuỗi chỉ đủ số lượng nhưng sai cấu trúc
    component.guestPhone = '23456354367';
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('23456354367')).toBe(false);

    // 4. Từ chối chuỗi chứa ký tự chữ cái
    component.guestPhone = 'abc1234567';
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('abc1234567')).toBe(false);

    // 5. Từ chối số quá ngắn
    component.guestPhone = '09123';
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('09123')).toBe(false);

    // 6. Số quốc tế sai quy tắc: không suy đoán mọi số có dấu + đều hợp lệ
    component.guestPhone = '+012345678'; // Mã quốc gia không được bắt đầu bằng 0
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('+012345678')).toBe(false);

    component.guestPhone = '+84123456789012'; // +84 nhưng sai cấu trúc di động VN
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('+84123456789012')).toBe(false);

    component.guestPhone = '+123'; // Quá ngắn
    expect(component.fieldError('phone', true)).toContain('Số điện thoại không hợp lệ.');
    expect(component.isValidPhoneNumber('+123')).toBe(false);

    // 7. Để trống: hiển thị lỗi bắt buộc
    component.guestPhone = '';
    expect(component.fieldError('phone', true)).toBe('Vui lòng nhập số điện thoại.');

    // 8. Khi số điện thoại không hợp lệ, submit không gọi createHold và không tạo Toast
    fillValidContactForm();
    component.guestPhone = '23456354367';
    component.confirmBooking();
    expect(mockBookingService.createHold).not.toHaveBeenCalled();
    expect(component.toast()).toBeNull();

    // 9. Xóa lỗi khi dữ liệu được sửa lại hợp lệ
    component.guestPhone = '0912345678';
    expect(component.fieldError('phone', true)).toBe('');
  });

  // 1c. Kiểm tra xem có phải là email hợp lệ hay không
  it('1c. should strictly validate email format', () => {
    component.guestEmail = 'invalid-email';
    expect(component.fieldError('email', true)).toBe('Vui lòng nhập email hợp lệ.');

    component.guestEmail = 'user@';
    expect(component.fieldError('email', true)).toBe('Vui lòng nhập email hợp lệ.');

    component.guestEmail = 'user@domain';
    expect(component.fieldError('email', true)).toBe('Vui lòng nhập email hợp lệ.');

    component.guestEmail = 'user@domain.';
    expect(component.fieldError('email', true)).toBe('Vui lòng nhập email hợp lệ.');

    component.guestEmail = 'user@domain.c';
    expect(component.fieldError('email', true)).toBe('Vui lòng nhập email hợp lệ.');

    // Email hợp lệ
    component.guestEmail = 'tan.tran@hotelsaas.vn';
    expect(component.fieldError('email', true)).toBe('');

    component.guestEmail = 'guest.booking+01@gmail.com';
    expect(component.fieldError('email', true)).toBe('');
  });

  // 2. Chặn concurrent submissions (double click)
  it('2. should prevent double-click submissions and only send one in-flight request', () => {
    fillValidContactForm();
    const holdSubject = new Subject<GuestHoldDto>();
    mockBookingService.createHold.mockReturnValue(holdSubject);

    // Click lần 1
    component.confirmBooking();
    expect(component.isSubmitting()).toBe(true);
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);

    // Click lần 2 khi request 1 đang chạy
    component.confirmBooking();
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);

    // Hoàn tất request 1 — chuyển thẳng sang trang trạng thái VietQR (/booking/status/:token) và lưu holdDetail
    holdSubject.next({ lookupToken: 'tok-hold-abc-123' } as any);
    expect(component.isSubmitting()).toBe(false);
    expect(component.holdDetail()?.lookupToken).toBe('tok-hold-abc-123');
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/booking/status', 'tok-hold-abc-123'], {
      queryParams: { paymentMethod: 'VietQR', paymentScope: 'deposit' }
    });
  });

  // 3. Retry cùng payload tái sử dụng idempotency key, thông báo kết nối chuẩn, không trùng lặp
  it('3. should reuse the same idempotency key when retrying the identical payload intent and keep form intact', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(throwError(() => new Error('Failed to fetch')));

    // Lần 1: Lỗi mạng
    component.confirmBooking();
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);
    const key1 = mockBookingService.createHold.mock.calls[0][0].idempotencyKey;
    expect(key1).toBeTruthy();
    expect(component.isSubmitting()).toBe(false);
    expect(component.toast()).toBeNull(); // Không phát sinh Toast trùng lặp

    // Nội dung thông báo lỗi hệ thống theo chuẩn FIX 01
    expect(component.holdError()?.title).toBe('Không thể kết nối máy chủ');
    expect(component.holdError()?.message).toBe('Chưa xác định được kết quả giữ phòng. Vui lòng kiểm tra kết nối rồi thử lại.');
    expect(component.holdError()?.note).toBe('Thông tin đã nhập vẫn được giữ lại.');
    expect(component.holdError()?.isRetryable).toBe(true);

    // Render kiểm tra DOM giao diện inline error panel
    expect(component.holdError()?.message).not.toContain('Failed to fetch');

    // Nút đóng thông báo hoạt động
    component.clearHoldError();
    expect(component.holdError()).toBeNull();

    // Giữ nguyên thông tin form khi gặp lỗi
    expect(component.guestName).toBe('Nguyễn Văn Hoàng');
    expect(component.guestPhone).toBe('0912345678');
    expect(component.guestEmail).toBe('hoang.nguyen@example.com');

    // Lần 2: Thử lại với cùng thông tin (retry) giữ nguyên Idempotency-Key
    component.confirmBooking();
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(2);
    const key2 = mockBookingService.createHold.mock.calls[1][0].idempotencyKey;
    expect(key2).toBe(key1);
    expect(component.toast()).toBeNull();
  });

  // 3b. Phân biệt lỗi HTTP 500 và hiển thị thông báo thân thiện có thể thử lại
  it('3b. should differentiate HTTP 500 error and provide friendly retryable message', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(throwError(() => ({ status: 500 })));

    component.confirmBooking();
    expect(component.holdError()?.type).toBe('server');
    expect(component.holdError()?.title).toBe('Hệ thống tạm thời gián đoạn');
    expect(component.holdError()?.message).toContain('Máy chủ đang gặp sự cố');
    expect(component.holdError()?.isRetryable).toBe(true);
    expect(component.toast()).toBeNull();
  });

  // 3c. Phân biệt lỗi nghiệp vụ HTTP 409 (Conflict) và không cho retry vô nghĩa
  it('3c. should differentiate HTTP 409 conflict and not expose technical trace', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(throwError(() => ({ status: 409, error: { message: 'Phòng đã được giữ bởi khách khác.' } })));

    component.confirmBooking();
    expect(component.holdError()?.type).toBe('business');
    expect(component.holdError()?.title).toBe('Phòng không còn khả dụng');
    expect(component.holdError()?.message).toBe('Phòng đã được giữ bởi khách khác.');
    expect(component.holdError()?.isRetryable).toBe(false);
    expect(component.toast()).toBeNull();
  });

  // 3d. Phân biệt lỗi nghiệp vụ HTTP 400 (Bad Request)
  it('3d. should differentiate HTTP 400 bad request without technical stack trace', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(throwError(() => ({ status: 400, error: { message: 'Thời gian lưu trú không hợp lệ.' } })));

    component.confirmBooking();
    expect(component.holdError()?.type).toBe('business');
    expect(component.holdError()?.title).toBe('Thông tin chưa hợp lệ');
    expect(component.holdError()?.message).toBe('Thời gian lưu trú không hợp lệ.');
    expect(component.holdError()?.isRetryable).toBe(false);
    expect(component.toast()).toBeNull();
  });

  // 4. Payload thay đổi phải sinh idempotency key mới
  it('4. should generate a new idempotency key when the payload changes', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(throwError(() => new Error('Conflict')));

    component.confirmBooking();
    const key1 = mockBookingService.createHold.mock.calls[0][0].idempotencyKey;

    // Khách hàng sửa lại tên
    component.guestName = 'Trần Văn Khác';
    component.confirmBooking();
    const key2 = mockBookingService.createHold.mock.calls[1][0].idempotencyKey;

    expect(key2).not.toBe(key1);
  });

  // 5. Quote hết hạn không thể tạo Hold
  it('5. should reject hold creation when quote has expired and display informative error', () => {
    fillValidContactForm();
    component.quote.set({
      ...sampleQuote,
      expiresAtUtc: '2020-01-01T00:00:00Z'
    });

    component.confirmBooking();

    expect(mockBookingService.createHold).not.toHaveBeenCalled();
    expect(mockRouter.navigate).not.toHaveBeenCalled();
    expect(component.error()).toContain('hết hiệu lực');
    expect(component.holdError()?.type).toBe('expired');
    expect(component.isQuoteExpired()).toBe(true);
    expect(component.toast()).toBeNull();
  });

  // 6. Response thiếu lookupToken không tạo success giả
  it('6. should reject hold response and display error when lookupToken is missing', () => {
    fillValidContactForm();
    mockBookingService.createHold.mockReturnValue(of({
      reservationId: 'res-abc-001',
      lookupToken: '',
      propertyName: sampleProperty.name
    } as any));

    component.confirmBooking();

    expect(mockRouter.navigate).not.toHaveBeenCalled();
    expect(component.holdError()?.title).toBe('Chưa thể xác nhận giữ phòng');
    expect(component.booking()).toBeNull();
    expect(component.toast()).toBeNull();
  });

  // 7. Refresh URL có token chỉ tải hold, không tạo hold mới
  it('7. should only load existing booking by token on refresh and never invoke createHold', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'token' ? 'tok-reloaded-777' : null)
              },
              queryParams: {}
            }
          }
        }
      ]
    });

    const refreshedFixture = TestBed.createComponent(BookingHoldPageComponent);
    const refreshedComp = refreshedFixture.componentInstance;
    refreshedComp.ngOnInit();

    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-reloaded-777');
    expect(mockBookingService.createHold).not.toHaveBeenCalled();
    expect(mockBookingService.calculateQuote).not.toHaveBeenCalled();
    expect(refreshedComp.booking()).toEqual(sampleBookingDetail);
  });

  // 8. Countdown tính theo deadline chính xác, không âm/NaN
  it('8. should calculate countdown based on deadline and safely handle zero, negative or NaN values', () => {
    expect(component.formatCountdown(125)).toBe('02:05');
    expect(component.formatCountdown(600)).toBe('10:00');
    expect(component.formatCountdown(0)).toBe('00:00');
    expect(component.formatCountdown(-15)).toBe('00:00');
    expect(component.formatCountdown(NaN)).toBe('00:00');

    // Khởi tạo countdown với deadline hợp lệ trong tương lai
    const futureDate = new Date(Date.now() + 180000).toISOString(); // +3 phút
    component.startHoldCountdown(futureDate, 'PendingPayment');
    expect(component.secondsRemaining()).toBeGreaterThan(170);
    expect(component.isExpired()).toBe(false);

    // Với deadline quá hạn
    const pastDate = new Date(Date.now() - 5000).toISOString();
    component.startHoldCountdown(pastDate, 'PendingPayment');
    expect(component.secondsRemaining()).toBe(0);
    expect(component.isExpired()).toBe(true);
  });

  // 9. Tab nền: visibilitychange tính lại thời gian theo clock thực
  it('9. should recalculate remaining time against real clock upon visibilitychange', () => {
    component.ngOnInit();
    const baseNow = Date.now();
    const futureDate = new Date(baseNow + 120000).toISOString(); // +120s
    component.booking.set({
      ...sampleBookingDetail,
      holdExpiresAtUtc: futureDate,
      status: 'PendingPayment'
    });

    component.startHoldCountdown(futureDate, 'PendingPayment');
    const initialSeconds = component.secondsRemaining();
    expect(initialSeconds).toBeGreaterThan(115);

    // Giả lập đồng hồ trôi qua 30 giây trong khi tab chạy ngầm
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(baseNow + 30000);

    // Kích hoạt visibilitychange khi tab active trở lại
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    const EvtClass = (document.defaultView && document.defaultView.Event) ? document.defaultView.Event : Event;
    document.dispatchEvent(new EvtClass('visibilitychange'));

    expect(component.secondsRemaining()).toBeLessThanOrEqual(initialSeconds - 29);
    nowSpy.mockRestore();
  });

  // 10. Server báo Expired không bị ghi đè bởi timer
  it('10. should respect server Expired status and not overwrite it with a future timer', () => {
    const futureDate = new Date(Date.now() + 600000).toISOString(); // +10 phút
    component.booking.set({
      ...sampleBookingDetail,
      holdExpiresAtUtc: futureDate,
      status: 'Expired'
    });

    component.startHoldCountdown(futureDate, 'Expired');

    expect(component.isExpired()).toBe(true);
    expect(component.secondsRemaining()).toBe(0);
    expect(component.remainingSeconds()).toBe(0);
  });

  it('blocks a missing total on hold preview and accepts a valid zero on retry', () => {
    mockBookingService.calculateQuote.mockReturnValueOnce(of({ ...sampleQuote, totalAmount: undefined }));
    component.loadPreview();
    expect(component.loading()).toBe(false);
    expect(component.quote()).toBeNull();
    expect(component.error()).toContain('Chưa có tổng tiền');
    mockBookingService.calculateQuote.mockReturnValueOnce(of({ ...sampleQuote, totalAmount: 0, depositRequired: 0 }));
    component.loadPreview();
    expect(component.quote()?.totalAmount).toBe(0);
    expect(component.error()).toBe('');
  });

  it('waits for the current promotion before submitting and ignores late failures after a refresh', () => {
    const pending = new Subject<QuoteDto>();
    component.loadPreview();
    fillValidContactForm();
    component.promoCodeInput.set('SUMMER');
    mockBookingService.calculateQuote.mockReturnValueOnce(pending);
    component.applyPromoCode();
    component.confirmBooking();
    expect(component.isApplyingPromo()).toBe(true);
    expect(mockBookingService.createHold).not.toHaveBeenCalled();
    component.loadPreview();
    pending.error(new Error('old quote'));
    expect(component.isApplyingPromo()).toBe(false);
    expect(component.promoError()).toBe('');
    expect(component.quote()?.totalAmount).toBe(sampleQuote.totalAmount);
  });

  it('retains the quoted total and applied code if repricing returns invalid data', () => {
    component.loadPreview();
    const previous = component.quote();
    component.promoCodeInput.set('NEW');
    mockBookingService.calculateQuote.mockReturnValueOnce(of({ ...sampleQuote, totalAmount: -1, promoCode: 'NEW' }));
    component.applyPromoCode();
    expect(component.isApplyingPromo()).toBe(false);
    expect(component.appliedPromoCode()).not.toBe('NEW');
    expect(component.quote()).toBe(previous);
    expect(component.promoError()).toContain('Chưa có tổng tiền mới');
  });

  it('prefers the selected room, skips broken photos, and labels assigned illustrations', () => {
    component.quote.set(sampleQuote);
    component.property.set({
      ...sampleProperty, hasRoomGallery: true, thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
      availableRoomTypes: [
        { roomTypeId: 'other', images: ['/images/standard-twin-heritage.png'] },
        { roomTypeId: component.roomTypeId(), images: ['/images/deluxe-double-pine.png', '/uploads/my-room.webp'] }
      ] as PublicPropertyDto['availableRoomTypes']
    });
    expect(component.stayImage()).toBe('/uploads/my-room.webp');
    component.skipImage('/uploads/my-room.webp');
    expect(component.stayImage()).toBe('/images/deluxe-double-pine.webp');
    expect(component.isIllustration(component.stayImage())).toBe(true);
  });

  it('loads a room-specific photo when staging only provides a combined gallery and ignores stale responses', () => {
    const first = new Subject<unknown[]>();
    const rooms = [
      { id: 'other', imageUrl: '/uploads/other.jpg' },
      { id: 'rt-deluxe-1', imageUrl: '/uploads/deluxe.jpg' }
    ];
    mockBookingService.getPropertyBySlug.mockReturnValue(of({
      ...sampleProperty, hasRoomGallery: true, galleryUrls: ['/uploads/other.jpg']
    }));
    mockBookingService.getRoomTypes = vi.fn().mockReturnValueOnce(first)
      .mockReturnValueOnce(of(rooms)).mockReturnValueOnce(throwError(() => new Error('offline')));
    component.loadPreview();
    expect(component.quote()).toEqual(sampleQuote);
    expect(component.stayImage()).toBe('');
    component.loadPreview();
    expect(component.stayImage()).toBe('/uploads/deluxe.jpg');
    first.next([{ id: 'rt-deluxe-1', imageUrl: '/uploads/old.jpg' }]);
    expect(component.stayImage()).toBe('/uploads/deluxe.jpg');
    component.loadPreview();
    expect(component.stayImage()).toBe('');
    expect(component.quote()).toEqual(sampleQuote);
  });

  it('retains the applied code and totals on failed removal, then clears both on success', () => {
    component.loadPreview();
    component.promoCodeInput.set('save');
    const discounted = { ...sampleQuote, totalAmount: 1200000, promoCode: 'SAVE', promoDiscountAmount: 300000 };
    mockBookingService.calculateQuote.mockReturnValueOnce(of(discounted));
    component.applyPromoCode();
    const pending = new Subject<QuoteDto>();
    mockBookingService.calculateQuote.mockReturnValueOnce(pending);
    component.clearPromoCode();
    expect(component.isApplyingPromo()).toBe(true);
    expect(component.appliedPromoCode()).toBe('SAVE');
    pending.error(new Error('offline'));
    expect(component.appliedPromoCode()).toBe('SAVE');
    expect(component.quote()).toBe(discounted);
    expect(component.promoError()).toContain('giữ nguyên');
    component.clearPromoCode();
    expect(component.quote()).toEqual(sampleQuote);
    expect(component.promoCodeInput()).toBe('');
    expect(component.appliedPromoCode()).toBeNull();
    expect(component.stayQueryParams()['promoCode']).toBeUndefined();
  });

  it('requires server confirmation before replacing an applied code', () => {
    component.loadPreview();
    component.promoCodeInput.set('OLD');
    mockBookingService.calculateQuote.mockReturnValueOnce(of({ ...sampleQuote, promoCode: 'OLD' }));
    component.applyPromoCode();
    component.editPromo();
    component.promoCodeInput.set('new');
    component.applyPromoCode();
    expect(component.appliedPromoCode()).toBe('OLD');
    expect(component.promoError()).toBeTruthy();
    mockBookingService.calculateQuote.mockReturnValueOnce(of({ ...sampleQuote, promoCode: 'NEW', totalAmount: 1000000 }));
    component.applyPromoCode();
    expect(component.appliedPromoCode()).toBe('NEW');
    expect(component.quoteTotal()).toBe(1000000);
    expect(component.amountDue()).toBe(300000);
    expect(component.editingPromo()).toBe(false);
  });

  // 11. Chống stale late response ghi đè dữ liệu mới
  it('11. should discard stale late responses from outdated request generations', () => {
    const quoteSubjectA = new Subject<QuoteDto>();
    const quoteSubjectB = new Subject<QuoteDto>();

    // Request A
    mockBookingService.calculateQuote.mockReturnValue(quoteSubjectA);
    component.loadPreview();

    // Request B (user refresh hoặc thay đổi query)
    mockBookingService.calculateQuote.mockReturnValue(quoteSubjectB);
    component.loadPreview();

    // Response A đến trễ
    quoteSubjectA.next({ ...sampleQuote, totalAmount: 9999999 });
    expect(component.quote()).toBeNull(); // Response A bị hủy/bỏ qua

    // Response B đến
    quoteSubjectB.next(sampleQuote);
    expect(component.quote()?.totalAmount).toBe(1500000);
  });

  // 12. Cleanup timer và subscription khi Destroy
  it('12. should cleanup timers and event listeners when component is destroyed', () => {
    const removeListenerSpy = vi.spyOn(document, 'removeEventListener');
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');

    component.ngOnInit();
    component.startQuoteCountdown('2099-12-31T23:59:59Z');
    component.startHoldCountdown('2099-12-31T23:59:59Z', 'PendingPayment');

    component.ngOnDestroy();

    expect(removeListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  // 13. Map enum status sang nhãn thân thiện cho khách hàng
  it('13. should map technical status enum into human-friendly Vietnamese labels and badge classes', () => {
    expect(component.statusLabel('PendingPayment')).toBe('Chờ thanh toán');
    expect(component.statusLabel('Confirmed')).toBe('Đã xác nhận');
    expect(component.statusLabel('CheckedIn')).toBe('Đang lưu trú');
    expect(component.statusLabel('CheckedOut')).toBe('Đã trả phòng');
    expect(component.statusLabel('Expired')).toBe('Đã hết hạn');
    expect(component.statusLabel('Cancelled')).toBe('Đã hủy');
    expect(component.statusLabel(undefined)).toBe('Đang xử lý');

    expect(component.statusBadgeClass('PendingPayment')).toContain('bg-amber-50');
    expect(component.statusBadgeClass('Confirmed')).toContain('var(--status-success-bg)');
    expect(component.statusBadgeClass('Expired')).toContain('var(--status-danger-bg)');
  });

  // 14. Đổi route token A -> B trong cùng component: dọn dữ liệu A, timer cũ, tải B, bỏ qua phản hồi A về muộn
  it('14. should handle route token transition A -> B: clear A data immediately, clear timer, load B, and ignore late response from A', () => {
    const paramMap$ = new Subject<any>();
    const queryParams$ = new Subject<any>();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$,
            queryParams: queryParams$,
            snapshot: { queryParams: {}, paramMap: { get: () => null } }
          }
        }
      ]
    });

    const dynamicFixture = TestBed.createComponent(BookingHoldPageComponent);
    const dynamicComp = dynamicFixture.componentInstance;
    dynamicComp.ngOnInit();

    const subjectA = new Subject<GuestBookingDetailDto>();
    const subjectB = new Subject<GuestBookingDetailDto>();

    mockBookingService.getBookingByToken.mockImplementation((tok: string) => {
      if (tok === 'tok-aaa') return subjectA;
      if (tok === 'tok-bbb') return subjectB;
      return of(sampleBookingDetail);
    });

    // 1. Chuyển sang token A
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-aaa' : null) });
    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-aaa');
    expect(dynamicComp.loading()).toBe(true);
    expect(dynamicComp.booking()).toBeNull();

    // 2. Chuyển tiếp sang token B khi A chưa phản hồi
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-bbb' : null) });
    expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-bbb');
    expect(dynamicComp.booking()).toBeNull();

    // 3. Phản hồi A về muộn
    subjectA.next({ ...sampleBookingDetail, lookupToken: 'tok-aaa', confirmationCode: 'HOLD-AAA' });
    // Phải bỏ qua A, không được gán vào booking
    expect(dynamicComp.booking()).toBeNull();

    // 4. Phản hồi B về
    const bookingB = { ...sampleBookingDetail, lookupToken: 'tok-bbb', confirmationCode: 'HOLD-BBB' };
    subjectB.next(bookingB);
    expect(dynamicComp.booking()).toEqual(bookingB);
    expect(dynamicComp.booking()?.lookupToken).toBe('tok-bbb');
  });

  // 15. Chuyển từ có token về luồng không có token: dọn dữ liệu giữ phòng, dọn timer, và tải lại báo giá mới
  it('15. should handle transition from token to no-token flow: clear hold data and timers, then load room preview', () => {
    const paramMap$ = new Subject<any>();
    const queryParams$ = new Subject<any>();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$,
            queryParams: queryParams$,
            snapshot: { queryParams: {}, paramMap: { get: () => null } }
          }
        }
      ]
    });

    const dynamicFixture = TestBed.createComponent(BookingHoldPageComponent);
    const dynamicComp = dynamicFixture.componentInstance;
    dynamicComp.ngOnInit();

    const subjectA = new Subject<GuestBookingDetailDto>();
    mockBookingService.getBookingByToken.mockReturnValue(subjectA);

    // Bắt đầu với token A
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-aaa' : null) });
    expect(dynamicComp.loading()).toBe(true);

    // Chuyển về URL không có token (quay lại chọn phòng mới)
    mockBookingService.calculateQuote.mockReturnValue(of(sampleQuote));
    paramMap$.next({ get: () => null });
    queryParams$.next({
      propertySlug: 'luxestay-da-lat',
      roomTypeId: 'rt-deluxe-1',
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-22',
      guests: 2
    });

    expect(dynamicComp.booking()).toBeNull();
    expect(dynamicComp.isExpired()).toBe(false);
    expect(mockBookingService.calculateQuote).toHaveBeenCalled();

    // Request A trả về muộn sau khi đã về luồng no-token
    subjectA.next({ ...sampleBookingDetail, lookupToken: 'tok-aaa' });
    expect(dynamicComp.booking()).toBeNull(); // Không được khôi phục booking cũ
  });

  it('reloads hourly quotes when route time or duration changes and ignores the old quote', () => {
    const queryParams = new Subject<Record<string, unknown>>();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {
          paramMap: of({ get: () => null }), queryParams,
          snapshot: { queryParams: {}, paramMap: { get: () => null } }
        } }
      ]
    });
    const dynamicFixture = TestBed.createComponent(BookingHoldPageComponent);
    const dynamicComponent = dynamicFixture.componentInstance;
    dynamicComponent.ngOnInit();
    const oldQuote = new Subject<QuoteDto>();
    mockBookingService.calculateQuote.mockReturnValueOnce(oldQuote).mockReturnValue(of(sampleQuote));
    const params = {
      propertySlug: 'luxestay-da-lat', roomTypeId: 'rt-deluxe-1',
      checkInDate: '2099-10-20', checkOutDate: '2099-10-21',
      rentalType: 'Hourly', checkInTime: '14:00', hours: 2, guests: 2
    };
    queryParams.next(params);
    queryParams.next({ ...params, checkInTime: '15:00' });
    expect(mockBookingService.calculateQuote).toHaveBeenLastCalledWith(expect.objectContaining({
      startAtUtc: '2099-10-20T08:00:00.000Z', endAtUtc: '2099-10-20T10:00:00.000Z'
    }));
    oldQuote.next({ ...sampleQuote, totalAmount: 1 });
    expect(dynamicComponent.quote()?.totalAmount).toBe(sampleQuote.totalAmount);
    queryParams.next({ ...params, checkInTime: '15:00', hours: 3 });
    expect(mockBookingService.calculateQuote).toHaveBeenLastCalledWith(expect.objectContaining({
      endAtUtc: '2099-10-20T11:00:00.000Z'
    }));
    queryParams.next({ ...params, checkInTime: '15:00', durationHours: 4 });
    expect(mockBookingService.calculateQuote).toHaveBeenLastCalledWith(expect.objectContaining({
      endAtUtc: '2099-10-20T12:00:00.000Z'
    }));
    dynamicFixture.destroy();
  });

  // 16. Lỗi trễ từ request A bị bỏ qua khi đang tải request B
  it('16. should discard late error from request A when switching to request B', () => {
    const paramMap$ = new Subject<any>();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: mockAlertService },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$,
            queryParams: of({}),
            snapshot: { queryParams: {}, paramMap: { get: () => null } }
          }
        }
      ]
    });

    const dynamicFixture = TestBed.createComponent(BookingHoldPageComponent);
    const dynamicComp = dynamicFixture.componentInstance;
    dynamicComp.ngOnInit();

    const subjectA = new Subject<GuestBookingDetailDto>();
    const subjectB = new Subject<GuestBookingDetailDto>();

    mockBookingService.getBookingByToken.mockImplementation((tok: string) => {
      if (tok === 'tok-aaa') return subjectA;
      if (tok === 'tok-bbb') return subjectB;
      return of(sampleBookingDetail);
    });

    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-aaa' : null) });
    paramMap$.next({ get: (key: string) => (key === 'token' ? 'tok-bbb' : null) });

    // Request A trả về lỗi HTTP 500 trễ
    subjectA.error({ status: 500 });

    // Lỗi của A không được làm hỏng request B đang chạy
    expect(dynamicComp.error()).toBe('');
    expect(dynamicComp.holdError()).toBeNull();

    // Request B thành công
    subjectB.next({ ...sampleBookingDetail, lookupToken: 'tok-bbb' });
    expect(dynamicComp.booking()?.lookupToken).toBe('tok-bbb');
  });

  // --- T03 REGRESSION TESTS: CLIPBOARD HANDLING & SAFETY ---
  describe('T03 — Clipboard Handling & Safety in Hold Page', () => {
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

    it('should set isCopied to true when clipboard.writeText resolves, and auto-reset after timeout', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingDetail);
      component.copyToken('tok-hold-abc-123');

      expect(writeTextMock).toHaveBeenCalledWith('tok-hold-abc-123');
      await Promise.resolve();

      expect(component.isCopied()).toBe(true);
      expect(component.toast()).toBeNull();
    });

    it('should show warning toast and keep isCopied false when clipboard.writeText rejects (no fake success)', async () => {
      const writeTextMock = vi.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingDetail);
      component.copyToken('tok-hold-abc-123');

      await Promise.resolve();
      await Promise.resolve();

      expect(component.isCopied()).toBe(false);
      expect(component.toast()?.title).toBe('Sao chép mã');
      expect(component.toast()?.message).toContain('Không thể tự động sao chép');
      expect(component.toast()?.message).not.toContain('tok-hold-abc-123');
    });

    it('should show fallback warning when navigator.clipboard is unavailable without reporting fake success', () => {
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingDetail);
      component.copyToken('tok-hold-abc-123');

      expect(component.isCopied()).toBe(false);
      expect(component.toast()?.title).toBe('Sao chép mã');
      expect(component.toast()?.message).toContain('Trình duyệt không hỗ trợ tự động sao chép');
      expect(component.toast()?.message).not.toContain('tok-hold-abc-123');
    });

    it('should discard late clipboard resolve/reject when booking switches from A to B', async () => {
      let resolveA!: () => void;
      const deferredA = new Promise<void>((res) => {
        resolveA = res;
      });

      const writeTextMock = vi.fn().mockImplementation((tok: string) => {
        if (tok === 'tok-aaa') return deferredA;
        return Promise.resolve();
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      // 1. Đang ở đơn A, bấm copy
      component.booking.set({ ...sampleBookingDetail, lookupToken: 'tok-aaa' });
      component.copyToken('tok-aaa');

      // 2. Chuyển sang đơn B
      component.handleRouteTokenChange('tok-bbb', {});
      component.booking.set({ ...sampleBookingDetail, lookupToken: 'tok-bbb' });

      // 3. Promise A resolve muộn
      resolveA();
      await deferredA;

      expect(component.isCopied()).toBe(false);
      expect(component.toast()).toBeNull();

      // Thử lại với trường hợp Promise A reject muộn
      let rejectLate!: (err: any) => void;
      const deferredLate = new Promise<void>((_, rej) => {
        rejectLate = rej;
      });
      writeTextMock.mockReturnValue(deferredLate);

      component.booking.set({ ...sampleBookingDetail, lookupToken: 'tok-aaa' });
      component.copyToken('tok-aaa');

      component.handleRouteTokenChange('tok-bbb', {});
      component.booking.set({ ...sampleBookingDetail, lookupToken: 'tok-bbb' });

      rejectLate(new Error('late error'));
      await Promise.resolve();
      await Promise.resolve();

      expect(component.toast()).toBeNull();
    });

    it('should ignore in-flight clipboard callback when transitioning to no-token flow', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((res) => {
        resolvePromise = res;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set({ ...sampleBookingDetail, lookupToken: 'tok-old' });
      (component as any).activeRouteToken = 'tok-old';
      component.copyToken('tok-old');

      // Reset về no-token flow
      component.handleRouteTokenChange('', {});
      expect(component.booking()).toBeNull();

      resolvePromise();
      await deferred;

      expect(component.isCopied()).toBe(false);
      expect(component.toast()).toBeNull();
    });

    it('should not update signals, show toast or create timers when destroyed before Promise finishes', async () => {
      let resolvePromise!: () => void;
      const deferred = new Promise<void>((res) => {
        resolvePromise = res;
      });
      const writeTextMock = vi.fn().mockReturnValue(deferred);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingDetail);
      component.copyToken('tok-hold-abc-123');

      // Destroy component
      component.ngOnDestroy();

      resolvePromise();
      await deferred;

      expect(component.isCopied()).toBe(false);
      expect(component.toast()).toBeNull();
      expect((component as any).copyTimeout).toBeUndefined();
    });

    it('should handle two consecutive copy clicks and not let earlier click overwrite later click', async () => {
      let resolveClick1!: () => void;
      const deferred1 = new Promise<void>((res) => {
        resolveClick1 = res;
      });
      let resolveClick2!: () => void;
      const deferred2 = new Promise<void>((res) => {
        resolveClick2 = res;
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

      component.booking.set(sampleBookingDetail);

      // Click 1
      component.copyToken('tok-hold-abc-123');
      // Click 2
      component.copyToken('tok-hold-abc-123');

      // Click 2 resolves first
      resolveClick2();
      await deferred2;
      expect(component.isCopied()).toBe(true);

      // Click 1 resolves later - must not overwrite or break click 2
      resolveClick1();
      await deferred1;
      expect(component.isCopied()).toBe(true);
    });

    it('should clear copy timeout when destroyed or transitioning', () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true
      });

      component.booking.set(sampleBookingDetail);
      component.copyToken('tok-hold-abc-123');

      // Call ngOnDestroy
      component.ngOnDestroy();
      expect((component as any).copyTimeout).toBeUndefined();
    });
  });

  describe('T02 — Hold Extension on Hold Page', () => {
    beforeEach(() => {
      component.booking.set({
        ...sampleBookingDetail,
        holdExtensionCount: 0,
        status: 'PendingPayment'
      });
      component.isExpired.set(false);
    });

    it('should compute isExpiringSoon true only when remaining seconds <= 180 and > 0', () => {
      component.secondsRemaining.set(181);
      expect(component.isExpiringSoon()).toBe(false);

      component.secondsRemaining.set(180);
      expect(component.isExpiringSoon()).toBe(true);

      component.secondsRemaining.set(60);
      expect(component.isExpiringSoon()).toBe(true);

      component.secondsRemaining.set(0);
      expect(component.isExpiringSoon()).toBe(false);
    });

    it('should compute canExtendHold true when expiring soon and holdExtensionCount < 1', () => {
      component.secondsRemaining.set(120);
      expect(component.canExtendHold()).toBe(true);
      expect(component.isHoldExtended()).toBe(false);
    });

    it('should compute canExtendHold false when holdExtensionCount >= 1', () => {
      component.booking.set({
        ...sampleBookingDetail,
        holdExtensionCount: 1,
        status: 'PendingPayment'
      });
      component.secondsRemaining.set(120);

      expect(component.isHoldExtended()).toBe(true);
      expect(component.canExtendHold()).toBe(false);
    });

    it('should compute canExtendHold false when hold is expired', () => {
      component.isExpired.set(true);
      component.secondsRemaining.set(0);

      expect(component.canExtendHold()).toBe(false);
    });

    it('should extend hold successfully, update countdown, and show success toast', () => {
      component.secondsRemaining.set(100);
      const newExpire = new Date(Date.now() + 400000).toISOString();
      mockBookingService.extendHold.mockReturnValue(of({
        ...sampleBookingDetail,
        holdExpiresAtUtc: newExpire,
        holdExtensionCount: 1,
        canExtendHold: false
      }));

      component.extendHold();

      expect(mockBookingService.extendHold).toHaveBeenCalledWith(sampleBookingDetail.lookupToken);
      expect(component.isExtendingHold()).toBe(false);
      expect(component.extendHoldError()).toBe('');
      expect(component.isHoldExtended()).toBe(true);
      expect(component.canExtendHold()).toBe(false);
      expect(mockAlertService.success).toHaveBeenCalledWith(
        'Đã gia hạn thêm 5 phút giữ phòng.',
        'Gia hạn thành công'
      );
    });

    it('should handle conflict (409) during hold extension and reload booking', () => {
      component.secondsRemaining.set(100);
      mockBookingService.extendHold.mockReturnValue(throwError(() => ({
        status: 409,
        error: { message: 'Phòng không còn khả dụng để gia hạn do xung đột lịch lưu trú.' }
      })));

      component.extendHold();

      expect(component.isExtendingHold()).toBe(false);
      expect(component.extendHoldError()).toBe('Phòng không còn khả dụng để gia hạn do xung đột lịch lưu trú.');
      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith(sampleBookingDetail.lookupToken);
    });

    it('should not trigger extendHold if already in progress or cannot extend', () => {
      component.isExtendingHold.set(true);
      component.extendHold();
      expect(mockBookingService.extendHold).not.toHaveBeenCalled();

      component.isExtendingHold.set(false);
      component.secondsRemaining.set(500); // not expiring soon
      component.extendHold();
      expect(mockBookingService.extendHold).not.toHaveBeenCalled();
    });

    it('should safely close broadcastChannel on ngOnDestroy', () => {
      const mockClose = vi.fn();
      (component as any).broadcastChannel = { close: mockClose };

      component.ngOnDestroy();

      expect(mockClose).toHaveBeenCalled();
      expect((component as any).broadcastChannel).toBeUndefined();
    });

    it('should render streamlined SePay VietQR 24/7 payment card without manual PayAtHotel or manual BankTransfer option buttons in B2C checkout', () => {
      component.booking.set(null);
      fillValidContactForm();
      fixture.detectChanges();

      expect(component.selectedPaymentMethod).toBe('VietQR');
      const compiled = fixture.nativeElement as HTMLElement;
      const sepayCard = compiled.querySelector('[data-testid="sepay-vietqr-method-card"]');
      expect(sepayCard).not.toBeNull();
      expect(sepayCard?.textContent).toContain('Thanh toán cọc tự động qua Chuyển khoản VietQR 24/7 (SePay)');
      expect(compiled.textContent).not.toContain('Nộp cọc tại quầy trong 15 phút');
      expect(compiled.textContent).not.toContain('Chuyển khoản thủ công theo hướng dẫn của cơ sở');
    });

    it('should render only [data-testid="sepay-vietqr-method-card"] and no VNPay button when environment.enableVnpay is false', () => {
      // Arrange
      component.booking.set(null);
      fillValidContactForm();

      // Act
      fixture.detectChanges();

      // Assert
      const compiled = fixture.nativeElement as HTMLElement;
      expect(component.showVnpay).toBe(false);
      expect(compiled.querySelector('[data-testid="sepay-vietqr-method-card"]')).not.toBeNull();
      expect(compiled.textContent).not.toContain('Thẻ / VNPay-QR');
      expect(compiled.textContent).not.toContain('Thanh toán cọc qua VNPay Sandbox');
      const buttons = Array.from(compiled.querySelectorAll('button'));
      expect(buttons.some(btn => /vnpay/i.test(btn.textContent ?? ''))).toBe(false);
    });

    it('should clamp selectPaymentMethod("VNPay") and paymentMethod=VNPay query param to VietQR when environment.enableVnpay is false', async () => {
      // Arrange
      expect(component.showVnpay).toBe(false);

      // Act
      component.selectPaymentMethod('VNPay');

      // Assert
      expect(component.selectedPaymentMethod).toBe('VietQR');
      expect(component.paymentMethodActionLabel()).toBe('Mở hướng dẫn VietQR');

      // Arrange route queryParamMap with paymentMethod=VNPay
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingHoldPageComponent, FormFieldComponent, FormControlDirective],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: {
                queryParams: {
                  propertySlug: 'luxestay-da-lat',
                  roomTypeId: 'rt-deluxe-1',
                  rentalType: 'Daily',
                  checkInDate: '2099-10-20',
                  checkOutDate: '2099-10-22',
                  guests: 2,
                  paymentMethod: 'VNPay'
                },
                paramMap: { get: vi.fn().mockReturnValue(null) },
                queryParamMap: { get: vi.fn((k: string) => (k === 'paymentMethod' ? 'VNPay' : null)) }
              }
            }
          }
        ]
      }).compileComponents();

      const qpFixture = TestBed.createComponent(BookingHoldPageComponent);
      const qpComponent = qpFixture.componentInstance;

      // Act
      qpComponent.ngOnInit();

      // Assert
      expect(qpComponent.selectedPaymentMethod).toBe('VietQR');
    });

    it('distinguishes a late paid cancellation from a free unpaid hold on desktop and mobile', () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(new Date('2099-10-19T07:00:00Z'));
        component.booking.set(null);
        fixture.detectChanges();
        const el = fixture.nativeElement as HTMLElement;
        const labels = () => ['pre-hold-deposit-policy-box', 'mobile-hold-policy-reminder']
          .map(id => el.querySelector(`[data-testid="${id}"]`)?.textContent ?? '');
        for (const label of labels()) expect(label).toContain('Hủy miễn phí đến 14:00 ngày 19/10/2099');
        vi.advanceTimersByTime(1000);
        fixture.detectChanges();
        for (const label of labels()) {
          expect(label).toContain('Đã qua hạn hủy miễn phí cho đơn đã thanh toán');
          expect(label).not.toContain('Hủy miễn phí đến');
          expect(label).toContain('Hủy lượt giữ phòng chưa thanh toán');
          expect(label).toContain('0đ');
        }
      } finally {
        vi.useRealTimers();
      }
    });

    it('should display pre-hold authoritative deposit (including points adjustment), concrete cancellation policy, and corrected breakdown heading', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.stay.set({
        rentalType: 'Daily',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-22',
        checkInTime: '14:00',
        durationHours: 2,
        guests: 2
      });
      component.quote.set({
        ...sampleQuote,
        depositRequired: 450000,
        depositRatePercent: 30,
        freeCancellationHoursBeforeCheckIn: 24,
        lateCancellationFeePercent: 30
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain('Khoản phí mục vụ');
      expect(compiled.textContent).toContain('Chi tiết giá & phụ phí');

      const policyBox = compiled.querySelector('[data-testid="pre-hold-deposit-policy-box"]');
      expect(policyBox).not.toBeNull();
      expect(policyBox?.textContent).toContain('Chính sách hủy & giữ phòng (30% cọc)');
      expect(policyBox?.textContent).toMatch(/450[.,]000/);
      expect(policyBox?.textContent?.replace(/\s+/g, ' ')).toContain('Hủy miễn phí đến 14:00 ngày 19/10/2099');
      expect(policyBox?.textContent).toContain('30%');
      expect(policyBox?.textContent).toContain('0đ');

      const formEl = compiled.querySelector('form')!;
      const promo = formEl.querySelector('#hold-promo-input')!;
      const payment = formEl.querySelector('[data-testid="hold-payment-scope-selector"]')!;
      const submit = formEl.querySelector('[type="submit"]')!;
      expect(promo.compareDocumentPosition(payment) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(policyBox!.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // When loyalty points are redeemed, deposit scales cleanly with estimatedFinalTotal()
      component.guestMemberships.set([{
        tenantId: 'tenant-1',
        tenantName: 'LuxeStay',
        tier: 'Gold',
        pointsBalance: 500,
        lifetimePoints: 1000
      } as any]);
      component.useLoyaltyPoints.set(true);
      component.pointsToRedeemInput.set(500); // 500 * 1000 = 500,000 VND discount -> final 1,000,000 VND -> 30% = 300,000 VND
      fixture.detectChanges();
      expect(component.effectiveDepositRequired()).toBe(300000);
      expect(policyBox?.textContent).toMatch(/300[.,]000/);
      expect(compiled.querySelector('[data-testid="hold-due"]')?.textContent).toMatch(/700[.,]000/);
    });

    it('shows only the unpaid part of the deposit and no payment action on a closed hold', () => {
      const partial = { ...sampleBookingDetail, paidAmount: 200000, remainingBalance: 1300000 };
      component.booking.set(partial);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const panel = () => el.querySelector('[data-testid="post-hold-vietqr-cta"]');
      expect(panel()?.textContent).toContain('250.000 ₫');
      expect(panel()?.textContent).toContain('1.050.000 ₫');
      for (const status of ['Expired', 'Cancelled', 'CheckedOut']) {
        component.booking.set({ ...partial, status });
        component.startHoldCountdown(partial.holdExpiresAtUtc, status);
        fixture.detectChanges();
        expect(panel()).toBeNull();
        expect(el.textContent).toContain(component.statusLabel(status));
        expect(component.secondsRemaining()).toBe(0);
      }
    });

    it('shows the held stay before the VietQR deposit action', () => {
      component.booking.set(sampleBookingDetail);
      component.isExpired.set(false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const postHoldCta = compiled.querySelector('[data-testid="post-hold-vietqr-cta"]');
      expect(postHoldCta).not.toBeNull();
      const summary = compiled.querySelector('[data-testid="held-stay"]');
      expect(compiled.querySelector('h2')?.textContent).toContain(sampleBookingDetail.propertyName);
      expect(summary?.textContent).toContain(sampleBookingDetail.roomTypeName);
      expect(summary?.textContent).toContain('2 khách');
      expect(summary?.textContent).toContain('14:00 20/10/2099');
      expect(summary?.textContent).toContain('12:00 22/10/2099');
      expect(summary!.compareDocumentPosition(postHoldCta!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(compiled.textContent).toContain('Hết hạn lúc 14:15:00 20/10/2099');
      expect(postHoldCta?.textContent).toContain('Đặt cọc qua VietQR');
      expect(postHoldCta?.textContent).toContain('Mở hướng dẫn VietQR');
      expect(postHoldCta?.textContent).toMatch(/450[.,]000/);
      const link = postHoldCta?.querySelector('a');
      expect(link).not.toBeNull();
      expect(link?.className).toContain('min-h-12');
      expect(link?.textContent).toContain('Mở hướng dẫn VietQR');
    });

    it('summarizes the stay before contact entry only with a quote', () => {
      component.booking.set(null);
      fillValidContactForm();
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const summary = root.querySelector('[data-testid="hold-mobile-summary"]');
      expect(summary?.textContent).toContain(sampleProperty.name);
      expect(summary?.textContent).toContain(sampleQuote.roomTypeName);
      expect(summary?.textContent).toMatch(/1[.,]500[.,]000/);
      const reminder = root.querySelector('[data-testid="mobile-hold-policy-reminder"]');
      expect(reminder).not.toBeNull();
      expect(summary?.nextElementSibling).toBe(reminder);
      expect(reminder?.textContent).toContain('0đ');
      expect(reminder?.nextElementSibling?.matches('form')).toBeTruthy();
      component.quote.set(null);
      fixture.detectChanges();
      expect(root.querySelector('[data-testid="hold-mobile-summary"]')).toBeNull();
    });

    it('should explain phone verification without promising a fixed hold duration and restyle SePay VietQR method card in calm Indochine Jade (F13)', () => {
      component.booking.set(null);
      fillValidContactForm();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const stepBanner = compiled.querySelector('[data-testid="hold-two-step-banner"]');
      expect(stepBanner).not.toBeNull();
      expect(stepBanner?.textContent?.replace(/\s+/g, ' ')).toContain(
        'Điền thông tin và xác thực số điện thoại để giữ phòng.'
      );
      expect(stepBanner?.className).not.toContain('border');

      const sepayCard = compiled.querySelector('[data-testid="sepay-vietqr-method-card"]');
      expect(sepayCard?.className).toContain('border-t');
      expect(sepayCard?.className).toContain('border-[var(--border-subtle)]');
      expect(sepayCard?.className).not.toContain('rounded-2xl');
      expect(sepayCard?.className).not.toContain('border-[var(--brand-primary)]');
      expect(sepayCard?.className).not.toContain('status-warning');
      const qrIcon = sepayCard?.querySelector('i.pi-qrcode');
      expect(qrIcon?.className).toContain('text-[var(--brand-primary)]');
      expect(qrIcon?.className).not.toContain('text-amber-500');
    });

    it('should render unified compact country codes (including MY +60), calm single-CTA OTP helper copy, Sentence-case submit CTA with neutral disabled tokens, and details progressive disclosure (F10, F11, F15)', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.verifiedFirebaseIdToken.set(null);
      component.isPhoneOtpVerified.set(false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const countrySelect = compiled.querySelector('select[name="countryCode"]') as HTMLSelectElement | null;
      expect(countrySelect?.className).toContain('w-28');
      expect(countrySelect?.className).toContain('sm:w-32');
      const optgroups = Array.from(compiled.querySelectorAll('select[name="countryCode"] optgroup'));
      expect(optgroups.map(g => g.getAttribute('label'))).toEqual(['Phổ biến', 'Quốc gia khác']);
      expect(optgroups[0]?.querySelectorAll('option').length).toBe(5);
      expect(optgroups[1]?.querySelectorAll('option').length).toBe(10);
      expect(compiled.textContent).toContain('VN (+84)');
      expect(compiled.textContent).toContain('KR (+82)');
      expect(compiled.textContent).toContain('MY (+60)');
      expect(compiled.textContent).toContain('RU (+7)');

      // F11 Option 2A: single-CTA calm helper copy without competing mid-form OTP button
      expect(compiled.textContent?.replace(/\s+/g, ' ')).toContain(
        'Khi bạn tiếp tục, chúng tôi sẽ gửi mã gồm 6 chữ số qua SMS để xác thực số điện thoại.'
      );
      const formButtons = Array.from(compiled.querySelectorAll('form button'));
      expect(formButtons.some(b => b.textContent?.includes('Xác thực SĐT (OTP)'))).toBe(false);

      const submitBtn = compiled.querySelector('button[type="submit"]');
      expect(submitBtn?.textContent).toContain('Nhận mã SMS để giữ phòng');
      expect(submitBtn?.className).toContain('disabled:bg-[var(--surface-subtle)]');
      expect(submitBtn?.className).toContain('disabled:text-[var(--text-muted)]');
      expect(submitBtn?.className).toContain('disabled:border-[var(--border-subtle)]');
      expect(submitBtn?.className).toContain('disabled:opacity-100');
      expect(submitBtn?.className).not.toContain('disabled:opacity-50');

      component.isPhoneOtpVerified.set(true);
      fixture.detectChanges();
      expect(submitBtn?.textContent).toContain('Xác nhận giữ phòng ngay');

      const specialDetails = compiled.querySelector('[data-testid="hold-special-requests-details"]') as HTMLDetailsElement | null;
      const promoDetails = compiled.querySelector('[data-testid="hold-promo-details"]') as HTMLDetailsElement | null;
      expect(specialDetails).not.toBeNull();
      expect(promoDetails).not.toBeNull();
      expect(specialDetails?.querySelector('#hold-special-requests')).not.toBeNull();
      expect(promoDetails?.querySelector('#hold-promo-input')).not.toBeNull();
      expect(specialDetails?.hasAttribute('open')).toBe(false);
      expect(promoDetails?.querySelector('input')?.placeholder).toBe('Nhập mã ưu đãi');

      component.specialRequests.set('Nhận phòng trễ');
      component.appliedPromoCode.set('SUMMER20');
      fixture.detectChanges();
      expect(specialDetails?.hasAttribute('open')).toBe(true);
      expect(promoDetails?.textContent).toContain('SUMMER20');
      expect(promoDetails?.querySelector('input')).toBeNull();
    });

    it('should save and restore sessionStorage draft by slug/roomId, clear it on hold success, and localize token & icons (F7, F15, F16, F22)', () => {
      const draftKey = 'luxestay_hold_draft_luxestay-da-lat_rt-deluxe-1';
      sessionStorage.removeItem(draftKey);
      try {
        component.booking.set(null);
        component.property.set(sampleProperty);
        component.quote.set(sampleQuote);
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        expect(compiled.querySelector('.pi-bed')).toBeNull();
        expect(compiled.querySelector('.pi-home')).not.toBeNull();
        expect(compiled.textContent?.replace(/\s+/g, ' ')).toContain(
          'Khi bạn tiếp tục, chúng tôi sẽ gửi mã gồm 6 chữ số qua SMS để xác thực số điện thoại.'
        );

        component.guestName = 'Trần Minh Anh';
        component.guestPhone = '0987654321';
        component.guestEmail = 'anh.tran@example.com';
        component.onCountryCodeChange('+82');
        component.specialRequests.set('Tầng cao yên tĩnh');
        component.markUserInputDirty();

        const saved = JSON.parse(sessionStorage.getItem(draftKey) || '{}');
        expect(saved.guestName).toBe('Trần Minh Anh');
        expect(saved.selectedCountryCode).toBe('+82');
        expect(saved.specialRequests).toBe('Tầng cao yên tĩnh');

        // Reset fields and restore from sessionStorage
        component.guestName = '';
        component.guestPhone = '';
        component.guestEmail = '';
        component.selectedCountryCode.set('+84');
        component.specialRequests.set('');
        (component as any).restoredDraftKey = null;
        (component as any).restoreDraftFromSessionStorage({ propertySlug: 'luxestay-da-lat', roomTypeId: 'rt-deluxe-1' });
        expect(component.guestName).toBe('Trần Minh Anh');
        expect(component.guestPhone).toBe('0987654321');
        expect(component.guestEmail).toBe('anh.tran@example.com');
        expect(component.selectedCountryCode()).toBe('+82');
        expect(component.specialRequests()).toBe('Tầng cao yên tĩnh');

        // Duplicate error toast is suppressed when holdError is active
        component.holdError.set({
          title: 'Lỗi test',
          message: 'Chi tiết lỗi',
          type: 'server',
          isRetryable: true,
        });
        component.showToast('Lỗi test', 'Chi tiết lỗi', 'error');
        expect(component.toast()).toBeNull();
        component.holdError.set(null);

        // Hold success clears sessionStorage draft and uses localized label + font-sans timer
        component.verifiedFirebaseIdToken.set('mock-firebase-token');
        component.isPhoneOtpVerified.set(true);
        component.confirmBooking();
        expect(sessionStorage.getItem(draftKey)).toBeNull();

        component.booking.set(sampleBookingDetail);
        fixture.detectChanges();
        const postHoldText = (fixture.nativeElement as HTMLElement).textContent || '';
        expect(postHoldText).toContain('Mã tra cứu bảo mật');
        expect(postHoldText).not.toContain('(Lookup Token)');
      } finally {
        sessionStorage.removeItem(draftKey);
      }
    });

    it('should format checkInDate and checkOutDate as dd/MM/yyyy on stay summary (F11)', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.stay.set({
        rentalType: 'Daily',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-22',
        checkInTime: '14:00',
        durationHours: 2,
        guests: 2
      });
      fixture.detectChanges();

      const summaryEl = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="hold-stay-date-summary"]');
      expect(summaryEl?.textContent).toContain('20/10/2099');
      expect(summaryEl?.textContent).toContain('22/10/2099');
      expect(summaryEl?.textContent).not.toContain('2099-10-20');
      expect(summaryEl?.textContent).not.toContain('2099-10-22');
    });

    it('uses semantic control-invalid border, accent-[var(--brand-primary)], and terracotta --brand-cta on hold submit button (F9, Option 2A)', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.guestName = '';
      component.guestPhone = '';
      component.guestEmail = '';
      component.submitted.set(true);
      component.guestMemberships.set([{
        tenantId: 'tenant-1',
        tenantName: 'LuxeStay',
        tier: 'Gold',
        pointsBalance: 500,
        lifetimePoints: 1000
      } as any]);
      component.useLoyaltyPoints.set(true);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const submitBtn = compiled.querySelector('button[type="submit"]') as HTMLButtonElement | null;
      expect(submitBtn?.className).toContain('bg-[var(--brand-cta)]');
      expect(submitBtn?.className).toContain('hover:bg-[var(--brand-cta-hover)]');
      expect(submitBtn?.className).toContain('text-[var(--brand-cta-fg,#FFFFFF)]');

      const nameInput = compiled.querySelector('#hold-name') as HTMLInputElement | null;
      expect(nameInput?.className).toContain('!border-[var(--control-invalid)]');
      expect(compiled.innerHTML).not.toContain('!border-rose-400');

      const rangeInput = compiled.querySelector('input[type="range"]') as HTMLInputElement | null;
      expect(rangeInput?.className).toContain('accent-[var(--brand-primary)]');
      expect(rangeInput?.className).not.toContain('accent-teal-600');
    });

    it('renders enabled "Làm mới báo giá phòng" CTA when quote expires, <= 4 summary groups without duplicate deposit line, and brand-primary extend hold button (F9 Option 2A + Chunking)', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.stay.set({
        rentalType: 'Daily',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-22',
        checkInTime: '14:00',
        durationHours: 2,
        guests: 2
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const summaryGroups = compiled.querySelector('[data-testid="hold-summary-groups"]');
      expect(summaryGroups).not.toBeNull();
      expect(summaryGroups?.children.length).toBeLessThanOrEqual(4);
      expect(summaryGroups?.textContent).not.toContain('Đặt cọc giữ chỗ');
      expect(summaryGroups?.querySelector('[data-testid="pre-hold-deposit-policy-box"]')?.textContent).toContain(
        'Chính sách hủy & giữ phòng (30% cọc)'
      );

      // When quote expires, main submit area switches to an enabled "Làm mới báo giá phòng" button calling loadPreview()
      component.isQuoteExpired.set(true);
      fixture.detectChanges();

      expect(compiled.querySelector('form button[type="submit"]')).toBeNull();
      const refreshBtn = compiled.querySelector('[data-testid="hold-refresh-expired-quote-btn"]') as HTMLButtonElement | null;
      expect(refreshBtn).not.toBeNull();
      expect(refreshBtn?.disabled).toBe(false);
      expect(refreshBtn?.textContent).toContain('Làm mới báo giá phòng');

      mockBookingService.calculateQuote.mockClear().mockReturnValue(of(sampleQuote));
      refreshBtn?.click();
      fixture.detectChanges();
      expect(mockBookingService.calculateQuote).toHaveBeenCalledTimes(1);
      expect(component.isQuoteExpired()).toBe(false);

      // Post-hold "Gia hạn thêm 5 phút" button uses --brand-primary tokens (no bg-amber-600)
      component.booking.set({
        ...sampleBookingDetail,
        holdExtensionCount: 0,
        status: 'PendingPayment'
      });
      component.isExpired.set(false);
      component.secondsRemaining.set(120);
      fixture.detectChanges();

      const extendBtn = Array.from(compiled.querySelectorAll('button')).find(btn =>
        btn.textContent?.includes('Gia hạn thêm 5 phút')
      );
      expect(extendBtn).toBeDefined();
      expect(extendBtn?.className).toContain('bg-[var(--brand-primary)]');
      expect(extendBtn?.className).toContain('hover:bg-[var(--brand-primary-hover)]');
      expect(extendBtn?.className).toContain('text-[var(--brand-primary-fg)]');
      expect(extendBtn?.className).not.toContain('bg-amber-600');
    });

    it('preserves propertySlug and stayQueryParams on the back escape link, and removes nested borders & double phone borders (F7, F15)', async () => {
      component.ngOnInit();
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.appliedPromoCode.set('SUMMER20');
      component.stay.set({
        rentalType: 'Hourly',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-20',
        checkInTime: '15:00',
        durationHours: 3,
        guests: 2
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const backLink = compiled.querySelector('[data-testid="hold-back-link"]') as HTMLAnchorElement | null;
      expect(backLink).not.toBeNull();
      expect(component.propertySlug()).toBe('luxestay-da-lat');
      expect(backLink?.textContent?.trim()).toBe('Quay lại chọn hạng phòng');
      expect(component.stayQueryParams()).toEqual({
        rentalType: 'Hourly',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-20',
        checkInTime: '15:00',
        durationHours: 3,
        guests: 2,
        promoCode: 'SUMMER20'
      });

      const phoneWrapper = compiled.querySelector('[data-testid="hold-phone-compound-wrapper"]') as HTMLElement | null;
      const phoneInput = compiled.querySelector('#hold-phone') as HTMLInputElement | null;
      const specialDetails = compiled.querySelector('[data-testid="hold-special-requests-details"]') as HTMLElement | null;
      expect(phoneWrapper?.className).toContain('focus-within:ring-2');
      expect(phoneInput?.className).toContain('!border-0');
      expect(phoneInput?.className).toContain('!rounded-none');
      expect(phoneInput?.className).toContain('!bg-transparent');
      expect(phoneInput?.className).toContain('!shadow-none');
      expect(specialDetails?.className).not.toContain('border');

      // Fallback when propertySlug is absent -> navigates to /booking/explore with "Quay lại danh sách chỗ nghỉ"
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingHoldPageComponent, FormFieldComponent, FormControlDirective],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: {
                queryParams: { rentalType: 'Daily', checkInDate: '2099-11-01', checkOutDate: '2099-11-03', guests: 4 },
                paramMap: { get: vi.fn().mockReturnValue(null) }
              }
            }
          }
        ]
      }).compileComponents();

      const noSlugFixture = TestBed.createComponent(BookingHoldPageComponent);
      noSlugFixture.componentInstance.ngOnInit();
      noSlugFixture.detectChanges();
      const noSlugBackLink = (noSlugFixture.nativeElement as HTMLElement).querySelector('[data-testid="hold-back-link"]');
      expect(noSlugFixture.componentInstance.propertySlug()).toBe('');
      expect(noSlugBackLink?.textContent?.trim()).toBe('Quay lại danh sách chỗ nghỉ');
      expect(noSlugFixture.componentInstance.stayQueryParams()).toMatchObject({
        rentalType: 'Daily',
        checkInDate: '2099-11-01',
        checkOutDate: '2099-11-03',
        guests: 4
      });
    });

    it('gates parameterless /booking/hold behind Warm Linen <app-empty-state> instead of rendering active checkout form beneath an error banner (F5)', async () => {
      TestBed.resetTestingModule();
      mockBookingService.getPropertyBySlug.mockClear();
      mockBookingService.calculateQuote.mockClear();
      mockRouter.navigate.mockClear();

      await TestBed.configureTestingModule({
        imports: [BookingHoldPageComponent, FormFieldComponent, FormControlDirective],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: {
                queryParams: {},
                paramMap: { get: vi.fn().mockReturnValue(null) }
              }
            }
          }
        ]
      }).compileComponents();

      const emptyFixture = TestBed.createComponent(BookingHoldPageComponent);
      const emptyComp = emptyFixture.componentInstance;
      emptyComp.ngOnInit();
      emptyFixture.detectChanges();

      const el = emptyFixture.nativeElement as HTMLElement;
      expect(emptyComp.hasRequiredBookingSelection()).toBe(false);
      expect(emptyComp.error()).toBe('');
      expect(mockBookingService.getPropertyBySlug).not.toHaveBeenCalled();
      expect(mockBookingService.calculateQuote).not.toHaveBeenCalled();

      // Checkout form, OTP controls, error alert, and looping quote-recheck button must NOT render
      expect(el.querySelector('form')).toBeNull();
      expect(el.querySelector('#hold-name')).toBeNull();
      expect(el.querySelector('#hold-phone')).toBeNull();
      expect(el.querySelector('[role="alert"]')).toBeNull();
      expect(el.textContent).not.toContain('Kiểm tra lại giá phòng');

      // Renders <app-empty-state> with required Vietnamese guidance + primary & secondary recovery actions
      const emptySection = el.querySelector('[data-testid="hold-empty-selection-state"]');
      expect(emptySection).not.toBeNull();
      const emptyState = emptySection?.querySelector('app-empty-state');
      expect(emptyState).not.toBeNull();
      expect(emptyState?.textContent).toContain('Chưa chọn hạng phòng để giữ chỗ');
      expect(emptyState?.textContent).toContain(
        'Vui lòng chọn cơ sở lưu trú và hạng phòng trước khi nhập thông tin đặt phòng, hoặc tra cứu đơn đã đặt bằng mã tra cứu.'
      );

      const exploreBtn = emptyState?.querySelector('button') as HTMLButtonElement | null;
      expect(exploreBtn).not.toBeNull();
      expect(exploreBtn?.className).toContain('min-h-11');
      expect(exploreBtn?.textContent).toContain('Tìm chỗ nghỉ ngay');
      exploreBtn?.click();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/booking/explore']);

      const lookupLink = emptySection?.querySelector('[data-testid="hold-empty-lookup-link"]') as HTMLAnchorElement | null;
      expect(lookupLink).not.toBeNull();
      expect(lookupLink?.className).toContain('min-h-11');
      expect(lookupLink?.textContent).toContain('Tra cứu đơn đã đặt');
      expect(lookupLink?.getAttribute('routerlink') ?? lookupLink?.getAttribute('href')).toContain('/booking/lookup');
    });

    it('normalizes +84 912 345 678 / 0912 345 678 and +82 1012345678, updates dynamic phone placeholders, styles Warm Linen select & invalid focus-within ring, scopes openPhoneVerifyModal(), and formats breakdown ISO dates (Run-12 F1, F4, F12, F14, F22)', () => {
      const isoBreakdownQuote: QuoteDto = {
        ...sampleQuote,
        breakdown: [
          { description: 'Tiền phòng đêm 2026-12-08', unitPrice: 750000, quantity: 1, amount: 750000, category: 'Room', promoEligible: true },
          { description: 'Tiền phòng đêm 2026-12-09', unitPrice: 750000, quantity: 1, amount: 750000, category: 'Room', promoEligible: false },
        ],
      };
      mockBookingService.calculateQuote.mockReturnValue(of(isoBreakdownQuote));
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(isoBreakdownQuote);
      component.guestName = '';
      component.guestEmail = '';
      component.guestPhone = '';
      component.submitted.set(false);
      component.phoneVerifyAttempted.set(false);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const phoneInput = el.querySelector('#hold-phone') as HTMLInputElement | null;
      const countrySelect = el.querySelector('select[name="countryCode"]') as HTMLSelectElement | null;
      const phoneWrapper = el.querySelector('[data-testid="hold-phone-compound-wrapper"]') as HTMLElement | null;

      // F12: Warm Linen unified input chrome on country select & compound wrapper
      expect(countrySelect?.className).toContain('bg-[var(--control-bg)]');
      expect(countrySelect?.className).toContain('border-r');
      expect(countrySelect?.className).toContain('border-[var(--border-subtle)]');
      expect(countrySelect?.className).not.toContain('bg-[var(--surface-subtle)]');

      // F1 & F10: Dynamic compact phone placeholder by country code (unclipped on 390x844 mobile)
      expect(phoneInput?.getAttribute('placeholder')).toBe('912 345 678');
      component.onCountryCodeChange('+82');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('10 1234 5678');
      component.onCountryCodeChange('+81');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('90 1234 5678');
      component.onCountryCodeChange('+65');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('8123 4567');
      component.onCountryCodeChange('+60');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('12 345 6789');
      component.onCountryCodeChange('+1');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('202 555 0143');
      component.onCountryCodeChange('+44');
      fixture.detectChanges();
      expect(phoneInput?.getAttribute('placeholder')).toBe('7700 900123');

      // F1: Both 912 345 678 and 0912 345 678 under +84 normalize to +84912345678 and pass validation
      component.onCountryCodeChange('+84');
      component.guestPhone = '912 345 678';
      expect(component.getNormalizedPhone()).toBe('+84912345678');
      expect(component.fieldError('phone', true)).toBe('');

      component.guestPhone = '0912 345 678';
      expect(component.getNormalizedPhone()).toBe('+84912345678');
      expect(component.fieldError('phone', true)).toBe('');

      // Firebase test numbers remain accepted
      for (const testNum of ['0123456789', '123456789', '+84123456789']) {
        component.guestPhone = testNum;
        expect(component.getNormalizedPhone()).toBe('+84123456789');
        expect(component.fieldError('phone', true)).toBe('');
      }

      // International domestic numbers under +82 normalize cleanly to +821012345678 and pass validation
      component.onCountryCodeChange('+82');
      for (const krPhone of ['1012345678', '10 1234 5678', '010 1234 5678']) {
        component.guestPhone = krPhone;
        expect(component.getNormalizedPhone()).toBe('+821012345678');
        expect(component.fieldError('phone', true)).toBe('');
      }

      // Explicit leading + E.164 is preserved stripped of spaces/dots/hyphens regardless of selectedCountryCode
      component.onCountryCodeChange('+84');
      component.guestPhone = '+82 10-1234.5678';
      expect(component.getNormalizedPhone()).toBe('+821012345678');
      expect(component.fieldError('phone', true)).toBe('');

      // F4: openPhoneVerifyModal() validates ONLY phone without setting submitted() or triggering Name/Email alerts
      component.guestName = '';
      component.guestEmail = '';
      component.guestPhone = '123';
      component.openPhoneVerifyModal();
      fixture.detectChanges();

      expect(component.phoneVerifyAttempted()).toBe(true);
      expect(component.submitted()).toBe(false);
      expect(component.showPhoneOtpModal()).toBe(false);
      expect(el.querySelector('#hold-name-error')).toBeNull();
      expect(el.querySelector('#hold-email-error')).toBeNull();
      expect(el.querySelector('#hold-phone-error')?.getAttribute('role')).toBe('alert');
      expect(el.querySelectorAll('[role="alert"]')).toHaveLength(1);

      // F1: Focus-within invalid ring replaces normal focus-ring when phone is invalid
      expect(phoneWrapper?.className).toContain('border-[var(--control-invalid)]');
      expect(phoneWrapper?.className).toContain('focus-within:ring-[var(--control-invalid)]');
      expect(phoneWrapper?.className).toContain('focus-within:border-[var(--control-invalid)]');
      expect(phoneWrapper?.className).not.toContain('focus-within:ring-[var(--focus-ring)]');

      // Fixing phone to '912 345 678' and clicking OTP opens modal while Name & Email remain error-free
      component.guestPhone = '912 345 678';
      component.openPhoneVerifyModal();
      fixture.detectChanges();
      expect(component.showPhoneOtpModal()).toBe(true);
      expect(component.submitted()).toBe(false);
      expect(el.querySelectorAll('[role="alert"]')).toHaveLength(0);

      // F14 & F22: Breakdown ISO dates render as DD/MM/YYYY, non-breaking Hotline 1900 6868, and TD-4 copy
      const pricingText = el.querySelector('[data-testid="hold-summary-pricing-group"]')?.textContent ?? '';
      expect(pricingText).toContain('Tiền phòng đêm 08/12/2026');
      expect(pricingText).toContain('Tiền phòng đêm 09/12/2026');
      expect(pricingText).toContain('Thuộc lịch ưu đãi');
      expect(pricingText).toContain('Ngoài lịch ưu đãi');
      expect(pricingText).not.toContain('2026-12-08');

      const sepaySection = el.querySelector('[data-testid="sepay-vietqr-method-card"]');
      expect(sepaySection?.querySelector('p')?.textContent).toContain('Hotline\u00a01900\u00a06868');
      expect(sepaySection?.querySelector('p')?.className).toContain('text-pretty');
    });

    it('resets verified OTP state immediately when phone or country code changes, and validates full form before auto-creating hold on OTP callback (Run-13 F2)', () => {
      component.booking.set(null);
      component.property.set(sampleProperty);
      component.quote.set(sampleQuote);
      component.onCountryCodeChange('+84');
      component.guestPhone = '0912 345 678';
      component.guestName = '';
      component.guestEmail = '';
      fixture.detectChanges();

      // 1. OTP verified while Name/Email are still empty -> keeps green verified token & focuses #hold-name without calling createHold
      component.onPhoneVerifiedForHold({
        success: true,
        phoneNumber: '+84912345678',
        firebaseIdToken: 'verified-tok-1',
      });
      fixture.detectChanges();

      expect(mockBookingService.createHold).not.toHaveBeenCalled();
      expect(component.isPhoneOtpVerified()).toBe(true);
      expect(component.verifiedFirebaseIdToken()).toBe('verified-tok-1');
      expect(component.verifiedE164Phone()).toBe('+84912345678');
      expect(component.fieldError('name', true)).toBe('Vui lòng nhập họ và tên.');

      // 2. Re-formatting spaces on the SAME E.164 phone keeps verification intact
      component.guestPhone = '912345678';
      expect(component.isPhoneOtpVerified()).toBe(true);
      expect(component.verifiedFirebaseIdToken()).toBe('verified-tok-1');

      // 3. Editing phone digits immediately clears stale green verified badge & token
      component.guestPhone = '0912 345 679';
      expect(component.isPhoneOtpVerified()).toBe(false);
      expect(component.verifiedFirebaseIdToken()).toBeNull();
      expect(component.verifiedE164Phone()).toBeNull();

      // 4. Re-verify with complete valid form -> immediately executes createHold
      component.guestName = 'Nguyễn Văn Hoàng';
      component.guestEmail = 'hoang.nguyen@example.com';
      component.onPhoneVerifiedForHold({
        success: true,
        phoneNumber: '+84912345679',
        firebaseIdToken: 'verified-tok-2',
      });
      expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);

      // 5. Changing country code also invalidates verified E.164 phone
      component.onCountryCodeChange('+60');
      expect(component.isPhoneOtpVerified()).toBe(false);
      expect(component.verifiedFirebaseIdToken()).toBeNull();
      expect(component.verifiedE164Phone()).toBeNull();
    });

    it('toggles hold-payment-scope-selector between deposit (30%) and full (100%), sends preferFullPayment in createHold, and passes paymentScope queryParam', () => {
      component.booking.set(null);
      fillValidContactForm();
      component.quote.set({
        ...sampleQuote,
        totalAmount: 1500000,
        depositRequired: 450000,
        depositRatePercent: 30
      });
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const selector = el.querySelector('[data-testid="hold-payment-scope-selector"]');
      expect(selector).not.toBeNull();
      expect(component.paymentScope()).toBe('deposit');

      const depositOption = el.querySelector<HTMLElement>('[data-testid="hold-payment-scope-deposit"]');
      const fullOption = el.querySelector<HTMLElement>('[data-testid="hold-payment-scope-full"]');
      expect(depositOption?.textContent?.replace(/\s+/g, ' ')).toContain('Đặt cọc giữ chỗ (30%)');
      expect(depositOption?.textContent).toMatch(/450[.,]000/);
      expect(depositOption?.textContent).toMatch(/1[.,]050[.,]000/);
      expect(fullOption?.textContent?.replace(/\s+/g, ' ')).toContain('Thanh toán trước 100%');
      expect(fullOption?.textContent).toMatch(/1[.,]500[.,]000/);
      expect(fullOption?.textContent).toContain('Trả đủ tiền phòng, chưa bao gồm dịch vụ phát sinh');

      // Toggle to 'full' and submit createHold
      fullOption?.click();
      fixture.detectChanges();
      expect(component.paymentScope()).toBe('full');

      const summary = el.querySelector('[data-testid="pre-hold-deposit-policy-box"]');
      expect(summary?.textContent).toContain('Thanh toán trước toàn bộ (100%)');
      expect(summary?.textContent).toMatch(/1[.,]500[.,]000/);
      expect(summary?.textContent).not.toContain('30% cọc');
      expect(el.querySelector('[data-testid="sepay-vietqr-method-card"]')?.textContent).toContain('Thanh toán toàn bộ');
      component.confirmBooking();
      expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);
      expect(mockBookingService.createHold).toHaveBeenCalledWith(
        expect.objectContaining({
          preferFullPayment: true
        })
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/booking/status', 'tok-hold-abc-123'], {
        queryParams: { paymentMethod: 'VietQR', paymentScope: 'full' }
      });

      // Post-hold CTA reflects full scope when paymentScope is 'full'
      component.booking.set({ ...sampleBookingDetail, preferFullPayment: true });
      fixture.detectChanges();
      const postHoldCta = el.querySelector('[data-testid="post-hold-vietqr-cta"]');
      expect(postHoldCta?.textContent).toContain('Thanh toán toàn bộ qua VietQR');
      expect(postHoldCta?.textContent).toMatch(/1[.,]500[.,]000/);

      // Toggle back to 'deposit' when returning to pre-hold form
      component.booking.set(null);
      fixture.detectChanges();
      el.querySelector<HTMLElement>('[data-testid="hold-payment-scope-deposit"]')?.click();
      fixture.detectChanges();
      expect(component.paymentScope()).toBe('deposit');

      mockBookingService.createHold.mockClear();
      component.confirmBooking();
      expect(mockBookingService.createHold).toHaveBeenCalledWith(
        expect.objectContaining({
          preferFullPayment: false
        })
      );
    });

    it('clamps paymentScope to full and hides hold-payment-scope-selector when depositRequired is 0 or >= quoteTotal', () => {
      const zeroDepositQuote = {
        ...sampleQuote,
        totalAmount: 800000,
        depositRequired: 0,
        depositRatePercent: 0
      };
      mockBookingService.calculateQuote.mockReturnValue(of(zeroDepositQuote));
      component.booking.set(null);
      fillValidContactForm();
      component.quote.set(zeroDepositQuote);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(component.paymentScope()).toBe('full');
      expect(el.querySelector('[data-testid="hold-payment-scope-selector"]')).toBeNull();

      // Also clamps to full when depositRequired >= quoteTotal (100% deposit policy)
      component.quote.set({
        ...sampleQuote,
        totalAmount: 800000,
        depositRequired: 800000,
        depositRatePercent: 100
      });
      fixture.detectChanges();
      expect(component.paymentScope()).toBe('full');
      expect(el.querySelector('[data-testid="hold-payment-scope-selector"]')).toBeNull();

      component.confirmBooking();
      expect(mockBookingService.createHold).toHaveBeenCalledWith(
        expect.objectContaining({
          preferFullPayment: true
        })
      );
    });
  });
});

describe('BookingHoldPageComponent (Logged-in Account Card, Book-for-other & ReturnUrl)', () => {
  const sampleProperty = {
    propertyId: 'prop-dalat-1',
    tenantId: 'tenant-1',
    tenantBrandName: 'LuxeStay Collection',
    name: 'Khách sạn LuxeStay Đà Lạt',
    slug: 'luxestay-da-lat',
    code: 'LSD01',
    propertyType: 'Hotel' as any,
    allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
    addressLine: '12 Hoàng Hoa Thám',
    wardName: 'Phường 10',
    provinceName: 'Lâm Đồng',
    provinceCode: 'VN-35',
    thumbnailUrl: '/images/prop.jpg',
    galleryUrls: ['/images/prop.jpg'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    allowDailyBooking: true,
    allowHourlyBooking: true,
    allowOvernightBooking: true,
    availableRoomTypes: []
  } as unknown as PublicPropertyDto;

  const sampleQuote: QuoteDto = {
    propertyId: 'prop-dalat-1',
    roomTypeId: 'rt-deluxe-1',
    roomTypeName: 'Phòng Deluxe Hướng Núi',
    rentalType: 'Daily',
    totalAmount: 1500000,
    currency: 'VND',
    expiresAtUtc: '2099-12-31T23:59:59Z',
    breakdown: [
      { description: 'Tiền phòng 2 đêm', unitPrice: 750000, quantity: 2, amount: 1500000 }
    ],
    appliedPolicies: {
      maxHourlyHours: 6,
      bufferMinutes: 30,
      checkInTime: '14:00' as any,
      checkOutTime: '12:00' as any
    }
  };

  function setupHoldModule(options: {
    authService: { isLoggedIn: boolean; currentUser: unknown };
    guestMe?: unknown;
  }) {
    const mockBookingService = {
      getPropertyBySlug: vi.fn().mockReturnValue(of(sampleProperty)),
      calculateQuote: vi.fn().mockReturnValue(of(sampleQuote)),
      createHold: vi.fn().mockReturnValue(of({
        reservationId: 'res-logged-001',
        lookupToken: 'tok-logged-001',
        propertyName: sampleProperty.name,
        roomTypeName: sampleQuote.roomTypeName,
        totalAmount: 1500000,
        depositRequired: 450000,
        holdExpiresAtUtc: '2099-10-20T07:15:00Z',
        secondsRemaining: 900,
        status: 'PendingPayment',
        isPhoneVerified: true
      } as GuestHoldDto)),
      getBookingByToken: vi.fn(),
      extendHold: vi.fn()
    };

    const queryParams = {
      propertySlug: 'luxestay-da-lat',
      roomTypeId: 'rt-deluxe-1',
      rentalType: 'Daily',
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-22',
      guests: 2
    };

    TestBed.configureTestingModule({
      imports: [BookingHoldPageComponent, FormFieldComponent, FormControlDirective],
      providers: [
        provideRouter([]),
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: AlertService, useValue: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() } },
        { provide: AuthService, useValue: options.authService },
        {
          provide: GuestAccountService,
          useValue: {
            getMe: vi.fn().mockReturnValue(of(options.guestMe)),
            getLoyaltyProfile: vi.fn().mockReturnValue(of({ memberships: [] }))
          }
        },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of(queryParams),
            queryParamMap: of({ get: (k: string) => (queryParams as Record<string, unknown>)[k] ?? null }),
            paramMap: of({ get: () => null }),
            snapshot: {
              queryParams,
              queryParamMap: { get: (k: string) => (queryParams as Record<string, unknown>)[k] ?? null },
              paramMap: { get: () => null }
            }
          }
        }
      ]
    });

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(BookingHoldPageComponent);
    return { fixture, component: fixture.componentInstance, mockBookingService, router };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
    sessionStorage.clear();
  });

  it('(a) anonymous user sees hold-guest-signin-callout, manual inputs, and OTP submit CTA', () => {
    const { fixture } = setupHoldModule({
      authService: { isLoggedIn: false, currentUser: null },
      guestMe: null
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const callout = el.querySelector('[data-testid="hold-guest-signin-callout"]');
    expect(callout).not.toBeNull();
    const loginLink = callout?.querySelector<HTMLAnchorElement>('a');
    expect(loginLink?.getAttribute('href')).toContain('/auth/login');
    expect(loginLink?.getAttribute('href')).toContain('portal=guest');
    expect(loginLink?.getAttribute('href')).toContain('returnUrl=');

    expect(el.querySelector('[data-testid="hold-verified-account-card"]')).toBeNull();
    expect(el.querySelector('#hold-name')).not.toBeNull();
    expect(el.querySelector('#hold-phone')).not.toBeNull();
    expect(el.querySelector('#hold-email')).not.toBeNull();
    expect(el.querySelector('[data-testid="hold-special-requests-details"]')).not.toBeNull();

    const submitBtn = el.querySelector<HTMLButtonElement>('form button[type="submit"]');
    expect(submitBtn?.textContent).toContain('Nhận mã SMS để giữ phòng');
  });

  it('(b) logged-in complete verified user sees hold-verified-account-card, hides manual inputs by default, and submits createHold without opening PhoneOtpModal', () => {
    const verifiedUser = {
      id: 'usr-verified-1',
      fullName: 'Nguyễn Văn Verified',
      email: 'verified.member@luxestay.vn',
      phoneNumber: '+84912345678',
      isPhoneVerified: true,
      globalRole: 'Customer',
      tenantId: null
    };
    const { fixture, component, mockBookingService } = setupHoldModule({
      authService: { isLoggedIn: true, currentUser: verifiedUser },
      guestMe: {
        id: 'usr-verified-1',
        fullName: 'Nguyễn Văn Verified',
        email: 'verified.member@luxestay.vn',
        phoneNumber: '+84912345678',
        emailVerified: true,
        phoneVerified: true,
        capabilities: { canEditName: true, canViewBookings: true }
      }
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="hold-guest-signin-callout"]')).toBeNull();

    const card = el.querySelector('[data-testid="hold-verified-account-card"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Nguyễn Văn Verified');
    expect(card?.textContent).toContain('+84912345678');
    expect(card?.textContent).toContain('verified.member@luxestay.vn');
    expect(card?.textContent).toContain('SĐT đã xác thực');

    // Manual inputs hidden by default when complete verified profile is present
    expect(el.querySelector('#hold-name')).toBeNull();
    expect(el.querySelector('#hold-phone')).toBeNull();
    expect(el.querySelector('#hold-email')).toBeNull();
    expect(el.querySelector('[data-testid="hold-special-requests-details"]')).not.toBeNull();

    const submitBtn = el.querySelector<HTMLButtonElement>('form button[type="submit"]')!;
    expect(submitBtn.textContent).toContain('Xác nhận giữ phòng ngay');

    submitBtn.click();
    fixture.detectChanges();

    expect(component.showPhoneOtpModal()).toBe(false);
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);
    expect(mockBookingService.createHold).toHaveBeenCalledWith(
      expect.objectContaining({
        guestUserId: 'usr-verified-1',
        guestName: 'Nguyễn Văn Verified',
        guestEmail: 'verified.member@luxestay.vn',
        guestPhone: '+84912345678'
      })
    );
  });

  it('(c) toggling hold-book-for-other-toggle reveals recipient inputs, keeps verified bypass, and untoggling restores account profile', () => {
    const verifiedUser = {
      id: 'usr-verified-2',
      fullName: 'Trần Thị Chính Chủ',
      email: 'chinhchu@luxestay.vn',
      phoneNumber: '+84909888777',
      isPhoneVerified: true,
      globalRole: 'Customer',
      tenantId: null
    };
    const { fixture, component, mockBookingService } = setupHoldModule({
      authService: { isLoggedIn: true, currentUser: verifiedUser },
      guestMe: {
        id: 'usr-verified-2',
        fullName: 'Trần Thị Chính Chủ',
        email: 'chinhchu@luxestay.vn',
        phoneNumber: '+84909888777',
        emailVerified: true,
        phoneVerified: true,
        capabilities: { canEditName: true, canViewBookings: true }
      }
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector<HTMLInputElement>('[data-testid="hold-book-for-other-toggle"]')!;
    expect(toggle).not.toBeNull();
    expect(toggle.checked).toBe(false);
    expect(el.querySelector('#hold-name')).toBeNull();

    // Toggle ON -> reveals cleared recipient inputs and keeps verified bypass
    toggle.click();
    fixture.detectChanges();

    expect(component.bookingForSomeoneElse()).toBe(true);
    expect(el.querySelector('#hold-name')).not.toBeNull();
    expect(el.querySelector('#hold-phone')).not.toBeNull();
    expect(el.querySelector('#hold-email')).not.toBeNull();
    expect(component.guestName).toBe('');
    expect(component.guestPhone).toBe('');
    expect(component.guestEmail).toBe('');
    expect(el.textContent).toContain('Khi đặt phòng hộ, bạn không cần nhận mã SMS lần nữa.');

    // Fill recipient details and submit -> bypasses PhoneOtpModal
    component.guestName = 'Lê Văn Người Nhận';
    component.guestPhone = '0987654321';
    component.guestEmail = 'nguoinhan@example.com';
    fixture.detectChanges();

    component.confirmBooking();
    expect(component.showPhoneOtpModal()).toBe(false);
    expect(mockBookingService.createHold).toHaveBeenCalledWith(
      expect.objectContaining({
        guestUserId: 'usr-verified-2',
        guestName: 'Lê Văn Người Nhận',
        guestEmail: 'nguoinhan@example.com',
        guestPhone: '+84987654321'
      })
    );

    // Toggle OFF -> restores account profile and hides manual inputs
    toggle.click();
    fixture.detectChanges();

    expect(component.bookingForSomeoneElse()).toBe(false);
    expect(component.guestName).toBe('Trần Thị Chính Chủ');
    expect(component.guestEmail).toBe('chinhchu@luxestay.vn');
    expect(component.getNormalizedPhone()).toBe('+84909888777');
    expect(el.querySelector('#hold-name')).toBeNull();
  });

  it('(d) logged-in phone-only user with synthetic @phone.hotelsaas.local email keeps inputs open to collect real email', () => {
    const phoneOnlyUser = {
      id: 'usr-phone-only-1',
      fullName: 'Khách SĐT',
      email: '0912345678@phone.hotelsaas.local',
      phoneNumber: '+84912345678',
      isPhoneVerified: true,
      globalRole: 'Customer',
      tenantId: null
    };
    const { fixture, component } = setupHoldModule({
      authService: { isLoggedIn: true, currentUser: phoneOnlyUser },
      guestMe: {
        id: 'usr-phone-only-1',
        fullName: 'Khách SĐT',
        email: '0912345678@phone.hotelsaas.local',
        phoneNumber: '+84912345678',
        emailVerified: false,
        phoneVerified: true,
        capabilities: { canEditName: true, canViewBookings: true }
      }
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const card = el.querySelector('[data-testid="hold-verified-account-card"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Chưa có email thực — vui lòng nhập email bên dưới');
    expect(card?.textContent).not.toContain('@phone.hotelsaas.local');

    expect(component.hasCompleteVerifiedProfile()).toBe(false);
    expect(component.showGuestInputFields()).toBe(true);
    expect(el.querySelector('#hold-name')).not.toBeNull();
    expect(el.querySelector('#hold-phone')).not.toBeNull();
    expect(el.querySelector('#hold-email')).not.toBeNull();
    expect(component.guestName).toBe('Khách SĐT');
    expect(component.guestEmail).toBe('');
    expect(component.getNormalizedPhone()).toBe('+84912345678');
  });

  it('(e) ignores stale invalid/different sessionStorage draft contact fields for logged-in complete verified user while preserving specialRequests', () => {
    sessionStorage.setItem(
      'luxestay_hold_draft_luxestay-da-lat_rt-deluxe-1',
      JSON.stringify({
        guestName: 'A',
        guestPhone: '090',
        guestEmail: 'bad-draft-email',
        selectedCountryCode: '+1',
        specialRequests: 'Phòng tầng cao yên tĩnh'
      })
    );

    const verifiedUser = {
      id: 'usr-verified-3',
      fullName: 'Phạm Minh Chính Chủ',
      email: 'minh.verified@luxestay.vn',
      phoneNumber: '+84912345678',
      isPhoneVerified: true,
      globalRole: 'Customer',
      tenantId: null
    };
    const { fixture, component, mockBookingService } = setupHoldModule({
      authService: { isLoggedIn: true, currentUser: verifiedUser },
      guestMe: {
        id: 'usr-verified-3',
        fullName: 'Phạm Minh Chính Chủ',
        email: 'minh.verified@luxestay.vn',
        phoneNumber: '+84912345678',
        emailVerified: true,
        phoneVerified: true,
        capabilities: { canEditName: true, canViewBookings: true }
      }
    });
    fixture.detectChanges();

    expect(component.hasCompleteVerifiedProfile()).toBe(true);
    expect(component.showGuestInputFields()).toBe(false);
    expect(component.specialRequests()).toBe('Phòng tầng cao yên tĩnh');

    component.confirmBooking();
    expect(component.showPhoneOtpModal()).toBe(false);
    expect(mockBookingService.createHold).toHaveBeenCalledTimes(1);
    expect(mockBookingService.createHold).toHaveBeenCalledWith(
      expect.objectContaining({
        guestUserId: 'usr-verified-3',
        guestName: 'Phạm Minh Chính Chủ',
        guestEmail: 'minh.verified@luxestay.vn',
        guestPhone: '+84912345678',
        specialRequests: 'Phòng tầng cao yên tĩnh'
      })
    );
  });
});
