/**
 * Supported application locales for Hotel SaaS Platform v2.
 */
export type SupportedLocale = 'vi' | 'en';

/**
 * Ordered list of supported locales.
 */
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['vi', 'en'] as const;

/**
 * Default fallback locale when no valid preference is persisted or a key is missing in active locale.
 */
export const DEFAULT_LOCALE: SupportedLocale = 'vi';

/**
 * Persistent `localStorage` key storing the active user locale.
 */
export const LOCALE_STORAGE_KEY = 'hotelsaas_locale';

/**
 * Interpolation parameters passed to `I18nService.t()` and the `| t` pipe.
 */
export type TranslationParams = Record<string, string | number>;

/**
 * Flat key-value translation dictionary (`'domain.key': 'Localized text'`).
 */
export type TranslationDictionary = Record<string, string>;

/**
 * Independent dictionary module identifiers owned by separate Week 9 contributors
 * to guarantee zero merge conflicts across parallel feature branches.
 */
export type TranslationModuleId = 'core' | 'catalog-reports' | 'operations';

/**
 * Paired VI/EN dictionaries belonging to a single domain module.
 */
export interface LocaleDictionaryBundle {
  readonly vi: TranslationDictionary;
  readonly en: TranslationDictionary;
}

/**
 * Combined dictionaries indexed by locale.
 */
export type LocaleDictionaries = Readonly<Record<SupportedLocale, TranslationDictionary>>;

/**
 * Display metadata for a locale option rendered by `<app-language-switcher>`.
 */
export interface LocaleOption {
  readonly code: SupportedLocale;
  readonly shortLabel: string;
  readonly nativeLabel: string;
  readonly labelKey: string;
}

/**
 * Extracts string literal keys from a flat translation dictionary.
 */
export type DictionaryKey<TDict extends TranslationDictionary> = Extract<keyof TDict, string>;

/**
 * Recursive type for nested translation records when building structured key helpers.
 */
export type NestedTranslationRecord = {
  readonly [key: string]: string | NestedTranslationRecord;
};

/**
 * Produces dot-delimited leaf keys (`'a.b.c'`) from a nested translation object type.
 */
export type NestedTranslationKey<TRecord, TPrefix extends string = ''> = TRecord extends string
  ? TPrefix
  : TRecord extends Record<string, unknown>
    ? {
        [TKey in Extract<keyof TRecord, string>]: NestedTranslationKey<
          TRecord[TKey],
          TPrefix extends '' ? TKey : `${TPrefix}.${TKey}`
        >;
      }[Extract<keyof TRecord, string>]
    : never;

/**
 * Union key helper for flat translation dictionaries.
 */
export type TranslationKey<TDict extends TranslationDictionary = TranslationDictionary> =
  DictionaryKey<TDict>;

/**
 * Runtime type guard confirming a raw value is a valid `SupportedLocale`.
 */
export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return value === 'vi' || value === 'en';
}
