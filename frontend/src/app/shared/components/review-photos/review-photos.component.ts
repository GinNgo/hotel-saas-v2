import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { PhotoGalleryModalComponent } from '../photo-gallery-modal/photo-gallery-modal.component';

@Component({
  selector: 'app-review-photos',
  standalone: true,
  imports: [PhotoGalleryModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (photos().length) {
      <div class="flex gap-2 overflow-x-auto snap-x py-1" role="group" aria-label="Ảnh từ khách lưu trú">
        @for (photo of photos(); track photo.url; let i = $index) {
          <button
            type="button"
            class="group relative shrink-0 snap-start overflow-hidden rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
            [class]="featured() ? 'w-28 h-24 sm:w-36 sm:h-28' : 'w-16 h-16 sm:w-20 sm:h-20'"
            [attr.aria-label]="'Xem ảnh ' + (i + 1) + ' trên ' + photos().length + ' từ khách lưu trú'"
            aria-haspopup="dialog"
            (click)="openedIndex.set(i)">
            @if (failed().has(photo.url)) {
              <span class="text-xs text-[var(--text-muted)]">Ảnh lỗi</span>
            } @else {
              <img [src]="photo.thumbnailUrl" alt="" width="144" height="112"
                   referrerpolicy="no-referrer" loading="lazy" decoding="async"
                   class="h-full w-full object-cover group-focus-visible:scale-90 motion-safe:transition-transform motion-safe:group-hover:scale-105"
                   (error)="onThumbnailError(photo.url)" />
            }
          </button>
        }
      </div>
      @if (openedIndex() !== null) {
        <app-photo-gallery-modal
          [isOpen]="true"
          [photos]="photos()"
          [activeIndex]="openedIndex() ?? 0"
          title="Ảnh từ khách lưu trú"
          (close)="openedIndex.set(null)"
        />
      }
    }
  `
})
export class ReviewPhotosComponent {
  readonly photoIds = input<readonly string[] | null>();
  readonly featured = input(false);
  readonly photos = computed(() => Array.from(new Set(this.photoIds() ?? []))
    .filter(id => id && id !== '.' && id !== '..')
    .map((id, index) => {
      const url = `${environment.apiUrl}/public/reviews/photos/${encodeURIComponent(id)}`;
      return { url, thumbnailUrl: url + '?thumbnail=true', title: `Ảnh ${index + 1} từ khách lưu trú` };
    }));
  readonly openedIndex = linkedSignal({ source: this.photos, computation: (): number | null => null });
  readonly failed = linkedSignal({ source: this.photos, computation: () => new Set<string>() });

  onThumbnailError(url: string): void {
    this.failed.update(urls => new Set(urls).add(url));
  }
}
