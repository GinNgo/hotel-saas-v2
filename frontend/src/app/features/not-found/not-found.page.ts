import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

/** Document title shown while the 404 page is active. */
export const NOT_FOUND_TITLE = 'Không tìm thấy trang | LuxeStay';

/**
 * Public 404 page rendered inside the guest layout for any unknown URL.
 * The previous document title is restored on leave so routes without their own title keep the app default.
 */
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 flex justify-center" data-testid="not-found-page">
      <section
        aria-labelledby="not-found-heading"
        class="w-full max-w-lg bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-sm p-8 sm:p-10 text-center"
      >
        <p class="text-5xl sm:text-6xl font-black tracking-tight text-[var(--brand-primary)] num-tabular" aria-hidden="true">404</p>
        <h1 id="not-found-heading" class="mt-3 font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Không tìm thấy trang
        </h1>
        <p class="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi. Hãy quay về trang chủ để tiếp tục tìm chỗ nghỉ.
        </p>
        <div class="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            routerLink="/booking"
            class="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-semibold text-sm transition-colors shadow-xs"
            data-testid="not-found-home"
          >
            <i class="pi pi-home text-xs" aria-hidden="true"></i>
            <span>Về trang chủ</span>
          </a>
          <a
            routerLink="/booking/lookup"
            class="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] font-medium text-sm transition-colors"
            data-testid="not-found-lookup"
          >
            <i class="pi pi-search text-xs" aria-hidden="true"></i>
            <span>Tra cứu đặt phòng</span>
          </a>
        </div>
      </section>
    </main>
  `
})
export class NotFoundPage {
  constructor() {
    const title = inject(Title);
    const previousTitle = title.getTitle();
    title.setTitle(NOT_FOUND_TITLE);
    inject(DestroyRef).onDestroy(() => title.setTitle(previousTitle));
  }
}
