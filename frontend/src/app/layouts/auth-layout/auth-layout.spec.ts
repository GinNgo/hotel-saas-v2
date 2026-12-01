import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthLayoutComponent } from './auth-layout';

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
    TestBed.configureTestingModule({
      imports: [AuthLayoutComponent],
      providers: [
        provideRouter([
          { path: 'booking', component: AuthLayoutComponent },
          { path: 'auth/partner-register', component: AuthLayoutComponent }
        ])
      ]
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  it('renders LuxeStay Cloud brand, emerald tokens, and a visible back-to-home link to /booking', () => {
    const fixture = TestBed.createComponent(AuthLayoutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const backHome = element.querySelector<HTMLAnchorElement>('[data-testid="auth-back-home"]');
    expect(backHome?.getAttribute('href')).toBe('/booking');
    expect(backHome?.textContent).toContain('Về trang chủ');

    const brandHeader = element.querySelector('[data-testid="auth-brand"]');
    expect(brandHeader?.textContent).toContain('LuxeStay');
    expect(element.textContent).not.toContain('Hotel SaaS');
    expect(element.innerHTML).not.toContain('indigo-');
  });

  it('switches to wide container on /auth/partner-register', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AuthLayoutComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.wide()).toBe(false);

    await router.navigateByUrl('/auth/partner-register');
    fixture.detectChanges();
    expect(fixture.componentInstance.wide()).toBe(true);
  });
});
