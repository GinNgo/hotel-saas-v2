import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { GuestAccountService } from '../../core/services/guest-account.service';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GuestLayoutComponent } from './guest-layout';
import { ExperienceFlagsService } from '../../core/services/experience-flags.service';
import { AuthService } from '../../core/services/auth.service';
import { SystemBannerDto, SystemBannerService } from '../../core/services/system-banner.service';
import { UserDto } from '../../core/models/auth.model';
import { signal } from '@angular/core';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document,
    HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

@Component({ standalone: true, template: '' })
class RouteStub {}

describe('Marketplace guest header', () => {
  let users: BehaviorSubject<UserDto | null>;

  const guestAccount = {
    currentTier: signal<'Silver' | 'Gold' | 'Diamond' | null>(null),
    getMe: () => of(null), getLoyaltyProfile: () => of(null),
    resetBadge: () => guestAccount.currentTier.set(null),
  };
  beforeEach(() => {
    users = new BehaviorSubject<UserDto | null>(null);
    TestBed.configureTestingModule({
      imports: [GuestLayoutComponent],
      providers: [{ provide: GuestAccountService, useValue: guestAccount }, provideRouter([
        { path: 'booking', component: RouteStub },
        { path: 'booking/explore', component: RouteStub },
        { path: 'booking/profile', component: RouteStub },
        { path: 'auth/partner-register', component: RouteStub },
      ]), { provide: AuthService, useValue: {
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

    expect(header?.classList).toContain('sticky');
    expect(header?.classList).toContain('top-0');
    expect(header?.classList).toContain('z-40');
    expect(header?.classList).toContain('shadow-sm');
    expect(header?.classList).toContain('bg-[var(--brand-surface)]');
    expect(header?.className).not.toContain('bg-[var(--brand-surface)]/');
    expect(header?.className).not.toContain('backdrop-blur');
    expect(element.querySelector('[data-testid="guest-utility-bar"]')).toBeNull();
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

  it('keeps discovery and lookup separate from partner registration in the mobile menu', async () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    for (const path of ['/booking/explore', '/booking/destinations', '/booking/brands', '/booking/deals', '/booking/lookup']) {
      expect(element.querySelector('#guest-navigation a[href="' + path + '"]')).not.toBeNull();
    }
    expect(element.querySelector('#guest-navigation a[href="/booking/explore"]')?.textContent?.trim()).toBe('Tìm phòng & bản đồ');
    expect(element.querySelector('#guest-navigation a[href="/booking/destinations"]')?.textContent?.trim()).toBe('Khám phá địa danh');
    expect(element.querySelector('#guest-navigation a[href="/booking/brands"]')?.textContent?.trim()).toBe('Chuỗi thương hiệu');
    expect(element.querySelector('#guest-navigation a[href="/booking/deals"]')?.textContent?.trim()).toBe('Mã khuyến mãi');
    expect(element.querySelector('#guest-navigation a[href*="portal=admin"]')).toBeNull();
    expect(element.querySelectorAll('#guest-navigation a[href="/auth/partner-register"]')).toHaveLength(1);
    expect(element.querySelector('#guest-navigation')?.textContent).not.toContain('LuxeStay Cloud');

    const groupHeading = element.querySelector<HTMLElement>('[data-testid="mobile-nav-group-explore"] div')!;
    groupHeading.click();
    expect(fixture.componentInstance.menuOpen()).toBe(true);

    element.querySelector<HTMLAnchorElement>('#guest-navigation a')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.menuOpen()).toBe(false);
  });

  it('opens registration from the signed-in account group and dismisses the drawer', async () => {
    users.next({ fullName: 'Nguyễn An', globalRole: 'Customer' } as UserDto);
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const group = element.querySelector('[data-testid="mobile-nav-group-account"]')!;
    expect(group.querySelector('a[href="/booking/profile"]')?.textContent).toContain('Hồ sơ, ví điểm và hóa đơn');
    expect(element.querySelectorAll('#guest-navigation a[href="/booking/profile"]')).toHaveLength(1);
    const partner = group.querySelector<HTMLAnchorElement>('a[href="/auth/partner-register"]')!;
    expect(partner.textContent?.trim()).toBe('Trở thành đối tác');
    partner.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.menuOpen()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/auth/partner-register');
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
      expect(link.className).toContain('px-2.5');
      expect(link.className).toContain('xl:px-3');
    }
    expect(desktopNavLinks.map(link => link.textContent?.trim())).toEqual([
      'Tìm phòng',
      'Điểm đến',
      'Ưu đãi',
      'Tra cứu đơn',
    ]);
    for (const path of ['/booking/explore', '/booking/destinations', '/booking/deals', '/booking/lookup']) {
      expect(element.querySelector('header nav[aria-label="Điều hướng chính"] a[href="' + path + '"]')).not.toBeNull();
    }
    expect(element.querySelector('header nav[aria-label="Điều hướng chính"] a[href="/booking/brands"]')).toBeNull();
    expect(element.querySelector('footer a[href="/booking/brands"]')).not.toBeNull();

    const authPill = element.querySelector('header a[href="/booking/profile"]');
    expect(authPill?.className).toContain('whitespace-nowrap');
    expect(authPill?.className).not.toContain('bg-indigo-50');
  });

  it('shows a separate partner shortcut on the booking home page with search parameters and hides it in explore', async () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    const router = TestBed.inject(Router);
    const element: HTMLElement = fixture.nativeElement;
    const shortcut = () => element.querySelector('header a[href="/auth/partner-register"]');
    await router.navigateByUrl('/booking?guests=2#featuredAccommodationsSection');
    fixture.detectChanges();
    expect(shortcut()?.textContent?.trim()).toBe('Trở thành đối tác');
    expect(shortcut()?.closest('nav')).toBeNull();
    await router.navigateByUrl('/booking/explore');
    fixture.detectChanges();
    expect(shortcut()).toBeNull();
  });

  it('uses conditional mobile sticky bar clearance on #booking-content instead of unconditional pb-24 (F20)', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const contentWrapper = element.querySelector('#booking-content');
    const footer = element.querySelector('footer');
    expect(contentWrapper?.className).toContain('pb-10');
    expect(contentWrapper?.className).toContain("has-[[data-testid='mobile-sticky-quote-bar']]:pb-28");
    expect(contentWrapper?.className).toContain('print:pb-0');
    expect(contentWrapper?.className).not.toContain('pb-24');
    expect(footer?.className).toContain('pb-20');
  });

  /**
   * Guards the 360–430px header budget: <640px shows only 2 clearly labeled buttons ([AI] + [Menu]),
   * while account login moves into the mobile drawer and redundant utility bar is omitted.
   */
  it('keeps the mobile header within the viewport with labeled AI and Menu buttons', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('[data-testid="guest-utility-bar"]')).toBeNull();

    const mainBar = element.querySelector('[data-testid="guest-main-bar"]');
    expect(mainBar?.className).toContain('flex-nowrap');
    expect(mainBar?.className).toContain('min-w-0');

    const headerAiBtn = element.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]');
    expect(headerAiBtn?.className).toContain('min-h-11');
    expect(headerAiBtn?.querySelector('app-ai-lantern[data-mood="welcome"]')).not.toBeNull();
    expect(headerAiBtn?.textContent).toContain('AI');

    const headerLookup = element.querySelector<HTMLAnchorElement>('[data-testid="header-lookup-shortcut"]');
    expect(headerLookup).not.toBeNull();
    expect(headerLookup?.getAttribute('href')).toBe('/booking/lookup');
    expect(headerLookup?.className).toContain('w-11');
    expect(headerLookup?.className).toContain('h-11');
    expect(headerLookup?.className).toContain('min-h-11');
    expect(headerLookup?.className).toContain('inline-flex');
    expect(headerLookup?.className).toContain('lg:hidden');
    const lookupSvg = headerLookup?.querySelector('svg');
    expect(lookupSvg).not.toBeNull();
    expect(lookupSvg?.getAttribute('aria-hidden')).toBe('true');
    expect(lookupSvg?.getAttribute('class')).toContain('w-4 h-4');
    expect(headerLookup?.querySelector('i.pi')).toBeNull();
    expect(headerLookup?.querySelector('span.sr-only')?.textContent).toBe('Tra cứu');

    const account = element.querySelector<HTMLAnchorElement>('[data-testid="guest-account-link"]');
    expect(account?.getAttribute('aria-label')).toBe('Đăng nhập');
    expect(account?.className).toContain('hidden sm:inline-flex');
    expect(account?.querySelector('svg')).not.toBeNull();
    expect(account?.querySelector('i.pi')).toBeNull();

    const themeToggle = element.querySelector('[data-testid="theme-toggle-btn"]');
    expect(themeToggle?.className).toContain('hidden sm:inline-flex');
    expect(themeToggle?.querySelector('svg')).not.toBeNull();
    expect(themeToggle?.querySelector('i.pi')).toBeNull();

    const toggle = element.querySelector<HTMLButtonElement>('[data-testid="guest-menu-toggle"]');
    expect(toggle?.getAttribute('aria-label')).toBe('Khám phá và danh mục');
    expect(toggle?.querySelector('svg')).not.toBeNull();
    expect(toggle?.querySelector('i.pi')).toBeNull();
    expect(toggle?.querySelector('span')?.textContent?.trim()).toBe('Menu');
    expect(toggle?.querySelector('span')?.className ?? '').not.toContain('hidden sm:inline');
    expect(toggle?.parentElement?.className).toContain('shrink-0');
    expect(toggle?.parentElement?.className).not.toMatch(/(^|\s)hidden(\s|$)/);

    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const scrim = element.querySelector<HTMLDivElement>('[data-testid="mobile-menu-backdrop"]');
    expect(scrim).not.toBeNull();
    expect(scrim?.className).toContain('fixed inset-0 top-16 bg-[var(--surface-overlay)] z-30 md:hidden');

    const drawerAccount = element.querySelector<HTMLAnchorElement>('[data-testid="mobile-drawer-account-link"]');
    expect(drawerAccount).not.toBeNull();
    expect(drawerAccount?.getAttribute('href')).toContain('portal=guest');
    expect(drawerAccount?.textContent?.trim()).toBe('Đăng nhập / đăng ký');

    scrim?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileMenuOpen()).toBe(false);
    expect(element.querySelector('[data-testid="mobile-menu-backdrop"]')).toBeNull();
  });

  it('offers theme switching inside the mobile menu and keeps a single discreet partner link in the footer', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[data-testid="mobile-nav-group-account"] a[href="/auth/partner-register"]')?.textContent?.trim()).toBe('Trở thành đối tác');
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

  it('displays the signed-in frame, hides phone placeholders and drops stale images on account changes', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    users.next({ id: 'a', fullName: 'Khách 1234', globalRole: 'Customer', avatarUrl: 'https://example.test/a.jpg' } as UserDto);
    guestAccount.currentTier.set('Diamond');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const account = el.querySelector('[data-testid="guest-account-link"]')!;
    expect(account.getAttribute('aria-label')).toBe('Tài khoản của tôi · VIP Kim Cương');
    expect(account.textContent).not.toContain('1234');
    expect(account.querySelector('app-guest-avatar')?.getAttribute('data-tier')).toBe('Diamond');
    expect(account.querySelector('img')?.getAttribute('src')).toBe('https://example.test/a.jpg');
    account.querySelector('img')!.dispatchEvent(new window.Event('error'));
    fixture.detectChanges();
    expect(account.querySelector('img')).toBeNull();
    expect(account.querySelector('svg')).not.toBeNull();
    users.next({ id: 'b', fullName: 'Nguyễn An', globalRole: 'Guest' } as UserDto);
    fixture.detectChanges();
    expect(account.querySelector('app-guest-avatar')?.getAttribute('data-tier')).toBe('Standard');
    expect(account.textContent).toContain('NA');
    expect(account.getAttribute('aria-label')).toBe('Tài khoản của An');
    users.next(null);
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="guest-account-link"] app-guest-avatar')).toBeNull();
  });

  it('shows the LuxeStay brand and currency context in the footer without exposing the technology stack', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
    expect(footer?.textContent).toContain('LuxeStay');
    expect(footer?.textContent).toContain('VN • VND');
    expect(footer?.textContent).toContain('Thuê phòng theo giờ linh hoạt');
    expect(footer?.textContent).not.toContain('(Nhà nghỉ / Motel)');
    expect(footer?.textContent).not.toContain('.NET');
    expect(footer?.textContent).not.toContain('Angular');
    expect(footer?.textContent).not.toContain('Hotel SaaS');
  });

  it('renders guest-scoped banners without SaaS plan badges or indigo styling', () => {
    const banners = signal<SystemBannerDto[]>([
      {
        id: 'b-plan',
        title: 'Nâng cấp gói Enterprise',
        imageUrl: '',
        targetUrl: '/admin/billing',
        targetPlanCode: 'ENTERPRISE',
        isActive: true,
        createdAtUtc: '2026-01-01T00:00:00Z',
        updatedAtUtc: '2026-01-01T00:00:00Z',
      },
      {
        id: 'b-guest',
        title: 'Ưu đãi đặt phòng cuối tuần tại Đà Lạt',
        imageUrl: '',
        targetUrl: '/booking/deals',
        targetPlanCode: null,
        isActive: true,
        createdAtUtc: '2026-01-01T00:00:00Z',
        updatedAtUtc: '2026-01-01T00:00:00Z',
      },
    ]);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [GuestLayoutComponent],
      providers: [{ provide: GuestAccountService, useValue: guestAccount },
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser$: users.asObservable(), currentUser: null, isLoggedIn: false } },
        {
          provide: SystemBannerService,
          useValue: {
            visibleBanners: banners.asReadonly(),
            refreshActiveBanners: () => {},
            dismissForSession: () => {},
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const bannerSection = (fixture.nativeElement as HTMLElement).querySelector('app-system-banner-bar');
    expect(bannerSection?.textContent).toContain('Thông báo LuxeStay');
    expect(bannerSection?.textContent).toContain('Ưu đãi đặt phòng cuối tuần tại Đà Lạt');
    expect(bannerSection?.textContent).not.toContain('Nâng cấp gói Enterprise');
    expect(bannerSection?.textContent).not.toContain('Gói ');
    expect(bannerSection?.innerHTML).not.toContain('indigo-');
  });

  it('docks the assistant for every account section, preserving partner access and restoring the floating action elsewhere', async () => {
    TestBed.overrideProvider(ExperienceFlagsService, { useValue: {
      chat: signal(true), images: signal(true), history: signal(true),
    } });
    users.next({ id: 'a', fullName: 'Nguyễn An', globalRole: 'Customer' } as UserDto);
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    const element: HTMLElement = fixture.nativeElement;
    const router = TestBed.inject(Router);
    const fab = () => element.querySelector('[data-testid="ai-fab"]');
    const header = () => element.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]');
    const toggle = element.querySelector<HTMLButtonElement>('[data-testid="guest-menu-toggle"]')!;
    for (const desktop of [true, false]) {
      fixture.componentInstance.isDesktopViewport.set(desktop);
      await router.navigateByUrl('/booking/profile?tab=bookings#invoices');
      fixture.detectChanges();
      expect(fab()).toBeNull();
      expect(header()).not.toBeNull();
      expect(element.querySelector('header a[href="/auth/partner-register"]')).not.toBeNull();
      header()!.click();
      fixture.detectChanges();
      expect(element.querySelector('[data-testid="ai-chat-panel"]')).not.toBeNull();
      element.querySelector<HTMLButtonElement>('button[aria-label="Đóng khung chat"]')!.click();
      fixture.detectChanges();
      expect(fab()).toBeNull();
      await router.navigateByUrl('/booking');
      fixture.detectChanges();
      expect(fab()).not.toBeNull();
      expect(header()).toBeNull();
    }
    toggle.click();
    fixture.detectChanges();
    expect(element.querySelector('#guest-navigation a[href="/auth/partner-register"]')).not.toBeNull();
    expect(fab()).toBeNull();
    expect(header()).toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(fab()).not.toBeNull();
  });

  it('keeps the mobile results clear and exposes one accessible chat trigger across breakpoints', async () => {
    TestBed.overrideProvider(ExperienceFlagsService, { useValue: {
      chat: signal(true), images: signal(true), history: signal(true),
    } });
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    const root: HTMLElement = fixture.nativeElement;
    const layout = fixture.componentInstance;
    await TestBed.inject(Router).navigateByUrl('/booking/explore?view=map');
    layout.isDesktopViewport.set(false);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="ai-fab"]')).toBeNull();
    const trigger = root.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]')!;
    expect(trigger.getAttribute('aria-label')).toContain('Trợ lý AI');
    trigger.click();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="ai-chat-panel"]')).not.toBeNull();
    trigger.click();
    layout.isDesktopViewport.set(true);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="header-ai-concierge-btn"]')).toBeNull();
    expect(root.querySelectorAll('[data-testid="ai-fab"]').length).toBe(1);
  });

  it('has a single floating assistant with history restricted to a signed-in guest when enabled', () => {
    TestBed.overrideProvider(ExperienceFlagsService, { useValue: {
      chat: signal(true), images: signal(true), history: signal(true),
    } });
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[data-testid="header-ai-concierge-btn"]')).toBeNull();
    element.querySelector<HTMLButtonElement>('[data-testid="ai-fab"]')!.click();
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="ai-history"]')).toBeNull();
    users.next({ id: 'a', globalRole: 'Customer' } as UserDto);
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="ai-history"]')).not.toBeNull();
    users.next({ id: 'b', globalRole: 'SuperAdmin' } as UserDto);
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="ai-history"]')).toBeNull();
  });

  it('docks AI Concierge trigger into the header across routes with zero floating FAB and hides utility bar on /booking/explore (F2, F6)', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [GuestLayoutComponent],
      providers: [{ provide: GuestAccountService, useValue: guestAccount },
        provideRouter([
          { path: 'booking', component: RouteStub },
          { path: 'booking/explore', component: RouteStub },
          { path: 'booking/properties/:slug', component: RouteStub },
          { path: 'booking/lookup', component: RouteStub },
          { path: 'booking/status/:token', component: RouteStub },
        ]),
        {
          provide: AuthService,
          useValue: { currentUser$: users.asObservable(), currentUser: null, isLoggedIn: false },
        },
      ],
    });

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    const element = fixture.nativeElement as HTMLElement;
    document.body.appendChild(element);

    for (const url of ['/booking', '/booking/properties/an-lam', '/booking/lookup', '/booking/status/tok-123']) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(element.querySelector('[data-testid="ai-fab"]')).toBeNull();
      expect(element.querySelector('[data-testid="guest-utility-bar"]')).toBeNull();
      const headerAiBtn = element.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]');
      expect(headerAiBtn).not.toBeNull();
      expect(headerAiBtn?.className).toContain('min-h-11');
      expect(headerAiBtn?.querySelector('app-ai-lantern[data-mood="welcome"]')).not.toBeNull();
      expect(headerAiBtn?.querySelector('span span')?.className).toContain('xl:inline');
      expect(headerAiBtn?.textContent).toContain('Trợ lý AI');
    }

    await router.navigateByUrl('/booking/explore?rentalType=Daily');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.querySelector('[data-testid="guest-utility-bar"]')).toBeNull();
    expect(element.querySelector('[data-testid="ai-fab"]')).toBeNull();

    const headerAiBtn = element.querySelector<HTMLButtonElement>('[data-testid="header-ai-concierge-btn"]')!;
    headerAiBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')).not.toBeNull();
    expect(headerAiBtn.getAttribute('aria-expanded')).toBe('true');

    const closeBtn = element.querySelector<HTMLButtonElement>('button[aria-label="Đóng khung chat"]')!;
    closeBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(headerAiBtn);

    element.remove();
  });

  it('sets data-shell="marketplace" on documentElement and body while mounted and cleans up on destroy', () => {
    document.documentElement.removeAttribute('data-shell');
    document.body.removeAttribute('data-shell');

    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();

    expect(document.documentElement.getAttribute('data-shell')).toBe('marketplace');
    expect(document.body.getAttribute('data-shell')).toBe('marketplace');

    fixture.destroy();

    expect(document.documentElement.getAttribute('data-shell')).toBeNull();
    expect(document.body.getAttribute('data-shell')).toBeNull();
  });

  it('removes the redundant top utility bar and keeps the 1900 6868 hotline in the mobile drawer and footer', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('[data-testid="guest-utility-bar"]')).toBeNull();

    const footerHotline = element.querySelector<HTMLAnchorElement>('footer a[href="tel:19006868"]');
    expect(footerHotline).not.toBeNull();
    expect(footerHotline?.textContent).toContain('1900 6868');

    fixture.componentInstance.menuOpen.set(true);
    fixture.detectChanges();

    const exploreGroup = element.querySelector('[data-testid="mobile-nav-group-explore"]');
    const supportGroup = element.querySelector('[data-testid="mobile-nav-group-support"]');
    expect(exploreGroup).not.toBeNull();
    expect(supportGroup).not.toBeNull();
    expect(exploreGroup!.querySelectorAll('a, button').length).toBeLessThanOrEqual(4);
    expect(supportGroup!.querySelectorAll('a, button').length).toBeLessThanOrEqual(4);

    const drawerHotline = element.querySelector<HTMLAnchorElement>('#guest-navigation a[href="tel:19006868"]');
    expect(drawerHotline).not.toBeNull();
    expect(drawerHotline?.textContent).toContain('1900 6868');
  });

  it('links to #guest-faq in Hỗ trợ Khách hàng footer column with >=44px touch spacing and >=12px brand tagline (F18, F21)', () => {
    const fixture = TestBed.createComponent(GuestLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const faqLink = element.querySelector<HTMLAnchorElement>('footer a[href="/booking/lookup#guest-faq"]');
    expect(faqLink).not.toBeNull();
    expect(faqLink?.textContent?.trim()).toBe('Câu hỏi thường gặp (VietQR & Hoàn hủy)');
    expect(faqLink?.className).toContain('min-h-11');

    expect(element.innerHTML).not.toMatch(/text-\[(9|10|11)px\]/);
    expect(element.innerHTML).not.toMatch(/\bslate-|\bbg-white\b|\bemerald-|\bindigo-/);

    // F18: Every footer accordion column has <= 4 links, auto-opens on desktop, and collapses compactly on mobile
    const bookingCol = element.querySelector<HTMLDetailsElement>('[data-testid="footer-accordion-booking"]')!;
    const destCol = element.querySelector<HTMLDetailsElement>('[data-testid="footer-accordion-destinations"]')!;
    const supportCol = element.querySelector<HTMLDetailsElement>('[data-testid="footer-accordion-support"]')!;
    for (const col of [bookingCol, destCol, supportCol]) {
      expect(col).not.toBeNull();
      expect(col.querySelectorAll('a').length).toBeLessThanOrEqual(4);
      expect(col.hasAttribute('open')).toBe(true);
    }

    const bottomBar = element.querySelector('[data-testid="footer-bottom-bar"]')!;
    expect(bottomBar.querySelector('a[href="/booking/deals"]')).not.toBeNull();
    expect(bottomBar.querySelector('a[href="/auth/partner-register"]')).not.toBeNull();
    const bulletSeparator = bottomBar.querySelector('span[aria-hidden="true"]');
    expect(bulletSeparator?.className).toContain('hidden');
    expect(bulletSeparator?.className).toContain('sm:inline');

    fixture.componentInstance.isDesktopViewport.set(false);
    fixture.detectChanges();
    expect(bookingCol.hasAttribute('open')).toBe(false);
    expect(destCol.hasAttribute('open')).toBe(false);
    expect(supportCol.hasAttribute('open')).toBe(false);
  });
});
