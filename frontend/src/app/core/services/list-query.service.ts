import { HttpParams } from '@angular/common/http';
import { computed, linkedSignal, signal, Signal } from '@angular/core';
import { defer, Observable, Subject, takeUntil } from 'rxjs';
import { removeVietnameseAccents } from '../models/location.model';

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZES = [10, 20, 50, 100];
export type SortDirection = 'asc' | 'desc';

export interface ListOptions {
  search?: string;
  sortBy?: string;
  sortDirection?: SortDirection;
}

export interface ListColumn<K extends string = string> {
  key: K;
  label: string;
  labelEn?: string;
}

/** Instantiate once per list. There is deliberately no global mutable state. */
export class ListQueryService<K extends string = string> {
  readonly page;
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly search = signal('');
  readonly sortBy = signal<K | null>(null);
  readonly direction = signal<SortDirection>('asc');
  private readonly superseded = new Subject<void>();

  constructor(
    readonly columns: readonly ListColumn<K>[] = [],
    private readonly initial?: K,
    private readonly initialDirection: SortDirection = 'asc',
    resetOn?: () => unknown,
  ) {
    this.page = resetOn ? linkedSignal(() => {
      this.search();
      this.sortBy();
      this.direction();
      this.pageSize();
      resetOn();
      return 1;
    }) : signal(1);
    this.sortBy.set(initial ?? null);
    this.direction.set(initialDirection);
  }

  readonly options = computed<ListOptions>(() => ({
    ...(this.search().trim() ? { search: this.search().trim() } : {}),
    ...(this.sortBy() ? { sortBy: this.sortBy()!, sortDirection: this.direction() } : {}),
  }));

  readonly params = computed(() => ({
    page: this.page(), pageSize: this.pageSize(), ...this.options(),
  }));

  reset(): void {
    this.superseded.next();
    this.pageSize.set(DEFAULT_PAGE_SIZE);
    this.search.set('');
    this.setSort(null);
  }

  resize(size: number): void {
    this.pageSize.set(PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE);
    this.page.set(1);
  }

  setSort(key: K | null, direction: SortDirection = 'asc'): void {
    this.sortBy.set(key ?? this.initial ?? null);
    this.direction.set(key == null ? this.initialDirection : direction);
    this.page.set(1);
  }

  sort(key: K, initial: SortDirection = 'asc'): void {
    this.setSort(key, this.sortBy() === key ? (this.direction() === 'asc' ? 'desc' : 'asc') : initial);
  }

  ariaSort(key: K): 'ascending' | 'descending' | 'none' {
    if (this.sortBy() !== key) return 'none';
    return this.direction() === 'asc' ? 'ascending' : 'descending';
  }

  setSearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
  }

  // Consumers still own lifecycle teardown with takeUntilDestroyed.
  latest<T>(source: Observable<T>): Observable<T> {
    return defer(() => {
      this.superseded.next();
      return source.pipe(takeUntil(this.superseded));
    });
  }

  static params(filter: ListOptions & { page?: number; pageSize?: number } = {}, pageKey = 'page'): HttpParams {
    let params = new HttpParams()
      .set(pageKey, filter.page ?? 1)
      .set('pageSize', filter.pageSize ?? DEFAULT_PAGE_SIZE);
    if (filter.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter.sortBy) {
      params = params.set('sortBy', filter.sortBy);
      params = params.set('sortDirection', filter.sortDirection ?? 'asc');
    }
    return params;
  }
}

export function listText(value: string | null | undefined): string {
  return removeVietnameseAccents(value ?? '').replace(/\s+/g, ' ');
}

type SortValue = string | number | boolean | null | undefined;
export interface LocalColumn<T, K extends string = string> extends ListColumn<K> {
  value: (row: T) => SortValue;
}

const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });

/** Page only after filtering and ordering a complete local array. */
export class LocalListService<T, K extends string = string> extends ListQueryService<K> {
  constructor(
    private readonly source: Signal<readonly T[]>,
    private readonly fields: readonly LocalColumn<T, K>[] = [],
    private readonly text?: (row: T) => string,
    resetOn?: () => unknown,
    initialOrder?: { key: K; direction: SortDirection },
  ) {
    super(fields, initialOrder?.key, initialOrder?.direction, resetOn ?? (() => undefined));
  }

  readonly results = computed(() => {
    const query = listText(this.search());
    const source = this.source();
    const matches = query && this.text ? source.filter(r => listText(this.text!(r)).includes(query)) : source;
    return this.ordered(matches);
  });

  /** Charts can follow the table order while retaining rows hidden by its text filter. */
  ordered(matches: readonly T[]): readonly T[] {
    const field = this.fields.find(f => f.key === this.sortBy());
    if (!field) return matches;
    const sign = this.direction() === 'asc' ? 1 : -1;
    return [...matches].sort((a, b) => {
      const x = field.value(a);
      const y = field.value(b);
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      return sign * (typeof x === 'number' && typeof y === 'number'
        ? x - y : collator.compare(String(x), String(y)));
    });
  }

  readonly count = computed(() => this.results().length);
  readonly current = computed(() => Math.min(this.page(), Math.max(1, Math.ceil(this.count() / this.pageSize()))));
  readonly rows = computed(() => {
    const start = (this.current() - 1) * this.pageSize();
    return this.results().slice(start, start + this.pageSize());
  });
}
