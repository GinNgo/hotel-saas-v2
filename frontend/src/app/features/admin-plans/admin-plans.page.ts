import { actionError, closeEditor, confirmedAction } from '../../shared/confirmed-action';
import { billingCycleLabel } from '../../core/utils/billing-cycle';
import { contractMonths, discountFields, planDiscounts, termPrice } from '../../core/utils/admin-plan-pricing';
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
import { AdminPlansService } from '../../core/services/admin-plans.service';
import { AlertService } from '../../core/services/alert.service';
import { AdminSubscriptionPlanDto, UpdateSubscriptionPlanRequest } from '../../core/models/admin-plan.model';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SkeletonTableComponent } from '../../shared/components/skeleton-table/skeleton-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { I18nService, TranslatePipe } from '../../core/i18n';
import { AdminList, AdminListControlsComponent } from '../admin-list-controls';

@Component({
  selector: 'app-admin-plans-page',
  standalone: true,
  imports: [CommonModule, FormsModule, A11yModule, PageHeaderComponent, SkeletonTableComponent, VndCurrencyPipe, TranslatePipe, AdminListControlsComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-8 max-w-7xl mx-auto pb-12">
      <!-- Header -->
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
            <i class="pi pi-shield text-xs" aria-hidden="true"></i> Platform Administrator
          </span>
          <span class="text-xs text-slate-600 dark:text-slate-400">Quản trị Hệ sinh thái SaaS</span>
        </div>

        <app-page-header
          [title]="'adminPlans.title' | t"
          [subtitle]="'adminPlans.subtitle' | t"
        >
          <button
            type="button"
            (click)="loadPlans()" [disabled]="busy()"
            class="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <i class="pi pi-refresh" [class.animate-spin]="isLoading()" aria-hidden="true"></i>
            <span>{{ 'common.refresh' | t }}</span>
          </button>
          <button
            type="button"
            (click)="openCreateModal()" [disabled]="busy()"
            class="min-h-11 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <i class="pi pi-plus" aria-hidden="true"></i>
            <span>{{ 'adminPlans.createPlan' | t }}</span>
          </button>
        </app-page-header>
      </div>

      @if (loadFailed()) {
        <div role="alert" class="flex flex-wrap items-center justify-between gap-3">
          <span>{{ 'dashboard.platform.plansError' | t }}</span>
          <button type="button" class="min-h-11 px-4 font-semibold underline" (click)="loadPlans()">{{ 'common.retry' | t }}</button>
        </div>
      }
      @if (isLoading() && !hasLoaded()) {
        <app-skeleton-table [rows]="5" />
      }
      @if (hasLoaded()) {
      <!-- Stats Overview -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{{ 'adminPlans.totalPlans' | t }}</div>
            <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{{ plans().length }}</div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-lg">
            <i class="pi pi-box" aria-hidden="true"></i>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{{ 'adminPlans.activePlans' | t }}</div>
            <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{{ activePlansCount() }}</div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center text-lg">
            <i class="pi pi-check-circle" aria-hidden="true"></i>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{{ 'adminPlans.mostPopularPlan' | t }}</div>
            <div class="text-base font-bold text-indigo-700 dark:text-indigo-300 mt-1 truncate max-w-[180px]">
              {{ popularPlanName() || 'Chưa thiết lập' }}
            </div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center text-lg">
            <i class="pi pi-star-fill" aria-hidden="true"></i>
          </div>
        </div>
      </div>

      @if (plans().length) {
        <app-admin-list-controls [controls]="list"
          [placeholder]="vi() ? 'Tìm tên, mã gói, mô tả, tính năng' : 'Search name, code, description, features'" />
      }
      <!-- Pricing Plans Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @for (plan of list.rows(); track plan.id) {
          <div
            class="relative rounded-2xl border transition-all duration-200 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
            [class.border-indigo-500]="plan.isPopular"
            [class.shadow-md]="plan.isPopular"
            [class.border-slate-200]="!plan.isPopular"
            [class.dark:border-slate-700]="!plan.isPopular"
            [class.opacity-60]="!plan.isActive"
          >
            @if (plan.isPopular) {
              <div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                <i class="pi pi-bolt text-xs" aria-hidden="true"></i> Gói phổ biến nhất
              </div>
            }

            <div>
              <!-- Top Card Info -->
              <div class="flex items-center justify-between mb-3">
                <span class="px-2.5 py-1 text-xs font-mono font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  {{ plan.code }}
                </span>
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
                  [class.bg-emerald-50]="plan.isActive"
                  [class.text-emerald-700]="plan.isActive"
                  [class.bg-slate-100]="!plan.isActive"
                  [class.text-slate-600]="!plan.isActive"
                >
                  <span class="w-1.5 h-1.5 rounded-full" [class.bg-emerald-500]="plan.isActive" [class.bg-slate-400]="!plan.isActive" aria-hidden="true"></span>
                  {{ plan.isActive ? 'Đang mở' : 'Đã ẩn' }}
                </span>
              </div>

              <h3 class="text-xl font-bold text-slate-900 dark:text-slate-100">{{ plan.name }}</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[36px] line-clamp-2">
                {{ visibleDescription(plan) || 'Chưa có mô tả cho gói này.' }}
              </p>

              <!-- Price Box -->
              <div class="my-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100/80 dark:border-slate-700">
                <div class="flex items-baseline gap-1 tabular-nums">
                  <span class="text-2xl font-black text-slate-900 dark:text-slate-100">
                    {{ plan.monthlyPrice | vndCurrency }}
                  </span>
                  <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">/ tháng</span>
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  Gói năm: <span class="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">{{ plan.yearlyPrice | vndCurrency }}</span>
                </div>
                <div class="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>Tenant đang dùng: <strong class="text-indigo-700 dark:text-indigo-300">{{ plan.activeTenantsCount ?? '—' }}</strong></span>
                  <span>MRR ước tính: <strong class="text-emerald-700 dark:text-emerald-400 tabular-nums">{{ plan.estimatedMonthlyRevenue == null ? '—' : (plan.estimatedMonthlyRevenue | vndCurrency) }}</strong></span>
                </div>
              </div>

              <!-- Quotas -->
              <div class="space-y-2.5 mb-5 pb-5 border-b border-slate-100 dark:border-slate-800 tabular-nums">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <i class="pi pi-home text-indigo-500" aria-hidden="true"></i> Số cơ sở / chi nhánh
                  </span>
                  <span class="font-bold text-slate-900 dark:text-slate-100">{{ plan.maxProperties + ' cơ sở' }}</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <i class="pi pi-th-large text-emerald-500" aria-hidden="true"></i> Giới hạn phòng
                  </span>
                  <span class="font-bold text-slate-900 dark:text-slate-100">
                    {{ plan.maxRooms + ' phòng' }}
                  </span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <i class="pi pi-users text-amber-500" aria-hidden="true"></i> Tài khoản nhân viên
                  </span>
                  <span class="font-bold text-slate-900 dark:text-slate-100">{{ plan.maxStaff + ' nhân viên' }}</span>
                </div>
              </div>

              <!-- Features List -->
              <div class="space-y-2 mb-6">
                <div class="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Tính năng bao gồm:</div>
                @for (feat of visibleFeatures(plan); track feat) {
                  <div class="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <i class="pi pi-check text-emerald-600 dark:text-emerald-400 mt-0.5 text-xs" aria-hidden="true"></i>
                    <span>{{ feat }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Card Actions -->
            <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                (click)="toggleActive(plan)" [disabled]="busy()"
                class="min-h-11 text-xs font-medium px-3.5 py-2 rounded-xl border transition-colors cursor-pointer"
                [class.border-slate-200]="plan.isActive"
                [class.text-slate-600]="plan.isActive"
                [class.hover:bg-slate-50]="plan.isActive"
                [class.border-emerald-200]="!plan.isActive"
                [class.text-emerald-700]="!plan.isActive"
                [class.hover:bg-emerald-50]="!plan.isActive"
              >
                {{ plan.isActive ? 'Tạm ẩn gói' : 'Kích hoạt lại' }}
              </button>

              <button
                type="button"
                (click)="openEditModal(plan)" [disabled]="busy()"
                class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
              >
                <i class="pi pi-pencil text-xs" aria-hidden="true"></i>
                <span>Sửa cấu hình</span>
              </button>
            </div>
          </div>
        } @empty {
          <app-empty-state class="col-span-full"
            [title]="(plans().length ? 'common.noResults' : 'adminPlans.emptyTitle') | t"
            description=""
            [actionLabel]="(plans().length ? 'common.clear' : 'adminPlans.createPlan') | t"
            (actionClick)="plans().length ? list.reset() : openCreateModal()" />
        }
      </div>
      }
    </div>

    <!-- Plan Form Modal (Create / Edit) -->
    @if (showModal()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-modal-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (click)="closeModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[65] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
      >
          <div
            (click)="$event.stopPropagation()" [attr.inert]="isSaving() ? '' : null"
            class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700 w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150"
          >
            <!-- Modal Header -->
            <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 id="plan-modal-title" class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {{ isEditing() ? 'Chỉnh sửa Gói: ' + currentEditPlan()?.code : 'Tạo Gói Dịch Vụ Mới' }}
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Cấu hình thông số hạn mức, giá bán và đặc quyền gói</p>
              </div>
              <button
                type="button"
                (click)="closeModal()" [disabled]="busy()"
                aria-label="Đóng cửa sổ cấu hình gói dịch vụ"
                class="min-w-11 min-h-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <i class="pi pi-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            <!-- Modal Body -->
            <div class="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="plan-code-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mã Gói (Code)</label>
                  <input
                    id="plan-code-input"
                    type="text"
                    [(ngModel)]="formCode"
                    [disabled]="isEditing()"
                    placeholder="VD: STARTER, PRO, VIP"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label for="plan-name-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tên Hiển Thị</label>
                  <input
                    id="plan-name-input"
                    type="text"
                    [(ngModel)]="formName"
                    placeholder="VD: Gói Chuyên Nghiệp"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="plan-monthly-price" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Giá theo Tháng (VNĐ)</label>
                  <input
                    id="plan-monthly-price"
                    type="number"
                    [(ngModel)]="formMonthlyPrice"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  />
                </div>
                <div>
                  <label for="plan-yearly-price" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Giá theo Năm (VNĐ)</label>
                  <input
                    id="plan-yearly-price"
                    type="number"
                    [(ngModel)]="formYearlyPrice"
                    class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  />
                </div>
              </div>

              <fieldset class="space-y-2">
                <legend class="text-sm font-semibold text-slate-900 dark:text-slate-100">Giảm giá so với trả từng tháng</legend>
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (term of terms; track term.field) {
                    <div class="min-w-0">
                      <label [for]="term.field" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">{{ term.label }} (%)</label>
                      <input type="number" required min="0" max="99.99" step="0.01" [id]="term.field"
                        [(ngModel)]="formDiscounts[term.field]" [attr.aria-describedby]="term.field + '-hint'"
                        [attr.aria-invalid]="!validDiscount(formDiscounts[term.field])"
                        class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums focus-visible:ring-2 focus-visible:ring-indigo-500" />
                      <div [id]="term.field + '-hint'" class="text-xs mt-1 text-slate-600 dark:text-slate-300 tabular-nums">
                        @if (!validDiscount(formDiscounts[term.field])) {
                          <span class="text-rose-700 dark:text-rose-300">Nhập từ 0 đến 99,99%, tối đa 2 chữ số thập phân.</span>
                        } @else if (formMonthlyPrice != null && formMonthlyPrice >= 0) {
                          @let total = termPrice(formMonthlyPrice, term.months, formDiscounts[term.field]);
                          <strong>{{ total | vndCurrency }}</strong> · Tiết kiệm {{ (formMonthlyPrice * term.months - total) | vndCurrency }}
                        }
                      </div>
                    </div>
                  }
                </div>
              </fieldset>

              <div>
                <label for="plan-description" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mô Tả Gói</label>
                <textarea
                  id="plan-description"
                  [(ngModel)]="formDescription"
                  rows="2"
                  placeholder="Mô tả mục tiêu và đối tượng sử dụng phù hợp..."
                  class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                ></textarea>
              </div>

              <!-- Quotas -->
              <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-4">
                <div class="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Hạn mức tài nguyên</div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label for="plan-max-props" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Số cơ sở (Chi nhánh)</label>
                    <input
                      id="plan-max-props"
                      type="number"
                      [(ngModel)]="formMaxProperties"
                      class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                  <div>
                    <label for="plan-max-rooms" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Số phòng tối đa</label>
                    <input
                      id="plan-max-rooms"
                      type="number"
                      [(ngModel)]="formMaxRooms"
                      class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                  <div>
                    <label for="plan-max-staff" class="block text-xs text-slate-600 dark:text-slate-300 mb-1">Số nhân viên</label>
                    <input
                      id="plan-max-staff"
                      type="number"
                      [(ngModel)]="formMaxStaff"
                      class="w-full min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <!-- Features -->
              <div>
                <label for="plan-new-feature" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Danh sách tính năng</label>
                <div class="flex gap-2 mb-2">
                  <input
                    id="plan-new-feature"
                    type="text"
                    [(ngModel)]="newFeatureInput"
                    (keydown.enter)="addFeature()"
                    placeholder="Nhập tính năng và nhấn Thêm..."
                    class="flex-1 min-h-11 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    (click)="addFeature()"
                    class="min-h-11 px-4 py-2 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 rounded-xl cursor-pointer"
                  >
                    Thêm
                  </button>
                </div>

                <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  @for (f of formFeatures(); track $index) {
                    <span class="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 text-xs bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg">
                      <span>{{ f }}</span>
                      <button
                        type="button"
                        (click)="removeFeature($index)"
                        [attr.aria-label]="'Xóa tính năng ' + f"
                        class="min-w-11 min-h-11 -my-2 inline-flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <i class="pi pi-times text-xs" aria-hidden="true"></i>
                      </button>
                    </span>
                  }
                  @if (formFeatures().length === 0) {
                    <span class="text-xs text-slate-400 p-1">Chưa có tính năng nào được thêm.</span>
                  }
                </div>
              </div>

              <!-- Options Checkboxes -->
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <label class="flex items-center gap-2 min-h-11 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="formIsPopular" class="w-4 h-4 rounded text-indigo-600" />
                  <span>Gói nổi bật</span>
                </label>
                <label class="flex items-center gap-2 min-h-11 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="formHasReports" class="w-4 h-4 rounded text-indigo-600" />
                  <span>Báo cáo AI (Pro và Enterprise)</span>
                </label>
                <label class="flex items-center gap-2 min-h-11 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="formIsActive" class="w-4 h-4 rounded text-indigo-600" />
                  <span>Kích hoạt ngay</span>
                </label>
              </div>
            </div>

            <!-- Modal Footer -->
            <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="closeModal()" [disabled]="busy()"
                class="min-h-11 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                (click)="savePlan()"
                [disabled]="busy()"
                class="min-h-11 inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <i class="pi pi-check" [class.animate-spin]="isSaving()" aria-hidden="true"></i>
                <span>{{ isSaving() ? 'Đang lưu...' : (isEditing() ? 'Cập nhật' : 'Tạo gói') }}</span>
              </button>
            </div>
          </div>
        </div>
      }
  `
})
export class AdminPlansPage implements OnInit {
  private readonly plansService = inject(AdminPlansService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly plans = signal<AdminSubscriptionPlanDto[]>([]);
  readonly vi = inject(I18nService).isVietnamese;
  readonly list = new AdminList<AdminSubscriptionPlanDto>(this.plans, [
    { key: 'name', label: 'adminPlans.planName', value: p => p.name },
    { key: 'code', label: 'adminPlans.planCode', value: p => p.code },
    { key: 'monthlyPrice', label: 'adminPlans.monthlyPrice', value: p => p.monthlyPrice },
    { key: 'yearlyPrice', label: 'adminPlans.yearlyPrice', value: p => p.yearlyPrice },
    { key: 'maxStaff', label: 'adminPlans.maxUsers', value: p => p.maxStaff },
    { key: 'activeTenantsCount', label: 'dashboard.platform.partners', value: p => p.activeTenantsCount },
    { key: 'estimatedMonthlyRevenue', label: 'dashboard.platform.mrr', value: p => p.estimatedMonthlyRevenue },
    { key: 'maxProperties', label: 'adminPlans.maxProperties', value: p => p.maxProperties },
    { key: 'maxRooms', label: 'adminPlans.maxRooms', value: p => p.maxRooms },
    { key: 'isPopular', label: 'adminPlans.isPopular', value: p => p.isPopular ? 0 : 1 },
    { key: 'isActive', label: 'common.status', value: p => p.isActive ? 0 : 1 },
  ], p => [p.name, p.code, this.visibleDescription(p), ...this.visibleFeatures(p), p.description, ...(p.features ?? [])].join(' '));

  readonly isLoading = signal(false);
  readonly hasLoaded = signal(false);
  readonly loadFailed = signal(false);
  readonly isSaving = signal(false);
  readonly confirming = signal(false);
  readonly busy = computed(() => this.isSaving() || this.confirming() || this.isLoading());
  readonly showModal = signal(false);
  readonly isEditing = signal(false);
  readonly currentEditPlan = signal<AdminSubscriptionPlanDto | null>(null);

  readonly terms = (Object.keys(discountFields) as Array<keyof typeof discountFields>).map(cycle => ({
    field: discountFields[cycle], months: contractMonths[cycle], label: billingCycleLabel(cycle)
  }));
  formDiscounts = planDiscounts();
  readonly termPrice = termPrice;

  validDiscount(value: number): boolean {
    return Number.isFinite(value) && value >= 0 && value <= 99.99 && Number(value.toFixed(2)) === value;
  }

  formCode = '';
  formName = '';
  formMonthlyPrice = 299000;
  formYearlyPrice = 2990000;
  formDescription = '';
  formMaxRooms = 15;
  formMaxProperties = 1;
  formMaxStaff = 3;
  readonly formFeatures = signal<string[]>([]);
  newFeatureInput = '';
  formIsPopular = false;
  formHasVnPay = false;
  formHasReports = false;
  formIsActive = true;

  readonly activePlansCount = computed(() => this.plans().filter(p => p.isActive).length);
  readonly popularPlanName = computed(() => this.plans().find(p => p.isPopular)?.name || '');

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event?: Event): void {
    if (!event?.defaultPrevented) void this.closeModal();
  }

  private initialForm = '';

  private snapshot(): string {
    return JSON.stringify([
      this.formCode, this.formName, this.formMonthlyPrice, this.formYearlyPrice, this.formDiscounts,
      this.formDescription, this.formMaxRooms, this.formMaxProperties, this.formMaxStaff,
      this.formFeatures(), this.newFeatureInput, this.formIsPopular, this.formHasReports, this.formIsActive
    ]);
  }

  hasUnsavedChanges(): boolean {
    return this.showModal() && this.snapshot() !== this.initialForm;
  }

  closeModal(): Promise<void> {
    if (this.isSaving()) return Promise.resolve();
    return closeEditor(this.showModal, this.hasUnsavedChanges(), this.confirming, this.alertService, this.destroyRef);
  }

  ngOnInit(): void {
    this.loadPlans();
  }

  loadPlans(): void {
    if (this.busy() || this.showModal()) return;
    this.loadFailed.set(false);
    this.isLoading.set(true);
    this.plansService
      .getAllPlans()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.plans.set(data);
          this.hasLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          this.loadFailed.set(true);
          this.isLoading.set(false);
        }
      });
  }

  openCreateModal(): void {
    if (this.busy() || this.showModal()) return;
    this.isEditing.set(false);
    this.currentEditPlan.set(null);
    this.formDiscounts = planDiscounts();
    this.formCode = '';
    this.formName = '';
    this.formMonthlyPrice = 299000;
    this.formYearlyPrice = 2990000;
    this.formDescription = '';
    this.formMaxRooms = 20;
    this.formMaxProperties = 1;
    this.formMaxStaff = 5;
    this.formFeatures.set([
      'Quản lý sơ đồ phòng trực quan',
      'Đặt phòng theo Giờ, Đêm, Ngày',
      'In hóa đơn VietQR tự động'
    ]);
    this.newFeatureInput = '';
    this.formIsPopular = false;
    this.formHasVnPay = false;
    this.formHasReports = false;
    this.formIsActive = true;
    this.initialForm = this.snapshot();
    this.showModal.set(true);
  }

  private isPaidTier(plan: AdminSubscriptionPlanDto): boolean {
    const code = plan.code.trim().toUpperCase();
    return ['PRO', 'PROFESSIONAL', 'ENTERPRISE', 'ENT'].includes(code)
      || (!['STARTER', 'BASIC'].includes(code) && plan.sortOrder >= 2);
  }

  private isLegacyCopy(plan: AdminSubscriptionPlanDto, text: string): boolean {
    return /vn\s*pay|không giới hạn|unlimited|dưới 15 phòng|SLA|P&L|khóa từ|24\/7|loyalty|tích điểm|thanh toán tự động|toàn bộ tính năng gói|hỗ trợ chuỗi tối đa|báo cáo doanh thu & công suất cơ bản/i.test(text)
      || ((!this.isPaidTier(plan) || !plan.hasAdvancedReports) && /\bAI\b|\bADR\b|\bRevPAR\b|trí tuệ nhân tạo|gợi ý giá|báo cáo nâng cao/i.test(text))
      || (!this.isPaidTier(plan) && /\bkho\b|giá vốn|lợi nhuận|inventory|profit/i.test(text));
  }

  visibleDescription(plan: AdminSubscriptionPlanDto): string {
    const description = plan.description ?? '';
    return this.isLegacyCopy(plan, description) ? '' : description;
  }

  visibleFeatures(plan: AdminSubscriptionPlanDto): string[] {
    const features = new Set([
      'Danh mục và bán dịch vụ theo cơ sở, ghi vào hóa đơn phòng',
      'Báo cáo doanh thu và công suất',
    ]);
    if (this.isPaidTier(plan)) {
      features.add('Quản lý tồn kho, giá vốn và lợi nhuận gộp dịch vụ');
      if (plan.hasAdvancedReports) {
        features.add('Giá phòng bình quân (ADR) và doanh thu trên mỗi phòng khả dụng (RevPAR)');
        features.add('Xem và áp dụng gợi ý giá phòng AI');
        features.add('Tóm tắt doanh thu và ưu tiên hành động bằng AI');
      }
    }
    for (const text of plan.features) {
      if (text && !this.isLegacyCopy(plan, text)) features.add(text);
    }
    return [...features];
  }

  openEditModal(plan: AdminSubscriptionPlanDto): void {
    if (this.busy() || this.showModal()) return;
    this.isEditing.set(true);
    this.currentEditPlan.set(plan);
    this.formDiscounts = planDiscounts(plan);
    this.formCode = plan.code;
    this.formName = plan.name;
    this.formMonthlyPrice = plan.monthlyPrice;
    this.formYearlyPrice = plan.yearlyPrice;
    this.formDescription = plan.description || '';
    this.formMaxRooms = plan.maxRooms;
    this.formMaxProperties = plan.maxProperties;
    this.formMaxStaff = plan.maxStaff;
    this.formFeatures.set([...plan.features]);
    this.newFeatureInput = '';
    this.formIsPopular = plan.isPopular;
    this.formHasVnPay = plan.hasVnPay;
    this.formHasReports = plan.hasAdvancedReports;
    this.formIsActive = plan.isActive;
    this.initialForm = this.snapshot();
    this.showModal.set(true);
  }


  addFeature(): void {
    const val = this.newFeatureInput.trim();
    if (val) {
      this.formFeatures.update(f => [...f, val]);
      this.newFeatureInput = '';
    }
  }

  removeFeature(index: number): void {
    this.formFeatures.update(f => f.filter((_, i) => i !== index));
  }

  savePlan(): void {
    if (this.busy() || !this.showModal()) return;
    if (this.terms.some(term => !this.validDiscount(this.formDiscounts[term.field]))) {
      this.alertService.error('Mức giảm phải từ 0 đến 99,99% và có tối đa 2 chữ số thập phân.');
      return;
    }
    if (!this.formName.trim()) {
      this.alertService.error('Vui lòng nhập tên gói dịch vụ');
      return;
    }

    if (this.formName.trim().length > 150 || this.formCode.trim().length > 50) {
      this.alertService.error('Tên gói tối đa 150 ký tự và mã gói tối đa 50 ký tự.');
      return;
    }
    if ([this.formMonthlyPrice, this.formYearlyPrice].some(price => !Number.isFinite(price) || price < 0)) {
      this.alertService.error('Vui lòng nhập giá tháng và năm từ 0 trở lên.');
      return;
    }
    if ([this.formMaxRooms, this.formMaxProperties, this.formMaxStaff]
      .some(limit => !Number.isInteger(limit) || limit <= 0 || limit > 2147483647)) {
      this.alertService.error('Giới hạn phòng, chi nhánh và nhân viên phải là số nguyên dương hợp lệ.');
      return;
    }
    if (!this.formCode.trim()) {
      this.alertService.error('Vui lòng nhập mã gói');
      return;
    }
    const plan = this.currentEditPlan();
    const req: UpdateSubscriptionPlanRequest = {
      name: this.formName.trim(),
      monthlyPrice: this.formMonthlyPrice,
      yearlyPrice: this.formYearlyPrice,
      ...this.formDiscounts,
      description: this.formDescription,
      maxRooms: this.formMaxRooms,
      maxProperties: this.formMaxProperties,
      maxStaff: this.formMaxStaff,
      features: this.formFeatures(),
      isPopular: this.formIsPopular,
      sortOrder: plan?.sortOrder ?? this.plans().length + 1,
      hasVnPay: this.formHasVnPay,
      hasAdvancedReports: this.formHasReports,
      isActive: this.formIsActive
    };
    this.isSaving.set(true);
    const request = plan
      ? this.plansService.updatePlan(plan.id, req)
      : this.plansService.createPlan({ ...req, code: this.formCode.trim().toUpperCase() });
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showModal.set(false);
        this.alertService.success(plan ? 'Đã cập nhật gói dịch vụ thành công!' : 'Đã tạo mới gói dịch vụ thành công!');
        this.loadPlans();
      },
      error: err => {
        this.isSaving.set(false);
        this.alertService.error(actionError(err, plan ? 'Lỗi khi cập nhật gói' : 'Lỗi khi tạo gói mới'));
      }
    });
  }

  async toggleActive(plan: AdminSubscriptionPlanDto): Promise<void> {
    if (this.busy() || this.showModal()) return;
    const action = plan.isActive ? 'Tạm ẩn' : 'Kích hoạt lại';
    return confirmedAction(this.confirming, this.destroyRef,
      () => this.alertService.confirmAction({
        title: `${action} gói dịch vụ?`,
        text: `${plan.name} (${plan.code})`,
        confirmButtonText: action
      }),
      () => this.plansService.toggleActive(plan.id),
      updated => {
        this.plans.update(list => list.map(p => p.id === updated.id ? updated : p));
        this.alertService.success(updated.isActive
          ? `Đã kích hoạt lại gói ${updated.name}`
          : `Đã tạm ẩn gói ${updated.name}`);
      },
      err => this.alertService.error(actionError(err, 'Không thể đổi trạng thái gói'))
    );
  }
}
