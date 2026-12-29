import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { I18nService } from '../../../core/i18n';
import { ListColumn, ListQueryService } from '../../../core/services/list-query.service';

@Component({
  selector: 'app-list-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center gap-2 px-4 py-3 text-sm text-[var(--text-primary)]">
      @if (placeholder()) {
        <div class="flex min-w-0 flex-1 basis-56 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 focus-within:ring-2 focus-within:ring-emerald-600">
          <i class="pi pi-search text-[var(--text-secondary)]" aria-hidden="true"></i>
          <input #query type="search" class="min-h-11 min-w-0 flex-1 bg-transparent outline-none"
            [attr.aria-label]="placeholder()" [placeholder]="placeholder()" [value]="list().search()"
            (input)="live() && find(query.value)" (search)="find(query.value)"
            (keydown.enter)="$event.preventDefault(); find(query.value)" />
          @if (!live()) {
            <button class="min-h-11 cursor-pointer font-semibold" type="button" (click)="find(query.value)">{{ i18n.pick('Tìm', 'Search') }}</button>
          }
        </div>
      }
      @if (list().columns.length) {
        <label class="flex min-w-0 items-center gap-2 text-[var(--text-secondary)]">
          {{ i18n.pick('Sắp xếp', 'Sort by') }}
          <select #field class="min-h-11 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 text-[var(--text-primary)]"
            [value]="list().sortBy() ?? ''" (change)="choose(field.value)">
            <option value="">{{ i18n.pick('Mặc định', 'Default') }}</option>
            @for (col of list().columns; track col.key) { <option [value]="col.key" [selected]="list().sortBy() === col.key">{{ i18n.pick(col.label, col.labelEn ?? col.label) }}</option> }
          </select>
        </label>
        <button type="button" [disabled]="!list().sortBy()" (click)="reverse()"
          [attr.aria-label]="list().direction() === 'asc' ? i18n.pick('Đổi sang giảm dần', 'Sort descending') : i18n.pick('Đổi sang tăng dần', 'Sort ascending')"
          class="min-h-11 min-w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] disabled:opacity-50">
          <i aria-hidden="true" [class]="list().direction() === 'asc' ? 'pi pi-sort-amount-up-alt' : 'pi pi-sort-amount-down'"></i>
        </button>
      }
    </div>
  `,
})
export class ListControlsComponent {
  protected readonly i18n = inject(I18nService);
  readonly list = input.required<ListQueryService>();
  readonly placeholder = input('');
  readonly live = input(false);
  readonly changed = output<void>();

  find(value: string): void {
    if (this.live()) {
      if (value === this.list().search()) return;
      this.list().search.set(value);
      this.list().page.set(1);
    } else if (this.list().search() !== value.trim()) this.list().setSearch(value);
    else return;
    this.changed.emit();
  }

  choose(key: string): void {
    if (key && !this.list().columns.some(col => col.key === key)) return;
    this.list().setSort(key || null);
    this.changed.emit();
  }

  reverse(): void {
    const list = this.list();
    const key = list.sortBy();
    if (key) {
      list.sort(key);
      this.changed.emit();
    }
  }
}

/** Both the column header and the compact selector update the same list. */
@Component({
  selector: 'th[appListSort]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    scope: 'col',
    '[attr.aria-sort]': "list().ariaSort(field())",
  },
  template: `
    <button type="button" (click)="toggle()"
      class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md text-inherit hover:text-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-offset-2">
      <ng-content />
      <i aria-hidden="true" class="pi text-xs" [class.pi-sort-alt]="list().sortBy() !== field()"
        [class.pi-sort-amount-up-alt]="list().sortBy() === field() && list().direction() === 'asc'"
        [class.pi-sort-amount-down]="list().sortBy() === field() && list().direction() === 'desc'"></i>
    </button>
  `,
})
export class ListSortHeaderComponent {
  readonly list = input.required<ListQueryService>({ alias: 'appListSort' });
  readonly field = input.required<string>();
  readonly changed = output<void>();

  toggle(): void {
    this.list().sort(this.field());
    this.changed.emit();
  }
}

@Component({
  selector: 'app-compact-sort',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-2 px-4 py-2 text-sm md:hidden">
      <label class="flex min-w-0 items-center gap-2">{{ i18n.pick('Sắp xếp', 'Sort by') }}
        <select #choice [value]="field() ?? ''" (change)="select(choice.value)"
          class="min-h-11 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2">
          <option value="" disabled>{{ i18n.pick('Mặc định', 'Default') }}</option>
          @for (column of columns(); track column.key) {
            <option [value]="column.key" [selected]="column.key === field()">{{ i18n.pick(column.label, column.labelEn ?? column.label) }}</option>
          }
        </select>
      </label>
      @if (field(); as active) {
        <button type="button" (click)="changed.emit(active)" class="min-h-11 min-w-11 rounded-lg border border-[var(--border-subtle)]"
          [attr.aria-label]="direction() === 'asc' ? i18n.pick('Đổi sang giảm dần', 'Sort descending') : i18n.pick('Đổi sang tăng dần', 'Sort ascending')">
          <i aria-hidden="true" [class]="direction() === 'asc' ? 'pi pi-sort-amount-up-alt' : 'pi pi-sort-amount-down'"></i>
        </button>
      }
    </div>
  `
})
export class CompactSortComponent<K extends string> {
  protected readonly i18n = inject(I18nService);
  readonly columns = input.required<readonly ListColumn<K>[]>();
  readonly field = input.required<K | null>();
  readonly direction = input.required<'asc' | 'desc'>();
  readonly changed = output<K>();

  select(value: string): void {
    const column = this.columns().find(item => item.key === value);
    if (column) this.changed.emit(column.key);
  }
}
