import { loadAllPages } from '../../core/utils/load-all-pages';
import { SubscriptionService } from '../../core/services/subscription.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { LocalListService } from '../../core/services/list-query.service';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, HostListener, OnInit, OnDestroy, inject, signal, computed, effect, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePicker } from 'primeng/datepicker';
import { parseCalendarDate, formatCalendarDate, getTodayVnDateString, addDaysToDateString } from '../../core/utils/date-time.util';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { RateService } from '../../core/services/rate.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { AiService, DynamicPricingSummaryDto, RoomTypePricingRecommendationDto } from '../../core/services/ai.service';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes.guard';
import { RoomTypeRateDto, RoomTypeRateAuditDto, CreateRoomTypeRateRequest } from '../../core/models/rate.model';
import { RoomTypeDto } from '../../core/models/room-type.model';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SkeletonTableComponent } from '../../shared/components/skeleton-table/skeleton-table.component';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { TranslatePipe } from '../../core/i18n';
import { ContextSelectorDialogComponent } from '../auth/context-selector/context-selector.dialog';

interface ApiErrorShape {
  status?: number;
  error?: { message?: string; title?: string };
  message?: string;
}

export { getTodayVnDateString, addDaysToDateString };

@Component({
  selector: 'app-rates',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListSortHeaderComponent, PaginationComponent, ListControlsComponent,
    CommonModule, A11yModule, FormsModule, ReactiveFormsModule, EmptyStateComponent, SkeletonTableComponent, DatePicker, VndCurrencyPipe, TranslatePipe, ContextSelectorDialogComponent],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div class="flex items-center gap-2.5">
            <h1 class="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">{{ 'rates.title' | t }}</h1>
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {{ 'rates.branchBadge' | t }}
            </span>
            @if (!canUpdate()) {
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800 border border-amber-200">
                {{ 'rates.readOnlyBadge' | t }}
              </span>
            }
          </div>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {{ 'rates.subtitle' | t }}
          </p>
        </div>

        <!-- Top Actions -->
        <div class="flex items-center gap-2">
          <!-- Chi nhánh hiện tại -->
          <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-xs text-slate-700 dark:text-slate-200 font-medium border border-slate-200/70 dark:border-slate-700/70">
            <i class="pi pi-building text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
            <span>{{ authService.activePropertyName() || ('rates.unselectedBranch' | t) }}</span>
          </div>

          <!-- Timezone Indicator -->
          <div class="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 font-medium border border-slate-200/60 dark:border-slate-700/60" title="Múi giờ Asia/Ho_Chi_Minh">
            <i class="pi pi-clock text-slate-500 dark:text-slate-400" aria-hidden="true"></i>
            <span>UTC+7</span>
          </div>

          <!-- Nút Gợi ý giá AI -->
          @if (canReadAi() && propertyId()) {
            <button
              type="button"
              (click)="toggleAiPricingPanel()"
              [disabled]="!propertyId()"
              [attr.aria-expanded]="showAiPanel()"
              [title]="'rates.ai.toggleAria' | t"
              class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold text-xs transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <i class="pi pi-sparkles text-sm text-indigo-600" aria-hidden="true"></i>
              <span>{{ (showAiPanel() ? 'rates.ai.toggleClose' : 'rates.ai.toggleOpen') | t }}</span>
            </button>
          }

          <!-- Nút Thiết lập bảng giá -->
          @if (canUpdate() && selectedRoomTypeId()) {
            <button
              type="button"
              (click)="openCreateModal()"
              [disabled]="isSaving() || isLoadingRates() || !propertyId()"
              [title]="'rates.createButtonAria' | t"
              class="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <i class="pi pi-plus text-sm"></i>
              <span>{{ 'rates.createButton' | t }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Không có quyền hoặc chưa chọn chi nhánh -->
      @if (!canRead()) {
        <app-empty-state
          iconClass="pi pi-lock"
          title="Không có quyền truy cập"
          description="Bạn không có quyền xem cấu hình bảng giá phòng (yêu cầu quyền ROOM_TYPES.Read)."
        />
      } @else if (!propertyId()) {
        <app-empty-state
          iconClass="pi pi-building"
          title="Chưa chọn chi nhánh làm việc"
          description="Vui lòng chọn chi nhánh làm việc để xem và thiết lập bảng giá theo giờ/đêm của cơ sở."
          actionLabel="Chọn chi nhánh làm việc"
          actionIcon="pi pi-building"
          (actionClick)="openContextSelector()"
        />
      } @else {
        <!-- AI Dynamic Pricing Panel -->
        @if (showAiPanel() && canReadAi()) {
          <section [attr.aria-label]="'rates.ai.panelAria' | t" class="bg-gradient-to-br from-indigo-50 via-white to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 rounded-2xl border border-indigo-200/90 dark:border-indigo-800/70 p-5 shadow-2xs space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-indigo-100 dark:border-slate-800 pb-4">
              <div class="space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
                    <i class="pi pi-sparkles text-[10px]" aria-hidden="true"></i>
                    {{ 'rates.ai.badge' | t }}
                  </span>
                  @if (aiPricingSummary(); as summary) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                      Công suất chung: {{ summary.overallOccupancyRate | number:'1.0-1' }}% ({{ summary.marketDemandLevel }})
                    </span>
                  }
                </div>
                <h2 class="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {{ 'rates.ai.title' | t }}
                </h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">
                  {{ 'rates.ai.subtitle' | t }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2.5">
                <div class="flex items-center gap-1.5">
                  <label for="ai-target-date" class="text-xs font-semibold text-slate-700 dark:text-slate-200">{{ 'rates.ai.fromDateLabel' | t }}</label>
                  <input
                    id="ai-target-date"
                    type="date"
                    [ngModel]="aiTargetDate()"
                    (ngModelChange)="aiTargetDate.set($event)"
                    [min]="minEffectiveFromDate"
                    class="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500"
                  />
                </div>

                <div class="flex items-center gap-1.5">
                  <label for="ai-duration-days" class="text-xs font-semibold text-slate-700 dark:text-slate-200">{{ 'rates.ai.durationLabel' | t }}</label>
                  <select
                    id="ai-duration-days"
                    [ngModel]="aiEffectiveDays()"
                    (ngModelChange)="aiEffectiveDays.set(+$event)"
                    class="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <option [value]="1">1 ngày</option>
                    <option [value]="3">3 ngày</option>
                    <option [value]="7">7 ngày</option>
                  </select>
                </div>

                <button
                  type="button"
                  (click)="loadAiPricingRecommendations()"
                  [disabled]="isLoadingAiPricing()"
                  class="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  <i class="pi pi-refresh text-xs" [class.pi-spin]="isLoadingAiPricing()" aria-hidden="true"></i>
                  <span>{{ 'rates.ai.reanalyze' | t }}</span>
                </button>
              </div>
            </div>

            @if (aiPricingError()) {
              <div role="alert" class="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
                <span>{{ aiPricingError() }}</span>
                <button
                  type="button"
                  (click)="loadAiPricingRecommendations()"
                  class="min-h-[44px] px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                >
                  Thử lại
                </button>
              </div>
            } @else if (isLoadingAiPricing()) {
              <div role="status" aria-live="polite" aria-busy="true" class="py-6 text-center text-xs text-slate-600 dark:text-slate-300">
                <i class="pi pi-spin pi-spinner mr-2 text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                Đang tính toán mức giá đề xuất từ dữ liệu công suất phòng...
              </div>
            } @else if (aiPricingSummary()?.recommendations?.length) {
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                @for (rec of aiPricingSummary()!.recommendations; track rec.roomTypeId) {
                  <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 p-4 flex flex-col justify-between gap-3 shadow-2xs">
                    <div class="space-y-2">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">{{ rec.roomTypeName }}</h3>
                          <p class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            Đã đặt: {{ rec.bookedRooms }}/{{ rec.totalRooms }} phòng ({{ rec.occupancyRate | number:'1.0-1' }}%)
                          </p>
                        </div>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
                          {{ rec.strategy }} ({{ rec.surgeMultiplier }}x)
                        </span>
                      </div>

                      <div class="flex items-baseline gap-3 pt-1">
                        <div>
                          <span class="block text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">{{ 'rates.ai.basePriceLabel' | t }}</span>
                          <span class="text-xs font-medium text-slate-500 dark:text-slate-400 line-through tabular-nums">{{ rec.basePrice | vndCurrency }}</span>
                        </div>
                        <i class="pi pi-arrow-right text-[10px] text-slate-400" aria-hidden="true"></i>
                        <div>
                          <span class="block text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">{{ 'rates.ai.recommendedPriceLabel' | t }}</span>
                          <strong class="text-base font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{{ rec.recommendedPrice | vndCurrency }}</strong>
                          <span class="block text-[11px] font-semibold tabular-nums" [ngClass]="rec.recommendedPrice >= rec.basePrice ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'">
                            {{ formatPriceChangePercent(rec) }} {{ 'rates.ai.vsBasePrice' | t }}
                          </span>
                        </div>
                      </div>

                      @if (exceedsSafePriceBounds(rec)) {
                        <div
                          role="note"
                          data-testid="ai-price-bounds-warning"
                          class="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2"
                        >
                          <i class="pi pi-exclamation-triangle text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" aria-hidden="true"></i>
                          <div class="space-y-0.5">
                            <span class="inline-flex items-center font-bold">
                              {{ 'rates.ai.safetyWarningBadge' | t: { threshold: aiPriceDeltaWarningThresholdPercent } }}
                            </span>
                            <p class="leading-relaxed">
                              {{ 'rates.ai.safetyWarningDetail' | t: { delta: formatPriceChangePercent(rec), threshold: aiPriceDeltaWarningThresholdPercent } }}
                            </p>
                          </div>
                        </div>
                      }

                      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{{ rec.rationale }}</p>
                    </div>

                    <div class="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end gap-2">
                      @if (canUpdate()) {
                        <button
                          type="button"
                          (click)="prefillRateFromAiRecommendation(rec)"
                          class="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        >
                          {{ 'rates.ai.manualEdit' | t }}
                        </button>
                      }
                      @if (canApplyAi()) {
                        <button
                          type="button"
                          (click)="applyAiRecommendation(rec)"
                          [disabled]="applyingAiRoomTypeId() === rec.roomTypeId"
                          class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                        >
                          @if (applyingAiRoomTypeId() === rec.roomTypeId) {
                            <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                          } @else {
                            <i class="pi pi-check text-xs" aria-hidden="true"></i>
                          }
                          <span>{{ 'rates.ai.applyButton' | t }}</span>
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else if (aiPricingSummary()) {
              <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300">
                {{ aiPricingSummary()?.message || 'Chưa có hạng phòng nào cần điều chỉnh giá cho ngày đã chọn.' }}
              </div>
            }
          </section>
        }

        <!-- Room Type Selector Bar -->
        <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
              <i class="pi pi-tags"></i>
            </div>
            <div>
              <label for="roomTypeSelect" class="block text-xs font-bold text-slate-800">
                {{ 'rates.roomTypeSelectorLabel' | t }}
              </label>
              <p class="text-[11px] text-slate-600">
                {{ 'rates.roomTypeSelectorHint' | t }}
              </p>
            </div>
          </div>

          <div class="w-full sm:w-72">
            <select
              id="roomTypeSelect"
              [value]="selectedRoomTypeId() || ''"
              (change)="onRoomTypeSelectChange($event)"
              class="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-semibold focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              aria-label="Chọn loại phòng"
            >
              <option value="" disabled>{{ 'rates.roomTypePlaceholder' | t }}</option>
              @for (rt of roomTypes(); track rt.id) {
                <option [value]="rt.id">
                  {{ rt.name }} ({{ rt.code }})
                </option>
              }
            </select>
          </div>
        </div>

        <!-- Content Area -->
        @if (isLoadingRoomTypes()) {
          <div class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <app-skeleton-table [rows]="3" />
          </div>
        } @else if (roomTypes().length === 0) {
          <app-empty-state
            iconClass="pi pi-tags"
            title="Chi nhánh chưa có loại phòng"
            description="Chi nhánh hiện tại chưa tạo loại phòng nào. Vui lòng tạo loại phòng ở danh mục trước khi cấu hình bảng giá."
          />
        } @else if (!selectedRoomTypeId()) {
          <app-empty-state
            iconClass="pi pi-arrow-up"
            title="Chưa chọn loại phòng"
            description="Vui lòng chọn một loại phòng từ danh sách phía trên để xem các khoảng giá đang áp dụng và lịch sử thay đổi."
          />
        } @else {
          <!-- Selected Room Type Info Banner & BasePrice Discard Warning -->
          @if (selectedRoomType(); as currentRt) {
            <div class="bg-gradient-to-r from-slate-50 to-emerald-50/30 dark:from-slate-900 dark:to-emerald-950/30 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold text-slate-800 dark:text-slate-100">{{ currentRt.name }}</span>
                  <span class="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400">
                    {{ currentRt.code }}
                  </span>
                  <span class="text-xs text-slate-600 dark:text-slate-300">
                    • Sức chứa: {{ currentRt.maxOccupancy }} khách • {{ currentRt.roomCount }} phòng
                  </span>
                </div>
                <div class="text-xs text-slate-600 dark:text-slate-300">
                  Giá tham chiếu cơ bản: <span class="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">{{ currentRt.basePrice | vndCurrency }}</span>
                </div>
              </div>
              <p class="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-200/60 dark:border-amber-800/70 leading-relaxed">
                <i class="pi pi-info-circle mr-1 text-amber-600 dark:text-amber-400"></i>
                {{ 'rates.referenceHint' | t }}
              </p>
            </div>
          }

          <!-- Tabs Switcher -->
          <div role="group" aria-label="Chuyển giữa bảng giá và lịch sử thay đổi" class="flex items-center gap-2 border-b border-slate-200/80 pb-1">
            <button
              type="button"
              (click)="activeTab.set('rates')"
              class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
              [attr.aria-pressed]="activeTab() === 'rates'"
              [ngClass]="
                activeTab() === 'rates'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              "
            >
              <i class="pi pi-calendar" aria-hidden="true"></i>
              <span>{{ 'rates.tab.active' | t }}</span>
              <span
                class="px-1.5 py-0.2 rounded-full text-[10px] tabular-nums"
                [ngClass]="
                  activeTab() === 'rates'
                    ? 'bg-emerald-800 text-white'
                    : 'bg-slate-200 text-slate-700'
                "
              >
                {{ rates().length }}
              </span>
            </button>

            <button
              type="button"
              (click)="activeTab.set('history')"
              class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
              [attr.aria-pressed]="activeTab() === 'history'"
              [ngClass]="
                activeTab() === 'history'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              "
            >
              <i class="pi pi-history" aria-hidden="true"></i>
              <span>{{ 'rates.tab.history' | t }}</span>
              <span
                class="px-1.5 py-0.2 rounded-full text-[10px] tabular-nums"
                [ngClass]="
                  activeTab() === 'history'
                    ? 'bg-emerald-800 text-white'
                    : 'bg-slate-200 text-slate-700'
                "
              >
                {{ rateHistory().length }}
              </span>
            </button>
          </div>

          <!-- Tab 1: Active & Upcoming Rates Table -->
          @if (activeTab() === 'rates') {
            <select aria-label="Hiệu lực bảng giá" [ngModel]="rateStatus()" (ngModelChange)="rateStatus.set($event)"
              class="mx-4 mt-3 min-h-11 rounded-lg border border-slate-200 bg-transparent px-3 text-sm dark:border-slate-700">
              <option value="all">Mọi thời hạn</option>
              <option value="active">Đang áp dụng</option>
              <option value="upcoming">Sắp áp dụng</option>
              <option value="expired">Hết hiệu lực</option>
            </select>
            <app-list-controls [list]="rateList" [live]="true" placeholder="Tìm ngày, giá hoặc lý do" />
            @if (isLoadingRates()) {
              <div class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <app-skeleton-table [rows]="4" />
              </div>
            } @else if (ratesErrorMessage()) {
              <div role="alert" class="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
                <div class="flex items-center gap-2.5">
                  <i class="pi pi-exclamation-triangle text-xl text-rose-600"></i>
                  <h3 class="font-bold text-sm">Không thể tải dữ liệu bảng giá</h3>
                </div>
                <p class="text-xs text-rose-700 leading-relaxed">{{ ratesErrorMessage() }}</p>
                <button
                  type="button"
                  (click)="loadRatesData()"
                  class="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <i class="pi pi-refresh"></i>
                  <span>Thử lại</span>
                </button>
              </div>
            } @else if (rates().length && !rateList.count()) {
                <p class="px-4 py-3 text-sm" role="status">Không có mức giá phù hợp.</p>
              } @else if (rates().length === 0) {
              <div class="py-12 px-4 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
                <div class="w-12 h-12 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-xl">
                  <i class="pi pi-calendar-times"></i>
                </div>
                <h3 class="text-sm font-bold text-slate-800">Chưa có bảng giá hiệu lực theo ngày</h3>
                <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Loại phòng này chưa được cấu hình bảng giá có thời hạn hiệu lực. Để mở bán và tính tiền đặt phòng, vui lòng tạo bảng giá mới.
                </p>
                @if (canUpdate()) {
                  <div class="pt-2">
                    <button
                      type="button"
                      (click)="openCreateModal()"
                      class="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <i class="pi pi-plus"></i>
                      <span>Thiết lập bảng giá ngay</span>
                    </button>
                  </div>
                }
              </div>
            } @else {
              <div class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <!-- Mobile Stacked Cards (<768px) -->
                <div class="md:hidden divide-y divide-slate-100" data-testid="rates-mobile-cards">
                  @for (rate of rateList.rows(); track rate.id) {
                    <article class="p-4 space-y-3 text-xs">
                      <div class="flex items-start justify-between gap-2">
                        <div class="font-mono font-semibold text-slate-800 flex items-center gap-1.5 flex-wrap">
                          <i class="pi pi-calendar text-slate-400 text-xs" aria-hidden="true"></i>
                          <span>{{ formatDate(rate.effectiveFrom) }}</span>
                          <i class="pi pi-arrow-right text-xs text-slate-400" aria-hidden="true"></i>
                          <span>{{ formatDate(rate.effectiveTo) }}</span>
                        </div>
                        @if (getRateStatus(rate) === 'active') {
                          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                            Đang áp dụng
                          </span>
                        } @else if (getRateStatus(rate) === 'upcoming') {
                          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 shrink-0">
                            <span class="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                            Sắp áp dụng
                          </span>
                        } @else {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 shrink-0">
                            Hết hiệu lực
                          </span>
                        }
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
                        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span class="text-slate-600 block">Gói giờ đầu</span>
                          <strong class="text-slate-800">{{ rate.firstHoursPrice | vndCurrency }}</strong>
                          <span class="text-slate-600"> / {{ rate.firstHours }} giờ</span>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span class="text-slate-600 block">Mỗi giờ thêm</span>
                          <strong class="text-slate-800">{{ rate.additionalHourPrice | vndCurrency }}</strong>
                          <span class="text-slate-600"> / giờ</span>
                        </div>
                        <div class="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                          <span class="text-emerald-700 block font-semibold">Giá qua đêm</span>
                          <strong class="text-emerald-800">{{ rate.nightlyPrice | vndCurrency }}</strong>
                          <span class="text-emerald-700"> / đêm</span>
                        </div>
                      </div>

                      <div class="flex items-center justify-between gap-2 flex-wrap text-slate-500">
                        <span class="italic truncate max-w-full">{{ rate.changeReason || '—' }}</span>
                        <span class="font-mono tabular-nums">{{ formatDateTime(rate.createdAtUtc) }}</span>
                      </div>
                      <ng-container *ngTemplateOutlet="reuseRate; context: { $implicit: rate }" />
                    </article>
                  }
                </div>

                <div class="hidden md:block overflow-x-auto">
                  <table class="w-full text-left border-collapse" aria-label="Bảng giá phòng theo khoảng ngày hiệu lực">
                    <thead>
                      <tr class="border-b border-slate-200/80 bg-slate-50/70 dark:bg-slate-800/70 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        <th [appListSort]="rateList" field="effectiveFrom" class="py-0 px-4">{{ 'rates.table.effectiveRange' | t }}</th>
                        <th scope="col" class="py-3 px-4">{{ 'rates.table.status' | t }}</th>
                        <th [appListSort]="rateList" field="firstHoursPrice" class="py-0 px-4">{{ 'rates.table.firstHours' | t }}</th>
                        <th [appListSort]="rateList" field="additionalHourPrice" class="py-0 px-4">{{ 'rates.table.additionalHour' | t }}</th>
                        <th [appListSort]="rateList" field="nightlyPrice" class="py-0 px-4">{{ 'rates.table.nightlyPrice' | t }}</th>
                        <th scope="col" class="py-3 px-4">{{ 'rates.table.changeReason' | t }}</th>
                        <th scope="col" class="py-3 px-4 text-right">{{ 'rates.table.configuredAt' | t }}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 text-xs">
                      @for (rate of rateList.rows(); track rate.id) {
                        <tr class="hover:bg-slate-50/80 transition-colors">
                          <!-- Khoảng ngày -->
                          <td class="py-3.5 px-4 font-mono font-semibold text-slate-800">
                            <div class="flex items-center gap-1.5">
                              <i class="pi pi-calendar text-slate-400 text-xs"></i>
                              <span>{{ formatDate(rate.effectiveFrom) }}</span>
                              <i class="pi pi-arrow-right text-[10px] text-slate-400"></i>
                              <span>{{ formatDate(rate.effectiveTo) }}</span>
                            </div>
                          </td>

                          <!-- Trạng thái -->
                          <td class="py-3.5 px-4">
                            @if (getRateStatus(rate) === 'active') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                Đang áp dụng
                              </span>
                            } @else if (getRateStatus(rate) === 'upcoming') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                                <span class="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                                Sắp áp dụng
                              </span>
                            } @else {
                              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                                Hết hiệu lực
                              </span>
                            }
                          </td>

                          <!-- Giá giờ đầu -->
                          <td class="py-3.5 px-4 text-slate-700 tabular-nums">
                            <span class="font-bold text-slate-800">{{ rate.firstHoursPrice | vndCurrency }}</span>
                            <span class="text-slate-600 text-[11px]"> / {{ rate.firstHours }} giờ</span>
                          </td>

                          <!-- Giá giờ thêm -->
                          <td class="py-3.5 px-4 text-slate-700 tabular-nums">
                            <span class="font-semibold text-slate-800">{{ rate.additionalHourPrice | vndCurrency }}</span>
                            <span class="text-slate-600 text-[11px]"> / giờ</span>
                          </td>

                          <!-- Giá qua đêm -->
                          <td class="py-3.5 px-4 tabular-nums">
                            <span class="font-bold text-emerald-700">{{ rate.nightlyPrice | vndCurrency }}</span>
                            <span class="text-slate-600 text-[11px]"> / đêm</span>
                          </td>

                          <!-- Lý do -->
                          <td class="py-3.5 px-4 text-slate-500 italic max-w-xs truncate" [title]="rate.changeReason || ''">
                            {{ rate.changeReason || '—' }}
                          </td>

                          <!-- Ngày tạo -->
                          <td class="py-3.5 px-4 text-right text-slate-600 font-mono text-[11px] tabular-nums">
                            {{ formatDateTime(rate.createdAtUtc) }}
                            <ng-container *ngTemplateOutlet="reuseRate; context: { $implicit: rate }" />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
            <app-pagination [page]="rateList.current()" [pageSize]="rateList.pageSize()" [totalCount]="rateList.count()"
          (pageChange)="rateList.page.set($event)" (pageSizeChange)="rateList.resize($event)" />
          }

          <!-- Tab 2: Rate History & Interval Splitting Audit Table -->
          @if (activeTab() === 'history') {
            <app-list-controls [list]="historyList" [live]="true" [placeholder]="'rates.historySearch' | t" />
            @if (isLoadingHistory()) {
              <div class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <app-skeleton-table [rows]="4" />
              </div>
            } @else if (historyErrorMessage()) {
              <div role="alert" class="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
                <div class="flex items-center gap-2.5">
                  <i class="pi pi-exclamation-triangle text-xl text-rose-600"></i>
                  <h3 class="font-bold text-sm">Không thể tải lịch sử thay đổi bảng giá</h3>
                </div>
                <p class="text-xs text-rose-700 leading-relaxed">{{ historyErrorMessage() }}</p>
                <button
                  type="button"
                  (click)="loadHistoryData()"
                  class="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <i class="pi pi-refresh"></i>
                  <span>Thử lại tải lịch sử</span>
                </button>
              </div>
            } @else if (rateHistory().length && !historyList.count()) {
                <p class="px-4 py-3 text-sm" role="status">Không có mức giá phù hợp.</p>
              } @else if (rateHistory().length === 0) {
              <div class="py-12 px-4 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                <i class="pi pi-history text-2xl text-slate-400"></i>
                <h3 class="text-sm font-bold text-slate-800">Chưa có lịch sử thay đổi bảng giá</h3>
                <p class="text-xs text-slate-500">{{ 'rates.historyHint' | t }}</p>
              </div>
            } @else {
              <div class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <!-- Mobile Stacked Cards (<768px) -->
                <div class="md:hidden divide-y divide-slate-100" data-testid="rate-history-mobile-cards">
                  @for (item of historyList.rows(); track item.id) {
                    <article class="p-4 space-y-2.5 text-xs">
                      <div class="flex items-start justify-between gap-2">
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold border" [ngClass]="getActionBadgeClass(item.actionType)">
                          {{ getActionLabel(item.actionType) }}
                        </span>
                        <span class="font-mono text-slate-500 tabular-nums">{{ formatDateTime(item.changedAtUtc) }}</span>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 font-mono">
                          <span class="font-sans text-slate-500 block mb-0.5">Khoảng ngày áp dụng</span>
                          @if (item.oldEffectiveFrom && item.oldEffectiveTo) {
                            <div class="text-slate-600 line-through">
                              {{ formatDate(item.oldEffectiveFrom) }} → {{ formatDate(item.oldEffectiveTo) }}
                            </div>
                          }
                          <div class="font-semibold text-slate-800">
                            {{ formatDate(item.newEffectiveFrom) }} → {{ formatDate(item.newEffectiveTo) }}
                          </div>
                        </div>

                        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 tabular-nums">
                          <span class="text-slate-500 block mb-0.5">Giá qua đêm</span>
                          @if (item.oldNightlyPrice !== null && item.oldNightlyPrice !== undefined) {
                            <div class="text-slate-600 line-through">
                              {{ item.oldNightlyPrice | vndCurrency }}
                            </div>
                          }
                          <div class="font-bold text-emerald-700">
                            {{ item.newNightlyPrice | vndCurrency }}
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center justify-between gap-2 flex-wrap text-slate-500">
                        <span class="italic">{{ item.changeReason || '—' }}</span>
                        <span class="font-mono">{{ item.changedByUserId.substring(0, 8) }}...</span>
                      </div>
                    </article>
                  }
                </div>

                <div class="hidden md:block overflow-x-auto">
                  <table class="w-full text-left border-collapse" [attr.aria-label]="'rates.tab.history' | t">
                    <thead>
                      <tr class="border-b border-slate-200/80 bg-slate-50/70 dark:bg-slate-800/70 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        <th [appListSort]="historyList" field="actionType" class="py-0 px-4">Thao tác</th>
                        <th scope="col" class="py-3 px-4">Khoảng ngày áp dụng</th>
                        <th [appListSort]="historyList" field="newNightlyPrice" class="py-0 px-4">Giá qua đêm</th>
                        <th scope="col" class="py-3 px-4">Lý do thay đổi</th>
                        <th [appListSort]="historyList" field="changedAtUtc" class="py-0 px-4">Thời gian ghi nhận</th>
                        <th scope="col" class="py-3 px-4 text-right">Người thực hiện</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 text-xs">
                      @for (item of historyList.rows(); track item.id) {
                        <tr class="hover:bg-slate-50/80 transition-colors">
                          <!-- Thao tác badge -->
                          <td class="py-3.5 px-4">
                            <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border" [ngClass]="getActionBadgeClass(item.actionType)">
                              {{ getActionLabel(item.actionType) }}
                            </span>
                          </td>

                          <!-- Khoảng ngày -->
                          <td class="py-3.5 px-4 font-mono text-slate-700">
                            @if (item.oldEffectiveFrom && item.oldEffectiveTo) {
                              <div class="text-[11px] text-slate-600 line-through flex items-center gap-1">
                                <span>{{ formatDate(item.oldEffectiveFrom) }}</span>
                                <span>→</span>
                                <span>{{ formatDate(item.oldEffectiveTo) }}</span>
                              </div>
                            }
                            <div class="font-semibold text-slate-800 flex items-center gap-1">
                              <span>{{ formatDate(item.newEffectiveFrom) }}</span>
                              <span>→</span>
                              <span>{{ formatDate(item.newEffectiveTo) }}</span>
                            </div>
                          </td>

                          <!-- Giá qua đêm -->
                          <td class="py-3.5 px-4 tabular-nums">
                            @if (item.oldNightlyPrice !== null && item.oldNightlyPrice !== undefined) {
                              <div class="text-[11px] text-slate-600 line-through">
                                {{ item.oldNightlyPrice | vndCurrency }}
                              </div>
                            }
                            <div class="font-bold text-emerald-700">
                              {{ item.newNightlyPrice | vndCurrency }}
                            </div>
                          </td>

                          <!-- Lý do -->
                          <td class="py-3.5 px-4 text-slate-600 italic max-w-xs truncate" [title]="item.changeReason || ''">
                            {{ item.changeReason || '—' }}
                          </td>

                          <!-- Thời gian ghi nhận -->
                          <td class="py-3.5 px-4 font-mono text-slate-600 text-[11px] tabular-nums">
                            {{ formatDateTime(item.changedAtUtc) }}
                          </td>

                          <!-- Người thực hiện -->
                          <td class="py-3.5 px-4 text-right font-mono text-slate-600 text-[10px]">
                            {{ item.changedByUserId.substring(0, 8) }}...
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
            <app-pagination [page]="historyList.current()" [pageSize]="historyList.pageSize()" [totalCount]="historyList.count()"
          (pageChange)="historyList.page.set($event)" (pageSizeChange)="historyList.resize($event)" />
          }
        }
      }

    </div>

    <ng-template #reuseRate let-rate>
      @if (canUpdate()) {
        <button type="button" class="block min-h-11 text-xs font-semibold underline underline-offset-2"
          [disabled]="isSaving() || !!applyingAiRoomTypeId()" (click)="copyRate(rate)">
          <i class="pi pi-copy mr-1" aria-hidden="true"></i>{{ 'rates.reuse' | t }}
        </button>
      }
    </ng-template>

    <!-- Modal: Thiết lập Bảng giá mới (Create / Split Rate) -->
    @if (showCreateModal()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Thiết lập bảng giá mới"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeCreateModal()"
        (click)="closeCreateModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
      >
          <div (click)="$event.stopPropagation()" class="bg-white rounded-2xl border border-slate-200/80 shadow-2xl max-w-xl w-full p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-150">
            <!-- Modal Header -->
            <div class="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                  <i class="pi pi-calendar-plus"></i>
                </div>
                <div>
                  <h3 class="text-base font-bold text-slate-900">Thiết lập bảng giá mới</h3>
                  <p class="text-xs text-slate-500 mt-0.5">
                    Áp dụng cho: <strong>{{ modalTargetRoomType()?.name }}</strong> ({{ modalTargetRoomType()?.code }})
                  </p>
                </div>
              </div>
              <button
                type="button"
                (click)="closeCreateModal()"
                [disabled]="isSaving()"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Đóng hộp thoại thiết lập bảng giá"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>

            <!-- Explanatory note on interval splitting -->
            <div class="p-3.5 rounded-xl bg-sky-50/80 border border-sky-200 text-sky-900 text-xs leading-relaxed">
              <div class="font-bold flex items-center gap-1.5 text-sky-800 mb-0.5">
                <i class="pi pi-info-circle text-sky-600"></i>
                <span>{{ 'rates.effectiveTitle' | t }}</span>
              </div>
              {{ 'rates.effectiveHint' | t }}
            </div>

            <!-- Validation Errors Alert -->
            @if (clientErrors().length > 0) {
              <div role="alert" class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <div class="font-bold flex items-center gap-1.5 text-amber-800">
                  <i class="pi pi-exclamation-circle text-amber-600"></i>
                  <span>Vui lòng kiểm tra lại thông tin:</span>
                </div>
                <ul class="list-disc pl-5 space-y-0.5 text-[11px]">
                  @for (err of clientErrors(); track $index) {
                    <li>{{ err }}</li>
                  }
                </ul>
              </div>
            }

            <!-- Server Conflict Alert (409) -->
            @if (conflictError()) {
              <div role="alert" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
                <div class="font-bold flex items-center gap-1.5 text-rose-700">
                  <i class="pi pi-ban text-rose-600"></i>
                  <span>Xung đột khoảng thời gian hiệu lực (409 Conflict):</span>
                </div>
                <p class="text-[11px] leading-relaxed">{{ conflictError() }}</p>
              </div>
            }

            <!-- Form -->
            <form [formGroup]="rateForm" (ngSubmit)="submitRate()" class="space-y-4">
              <!-- Dates Row -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <!-- EffectiveFrom -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">
                    Từ ngày hiệu lực <span class="text-rose-500">*</span>
                  </label>
                  <p-datepicker
                    [ngModel]="effectiveFromDateValue()"
                    (ngModelChange)="onEffectiveFromChange($event)"
                    [ngModelOptions]="{standalone: true}"
                    dateFormat="dd/mm/yy"
                    [showIcon]="true"
                    iconDisplay="input"
                    [touchUI]="isMobile()"
                    [minDate]="minEffectiveFromDateObj()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày bắt đầu hiệu lực"
                    styleClass="w-full"
                    inputStyleClass="w-full h-10 px-3.5 pr-10 text-xs sm:text-sm rounded-xl border border-slate-300 font-mono text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white"
                  />
                  <p class="text-[10px] text-slate-600">Không được chọn ngày trong quá khứ</p>
                </div>

                <!-- EffectiveTo -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">
                    Đến ngày hiệu lực <span class="text-rose-500">*</span>
                  </label>
                  <p-datepicker
                    [ngModel]="effectiveToDateValue()"
                    (ngModelChange)="onEffectiveToChange($event)"
                    [ngModelOptions]="{standalone: true}"
                    dateFormat="dd/mm/yy"
                    [showIcon]="true"
                    iconDisplay="input"
                    [touchUI]="isMobile()"
                    [minDate]="minEffectiveToDateObj()"
                    appendTo="body"
                    [firstDayOfWeek]="1"
                    placeholder="dd/mm/yyyy"
                    ariaLabel="Ngày kết thúc hiệu lực"
                    styleClass="w-full"
                    inputStyleClass="w-full h-10 px-3.5 pr-10 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white"
                  />
                  <p class="text-[10px] text-slate-600">Phải lớn hơn ngày bắt đầu</p>
                </div>
              </div>

              <!-- Hourly Prices Row -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <!-- FirstHours -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">
                    Số giờ gói đầu <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    formControlName="firstHours"
                    class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white font-medium"
                    aria-label="Số giờ gói đầu"
                  />
                  <p class="text-[10px] text-slate-600">Mặc định: 2 giờ</p>
                </div>

                <!-- FirstHoursPrice -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">
                    Giá gói đầu (VND) <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5000"
                    formControlName="firstHoursPrice"
                    placeholder="Nhập giá gói đầu..."
                    class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white font-medium"
                    aria-label="Giá gói đầu"
                  />
                </div>

                <!-- AdditionalHourPrice -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">
                    Giá mỗi giờ thêm (VND) <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5000"
                    formControlName="additionalHourPrice"
                    placeholder="Nhập giá mỗi giờ thêm..."
                    class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white font-medium"
                    aria-label="Giá mỗi giờ thêm"
                  />
                </div>
              </div>

              <!-- Nightly Price Row -->
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">
                  Giá thuê qua đêm tiêu chuẩn (VND) <span class="text-rose-500">*</span>
                </label>
                <div class="relative">
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    formControlName="nightlyPrice"
                    placeholder="Nhập giá thuê qua đêm..."
                    class="w-full h-10 px-3.5 pr-14 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-emerald-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white"
                    aria-label="Giá thuê qua đêm tiêu chuẩn"
                  />
                  <span class="absolute right-3.5 top-2.5 text-xs text-slate-600 font-semibold">VND</span>
                </div>
              </div>

              <!-- Change Reason -->
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">
                  Lý do thay đổi / Ghi chú kiểm toán
                </label>
                <textarea
                  rows="2"
                  formControlName="changeReason"
                  placeholder="Ví dụ: Cập nhật giá mùa du lịch, áp dụng khuyến mãi hè..."
                  class="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs bg-white"
                  aria-label="Lý do thay đổi"
                ></textarea>
              </div>

              <!-- Modal Actions -->
              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  (click)="closeCreateModal()"
                  [disabled]="isSaving()"
                  class="min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  [disabled]="isSaving() || !canUpdate()"
                  class="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm transition-all shadow-sm shadow-emerald-600/30 cursor-pointer disabled:cursor-not-allowed"
                >
                  @if (isSaving()) {
                    <i class="pi pi-spin pi-spinner text-xs"></i>
                    <span>Đang lưu...</span>
                  } @else {
                    <i class="pi pi-check text-xs"></i>
                    <span>Xác nhận thiết lập</span>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (pendingAiRecommendation(); as pending) {
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-apply-confirm-title"
          data-testid="ai-apply-confirm-dialog"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="cancelAiApplyConfirmation()"
          (click)="cancelAiApplyConfirmation()"
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[105] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-2xl max-w-lg w-full p-6 space-y-5 my-8"
          >
            <div class="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <i class="pi pi-sparkles text-sm" aria-hidden="true"></i>
                </div>
                <div>
                  <h3 id="ai-apply-confirm-title" class="text-base font-bold text-slate-900 dark:text-slate-100">
                    {{ 'rates.ai.confirmModal.title' | t }}
                  </h3>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {{ 'rates.ai.confirmModal.subtitle' | t }}
                  </p>
                </div>
              </div>
              <button
                type="button"
                (click)="cancelAiApplyConfirmation()"
                [disabled]="applyingAiRoomTypeId() !== null"
                [attr.aria-label]="'rates.ai.confirmModal.closeAria' | t"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                <i class="pi pi-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            @if (exceedsSafePriceBounds(pending)) {
              <div
                role="alert"
                data-testid="ai-confirm-safety-warning"
                class="p-3.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5"
              >
                <i class="pi pi-exclamation-triangle text-amber-600 dark:text-amber-400 text-sm mt-0.5 shrink-0" aria-hidden="true"></i>
                <div class="space-y-1">
                  <div class="font-bold">
                    {{ 'rates.ai.safetyWarningBadge' | t: { threshold: aiPriceDeltaWarningThresholdPercent } }}
                  </div>
                  <p class="leading-relaxed">
                    {{ 'rates.ai.safetyWarningDetail' | t: { delta: formatPriceChangePercent(pending), threshold: aiPriceDeltaWarningThresholdPercent } }}
                  </p>
                </div>
              </div>
            }

            <div class="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4 space-y-2.5 text-xs">
              <div class="flex items-center justify-between gap-3">
                <span class="text-slate-500 dark:text-slate-400 font-medium">{{ 'rates.ai.confirmModal.roomTypeLabel' | t }}</span>
                <strong class="text-slate-900 dark:text-slate-100">{{ pending.roomTypeName }}</strong>
              </div>
              <div class="flex items-center justify-between gap-3">
                <span class="text-slate-500 dark:text-slate-400 font-medium">{{ 'rates.ai.confirmModal.effectiveRangeLabel' | t }}</span>
                <span class="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {{ formatDate(pendingAiEffectiveFrom()) }} → {{ formatDate(pendingAiEffectiveTo()) }}
                </span>
              </div>
              <div class="flex items-center justify-between gap-3">
                <span class="text-slate-500 dark:text-slate-400 font-medium">{{ 'rates.ai.confirmModal.strategyLabel' | t }}</span>
                <span class="font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {{ pending.strategy }} ({{ pending.surgeMultiplier }}x)
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700">
                <span class="text-slate-500 dark:text-slate-400 font-medium">{{ 'rates.ai.confirmModal.priceComparisonLabel' | t }}</span>
                <div class="text-right tabular-nums">
                  <span class="text-slate-500 dark:text-slate-400 line-through mr-2">{{ pending.basePrice | vndCurrency }}</span>
                  <strong class="text-sm font-black text-emerald-700 dark:text-emerald-400">{{ pending.recommendedPrice | vndCurrency }}</strong>
                  <span class="ml-1.5 font-semibold" [ngClass]="pending.recommendedPrice >= pending.basePrice ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'">
                    ({{ formatPriceChangePercent(pending) }})
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                (click)="cancelAiApplyConfirmation()"
                [disabled]="applyingAiRoomTypeId() !== null"
                class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
              >
                {{ 'rates.ai.confirmModal.cancelButton' | t }}
              </button>
              <button
                type="button"
                data-testid="ai-confirm-apply-button"
                (click)="confirmApplyAiRecommendation()"
                [disabled]="applyingAiRoomTypeId() !== null || !canApplyAi()"
                class="min-h-11 inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                @if (applyingAiRoomTypeId() !== null) {
                  <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
                  <span>{{ 'rates.ai.confirmModal.applyingButton' | t }}</span>
                } @else {
                  <i class="pi pi-check text-xs" aria-hidden="true"></i>
                  <span>{{ 'rates.ai.confirmModal.confirmButton' | t }}</span>
                }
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
export class RatesPage implements OnInit, OnDestroy, HasUnsavedChanges {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  private readonly rateService = inject(RateService);
  private readonly roomTypeService = inject(RoomTypeService);
  private readonly alertService = inject(AlertService);
  private readonly aiService = inject(AiService, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });

  private fallbackDestroyCallbacks: Array<() => void> = [];
  private isFallbackDestroyed = false;
  private readonly destroyRef = inject(DestroyRef, { optional: true }) ?? this.createFallbackDestroyRef();

  readonly showContextSelector = signal(false);
  readonly isMobile = signal(typeof window !== 'undefined' && window.innerWidth < 768);
  private readonly vndPipe = new VndCurrencyPipe();

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined') {
      this.isMobile.set(window.innerWidth < 768);
    }
  }

  @HostListener('document:keydown.escape')
  onDocumentEscape(): void {
    if (this.pendingAiRecommendation() && !this.applyingAiRoomTypeId()) {
      this.cancelAiApplyConfirmation();
    }
  }
  openContextSelector(): void {
    this.showContextSelector.set(true);
  }

  readonly isLoadingRates = signal(false);
  readonly isLoadingHistory = signal(false);
  readonly isLoadingRoomTypes = signal(false);
  readonly isSaving = signal(false);
  readonly ratesErrorMessage = signal<string | null>(null);
  readonly historyErrorMessage = signal<string | null>(null);
  readonly clientErrors = signal<string[]>([]);
  readonly conflictError = signal<string | null>(null);

  readonly roomTypes = signal<RoomTypeDto[]>([]);
  readonly selectedRoomTypeId = signal<string | null>(null);
  readonly rates = signal<RoomTypeRateDto[]>([]);
  readonly rateStatus = signal<'all' | 'active' | 'upcoming' | 'expired'>('all');
  private readonly matchingRates = computed(() => {
    const status = this.rateStatus();
    return status === 'all' ? this.rates() : this.rates().filter(rate => this.getRateStatus(rate) === status);
  });
  readonly rateList = new LocalListService(this.matchingRates, [
    { key: 'effectiveFrom', label: 'Ngày bắt đầu', value: row => row.effectiveFrom },
    { key: 'effectiveTo', label: 'Ngày kết thúc', value: row => row.effectiveTo },
    { key: 'firstHoursPrice', label: 'Gói giờ đầu', value: row => row.firstHoursPrice },
    { key: 'additionalHourPrice', label: 'Mỗi giờ thêm', value: row => row.additionalHourPrice },
    { key: 'nightlyPrice', label: 'Giá đêm', value: row => row.nightlyPrice },
  ],
    row => [
      row.effectiveFrom, row.effectiveTo, this.formatDate(row.effectiveFrom), this.formatDate(row.effectiveTo),
      row.nightlyPrice, row.firstHoursPrice, row.additionalHourPrice, row.changeReason,
      this.formatCurrency(row.nightlyPrice), this.formatCurrency(row.firstHoursPrice), this.formatCurrency(row.additionalHourPrice),
    ].join(' '),
    () => [this.propertyId(), this.selectedRoomTypeId(), this.rateStatus()]);
  readonly rateHistory = signal<RoomTypeRateAuditDto[]>([]);
  readonly historyList = new LocalListService(this.rateHistory, [
    { key: 'changedAtUtc', label: 'Ngày thay đổi', value: row => row.changedAtUtc },
    { key: 'actionType', label: 'Thao tác', value: row => this.getActionLabel(row.actionType) },
    { key: 'newNightlyPrice', label: 'Giá mới', value: row => row.newNightlyPrice },
  ],
    row => [
      row.actionType, this.getActionLabel(row.actionType), row.changeReason,
      row.oldNightlyPrice, row.newNightlyPrice, this.formatCurrency(row.newNightlyPrice),
      row.oldNightlyPrice != null ? this.formatCurrency(row.oldNightlyPrice) : '',
      row.oldEffectiveFrom, row.oldEffectiveTo, row.newEffectiveFrom, row.newEffectiveTo,
      this.formatDate(row.oldEffectiveFrom), this.formatDate(row.oldEffectiveTo),
      this.formatDate(row.newEffectiveFrom), this.formatDate(row.newEffectiveTo),
      this.formatDateTime(row.changedAtUtc),
    ].join(' '),
    () => [this.propertyId(), this.selectedRoomTypeId()]);

  readonly modalTargetRoomTypeId = signal<string | null>(null);
  readonly modalTargetPropertyId = signal<string | null>(null);

  readonly activeTab = signal<'rates' | 'history'>('rates');
  readonly showCreateModal = signal(false);

  readonly aiPriceDeltaWarningThresholdPercent = 20;
  readonly showAiPanel = signal(false);
  readonly isLoadingAiPricing = signal(false);
  readonly aiPricingSummary = signal<DynamicPricingSummaryDto | null>(null);
  readonly aiPricingError = signal<string | null>(null);
  readonly applyingAiRoomTypeId = signal<string | null>(null);
  readonly pendingAiRecommendation = signal<RoomTypePricingRecommendationDto | null>(null);
  readonly aiTargetDate = signal<string>(getTodayVnDateString());
  readonly aiEffectiveDays = signal<number>(1);
  readonly pendingAiEffectiveFrom = computed(() => this.aiTargetDate() || getTodayVnDateString());
  readonly pendingAiEffectiveTo = computed(() => {
    const fromDate = this.pendingAiEffectiveFrom();
    const days = Math.max(1, Number(this.aiEffectiveDays() || 1));
    return addDaysToDateString(fromDate, days);
  });

  readonly minEffectiveFromDate = getTodayVnDateString();

  readonly rateForm = this.createForm();
  private readonly fromControl = this.rateForm.get('effectiveFrom')!;
  private readonly toControl = this.rateForm.get('effectiveTo')!;
  private readonly effectiveFrom = toSignal(this.fromControl.valueChanges, { initialValue: this.fromControl.value });
  private readonly effectiveTo = toSignal(this.toControl.valueChanges, { initialValue: this.toControl.value });
  readonly effectiveFromDateValue = computed(() => parseCalendarDate(this.effectiveFrom()));
  readonly effectiveToDateValue = computed(() => parseCalendarDate(this.effectiveTo()));
  readonly minEffectiveFromDateObj = computed(() => parseCalendarDate(this.minEffectiveFromDate) || new Date());
  readonly minEffectiveToDateObj = computed(() => {
    const start = this.effectiveFrom() || this.minEffectiveFromDate;
    return parseCalendarDate(addDaysToDateString(start, 1)) || this.minEffectiveFromDateObj();
  });

  onEffectiveFromChange(val: Date | null): void {
    this.fromControl.setValue(formatCalendarDate(val));
    this.fromControl.markAsDirty();
  }

  onEffectiveToChange(val: Date | null): void {
    this.toControl.setValue(formatCalendarDate(val));
    this.toControl.markAsDirty();
  }

  readonly propertyId = computed(() => this.authService.activePropertyId());
  readonly canRead = computed(() => this.authService.hasPermission('ROOM_TYPES', 1));
  readonly canUpdate = computed(() => this.authService.hasPermission('ROOM_TYPES', 4));
  private readonly planFeatures = toSignal(
    inject(SubscriptionService).getFeatures().pipe(catchError(() => of(null)))
  );
  readonly canReadAi = computed(() => this.planFeatures()?.hasAdvancedReports === true && this.authService.hasPermission('AI_FEATURES', 1));
  readonly canApplyAi = computed(() => this.canReadAi() && this.authService.hasPermission('AI_FEATURES', 4) && this.canUpdate());

  private aiSub?: Subscription;
  private applyAiSub?: Subscription;

  readonly selectedRoomType = computed(() => {
    const id = this.selectedRoomTypeId();
    if (!id) return null;
    return this.roomTypes().find(rt => rt.id === id) || null;
  });

  readonly modalTargetRoomType = computed(() => {
    const id = this.modalTargetRoomTypeId();
    if (!id) return null;
    return this.roomTypes().find(rt => rt.id === id) || null;
  });

  private loadSub?: Subscription;
  private historySub?: Subscription;
  private roomTypesSub?: Subscription;
  private saveSub?: Subscription;
  private routeQuerySub?: Subscription;

  constructor() {
    try {
      effect(() => {
        const propId = this.propertyId();
        untracked(() => {
          this.handlePropertyContextChange(propId);
        });
      });
    } catch {
      // Ignored in headless tests
    }
  }

  ngOnInit(): void {
    // Check query params for initial roomTypeId
    this.routeQuerySub = this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const qRoomTypeId = params['roomTypeId'];
        if (qRoomTypeId && qRoomTypeId !== this.selectedRoomTypeId()) {
          if (this.showCreateModal() || this.isSaving()) {
            this.cancelSave();
            this.closeCreateModal();
          }
          this.selectedRoomTypeId.set(qRoomTypeId);
          if (this.propertyId() && this.canRead()) {
            this.loadRatesData();
          }
          this.cdr?.markForCheck();
        }
      });

    if (this.propertyId() && this.canRead()) {
      this.loadRoomTypes();
    }
  }

  ngOnDestroy(): void {
    this.cancelPendingRequests();
    this.routeQuerySub?.unsubscribe();
    this.isFallbackDestroyed = true;
    const callbacks = this.fallbackDestroyCallbacks.splice(0);
    callbacks.forEach(cb => cb());
  }

  hasUnsavedChanges(): boolean {
    if (!this.showCreateModal() || this.isSaving()) {
      return false;
    }
    return Boolean(this.rateForm?.dirty);
  }

  onRoomTypeSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    if (target?.value) {
      this.onRoomTypeChanged(target.value);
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

  private extractApiStatus(err: unknown): number | undefined {
    if (err instanceof HttpErrorResponse) {
      return err.status;
    }
    if (err && typeof err === 'object' && 'status' in err) {
      const statusVal = (err as ApiErrorShape).status;
      return typeof statusVal === 'number' ? statusVal : undefined;
    }
    return undefined;
  }

  private extractApiError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string; title?: string } | null;
      if (body?.message) return body.message;
      if (body?.title) return body.title;
      if (err.message) return err.message;
    }
    if (err && typeof err === 'object') {
      const inner = err as ApiErrorShape;
      if (inner.error?.message) return inner.error.message;
      if (inner.error?.title) return inner.error.title;
      if (inner.message) return inner.message;
    }
    return fallback;
  }

  private createForm(): FormGroup {
    const today = getTodayVnDateString();
    const oneYearLater = addDaysToDateString(today, 365);

    return this.fb.group({
      effectiveFrom: [today, [Validators.required]],
      effectiveTo: [oneYearLater, [Validators.required]],
      firstHours: [2, [Validators.required, Validators.min(1)]],
      firstHoursPrice: [null, [Validators.required, Validators.min(0)]],
      additionalHourPrice: [null, [Validators.required, Validators.min(0)]],
      nightlyPrice: [null, [Validators.required, Validators.min(0)]],
      changeReason: ['']
    });
  }

  handlePropertyContextChange(newPropId: string | null): void {
    this.cancelPendingRequests();
    this.rates.set([]);
    this.rateHistory.set([]);
    this.roomTypes.set([]);
    this.selectedRoomTypeId.set(null);
    this.modalTargetRoomTypeId.set(null);
    this.modalTargetPropertyId.set(null);
    this.isLoadingRates.set(false);
    this.isLoadingHistory.set(false);
    this.isSaving.set(false);
    this.ratesErrorMessage.set(null);
    this.historyErrorMessage.set(null);
    this.clientErrors.set([]);
    this.conflictError.set(null);
    this.showCreateModal.set(false);
    this.aiPricingSummary.set(null);
    this.aiPricingError.set(null);
    this.isLoadingAiPricing.set(false);
    this.applyingAiRoomTypeId.set(null);
    this.pendingAiRecommendation.set(null);

    if (newPropId && this.canRead()) {
      this.loadRoomTypes();
    }
  }

  loadRoomTypes(): void {
    if (!this.canRead() || !this.propertyId()) return;

    this.isLoadingRoomTypes.set(true);
    this.roomTypesSub?.unsubscribe();

    this.roomTypesSub = loadAllPages((page, size) => this.roomTypeService.getRoomTypes(undefined, page, size))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          this.isLoadingRoomTypes.set(false);
          const list = items.filter((item, idx, arr) => arr.findIndex(x => x.id === item.id) === idx);
          this.roomTypes.set(list);

          // If there is an active selection already, keep it; otherwise pick first if available
          const currentSelected = this.selectedRoomTypeId();
          if (currentSelected && list.some(rt => rt.id === currentSelected)) {
            this.loadRatesData();
          } else if (list.length > 0) {
            this.selectedRoomTypeId.set(list[0].id);
            this.loadRatesData();
          }
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          this.isLoadingRoomTypes.set(false);
          this.ratesErrorMessage.set(this.extractApiError(err, 'Không thể tải danh sách loại phòng.'));
          this.cdr?.markForCheck();
        }
      });
  }

  onRoomTypeChanged(roomTypeId: string): void {
    if (!roomTypeId || roomTypeId === this.selectedRoomTypeId()) return;

    // Reset/close modal and cancel pending save if open
    if (this.showCreateModal() || this.isSaving()) {
      this.cancelSave();
      this.closeCreateModal();
    }

    this.selectedRoomTypeId.set(roomTypeId);
    // Update query params in URL without reloading
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { roomTypeId },
      queryParamsHandling: 'merge'
    });
    this.loadRatesData();
  }

  loadRatesData(): void {
    const roomTypeId = this.selectedRoomTypeId();
    const propId = this.propertyId();
    if (!roomTypeId || !propId || !this.canRead()) return;

    // Immediately clear previous data to prevent stale display under new room type
    this.cancelRateRequests();
    this.rates.set([]);
    this.isLoadingRates.set(true);
    this.ratesErrorMessage.set(null);

    const currentReqPropId = propId;
    const currentReqRtId = roomTypeId;

    // Load active rates
    this.loadSub = this.rateService
      .getRates(roomTypeId, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rates: RoomTypeRateDto[]) => {
          if (this.propertyId() !== currentReqPropId || this.selectedRoomTypeId() !== currentReqRtId) return;
          this.rates.set(rates || []);
          this.isLoadingRates.set(false);
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          if (this.propertyId() !== currentReqPropId || this.selectedRoomTypeId() !== currentReqRtId) return;
          this.isLoadingRates.set(false);
          this.ratesErrorMessage.set(this.extractApiError(err, 'Không thể tải bảng giá phòng.'));
          this.cdr?.markForCheck();
        }
      });

    // Load audit history separately
    this.loadHistoryData();
  }

  loadHistoryData(): void {
    const roomTypeId = this.selectedRoomTypeId();
    const propId = this.propertyId();
    if (!roomTypeId || !propId || !this.canRead()) return;

    this.historySub?.unsubscribe();
    this.rateHistory.set([]);
    this.isLoadingHistory.set(true);
    this.historyErrorMessage.set(null);

    const currentReqPropId = propId;
    const currentReqRtId = roomTypeId;

    this.historySub = this.rateService
      .getRateHistory(roomTypeId, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (history: RoomTypeRateAuditDto[]) => {
          if (this.propertyId() !== currentReqPropId || this.selectedRoomTypeId() !== currentReqRtId) return;
          this.rateHistory.set(history || []);
          this.isLoadingHistory.set(false);
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          if (this.propertyId() !== currentReqPropId || this.selectedRoomTypeId() !== currentReqRtId) return;
          this.isLoadingHistory.set(false);
          this.historyErrorMessage.set(this.extractApiError(err, 'Không thể tải lịch sử thay đổi bảng giá.'));
          this.cdr?.markForCheck();
        }
      });
  }

  openCreateModal(): void {
    const propId = this.propertyId();
    const rtId = this.selectedRoomTypeId();
    if (!this.canUpdate() || !propId || !rtId) return;

    const rt = this.roomTypes().find(r => r.id === rtId);
    if (!rt) return;

    // Snapshot target room type and property
    this.modalTargetRoomTypeId.set(rtId);
    this.modalTargetPropertyId.set(propId);
    this.clientErrors.set([]);
    this.conflictError.set(null);

    const today = getTodayVnDateString();
    const oneYearLater = addDaysToDateString(today, 365);

    // Strictly DO NOT populate prices from basePrice or synthetic heuristics
    this.rateForm.reset({
      effectiveFrom: today,
      effectiveTo: oneYearLater,
      firstHours: 2,
      firstHoursPrice: null,
      additionalHourPrice: null,
      nightlyPrice: null,
      changeReason: ''
    });

    this.showCreateModal.set(true);
  }

  copyRate(rate: RoomTypeRateDto): void {
    if (rate.roomTypeId !== this.selectedRoomTypeId() || rate.propertyId !== this.propertyId() ||
        this.showCreateModal() || this.isSaving() || this.applyingAiRoomTypeId()) return;
    this.openCreateModal();
    if (!this.showCreateModal()) return;
    const today = getTodayVnDateString();
    const effectiveFrom = rate.effectiveFrom > today ? rate.effectiveFrom : today;
    this.rateForm.patchValue({
      effectiveFrom,
      effectiveTo: rate.effectiveTo > effectiveFrom ? rate.effectiveTo : addDaysToDateString(effectiveFrom, 1),
      firstHours: rate.firstHours,
      firstHoursPrice: rate.firstHoursPrice,
      additionalHourPrice: rate.additionalHourPrice,
      nightlyPrice: rate.nightlyPrice
    });
  }

  closeCreateModal(): void {
    if (this.isSaving()) return;
    this.showCreateModal.set(false);
    this.modalTargetRoomTypeId.set(null);
    this.modalTargetPropertyId.set(null);
    this.clientErrors.set([]);
    this.conflictError.set(null);
  }

  validateForm(): string[] {
    const errors: string[] = [];
    const val = this.rateForm.value;

    if (!val.effectiveFrom) {
      errors.push('Ngày bắt đầu hiệu lực không được để trống.');
    } else if (val.effectiveFrom < this.minEffectiveFromDate) {
      errors.push('Ngày bắt đầu hiệu lực không được nằm trong quá khứ.');
    }

    if (!val.effectiveTo) {
      errors.push('Ngày kết thúc hiệu lực không được để trống.');
    } else if (val.effectiveFrom && val.effectiveTo <= val.effectiveFrom) {
      errors.push('Ngày kết thúc hiệu lực (EffectiveTo) phải lớn hơn ngày bắt đầu (EffectiveFrom).');
    }

    if (val.firstHours === null || val.firstHours === undefined || val.firstHours === '' || Number(val.firstHours) <= 0) {
      errors.push('Số giờ gói đầu tiên phải lớn hơn 0.');
    }

    if (val.firstHoursPrice === null || val.firstHoursPrice === undefined || val.firstHoursPrice === '') {
      errors.push('Vui lòng nhập giá gói giờ đầu.');
    } else if (Number(val.firstHoursPrice) < 0) {
      errors.push('Giá gói giờ đầu không được âm.');
    }

    if (val.additionalHourPrice === null || val.additionalHourPrice === undefined || val.additionalHourPrice === '') {
      errors.push('Vui lòng nhập giá mỗi giờ thêm.');
    } else if (Number(val.additionalHourPrice) < 0) {
      errors.push('Giá mỗi giờ thêm không được âm.');
    }

    if (val.nightlyPrice === null || val.nightlyPrice === undefined || val.nightlyPrice === '') {
      errors.push('Vui lòng nhập giá thuê qua đêm tiêu chuẩn.');
    } else if (Number(val.nightlyPrice) < 0) {
      errors.push('Giá thuê qua đêm không được âm.');
    }

    return errors;
  }

  submitRate(): void {
    const targetRoomTypeId = this.modalTargetRoomTypeId();
    const targetPropertyId = this.modalTargetPropertyId();

    // Strict entry guard binding modal snapshot to current context
    if (
      this.isSaving() ||
      !this.canUpdate() ||
      !targetPropertyId ||
      !targetRoomTypeId ||
      targetPropertyId !== this.propertyId() ||
      targetRoomTypeId !== this.selectedRoomTypeId() ||
      !this.roomTypes().some(rt => rt.id === targetRoomTypeId)
    ) {
      return;
    }

    const errors = this.validateForm();
    this.clientErrors.set(errors);
    this.conflictError.set(null);

    if (errors.length > 0) {
      this.alertService.toastError('Vui lòng kiểm tra lại các trường thông tin chưa hợp lệ.');
      return;
    }

    const val = this.rateForm.value;

    const payload: CreateRoomTypeRateRequest = {
      roomTypeId: targetRoomTypeId,
      propertyId: targetPropertyId,
      firstHours: Number(val.firstHours),
      firstHoursPrice: Number(val.firstHoursPrice),
      additionalHourPrice: Number(val.additionalHourPrice),
      nightlyPrice: Number(val.nightlyPrice),
      effectiveFrom: val.effectiveFrom,
      effectiveTo: val.effectiveTo,
      currency: 'VND',
      changeReason: val.changeReason?.trim() || null
    };

    this.isSaving.set(true);
    this.saveSub?.unsubscribe();

    this.saveSub = this.rateService
      .createRate(targetRoomTypeId, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (createdRate: RoomTypeRateDto) => {
          // Discard response if roomType or branch context changed while request was in-flight
          if (
            this.propertyId() !== targetPropertyId ||
            this.selectedRoomTypeId() !== targetRoomTypeId ||
            this.modalTargetRoomTypeId() !== targetRoomTypeId
          ) {
            return;
          }
          this.isSaving.set(false);
          this.closeCreateModal();
          this.alertService.toastSuccess('Thiết lập bảng giá thành công.');
          this.loadRatesData();
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          // Discard error if context changed while request was in-flight
          if (
            this.propertyId() !== targetPropertyId ||
            this.selectedRoomTypeId() !== targetRoomTypeId ||
            this.modalTargetRoomTypeId() !== targetRoomTypeId
          ) {
            return;
          }
          this.isSaving.set(false);
          if (this.extractApiStatus(err) === 409) {
            const detail = this.extractApiError(
              err,
              'Khoảng ngày hiệu lực bị trùng lặp hoặc xung đột với bảng giá hiện có không thể chia tự động. Vui lòng kiểm tra lại ngày bắt đầu và kết thúc.'
            );
            this.conflictError.set(detail);
            this.alertService.toastError(detail, 'Xung đột bảng giá (409)');
          } else {
            const detail = this.extractApiError(err, 'Lỗi khi thiết lập bảng giá.');
            this.alertService.toastError(detail, 'Lỗi thiết lập');
          }
          this.cdr?.markForCheck();
        }
      });
  }

  getRateStatus(rate: RoomTypeRateDto): 'active' | 'upcoming' | 'expired' {
    const today = getTodayVnDateString();
    if (today >= rate.effectiveFrom && today < rate.effectiveTo) {
      return 'active';
    }
    if (today < rate.effectiveFrom) {
      return 'upcoming';
    }
    return 'expired';
  }

  getActionBadgeClass(actionType: string): string {
    switch (actionType) {
      case 'Created':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Split_Created':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Split_Shortened':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Split_TailCreated':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'Trimmed_Head':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'Replaced':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Replaced_Created':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  }

  getActionLabel(actionType: string): string {
    switch (actionType) {
      case 'Created':
        return 'Tạo mới';
      case 'Split_Created':
        return 'Chia khoảng (Tạo mới)';
      case 'Split_Shortened':
        return 'Chia khoảng (Rút ngắn)';
      case 'Split_TailCreated':
        return 'Chia khoảng (Phần đuôi)';
      case 'Trimmed_Head':
        return 'Cắt đầu khoảng giá';
      case 'Replaced':
        return 'Thay thế (Hủy cũ)';
      case 'Replaced_Created':
        return 'Thay thế (Áp dụng)';
      default:
        return actionType;
    }
  }

  toggleAiPricingPanel(): void {
    if (!this.canReadAi()) return;
    const next = !this.showAiPanel();
    this.showAiPanel.set(next);
    if (next && !this.aiPricingSummary() && !this.isLoadingAiPricing()) {
      this.loadAiPricingRecommendations();
    }
  }

  loadAiPricingRecommendations(): void {
    const propId = this.propertyId();
    if (!propId || !this.canReadAi() || !this.aiService) {
      return;
    }

    this.aiSub?.unsubscribe();
    this.isLoadingAiPricing.set(true);
    this.aiPricingError.set(null);

    const targetDate = this.aiTargetDate() || getTodayVnDateString();
    this.aiSub = this.aiService
      .getDynamicPricingRecommendations(propId, targetDate)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: summary => {
          if (this.propertyId() !== propId) return;
          this.aiPricingSummary.set(summary);
          this.isLoadingAiPricing.set(false);
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          if (this.propertyId() !== propId) return;
          this.isLoadingAiPricing.set(false);
          this.aiPricingError.set(this.extractAiErrorMessage(err, 'Không thể tải gợi ý giá động AI.'));
          this.cdr?.markForCheck();
        }
      });
  }

  prefillRateFromAiRecommendation(rec: RoomTypePricingRecommendationDto): void {
    const propId = this.propertyId();
    if (!propId || !this.canUpdate()) return;

    if (this.selectedRoomTypeId() !== rec.roomTypeId) {
      this.selectedRoomTypeId.set(rec.roomTypeId);
      this.loadRatesData();
    }

    const fromDate = this.aiTargetDate() || getTodayVnDateString();
    const days = Math.max(1, Number(this.aiEffectiveDays() || 1));
    const toDate = addDaysToDateString(fromDate, days);

    this.modalTargetRoomTypeId.set(rec.roomTypeId);
    this.modalTargetPropertyId.set(propId);
    this.clientErrors.set([]);
    this.conflictError.set(null);

    const matchingRate = this.rates().find(
      r => r.roomTypeId === rec.roomTypeId && r.effectiveFrom <= fromDate && fromDate < r.effectiveTo
    );

    this.rateForm.reset({
      effectiveFrom: fromDate,
      effectiveTo: toDate,
      firstHours: matchingRate?.firstHours ?? 2,
      firstHoursPrice: matchingRate?.firstHoursPrice ?? Math.round(rec.recommendedPrice * 0.4),
      additionalHourPrice: matchingRate?.additionalHourPrice ?? Math.round(rec.recommendedPrice * 0.12),
      nightlyPrice: rec.recommendedPrice,
      changeReason: `AI đề xuất: ${rec.strategy}`
    });

    this.showCreateModal.set(true);
  }

  applyAiRecommendation(rec: RoomTypePricingRecommendationDto): void {
    const propId = this.propertyId();
    if (!propId || !this.canApplyAi() || !this.aiService || this.applyingAiRoomTypeId()) {
      return;
    }

    this.pendingAiRecommendation.set(rec);
    this.cdr?.markForCheck();
  }

  cancelAiApplyConfirmation(): void {
    if (this.applyingAiRoomTypeId()) {
      return;
    }
    this.pendingAiRecommendation.set(null);
    this.cdr?.markForCheck();
  }

  confirmApplyAiRecommendation(): void {
    const rec = this.pendingAiRecommendation();
    const propId = this.propertyId();
    if (!rec || !propId || !this.canApplyAi() || !this.aiService || this.applyingAiRoomTypeId()) {
      return;
    }

    const fromDate = this.aiTargetDate() || getTodayVnDateString();
    const days = Math.max(1, Number(this.aiEffectiveDays() || 1));
    const toDate = addDaysToDateString(fromDate, days);

    this.applyAiSub?.unsubscribe();
    this.applyingAiRoomTypeId.set(rec.roomTypeId);

    this.applyAiSub = this.aiService
      .applyDynamicPricing({
        roomTypeId: rec.roomTypeId,
        propertyId: propId,
        nightlyPrice: rec.recommendedPrice,
        effectiveFrom: fromDate,
        effectiveTo: toDate,
        changeReason: `Áp dụng AI Dynamic Pricing (${rec.strategy})`
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (this.propertyId() !== propId) return;
          this.applyingAiRoomTypeId.set(null);
          this.pendingAiRecommendation.set(null);
          this.alertService.toastSuccess(`Đã áp dụng giá AI ${this.formatCurrency(rec.recommendedPrice)} cho hạng phòng ${rec.roomTypeName}.`);
          if (this.selectedRoomTypeId() !== rec.roomTypeId) {
            this.selectedRoomTypeId.set(rec.roomTypeId);
          }
          this.loadRatesData();
          this.cdr?.markForCheck();
        },
        error: (err: unknown) => {
          if (this.propertyId() !== propId) return;
          this.applyingAiRoomTypeId.set(null);
          this.alertService.toastError(this.extractAiErrorMessage(err, 'Không thể áp dụng đề xuất giá AI.'), 'Lỗi áp dụng giá AI');
          this.cdr?.markForCheck();
        }
      });
  }

  getPriceChangePercent(rec: RoomTypePricingRecommendationDto): number | null {
    if (!Number.isFinite(rec.basePrice) || rec.basePrice <= 0 || !Number.isFinite(rec.recommendedPrice)) {
      return null;
    }
    return ((rec.recommendedPrice - rec.basePrice) / rec.basePrice) * 100;
  }

  exceedsSafePriceBounds(rec: RoomTypePricingRecommendationDto): boolean {
    const change = this.getPriceChangePercent(rec);
    return change !== null && Math.abs(change) >= this.aiPriceDeltaWarningThresholdPercent;
  }

  formatPriceChangePercent(rec: RoomTypePricingRecommendationDto): string {
    const change = this.getPriceChangePercent(rec);
    if (change === null) {
      return 'Không xác định';
    }
    const formatted = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(change);
    return `${change > 0 ? '+' : ''}${formatted}%`;
  }

  private extractAiErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { message?: string; title?: string } | null;
      if (body?.message) return body.message;
      if (body?.title) return body.title;
    }
    if (err && typeof err === 'object' && 'error' in err) {
      const inner = (err as { error?: { message?: string }; message?: string });
      if (inner.error?.message) return inner.error.message;
      if (inner.message) return inner.message;
    }
    return fallback;
  }

  formatCurrency(value?: number | null): string {
    return this.vndPipe.transform(value);
  }

  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '—';
    const parts = dateStr.substring(0, 10).split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  formatDateTime(isoStr?: string | null): string {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(d);
    } catch {
      return isoStr;
    }
  }

  private cancelRateRequests(): void {
    if (this.loadSub) {
      this.loadSub.unsubscribe();
      this.loadSub = undefined;
    }
    if (this.historySub) {
      this.historySub.unsubscribe();
      this.historySub = undefined;
    }
  }

  private cancelSave(): void {
    if (this.saveSub) {
      this.saveSub.unsubscribe();
      this.saveSub = undefined;
    }
  }

  private cancelPendingRequests(): void {
    this.cancelRateRequests();
    this.cancelSave();
    this.aiSub?.unsubscribe();
    this.aiSub = undefined;
    this.applyAiSub?.unsubscribe();
    this.applyAiSub = undefined;
    if (this.roomTypesSub) {
      this.roomTypesSub.unsubscribe();
      this.roomTypesSub = undefined;
    }
  }
}
