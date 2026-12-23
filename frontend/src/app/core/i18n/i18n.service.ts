import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { CATALOG_REPORTS_EN } from './catalog-reports.en';
import { CATALOG_REPORTS_VI } from './catalog-reports.vi';
import { CORE_EN } from './core.en';
import { CORE_VI } from './core.vi';
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  LocaleDictionaries,
  LocaleOption,
  SUPPORTED_LOCALES,
  SupportedLocale,
  TranslationParams,
  isSupportedLocale,
} from './i18n.types';
import { OPERATIONS_EN } from './operations.en';
import { OPERATIONS_VI } from './operations.vi';

const INTERPOLATION_PATTERN = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}|\{\s*([a-zA-Z0-9_.-]+)\s*\}/g;

/**
 * Default combined VI/EN dictionaries built from the three static module bundles
 * (`core`, `catalog-reports`, `operations`).
 */
function createDefaultDictionaries(): LocaleDictionaries {
  return {
    vi: {
      ...CORE_VI,
      ...CATALOG_REPORTS_VI,
      ...OPERATIONS_VI,
    },
    en: {
      ...CORE_EN,
      ...CATALOG_REPORTS_EN,
      ...OPERATIONS_EN,
    },
  };
}

/**
 * Optional DI token allowing tests or custom shells to override loaded translation dictionaries
 * without mutating the shared static dictionary bundles.
 */
export const I18N_DICTIONARIES = new InjectionToken<LocaleDictionaries>('I18N_DICTIONARIES');

/**
 * Display metadata for supported locales used by UI language switchers.
 */
export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  {
    code: 'vi',
    shortLabel: 'VI',
    nativeLabel: 'Tiếng Việt',
    labelKey: 'language.viName',
  },
  {
    code: 'en',
    shortLabel: 'EN',
    nativeLabel: 'English',
    labelKey: 'language.enName',
  },
] as const;

/**
 * Centralized bilingual VI/EN localization service powered by Angular 22 Signals.
 *
 * - Persists the active locale safely in `localStorage` under `'hotelsaas_locale'`.
 * - Synchronizes `document.documentElement.lang` when a DOM is available.
 * - Resolves keys deterministically: `activeLocale -> 'vi' -> key`.
 * - Supports single-pass `{param}` and `{{param}}` placeholder interpolation.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly dictionaries: LocaleDictionaries =
    inject(I18N_DICTIONARIES, { optional: true }) ?? createDefaultDictionaries();

  private readonly localeSignal = signal<SupportedLocale>(this.loadInitialLocale());

  /** Reactive read-only signal for the currently active locale (`'vi' | 'en'`). */
  readonly locale = this.localeSignal.asReadonly();

  /** Reactive convenience signal indicating whether Vietnamese is active. */
  readonly isVietnamese = computed<boolean>(() => this.localeSignal() === 'vi');

  /** Reactive convenience signal indicating whether English is active. */
  readonly isEnglish = computed<boolean>(() => this.localeSignal() === 'en');

  /** Ordered list of supported locale codes. */
  readonly supportedLocales: readonly SupportedLocale[] = SUPPORTED_LOCALES;

  /** Display metadata for supported locales. */
  readonly localeOptions: readonly LocaleOption[] = LOCALE_OPTIONS;

  constructor() {
    this.syncDocumentLang(this.localeSignal());
  }

  /**
   * Switches the active locale, persists it to `localStorage`, and updates `<html lang>`.
   * Ignores unsupported values defensively at runtime.
   */
  setLocale(locale: SupportedLocale): void {
    if (!isSupportedLocale(locale)) {
      return;
    }

    this.localeSignal.set(locale);
    this.persistLocale(locale);
    this.syncDocumentLang(locale);
  }

  /**
   * Toggles between Vietnamese (`'vi'`) and English (`'en'`).
   */
  toggleLocale(): void {
    const next: SupportedLocale = this.localeSignal() === 'vi' ? 'en' : 'vi';
    this.setLocale(next);
  }

  /** Reactive, feature-local copy that stays in the owning lazy route's bundle. */
  pick(vi: string, en: string): string {
    return this.isEnglish() ? en : vi;
  }

  /**
   * Translates a dot-delimited key using the active locale signal, falling back to `'vi'`
   * and finally returning `key` itself when missing.
   */
  t(key: string, params?: TranslationParams): string {
    const activeLocale = this.localeSignal();
    if (!key) {
      return '';
    }

    const resolved =
      this.resolveRawValue(activeLocale, key) ??
      (activeLocale !== DEFAULT_LOCALE ? this.resolveRawValue(DEFAULT_LOCALE, key) : undefined);

    if (resolved === undefined) {
      return key;
    }

    return params ? this.interpolate(resolved, params) : resolved;
  }

  /**
   * Checks whether an own, non-empty translation exists for `key` in the given locale.
   */
  hasKey(key: string, locale: SupportedLocale = this.localeSignal()): boolean {
    return this.resolveRawValue(locale, key) !== undefined;
  }

  private resolveRawValue(locale: SupportedLocale, key: string): string | undefined {
    const dictionary = this.dictionaries[locale];
    if (!dictionary || !Object.prototype.hasOwnProperty.call(dictionary, key)) {
      return undefined;
    }

    const value = dictionary[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  private interpolate(template: string, params: TranslationParams): string {
    return template.replace(
      INTERPOLATION_PATTERN,
      (match: string, doubleKey: string | undefined, singleKey: string | undefined): string => {
        const paramName = doubleKey ?? singleKey;
        if (!paramName || !Object.prototype.hasOwnProperty.call(params, paramName)) {
          return match;
        }

        const value = params[paramName];
        if (value === undefined || value === null) {
          return match;
        }

        return String(value);
      },
    );
  }

  private getSafeStorage(): Storage | null {
    try {
      const storage =
        typeof window !== 'undefined' ? window.localStorage : globalThis.localStorage;
      if (
        storage &&
        typeof storage.getItem === 'function' &&
        typeof storage.setItem === 'function'
      ) {
        return storage;
      }
      return null;
    } catch {
      return null;
    }
  }

  private loadInitialLocale(): SupportedLocale {
    const storage = this.getSafeStorage();
    if (!storage) {
      return DEFAULT_LOCALE;
    }

    try {
      const stored = storage.getItem(LOCALE_STORAGE_KEY);
      return isSupportedLocale(stored) ? stored : DEFAULT_LOCALE;
    } catch {
      return DEFAULT_LOCALE;
    }
  }

  private persistLocale(locale: SupportedLocale): void {
    const storage = this.getSafeStorage();
    if (!storage) {
      return;
    }

    try {
      storage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage quota or restricted privacy mode errors.
    }
  }

  private syncDocumentLang(locale: SupportedLocale): void {
    try {
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = locale;
      }
    } catch {
      // Ignore non-DOM or read-only document contexts.
    }
  }
}
