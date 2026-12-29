import { signal } from '@angular/core';
import { of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { ListQueryService, LocalListService } from './list-query.service';

describe('ListQueryService', () => {
  it('keeps state per table and resets the page after query changes', () => {
    const a = new ListQueryService();
    const b = new ListQueryService();
    a.page.set(3);
    a.setSearch('  Hà Nội  ');
    expect(a.params()).toEqual({ page: 1, pageSize: 10, search: 'Hà Nội' });
    a.sort('name');
    a.page.set(2);
    a.sort('name');
    expect(a.params()).toMatchObject({ page: 1, sortDirection: 'desc', sortBy: 'name' });
    a.page.set(2);
    a.resize(50);
    expect(a.params()).toMatchObject({ page: 1, pageSize: 50, sortBy: 'name' });
    expect(b.params()).toEqual({ page: 1, pageSize: 10 });
    expect(ListQueryService.params(a.params(), 'pageNumber').get('pageNumber')).toBe('1');
    expect(ListQueryService.params().has('sortBy')).toBe(false);
  });

  it('keeps omitted page defaults on existing HTTP endpoints and trims searches', () => {
    const params = ListQueryService.queryParams({ search: '  Đà Nẵng  ', sortBy: 'name', sortDirection: 'desc' });
    expect(params.get('search')).toBe('Đà Nẵng');
    expect(params.get('sortDirection')).toBe('desc');
    expect(params.has('page')).toBe(false);
    expect(params.has('pageSize')).toBe(false);
    expect(ListQueryService.queryParams({ search: null }).keys()).toEqual([]);
  });

  it('filters and orders all rows before slicing without mutating the source', () => {
    const rows = signal(Array.from({ length: 25 }, (_, i) => ({ name: 'Đỗ ' + (i + 1), id: i })));
    const status = signal('all');
    const list = new LocalListService(rows, [{ key: 'name', label: 'Tên', value: r => r.name }], r => r.name, status);
    expect(list.rows()).toHaveLength(10);
    list.page.set(3);
    expect(list.rows()).toHaveLength(5);
    list.sort('name');
    list.sort('name');
    expect(list.rows()[0].name).toBe('Đỗ 25');
    expect(rows()[0].name).toBe('Đỗ 1');
    list.page.set(2);
    list.search.set('do  2');
    expect(list.current()).toBe(1);
    expect(list.count()).toBe(7);
    list.search.set('');
    list.page.set(3);
    status.set('active');
    expect(list.current()).toBe(1);
    list.page.set(3);
    rows.update(items => items.slice(0, 14));
    expect(list.current()).toBe(2);
    expect(list.rows()).toHaveLength(4);
  });

  it('uses the configured default after reset, without carrying over an old direction or page', () => {
    const list = new ListQueryService<'code' | 'date'>([], 'date', 'desc');
    list.sort('code');
    expect(list.ariaSort('code')).toBe('ascending');
    list.page.set(4);
    list.reset();
    expect(list.params()).toMatchObject({ page: 1, sortBy: 'date', sortDirection: 'desc' });
    expect(list.ariaSort('code')).toBe('none');
    expect(list.ariaSort('date')).toBe('descending');
  });

  it('normalizes spaces and accents in individual fields without joining unrelated values', () => {
    const source = signal([{ id: 1, title: 'Đà   Lạt', code: 'V1' }, { id: 2, title: 'Đà', code: 'Lạt' }]);
    const list = new LocalListService(source, [], row => [row.title, row.code, null]);
    list.search.set('  da lat  ');
    expect(list.rows().map(row => row.id)).toEqual([1]);
    list.search.set('v1');
    expect(list.count()).toBe(1);
  });

  it('discards stale HTTP responses and isolates other lists', () => {
    const a = new ListQueryService();
    const b = new ListQueryService();
    const first = new Subject<number>();
    const received: number[] = [];
    a.latest(first).subscribe(value => received.push(value));
    b.latest(first).subscribe(value => received.push(value * 10));
    a.latest(of(2)).subscribe(value => received.push(value));
    first.next(1);
    expect(received).toEqual([2, 10]);
  });

  it('cancels the previous property catalog before a second page can arrive', () => {
    const list = new ListQueryService();
    const last = new Subject<{ items: number[]; totalCount: number; pageSize: number }>();
    const received: number[][] = [];
    const first = ListQueryService.allPages(page => page === 1
      ? of({ items: [1, 2], totalCount: 3, pageSize: 2 }) : last);
    list.latest(first).subscribe(rows => received.push(rows));
    list.latest(of([4, 5])).subscribe(rows => received.push(rows));
    last.next({ items: [3], totalCount: 3, pageSize: 2 });
    last.complete();
    expect(received).toEqual([[4, 5]]);
  });

  it('fetches every catalog page including a short final page', () => {
    const catalog = ListQueryService.allPages(page => of({
      pageSize: 2, totalCount: 5, items: page === 3 ? [5] : [page * 2 - 1, page * 2],
    }));
    const results: number[][] = [];
    catalog.subscribe(rows => results.push(rows));
    catalog.subscribe(rows => results.push(rows));
    expect(results).toEqual([[1, 2, 3, 4, 5], [1, 2, 3, 4, 5]]);
  });

  it('restores the configured sort and keeps complete chart data separate from visible results', () => {
    const rows = signal([{ name: 'Huế', total: 3 }, { name: 'Đà Nẵng', total: 42 }]);
    const list = new LocalListService(rows, [
      { key: 'name', label: 'Cơ sở', value: row => row.name },
      { key: 'total', label: 'Tổng', value: row => row.total },
    ], row => row.name, undefined, { key: 'total', direction: 'desc' });
    expect(list.ariaSort('total')).toBe('descending');
    list.setSearch('hue');
    expect(list.rows().map(r => r.total)).toEqual([3]);
    expect(list.ordered(rows()).map(r => r.total)).toEqual([42, 3]);
    list.sort('name');
    list.page.set(2);
    list.setSort(null);
    expect(list.params()).toMatchObject({ page: 1, sortBy: 'total', sortDirection: 'desc', search: 'hue' });
    list.sort('total');
    expect(list.ariaSort('total')).toBe('ascending');
    list.reset();
    expect(list.params()).toEqual({ page: 1, pageSize: 10, sortBy: 'total', sortDirection: 'desc' });
  });
});
