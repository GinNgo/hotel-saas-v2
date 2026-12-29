import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThemeService } from '../../../core/services/theme.service';
import { LocationService } from '../../../core/services/location.service';
import { LoadingOverlayService } from '../../../core/services/loading-overlay.service';
import { ContextSelectorDialogComponent } from '../context-selector/context-selector.dialog';
import { ForgotPasswordPage } from '../forgot-password/forgot-password.page';
import { ResetPasswordPage } from '../reset-password/reset-password.page';
import { PartnerRegisterPage } from '../partner-register/partner-register.page';
import { ConfirmEmailPage } from '../confirm-email/confirm-email.page';
import { LoginPage } from './login.page';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document, HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); } catch {}

describe('LoginPage security & accessibility', () => {
  const login = vi.fn();
  const googleLogin = vi.fn();
  beforeEach(() => {
    login.mockReset();
    googleLogin.mockReset();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login, googleLogin, memberships: [], fetchMyMemberships: () => of([]) } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ]
    });
  });
  afterEach(() => TestBed.resetTestingModule());

  it('preserves autofill fields and session choice when switching language', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const root: HTMLElement = fixture.nativeElement;
    page.loginForm.setValue({ email: 'guest@example.com', password: 'synthetic', rememberMe: true });
    const locale = page.i18n.locale();
    try {
      page.i18n.setLocale('en');
      fixture.detectChanges();
      expect(root.querySelector<HTMLInputElement>('input[autocomplete="username"]')?.value).toBe('guest@example.com');
      expect(root.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.value).toBe('synthetic');
      expect(root.querySelector<HTMLInputElement>('#rememberMe')?.checked).toBe(true);
      expect(root.querySelector('[aria-controls="password"]')?.getAttribute('aria-label')).toBe('Show password');
      expect(root.textContent).toContain('Sign in by SMS');
    } finally {
      page.i18n.setLocale(locale);
    }
  });

  it.each(['Khách 5678', '+84912345678'])('keeps %s out of guest password sign-in greetings', (fullName) => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    login.mockReturnValue(of({ user: { globalRole: 'Customer', fullName } }));
    fixture.componentInstance.loginForm.setValue({ email: '0912345678', password: 'Password@1', rememberMe: false });
    fixture.componentInstance.onSubmit();
    expect(TestBed.inject(NotificationService).success).toHaveBeenCalledExactlyOnceWith('Đăng nhập thành công!');
  });

  it.each(['owner', 'explicit', 'reversed', 'only-q3', 'revoked', 'two-tenants'])('chooses authorized branch for %s', mode => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.setPortal('admin');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    if (mode !== 'explicit') page.returnUrl.set('/rooms?floor=2');
    const q3 = { tenantId: 't1', propertyId: 'q3', propertyCode: 'CN-Q3' };
    const main = { tenantId: mode === 'two-tenants' ? 't2' : 't1', propertyId: 'q1', propertyCode: 'MAIN' };
    const owner = { tenantId: 't1', propertyId: null, isTenantWide: true };
    const branches = mode === 'reversed' ? [main, q3] : mode === 'only-q3' ? [q3] : [q3, main];
    const switchContext = vi.fn().mockReturnValue(mode === 'revoked' ? throwError(() => new Error('403')) : of({}));
    const logout = vi.fn();
    Object.assign(TestBed.inject(AuthService), { switchContext, logout, fetchMyMemberships: () => of([owner, ...branches]) });
    googleLogin.mockReturnValue(of({ user: { globalRole: 'TenantStaff' }, memberships: mode === 'owner' ? [owner] : branches }));
    page.handleGoogleCredential('staff');
    if (mode === 'two-tenants') {
      expect(switchContext).not.toHaveBeenCalled();
      expect(page.showBranchSelector()).toBe(true);
      return;
    }
    expect(switchContext).toHaveBeenCalledExactlyOnceWith(mode === 'only-q3' ? 'q3' : 'q1');
    if (mode === 'revoked') {
      expect(logout).toHaveBeenCalledOnce();
      expect(navigate).not.toHaveBeenCalled();
    } else {
      expect(navigate).toHaveBeenCalledExactlyOnceWith(mode === 'explicit' ? '/dashboard' : '/rooms?floor=2');
    }
  });

  it.each([
    ['/rooms?floor=2#list', '/rooms?floor=2#list'],
    ['//example.org', '/dashboard']
  ])('resumes %s only after the branch selector confirms a context', (returnUrl, expected) => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.setPortal('admin');
    page.returnUrl.set(returnUrl);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const branches = ['a', 'b'].map(propertyId => ({ tenantId: 't1', propertyId }));
    const auth = TestBed.inject(AuthService);
    Object.assign(auth, { memberships: branches });
    googleLogin.mockReturnValue(of({ user: { globalRole: 'TenantStaff' }, memberships: branches }));
    page.handleGoogleCredential('staff');
    expect(page.showBranchSelector()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    page.onBranchSelected(auth.memberships[0]);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(expected);
  });

  it('waits for branch activation before returning to the original route after password login', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.setPortal('admin');
    page.returnUrl.set('/rooms?floor=2');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const switched = new Subject<void>();
    const switchContext = vi.fn(() => switched.asObservable());
    Object.assign(TestBed.inject(AuthService), { switchContext });
    login.mockReturnValue(of({
      user: { globalRole: 'TenantStaff' },
      memberships: [{ tenantId: 't1', propertyId: 'q3', propertyCode: 'CN-Q3' }]
    }));
    page.loginForm.setValue({ email: 'staff@example.org', password: 'synthetic', rememberMe: false });
    page.onSubmit();
    expect(switchContext).toHaveBeenCalledExactlyOnceWith('q3');
    expect(navigate).not.toHaveBeenCalled();
    switched.next();
    switched.complete();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/rooms?floor=2');
  });

  it('signs an owner into management via Google with the selected session duration', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.setPortal('admin');
    page.loginForm.controls.rememberMe.setValue(true);
    googleLogin.mockReturnValue(of({
      user: { globalRole: 'TenantStaff', fullName: 'An' },
      memberships: [{ propertyId: null, staffRole: 'Owner', isTenantWide: true }]
    }));
    page.handleGoogleCredential('owner-gis');
    expect(googleLogin).toHaveBeenCalledWith('owner-gis', true, true);
    expect(navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('keeps an unassigned Google user on management login and offers registration', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.setPortal('admin');
    googleLogin.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    page.handleGoogleCredential('unknown-gis');
    fixture.detectChanges();
    const error = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')!;
    expect(error.textContent).toContain('chưa có quyền quản lý');
    expect(error.querySelector('a')?.getAttribute('href')).toBe('/auth/partner-register');
    expect(page.loading()).toBe(false);
    expect(page.isAdminPortal()).toBe(true);
  });

  it('previews only valid SMS recipients and requires a fresh remember choice per portal', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    const remember = el.querySelector<HTMLInputElement>('#rememberMe')!;
    expect(remember.checked).toBe(false);
    remember.click();
    expect(page.rememberMeValue).toBe(true);
    page.loginForm.controls.email.setValue('0912 345 678');
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el.querySelector('#sms-destination')?.textContent).toContain('0912 345 678');
    expect(el.querySelector('[data-testid="phone-otp-login-btn"]')?.getAttribute('aria-describedby')).toBe('sms-destination');
    page.openPhoneOtpModal();
    expect(page.prefillPhoneForOtp()).toBe('0912 345 678');
    page.loginForm.controls.email.setValue('guest@example.org');
    expect(page.smsDestination).toBe('');
    page.setPortal('admin');
    expect(page.rememberMeValue).toBe(false);
    expect(page.prefillPhoneForOtp()).toBe('');
    expect(page.showPhoneOtpModal()).toBe(false);
  });

  it('offers SMS before the password form and rejects whitespace-only identifiers', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    const otp = el.querySelector<HTMLButtonElement>('[data-testid="phone-otp-login-btn"]');
    const google = el.querySelector<HTMLButtonElement>('[data-testid="google-fallback-btn"]')!;
    const email = el.querySelector<HTMLInputElement>('input#email')!;
    expect(google.textContent).toContain('Tiếp tục với Google');
    expect(el.querySelector('label[for="email"]')?.textContent?.toLowerCase()).toContain('email hoặc số điện thoại');
    expect(google.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(otp!.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(otp?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(otp?.textContent).toContain('Đăng nhập bằng SMS');
    expect(otp?.hasAttribute('aria-describedby')).toBe(false);
    expect(el.querySelector('#sms-destination')).toBeNull();
    expect(el.querySelector('form')?.contains(otp)).toBe(false);
    page.loginForm.patchValue({ email: '   ', password: 'example' });
    page.onSubmit();
    expect(login).not.toHaveBeenCalled();
    expect(page.identifierError).toContain('Vui lòng nhập');
    page.setPortal('admin');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="phone-otp-login-btn"]')).toBeNull();
    expect(el.querySelectorAll('app-google-auth-button')).toHaveLength(1);
    expect(google.isConnected).toBe(false);
  });

  it('enables submit on empty load and guides invalid submit clicks with role="alert" errors and focus on first invalid field (F14)', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    const element: HTMLElement = fixture.nativeElement;
    document.body.appendChild(element);

    try {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const submitBtn = element.querySelector<HTMLButtonElement>('form button[type="submit"]')!;
      expect(submitBtn.disabled).toBe(false);

      submitBtn.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(login).not.toHaveBeenCalled();
      expect(fixture.componentInstance.loginForm.controls.email.touched).toBe(true);
      expect(fixture.componentInstance.loginForm.controls.password.touched).toBe(true);
      expect(element.querySelector('#email-error')?.getAttribute('role')).toBe('alert');
      expect(element.querySelector('#password-error')?.getAttribute('role')).toBe('alert');
      expect(element.querySelector('input#email')?.getAttribute('aria-describedby')).toBe('email-error');
      expect(element.querySelector('input#password')?.getAttribute('aria-describedby')).toBe('password-error');
      expect(element.querySelector('input#password')?.getAttribute('aria-invalid')).toBe('true');
      expect(element.querySelector('label[for="password"]')).not.toBeNull();
      expect(document.activeElement).toBe(element.querySelector('input#email'));
    } finally {
      element.remove();
    }
  }, 20_000);

  it('initializes with empty credentials and hides Facebook login button', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(fixture.componentInstance.loginForm.getRawValue()).toEqual({ email: '', password: '', rememberMe: false });
    expect(element.textContent).not.toContain('Facebook');
    expect(element.textContent).not.toContain('Admin@123456');
    expect(element.textContent).not.toContain('HotelDev@2026!');
    expect(element.textContent).not.toContain('Hotel SaaS');
    expect(element.innerHTML).not.toContain('indigo-');
  });

  it('navigates directly to /auth/forgot-password preserving portal and trimmed email without opening a modal detour (F13)', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const forgotBtn = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(b =>
      b.textContent?.includes('Quên mật khẩu')
    );
    expect(forgotBtn).toBeDefined();

    // 1. Guest portal with empty email
    forgotBtn!.click();
    fixture.detectChanges();
    expect(element.querySelector('[role="dialog"]')).toBeNull();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/auth/forgot-password'], {
      queryParams: { portal: 'guest' }
    });

    // 2. Guest portal with typed email (trimmed -> passed via ?identifier)
    fixture.componentInstance.loginForm.controls.email.setValue('  khach.vip@luxestay.vn  ');
    forgotBtn!.click();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/auth/forgot-password'], {
      queryParams: { portal: 'guest', identifier: 'khach.vip@luxestay.vn' }
    });

    // 2b. Guest portal with typed phone (passed via ?identifier)
    fixture.componentInstance.loginForm.controls.email.setValue(' 0912 345 678 ');
    forgotBtn!.click();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/auth/forgot-password'], {
      queryParams: { portal: 'guest', identifier: '0912 345 678' }
    });

    // 3. Admin portal with typed email
    fixture.componentInstance.setPortal('admin');
    fixture.componentInstance.loginForm.controls.email.setValue('  owner@hotelsaas.local  ');
    fixture.detectChanges();
    forgotBtn!.click();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/auth/forgot-password'], {
      queryParams: { portal: 'admin', identifier: 'owner@hotelsaas.local' }
    });
  });

  it('uses semantic CSS tokens with zero text-slate-400/bg-white/emerald- leaks and canonical /auth/partner-register link', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.innerHTML).not.toContain('text-slate-400');
    expect(element.innerHTML).not.toContain('bg-white');
    expect(element.innerHTML).not.toContain('emerald-');

    fixture.componentInstance.setPortal('admin');
    fixture.detectChanges();
    expect(element.innerHTML).not.toContain('text-slate-400');
    expect(element.innerHTML).not.toContain('bg-white');
    expect(element.innerHTML).not.toContain('emerald-');

    const partnerRegisterLink = element.querySelector<HTMLAnchorElement>('a[href="/auth/partner-register"]');
    expect(partnerRegisterLink).not.toBeNull();
    expect(element.querySelector('a[href="/partner-register"]')).toBeNull();

    const identifierInput = element.querySelector<HTMLInputElement>('input#email');
    const passwordInput = element.querySelector<HTMLInputElement>('input#password');
    expect(identifierInput?.getAttribute('formcontrolname')).toBe('email');
    expect(identifierInput?.getAttribute('data-testid')).toBe('login-identifier-input');
    expect(identifierInput?.className).toContain('app-form-control');
    expect(identifierInput?.className).toContain('placeholder:text-[var(--text-muted)]');
    expect(identifierInput?.className).toContain('placeholder:opacity-100');
    expect(passwordInput?.className).toContain('placeholder:text-[var(--text-muted)]');
    expect(passwordInput?.className).toContain('placeholder:opacity-100');
  });

  it('does not submit again while a request is pending and never auto-retries failed logins', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.componentInstance.loginForm.setValue({
      email: 'superadmin@hotelsaas.platform',
      password: 'UserEnteredSecret!1',
      rememberMe: true
    });
    login.mockReturnValue(new Subject());
    fixture.componentInstance.onSubmit();
    fixture.componentInstance.onSubmit();
    expect(login).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.loading()).toBe(true);

    login.mockReset();
    fixture.componentInstance.loading.set(false);
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    fixture.componentInstance.onSubmit();
    expect(login).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.errorMessage()).toBeTruthy();
  });

  it('renders official Google GIS button when Google SDK is available and dispatches googleLogin on credential callback', async () => {
    let capturedCallback: ((res: { credential?: string }) => void) | undefined;
    const initialize = vi.fn((config: { callback: (res: { credential?: string }) => void }) => {
      capturedCallback = config.callback;
    });
    const renderButton = vi.fn((container: HTMLElement) => {
      container.innerHTML = '<div data-testid="gis-rendered-btn">Sign in with Google</div>';
    });
    (window as unknown as { google?: unknown }).google = {
      accounts: {
        id: {
          initialize,
          prompt: vi.fn(),
          renderButton
        }
      }
    };

    try {
      googleLogin.mockReturnValue(of({
        accessToken: 'tok',
        refreshToken: 'ref',
        user: { id: 'u1', email: 'guest@gmail.com', fullName: 'Google Guest', globalRole: 'Customer', tenantId: null },
        memberships: []
      }));

      const fixture = TestBed.createComponent(LoginPage);
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(initialize).toHaveBeenCalled();
      expect(renderButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          text: 'continue_with',
          locale: 'vi',
          size: 'large',
          shape: 'rectangular',
          width: 360,
          theme: 'outline'
        })
      );
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="google-fallback-btn"]')).toBeNull();
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="gis-rendered-btn"]')).not.toBeNull();

      const themeService = TestBed.inject(ThemeService);
      renderButton.mockClear();
      themeService.setTheme('dark');
      fixture.detectChanges();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(renderButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          theme: 'filled_black',
          shape: 'rectangular',
          width: 360
        })
      );
      themeService.setTheme('light');

      capturedCallback?.({ credential: 'gis-id-token-123' });
      expect(googleLogin).toHaveBeenCalledWith('gis-id-token-123', false, false);
    } finally {
      TestBed.inject(ThemeService).setTheme('light');
      delete (window as unknown as { google?: unknown }).google;
    }
  });

  it('hides B2B PMS CTA box on guest portal, uses --brand-primary links and clear password placeholder, and shows subtle partner link only when returnUrl is absent', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.innerHTML).not.toContain('bg-emerald-600');
    expect(element.textContent).not.toContain('PMS & SuperAdmin');
    expect(element.textContent).not.toContain('Quản trị Khách sạn (PMS)');
    expect(element.querySelector('input#password')?.getAttribute('placeholder')).toBe('Nhập mật khẩu của bạn');
    const passwordField = element.querySelector('input#password')!;
    const capsEvent = new KeyboardEvent('keyup', { bubbles: true });
    Object.defineProperty(capsEvent, 'getModifierState', { value: (key: string) => key === 'CapsLock' });
    passwordField.dispatchEvent(capsEvent);
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="login-caps-lock"]')?.textContent).toContain('Caps Lock');
    passwordField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="login-caps-lock"]')).toBeNull();

    const forgotBtn = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent?.includes('Quên mật khẩu'));
    expect(forgotBtn?.className).toContain('min-h-11');

    const registerLink = element.querySelector<HTMLAnchorElement>('a[href="/register"]');
    expect(registerLink?.className).toContain('var(--brand-primary');
    expect(registerLink?.className).toContain('min-h-11');
    expect(registerLink?.className).not.toContain('text-emerald-600');

    const lookupLink = element.querySelector<HTMLAnchorElement>('a[href="/booking/lookup"]');
    expect(lookupLink?.className).toContain('min-h-11');

    const partnerSwitch = element.querySelector<HTMLAnchorElement>('[data-testid="partner-login-switch"]');
    expect(partnerSwitch?.className).toContain('min-h-11');
    expect(partnerSwitch?.textContent?.trim()).toBe('Đối tác khách sạn');
    expect(partnerSwitch?.getAttribute('aria-label')).toBe('Đăng nhập đối tác khách sạn');
    expect(partnerSwitch?.getAttribute('href')).toBe('/auth/login?portal=admin');
  });

  it('cancels a pending Google login on navigation to management and masks the next password', () => {
    const pending = new Subject<never>();
    googleLogin.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    const toggle = el.querySelector<HTMLButtonElement>('button[aria-controls="password"]')!;
    const password = el.querySelector<HTMLInputElement>('#password')!;
    expect(password.type).toBe('password');
    expect(toggle.getAttribute('aria-label')).toBe('Hiện mật khẩu');
    toggle.click();
    fixture.detectChanges();
    expect(password.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Ẩn mật khẩu');
    page.handleGoogleCredential('guest-only');
    expect(page.loading()).toBe(true);
    expect(pending.observed).toBe(true);
    page.setPortal('admin');
    fixture.detectChanges();
    expect(pending.observed).toBe(false);
    expect(page.loading()).toBe(false);
    expect(password.type).toBe('password');
    expect(el.textContent).toContain('Tiếp tục với Google');
  });

  it('shows one staff form and clears credentials when browser history returns to the guest page', () => {
    const params = new Subject<ReturnType<typeof convertToParamMap>>();
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: params } });
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    params.next(convertToParamMap({ portal: 'admin', returnUrl: '/dashboard' }));
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toBe('Cổng quản lý');
    expect(el.querySelectorAll('form')).toHaveLength(1);
    expect(el.querySelector('.auth-tabs, [role="tab"], app-phone-otp-modal')).toBeNull();
    expect(el.querySelectorAll('app-google-auth-button')).toHaveLength(1);
    expect(el.querySelector('a[href="/auth/login?portal=guest"]')).not.toBeNull();
    expect(el.querySelector('a[href="/auth/partner-register"]')).not.toBeNull();
    expect(el.querySelector('label[for="email"]')?.textContent).toContain('Email hoặc tên đăng nhập');
    page.loginForm.setValue({ email: 'letan01', password: 'synthetic', rememberMe: true });
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    page.onSubmit();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="login-error-retry"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="login-error-use-otp"]')).toBeNull();

    params.next(convertToParamMap({}));
    fixture.detectChanges();
    expect(page.loginForm.getRawValue()).toEqual({ email: '', password: '', rememberMe: false });
    expect(el.querySelector('[data-testid="login-error-banner"]')).toBeNull();
    expect(el.querySelector('app-google-auth-button')).not.toBeNull();
    expect(el.querySelector('[data-testid="phone-otp-login-btn"]')).not.toBeNull();
    expect(el.querySelector('.auth-tabs, [role="tab"]')).toBeNull();
  });

  it.each(['guest', 'admin'])('keeps booking returns on the guest login even with portal=%s', portal => {
    TestBed.resetTestingModule();
    const paramMap = convertToParamMap({ portal, returnUrl: '/booking/profile' });
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(paramMap), snapshot: { queryParamMap: paramMap } } },
        { provide: AuthService, useValue: { login, googleLogin, memberships: [], fetchMyMemberships: () => of([]) } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ],
    });

    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(fixture.componentInstance.portal()).toBe('guest');
    expect(element.querySelector('app-google-auth-button')).not.toBeNull();
    expect(element.querySelector('a[href^="/register"]')?.getAttribute('href')).toContain('returnUrl=%2Fbooking%2Fprofile');
    expect(element.querySelector('[data-testid="partner-login-switch"]')).toBeNull();
    expect(element.textContent).not.toContain('Đăng nhập đối tác khách sạn');
    expect(element.textContent).not.toContain('Quản trị Khách sạn (PMS)');
  });

  it('updates document Title reactively between guest LuxeStay and admin LuxeStay Cloud portals (F9)', () => {
    const title = TestBed.inject(Title);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    expect(title.getTitle()).toBe('Đăng nhập — LuxeStay');

    fixture.componentInstance.setPortal('admin');
    fixture.detectChanges();
    expect(title.getTitle()).toBe('Đăng nhập Quản trị — LuxeStay Cloud');

    fixture.componentInstance.setPortal('guest');
    fixture.detectChanges();
    expect(title.getTitle()).toBe('Đăng nhập — LuxeStay');
  });

  it('applies font-display on guest h1 only when !isAdminPortal() and handles ContextSelectorDialog (cancel) escape cleanly (F20, F24)', () => {
    const logout = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login, googleLogin, logout, memberships: [], fetchMyMemberships: () => of([]) } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ]
    });

    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // Guest portal h1 uses font-display
    expect(el.querySelector('h1')?.className).toContain('font-display');

    // Admin portal h1 uses crisp sans-serif without font-display
    fixture.componentInstance.setPortal('admin');
    fixture.detectChanges();
    expect(el.querySelector('h1')?.className).not.toContain('font-display');

    // Trigger branch selector escape cancel
    fixture.componentInstance.loginForm.patchValue({ email: 'manager.both@hotelsaas.local', password: 'SecretPassword@1' });
    fixture.componentInstance.showBranchSelector.set(true);
    fixture.componentInstance.onBranchSelectCancelled();
    expect(fixture.componentInstance.showBranchSelector()).toBe(false);
    expect(fixture.componentInstance.loginForm.controls.password.value).toBe('');
  });

  it('validates unified identifier across guest (email/phone) and admin (email/username) portals and forwards rememberMe flag', () => {
    login.mockReturnValue(of({
      accessToken: 'tok',
      refreshToken: 'ref',
      expiresAtUtc: '2026-12-31T00:00:00Z',
      user: { id: 'u1', email: 'guest@vidu.vn', fullName: 'Guest', globalRole: 'Customer', tenantId: null },
      memberships: []
    }));

    const fixture = TestBed.createComponent(LoginPage);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    // Guest accepts VN phone and rejects bare username
    cmp.loginForm.patchValue({ email: 'admin', password: 'Password@1', rememberMe: false });
    expect(cmp.loginForm.controls.email.invalid).toBe(true);

    cmp.loginForm.patchValue({ email: '0912 345 678', password: 'Password@1', rememberMe: false });
    expect(cmp.loginForm.controls.email.valid).toBe(true);
    cmp.onSubmit();
    expect(login).toHaveBeenCalledWith({
      email: '0912 345 678',
      identifier: '0912 345 678',
      password: 'Password@1',
      rememberMe: false
    });

    // Admin accepts username (>=3 chars, no spaces) and rejects spaces
    login.mockClear();
    cmp.setPortal('admin');
    cmp.loginForm.patchValue({ email: 'ab', password: 'Password@1' });
    expect(cmp.loginForm.controls.email.invalid).toBe(true);

    cmp.loginForm.patchValue({ email: 'admin', password: 'Password@1', rememberMe: true });
    expect(cmp.loginForm.controls.email.valid).toBe(true);
    cmp.onSubmit();
    expect(login).toHaveBeenCalledWith({
      email: 'admin',
      identifier: 'admin',
      password: 'Password@1',
      rememberMe: true
    });
  });

  it('renders structured warning alert with Retry and SMS OTP fallback on 5xx errors and supports switchToPassword prefill', () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const fixture = TestBed.createComponent(LoginPage);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    cmp.loginForm.setValue({ email: '0912345678', password: 'Password@1', rememberMe: true });
    cmp.onSubmit();
    fixture.detectChanges();

    expect(cmp.errorKind()).toBe('system');
    const banner = el.querySelector('[data-testid="login-error-banner"]');
    expect(banner?.className).toContain('--auth-alert-warn-bg');
    expect(el.querySelector('[data-testid="login-error-retry"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="login-error-use-otp"]')).not.toBeNull();

    // Switch from OTP modal back to password prefills identifier
    cmp.onSwitchFromOtpToPassword('0988777666');
    expect(cmp.loginForm.controls.email.value).toBe('0988777666');
    expect(cmp.errorMessage()).toBeNull();
  });

  it('unifies multi-branch routing across Phone OTP login for TenantStaff', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    cmp.onPhoneLoginSuccess({
      success: true,
      phoneNumber: '+84912345678',
      loginResponse: {
        accessToken: 'tok',
        refreshToken: 'ref',
        expiresAtUtc: '2026-12-31T00:00:00Z',
        user: { id: 'u-staff', email: 'mgr@hotel.vn', fullName: 'Manager', globalRole: 'TenantStaff', tenantId: 't1' },
        memberships: [
          { id: 'm1', tenantId: 't1', tenantName: 'Chain', tenantCode: 'CH', propertyId: 'p1', propertyName: 'Branch 1', propertyCode: 'B1', staffRole: 'Manager', roleName: 'Manager', isTenantWide: false },
          { id: 'm2', tenantId: 't1', tenantName: 'Chain', tenantCode: 'CH', propertyId: 'p2', propertyName: 'Branch 2', propertyCode: 'B2', staffRole: 'Manager', roleName: 'Manager', isTenantWide: false }
        ]
      }
    });

    expect(cmp.showBranchSelector()).toBe(true);
  });

  it('preserves query parameters in returnUrl via router.navigateByUrl without URL-encoding', () => {
    TestBed.resetTestingModule();
    const targetReturnUrl = '/booking/hold?propertySlug=anantara&guests=2';
    const paramMap = convertToParamMap({ portal: 'guest', returnUrl: targetReturnUrl });
    login.mockReturnValue(of({
      accessToken: 'tok',
      refreshToken: 'ref',
      expiresAtUtc: '2026-12-31T00:00:00Z',
      user: { id: 'u1', email: 'guest@luxestay.vn', fullName: 'Khách VIP', globalRole: 'Customer', tenantId: null },
      memberships: []
    }));

    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(paramMap), snapshot: { queryParamMap: paramMap } } },
        { provide: AuthService, useValue: { login, googleLogin, memberships: [], fetchMyMemberships: () => of([]) } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ]
    });

    const router = TestBed.inject(Router);
    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    fixture.componentInstance.loginForm.setValue({
      email: 'guest@luxestay.vn',
      password: 'Password@1',
      rememberMe: true
    });
    fixture.componentInstance.onSubmit();

    expect(navigateByUrlSpy).toHaveBeenCalledWith(targetReturnUrl);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('rejects open-redirect returnUrl values (//evil.com, /\\evil.com, https://evil.com, javascript:alert(1), /\\t//evil.com) and falls back to /booking/profile', () => {
    const unsafeReturnUrls = [
      '//evil.com',
      '/\\evil.com',
      'https://evil.com',
      'javascript:alert(1)',
      '/\t//evil.com'
    ];

    for (const unsafeUrl of unsafeReturnUrls) {
      TestBed.resetTestingModule();
      const paramMap = convertToParamMap({ portal: 'guest', returnUrl: unsafeUrl });
      login.mockReturnValue(of({
        accessToken: 'tok',
        refreshToken: 'ref',
        expiresAtUtc: '2026-12-31T00:00:00Z',
        user: { id: 'u1', email: 'guest@luxestay.vn', fullName: 'Khách VIP', globalRole: 'Customer', tenantId: null },
        memberships: []
      }));

      TestBed.configureTestingModule({
        imports: [LoginPage],
        providers: [
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { queryParamMap: of(paramMap), snapshot: { queryParamMap: paramMap } } },
          { provide: AuthService, useValue: { login, googleLogin, memberships: [], fetchMyMemberships: () => of([]) } },
          { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
        ]
      });

      const router = TestBed.inject(Router);
      const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

      const fixture = TestBed.createComponent(LoginPage);
      fixture.detectChanges();
      fixture.componentInstance.loginForm.setValue({
        email: 'guest@luxestay.vn',
        password: 'Password@1',
        rememberMe: true
      });
      fixture.componentInstance.onSubmit();

      expect(navigateByUrlSpy).toHaveBeenCalledWith('/booking/profile');
    }
  });
});

describe('ForgotPasswordPage email prefill & social helper note (F13)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('prefills email from ActivatedRoute.queryParams and renders concise Google / SMS helper note', () => {
    const paramMap = convertToParamMap({ portal: 'guest', email: '  guest.prefill@luxestay.vn  ' });
    TestBed.configureTestingModule({
      imports: [ForgotPasswordPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({ portal: 'guest', email: '  guest.prefill@luxestay.vn  ' }),
            queryParamMap: of(paramMap),
            snapshot: { queryParams: { portal: 'guest', email: '  guest.prefill@luxestay.vn  ' }, queryParamMap: paramMap }
          }
        },
        { provide: AuthService, useValue: { forgotPassword: vi.fn() } }
      ]
    });

    const fixture = TestBed.createComponent(ForgotPasswordPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.form.controls.email.value).toBe('guest.prefill@luxestay.vn');
    const note = el.querySelector('[data-testid="forgot-social-helper-note"]');
    expect(note).not.toBeNull();
    expect(note?.textContent).toContain('Google');
    expect(note?.textContent).toContain('nhận mã qua SMS để đặt mật khẩu mới');

    // F24: Native rounded-xl submit button instead of <p-button>
    expect(el.querySelector('p-button')).toBeNull();
    const submitBtn = el.querySelector<HTMLButtonElement>('form button[type="submit"]');
    expect(submitBtn).not.toBeNull();
    expect(submitBtn?.className).toContain('rounded-xl');
    expect(submitBtn?.className).toContain('min-h-11');
  });
});

describe('ResetPasswordPage native rounded-xl button & spinner (F24)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders native rounded-xl submit button without <p-button> and shows loading spinner when submitting', () => {
    const paramMap = convertToParamMap({ token: 'valid-reset-token-123' });
    TestBed.configureTestingModule({
      imports: [ResetPasswordPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(paramMap), snapshot: { queryParamMap: paramMap } } },
        { provide: AuthService, useValue: { resetPassword: () => new Subject() } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } }
      ]
    });

    const fixture = TestBed.createComponent(ResetPasswordPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('p-button')).toBeNull();
    const submitBtn = el.querySelector<HTMLButtonElement>('form button[type="submit"]');
    expect(submitBtn).not.toBeNull();
    expect(submitBtn?.className).toContain('rounded-xl');
    expect(submitBtn?.className).toContain('min-h-11');
    expect(submitBtn?.textContent).toContain('Cập nhật mật khẩu mới');

    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(submitBtn?.disabled).toBe(true);
    expect(submitBtn?.textContent).toContain('Đang cập nhật mật khẩu...');
  });
});

describe('ContextSelectorDialogComponent semantic tokens, >=12px floor & wrong-account escape (F20)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders semantic CSS tokens (zero text-[10px]/bg-white/slate-/emerald-), 44px targets, and escape button emitting cancel & logout', () => {
    const logoutSpy = vi.fn();
    TestBed.configureTestingModule({
      imports: [ContextSelectorDialogComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: true,
            isTenantWide: true,
            currentUser: { id: 'u1', email: 'owner@luxestay.vn', fullName: 'Owner', globalRole: 'Owner', tenantId: 't1' },
            activePropertyId: () => 'prop-1',
            memberships: [
              {
                id: 'm1',
                tenantId: 't1',
                tenantName: 'LuxeStay Group',
                tenantCode: 'LUXE',
                propertyId: 'prop-1',
                propertyName: 'LuxeStay Saigon Riverside',
                propertyCode: 'SGN',
                staffRole: 'Manager',
                roleName: 'Quản lý cơ sở',
                isTenantWide: false
              }
            ],
            fetchMyMemberships: () => of([]),
            logout: logoutSpy
          }
        }
      ]
    });

    const fixture = TestBed.createComponent(ContextSelectorDialogComponent);
    const cmp = fixture.componentInstance;
    cmp.visible = true;
    cmp.requireSelection = true;
    fixture.detectChanges();

    const html = document.body.innerHTML + (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).not.toMatch(/text-\[(9|10|11)px\]|\bbg-white\b|\bslate-|\bemerald-|\brose-/);

    const escapeBtn =
      document.body.querySelector<HTMLButtonElement>('[data-testid="context-selector-switch-account-btn"]') ??
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="context-selector-switch-account-btn"]');
    expect(escapeBtn).not.toBeNull();
    expect(escapeBtn?.className).toContain('min-h-11');
    expect(escapeBtn?.textContent).toContain('Dùng tài khoản khác');

    let cancelCount = 0;
    cmp.cancel.subscribe(() => cancelCount++);
    escapeBtn!.click();
    fixture.detectChanges();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(cancelCount).toBe(1);
    expect(cmp.visible).toBe(false);
  });
});

describe('PartnerRegisterPage F10 icons, star rating group & <=4 initial property types', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('uses a Google identity without submitting a password or dropping hotel details', () => {
    const googleLogin = vi.fn().mockReturnValue(of({ user: { fullName: 'An', email: 'owner@example.test' } }));
    const partnerRegister = vi.fn().mockReturnValue(of({ data: { message: 'Thành công' } }));
    TestBed.configureTestingModule({
      imports: [PartnerRegisterPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn: false, googleLogin, partnerRegister } },
        { provide: LocationService, useValue: { getProvinces: () => of([]), getWards: () => of([]) } }
      ]
    });
    const fixture = TestBed.createComponent(PartnerRegisterPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const page = fixture.componentInstance;
    expect(el.querySelector('app-google-auth-button')).not.toBeNull();
    page.registerForm.patchValue({
      propertyName: 'Lá Xanh', phoneNumber: '0912345678', address: '25 Hàng Bè',
      password: 'discard', confirmPassword: 'different', provinceCode: '01', wardCode: '00001'
    });
    page.handleGoogleCredential('owner-google');
    fixture.detectChanges();
    expect(googleLogin).toHaveBeenCalledWith('owner-google', false);
    expect(el.querySelector<HTMLInputElement>('#email')?.readOnly).toBe(true);
    expect(el.querySelector('p-password, app-google-auth-button')).toBeNull();
    expect(page.registerForm.controls.password.value).toBe('');
    expect(page.registerForm.controls.confirmPassword.value).toBe('');
    expect(partnerRegister).not.toHaveBeenCalled();
    page.onSubmit();
    expect(partnerRegister).toHaveBeenCalledWith(expect.objectContaining({
      email: 'owner@example.test', fullName: 'An', password: '', propertyName: 'Lá Xanh'
    }));
    expect(page.successMessage()).toBe('Thành công');
    page.onSubmit();
    expect(partnerRegister).toHaveBeenCalledOnce();
  });

  it('uses valid PrimeIcons (zero pi-coffee), shows 4 primary property types initially with expand toggle, and auto-expands when a secondary type is selected', () => {
    TestBed.configureTestingModule({
      imports: [PartnerRegisterPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn: false, currentUser: null, partnerRegister: vi.fn() } },
        { provide: LocationService, useValue: { getProvinces: () => of([]), getWards: () => of([]) } }
      ]
    });

    const fixture = TestBed.createComponent(PartnerRegisterPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.propertyTypeOptions.some(o => o.icon === 'pi-coffee')).toBe(false);
    const bnbOption = fixture.componentInstance.propertyTypeOptions.find(o => o.value === 4);
    expect(bnbOption?.icon).toBe('pi-home');

    const initialRadios = el.querySelectorAll('[role="radiogroup"] [role="radio"]');
    expect(initialRadios.length).toBe(4);

    const toggleBtn = el.querySelector<HTMLButtonElement>('[data-testid="toggle-more-property-types"]');
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn?.className).toContain('min-h-11');
    expect(toggleBtn?.textContent).toContain('Loại hình lưu trú khác (4)');

    toggleBtn!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[role="radiogroup"] [role="radio"]').length).toBe(8);
    expect(el.innerHTML).not.toContain('pi-coffee');

    // Selecting a secondary type (Bed & Breakfast = 4) keeps all 8 types auto-expanded
    fixture.componentInstance.showMorePropertyTypes.set(false);
    fixture.componentInstance.selectPropertyType(4);
    fixture.detectChanges();
    expect(fixture.componentInstance.isPropertyTypesExpanded()).toBe(true);
    expect(el.querySelectorAll('[role="radiogroup"] [role="radio"]').length).toBe(8);
  });

  it('seeds 34 provinces at frame 0 without triggering global loading overlay, enforces 4-rule password complexity, and renders truthful OSM Section 5 copy & semantic link tokens (F5, F6, F15, F23)', () => {
    const pendingProvinces$ = new Subject<never>();
    TestBed.configureTestingModule({
      imports: [PartnerRegisterPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn: false, currentUser: null, partnerRegister: vi.fn() } },
        { provide: LocationService, useValue: { getProvinces: () => pendingProvinces$.asObservable(), getWards: () => of([]) } }
      ]
    });

    const loadingOverlay = TestBed.inject(LoadingOverlayService);
    const fixture = TestBed.createComponent(PartnerRegisterPage);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    // F23: All 34 provinces available immediately at frame 0 while HTTP is still pending
    expect(cmp.provinces().length).toBe(34);
    expect(cmp.provinceItems().length).toBe(34);
    expect(cmp.provincesLoading()).toBe(false);

    // Any background /api/locations/* task pushed onto LoadingOverlayService is suppressed immediately
    loadingOverlay.begin('Đang tải dữ liệu hệ thống...', 'loc-task-1', {
      method: 'GET',
      url: '/api/locations/provinces'
    });
    fixture.detectChanges();
    expect(loadingOverlay.isLoading()).toBe(false);

    // F18, F22 & F24: font-sans on h1 (matching [data-shell="pms-ops"]), no duplicate bottom booking link, and truthful Section 5 OpenStreetMap / GPS heading & subtitle
    expect(el.querySelector('h1')?.className).toContain('font-sans');
    expect(el.querySelector('h1')?.className).not.toContain('font-display');
    expect(el.querySelector('a[href="/booking"]')).toBeNull();
    expect(el.textContent).toContain('5. Định vị Tọa độ Bản đồ');
    expect(el.textContent?.replace(/\s+/g, ' ')).toContain(
      'Tìm địa chỉ, chạm chọn điểm trên bản đồ (OpenStreetMap) hoặc dán link Google Maps để điền tọa độ GPS'
    );

    // F15: Static label "Tìm kiếm nhanh" uses --text-secondary and footer links use --brand-primary
    const quickSearchLabel = Array.from(el.querySelectorAll('span')).find((s) =>
      s.textContent?.trim() === 'Tìm kiếm nhanh'
    );
    expect(quickSearchLabel?.className).toContain('text-[var(--text-secondary)]');
    expect(quickSearchLabel?.className).not.toContain('status-success-fg');

    const footerLoginLink = el.querySelector<HTMLAnchorElement>('a[href^="/auth/login"]');
    expect(footerLoginLink?.className).toContain('text-[var(--brand-primary)]');
    expect(footerLoginLink?.className).not.toContain('status-success-fg');

    // F6: Upfront password complexity hint + 4-rule validation
    expect(el.querySelector('#partner-password-rules-hint')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt'
    );
    const pwdControl = cmp.registerForm.get('password')!;
    pwdControl.markAsTouched();
    pwdControl.setValue('weakpass');
    expect(cmp.passwordError).toBe('Mật khẩu cần ít nhất 1 chữ hoa (A-Z)');
    pwdControl.setValue('Weakpass');
    expect(cmp.passwordError).toBe('Mật khẩu cần ít nhất 1 chữ số (0-9)');
    pwdControl.setValue('Weakpass1');
    expect(cmp.passwordError).toBe('Mật khẩu cần ít nhất 1 ký tự đặc biệt');
    pwdControl.setValue('StrongPass@1');
    expect(cmp.passwordError).toBe('');
  });

  it('shows inline validation summary alert above submit CTA, smooth-scrolls & focuses first invalid control on empty submit, and pans map on province selection without premature coordinates (Run-13 F5, F6)', () => {
    const partnerRegisterSpy = vi.fn();
    TestBed.configureTestingModule({
      imports: [PartnerRegisterPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn: false, currentUser: null, partnerRegister: partnerRegisterSpy } },
        { provide: LocationService, useValue: { getProvinces: () => of([]), getWards: () => of([]) } }
      ]
    });

    const fixture = TestBed.createComponent(PartnerRegisterPage);
    const el = fixture.nativeElement as HTMLElement;
    document.body.appendChild(el);

    try {
      fixture.detectChanges();
      const cmp = fixture.componentInstance;

      // F6 Option 2A: selecting a province keeps selectedLatitude/selectedLongitude null while updating selectedProvinceName
      expect(cmp.selectedLatitude()).toBeNull();
      expect(cmp.selectedLongitude()).toBeNull();
      cmp.registerForm.patchValue({ provinceCode: '01' });
      cmp.onProvinceChange('01');
      fixture.detectChanges();
      expect(cmp.selectedProvinceName()).toContain('Hà Nội');
      expect(cmp.selectedLatitude()).toBeNull();
      expect(cmp.selectedLongitude()).toBeNull();

      // F5: submitting invalid form displays validation summary role="alert" above submit CTA and focuses #fullName
      const firstInput = el.querySelector<HTMLInputElement>('#fullName')!;
      const scrollSpy = vi.fn();
      firstInput.scrollIntoView = scrollSpy;

      cmp.onSubmit();
      fixture.detectChanges();

      expect(partnerRegisterSpy).not.toHaveBeenCalled();
      expect(cmp.invalidFieldCount()).toBeGreaterThan(0);
      const summaryAlert = el.querySelector('[data-testid="partner-validation-summary"]');
      expect(summaryAlert).not.toBeNull();
      expect(summaryAlert?.getAttribute('role')).toBe('alert');
      expect(summaryAlert?.textContent?.replace(/\s+/g, ' ')).toContain(
        `Vui lòng kiểm tra và hoàn thiện ${cmp.invalidFieldCount()} thông tin bắt buộc được đánh dấu phía trên.`
      );
      expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
      expect(document.activeElement).toBe(firstInput);
    } finally {
      el.remove();
    }
  });
});

describe('ConfirmEmailPage inline resend validation & deduplicated footer (Run-13 F18)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders inline .app-field-error role="alert" and aria-invalid on empty/malformed resend email and omits duplicate bottom /booking link', () => {
    const resendSpy = vi.fn().mockReturnValue(of({ success: true, message: 'Đã gửi lại email.' }));
    const emptyQueryMap = convertToParamMap({});
    TestBed.configureTestingModule({
      imports: [ConfirmEmailPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: emptyQueryMap }, queryParamMap: of(emptyQueryMap) } },
        { provide: AuthService, useValue: { confirmEmail: vi.fn(), resendConfirmation: resendSpy } },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }
      ]
    });

    const fixture = TestBed.createComponent(ConfirmEmailPage);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(cmp.state()).toBe('error');
    expect(el.querySelector('a[href="/booking"]')).toBeNull();

    const resendInput = el.querySelector<HTMLInputElement>('#confirm-resend-email')!;
    expect(resendInput).not.toBeNull();
    expect(resendInput.getAttribute('aria-invalid')).toBeNull();

    // Empty submit -> inline .app-field-error role="alert" + aria-invalid="true"
    cmp.onResendConfirmation();
    fixture.detectChanges();
    expect(resendSpy).not.toHaveBeenCalled();
    expect(resendInput.getAttribute('aria-invalid')).toBe('true');
    const errEl = el.querySelector('#confirm-resend-email-error');
    expect(errEl?.getAttribute('role')).toBe('alert');
    expect(errEl?.classList.contains('app-field-error')).toBe(true);

    // Malformed email -> format validation error
    cmp.onResendEmailInput('bad-email');
    fixture.detectChanges();
    expect(resendInput.getAttribute('aria-invalid')).toBeNull();
    cmp.onResendConfirmation();
    fixture.detectChanges();
    expect(resendSpy).not.toHaveBeenCalled();
    expect(resendInput.getAttribute('aria-invalid')).toBe('true');

    // Valid email -> clears error and dispatches resendConfirmation
    cmp.onResendEmailInput('guest@example.com');
    cmp.onResendConfirmation();
    fixture.detectChanges();
    expect(resendInput.getAttribute('aria-invalid')).toBeNull();
    expect(resendSpy).toHaveBeenCalledWith({ email: 'guest@example.com' });
  });
});
