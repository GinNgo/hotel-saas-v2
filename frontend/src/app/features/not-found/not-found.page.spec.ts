import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NOT_FOUND_TITLE, NotFoundPage } from './not-found.page';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><head><title>LuxeStay</title></head><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document,
    HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('NotFoundPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NotFoundPage], providers: [provideRouter([])] });
    TestBed.inject(Title).setTitle('LuxeStay Cloud');
  });

  afterEach(() => TestBed.resetTestingModule());

  it('shows Vietnamese copy with home and lookup actions', () => {
    const fixture = TestBed.createComponent(NotFoundPage);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('h1')?.textContent).toContain('Không tìm thấy trang');
    expect(element.querySelector('h1')?.className).toContain('font-display');
    const home = element.querySelector<HTMLAnchorElement>('[data-testid="not-found-home"]');
    const lookup = element.querySelector<HTMLAnchorElement>('[data-testid="not-found-lookup"]');
    expect(home?.getAttribute('href')).toBe('/booking');
    expect(home?.textContent).toContain('Về trang chủ');
    expect(lookup?.getAttribute('href')).toBe('/booking/lookup');
    expect(lookup?.textContent).toContain('Tra cứu đặt phòng');
  });

  it('sets a LuxeStay 404 document title and restores the previous one on leave', () => {
    const title = TestBed.inject(Title);
    const fixture = TestBed.createComponent(NotFoundPage);
    expect(title.getTitle()).toBe(NOT_FOUND_TITLE);
    fixture.destroy();
    expect(title.getTitle()).toBe('LuxeStay Cloud');
  });
});
