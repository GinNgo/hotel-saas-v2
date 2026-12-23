import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, NavigationEnd, Params, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';
import { I18nService } from '../../../core/i18n';
import { BreadcrumbItem, buildBreadcrumbItems } from '../../../core/services/breadcrumb.utils';

declare module '../../../core/services/breadcrumb.utils' {
  interface BreadcrumbItem {
    queryParams?: Params | null;
  }
}

export type { BreadcrumbItem };

/**
 * Reusable, accessible Breadcrumb navigation component.
 * Automatically tracks current location in the application hierarchy based on Angular Router events,
 * and supports custom breadcrumb items override.
 */
@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length > 0) {
      <nav [class]="compactOnMobile() && (items().length < 2 || !showBackButton()) ? 'max-sm:hidden' : ''" [attr.aria-label]="i18n.t('nav.breadcrumb')" class="flex items-center min-w-0 py-1" data-testid="app-breadcrumb">
        <!-- Optional Quick Back Button when deep in hierarchy -->
        @if (items().length > 1 && showBackButton()) {
          <button
            type="button"
            (click)="navigateBack()"
            [class]="compactOnMobile() ? 'max-sm:mr-0' : ''" class="mr-2.5 inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg border border-[var(--border-subtle,var(--surface-border))] bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-all cursor-pointer shadow-2xs shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1"
            [title]="i18n.t('nav.back')"
            [attr.aria-label]="i18n.t('nav.back')"
            data-testid="breadcrumb-back-btn"
          >
            <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
          </button>
        }

        <ol [class]="compactOnMobile() ? 'max-sm:hidden' : ''" class="flex items-center flex-wrap gap-y-1 gap-x-1.5 text-xs sm:text-sm font-medium min-w-0">
          @for (item of items(); track item.url; let i = $index) {
            <li class="inline-flex items-center gap-1.5 min-w-0">
              @if (i > 0) {
                <i
                  class="pi pi-chevron-right text-xs text-[var(--text-muted)] opacity-60 select-none shrink-0"
                  aria-hidden="true"
                ></i>
              }
              @if (!item.isLast) {
                <a
                  [routerLink]="item.url"
                  [queryParams]="item.queryParams ?? null"
                  class="inline-flex items-center min-h-11 px-1.5 gap-1.5 text-[var(--text-muted)] hover:text-[var(--brand-primary)] transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1"
                  [attr.aria-label]="item.label"
                >
                  @if (item.icon) {
                    <i [class]="item.icon + ' text-xs opacity-75'" aria-hidden="true"></i>
                  }
                  <span class="truncate">{{ item.label }}</span>
                </a>
              } @else {
                <span
                  class="inline-flex items-center py-1 px-1 gap-1.5 text-[var(--text-primary,var(--text-main))] font-semibold truncate max-w-[240px] sm:max-w-md"
                  aria-current="page"
                >
                  @if (item.icon) {
                    <i [class]="item.icon + ' text-xs text-[var(--brand-primary)]'" aria-hidden="true"></i>
                  }
                  <span class="truncate">{{ item.label }}</span>
                </span>
              }
            </li>
          }
        </ol>
      </nav>
    }
  `
})
export class BreadcrumbComponent {
  /** In tight layouts, keep the back control beside the branch and avoid repeating the page title. */
  readonly compactOnMobile = input(false);
  protected readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /**
   * Optional manual override of breadcrumb items if page wants custom titles (e.g. specific room or property name).
   */
  readonly customItems = input<BreadcrumbItem[] | null>(null);

  /**
   * Whether to show the quick back-to-previous-level button when inside sub-routes.
   */
  readonly showBackButton = input<boolean>(true);

  /**
   * Optional query parameters preserved when navigating back to the parent breadcrumb route.
   */
  readonly backQueryParams = input<Params | null | undefined>(null);

  // Reactive URL tracking via Signals
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects || e.url),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  /**
   * Computed list of breadcrumb items.
   */
  readonly items = computed<BreadcrumbItem[]>(() => {
    const custom = this.customItems();
    if (custom && custom.length > 0) {
      return custom;
    }
    return buildBreadcrumbItems(this.currentUrl()).map(item => {
      if (item.url === '/dashboard' || item.url === '/booking') {
        return { ...item, label: this.i18n.t('header.home') };
      }
      if (item.url === '/platform-monitoring') {
        return { ...item, label: this.i18n.t('nav.platformMonitoring') };
      }
      return item;
    });
  });

  /**
   * Navigates back either to the immediate parent breadcrumb item or via browser history.
   */
  navigateBack(): void {
    const list = this.items();
    if (list.length >= 2) {
      const targetItem = list[list.length - 2];
      const queryParams = this.backQueryParams() ?? targetItem?.queryParams ?? undefined;
      void this.router.navigate([targetItem.url], { queryParams });
    } else {
      this.location.back();
    }
  }
}
