import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GuestLayoutComponent } from './guest-layout';
import { AuthService } from '../../core/services/auth.service';
import { UserDto } from '../../core/models/auth.model';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document,
    HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('Marketplace guest header', () => {
  let users: BehaviorSubject<UserDto | null>;

  beforeEach(() => {
    users = new BehaviorSubject<UserDto | null>(null);
    TestBed.configureTestingModule({
      imports: [GuestLayoutComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: {
        currentUser$: users.asObservable(), currentUser: null, isLoggedIn: true,
      } }],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  /**
   * Verifies the sticky header layers both navigation surfaces above booking content.
   * The solid theme surfaces keep navigation readable as guests scroll past cards and text.
   * @returns No value. The assertions check the rendered header and utility bar classes.
   */
  it('uses opaque surfaces above scrolling booking content', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const header = element.querySelector('header');
    const utilityBar = header?.firstElementChild;

    expect(header?.classList).toContain('sticky');
    expect(header?.classList).toContain('top-0');
    expect(header?.classList).toContain('z-40');
    expect(header?.classList).toContain('shadow-sm');
    expect(header?.classList).toContain('bg-[var(--surface-card)]');
    expect(header?.className).not.toContain('bg-[var(--surface-card)]/');
    expect(header?.className).not.toContain('backdrop-blur');
    expect(utilityBar?.classList).toContain('bg-[var(--surface-subtle)]');
    expect(utilityBar?.className).not.toContain('bg-[var(--surface-subtle)]/');
    expect(utilityBar?.className).not.toContain('backdrop-blur');
  }, 20_000);

  it('keeps marketplace identity and guest sign-in without a global hold promise or B2B PMS/Cloud jargon', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const headerText = element.querySelector('header')?.textContent ?? '';
    expect(headerText).toContain('LuxeStay');
    expect(headerText).not.toContain('Hospitality PMS');
    expect(headerText).not.toContain('Cloud');
    expect(element.querySelector('header a[href*="portal=guest"]')).not.toBeNull();
    expect(element.textContent).not.toContain('miễn phí 10 phút');
    expect(element.textContent).not.toContain('Ví điểm');
    expect(element.textContent).not.toContain('Hóa đơn');
    expect(element.textContent).not.toContain('Tồn kho thời gian thực');
    expect(element.querySelector('header a[href="/booking/profile"]')).toBeNull();
  });

  it('opens navigation, closes on Escape and restores focus', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    document.body.appendChild(element);
    const toggle = element.querySelector<HTMLButtonElement>('button[aria-controls]')!;
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const destination = element.querySelector<HTMLAnchorElement>('#guest-navigation a[href="/booking/destinations"]')!;
    destination.focus();
    destination.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(element.querySelector('#guest-navigation')).toBeNull();
    expect(document.activeElement).toBe(toggle);
    element.remove();
  });

  it('preserves B2C discovery and lookup links in mobile navigation without B2B partner jargon', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    for (const path of ['/booking/destinations', '/booking/brands', '/booking/deals', '/booking/lookup']) {
      expect(element.querySelector('#guest-navigation a[href="' + path + '"]')).not.toBeNull();
    }
    expect(element.querySelector('#guest-navigation a[href*="portal=admin"]')).toBeNull();
    expect(element.querySelector('#guest-navigation a[href="/auth/partner-register"]')).toBeNull();
    expect(element.querySelector('#guest-navigation')?.textContent).not.toContain('LuxeStay Cloud');
    element.querySelector<HTMLAnchorElement>('#guest-navigation a')!.click();
    expect(fixture.componentInstance.menuOpen()).toBe(false);
  });

  it('closes discovery when clicking outside without moving focus', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(fixture.componentInstance.menuOpen()).toBe(false);
  });

  it('updates the account destination when the guest session changes', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    users.next({ fullName: 'Nguyễn An', globalRole: 'Customer' } as UserDto);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('header a[href="/booking/profile"]')?.textContent).toContain('An');
    users.next(null);
    fixture.detectChanges();
    expect(element.querySelector('header a[href*="portal=guest"]')).not.toBeNull();
  });

  it('prevents wrapping on desktop nav links and uses semantic marketplace styling for authenticated pill', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    users.next({ fullName: 'Nguyễn An', globalRole: 'Customer' } as UserDto);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const desktopNavLinks = Array.from(element.querySelectorAll('header nav[aria-label="Điều hướng chính"] a'));
    expect(desktopNavLinks.length).toBe(4);
    for (const link of desktopNavLinks) {
      expect(link.className).toContain('whitespace-nowrap');
    }

    expect(element.querySelector('header a[href="/auth/partner-register"]')).toBeNull();

    const authPill = element.querySelector('header a[href="/booking/profile"]');
    expect(authPill?.className).toContain('whitespace-nowrap');
    expect(authPill?.className).not.toContain('bg-indigo-50');
  });

  it('adds pb-24 bottom clearance on main booking content wrapper and pb-20+ on footer for floating AI chat FAB', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const contentWrapper = element.querySelector('#booking-content');
    const footer = element.querySelector('footer');
    expect(contentWrapper?.className).toContain('pb-24');
    expect(footer?.className).toContain('pb-20');
  });

  /**
   * Guards the 360–430px header budget: the utility bar stays on one line (owner link moves to the menu),
   * the sign-in control collapses to an accessible icon, and the hamburger can never be squeezed out.
   */
  it('keeps the mobile header within the viewport with an always-visible hamburger', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const utilityBar = element.querySelector('[data-testid="guest-utility-bar"]');
    expect(utilityBar?.className).toContain('flex-nowrap');
    expect(utilityBar?.className).toContain('text-[var(--text-secondary)]');
    expect(utilityBar?.textContent).toContain('VN');
    expect(utilityBar?.querySelector('a[href="/auth/partner-register"]')).toBeNull();

    const mainBar = element.querySelector('[data-testid="guest-main-bar"]');
    expect(mainBar?.className).toContain('flex-nowrap');
    expect(mainBar?.className).toContain('min-w-0');

    const account = element.querySelector<HTMLAnchorElement>('[data-testid="guest-account-link"]');
    expect(account?.getAttribute('aria-label')).toBe('Đăng nhập');
    expect(account?.className).toContain('min-w-11');
    expect(account?.querySelector('span')?.className).toContain('hidden sm:inline');

    const themeToggle = element.querySelector('[data-testid="theme-toggle-btn"]');
    expect(themeToggle?.className).toContain('hidden sm:inline-flex');

    const toggle = element.querySelector<HTMLButtonElement>('[data-testid="guest-menu-toggle"]');
    expect(toggle?.getAttribute('aria-label')).toBe('Khám phá và danh mục');
    expect(toggle?.parentElement?.className).toContain('shrink-0');
    expect(toggle?.parentElement?.className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });

  it('offers theme switching inside the mobile menu and keeps a single discreet partner link in the footer', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('#guest-navigation a[href="/auth/partner-register"]')).toBeNull();
    expect(element.querySelector('#guest-navigation [data-testid="menu-theme-toggle-btn"]')).not.toBeNull();

    const footerPartnerLinks = Array.from(element.querySelectorAll('footer a[href="/auth/partner-register"]'));
    expect(footerPartnerLinks.length).toBe(1);
    expect(footerPartnerLinks[0].textContent?.trim()).toBe('Hợp tác khách sạn');
  });

  it('labels the icon-only account control with the signed-in guest name', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    users.next({ fullName: 'Nguyễn An', globalRole: 'Customer' } as UserDto);
    fixture.detectChanges();
    const account = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="guest-account-link"]');
    expect(account?.getAttribute('aria-label')).toBe('Tài khoản của An');
  });

  it('shows the LuxeStay brand in the footer without exposing the technology stack', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
    expect(footer?.textContent).toContain('LuxeStay');
    expect(footer?.textContent).not.toContain('.NET');
    expect(footer?.textContent).not.toContain('Angular');
    expect(footer?.textContent).not.toContain('Hotel SaaS');
  });
});
