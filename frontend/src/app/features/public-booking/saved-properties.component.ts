import { GuestIconComponent } from '../../shared/components/guest-icon/guest-icon.component';
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { SavedPropertiesService } from './saved-properties.service';

@Component({
  selector: 'app-saved-properties',
  standalone: true,
  imports: [GuestIconComponent, RouterLink, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: inline-flex; }
    :host:not(:has(button[data-testid])) { width: 0; }
    dialog { white-space: normal; text-align: left; font-weight: 400; margin: auto; width: min(47rem, 96vw); max-height: 88dvh; overscroll-behavior: contain; }
    dialog::backdrop { background: rgb(15 23 42 / 65%); }
    th, td { padding: .75rem; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }
    thead th { position: sticky; top: 0; background: var(--surface-subtle); }
    tbody th { width: 7rem; color: var(--text-secondary); }
    th { font-weight: 600; }
    @media (max-width: 640px) {
      th, td { padding: .65rem .45rem; }
      table, tbody, thead { display: block; }
      tr { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); }
      tbody th { grid-column: 1 / -1; padding-block: .4rem; width: auto; background: var(--surface-subtle); }
      thead th:first-child { display: none; }
      thead { position: sticky; top: 0; z-index: 1; }
    }
  `],
  template: `
    @if (saved.saved().length) {
      <button type="button" aria-haspopup="dialog" data-testid="saved-properties-open"
        class="relative inline-flex items-center justify-center gap-1.5 h-11 min-w-11 xl:px-2 rounded-xl text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] text-xs font-semibold whitespace-nowrap"
        [attr.aria-label]="'Đã lưu ' + saved.saved().length + ' chỗ nghỉ. Mở để so sánh'"
        (click)="open()">
        <app-guest-icon name="heart" [size]="19" [filled]="true" />
        <span class="hidden xl:inline">Đã lưu</span>
        <span class="absolute right-0 top-0 xl:static min-w-4 rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-xs px-1">{{ saved.saved().length }}</span>
      </button>
    }
    <dialog #panel aria-labelledby="saved-title" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xl text-sm [overflow-wrap:anywhere]">
      <div class="flex items-center justify-between gap-2 p-4 sm:px-6 border-b border-[var(--border-subtle)]">
        @if (comparing()) {
          <button type="button" aria-label="Quay lại danh sách đã lưu" class="w-11 h-11 shrink-0" (click)="showList()"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
        }
        <h2 id="saved-title" class="font-display font-bold text-xl flex-1">{{ comparing() ? 'So sánh chỗ nghỉ' : 'Chỗ nghỉ đã lưu' }}</h2>
        <button type="button" class="w-11 h-11 shrink-0 rounded-full hover:bg-[var(--surface-subtle)]" (click)="panel.close()" aria-label="Đóng danh sách" autofocus><i class="pi pi-times" aria-hidden="true"></i></button>
      </div>
      <div class="p-4 sm:px-6">
        @if (comparing()) {
          <p class="text-[var(--text-secondary)] mb-4">Giá khởi điểm lúc lưu. Mở từng chỗ nghỉ để kiểm tra tiền phòng và tình trạng trống theo lịch của bạn.</p>
          <table class="w-full table-fixed text-left text-xs sm:text-sm" [style.--cols]="saved.compared().length">
            <thead><tr><th scope="col" class="w-28">Chỗ nghỉ</th>
            @for (item of saved.compared(); track item.slug) {
              <th scope="col"><a class="inline-flex min-h-11 items-center text-[var(--brand-primary)] underline underline-offset-4" [routerLink]="['/booking/properties', item.slug]" [queryParams]="stayParams()" (click)="panel.close()">{{ item.name }}</a></th>
            }
            </tr></thead>
            <tbody>
              @for (row of prices; track row.key) {
                <tr><th scope="row">{{ row.label }}</th>
                  @for (item of saved.compared(); track item.slug) {
                    <td class="font-semibold tabular-nums">{{ item[row.key] ? (item[row.key] | vndCurrency) : 'Chưa có giá' }}</td>
                  }
                </tr>
              }
              @for (row of facts; track row.key) {
                <tr><th scope="row">{{ row.label }}</th>
                  @for (item of saved.compared(); track item.slug) {
                    <td>{{ item[row.key] || row.fallback }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        } @else {
          @if (saved.saved().length) {
            <p class="text-[var(--text-secondary)]">{{ saved.inMemoryOnly() ? 'Danh sách sẽ mất khi tải lại trang.' : 'Danh sách được giữ trong thẻ trình duyệt này.' }} Chọn 2 hoặc 3 chỗ nghỉ để so sánh.</p>
            <ul class="divide-y divide-[var(--border-subtle)] mt-3">
              @for (item of saved.saved(); track item.slug) {
                <li class="flex items-center gap-1 py-2">
                  <label class="flex items-center justify-center w-11 h-11 shrink-0 cursor-pointer">
                    <input class="w-5 h-5 accent-[var(--brand-primary)]" type="checkbox" [attr.aria-label]="'So sánh ' + item.name"
                      [checked]="saved.selected(item.slug)" (change)="saved.toggleCompare(item.slug)" [disabled]="!saved.selected(item.slug) && saved.atLimit()" />
                  </label>
                  <a class="flex-1 min-w-0 py-2 text-[var(--brand-primary)] hover:underline" [routerLink]="['/booking/properties', item.slug]" [queryParams]="stayParams()" (click)="panel.close()">
                    <strong>{{ item.name }}</strong>
                    <span class="block mt-1 text-xs text-[var(--text-secondary)]">{{ item.location }}</span>
                  </a>
                  <button type="button" class="w-11 h-11 shrink-0 rounded-full hover:bg-[var(--surface-subtle)]" [attr.aria-label]="'Bỏ lưu ' + item.name" (click)="remove(item.slug, $index)"><i class="pi pi-trash" aria-hidden="true"></i></button>
                </li>
              }
            </ul>
          } @else {
            <p role="status">Danh sách đang trống. Bấm biểu tượng trái tim trên ảnh chỗ nghỉ để lưu.</p>
          }
        }
      </div>
      <div class="sticky bottom-0 flex flex-wrap gap-2 p-4 sm:px-6 justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <a routerLink="/booking/explore" [queryParams]="stayParams()" class="min-h-11 inline-flex items-center px-2 text-[var(--brand-primary)] font-semibold" (click)="panel.close()">Tìm thêm</a>
        @if (comparing()) {
          <button type="button" class="min-h-11 px-4 rounded-xl border border-[var(--border-strong)] font-semibold" (click)="showList()">Chọn lại</button>
        } @else {
          <button type="button" class="min-h-11 px-4 rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] disabled:opacity-60 font-semibold" [disabled]="saved.compared().length < 2" (click)="showComparison()">So sánh ({{ saved.compared().length }}/3)</button>
        }
      </div>
    </dialog>
  `,
})
export class SavedPropertiesComponent {
  readonly saved = inject(SavedPropertiesService);
  private readonly route = inject(ActivatedRoute);
  readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  readonly comparing = signal(false);
  readonly prices = [
    { key: 'daily', label: 'Theo ngày' },
    { key: 'overnight', label: 'Qua đêm' },
    { key: 'hourly', label: 'Theo giờ' },
  ] as const;
  readonly facts = [
    { key: 'location', label: 'Khu vực', fallback: 'Chưa có thông tin' },
    { key: 'rating', label: 'Đánh giá', fallback: 'Chưa có đánh giá' },
    { key: 'amenities', label: 'Tiện nghi', fallback: 'Xem chi tiết phòng' },
  ] as const;

  readonly stayParams = signal<Record<string, string>>({});

  open(): void {
    const query = this.route.snapshot.queryParamMap;
    const fields = ['rentalType', 'checkInDate', 'checkOutDate', 'checkInTime', 'durationHours', 'guests'];
    this.stayParams.set(Object.fromEntries(fields.filter(key => query.has(key)).map(key => [key, query.get(key)!])));
    this.showList();
    this.panel().nativeElement.showModal();
  }

  showList(): void {
    this.comparing.set(false);
    this.resetFocus();
  }

  showComparison(): void {
    this.comparing.set(true);
    this.resetFocus();
  }

  remove(slug: string, index: number): void {
    this.saved.remove(slug);
    const buttons = this.panel().nativeElement.querySelectorAll<HTMLButtonElement>('li button');
    const next = buttons[index + 1] ?? buttons[index - 1];
    if (next) next.focus();
    else this.resetFocus();
  }

  private resetFocus(): void {
    const dialog = this.panel().nativeElement;
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>('button[autofocus]')?.focus();
  }
}
