import { ChangeDetectionStrategy, Component, computed, inject, input, signal, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService, TranslatePipe } from '../core/i18n';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, LocalListService } from '../core/services/list-query.service';
import { PaginationComponent } from '../shared/components/pagination/pagination.component';

export interface ListField<T> {
  key: keyof T & string;
  label: string;
  value: (row: T) => string | number | null | undefined;
}

// Only use with an entire catalog or an explicitly bounded snapshot, never a server-paged list.
export class TableList<T> {
  private readonly collator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });
  readonly status = signal('all');
  readonly paging: LocalListService<T>;
  readonly search;
  readonly sortKey;
  readonly descending;

  constructor(
    readonly source: Signal<T[]>,
    readonly fields: ListField<T>[],
    searchableText: (row: T) => string,
    readonly category?: { label: string; value: (row: T) => string }
  ) {
    const filtered = computed(() => this.source().filter(row =>
      this.status() === 'all' || this.category?.value(row) === this.status()));
    this.paging = new LocalListService(filtered, fields, searchableText, () => this.status());
    this.search = this.paging.search;
    this.sortKey = computed(() => (this.paging.sortBy() ?? '') as keyof T & string | '');
    this.descending = computed(() => this.paging.direction() === 'desc');
  }

  readonly options = computed(() => {
    const category = this.category;
    if (!category) return [];
    return Array.from(new Set(this.source().map(category.value))).sort(this.collator.compare);
  });

  readonly rows = computed(() => this.paging.rows());

  sortBy(key: keyof T | ''): void {
    if (key) this.paging.sort(String(key));
    else this.paging.setSort(null);
  }

  ariaSort(key: keyof T): 'ascending' | 'descending' | 'none' {
    return this.paging.ariaSort(String(key));
  }

  reset(): void {
    this.search.set('');
    this.status.set('all');
    this.paging.setSort(null);
  }
}

export class AdminList<T extends { isActive: boolean }> extends TableList<T> {
  constructor(source: Signal<T[]>, fields: ListField<T>[], searchableText: (row: T) => string) {
    super(source, fields, searchableText, { label: 'common.status', value: row => row.isActive ? 'active' : 'inactive' });
  }
}

@Component({
  selector: 'app-admin-list-controls',
  standalone: true,
  imports: [FormsModule, TranslatePipe, PaginationComponent],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = controls();
    <div class="flex flex-wrap gap-3 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl text-sm text-slate-800 dark:text-slate-100">
      <label class="relative flex-auto min-w-0 basis-56">
        <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></i>
        <input type="search" [placeholder]="placeholder()" [attr.aria-label]="placeholder()"
          [ngModel]="list.search()" (ngModelChange)="list.search.set($event)"
          class="w-full min-h-11 pl-10 pr-3 border rounded-xl border-slate-300 dark:border-slate-700 dark:bg-slate-800" />
      </label>
      @if (list.category; as category) {
        <select [attr.aria-label]="category.label | t" [ngModel]="list.status()" (ngModelChange)="list.status.set($event)"
          class="min-h-11 max-w-full px-3 border rounded-xl border-slate-300 dark:border-slate-700 dark:bg-slate-800">
          @if (category.label === 'common.status') {
            <option value="all">{{ vi() ? 'Tất cả trạng thái' : 'All statuses' }}</option>
            <option value="active">{{ 'common.active' | t }}</option>
            <option value="inactive">{{ 'common.inactive' | t }}</option>
          } @else {
            <option value="all">{{ 'common.all' | t }} · {{ category.label | t }}</option>
            @for (value of list.options(); track value) {
              <option [value]="value">{{ value }}</option>
            }
          }
        </select>
      }
      <div class="flex gap-2 max-w-full min-w-0 sm:max-w-72">
        <select [attr.aria-label]="vi() ? 'Sắp xếp theo' : 'Sort by'" [ngModel]="list.sortKey()" (ngModelChange)="list.sortBy($event)"
          class="min-h-11 min-w-0 px-3 border rounded-xl border-slate-300 dark:border-slate-700 dark:bg-slate-800">
          <option value="">{{ vi() ? 'Thứ tự mặc định' : 'Default order' }}</option>
          @for (field of list.fields; track field.key) {
            <option [value]="field.key">{{ field.label | t }}</option>
          }
        </select>
        @let toggleLabel = list.descending() ? (vi() ? 'Sắp xếp tăng dần' : 'Sort ascending') : (vi() ? 'Sắp xếp giảm dần' : 'Sort descending');
        <button type="button" [attr.aria-label]="toggleLabel" [title]="toggleLabel"
          class="min-w-11 shrink-0 min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40"
          [disabled]="!list.sortKey()" (click)="list.sortBy(list.sortKey())">
          <i [class]="list.descending() ? 'pi pi-sort-amount-down' : 'pi pi-sort-amount-up-alt'" aria-hidden="true"></i>
        </button>
      </div>
      <span class="text-xs tabular-nums" role="status">{{ list.paging.count() }} / {{ list.source().length }}</span>
      <button type="button" class="min-h-11 px-2 text-indigo-700 dark:text-indigo-300 font-semibold" (click)="list.reset()">
        {{ 'common.reset' | t }}
      </button>
    </div>
    @if (list.paging.count() > minimumPageSize) {
      <app-pagination [english]="!vi()" [pageSizeOptions]="pageSizes" [page]="list.paging.current()" [pageSize]="list.paging.pageSize()" [totalCount]="list.paging.count()"
          (pageChange)="list.paging.page.set($event)" (pageSizeChange)="list.paging.resize($event)" />
    }
  `
})
export class AdminListControlsComponent<T> {
  readonly minimumPageSize = DEFAULT_PAGE_SIZE;
  readonly pageSizes = PAGE_SIZES;
  readonly vi = inject(I18nService).isVietnamese;
  readonly controls = input.required<TableList<T>>();
  readonly placeholder = input.required<string>();
}

@Component({
  selector: 'tr[appListHeaders]',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = controls();
    @for (field of list.fields; track field.key) {
      <th scope="col" class="pr-3" [attr.aria-sort]="list.ariaSort(field.key)">
        <button type="button" class="min-h-11 inline-flex items-center gap-1 text-left cursor-pointer"
          (click)="list.sortBy(field.key)">
          {{ field.label | t }}
          <i aria-hidden="true" [class]="list.sortKey() !== field.key ? 'pi pi-sort-alt'
            : list.descending() ? 'pi pi-sort-amount-down' : 'pi pi-sort-amount-up-alt'"></i>
        </button>
      </th>
    }
    <ng-content />
  `
})
export class ListHeadersComponent<T> {
  readonly controls = input.required<TableList<T>>({ alias: 'appListHeaders' });
}
