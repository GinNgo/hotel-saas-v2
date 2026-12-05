import { CATALOG_REPORTS_EN } from './catalog-reports.en';
import { CATALOG_REPORTS_VI } from './catalog-reports.vi';
import { CORE_EN } from './core.en';
import { CORE_VI } from './core.vi';
import type {
  LocaleDictionaries,
  LocaleDictionaryBundle,
  TranslationModuleId,
} from './i18n.types';
import { OPERATIONS_EN } from './operations.en';
import { OPERATIONS_VI } from './operations.vi';

/**
 * Paired core VI/EN dictionary module (An — Step 0 / Step 1A).
 */
export const CORE_DICT: LocaleDictionaryBundle = {
  vi: CORE_VI,
  en: CORE_EN,
};

/**
 * Paired catalog & reports VI/EN dictionary module (Nguyen — Step 1).
 */
export const CATALOG_REPORTS_DICT: LocaleDictionaryBundle = {
  vi: CATALOG_REPORTS_VI,
  en: CATALOG_REPORTS_EN,
};

/**
 * Paired operations & public booking VI/EN dictionary module (Tan — Step 1).
 */
export const OPERATIONS_DICT: LocaleDictionaryBundle = {
  vi: OPERATIONS_VI,
  en: OPERATIONS_EN,
};

/**
 * Static registry of all three independent dictionary modules for validation and parity tests.
 * Step 1 contributors only edit their own `*.vi.ts` and `*.en.ts` files — never this file.
 */
export const I18N_DICTIONARY_MODULES: Readonly<
  Record<TranslationModuleId, LocaleDictionaryBundle>
> = {
  core: CORE_DICT,
  'catalog-reports': CATALOG_REPORTS_DICT,
  operations: OPERATIONS_DICT,
};

/**
 * Combined static VI/EN translation dictionaries across all three domain modules.
 */
export const TRANSLATION_DICTIONARIES: LocaleDictionaries = {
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

export * from './i18n.types';
export { CORE_VI, type CoreTranslationKey } from './core.vi';
export { CORE_EN } from './core.en';
export { CATALOG_REPORTS_VI } from './catalog-reports.vi';
export { CATALOG_REPORTS_EN } from './catalog-reports.en';
export { OPERATIONS_VI } from './operations.vi';
export { OPERATIONS_EN } from './operations.en';
export { I18N_DICTIONARIES, I18nService, LOCALE_OPTIONS } from './i18n.service';
export { TranslatePipe } from './translate.pipe';
