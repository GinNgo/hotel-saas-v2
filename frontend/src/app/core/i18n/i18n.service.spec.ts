import '@angular/compiler';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CATALOG_REPORTS_EN,
  CATALOG_REPORTS_VI,
  CORE_EN,
  CORE_VI,
  DEFAULT_LOCALE,
  I18N_DICTIONARIES,
  I18N_DICTIONARY_MODULES,
  I18nService,
  LOCALE_STORAGE_KEY,
  LocaleDictionaries,
  OPERATIONS_EN,
  OPERATIONS_VI,
  SupportedLocale,
  TRANSLATION_DICTIONARIES,
  TranslatePipe,
  TranslationModuleId,
  TranslationParams,
  isSupportedLocale,
} from './index';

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

function extractPlaceholderNames(template: string): string[] {
  const pattern = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}|\{\s*([a-zA-Z0-9_.-]+)\s*\}/g;
  const names = new Set<string>();
  let match: RegExpExecArray | null = pattern.exec(template);
  while (match !== null) {
    const paramName = match[1] ?? match[2];
    if (paramName) {
      names.add(paramName);
    }
    match = pattern.exec(template);
  }
  return Array.from(names).sort();
}

@Component({
  selector: 'app-test-onpush-child',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span data-testid="child-label">{{ 'header.logout' | t }}</span>`,
})
class OnPushChildHostComponent {}

@Component({
  selector: 'app-test-onpush-host',
  standalone: true,
  imports: [TranslatePipe, OnPushChildHostComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p data-testid="save-label">{{ 'common.save' | t }}</p>
    <p data-testid="count-label">{{ 'common.totalItems' | t: { count: itemCount() } }}</p>
    <p data-testid="nullable-label">{{ nullableKey() | t }}</p>
    <p data-testid="mutable-label">{{ 'common.totalItems' | t: mutableParams }}</p>
    <app-test-onpush-child />
  `,
})
class OnPushHostComponent {
  readonly cdr = inject(ChangeDetectorRef);
  readonly itemCount = signal<number>(5);
  readonly nullableKey = signal<string | null | undefined>(null);
  mutableParams: TranslationParams = { count: 1 };
}

describe('I18nService & TranslatePipe', () => {
  const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalLocalStorageDescriptor) {
      Object.defineProperty(window, 'localStorage', originalLocalStorageDescriptor);
    }
    window.localStorage.clear();
    document.documentElement.lang = '';
    TestBed.resetTestingModule();
  });

  describe('Locale state, persistence, and DOM sync', () => {
    it('selects local copy reactively without altering either string', () => {
      const service = TestBed.inject(I18nService);
      service.setLocale('vi');
      expect(service.pick('Nhận phòng', 'Check-in')).toBe('Nhận phòng');
      service.toggleLocale();
      expect(service.pick('Nhận phòng', 'Check-in')).toBe('Check-in');
      service.setLocale('vi');
      expect(service.pick('Trả phòng', 'Check-out')).toBe('Trả phòng');
    });

    it('defaults to Vietnamese ("vi") and syncs document.documentElement.lang', () => {
      TestBed.configureTestingModule({});
      const service = TestBed.inject(I18nService);

      expect(service.locale()).toBe(DEFAULT_LOCALE);
      expect(service.locale()).toBe('vi');
      expect(service.isVietnamese()).toBe(true);
      expect(service.isEnglish()).toBe(false);
      expect(document.documentElement.lang).toBe('vi');
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
    });

    it('toggles between vi and en, persists to localStorage, and updates <html lang>', () => {
      TestBed.configureTestingModule({});
      const service = TestBed.inject(I18nService);

      service.toggleLocale();
      expect(service.locale()).toBe('en');
      expect(service.isVietnamese()).toBe(false);
      expect(service.isEnglish()).toBe(true);
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
      expect(document.documentElement.lang).toBe('en');

      service.toggleLocale();
      expect(service.locale()).toBe('vi');
      expect(service.isVietnamese()).toBe(true);
      expect(service.isEnglish()).toBe(false);
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('vi');
      expect(document.documentElement.lang).toBe('vi');
    });

    it('restores a valid persisted locale from localStorage on initialization', () => {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en');

      TestBed.configureTestingModule({});
      const service = TestBed.inject(I18nService);

      expect(service.locale()).toBe('en');
      expect(service.isEnglish()).toBe(true);
      expect(document.documentElement.lang).toBe('en');
      expect(service.t('common.save')).toBe('Save');
    });

    it.each(['fr', 'EN', 'vi-VN', '', 'null', 'undefined', '123'])(
      'falls back to default "vi" when stored localStorage value is invalid (%s)',
      (invalidStoredValue) => {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, invalidStoredValue);

        TestBed.configureTestingModule({});
        const service = TestBed.inject(I18nService);

        expect(service.locale()).toBe('vi');
        expect(document.documentElement.lang).toBe('vi');
        TestBed.resetTestingModule();
      },
    );

    it('validates supported locale guard and ignores invalid runtime setLocale input', () => {
      expect(isSupportedLocale('vi')).toBe(true);
      expect(isSupportedLocale('en')).toBe(true);
      expect(isSupportedLocale('ja')).toBe(false);
      expect(isSupportedLocale(null)).toBe(false);
      expect(isSupportedLocale(42)).toBe(false);

      TestBed.configureTestingModule({});
      const service = TestBed.inject(I18nService);
      service.setLocale('en');
      service.setLocale('fr' as unknown as SupportedLocale);

      expect(service.locale()).toBe('en');
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    });

    it('handles throwing localStorage getter/methods gracefully without breaking translation', () => {
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage denied');
      });
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Quota exceeded');
      });

      TestBed.configureTestingModule({});
      const service = TestBed.inject(I18nService);

      expect(service.locale()).toBe('vi');
      expect(() => service.setLocale('en')).not.toThrow();
      expect(service.locale()).toBe('en');
      expect(service.t('common.cancel')).toBe('Cancel');
      expect(getItemSpy).toHaveBeenCalled();
      expect(setItemSpy).toHaveBeenCalled();

      TestBed.resetTestingModule();
      vi.restoreAllMocks();

      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get: () => {
          throw new Error('SecurityError: blocked storage');
        },
      });

      TestBed.configureTestingModule({});
      const restrictedService = TestBed.inject(I18nService);
      expect(restrictedService.locale()).toBe('vi');
      expect(() => restrictedService.toggleLocale()).not.toThrow();
      expect(restrictedService.locale()).toBe('en');
    });
  });

  describe('Interpolation & deterministic fallback chain (activeLocale -> vi -> key)', () => {
    it('interpolates both {param} and {{param}} placeholders safely in a single pass', () => {
      const customDictionaries: LocaleDictionaries = {
        vi: {
          'test.single': 'Có {count} phòng từ {from} đến {to}',
          'test.double': 'Xin chào {{name}}, mã {{ code }}',
          'test.mixed': '{actor} đã cập nhật {{target}}',
        },
        en: {
          'test.single': '{count} rooms from {from} to {to}',
          'test.double': 'Hello {{name}}, code {{ code }}',
          'test.mixed': '{actor} updated {{target}}',
        },
      };

      TestBed.configureTestingModule({
        providers: [{ provide: I18N_DICTIONARIES, useValue: customDictionaries }],
      });
      const service = TestBed.inject(I18nService);

      // Handles numeric 0 properly (not treated as falsy/missing)
      expect(service.t('test.single', { count: 0, from: 1, to: 10 })).toBe(
        'Có 0 phòng từ 1 đến 10',
      );
      expect(service.t('test.double', { name: 'An', code: 'LX-101' })).toBe(
        'Xin chào An, mã LX-101',
      );

      service.setLocale('en');
      expect(service.t('test.double', { name: 'An', code: 'LX-101' })).toBe(
        'Hello An, code LX-101',
      );

      // Single-pass interpolation: replacement value containing placeholder is NOT expanded again
      expect(service.t('test.mixed', { actor: '{{target}}', target: 'Room 201' })).toBe(
        '{{target}} updated Room 201',
      );

      // Missing param keeps placeholder intact
      expect(service.t('test.double', { name: 'An' })).toBe('Hello An, code {{ code }}');
    });

    it('falls back from active locale to "vi" and finally to the raw key', () => {
      const customDictionaries: LocaleDictionaries = {
        vi: {
          'only.vi': 'Chỉ có tiếng Việt ({count})',
          'empty.en': 'Giá trị dự phòng tiếng Việt',
          'both.present': 'Tiếng Việt',
        },
        en: {
          'empty.en': '',
          'both.present': 'English',
        },
      };

      TestBed.configureTestingModule({
        providers: [{ provide: I18N_DICTIONARIES, useValue: customDictionaries }],
      });
      const service = TestBed.inject(I18nService);
      service.setLocale('en');

      expect(service.t('both.present')).toBe('English');
      expect(service.t('only.vi', { count: 3 })).toBe('Chỉ có tiếng Việt (3)');
      expect(service.t('empty.en')).toBe('Giá trị dự phòng tiếng Việt');
      expect(service.t('missing.key.name', { x: 1 })).toBe('missing.key.name');
      expect(service.t('missing.{x}', { x: 99 })).toBe('missing.{x}');
      expect(service.t('')).toBe('');

      // Guards against Object.prototype keys
      expect(service.hasKey('toString')).toBe(false);
      expect(service.hasKey('constructor')).toBe(false);
      expect(service.t('toString')).toBe('toString');
      expect(service.t('constructor')).toBe('constructor');
    });
  });

  describe('TranslatePipe (| t) reactivity inside OnPush components', () => {
    it('updates OnPush host and nested OnPush child templates when locale toggles externally', () => {
      TestBed.configureTestingModule({
        imports: [OnPushHostComponent],
      });

      const i18n = TestBed.inject(I18nService);
      const fixture = TestBed.createComponent(OnPushHostComponent);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[data-testid="save-label"]')?.textContent?.trim()).toBe('Lưu');
      expect(el.querySelector('[data-testid="count-label"]')?.textContent?.trim()).toBe(
        'Tổng 5 mục',
      );
      expect(el.querySelector('[data-testid="nullable-label"]')?.textContent?.trim()).toBe('');
      expect(el.querySelector('[data-testid="child-label"]')?.textContent?.trim()).toBe(
        'Đăng xuất',
      );

      // External signal toggle without changing inputs or manually calling markForCheck()
      i18n.toggleLocale();
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="save-label"]')?.textContent?.trim()).toBe('Save');
      expect(el.querySelector('[data-testid="count-label"]')?.textContent?.trim()).toBe(
        'Total 5 items',
      );
      expect(el.querySelector('[data-testid="child-label"]')?.textContent?.trim()).toBe('Sign out');

      // Signal parameter change updates interpolation
      fixture.componentInstance.itemCount.set(12);
      fixture.componentInstance.nullableKey.set('common.cancel');
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="count-label"]')?.textContent?.trim()).toBe(
        'Total 12 items',
      );
      expect(el.querySelector('[data-testid="nullable-label"]')?.textContent?.trim()).toBe(
        'Cancel',
      );

      // Mutating a plain non-signal object inside OnPush requires markForCheck() to trigger view check;
      // once checked, TranslatePipe's snapshot memoization detects the mutated value cleanly.
      fixture.componentInstance.mutableParams['count'] = 9;
      fixture.componentInstance.cdr.markForCheck();
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="mutable-label"]')?.textContent?.trim()).toBe(
        'Total 9 items',
      );

      // Toggle back to Vietnamese
      i18n.toggleLocale();
      fixture.detectChanges();

      expect(el.querySelector('[data-testid="save-label"]')?.textContent?.trim()).toBe('Lưu');
      expect(el.querySelector('[data-testid="count-label"]')?.textContent?.trim()).toBe(
        'Tổng 12 mục',
      );
      expect(el.querySelector('[data-testid="mutable-label"]')?.textContent?.trim()).toBe(
        'Tổng 9 mục',
      );
      expect(el.querySelector('[data-testid="nullable-label"]')?.textContent?.trim()).toBe('Hủy');
      expect(el.querySelector('[data-testid="child-label"]')?.textContent?.trim()).toBe(
        'Đăng xuất',
      );
    });

    it('memoizes repeated lookups when locale, key, and params remain unchanged', () => {
      TestBed.configureTestingModule({});
      const i18n = TestBed.inject(I18nService);
      const tSpy = vi.spyOn(i18n, 't');

      const pipe = TestBed.runInInjectionContext(() => new TranslatePipe());

      expect(pipe.transform('common.save')).toBe('Lưu');
      expect(pipe.transform('common.save')).toBe('Lưu');
      expect(tSpy).toHaveBeenCalledTimes(1);

      expect(pipe.transform('common.totalItems', { count: 4 })).toBe('Tổng 4 mục');
      expect(pipe.transform('common.totalItems', { count: 4 })).toBe('Tổng 4 mục');
      expect(tSpy).toHaveBeenCalledTimes(2);

      i18n.setLocale('en');
      expect(pipe.transform('common.totalItems', { count: 4 })).toBe('Total 4 items');
      expect(tSpy).toHaveBeenCalledTimes(3);

      const mutable: TranslationParams = { count: 4 };
      expect(pipe.transform('common.totalItems', mutable)).toBe('Total 4 items');
      expect(tSpy).toHaveBeenCalledTimes(3);
      mutable['count'] = 8;
      expect(pipe.transform('common.totalItems', mutable)).toBe('Total 8 items');
      expect(tSpy).toHaveBeenCalledTimes(4);

      expect(pipe.transform(undefined)).toBe('');
      expect(pipe.transform(null)).toBe('');
      expect(pipe.transform('')).toBe('');
    });
  });

  describe('Dictionary parity & module isolation across all 3 modules', () => {
    const moduleEntries = Object.entries(I18N_DICTIONARY_MODULES) as Array<
      [TranslationModuleId, (typeof I18N_DICTIONARY_MODULES)[TranslationModuleId]]
    >;

    it('registers core, catalog-reports, and operations static modules', () => {
      expect(moduleEntries.map(([id]) => id).sort()).toEqual([
        'catalog-reports',
        'core',
        'operations',
      ]);
      expect(I18N_DICTIONARY_MODULES.core.vi).toBe(CORE_VI);
      expect(I18N_DICTIONARY_MODULES.core.en).toBe(CORE_EN);
      expect(I18N_DICTIONARY_MODULES['catalog-reports'].vi).toBe(CATALOG_REPORTS_VI);
      expect(I18N_DICTIONARY_MODULES['catalog-reports'].en).toBe(CATALOG_REPORTS_EN);
      expect(I18N_DICTIONARY_MODULES.operations.vi).toBe(OPERATIONS_VI);
      expect(I18N_DICTIONARY_MODULES.operations.en).toBe(OPERATIONS_EN);
    });

    it.each(moduleEntries)(
      'enforces 100% symmetric VI/EN key parity, non-empty strings, and matching placeholders for module "%s"',
      (_moduleId, bundle) => {
        const viKeys = Object.keys(bundle.vi).sort();
        const enKeys = Object.keys(bundle.en).sort();
        const viKeySet = new Set(viKeys);
        const enKeySet = new Set(enKeys);

        const missingInEn = viKeys.filter((key) => !enKeySet.has(key));
        const missingInVi = enKeys.filter((key) => !viKeySet.has(key));

        expect(missingInEn).toEqual([]);
        expect(missingInVi).toEqual([]);
        expect(viKeys).toEqual(enKeys);

        for (const key of viKeys) {
          const viVal = bundle.vi[key];
          const enVal = bundle.en[key];
          expect(typeof viVal, `VI value for "${key}" must be string`).toBe('string');
          expect(typeof enVal, `EN value for "${key}" must be string`).toBe('string');
          expect(viVal.trim().length, `VI value for "${key}" must be non-empty`).toBeGreaterThan(0);
          expect(enVal.trim().length, `EN value for "${key}" must be non-empty`).toBeGreaterThan(0);

          expect(
            extractPlaceholderNames(enVal),
            `Placeholder mismatch between VI and EN for key "${key}"`,
          ).toEqual(extractPlaceholderNames(viVal));
        }
      },
    );

    it('contains zero duplicate keys across core, catalog-reports, and operations modules', () => {
      const seenVi = new Map<string, TranslationModuleId>();
      const seenEn = new Map<string, TranslationModuleId>();
      const duplicateVi: string[] = [];
      const duplicateEn: string[] = [];

      for (const [moduleId, bundle] of moduleEntries) {
        for (const key of Object.keys(bundle.vi)) {
          const existing = seenVi.get(key);
          if (existing) {
            duplicateVi.push(`${key} (${existing} & ${moduleId})`);
          } else {
            seenVi.set(key, moduleId);
          }
        }
        for (const key of Object.keys(bundle.en)) {
          const existing = seenEn.get(key);
          if (existing) {
            duplicateEn.push(`${key} (${existing} & ${moduleId})`);
          } else {
            seenEn.set(key, moduleId);
          }
        }
      }

      expect(duplicateVi).toEqual([]);
      expect(duplicateEn).toEqual([]);
      expect(Object.keys(TRANSLATION_DICTIONARIES.vi).sort()).toEqual(
        Array.from(seenVi.keys()).sort(),
      );
      expect(Object.keys(TRANSLATION_DICTIONARIES.en).sort()).toEqual(
        Array.from(seenEn.keys()).sort(),
      );
    });

    it('includes baseline core namespaces required by Week 9 Step 1A', () => {
      const coreKeys = Object.keys(CORE_VI);
      const requiredNamespaces = [
        'common.',
        'language.',
        'nav.',
        'header.',
        'auth.',
        'platformUsers.',
        'platformTenants.',
        'auditLogs.',
        'opsReadiness.',
        'adminBanners.',
        'adminContracts.',
        'adminPlans.',
      ];

      for (const prefix of requiredNamespaces) {
        expect(
          coreKeys.some((key) => key.startsWith(prefix)),
          `Expected core dictionary to contain keys starting with "${prefix}"`,
        ).toBe(true);
      }
    });
  });
});
