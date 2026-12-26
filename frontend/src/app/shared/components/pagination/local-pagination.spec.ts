import { signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { localPagination } from './local-pagination';

describe('localPagination', () => {
  it('preserves totals and resets on size or filter changes even when counts match', () => {
    const rows = signal(Array.from({ length: 41 }, (_, index) => index));
    const search = signal('a');
    const list = localPagination(rows, search);
    list.page.set(3);
    expect(list.items()).toEqual([40]);
    list.size.set(10);
    expect(list.page()).toBe(1);
    expect(list.items()).toHaveLength(10);
    list.page.set(4);
    search.set('b');
    expect(list.page()).toBe(1);
    expect(list.total()).toBe(41);
  });

  it('clamps the last page after a deletion and keeps the page on refresh', () => {
    const rows = signal(Array.from({ length: 21 }, (_, index) => index));
    const list = localPagination(rows);
    list.page.set(2);
    rows.set([...rows()]);
    expect(list.items()).toEqual([20]);
    rows.set(rows().slice(0, 20));
    expect(list.page()).toBe(1);
    expect(list.items()).toHaveLength(20);
    rows.set([]);
    expect(list.page()).toBe(1);
    expect(list.items()).toEqual([]);
  });
});
