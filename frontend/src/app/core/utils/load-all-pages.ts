import { defer, EMPTY, expand, Observable, reduce } from 'rxjs';
import { PagedResult } from '../models/api-response.model';

type CatalogPage<T> = Pick<PagedResult<T>, 'items' | 'totalCount' | 'pageSize'> &
  Partial<Pick<PagedResult<T>, 'page' | 'totalPages'>>;

/** Load a complete inventory or a bounded calendar window. Keep ordinary tables server-paged. */
export function loadAllPages<T>(
  request: (page: number, pageSize: number) => Observable<CatalogPage<T>>
): Observable<T[]> {
  const size = 100;
  return defer(() => {
    let page = 1;
    let lastPage = 1;
    const fetch = () => request(page, size);
    return fetch().pipe(
      expand(result => {
        if (result.page != null && result.page !== page) {
          throw new Error('Unexpected page number');
        }
        const pageSize = result.pageSize > 0 ? result.pageSize : size;
        const pages = result.totalPages ?? Math.ceil(result.totalCount / pageSize);
        // Bound the scan to the initial snapshot even when the inventory grows.
        lastPage = page === 1 ? pages : Math.min(lastPage, pages);
        if (!result.items.length || !(page < lastPage)) return EMPTY;
        page++;
        return fetch();
      }, 1),
      reduce((items: T[], current) => {
        items.push(...current.items);
        return items;
      }, [])
    );
  });
}
