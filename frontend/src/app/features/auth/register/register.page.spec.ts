import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { JSDOM } from 'jsdom';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterPage } from './register.page';
import { AuthService } from '../../../core/services/auth.service';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node
  });
}
try { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); } catch {}

describe('RegisterPage accessibility, semantic tokens & submission handling', () => {
  const mockRegister = vi.fn();
  const mockGoogleLogin = vi.fn();
  const mockRenderGoogleButton = vi.fn();
  const mockSendPhoneOtp = vi.fn();
  const mockNotification = {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockRenderGoogleButton.mockResolvedValue(false);
    mockSendPhoneOtp.mockResolvedValue({
      success: true,
      isMock: true,
      phoneNumber: '+821012345678',
      message: 'Mã OTP đã được gửi.'
    });
    TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            register: mockRegister,
            googleLogin: mockGoogleLogin
          }
        },
        {
          provide: FirebaseAuthService,
          useValue: {
            sendPhoneOtp: mockSendPhoneOtp,
            verifyPhoneOtp: vi.fn(),
            reset: vi.fn()
          }
        },
        {
          provide: SocialAuthService,
          useValue: {
            renderGoogleButton: mockRenderGoogleButton,
            signInWithGoogle: vi.fn()
          }
        },
        {
          provide: NotificationService,
          useValue: mockNotification
        }
      ]
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function fillValidEmailForm(page: RegisterPage): void {
    page.emailRegisterForm.setValue({
      fullName: 'Nguyễn Văn A',
      email: 'guest@example.com',
      password: 'Password@123',
      confirmPassword: 'Password@123'
    });
  }

  it('rejects whitespace-only names before registration', () => {
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.emailRegisterForm.patchValue({ fullName: '   ' });
    page.onEmailSubmit();
    expect(page.fullNameError).toBe('Họ tên không được để trống');
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('keeps Google above both signup methods and maintains a usable fallback when the SDK renders nothing', async () => {
    mockRenderGoogleButton.mockResolvedValueOnce(true);
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const google = el.querySelector<HTMLButtonElement>('[data-testid="google-fallback-btn"]')!;
    const tabs = el.querySelector('[role="tablist"]')!;
    expect(google.textContent).toContain('Tiếp tục với Google');
    expect(google.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    el.querySelector<HTMLButtonElement>('#register-tab-phone')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="google-fallback-btn"]')).toBe(google);
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(google.disabled).toBe(true);
    expect(mockRenderGoogleButton).toHaveBeenCalledTimes(1);
  });

  it('shows exactly the unmet registration rules and clears match feedback when passwords diverge', () => {
    const fixture = TestBed.createComponent(RegisterPage);
    const el: HTMLElement = fixture.nativeElement;
    const controls = fixture.componentInstance.emailRegisterForm.controls;
    fixture.detectChanges();
    controls.password.setValue('Example1');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const missing = el.querySelectorAll('#password-rules-hint [data-met="false"]');
    expect(missing).toHaveLength(1);
    expect(missing[0].textContent).toContain('Ký tự đặc biệt');
    controls.password.setValue('Example1!');
    controls.confirmPassword.setValue('Example1!');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el.querySelectorAll('#password-rules-hint [data-met="true"]')).toHaveLength(5);
    expect(el.textContent).toContain('Mật khẩu trùng khớp');
    controls.password.setValue('Example2!');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el.textContent).not.toContain('Mật khẩu trùng khớp');
  });

  it('treats bare RegisterResponse { userId, message } as success without setting errorMessage', () => {
    mockRegister.mockReturnValue(
      of({ userId: 'usr-bare-001', message: 'Đăng ký thành công' })
    );

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterPage);
    fillValidEmailForm(fixture.componentInstance);

    fixture.componentInstance.onEmailSubmit();

    expect(mockNotification.success).toHaveBeenCalledWith(
      'Đăng ký tài khoản thành công! Thư xác thực tài khoản đã được gửi đến email của bạn. Vui lòng mở hộp thư để bấm liên kết kích hoạt.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/auth/login']);
    expect(fixture.componentInstance.errorMessage()).toBeNull();
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('treats wrapped ApiResponse { success: true, data: { userId } } as success without setting errorMessage', () => {
    mockRegister.mockReturnValue(
      of({ success: true, data: { userId: 'usr-wrap-002', message: 'OK' } })
    );

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterPage);
    fillValidEmailForm(fixture.componentInstance);

    fixture.componentInstance.onEmailSubmit();

    expect(mockNotification.success).toHaveBeenCalledWith(
      'Đăng ký tài khoản thành công! Thư xác thực tài khoản đã được gửi đến email của bạn. Vui lòng mở hộp thư để bấm liên kết kích hoạt.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/auth/login']);
    expect(fixture.componentInstance.errorMessage()).toBeNull();
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('sets errorMessage when register HTTP call fails', () => {
    mockRegister.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Email đã tồn tại.' } }))
    );

    const fixture = TestBed.createComponent(RegisterPage);
    fillValidEmailForm(fixture.componentInstance);

    fixture.componentInstance.onEmailSubmit();

    expect(mockNotification.success).not.toHaveBeenCalled();
    expect(fixture.componentInstance.errorMessage()).toBe('Email đã tồn tại.');
    expect(fixture.componentInstance.loading()).toBe(false);
  });

  it('renders h1 without eyebrow pill, truthful benefits copy, localized Title, semantic tokens, and dark-mode Google GIS theme (F2, F9, F10)', () => {
    const title = TestBed.inject(Title);
    const themeService = TestBed.inject(ThemeService);
    themeService.setTheme('light');

    try {
      const fixture = TestBed.createComponent(RegisterPage);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(title.getTitle()).toBe('Đăng ký tài khoản — LuxeStay');

      const h1 = el.querySelector('h1');
      expect(h1?.textContent?.trim()).toBe('Tạo tài khoản hội viên');
      expect(h1?.className).toContain('font-display');
      expect(el.querySelector('label[for="email"]')?.textContent).toContain('Email nhận phiếu xác nhận');
      expect(el.textContent).not.toContain('vé phòng');
      expect(h1?.className).toContain('text-balance');
      expect(el.textContent).not.toContain('HỘI VIÊN CHUỖI DI SẢN');
      expect(el.textContent).not.toContain('50 điểm thưởng');

      const subtitle = h1?.nextElementSibling as HTMLElement | null;
      expect(subtitle?.className).toContain('text-pretty');
      expect(subtitle?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Quản lý đặt phòng và tích điểm sau mỗi kỳ lưu trú.'
      );

      expect(el.innerHTML).not.toMatch(/\bslate-|\bbg-white\b|\bemerald-|\bindigo-|text-\[(9|10|11)px\]/);

      fixture.componentInstance.setTab('phone');
      fixture.detectChanges();
      expect(el.innerHTML).not.toMatch(/\bslate-|\bbg-white\b|\bemerald-|\bindigo-|text-\[(9|10|11)px\]/);
      expect(el.textContent).not.toContain('hóa đơn VAT');
      expect(el.textContent?.replace(/\s+/g, ' ')).toContain('Hóa đơn lưu trú PDF');

      expect(mockRenderGoogleButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.any(Function),
        {
          text: 'continue_with',
          locale: 'vi',
          shape: 'rectangular',
          size: 'large',
          width: 360,
          theme: 'outline'
        }
      );

      mockRenderGoogleButton.mockClear();
      themeService.setTheme('dark');
      fixture.detectChanges();
      expect(mockRenderGoogleButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.any(Function),
        {
          text: 'continue_with',
          locale: 'vi',
          shape: 'rectangular',
          size: 'large',
          width: 360,
          theme: 'filled_black'
        }
      );
    } finally {
      themeService.setTheme('light');
    }
  });

  it('binds labels and persistent 4-rule hint to real PrimeNG password inputs, enables submit on load, and guides invalid submit clicks (F6, F8, F14)', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);

    try {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.querySelector('label[for="password"]')).not.toBeNull();
      expect(el.querySelector('label[for="confirmPassword"]')).not.toBeNull();
      expect(el.querySelector('p-password#password')).toBeNull();
      expect(el.querySelector('p-password#confirmPassword')).toBeNull();

      const passwordInput = el.querySelector<HTMLInputElement>('input#password');
      const confirmInput = el.querySelector<HTMLInputElement>('input#confirmPassword');
      expect(passwordInput).not.toBeNull();
      expect(confirmInput).not.toBeNull();
      expect(passwordInput?.getAttribute('placeholder')).toBe('Tạo mật khẩu mới');
      expect(passwordInput?.getAttribute('aria-describedby')).toBe('password-rules-hint');
      const requirements = el.querySelectorAll('#password-rules-hint li');
      expect(requirements).toHaveLength(5);
      expect(requirements[0].textContent).toContain('8 ký tự');

      const submitBtn = el.querySelector<HTMLButtonElement>('#register-tabpanel form button[type="submit"]')!;
      expect(submitBtn.disabled).toBe(false);

      submitBtn.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(mockRegister).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(el.querySelector('input#fullName'));
      expect(el.querySelector('#fullName-error')?.getAttribute('role')).toBe('alert');
      expect(el.querySelector('#email-error')?.getAttribute('role')).toBe('alert');
      expect(el.querySelector('#password-error')?.getAttribute('role')).toBe('alert');
      expect(el.querySelector('#confirmPassword-error')?.getAttribute('role')).toBe('alert');
      expect(passwordInput?.getAttribute('aria-invalid')).toBe('true');
      expect(passwordInput?.getAttribute('aria-describedby')).toBe('password-rules-hint password-error');
    } finally {
      el.remove();
    }
  });

  it('preserves portal and returnUrl queryParams on canonical /auth/login link and enforces 44px footer touch targets', () => {
    TestBed.resetTestingModule();
    const paramMap = convertToParamMap({ portal: 'guest', returnUrl: '/booking/hold' });
    TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(paramMap), snapshot: { queryParamMap: paramMap } } },
        { provide: AuthService, useValue: { register: mockRegister, googleLogin: mockGoogleLogin } },
        { provide: SocialAuthService, useValue: { renderGoogleButton: mockRenderGoogleButton, signInWithGoogle: vi.fn() } },
        { provide: NotificationService, useValue: mockNotification }
      ]
    });

    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const loginLink = el.querySelector<HTMLAnchorElement>('a[href^="/auth/login"]');
    expect(loginLink).not.toBeNull();
    expect(loginLink?.getAttribute('href')).toContain('portal=guest');
    expect(loginLink?.getAttribute('href')).toContain('returnUrl=%2Fbooking%2Fhold');
    expect(loginLink?.className).toContain('min-h-11');

    const partnerLink = el.querySelector<HTMLAnchorElement>('a[href="/auth/partner-register"]');
    expect(partnerLink).not.toBeNull();
    expect(partnerLink?.className).toContain('min-h-11');
  });

  it('implements full WAI-ARIA roving tabindex and ArrowRight/ArrowLeft/Home/End keyboard focus management on tablist (F11)', () => {
    const fixture = TestBed.createComponent(RegisterPage);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);

    try {
      fixture.detectChanges();

      const emailTab = el.querySelector<HTMLButtonElement>('#register-tab-email')!;
      const phoneTab = el.querySelector<HTMLButtonElement>('#register-tab-phone')!;
      const tabPanel = el.querySelector<HTMLElement>('#register-tabpanel')!;

      expect(emailTab.getAttribute('aria-controls')).toBe('register-tabpanel');
      expect(phoneTab.getAttribute('aria-controls')).toBe('register-tabpanel');
      expect(emailTab.getAttribute('tabindex')).toBe('0');
      expect(phoneTab.getAttribute('tabindex')).toBe('-1');
      expect(tabPanel.getAttribute('role')).toBe('tabpanel');
      expect(tabPanel.getAttribute('aria-labelledby')).toBe('register-tab-email');

      emailTab.focus();
      emailTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      fixture.detectChanges();

      expect(fixture.componentInstance.activeTab()).toBe('phone');
      expect(document.activeElement).toBe(phoneTab);
      expect(phoneTab.getAttribute('tabindex')).toBe('0');
      expect(emailTab.getAttribute('tabindex')).toBe('-1');
      expect(tabPanel.getAttribute('aria-labelledby')).toBe('register-tab-phone');

      phoneTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
      fixture.detectChanges();

      expect(fixture.componentInstance.activeTab()).toBe('email');
      expect(document.activeElement).toBe(emailTab);
      expect(emailTab.getAttribute('tabindex')).toBe('0');
      expect(phoneTab.getAttribute('tabindex')).toBe('-1');
      expect(tabPanel.getAttribute('aria-labelledby')).toBe('register-tab-email');

      emailTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance.activeTab()).toBe('phone');
      expect(document.activeElement).toBe(phoneTab);

      phoneTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance.activeTab()).toBe('email');
      expect(document.activeElement).toBe(emailTab);
    } finally {
      el.remove();
    }
  });

  it.each(['0912 345 678', '+84 912 345 678', '84912345678', '912345678'])(
    'passes the Vietnamese number %s to the registration dialog with exactly one calling code',
    (phone) => {
      const page = TestBed.createComponent(RegisterPage).componentInstance;
      page.rawPhoneNumber = phone;
      page.onRegPhoneBlur();
      page.startPhoneRegistration();
      expect(page.phoneError()).toBeNull();
      expect(page.formattedPhoneForModal).toBe('+84912345678');
      expect(page.showPhoneOtpModal()).toBe(true);
    }
  );

  it.each(['0912x345678', '09+12345678', '123456789012345'])(
    'does not auto-send registration SMS after a malformed or oversized number %s loses focus',
    (phone) => {
      const page = TestBed.createComponent(RegisterPage).componentInstance;
      page.rawPhoneNumber = phone;
      page.onRegPhoneBlur();
      page.startPhoneRegistration();
      expect(page.phoneError()).toBeTruthy();
      expect(page.showPhoneOtpModal()).toBe(false);
      expect(mockSendPhoneOtp).not.toHaveBeenCalled();
    }
  );

  it('returns to the original booking and its query after phone registration', () => {
    const page = TestBed.createComponent(RegisterPage).componentInstance;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    page.returnUrl.set('/booking/hold?guests=2&rooms=1');
    page.onPhoneRegistered({ success: true, phoneNumber: '+84912345678' });
    expect(navigate).toHaveBeenCalledWith('/booking/hold?guests=2&rooms=1');
    expect(mockNotification.success).not.toHaveBeenCalled();
  });

  it('hands off mode="register", unified country codes (including MY +60), autoSendOnOpen=true, grouped local phone, and prefilled fullName into PhoneOtpModal (F3, F10, F11, F21)', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    const cmp = fixture.componentInstance;
    cmp.setTab('phone');
    fixture.detectChanges();

    expect(cmp.countryCodes.some((c) => c.code === 'MY' && c.dialCode === '+60')).toBe(true);
    expect(cmp.countryCodes).toHaveLength(15);

    cmp.phoneFullName = 'Kim Minji';
    cmp.selectedDialCode = '+82';
    cmp.rawPhoneNumber = '1012345678';
    cmp.startPhoneRegistration();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cmp.showPhoneOtpModal()).toBe(true);
    expect(cmp.rawPhoneNumber).toBe('10 1234 5678');
    expect(cmp.formattedPhoneForModal).toBe('+821012345678');
    expect(mockSendPhoneOtp).toHaveBeenCalledWith('+821012345678', 'recaptcha-phone-modal');

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#phone-otp-modal-title')?.textContent?.trim()).toBe(
      'Xác thực số điện thoại để đăng ký'
    );
    expect(el.textContent).not.toContain('Đăng nhập qua SMS OTP');
    // Auto-send lands user directly on 6-digit OTP entry step
    expect(el.querySelector<HTMLInputElement>('input#phone-otp-code')).not.toBeNull();

    // Clicking "Đổi số điện thoại" returns to phone step with grouped local number & fullName preserved
    const changePhoneBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Đổi số điện thoại')
    );
    changePhoneBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const modalPhoneInput = el.querySelector<HTMLInputElement>('input#phone-otp-number');
    const modalFullNameInput = el.querySelector<HTMLInputElement>('input#phone-otp-fullname');
    const modalDialSelect = el.querySelector<HTMLSelectElement>('select#phone-otp-dial-code');
    expect(modalDialSelect?.value).toBe('+82');
    expect(modalPhoneInput?.value).toBe('10 1234 5678');
    expect(modalFullNameInput?.value).toBe('Kim Minji');
  });
});
