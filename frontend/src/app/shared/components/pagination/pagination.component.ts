import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../../core/services/list-query.service';
import { I18nService } from '../../../core/i18n';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Component phân trang server-side dùng chung:
 * - Hiển thị số trang, trang hiện tại, tổng số dòng.
 * - Cho phép chọn pageSize (10, 20, 50, 100).
 * - Nút Trước, Sau, Đầu, Cuối, danh sách trang có dấu ...
 * - Thiết kế accessible (>=44px touch targets, focus-visible ring, tabular-nums, dark mode).
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      [attr.aria-label]="english() ? 'Pagination' : 'Phân trang dữ liệu'"
      class="flex flex-col sm:flex-row flex-wrap items-center justify-between gap-3 py-3 px-3 sm:px-4 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] text-xs"
    >
      <!-- Records Count & Page Size Selector -->
      <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-[var(--text-secondary)] text-center sm:text-left">
        <div aria-live="polite" class="tabular-nums">
          {{ english() ? 'Showing' : 'Hiển thị' }}
          <strong class="text-[var(--text-primary)] tabular-nums">{{ fromRecord() }}</strong>
          -
          <strong class="text-[var(--text-primary)] tabular-nums">{{ toRecord() }}</strong>
          {{ english() ? 'of' : 'trên tổng' }}
          <strong class="text-[var(--text-primary)] tabular-nums">{{ totalCount() }}</strong>
          {{ unitLabel() }}
        </div>

        <div class="flex items-center gap-2 ml-1">
          <label [for]="selectId" class="text-[var(--text-secondary)] font-medium">{{ pageSizeLabel() }}</label>
          <select
            [id]="selectId"
            name="pageSize"
            [ngModel]="pageSize()"
            (ngModelChange)="onPageSizeChange($event)"
            [attr.aria-label]="english() ? 'Number of ' + unitLabel() + ' per page' : 'Chọn số ' + unitLabel() + ' hiển thị mỗi trang'"
            class="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-[var(--text-primary)] tabular-nums shadow-2xs text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)]"
          >
            @for (size of pageSizeOptions(); track size) {
              <option [value]="size">{{ size }} / {{ english() ? 'page' : 'trang' }}</option>
            }
          </select>
        </div>
      </div>

      <!-- Navigation Buttons -->
      <div class="flex flex-wrap items-center justify-center gap-1.5">
        <!-- First Page -->
        <button
          type="button"
          (click)="goToPage(1)"
          [disabled]="page() <= 1"
          class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          [attr.title]="english() ? 'First page' : 'Trang đầu'"
          [attr.aria-label]="english() ? 'First page' : 'Trang đầu'"
        >
          <i class="pi pi-angle-double-left text-xs" aria-hidden="true"></i>
        </button>

        <!-- Previous Page -->
        <button
          type="button"
          (click)="goToPage(page() - 1)"
          [disabled]="page() <= 1"
          class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          [attr.title]="english() ? 'Previous page' : 'Trang trước'"
          [attr.aria-label]="english() ? 'Previous page' : 'Trang trước'"
        >
          <i class="pi pi-angle-left text-xs" aria-hidden="true"></i>
        </button>

        <!-- Page Numbers -->
        @for (p of pageList(); track $index) {
          @if (p === -1) {
            <span class="px-1.5 text-[var(--text-muted)] select-none" aria-hidden="true">...</span>
          } @else {
            <button
              type="button"
              (click)="goToPage(p)"
              class="min-h-11 min-w-11 px-2.5 inline-flex items-center justify-center rounded-lg font-medium transition-colors text-xs tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              [ngClass]="p === page()
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-[var(--border-subtle)]'"
              [attr.aria-label]="(english() ? 'Go to page ' : 'Đến trang ') + p"
              [attr.aria-current]="p === page() ? 'page' : null"
            >
              {{ p }}
            </button>
          }
        }

        <!-- Next Page -->
        <button
          type="button"
          (click)="goToPage(page() + 1)"
          [disabled]="page() >= totalPages()"
          class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          [attr.title]="english() ? 'Next page' : 'Trang sau'"
          [attr.aria-label]="english() ? 'Next page' : 'Trang sau'"
        >
          <i class="pi pi-angle-right text-xs" aria-hidden="true"></i>
        </button>

        <!-- Last Page -->
        <button
          type="button"
          (click)="goToPage(totalPages())"
          [disabled]="page() >= totalPages()"
          class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          [attr.title]="english() ? 'Last page' : 'Trang cuối'"
          [attr.aria-label]="english() ? 'Last page' : 'Trang cuối'"
        >
          <i class="pi pi-angle-double-right text-xs" aria-hidden="true"></i>
        </button>
      </div>
    </nav>
  `
})
export class PaginationComponent {
  private static nextInstanceId = 0;
  readonly selectId = `pageSizeSelect-${++PaginationComponent.nextInstanceId}`;

  private readonly i18n = inject(I18nService);
  readonly englishOverride = input<boolean | undefined>(undefined, { alias: 'english' });
  readonly english = computed(() => this.englishOverride() ?? this.i18n.isEnglish());
  readonly page = input<number>(1);
  readonly pageSize = input<number>(DEFAULT_PAGE_SIZE);
  readonly totalCount = input<number>(0);
  readonly pageSizeOptions = input<number[]>(PAGE_SIZES);
  readonly unitOverride = input<string | undefined>(undefined, { alias: 'unitLabel' });
  readonly sizeOverride = input<string | undefined>(undefined, { alias: 'pageSizeLabel' });
  readonly unitLabel = computed(() => this.unitOverride() ?? (this.english() ? 'records' : 'bản ghi'));
  readonly pageSizeLabel = computed(() => this.sizeOverride() ?? (this.english() ? 'Rows:' : 'Số dòng:'));

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / Math.max(1, this.pageSize()))));

  readonly fromRecord = computed(() => {
    if (this.totalCount() <= 0) return 0;
    return (this.page() - 1) * this.pageSize() + 1;
  });

  readonly toRecord = computed(() => Math.min(this.page() * this.pageSize(), this.totalCount()));

  readonly pageList = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: number[] = [];
    pages.push(1);

    if (current > 3) {
      pages.push(-1);
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (current < total - 2) {
      pages.push(-1);
    }

    pages.push(total);
    return pages;
  });

  goToPage(targetPage: number): void {
    if (targetPage >= 1 && targetPage <= this.totalPages() && targetPage !== this.page()) {
      this.pageChange.emit(targetPage);
    }
  }

  onPageSizeChange(newSize: number | string): void {
    const size = Number(newSize);
    if (!Number.isNaN(size) && size !== this.pageSize()) {
      this.pageSizeChange.emit(size);
    }
  }
}
