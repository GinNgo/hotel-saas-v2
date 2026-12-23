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

  it('renders a decorative mark next to the accessible LuxeStay wordmark', () => {
    const fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const link = el.querySelector<HTMLAnchorElement>('a');
    expect(link?.getAttribute('href')).toBe('/booking');
    expect(link?.getAttribute('aria-label')).toBeNull();

    const mark = el.querySelector('img');
    expect(mark?.getAttribute('src')).toBe('luxestay-mark.svg');
    expect(mark?.getAttribute('alt')).toBe('');
    expect(mark?.classList.contains('w-10')).toBe(true);

    const wordmarkSpan = el.querySelector('span.sr-only');
    expect(wordmarkSpan).not.toBeNull();
    expect(wordmarkSpan?.textContent).toBe('LuxeStay');
    expect(el.textContent).toContain('Đặt phòng & Nghỉ dưỡng');
    expect(el.textContent).not.toContain('Cloud');
    expect(link?.style.color).toBe('rgb(136, 96, 31)');
    expect(el.querySelector('.wordmark')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.innerHTML).not.toMatch(/\bslate-|\bbg-white\b|\bemerald-|\bindigo-/);
    expect(el.innerHTML).not.toMatch(/text-\[(9|10|11)px\]/);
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
    expect(el.querySelector('img.w-12.h-12')).not.toBeNull();
    expect(el.textContent).toContain('LuxeStay');
    expect(el.textContent).toContain('Cloud');
    expect(el.textContent).toContain('Cloud PMS');
    expect(el.querySelector('a')?.style.color).toBe('rgb(250, 215, 134)');
    expect(el.querySelector('img')?.getAttribute('src')).toBe('luxestay-mark-light.svg');
  });

  it('keeps an accessible name and the compact size when switching themes without a wordmark', () => {
    const fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.componentRef.setInput('showWordmark', false);
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const link = el.querySelector('a');
    const mark = el.querySelector('img');

    expect(link?.getAttribute('aria-label')).toBe('LuxeStay');
    expect(link?.textContent?.trim()).toBe('');
    expect(mark?.getAttribute('src')).toBe('luxestay-mark.svg');

    fixture.componentRef.setInput('variant', 'light');
    fixture.detectChanges();
    expect(mark?.getAttribute('src')).toBe('luxestay-mark-light.svg');
    expect(mark?.classList.contains('w-8')).toBe(true);
    expect(link?.getAttribute('aria-label')).toBe('LuxeStay');
  });
});
