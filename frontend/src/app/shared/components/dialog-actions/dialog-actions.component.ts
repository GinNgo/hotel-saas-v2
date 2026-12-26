import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n';

/** Place inside a form so Enter and the primary button both use its native submit path. */
@Component({
  selector: 'app-dialog-actions',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-3">
      <button
        type="button"
        [disabled]="saving()"
        (click)="cancelled.emit()"
        class="min-h-11 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] cursor-pointer enabled:hover:bg-slate-100 dark:enabled:hover:bg-slate-800 disabled:cursor-wait focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        {{ cancelLabel() || ('common.cancel' | t) }}
      </button>
      <button
        type="submit"
        [disabled]="saving() || submitDisabled()"
        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white shadow-sm cursor-pointer enabled:hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        @if (saving()) {
          <i class="pi pi-spin pi-spinner text-xs motion-reduce:animate-none" aria-hidden="true"></i>
        }
        <span>{{ submitLabel() }}</span>
      </button>
      <span class="sr-only" role="status">{{ saving() ? ('common.saving' | t) : '' }}</span>
    </div>
  `
})
export class DialogActionsComponent {
  readonly submitLabel = input.required<string>();
  readonly cancelLabel = input<string>();
  readonly saving = input.required<boolean>();
  readonly submitDisabled = input(false);
  readonly cancelled = output<void>();
}
