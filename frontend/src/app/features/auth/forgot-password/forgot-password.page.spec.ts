import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from './forgot-password.page';
import { AuthService } from '../../../core/services/auth.service';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { NotificationService } from '../../../core/services/notification.service';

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

describe('ForgotPasswordPage dual-channel (Email + Phone SMS OTP)', () => {
  const mockForgotPassword = vi.fn();
  const mockResetPasswordByPhone = vi.fn();
  const mockSendPhoneOtp = vi.fn();
  const mockVerifyPhoneOtp = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockForgotPassword.mockReturnValue(of({ success: true, message: 'Đã gửi liên kết khôi phục qua email.' }));
    mockResetPasswordByPhone.mockReturnValue(of({ success: true, message: 'Đặt lại mật khẩu thành công.' }));
    mockSendPhoneOtp.mockResolvedValue({
      success: true,
      isMock: true,
      phoneNumber: '+84912345678',
      message: 'Mã OTP đã được gửi.'
    });
    mockVerifyPhoneOtp.mockResolvedValue({
      success: true,
      idToken: 'firebase-reset-id-token-mem-only',
      phoneNumber: '+84912345678'
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function configureWithParams(params: Record<string, string> = {}) {
    const paramMap = convertToParamMap(params);
    TestBed.configureTestingModule({
      imports: [ForgotPasswordPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of(params),
            queryParamMap: of(paramMap),
            snapshot: { queryParams: params, queryParamMap: paramMap }
          }
        },
        {
          provide: AuthService,
          useValue: {
            forgotPassword: mockForgotPassword,
            resetPasswordByPhone: mockResetPasswordByPhone
          }
        },
        {
          provide: FirebaseAuthService,
          useValue: {
            sendPhoneOtp: mockSendPhoneOtp,
            verifyPhoneOtp: mockVerifyPhoneOtp,
            reset: vi.fn()
          }
        },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() }
        }
      ]
    });
  }

  it('keeps both recovery channels but omits Google guidance for management', () => {
    configureWithParams({ portal: 'admin', returnUrl: '/dashboard' });
    const fixture = TestBed.createComponent(ForgotPasswordPage);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('#forgot-tab-email')).not.toBeNull();
    expect(el.querySelector('#forgot-tab-phone')).not.toBeNull();
    expect(el.querySelector('[data-testid="forgot-social-helper-note"]')).toBeNull();
    expect(el.querySelector('a[href^="/auth/login"]')?.getAttribute('href')).toContain('portal=admin');
  });

  it('supports WAI-ARIA tablist keyboard navigation and submits Email channel cleanly', () => {
    configureWithParams({ portal: 'guest', identifier: 'guest.test@luxestay.vn' });
    const fixture = TestBed.createComponent(ForgotPasswordPage);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);

    try {
      fixture.detectChanges();

      const emailTab = el.querySelector<HTMLButtonElement>('#forgot-tab-email')!;
      expect(el.querySelector('[data-testid="forgot-social-helper-note"]')?.textContent).toContain('Google');
      const phoneTab = el.querySelector<HTMLButtonElement>('#forgot-tab-phone')!;
      expect(emailTab.getAttribute('role')).toBe('tab');
      expect(phoneTab.getAttribute('role')).toBe('tab');
      expect(fixture.componentInstance.activeTab()).toBe('email');
      expect(fixture.componentInstance.form.controls.email.value).toBe('guest.test@luxestay.vn');

      // Keyboard ArrowRight switches to phone tab
      emailTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance.activeTab()).toBe('phone');
      expect(document.activeElement).toBe(phoneTab);

      // Keyboard ArrowLeft switches back to email tab
      phoneTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(fixture.componentInstance.activeTab()).toBe('email');
      expect(document.activeElement).toBe(emailTab);

      fixture.componentInstance.onSubmit();
      fixture.detectChanges();
      expect(mockForgotPassword).toHaveBeenCalledWith({ email: 'guest.test@luxestay.vn' });
      expect(fixture.componentInstance.submitted()).toBe(true);
    } finally {
      el.remove();
    }
  });

  it('auto-selects Phone tab when ?identifier is a phone number, verifies via SMS OTP in memory, updates live password checklist, and resets password', () => {
    configureWithParams({ portal: 'guest', identifier: '0912345678' });
    const fixture = TestBed.createComponent(ForgotPasswordPage);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(cmp.activeTab()).toBe('phone');
    expect(cmp.rawPhoneNumber).toContain('912');

    cmp.startPhoneResetOtp();
    fixture.detectChanges();
    expect(cmp.showPhoneOtpModal()).toBe(true);
    expect(cmp.formattedPhoneForModal).toBe('+84912345678');

    // Simulate PhoneOtpModal emitting verified event in reset-password mode
    cmp.onPhoneOtpVerified({
      success: true,
      phoneNumber: '+84912345678',
      firebaseIdToken: 'firebase-reset-id-token-mem-only'
    });
    fixture.detectChanges();

    expect(cmp.phoneResetStep()).toBe('set-password');
    expect(cmp.verifiedPhoneNumber()).toBe('+84912345678');
    expect(window.location.href).not.toContain('firebase-reset-id-token-mem-only');

    // Live checklist reacts to password complexity
    cmp.phonePasswordForm.patchValue({ newPassword: 'weak', confirmPassword: 'weak' });
    fixture.detectChanges();
    expect(cmp.passwordRules().minLength).toBe(false);
    expect(cmp.passwordRules().hasUpperAndLower).toBe(false);

    cmp.phonePasswordForm.patchValue({ newPassword: 'NewStrong@2026', confirmPassword: 'NewStrong@2026' });
    fixture.detectChanges();
    expect(cmp.passwordRules()).toEqual({
      minLength: true,
      hasUpperAndLower: true,
      hasDigit: true,
      hasSpecial: true
    });

    cmp.onPhonePasswordSubmit();
    fixture.detectChanges();

    expect(mockResetPasswordByPhone).toHaveBeenCalledWith('firebase-reset-id-token-mem-only', 'NewStrong@2026');
    expect(cmp.phoneResetStep()).toBe('completed');
    const loginCta = el.querySelector<HTMLAnchorElement>('[data-testid="phone-reset-login-cta"]');
    expect(loginCta).not.toBeNull();
    expect(loginCta?.getAttribute('href')).toContain('identifier=%2B84912345678');
  });

  it('shows inline error when resetPasswordByPhone fails without exposing token', () => {
    mockResetPasswordByPhone.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Mã xác thực đã hết hạn.' } }))
    );
    configureWithParams({ portal: 'guest' });
    const fixture = TestBed.createComponent(ForgotPasswordPage);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.setTab('phone');
    cmp.onPhoneOtpVerified({
      success: true,
      phoneNumber: '+84912345678',
      firebaseIdToken: 'expired-token'
    });
    cmp.phonePasswordForm.setValue({ newPassword: 'NewStrong@2026', confirmPassword: 'NewStrong@2026' });
    cmp.onPhonePasswordSubmit();
    fixture.detectChanges();

    expect(cmp.phoneResetStep()).toBe('set-password');
    expect(cmp.errorMessage()).toBe('Mã xác thực đã hết hạn.');
  });
});
