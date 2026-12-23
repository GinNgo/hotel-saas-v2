import { ChangeDetectionStrategy, Component, OnDestroy, input, signal } from '@angular/core';

interface ReviewPhotoPreview {
  readonly file: File;
  readonly url: string;
}

const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-review-photo-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block space-y-2' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span class="font-bold text-[var(--text-secondary)]">Ảnh kỳ nghỉ (tùy chọn)</span>
      <span aria-live="polite" class="tabular-nums text-[var(--text-muted)]">{{ photos().length }}/{{ maxPhotos }} ảnh</span>
    </div>
    <div class="flex flex-wrap gap-2">
      @for (photo of photos(); track photo.url; let index = $index) {
        <div class="relative size-24 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
          <img [src]="photo.url" [alt]="'Ảnh đã chọn ' + (index + 1)" class="size-full object-cover"
            (error)="rejectUnreadable(photo.url)" />
          <button type="button" [attr.aria-label]="'Xóa ảnh ' + (index + 1)" [disabled]="busy()"
            (click)="remove(photo.url)"
            class="absolute right-0 top-0 grid size-11 place-items-center rounded-xl focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--focus-ring)]">
            <span class="grid size-7 place-items-center rounded-full bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm">
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </span>
          </button>
        </div>
      }
      @if (photos().length < maxPhotos) {
        <label class="relative flex min-h-24 min-w-24 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-bold text-[var(--brand-primary)] hover:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]">
          <i class="pi pi-camera text-lg" aria-hidden="true"></i>
          Thêm ảnh
          <input #picker type="file" multiple [accept]="accept" [disabled]="busy()" (change)="add(picker)"
            aria-describedby="review-photo-hint" class="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait" />
        </label>
      }
    </div>
    <p id="review-photo-hint" class="text-xs leading-relaxed text-[var(--text-muted)]">
      Chọn tối đa {{ maxPhotos }} ảnh JPEG, PNG hoặc WebP, mỗi ảnh tối đa 4 MB.
      Ảnh sẽ hiển thị công khai. Hãy tránh ảnh có thông tin cá nhân.
    </p>
    @if (error()) {
      <div class="flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-[var(--status-danger-bg)] px-3 text-xs text-[var(--status-danger-fg)]">
        <p role="alert" class="py-2">{{ error() }}</p>
        <button type="button" class="min-h-11 font-semibold underline" (click)="error.set('')">
          {{ photos().length ? 'Giữ ảnh đã chọn' : 'Tiếp tục không có ảnh' }}
        </button>
      </div>
    }
  `
})
export class ReviewPhotoPickerComponent implements OnDestroy {
  readonly busy = input(false);
  readonly maxPhotos = 5;
  readonly accept = acceptedTypes.join(',');
  readonly photos = signal<ReviewPhotoPreview[]>([]);
  readonly error = signal('');

  add(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (this.busy() || !files.length) return;

    if (this.photos().length + files.length > this.maxPhotos) {
      this.error.set(`Chưa thêm ảnh mới. Bạn có thể chọn thêm tối đa ${this.maxPhotos - this.photos().length} ảnh.`);
      return;
    }
    if (files.some(file => !acceptedTypes.includes(file.type) || !file.size)) {
      this.error.set('Chưa thêm ảnh mới. Hãy chọn tệp JPEG, PNG hoặc WebP có nội dung.');
      return;
    }
    if (files.some(file => file.size > 4 * 1024 * 1024)) {
      this.error.set('Chưa thêm ảnh mới. Mỗi ảnh không được vượt quá 4 MB.');
      return;
    }

    this.error.set('');
    const previews = files.map(file => ({ file, url: URL.createObjectURL(file) }));
    this.photos.update(selected => [...selected, ...previews]);
  }

  remove(url: string): void {
    if (this.busy()) return;
    URL.revokeObjectURL(url);
    this.photos.update(selected => selected.filter(photo => photo.url !== url));
    this.error.set('');
  }

  rejectUnreadable(url: string): void {
    if (this.busy() || !this.photos().some(photo => photo.url === url)) return;
    this.remove(url);
    this.error.set('Đã bỏ ảnh không đọc được. Hãy chọn ảnh khác.');
  }

  reset(): void {
    this.photos().forEach(photo => URL.revokeObjectURL(photo.url));
    this.photos.set([]);
    this.error.set('');
  }

  ngOnDestroy(): void {
    this.reset();
  }
}
