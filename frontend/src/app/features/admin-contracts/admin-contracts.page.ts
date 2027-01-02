import { actionError, closeEditor, confirmedAction } from '../../shared/confirmed-action';
import { contractCycles } from '../../core/models/admin-contract.model';
import { contractMonths, discountFields, planDiscounts, termPrice } from '../../core/utils/admin-plan-pricing';
import { billingCycleLabel } from '../../core/utils/billing-cycle';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { DEFAULT_PAGE_SIZE, LocalListService, PAGE_SIZES } from '../../core/services/list-query.service';
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { DatePicker } from 'primeng/datepicker';
import { parseCalendarDate, formatCalendarDate, getTodayVnDateString, parseDateParts } from '../../core/utils/date-time.util';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes.guard';
import { AdminContractsService } from '../../core/services/admin-contracts.service';
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { PlatformGovernanceService } from '../../core/services/platform-governance.service';
import { AlertService } from '../../core/services/alert.service';
import { SkeletonTableComponent } from '../../shared/components/skeleton-table/skeleton-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { BusinessDatePipe } from '../../shared/pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import {
  SearchableSelectComponent,
  SearchableSelectItem
} from '../../shared/components/searchable-select/searchable-select.component';
import {
  TenantContractDto,
  CreateTenantContractRequest,
  ContractBillingCycle
} from '../../core/models/admin-contract.model';
import { AdminSubscriptionPlanDto } from '../../core/models/admin-plan.model';
import { TranslatePipe } from '../../core/i18n';

const CONTRACT_COLUMNS = [
  { field: 'contractNumber', label: 'Số hợp đồng' },
  { field: 'tenantName', label: 'Đối tác khách sạn' },
  { field: 'planName', label: 'Gói & loại HĐ' },
  { field: 'startDate', label: 'Ngày bắt đầu' },
  { field: 'contractValue', label: 'Giá trị (VND)' },
  { field: 'status', label: 'Trạng thái' }
] as const;
type ContractSortField = (typeof CONTRACT_COLUMNS)[number]['field'];

@Component({
  selector: 'app-admin-contracts-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    DatePicker,
    SearchableSelectComponent,
    PaginationComponent,
    PageHeaderComponent,
    SkeletonTableComponent,
    BusinessDatePipe,
    VndCurrencyPipe,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 sm:space-y-8 max-w-7xl mx-auto pb-12">
      <!-- Header -->
      <div class="space-y-2">
        <div class="hidden sm:flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
            <i class="pi pi-file-edit text-xs" aria-hidden="true"></i> Platform Contracts
          </span>
          <span class="text-xs text-slate-600 dark:text-slate-400">Quản trị Pháp lý &amp; Hợp đồng Đối tác</span>
        </div>

        <app-page-header
          [title]="'adminContracts.title' | t"
          [subtitle]="'adminContracts.subtitle' | t"
        >
          <button
            type="button"
            (click)="reload()" [disabled]="busy() || loadingTenants() || loadingPlans()"
            class="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <i class="pi pi-refresh" [class.animate-spin]="isLoading()" aria-hidden="true"></i>
            <span>{{ 'common.refresh' | t }}</span>
          </button>
          <button
            type="button"
            (click)="openCreateModal()" [disabled]="loadFailed() || busy() || loadingTenants() || loadingPlans() || !availablePlans().length || !tenantOptions().length"
            class="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <i class="pi pi-plus" aria-hidden="true"></i>
            <span>{{ 'adminContracts.createContract' | t }}</span>
          </button>
        </app-page-header>
      </div>

      @if (!loadingPlans() && !loadingTenants() && (!availablePlans().length || !tenantOptions().length)) {
        <p role="status">{{ !tenantOptions().length ? 'Chưa có đối tác để tạo hợp đồng.' : 'Chưa có gói dịch vụ đang mở.' }}
          <button type="button" (click)="reload()" class="underline" [disabled]="busy()">Tải lại</button>
        </p>
      }

      @if (loadFailed()) {
        <div role="alert" class="flex flex-wrap items-center justify-between gap-3">
          <span>{{ 'dashboard.platform.contractsError' | t }}</span>
          <button type="button" class="min-h-11 px-4 font-semibold underline" (click)="loadContracts()">{{ 'common.retry' | t }}</button>
        </div>
      }
      @if (isLoading() && !hasLoaded()) {
        <app-skeleton-table [rows]="5" />
      }
      @if (hasLoaded()) {
      <!-- Stats Grid -->
      <div class="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <div class="flex flex-col justify-between bg-white dark:bg-slate-900 px-2 py-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs">
          <div class="text-xs font-medium text-slate-600 dark:text-slate-400 sm:uppercase">{{ 'adminContracts.totalContracts' | t }}</div>
          <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{{ contracts().length }}</div>
        </div>
        <div class="flex flex-col justify-between bg-white dark:bg-slate-900 px-2 py-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs">
          <div class="text-xs font-medium text-slate-600 dark:text-slate-400 sm:uppercase">{{ 'adminContracts.statusActive' | t }}</div>
          <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{{ activeCount() }}</div>
        </div>
        <div class="flex flex-col justify-between bg-white dark:bg-slate-900 px-2 py-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs">
          <div class="text-xs font-medium text-slate-600 dark:text-slate-400 sm:uppercase">Bản nháp và chờ ký</div>
          <div class="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{{ pendingCount() }}</div>
        </div>
        <div class="col-span-full sm:col-span-1 flex flex-wrap items-center justify-between gap-1 sm:block bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs">
          <div class="text-xs font-medium text-slate-600 dark:text-slate-400 sm:uppercase">{{ 'adminContracts.committedRevenue' | t }}</div>
          <div class="text-lg sm:text-xl font-bold text-indigo-700 dark:text-indigo-300 sm:mt-1 tabular-nums [overflow-wrap:anywhere]">{{ totalValue() | vndCurrency }}</div>
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div class="relative min-w-0">
          <label for="contract-search-input" class="sr-only">Tìm kiếm hợp đồng</label>
          <i class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" aria-hidden="true"></i>
          <input
            id="contract-search-input"
            type="search"
            [ngModel]="searchKeyword()"
            (ngModelChange)="searchKeyword.set($event)"
            placeholder="Số HĐ, đối tác"
            class="w-full min-h-11 pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
        </div>

        <div class="grid gap-2">
          <select
            aria-label="Lọc theo trạng thái hợp đồng"
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            class="min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <option value="ALL">Tất cả trạng thái</option>
            @for (status of contractStatuses; track status) {
              <option [value]="status">{{ statusLabels[status] }}</option>
            }
          </select>
        </div>
        <div class="flex items-center gap-2 md:hidden">
          <select aria-label="Sắp xếp hợp đồng" [ngModel]="sortField()" (ngModelChange)="toggleSort($event)"
            class="flex-1 min-w-0 min-h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-sm">
            @for (column of contractColumns; track column.field) {
              <option [value]="column.field">{{ column.label }}</option>
            }
          </select>
          <button type="button" (click)="toggleSort(sortField())"
            class="inline-flex items-center justify-center gap-1.5 px-2 min-h-11 rounded-xl border border-[var(--border-strong)] text-sm">
            <i class="pi" [class]="sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down'" aria-hidden="true"></i>
            {{ sortDirection() === 'asc' ? 'Tăng dần' : 'Giảm dần' }}
          </button>
        </div>
        <div class="flex items-center justify-between gap-2 md:col-span-2 text-sm">
          <span role="status">{{ contractList.count() }} / {{ contracts().length }} hợp đồng</span>
          @if (statusFilter() !== 'ALL' || searchKeyword().trim()) {
            <button type="button" class="min-h-11 px-3 font-semibold text-[var(--brand-primary)]" (click)="resetFilters()">{{ 'common.clear' | t }}</button>
          }
        </div>
      </div>

      <!-- Contracts Table + Mobile Cards -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs overflow-hidden">
        <!-- Mobile Stacked Cards (<768px) -->
        <div class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          @for (c of contractList.rows(); track c.id) {
            <article class="p-4 space-y-2.5 text-xs [overflow-wrap:anywhere]">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="font-mono font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums">{{ c.contractNumber }}</div>
                  <div class="font-semibold text-slate-800 dark:text-slate-200">{{ c.tenantName }}{{ c.tenantCode ? ' (' + c.tenantCode + ')' : '' }}</div>
                  <div class="text-slate-500 dark:text-slate-400">{{ c.representativeName }} ({{ c.representativePhone }})</div>
                </div>
                <span class="shrink-0 font-mono font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums">{{ c.contractValue | vndCurrency }}</span>
              </div>
              <div class="flex items-center justify-between flex-wrap gap-2">
                <span class="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold">
                  {{ c.planName }} ({{ getBillingCycleLabel(c.billingCycle) }})
                </span>
                <span class="text-slate-500 dark:text-slate-400 tabular-nums">
                  {{ c.startDate | businessDate }} → {{ c.endDate | businessDate }}
                </span>
              </div>
              <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span class="font-semibold">{{ statusLabels[c.status] || c.status }}</span>
                <div class="flex items-center gap-1.5">
                  <a
                    [href]="'/print/contract/' + c.id"
                    target="_blank"
                    [attr.aria-label]="'In văn bản hợp đồng ' + c.contractNumber"
                    class="min-w-11 min-h-11 inline-flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl"
                  >
                    <i class="pi pi-print" aria-hidden="true"></i>
                  </a>
                  @if (c.status === 'Draft' || c.status === 'PendingSignature') {
                    <button
                      type="button"
                      (click)="activateContract(c)" [disabled]="busy()"
                      [attr.aria-label]="'Xác nhận hiệu lực hợp đồng ' + c.contractNumber"
                      class="min-w-11 min-h-11 inline-flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded-xl cursor-pointer"
                    >
                      <i class="pi pi-check-circle" aria-hidden="true"></i>
                    </button>
                  }
                  @if (c.status === 'Active') {
                    <button
                      type="button"
                      (click)="terminateContract(c)" [disabled]="busy()"
                      [attr.aria-label]="'Chấm dứt hợp đồng ' + c.contractNumber"
                      class="min-w-11 min-h-11 inline-flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-xl cursor-pointer"
                    >
                      <i class="pi pi-ban" aria-hidden="true"></i>
                    </button>
                  }
                </div>
              </div>
            </article>
          }
          @if (contractList.count() === 0) {
            <div class="py-12 text-center text-slate-500 dark:text-slate-400">
              <i class="pi pi-file text-3xl mb-2 text-slate-300" aria-hidden="true"></i>
              <div>Không tìm thấy hợp đồng nào phù hợp</div>
            </div>
          }
        </div>

        <!-- Desktop Table (>=768px) -->
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full [overflow-wrap:anywhere] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead class="bg-slate-50/80 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                @for (column of contractColumns; track column.field) {
                  <th scope="col" class="px-3 py-1" [class.text-right]="column.field === 'contractValue'" [attr.aria-sort]="getAriaSort(column.field)">
                    <button type="button" (click)="toggleSort(column.field)"
                      [ngClass]="sortField() === column.field ? 'text-indigo-600 dark:text-indigo-300' : ''"
                      class="inline-flex min-h-11 items-center gap-1 font-semibold uppercase text-left cursor-pointer">
                      <span>{{ column.label }}</span>
                      <i class="pi text-xs" aria-hidden="true"
                        [class]="sortField() !== column.field ? 'pi-sort-alt' : sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down'"></i>
                    </button>
                  </th>
                }
                <th scope="col" class="py-1 px-3 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (c of contractList.rows(); track c.id) {
                <tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors">
                  <td class="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {{ c.contractNumber }}
                  </td>
                  <td class="py-3.5 px-4">
                    <div class="font-semibold text-slate-900 dark:text-slate-100">{{ c.tenantName }}{{ c.tenantCode ? ' (' + c.tenantCode + ')' : '' }}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">{{ c.representativeName }} ({{ c.representativePhone }})</div>
                  </td>
                  <td class="py-3.5 px-4">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      {{ c.planName }}
                    </span>
                    <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ c.contractType }} ({{ getBillingCycleLabel(c.billingCycle) }})</div>
                  </td>
                  <td class="py-3.5 px-4 text-xs tabular-nums">
                    <div>Từ: <span class="font-medium text-slate-700 dark:text-slate-200 font-mono">{{ c.startDate | businessDate }}</span></div>
                    <div>Đến: <span class="font-medium text-slate-700 dark:text-slate-200 font-mono">{{ c.endDate | businessDate }}</span></div>
                  </td>
                  <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {{ c.contractValue | vndCurrency }}
                  </td>
                  <td class="py-3.5 px-4">
                    @switch (c.status) {
                      @case ('Active') {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span> Có hiệu lực
                        </span>
                      }
                      @case ('PendingSignature') {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <span class="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true"></span> Chờ ký
                        </span>
                      }
                      @case ('Draft') {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          <span class="w-1.5 h-1.5 rounded-full bg-slate-400" aria-hidden="true"></span> Bản nháp
                        </span>
                      }
                      @case ('Terminated') {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          <span class="w-1.5 h-1.5 rounded-full bg-rose-500" aria-hidden="true"></span> Đã chấm dứt
                        </span>
                      }
                      @default {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
                          {{ statusLabels[c.status] || c.status }}
                        </span>
                      }
                    }
                  </td>
                  <td class="py-3.5 px-4 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <a
                        [href]="'/print/contract/' + c.id"
                        target="_blank"
                        [attr.aria-label]="'In văn bản hợp đồng ' + c.contractNumber"
                        class="min-w-11 min-h-11 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        title="In văn bản hợp đồng"
                      >
                        <i class="pi pi-print" aria-hidden="true"></i>
                      </a>

                      @if (c.status === 'Draft' || c.status === 'PendingSignature') {
                        <button
                          type="button"
                          (click)="activateContract(c)" [disabled]="busy()"
                          [attr.aria-label]="'Xác nhận hiệu lực hợp đồng ' + c.contractNumber"
                          class="min-w-11 min-h-11 inline-flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          title="Xác nhận hiệu lực hợp đồng"
                        >
                          <i class="pi pi-check-circle" aria-hidden="true"></i>
                        </button>
                      }

                      @if (c.status === 'Active') {
                        <button
                          type="button"
                          (click)="terminateContract(c)" [disabled]="busy()"
                          [attr.aria-label]="'Chấm dứt hợp đồng ' + c.contractNumber"
                          class="min-w-11 min-h-11 inline-flex items-center justify-center text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          title="Chấm dứt hợp đồng"
                        >
                          <i class="pi pi-ban" aria-hidden="true"></i>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
              @if (contractList.count() === 0) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-slate-500 dark:text-slate-400">
                    <i class="pi pi-file text-3xl mb-2 text-slate-300" aria-hidden="true"></i>
                    <div>Không tìm thấy hợp đồng nào phù hợp</div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (contractList.count() > minimumPageSize) {
          <app-pagination
            [pageSizeOptions]="pageSizes" [totalCount]="contractList.count()" [page]="contractList.current()" [pageSize]="contractList.pageSize()"
            (pageChange)="contractList.page.set($event)" (pageSizeChange)="contractList.resize($event)"
            unitLabel="hợp đồng" />
        }
      </div>
      }
    </div>

    <!-- Create Contract Modal -->
    @if (showCreateModal()) {
      <div
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[65] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-contract-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (click)="closeCreateModal()"
      >
          <div
            (click)="$event.stopPropagation()" [attr.inert]="isSaving() ? '' : null"
            class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700 w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150"
          >
            <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 id="create-contract-modal-title" class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">Tạo bản nháp hợp đồng SaaS</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bản nháp áp dụng cho toàn bộ đối tác, bao gồm các chi nhánh.</p>
              </div>
              <button
                type="button"
                (click)="closeCreateModal()"
                [disabled]="busy()"
                aria-label="Đóng cửa sổ tạo hợp đồng"
                class="min-w-11 min-h-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <i class="pi pi-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label for="contract-tenant-select" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Đối tác khách sạn (Tenant)
                  </label>
                  <app-searchable-select
                    controlId="contract-tenant-select"
                    label="Chọn đối tác khách sạn (Tenant)"
                    [items]="tenantOptions()"
                    [(ngModel)]="newTenantId"
                    [loading]="loadingTenants()"
                    placeholder="Chọn đối tác khách sạn / chuỗi..."
                    searchPlaceholder="Tìm theo tên hoặc mã Tenant..."
                  />
                </div>
                <div>
                  <label for="contract-plan-select" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Gói Cước Đăng Ký</label>
                  <select
                    id="contract-plan-select"
                    [(ngModel)]="newPlanCode"
                    (change)="onPlanSelected()"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    @for (p of availablePlans(); track p.id) {
                      <option [value]="p.code">{{ p.name }} ({{ p.monthlyPrice | vndCurrency:'/tháng' }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label for="contract-cycle-select" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Chu kỳ thanh toán</label>
                  <select
                    id="contract-cycle-select"
                    [ngModel]="newBillingCycle"
                    (ngModelChange)="onBillingCycleChange($event)"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    @for (cycle of cycles; track cycle) {
                      <option [value]="cycle">{{ getBillingCycleLabel(cycle) }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Representative Info -->
              <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-3">
                <div class="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Người đại diện pháp lý bên khách sạn</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label for="contract-rep-name" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Họ và tên <span class="text-rose-500">*</span></label>
                    <input id="contract-rep-name" type="text" [(ngModel)]="newRepName" placeholder="Nhập họ tên người đại diện" class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
                  </div>
                  <div>
                    <label for="contract-rep-email" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Email <span class="text-rose-500">*</span></label>
                    <input id="contract-rep-email" type="email" [(ngModel)]="newRepEmail" placeholder="email@khachsan.vn" class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
                  </div>
                  <div>
                    <label for="contract-rep-phone" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Số điện thoại</label>
                    <input id="contract-rep-phone" type="text" [(ngModel)]="newRepPhone" placeholder="09xx xxx xxx" class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
                  </div>
                </div>
              </div>

              <!-- Date & Value -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label for="contract-start-date" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ngày bắt đầu</label>
                  <p-datepicker
                    inputId="contract-start-date"
                    [(ngModel)]="newStartDateValue"
                    dateFormat="dd/mm/yy"
                    [showIcon]="true"
                    iconDisplay="input"
                    [touchUI]="isMobile()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày bắt đầu"
                    styleClass="w-full"
                    inputStyleClass="w-full min-h-11 px-3.5 pr-10 text-sm rounded-xl border border-slate-300 bg-white shadow-2xs font-medium tabular-nums"
                  />
                </div>
                <div>
                  <label for="contract-end-date" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ngày kết thúc</label>
                  <p-datepicker
                    inputId="contract-end-date"
                    [(ngModel)]="newEndDateValue"
                    dateFormat="dd/mm/yy"
                    [showIcon]="true"
                    iconDisplay="input"
                    [touchUI]="isMobile()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày kết thúc"
                    styleClass="w-full"
                    inputStyleClass="w-full min-h-11 px-3.5 pr-10 text-sm rounded-xl border border-slate-300 bg-white shadow-2xs font-medium tabular-nums"
                  />
                </div>
                <div>
                  <label for="contract-value" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tổng giá trị HĐ (VND)</label>
                  <input id="contract-value" type="number" min="0" [(ngModel)]="newContractValue" class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums" />
                </div>
              </div>

              <!-- Terms -->
              <div>
                <label for="contract-terms" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Điều khoản &amp; Cam kết SLA</label>
                <textarea
                  id="contract-terms"
                  [(ngModel)]="newTerms"
                  rows="3"
                  class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                ></textarea>
              </div>
            </div>

            <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="closeCreateModal()"
                [disabled]="busy()"
                class="min-h-11 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                (click)="submitCreateContract()"
                [disabled]="busy()"
                class="min-h-11 inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <i class="pi pi-check" [class.animate-spin]="isSaving()" aria-hidden="true"></i>
                <span>{{ isSaving() ? 'Đang tạo...' : 'Lưu bản nháp' }}</span>
              </button>
            </div>
          </div>
        </div>
      }
  `
})
export class AdminContractsPage implements OnInit, HasUnsavedChanges {
  private readonly contractsService = inject(AdminContractsService);
  private readonly plansService = inject(AdminPlansService);
  private readonly platformGovernanceService = inject(PlatformGovernanceService, { optional: true });
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly contracts = signal<TenantContractDto[]>([]);
  readonly availablePlans = signal<AdminSubscriptionPlanDto[]>([]);
  readonly tenantOptions = signal<SearchableSelectItem[]>([]);
  readonly loadingPlans = signal(false);
  readonly loadingTenants = signal(false);
  readonly isLoading = signal(false);
  readonly hasLoaded = signal(false);
  readonly loadFailed = signal(false);
  readonly isSaving = signal(false);
  readonly confirming = signal(false);
  readonly busy = computed(() => this.isSaving() || this.confirming() || this.isLoading());
  readonly showCreateModal = signal(false);

  readonly isMobile = signal(typeof window !== 'undefined' && window.innerWidth < 768);

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined') {
      this.isMobile.set(window.innerWidth < 768);
    }
  }

  readonly statusFilter = signal('ALL');
  readonly contractColumns = CONTRACT_COLUMNS;
  readonly minimumPageSize = DEFAULT_PAGE_SIZE;
  readonly pageSizes = PAGE_SIZES;

  // New Contract Form (no hardcoded personal details)
  newTenantId = '';
  newPlanCode = 'PRO';
  readonly cycles = contractCycles;
  newBillingCycle: ContractBillingCycle = 'Annual';
  newRepName = '';
  newRepEmail = '';
  newRepPhone = '';
  // Keep the same Date reference across change detection passes. A fresh Date on each
  // read causes NgModel to schedule a new write to PrimeNG, even for the same day.
  private startDate: Date | null = null;
  newEndDateValue: Date | null = null;

  private initialCreateSnapshot = '';

  get newStartDateValue(): Date | null {
    return this.startDate;
  }
  set newStartDateValue(val: Date | null) {
    if (formatCalendarDate(val) === this.newStartDate) return;
    this.startDate = val;
    this.suggestEndDate();
  }

  get newStartDate(): string {
    return formatCalendarDate(this.startDate);
  }
  get newEndDate(): string {
    return formatCalendarDate(this.newEndDateValue);
  }
  newContractValue = 0;
  private readonly defaultTerms = 'Bên A cung cấp bản quyền sử dụng Nền tảng Quản trị Khách sạn Hotel SaaS Platform v2 theo định mức cam kết. Bên B chịu trách nhiệm thanh toán đúng kỳ hạn và tuân thủ các quy định vận hành an toàn dữ liệu.';

  newTerms = this.defaultTerms;

  readonly activeCount = computed(() => this.contracts().filter(c => c.status === 'Active').length);
  readonly pendingCount = computed(() => this.contracts().filter(c => c.status === 'Draft' || c.status === 'PendingSignature').length);
  readonly totalValue = computed(() =>
    this.contracts()
      .filter(c => c.status === 'Active')
      .reduce((sum, c) => sum + (c.contractValue || 0), 0)
  );

  readonly statusLabels: Record<string, string> = {
    Active: 'Có hiệu lực',
    PendingSignature: 'Chờ ký',
    Draft: 'Bản nháp',
    PendingRenewal: 'Chờ gia hạn',
    Expired: 'Hết hạn',
    Terminated: 'Đã chấm dứt'
  };
  readonly contractStatuses = Object.keys(this.statusLabels);

  resetFilters(): void {
    this.searchKeyword.set('');
    this.statusFilter.set('ALL');
  }

  readonly contractList = new LocalListService<TenantContractDto, ContractSortField>(
    computed(() => this.statusFilter() === 'ALL' ? this.contracts()
      : this.contracts().filter(c => c.status === this.statusFilter())),
    CONTRACT_COLUMNS.map(({ field, label }) => ({
      key: field, label,
      value: c => field === 'status' ? this.statusLabels[c.status] || c.status
        : field === 'contractValue' ? c.contractValue ?? 0 : c[field] ?? ''
    })),
    c => [c.contractNumber, c.tenantCode, c.tenantName, c.planName, c.planCode, c.contractType,
      c.representativeName, c.representativePhone, c.representativeEmail],
    this.statusFilter,
    { key: 'contractNumber', direction: 'desc' }
  );
  readonly searchKeyword = this.contractList.search;
  readonly sortField = computed(() => this.contractList.sortBy() ?? 'contractNumber');
  readonly sortDirection = this.contractList.direction;

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event?: Event): void {
    if (!event?.defaultPrevented) this.closeCreateModal();
  }

  closeCreateModal(): Promise<void> {
    if (this.isSaving()) return Promise.resolve();
    return closeEditor(this.showCreateModal, this.hasUnsavedChanges(), this.confirming, this.alertService, this.destroyRef);
  }

  hasUnsavedChanges(): boolean {
    return this.showCreateModal() && this.buildCreateSnapshot() !== this.initialCreateSnapshot;
  }

  private buildCreateSnapshot(): string {
    return JSON.stringify({
      newTenantId: this.newTenantId,
      newPlanCode: this.newPlanCode,
      newBillingCycle: this.newBillingCycle,
      newRepName: this.newRepName,
      newRepEmail: this.newRepEmail,
      newRepPhone: this.newRepPhone,
      newStartDate: this.newStartDate,
      newEndDate: this.newEndDate,
      newContractValue: this.newContractValue,
      newTerms: this.newTerms
    });
  }

  toggleSort(field: ContractSortField): void {
    this.contractList.sort(field, field === 'contractValue' || field === 'startDate' ? 'desc' : 'asc');
  }

  getAriaSort(field: ContractSortField): 'ascending' | 'descending' | 'none' {
    return this.contractList.ariaSort(field);
  }

  ngOnInit(): void {
    this.reload();
    this.initDefaultDates();
  }

  reload(): void {
    if (this.busy() || this.loadingPlans() || this.loadingTenants() || this.showCreateModal()) return;
    this.loadContracts();
    this.loadPlans();
    this.loadTenants();
  }

  loadTenants(): void {
    if (!this.platformGovernanceService || this.loadingTenants() || this.showCreateModal()) {
      return;
    }
    this.tenantOptions.set([]);
    this.loadingTenants.set(true);
    this.platformGovernanceService
      .getPlatformTenants()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          this.tenantOptions.set(
            (list || []).map(t => ({
              value: t.id,
              label: `${t.name} (${t.code})`,
              subLabel: t.email || t.city || t.slug,
              badge: t.subscriptionTierName
            }))
          );
          this.loadingTenants.set(false);
        },
        error: () => {
          this.alertService.error('Không thể tải danh sách đối tác.');
          this.loadingTenants.set(false);
        }
      });
  }

  private initDefaultDates(): void {
    this.startDate = parseCalendarDate(getTodayVnDateString());
    this.suggestEndDate();
  }

  onBillingCycleChange(cycle: ContractBillingCycle): void {
    if (cycle === this.newBillingCycle) return;
    this.newBillingCycle = cycle;
    this.onPlanSelected();
    this.suggestEndDate();
  }

  suggestEndDate(): void {
    const start = this.newStartDateValue;
    if (!start) {
      this.newEndDateValue = null;
      return;
    }
    const month = start.getMonth() + contractMonths[this.newBillingCycle];
    const lastDay = new Date(start.getFullYear(), month + 1, 0).getDate();
    this.newEndDateValue = new Date(start.getFullYear(), month, Math.min(start.getDate(), lastDay), 12);
  }

  loadContracts(): void {
    if (this.busy() || this.showCreateModal()) return;
    this.loadFailed.set(false);
    this.hasLoaded.set(false);
    this.contracts.set([]);
    this.isLoading.set(true);
    this.contractsService
      .getAllContracts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.contracts.set(data);
          this.hasLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          this.loadFailed.set(true);
          this.isLoading.set(false);
        }
      });
  }

  // The contracts request runs in parallel and must not block the plan selector.
  loadPlans(): void {
    if (this.loadingPlans() || this.showCreateModal()) return;
    this.loadingPlans.set(true);
    this.availablePlans.set([]);
    this.plansService
      .getAllPlans()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: plans => {
          this.availablePlans.set(plans.filter(plan => plan.isActive));
          this.loadingPlans.set(false);
        },
        error: err => {
          this.loadingPlans.set(false);
          this.alertService.error(actionError(err, 'Không thể tải danh sách gói dịch vụ.'));
        }
      });
  }

  readonly getBillingCycleLabel = billingCycleLabel;

  onPlanSelected(): void {
    const p = this.availablePlans().find(x => x.code === this.newPlanCode);
    if (p) {
      const cycle = this.newBillingCycle;
      this.newContractValue = cycle === 'Monthly' ? p.monthlyPrice
        : cycle === 'Annual' ? (p.yearlyPrice || p.monthlyPrice * 10)
        : termPrice(p.monthlyPrice, contractMonths[cycle], planDiscounts(p)[discountFields[cycle]]);
    }
  }

  openCreateModal(): void {
    if (this.busy() || this.showCreateModal() || this.loadingTenants() || this.loadingPlans() || this.loadFailed()) return;
    this.newTenantId = '';
    this.newContractValue = 0;
    this.newTerms = this.defaultTerms;
    this.newPlanCode = 'PRO';
    this.newBillingCycle = 'Annual';
    this.initDefaultDates();
    this.newRepName = '';
    this.newRepEmail = '';
    this.newRepPhone = '';
    if (this.availablePlans().length > 0 && !this.availablePlans().some(x => x.code === this.newPlanCode)) {
      this.newPlanCode = this.availablePlans()[0].code;
    }
    this.onPlanSelected();
    this.initialCreateSnapshot = this.buildCreateSnapshot();
    this.showCreateModal.set(true);
  }

  async submitCreateContract(): Promise<void> {
    if (this.busy() || !this.showCreateModal()) return;
    const tenant = this.tenantOptions().find(option => option.value === this.newTenantId);
    if (!tenant) {
      this.alertService.error('Vui lòng chọn đối tác khách sạn.');
      return;
    }
    if (!this.newRepName.trim() || !this.newRepEmail.trim()) {
      this.alertService.error('Vui lòng nhập họ tên và email người đại diện hợp đồng');
      return;
    }

    const plan = this.availablePlans().find(p => p.code === this.newPlanCode && p.isActive);
    if (!plan) {
      this.alertService.error('Vui lòng chọn gói dịch vụ đang mở.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.newRepEmail.trim())) {
      this.alertService.error('Email người đại diện không hợp lệ.');
      return;
    }
    if (!Number.isFinite(this.newContractValue) || this.newContractValue < 0) {
      this.alertService.error('Giá trị hợp đồng phải từ 0 trở lên.');
      return;
    }
    if (!parseDateParts(this.newStartDate) || !parseDateParts(this.newEndDate)) {
      this.alertService.error('Vui lòng chọn ngày bắt đầu và ngày kết thúc hợp lệ.');
      return;
    }
    if (this.newEndDate <= this.newStartDate) {
      this.alertService.error('Ngày kết thúc hợp đồng phải sau ngày bắt đầu.');
      return;
    }
    const req: CreateTenantContractRequest = {
      tenantId: this.newTenantId.trim(),
      planCode: this.newPlanCode,
      planName: plan.name,
      contractType: 'Standard',
      representativeName: this.newRepName.trim(),
      representativeEmail: this.newRepEmail.trim(),
      representativePhone: this.newRepPhone.trim(),
      startDate: this.newStartDate,
      endDate: this.newEndDate,
      billingCycle: this.newBillingCycle,
      contractValue: this.newContractValue,
      termsAndConditions: this.newTerms,
      notes: 'Hợp đồng tạo bởi SuperAdmin portal'
    };

    const snapshot = this.buildCreateSnapshot();
    this.isSaving.set(true);
    try {
      const confirmed = await this.alertService.confirmAction({
        title: 'Lưu bản nháp hợp đồng?',
        text: `${tenant.label} · ${plan.name} · ${req.startDate} đến ${req.endDate} · ${this.newContractValue.toLocaleString('vi-VN')} ₫. Bản nháp chưa có hiệu lực và không thay đổi gói đang dùng.`,
        confirmButtonText: 'Lưu bản nháp',
        cancelButtonText: 'Kiểm tra lại'
      });
      if (!confirmed || this.destroyRef.destroyed || snapshot !== this.buildCreateSnapshot()) {
        this.isSaving.set(false);
        return;
      }
    } catch {
      this.isSaving.set(false);
      if (!this.destroyRef.destroyed) this.alertService.error('Không thể mở hộp thoại xác nhận.');
      return;
    }
    this.contractsService
      .createContract(req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: created => {
          this.isSaving.set(false);
          if (!created?.id || created.tenantId !== req.tenantId || created.planCode !== req.planCode || created.status !== 'Draft') {
            this.alertService.error('Phản hồi không khớp với bản nháp. Hãy tải lại danh sách để kiểm tra trước khi lưu tiếp.');
            return;
          }
          this.alertService.success('Đã lưu bản nháp hợp đồng.');
          this.showCreateModal.set(false);
          this.loadContracts();
        },
        error: err => {
          this.alertService.error(actionError(err, 'Không thể tạo hợp đồng'));
          this.isSaving.set(false);
        }
      });
  }

  async activateContract(c: TenantContractDto): Promise<void> {
    if (c.status !== 'Draft' && c.status !== 'PendingSignature') return;
    return this.changeStatus(c, 'Active');
  }

  async terminateContract(c: TenantContractDto): Promise<void> {
    if (c.status !== 'Active') return;
    return this.changeStatus(c, 'Terminated');
  }

  private async changeStatus(c: TenantContractDto, status: 'Active' | 'Terminated'): Promise<void> {
    if (this.busy() || this.showCreateModal()) return;
    if (!this.contracts().some(row => row.id === c.id && row.tenantId === c.tenantId && row.status === c.status)) return;
    const activate = status === 'Active';
    const text = `${c.contractNumber} · ${c.tenantName} · ${c.planName}`;
    return confirmedAction(this.confirming, this.destroyRef,
      () => activate
        ? this.alertService.confirmAction({ title: 'Xác nhận hợp đồng đã có hiệu lực?',
          text: text + '. Chỉ xác nhận khi hai bên đã ký. Thao tác này không tạo chữ ký điện tử hay thay đổi gói dịch vụ.',
          confirmButtonText: 'Xác nhận hiệu lực' })
        : this.alertService.confirmDelete({ title: 'Chấm dứt hợp đồng?', text, confirmButtonText: 'Chấm dứt hợp đồng' }),
      () => this.contractsService.updateContractStatus(c.id, {
        status,
        note: activate ? 'Quản trị viên xác nhận hiệu lực hợp đồng' : 'Chấm dứt trước hạn theo yêu cầu của đối tác hoặc quản trị viên'
      }),
      updated => {
        if (updated?.id !== c.id || updated.tenantId !== c.tenantId || updated.status !== status) {
          this.alertService.error('Kết quả không khớp hợp đồng đã chọn. Vui lòng tải lại danh sách.');
          return;
        }
        this.contracts.update(list => list.map(item => item.id === updated.id ? { ...item, ...updated } : item));
        this.alertService.success(`${activate ? 'Đã xác nhận hiệu lực' : 'Đã chấm dứt'} hợp đồng ${updated.contractNumber || c.contractNumber}`);
      },
      err => this.alertService.error(actionError(err, activate ? 'Lỗi khi xác nhận hiệu lực' : 'Lỗi khi chấm dứt hợp đồng'))
    );
  }
}
