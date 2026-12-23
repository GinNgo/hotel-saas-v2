import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthLayoutComponent } from './auth-layout';

@Component({ standalone: true, template: '' })
class AuthChildRouteStub {}

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node
  });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('AuthLayoutComponent', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-shell');
    document.body.removeAttribute('data-shell');
    TestBed.configureTestingModule({
      imports: [AuthLayoutComponent],
      providers: [
        provideRouter([
          { path: 'booking', component: AuthChildRouteStub },
          { path: 'auth/login', component: AuthChildRouteStub },
          { path: 'register', component: AuthChildRouteStub },
          { path: 'auth/partner-register', component: AuthChildRouteStub }
        ])
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    document.documentElement.removeAttribute('data-shell');
    document.body.removeAttribute('data-shell');
  });

  it('shows the matching guest photograph without changing the staff or partner layout', async () => {
    const fixture = TestBed.createComponent(AuthLayoutComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    for (const [url, photo] of [
      ['/auth/login?returnUrl=%2Fbooking', '/images/dalat-pine-resort.webp'],
      ['/register', '/images/danang-ocean-suites.webp'],
      ['/auth/login?portal=admin', null],
      ['/auth/partner-register', null]
    ] as const) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      const img = el.querySelector('.entry-photo img');
      expect(el.querySelector('footer a[href="tel:19006868"]')?.textContent?.trim() ?? null)
        .toBe(photo ? 'Gọi hỗ trợ 1900 6868' : null);
      expect(!!el.querySelector('.entry-photo.compact')).toBe(url === '/register');
      expect(img?.getAttribute('src') ?? null).toBe(photo);
      expect(el.querySelector('main')?.classList.contains('guest-entry')).toBe(!!photo);
    }
  });

  it('defaults to marketplace shell and LuxeStay B2C brand without Cloud on guest auth routes', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AuthLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const backHome = element.querySelector<HTMLAnchorElement>('[data-testid="auth-back-home"]');
    expect(backHome?.getAttribute('href')).toBe('/booking');
    expect(backHome?.textContent).toContain('Về trang chủ');
    expect(backHome?.className).toContain('text-[var(--text-secondary)]');
    expect(backHome?.className).toContain('hover:text-[var(--text-primary)]');
    expect(backHome?.className).not.toContain('text-[var(--brand-primary)]');

    const shellRoot = element.querySelector('[data-shell]');
    expect(shellRoot?.getAttribute('data-shell')).toBe('marketplace');
    expect(document.documentElement.getAttribute('data-shell')).toBe('marketplace');
    expect(document.body.getAttribute('data-shell')).toBe('marketplace');
    expect(fixture.componentInstance.isAdminPortal()).toBe(false);

    const brandHeader = element.querySelector('[data-testid="auth-brand"]');
    expect(brandHeader?.textContent).toContain('LuxeStay');
    expect(brandHeader?.textContent).toContain('Đặt phòng khách sạn, nhà nghỉ & homestay trên LuxeStay');
    expect(brandHeader?.textContent).not.toContain('Cloud');
    expect(element.querySelector('footer')?.textContent).toContain('2026 LuxeStay. Bảo lưu mọi quyền.');
    expect(element.textContent).not.toContain('LuxeStay Cloud');
    expect(element.textContent).not.toContain('Hotel SaaS');
    expect(element.innerHTML).not.toContain('indigo-');
    expect(element.innerHTML).not.toContain('dark:bg-slate-');

    await router.navigateByUrl('/auth/login?portal=guest');
    fixture.detectChanges();
    expect(fixture.componentInstance.isAdminPortal()).toBe(false);
    expect(shellRoot?.getAttribute('data-shell')).toBe('marketplace');
    expect(element.textContent).not.toContain('Cloud');

    await router.navigateByUrl('/auth/login?portal=admin&returnUrl=/booking/profile');
    fixture.detectChanges();
    expect(fixture.componentInstance.isAdminPortal()).toBe(false);
    expect(element.querySelector('main.guest-entry')).not.toBeNull();
    expect(shellRoot?.getAttribute('data-shell')).toBe('marketplace');
    expect(element.textContent).not.toContain('Cloud');
  });

  it('switches to pms-ops shell and LuxeStay Cloud brand on portal=admin and /auth/partner-register', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AuthLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(fixture.componentInstance.wide()).toBe(false);

    await router.navigateByUrl('/auth/login?portal=admin');
    fixture.detectChanges();
    expect(fixture.componentInstance.isAdminPortal()).toBe(true);
    expect(fixture.componentInstance.wide()).toBe(false);
    expect(element.querySelector('[data-shell]')?.getAttribute('data-shell')).toBe('pms-ops');
    expect(document.documentElement.getAttribute('data-shell')).toBe('pms-ops');
    expect(document.body.getAttribute('data-shell')).toBe('pms-ops');
    expect(element.querySelector('footer')?.textContent).toContain('2026 LuxeStay Cloud. Bảo lưu mọi quyền.');
    expect(element.querySelector('[data-testid="auth-brand"]')?.textContent).toContain('Cloud');
    expect(element.querySelector('[data-testid="auth-brand"] p')).toBeNull();

    await router.navigateByUrl('/auth/partner-register');
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="auth-brand"] p')?.textContent).toContain('Hệ thống quản trị');
    expect(fixture.componentInstance.wide()).toBe(true);
    expect(fixture.componentInstance.isAdminPortal()).toBe(true);
    expect(element.querySelector('[data-shell]')?.getAttribute('data-shell')).toBe('pms-ops');
    expect(document.documentElement.getAttribute('data-shell')).toBe('pms-ops');
    expect(document.body.getAttribute('data-shell')).toBe('pms-ops');
    expect(element.querySelector('footer')?.textContent).toContain('LuxeStay Cloud');

    fixture.destroy();
    expect(document.documentElement.getAttribute('data-shell')).toBeNull();
    expect(document.body.getAttribute('data-shell')).toBeNull();
  });
});
