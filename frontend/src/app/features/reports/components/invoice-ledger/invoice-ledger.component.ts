import { A11yModule } from '@angular/cdk/a11y';
import { ListControlsComponent, ListSortHeaderComponent } from '../../../../shared/components/list-controls/list-controls.component';
import { ListQueryService } from '../../../../core/services/list-query.service';
import { Component, ChangeDetectionStrategy, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription, tap } from 'rxjs';
import { downloadBlob } from '../../../../core/utils/download-blob';
import { getTodayVnDateString, parseDateParts } from '../../../../core/utils/date-time.util';
import { AlertService } from '../../../../core/services/alert.service';
import { InvoicePrintModalService } from '../../../../core/services/invoice-print-modal.service';
import { InvoiceService } from '../../../../core/services/invoice.service';
import {
  InvoiceDetailDto,
  InvoiceListItemDto,
  InvoiceStatus,
  MonthlyArSummaryDto
} from '../../../../core/models/invoice.model';
import {
  BusinessDateTimePipe,
  EmptyStateComponent,
  PaginationComponent,
  StatusBadgeColor,
  StatusBadgeComponent,
  VndCurrencyPipe
} from '../../../../shared';
import { TranslatePipe } from '../../../../core/i18n';

/**
 * Displays the scoped Accounts Receivable KPI strip, filterable paginated invoice ledger,
 * and a slide-over detail drawer with line items, corporate VAT buyer metadata, and PDF actions.
 */
@Component({
  selector: 'app-invoice-ledger',
  standalone: true,
  imports: [
    ListSortHeaderComponent,
    ListControlsComponent,
    A11yModule,
    CommonModule,
    FormsModule,
    VndCurrencyPipe,
    BusinessDateTimePipe,
    PaginationComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" [attr.aria-label]="'reports.invoices.sectionAria' | t">
      <!-- Monthly Accounts Receivable Strip -->
      <div class="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
              {{ 'reports.invoices.arTitle' | t }}
            </h2>
            <p class="text-xs text-slate-600 dark:text-slate-400">
              {{ 'reports.invoices.arSubtitle' | t }}
            </p>
          </div>

          <div class="flex items-center gap-2">
            <label for="ar-month-picker" class="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {{ 'reports.invoices.billingMonthLabel' | t }}
            </label>
            <input
              id="ar-month-picker"
              type="month"
              [ngModel]="selectedMonthValue()"
              (ngModelChange)="onBillingMonthChange($event)"
              class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        @if (arError()) {
          <div
            role="alert"
            class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-800 dark:text-rose-200"
          >
            <span>{{ arError() }}</span>
            <button
              type="button"
              (click)="loadArSummary()"
              class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
            >
              {{ 'common.retry' | t }}
            </button>
          </div>
        } @else if (arSummary(); as summary) {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="rounded-xl border border-indigo-100 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-slate-800/70 p-4">
              <div class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {{ 'reports.invoices.totalInvoiced' | t }}
              </div>
              <div class="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {{ summary.totalInvoicedAmount | vndCurrency }}
              </div>
              <div class="mt-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {{ 'reports.invoices.issuedCount' | t: { count: summary.issuedInvoicesCount } }}
              </div>
            </div>

            <div class="rounded-xl border border-emerald-100 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-slate-800/70 p-4">
              <div class="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {{ 'reports.invoices.totalCollected' | t }}
              </div>
              <div class="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {{ summary.totalCollectedAmount | vndCurrency }}
              </div>
              <div class="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                Tỷ lệ thu: {{ collectionRatePercent() }}%
              </div>
            </div>

            <div class="rounded-xl border border-amber-100 dark:border-amber-500/30 bg-amber-50/40 dark:bg-slate-800/70 p-4">
              <div class="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Công nợ chưa thu
              </div>
              <div class="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {{ summary.totalOutstandingBalance | vndCurrency }}
              </div>
              <div class="mt-1 text-xs text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                {{ summary.unpaidInvoicesCount }} hóa đơn còn dư nợ
              </div>
            </div>

            <div class="rounded-xl border border-rose-100 dark:border-rose-500/30 bg-rose-50/40 dark:bg-slate-800/70 p-4">
              <div class="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Hóa đơn đã hủy
              </div>
              <div class="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {{ summary.voidedInvoicesCount }}
              </div>
              <div class="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Tháng {{ summary.month }}/{{ summary.year }} (loại trừ khỏi tổng phát hành)
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Ledger Filter & Table Card -->
      <div class="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div class="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
            <div class="relative flex-1 min-w-[220px] max-w-md">
              <i class="pi pi-search text-xs text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true"></i>
              <input
                type="search"
                [ngModel]="searchTerm()"
                (ngModelChange)="searchTerm.set($event)"
                (keyup.enter)="applyFilters()"
                placeholder="Tìm mã hóa đơn, tên khách hoặc mã đặt phòng..."
                aria-label="Tìm kiếm hóa đơn"
                class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <select
              [ngModel]="statusFilter()"
              (ngModelChange)="onStatusFilterChange($event)"
              aria-label="Lọc theo trạng thái hóa đơn"
              class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="Issued">Đã phát hành</option>
              <option value="Draft">Bản nháp</option>
              <option value="Voided">Đã hủy</option>
            </select>

            <button
              type="button"
              (click)="applyFilters()"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Lọc
            </button>

            @if (searchTerm() || statusFilter() || list.sortBy()) {
              <button
                type="button"
                (click)="resetFilters()"
                class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Xóa lọc
              </button>
            }
          </div>

          <div class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            @if (fromDate() && toDate()) {
              <span>Kỳ lọc: <strong>{{ fromDate() }}</strong> → <strong>{{ toDate() }}</strong></span>
            }
          </div>
        </div>

      <app-list-controls [list]="list" (changed)="loadInvoices()" />
        @if (listError()) {
          <div class="p-6" role="alert">
            <div class="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2 text-xs font-medium text-rose-800 dark:text-rose-200">
                <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
                <span>{{ listError() }}</span>
              </div>
              <button
                type="button"
                (click)="loadInvoices()"
                class="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          </div>
        } @else if (isLoadingList()) {
          <div class="p-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <i class="pi pi-spinner pi-spin text-xl text-emerald-600" aria-hidden="true"></i>
            <p>Đang tải sổ cái hóa đơn...</p>
          </div>
        } @else if (invoices().length === 0) {
          <app-empty-state
            icon="pi-file-edit"
            title="Chưa có hóa đơn phù hợp"
            description="Không tìm thấy chứng từ hóa đơn nào khớp với bộ lọc hoặc khoảng thời gian đang chọn."
            [actionLabel]="searchTerm() || statusFilter() || list.sortBy() ? 'Xóa bộ lọc' : undefined"
            (actionClick)="resetFilters()"
          />
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50/90 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <th [appListSort]="list" field="invoiceNumber" (changed)="loadInvoices()" class="py-0 px-5">Số hóa đơn</th>
                  <th [appListSort]="list" field="guestName" (changed)="loadInvoices()" class="py-0 px-4">Khách hàng / Booking</th>
                  <th [appListSort]="list" field="issuedAtUtc" (changed)="loadInvoices()" class="py-0 px-4">Ngày phát hành</th>
                  <th [appListSort]="list" field="grandTotal" (changed)="loadInvoices()" class="py-0 px-4 text-right">Tổng cộng</th>
                  <th class="py-3.5 px-4 text-right">Đã thu</th>
                  <th class="py-3.5 px-4 text-right">Còn nợ</th>
                  <th class="py-3.5 px-4 text-center">Trạng thái</th>
                  <th class="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                @for (inv of invoices(); track inv.id) {
                  <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td class="py-3.5 px-5 font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {{ inv.invoiceNumber }}
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-800 dark:text-slate-100">{{ inv.guestName }}</div>
                      <div class="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {{ inv.confirmationCode }}
                      </div>
                    </td>
                    <td class="py-3.5 px-4 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {{ inv.issuedAtUtc ? (inv.issuedAtUtc | businessDateTime) : '—' }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {{ inv.grandTotal | vndCurrency }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                      {{ inv.paidAmount | vndCurrency }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap"
                        [class]="inv.balance > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'">
                      {{ inv.balance | vndCurrency }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <app-status-badge
                        [status]="inv.status"
                        [customLabel]="getStatusLabel(inv.status)"
                        [color]="getStatusColor(inv.status)"
                      />
                    </td>
                    <td class="py-3.5 px-5 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="openInvoiceDetail(inv.id)"
                          class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          (click)="downloadPdf(inv.reservationId, inv.invoiceNumber)"
                          [disabled]="downloadingReservationId() === inv.reservationId"
                          title="Tải hóa đơn PDF"
                          aria-label="Tải hóa đơn PDF"
                          class="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <i class="pi pi-file-pdf" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="px-5 py-3 border-t border-slate-100 dark:border-slate-800">
            <app-pagination
              [page]="page()"
              [pageSize]="pageSize()"
              [totalCount]="totalCount()"
              (pageChange)="onPageChange($event)"
              (pageSizeChange)="onPageSizeChange($event)"
            />
          </div>
        }
      </div>

      <!-- Slide-over Detail Drawer -->
      @if (drawerOpen()) {
        <div
          class="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          (click)="closeDetailDrawer()"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-drawer-title"
            cdkTrapFocus
            [cdkTrapFocusAutoCapture]="true"
            (keydown.escape)="$event.stopPropagation(); closeDetailDrawer()"
            class="w-full max-w-2xl h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            (click)="$event.stopPropagation()"
          >
            <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 id="invoice-drawer-title" class="text-base font-bold text-slate-900 dark:text-slate-100">
                  Chi tiết Hóa đơn {{ selectedInvoice()?.invoiceNumber ?? '' }}
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Khoản mục thu phí, thông tin xuất VAT và lịch sử thanh toán
                </p>
              </div>
              <button
                type="button"
                (click)="closeDetailDrawer()"
                cdkFocusInitial
                aria-label="Đóng chi tiết hóa đơn"
                class="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
              >
                <i class="pi pi-times" aria-hidden="true"></i>
              </button>
            </div>

            <div class="flex-1 overflow-y-auto p-6 space-y-5">
              @if (detailError()) {
                <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center justify-between">
                  <span>{{ detailError() }}</span>
                  @if (selectedInvoiceId(); as id) {
                    <button
                      type="button"
                      (click)="openInvoiceDetail(id)"
                      class="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Thử lại
                    </button>
                  }
                </div>
              } @else if (isLoadingDetail()) {
                <div class="py-12 text-center text-xs text-slate-500 space-y-2">
                  <i class="pi pi-spinner pi-spin text-2xl text-emerald-600" aria-hidden="true"></i>
                  <p>Đang tải chi tiết chứng từ...</p>
                </div>
              } @else if (selectedInvoice(); as detail) {
                <!-- Header Metadata -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 border border-slate-200/70 dark:border-slate-700/70 text-xs">
                  <div>
                    <div class="text-slate-500 dark:text-slate-400">Khách lưu trú</div>
                    <div class="font-bold text-slate-900 dark:text-slate-100 mt-0.5">{{ detail.guestName }}</div>
                    <div class="font-mono text-slate-600 dark:text-slate-300 mt-0.5">Mã đặt phòng: {{ detail.confirmationCode }}</div>
                  </div>
                  <div class="sm:text-right space-y-1">
                    <app-status-badge
                      [status]="detail.status"
                      [customLabel]="getStatusLabel(detail.status)"
                      [color]="getStatusColor(detail.status)"
                    />
                    <div class="text-slate-500 dark:text-slate-400 tabular-nums">
                      Phát hành: {{ detail.issuedAtUtc ? (detail.issuedAtUtc | businessDateTime) : 'Chưa phát hành' }}
                    </div>
                  </div>
                </div>

                <!-- Corporate Buyer Info -->
                @if (detail.buyerCompanyName || detail.buyerTaxCode) {
                  <div class="rounded-xl border border-indigo-100 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 text-xs space-y-1">
                    <div class="font-bold text-indigo-800 dark:text-indigo-300">Thông tin xuất hóa đơn VAT / Doanh nghiệp</div>
                    @if (detail.buyerCompanyName) {
                      <div class="font-semibold text-slate-900 dark:text-slate-100">{{ detail.buyerCompanyName }}</div>
                    }
                    @if (detail.buyerTaxCode) {
                      <div class="font-mono text-slate-700 dark:text-slate-300">MST: {{ detail.buyerTaxCode }}</div>
                    }
                    @if (detail.buyerAddress) {
                      <div class="text-slate-600 dark:text-slate-400">{{ detail.buyerAddress }}</div>
                    }
                    @if (detail.buyerEmail) {
                      <div class="text-slate-600 dark:text-slate-400">Email nhận HĐĐT: {{ detail.buyerEmail }}</div>
                    }
                  </div>
                }

                <!-- Line Items -->
                <div>
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Chi tiết khoản mục ({{ detail.items.length }})
                  </h4>
                  <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <table class="w-full text-left border-collapse text-xs">
                      <thead class="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <tr>
                          <th class="py-2.5 px-3">Diễn giải</th>
                          <th class="py-2.5 px-3 text-center">SL</th>
                          <th class="py-2.5 px-3 text-right">Đơn giá</th>
                          <th class="py-2.5 px-3 text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        @for (line of detail.items; track line.id) {
                          <tr>
                            <td class="py-2.5 px-3">
                              <div class="font-medium text-slate-800 dark:text-slate-100">{{ line.description }}</div>
                              <div class="text-[11px] font-mono text-slate-400">{{ line.itemCode }}</div>
                            </td>
                            <td class="py-2.5 px-3 text-center tabular-nums">{{ line.quantity }}</td>
                            <td class="py-2.5 px-3 text-right font-mono tabular-nums">{{ line.unitPrice | vndCurrency }}</td>
                            <td class="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{{ line.amount | vndCurrency }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Totals -->
                <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5 text-xs">
                  <div class="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Tạm tính</span>
                    <span class="font-mono tabular-nums">{{ detail.subtotal | vndCurrency }}</span>
                  </div>
                  @if (detail.taxAmount > 0) {
                    <div class="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Thuế VAT</span>
                      <span class="font-mono tabular-nums">{{ detail.taxAmount | vndCurrency }}</span>
                    </div>
                  }
                  @if (detail.serviceFeeAmount > 0) {
                    <div class="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Phí dịch vụ</span>
                      <span class="font-mono tabular-nums">{{ detail.serviceFeeAmount | vndCurrency }}</span>
                    </div>
                  }
                  @if (detail.discountAmount > 0) {
                    <div class="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Giảm trừ / Điểm thưởng</span>
                      <span class="font-mono tabular-nums">-{{ detail.discountAmount | vndCurrency }}</span>
                    </div>
                  }
                  <div class="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    <span>Tổng thanh toán</span>
                    <span class="font-mono tabular-nums">{{ detail.grandTotal | vndCurrency }}</span>
                  </div>
                  <div class="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>Đã thu</span>
                    <span class="font-mono tabular-nums">{{ detail.paidAmount | vndCurrency }}</span>
                  </div>
                  <div class="flex justify-between font-bold" [class]="detail.balance > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300'">
                    <span>Còn phải thu</span>
                    <span class="font-mono tabular-nums">{{ detail.balance | vndCurrency }}</span>
                  </div>
                </div>

                <!-- Payment History -->
                <div>
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Lịch sử giao dịch thu ngân ({{ detail.payments.length }})
                  </h4>
                  @if (detail.payments.length === 0) {
                    <p class="text-xs text-slate-500 dark:text-slate-400 italic">Chưa ghi nhận giao dịch thanh toán.</p>
                  } @else {
                    <div class="space-y-2">
                      @for (payment of detail.payments; track payment.id) {
                        <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-xs">
                          <div>
                            <div class="font-semibold text-slate-800 dark:text-slate-100">
                              {{ payment.method }} · <span class="text-slate-500">{{ payment.status }}</span>
                            </div>
                            <div class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {{ (payment.paidAtUtc || payment.createdAtUtc) | businessDateTime }}
                              @if (payment.transactionRef) {
                                <span> · Ref: {{ payment.transactionRef }}</span>
                              }
                            </div>
                          </div>
                          <div class="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                            {{ payment.amount | vndCurrency }}
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>

            @if (selectedInvoice(); as detail) {
              <div class="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  (click)="quickSendEmail(detail)"
                  [disabled]="sendingEmailInvoiceId() === detail.id"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer disabled:opacity-50"
                >
                  @if (sendingEmailInvoiceId() === detail.id) {
                    <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
                  } @else {
                    <i class="pi pi-envelope" aria-hidden="true"></i>
                  }
                  Gửi Email
                </button>
                <button
                  type="button"
                  (click)="openPrintPreview(detail)"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <i class="pi pi-print" aria-hidden="true"></i>
                  Xem bản in
                </button>
                <button
                  type="button"
                  (click)="downloadPdf(detail.reservationId, detail.invoiceNumber)"
                  [disabled]="downloadingReservationId() === detail.reservationId"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <i class="pi pi-file-pdf" aria-hidden="true"></i>
                  Tải PDF
                </button>
              </div>
            }
          </div>
        </div>
      }
    </section>
  `
})
export class InvoiceLedgerComponent {
  private readonly invoiceService = inject(InvoiceService);
  private readonly invoicePrintModal = inject(InvoicePrintModalService, { optional: true });
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  /** Inclusive start filter date (YYYY-MM-DD) inherited from parent report filters. */
  readonly fromDate = input<string>('');

  /** Inclusive end filter date (YYYY-MM-DD) inherited from parent report filters. */
  readonly toDate = input<string>('');

  /** Optional active branch filter for multi-branch HQ inspection. */
  readonly propertyId = input<string | null>(null);

  readonly list = new ListQueryService([
    { key: 'issuedAtUtc', label: 'Ngày phát hành' },
    { key: 'invoiceNumber', label: 'Số hóa đơn' },
    { key: 'guestName', label: 'Tên khách' },
    { key: 'confirmationCode', label: 'Mã đặt phòng' },
    { key: 'grandTotal', label: 'Tổng tiền' },
  ]);
  readonly page = this.list.page;
  readonly pageSize = this.list.pageSize;
  readonly totalCount = signal(0);
  readonly searchTerm = signal('');
  readonly statusFilter = signal<InvoiceStatus | ''>('');

  private readonly initialPeriod = parseDateParts(getTodayVnDateString())!;
  readonly selectedYear = signal(this.initialPeriod.year);
  readonly selectedMonth = signal(this.initialPeriod.month);

  readonly invoices = signal<InvoiceListItemDto[]>([]);
  readonly arSummary = signal<MonthlyArSummaryDto | null>(null);
  readonly isLoadingList = signal(false);
  readonly listError = signal<string | null>(null);
  readonly arError = signal<string | null>(null);
  private arRequest?: Subscription;
  private detailRequest?: Subscription;

  readonly drawerOpen = signal(false);
  readonly selectedInvoiceId = signal<string | null>(null);
  readonly selectedInvoice = signal<InvoiceDetailDto | null>(null);
  readonly isLoadingDetail = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly downloadingReservationId = signal<string | null>(null);
  readonly sendingEmailInvoiceId = signal<string | null>(null);

  readonly selectedMonthValue = computed(
    () => `${this.selectedYear()}-${String(this.selectedMonth()).padStart(2, '0')}`
  );

  readonly collectionRatePercent = computed(() => {
    const summary = this.arSummary();
    if (!summary || summary.totalInvoicedAmount <= 0) {
      return 0;
    }
    return Math.min(
      100,
      Math.round((summary.totalCollectedAmount / summary.totalInvoicedAmount) * 1000) / 10
    );
  });

  constructor() {
    effect(() => {
      // Re-fetch scoped ledger and monthly AR totals whenever parent date/property inputs change.
      this.fromDate();
      this.toDate();
      this.propertyId();
      untracked(() => {
        this.page.set(1);
        this.closeDetailDrawer();
        this.loadAll();
      });
    });
  }

  /** Reloads both monthly AR totals and paginated ledger entries. */
  loadAll(): void {
    // Filtering the ledger must not cancel a pending monthly balance request.
    this.loadArSummary();
    this.loadInvoices();
  }

  /** Reloads only the monthly accounts receivable KPI summary. */
  loadArSummary(): void {
    this.arRequest?.unsubscribe();
    this.arSummary.set(null);
    this.arError.set(null);
    this.arRequest = this.invoiceService
      .getMonthlyArSummary(this.selectedYear(), this.selectedMonth(), this.propertyId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: summary => this.arSummary.set(summary),
        error: () => {
          this.arSummary.set(null);
          this.arError.set('Không thể tải tổng hợp công nợ tháng. Vui lòng thử lại.');
        }
      });
  }

  /** Reloads only the paginated invoice ledger table. */
  loadInvoices(): void {
    this.isLoadingList.set(true);
    this.listError.set(null);
    const status = this.statusFilter();

    this.list.latest(this.invoiceService
      .getInvoices({
        ...this.list.params(),
        propertyId: this.propertyId(),
        status: status || undefined,
        search: this.searchTerm().trim() || undefined,
        fromDate: this.fromDate() || undefined,
        toDate: this.toDate() || undefined
      }))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.invoices.set(result.items);
          this.totalCount.set(result.totalCount);
          this.isLoadingList.set(false);
        },
        error: () => {
          this.invoices.set([]);
          this.totalCount.set(0);
          this.listError.set('Không thể tải danh sách hóa đơn. Vui lòng thử lại.');
          this.isLoadingList.set(false);
        }
      });
  }

  /** Handles YYYY-MM billing month input updates and refreshes monthly AR totals. */
  onBillingMonthChange(value: string): void {
    const match = /^(\d{4})-(\d{2})$/.exec(value?.trim() ?? '');
    if (!match) {
      return;
    }
    this.selectedYear.set(Number(match[1]));
    this.selectedMonth.set(Number(match[2]));
    this.loadArSummary();
  }

  /** Updates status filter and restarts pagination at page 1. */
  onStatusFilterChange(status: InvoiceStatus | ''): void {
    this.statusFilter.set(status);
    this.page.set(1);
    this.loadInvoices();
  }

  /** Applies keyword and status filters from page 1. */
  applyFilters(): void {
    this.page.set(1);
    this.loadInvoices();
  }

  /** Clears search keyword and status filter and reloads page 1. */
  resetFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
    this.list.setSort(null);
    this.loadInvoices();
  }

  /** Navigates to the requested ledger page. */
  onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadInvoices();
  }

  /** Updates rows per page and resets to page 1. */
  onPageSizeChange(nextSize: number): void {
    this.list.resize(nextSize);
    this.loadInvoices();
  }

  /** Opens the slide-over detail drawer and fetches items, VAT metadata, and payment transactions. */
  openInvoiceDetail(invoiceId: string): void {
    this.detailRequest?.unsubscribe();
    this.drawerOpen.set(true);
    this.selectedInvoiceId.set(invoiceId);
    this.selectedInvoice.set(null);
    this.detailError.set(null);
    this.isLoadingDetail.set(true);

    this.detailRequest = this.invoiceService
      .getInvoiceById(invoiceId, this.propertyId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.selectedInvoice.set(detail);
          this.isLoadingDetail.set(false);
        },
        error: () => {
          this.detailError.set('Không thể tải chi tiết hóa đơn. Vui lòng thử lại.');
          this.isLoadingDetail.set(false);
        }
      });
  }

  /** Closes the invoice detail drawer. */
  closeDetailDrawer(): void {
    this.detailRequest?.unsubscribe();
    this.isLoadingDetail.set(false);
    this.drawerOpen.set(false);
    this.selectedInvoiceId.set(null);
    this.selectedInvoice.set(null);
    this.detailError.set(null);
  }

  /** Opens the in-app A4 invoice preview modal directly from the ledger drawer. */
  openPrintPreview(detail: InvoiceDetailDto): void {
    this.closeDetailDrawer();
    this.invoicePrintModal?.open(detail.reservationId, {
      invoiceId: detail.id,
      email: detail.buyerEmail,
      propertyId: this.propertyId()
    });
  }

  /** Quickly dispatches an email copy with PDF attachment; opens modal composer if no default email is set. */
  quickSendEmail(detail: InvoiceDetailDto): void {
    if (!detail.buyerEmail?.trim()) {
      this.openPrintPreview(detail);
      return;
    }

    this.sendingEmailInvoiceId.set(detail.id);
    this.invoiceService
      .sendInvoiceEmail({
        invoiceId: detail.id,
        reservationId: detail.reservationId,
        recipientEmail: detail.buyerEmail,
        propertyId: this.propertyId()
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.sendingEmailInvoiceId.set(null);
          if (res.sent) {
            this.alertService.toastSuccess(res.message, 'Đã gửi email hóa đơn');
          } else {
            this.alertService.toastWarning(res.message, 'Chưa thể gửi email SMTP');
          }
        },
        error: () => {
          this.sendingEmailInvoiceId.set(null);
          this.alertService.toastError('Không thể gửi email hóa đơn lúc này.', 'Lỗi gửi email');
        }
      });
  }

  /** Downloads the invoice PDF blob via InvoiceService and triggers a safe browser download. */
  downloadPdf(reservationId: string, invoiceNumber: string): void {
    this.downloadingReservationId.set(reservationId);
    this.invoiceService
      .downloadInvoicePdf(reservationId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        tap(blob => downloadBlob(blob, `${invoiceNumber || 'HoaDon'}.pdf`)),
        finalize(() => this.downloadingReservationId.set(null))
      )
      .subscribe({
        next: () => {
          this.alertService.toastSuccess(`Đã tải xuống hóa đơn ${invoiceNumber}.`, 'Xuất PDF thành công');
        },
        error: () => {
          this.alertService.toastError('Không thể tải file PDF hóa đơn lúc này.', 'Lỗi tải PDF');
        }
      });
  }

  /** Returns Vietnamese display label for an invoice status. */
  getStatusLabel(status: InvoiceStatus): string {
    switch (status) {
      case 'Issued':
        return 'Đã phát hành';
      case 'Voided':
        return 'Đã hủy';
      default:
        return 'Bản nháp';
    }
  }

  /** Maps invoice status to StatusBadge color tokens. */
  getStatusColor(status: InvoiceStatus): StatusBadgeColor {
    switch (status) {
      case 'Issued':
        return 'emerald';
      case 'Voided':
        return 'rose';
      default:
        return 'slate';
    }
  }
}
