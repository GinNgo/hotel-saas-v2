import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { ReviewService } from '../../core/services/review.service';

// PMS photos can belong to hidden reviews. Always use the authenticated
// request, and release the private blob as soon as it leaves the view.
@Component({
  selector: 'app-pms-review-image',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center justify-center' },
  template: `
    @if (failed()) {
      <button type="button" (click)="retry()"
        [attr.aria-label]="'Thử tải lại ' + label()"
        class="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg p-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
        <i aria-hidden="true" class="pi pi-refresh"></i>
        @if (!thumbnail()) { Không tải được ảnh. Thử lại }
      </button>
    } @else if (url(); as src) {
      @if (thumbnail()) {
        <button type="button" (click)="enlarge.emit()" aria-haspopup="dialog"
          [attr.aria-label]="'Xem ' + label()"
          class="group h-full w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
          <img alt="" [src]="src" (error)="failed.set(true)"
            class="h-full w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
        </button>
      } @else {
        <img [alt]="label()" [src]="src" (error)="failed.set(true)"
          class="h-full w-full object-contain" />
      }
    } @else {
      <span role="status" class="text-[var(--text-muted)]">
        <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
        <span class="sr-only">Đang tải {{ label() }}</span>
      </span>
    }
  `
})
class PmsReviewImageComponent {
  private readonly service = inject(ReviewService);
  readonly photoId = input.required<string>();
  readonly label = input.required<string>();
  readonly thumbnail = input(false);
  readonly enlarge = output<void>();
  readonly url = signal<string | null>(null);
  readonly failed = signal(false);
  private readonly reload = signal(0);

  retry(): void {
    this.reload.update(value => value + 1);
  }

  constructor() {
    effect(onCleanup => {
      this.reload();
      this.url.set(null);
      this.failed.set(false);
      let blobUrl: string | undefined;
      const request = this.service.getPhoto(this.photoId(), this.thumbnail()).subscribe({
        next: blob => {
          blobUrl = URL.createObjectURL(blob);
          this.url.set(blobUrl);
        },
        error: () => this.failed.set(true)
      });
      onCleanup(() => {
        request.unsubscribe();
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      });
    });
  }
}

@Component({
  selector: 'app-pms-review-photos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PmsReviewImageComponent],
  template: `
    <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ảnh khách gửi">
      @for (id of photoIds(); track id; let i = $index) {
        <app-pms-review-image [photoId]="id" [thumbnail]="true"
          [label]="'ảnh đánh giá ' + (i + 1) + ' của ' + guestName()"
          (enlarge)="active.set(i); viewer.showModal()"
          class="h-14 w-14 rounded-xl bg-[var(--surface-card)] sm:h-20 sm:w-20" />
      }
    </div>

    <dialog #viewer aria-label="Ảnh khách gửi" (close)="active.set(null)"
      (keydown.arrowleft)="move(-1)" (keydown.arrowright)="move(1)"
      class="m-auto w-[94vw] max-w-4xl rounded-2xl bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xl backdrop:bg-slate-950/80">
      <div class="flex items-center justify-between gap-2 px-3 py-2">
        <strong class="truncate text-sm">Ảnh của {{ guestName() }}</strong>
        <button type="button" aria-label="Đóng bộ xem ảnh" (click)="viewer.close()"
          class="h-11 w-11 shrink-0 rounded-full hover:bg-[var(--surface-subtle)]">
          <i class="pi pi-times" aria-hidden="true"></i>
        </button>
      </div>
      @let index = active();
      @if (index !== null && photoIds()[index]) {
        <app-pms-review-image [photoId]="photoIds()[index]"
          [label]="'ảnh đánh giá ' + (index + 1) + ' của ' + guestName()"
          class="h-[min(66dvh,calc(85dvh-8rem))] bg-[var(--surface-subtle)]" />
        @if (photoIds().length > 1) {
          <div class="flex items-center justify-center gap-4 py-2">
            <button type="button" aria-label="Ảnh trước" (click)="move(-1)"
              class="h-11 w-11 rounded-full hover:bg-[var(--surface-subtle)]">
              <i class="pi pi-chevron-left" aria-hidden="true"></i>
            </button>
            <span aria-live="polite" aria-atomic="true" class="text-sm tabular-nums">
              Ảnh {{ index + 1 }} / {{ photoIds().length }}
            </span>
            <button type="button" aria-label="Ảnh tiếp theo" (click)="move(1)"
              class="h-11 w-11 rounded-full hover:bg-[var(--surface-subtle)]">
              <i class="pi pi-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
        }
      }
    </dialog>
  `
})
export class PmsReviewPhotosComponent {
  readonly photoIds = input.required<readonly string[]>();
  readonly guestName = input.required<string>();
  readonly active = signal<number | null>(null);

  move(step: number): void {
    const count = this.photoIds().length;
    this.active.update(i => i === null || !count ? null : (i + step + count) % count);
  }
}
