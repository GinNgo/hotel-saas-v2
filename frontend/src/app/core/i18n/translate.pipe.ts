import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';
import type { SupportedLocale, TranslationParams } from './i18n.types';

function areParamsEqual(
  previous: TranslationParams | undefined,
  next: TranslationParams | undefined,
): boolean {
  if (previous === next) {
    return true;
  }
  if (!previous || !next) {
    return false;
  }

  const previousKeys = Object.keys(previous);
  const nextKeys = Object.keys(next);
  if (previousKeys.length !== nextKeys.length) {
    return false;
  }

  for (const key of previousKeys) {
    if (
      !Object.prototype.hasOwnProperty.call(next, key) ||
      !Object.is(previous[key], next[key])
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Signal-aware standalone translation pipe (`{{ 'common.save' | t }}` or
 * `{{ 'common.totalItems' | t:{ count: 3 } }}`).
 *
 * Declared with `pure: false` so Angular re-invokes `transform()` when the active locale
 * signal changes even though `key` remains identical. Reading `i18n.locale()` on every
 * call keeps Angular's reactive consumer subscribed inside `ChangeDetectionStrategy.OnPush`
 * views, while shallow memoization avoids redundant lookups and regex interpolation during
 * unrelated change-detection cycles.
 */
@Pipe({
  name: 't',
  standalone: true,
  pure: false,
})
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  private lastLocale: SupportedLocale | undefined;
  private lastKey: string | undefined;
  private lastParams: TranslationParams | undefined;
  private lastResult = '';

  transform(key: string | null | undefined, params?: TranslationParams): string {
    // Always read the signal inside transform so OnPush views track locale changes.
    const activeLocale = this.i18n.locale();

    if (!key) {
      this.lastLocale = activeLocale;
      this.lastKey = '';
      this.lastParams = undefined;
      this.lastResult = '';
      return '';
    }

    if (
      this.lastLocale === activeLocale &&
      this.lastKey === key &&
      areParamsEqual(this.lastParams, params)
    ) {
      return this.lastResult;
    }

    const translated = this.i18n.t(key, params);
    this.lastLocale = activeLocale;
    this.lastKey = key;
    this.lastParams = params ? { ...params } : undefined;
    this.lastResult = translated;

    return translated;
  }
}
