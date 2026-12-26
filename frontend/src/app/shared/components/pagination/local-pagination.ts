import { computed, linkedSignal, signal, Signal } from '@angular/core';

/** For endpoints that already return an entire collection. Filter and sort before paging. */
export function localPagination<T>(source: Signal<readonly T[]>, filters: () => unknown = () => null) {
  const total = computed(() => source().length);
  const size = signal(20);
  const page = linkedSignal<{ count: number; size: number; filters: unknown }, number>({
    source: () => ({ count: total(), size: size(), filters: filters() }),
    computation: (current, previous): number => {
      if (!previous || current.size !== previous.source.size || current.filters !== previous.source.filters) {
        return 1;
      }
      return Math.max(1, Math.min(previous.value, Math.ceil(current.count / current.size)));
    }
  });
  const items = computed(() => source().slice((page() - 1) * size(), page() * size()));
  return { page, size, items, total };
}
