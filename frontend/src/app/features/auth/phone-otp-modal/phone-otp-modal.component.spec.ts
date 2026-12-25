import '@angular/compiler';
import { SimpleChange } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhoneOtpModalComponent } from './phone-otp-modal.component';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LoginResponse } from '../../../core/models/auth.model';
import { environment } from '../../../../environments/environment';

type EnvWithQuickFill = typeof environment & { enableDevQuickFill?: boolean };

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

describe('PhoneOtpModalComponent', () => {
  const mockSendPhoneOtp = vi.fn();
  const mockVerifyPhoneOtp = vi.fn();
  const mockReset = vi.fn();
  const mockVerifyPhoneFirebase = vi.fn();
  const mockUpdateDisplayName = vi.fn();
  const mockNotification = {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  };
  const envFlags = environment as EnvWithQuickFill;
  let originalQuickFillFlag: boolean | undefined;

  beforeEach(() => {
    originalQuickFillFlag = envFlags.enableDevQuickFill;
    delete envFlags.enableDevQuickFill;
    vi.clearAllMocks();
    mockUpdateDisplayName.mockReturnValue(of({ success: true }));
    TestBed.configureTestingModule({
      imports: [PhoneOtpModalComponent],
      providers: [
        {
          provide: FirebaseAuthService,
          useValue: {
            sendPhoneOtp: mockSendPhoneOtp,
            verifyPhoneOtp: mockVerifyPhoneOtp,
            reset: mockReset
          }
        },
        {
          provide: AuthService,
          useValue: {
            verifyPhoneFirebase: mockVerifyPhoneFirebase,
            updateDisplayName: mockUpdateDisplayName
          }
        },
        {
          provide: NotificationService,
          useValue: mockNotification
        }
      ]
    });
  });

  afterEach(() => {
    if (originalQuickFillFlag === undefined) {
      delete envFlags.enableDevQuickFill;
    } else {
      envFlags.enableDevQuickFill = originalQuickFillFlag;
    }
    TestBed.resetTestingModule();
  });

  it('switches the active booking verification dialog without losing input or resending an SMS', () => {
    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    component.visible = true;
    component.mode = 'verify-for-booking';
    component.step.set('otp');
    component.countdown.set(37);
    component.otpCode = '12';
    component.errorMessage.set('Mã OTP phải bao gồm 6 chữ số.');
    fixture.detectChanges();
    expect(el.textContent).toContain('Xác thực số điện thoại để giữ phòng');
    try {
      component.i18n.setLocale('en');
      fixture.detectChanges();
      expect(el.textContent).toContain('Verify your phone to hold a room');
      expect(el.querySelector('[role="alert"]')?.textContent).toContain('Enter the 6-digit verification code.');
      expect(el.querySelector('button[aria-label="Close verification dialog"]')).not.toBeNull();
      expect(el.textContent).toContain('Resend code in 37s');
    } finally {
      component.i18n.setLocale('vi');
    }
    fixture.detectChanges();
    expect(el.textContent).toContain('Mã OTP phải bao gồm 6 chữ số.');
    expect(component.otpCode).toBe('12');
    expect(component.step()).toBe('otp');
    expect(mockSendPhoneOtp).not.toHaveBeenCalled();
    expect(mockVerifyPhoneOtp).not.toHaveBeenCalled();
  });

  it('renders dialog semantics, explicit label/input pairs, 44px targets, semantic tokens, and zero developer jargon (F3)', () => {
    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    fixture.componentInstance.visible = true;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const dialog = el.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('phone-otp-modal-title');
    expect(el.querySelector('#phone-otp-modal-title')?.textContent?.trim()).toBe('Đăng nhập bằng mã SMS');

    const closeBtn = el.querySelector('button[aria-label="Đóng hộp thoại xác thực số điện thoại"]');
    expect(closeBtn).not.toBeNull();
    expect(closeBtn?.className).toContain('min-h-11');

    expect(el.querySelector('label[for="phone-otp-number"]')).not.toBeNull();
    expect(el.querySelector('input#phone-otp-number')?.className).toContain('min-h-11');
    // Upfront display name input is omitted in login mode to remove friction for existing users
    expect(el.querySelector('label[for="phone-otp-fullname"]')).toBeNull();
    expect(el.querySelector('input#phone-otp-fullname')).toBeNull();
    expect(el.querySelector('[data-testid="otp-switch-to-password"]')).not.toBeNull();

    expect(el.textContent).toContain('Xác thực bảo mật qua tin nhắn SMS');
    expect(el.textContent).not.toMatch(/Firebase|reCAPTCHA|Google Identity Platform/);
    expect(el.innerHTML).not.toMatch(/\bbg-white\b|\bslate-|\bemerald-|\bindigo-|text-\[(9|10|11)px\]|\bh-10\b|\bmin-h-10\b/);

    fixture.componentInstance.errorMessage.set('Số điện thoại chưa đúng định dạng.');
    fixture.detectChanges();
    const alertEl = el.querySelector('[role="alert"]');
    expect(alertEl?.textContent).toContain('Số điện thoại chưa đúng định dạng.');
  });

  it('gates demo quick-fill controls behind environment.enableDevQuickFill instead of runtime isDevMode (F16)', () => {
    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    fixture.componentInstance.visible = true;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // Default (enableDevQuickFill unset / false): hidden and no-op
    expect(el.querySelector('[data-testid="otp-dev-quick-fill-phone"]')).toBeNull();
    fixture.componentInstance.quickFillDemoPhone();
    expect(fixture.componentInstance.phoneNumber).toBe('');
    fixture.componentInstance.quickFillOtp('123456');
    expect(fixture.componentInstance.otpCode).toBe('');

    // Explicitly enabled in dev config
    envFlags.enableDevQuickFill = true;
    const devFixture = TestBed.createComponent(PhoneOtpModalComponent);
    devFixture.componentInstance.visible = true;
    devFixture.detectChanges();
    const devEl = devFixture.nativeElement as HTMLElement;

    const demoPhoneBtn = devEl.querySelector<HTMLButtonElement>('[data-testid="otp-dev-quick-fill-phone"]');
    expect(demoPhoneBtn).not.toBeNull();
    expect(demoPhoneBtn?.className).toContain('min-h-11');
    demoPhoneBtn?.click();
    expect(devFixture.componentInstance.phoneNumber).toBe('0123456789');

    devFixture.componentInstance.step.set('otp');
    devFixture.detectChanges();
    expect(devEl.querySelector('label[for="phone-otp-code"]')).not.toBeNull();
    expect(devEl.querySelector('input#phone-otp-code')).not.toBeNull();

    const demoOtpBtn = devEl.querySelector<HTMLButtonElement>('[data-testid="otp-dev-quick-fill-code"]');
    expect(demoOtpBtn).not.toBeNull();
    demoOtpBtn?.click();
    expect(devFixture.componentInstance.otpCode).toBe('123456');
  });

  it('transitions to otp step when sendOtp succeeds', async () => {
    mockSendPhoneOtp.mockResolvedValue({
      success: true,
      isMock: true,
      phoneNumber: '+84987654321',
      message: 'Mã OTP là 123456'
    });

    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    fixture.componentInstance.visible = true;
    fixture.componentInstance.phoneNumber = '0987654321';
    fixture.detectChanges();

    await fixture.componentInstance.sendOtp();
    fixture.detectChanges();

    expect(mockSendPhoneOtp).toHaveBeenCalledWith('0987654321', 'recaptcha-phone-modal');
    expect(fixture.componentInstance.step()).toBe('otp');
    expect(fixture.componentInstance.normalizedPhone()).toBe('+84987654321');
    expect(fixture.componentInstance.countdown()).toBe(60);

    fixture.componentInstance.closeModal();
  });

  it('verifies otp with localized loading copy and completes login workflow', async () => {
    let resolveVerify!: (val: { success: boolean; idToken: string; phoneNumber: string }) => void;
    mockVerifyPhoneOtp.mockReturnValue(
      new Promise((resolve) => {
        resolveVerify = resolve;
      })
    );

    const mockLoginResponse: LoginResponse = {
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      expiresAtUtc: '2026-12-31T00:00:00Z',
      user: {
        id: 'u1',
        fullName: 'Test User',
        email: 'test@example.com',
        globalRole: 'Customer',
        tenantId: null
      },
      memberships: []
    };
    mockVerifyPhoneFirebase.mockReturnValue(of(mockLoginResponse));

    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    fixture.componentInstance.visible = true;
    fixture.componentInstance.phoneNumber = '0987654321';
    fixture.componentInstance.otpCode = '123456';
    fixture.componentInstance.step.set('otp');
    fixture.detectChanges();

    const emittedResults: Array<{ success: boolean; loginResponse?: LoginResponse; phoneNumber: string }> = [];
    fixture.componentInstance.verified.subscribe((res) => {
      emittedResults.push(res);
    });

    const verifyPromise = fixture.componentInstance.verifyOtp();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Đang kiểm tra mã xác thực...');
    expect(el.textContent).not.toMatch(/Firebase|reCAPTCHA|Google Identity Platform/);
    expect(el.innerHTML).not.toMatch(/\bbg-white\b|\bslate-|\bemerald-|\bindigo-|text-\[(9|10|11)px\]/);

    resolveVerify({
      success: true,
      idToken: 'dev-mock-token:+84987654321',
      phoneNumber: '+84987654321'
    });
    await verifyPromise;

    expect(mockVerifyPhoneOtp).toHaveBeenCalledWith('123456');
    expect(mockVerifyPhoneFirebase).toHaveBeenCalledWith({
      firebaseIdToken: 'dev-mock-token:+84987654321',
      fullName: undefined,
      rememberMe: true
    });
    expect(mockNotification.success).toHaveBeenCalled();
    expect(emittedResults[0]?.success).toBe(true);
    expect(fixture.componentInstance.visible).toBe(false);
  });

  it('releases cdkTrapFocus/backdrop pointer-events during pending security check and exposes 44px cancel button after 8s', async () => {
    vi.useFakeTimers();
    try {
      let resolvePendingSend!: (val: { success: boolean; isMock: boolean; phoneNumber: string; message?: string }) => void;
      mockSendPhoneOtp.mockReturnValue(
        new Promise((resolve) => {
          resolvePendingSend = resolve;
        })
      );

      const fixture = TestBed.createComponent(PhoneOtpModalComponent);
      fixture.componentInstance.visible = true;
      fixture.componentInstance.phoneNumber = '0987654321';
      fixture.detectChanges();

      const dialogBefore = (fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]');
      expect(dialogBefore?.classList.contains('z-[60]')).toBe(true);
      expect(dialogBefore?.classList.contains('pointer-events-none')).toBe(false);
      expect(dialogBefore?.classList.contains('backdrop-blur-xs')).toBe(true);

      const sendPromise = fixture.componentInstance.sendOtp();
      fixture.detectChanges();

      expect(fixture.componentInstance.awaitingRecaptcha()).toBe(true);
      expect(fixture.componentInstance.showRecaptchaCancel()).toBe(false);
      const el = fixture.nativeElement as HTMLElement;
      const dialogDuring = el.querySelector('[role="dialog"]');
      expect(dialogDuring?.classList.contains('pointer-events-none')).toBe(true);
      expect(dialogDuring?.classList.contains('backdrop-blur-xs')).toBe(false);
      expect(dialogDuring?.firstElementChild?.classList.contains('pointer-events-auto')).toBe(true);
      expect(el.textContent?.replace(/\s+/g, ' ')).toContain(
        'Nếu khung xác minh bảo mật hiện ra, vui lòng hoàn thành để nhận mã SMS.'
      );
      expect(el.textContent).not.toMatch(/reCAPTCHA|Firebase|Google Identity Platform/);
      expect(el.textContent).not.toContain('Hủy & Thử lại');

      vi.advanceTimersByTime(8000);
      fixture.detectChanges();

      expect(fixture.componentInstance.showRecaptchaCancel()).toBe(true);
      const cancelBtn = Array.from(el.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Hủy & Thử lại')
      );
      expect(cancelBtn).toBeDefined();
      expect(cancelBtn?.className).toContain('min-h-11');

      cancelBtn?.click();
      fixture.detectChanges();

      expect(mockReset).toHaveBeenCalledTimes(1);
      expect(fixture.componentInstance.loading()).toBe(false);
      expect(fixture.componentInstance.awaitingRecaptcha()).toBe(false);
      expect(fixture.componentInstance.showRecaptchaCancel()).toBe(false);
      expect(dialogDuring?.classList.contains('pointer-events-none')).toBe(false);

      // Late resolution from cancelled promise must not transition step
      resolvePendingSend({ success: true, isMock: false, phoneNumber: '+84987654321' });
      await sendPromise;
      expect(fixture.componentInstance.step()).toBe('phone');
    } finally {
      vi.useRealTimers();
    }
  });

  it('parses international E.164 initialPhoneNumber, renders register title & dial-code select, prefills fullName, and styles disabled CTAs with high-contrast tokens (F3, F15)', async () => {
    mockSendPhoneOtp.mockResolvedValue({
      success: true,
      isMock: true,
      phoneNumber: '+821012345678',
      message: 'Mã OTP đã gửi'
    });

    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    const cmp = fixture.componentInstance;
    cmp.visible = true;
    cmp.mode = 'register';
    cmp.dialCode = '+82';
    cmp.initialFullName = 'Kim Minji';
    cmp.initialPhoneNumber = '+821012345678';
    cmp.ngOnChanges({
      visible: new SimpleChange(false, true, true),
      dialCode: new SimpleChange('+84', '+82', true),
      initialFullName: new SimpleChange('', 'Kim Minji', true),
      initialPhoneNumber: new SimpleChange(undefined, '+821012345678', true)
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#phone-otp-modal-title')?.textContent?.trim()).toBe(
      'Xác thực số điện thoại để đăng ký'
    );

    const dialSelect = el.querySelector<HTMLSelectElement>('select#phone-otp-dial-code');
    expect(dialSelect).not.toBeNull();
    expect(dialSelect?.className).toContain('min-h-11');
    const optionValues = Array.from(dialSelect?.options ?? []).map((o) => o.value);
    for (const code of ['+84', '+82', '+81', '+65', '+60', '+66', '+86', '+886', '+852', '+61', '+44', '+33', '+49', '+1', '+7']) {
      expect(optionValues).toContain(code);
    }

    expect(cmp.selectedDialCode).toBe('+82');
    expect(cmp.phoneNumber).toBe('10 1234 5678');
    expect(cmp.fullName).toBe('Kim Minji');
    expect(el.querySelector('#phone-otp-number-hint')?.textContent?.trim()).toBe(
      'Nhập số điện thoại theo mã vùng đã chọn'
    );

    // Primary CTA button uses high-contrast neutral disabled tokens and international copy without "0đ" for +82 (F15, F21)
    const sendBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Gửi mã qua SMS')
    )!;
    expect(sendBtn.textContent).toContain('Gửi mã qua SMS (Miễn phí SMS)');
    expect(sendBtn.textContent).not.toContain('0đ');
    expect(sendBtn.className).toContain('disabled:bg-[var(--surface-subtle)]');
    expect(sendBtn.className).toContain('disabled:text-[var(--text-muted)]');
    expect(sendBtn.className).toContain('disabled:border-[var(--border-subtle)]');
    expect(sendBtn.className).toContain('disabled:opacity-100');
    expect(sendBtn.className).not.toContain('disabled:opacity-50');

    await cmp.sendOtp();
    fixture.detectChanges();

    expect(mockSendPhoneOtp).toHaveBeenCalledWith('+821012345678', 'recaptcha-phone-modal');
    expect(cmp.step()).toBe('otp');

    const verifyBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Xác nhận & Hoàn tất đăng ký')
    )!;
    expect(verifyBtn).toBeDefined();
    expect(verifyBtn.className).toContain('disabled:bg-[var(--surface-subtle)]');
    expect(verifyBtn.className).toContain('disabled:text-[var(--text-muted)]');
    expect(verifyBtn.className).toContain('disabled:opacity-100');

    cmp.closeModal();
  });

  it('auto-sends OTP when autoSendOnOpen=true on false->true open transition, lands on otp step, and stays on phone step with error if send fails (Run-13 F11)', async () => {
    mockSendPhoneOtp.mockResolvedValueOnce({
      success: true,
      isMock: true,
      phoneNumber: '+60123456789',
      message: 'Mã OTP đã gửi'
    });

    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    const cmp = fixture.componentInstance;
    cmp.mode = 'verify-for-booking';
    cmp.autoSendOnOpen = true;
    cmp.dialCode = '+60';
    cmp.initialPhoneNumber = '+60123456789';
    cmp.visible = true;
    cmp.ngOnChanges({
      visible: new SimpleChange(false, true, false),
      dialCode: new SimpleChange('+84', '+60', true),
      initialPhoneNumber: new SimpleChange(undefined, '+60123456789', true)
    });
    fixture.detectChanges();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    expect(mockSendPhoneOtp).toHaveBeenCalledWith('+60123456789', 'recaptcha-phone-modal');
    expect(cmp.step()).toBe('otp');
    expect(cmp.normalizedPhone()).toBe('+60123456789');
    cmp.closeModal();

    // Error during auto-send keeps user gracefully on phone step with inline error message
    mockSendPhoneOtp.mockRejectedValueOnce(new Error('Dịch vụ SMS tạm thời gián đoạn.'));
    cmp.visible = true;
    cmp.ngOnChanges({
      visible: new SimpleChange(false, true, false)
    });
    fixture.detectChanges();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    expect(cmp.step()).toBe('phone');
    expect(cmp.errorMessage()).toBe('Dịch vụ SMS tạm thời gián đoạn.');
    cmp.closeModal();
  });

  it.each([
    { isNewUser: true, name: 'Trần Mai Anh' },
    { isNewUser: false, name: 'Nguyễn Ngọc Lan' }
  ])('passes the registration name and greets the actual profile without overwriting it (new = $isNewUser)', async ({ isNewUser, name }) => {
    mockVerifyPhoneOtp.mockResolvedValue({ success: true, idToken: 'fb', phoneNumber: '+84901112222' });
    mockVerifyPhoneFirebase.mockReturnValue(of({ isNewUser, user: { globalRole: 'Customer', fullName: name } }));
    const cmp = TestBed.createComponent(PhoneOtpModalComponent).componentInstance;
    cmp.mode = 'register';
    cmp.visible = true;
    cmp.fullName = '  Trần Mai Anh  ';
    cmp.otpCode = '123456';
    const verified = vi.fn();
    cmp.verified.subscribe(verified);
    await cmp.verifyOtp();

    expect(mockVerifyPhoneFirebase).toHaveBeenCalledWith({ firebaseIdToken: 'fb', fullName: 'Trần Mai Anh', rememberMe: true });
    expect(mockUpdateDisplayName).not.toHaveBeenCalled();
    expect(verified).toHaveBeenCalledTimes(1);
    expect(cmp.visible).toBe(false);
    expect(mockNotification.success).toHaveBeenCalledExactlyOnceWith(`Chào mừng ${name}!`);
  });

  it.each([
    { mode: 'register', isNewUser: true, typed: '', saved: 'Khách 2222', expected: '' },
    { mode: 'register', isNewUser: false, typed: 'Mai Anh', saved: 'Khách 2222', expected: 'Mai Anh' },
    { mode: 'login', isNewUser: false, typed: '', saved: '+84901112222', expected: '' },
    { mode: 'login', isNewUser: false, typed: '', saved: 'Khách 2222', expected: '' }
  ] as const)('offers an optional name for $mode with placeholder $saved (new = $isNewUser)', async ({ mode, isNewUser, typed, saved, expected }) => {
    mockVerifyPhoneOtp.mockResolvedValue({ success: true, idToken: 'fb', phoneNumber: '+84901112222' });
    mockVerifyPhoneFirebase.mockReturnValue(of({ isNewUser, user: { globalRole: 'Customer', fullName: saved } }));
    const cmp = TestBed.createComponent(PhoneOtpModalComponent).componentInstance;
    cmp.mode = mode;
    cmp.visible = true;
    cmp.fullName = typed;
    cmp.otpCode = '123456';
    const verified = vi.fn();
    cmp.verified.subscribe(verified);
    await cmp.verifyOtp();

    expect(cmp.step()).toBe('complete-profile');
    expect(cmp.fullName).toBe(expected);
    expect(verified).not.toHaveBeenCalled();
    expect(mockNotification.success).not.toHaveBeenCalled();
    cmp.skipCompleteProfile();
    expect(verified).toHaveBeenCalledTimes(1);
    expect(mockUpdateDisplayName).not.toHaveBeenCalled();
    expect(mockNotification.success).toHaveBeenCalledExactlyOnceWith('Xác thực số điện thoại thành công!');
  });

  it.each([
    { mode: 'link', globalRole: 'Customer' },
    { mode: 'login', globalRole: 'TenantStaff' }
  ] as const)('does not interrupt $mode for $globalRole with a profile prompt', async ({ mode, globalRole }) => {
    mockVerifyPhoneOtp.mockResolvedValue({ success: true, idToken: 'fb', phoneNumber: '+84901112222' });
    mockVerifyPhoneFirebase.mockReturnValue(of({ user: { globalRole, fullName: 'Khách 2222' } }));
    const cmp = TestBed.createComponent(PhoneOtpModalComponent).componentInstance;
    cmp.mode = mode;
    cmp.visible = true;
    cmp.otpCode = '123456';
    const verified = vi.fn();
    cmp.verified.subscribe(verified);
    await cmp.verifyOtp();
    expect(verified).toHaveBeenCalledTimes(1);
    expect(mockUpdateDisplayName).not.toHaveBeenCalled();
    expect(cmp.visible).toBe(false);
    expect(mockNotification.success).toHaveBeenCalledTimes(mode === 'link' ? 1 : 0);
  });

  it('clears a previously typed registration name when the user reopens without one', () => {
    const cmp = TestBed.createComponent(PhoneOtpModalComponent).componentInstance;
    cmp.mode = 'register';
    cmp.fullName = 'Nguyễn An';
    cmp.initialFullName = '';
    cmp.ngOnChanges({ visible: new SimpleChange(false, true, false) });
    expect(cmp.fullName).toBe('');
  });

  it('lets newly provisioned phone users complete their name before continuing', async () => {
    mockVerifyPhoneOtp.mockResolvedValue({
      success: true,
      idToken: 'fb-new-user-token',
      phoneNumber: '+84901112222'
    });
    mockVerifyPhoneFirebase.mockReturnValue(of({
      accessToken: 'new-tok',
      refreshToken: 'new-ref',
      expiresAtUtc: '2026-12-31T00:00:00Z',
      isNewUser: true,
      user: {
        id: 'u-new',
        fullName: 'Khách 2222',
        email: '',
        globalRole: 'Customer',
        tenantId: null
      },
      memberships: []
    }));

    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    const cmp = fixture.componentInstance;
    cmp.visible = true;
    cmp.mode = 'login';
    cmp.rememberMe = false;
    cmp.otpCode = '123456';
    cmp.step.set('otp');
    fixture.detectChanges();

    const emitted: Array<{ success: boolean; loginResponse?: LoginResponse; phoneNumber: string }> = [];
    cmp.verified.subscribe(ev => emitted.push(ev));

    await cmp.verifyOtp();
    fixture.detectChanges();

    expect(mockVerifyPhoneFirebase).toHaveBeenCalledWith({
      firebaseIdToken: 'fb-new-user-token',
      fullName: undefined,
      rememberMe: false
    });
    expect(cmp.step()).toBe('complete-profile');
    expect(cmp.visible).toBe(true);
    expect(emitted).toHaveLength(0);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('input#phone-otp-complete-fullname')).not.toBeNull();
    expect(el.querySelector('[data-testid="otp-complete-profile-skip"]')).not.toBeNull();

    // 1-char name fails client-side guard matching backend 2-100 char validation
    cmp.fullName = 'A';
    cmp.completeProfile();
    fixture.detectChanges();
    expect(mockUpdateDisplayName).not.toHaveBeenCalled();
    expect(cmp.errorMessage()).toContain('2 ký tự');
    expect(cmp.visible).toBe(true);

    cmp.fullName = '+84901112222';
    cmp.completeProfile();
    expect(mockUpdateDisplayName).not.toHaveBeenCalled();
    expect(cmp.errorMessage()).toContain('số điện thoại');

    cmp.fullName = 'Trần Bảo An';
    cmp.completeProfile();
    fixture.detectChanges();

    expect(mockUpdateDisplayName).toHaveBeenCalledWith('Trần Bảo An');
    expect(emitted).toHaveLength(1);
    expect(emitted[0]?.loginResponse?.user.fullName).toBe('Trần Bảo An');
    expect(mockNotification.success).toHaveBeenCalledExactlyOnceWith('Chào mừng Trần Bảo An!');
    expect(cmp.visible).toBe(false);
  });

  it('emits switchToPassword with formatted phone and supports reset-password verify-only mode without calling verifyPhoneFirebase', async () => {
    const fixture = TestBed.createComponent(PhoneOtpModalComponent);
    const cmp = fixture.componentInstance;
    cmp.visible = true;
    cmp.mode = 'login';
    cmp.phoneNumber = '912 345 678';
    fixture.detectChanges();

    const switched: string[] = [];
    cmp.switchToPassword.subscribe(v => switched.push(v));
    const switchBtn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="otp-switch-to-password"]');
    switchBtn?.click();
    fixture.detectChanges();

    expect(switched).toEqual(['0912345678']);
    expect(cmp.visible).toBe(false);

    // reset-password mode
    mockVerifyPhoneOtp.mockResolvedValue({
      success: true,
      idToken: 'fb-reset-tok-999',
      phoneNumber: '+84912345678'
    });
    cmp.mode = 'reset-password';
    cmp.visible = true;
    cmp.step.set('otp');
    cmp.otpCode = '654321';
    fixture.detectChanges();

    const verifiedEvents: Array<{ success: boolean; phoneNumber: string; firebaseIdToken?: string }> = [];
    cmp.verified.subscribe(e => verifiedEvents.push(e));
    await cmp.verifyOtp();

    expect(mockVerifyPhoneFirebase).not.toHaveBeenCalled();
    expect(verifiedEvents).toEqual([{
      success: true,
      phoneNumber: '+84912345678',
      firebaseIdToken: 'fb-reset-tok-999'
    }]);
    expect(cmp.visible).toBe(false);
  });
});
