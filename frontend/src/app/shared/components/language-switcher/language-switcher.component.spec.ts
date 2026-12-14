import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService, LOCALE_STORAGE_KEY, SupportedLocale } from '../../../core/i18n';
import { LanguageSwitcherComponent } from './language-switcher.component';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost',
  });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node,
  });
}

if (typeof globalThis.localStorage === 'undefined') {
  const storageMap = new Map<string, string>();
  const storageMock: Storage = {
    getItem: (key: string) => storageMap.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storageMap.set(key, String(value));
    },
    removeItem: (key: string) => {
      storageMap.delete(key);
    },
    clear: () => {
      storageMap.clear();
    },
    key: (index: number) => Array.from(storageMap.keys())[index] ?? null,
    get length() {
      return storageMap.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: storageMock,
    writable: true,
    configurable: true,
  });
}

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Test environment already initialized in shared worker.
}

describe('LanguageSwitcherComponent', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
    TestBed.configureTestingModule({
      imports: [LanguageSwitcherComponent],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.lang = '';
    TestBed.resetTestingModule();
  });

  it('renders accessible segmented VI/EN switcher with min-h-11 tap targets and theme tokens', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const group = el.querySelector<HTMLElement>('[data-testid="language-switcher-group"]');
    const viBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-vi"]');
    const enBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-en"]');

    expect(group).not.toBeNull();
    expect(group?.getAttribute('role')).toBe('group');
    expect(group?.getAttribute('aria-label')).toBe('Chọn ngôn ngữ hiển thị');
    expect(group?.className).toContain('bg-[var(--surface-subtle)]');
    expect(group?.className).toContain('border-[var(--border-subtle)]');

    expect(viBtn).not.toBeNull();
    expect(enBtn).not.toBeNull();
    expect(viBtn?.className).toContain('min-h-11');
    expect(enBtn?.className).toContain('min-h-11');
    expect(viBtn?.className).toContain('bg-[var(--surface-card)]');
    expect(viBtn?.className).toContain('text-[var(--brand-primary)]');

    expect(viBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(enBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(viBtn?.getAttribute('lang')).toBe('vi');
    expect(enBtn?.getAttribute('lang')).toBe('en');
    expect(viBtn?.textContent?.trim()).toBe('VI');
    expect(enBtn?.textContent?.trim()).toBe('EN');
  });

  it('switches locale on button click, emits localeChange, persists storage, and announces change', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    const i18n = TestBed.inject(I18nService);
    const emitted: SupportedLocale[] = [];
    fixture.componentInstance.localeChange.subscribe((locale) => emitted.push(locale));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const viBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-vi"]')!;
    const enBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-en"]')!;
    const announcement = el.querySelector<HTMLElement>(
      '[data-testid="language-switcher-announcement"]',
    )!;

    // Clicking already-active VI button does not emit redundantly
    viBtn.click();
    fixture.detectChanges();
    expect(emitted).toEqual([]);
    expect(announcement.textContent?.trim()).toBe('');

    // Clicking EN switches locale immediately
    enBtn.click();
    fixture.detectChanges();

    expect(i18n.locale()).toBe('en');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(emitted).toEqual(['en']);
    expect(viBtn.getAttribute('aria-pressed')).toBe('false');
    expect(enBtn.getAttribute('aria-pressed')).toBe('true');
    expect(
      el.querySelector('[data-testid="language-switcher-group"]')?.getAttribute('aria-label'),
    ).toBe('Select display language');
    expect(announcement.getAttribute('role')).toBe('status');
    expect(announcement.getAttribute('aria-live')).toBe('polite');
    expect(announcement.textContent?.trim()).toBe('Language switched to English');
  });

  it('supports keyboard focus navigation with ArrowRight, ArrowLeft, Home, and End', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const viBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-vi"]')!;
    const enBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-en"]')!;

    viBtn.focus();
    expect(document.activeElement).toBe(viBtn);

    viBtn.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(enBtn);

    enBtn.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(viBtn);

    viBtn.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(enBtn);

    enBtn.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(viBtn);

    viBtn.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(enBtn);
  });

  it('displays full native labels when showFullLabels is true', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    fixture.componentRef.setInput('showFullLabels', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(
      el.querySelector('[data-testid="language-switcher-btn-vi"]')?.textContent?.trim(),
    ).toBe('Tiếng Việt');
    expect(
      el.querySelector('[data-testid="language-switcher-btn-en"]')?.textContent?.trim(),
    ).toBe('English');
  });

  it('renders compact variant as a single min-h-11 toggle button and switches vi <-> en', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    const i18n = TestBed.inject(I18nService);
    const changeSpy = vi.fn();
    fixture.componentInstance.localeChange.subscribe(changeSpy);
    fixture.componentRef.setInput('variant', 'compact');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="language-switcher-group"]')).toBeNull();

    const toggleBtn = el.querySelector<HTMLButtonElement>(
      '[data-testid="language-switcher-toggle"]',
    )!;
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn.className).toContain('min-h-11');
    expect(toggleBtn.className).toContain('min-w-11');
    expect(toggleBtn.textContent?.trim()).toBe('VI');
    expect(toggleBtn.getAttribute('aria-label')).toContain('VI');
    expect(toggleBtn.getAttribute('aria-label')).toContain('Tiếng Việt');
    expect(toggleBtn.getAttribute('aria-label')).toContain('English');

    toggleBtn.click();
    fixture.detectChanges();

    expect(i18n.locale()).toBe('en');
    expect(toggleBtn.textContent?.trim()).toBe('EN');
    expect(toggleBtn.getAttribute('aria-label')).toContain('EN');
    expect(changeSpy).toHaveBeenCalledWith('en');

    toggleBtn.click();
    fixture.detectChanges();

    expect(i18n.locale()).toBe('vi');
    expect(toggleBtn.textContent?.trim()).toBe('VI');
    expect(changeSpy).toHaveBeenCalledWith('vi');
    expect(changeSpy).toHaveBeenCalledTimes(2);
  });

  it('updates reactively under OnPush when I18nService locale changes externally', () => {
    const fixture = TestBed.createComponent(LanguageSwitcherComponent);
    const i18n = TestBed.inject(I18nService);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const viBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-vi"]')!;
    const enBtn = el.querySelector<HTMLButtonElement>('[data-testid="language-switcher-btn-en"]')!;

    i18n.setLocale('en');
    fixture.detectChanges();

    expect(viBtn.getAttribute('aria-pressed')).toBe('false');
    expect(enBtn.getAttribute('aria-pressed')).toBe('true');
    expect(enBtn.getAttribute('aria-label')).toBe('Current language: English');
    expect(viBtn.getAttribute('aria-label')).toBe('Switch to Tiếng Việt');
  });
});
