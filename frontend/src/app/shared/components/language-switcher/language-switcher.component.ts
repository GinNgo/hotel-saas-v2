import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import type { LocaleOption, SupportedLocale } from '../../../core/i18n/i18n.types';

/** Visual layout variant for `<app-language-switcher>`. */
export type LanguageSwitcherVariant = 'segmented' | 'compact';

/**
 * Accessible bilingual (VI / EN) language switcher built with Angular 22 Standalone Signals
 * and `ChangeDetectionStrategy.OnPush`.
 *
 * Uses semantic CSS theme tokens (`--surface-*`, `--text-*`, `--border-*`) and Tailwind `dark:`
 * classes so it adapts seamlessly across Light/Dark themes and all three shells
 * (`pms-ops`, `governance`, `marketplace`). Every interactive button preserves a `min-h-11`
 * (44px) touch target and full keyboard/ARIA support.
 */
@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="inline-flex items-center shrink-0" data-testid="language-switcher">
      @if (variant() === 'compact') {
        <button
          type="button"
          (click)="toggleLocale()"
          [attr.aria-label]="compactAriaLabel()"
          [title]="compactAriaLabel()"
          [class]="compactButtonClass()"
          data-testid="language-switcher-toggle"
        >
          <i
            class="pi pi-globe text-sm text-[var(--brand-primary)] shrink-0"
            aria-hidden="true"
          ></i>
          <span class="tracking-wide">{{ activeDisplayLabel() }}</span>
        </button>
      } @else {
        <div
          role="group"
          [attr.aria-label]="groupAriaLabel()"
          class="inline-flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] divide-x divide-[var(--border-subtle)] shadow-sm transition-colors"
          data-testid="language-switcher-group"
        >
          @for (option of options; track option.code; let idx = $index) {
            <button
              #localeBtn
              type="button"
              (click)="selectLocale(option.code)"
              (keydown)="onSegmentedKeydown($event, idx)"
              [attr.lang]="option.code"
              [attr.aria-pressed]="isActive(option.code)"
              [attr.aria-label]="optionAriaLabel(option)"
              [title]="optionAriaLabel(option)"
              [class]="optionButtonClass(option.code)"
              [attr.data-testid]="'language-switcher-btn-' + option.code"
            >
              @if (idx === 0 && showGlobeIcon()) {
                <i
                  class="pi pi-globe text-xs shrink-0"
                  [class.text-\[var\(--brand-primary\)\]]="isActive(option.code)"
                  [class.text-\[var\(--text-muted\)\]]="!isActive(option.code)"
                  aria-hidden="true"
                ></i>
              }
              <span class="tracking-wide">{{ optionDisplayLabel(option) }}</span>
            </button>
          }
        </div>
      }

      <span
        class="sr-only"
        role="status"
        aria-live="polite"
        data-testid="language-switcher-announcement"
      >
        {{ announcement() }}
      </span>
    </div>
  `,
})
export class LanguageSwitcherComponent {
  private readonly i18n = inject(I18nService);

  /** Switcher layout: `'segmented'` renders VI | EN buttons; `'compact'` renders a single toggle button. */
  readonly variant = input<LanguageSwitcherVariant>('segmented');

  /** Shows full native language names (`Tiếng Việt` / `English`) instead of compact codes (`VI` / `EN`). */
  readonly showFullLabels = input<boolean>(false);

  /** Displays a subtle globe icon alongside the segmented switcher. */
  readonly showGlobeIcon = input<boolean>(true);

  /** Emits the newly selected locale when changed by user interaction. */
  readonly localeChange = output<SupportedLocale>();

  /** Available locale options exposed by `I18nService`. */
  readonly options: readonly LocaleOption[] = this.i18n.localeOptions;

  /** Currently active locale signal. */
  readonly activeLocale = this.i18n.locale;

  /** Polite screen-reader status announcement updated after user switches language. */
  readonly announcement = signal<string>('');

  private readonly localeButtons = viewChildren<ElementRef<HTMLButtonElement>>('localeBtn');

  /** Localized `aria-label` for the segmented button group. */
  readonly groupAriaLabel = computed<string>(() => this.i18n.t('language.switcherLabel'));

  /** Active label shown inside the compact toggle button. */
  readonly activeDisplayLabel = computed<string>(() => {
    const active = this.activeLocale();
    const current = this.options.find((option) => option.code === active) ?? this.options[0];
    if (!current) {
      return active.toUpperCase();
    }
    return this.showFullLabels() ? current.nativeLabel : current.shortLabel;
  });

  /** Localized `aria-label` for the compact toggle button announcing visible code, current and next language. */
  readonly compactAriaLabel = computed<string>(() => {
    const active = this.activeLocale();
    const nextCode: SupportedLocale = active === 'vi' ? 'en' : 'vi';
    const currentName = this.getNativeLabel(active);
    const nextName = this.getNativeLabel(nextCode);
    const currentText = this.i18n.t('language.currentLanguage', { language: currentName });
    const switchText = this.i18n.t('language.switchTo', { language: nextName });
    const visibleLabel = this.activeDisplayLabel();
    const detail = `${currentText}. ${switchText}`;
    return this.showFullLabels() ? detail : `${visibleLabel} — ${detail}`;
  });

  /** Computes Tailwind classes for the compact single-button switcher. */
  readonly compactButtonClass = computed<string>(
    () =>
      'inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-11 min-w-11 px-2 sm:px-3 py-2 rounded-xl ' +
      'bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--text-primary)] ' +
      'border border-[var(--border-subtle)] text-xs font-semibold shadow-sm ' +
      'transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ' +
      'focus-visible:ring-[var(--focus-ring)]',
  );

  isActive(code: SupportedLocale): boolean {
    return this.activeLocale() === code;
  }

  optionDisplayLabel(option: LocaleOption): string {
    return this.showFullLabels() ? option.nativeLabel : option.shortLabel;
  }

  optionAriaLabel(option: LocaleOption): string {
    if (this.isActive(option.code)) {
      return this.i18n.t('language.currentLanguage', { language: option.nativeLabel });
    }
    return this.i18n.t('language.switchTo', { language: option.nativeLabel });
  }

  optionButtonClass(code: SupportedLocale): string {
    const base =
      'inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-3 py-2 text-xs ' +
      'transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ' +
      'focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]';

    if (this.isActive(code)) {
      return (
        `${base} bg-[var(--surface-card)] text-[var(--brand-primary)] font-bold`
      );
    }

    return (
      `${base} bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] ` +
      'hover:bg-[var(--surface-card)] font-medium'
    );
  }

  selectLocale(locale: SupportedLocale): void {
    if (this.activeLocale() === locale) {
      return;
    }

    this.i18n.setLocale(locale);
    this.updateAnnouncement(locale);
    this.localeChange.emit(locale);
  }

  toggleLocale(): void {
    const nextLocale: SupportedLocale = this.activeLocale() === 'vi' ? 'en' : 'vi';
    this.i18n.setLocale(nextLocale);
    this.updateAnnouncement(nextLocale);
    this.localeChange.emit(nextLocale);
  }

  onSegmentedKeydown(event: KeyboardEvent, currentIndex: number): void {
    const buttons = this.localeButtons();
    if (buttons.length === 0) {
      return;
    }

    let targetIndex: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        targetIndex = (currentIndex + 1) % buttons.length;
        break;
      case 'ArrowLeft':
        targetIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        break;
      case 'Home':
        targetIndex = 0;
        break;
      case 'End':
        targetIndex = buttons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    buttons[targetIndex]?.nativeElement.focus();
  }

  private getNativeLabel(code: SupportedLocale): string {
    const match = this.options.find((option) => option.code === code);
    return match ? match.nativeLabel : code.toUpperCase();
  }

  private updateAnnouncement(locale: SupportedLocale): void {
    const nativeLabel = this.getNativeLabel(locale);
    this.announcement.set(this.i18n.t('language.changedAnnouncement', { language: nativeLabel }));
  }
}
