import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrandLogoComponent } from './brand-logo.component';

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

describe('BrandLogoComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BrandLogoComponent],
      providers: [provideRouter([])]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders inline SVG emblem, contiguous LuxeStay wordmark, and default tagline', () => {
    const fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const link = el.querySelector<HTMLAnchorElement>('a');
    expect(link?.getAttribute('href')).toBe('/booking');
    expect(link?.getAttribute('aria-label')).toBeNull();

    const svg = el.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 120 120');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');

    expect(el.textContent).toContain('LuxeStay');
    expect(el.textContent).toContain('Đặt phòng & Nghỉ dưỡng');
    expect(el.textContent).not.toContain('Cloud');
    expect(el.innerHTML).not.toContain('indigo-');
    expect(el.innerHTML).not.toContain('dark:bg-slate-');
  });

  it('supports Cloud badge, custom tagline, custom linkTarget, and size/variant inputs', () => {
    const fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.componentRef.setInput('size', 'lg');
    fixture.componentRef.setInput('variant', 'light');
    fixture.componentRef.setInput('showCloudBadge', true);
    fixture.componentRef.setInput('tagline', 'Cloud PMS');
    fixture.componentRef.setInput('linkTarget', '/dashboard');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('a')?.getAttribute('href')).toBe('/dashboard');
    expect(el.querySelector('div.w-12.h-12')).not.toBeNull();
    expect(el.textContent).toContain('LuxeStay');
    expect(el.textContent).toContain('Cloud');
    expect(el.textContent).toContain('Cloud PMS');
    expect(el.innerHTML).toContain('text-[#FBF9F5]');
    expect(el.innerHTML).toContain('text-[#F0CF85]');
  });

  it('adds accessible aria-label when wordmark is hidden and generates unique gradient IDs across instances', () => {
    const first = TestBed.createComponent(BrandLogoComponent);
    first.componentRef.setInput('showWordmark', false);
    first.detectChanges();

    const second = TestBed.createComponent(BrandLogoComponent);
    second.detectChanges();

    const firstLink = (first.nativeElement as HTMLElement).querySelector('a');
    expect(firstLink?.getAttribute('aria-label')).toBe('LuxeStay');
    expect((first.nativeElement as HTMLElement).textContent?.trim()).toBe('');

    expect(first.componentInstance.bgGradId).not.toBe(second.componentInstance.bgGradId);
    expect(first.componentInstance.goldArchGradId).not.toBe(second.componentInstance.goldArchGradId);
  });
});
