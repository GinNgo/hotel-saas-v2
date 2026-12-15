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

  it('renders Aurelia inline SVG crest, contiguous Lora LuxeStay wordmark, and accessible Champagne Gold accent', () => {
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
    expect(el.innerHTML).not.toContain('stroke-dasharray');

    const wordmarkSpan = el.querySelector('span.font-serif');
    expect(wordmarkSpan).not.toBeNull();
    expect(wordmarkSpan?.textContent).toBe('LuxeStay');
    expect(el.textContent).toContain('Đặt phòng & Nghỉ dưỡng');
    expect(el.textContent).not.toContain('Cloud');
    expect(el.innerHTML).toContain('text-[#9A6508]');
    expect(el.innerHTML).toContain('dark:text-[#F3CF7A]');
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
    expect(el.querySelector('div.w-12.h-12')).not.toBeNull();
    expect(el.textContent).toContain('LuxeStay');
    expect(el.textContent).toContain('Cloud');
    expect(el.textContent).toContain('Cloud PMS');
    expect(el.innerHTML).toContain('text-[#FBF9F5]');
    expect(el.innerHTML).toContain('text-[#F5D487]');
  });

  it('adds accessible aria-label when wordmark is hidden and generates unique SVG defs IDs across instances', () => {
    const first = TestBed.createComponent(BrandLogoComponent);
    first.componentRef.setInput('showWordmark', false);
    first.componentRef.setInput('showTagline', false);
    first.detectChanges();

    const second = TestBed.createComponent(BrandLogoComponent);
    second.detectChanges();

    const firstLink = (first.nativeElement as HTMLElement).querySelector('a');
    expect(firstLink?.getAttribute('aria-label')).toBe('LuxeStay');
    expect((first.nativeElement as HTMLElement).textContent?.trim()).toBe('');

    expect(first.componentInstance.jadeBackdropGradId).not.toBe(second.componentInstance.jadeBackdropGradId);
    expect(first.componentInstance.archRibbonGradId).not.toBe(second.componentInstance.archRibbonGradId);
    expect(first.componentInstance.monogramSunlitGradId).not.toBe(second.componentInstance.monogramSunlitGradId);
  });
});
