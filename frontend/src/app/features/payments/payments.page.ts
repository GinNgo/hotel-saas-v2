import { TranslatePipe } from '../../core/i18n';
import { formatCalendarDate, getTodayVnDateString, parseCalendarDate } from '../../core/utils/date-time.util';
import { I18nService } from '../../core/i18n/i18n.service';
import { businessReference, methodCode, methodLabel, statusCode, statusLabel } from '../../core/utils/payment-display';
import type { QuoteBreakdownItemDto as SaleLine } from '../../core/models/reservation.model';
import { finalize as finishAdjustment } from 'rxjs';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { ListQueryService } from '../../core/services/list-query.service';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  HostListener,
  Injector,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect,
  untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePicker } from 'primeng/datepicker';
import { EMPTY, Subscription, switchMap, take } from 'rxjs';
import { FolioCatalog } from './folio-catalog';
import type { ServiceCatalogItem } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { PaymentService, GetPaymentsFilter } from '../../core/services/payment.service';
import { ReservationService } from '../../core/services/reservation.service';
import { InvoicePrintModalService } from '../../core/services/invoice-print-modal.service';
import { ReservationDto, ReservationStatus } from '../../core/models/reservation.model';
import { AlertService } from '../../core/services/alert.service';
import { environment } from '../../../environments/environment';
import {
  AddFolioItemRequest,
  PaymentDto,
  PaymentSummaryDto,
  PaymentMethod,
  PaymentStatus,
  FolioDto,
  ShiftReportDto,
  ShiftType,
  SHIFT_TYPE_LABELS,
  VietQrResultDto
} from '../../core/models/payment.model';
import {
  PageHeaderComponent,
  BusinessDatePipe,
  BusinessDateTimePipe
} from '../../shared';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { RefundApprovalComponent } from './components/refund-approval/refund-approval.component';
import { CashierShiftPanelComponent } from './components/cashier-shift-panel/cashier-shift-panel.component';
import { CashierShiftService } from '../../core/services/cashier-shift.service';
import {
  CashierShiftDto,
  CloseCashierShiftRequest,
  OpenCashierShiftRequest
} from '../../core/models/cashier-shift.model';
import { ContextSelectorDialogComponent } from '../auth/context-selector/context-selector.dialog';

type PaymentSummaryViewDto = PaymentSummaryDto & {
  totalRefunded?: number;
  netCollected?: number;
};

type ShiftReportViewDto = ShiftReportDto & {
  totalRefunded?: number;
  netCollected?: number;
};

export type FolioItemCategory = 'Minibar' | 'FoodBeverage' | 'Laundry' | 'Surcharge' | 'Service' | 'Incidental';



/**
 * Helper: Lấy chuỗi ngày YYYY-MM-DD theo múi giờ Việt Nam (UTC+7).
 * Sử dụng mốc thời gian thực quy đổi sang giờ Việt Nam, không phụ thuộc múi giờ trình duyệt máy khách.
 */
export const getTodayVietnamDateString = getTodayVnDateString;

/**
 * Helper: Định dạng timestamp ISO sang chuỗi Ngày Giờ theo múi giờ chuẩn UTC (dd/MM/yyyy HH:mm:ss UTC).
 */
export function formatUtcDateTimeString(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    const day = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year = d.getUTCFullYear();
    const hours = String(d.getUTCHours()).padStart(2, '0');
    const minutes = String(d.getUTCMinutes()).padStart(2, '0');
    const seconds = String(d.getUTCSeconds()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} UTC`;
  } catch {
    return isoString;
  }
}

/**
 * Trang Quản lý Thu ngân & Nhật ký Giao dịch (CHỈ ĐỌC - READ-ONLY)
 *
 * Ranh giới & Quy tắc nghiệp vụ cốt lõi:
 * 1. Phân định ranh giới 2 luồng dữ liệu độc lập:
 *    - Luồng 1 (Tổng kết Thực thu trong ngày): Tính theo ngày phát sinh tại Việt Nam (UTC+7),
 *      lọc các giao dịch Completed căn cứ trên PaidAtUtc.
 *    - Luồng 2 (Nhật ký Giao dịch): Lọc theo ngày tạo CreatedAtUtc căn cứ trên mốc giờ chuẩn UTC.
 *    - Giao diện có Disclaimer rõ ràng; không khẳng định bảng giao dịch khớp dòng với KPI ca trực.
 * 2. Fail-closed khi thiếu chi nhánh: Không gửi HTTP request khi activePropertyId là null/rỗng.
 * 3. Chống phản hồi muộn (Stale-Response Rejection): Khi đổi chi nhánh, lập tức hủy/bỏ qua kết quả cũ.
 * 4. Trạng thái tải/lỗi độc lập: Lỗi ở một luồng không làm ảnh hưởng luồng còn lại; có nút Thử lại (Retry) riêng.
 * 5. Tuân thủ phân quyền PAYMENTS:Read (Action: 1).
 */
@Component({
  selector: 'app-payments',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslatePipe,
    ListSortHeaderComponent,
    ListControlsComponent,
    CommonModule,
    A11yModule,
    FormsModule,
    DatePicker,
    PageHeaderComponent,
    BusinessDatePipe,
    BusinessDateTimePipe,
    VndCurrencyPipe,
    EmptyStateComponent,
    PaginationComponent,
    RefundApprovalComponent,
    CashierShiftPanelComponent,
    ContextSelectorDialogComponent
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-6 pb-12">
      <!-- Page Header -->
      <app-page-header
        [title]="activeTab() === 'cashier' ? (i18n?.t('payments.cashierTitle') ?? 'Thu ngân') : (i18n?.t('payments.refundTitle') ?? 'Hoàn tiền')"
      >
        <div class="flex items-center gap-2 flex-wrap">
          @if (activeTab() === 'refunds') {
            @if (canApproveRefund()) {
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <i class="pi pi-check-circle text-xs text-emerald-600"></i>
                <span>Được phê duyệt</span>
              </span>
            } @else {
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                <i class="pi pi-eye text-xs text-slate-500"></i>
                <span>Chỉ xem</span>
              </span>
            }
          }

          <!-- Property Context Indicator -->
          @if (activePropertyId()) {
            <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 text-xs text-slate-700 font-medium border border-slate-200/80 shadow-2xs">
              <i class="pi pi-building text-sky-600"></i>
              <span>{{ activePropertyName() || 'Chi nhánh hiện hành' }}</span>
            </div>
          } @else {
            <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 text-xs text-amber-800 font-medium border border-amber-200 shadow-2xs">
              <i class="pi pi-exclamation-triangle text-amber-600"></i>
              <span>Chưa chọn cơ sở</span>
            </div>
          }
        </div>
      </app-page-header>

      <!-- Navigation Tabs: Cashier Operations vs Refund Approval -->
      <div class="flex items-center gap-1 border-b border-slate-200 overflow-x-auto scrollbar-none mb-6">
        <button
          type="button"
          (click)="activeTab.set('cashier')"
          [class]="activeTab() === 'cashier' ? 'border-emerald-600 text-emerald-800 font-semibold border-b-2 bg-emerald-50/30' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
          class="min-h-11 pb-2.5 pt-2 px-3.5 text-xs sm:text-sm rounded-t-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <i class="pi pi-wallet text-sm" [class.text-emerald-600]="activeTab() === 'cashier'"></i>
          <span>{{ i18n?.t('payments.tab.cashier') ?? 'Thu ngân & Ca trực' }}</span>
        </button>
        <button
          type="button"
          (click)="activeTab.set('refunds')"
          [class]="activeTab() === 'refunds' ? 'border-sky-600 text-sky-800 font-semibold border-b-2 bg-sky-50/30' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
          class="min-h-11 pb-2.5 pt-2 px-3.5 text-xs sm:text-sm rounded-t-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <i class="pi pi-undo text-sm" [class.text-sky-600]="activeTab() === 'refunds'"></i>
          <span>{{ i18n?.t('payments.tab.refunds') ?? 'Yêu cầu hoàn tiền' }}</span>
        </button>
      </div>

      <!-- Permission Denied State -->
      @if (!canReadPayments() || isAccessDenied()) {
        <app-empty-state
          [iconClass]="'pi pi-shield'"
          [title]="'Không có quyền truy cập'"
          [description]="accessDeniedMessage()"
        ></app-empty-state>
      } @else if (!activePropertyId()) {
        <app-empty-state
          [iconClass]="'pi pi-building'"
          [title]="'Vui lòng chọn cơ sở hoạt động'"
          [description]="'Chọn chi nhánh để xem giao dịch.'"
          [actionLabel]="'Chọn chi nhánh làm việc'"
          [actionIcon]="'pi pi-building'"
          (actionClick)="openContextSelector()"
        ></app-empty-state>
      } @else {
        @if (activeTab() === 'cashier') {
        <!-- CASHIER SHIFT DRAWER RECONCILIATION PANEL -->
        <app-cashier-shift-panel
          [cashierName]="cashierDisplayName()"
          [propertyName]="activePropertyName() || 'Chi nhánh hiện tại'"
          [activeShift]="activeCashierShift()"
          [history]="cashierShiftHistory()"
          [historyList]="historyList" [historyCount]="historyCount()"
          [historyError]="historyError()"
          (historyChanged)="loadShiftHistory()"
          [loading]="isLoadingCashierShift()"
          [submitting]="isSubmittingCashierShift()"
          [canMutate]="canMutateCashierShift() && !isSubmittingPayment()"
          [unavailable]="cashierShiftUnavailable()"
          (retryRequested)="loadCashierShiftData()"
          [prototypeMode]="false"
          [errorMessage]="cashierShiftError()"
          (openShiftRequested)="onOpenCashierShift($event)"
          (closeShiftRequested)="onCloseCashierShift($event)"
        />

        <!-- ========================================================================= -->
        <!-- FOLIO & THU TIỀN TẠI QUẦY (CASHIER & FOLIO BILLING)                       -->
        <!-- ========================================================================= -->
        <section id="folio-section" class="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <h2 class="text-base sm:text-lg font-bold text-slate-800">
                  {{ 'payments.desk.heading' | t }}
                </h2>
              </div>
            </div>

            <!-- Folio Search Bar -->
            <div class="flex items-center gap-2 w-full sm:w-auto">
              <div class="relative flex-1 sm:w-80">
                <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                <input
                  type="text"
                  [(ngModel)]="searchReservationId"
                  [disabled]="isSubmittingPayment() || isAddingFolioItem() || savingAdjustment()"
                  (keyup.enter)="loadFolio()"
                  [attr.aria-label]="'payments.desk.label' | t"
                  [placeholder]="'payments.desk.prompt' | t"
                  class="w-full min-h-11 pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>
              <button
                type="button"
                (click)="loadFolio()"
                [disabled]="!searchReservationId.trim() || isLoadingFolio()"
                class="min-h-11 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shrink-0 disabled:opacity-50 flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                @if (isLoadingFolio()) {
                  <i class="pi pi-spin pi-spinner text-xs"></i>
                } @else {
                  <i class="pi pi-search text-xs"></i>
                }
                <span>{{ 'payments.desk.find' | t }}</span>
              </button>
            </div>
          </div>

          <!-- Quick picks from loaded branch reservations -->
          @if (recentReservations().length > 0 && !folio()) {
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="text-slate-500 font-medium mr-1">{{ 'payments.desk.suggestions' | t }}</span>
              @for (resItem of recentReservations().slice(0, 6); track resItem.id) {
                <button
                  type="button"
                  (click)="inspectReservationFolio(resItem.id)"
                  class="min-h-11 px-2.5 py-1 rounded-lg border border-indigo-200/80 bg-indigo-50/50 hover:bg-indigo-100 text-indigo-800 font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 tabular-nums"
                >
                  <span class="font-mono font-bold">{{ resItem.confirmationCode }}</span>
                  @if (resItem.roomNumber) {
                    <span class="text-indigo-600">• P.{{ resItem.roomNumber }}</span>
                  }
                  <span class="text-slate-500 truncate max-w-[110px]">{{ resItem.guestName }}</span>
                </button>
              }
            </div>
          }

          <!-- Folio Error Alert -->
          @if (folioError()) {
            <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <i class="pi pi-exclamation-circle text-rose-600 text-base shrink-0"></i>
                <span>{{ folioError() }}</span>
              </div>
              <button
                type="button"
                (click)="loadFolio()"
                class="min-h-11 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          }

          <!-- Folio Content -->
          @if (folio(); as f) {
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <!-- Left Column: Folio Financial Breakdown (7 cols) -->
              <div class="lg:col-span-7 rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 sm:p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-bold text-sm text-slate-800">Mã: {{ f.confirmationCode || f.reservationId.substring(0, 8) }}</span>
                    @if (f.isFullyPaid) {
                      <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        <i class="pi pi-check mr-1 text-[9px]"></i> Đã tất toán
                      </span>
                    } @else {
                      <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                        <i class="pi pi-clock mr-1 text-[9px]"></i> Còn nợ
                      </span>
                    }
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs text-slate-500 font-medium">
                      Phòng: <strong class="text-slate-800">{{ f.roomNumber || 'Chưa gán' }}</strong> ({{ f.roomTypeName || 'Tiêu chuẩn' }})
                    </span>
                    @if (canAddFolioItem(f)) {
                      <button
                        type="button"
                        data-testid="toggle-add-folio-item-btn"
                        (click)="toggleAddFolioItemForm()"
                        [attr.aria-expanded]="showAddFolioItemForm()"
                        aria-label="Thêm phụ thu hoặc minibar vào hóa đơn Folio"
                        class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <i class="pi text-xs" [class]="showAddFolioItemForm() ? 'pi-times' : 'pi-plus'"></i>
                        <span>+ Phụ thu / Minibar</span>
                      </button>
                    }
                    <button
                      type="button"
                      (click)="openPrintInvoice(f.reservationId)"
                      aria-label="In hóa đơn thanh toán"
                      title="Mở trang in hóa đơn cho đơn đặt phòng này"
                      class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <i class="pi pi-print text-xs"></i>
                      <span>In hóa đơn</span>
                    </button>
                  </div>
                </div>

                <!-- Inline Add Folio Item Form (Minibar / Services / Surcharges) -->
                @if (showAddFolioItemForm() && canAddFolioItem(f)) {
                  <form
                    data-testid="add-folio-item-form"
                    (ngSubmit)="submitAddFolioItem(f.reservationId)"
                    class="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-3 text-xs shadow-2xs"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-emerald-900 flex items-center gap-1.5">
                        <i class="pi pi-plus-circle text-emerald-600 text-xs"></i>
                        <span>Thêm phụ thu / dịch vụ nhanh</span>
                      </span>
                      <button
                        type="button"
                        (click)="toggleAddFolioItemForm()"
                        aria-label="Đóng biểu mẫu thêm phụ thu hoặc minibar"
                        class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <i class="pi pi-times text-xs"></i>
                      </button>
                    </div>

                    <!-- Quick Preset Chips -->
                    <div class="flex flex-wrap gap-1.5">
                      @if (catalog.message()) { <span role="status">{{ catalog.message() }}</span> }
                      @for (preset of catalog.items(); track preset.code) {
                        <button
                          type="button"
                          [attr.data-testid]="'folio-preset-' + preset.code"
                          [attr.aria-label]="'Chọn nhanh ' + preset.name"
                          (click)="applyFolioItemPreset(preset)"
                          [disabled]="isAddingFolioItem()"
                          class="min-h-11 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {{ preset.name }} ({{ preset.unitPrice | vndCurrency }} / {{ preset.unit }})
                        </button>
                      }
                    </div>

                    @if (folioItemError()) {
                      <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                        {{ folioItemError() }}
                      </div>
                    }

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label for="folioItemDescriptionInput" class="block text-[11px] font-medium text-slate-600 mb-1">Mô tả</label>
                        <input
                          id="folioItemDescriptionInput"
                          [readonly]="!!selectedPresetItemCode || !catalog.canEnterFee()"
                          name="folioItemDescription"
                          type="text"
                          [(ngModel)]="folioItemDescription"
                          (ngModelChange)="onFolioItemFieldEdited()"
                          placeholder="VD: Nước suối, Giặt ủi..."
                          maxlength="255"
                          aria-label="Mô tả khoản phụ thu hoặc dịch vụ"
                          class="w-full min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label for="folioItemCategorySelect" class="block text-[11px] font-medium text-slate-600 mb-1">Danh mục</label>
                        <select
                          id="folioItemCategorySelect"
                          [disabled]="!!selectedPresetItemCode || !catalog.canEnterFee()"
                          name="folioItemCategory"
                          [ngModel]="folioItemCategory()"
                          (ngModelChange)="onFolioItemCategoryChange($event)"
                          aria-label="Danh mục khoản phụ thu hoặc dịch vụ"
                          class="w-full min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          @if (selectedPresetItemCode) {
                            <option [value]="folioItemCategory()">{{ folioItemCategory() }}</option>
                          } @else {
                            <option value="Surcharge">Phụ thu</option>
                            <option value="Incidental">Phí phát sinh</option>
                          }
                        </select>
                      </div>

                      <div>
                        <label for="folioItemQuantityInput" class="block text-[11px] font-medium text-slate-600 mb-1">Số lượng</label>
                        <input
                          id="folioItemQuantityInput"
                          name="folioItemQuantity"
                          type="number"
                          min="1"
                          [(ngModel)]="folioItemQuantity"
                          aria-label="Số lượng"
                          class="w-full min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label for="folioItemUnitPriceInput" class="block text-[11px] font-medium text-slate-600 mb-1">Đơn giá (VND)</label>
                        <input
                          id="folioItemUnitPriceInput"
                          [readonly]="!!selectedPresetItemCode || !catalog.canEnterFee()"
                          name="folioItemUnitPrice"
                          type="number"
                          min="0"
                          step="1000"
                          [(ngModel)]="folioItemUnitPrice"
                          aria-label="Đơn giá tính bằng VND"
                          class="w-full min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div class="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        (click)="toggleAddFolioItemForm()"
                        [disabled]="isAddingFolioItem()"
                        aria-label="Hủy thêm khoản phí"
                        class="min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        data-testid="submit-add-folio-item-btn"
                        [disabled]="savingAdjustment() || isAddingFolioItem() || (!selectedPresetItemCode && !catalog.canEnterFee())"
                        aria-label="Xác nhận thêm khoản phụ thu hoặc dịch vụ vào Folio"
                        class="min-h-11 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        @if (isAddingFolioItem()) {
                          <i class="pi pi-spin pi-spinner text-xs"></i>
                          <span>Đang lưu...</span>
                        } @else {
                          <i class="pi pi-check text-xs"></i>
                        Thêm khoản phí
                        }
                      </button>
                    </div>
                  </form>
                }

                <!-- Guest & Stay details -->
                <div class="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span class="text-slate-400 block text-[11px]">Khách lưu trú:</span>
                    <span class="font-semibold text-slate-800">{{ f.guestName }}</span>
                    @if (f.guestPhone) {
                      <span class="text-slate-500 block text-[11px]">{{ f.guestPhone }}</span>
                    }
                  </div>
                  <div>
                    <span class="text-slate-400 block text-[11px]">Thời gian lưu trú (Giờ VN):</span>
                    <span class="text-slate-700 font-mono text-[11px] tabular-nums inline-flex items-center gap-1">
                      <span>{{ f.checkInDate | businessDate }}</span>
                      <i class="pi pi-arrow-right text-[9px] text-slate-400" aria-hidden="true"></i>
                      <span>{{ f.checkOutDate | businessDate }}</span>
                    </span>
                  </div>
                </div>

                <!-- Financial Statement Summary with Itemized Breakdown -->
                <div class="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs">
                  <div class="font-bold text-slate-800 pb-1.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                    <span class="flex items-center gap-1.5">
                      <i class="pi pi-list text-indigo-600 text-xs"></i>
                      <span>Chi tiết các khoản phí:</span>
                    </span>
                    @if (f.depositRequired && f.depositRequired > 0) {
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-[11px] font-normal text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 tabular-nums">
                          Cọc yêu cầu: {{ f.depositRequired | vndCurrency }}
                        </span>
                        @if (f.depositPaid !== null && f.depositPaid !== undefined) {
                          <span class="text-[11px] font-normal text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums">
                            Cọc đã thực thu: {{ f.depositPaid | vndCurrency }}
                          </span>
                        } @else {
                          <span class="text-[11px] font-normal text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-300" title="Đã có thanh toán nhưng không có giao dịch gắn thẻ cọc có cấu trúc [PURPOSE:DEPOSIT]">
                            Cọc đã thực thu: Chưa xác định
                          </span>
                        }
                      </div>
                    }
                  </div>

                  <!-- Itemized line items if available from snapshot -->
                  @if (f.breakdown && f.breakdown.length > 0) {
                    <div class="space-y-1.5 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100 text-[11px]">
                      @for (item of f.breakdown; track $index) {
                        <div class="flex justify-between items-center text-slate-600">
                          <span class="min-w-0 break-words">{{ item.description }}
                            @if (item.isVoided) { <strong> · Đã hủy</strong> }
                            @else if (item.discountAmount) { <strong> · Đã giảm {{ item.discountAmount | vndCurrency }}</strong> }
                          </span>
                          <span class="font-mono font-medium text-slate-700 tabular-nums">{{ item.amount | vndCurrency }}</span>
                        </div>
                        @if (canAdjust(f, item)) {
                          @if (adjustingLine() === item) {
                            <form class="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs" (ngSubmit)="submitAdjustment(f, item)">
                              <fieldset [disabled]="savingAdjustment()" class="space-y-2">
                                <legend class="font-semibold">{{ voidSale ? 'Hủy dòng dịch vụ' : 'Giảm giá cả dòng' }} · Chỉ được điều chỉnh một lần</legend>
                                @if (!voidSale) {
                                  <label class="block">Số tiền giảm (VND)
                                    <input type="number" required min="1" step="1" name="discount" [(ngModel)]="saleDiscount" class="block w-full rounded border p-2">
                                  </label>
                                }
                                <label class="block">Lý do
                                  <input required maxlength="250" name="reason" [(ngModel)]="saleReason" class="block w-full rounded border p-2">
                                </label>
                                @if (adjustmentError()) { <p role="alert" class="text-red-700">{{ adjustmentError() }}</p> }
                                <div class="flex flex-wrap gap-3">
                                  <button class="rounded bg-slate-800 px-3 py-2 text-white" type="submit">
                                    {{ savingAdjustment() ? 'Đang lưu…' : voidSale ? 'Xác nhận hủy dòng' : 'Xác nhận giảm giá' }}
                                  </button>
                                  <button type="button" (click)="adjustingLine.set(null)">Bỏ qua</button>
                                </div>
                              </fieldset>
                            </form>
                          } @else {
                            <div class="flex gap-4 text-xs font-semibold">
                              <button type="button" class="py-2 text-indigo-700" [disabled]="savingAdjustment()" (click)="openAdjustment(item, false)">Giảm giá</button>
                              @if (item.amount <= f.remainingBalance) {
                                <button type="button" class="py-2 text-red-700" [disabled]="savingAdjustment()" (click)="openAdjustment(item, true)">Hủy dòng</button>
                              }
                            </div>
                          }
                        }
                      }
                    </div>
                  }

                  <!-- Subtotal rows -->
                  <div class="space-y-1 pt-1 text-slate-600">
                    @if (f.baseRoomAmount !== null && f.baseRoomAmount !== undefined) {
                      <div class="flex justify-between items-center tabular-nums">
                        <span>Tiền phòng gốc:</span>
                        <span class="font-medium text-slate-800">{{ f.baseRoomAmount | vndCurrency }}</span>
                      </div>
                    } @else {
                      <div class="flex justify-between items-center text-slate-400 italic text-[11px]">
                        <span>Phân bổ chi tiết:</span>
                        <span>Chưa có chi tiết tiền phòng</span>
                      </div>
                    }
                    @if (f.surchargesAmount !== null && f.surchargesAmount !== undefined && f.surchargesAmount > 0) {
                      <div class="flex justify-between items-center text-amber-700 tabular-nums">
                        <span>Phụ thu nhận sớm / trả muộn / lễ:</span>
                        <span class="font-medium">+{{ f.surchargesAmount | vndCurrency }}</span>
                      </div>
                    }
                    @if (f.servicesAmount !== null && f.servicesAmount !== undefined && f.servicesAmount > 0) {
                      <div class="flex justify-between items-center text-blue-700 tabular-nums">
                        <span>Dịch vụ & Minibar:</span>
                        <span class="font-medium">+{{ f.servicesAmount | vndCurrency }}</span>
                      </div>
                    }
                    <div class="flex justify-between items-center font-semibold text-slate-800 pt-1 border-t border-slate-100 tabular-nums">
                      <span>Tổng chi phí</span>
                      <span>{{ f.totalAmount | vndCurrency }}</span>
                    </div>
                    <div class="flex justify-between items-center text-emerald-700 font-medium tabular-nums">
                      <span>Đã thanh toán</span>
                      <span>- {{ f.paidAmount | vndCurrency }}</span>
                    </div>
                  </div>

                </div>

                <!-- Prior payments in this Folio -->
                @if (f.payments && f.payments.length > 0) {
                  <div>
                    <h4 class="text-xs font-semibold text-slate-700 mb-2">Lịch sử thanh toán</h4>
                    <div class="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      @for (p of f.payments; track p.id) {
                        <div class="flex items-center justify-between text-xs p-2 rounded-lg bg-white border border-slate-100 gap-2">
                          <div class="flex flex-wrap items-center gap-2">
                            <span [class]="getMethodBadgeClass(p.method)">{{ getMethodLabel(p.method) }}</span>
                            @if (isRefundTransaction(p)) {
                              <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Hoàn tiền
                              </span>
                            }
                            <span class="font-mono tabular-nums text-[11px] text-slate-700">{{ p.createdAtUtc | businessDateTime }} (Giờ VN)</span>
                            <span class="font-mono tabular-nums text-[10px] text-slate-400">({{ formatUtc(p.createdAtUtc) }})</span>
                          </div>
                          @if (isRefundTransaction(p)) {
                            <span class="font-bold text-rose-600 tabular-nums shrink-0">-{{ absAmount(p.amount) | vndCurrency }}</span>
                          } @else {
                            <span class="font-bold text-slate-800 tabular-nums shrink-0">+{{ p.amount | vndCurrency }}</span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Right Column: Cashier Collection Form (5 cols) -->
              <div class="lg:col-span-5 rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 sm:p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-100">
                  <h3 class="min-w-0 text-sm font-semibold text-slate-700" role="status">
                    {{ f.remainingBalance < 0 ? 'Thu thừa' : 'Còn phải thu' }}
                    <span class="block text-xl sm:text-2xl font-bold tabular-nums text-slate-900 break-words">{{ absAmount(f.remainingBalance) | vndCurrency }}</span>
                  </h3>
                  @if (f.remainingBalance > 0) {
                    <button
                      type="button"
                      (click)="fillRemainingBalance(f.remainingBalance)"
                      class="min-h-11 px-2 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 underline transition-colors cursor-pointer"
                    >
                      Điền toàn bộ số dư
                    </button>
                  }
                </div>

                @if (f.remainingBalance > 0) {
                <!-- Payment Form Fields -->
                <div class="space-y-3 text-xs">
                  <!-- Amount -->
                  <div>
                    <label for="cashier-payment-amount" class="block text-xs font-medium text-slate-700 mb-1">Số tiền thu</label>
                    <div class="relative">
                      <input
                        id="cashier-payment-amount" type="number"
                        [ngModel]="paymentAmount"
                        (ngModelChange)="onAmountEdited($event)"
                        (change)="refreshTransferQr()"
                        [max]="f.remainingBalance"
                        aria-label="Số tiền thu (VND)"
                        min="1000"
                        placeholder="Nhập số tiền..."
                        class="w-full min-h-11 pl-3 pr-12 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 bg-white tabular-nums focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">VND</span>
                    </div>
                  </div>

                  <!-- Method Selector -->
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">Phương thức thanh toán:</label>
                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        (click)="paymentMethod.set(PaymentMethod.Cash)"
                        [class]="paymentMethod() === PaymentMethod.Cash ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold shadow-2xs' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
                        class="min-h-11 p-2 rounded-xl border text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <i class="pi pi-money-bill"></i>
                        <span>Tiền mặt</span>
                      </button>
                      <button
                        type="button"
                        (click)="paymentMethod.set(PaymentMethod.BankTransfer)"
                        [class]="paymentMethod() === PaymentMethod.BankTransfer ? 'border-blue-500 bg-blue-50 text-blue-800 font-semibold shadow-2xs' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
                        class="min-h-11 p-2 rounded-xl border text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <i class="pi pi-qrcode"></i>
                        <span>VietQR / CK (SePay)</span>
                      </button>
                    </div>
                  </div>

                  <!-- Live Dynamic VietQR Block (POST /api/payments/vietqr/generate) -->
                  @if (paymentMethod() === PaymentMethod.BankTransfer) {
                    @if (isLoadingCashierVietQr()) {
                      <div class="p-3 bg-blue-50/70 rounded-xl border border-blue-200 text-blue-900 flex items-center gap-2 text-xs">
                        <i class="pi pi-spin pi-spinner text-blue-600 text-xs"></i>
                        <span>Đang tạo mã VietQR động cho đơn {{ f.confirmationCode }}...</span>
                      </div>
                    } @else if (cashierVietQr(); as qr) {
                      <div
                        data-testid="cashier-vietqr-panel"
                        class="p-3.5 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2.5"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-900">
                            <i class="pi pi-qrcode text-blue-600"></i>
                            <span>VietQR 24/7 — Tự động đối soát SePay</span>
                          </span>
                          <button
                            type="button"
                            (click)="loadCashierVietQr()"
                            class="min-h-11 px-2.5 rounded-lg text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 inline-flex items-center gap-1 cursor-pointer"
                            title="Tạo lại mã QR theo số tiền thu hiện tại"
                          >
                            <i class="pi pi-refresh text-[10px]"></i>
                            <span>Cập nhật QR</span>
                          </button>
                        </div>

                        <div class="flex items-start gap-3">
                          <img
                            [src]="qr.qrImageUrl"
                            alt="Mã VietQR thanh toán"
                            width="96"
                            height="96"
                            loading="lazy"
                            class="w-24 h-24 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                          />
                          <div class="text-[11px] space-y-1 min-w-0 flex-1">
                            <div class="font-bold text-slate-900 truncate">{{ qr.bankName }}</div>
                            <div class="text-slate-600 flex items-center gap-1.5 flex-wrap">
                              <span>STK: <strong class="font-mono text-indigo-700">{{ qr.accountNumber }}</strong></span>
                              <button
                                type="button"
                                (click)="copyCashierQrField(qr.accountNumber, 'account')"
                                class="min-h-11 px-2 rounded-lg text-[11px] font-semibold text-blue-700 hover:bg-blue-50 hover:underline inline-flex items-center cursor-pointer"
                              >
                                {{ copiedCashierQrField() === 'account' ? 'Đã chép' : 'Sao chép' }}
                              </button>
                            </div>
                            <div class="text-slate-600 truncate">
                              Chủ TK: <strong class="text-slate-900">{{ qr.accountName }}</strong>
                            </div>
                            <div class="text-emerald-700 font-mono font-bold tabular-nums">
                              Số tiền: {{ qr.amount | vndCurrency }}
                            </div>
                            <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                              <span class="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 font-mono font-bold text-[10px] text-amber-900 break-all">
                                {{ qr.description }}
                              </span>
                              <button
                                type="button"
                                (click)="copyCashierQrField(qr.description, 'memo')"
                                class="min-h-11 px-2 rounded-lg text-[11px] font-semibold text-amber-800 hover:bg-amber-50 hover:underline inline-flex items-center cursor-pointer"
                              >
                                {{ copiedCashierQrField() === 'memo' ? 'Đã chép nội dung' : 'Sao chép nội dung CK' }}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    } @else if (cashierVietQrUnconfigured()) {
                      <div
                        data-testid="cashier-vietqr-unconfigured"
                        class="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-900 space-y-1.5 shadow-2xs"
                      >
                        <div class="flex items-start gap-1.5">
                          <i class="pi pi-info-circle text-amber-600 text-xs mt-0.5 shrink-0"></i>
                          <span class="text-[11px] font-semibold">Chưa cấu hình tài khoản ngân hàng VietQR</span>
                        </div>
                        <p class="text-[10px] text-amber-800 leading-relaxed">
                          Cấu hình tài khoản trong Chính sách &amp; Mẫu in hoặc đối chiếu thủ công.
                        </p>
                        <a
                          href="/policies"
                          (click)="openPoliciesPage($event)"
                          class="min-h-11 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline underline-offset-2"
                        >
                          <i class="pi pi-cog text-[10px]"></i>
                          Cấu hình tài khoản
                        </a>
                      </div>
                    } @else if (cashierVietQrError()) {
                      <div class="p-3 bg-rose-50/80 rounded-xl border border-rose-200 text-rose-900 space-y-1.5 text-[11px]">
                        <div class="flex items-center justify-between gap-2">
                          <span>{{ cashierVietQrError() }}</span>
                          <button
                            type="button"
                            (click)="loadCashierVietQr()"
                            class="min-h-11 px-2.5 rounded-lg font-bold text-rose-700 hover:bg-rose-100 hover:underline inline-flex items-center cursor-pointer shrink-0"
                          >
                            Thử lại
                          </button>
                        </div>
                      </div>
                    }
                  }

                  <!-- Transaction Ref -->
                  <div>
                    <label class="block text-[11px] font-medium text-slate-600 mb-1">
                      Mã giao dịch hoặc ghi chú
                      @if (paymentMethod() === PaymentMethod.BankTransfer) {
                        <span class="text-slate-400 font-normal">(tùy chọn khi đã xác nhận)</span>
                      }
                    </label>
                    <input
                      type="text"
                      [(ngModel)]="paymentTransactionRef"
                      [placeholder]="paymentMethod() === PaymentMethod.BankTransfer ? 'Mã giao dịch ngân hàng' : 'Số biên lai (tùy chọn)'"
                      class="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <!-- Bank Transfer Confirmation Checkbox -->
                  @if (paymentMethod() === PaymentMethod.BankTransfer) {
                    <label class="flex items-start gap-2 p-2.5 rounded-lg bg-blue-50/70 border border-blue-200 text-[11px] text-blue-900 cursor-pointer">
                      <input
                        type="checkbox"
                        [checked]="isBankTransferConfirmed()"
                        (change)="toggleBankTransferConfirmed()"
                        class="mt-0.5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                        Tôi đã kiểm tra tiền vào tài khoản chi nhánh.
                    </label>
                  }

                  <!-- Deposit Payment Tag Checkbox -->
                  <label class="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      [checked]="isDepositPayment()"
                      (change)="toggleDepositPayment()"
                      class="mt-0.5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                    />
                      Ghi nhận là tiền cọc
                  </label>

                  <!-- Submit Payment Button -->
                  <button
                    type="button"
                    (click)="submitPayment(f.reservationId)"
                    [disabled]="savingAdjustment() || isAddingFolioItem() || paymentAmount <= 0 || paymentAmount > f.remainingBalance || isSubmittingPayment() || isSubmittingCashierShift() || (paymentMethod() === PaymentMethod.BankTransfer && !isBankTransferConfirmed())"
                    class="w-full min-h-11 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-2xs disabled:opacity-50 flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:cursor-not-allowed tabular-nums"
                  >
                    @if (isSubmittingPayment()) {
                      <i class="pi pi-spin pi-spinner text-xs"></i>
                      <span>Đang xử lý giao dịch...</span>
                    } @else {
                      <i class="pi pi-check-circle text-xs"></i>
                      <span>Xác nhận thu {{ paymentAmount | vndCurrency }}</span>
                    }
                  </button>
                </div>
                }
              </div>
            </div>
          }
        </section>

        <details class="rounded-xl border border-slate-200 bg-white group">
          <summary class="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-800 rounded-xl focus-visible:outline-2 focus-visible:outline-emerald-700">Báo cáo theo ngày và ca</summary>
          <p class="px-5 pb-3 text-sm text-slate-600">Báo cáo theo giờ thanh toán (UTC+7), nhật ký theo giờ tạo (UTC). Số liệu có thể khác nhau. Đối chiếu tiền mặt tại ca trực.</p>
        <!-- ========================================================================= -->
        <!-- STREAM 1: TỔNG KẾT THỰC THU TRONG NGÀY (GIỜ VIỆT NAM - UTC+7)              -->
        <!-- ========================================================================= -->
        <section class="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h2 class="text-base sm:text-lg font-bold text-slate-800">
                  Thu trong ngày (UTC+7)
                </h2>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">
                Chỉ tính giao dịch đã hoàn tất.
              </p>
            </div>

            <!-- Date Selector & Refresh -->
            <div class="flex items-center gap-2">
              <label for="summaryDateInput" class="text-xs text-slate-500 font-medium">Ngày (VN):</label>
              <p-datepicker
                class="summary-date-picker"
                inputId="summaryDateInput"
                [(ngModel)]="summaryDateObj"
                (ngModelChange)="onSummaryDateObjChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                [maxDate]="todayDate"
                [touchUI]="isMobile()"
                appendTo="body"
                [inputStyleClass]="'w-full text-xs'"
              />
              <button
                type="button"
                (click)="loadSummary()"
                [disabled]="isLoadingSummary()"
                aria-label="Làm mới tổng kết thực thu"
                title="Làm mới tổng kết"
                class="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
              >
                <i class="pi pi-refresh text-sm" [class.animate-spin]="isLoadingSummary()"></i>
              </button>
            </div>
          </div>

          <!-- Loading State for Summary -->
          @if (isLoadingSummary()) {
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 animate-pulse motion-reduce:animate-none">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="h-28 rounded-xl bg-slate-100/80 border border-slate-200/60"></div>
              }
            </div>
          }

          <!-- Error State for Summary -->
          @if (!isLoadingSummary() && summaryError()) {
            <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <i class="pi pi-exclamation-circle text-rose-600 text-base shrink-0"></i>
                <span>{{ summaryError() }}</span>
              </div>
              <button
                type="button"
                (click)="retrySummary()"
                class="min-h-11 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          }

          <!-- Data Content for Summary -->
          @if (!isLoadingSummary() && !summaryError()) {
            @if (summary(); as s) {
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <!-- Total Collected KPI (Hero Card) -->
                <div class="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Tổng thu</span>
                    <i class="pi pi-wallet text-emerald-600 text-base"></i>
                  </div>
                  <div class="text-xl sm:text-2xl font-extrabold text-emerald-900 tracking-tight tabular-nums">
                    {{ s.totalCollected | vndCurrency }}
                  </div>
                  <div class="text-[11px] text-emerald-700 flex items-center gap-1 pt-1 tabular-nums">
                    <i class="pi pi-check-circle text-[10px]"></i>
                    <span>{{ s.completedCount }} giao dịch hoàn tất</span>
                  </div>
                </div>

                <!-- Total Refunded KPI Card -->
                <div data-testid="summary-total-refunded" class="rounded-xl bg-rose-50/70 border border-rose-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-rose-800 uppercase tracking-wider">Tổng hoàn tiền</span>
                    <i class="pi pi-undo text-rose-600 text-base"></i>
                  </div>
                  <div class="text-xl sm:text-2xl font-extrabold text-rose-900 tracking-tight tabular-nums">
                    {{ getSummaryTotalRefunded(s) | vndCurrency }}
                  </div>
                </div>

                <!-- Net Collected KPI Card -->
                <div data-testid="summary-net-collected" class="rounded-xl bg-indigo-50/70 border border-indigo-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-indigo-800 uppercase tracking-wider">Thực thu ròng</span>
                    <i class="pi pi-chart-line text-indigo-600 text-base"></i>
                  </div>
                  <div class="text-xl sm:text-2xl font-extrabold text-indigo-900 tracking-tight tabular-nums">
                    {{ getSummaryNetCollected(s) | vndCurrency }}
                  </div>
                </div>

                <!-- Cash KPI Card -->
                <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Tiền mặt</span>
                    <i class="pi pi-money-bill text-emerald-600 text-base"></i>
                  </div>
                  <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                    {{ s.cashCollected | vndCurrency }}
                  </div>
                </div>

                <!-- Bank Transfer KPI Card -->
                <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Chuyển khoản</span>
                    <i class="pi pi-arrow-right-arrow-left text-blue-600 text-base"></i>
                  </div>
                  <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                    {{ s.bankTransferCollected | vndCurrency }}
                  </div>
                </div>

                <!-- Credit Card KPI Card -->
                <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Thẻ / POS</span>
                    <i class="pi pi-credit-card text-purple-600 text-base"></i>
                  </div>
                  <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                    {{ s.creditCardCollected | vndCurrency }}
                  </div>
                </div>
              </div>
            } @else {
              <div class="py-8 text-center text-xs text-slate-400">
                Chưa có dữ liệu tổng kết cho ngày đã chọn.
              </div>
            }
          }
        </section>

        <!-- ========================================================================= -->
        <!-- STREAM 1B: BÁO CÁO CA TRỰC THU NGÂN (SHIFT CASHIER AUDIT REPORT)            -->
        <!-- ========================================================================= -->
        <section class="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <h2 class="text-base sm:text-lg font-bold text-slate-800">
                  Báo cáo thu theo ca
                </h2>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">
                Theo khung giờ cố định (UTC+7), chưa đối chiếu tiền mặt.
              </p>
            </div>

            <!-- Shift Date & Shift Selector -->
            <div class="flex flex-wrap items-center gap-2">
              <label for="shiftDateInput" class="text-xs text-slate-500 font-medium">Ngày ca:</label>
              <p-datepicker
                inputId="shiftDateInput"
                [(ngModel)]="shiftDateObj"
                (ngModelChange)="onShiftDateObjChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                [maxDate]="todayDate"
                [touchUI]="isMobile()"
                appendTo="body"
                [inputStyleClass]="'w-full text-xs'"
              />
              <button
                type="button"
                (click)="loadShiftReport()"
                [disabled]="isLoadingShiftReport()"
                aria-label="Làm mới báo cáo thu theo ca"
                title="Làm mới báo cáo ca"
                class="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-500 hover:text-amber-700 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
              >
                <i class="pi pi-refresh text-sm" [class.animate-spin]="isLoadingShiftReport()"></i>
              </button>
            </div>
          </div>

          <!-- Shift Type Buttons -->
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-slate-600 mr-1">Chọn ca trực:</span>
            <button
              type="button"
              (click)="selectShiftType(ShiftType.Morning)"
              [class]="selectedShiftType() === ShiftType.Morning ? 'bg-amber-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              class="min-h-11 px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              Ca 1 - Sáng (06:00 - 14:00)
            </button>
            <button
              type="button"
              (click)="selectShiftType(ShiftType.Afternoon)"
              [class]="selectedShiftType() === ShiftType.Afternoon ? 'bg-amber-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              class="min-h-11 px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              Ca 2 - Chiều (14:00 - 22:00)
            </button>
            <button
              type="button"
              (click)="selectShiftType(ShiftType.Night)"
              [class]="selectedShiftType() === ShiftType.Night ? 'bg-amber-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              class="min-h-11 px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              Ca 3 - Đêm (22:00 - 06:00)
            </button>
          </div>

          <!-- Loading State for Shift Report -->
          @if (isLoadingShiftReport()) {
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 animate-pulse motion-reduce:animate-none">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="h-24 rounded-xl bg-slate-100/80 border border-slate-200/60"></div>
              }
            </div>
          }

          <!-- Error State for Shift Report -->
          @if (!isLoadingShiftReport() && shiftReportError()) {
            <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <i class="pi pi-exclamation-circle text-rose-600 text-base shrink-0"></i>
                <span>{{ shiftReportError() }}</span>
              </div>
              <button
                type="button"
                (click)="loadShiftReport()"
                class="min-h-11 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          }

          <!-- Data Content for Shift Report -->
          @if (!isLoadingShiftReport() && !shiftReportError()) {
            @if (shiftReport(); as sr) {
              <div class="space-y-4">
                <!-- Shift KPIs -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div class="rounded-xl bg-amber-50/70 border border-amber-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-semibold text-amber-800 uppercase tracking-wider">Tổng thu</span>
                      <i class="pi pi-calculator text-amber-600 text-base"></i>
                    </div>
                    <div class="text-xl sm:text-2xl font-extrabold text-amber-900 tracking-tight tabular-nums">
                      {{ sr.totalCollected | vndCurrency }}
                    </div>
                    <div class="text-[11px] text-amber-700 flex items-center gap-1 pt-1 tabular-nums">
                      <i class="pi pi-check-circle text-[10px]"></i>
                      <span>{{ sr.completedCount }} giao dịch trong ca</span>
                    </div>
                  </div>

                  <div data-testid="shift-total-refunded" class="rounded-xl bg-rose-50/70 border border-rose-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-semibold text-rose-800 uppercase tracking-wider">Tổng hoàn tiền</span>
                      <i class="pi pi-undo text-rose-600 text-base"></i>
                    </div>
                    <div class="text-xl sm:text-2xl font-extrabold text-rose-900 tracking-tight tabular-nums">
                      {{ getShiftTotalRefunded(sr) | vndCurrency }}
                    </div>
                  </div>

                  <div data-testid="shift-net-collected" class="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Thực thu ròng</span>
                      <i class="pi pi-wallet text-emerald-600 text-base"></i>
                    </div>
                    <div class="text-xl sm:text-2xl font-extrabold text-emerald-900 tracking-tight tabular-nums">
                      {{ getShiftNetCollected(sr) | vndCurrency }}
                    </div>
                  </div>

                  <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Tiền mặt</span>
                      <i class="pi pi-money-bill text-emerald-600 text-base"></i>
                    </div>
                    <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                      {{ sr.cashCollected | vndCurrency }}
                    </div>
                  </div>

                  <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Chuyển khoản</span>
                      <i class="pi pi-arrow-right-arrow-left text-blue-600 text-base"></i>
                    </div>
                    <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                      {{ sr.bankTransferCollected | vndCurrency }}
                    </div>
                  </div>

                  <div class="rounded-xl bg-white border border-slate-200/80 p-4 shadow-2xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-medium text-slate-500 uppercase tracking-wider">Thẻ / POS</span>
                      <i class="pi pi-credit-card text-purple-600 text-base"></i>
                    </div>
                    <div class="text-lg sm:text-xl font-bold text-slate-800 tracking-tight tabular-nums">
                      {{ sr.creditCardCollected | vndCurrency }}
                    </div>
                  </div>
                </div>

                <!-- Shift Transactions Itemized List for Audit -->
                @if (sr.payments && sr.payments.length > 0) {
                  <div class="rounded-xl border border-slate-200/80 overflow-hidden">
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <span class="font-bold text-slate-700 flex items-center gap-1.5">
                        <i class="pi pi-list text-amber-600"></i>
                        <span>Bảng kê các giao dịch trong {{ sr.shiftName }}:</span>
                      </span>
                      <span class="text-slate-500 font-mono tabular-nums">{{ sr.payments.length }} bút toán</span>
                    </div>
                    <div class="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                      @for (p of sr.payments; track p.id) {
                        <div class="p-3 text-xs flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/60 transition-colors">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span [class]="getMethodBadgeClass(p.method)">{{ getMethodLabel(p.method) }}</span>
                            @if (isRefundTransaction(p)) {
                              <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Hoàn tiền
                              </span>
                            }
                            <span class="font-mono tabular-nums text-[11px] text-slate-700 font-medium">{{ p.createdAtUtc | businessDateTime }} (Giờ VN)</span>
                            <span class="font-mono tabular-nums text-[10px] text-slate-400">({{ formatUtc(p.createdAtUtc) }})</span>
                            @if (p.reservationId) {
                              <span class="text-[11px] font-mono text-indigo-600">Mã đơn: {{ p.reservationId.substring(0, 8) }}...</span>
                            }
                          </div>
                          <div class="flex items-center gap-3">
                            @if (businessReference(p.transactionRef); as ref) {
                              <span class="text-[11px] text-slate-500 font-mono break-all">Ref: {{ ref }}</span>
                            }
                            @if (isRefundTransaction(p)) {
                              <span data-testid="shift-payment-amount" class="font-bold text-rose-600 tabular-nums">-{{ absAmount(p.amount) | vndCurrency }}</span>
                            } @else {
                              <span data-testid="shift-payment-amount" class="font-bold text-slate-800 tabular-nums">+{{ p.amount | vndCurrency }}</span>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                } @else {
                  <div class="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400 border border-dashed border-slate-200">
                    Chưa có giao dịch thanh toán nào phát sinh trong {{ sr.shiftName }}.
                  </div>
                }
              </div>
            }
          }
        </section>

        </details>
        <!-- ========================================================================= -->
        <!-- STREAM 2: NHẬT KÝ GIAO DỊCH (THỜI GIAN GHI NHẬN - GIỜ UTC)                  -->
        <!-- ========================================================================= -->
        <section class="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <h2 class="text-base sm:text-lg font-bold text-slate-800">
                  Nhật ký giao dịch (UTC)
                </h2>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">
                Lọc theo thời điểm tạo giao dịch.
              </p>
            </div>

            <!-- Page Count & Info -->
            <div class="text-xs text-slate-500 tabular-nums">
              Tổng số: <span class="font-semibold text-slate-800">{{ totalCount() }}</span> bản ghi
            </div>
          </div>

          <!-- Filter Toolbar -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/60">
            <!-- Filter: Date From -->
            <div>
              <label for="filterDateFromInput" class="block text-[11px] font-medium text-slate-500 mb-1">Từ ngày:</label>
              <p-datepicker
                inputId="filterDateFromInput"
                [(ngModel)]="filterDateFromObj"
                (ngModelChange)="onFilterDateFromChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                [touchUI]="isMobile()"
                appendTo="body"
                placeholder="Chọn ngày"
                [inputStyleClass]="'w-full text-xs'"
              />
            </div>

            <!-- Filter: Date To -->
            <div>
              <label for="filterDateToInput" class="block text-[11px] font-medium text-slate-500 mb-1">Đến ngày:</label>
              <p-datepicker
                inputId="filterDateToInput"
                [(ngModel)]="filterDateToObj"
                (ngModelChange)="onFilterDateToChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                [touchUI]="isMobile()"
                appendTo="body"
                placeholder="Chọn ngày"
                [inputStyleClass]="'w-full text-xs'"
              />
            </div>

            <!-- Filter: Payment Method -->
            <div>
              <label for="filterMethodSelect" class="block text-[11px] font-medium text-slate-500 mb-1">Phương thức:</label>
              <select
                id="filterMethodSelect"
                [(ngModel)]="filterMethod"
                (ngModelChange)="onFilterChange()"
                class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option [ngValue]="null">{{ i18n?.t('payments.filter.anyMethod') ?? 'Tất cả phương thức' }}</option>
                <option [ngValue]="PaymentMethod.Cash">{{ getMethodLabel(PaymentMethod.Cash) }}</option>
                <option [ngValue]="PaymentMethod.BankTransfer">{{ i18n?.t('payments.filter.transfer') ?? 'VietQR / Chuyển khoản (SePay)' }}</option>
                @if (showVnpay) {
                  <option [ngValue]="PaymentMethod.CreditCard">{{ getMethodLabel(PaymentMethod.CreditCard) }}</option>
                  <option [ngValue]="PaymentMethod.VNPay">{{ getMethodLabel(PaymentMethod.VNPay) }}</option>
                }
              </select>
            </div>

            <!-- Filter: Payment Status -->
            <div>
              <label for="filterStatusSelect" class="block text-[11px] font-medium text-slate-500 mb-1">{{ i18n?.t('payments.filter.status') ?? 'Trạng thái' }}:</label>
              <select
                id="filterStatusSelect"
                [(ngModel)]="filterStatus"
                (ngModelChange)="onFilterChange()"
                class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option [ngValue]="null">{{ i18n?.t('payments.filter.anyStatus') ?? 'Tất cả trạng thái' }}</option>
                <option [ngValue]="PaymentStatus.Completed">{{ getStatusLabel(PaymentStatus.Completed) }}</option>
                <option [ngValue]="PaymentStatus.Pending">{{ getStatusLabel(PaymentStatus.Pending) }}</option>
                <option [ngValue]="PaymentStatus.Expired">{{ getStatusLabel(PaymentStatus.Expired) }}</option>
                <option [ngValue]="PaymentStatus.Failed">{{ getStatusLabel(PaymentStatus.Failed) }}</option>
                <option [ngValue]="PaymentStatus.Refunded">{{ getStatusLabel(PaymentStatus.Refunded) }}</option>
              </select>
            </div>

            <!-- Reset Button -->
            <div class="flex items-end">
              <button
                type="button"
                (click)="resetFilters()"
                class="w-full min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-medium transition-colors cursor-pointer"
              >
                <i class="pi pi-filter-slash mr-1"></i> Đặt lại
              </button>
            </div>
          </div>

          <!-- Loading State for Payments -->
          <app-list-controls [list]="list" placeholder="Tìm mã giao dịch, mã đơn, khách" (changed)="loadPayments()" />
          @if (isLoadingPayments()) {
            <div class="space-y-2 py-6 animate-pulse motion-reduce:animate-none">
              @for (i of [1, 2, 3, 4, 5]; track i) {
                <div class="h-10 rounded-lg bg-slate-100/80"></div>
              }
            </div>
          }

          <!-- Error State for Payments -->
          @if (!isLoadingPayments() && paymentsError()) {
            <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <i class="pi pi-exclamation-circle text-rose-600 text-base shrink-0"></i>
                <span>{{ paymentsError() }}</span>
              </div>
              <button
                type="button"
                (click)="retryPayments()"
                class="min-h-11 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          }

          <!-- Empty State for Payments -->
          @if (!isLoadingPayments() && !paymentsError() && payments().length === 0) {
            <app-empty-state
              [iconClass]="'pi pi-inbox'"
              [title]="'Không có giao dịch nào'"
              [description]="'Thử đổi bộ lọc hoặc khoảng ngày.'"
            ></app-empty-state>
          }

          <!-- Table Content for Payments -->
          @if (!isLoadingPayments() && !paymentsError() && payments().length > 0) {
            <!-- Mobile Card Layout (shown on sm and below) -->
            <div class="space-y-3 md:hidden">
              @for (p of payments(); track p.id) {
                <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2.5">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        data-testid="history-payment-amount-mobile"
                        class="font-bold text-sm tabular-nums"
                        [ngClass]="isRefundTransaction(p) ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900'"
                      >{{ isRefundTransaction(p) ? '-' : '' }}{{ (!p.currency || p.currency === 'VND') ? ((isRefundTransaction(p) ? absAmount(p.amount) : p.amount) | vndCurrency) : ((isRefundTransaction(p) ? absAmount(p.amount) : p.amount) | number:'1.0-0') + ' ' + p.currency }}</span>
                      @if (isRefundTransaction(p)) {
                        <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          Hoàn tiền
                        </span>
                      }
                    </div>
                    <span [class]="getStatusBadgeClass(p.status)">
                      {{ getStatusLabel(p.status) }}
                    </span>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span [class]="getMethodBadgeClass(p.method)">
                      {{ getMethodLabel(p.method) }}
                    </span>
                    <div class="text-[11px] font-mono tabular-nums">
                      <span class="text-slate-600">{{ formatUtc(p.createdAtUtc) }}</span>
                      <span class="text-slate-400 ml-1">({{ p.createdAtUtc | businessDateTime }} VN)</span>
                    </div>
                  </div>
                  <div class="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span class="font-mono" [title]="p.id">Mã: {{ p.id.substring(0, 8) }}...</span>
                    @if (p.reservationId) {
                      <button
                        type="button"
                        (click)="inspectReservationFolio(p.reservationId)"
                        class="min-h-11 px-2 text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                      >
                        Xem Folio
                      </button>
                    }
                    @if (businessReference(p.transactionRef); as ref) {
                      <span class="font-mono break-all">Ref: {{ ref }}</span>
                    }
                  </div>
                  @if (p.notes) {
                    <p class="text-[11px] text-slate-400 truncate">{{ p.notes }}</p>
                  }
                </div>
              }
            </div>

            <!-- Desktop Table Layout (hidden on mobile) -->
            <div class="overflow-x-auto rounded-xl border border-slate-200/80 shadow-2xs hidden md:block">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th class="py-3 px-3.5">Mã Giao Dịch</th>
                    <th class="py-3 px-3.5">Đơn Đặt Phòng</th>
                    <th [appListSort]="list" field="amount" (changed)="loadPayments()" class="py-0 px-3.5">Số Tiền</th>
                    <th [appListSort]="list" field="method" (changed)="loadPayments()" class="py-0 px-3.5">Phương Thức</th>
                    <th [appListSort]="list" field="status" (changed)="loadPayments()" class="py-0 px-3.5">Trạng Thái</th>
                    <th [appListSort]="list" field="transactionRef" (changed)="loadPayments()" class="py-0 px-3.5">Mã Tham Chiếu</th>
                    <th [appListSort]="list" field="createdAtUtc" (changed)="loadPayments()" class="py-0 px-3.5">Thời Gian Tạo (UTC / Giờ VN)</th>
                    <th class="py-3 px-3.5">Ghi Chú</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 text-slate-700">
                  @for (p of payments(); track p.id) {
                    <tr class="hover:bg-slate-50/60 transition-colors">
                      <!-- Payment ID -->
                      <td class="py-3 px-3.5 font-mono text-[11px] text-slate-600" [title]="p.id">
                        {{ p.id.substring(0, 8) }}...
                      </td>

                      <!-- Reservation ID -->
                      <td class="py-3 px-3.5 font-mono text-[11px] text-slate-500" [title]="p.reservationId || ''">
                        @if (p.reservationId) {
                          <button
                            type="button"
                            (click)="inspectReservationFolio(p.reservationId)"
                            title="Tra cứu bảng kê Folio đơn này"
                            class="min-h-11 inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline font-mono cursor-pointer"
                          >
                            <i class="pi pi-bookmark text-[10px]"></i>
                            <span>{{ p.reservationId.substring(0, 8) }}...</span>
                          </button>
                        } @else {
                          <span class="text-slate-300">—</span>
                        }
                      </td>

                      <!-- Amount -->
                      <td
                        data-testid="history-payment-amount"
                        class="py-3 px-3.5 font-bold tabular-nums"
                        [ngClass]="isRefundTransaction(p) ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900'"
                      >
                        @if (isRefundTransaction(p)) {
                          <div class="inline-flex items-center gap-1.5 flex-wrap">
                            <span>-{{ (!p.currency || p.currency === 'VND') ? (absAmount(p.amount) | vndCurrency) : (absAmount(p.amount) | number:'1.0-0') + ' ' + p.currency }}</span>
                            <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Hoàn tiền
                            </span>
                          </div>
                        } @else {
                          {{ (!p.currency || p.currency === 'VND') ? (p.amount | vndCurrency) : (p.amount | number:'1.0-0') + ' ' + p.currency }}
                        }
                      </td>

                      <!-- Method Badge -->
                      <td class="py-3 px-3.5">
                        <span [class]="getMethodBadgeClass(p.method)">
                          {{ getMethodLabel(p.method) }}
                        </span>
                      </td>

                      <!-- Status Badge -->
                      <td class="py-3 px-3.5">
                        <span [class]="getStatusBadgeClass(p.status)">
                          {{ getStatusLabel(p.status) }}
                        </span>
                      </td>

                      <!-- Transaction Ref -->
                      <td class="py-3 px-3.5 text-slate-600 font-mono text-[11px]">
                        {{ businessReference(p.transactionRef) || '—' }}
                      </td>

                      <!-- CreatedAt UTC + Business Time (VN) -->
                      <td class="py-3 px-3.5 text-slate-600 font-mono text-[11px] whitespace-nowrap tabular-nums">
                        <div>{{ formatUtc(p.createdAtUtc) }}</div>
                        <div class="text-[10px] text-slate-400">{{ p.createdAtUtc | businessDateTime }} (Giờ VN)</div>
                      </td>

                      <!-- Notes -->
                      <td class="py-3 px-3.5 text-slate-500 max-w-xs truncate" [title]="p.notes || ''">
                        {{ p.notes || '—' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Pagination Controls (Shared Component) -->
            <app-pagination
              [page]="currentPage()"
              [pageSize]="pageSize()"
              [totalCount]="totalCount()"
              (pageChange)="onPageChange($event)"
              (pageSizeChange)="onPageSizeChange($event)"
            />
          }
        </section>
        } @else if (activeTab() === 'refunds') {
          <app-refund-approval
            [initialSearchCode]="refundSearchCode()"
            [autoOpenTrigger]="refundAutoOpenTrigger()"
            (payoutConfirmed)="onRefundPaid($event)"
          ></app-refund-approval>
        }
      }
    </div>

    <!-- ========================================================================= -->
    <!-- MODAL XUẤT PHIẾU THU TIỀN TẠI QUẦY (RECEIPT VOUCHER)                      -->
    <!-- ========================================================================= -->
    @if (receiptVoucher(); as voucher) {
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Phiếu Xác Nhận Thu Tiền Nội Bộ"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeReceiptModal()"
        (click)="closeReceiptModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 overflow-y-auto"
      >
          <div (click)="$event.stopPropagation()" class="bg-white rounded-2xl shadow-2xl border border-slate-200/80 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            <!-- Modal Header -->
            <div class="px-5 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <i class="pi pi-receipt text-sm"></i>
                </div>
                <h3 class="font-bold text-sm sm:text-base tracking-tight">Phiếu Xác Nhận Thu Tiền Nội Bộ</h3>
              </div>
              <button
                type="button"
                (click)="closeReceiptModal()"
                aria-label="Đóng phiếu xác nhận thu tiền"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>

            <!-- Receipt Voucher Body (Printable) -->
            <div id="receipt-voucher-content" class="p-6 space-y-4 text-xs">
              <div class="text-center pb-3 border-b border-dashed border-slate-200">
                <h4 class="font-extrabold text-base text-slate-900 uppercase">{{ activePropertyName() || 'HOTEL SAAS RESORT' }}</h4>
                <p class="text-[11px] text-slate-500 mt-0.5">Chi nhánh: {{ activePropertyName() || 'Trụ sở chính' }}</p>
                <div class="inline-block px-3 py-1 bg-emerald-50 text-emerald-800 font-bold rounded-full text-xs mt-2 border border-emerald-200">
                  GIAO DỊCH THÀNH CÔNG
                </div>
              </div>

              <div class="space-y-2.5 text-slate-700">
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">Mã giao dịch:</span>
                  <span class="font-mono font-bold text-slate-900">{{ voucher.paymentId }}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">Mã đơn đặt:</span>
                  <span class="font-mono text-slate-900">{{ voucher.reservationId }}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">Khách hàng:</span>
                  <span class="font-bold text-slate-900">{{ voucher.guestName }}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">Phương thức:</span>
                  <span class="font-semibold text-slate-800">{{ voucher.methodName }}</span>
                </div>
                @if (voucher.transactionRef) {
                  <div class="flex justify-between items-center">
                    <span class="text-slate-500">Mã tham chiếu:</span>
                    <span class="font-mono text-slate-900">{{ voucher.transactionRef }}</span>
                  </div>
                }
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">Thời gian (Giờ VN):</span>
                  <div class="text-right font-mono tabular-nums">
                    <div class="text-slate-800 font-semibold">{{ voucher.createdAtUtc | businessDateTime }}</div>
                    <div class="text-[10px] text-slate-400">({{ formatUtc(voucher.createdAtUtc) }})</div>
                  </div>
                </div>
              </div>

              <!-- Amount Highlight -->
              <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span class="text-[11px] text-slate-500 uppercase block font-bold tracking-wider">Số tiền đã thu</span>
                <span class="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-0.5 block">
                  {{ voucher.amount | vndCurrency }}
                </span>
              </div>

              <div class="pt-2 border-t border-dashed border-slate-200 text-center space-y-1">
                <p class="text-[10px] text-slate-600 font-bold italic">
                  * Phiếu xác nhận thu tiền nội bộ, không phải hóa đơn VAT.
                </p>
                <p class="text-[10px] text-slate-400 italic">
                  Cảm ơn quý khách đã sử dụng dịch vụ của khách sạn!
                </p>
              </div>
            </div>

            <!-- Modal Footer Actions -->
            <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="printReceipt()"
                class="min-h-11 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <i class="pi pi-print text-xs"></i>
                <span>In phiếu thu</span>
              </button>
              <button
                type="button"
                (click)="closeReceiptModal()"
                class="min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      }

      @if (showContextSelector()) {
        <app-context-selector-dialog
          [visible]="showContextSelector()"
          (visibleChange)="showContextSelector.set($event)"
        />
      }
  `
})
export class PaymentsPage implements OnInit, OnDestroy {
  readonly i18n = inject(I18nService, { optional: true });
  readonly businessReference = businessReference;
  readonly authService = inject(AuthService);
  private readonly paymentService = inject(PaymentService);
  private readonly notificationService = inject(NotificationService, { optional: true });
  private readonly injector = inject(Injector);
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly invoicePrintModal = inject(InvoicePrintModalService, { optional: true });
  readonly showVnpay = environment.enableVnpay;
  private lastProcessedPaymentNotifId: string | null = null;

  private fallbackDestroyCallbacks: Array<() => void> = [];
  private isFallbackDestroyed = false;
  private readonly destroyRef = inject(DestroyRef, { optional: true }) ?? this.createFallbackDestroyRef();
  readonly catalog = new FolioCatalog(this.destroyRef);

  readonly showContextSelector = signal(false);
  openContextSelector(): void {
    this.showContextSelector.set(true);
  }

  readonly PaymentMethod = PaymentMethod;
  readonly PaymentStatus = PaymentStatus;
  readonly ReservationStatus = ReservationStatus;


  // Active Tab Signal: Cashier vs Refunds (D23)
  readonly activeTab = signal<'cashier' | 'refunds'>('cashier');
  readonly refundSearchCode = signal<string | null>(null);
  readonly refundAutoOpenTrigger = signal<number>(0);
  private queryParamsSub?: Subscription;

  // Context Signals
  readonly activePropertyId = computed(() => this.authService.activePropertyId());
  readonly activePropertyName = computed(() => this.authService.activePropertyName());
  readonly canReadPayments = () => this.authService.hasPermission('PAYMENTS', 1);
  readonly canMutateCashierShift = computed(() => this.authService.hasPermission('PAYMENTS', 4));
  readonly canApproveRefund = computed(() => this.authService.hasPermission('PAYMENTS', 16));
  readonly cashierDisplayName = computed(() => {
    const user = this.authService.currentUser;
    return user?.fullName || user?.email || 'Nhân viên Thu ngân';
  });

  // Live Cashier Shift State (Week 9)
  readonly activeCashierShift = signal<CashierShiftDto | null>(null);
  readonly cashierShiftHistory = signal<CashierShiftDto[]>([]);
  readonly historyList = new ListQueryService([
    { key: 'openedAtUtc', label: 'Mở ca' },
    { key: 'cashierName', label: 'Thu ngân' },
    { key: 'shiftCode', label: 'Mã ca' },
    { key: 'varianceVnd', label: 'Chênh lệch' },
  ]);
  readonly historyCount = signal(0);
  readonly historyError = signal<string | null>(null);
  readonly isLoadingCashierShift = signal<boolean>(false);
  readonly isSubmittingCashierShift = signal<boolean>(false);
  readonly cashierShiftError = signal<string | null>(null);
  readonly cashierShiftUnavailable = signal(true);
  private cashierShiftRequestId = 0;
  private cashierShiftCurrentSub?: Subscription;
  private cashierShiftHistorySub?: Subscription;
  private cashierShiftMutateSub?: Subscription;

  // Access Denied Persistent Latch State
  readonly isAccessDenied = signal<boolean>(false);
  readonly accessDeniedMessage = signal<string>('Bạn không có quyền xem thông tin thu ngân và giao dịch (PAYMENTS:Read). Vui lòng liên hệ quản trị viên.');

  // Stream 1: Summary State (Daily Revenue)
  summaryDate = getTodayVietnamDateString();
  summaryDateObj: Date = parseCalendarDate(getTodayVnDateString()) ?? new Date();
  readonly todayDate: Date = new Date();
  readonly summary = signal<PaymentSummaryViewDto | null>(null);
  readonly isLoadingSummary = signal<boolean>(false);
  readonly summaryError = signal<string | null>(null);
  private summaryRequestId = 0;
  private summarySub?: Subscription;

  readonly isMobile = signal<boolean>(typeof window !== 'undefined' && window.innerWidth < 768);
  private readonly vndPipe = new VndCurrencyPipe();

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined') {
      this.isMobile.set(window.innerWidth < 768);
    }
  }

  // Stream 1B: Shift Report State (Cashier Shift Audit)
  shiftDate = getTodayVietnamDateString();
  shiftDateObj: Date = parseCalendarDate(getTodayVnDateString()) ?? new Date();
  readonly selectedShiftType = signal<ShiftType>(ShiftType.Morning);
  readonly ShiftType = ShiftType;
  readonly SHIFT_TYPE_LABELS = SHIFT_TYPE_LABELS;
  readonly shiftReport = signal<ShiftReportViewDto | null>(null);
  readonly isLoadingShiftReport = signal<boolean>(false);
  readonly shiftReportError = signal<string | null>(null);
  private shiftReportRequestId = 0;
  private shiftReportSub?: Subscription;

  // Stream 2: Payments List State
  filterDateFrom = '';
  filterDateTo = '';
  filterDateFromObj: Date | null = null;
  filterDateToObj: Date | null = null;
  filterMethod: number | null = null;
  filterStatus: number | null = null;
  readonly list = new ListQueryService([
    { key: 'createdAtUtc', label: 'Ngày tạo' },
    { key: 'transactionRef', label: 'Mã tham chiếu' },
    { key: 'amount', label: 'Số tiền' },
    { key: 'method', label: 'Phương thức' },
    { key: 'status', label: 'Trạng thái' },
  ]);
  readonly currentPage = this.list.page;
  readonly pageSize = this.list.pageSize;
  readonly totalCount = signal<number>(0);
  readonly payments = signal<PaymentDto[]>([]);
  readonly isLoadingPayments = signal<boolean>(false);
  readonly paymentsError = signal<string | null>(null);
  private paymentsRequestId = 0;
  private paymentsSub?: Subscription;
  private authSub?: Subscription;
  private filterDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  readonly totalPages = computed(() => {
    const total = this.totalCount();
    const size = this.pageSize();
    return Math.max(1, Math.ceil(total / size));
  });

  // Folio & Cashier Collection State
  private searchQuery = '';
  get searchReservationId(): string { return this.searchQuery; }
  set searchReservationId(value: string) {
    if (this.searchQuery.trim() !== value.trim()) {
      this.clearFolioSelection();
    }
    this.searchQuery = value;
  }

  private clearFolioSelection(): void {
    this.reservationLookupSub?.unsubscribe();
    this.folioSub?.unsubscribe();
    this.addFolioItemSub?.unsubscribe();
    this.isAddingFolioItem.set(false);
    this.showAddFolioItemForm.set(false);
    this.resetAddFolioItemForm();
    this.isLoadingFolio.set(false);
    this.folio.set(null);
    this.folioError.set(null);
    this.adjustingLine.set(null);
    this.receiptVoucher.set(null);
    this.paymentAmount = 0;
    this.paymentTransactionRef = '';
    this.isBankTransferConfirmed.set(false);
    this.isDepositPayment.set(false);
    this.resetCashierVietQrState();
  }

  readonly folio = signal<FolioDto | null>(null);
  readonly isLoadingFolio = signal<boolean>(false);
  readonly folioError = signal<string | null>(null);
  paymentAmount: number = 0;
  readonly paymentMethod = signal<PaymentMethod>(PaymentMethod.Cash);
  paymentTransactionRef = '';
  readonly isBankTransferConfirmed = signal<boolean>(false);
  readonly isDepositPayment = signal<boolean>(false);
  readonly isSubmittingPayment = signal<boolean>(false);
  readonly cashierVietQr = signal<VietQrResultDto | null>(null);
  readonly isLoadingCashierVietQr = signal<boolean>(false);
  readonly cashierVietQrError = signal<string | null>(null);
  readonly cashierVietQrUnconfigured = signal<boolean>(false);
  readonly copiedCashierQrField = signal<'account' | 'memo' | null>(null);
  readonly receiptVoucher = signal<{
    paymentId: string;
    reservationId: string;
    guestName: string;
    amount: number;
    methodName: string;
    transactionRef?: string;
    createdAtUtc: string;
  } | null>(null);
  readonly recentReservations = signal<ReservationDto[]>([]);
  readonly showAddFolioItemForm = signal<boolean>(false);
  readonly isAddingFolioItem = signal<boolean>(false);
  readonly folioItemError = signal<string | null>(null);
  readonly folioItemCategory = signal<string>('Surcharge');
  folioItemDescription = '';
  folioItemQuantity = 1;
  folioItemUnitPrice = 0;
  private selectedPreset: Readonly<ServiceCatalogItem> | null = null;
  get selectedPresetItemCode(): string | null {
    return this.selectedPreset?.code ?? null;
  }
  private folioSub?: Subscription;
  private submitPaymentSub?: Subscription;
  private addFolioItemSub?: Subscription;
  private recentReservationsSub?: Subscription;
  private reservationLookupSub?: Subscription;
  private cashierVietQrSub?: Subscription;
  private cashierVietQrRequestId = 0;
  private cashierQrCopyTimer: ReturnType<typeof setTimeout> | null = null;
  private activePaymentIntent: {
    key: string;
    reservationId: string;
    propertyId: string;
    amount: number;
    method: PaymentMethod;
    transactionRef?: string;
    isDeposit: boolean;
  } | null = null;

  constructor() {
    effect(() => {
      const propId = this.activePropertyId();
      const canRead = this.canReadPayments();
      untracked(() => {
        this.handlePropertyContextChange(propId, canRead);
      });
    });

    effect(() => {
      const method = this.paymentMethod();
      const activeFolio = this.folio();
      const propId = this.activePropertyId();
      untracked(() => {
        if (method === PaymentMethod.BankTransfer && activeFolio && propId && !this.isAccessDenied()) {
          this.loadCashierVietQr();
        } else {
          this.resetCashierVietQrState();
        }
      });
    });

    effect(() => {
      const notifs = this.notificationService?.notifications() ?? [];
      const activeFolio = this.folio();
      const latest = notifs[0];
      if (!latest || !activeFolio || this.isAccessDenied()) {
        return;
      }
      if (latest.id === this.lastProcessedPaymentNotifId) {
        return;
      }
      const isPaymentNotif =
        latest.type === 'BookingPaymentConfirmed' ||
        String(latest.type).toLowerCase().includes('payment');
      const matchesReservation =
        (latest.metadata?.reservationId && latest.metadata.reservationId === activeFolio.reservationId) ||
        (latest.metadata?.confirmationCode && latest.metadata.confirmationCode === activeFolio.confirmationCode) ||
        (activeFolio.confirmationCode && latest.message?.includes(activeFolio.confirmationCode));
      if (isPaymentNotif && (matchesReservation || (!latest.metadata?.reservationId && !latest.metadata?.confirmationCode))) {
        this.lastProcessedPaymentNotifId = latest.id;
        untracked(() => {
          this.loadFolio(activeFolio.reservationId);
          this.refreshCashierTotals();
        });
      }
    });

    if (this.authService.currentUser$) {
      this.authSub = this.authService.currentUser$
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          if (!this.canReadPayments()) {
            this.handleAccessDenied('Quyền truy cập thu ngân đã bị thu hồi (PAYMENTS:Read).');
          } else if (this.isAccessDenied()) {
            this.recoverAccess();
          }
          this.cdr?.markForCheck();
        });
    }
  }

  private createFallbackDestroyRef(): DestroyRef {
    const page = this;
    return {
      get destroyed(): boolean {
        return page.isFallbackDestroyed;
      },
      onDestroy: (callback: () => void) => {
        page.fallbackDestroyCallbacks.push(callback);
        return () => {
          page.fallbackDestroyCallbacks = page.fallbackDestroyCallbacks.filter(cb => cb !== callback);
        };
      }
    };
  }

  private resolveReservationService(): ReservationService | null {
    try {
      return this.injector.get(ReservationService, null);
    } catch {
      return null;
    }
  }

  private resolveCashierShiftService(): CashierShiftService | null {
    try {
      return this.injector.get(CashierShiftService, null);
    } catch {
      return null;
    }
  }

  private resolveAlertService(): AlertService | null {
    try {
      return this.injector.get(AlertService, null);
    } catch {
      return null;
    }
  }

  private cancelSummarySubscription(): void {
    if (this.summarySub && !this.summarySub.closed) {
      this.summarySub.unsubscribe();
      this.summarySub = undefined;
    }
  }

  private cancelPaymentsSubscription(): void {
    if (this.paymentsSub && !this.paymentsSub.closed) {
      this.paymentsSub.unsubscribe();
      this.paymentsSub = undefined;
    }
  }

  private cancelSubscriptions(): void {
    this.cancelSummarySubscription();
    this.cancelPaymentsSubscription();
    if (this.shiftReportSub && !this.shiftReportSub.closed) {
      this.shiftReportSub.unsubscribe();
      this.shiftReportSub = undefined;
    }
    if (this.folioSub && !this.folioSub.closed) {
      this.folioSub.unsubscribe();
      this.folioSub = undefined;
    }
    if (this.submitPaymentSub && !this.submitPaymentSub.closed) {
      this.submitPaymentSub.unsubscribe();
      this.submitPaymentSub = undefined;
    }
    if (this.addFolioItemSub && !this.addFolioItemSub.closed) {
      this.addFolioItemSub.unsubscribe();
      this.addFolioItemSub = undefined;
    }
    if (this.recentReservationsSub && !this.recentReservationsSub.closed) {
      this.recentReservationsSub.unsubscribe();
      this.recentReservationsSub = undefined;
    }
    if (this.reservationLookupSub && !this.reservationLookupSub.closed) {
      this.reservationLookupSub.unsubscribe();
      this.reservationLookupSub = undefined;
    }
    if (this.cashierVietQrSub && !this.cashierVietQrSub.closed) {
      this.cashierVietQrSub.unsubscribe();
      this.cashierVietQrSub = undefined;
    }
    if (this.cashierShiftCurrentSub && !this.cashierShiftCurrentSub.closed) {
      this.cashierShiftCurrentSub.unsubscribe();
      this.cashierShiftCurrentSub = undefined;
    }
    if (this.cashierShiftHistorySub && !this.cashierShiftHistorySub.closed) {
      this.cashierShiftHistorySub.unsubscribe();
      this.cashierShiftHistorySub = undefined;
    }
    if (this.cashierShiftMutateSub && !this.cashierShiftMutateSub.closed) {
      this.cashierShiftMutateSub.unsubscribe();
      this.cashierShiftMutateSub = undefined;
    }
  }

  /**
   * Xử lý tập trung khi bị từ chối quyền (403 Forbidden hoặc quyền bị thu hồi):
   * Khóa chốt access-denied dai dẳng (persistent latch), xóa sạch cả 2 luồng dữ liệu tài chính,
   * tăng request IDs, hủy bỏ mọi subscription đang chạy, và chặn hoàn toàn mọi nỗ lực nạp dữ liệu
   * cho đến khi có sự phục hồi thẩm quyền/ngữ cảnh chủ động (deliberate validated recovery).
   */
  handleAccessDenied(message: string = 'Bạn không có quyền truy cập dữ liệu thu ngân chi nhánh này (403 Forbidden).'): void {
    this.cancelSubscriptions();
    this.summaryRequestId++;
    this.paymentsRequestId++;
    this.shiftReportRequestId++;
    this.activePaymentIntent = null;
    this.isSubmittingPayment.set(false);

    this.isAccessDenied.set(true);
    this.accessDeniedMessage.set(message);

    this.summary.set(null);
    this.payments.set([]);
    this.shiftReport.set(null);
    this.totalCount.set(0);
    this.isLoadingSummary.set(false);
    this.isLoadingPayments.set(false);
    this.isLoadingShiftReport.set(false);

    this.summaryError.set(message);
    this.paymentsError.set(message);
    this.shiftReportError.set(message);

    this.adjustingLine.set(null);
    this.folio.set(null);
    this.folioError.set(null);
    this.showAddFolioItemForm.set(false);
    this.isAddingFolioItem.set(false);
    this.resetAddFolioItemForm();
    this.receiptVoucher.set(null);
    this.resetCashierVietQrState();
    this.cashierShiftRequestId++;
    this.activeCashierShift.set(null);
    this.historyList.page.set(1);
    this.historyCount.set(0);
    this.cashierShiftHistory.set([]);
    this.isLoadingCashierShift.set(false);
    this.isSubmittingCashierShift.set(false);
    this.cashierShiftError.set(message);
    this.cashierShiftUnavailable.set(true);
  }

  /**
   * Phục hồi quyền truy cập khi có xác nhận thẩm quyền hợp lệ mới.
   * Chỉ reset chốt access-denied khi canReadPayments() và activePropertyId() hợp lệ.
   */
  recoverAccess(): void {
    const propId = this.activePropertyId();
    if (!this.canReadPayments() || !propId) {
      return;
    }
    this.isAccessDenied.set(false);
    this.accessDeniedMessage.set('Bạn không có quyền xem thông tin thu ngân và giao dịch (PAYMENTS:Read). Vui lòng liên hệ quản trị viên.');
    this.summaryError.set(null);
    this.paymentsError.set(null);
    this.shiftReportError.set(null);
    this.loadSummary();
    if (this.isAccessDenied()) {
      return;
    }
    this.loadShiftReport();
    if (this.isAccessDenied()) {
      return;
    }
    this.loadPayments();
    this.loadCashierShiftData();
  }

  handlePropertyContextChange(propId: string | null, canRead: boolean = this.canReadPayments()): void {
    if (!canRead) {
      this.handleAccessDenied('Bạn không có quyền xem thông tin thu ngân (PAYMENTS:Read).');
      return;
    }

    // Reset chốt access-denied khi chuyển đổi cơ sở hoạt động hoặc tái xác thực thẩm quyền hợp lệ
    this.isAccessDenied.set(false);
    this.accessDeniedMessage.set('Bạn không có quyền xem thông tin thu ngân và giao dịch (PAYMENTS:Read). Vui lòng liên hệ quản trị viên.');

    // Hủy triệt để các subscription HTTP đang chạy
    this.cancelSubscriptions();

    // Stale-response rejection: Hủy request cũ bằng cách tăng ID
    this.summaryRequestId++;
    this.paymentsRequestId++;
    this.shiftReportRequestId++;
    this.activePaymentIntent = null;
    this.isSubmittingPayment.set(false);

    // Xóa sạch dữ liệu cũ
    this.summary.set(null);
    this.payments.set([]);
    this.shiftReport.set(null);
    this.totalCount.set(0);
    this.summaryError.set(null);
    this.paymentsError.set(null);
    this.shiftReportError.set(null);
    this.isLoadingShiftReport.set(false);
    this.list.setSearch('');
    this.refundSearchCode.set(null);
    this.adjustingLine.set(null);
    this.folio.set(null);
    this.folioError.set(null);
    this.showAddFolioItemForm.set(false);
    this.isAddingFolioItem.set(false);
    this.resetAddFolioItemForm();
    this.searchReservationId = '';
    this.recentReservations.set([]);
    this.receiptVoucher.set(null);
    this.isDepositPayment.set(false);
    this.resetCashierVietQrState();
    this.cashierShiftRequestId++;
    this.activeCashierShift.set(null);
    this.historyList.setSearch('');
    this.historyCount.set(0);
    this.historyError.set(null);
    this.cashierShiftHistory.set([]);
    this.cashierShiftUnavailable.set(true);
    this.cashierShiftError.set(null);
    this.isLoadingCashierShift.set(false);
    this.isSubmittingCashierShift.set(false);

    if (!propId) {
      this.isLoadingSummary.set(false);
      this.isLoadingPayments.set(false);
      this.isLoadingShiftReport.set(false);
      return;
    }

    // Tải dữ liệu cho chi nhánh mới: ngăn chặn loadPayments nếu loadSummary bị 403 đồng bộ
    this.loadSummary();
    if (this.isAccessDenied()) {
      return;
    }
    this.loadShiftReport();
    if (this.isAccessDenied()) {
      return;
    }
    this.loadPayments();
    this.loadRecentReservationsForFolio(propId);
    this.loadCashierShiftData();
  }

  private refreshCashierTotals(): void {
    this.loadSummary();
    this.loadPayments();
    this.loadShiftReport();
    this.loadCashierShiftData();
  }

  onRefundPaid(propertyId: string): void {
    if (!this.isCurrentCashierProperty(propertyId)) return;
    const reservationId = this.folio()?.reservationId;
    if (reservationId && !this.isSubmittingPayment()) this.loadFolio(reservationId);
    this.refreshCashierTotals();
  }

  private isCurrentCashierProperty(propertyId: string): boolean {
    return this.activePropertyId() === propertyId && this.canReadPayments() && !this.isAccessDenied();
  }

  private invalidateCashierShift(message: string): void {
    this.cashierShiftRequestId++;
    this.activeCashierShift.set(null);
    this.cashierShiftHistory.set([]);
    this.historyCount.set(0);
    this.isLoadingCashierShift.set(false);
    this.isSubmittingCashierShift.set(false);
    this.cashierShiftUnavailable.set(true);
    this.cashierShiftError.set(message);
  }

  loadCashierShiftData(): void {
    const shiftService = this.resolveCashierShiftService();
    const propId = this.activePropertyId();
    if (!propId || !this.isCurrentCashierProperty(propId) || this.isSubmittingCashierShift()) return;
    if (!shiftService) {
      this.invalidateCashierShift('Không thể kết nối dịch vụ ca thu ngân.');
      return;
    }

    const reqId = ++this.cashierShiftRequestId;
    const isCurrent = () => reqId === this.cashierShiftRequestId && this.isCurrentCashierProperty(propId);
    this.isLoadingCashierShift.set(true);
    this.cashierShiftError.set(null);
    this.cashierShiftHistory.set([]);
    this.cashierShiftCurrentSub?.unsubscribe();
    this.cashierShiftHistorySub?.unsubscribe();

    this.cashierShiftCurrentSub = shiftService.getCurrentShift().subscribe({
      next: (res) => {
        if (!isCurrent()) return;
        if (res.hasActiveShift && (!res.shift || res.shift.propertyId !== propId ||
            res.shift.status !== 'Open' || !Number.isFinite(res.shift.expectedCashVnd))) {
          this.invalidateCashierShift('Thông tin ca không khớp với chi nhánh hiện tại. Vui lòng tải lại.');
          return;
        }
        this.activeCashierShift.set(res.hasActiveShift ? res.shift : null);
        this.cashierShiftUnavailable.set(false);
        this.isLoadingCashierShift.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (!isCurrent()) return;
        if (err.status === 403) {
          this.handleAccessDenied();
          return;
        }
        this.invalidateCashierShift(err.error?.message || 'Không thể tải thông tin ca thu ngân hiện tại.');
      }
    });

    if (isCurrent()) this.loadShiftHistory();
  }

  loadShiftHistory(): void {
    const shiftService = this.resolveCashierShiftService();
    const propId = this.activePropertyId();
    if (!shiftService || !propId || !this.isCurrentCashierProperty(propId)) return;
    this.historyError.set(null);
    const reqId = this.cashierShiftRequestId;
    this.cashierShiftHistorySub?.unsubscribe();
    this.cashierShiftHistorySub = shiftService.getHistory(
      this.historyList.page(), this.historyList.pageSize(), this.historyList.options()
    ).subscribe({
      next: (res) => {
        if (reqId !== this.cashierShiftRequestId || !this.isCurrentCashierProperty(propId)) return;
        const items = (res.items ?? []).filter(item => item.propertyId === propId);
        this.cashierShiftHistory.set(items);
        this.historyCount.set(items.length === res.items?.length ? res.totalCount ?? items.length : items.length);
      },
      error: () => {
        // History is supplementary. Its failure never invalidates the current drawer.
        if (reqId !== this.cashierShiftRequestId || !this.isCurrentCashierProperty(propId)) return;
        this.historyCount.set(0);
        this.cashierShiftHistory.set([]);
        this.historyError.set('Không thể tải lịch sử ca thu ngân.');
      }
    });
  }

  private canSubmitShift(propertyId: string): boolean {
    return this.isCurrentCashierProperty(propertyId) && this.canMutateCashierShift() &&
      !this.isSubmittingPayment() && !this.isSubmittingCashierShift() &&
      !this.isLoadingCashierShift() && !this.cashierShiftUnavailable();
  }

  onOpenCashierShift(request: OpenCashierShiftRequest): void {
    const shiftService = this.resolveCashierShiftService();
    const propId = this.activePropertyId();
    if (!shiftService || !propId || !this.canSubmitShift(propId) || this.activeCashierShift()) return;

    this.isSubmittingCashierShift.set(true);
    this.cashierShiftError.set(null);
    this.cashierShiftMutateSub = shiftService.openShift(request).subscribe({
      next: (openedShift) => {
        if (!this.isCurrentCashierProperty(propId)) return;
        this.activeCashierShift.set(openedShift);
        this.isSubmittingCashierShift.set(false);
        this.loadCashierShiftData();
      },
      error: (err: HttpErrorResponse) => {
        if (!this.isCurrentCashierProperty(propId)) return;
        this.invalidateCashierShift(err.error?.message || 'Không thể xác nhận mở ca. Tải lại ca trước khi thử lại.');
      }
    });
  }

  onCloseCashierShift(request: CloseCashierShiftRequest): void {
    const shiftService = this.resolveCashierShiftService();
    const propId = this.activePropertyId();
    const current = this.activeCashierShift();
    if (!shiftService || !propId || !current || current.propertyId !== propId || !this.canSubmitShift(propId)) return;

    this.isSubmittingCashierShift.set(true);
    this.cashierShiftError.set(null);
    // Confirm the counted balance still belongs to the current drawer before writing.
    this.cashierShiftMutateSub = shiftService.getCurrentShift().pipe(
      take(1),
      switchMap(({ hasActiveShift, shift }) => {
        if (!this.isCurrentCashierProperty(propId)) return EMPTY;
        if (!hasActiveShift || !shift || shift.id !== current.id || shift.propertyId !== propId || shift.status !== 'Open') {
          this.invalidateCashierShift('Ca thu ngân đã thay đổi. Vui lòng tải lại trước khi chốt két.');
          return EMPTY;
        }
        if (shift.expectedCashVnd !== current.expectedCashVnd) {
          this.activeCashierShift.set(shift);
          this.isSubmittingCashierShift.set(false);
          this.cashierShiftError.set('Số tiền dự kiến đã thay đổi. Vui lòng kiểm đếm lại trước khi đóng ca.');
          return EMPTY;
        }
        return shiftService.closeShift(current.id, request);
      })
    ).subscribe({
      next: () => {
        if (!this.isCurrentCashierProperty(propId)) return;
        this.activeCashierShift.set(null);
        this.isSubmittingCashierShift.set(false);
        this.loadCashierShiftData();
      },
      error: (err: HttpErrorResponse) => {
        if (!this.isCurrentCashierProperty(propId)) return;
        this.invalidateCashierShift(err.error?.message || 'Không thể xác nhận đóng ca. Tải lại ca trước khi thử lại.');
      }
    });
  }

  loadShiftReport(): void {
    if (this.isAccessDenied()) return;
    const propId = this.activePropertyId();
    if (!this.canReadPayments() || !propId) {
      this.handleAccessDenied('Bạn không có quyền xem thông tin thu ngân (PAYMENTS:Read).');
      return;
    }

    const currentReqId = ++this.shiftReportRequestId;
    this.isLoadingShiftReport.set(true);
    this.shiftReportError.set(null);

    this.shiftReportSub?.unsubscribe();
    this.shiftReportSub = this.paymentService
      .getShiftReport(propId, this.shiftDate, this.selectedShiftType())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (report) => {
          if (currentReqId !== this.shiftReportRequestId || this.activePropertyId() !== propId || this.isAccessDenied()) return;
          this.shiftReport.set(report);
          this.isLoadingShiftReport.set(false);
          this.cdr?.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          if (currentReqId !== this.shiftReportRequestId) return;
          if (err?.status === 403) {
            this.handleAccessDenied('Bạn không có quyền truy cập báo cáo ca thu ngân chi nhánh này (403 Forbidden).');
          } else if (!this.isAccessDenied()) {
            this.isLoadingShiftReport.set(false);
            this.shiftReportError.set(err?.error?.message || 'Không thể tải báo cáo ca thu ngân.');
          }
          this.cdr?.markForCheck();
        }
      });
  }

  retryShiftReport(): void {
    if (this.isAccessDenied()) return;
    this.loadShiftReport();
  }

  onShiftDateObjChange(newDate: Date): void {
    if (!newDate) return;
    this.shiftDate = formatCalendarDate(newDate) || getTodayVietnamDateString();
    this.loadShiftReport();
  }

  selectShiftType(type: ShiftType): void {
    this.selectedShiftType.set(type);
    this.loadShiftReport();
  }

  getSummaryTotalRefunded(s: PaymentSummaryViewDto): number {
    return s.totalRefunded ?? 0;
  }

  getSummaryNetCollected(s: PaymentSummaryViewDto): number {
    return s.netCollected ?? (s.totalCollected - (s.totalRefunded ?? 0));
  }

  getShiftTotalRefunded(sr: ShiftReportViewDto): number {
    return sr.totalRefunded ?? 0;
  }

  getShiftNetCollected(sr: ShiftReportViewDto): number {
    return sr.netCollected ?? (sr.totalCollected - (sr.totalRefunded ?? 0));
  }

  isRefundTransaction(p: PaymentDto): boolean {
    if (p.amount < 0) return true;
    if (statusCode(p.status) === PaymentStatus.Refunded) return true;
    const statusName = (p.statusName || '').toLowerCase();
    if (statusName.includes('refund') || statusName.includes('hoàn')) return true;
    const txRef = (p.transactionRef || '').toUpperCase();
    if (txRef.includes('REFUND')) return true;
    return false;
  }

  absAmount(amount: number): number {
    return Math.abs(amount);
  }

  ngOnInit(): void {
    // Ngữ cảnh chi nhánh và quyền được kích hoạt tự động qua context effect
    if (this.route?.queryParams) {
      this.queryParamsSub = this.route.queryParams
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(params => {
          const tab = params['tab'];
          const code = params['code'] ? String(params['code']).trim() : '';
          const reservationId = params['reservationId'] ? String(params['reservationId']).trim() : '';

          if (tab === 'refunds') {
            this.activeTab.set('refunds');
            if (code || reservationId) {
              this.refundSearchCode.set(code || reservationId);
              this.refundAutoOpenTrigger.update(v => v + 1);
            }
          } else if (tab === 'cashier') {
            this.activeTab.set('cashier');
            if (reservationId) {
              setTimeout(() => {
                this.inspectReservationFolio(reservationId);
              }, 50);
            }
          }
          this.cdr?.markForCheck();
        });
    }
  }

  ngOnDestroy(): void {
    // Hủy triệt để các subscription HTTP đang chạy và subscription auth
    this.cancelSubscriptions();
    if (this.queryParamsSub && !this.queryParamsSub.closed) {
      this.queryParamsSub.unsubscribe();
    }
    if (this.authSub && !this.authSub.closed) {
      this.authSub.unsubscribe();
    }
    if (this.filterDebounceTimer) {
      clearTimeout(this.filterDebounceTimer);
      this.filterDebounceTimer = null;
    }
    if (this.cashierQrCopyTimer) {
      clearTimeout(this.cashierQrCopyTimer);
      this.cashierQrCopyTimer = null;
    }
    this.summaryRequestId++;
    this.paymentsRequestId++;
    this.isFallbackDestroyed = true;
    const callbacks = this.fallbackDestroyCallbacks.splice(0);
    callbacks.forEach(cb => cb());
  }

  /**
   * Gọi API tải dữ liệu Luồng 1 (Tổng kết thực thu trong ngày - VN UTC+7)
   */
  loadSummary(): void {
    if (this.isAccessDenied()) {
      return;
    }
    const propId = this.activePropertyId();
    if (!this.canReadPayments() || !propId) {
      this.handleAccessDenied('Bạn không có quyền xem thông tin thu ngân (PAYMENTS:Read).');
      return;
    }

    this.cancelSummarySubscription();
    const currentReqId = ++this.summaryRequestId;
    this.isLoadingSummary.set(true);
    this.summaryError.set(null);

    this.summarySub = this.paymentService
      .getPaymentSummary(propId, this.summaryDate || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          // Stale response rejection
          if (currentReqId !== this.summaryRequestId) return;
          // Kiểm tra lại ngữ cảnh và quyền tại thời điểm nhận phản hồi
          if (this.isAccessDenied() || !this.canReadPayments() || this.activePropertyId() !== propId) {
            this.handleAccessDenied();
            return;
          }
          this.summary.set(data);
          this.isLoadingSummary.set(false);
          this.cdr?.markForCheck();
        },
        error: (err) => {
          // Stale response rejection
          if (currentReqId !== this.summaryRequestId) return;
          if (err?.status === 403) {
            this.handleAccessDenied('Bạn không có quyền truy cập dữ liệu thu ngân chi nhánh này (403 Forbidden).');
          } else if (!this.isAccessDenied()) {
            // Lỗi thông thường (500, network error) duy trì tính độc lập của luồng
            this.isLoadingSummary.set(false);
            this.summaryError.set(err?.error?.message || 'Không thể tải tổng kết thực thu trong ngày.');
          }
          this.cdr?.markForCheck();
        }
      });
  }

  retrySummary(): void {
    if (this.isAccessDenied()) return;
    this.loadSummary();
  }

  onSummaryDateChange(): void {
    if (this.isAccessDenied()) return;
    this.loadSummary();
  }

  /**
   * Gọi API tải dữ liệu Luồng 2 (Nhật ký Giao dịch - UTC)
   */
  loadPayments(): void {
    if (this.isAccessDenied()) {
      return;
    }
    const propId = this.activePropertyId();
    if (!this.canReadPayments() || !propId) {
      this.handleAccessDenied('Bạn không có quyền xem thông tin thu ngân (PAYMENTS:Read).');
      return;
    }

    this.cancelPaymentsSubscription();
    const currentReqId = ++this.paymentsRequestId;
    if (this.filterDateFrom && this.filterDateTo && this.filterDateFrom > this.filterDateTo) {
      this.payments.set([]);
      this.totalCount.set(0);
      this.isLoadingPayments.set(false);
      this.paymentsError.set('Ngày bắt đầu không được sau ngày kết thúc.');
      return;
    }
    this.isLoadingPayments.set(true);
    this.paymentsError.set(null);

    const filter: GetPaymentsFilter = {
      propertyId: propId,
      ...this.list.params()
    };

    if (this.filterDateFrom) filter.dateFrom = this.filterDateFrom;
    if (this.filterDateTo) filter.dateTo = this.filterDateTo;
    if (this.filterMethod !== null) filter.method = this.filterMethod;
    if (this.filterStatus !== null) filter.status = this.filterStatus;

    this.paymentsSub = this.paymentService
      .getPayments(filter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          // Stale response rejection
          if (currentReqId !== this.paymentsRequestId) return;
          // Kiểm tra lại ngữ cảnh và quyền tại thời điểm nhận phản hồi
          if (this.isAccessDenied() || !this.canReadPayments() || this.activePropertyId() !== propId) {
            this.handleAccessDenied();
            return;
          }
          this.payments.set(res.items || []);
          this.totalCount.set(res.totalCount || 0);
          this.isLoadingPayments.set(false);
          this.cdr?.markForCheck();
        },
        error: (err) => {
          // Stale response rejection
          if (currentReqId !== this.paymentsRequestId) return;
          if (err?.status === 403) {
            this.handleAccessDenied('Bạn không có quyền truy cập nhật ký giao dịch chi nhánh này (403 Forbidden).');
          } else if (!this.isAccessDenied()) {
            // Lỗi thông thường (500, network error) duy trì tính độc lập của luồng
            this.isLoadingPayments.set(false);
            this.paymentsError.set(err?.error?.message || 'Không thể tải danh sách giao dịch thanh toán.');
          }
          this.cdr?.markForCheck();
        }
      });
  }

  retryPayments(): void {
    if (this.isAccessDenied()) return;
    this.loadPayments();
  }

  onFilterChange(): void {
    if (this.isAccessDenied()) return;
    this.currentPage.set(1);
    // P-8: Debounce filter changes to avoid API flooding
    if (this.filterDebounceTimer) {
      clearTimeout(this.filterDebounceTimer);
    }
    this.filterDebounceTimer = setTimeout(() => {
      this.loadPayments();
      this.filterDebounceTimer = null;
    }, 300);
  }

  resetFilters(): void {
    if (this.isAccessDenied()) return;
    if (this.filterDebounceTimer) {
      clearTimeout(this.filterDebounceTimer);
      this.filterDebounceTimer = null;
    }
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.filterDateFromObj = null;
    this.filterDateToObj = null;
    this.list.setSearch('');
    this.filterMethod = null;
    this.filterStatus = null;
    this.list.setSort(null);
    this.loadPayments();
  }

  onPageChange(page: number): void {
    if (this.isAccessDenied()) return;
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadPayments();
  }

  /** P-3: Handle page size change from shared PaginationComponent */
  onPageSizeChange(newSize: number): void {
    if (this.isAccessDenied()) return;
    this.list.resize(newSize);
    this.loadPayments();
  }

  /** P-1: Convert PrimeNG DatePicker Date object to YYYY-MM-DD string for summary API */
  onSummaryDateObjChange(date: Date | null): void {
    this.summaryDate = formatCalendarDate(date) || getTodayVietnamDateString();
    this.onSummaryDateChange();
  }

  /** P-2: Convert filter DatePicker dates to YYYY-MM-DD strings */
  onFilterDateFromChange(date: Date | null): void {
    this.filterDateFrom = formatCalendarDate(date);
    this.onFilterChange();
  }

  onFilterDateToChange(date: Date | null): void {
    this.filterDateTo = formatCalendarDate(date);
    this.onFilterChange();
  }

  formatUtc(isoString: string | null | undefined): string {
    return formatUtcDateTimeString(isoString);
  }

  getMethodLabel(method: number): string {
    return methodLabel(method, this.i18n);
  }

  getStatusLabel(status: number): string {
    return statusLabel(status, this.i18n);
  }

  getMethodBadgeClass(method: number): string {
    switch (methodCode(method)) {
      case PaymentMethod.Cash:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800';
      case PaymentMethod.BankTransfer:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800';
      case PaymentMethod.CreditCard:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800';
      case PaymentMethod.VNPay:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800';
      default:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-800';
    }
  }

  getStatusBadgeClass(status: number): string {
    switch (statusCode(status)) {
      case PaymentStatus.Completed:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800';
      case PaymentStatus.Pending:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800';
      case PaymentStatus.Failed:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800';
      case PaymentStatus.Expired:
      case PaymentStatus.Cancelled:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700';
      case PaymentStatus.Refunded:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800';
      default:
        return 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700';
    }
  }

  // =========================================================================
  // FOLIO & CASHIER COLLECTION METHODS
  // =========================================================================

  private loadRecentReservationsForFolio(propId: string): void {
    const reservationSvc = this.resolveReservationService();
    if (!reservationSvc || typeof reservationSvc.getReservations !== 'function') {
      return;
    }

    this.recentReservationsSub?.unsubscribe();
    this.recentReservationsSub = reservationSvc
      .getReservations({ propertyId: propId, page: 1, pageSize: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (paged) => {
          if (this.activePropertyId() !== propId || this.isAccessDenied()) return;
          this.recentReservations.set(paged?.items || []);
          this.cdr?.markForCheck();
        },
        error: () => {
          // Non-fatal suggestion cache failure
        }
      });
  }

  private findMatchingReservationId(query: string): string | null {
    const raw = query.trim();
    const lower = raw.toLowerCase();
    const roomClean = lower.replace(/^phòng\s*/i, '').replace(/^p\.?/i, '').trim();

    const reservationMatch = this.recentReservations().find(
      (r) =>
        r.id.toLowerCase() === lower ||
        (r.confirmationCode && r.confirmationCode.toLowerCase() === lower) ||
        (r.roomNumber && (r.roomNumber.toLowerCase() === lower || r.roomNumber.toLowerCase() === roomClean))
    );
    if (reservationMatch) {
      return reservationMatch.id;
    }

    const fromPayments = this.payments().find(
      (p) =>
        p.reservationId &&
        (p.reservationId.toLowerCase() === lower ||
          (businessReference(p.transactionRef)?.toLowerCase() === lower))
    );
    if (fromPayments?.reservationId) {
      return fromPayments.reservationId;
    }

    const fromShift = this.shiftReport()?.payments?.find(
      (p) =>
        p.reservationId &&
        (p.reservationId.toLowerCase() === lower ||
          (businessReference(p.transactionRef)?.toLowerCase() === lower))
    );
    return fromShift?.reservationId || null;
  }

  private isDirectReservationIdentifier(value: string): boolean {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidPattern.test(value);
  }

  private fetchFolioById(resId: string, propId: string): void {
    if (this.folio()?.reservationId !== resId) {
      if (this.addFolioItemSub && !this.addFolioItemSub.closed) {
        this.addFolioItemSub.unsubscribe();
        this.addFolioItemSub = undefined;
      }
      this.isAddingFolioItem.set(false);
      this.showAddFolioItemForm.set(false);
      this.resetAddFolioItemForm();
    }

    if (this.folioSub && !this.folioSub.closed) {
      this.folioSub.unsubscribe();
    }

    this.folioSub = this.paymentService
      .getFolio(resId, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (f) => {
          if (this.activePropertyId() !== propId || this.isAccessDenied()) return;
          this.isLoadingFolio.set(false);
          if (f.reservationId.toLowerCase() !== resId.toLowerCase()) {
            this.folioError.set('Bảng kê không khớp với đơn đã chọn. Vui lòng tra cứu lại.');
            return;
          }
          this.folio.set(f);
          if (f.remainingBalance > 0) {
            this.paymentAmount = f.remainingBalance;
          } else {
            this.paymentAmount = 0;
          }
          this.cdr?.markForCheck();
        },
        error: (err) => {
          this.isLoadingFolio.set(false);
          this.folioError.set(err?.error?.message || 'Không thể tra cứu thông tin hóa đơn Folio cho đơn đặt phòng này.');
          this.cdr?.markForCheck();
        }
      });
  }

  loadFolio(reservationId?: string): void {
    if (this.isAccessDenied() || this.isSubmittingPayment() || this.savingAdjustment() || this.isAddingFolioItem()) return;
    const propId = this.activePropertyId();
    const rawQuery = (reservationId || this.searchReservationId || '').trim();
    if (!propId || !rawQuery) return;

    // Refreshing the same order by ID must not dismiss its newly issued receipt.
    if (reservationId && this.folio()?.reservationId === rawQuery) {
      this.searchQuery = rawQuery;
    } else {
      this.searchReservationId = rawQuery;
    }
    this.reservationLookupSub?.unsubscribe();
    this.folioSub?.unsubscribe();
    this.resetCashierVietQrState();
    this.folio.set(null);
    this.isBankTransferConfirmed.set(false);
    this.isLoadingFolio.set(true);
    this.folioError.set(null);

    const localMatchedId = this.findMatchingReservationId(rawQuery);
    const resolvedDirectId = reservationId ? rawQuery : localMatchedId;

    if (resolvedDirectId) {
      if (this.activePaymentIntent && this.activePaymentIntent.reservationId !== resolvedDirectId) {
        this.activePaymentIntent = null;
      }
      this.fetchFolioById(resolvedDirectId, propId);
      return;
    }

    const reservationSvc = this.resolveReservationService();
    if (!this.isDirectReservationIdentifier(rawQuery) && reservationSvc && typeof reservationSvc.getReservations === 'function') {
      const normalizedSearch = rawQuery.replace(/^phòng\s*/i, '').replace(/^p\.?/i, '').trim() || rawQuery;
      this.reservationLookupSub?.unsubscribe();
      this.reservationLookupSub = reservationSvc
        .getReservations({ propertyId: propId, search: normalizedSearch, page: 1, pageSize: 20 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            if (this.activePropertyId() !== propId || this.isAccessDenied()) return;
            const list = res?.items || [];
            const lower = rawQuery.toLowerCase();
            const roomClean = normalizedSearch.toLowerCase();
            const matched =
              list.find((r) => r.confirmationCode?.toLowerCase() === lower) ||
              list.find((r) => r.roomNumber && (r.roomNumber.toLowerCase() === lower || r.roomNumber.toLowerCase() === roomClean)) ||
              list.find(r => r.id.toLowerCase() === lower);

            if (matched) {
              if (this.activePaymentIntent && this.activePaymentIntent.reservationId !== matched.id) {
                this.activePaymentIntent = null;
              }
              this.fetchFolioById(matched.id, propId);
            } else {
              this.isLoadingFolio.set(false);
              this.folioError.set(`Không tìm thấy đơn đặt phòng khớp với mã hoặc số phòng "${rawQuery}".`);
              this.cdr?.markForCheck();
            }
          },
          error: () => {
            this.fetchFolioById(rawQuery, propId);
          }
        });
      return;
    }

    if (this.activePaymentIntent && this.activePaymentIntent.reservationId !== rawQuery) {
      this.activePaymentIntent = null;
    }
    this.fetchFolioById(rawQuery, propId);
  }

  private updateServiceBalance(updated: FolioDto): void {
    const previous = this.folio();
    if (previous?.reservationId !== updated.reservationId) return;
    const partial = this.paymentAmount > 0 && this.paymentAmount < previous.remainingBalance &&
      this.paymentAmount <= updated.remainingBalance;
    this.onAmountEdited(partial ? this.paymentAmount : updated.remainingBalance);
    this.folio.set(updated);
  }

  onAmountEdited(amount: number | null): void {
    this.paymentAmount = Math.max(0, amount ?? 0);
    this.isBankTransferConfirmed.set(false);
    this.resetCashierVietQrState();
  }

  fillRemainingBalance(amount: number): void {
    this.onAmountEdited(amount);
    this.refreshTransferQr();
  }

  refreshTransferQr(): void {
    if (this.paymentMethod() === PaymentMethod.BankTransfer && this.folio()) {
      this.loadCashierVietQr();
    }
  }

  private resetCashierVietQrState(): void {
    this.cashierVietQrRequestId++;
    if (this.cashierVietQrSub && !this.cashierVietQrSub.closed) {
      this.cashierVietQrSub.unsubscribe();
      this.cashierVietQrSub = undefined;
    }
    this.cashierVietQr.set(null);
    this.isLoadingCashierVietQr.set(false);
    this.cashierVietQrError.set(null);
    this.cashierVietQrUnconfigured.set(false);
  }

  loadCashierVietQr(): void {
    const activeFolio = this.folio();
    const propId = this.activePropertyId();
    if (!activeFolio || !propId || this.isAccessDenied()) {
      this.resetCashierVietQrState();
      return;
    }

    const reqId = ++this.cashierVietQrRequestId;
    if (this.cashierVietQrSub && !this.cashierVietQrSub.closed) {
      this.cashierVietQrSub.unsubscribe();
      this.cashierVietQrSub = undefined;
    }

    if (typeof this.paymentService.generateVietQr !== 'function') {
      this.cashierVietQr.set(null);
      this.isLoadingCashierVietQr.set(false);
      this.cashierVietQrError.set(null);
      this.cashierVietQrUnconfigured.set(true);
      this.cdr?.markForCheck();
      return;
    }

    const qrAmount = Number(this.paymentAmount);
    if (!Number.isFinite(qrAmount) || qrAmount <= 0 || !(qrAmount <= activeFolio.remainingBalance)) {
      this.resetCashierVietQrState();
      this.cashierVietQrError.set('Số tiền tạo QR phải lớn hơn 0 và không vượt dư nợ còn lại.');
      return;
    }

    this.isLoadingCashierVietQr.set(true);
    this.cashierVietQrError.set(null);
    this.cashierVietQrUnconfigured.set(false);

    this.cashierVietQrSub = this.paymentService
      .generateVietQr(
        {
          amount: qrAmount,
          confirmationCode: activeFolio.confirmationCode,
          reservationId: activeFolio.reservationId,
          propertyId: propId
        },
        propId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: qr => {
          if (reqId !== this.cashierVietQrRequestId || this.activePropertyId() !== propId) return;
          if (this.folio() !== activeFolio || Number(this.paymentAmount) !== qrAmount ||
              (qr.confirmationCode && qr.confirmationCode.toLowerCase() !== activeFolio.confirmationCode.toLowerCase())) {
            this.resetCashierVietQrState();
            this.cashierVietQrError.set('Mã QR không khớp với đơn hiện tại. Vui lòng thử lại.');
            return;
          }
          this.cashierVietQr.set(qr);
          this.isLoadingCashierVietQr.set(false);
          this.cashierVietQrUnconfigured.set(false);
          this.cashierVietQrError.set(null);
          this.cdr?.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          if (reqId !== this.cashierVietQrRequestId) return;
          this.cashierVietQr.set(null);
          this.isLoadingCashierVietQr.set(false);
          const errCode = err?.error?.errorCode || err?.error?.code;
          if (err?.status === 422 || errCode === 'ERR_BANK_ACCOUNT_NOT_CONFIGURED') {
            this.cashierVietQrUnconfigured.set(true);
            this.cashierVietQrError.set(null);
          } else {
            this.cashierVietQrUnconfigured.set(false);
            this.cashierVietQrError.set(
              err?.error?.message || 'Không thể sinh mã VietQR lúc này. Vui lòng thử lại.'
            );
          }
          this.cdr?.markForCheck();
        }
      });
  }

  copyCashierQrField(value: string, field: 'account' | 'memo'): void {
    if (!value || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(value).then(() => {
      this.copiedCashierQrField.set(field);
      if (this.cashierQrCopyTimer) {
        clearTimeout(this.cashierQrCopyTimer);
      }
      this.cashierQrCopyTimer = setTimeout(() => {
        this.copiedCashierQrField.set(null);
        this.cashierQrCopyTimer = null;
        this.cdr?.markForCheck();
      }, 2000);
      this.cdr?.markForCheck();
    }).catch(() => {});
  }

  openPoliciesPage(event: Event): void {
    if (this.router) {
      event.preventDefault();
      void this.router.navigate(['/policies']);
    }
  }

  toggleBankTransferConfirmed(): void {
    this.isBankTransferConfirmed.update((val) => !val);
  }

  toggleDepositPayment(): void {
    this.isDepositPayment.update((val) => !val);
  }

  submitPayment(reservationId: string): void {
    if (this.savingAdjustment() || this.isAccessDenied() || this.isSubmittingPayment() || this.isSubmittingCashierShift()) return;
    const propId = this.activePropertyId();
    if (!propId) return;

    const amount = Number(this.paymentAmount);
    if (!amount || amount <= 0) {
      this.folioError.set('Vui lòng nhập số tiền thu hợp lệ lớn hơn 0.');
      return;
    }

    if (this.paymentMethod() === PaymentMethod.BankTransfer) {
      if (!this.isBankTransferConfirmed()) {
        if (!this.paymentTransactionRef.trim()) {
          this.folioError.set('Vui lòng nhập mã giao dịch ngân hàng hoặc tích xác nhận tiền đã vào tài khoản đối với hình thức Chuyển khoản.');
          return;
        }
        this.folioError.set('Thu ngân phải xác nhận tiền đã vào tài khoản ngân hàng chi nhánh trước khi ghi nhận.');
        return;
      }
      if (!this.paymentTransactionRef.trim()) {
        this.paymentTransactionRef = 'VIETQR-MANUAL';
      }
    }

    const currentFolio = this.folio();
    if (!currentFolio || currentFolio.reservationId !== reservationId || this.isAddingFolioItem() || this.isLoadingFolio()) return;
    if (!(amount <= currentFolio.remainingBalance)) {
      this.folioError.set(`Số tiền thanh toán (${this.vndPipe.transform(amount)}) vượt quá dư nợ còn lại (${this.vndPipe.transform(currentFolio.remainingBalance)}).`);
      return;
    }

    const cleanRef = this.paymentTransactionRef.trim() || undefined;
    const method = this.paymentMethod();
    const isDeposit = this.isDepositPayment();

    const isSameIntent = this.activePaymentIntent !== null &&
      this.activePaymentIntent.reservationId === reservationId &&
      this.activePaymentIntent.propertyId === propId &&
      this.activePaymentIntent.amount === amount &&
      this.activePaymentIntent.method === method &&
      (this.activePaymentIntent.transactionRef ?? undefined) === cleanRef &&
      this.activePaymentIntent.isDeposit === isDeposit;

    let idempotencyKey: string;
    if (isSameIntent && this.activePaymentIntent) {
      idempotencyKey = this.activePaymentIntent.key;
    } else {
      idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'pay-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
      this.activePaymentIntent = {
        key: idempotencyKey,
        reservationId,
        propertyId: propId,
        amount,
        method,
        transactionRef: cleanRef,
        isDeposit
      };
    }

    this.isSubmittingPayment.set(true);
    this.folioError.set(null);

    if (this.submitPaymentSub && !this.submitPaymentSub.closed) {
      this.submitPaymentSub.unsubscribe();
    }

    this.submitPaymentSub = this.paymentService
      .createPayment({
        reservationId,
        amount,
        method,
        transactionRef: cleanRef,
        idempotencyKey,
        isDeposit
      }, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (payment) => {
          this.isSubmittingPayment.set(false);
          this.activePaymentIntent = null;
          if (!this.isCurrentCashierProperty(propId)) return;
          if (this.folio()?.reservationId !== reservationId) {
            this.refreshCashierTotals();
            return;
          }

          const activeFolio = this.folio();
          const guestName = activeFolio?.guestName || 'Khách hàng';

          // Trigger Receipt Voucher Modal
          this.receiptVoucher.set({
            paymentId: payment.id,
            reservationId: payment.reservationId || reservationId,
            guestName,
            amount: payment.amount,
            methodName: this.getMethodLabel(payment.method),
            transactionRef: businessReference(payment.transactionRef) ?? undefined,
            createdAtUtc: payment.createdAtUtc
          });

          // Reset payment form fields
          this.paymentAmount = 0;
          this.paymentTransactionRef = '';
          this.isBankTransferConfirmed.set(false);
          this.isDepositPayment.set(false);

          // Refresh Folio and all data streams independently (preserving shiftDate and shiftType)
          this.loadFolio(reservationId);
          this.refreshCashierTotals();
          this.cdr?.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmittingPayment.set(false);
          const status = err?.status;
          const code = err?.error?.code;

          const isDefinitiveBusinessError = status === 400 || status === 404 || status === 422 ||
            (status === 409 && (code === 'ERR_FOLIO_ALREADY_PAID' || code === 'ERR_RESERVATION_CANCELLED' || code === 'ERR_RESERVATION_SETTLED' || code === 'ERR_IDEMPOTENCY_PAYLOAD_MISMATCH'));

          if (isDefinitiveBusinessError) {
            this.activePaymentIntent = null;
          } else if (this.isCurrentCashierProperty(propId)) {
            // An interrupted response does not say whether the payment was committed.
            this.loadCashierShiftData();
          }

          this.folioError.set(err?.error?.message || 'Giao dịch thu tiền thất bại. Vui lòng kiểm tra lại thông tin.');
          this.cdr?.markForCheck();
        }
      });
  }

  inspectReservationFolio(resId: string): void {
    if (this.isSubmittingPayment() || this.isAddingFolioItem() || this.savingAdjustment()) return;
    this.loadFolio(resId);
    if (typeof document !== 'undefined') {
      const el = document.getElementById('folio-section');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  printReceipt(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  openPrintInvoice(reservationId: string): void {
    if (!reservationId || this.folio()?.reservationId !== reservationId) return;
    if (this.invoicePrintModal) {
      this.invoicePrintModal.open(reservationId);
    } else if (this.router) {
      void this.router.navigate(['/print/invoice', reservationId]);
    }
  }

  closeReceiptModal(): void {
    this.receiptVoucher.set(null);
  }

  readonly adjustingLine = signal<SaleLine | null>(null);
  readonly savingAdjustment = signal(false);
  readonly adjustmentError = signal('');
  saleReason = '';
  saleDiscount: number | null = null;
  voidSale = false;

  canAdjust(f: FolioDto, item: SaleLine): boolean {
    const status = String(f.status).toLowerCase();
    return !!item.folioLineId && !item.isVoided && !item.discountAmount && item.amount > 0 &&
      f.remainingBalance > 0 && ['checkedin', 'confirmed', String(ReservationStatus.CheckedIn), String(ReservationStatus.Confirmed)].includes(status) &&
      !!this.activePropertyId() && !this.isAccessDenied() && !this.isLoadingFolio() &&
      !this.isAddingFolioItem() && !this.isSubmittingPayment() &&
      ['Manager', 'Owner'].includes(this.authService.activeStaffRole ?? '') &&
      this.authService.hasPermission('RESERVATIONS', 1) && this.authService.hasPermission('RESERVATIONS', 4) &&
      this.authService.hasPermission('PAYMENTS', 4);
  }

  openAdjustment(item: SaleLine, voidSale: boolean): void {
    if (this.savingAdjustment()) return;
    this.adjustingLine.set(item);
    this.voidSale = voidSale;
    this.saleReason = '';
    this.saleDiscount = null;
    this.adjustmentError.set('');
  }

  submitAdjustment(f: FolioDto, item: SaleLine): void {
    if (this.savingAdjustment() || this.adjustingLine() !== item || !item.folioLineId ||
        this.folio() !== f || !f.breakdown?.includes(item) || !this.canAdjust(f, item)) return;
    const reason = this.saleReason.trim();
    const discountAmount = this.voidSale ? 0 : this.saleDiscount ?? 0;
    if (!reason || reason.length > 250) return this.adjustmentError.set('Nhập lý do tối đa 250 ký tự.');
    if (!this.voidSale && (!Number.isSafeInteger(discountAmount) || discountAmount <= 0 || discountAmount >= item.amount))
      return this.adjustmentError.set('Tiền giảm phải là số nguyên dương nhỏ hơn giá trị dòng.');
    if ((this.voidSale ? item.amount : discountAmount) > f.remainingBalance)
      return this.adjustmentError.set('Khoản điều chỉnh vượt số tiền còn phải thu.');
    const service = this.resolveReservationService();
    if (!service) return this.adjustmentError.set('Chưa kết nối được dịch vụ đặt phòng.');
    const branch = this.activePropertyId();
    this.savingAdjustment.set(true);
    this.adjustmentError.set('');
    service.adjustFolioItem(f.reservationId, item.folioLineId, { reason, discountAmount, void: this.voidSale })
      .pipe(takeUntilDestroyed(this.destroyRef), finishAdjustment(() => this.savingAdjustment.set(false)))
      .subscribe({
        next: updated => {
          if (branch !== this.activePropertyId() || this.isAccessDenied()) return;
          this.catalog.load();
          if (this.folio() !== f) {
            if (this.folio()?.reservationId === f.reservationId) this.loadFolio(f.reservationId);
            return;
          }
          this.adjustingLine.set(null);
          this.updateServiceBalance(updated);
          this.resolveAlertService()?.toastSuccess('Đã điều chỉnh dịch vụ.');
        },
        error: err => {
          if (branch === this.activePropertyId() && this.folio() === f)
            this.adjustmentError.set(err?.error?.message || 'Không thể điều chỉnh dịch vụ. Vui lòng tải lại hóa đơn.');
        }
      });
  }

  canAddFolioItem(folio: FolioDto | null): boolean {
    if (!folio) return false;
    const raw = folio.status as ReservationStatus | string | number;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      return (
        normalized !== 'cancelled' &&
        normalized !== 'checkedout' &&
        normalized !== String(ReservationStatus.Cancelled) &&
        normalized !== String(ReservationStatus.CheckedOut)
      );
    }
    return raw !== ReservationStatus.Cancelled && raw !== ReservationStatus.CheckedOut;
  }

  toggleAddFolioItemForm(): void {
    const nextOpen = !this.showAddFolioItemForm();
    this.showAddFolioItemForm.set(nextOpen);
    this.folioItemError.set(null);
    if (nextOpen) this.catalog.load();
    if (!nextOpen) {
      this.resetAddFolioItemForm();
    }
  }

  applyFolioItemPreset(preset: ServiceCatalogItem): void {
    if (!this.catalog.items().includes(preset)) return;
    this.selectedPreset = { ...preset };
    this.folioItemDescription = preset.name;
    this.folioItemCategory.set(preset.category);
    this.folioItemQuantity = 1;
    this.folioItemUnitPrice = preset.unitPrice;
    this.folioItemError.set(null);
  }

  onFolioItemFieldEdited(): void {
    this.selectedPreset = null;
  }

  onFolioItemCategoryChange(category: FolioItemCategory): void {
    this.folioItemCategory.set(category);
    this.selectedPreset = null;
  }

  private resetAddFolioItemForm(): void {
    this.selectedPreset = null;
    this.folioItemDescription = '';
    this.folioItemCategory.set('Surcharge');
    this.folioItemQuantity = 1;
    this.folioItemUnitPrice = 0;
    this.folioItemError.set(null);
  }

  submitAddFolioItem(reservationId: string): void {
    if (this.savingAdjustment() || this.isAccessDenied() || this.isAddingFolioItem()) return;
    const propId = this.activePropertyId();
    if (!propId) return;

    const activeFolio = this.folio();
    if (!activeFolio || activeFolio.reservationId !== reservationId || this.isSubmittingPayment()) return;
    if (!this.canAddFolioItem(activeFolio)) {
      this.folioItemError.set('Không thể thêm phụ thu hoặc dịch vụ cho đơn đã hủy hoặc đã trả phòng.');
      return;
    }

    const preset = this.catalog.items().find(item => item.code === this.selectedPresetItemCode);
    const selected = this.selectedPreset;
    if (selected && (!preset || preset.id !== selected.id || preset.unitPrice !== selected.unitPrice ||
        preset.category !== selected.category || preset.name !== selected.name || preset.unit !== selected.unit)) {
      this.resetAddFolioItemForm();
      this.folioItemError.set('Dịch vụ đã thay đổi hoặc không còn sẵn bán. Vui lòng chọn lại dịch vụ.');
      return;
    }
    if (!preset && !this.catalog.canEnterFee()) {
      this.folioItemError.set('Vui lòng chọn dịch vụ của cơ sở hiện tại.');
      return;
    }
    const description = preset?.name ?? this.folioItemDescription.trim();
    if (!description) {
      this.folioItemError.set('Vui lòng nhập mô tả khoản phụ thu hoặc dịch vụ.');
      return;
    }

    const quantity = Number(this.folioItemQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      this.folioItemError.set('Số lượng phải lớn hơn hoặc bằng 1.');
      return;
    }

    const unitPrice = preset?.unitPrice ?? Number(this.folioItemUnitPrice);
    if (!preset && (!['Surcharge', 'Incidental'].includes(this.folioItemCategory()) || unitPrice <= 0)) {
      this.folioItemError.set('Chọn khoản phụ thu hoặc phí phát sinh và nhập đơn giá dương.');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      this.folioItemError.set('Đơn giá phải lớn hơn hoặc bằng 0.');
      return;
    }

    const reservationSvc = this.resolveReservationService();
    if (!reservationSvc || typeof reservationSvc.addFolioItem !== 'function') {
      this.folioItemError.set('Dịch vụ cập nhật Folio chưa sẵn sàng.');
      return;
    }

    const category = preset?.category ?? this.folioItemCategory();
    const generatedCode = `CASHIER-${category.toUpperCase()}`.slice(0, 50);
    const itemCode = (this.selectedPresetItemCode ?? generatedCode).slice(0, 50);

    const req: AddFolioItemRequest = {
      propertyId: propId,
      itemCode,
      description,
      quantity,
      unitPrice,
      category
    };

    this.isAddingFolioItem.set(true);
    this.folioItemError.set(null);

    if (this.addFolioItemSub && !this.addFolioItemSub.closed) {
      this.addFolioItemSub.unsubscribe();
    }

    this.addFolioItemSub = reservationSvc
      .addFolioItem(reservationId, req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedFolio) => {
          if (this.activePropertyId() !== propId || this.isAccessDenied()) {
            this.isAddingFolioItem.set(false);
            return;
          }
          this.isAddingFolioItem.set(false);
          if (this.folio()?.reservationId === reservationId) {
            this.updateServiceBalance(updatedFolio);
          }
          this.showAddFolioItemForm.set(false);
          this.resetAddFolioItemForm();

          const alertSvc = this.resolveAlertService();
          try {
            alertSvc?.toastSuccess(`Đã thêm "${description}" vào Folio.`);
          } catch {
            // Ignore toast errors in headless test environments
          }
          this.cdr?.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          if (this.activePropertyId() !== propId || this.isAccessDenied()) {
            this.isAddingFolioItem.set(false);
            return;
          }
          this.isAddingFolioItem.set(false);
          this.folioItemError.set(err?.error?.message || 'Không thể thêm khoản phụ thu hoặc dịch vụ vào Folio.');
          this.cdr?.markForCheck();
        }
      });
  }
}
