import { TranslatePipe } from '../../../../core/i18n';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ListControlsComponent, ListSortHeaderComponent } from '../../../../shared/components/list-controls/list-controls.component';
import { ListQueryService } from '../../../../core/services/list-query.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CashierShiftDto,
  CloseCashierShiftRequest,
  OpenCashierShiftRequest
} from '../../../../core/models/cashier-shift.model';
import { VndCurrencyPipe } from '../../../../shared/pipes/vnd-currency.pipe';
import { BusinessDateTimePipe } from '../../../../shared/pipes/business-date.pipe';

/**
 * Reusable presentational Cashier Shift panel (Open Shift, Active Shift summary,
 * Close Shift reconciliation modal, Shift History table).
 * Pure Signals + OnPush — does NOT invoke any HTTP endpoints directly so it stays
 * safe until Foundation `CashierShiftsController` is merged.
 */
@Component({
  selector: 'app-cashier-shift-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, VndCurrencyPipe, BusinessDateTimePipe, TranslatePipe,
    ListSortHeaderComponent, PaginationComponent, ListControlsComponent,
  ],
  template: `
    <section
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 pt-4 pb-1 sm:px-5 space-y-3 shadow-2xs"
      aria-label="Quản lý Ca Thu ngân và Đối soát Két tiền"
    >
      @if (prototypeMode()) {
        <div
          data-testid="cashier-shift-prototype-banner"
          class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2"
        >
          <i class="pi pi-info-circle" aria-hidden="true"></i>
          <span>UI PROTOTYPE — NOT CONNECTED TO BACKEND (Chờ Foundation CashierShift)</span>
        </div>
      }

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">{{ 'payments.shift.panelTitle' | t }}</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            <strong class="text-slate-700 dark:text-slate-200">{{ cashierName() }}</strong> ·
            <strong class="text-slate-700 dark:text-slate-200">{{ propertyName() }}</strong>
          </p>
        </div>

        @if (loading() || unavailable()) {
          <span role="status" class="text-xs text-slate-600 dark:text-slate-300">
            {{ loading() ? 'Đang cập nhật ca' : 'Chưa xác định được trạng thái ca' }}
          </span>
        } @else if (activeShift(); as shift) {
          <span
            data-testid="shift-status-badge"
            class="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            Đang mở ca{{ shift.shiftCode ? ' (' + shift.shiftCode + ')' : '' }}
          </span>
        } @else {
          <span
            data-testid="shift-status-badge"
            class="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {{ 'payments.shift.noActiveShift' | t }}
          </span>
        }
      </div>

      @if (loading()) {
        <div data-testid="shift-loading-state" class="text-xs text-slate-500 py-6 text-center">
          {{ 'payments.shift.loadingPanel' | t }}
        </div>
      } @else {
      @if (errorMessage()) {
        <div
          role="alert"
          data-testid="shift-error-alert"
          class="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {{ errorMessage() }}
        </div>
      }

      @if (unavailable()) {
        <button
          type="button"
          data-testid="retry-shift-btn"
          class="min-h-11 rounded-xl px-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300"
          (click)="retryRequested.emit()"
        >
          <i class="pi pi-refresh mr-1" aria-hidden="true"></i>
          {{ 'payments.shift.reloadPanel' | t }}
        </button>
      } @else {
      <!-- OPEN SHIFT STATE -->
      @if (!activeShift()) {
        <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
          <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">{{ 'payments.shift.openNew' | t }}</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="opening-float-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ 'payments.shift.openingFloat' | t }}
              </label>
              <input
                id="opening-float-input"
                data-testid="opening-float-input"
                type="number"
                min="0"
                step="1000"
                [ngModel]="openingFloatVnd()"
                (ngModelChange)="onOpeningFloatChange($event)"
                [disabled]="submitting() || !canMutate()"
                class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label for="open-notes-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ 'payments.shift.initialNote' | t }}
              </label>
              <input
                id="open-notes-input"
                type="text"
                maxlength="1000"
                [ngModel]="openNotes()"
                (ngModelChange)="openNotes.set($event)"
                [disabled]="submitting() || !canMutate()"
                [placeholder]="'payments.shift.openExample' | t"
                class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          @if (openValidationError()) {
            <p data-testid="open-validation-error" class="text-xs font-medium text-rose-600 dark:text-rose-400">
              {{ openValidationError() }}
            </p>
          }

          <div class="flex justify-end">
            <button
              type="button"
              data-testid="open-shift-btn"
              (click)="submitOpenShift()"
              [disabled]="submitting() || !canMutate() || !!openValidationError()"
              class="min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {{ (submitting() ? 'payments.shift.openingNow' : 'payments.shift.openAction') | t }}
            </button>
          </div>
        </div>
      }

      <!-- ACTIVE SHIFT SUMMARY -->
      @if (activeShift(); as shift) {
        <div class="space-y-2">
          @if (shift.unattributedCashExcludedCount) {
            <p role="status" data-testid="ambiguous-cash" class="text-sm font-medium text-amber-800 dark:text-amber-300">
              Có {{ shift.unattributedCashExcludedCount }} chứng từ tiền mặt trùng giờ nhiều ca, chưa xác định được người thực hiện.
              Các khoản này chưa tính vào két. Vui lòng đối chiếu trước khi đóng ca.
            </p>
          }
          <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
              <div class="text-[11px] font-semibold uppercase text-slate-500">{{ 'payments.shift.initialCash' | t }}</div>
              <div class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {{ shift.openingFloatVnd | vndCurrency }}
              </div>
            </div>
            <div class="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3">
              <div class="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-400">{{ 'payments.shift.cashRevenue' | t }}</div>
              <div class="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300 mt-1 tabular-nums">
                {{ shift.cashRevenueVnd | vndCurrency }}
              </div>
            </div>
            <div class="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3">
              <div class="text-[11px] font-semibold uppercase text-indigo-700 dark:text-indigo-400">{{ 'payments.shift.transferRevenue' | t }}</div>
              <div class="text-sm sm:text-base font-extrabold text-indigo-800 dark:text-indigo-300 mt-1 tabular-nums">
                {{ shift.transferRevenueVnd | vndCurrency }}
              </div>
              <div class="text-[10px] text-indigo-600 dark:text-indigo-400">{{ 'payments.shift.excludes' | t }}</div>
            </div>
            <div class="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/40 dark:bg-rose-950/20 p-3">
              <div class="text-[11px] font-semibold uppercase text-rose-700 dark:text-rose-400">{{ 'payments.shift.refundPayout' | t }}</div>
              <div class="text-sm sm:text-base font-extrabold text-rose-800 dark:text-rose-300 mt-1 tabular-nums">
                {{ shift.refundPayoutVnd | vndCurrency }}
              </div>
            </div>
            <div class="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 p-3 col-span-2 lg:col-span-1">
              <div class="text-[11px] font-semibold uppercase text-amber-800 dark:text-amber-300">{{ 'payments.shift.expectedCash' | t }}</div>
              <div
                data-testid="expected-cash-value"
                class="text-sm sm:text-base font-extrabold text-amber-900 dark:text-amber-200 mt-1 tabular-nums"
              >
                {{ shift.expectedCashVnd | vndCurrency }}
              </div>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>Mở lúc <strong>{{ shift.openedAtUtc | businessDateTime }}</strong></span>
            <button
              type="button"
              data-testid="open-close-modal-btn"
              (click)="openCloseModal()"
              [disabled]="submitting() || !canMutate()"
              class="min-h-11 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {{ 'payments.shift.finishShift' | t }}
            </button>
          </div>
        </div>
      }

      <!-- CLOSE SHIFT RECONCILIATION MODAL -->
      @if (closeModalOpen() && activeShift(); as shift) {
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đóng ca thu ngân và đối soát két tiền"
          data-testid="close-shift-modal"
          class="rounded-2xl border-2 border-slate-900/15 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 p-4 space-y-4"
        >
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">Biên bản Đóng ca &amp; Đối soát Két tiền</h3>
            <button
              type="button"
              (click)="closeModalOpen.set(false)"
              class="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Hủy
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div class="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
              <div class="text-slate-500">{{ 'payments.shift.expectedDrawer' | t }}</div>
              <div class="text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {{ shift.expectedCashVnd | vndCurrency }}
              </div>
            </div>
            <div class="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
              <div class="text-slate-500">{{ 'payments.shift.difference' | t }}</div>
              <div
                data-testid="computed-variance-value"
                class="text-base font-extrabold tabular-nums mt-0.5"
                [class.text-emerald-700]="computedVarianceVnd() === 0"
                [class.text-amber-700]="computedVarianceVnd() > 0"
                [class.text-rose-700]="computedVarianceVnd() < 0"
              >
                {{ computedVarianceVnd() | vndCurrency }}
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="actual-cash-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ 'payments.shift.actualCountedCash' | t }}
              </label>
              <input
                id="actual-cash-input"
                data-testid="actual-cash-input"
                type="number"
                min="0"
                step="1000"
                [ngModel]="actualCountedCashVnd()"
                (ngModelChange)="onActualCashChange($event)"
                class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label for="close-notes-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ 'payments.shift.handoverNotes' | t }}
              </label>
              <input
                id="close-notes-input"
                type="text"
                maxlength="1000"
                [ngModel]="closeNotes()"
                (ngModelChange)="closeNotes.set($event)"
                [placeholder]="'payments.shift.closeExample' | t"
                class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          @if (closeValidationError()) {
            <p data-testid="close-validation-error" class="text-xs font-medium text-rose-600 dark:text-rose-400">
              {{ closeValidationError() }}
            </p>
          }

          <div class="flex justify-end gap-2">
            <button
              type="button"
              data-testid="cancel-close-modal-btn"
              (click)="cancelCloseModal()"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              data-testid="confirm-close-shift-btn"
              (click)="submitCloseShift()"
              [disabled]="submitting() || !canMutate() || !!closeValidationError()"
              class="min-h-11 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {{ (submitting() ? 'payments.shift.closingNow' : 'payments.shift.confirmClose') | t }}
            </button>
          </div>
        </div>
      }

      <!-- SHIFT HISTORY -->
      <details class="space-y-2 pb-2">
        <summary class="min-h-11 py-3 cursor-pointer font-semibold text-sm text-slate-700 dark:text-slate-200">{{ 'payments.shift.historyDetails' | t }}</summary>
        <p class="text-sm text-slate-600 dark:text-slate-300">Két tính theo người thực thu và thực chi. Chứng từ thiếu người thực hiện chỉ được tính khi có một ca mở tại thời điểm giao dịch.</p>
        @if (historyList(); as list) {
          <app-list-controls [list]="list" placeholder="Tìm mã ca hoặc thu ngân" (changed)="historyChanged.emit()" />
        }
        @if (historyError()) {
          <div role="alert" class="text-sm text-rose-700 dark:text-rose-300">
            {{ historyError() }}
            <button type="button" class="min-h-11 px-3 underline" (click)="historyChanged.emit()">Thử lại</button>
          </div>
        } @else if (history().length === 0) {
          <p class="text-xs text-slate-500 py-3">Chưa có lịch sử ca thu ngân.</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table class="min-w-full text-xs text-left">
              <thead class="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th [appListSort]="sortHistory" field="shiftCode" (changed)="historyChanged.emit()" class="px-3 py-0 font-semibold">Mã ca</th>
                  <th [appListSort]="sortHistory" field="cashierName" (changed)="historyChanged.emit()" class="px-3 py-0 font-semibold">Thu ngân</th>
                  <th [appListSort]="sortHistory" field="openedAtUtc" (changed)="historyChanged.emit()" class="px-3 py-0 font-semibold">Mở ca</th>
                  <th class="px-3 py-2 font-semibold">Trạng thái</th>
                  <th class="px-3 py-2 font-semibold text-right">Dự kiến</th>
                  <th class="px-3 py-2 font-semibold text-right">Thực đếm</th>
                  <th [appListSort]="sortHistory" field="varianceVnd" (changed)="historyChanged.emit()" class="px-3 py-0 font-semibold text-right">Chênh lệch</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                @for (item of history(); track item.id) {
                  <tr>
                    <td class="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">{{ item.shiftCode }}</td>
                    <td class="px-3 py-2 text-slate-700 dark:text-slate-300">{{ item.cashierName }}</td>
                    <td class="px-3 py-2 whitespace-nowrap">{{ item.openedAtUtc | businessDateTime }}</td>
                    <td class="px-3 py-2">{{ item.status === 'Closed' ? 'Đã đóng' : 'Đang mở' }}</td>
                    <td class="px-3 py-2 text-right tabular-nums">{{ item.expectedCashVnd | vndCurrency }}</td>
                    <td class="px-3 py-2 text-right tabular-nums">
                      {{ item.actualCountedCashVnd !== null && item.actualCountedCashVnd !== undefined ? (item.actualCountedCashVnd | vndCurrency) : '—' }}
                    </td>
                    <td
                      class="px-3 py-2 text-right font-bold tabular-nums"
                      [class.text-emerald-700]="(item.varianceVnd ?? 0) === 0"
                      [class.text-rose-700]="(item.varianceVnd ?? 0) < 0"
                      [class.text-amber-700]="(item.varianceVnd ?? 0) > 0"
                    >
                      {{ item.varianceVnd !== null && item.varianceVnd !== undefined ? (item.varianceVnd | vndCurrency) : '—' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @if (historyList(); as list) {
          <app-pagination [page]="list.page()" [pageSize]="list.pageSize()" [totalCount]="historyCount()"
            (pageChange)="list.page.set($event); historyChanged.emit()"
            (pageSizeChange)="list.resize($event); historyChanged.emit()" />
        }
      </details>
      }
      }
    </section>
  `
})
export class CashierShiftPanelComponent {
  readonly cashierName = input<string>('Nhân viên Thu ngân');
  readonly propertyName = input<string>('Chi nhánh hiện tại');
  readonly activeShift = input<CashierShiftDto | null>(null);
  readonly history = input<readonly CashierShiftDto[]>([]);
  readonly historyList = input<ListQueryService>();
  private readonly fallbackList = new ListQueryService();
  get sortHistory(): ListQueryService { return this.historyList() ?? this.fallbackList; }
  readonly historyCount = input(0);
  readonly historyError = input<string | null>(null);
  readonly historyChanged = output<void>();
  readonly loading = input<boolean>(false);
  readonly unavailable = input(false);
  readonly retryRequested = output<void>();
  readonly submitting = input<boolean>(false);
  readonly canMutate = input<boolean>(true);
  readonly prototypeMode = input<boolean>(true);
  readonly errorMessage = input<string | null>(null);

  readonly openShiftRequested = output<OpenCashierShiftRequest>();
  readonly closeShiftRequested = output<CloseCashierShiftRequest>();

  readonly openingFloatVnd = signal<number>(0);
  readonly openNotes = signal<string>('');
  // A count belongs to exactly one drawer and expected balance.
  private readonly drawerKey = computed(() => {
    const shift = this.activeShift();
    return shift ? shift.id + ':' + shift.expectedCashVnd : null;
  });
  readonly closeModalOpen = linkedSignal({
    source: this.drawerKey,
    computation: (): boolean => false
  });
  readonly actualCountedCashVnd = signal<number>(0);
  readonly closeNotes = signal<string>('');

  readonly openValidationError = computed<string | null>(() => {
    const amount = this.openingFloatVnd();
    if (!Number.isFinite(amount) || amount < 0 || !Number.isInteger(amount)) {
      return 'Tiền quỹ đầu ca phải là số nguyên không âm (VND).';
    }
    return null;
  });

  readonly closeValidationError = computed<string | null>(() => {
    const amount = this.actualCountedCashVnd();
    if (!Number.isFinite(amount) || amount < 0 || !Number.isInteger(amount)) {
      return 'Tiền mặt kiểm đếm thực tế phải là số nguyên không âm (VND).';
    }
    return null;
  });

  readonly computedVarianceVnd = computed<number>(() => {
    const shift = this.activeShift();
    if (!shift) return 0;
    const actual = this.actualCountedCashVnd();
    if (!Number.isFinite(actual)) return 0;
    return actual - shift.expectedCashVnd;
  });

  onOpeningFloatChange(value: number | string): void {
    this.openingFloatVnd.set(typeof value === 'number' ? value : Number(value));
  }

  onActualCashChange(value: number | string): void {
    this.actualCountedCashVnd.set(typeof value === 'number' ? value : Number(value));
  }

  openCloseModal(): void {
    const shift = this.activeShift();
    if (!shift || this.loading() || this.unavailable() || this.submitting() || !this.canMutate()) return;
    this.actualCountedCashVnd.set(shift.expectedCashVnd);
    this.closeNotes.set('');
    this.closeModalOpen.set(true);
  }

  cancelCloseModal(): void {
    const shift = this.activeShift();
    this.actualCountedCashVnd.set(shift?.expectedCashVnd ?? 0);
    this.closeNotes.set('');
    this.closeModalOpen.set(false);
  }

  submitOpenShift(): void {
    if (this.loading() || this.unavailable() || this.activeShift() || this.openValidationError() || this.submitting() || !this.canMutate()) {
      return;
    }
    this.openShiftRequested.emit({
      openingFloatVnd: this.openingFloatVnd(),
      handoverNotes: this.openNotes().trim() || null
    });
  }

  submitCloseShift(): void {
    if (!this.closeModalOpen() || this.loading() || this.unavailable() || this.closeValidationError() || this.submitting() || !this.canMutate() || !this.activeShift()) {
      return;
    }
    this.closeShiftRequested.emit({
      actualCountedCashVnd: this.actualCountedCashVnd(),
      handoverNotes: this.closeNotes().trim() || null
    });
  }
}
