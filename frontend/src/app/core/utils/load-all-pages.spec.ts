import { describe, expect, it, vi } from 'vitest';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { PagedResult } from '../models/api-response.model';
import { loadAllPages } from './load-all-pages';

function pageResult(page: number, count: number, pageSize = 100): PagedResult<number> {
  const totalPages = Math.ceil(count / pageSize);
  const start = (page - 1) * pageSize;
  return {
    items: Array.from({ length: Math.min(pageSize, count - start) }, (_, i) => start + i + 1),
    totalCount: count, page, pageSize, totalPages,
    hasPreviousPage: page > 1, hasNextPage: page < totalPages
  };
}

describe('loadAllPages', () => {
  it.each([0, 1, 100, 101, 205])('loads %i rows in order without a redundant page', async count => {
    const request = vi.fn((page: number) => of(pageResult(page, count)));
    const items = await firstValueFrom(loadAllPages(request));
    expect(items).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    expect(request).toHaveBeenCalledTimes(Math.max(1, Math.ceil(count / 100)));
    expect(request).toHaveBeenCalledWith(1, 100);
  });

  it('honors the server limit and starts over on each subscription', async () => {
    const request = vi.fn((page: number) => of(pageResult(page, 101, 50)));
    const source = loadAllPages(request);
    expect(request).not.toHaveBeenCalled();
    expect(await firstValueFrom(source)).toHaveLength(101);
    expect(await firstValueFrom(source)).toHaveLength(101);
    expect(request.mock.calls.map(args => args[0])).toEqual([1, 2, 3, 1, 2, 3]);
  });

  it('cancels a pending page without emitting a partial list', () => {
    const pending = new Subject<PagedResult<number>>();
    const next = vi.fn();
    const sub = loadAllPages(page => page === 1 ? of(pageResult(1, 205)) : pending).subscribe(next);
    expect(pending.observed).toBe(true);
    sub.unsubscribe();
    expect(pending.observed).toBe(false);
    expect(next).not.toHaveBeenCalled();
  });

  it('fails instead of returning a partial or repeated page', async () => {
    const first = of(pageResult(1, 101));
    await expect(firstValueFrom(loadAllPages(page => page === 1 ? first : throwError(() => new Error('offline')))))
      .rejects.toThrow('offline');
    await expect(firstValueFrom(loadAllPages(() => first))).rejects.toThrow('Unexpected page');
  });
});
