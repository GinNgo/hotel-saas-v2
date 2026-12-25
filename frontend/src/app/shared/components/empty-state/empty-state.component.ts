import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Component hiển thị trạng thái rỗng (Empty State) nhất quán:
 * - Icon trung tâm dịu mắt.
 * - Tiêu đề và mô tả giải thích lý do.
 * - Nút hành động tùy chọn (Thêm mới, Xóa bộ lọc, Thử lại).
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="py-12 px-4 text-center">
      @if (illustration(); as art) {
        <img [src]="'/travel/' + art + '.webp'" width="256" height="204" alt="" decoding="async"
             class="mx-auto mb-4 w-28 sm:w-32 h-auto" />
      } @else {
        <div class="w-14 h-14 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center mx-auto mb-3 border border-[var(--border-subtle)] shadow-2xs">
          <i [class]="resolvedIconClass() + ' text-2xl'" aria-hidden="true"></i>
        </div>
      }
      <h3 class="text-base font-semibold text-[var(--text-primary)]">{{ title() }}</h3>
      <p class="text-xs text-[var(--text-secondary)] mt-1.5 max-w-sm mx-auto leading-relaxed">
        {{ description() }}
      </p>

      @if (actionLabel()) {
        <div class="mt-4">
          <button
            type="button"
            (click)="actionClick.emit()"
            class="inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-semibold text-xs transition-colors shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
          >
            @if (actionIcon()) {
              <i [class]="actionIcon()!" aria-hidden="true"></i>
            }
            <span>{{ actionLabel() }}</span>
          </button>
        </div>
      }
    </div>
  `
})
export class EmptyStateComponent {
  readonly illustration = input<'map' | 'stays' | 'offers' | 'rewards'>();
  readonly iconClass = input<string | undefined>(undefined);
  readonly icon = input<string | undefined>(undefined);
  readonly title = input<string>('Không có dữ liệu');
  readonly description = input<string>('Chưa có bản ghi nào hoặc không tìm thấy kết quả phù hợp với bộ lọc.');
  readonly actionLabel = input<string | undefined>(undefined);
  readonly actionIcon = input<string | undefined>(undefined);

  readonly actionClick = output<void>();

  readonly resolvedIconClass = computed(() => {
    const explicitClass = this.iconClass()?.trim();
    if (explicitClass) {
      return explicitClass;
    }
    const customIcon = this.icon()?.trim();
    if (customIcon) {
      return customIcon.startsWith('pi ') || customIcon.includes(' ')
        ? customIcon
        : `pi ${customIcon}`;
    }
    return 'pi pi-inbox';
  });
}
