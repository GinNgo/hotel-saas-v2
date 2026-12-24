import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePicker } from 'primeng/datepicker';
import { parseCalendarDate, formatCalendarDate } from '../../core/utils/date-time.util';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BusinessDatePipe, VndCurrencyPipe } from '../../shared';
import { ReservationService } from '../../core/services/reservation.service';
import { InvoicePrintModalService } from '../../core/services/invoice-print-modal.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { FolioCatalog } from '../payments/folio-catalog';
import type { ServiceCatalogItem } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import {
  ReservationDto,
  ReservationDetailDto,
  RoomAvailabilityDto,
  QuoteDto,
  RentalType,
  RENTAL_TYPE_LABELS,
  ReservationStatus,
  RESERVATION_STATUS_LABELS,
  RESERVATION_STATUS_BADGE_CLASSES,
  CreateReservationRequest
} from '../../core/models/reservation.model';
import { RoomTypeDto } from '../../core/models/room-type.model';
import { RoomService } from '../../core/services/room.service';
import { RoomDto } from '../../core/models/room.model';
import { LocationService } from '../../core/services/location.service';
import { Province, Ward } from '../../core/models/location.model';
import { PolicyService } from '../../core/services/policy.service';
import { PropertyPoliciesDto } from '../../core/models/policy.model';
import { PaymentService } from '../../core/services/payment.service';
import { RoomStatus } from '../../core/models/enums';
import {
  PaymentDto,
  FolioDto,
  PaymentMethod,
  PAYMENT_METHOD_LABELS,
  PaymentStatus,
  PAYMENT_STATUS_LABELS,
  PaymentSummaryDto,
  CreatePaymentRequest as CreatePaymentDtoRequest
} from '../../core/models/payment.model';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { DateRangeFilterComponent, DateRangeFilterValue } from '../../shared/components/date-range-filter/date-range-filter.component';
import { ContextSelectorDialogComponent } from '../auth/context-selector/context-selector.dialog';

/** Helper to get today's date formatted as YYYY-MM-DD in Vietnam timezone (UTC+7) */
export function getTodayVnDateString(): string {
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const vnDate = new Date(utc + (7 * 3600000));
  const y = vnDate.getFullYear();
  const m = String(vnDate.getMonth() + 1).padStart(2, '0');
  const d = String(vnDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Helper to add days to a YYYY-MM-DD string */
export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Format a YYYY-MM-DD date string to dd/MM/yyyy for Vietnamese UI presentation */
export function formatVnDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

@Component({
  selector: 'app-reservations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    A11yModule,
    ScrollingModule,
    FormsModule,
    ReactiveFormsModule,
    BusinessDatePipe,
    VndCurrencyPipe,
    EmptyStateComponent,
    DateRangeFilterComponent,
    DatePicker,
    ContextSelectorDialogComponent
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-3 sm:space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div class="flex items-center gap-2.5">
            <h1 class="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Quản lý đặt phòng</h1>
            @if (activeProperty(); as prop) {
              <span class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {{ prop.name }}
              </span>
            }
          </div>
          <p class="hidden sm:block sm:text-sm text-slate-500 mt-1">
            Kiểm tra phòng trống, xem báo giá và tạo đặt phòng cho khách.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- View Mode Toggle -->
          <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              (click)="setViewMode('table')"
              class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition cursor-pointer"
              [class.bg-white]="viewMode() === 'table'"
              [class.text-slate-800]="viewMode() === 'table'"
              [class.shadow-xs]="viewMode() === 'table'"
              [class.text-slate-600]="viewMode() !== 'table'"
              title="Xem danh sách bảng đặt phòng"
            >
              <i class="pi pi-list"></i>
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              (click)="setViewMode('timeline')"
              class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition cursor-pointer"
              [class.bg-white]="viewMode() === 'timeline'"
              [class.text-slate-800]="viewMode() === 'timeline'"
              [class.shadow-xs]="viewMode() === 'timeline'"
              [class.text-slate-600]="viewMode() !== 'timeline'"
              title="Xem phòng theo ngày"
            >
              <i class="pi pi-calendar"></i>
              <span>Lịch phòng</span>
            </button>
          </div>

          <button
            type="button"
            (click)="onRefreshCurrentView()"
            class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition shadow-xs cursor-pointer"
            title="Tải lại dữ liệu"
          >
            <i class="pi pi-refresh" [class.animate-spin]="isLoading() || isTimelineLoading()"></i>
            <span>Làm mới</span>
          </button>

          @if (canReadPayment()) {
            <button
              type="button"
              (click)="openSummaryModal()"
              class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition shadow-xs cursor-pointer"
              title="Xem tổng kết thu ngân trong ngày"
            >
              <i class="pi pi-wallet text-indigo-600"></i>
              <span>Báo cáo thu ngân</span>
            </button>
          }

          @if (canCreate()) {
            <button
              type="button"
              (click)="openCreateModal()"
              class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-800 transition shadow-xs shadow-emerald-600/30 cursor-pointer"
            >
              <i class="pi pi-plus"></i>
              <span>Tạo đặt phòng mới</span>
            </button>
          }
        </div>
      </div>

      @if (viewMode() === 'table') {
        <!-- Filters & Search Bar -->
        <div class="bg-white p-2.5 sm:p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1 sm:space-y-3">
        <div class="grid grid-cols-2 lg:grid-cols-12 gap-2 sm:gap-3 items-end">
          <!-- Search box -->
          <div class="col-span-2 sm:col-span-1 lg:col-span-3">
            <label for="reservationSearchInput" class="sr-only sm:not-sr-only sm:block text-xs font-medium text-slate-600 mb-1">Tìm kiếm <span class="hidden sm:inline">(/ hoặc Ctrl+K)</span></label>
            <div class="relative">
              <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
              <input
                #reservationSearchInput
                id="reservationSearchInput"
                type="text"
                [value]="searchQuery()"
                (input)="onDebouncedSearchInput($event)"
                (keydown.enter)="onSearchInput($event)"
                aria-label="Tìm kiếm đơn đặt phòng theo mã, tên khách, số điện thoại hoặc số phòng"
                placeholder="Mã đơn, tên khách, SĐT, phòng"
                class="w-full min-h-11 pl-8 pr-3 py-2 text-xs rounded-lg placeholder:text-slate-600 placeholder:opacity-100 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>
          </div>

          <!-- Status filter -->
          <div class="min-w-0 lg:col-span-3">
            <label for="reservationStatusFilter" class="sr-only sm:not-sr-only sm:block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
            <select
              id="reservationStatusFilter"
              [ngModel]="selectedStatus() ?? ''" [ngModelOptions]="{standalone: true}"
              (change)="onStatusChange($event)"
              aria-label="Lọc đặt phòng theo trạng thái"
              class="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option [value]="ReservationStatus.Confirmed">Đã xác nhận</option>
              <option [value]="ReservationStatus.CheckedIn">Đang lưu trú</option>
              <option [value]="ReservationStatus.PendingPayment">Chờ thanh toán</option>
              <option [value]="ReservationStatus.CheckedOut">Đã trả phòng</option>
              <option [value]="ReservationStatus.Cancelled">Đã hủy</option>
              <option [value]="ReservationStatus.NoShow">Vắng mặt (No-show)</option>
            </select>
          </div>

          <button type="button" class="sm:hidden flex items-center justify-between min-h-11 gap-1 px-1 text-xs font-semibold text-emerald-800 focus-visible:outline-2"
              aria-controls="stayDateFilters" [attr.aria-expanded]="showStayDates()"
              (click)="showStayDates.set(!showStayDates())">
              <span>{{ showStayDates() ? 'Ẩn lọc ngày' : 'Ngày lưu trú' }}
                @if (!showStayDates() && (dateFrom() || dateTo())) { · Đang lọc }
              </span>
              <i aria-hidden="true" class="pi" [ngClass]="showStayDates() ? 'pi-chevron-up' : 'pi-chevron-down'"></i>
            </button>
            <!-- Formatted Date Range Filter Component -->
          <div id="stayDateFilters" class="col-span-2 sm:block lg:col-span-6" [class.hidden]="!showStayDates()">
            <app-date-range-filter
              label="Ngày lưu trú"
              [initialFromDate]="dateFrom()"
              [initialToDate]="dateTo()"
              (filterChange)="onDateRangeFilterChange($event)"
            />
          </div>
        </div>

        @if (searchQuery() || selectedStatus() !== null || dateFrom() || dateTo()) {
          <div class="flex justify-end pt-1">
            <button
              type="button"
              (click)="resetFilters()"
              class="min-h-11 px-3 text-xs text-emerald-700 hover:text-emerald-800 font-medium cursor-pointer"
            >
              <i class="pi pi-filter-slash mr-1 text-[10px]"></i>Xóa bộ lọc
            </button>
          </div>
        }
      </div>

      <!-- Main Content / Table -->
      @if (isLoading()) {
        <div class="bg-white p-12 rounded-xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center space-y-3">
          <div class="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <span class="text-xs text-slate-500">Đang tải danh sách đặt phòng...</span>
        </div>
      } @else if (errorMessage()) {
        <div role="alert" class="bg-rose-50 p-6 rounded-xl border border-rose-200 text-center space-y-3">
          <i class="pi pi-exclamation-triangle text-2xl text-rose-600"></i>
          <p class="text-sm font-semibold text-rose-900">{{ errorMessage() }}</p>
          <button
            type="button"
            (click)="loadReservations()"
            class="min-h-11 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      } @else if (!activeProperty()) {
        <app-empty-state
          title="Chế độ Tổng quan Toàn chuỗi (HQ)"
          description="Đơn đặt phòng được quản lý theo từng chi nhánh. Vui lòng chọn một chi nhánh làm việc để xem và thao tác đặt phòng."
          iconClass="pi pi-building"
          actionLabel="Chọn chi nhánh làm việc"
          actionIcon="pi pi-building"
          (actionClick)="openContextSelector()"
        ></app-empty-state>
      } @else if (reservations().length === 0) {
        <app-empty-state
          title="Chưa có đơn đặt phòng nào"
          description="Hiện tại không có đơn đặt phòng nào khớp với điều kiện lọc tại chi nhánh này."
          iconClass="pi pi-calendar"
        ></app-empty-state>
      } @else {
        <div class="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <!-- Mobile Stacked Cards (md:hidden) -->
          <div class="block md:hidden divide-y divide-slate-100">
            @for (res of sortedReservations(); track res.id) {
              <div class="p-4 space-y-3 hover:bg-slate-50/60 transition-colors">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-mono font-bold text-sm text-emerald-700">{{ res.confirmationCode }}</div>
                    <div class="font-semibold text-xs text-slate-800 mt-0.5">{{ res.guestName }}</div>
                    <div class="text-[11px] text-slate-500">{{ res.guestPhone || res.guestEmail }}</div>
                  </div>
                  <span
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0"
                    [ngClass]="getStatusBadgeClass(res)"
                  >
                    {{ getStatusLabel(res) }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2.5 border border-slate-100 text-xs">
                  <div>
                    <span class="block text-xs font-bold text-slate-800" data-testid="reservation-room-number">{{ res.roomNumber ? 'Phòng ' + res.roomNumber : 'Chưa xếp phòng' }}</span>
                    <span class="text-slate-600 [overflow-wrap:anywhere]">Hạng phòng · {{ res.roomTypeName || 'Chưa có thông tin' }}</span>
                  </div>
                  <div class="text-right">
                    <span class="text-[10px] text-slate-600 block">Tổng tiền</span>
                    <span class="font-bold text-slate-900 tabular-nums">{{ res.totalAmount | vndCurrency }}</span>
                  </div>
                  <div class="col-span-2 text-[11px] text-slate-600 tabular-nums flex items-center gap-1">
                    <span>{{ res.checkInDate | businessDate }}</span>
                    @if (res.rentalType !== RentalType.Hourly) {
                      <i class="pi pi-arrow-right text-[10px] text-slate-600" aria-hidden="true"></i>
                      <span>{{ res.checkOutDate | businessDate }}</span>
                      <span class="text-slate-600 ml-1">({{ getNightCount(res.checkInDate, res.checkOutDate) }} đêm)</span>
                    } @else {
                      <span class="text-slate-500 ml-1">({{ formatUtcTime(res.startAtUtc) }} – {{ formatUtcTime(res.endAtUtc) }})</span>
                    }
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="viewDetails(res)"
                    class="min-h-11 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition cursor-pointer"
                  >
                    Chi tiết
                  </button>
                  @if (canCheckInOut() && isCheckInEligible(res)) {
                    <button
                      type="button"
                      [disabled]="actionReservationId() === res.id || isActionLoading()"
                      (click)="openCheckInModal(res)"
                      class="min-h-11 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 rounded-lg transition cursor-pointer"
                    >
                      Nhận phòng
                    </button>
                  }
                  @if (canCheckInOut() && res.status === ReservationStatus.CheckedIn) {
                    <button
                      type="button"
                      [disabled]="actionReservationId() === res.id || isActionLoading()"
                      (click)="openCheckOutModal(res)"
                      class="min-h-11 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-lg transition cursor-pointer"
                    >
                      Trả phòng
                    </button>
                  }
                  @if (res.status === ReservationStatus.CheckedOut) {
                    <button
                      type="button"
                      (click)="openPrintInvoice(res.id)"
                      aria-label="In hóa đơn thanh toán"
                      class="min-h-11 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer"
                    >
                      In hóa đơn
                    </button>
                  }
                  @if (canCancel() && canCancelReservation(res)) {
                    <button
                      type="button"
                      [disabled]="actionReservationId() === res.id || isActionLoading()"
                      (click)="openCancelModal(res)"
                      class="min-h-11 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 rounded-lg transition cursor-pointer"
                    >
                      Hủy
                    </button>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Desktop Table (hidden md:block): normal table <= 50 rows, cdk-virtual-scroll-viewport > 50 rows -->
          @if (sortedReservations().length <= 50) {
            <div class="hidden md:block overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
                    <th scope="col" class="py-2 px-4" [attr.aria-sort]="getAriaSort('confirmationCode')">
                      <button type="button" (click)="toggleSort('confirmationCode')" class="min-h-11 inline-flex items-center gap-1 font-semibold uppercase tracking-wider cursor-pointer hover:text-slate-900">
                        <span>Mã đặt phòng</span>
                        <i class="pi text-[10px]" [ngClass]="sortColumn() === 'confirmationCode' ? (sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down') : 'pi-sort-alt text-slate-600'" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="py-2 px-4" [attr.aria-sort]="getAriaSort('guestName')">
                      <button type="button" (click)="toggleSort('guestName')" class="min-h-11 inline-flex items-center gap-1 font-semibold uppercase tracking-wider cursor-pointer hover:text-slate-900">
                        <span>Khách hàng</span>
                        <i class="pi text-[10px]" [ngClass]="sortColumn() === 'guestName' ? (sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down') : 'pi-sort-alt text-slate-600'" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="py-3 px-4">Phòng & Loại phòng</th>
                    <th scope="col" class="py-3 px-4">Hình thức</th>
                    <th scope="col" class="py-2 px-4" [attr.aria-sort]="getAriaSort('checkInDate')">
                      <button type="button" (click)="toggleSort('checkInDate')" class="min-h-11 inline-flex items-center gap-1 font-semibold uppercase tracking-wider cursor-pointer hover:text-slate-900">
                        <span>Thời gian</span>
                        <i class="pi text-[10px]" [ngClass]="sortColumn() === 'checkInDate' ? (sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down') : 'pi-sort-alt text-slate-600'" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="py-2 px-4 text-right" [attr.aria-sort]="getAriaSort('totalAmount')">
                      <button type="button" (click)="toggleSort('totalAmount')" class="min-h-11 inline-flex items-center justify-end gap-1 font-semibold uppercase tracking-wider cursor-pointer hover:text-slate-900">
                        <span>Tổng tiền</span>
                        <i class="pi text-[10px]" [ngClass]="sortColumn() === 'totalAmount' ? (sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down') : 'pi-sort-alt text-slate-600'" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="py-2 px-4 text-center" [attr.aria-sort]="getAriaSort('status')">
                      <button type="button" (click)="toggleSort('status')" class="min-h-11 inline-flex items-center justify-center gap-1 font-semibold uppercase tracking-wider cursor-pointer hover:text-slate-900">
                        <span>Trạng thái</span>
                        <i class="pi text-[10px]" [ngClass]="sortColumn() === 'status' ? (sortDirection() === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down') : 'pi-sort-alt text-slate-600'" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="py-3 px-4 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (res of sortedReservations(); track res.id) {
                    <tr class="hover:bg-slate-50/60 transition-colors">
                      <!-- Confirmation code -->
                      <td class="py-3 px-4 font-mono font-bold text-emerald-700">
                        {{ res.confirmationCode }}
                      </td>

                      <!-- Guest -->
                      <td class="py-3 px-4">
                        <div class="font-semibold text-slate-800">{{ res.guestName }}</div>
                        <div class="text-[11px] text-slate-500">{{ res.guestPhone || res.guestEmail }}</div>
                      </td>

                      <!-- Room & RoomType -->
                      <td class="py-3 px-4">
                        <div class="flex items-center gap-1.5">
                          <span class="font-bold text-slate-800 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px]">
                            {{ res.roomNumber || 'Chưa xếp phòng' }}
                          </span>
                          <span class="text-slate-600">Hạng phòng · {{ res.roomTypeName || 'Chưa có thông tin' }}</span>
                        </div>
                      </td>

                      <!-- Rental Type -->
                      <td class="py-3 px-4">
                        @if (res.rentalType === RentalType.Hourly) {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            <i class="pi pi-clock mr-1 text-[9px]"></i>Theo giờ
                          </span>
                        } @else if (res.rentalType === RentalType.Daily) {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                            <i class="pi pi-calendar mr-1 text-[9px]"></i>Theo ngày
                          </span>
                        } @else {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                            <i class="pi pi-moon mr-1 text-[9px]"></i>Theo đêm
                          </span>
                        }
                      </td>

                      <!-- Dates -->
                      <td class="py-3 px-4 text-slate-600 tabular-nums">
                        @if (res.rentalType === RentalType.Hourly) {
                          <div>{{ res.checkInDate | businessDate }}</div>
                          <div class="text-[11px] text-slate-500">{{ formatUtcTime(res.startAtUtc) }} – {{ formatUtcTime(res.endAtUtc) }}</div>
                        } @else {
                          <div class="inline-flex items-center gap-1">
                            <span>{{ res.checkInDate | businessDate }}</span>
                            <i class="pi pi-arrow-right text-[10px] text-slate-600" aria-hidden="true"></i>
                            <span>{{ res.checkOutDate | businessDate }}</span>
                          </div>
                          <div class="text-[11px] text-slate-500">{{ getNightCount(res.checkInDate, res.checkOutDate) }} đêm</div>
                        }
                      </td>

                      <!-- Total Amount -->
                      <td class="py-3 px-4 text-right font-bold text-slate-800 tabular-nums">
                        {{ res.totalAmount | vndCurrency }}
                      </td>

                      <!-- Status -->
                      <td class="py-3 px-4 text-center">
                        <span
                          class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
                          [ngClass]="getStatusBadgeClass(res)"
                        >
                          {{ getStatusLabel(res) }}
                        </span>
                      </td>

                      <!-- Action -->
                      <td class="py-3 px-4 text-center">
                        <div class="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            (click)="viewDetails(res)"
                            class="min-h-11 px-3 py-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition cursor-pointer"
                            title="Xem chi tiết và bảng kê giá"
                          >
                            Chi tiết
                          </button>

                          @if (canCheckInOut()) {
                            @if (isCheckInEligible(res)) {
                              <button
                                type="button"
                                [disabled]="actionReservationId() === res.id || isActionLoading()"
                                (click)="openCheckInModal(res)"
                                class="min-h-11 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 rounded-md transition cursor-pointer flex items-center gap-1"
                                title="Mở thủ tục nhận phòng"
                              >
                                <i class="pi pi-sign-in text-[10px]" [class.animate-spin]="actionReservationId() === res.id"></i>
                                <span>Nhận phòng</span>
                              </button>
                            }
                            @if (res.status === ReservationStatus.Confirmed) {
                              <button
                                type="button"
                                [disabled]="actionReservationId() === res.id || isActionLoading()"
                                (click)="openNoShowModal(res)"
                                class="min-h-11 px-2.5 py-1.5 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 rounded-md transition cursor-pointer flex items-center gap-1"
                                title="Đánh dấu khách vắng mặt (No-Show)"
                                aria-label="Đánh dấu vắng mặt No-Show"
                              >
                                <i class="pi pi-user-minus text-[10px]"></i>
                                <span>Vắng mặt</span>
                              </button>
                            }
                            @if (res.status === ReservationStatus.CheckedIn) {
                              <button
                                type="button"
                                [disabled]="actionReservationId() === res.id || isActionLoading()"
                                (click)="openCheckOutModal(res)"
                                class="min-h-11 px-3 py-1.5 text-[11px] font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-md transition cursor-pointer flex items-center gap-1"
                                title="Mở thủ tục trả phòng"
                              >
                                <i class="pi pi-sign-out text-[10px]" [class.animate-spin]="actionReservationId() === res.id"></i>
                                <span>Trả phòng</span>
                              </button>
                            }
                          }
                          @if (res.status === ReservationStatus.CheckedOut) {
                            <button
                              type="button"
                              (click)="openPrintInvoice(res.id)"
                              class="min-h-11 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md transition cursor-pointer flex items-center gap-1"
                              title="In hóa đơn thanh toán"
                              aria-label="In hóa đơn"
                            >
                              <i class="pi pi-print text-[10px]"></i>
                              <span>In hóa đơn</span>
                            </button>
                          }

                          @if (canCancel()) {
                            @if (canCancelReservation(res)) {
                              <button
                                type="button"
                                [disabled]="actionReservationId() === res.id || isActionLoading()"
                                (click)="openCancelModal(res)"
                                class="min-h-11 px-3 py-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 rounded-md transition cursor-pointer"
                                title="Hủy đặt phòng"
                              >
                                Hủy
                              </button>
                            }
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <div class="hidden md:block">
              <div class="grid grid-cols-12 gap-2 bg-slate-50/80 border-b border-slate-200 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                <div class="col-span-2">Mã đặt phòng</div>
                <div class="col-span-2">Khách hàng</div>
                <div class="col-span-2">Phòng</div>
                <div class="col-span-2">Thời gian</div>
                <div class="col-span-1 text-right">Tổng tiền</div>
                <div class="col-span-1 text-center">Trạng thái</div>
                <div class="col-span-2 text-center">Thao tác</div>
              </div>
              <cdk-virtual-scroll-viewport itemSize="68" class="h-[600px] w-full divide-y divide-slate-100">
                <div *cdkVirtualFor="let res of sortedReservations(); trackBy: trackByReservationId" class="grid grid-cols-12 gap-2 items-center px-4 py-2 text-xs hover:bg-slate-50/60 h-[68px]">
                  <div class="col-span-2 font-mono font-bold text-emerald-700 truncate">{{ res.confirmationCode }}</div>
                  <div class="col-span-2 truncate">
                    <div class="font-semibold text-slate-800 truncate">{{ res.guestName }}</div>
                    <div class="text-[11px] text-slate-500 truncate">{{ res.guestPhone || res.guestEmail }}</div>
                  </div>
                  <div class="col-span-2 truncate">
                    <span class="font-bold text-slate-800 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px]">{{ res.roomNumber }}</span>
                    <span class="text-slate-600 ml-1 truncate">{{ res.roomTypeName }}</span>
                  </div>
                  <div class="col-span-2 text-slate-600 tabular-nums truncate">
                    {{ res.checkInDate | businessDate }}
                  </div>
                  <div class="col-span-1 text-right font-bold text-slate-800 tabular-nums">{{ res.totalAmount | vndCurrency }}</div>
                  <div class="col-span-1 text-center">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border" [ngClass]="getStatusBadgeClass(res)">
                      {{ getStatusLabel(res) }}
                    </span>
                  </div>
                  <div class="col-span-2 flex items-center justify-center gap-1">
                    <button type="button" (click)="viewDetails(res)" class="min-h-11 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md cursor-pointer">
                      Chi tiết
                    </button>
                  </div>
                </div>
              </cdk-virtual-scroll-viewport>
            </div>
          }

          <!-- Pagination Footer -->
          @if (totalPages() > 1 || currentPage() > 1) {
            <div class="flex flex-wrap gap-2 items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
              <div class="tabular-nums">
                Hiển thị <span class="font-semibold">{{ reservations().length }}</span> / <span class="font-semibold">{{ totalCount() }}</span> đơn đặt phòng
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  [disabled]="currentPage() <= 1"
                  (click)="goToPage(currentPage() - 1)"
                  class="min-h-11 px-3 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Trước
                </button>
                <span class="font-medium text-slate-700 tabular-nums">Trang {{ currentPage() }} / {{ totalPages() }}</span>
                <button
                  type="button"
                  [disabled]="currentPage() >= totalPages()"
                  (click)="goToPage(currentPage() + 1)"
                  class="min-h-11 px-3 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          } @else {
            <div class="border-t border-slate-200 dark:border-slate-700 px-4 py-3 text-sm text-slate-600 dark:text-slate-300" role="status">
              {{ totalCount() }} đơn đặt phòng
            </div>
          }
        </div>
      }
      }

      <!-- SƠ ĐỒ LỊCH PHÒNG THEO THỜI GIAN (ROOM TIMELINE / GANTT GRID) -->
      @if (viewMode() === 'timeline') {
        <div class="space-y-4">
          <!-- Timeline Controls Bar -->
          <div class="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <!-- Left: Navigation & Date Picker -->
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="goToToday()"
                class="min-h-11 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition border border-emerald-200 cursor-pointer"
              >
                Hôm nay
              </button>

              <div class="inline-flex rounded-lg border border-slate-200 bg-white shadow-2xs">
                <button
                  type="button"
                  (click)="goToPreviousDays()"
                  aria-label="Khoảng thời gian trước"
                  class="min-h-11 min-w-11 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition rounded-l-lg border-r border-slate-200 cursor-pointer"
                  title="Khoảng thời gian trước"
                >
                  <i class="pi pi-chevron-left text-xs"></i>
                </button>
                <button
                  type="button"
                  (click)="goToNextDays()"
                  aria-label="Khoảng thời gian tiếp theo"
                  class="min-h-11 min-w-11 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition rounded-r-lg cursor-pointer"
                  title="Khoảng thời gian tiếp theo"
                >
                  <i class="pi pi-chevron-right text-xs"></i>
                </button>
              </div>

              <!-- Start Date Picker -->
              <div class="flex items-center gap-1.5">
                <span class="text-xs text-slate-500 font-medium whitespace-nowrap">Từ ngày:</span>
                <p-datepicker
                  [ngModel]="timelineStartDateValue()"
                  (ngModelChange)="onTimelineStartDatePicked($event)"
                  [ngModelOptions]="{standalone: true}"
                  dateFormat="dd/mm/yy"
                  [showIcon]="true"
                  iconDisplay="input"
                  [touchUI]="isMobile()"
                  appendTo="body"
                  [firstDayOfWeek]="1"
                  placeholder="dd/mm/yyyy"
                  ariaLabel="Từ ngày sơ đồ phòng"
                  styleClass="w-36 text-xs"
                  inputStyleClass="w-full min-h-11 text-xs py-1.5 pl-2.5 pr-8 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-2xs focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <!-- Duration Selector -->
              <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  (click)="setTimelineDaysCount(7)"
                  class="min-h-11 px-3 py-1 rounded-md transition cursor-pointer"
                  [class.bg-white]="timelineDaysCount() === 7"
                  [class.text-slate-800]="timelineDaysCount() === 7"
                  [class.shadow-xs]="timelineDaysCount() === 7"
                  [class.text-slate-500]="timelineDaysCount() !== 7"
                >
                  7 ngày
                </button>
                <button
                  type="button"
                  (click)="setTimelineDaysCount(14)"
                  class="min-h-11 px-3 py-1 rounded-md transition cursor-pointer"
                  [class.bg-white]="timelineDaysCount() === 14"
                  [class.text-slate-800]="timelineDaysCount() === 14"
                  [class.shadow-xs]="timelineDaysCount() === 14"
                  [class.text-slate-500]="timelineDaysCount() !== 14"
                >
                  14 ngày
                </button>
              </div>
            </div>

            <!-- Right: Filter by floor & room type -->
            <div class="flex flex-wrap items-center gap-2">
              <select
                [value]="timelineFloorFilter() ?? ''"
                (change)="onTimelineFloorChange($event)"
                aria-label="Lọc sơ đồ theo tầng"
                class="min-h-11 px-2.5 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white text-slate-700"
              >
                <option value="">Tất cả các tầng</option>
                @for (floor of timelineFloors(); track floor) {
                  <option [value]="floor">Tầng {{ floor }}</option>
                }
              </select>

              <select
                [value]="timelineRoomTypeFilter() ?? ''"
                (change)="onTimelineRoomTypeChange($event)"
                aria-label="Lọc sơ đồ theo loại phòng"
                class="min-h-11 px-2.5 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white text-slate-700"
              >
                <option value="">Tất cả loại phòng</option>
                @for (rt of roomTypes(); track rt.id) {
                  <option [value]="rt.id">{{ rt.name }}</option>
                }
              </select>
            </div>
          </div>

          <!-- Timeline Legend -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
            <div class="flex flex-wrap items-center gap-3">
              <span class="font-semibold text-slate-700">Trạng thái:</span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Đã xác nhận</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <span>Đang lưu trú</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span>Chờ thanh toán</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                <span>Đã trả phòng</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
                <span>Theo giờ</span>
              </span>
            </div>

            <div class="text-slate-500 text-[11px] flex items-center gap-1">
              <i class="pi pi-info-circle text-emerald-600"></i>
              <span>Nhấp vào ô trống để đặt phòng nhanh cho ngày đó. Nhấp vào đơn để xem chi tiết.</span>
            </div>
          </div>

          <!-- Timeline Gantt Grid Container -->
          @if (isTimelineLoading()) {
            <div class="bg-white p-12 rounded-xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center space-y-3">
              <div class="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
              <span class="text-xs text-slate-500">Đang tải dữ liệu sơ đồ phòng...</span>
            </div>
          } @else if (!activeProperty()) {
            <app-empty-state
              title="Chế độ Tổng quan Toàn chuỗi (HQ)"
              description="Sơ đồ lịch phòng hiển thị theo từng chi nhánh. Vui lòng chọn chi nhánh để xem sơ đồ phòng."
              iconClass="pi pi-building"
              actionLabel="Chọn chi nhánh làm việc"
              actionIcon="pi pi-building"
              (actionClick)="openContextSelector()"
            ></app-empty-state>
          } @else if (filteredTimelineRooms().length === 0) {
            <app-empty-state
              title="Không có phòng nào phù hợp"
              description="Hiện tại không có phòng nào trong danh mục hoặc không khớp với bộ lọc tầng/loại phòng đã chọn."
              iconClass="pi pi-building"
            ></app-empty-state>
          } @else {
            <div class="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-xs select-none">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-slate-700">
                      <!-- Room header cell (Sticky left) -->
                      <th class="py-3 px-3 min-w-[150px] max-w-[170px] sticky left-0 z-20 bg-slate-100 border-r border-slate-200 text-left font-bold text-slate-800">
                        Phòng / Tầng
                      </th>

                      <!-- Date header cells -->
                      @for (col of timelineDates(); track col.dateStr) {
                        <th
                          class="py-2.5 px-2 text-center min-w-[110px] border-r border-slate-200 font-semibold tabular-nums"
                          [class.bg-emerald-50]="col.isToday"
                          [class.text-emerald-800]="col.isToday"
                          [class.bg-slate-50]="!col.isToday && !col.isWeekend"
                          [class.bg-slate-100/70]="!col.isToday && col.isWeekend"
                        >
                          <div class="text-[10px] uppercase font-bold tracking-wider" [class.text-emerald-700]="col.isToday" [class.text-slate-500]="!col.isToday">
                            {{ col.dayOfWeek }}
                          </div>
                          <div class="text-xs font-bold mt-0.5 flex items-center justify-center gap-1">
                            <span>{{ col.dayNumber }}/{{ col.month }}</span>
                            @if (col.isToday) {
                              <span class="w-1.5 h-1.5 rounded-full bg-emerald-600" title="Hôm nay"></span>
                            }
                          </div>
                        </th>
                      }
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-slate-100">
                    @for (room of filteredTimelineRooms(); track room.id) {
                      <tr class="hover:bg-slate-50/50 transition-colors">
                        <!-- Sticky Room Label Column -->
                        <td class="py-2.5 px-3 sticky left-0 z-10 bg-white border-r border-slate-200 shadow-2xs">
                          <div class="flex items-center justify-between">
                            <span class="font-bold text-slate-800 text-xs">P.{{ room.roomNumber }}</span>
                            <span class="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">T{{ room.floor }}</span>
                          </div>
                          <div class="text-[10px] text-slate-500 truncate max-w-[125px]" [title]="room.roomTypeName">
                            {{ room.roomTypeName }}
                          </div>
                        </td>

                        <!-- Date Cells for this room -->
                        @for (col of timelineDates(); track col.dateStr) {
                          <td
                            class="p-1 border-r border-slate-200/80 align-top h-14 relative group transition-colors"
                            [class.bg-emerald-50/20]="col.isToday"
                          >
                            @let bookings = getRoomBookingsForDate(room.id, col.dateStr);

                            @if (bookings.length > 0) {
                              <div class="space-y-1">
                                @for (b of bookings; track b.id) {
                                  <button
                                    type="button"
                                    (click)="viewDetails(b)"
                                    [title]="getBookingTooltip(b)"
                                    [attr.aria-label]="'Xem chi tiết đặt phòng ' + b.confirmationCode + ' của ' + b.guestName"
                                    class="w-full min-h-11 text-left p-1.5 rounded-md text-[10px] font-semibold transition cursor-pointer shadow-xs truncate flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    [ngClass]="getTimelineBookingBadgeClass(b, col.dateStr)"
                                  >
                                    <div class="flex items-center justify-between gap-1 w-full">
                                      <span class="truncate font-bold">{{ b.guestName }}</span>
                                      @if (b.rentalType === RentalType.Hourly) {
                                        <i class="pi pi-clock text-[9px]"></i>
                                      }
                                    </div>
                                    <div class="text-[9px] opacity-90 truncate tabular-nums">
                                      @if (b.rentalType === RentalType.Hourly) {
                                        {{ formatUtcTime(b.startAtUtc) }} - {{ formatUtcTime(b.endAtUtc) }}
                                      } @else {
                                        {{ b.confirmationCode }}
                                      }
                                    </div>
                                  </button>
                                }
                              </div>
                            } @else {
                              <!-- Free Cell -> Click to Quick Book -->
                              <button
                                type="button"
                                (click)="openCreateModalWithPrefill(room, col.dateStr)"
                                class="w-full h-full min-h-11 rounded-md border border-dashed border-transparent hover:border-emerald-300 hover:bg-emerald-50/60 transition flex items-center justify-center text-slate-300 hover:text-emerald-700 cursor-pointer"
                                [attr.aria-label]="'Đặt nhanh phòng ' + room.roomNumber + ' cho ngày ' + col.dateStr"
                                [title]="'Đặt nhanh phòng ' + room.roomNumber + ' cho ngày ' + col.dateStr"
                              >
                                <i class="pi pi-plus text-xs opacity-60 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"></i>
                              </button>
                            }
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      }

      <!-- MODAL 1: VIEW RESERVATION DETAILS (IMMUTABLE SNAPSHOT) -->
      @if (selectedReservationDetail(); as detail) {
        <div
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết đơn đặt phòng"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="closeDetailModal()"
          (click)="closeDetailModal()"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white rounded-2xl border border-slate-200/80 w-[min(54rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            <!-- Modal Header -->
            <div class="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-base font-bold text-slate-900">Chi tiết đơn đặt phòng</h3>
                  <span class="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                    {{ detail.confirmationCode }}
                  </span>
                </div>
                <p class="text-xs text-slate-500 mt-1">Bản chụp snapshot giá và chính sách bất biến tại thời điểm đặt.</p>
              </div>
              <button
                type="button"
                (click)="closeDetailModal()"
                aria-label="Đóng chi tiết đơn đặt phòng"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>

            <!-- Modal Body -->
            <div class="p-6 space-y-5 overflow-y-auto overflow-x-hidden text-xs flex-1 min-h-0">
              <!-- Customer & Room Info Cards -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                  <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Thông tin khách hàng</div>
                  <div class="text-sm font-bold text-slate-800">{{ detail.guestName }}</div>
                  <div class="text-slate-600"><i class="pi pi-envelope mr-1.5 text-slate-400"></i>{{ detail.guestEmail }}</div>
                  @if (detail.guestPhone) {
                    <div class="text-slate-600"><i class="pi pi-phone mr-1.5 text-slate-400"></i>{{ detail.guestPhone }}</div>
                  }
                  <div class="text-slate-600"><i class="pi pi-users mr-1.5 text-slate-400"></i>{{ detail.numberOfGuests }} khách</div>
                </div>

                <div class="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                  <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phòng & Thời gian</div>
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-sm text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">{{ detail.roomNumber }}</span>
                    <span class="text-slate-700 font-semibold">{{ detail.roomTypeName }}</span>
                  </div>
                  <div class="text-slate-600 font-medium">
                    Hình thức: {{ getRentalTypeLabel(detail.rentalType) }}
                  </div>
                  <div class="text-slate-600 tabular-nums inline-flex items-center gap-1 flex-wrap">
                    <span>{{ detail.checkInDate | businessDate }}</span>
                    @if (detail.rentalType === RentalType.Hourly) {
                      <span>({{ formatUtcTime(detail.startAtUtc) }} – {{ formatUtcTime(detail.endAtUtc) }})</span>
                    } @else {
                      <i class="pi pi-arrow-right text-[10px] text-slate-600" aria-hidden="true"></i>
                      <span>{{ detail.checkOutDate | businessDate }}</span>
                    }
                  </div>
                  <div>
                    Trạng thái:
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border" [ngClass]="getStatusBadgeClass(detail)">
                      {{ getStatusLabel(detail) }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Immutable Pricing Breakdown -->
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <i class="pi pi-receipt text-emerald-600"></i>
                    Bảng kê giá snapshot (Không đổi khi bảng giá cập nhật)
                  </span>
                  <span class="text-[11px] text-slate-400 font-medium">Đơn vị: VND</span>
                </div>

                <div class="border border-slate-200 rounded-xl overflow-x-auto">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                        <th class="py-2.5 px-3">Khoản mục</th>
                        <th class="py-2.5 px-3 text-right">Đơn giá</th>
                        <th class="py-2.5 px-3 text-center">Số lượng</th>
                        <th class="py-2.5 px-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      @for (item of detail.breakdown; track $index) {
                        <tr class="hover:bg-slate-50/50">
                          <td class="py-2 px-3 font-medium text-slate-800">{{ item.description }}</td>
                          <td class="py-2 px-3 text-right text-slate-600 tabular-nums">{{ item.unitPrice | vndCurrency }}</td>
                          <td class="py-2 px-3 text-center text-slate-600 tabular-nums">{{ item.quantity }}</td>
                          <td class="py-2 px-3 text-right font-semibold text-slate-800 tabular-nums">{{ item.amount | vndCurrency }}</td>
                        </tr>
                      }
                      <tr class="bg-emerald-50/60 font-bold text-slate-900 border-t border-emerald-200">
                        <td colspan="3" class="py-2.5 px-3 text-right text-emerald-900">Tổng cộng:</td>
                        <td class="py-2.5 px-3 text-right text-sm text-emerald-800 tabular-nums">{{ detail.totalAmount | vndCurrency }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- Financial Folio Statement & Payment Collection -->
              @if (canReadFolio()) {
                <div class="space-y-3 pt-3 border-t border-slate-200">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <i class="pi" [ngClass]="detail.status === ReservationStatus.Cancelled ? 'pi-file-check text-indigo-600' : 'pi-credit-card text-emerald-600'"></i>
                      {{ detail.status === ReservationStatus.Cancelled ? 'Đối soát tài chính sau hủy' : 'Bảng kê công nợ & Thanh toán (Folio)' }}
                    </span>
                    @if (folio(); as f) {
                      @if (f.reservationId === detail.id) {
                        @let badge = getFolioSettlementBadge(f, detail);
                        <span
                          class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                          [ngClass]="badge.badgeClass"
                        >
                          <i class="pi mr-1 text-[9px]" [ngClass]="badge.iconClass"></i>
                          {{ badge.label }}
                        </span>
                      }
                    }
                  </div>

                  <!-- Folio KPI Metrics -->
                  @if (isLoadingFolio()) {
                    <div class="py-4 flex items-center justify-center gap-2 text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
                      <i class="pi pi-spinner animate-spin text-emerald-600 text-sm"></i>
                      <span>Đang tải số liệu công nợ folio...</span>
                    </div>
                  } @else if (folio(); as f) {
                    @if (f.reservationId === detail.id) {
                      @if (detail.status === ReservationStatus.Cancelled) {
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <div class="text-[10px] text-slate-500 font-medium">Tổng giá trị ban đầu</div>
                            <div class="text-sm font-bold text-slate-800 mt-0.5 tabular-nums">
                              {{ f.totalAmount | vndCurrency }}
                            </div>
                          </div>

                          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <div class="text-[10px] text-slate-500 font-medium">Đã thanh toán thực tế</div>
                            <div class="text-sm font-bold text-slate-800 mt-0.5 tabular-nums">
                              {{ f.paidAmount | vndCurrency }}
                            </div>
                          </div>

                          <div class="bg-rose-50/50 p-2.5 rounded-xl border border-rose-200/60">
                            <div class="text-[10px] text-rose-700 font-medium">Phí hủy áp dụng</div>
                            <div class="text-sm font-bold text-rose-800 mt-0.5 tabular-nums">
                              {{ (f.cancellationFee ?? detail.cancellationFee ?? 0) | vndCurrency }}
                            </div>
                            @if ((f.cancellationFee ?? detail.cancellationFee ?? 0) === 0) {
                              <div class="text-[10px] text-emerald-600 font-medium mt-0.5">Miễn phí hủy</div>
                            }
                          </div>

                          @if ((f.refundableAmount ?? detail.refundableAmount ?? 0) > 0) {
                            <div class="bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/70">
                              <div class="text-[10px] text-amber-700 font-medium">Khoản hoàn dự kiến</div>
                              <div class="text-sm font-bold text-amber-800 mt-0.5 tabular-nums">
                                {{ (f.refundableAmount ?? detail.refundableAmount ?? 0) | vndCurrency }}
                              </div>
                              <div class="text-[10px] font-medium mt-0.5" [ngClass]="f.refundStatus === 'Refunded' ? 'text-emerald-700' : 'text-amber-700'">
                                {{ f.refundStatus === 'Refunded' ? '(Đã chi trả)' : '(Chờ duyệt chuyển khoản)' }}
                              </div>
                            </div>
                          } @else if ((f.netCollectibleAmount ?? 0) > 0) {
                            <div class="bg-rose-50/70 p-2.5 rounded-xl border border-rose-200">
                              <div class="text-[10px] text-rose-700 font-medium">Số tiền còn phải thu</div>
                              <div class="text-sm font-bold text-rose-800 mt-0.5 tabular-nums">
                                {{ f.netCollectibleAmount | vndCurrency }}
                              </div>
                              <div class="text-[10px] text-rose-600 font-medium mt-0.5">Thu bổ sung phí hủy</div>
                            </div>
                          } @else {
                            <div class="bg-slate-50/80 p-2.5 rounded-xl border border-slate-200">
                              <div class="text-[10px] text-slate-500 font-medium">Dư nợ sau hủy</div>
                              <div class="text-sm font-bold text-slate-700 mt-0.5 tabular-nums">
                                0 ₫
                              </div>
                              <div class="text-[10px] text-slate-500 font-medium mt-0.5">Không phát sinh nợ</div>
                            </div>
                          }
                        </div>
                      } @else {
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <div class="text-[10px] text-slate-500 font-medium">Tổng tiền phòng</div>
                            <div class="text-sm font-bold text-slate-800 mt-0.5 tabular-nums">
                              {{ f.totalAmount | vndCurrency }}
                            </div>
                          </div>

                          <div class="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-200/60">
                            <div class="text-[10px] text-emerald-700 font-medium">Đã thanh toán</div>
                            <div class="text-sm font-bold text-emerald-700 mt-0.5 tabular-nums">
                              {{ f.paidAmount | vndCurrency }}
                            </div>
                          </div>

                          <div class="bg-amber-50/50 p-2.5 rounded-xl border border-amber-200/60">
                            <div class="text-[10px] text-amber-700 font-medium">Dư nợ còn lại</div>
                            <div class="text-sm font-bold text-amber-800 mt-0.5 tabular-nums">
                              {{ f.remainingBalance | vndCurrency }}
                            </div>
                          </div>
                        </div>
                      }
                    }
                  } @else {
                    <div class="py-3 px-4 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-800 text-center flex items-center justify-between gap-2">
                      <span>Không thể tải thông tin công nợ Folio.</span>
                      <button
                        type="button"
                        (click)="loadFolio(detail.id, detail.propertyId)"
                        class="min-h-11 px-3 py-1 text-xs font-semibold text-rose-700 bg-white border border-rose-300 hover:bg-rose-100 rounded-lg transition shrink-0 cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </div>
                  }

                  <!-- Payment Audit History Table -->
                  @if (folio(); as f) {
                    @if (f.reservationId === detail.id && f.payments?.length) {
                      <div class="border border-slate-200 rounded-xl overflow-x-auto">
                        <div class="bg-slate-100/70 px-3 py-1.5 font-semibold text-[11px] text-slate-700 border-b border-slate-200">
                          Lịch sử thu tiền & đặt cọc
                        </div>
                        <table class="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr class="bg-slate-50 text-slate-500 border-b border-slate-200">
                              <th class="py-1.5 px-3">Thời gian</th>
                              <th class="py-1.5 px-3">Phương thức</th>
                              <th class="py-1.5 px-3">Mã GD / Ghi chú</th>
                              <th class="py-1.5 px-3 text-right">Số tiền</th>
                              <th class="py-1.5 px-3 text-center">Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-slate-100">
                            @for (pay of f.payments; track pay.id) {
                              <tr class="hover:bg-slate-50/50">
                                <td class="py-1.5 px-3 text-slate-600">{{ formatUtcTime(pay.createdAtUtc) }}</td>
                                <td class="py-1.5 px-3 font-medium text-slate-800">
                                  <span class="inline-flex items-center gap-1">
                                    <i class="pi" [ngClass]="pay.method === PaymentMethod.Cash ? 'pi-money-bill text-emerald-600' : 'pi-building-columns text-blue-600'"></i>
                                    {{ pay.methodName }}
                                  </span>
                                </td>
                                <td class="py-1.5 px-3 text-slate-600 truncate max-w-[150px]" [title]="pay.transactionRef || ''">
                                  {{ pay.transactionRef || '—' }}
                                </td>
                                <td class="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">
                                  {{ pay.amount | vndCurrency }}
                                </td>
                                <td class="py-1.5 px-3 text-center">
                                  <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                    {{ pay.statusName }}
                                  </span>
                                </td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  }

                  <!-- Record Manual Payment Section -->
                  @if (canCreatePayment() && folio(); as f) {
                    @if (f.reservationId === detail.id && !f.isFullyPaid && !isLoadingFolio() && detail.status !== ReservationStatus.Cancelled && detail.status !== ReservationStatus.CheckedOut && !isExpiredHold(detail)) {
                      <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                        <div class="flex items-center justify-between">
                          <span class="font-bold text-slate-700 text-xs flex items-center gap-1.5">
                            <i class="pi pi-plus-circle text-emerald-600"></i>
                            Ghi nhận thu tiền / cọc thủ công
                          </span>
                          <button
                            type="button"
                            (click)="fillFullRemaining()"
                            class="min-h-11 px-2 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer tabular-nums"
                          >
                            Thu đủ dư nợ ({{ f.remainingBalance | vndCurrency }})
                          </button>
                        </div>

                        <form [formGroup]="paymentForm" (ngSubmit)="onRecordPayment(detail)" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                          <div>
                            <label class="block text-[11px] font-medium text-slate-600 mb-1">Số tiền thu (VND) *</label>
                            <input
                              type="number"
                              formControlName="amount"
                              min="1000"
                              [max]="f.remainingBalance"
                              class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
                            />
                          </div>

                          <div>
                            <label class="block text-[11px] font-medium text-slate-600 mb-1">Phương thức *</label>
                            <select
                              formControlName="method"
                              class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
                            >
                              <option [value]="PaymentMethod.Cash">Tiền mặt</option>
                              <option [value]="PaymentMethod.BankTransfer">Chuyển khoản</option>
                            </select>
                          </div>

                          <div>
                            <label class="block text-[11px] font-medium text-slate-600 mb-1">Mã tham chiếu / Ghi chú</label>
                            <input
                              type="text"
                              formControlName="transactionRef"
                              placeholder="Mã GD ngân hàng, số biên lai..."
                              class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
                            />
                          </div>

                          <div class="sm:col-span-3 flex justify-end pt-1">
                            <button
                              type="submit"
                              [disabled]="paymentForm.invalid || isSubmittingPayment() || isLoadingFolio()"
                              class="min-h-11 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <i class="pi pi-check" [class.animate-spin]="isSubmittingPayment()"></i>
                              <span>Xác nhận thu tiền</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    }
                  }

                  <!-- Quick Minibar / Service Charge Bar for Checked-In Reservations -->
                  @if (canCheckInOut() && detail.status === ReservationStatus.CheckedIn) {
                    <div class="bg-indigo-50/60 p-3 rounded-xl border border-indigo-200/80 space-y-2">
                      <div class="flex items-center justify-between">
                        <span class="font-bold text-indigo-900 text-xs flex items-center gap-1.5">
                          <i class="pi pi-bolt text-indigo-600"></i>
                          <span>Thêm nhanh Minibar & Dịch vụ vào Folio</span>
                        </span>
                        @if (isAddingQuickMinibar()) {
                          <span class="text-[11px] text-indigo-700 font-medium">Đang ghi nhận...</span>
                        }
                      </div>
                      <div class="flex flex-wrap gap-2">
                        @if (catalog.message()) { <span role="status">{{ catalog.message() }}</span> }
                        @for (mItem of catalog.items(); track mItem.code) {
                          <button
                            type="button"
                            [disabled]="isAddingQuickMinibar()"
                            (click)="addQuickMinibarToReservation(detail, mItem)"
                            class="min-h-11 px-3 py-1.5 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-800 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50 tabular-nums"
                          >
                            <i class="pi pi-plus text-[10px]"></i>
                            <span>{{ mItem.name }} ({{ mItem.unitPrice | vndCurrency }} / {{ mItem.unit }})</span>
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- Applied Operational Policies -->
              @if (detail.appliedPolicies; as pol) {
                <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <div class="font-bold text-slate-700">Chính sách vận hành áp dụng:</div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>• Đệm dọn phòng tối thiểu: <b>{{ pol.bufferMinutes }} phút</b></div>
                    <div>• Giới hạn thuê giờ: <b>{{ pol.maxHourlyHours }} giờ</b></div>
                    <div>• Giờ nhận phòng đêm: <b>{{ pol.checkInTime }}</b></div>
                    <div>• Giờ trả phòng đêm: <b>{{ pol.checkOutTime }}</b></div>
                  </div>
                </div>
              }

              @if (detail.cancelledAtUtc) {
                <div class="bg-rose-50/70 p-3.5 rounded-xl border border-rose-200 text-xs space-y-1.5">
                  <div class="font-bold text-rose-900 flex items-center gap-1.5">
                    <i class="pi pi-ban text-rose-600"></i> Thông tin hủy đặt phòng
                  </div>
                  <div class="text-rose-800">Thời gian hủy: <b>{{ formatVietnamFullDateTime(detail.cancelledAtUtc) }}</b></div>
                  @if (detail.cancellationReason) {
                    <div class="text-rose-800">Lý do hủy: <b>{{ detail.cancellationReason }}</b></div>
                  }
                </div>
              }

              <!-- Smart Lock Front-Desk Handover & Access PIN Management -->
              @if (!detail.hasSmartLock) {
                <div
                  data-testid="pms-smartlock-standard-note"
                  class="bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] p-3.5 rounded-xl flex items-center gap-2.5 text-xs"
                >
                  <i class="pi pi-key text-[var(--text-muted)] text-xs shrink-0" aria-hidden="true"></i>
                  <span>Phòng sử dụng chìa khóa cơ / thẻ từ tiêu chuẩn (chưa gắn thiết bị SmartLock)</span>
                </div>
              } @else if (canCancelReservation(detail)) {
                <div
                  data-testid="pms-smartlock-pending-note"
                  class="bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[var(--text-primary)] p-3.5 rounded-xl flex items-start gap-2.5 text-xs"
                >
                  <i class="pi pi-info-circle text-[var(--status-info-fg)] text-sm mt-0.5 shrink-0" aria-hidden="true"></i>
                  <span class="leading-relaxed">
                    Phòng gắn khóa thông minh ({{ detail.smartLockDeviceCode || 'SmartLock' }}) — Mã PIN sẽ được cấp tự động khi Lễ tân bấm Nhận phòng (Check-in) để bàn giao cho khách tại quầy.
                  </span>
                </div>
              } @else if (detail.status === ReservationStatus.CheckedIn) {
                @if (detail.smartLockStatus === 'Revoked' || detail.smartLockStatus === 'Expired') {
                  <div
                    data-testid="pms-smartlock-revoked-note"
                    class="bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div class="flex items-center gap-2 flex-wrap">
                      <i class="pi pi-lock text-[var(--text-muted)] text-xs shrink-0" aria-hidden="true"></i>
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        Mã PIN khóa thông minh đã thu hồi / hết hiệu lực
                      </span>
                    </div>
                    @if (canCheckInOut()) {
                      <button
                        type="button"
                        data-testid="pms-regenerate-smartlock-pin-btn"
                        [disabled]="isActionLoading()"
                        (click)="onRegenerateSmartLockPin(detail)"
                        class="min-h-11 px-3.5 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 rounded-lg transition cursor-pointer inline-flex items-center justify-center shrink-0"
                      >
                        <i class="pi pi-refresh mr-1.5" aria-hidden="true"></i>
                        <span>Cấp mới mã PIN</span>
                      </button>
                    }
                  </div>
                } @else {
                  <div
                    data-testid="pms-smartlock-handover-panel"
                    class="bg-[var(--surface-subtle)] p-3.5 rounded-xl border border-[var(--border-subtle)] flex flex-col gap-3"
                  >
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div class="space-y-1">
                        <div class="flex items-center gap-2 flex-wrap">
                          <i class="pi pi-key text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                          <span class="font-bold text-[var(--text-primary)] text-xs">
                            Mã khóa phòng Smart Lock ({{ detail.smartLockDeviceCode || 'SmartLock' }})
                          </span>
                          <span
                            class="px-2 py-0.5 rounded-full text-xs font-bold border"
                            [ngClass]="detail.smartLockStatus === 'Active' && detail.smartLockPin
                              ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]'
                              : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]'"
                          >
                            {{ detail.smartLockStatus === 'Active' && detail.smartLockPin ? 'Đang hoạt động' : 'Chưa cấp' }}
                          </span>
                        </div>
                        <div class="text-xs text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                          @if (detail.smartLockPin && detail.smartLockStatus === 'Active') {
                            <span>Mã PIN bàn giao tại quầy:</span>
                            <strong
                              data-testid="pms-smartlock-pin-value"
                              [attr.aria-label]="isPmsPinRevealed() ? 'Mã PIN đang hiển thị' : 'Mã PIN đang ẩn'"
                              class="font-mono tracking-widest text-[var(--brand-primary)] text-sm font-bold px-2 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] tabular-nums"
                            >
                              {{ isPmsPinRevealed() ? detail.smartLockPin : '••••••' }}
                            </strong>
                            @if (isPmsPinRevealed()) {
                              <span class="text-xs text-[var(--text-muted)]">(Tự động ẩn sau 15 giây)</span>
                            }
                          } @else {
                            <span>Chưa có mã PIN hoạt động cho đơn lưu trú này.</span>
                          }
                        </div>
                      </div>
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                      @if (detail.smartLockPin && detail.smartLockStatus === 'Active') {
                        <button
                          type="button"
                          data-testid="pms-toggle-smartlock-pin-btn"
                          (click)="togglePmsSmartLockPin()"
                          class="min-h-11 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <i class="pi text-xs" [ngClass]="isPmsPinRevealed() ? 'pi-eye-slash' : 'pi-eye'" aria-hidden="true"></i>
                          <span>{{ isPmsPinRevealed() ? 'Ẩn mã PIN' : 'Hiện mã PIN' }}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="pms-copy-smartlock-pin-btn"
                          (click)="copyPmsSmartLockPin(detail.smartLockPin)"
                          class="min-h-11 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] border border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <i class="pi pi-copy text-xs" aria-hidden="true"></i>
                          <span>Sao chép PIN</span>
                        </button>
                      }
                      @if (canCheckInOut()) {
                        <button
                          type="button"
                          data-testid="pms-regenerate-smartlock-pin-btn"
                          [disabled]="isActionLoading()"
                          (click)="onRegenerateSmartLockPin(detail)"
                          class="min-h-11 px-3.5 py-2 text-xs font-semibold text-[var(--status-info-fg)] bg-[var(--status-info-bg)] border border-[var(--status-info-border)] hover:opacity-90 disabled:opacity-50 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                          <span>Cấp mới mã PIN</span>
                        </button>
                        @if (detail.smartLockStatus === 'Active' && detail.smartLockPin) {
                          <button
                            type="button"
                            data-testid="pms-revoke-smartlock-pin-btn"
                            [disabled]="isActionLoading()"
                            (click)="onRevokeSmartLockPin(detail)"
                            class="min-h-11 px-3.5 py-2 text-xs font-semibold text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] hover:opacity-90 disabled:opacity-50 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <i class="pi pi-ban text-xs" aria-hidden="true"></i>
                            <span>Thu hồi PIN</span>
                          </button>
                        }
                      }
                    </div>
                  </div>
                }
              } @else {
                <div
                  data-testid="pms-smartlock-revoked-note"
                  class="bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] p-3.5 rounded-xl flex items-center gap-2 text-xs"
                >
                  <i class="pi pi-lock text-[var(--text-muted)] text-xs shrink-0" aria-hidden="true"></i>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    Mã PIN khóa thông minh đã thu hồi / hết hiệu lực
                  </span>
                </div>
              }

              @if (detail.notes && !isSystemNote(detail.notes)) {
                <div class="bg-amber-50/70 p-3 rounded-xl border border-amber-200 text-xs">
                  <span class="font-semibold text-amber-900">Ghi chú của khách:</span>
                  <p class="text-amber-800 mt-0.5">{{ detail.notes }}</p>
                </div>
              } @else if (detail.notes && isSystemNote(detail.notes)) {
                <div class="bg-slate-100/80 p-3 rounded-xl border border-slate-200 text-xs">
                  <span class="font-semibold text-slate-700 flex items-center gap-1.5">
                    <i class="pi pi-info-circle text-slate-500"></i> Ghi chú hệ thống:
                  </span>
                  <p class="text-slate-600 mt-0.5">{{ detail.notes }}</p>
                </div>
              }
            </div>

            <!-- Modal Footer -->
            <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  @if (canCheckInOut()) {
                    @if (isCheckInEligible(detail)) {
                      <button
                        type="button"
                        [disabled]="isActionLoading()"
                        (click)="openCheckInModal(detail)"
                        class="min-h-11 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <i class="pi pi-sign-in" [class.animate-spin]="isActionLoading()"></i>
                        <span>Nhận phòng</span>
                      </button>
                    }
                    @if (detail.status === ReservationStatus.Confirmed) {
                      <button
                        type="button"
                        [disabled]="isActionLoading()"
                        (click)="openNoShowModal(detail)"
                        class="min-h-11 px-3.5 py-2 text-xs font-semibold text-purple-700 bg-purple-50 border border-purple-200 hover:bg-purple-100 disabled:opacity-50 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <i class="pi pi-user-minus"></i>
                        <span>Vắng mặt (No-Show)</span>
                      </button>
                    }
                    @if (detail.status === ReservationStatus.CheckedIn) {
                      <button
                        type="button"
                        [disabled]="isActionLoading()"
                        (click)="openCheckOutModal(detail)"
                        class="min-h-11 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                        title="Trả phòng"
                      >
                        <i class="pi pi-sign-out" [class.animate-spin]="isActionLoading()"></i>
                        <span>Trả phòng</span>
                      </button>
                      @if (folio()?.reservationId === detail.id && (folio()?.remainingBalance ?? 0) > 0) {
                        <span class="text-[11px] text-amber-700 font-medium tabular-nums">
                          <i class="pi pi-exclamation-triangle mr-1"></i>Còn nợ {{ folio()?.remainingBalance | vndCurrency }} (thu đủ trước khi trả phòng)
                        </span>
                      }
                    }
                  }
                  <button
                    type="button"
                    (click)="openPrintInvoice(detail.id)"
                    aria-label="In hóa đơn đơn đặt phòng"
                    class="min-h-11 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <i class="pi pi-print"></i>
                    <span>In hóa đơn</span>
                  </button>
                  @if (canCancel()) {
                    @if (canCancelReservation(detail)) {
                      <button
                        type="button"
                        [disabled]="isActionLoading()"
                        (click)="openCancelModal(detail)"
                        class="min-h-11 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 disabled:opacity-50 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <i class="pi pi-times-circle"></i>
                        <span>Hủy đặt phòng</span>
                      </button>
                    }
                  }
                </div>
              </div>

              <button
                type="button"
                (click)="closeDetailModal()"
                class="min-h-11 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 2: CREATE NEW RESERVATION -->
      @if (isCreateModalOpen()) {
        <div
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Tạo đặt phòng mới"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="closeCreateModal()"
          (click)="closeCreateModal()"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white rounded-2xl border border-slate-200/80 w-[min(64rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            <!-- Modal Header -->
            <div class="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                  <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <i class="pi pi-calendar-plus text-sm"></i>
                  </div>
                  <span>Tạo đặt phòng mới (Nội bộ)</span>
                </h3>
                <p class="text-xs text-slate-500 mt-1">
                  Chi nhánh: <b class="text-slate-700">{{ activeProperty()?.name }}</b>.
                  Chọn thời gian, tính giá thật và phân phòng vật lý.
                </p>
              </div>
              <button
                type="button"
                (click)="closeCreateModal()"
                aria-label="Đóng hộp thoại tạo đặt phòng"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>

            <!-- Modal Form -->
            <form [formGroup]="createForm" (ngSubmit)="onSubmitCreate()" class="p-6 space-y-5 flex-1 min-h-0 overflow-y-auto text-xs">
              <!-- Section 1: Rental Type & Schedule -->
              <div class="space-y-3">
                <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">1. Hình thức & Thời gian lưu trú</div>

                <!-- Rental Type Radios -->
                <div class="flex flex-wrap items-center gap-4">
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      formControlName="rentalType"
                      [value]="RentalType.Overnight"
                      (change)="onRentalTypeChanged()"
                      class="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span class="font-semibold text-slate-800">Qua đêm (Overnight)</span>
                  </label>

                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      formControlName="rentalType"
                      [value]="RentalType.Daily"
                      (change)="onRentalTypeChanged()"
                      class="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span class="font-semibold text-slate-800">Theo ngày (Daily)</span>
                  </label>

                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      formControlName="rentalType"
                      [value]="RentalType.Hourly"
                      (change)="onRentalTypeChanged()"
                      class="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span class="font-semibold text-slate-800">Theo giờ (Hourly)</span>
                  </label>

                  <button
                    type="button"
                    (click)="applyDayUsePreset()"
                    class="px-2.5 py-1 rounded-md text-[11px] font-semibold border transition flex items-center gap-1 cursor-pointer"
                    [class.bg-amber-100]="isDayUsePresetActive()"
                    [class.border-amber-300]="isDayUsePresetActive()"
                    [class.text-amber-900]="isDayUsePresetActive()"
                    [class.bg-slate-100]="!isDayUsePresetActive()"
                    [class.border-slate-200]="!isDayUsePresetActive()"
                    [class.text-slate-600]="!isDayUsePresetActive()"
                    title="Cài đặt nhanh thuê theo giờ trong ngày (08:00 đến 18:00)"
                  >
                    <i class="pi pi-sun text-amber-500"></i>
                    <span>Trong ngày (Day-use: 08:00 - 18:00)</span>
                  </button>
                </div>

                <!-- Overnight / Daily date inputs -->
                @if (isMultiDayRentalType(createForm.get('rentalType')?.value)) {
                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">Ngày nhận phòng *</label>
                      <p-datepicker
                        [ngModel]="createCheckInDateValue()"
                        (ngModelChange)="onCreateCheckInDateChange($event)"
                        [ngModelOptions]="{standalone: true}"
                        dateFormat="dd/mm/yy"
                        [showIcon]="true"
                        iconDisplay="input"
                        [touchUI]="isMobile()"
                        appendTo="body"
                        [firstDayOfWeek]="1"
                        placeholder="dd/mm/yyyy"
                        ariaLabel="Ngày nhận phòng"
                        styleClass="w-full"
                        inputStyleClass="w-full h-10 px-3.5 pr-10 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">
                        Giờ nhận phòng *
                        @if (branchPolicies()?.checkInTime) {
                          <span class="text-[10px] text-emerald-600 font-normal ml-1">(Chuẩn: {{ branchPolicies()?.checkInTime?.slice(0, 5) }})</span>
                        } @else {
                          <span class="text-[10px] text-amber-600 font-normal ml-1">(Chọn giờ)</span>
                        }
                      </label>
                      <input
                        type="time"
                        formControlName="checkInTime"
                        (change)="onScheduleInputsChanged()"
                        class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">Ngày trả phòng *</label>
                      <p-datepicker
                        [ngModel]="createCheckOutDateValue()"
                        (ngModelChange)="onCreateCheckOutDateChange($event)"
                        [ngModelOptions]="{standalone: true}"
                        dateFormat="dd/mm/yy"
                        [showIcon]="true"
                        iconDisplay="input"
                        [touchUI]="isMobile()"
                        appendTo="body"
                        [firstDayOfWeek]="1"
                        placeholder="dd/mm/yyyy"
                        ariaLabel="Ngày trả phòng"
                        styleClass="w-full"
                        inputStyleClass="w-full h-10 px-3.5 pr-10 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">
                        Giờ trả phòng *
                        @if (branchPolicies()?.checkOutTime) {
                          <span class="text-[10px] text-emerald-600 font-normal ml-1">(Chuẩn: {{ branchPolicies()?.checkOutTime?.slice(0, 5) }})</span>
                        } @else {
                          <span class="text-[10px] text-amber-600 font-normal ml-1">(Chọn giờ)</span>
                        }
                      </label>
                      <input
                        type="time"
                        formControlName="checkOutTime"
                        (change)="onScheduleInputsChanged()"
                        class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                  </div>
                } @else {
                  <!-- Hourly inputs -->
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">Ngày thuê *</label>
                      <p-datepicker
                        [ngModel]="createHourlyDateValue()"
                        (ngModelChange)="onCreateHourlyDateChange($event)"
                        [ngModelOptions]="{standalone: true}"
                        dateFormat="dd/mm/yy"
                        [showIcon]="true"
                        iconDisplay="input"
                        [touchUI]="isMobile()"
                        appendTo="body"
                        [firstDayOfWeek]="1"
                        placeholder="dd/mm/yyyy"
                        ariaLabel="Ngày thuê"
                        styleClass="w-full"
                        inputStyleClass="w-full h-10 px-3.5 pr-10 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">Giờ bắt đầu *</label>
                      <input
                        type="time"
                        formControlName="hourlyStartTime"
                        (change)="onScheduleInputsChanged()"
                        class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">Giờ kết thúc *</label>
                      <input
                        type="time"
                        formControlName="hourlyEndTime"
                        (change)="onScheduleInputsChanged()"
                        class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                      />
                    </div>
                  </div>
                }
              </div>

              <!-- Section 2: Room Type & Verification Button -->
              <div class="space-y-3 pt-2 border-t border-slate-100">
                <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">2. Loại phòng & Kiểm tra phòng trống</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div class="sm:col-span-2">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Loại phòng *</label>
                    <select
                      formControlName="roomTypeId"
                      (change)="onRoomTypeSelected()"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-semibold"
                    >
                      <option value="">-- Chọn loại phòng --</option>
                      @for (rt of roomTypes(); track rt.id) {
                        <option [value]="rt.id">{{ rt.name }} ({{ rt.code }})</option>
                      }
                    </select>
                  </div>

                  <div>
                    <button
                      type="button"
                      [disabled]="isCalculatingQuote() || !canCheckAvailability()"
                      (click)="onCalculateQuoteAndAvailability()"
                      class="w-full px-3 py-2 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <i class="pi pi-calculator" [class.animate-spin]="isCalculatingQuote()"></i>
                      <span>Kiểm tra & Tính giá</span>
                    </button>
                  </div>
                </div>

                @if (quoteError()) {
                  <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    <i class="pi pi-times-circle mr-1"></i>{{ quoteError() }}
                  </div>
                }

                <!-- Calculated Quote Display -->
                @if (calculatedQuote(); as quote) {
                  <div class="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200/80 space-y-2.5">
                    <div class="flex items-center justify-between">
                      <span class="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                        <i class="pi pi-check-circle text-emerald-600"></i>
                        Báo giá chính thức từ Quote Engine (TTL 5 phút)
                      </span>
                      <span class="text-sm font-bold text-emerald-800 tabular-nums">{{ quote.totalAmount | vndCurrency }}</span>
                    </div>

                    <div class="divide-y divide-emerald-200/50 bg-white/80 rounded-lg p-2.5 border border-emerald-200/60">
                      @for (item of quote.breakdown; track $index) {
                        <div class="flex justify-between py-1 text-[11px] text-slate-700">
                          <span>{{ item.description }} (x{{ item.quantity }})</span>
                          <span class="font-medium tabular-nums">{{ item.amount | vndCurrency }}</span>
                        </div>
                      }
                      <div class="pt-2 mt-1 flex justify-between items-center text-xs text-amber-900 font-bold border-t border-emerald-200">
                        <span class="flex items-center gap-1.5">
                          <i class="pi pi-shield text-amber-600"></i>
                          <span>Tiền cọc yêu cầu giữ chỗ (30%):</span>
                        </span>
                        <span class="text-emerald-700 font-extrabold tabular-nums">{{ estimatedDeposit() | vndCurrency }}</span>
                      </div>
                    </div>
                  </div>
                }

                <!-- Physical Room Selection (Grouped by Floor) -->
                @if (availableRooms().length > 0) {
                  <div class="space-y-3">
                    <div class="flex items-center justify-between">
                      <label class="block text-xs font-medium text-slate-700">
                        Chọn phòng vật lý cụ thể *
                        <span class="text-[11px] font-normal text-slate-500">({{ availableCount() }} phòng khả dụng)</span>
                      </label>
                      <span class="text-[10px] text-slate-600">Gom nhóm theo tầng lầu</span>
                    </div>

                    <div class="space-y-2.5">
                      @for (fg of availableRoomsByFloor(); track fg.floor) {
                        <div class="p-2.5 rounded-lg border border-slate-200/80 bg-slate-50/60 space-y-1.5">
                          <div class="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                            <span class="flex items-center gap-1.5">
                              <i class="pi pi-building text-slate-400 text-xs"></i>
                              Tầng {{ fg.floor }}
                            </span>
                            <span
                              class="text-[10px] px-1.5 py-0.5 rounded font-normal"
                              [class.bg-emerald-100]="fg.availableCount > 0"
                              [class.text-emerald-800]="fg.availableCount > 0"
                              [class.bg-slate-200]="fg.availableCount === 0"
                              [class.text-slate-600]="fg.availableCount === 0"
                            >
                              {{ fg.availableCount }}/{{ fg.totalCount }} phòng trống
                            </span>
                          </div>

                          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            @for (r of fg.rooms; track r.roomId) {
                              <button
                                type="button"
                                [disabled]="!r.isAvailable"
                                (click)="selectRoom(r)"
                                class="p-2.5 rounded-lg border text-left transition flex flex-col justify-between cursor-pointer"
                                [class.border-emerald-600]="selectedRoomId() === r.roomId"
                                [class.bg-emerald-50]="selectedRoomId() === r.roomId"
                                [class.border-slate-200]="selectedRoomId() !== r.roomId && r.isAvailable"
                                [class.bg-white]="selectedRoomId() !== r.roomId && r.isAvailable"
                                [class.opacity-40]="!r.isAvailable"
                                [class.cursor-not-allowed]="!r.isAvailable"
                                [class.bg-slate-100]="!r.isAvailable"
                                [title]="r.conflictReason || 'Phòng sẵn sàng'"
                              >
                                <div class="flex items-center justify-between">
                                  <span class="font-bold text-sm text-slate-800">Phòng {{ r.roomNumber }}</span>
                                  @if (selectedRoomId() === r.roomId) {
                                    <i class="pi pi-check text-xs text-emerald-700"></i>
                                  }
                                </div>
                                <div class="text-[10px] text-slate-500 mt-1">
                                  Tầng {{ r.floor }} • {{ r.isAvailable ? 'Sẵn sàng' : 'Bận' }}
                                </div>
                              </button>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Section 3: Guest Information -->
              <div class="space-y-3 pt-2 border-t border-slate-100">
                <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">3. Thông tin khách hàng & Ghi chú</div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Họ và tên khách hàng *</label>
                    <input
                      type="text"
                      formControlName="guestName"
                      placeholder="Ví dụ: Nguyễn Văn A"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Email *</label>
                    <input
                      type="email"
                      formControlName="guestEmail"
                      placeholder="khachhang@example.com"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Số điện thoại</label>
                    <input
                      type="tel"
                      formControlName="guestPhone"
                      placeholder="0912 345 678"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">CCCD / Hộ chiếu</label>
                    <input
                      type="text"
                      formControlName="identityNumber"
                      placeholder="079... hoặc số Passport"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Quốc tịch</label>
                    <input
                      type="text"
                      formControlName="nationality"
                      placeholder="Việt Nam"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Số lượng khách *</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      formControlName="numberOfGuests"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-bold"
                    />
                  </div>

                  <!-- 2-level Administrative Hierarchy: Province -> Ward -->
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                      <span>Tỉnh / Thành phố</span>
                      @if (isLoadingProvinces()) {
                        <i class="pi pi-spin pi-spinner text-slate-600 text-[10px]"></i>
                      }
                    </label>
                    <select
                      formControlName="provinceCode"
                      (change)="onProvinceChange($event)"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    >
                      <option value="">-- Chọn Tỉnh / Thành phố --</option>
                      @for (prov of provinces(); track prov.code) {
                        <option [value]="prov.code">{{ prov.name }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                      <span>Phường / Xã</span>
                      @if (isLoadingWards()) {
                        <i class="pi pi-spin pi-spinner text-slate-600 text-[10px]"></i>
                      }
                    </label>
                    <select
                      formControlName="wardCode"
                      (change)="onWardChange($event)"
                      [disabled]="!createForm.get('provinceCode')?.value || isLoadingWards()"
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs disabled:bg-slate-100 disabled:opacity-60 font-medium"
                    >
                      <option value="">-- Chọn Phường / Xã --</option>
                      @for (w of wards(); track w.code) {
                        <option [value]="w.code">{{ w.name }}</option>
                      }
                    </select>
                  </div>

                  <div class="sm:col-span-2 lg:col-span-1">
                    <label class="block text-xs font-bold text-slate-700 mb-1.5">Địa chỉ chi tiết</label>
                    <input
                      type="text"
                      formControlName="addressDetail"
                      placeholder="Số nhà, tên đường..."
                      class="w-full h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1.5">Ghi chú đặt phòng</label>
                  <textarea
                    rows="2"
                    formControlName="customerNotes"
                    placeholder="Yêu cầu riêng của khách (ví dụ: tầng cao, check-in muộn)..."
                    class="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs"
                  ></textarea>
                </div>
              </div>

              <!-- Modal Actions -->
              <div class="pt-4 border-t border-slate-200 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  (click)="closeCreateModal()"
                  class="min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  [disabled]="isSubmitting() || !canSubmitCreate()"
                  class="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition shadow-sm shadow-emerald-600/30 flex items-center gap-2 cursor-pointer"
                >
                  <i class="pi pi-check" [class.animate-spin]="isSubmitting()"></i>
                  <span>Xác nhận tạo đặt phòng</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL 3: CANCEL RESERVATION -->
      @if (cancelModalReservation(); as targetRes) {
        <div
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận hủy đặt phòng"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="closeCancelModal()"
          (click)="closeCancelModal()"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white rounded-2xl border border-slate-200/80 w-[min(30rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            <div class="px-6 py-4 bg-rose-50/80 border-b border-rose-100 flex items-center justify-between shrink-0">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <i class="pi pi-exclamation-circle text-base"></i>
                </div>
                <h3 class="text-base font-bold text-rose-950">Xác nhận hủy đặt phòng</h3>
              </div>
              <button
                type="button"
                (click)="closeCancelModal()"
                aria-label="Đóng hộp thoại hủy đặt phòng"
                class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>

            <div class="p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
              <p class="text-slate-600 leading-relaxed">
                Bạn có chắc chắn muốn hủy đơn đặt phòng <span class="font-bold text-slate-900 font-mono">{{ targetRes.confirmationCode }}</span> của khách <span class="font-bold text-slate-900">{{ targetRes.guestName }}</span>?
              </p>
              <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-slate-700 space-y-1.5">
                <div>Phòng: <span class="font-bold text-slate-800">Phòng {{ targetRes.roomNumber }}</span> ({{ targetRes.roomTypeName }})</div>
                <div class="flex items-center gap-1 tabular-nums">
                  <span>Thời gian:</span>
                  <span class="font-medium text-slate-800">{{ targetRes.checkInDate | businessDate }}</span>
                  @if (isMultiDayRentalType(targetRes.rentalType)) {
                    <i class="pi pi-arrow-right text-[10px] text-slate-600" aria-hidden="true"></i>
                    <span class="font-medium text-slate-800">{{ targetRes.checkOutDate | businessDate }}</span>
                  }
                </div>
              </div>

              <label class="flex items-center gap-2 min-h-11 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" #propertyInitiator class="size-4 accent-emerald-600"
                  [checked]="initiatedByProperty()" [disabled]="isActionLoading()"
                  (change)="initiatedByProperty.set(propertyInitiator.checked)" />
                Cơ sở chủ động hủy đơn này
              </label>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1.5">Lý do hủy đặt phòng</label>
                <textarea
                  [value]="cancellationReasonInput()"
                  (input)="onCancellationReasonInput($event)"
                  rows="3"
                  placeholder="Nhập lý do khách hủy hoặc ghi chú hủy phòng..."
                  class="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600 bg-white shadow-2xs"
                ></textarea>
                @if (isExpiredHold(targetRes)) {
                  <p role="status" class="mt-2 text-xs text-rose-800">Đã hết hạn giữ phòng. Phòng đã được giải phóng.</p>
                }
              </div>
            </div>

            <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                [disabled]="isActionLoading()"
                (click)="closeCancelModal()"
                class="min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="button"
                [disabled]="isActionLoading() || isExpiredHold(targetRes)"
                (click)="confirmCancelReservation()"
                class="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 disabled:opacity-50 rounded-xl transition shadow-sm shadow-rose-600/30 flex items-center gap-2 cursor-pointer"
              >
                <i class="pi pi-times-circle" [class.animate-spin]="isActionLoading()"></i>
                <span>Xác nhận hủy</span>
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL: CHECK-IN (XÁC NHẬN NHẬN PHÒNG & ĐỐI CHIẾU CCCD) -->
      @if (isCheckInModalOpen()) {
        @if (checkInModalReservation(); as res) {
          <div
            class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Thủ tục nhận phòng Check-in"
            cdkTrapFocus
            [cdkTrapFocusAutoCapture]="true"
            (keydown.escape)="closeCheckInModal()"
            (click)="closeCheckInModal()"
          >
            <div
              (click)="$event.stopPropagation()"
              class="bg-white rounded-2xl border border-slate-200/80 w-[min(42rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
            >
              <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <i class="pi pi-sign-in text-sm"></i>
                  </div>
                  <div>
                    <h3 class="text-base font-bold text-slate-900">Thủ tục nhận phòng (Check-in)</h3>
                    <span class="font-mono text-xs font-bold text-emerald-700">Mã: {{ res.confirmationCode }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="closeCheckInModal()"
                  aria-label="Đóng hộp thoại nhận phòng"
                  class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <i class="pi pi-times text-sm"></i>
                </button>
              </div>

              <div class="p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
                <!-- Room & Guest Info Card -->
                <div class="grid grid-cols-2 gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Khách hàng</span>
                    <span class="font-bold text-slate-900 text-sm">{{ res.guestName }}</span>
                    <span class="text-slate-500 text-[11px] block mt-0.5">{{ res.guestPhone || 'Không có SĐT' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Phòng được giao</span>
                    <span class="font-bold text-emerald-800 text-sm">Phòng {{ res.roomNumber }}</span>
                    <span class="text-slate-500 text-[11px] block mt-0.5">{{ res.roomTypeName }}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Thời gian nhận</span>
                    <span class="font-semibold text-slate-800">{{ res.checkInDate }} ({{ formatUtcTime(res.startAtUtc) }})</span>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Thời gian trả</span>
                    <span class="font-semibold text-slate-800">{{ res.checkOutDate }} ({{ formatUtcTime(res.endAtUtc) }})</span>
                  </div>
                </div>

                <!-- Deposit Warning Banner (T017 - 30% minimum deposit check) -->
                @if (checkInFolio(); as ciFolio) {
                  @if (ciFolio.paidAmount < getMinimumDeposit30(res.totalAmount)) {
                    <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5">
                      <i class="pi pi-exclamation-triangle text-amber-600 mt-0.5 shrink-0"></i>
                      <div class="space-y-0.5">
                        <div class="font-bold">Cảnh báo thu cọc Check-in (chưa đủ 30%)</div>
                        <div>
                          Khách mới thanh toán <b>{{ ciFolio.paidAmount | vndCurrency }}</b> trên mức cọc khuyến nghị 30% (<b>{{ getMinimumDeposit30(res.totalAmount) | vndCurrency }}</b>). Lễ tân vui lòng nhắc thu cọc hoặc xác nhận tiếp tục nhận phòng.
                        </div>
                      </div>
                    </div>
                  }
                }

                <!-- Identity Document Verification Step (Desk Verification) -->
                <div class="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="flex items-center justify-between">
                    <label class="block font-bold text-slate-800">
                      <i class="pi pi-id-card text-emerald-600 mr-1"></i>
                      Xác minh giấy tờ tùy thân (Kiểm tra tại quầy)
                    </label>
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Đối chiếu trực quan
                    </span>
                  </div>
                  <label class="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 cursor-pointer hover:bg-slate-50 transition-colors shadow-2xs">
                    <input
                      type="checkbox"
                      [checked]="isIdentityVerified()"
                      (change)="toggleIdentityVerified()"
                      class="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span class="leading-relaxed">
                      Lễ tân xác nhận đã <b>đối chiếu trực tiếp giấy tờ tùy thân gốc</b> (CCCD / Hộ chiếu) của khách tại quầy. Hệ thống không lưu trữ hoặc truyền tải số giấy tờ qua API để tuân thủ quy định bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP).
                    </span>
                  </label>
                </div>

                <!-- Early Check-in Surcharge Option -->
                <label class="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 cursor-pointer hover:bg-slate-100/70 transition-colors">
                  <input
                    type="checkbox"
                    [checked]="checkInApplyEarlySurcharge()"
                    (change)="toggleCheckInEarlySurcharge()"
                    class="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span>Kiểm tra &amp; cộng phụ thu nhận phòng sớm (nếu nhận trước giờ chuẩn chi nhánh)</span>
                </label>

                <!-- Notes -->
                <div class="space-y-1.5">
                  <label class="block font-bold text-slate-700">Ghi chú nhận phòng</label>
                  <textarea
                    [value]="checkInNotesInput()"
                    (input)="onCheckInNotesInput($event)"
                    rows="2"
                    placeholder="Ghi chú thêm (vd: khách yêu cầu thẻ phòng phụ, lưu ý chìa khóa)..."
                    class="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white shadow-2xs"
                  ></textarea>
                </div>

                <!-- Operational Notice -->
                <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
                  <i class="pi pi-info-circle text-emerald-600 mt-0.5 shrink-0"></i>
                  <div>
                    Khi xác nhận, trạng thái phòng vật lý <b>Phòng {{ res.roomNumber }}</b> sẽ tự động chuyển sang màu đỏ <b>Occupied (Đang có khách)</b>.
                  </div>
                </div>
              </div>

              <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  (click)="closeCheckInModal()"
                  class="min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  [disabled]="isActionLoading() || !isIdentityVerified() || !isCheckInEligible(res)"
                  (click)="confirmCheckInModal()"
                  class="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition shadow-sm shadow-emerald-600/30 flex items-center gap-2 cursor-pointer"
                >
                  <i class="pi pi-check" [class.animate-spin]="isActionLoading()"></i>
                  <span>Xác nhận nhận phòng</span>
                </button>
              </div>
            </div>
          </div>
        }
      }

      <!-- MODAL: CHECK-OUT (TRẢ PHÒNG & KIỂM TRA CÔNG NỢ FOLIO) -->
      @if (isCheckOutModalOpen()) {
        @if (checkOutModalReservation(); as res) {
          <div
            class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Thủ tục trả phòng Check-out"
            cdkTrapFocus
            [cdkTrapFocusAutoCapture]="true"
            (keydown.escape)="closeCheckOutModal()"
            (click)="closeCheckOutModal()"
          >
            <div
              (click)="$event.stopPropagation()"
              class="bg-white rounded-2xl border border-slate-200/80 w-[min(42rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
            >
              <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <i class="pi pi-sign-out text-sm"></i>
                  </div>
                  <div>
                    <h3 class="text-base font-bold text-slate-900">Thủ tục trả phòng (Check-out)</h3>
                    <span class="font-mono text-xs font-bold text-amber-700">Mã: {{ res.confirmationCode }}</span>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="closeCheckOutModal()"
                  aria-label="Đóng hộp thoại trả phòng"
                  class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <i class="pi pi-times text-sm"></i>
                </button>
              </div>

              <div class="p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
                <!-- Room & Guest Info Card -->
                <div class="grid grid-cols-2 gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Khách hàng</span>
                    <span class="font-bold text-slate-900 text-sm">{{ res.guestName }}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px] block font-medium">Phòng trả</span>
                    <span class="font-bold text-amber-800 text-sm">Phòng {{ res.roomNumber }}</span>
                    <span class="text-slate-500 text-[11px] block mt-0.5">{{ res.roomTypeName }}</span>
                  </div>
                </div>

                <!-- Folio Financial Audit Card -->
                <div class="space-y-2">
                  <span class="font-bold text-slate-800 flex items-center gap-1.5">
                    <i class="pi pi-wallet text-amber-600"></i>
                    Bảng kê công nợ & Quyết toán (Folio)
                  </span>

                  @if (isLoadingCheckOutFolio()) {
                    <div class="py-4 flex items-center justify-center gap-2 text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
                      <i class="pi pi-spinner animate-spin text-amber-600 text-sm"></i>
                      <span>Đang tải số liệu công nợ folio...</span>
                    </div>
                  } @else if (checkOutFolioError(); as errorMsg) {
                    <div role="alert" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
                      <div class="flex items-center gap-2">
                        <i class="pi pi-exclamation-triangle text-rose-600 text-sm shrink-0"></i>
                        <span>{{ errorMsg }}</span>
                      </div>
                      <button
                        type="button"
                        (click)="retryCheckOutFolio()"
                        class="min-h-11 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-300 hover:bg-rose-100 rounded-xl transition shrink-0 cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </div>
                  } @else if (checkOutFolio(); as f) {
                    <div class="grid grid-cols-3 gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <span class="text-[10px] text-slate-600 font-medium block">Tổng tiền phòng</span>
                        <span class="text-xs font-bold text-slate-800 font-mono tabular-nums">{{ f.totalAmount | vndCurrency }}</span>
                      </div>
                      <div>
                        <span class="text-[10px] text-emerald-600 font-medium block">Đã thanh toán</span>
                        <span class="text-xs font-bold text-emerald-700 font-mono tabular-nums">{{ f.paidAmount | vndCurrency }}</span>
                      </div>
                      <div>
                        <span class="text-[10px] text-amber-600 font-medium block">Số dư còn nợ</span>
                        <span class="text-xs font-bold text-amber-800 font-mono tabular-nums">{{ f.remainingBalance | vndCurrency }}</span>
                      </div>
                    </div>

                    @if (f.remainingBalance > 0) {
                      <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
                        <div class="flex items-center gap-1.5 font-bold">
                          <i class="pi pi-exclamation-triangle text-rose-600"></i>
                          <span>Chưa thể trả phòng: Còn dư nợ {{ f.remainingBalance | vndCurrency }}</span>
                        </div>
                        <p class="text-[11px] text-rose-700">
                          Quy định POL-IO03 yêu cầu thanh toán đủ 100% công nợ trước khi hoàn tất trả phòng.
                        </p>
                      </div>
                    } @else {
                      <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                        <i class="pi pi-check-circle text-emerald-600 text-base"></i>
                        <div>
                          <b>Đã thanh toán đủ (100%)</b>. Hóa đơn hợp lệ, sẵn sàng bàn giao phòng.
                        </div>
                      </div>
                    }
                  }
                </div>

                <!-- Late Check-out Surcharge & Override Controls -->
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      [checked]="checkOutApplyLateSurcharge()"
                      (change)="toggleCheckOutLateSurcharge()"
                      class="rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                    />
                    <span>Kiểm tra &amp; tính phụ thu trả phòng muộn (theo cấu hình chi nhánh)</span>
                  </label>
                  @if (canOverrideLateSurcharge()) {
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-200/70">
                      <div>
                        <label class="block text-[11px] font-medium text-slate-600 mb-1">Điều chỉnh phụ thu (Quản lý/Chủ - VND)</label>
                        <input
                          type="number"
                          min="0"
                          [value]="checkOutOverrideLateSurcharge() ?? ''"
                          (input)="onCheckOutOverrideAmountInput($event)"
                          placeholder="Để trống để dùng mức tự động"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label class="block text-[11px] font-medium text-slate-600 mb-1">Lý do điều chỉnh</label>
                        <input
                          type="text"
                          [value]="checkOutOverrideReason()"
                          (input)="onCheckOutOverrideReasonInput($event)"
                          placeholder="VD: Khách VIP miễn phụ thu..."
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  }
                </div>

                <!-- Housekeeping Notification Info -->
                <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                  <i class="pi pi-sparkles text-amber-600 mt-0.5 shrink-0"></i>
                  <div>
                    Khi hoàn tất, phòng <b>Phòng {{ res.roomNumber }}</b> sẽ tự động chuyển sang màu cam <b>Dirty (Cần dọn dẹp)</b>, tạo nhiệm vụ Buồng phòng và tự động xuất hóa đơn thanh toán.
                  </div>
                </div>
              </div>

              <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  (click)="openPrintInvoice(res.id)"
                  class="min-h-11 px-3.5 py-2 text-xs sm:text-sm font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <i class="pi pi-print"></i>
                  <span>In hóa đơn</span>
                </button>
                <div class="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    (click)="closeCheckOutModal()"
                    class="min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  @if (canCreatePayment() && checkOutFolio() && checkOutFolio()!.remainingBalance > 0) {
                    <button
                      type="button"
                      [disabled]="isActionLoading() || isSubmittingPayment() || isLoadingCheckOutFolio()"
                      (click)="payAndCheckOut(res, checkOutFolio()!)"
                      class="min-h-11 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition shadow-sm shadow-emerald-600/30 flex items-center gap-2 cursor-pointer tabular-nums"
                    >
                      <i class="pi pi-wallet" [class.animate-spin]="isSubmittingPayment()"></i>
                      <span>Thu đủ ({{ checkOutFolio()!.remainingBalance | vndCurrency }}) & Trả phòng</span>
                    </button>
                  }
                  <button
                    type="button"
                    [disabled]="isActionLoading() || isLoadingCheckOutFolio() || !!checkOutFolioError() || !checkOutFolio() || checkOutFolio()!.remainingBalance > 0"
                    (click)="confirmCheckOutModal()"
                    class="min-h-11 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition shadow-sm shadow-amber-600/30 flex items-center gap-2 cursor-pointer"
                  >
                    <i class="pi pi-check" [class.animate-spin]="isActionLoading()"></i>
                    <span>Hoàn tất trả phòng</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        }
      }

      <!-- MODAL: MARK NO-SHOW -->
      @if (noShowModalReservation(); as targetRes) {
        <div
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận vắng mặt No-Show"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="closeNoShowModal()"
          (click)="closeNoShowModal()"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white rounded-2xl border border-slate-200/80 w-[min(30rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            <div class="px-6 py-4 bg-purple-50 border-b border-purple-100 flex items-center justify-between shrink-0">
              <div>
                <h3 class="text-base font-bold text-slate-900">Xác nhận Vắng mặt (No-Show)</h3>
                <p class="text-xs text-slate-500 mt-0.5">Mã đơn: <strong class="font-mono">{{ targetRes.confirmationCode }}</strong></p>
              </div>
              <button
                type="button"
                (click)="closeNoShowModal()"
                aria-label="Đóng hộp thoại vắng mặt"
                class="min-h-11 min-w-11 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-white transition cursor-pointer"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>
            <div class="p-6 space-y-4 text-xs">
              <p class="text-slate-600 leading-relaxed">
                Đơn đặt phòng của khách <b>{{ targetRes.guestName }}</b> (Phòng {{ targetRes.roomNumber }}) sẽ chuyển sang trạng thái <b>No-Show</b> và thu hồi mã khóa phòng.
              </p>
              <div class="space-y-1.5">
                <label class="block font-semibold text-slate-700">Ghi chú / Lý do (tùy chọn)</label>
                <textarea
                  rows="2"
                  [value]="noShowReasonInput()"
                  (input)="onNoShowReasonInput($event)"
                  placeholder="VD: Quá giờ nhận phòng, liên hệ không bắt máy..."
                  class="w-full p-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                ></textarea>
              </div>
            </div>
            <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                (click)="closeNoShowModal()"
                class="min-h-11 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                [disabled]="isActionLoading()"
                (click)="confirmNoShowModal()"
                class="min-h-11 px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition cursor-pointer"
              >
                Xác nhận Vắng mặt (No-Show)
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL 4: CASHIER SUMMARY (BÁO CÁO THU NGÂN) -->
      @if (isSummaryModalOpen()) {
        <div
          class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Báo cáo thu ngân trong ngày"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (keydown.escape)="closeSummaryModal()"
          (click)="closeSummaryModal()"
        >
          <div
            (click)="$event.stopPropagation()"
            class="bg-white rounded-2xl border border-slate-200/80 w-[min(34rem,calc(100vw-2rem))] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <i class="pi pi-chart-bar text-sm"></i>
                </div>
                <div>
                  <h3 class="text-base font-bold text-slate-900">Báo cáo thu ngân trong ngày</h3>
                  <p class="text-xs text-slate-500 mt-0.5">Thống kê giao dịch tiền mặt & chuyển khoản hôm nay (UTC+7)</p>
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  (click)="loadCashierSummary()"
                  [disabled]="isLoadingSummary()"
                  aria-label="Làm mới báo cáo thu ngân"
                  title="Làm mới số liệu"
                  class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-emerald-700 hover:bg-slate-200 transition cursor-pointer disabled:opacity-50"
                >
                  <i class="pi pi-refresh text-xs" [class.animate-spin]="isLoadingSummary()"></i>
                </button>
                <button
                  type="button"
                  (click)="closeSummaryModal()"
                  aria-label="Đóng báo cáo thu ngân"
                  class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                >
                  <i class="pi pi-times text-sm"></i>
                </button>
              </div>
            </div>

            <div class="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
              @if (isLoadingSummary()) {
                <div class="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <i class="pi pi-spinner animate-spin text-2xl text-emerald-600"></i>
                  <span>Đang tải số liệu tổng hợp...</span>
                </div>
              } @else if (summaryError()) {
                <div role="alert" class="py-8 flex flex-col items-center justify-center gap-3 text-center">
                  <div class="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                    <i class="pi pi-exclamation-circle text-lg"></i>
                  </div>
                  <div class="space-y-1">
                    <p class="text-xs font-semibold text-slate-800">Không thể tải báo cáo thu ngân</p>
                    <p class="text-[11px] text-slate-500 max-w-xs">{{ summaryError() }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="retrySummary()"
                    class="min-h-11 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                  >
                    <i class="pi pi-refresh text-xs"></i>
                    <span>Thử lại</span>
                  </button>
                </div>
              } @else if (paymentSummary(); as summary) {
                <div class="grid grid-cols-2 gap-3">
                  <div class="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                    <div class="text-[11px] font-medium text-emerald-700 uppercase tracking-wider">Tổng thực thu</div>
                    <div class="text-xl font-bold text-emerald-700 mt-1 tabular-nums">{{ (summary.totalCollected ?? 0) | vndCurrency }}</div>
                    <div class="text-[11px] text-emerald-600 mt-0.5 tabular-nums">{{ summary.completedCount ?? 0 }} giao dịch thành công</div>
                  </div>
                  <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div class="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Ngày báo cáo</div>
                    <div class="text-lg font-bold text-slate-800 mt-1 tabular-nums">{{ formatVnDateDisplay(summary.date) }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Múi giờ Việt Nam (UTC+7)</div>
                  </div>
                </div>

                <div class="space-y-2.5 pt-2">
                  <div class="text-xs font-semibold text-slate-800">Chi tiết theo phương thức thanh toán:</div>
                  <div class="space-y-2">
                    <div class="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <div class="flex items-center gap-2 text-slate-700">
                        <i class="pi pi-money-bill text-emerald-600"></i>
                        <span>Tiền mặt (Cash)</span>
                      </div>
                      <span class="font-bold text-slate-900 tabular-nums">{{ (summary.cashCollected ?? 0) | vndCurrency }}</span>
                    </div>

                    <div class="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <div class="flex items-center gap-2 text-slate-700">
                        <i class="pi pi-credit-card text-blue-600"></i>
                        <span>Chuyển khoản (Bank Transfer)</span>
                      </div>
                      <span class="font-bold text-slate-900 tabular-nums">{{ (summary.bankTransferCollected ?? 0) | vndCurrency }}</span>
                    </div>

                    @if ((summary.creditCardCollected ?? 0) > 0) {
                      <div class="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                        <div class="flex items-center gap-2 text-slate-700">
                          <i class="pi pi-credit-card text-purple-600"></i>
                          <span>Thẻ tín dụng / POS (Card)</span>
                        </div>
                        <span class="font-bold text-slate-900 tabular-nums">{{ summary.creditCardCollected | vndCurrency }}</span>
                      </div>
                    }
                  </div>
                </div>
              } @else {
                <div class="py-8 text-center text-xs text-slate-500">
                  Không có dữ liệu báo cáo cho ngày hôm nay.
                </div>
              }
            </div>

            <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
              <button
                type="button"
                (click)="closeSummaryModal()"
                class="min-h-11 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      }
    </div>

    @if (showContextSelector()) {
      <app-context-selector-dialog
        [visible]="showContextSelector()"
        (visibleChange)="showContextSelector.set($event)"
      />
    }
  `
})
export class ReservationsPage implements OnInit, OnDestroy {
  readonly showContextSelector = signal(false);
  openContextSelector(): void {
    this.showContextSelector.set(true);
  }
  // Dialogs are controlled via Angular @if state signals with fixed backdrop overlays.
  private readonly reservationService = inject(ReservationService);
  private readonly roomTypeService = inject(RoomTypeService);
  private readonly roomService = inject(RoomService, { optional: true });
  private readonly locationService = inject(LocationService, { optional: true });
  private readonly policyService = inject(PolicyService);
  private readonly paymentService = inject(PaymentService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly invoicePrintModal = inject(InvoicePrintModalService, { optional: true });
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });

  private fallbackDestroyCallbacks: Array<() => void> = [];
  private isFallbackDestroyed = false;
  private readonly destroyRef = inject(DestroyRef, { optional: true }) ?? this.createFallbackDestroyRef();
  readonly catalog = new FolioCatalog(this.destroyRef);

  @ViewChild('reservationSearchInput') searchInputRef?: ElementRef<HTMLInputElement>;

  // Constants
  readonly RentalType = RentalType;
  readonly ReservationStatus = ReservationStatus;
  readonly PaymentMethod = PaymentMethod;
  readonly PaymentStatus = PaymentStatus;

  // View Mode: 'table' (Danh sách) vs 'timeline' (Sơ đồ lịch phòng theo thời gian)
  readonly viewMode = signal<'table' | 'timeline'>('table');

  // Timeline / Gantt State
  readonly timelineStartDate = signal<string>(getTodayVnDateString());
  readonly timelineDaysCount = signal<number>(7);
  readonly timelineRooms = signal<RoomDto[]>([]);
  readonly timelineReservations = signal<ReservationDto[]>([]);
  readonly isTimelineLoading = signal<boolean>(false);
  readonly timelineFloorFilter = signal<number | null>(null);
  readonly timelineRoomTypeFilter = signal<string | null>(null);

  // Administrative Divisions (2-level hierarchy: Province -> Ward)
  readonly provinces = signal<Province[]>([]);
  readonly wards = signal<Ward[]>([]);
  readonly isLoadingProvinces = signal<boolean>(false);
  readonly isLoadingWards = signal<boolean>(false);
  readonly selectedRentalMode = signal<'overnight' | 'hourly' | 'dayuse'>('overnight');
  readonly isMobile = signal<boolean>(typeof window !== 'undefined' && window.innerWidth < 768);
  private readonly vndPipe = new VndCurrencyPipe();

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined') {
      this.isMobile.set(window.innerWidth < 768);
    }
  }

  // Context & Permissions
  readonly activeProperty = computed(() => {
    const id = this.authService.activePropertyId();
    if (!id) return null;
    return {
      id,
      name: this.authService.activePropertyName() || '',
      code: this.authService.activePropertyCode() || ''
    };
  });
  readonly canCreate = computed(() => this.authService.hasPermission('RESERVATIONS', 2)); // PermissionAction.Create = 2
  readonly canCheckInOut = computed(() => this.authService.hasPermission('CHECK_IN_OUT', 4)); // PermissionAction.Update = 4 on CHECK_IN_OUT
  readonly canCancel = computed(() => this.authService.hasPermission('RESERVATIONS', 4)); // PermissionAction.Update = 4 on RESERVATIONS
  readonly canCreatePayment = computed(() => this.authService.hasPermission('PAYMENTS', 2)); // PermissionAction.Create = 2 on PAYMENTS
  readonly canReadPayment = computed(() => this.authService.hasPermission('PAYMENTS', 1)); // PermissionAction.Read = 1 on PAYMENTS
  readonly canReadFolio = computed(() => this.authService.hasPermission('RESERVATIONS', 1)); // PermissionAction.Read = 1 on RESERVATIONS (as per SDD-06:100)
  readonly canReadRoomTypes = computed(() => this.authService.hasPermission('ROOM_TYPES', 1)); // PermissionAction.Read = 1 on ROOM_TYPES

  // Page State
  readonly reservations = signal<ReservationDto[]>([]);
  readonly totalCount = signal<number>(0);
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize()) || 1);

  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Filters & Sorting
  readonly searchQuery = signal<string>('');
  readonly selectedStatus = signal<number | null>(null);
  readonly showStayDates = signal(false);
  readonly dateFrom = signal<string>('');
  readonly dateTo = signal<string>('');
  readonly sortColumn = signal<'confirmationCode' | 'guestName' | 'checkInDate' | 'totalAmount' | 'status' | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly sortedReservations = computed(() => {
    const items = [...this.reservations()];
    const col = this.sortColumn();
    if (!col) return items;
    const dir = this.sortDirection() === 'asc' ? 1 : -1;
    return items.sort((a, b) => {
      if (col === 'totalAmount' || col === 'status') {
        return ((Number(a[col]) || 0) - (Number(b[col]) || 0)) * dir;
      }
      const valA = String(a[col] || '');
      const valB = String(b[col] || '');
      return valA.localeCompare(valB, 'vi') * dir;
    });
  });

  // Modals & Details
  readonly selectedReservationDetail = signal<ReservationDetailDto | null>(null);
  readonly detailReservationId = signal<string | null>(null);
  readonly isCreateModalOpen = signal<boolean>(false);
  readonly cancelModalReservation = signal<ReservationDto | ReservationDetailDto | null>(null);
  readonly cancelModalTargetPropertyId = signal<string | null>(null);
  readonly initiatedByProperty = signal(false);
  readonly cancellationReasonInput = signal<string>('');
  readonly actionReservationId = signal<string | null>(null);
  readonly isActionLoading = signal<boolean>(false);

  // Check-In Modal State
  readonly isCheckInModalOpen = signal<boolean>(false);
  readonly checkInModalReservation = signal<ReservationDto | ReservationDetailDto | null>(null);
  readonly isIdentityVerified = signal<boolean>(false);
  readonly checkInNotesInput = signal<string>('');
  readonly checkInFolio = signal<FolioDto | null>(null);
  readonly checkInApplyEarlySurcharge = signal<boolean>(false);

  // Check-Out Modal State
  readonly isCheckOutModalOpen = signal<boolean>(false);
  readonly checkOutModalReservation = signal<ReservationDto | ReservationDetailDto | null>(null);
  readonly checkOutFolio = signal<FolioDto | null>(null);
  readonly isLoadingCheckOutFolio = signal<boolean>(false);
  readonly checkOutFolioError = signal<string | null>(null);
  readonly checkOutApplyLateSurcharge = signal<boolean>(false);
  readonly checkOutOverrideLateSurcharge = signal<number | null>(null);
  readonly checkOutOverrideReason = signal<string>('');

  // No-Show Modal State
  readonly noShowModalReservation = signal<ReservationDto | ReservationDetailDto | null>(null);
  readonly noShowReasonInput = signal<string>('');

  readonly canOverrideLateSurcharge = computed(() => {
    const authSvc = this.authService as unknown as { activeRoleName?: () => string | null; memberships?: Array<{ roleName?: string }> };
    const roleName = authSvc?.activeRoleName?.() || '';
    if (roleName === 'Owner' || roleName === 'Manager') {
      return true;
    }
    const user = this.authService.currentUser as { globalRole?: string } | null;
    return user?.globalRole === 'TenantOwner';
  });

  // Create Modal State
  readonly roomTypes = signal<RoomTypeDto[]>([]);
  readonly branchPolicies = signal<PropertyPoliciesDto | null>(null);
  readonly calculatedQuote = signal<QuoteDto | null>(null);
  readonly availableRooms = signal<RoomAvailabilityDto[]>([]);
  readonly availableCount = computed(() => this.availableRooms().filter(r => r.isAvailable).length);
  readonly selectedRoomId = signal<string | null>(null);
  readonly isCalculatingQuote = signal<boolean>(false);
  readonly quoteError = signal<string | null>(null);
  readonly isSubmitting = signal<boolean>(false);
  readonly modalTargetPropertyId = signal<string | null>(null);
  readonly verifiedScheduleKey = signal<string | null>(null);

  // Grouped rooms by floor for intuitive selection
  readonly availableRoomsByFloor = computed(() => {
    const rooms = this.availableRooms();
    const map = new Map<number, RoomAvailabilityDto[]>();
    for (const r of rooms) {
      const floor = r.floor ?? 1;
      if (!map.has(floor)) {
        map.set(floor, []);
      }
      map.get(floor)!.push(r);
    }
    const sortedFloors = Array.from(map.keys()).sort((a, b) => a - b);
    return sortedFloors.map(floor => {
      const floorRooms = map.get(floor)!;
      return {
        floor,
        availableCount: floorRooms.filter(r => r.isAvailable).length,
        totalCount: floorRooms.length,
        rooms: floorRooms
      };
    });
  });

  // Estimated deposit required (30% rule G0-04)
  readonly estimatedDeposit = computed(() => {
    const quote = this.calculatedQuote();
    return quote ? Math.round(quote.totalAmount * 0.3) : 0;
  });

  // Timeline Computeds
  readonly timelineDates = computed(() => {
    const start = this.timelineStartDate();
    const count = this.timelineDaysCount();
    const dates: Array<{
      dateStr: string;
      dayOfWeek: string;
      dayNumber: number;
      month: number;
      isToday: boolean;
      isWeekend: boolean;
    }> = [];

    const todayStr = getTodayVnDateString();
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    for (let i = 0; i < count; i++) {
      const dStr = addDaysToDateString(start, i);
      const parts = dStr.split('-');
      const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      const dayIdx = d.getDay();
      dates.push({
        dateStr: dStr,
        dayOfWeek: dayNames[dayIdx],
        dayNumber: d.getDate(),
        month: d.getMonth() + 1,
        isToday: dStr === todayStr,
        isWeekend: dayIdx === 0 || dayIdx === 6
      });
    }

    return dates;
  });

  readonly timelineFloors = computed(() => {
    const floors = new Set<number>();
    for (const r of this.timelineRooms()) {
      if (r.floor !== undefined && r.floor !== null) {
        floors.add(r.floor);
      }
    }
    return Array.from(floors).sort((a, b) => a - b);
  });

  readonly filteredTimelineRooms = computed(() => {
    let list = this.timelineRooms();
    const floorFilter = this.timelineFloorFilter();
    const roomTypeFilter = this.timelineRoomTypeFilter();

    if (floorFilter !== null) {
      list = list.filter(r => r.floor === floorFilter);
    }
    if (roomTypeFilter) {
      list = list.filter(r => r.roomTypeId === roomTypeFilter);
    }
    return list;
  });

  createForm!: FormGroup;

  // Folio & Cashier State
  readonly folio = signal<FolioDto | null>(null);
  readonly isLoadingFolio = signal<boolean>(false);
  readonly isSubmittingPayment = signal<boolean>(false);
  readonly isAddingQuickMinibar = signal<boolean>(false);

  readonly isSummaryModalOpen = signal<boolean>(false);
  readonly paymentSummary = signal<PaymentSummaryDto | null>(null);
  readonly isLoadingSummary = signal<boolean>(false);
  readonly summaryError = signal<string | null>(null);
  readonly isPmsPinRevealed = signal<boolean>(false);
  readonly formatVnDateDisplay = formatVnDateDisplay;

  paymentForm!: FormGroup;

  private pmsPinRevealTimer: ReturnType<typeof setTimeout> | null = null;
  private pmsCopyPinSessionId = 0;

  // Subscriptions & Request Generation Trackers
  private readonly searchDebounceSubject$ = new Subject<string>();
  private searchDebounceSub?: Subscription;
  private listSub?: Subscription;
  private roomTypesSub?: Subscription;
  private policiesSub?: Subscription;
  private detailSub?: Subscription;
  private quoteSub?: Subscription;
  private availabilitySub?: Subscription;
  private submitSub?: Subscription;
  private lifecycleSub?: Subscription;
  private folioSub?: Subscription;
  private paymentSub?: Subscription;
  private minibarSub?: Subscription;
  private summarySub?: Subscription;
  private timelineRoomsSub?: Subscription;
  private timelineResSub?: Subscription;
  private provincesSub?: Subscription;
  private wardsSub?: Subscription;
  private queryParamsSub?: Subscription;
  private pendingAutoOpenReservation: { code?: string; reservationId?: string } | null = null;

  private listRequestId = 0;
  private detailRequestId = 0;
  private quoteRequestId = 0;
  private lifecycleRequestId = 0;
  private folioRequestId = 0;

  // Idempotency Key & Logical Submission State
  private currentSubmissionKey: string | null = null;
  private lastSubmittedFingerprint: string | null = null;
  private currentPaymentIdempotencyKey: string | null = null;
  private lastPaymentFingerprint: string | null = null;

  // Wake OnPush views at the next deadline, without polling every reservation.
  private readonly holdClock = signal(0);

  private loadedPropertyId: string | null | undefined;

  constructor() {
    this.initCreateForm();
    this.initPaymentForm();

    // Auto-reload reservations when active branch changes
    try {
      effect(onCleanup => {
        this.holdClock();
        const now = Date.now();
        let next = Infinity;
        for (const res of [
          ...this.reservations(), ...this.timelineReservations(),
          this.selectedReservationDetail(), this.cancelModalReservation(), this.checkInModalReservation()
        ]) {
          if (!res || res.status !== ReservationStatus.PendingPayment || res.isHoldExpired) continue;
          const deadline = this.holdDeadline(res);
          if (deadline > now) next = Math.min(next, deadline);
        }
        if (Number.isFinite(next)) {
          const timer = setTimeout(() => this.holdClock.update(tick => tick + 1), Math.min(next - now, 2_147_483_647));
          onCleanup(() => clearTimeout(timer));
        }
      });
      effect(() => {
        const propId = this.authService.activePropertyId();
        if (this.loadedPropertyId !== undefined && propId !== this.loadedPropertyId) {
          untracked(() => this.handlePropertyContextChange(propId));
        }
      });
    } catch {
      // Ignored in headless tests
    }
  }

  ngOnInit(): void {
    this.searchDebounceSub?.unsubscribe();
    this.searchDebounceSub = this.searchDebounceSubject$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => {
        this.searchQuery.set(term);
        this.currentPage.set(1);
        this.loadReservations();
        this.cdr?.markForCheck();
      });

    let initializing = true;
    if (this.route?.queryParams) {
      this.queryParamsSub = this.route.queryParams
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(params => {
          const view = params['view'];
          const rawCode = params['code'] ? String(params['code']).trim().replace(/^#/, '') : '';
          const rawResId = params['reservationId'] ? String(params['reservationId']).trim() : '';

          if (view === 'timeline') {
            this.viewMode.set('timeline');
            if (this.activeProperty()?.id) {
              this.loadTimelineData();
            }
          } else if (rawCode || rawResId || params['status'] === 'pending-payment') {
            this.viewMode.set('table');
          }

          if (rawCode || rawResId) {
            if (rawCode) {
              this.searchQuery.set(rawCode);
            }
            this.selectedStatus.set(null);
            this.dateFrom.set('');
            this.dateTo.set('');
            this.currentPage.set(1);
            this.pendingAutoOpenReservation = {
              code: rawCode || undefined,
              reservationId: rawResId || undefined
            };
            if (!initializing && this.activeProperty()?.id) {
              this.loadReservations();
            }
          } else if (view !== 'timeline' && params['status'] === 'pending-payment') {
            this.pendingAutoOpenReservation = null;
            this.searchQuery.set('');
            this.dateFrom.set('');
            this.dateTo.set('');
            this.currentPage.set(1);
            this.selectedStatus.set(ReservationStatus.PendingPayment);
            if (!initializing && this.activeProperty()?.id) this.loadReservations();
          }
          this.cdr?.markForCheck();
        });
    }
    initializing = false;

    const propId = this.activeProperty()?.id ?? null;
    this.loadedPropertyId = propId;
    if (propId) {
      this.loadReservations();
      this.loadRoomTypes();
      this.loadBranchPolicies(propId);
    }
  }

  ngOnDestroy(): void {
    this.resetPmsPinReveal();
    this.queryParamsSub?.unsubscribe();
    this.searchDebounceSub?.unsubscribe();
    this.cancelPendingRequests();
    this.isFallbackDestroyed = true;
    const callbacks = this.fallbackDestroyCallbacks.splice(0);
    callbacks.forEach(cb => cb());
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

  private hasOpenModal(): boolean {
    return Boolean(
      this.selectedReservationDetail() ||
      this.isCreateModalOpen() ||
      this.cancelModalReservation() ||
      this.isCheckInModalOpen() ||
      this.isCheckOutModalOpen() ||
      this.noShowModalReservation() ||
      this.isSummaryModalOpen() ||
      this.showContextSelector()
    );
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.isCheckOutModalOpen()) { this.closeCheckOutModal(); return; }
      if (this.isCheckInModalOpen()) { this.closeCheckInModal(); return; }
      if (this.cancelModalReservation()) { this.closeCancelModal(); return; }
      if (this.noShowModalReservation()) { this.closeNoShowModal(); return; }
      if (this.isSummaryModalOpen()) { this.closeSummaryModal(); return; }
      if (this.isCreateModalOpen()) { this.closeCreateModal(); return; }
      if (this.selectedReservationDetail()) { this.closeDetailModal(); return; }
      return;
    }

    if (this.hasOpenModal() || this.viewMode() !== 'table') {
      return;
    }

    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
      return;
    }

    if (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      this.searchInputRef?.nativeElement?.focus();
    }
  }

  handlePropertyContextChange(newPropertyId: string | null): void {
    this.loadedPropertyId = newPropertyId;
    this.resetPmsPinReveal();
    this.cancelPendingRequests();

    this.reservations.set([]);
    this.totalCount.set(0);
    this.roomTypes.set([]);
    this.branchPolicies.set(null);
    this.selectedReservationDetail.set(null);
    this.detailReservationId.set(null);
    this.folio.set(null);
    this.paymentSummary.set(null);
    this.summaryError.set(null);
    this.isSummaryModalOpen.set(false);
    this.isSubmittingPayment.set(false);
    this.currentSubmissionKey = null;
    this.lastSubmittedFingerprint = null;
    this.currentPaymentIdempotencyKey = null;
    this.lastPaymentFingerprint = null;

    if (this.isCreateModalOpen()) {
      this.closeCreateModal();
    }

    this.closeCancelModal();
    this.actionReservationId.set(null);
    this.isActionLoading.set(false);

    this.timelineRooms.set([]);
    this.timelineReservations.set([]);

    if (newPropertyId) {
      this.loadReservations();
      this.loadRoomTypes();
      this.loadBranchPolicies(newPropertyId);
      if (this.viewMode() === 'timeline') {
        this.loadTimelineData();
      }
    }
  }

  cancelPendingRequests(): void {
    this.listSub?.unsubscribe();
    this.roomTypesSub?.unsubscribe();
    this.policiesSub?.unsubscribe();
    this.detailSub?.unsubscribe();
    this.quoteSub?.unsubscribe();
    this.availabilitySub?.unsubscribe();
    this.submitSub?.unsubscribe();
    this.lifecycleSub?.unsubscribe();
    this.folioSub?.unsubscribe();
    this.paymentSub?.unsubscribe();
    this.minibarSub?.unsubscribe();
    this.summarySub?.unsubscribe();
    this.timelineRoomsSub?.unsubscribe();
    this.timelineResSub?.unsubscribe();
    this.provincesSub?.unsubscribe();
    this.wardsSub?.unsubscribe();
  }

  loadBranchPolicies(propId: string): void {
    this.policiesSub?.unsubscribe();
    if (!propId || !this.authService.hasPermission('PROPERTIES', 1)) {
      this.branchPolicies.set(null);
      return;
    }

    this.policiesSub = this.policyService
      .getPolicies(propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (policies) => {
          this.branchPolicies.set(policies);
          if (this.isCreateModalOpen() && this.createForm) {
            const inTime = policies.checkInTime ? policies.checkInTime.slice(0, 5) : '';
            const outTime = policies.checkOutTime ? policies.checkOutTime.slice(0, 5) : '';
            if (inTime && !this.createForm.get('checkInTime')?.dirty) {
              this.createForm.patchValue({ checkInTime: inTime });
              if (!this.createForm.get('checkInDate')?.dirty && !this.createForm.get('checkOutDate')?.dirty) {
                const dates = this.getDefaultOvernightDates(inTime);
                this.createForm.patchValue({ checkInDate: dates.checkInDate, checkOutDate: dates.checkOutDate });
              }
            }
            if (outTime && !this.createForm.get('checkOutTime')?.dirty) {
              this.createForm.patchValue({ checkOutTime: outTime });
            }
          }
          this.cdr?.markForCheck();
        },
        error: () => {
          this.branchPolicies.set(null);
          this.cdr?.markForCheck();
        }
      });
  }

  private initCreateForm(): void {
    const today = getTodayVnDateString();
    const policies = this.branchPolicies();
    const defaultCheckIn = policies?.checkInTime ? policies.checkInTime.slice(0, 5) : '';
    const defaultCheckOut = policies?.checkOutTime ? policies.checkOutTime.slice(0, 5) : '';
    const dates = this.getDefaultOvernightDates(defaultCheckIn);

    this.createForm = this.fb.group({
      rentalType: [RentalType.Overnight, Validators.required],
      checkInDate: [dates.checkInDate, Validators.required],
      checkInTime: [defaultCheckIn, [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
      checkOutDate: [dates.checkOutDate, Validators.required],
      checkOutTime: [defaultCheckOut, [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
      hourlyDate: [today],
      hourlyStartTime: ['09:00'],
      hourlyEndTime: ['12:00'],
      roomTypeId: ['', Validators.required],
      guestName: ['', [Validators.required, Validators.maxLength(200)]],
      guestEmail: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      guestPhone: [''],
      identityNumber: [''],
      nationality: ['Việt Nam'],
      provinceCode: [''],
      provinceName: [''],
      wardCode: [''],
      wardName: [''],
      addressDetail: [''],
      numberOfGuests: [2, [Validators.required, Validators.min(1), Validators.max(20)]],
      customerNotes: ['']
    });
  }

  private getDefaultOvernightDates(checkInTime: string): { checkInDate: string; checkOutDate: string } {
    const today = getTodayVnDateString();
    const start = checkInTime ? new Date(`${today}T${checkInTime}:00+07:00`) : null;
    const checkInDate = start && start.getTime() < Date.now() - 30 * 60_000
      ? addDaysToDateString(today, 1)
      : today;
    return { checkInDate, checkOutDate: addDaysToDateString(checkInDate, 1) };
  }

  private initPaymentForm(): void {
    this.paymentForm = this.fb.group({
      amount: [0, [Validators.required, Validators.min(1000)]],
      method: [PaymentMethod.Cash, Validators.required],
      transactionRef: ['']
    });
  }

  loadReservations(): void {
    const propId = this.activeProperty()?.id;
    if (!propId) {
      this.reservations.set([]);
      this.totalCount.set(0);
      return;
    }

    this.listSub?.unsubscribe();
    const reqId = ++this.listRequestId;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.listSub = this.reservationService
      .getReservations({
        propertyId: propId,
        status: this.selectedStatus() ?? undefined,
        from: this.dateFrom() || undefined,
        to: this.dateTo() || undefined,
        search: this.searchQuery() || undefined,
        page: this.currentPage(),
        pageSize: this.pageSize()
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (reqId !== this.listRequestId || this.activeProperty()?.id !== propId) return;
          const loadedItems = res.items || [];
          this.reservations.set(loadedItems);
          this.totalCount.set(res.totalCount || 0);
          this.isLoading.set(false);

          if (this.pendingAutoOpenReservation) {
            const target = this.pendingAutoOpenReservation;
            this.pendingAutoOpenReservation = null;
            const targetCode = target.code?.toUpperCase();
            const targetId = target.reservationId;
            const match =
              (targetId ? loadedItems.find(i => i.id === targetId) : undefined) ||
              (targetCode ? loadedItems.find(i => i.confirmationCode?.toUpperCase() === targetCode) : undefined) ||
              (loadedItems.length === 1 ? loadedItems[0] : undefined);
            if (match) {
              this.viewDetails(match);
            } else if (targetId && targetId.length >= 32) {
              this.viewDetails({ id: targetId } as ReservationDto);
            }
          }
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.listRequestId || this.activeProperty()?.id !== propId) return;
          this.isLoading.set(false);
          this.errorMessage.set(err?.error?.message || 'Không thể tải danh sách đặt phòng. Vui lòng thử lại.');
          this.cdr?.markForCheck();
        }
      });
  }

  private loadRoomTypes(): void {
    const propId = this.activeProperty()?.id;
    if (!propId || !this.canReadRoomTypes()) {
      this.roomTypes.set([]);
      return;
    }

    this.roomTypesSub?.unsubscribe();
    this.roomTypesSub = this.roomTypeService
      .getRoomTypes(undefined, 1, 100)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (this.activeProperty()?.id !== propId) return;
          this.roomTypes.set(res.items || []);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.roomTypes.set([]);
          this.cdr?.markForCheck();
        }
      });
  }

  toggleSort(col: 'confirmationCode' | 'guestName' | 'checkInDate' | 'totalAmount' | 'status'): void {
    if (this.sortColumn() === col) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(col);
      this.sortDirection.set('asc');
    }
  }

  getAriaSort(col: 'confirmationCode' | 'guestName' | 'checkInDate' | 'totalAmount' | 'status'): 'ascending' | 'descending' | 'none' {
    if (this.sortColumn() !== col) return 'none';
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  trackByReservationId(_index: number, item: ReservationDto): string {
    return item.id;
  }

  onDebouncedSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
    this.searchDebounceSubject$.next(val);
  }

  // Filter Event Handlers
  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
    this.currentPage.set(1);
    this.loadReservations();
  }

  onStatusChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedStatus.set(val ? parseInt(val, 10) : null);
    if (this.selectedStatus() !== ReservationStatus.PendingPayment) this.clearDashboardStatus();
    this.currentPage.set(1);
    this.loadReservations();
  }

  onDateFromChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.dateFrom.set(val);
    this.currentPage.set(1);
    this.loadReservations();
  }

  onDateToChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.dateTo.set(val);
    this.currentPage.set(1);
    this.loadReservations();
  }

  onDateRangeFilterChange(val: DateRangeFilterValue | null): void {
    if (!val) {
      this.dateFrom.set('');
      this.dateTo.set('');
    } else {
      this.dateFrom.set(val.fromDate || '');
      this.dateTo.set(val.toDate || '');
    }
    this.currentPage.set(1);
    this.loadReservations();
  }

  private clearDashboardStatus(): void {
    if (this.router && this.route?.snapshot?.queryParams?.['status'] === 'pending-payment') {
      void this.router.navigate([], {
        relativeTo: this.route, queryParams: { status: null }, queryParamsHandling: 'merge', replaceUrl: true
      });
    }
  }

  resetFilters(): void {
    this.clearDashboardStatus();
    this.searchQuery.set('');
    this.selectedStatus.set(null);
    this.dateFrom.set('');
    this.dateTo.set('');
    this.currentPage.set(1);
    this.loadReservations();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadReservations();
  }

  onPageSizeChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.pageSize.set(parseInt(val, 10) || 20);
    this.currentPage.set(1);
    this.loadReservations();
  }

  // Detail Modal
  viewDetails(res: ReservationDto): void {
    const propId = this.activeProperty()?.id;
    if (!propId) return;

    this.resetPmsPinReveal();
    this.detailSub?.unsubscribe();
    this.folioSub?.unsubscribe();
    const reqId = ++this.detailRequestId;

    // Immediately reset folio and payment state when opening/switching reservations
    this.detailReservationId.set(res.id);
    this.selectedReservationDetail.set(null);
    this.folio.set(null);
    this.isLoadingFolio.set(true);
    this.currentPaymentIdempotencyKey = null;
    this.lastPaymentFingerprint = null;
    this.initPaymentForm();

    this.detailSub = this.reservationService
      .getReservationById(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          if (reqId !== this.detailRequestId || this.activeProperty()?.id !== propId || this.detailReservationId() !== res.id) return;
          this.resetPmsPinReveal();
          this.selectedReservationDetail.set(detail);
          if (detail.status === ReservationStatus.CheckedIn && this.canCheckInOut()) this.catalog.load();
          this.cdr?.markForCheck();
        },
        error: () => {
          if (reqId !== this.detailRequestId || this.activeProperty()?.id !== propId) return;
          this.alertService.toastError('Không thể tải chi tiết đặt phòng.');
          this.cdr?.markForCheck();
        }
      });

    this.loadFolio(res.id, propId);
  }

  closeDetailModal(): void {
    this.resetPmsPinReveal();
    this.detailSub?.unsubscribe();
    this.folioSub?.unsubscribe();
    this.detailReservationId.set(null);
    this.selectedReservationDetail.set(null);
    this.folio.set(null);
    this.isLoadingFolio.set(false);
    this.currentPaymentIdempotencyKey = null;
    this.lastPaymentFingerprint = null;
    this.initPaymentForm();
  }

  // Create Modal
  openCreateModal(): void {
    const propId = this.activeProperty()?.id;
    if (!propId) return;

    if (!this.branchPolicies()) {
      this.loadBranchPolicies(propId);
    }

    this.initCreateForm();
    this.resetCalculatedQuoteAndAvailability();
    this.loadProvinces();
    this.modalTargetPropertyId.set(propId);
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.quoteSub?.unsubscribe();
    this.availabilitySub?.unsubscribe();
    this.submitSub?.unsubscribe();
    this.isCreateModalOpen.set(false);
    this.modalTargetPropertyId.set(null);
    this.currentSubmissionKey = null;
    this.lastSubmittedFingerprint = null;
    this.resetCalculatedQuoteAndAvailability();
  }

  onRentalTypeChanged(): void {
    this.resetCalculatedQuoteAndAvailability();
  }

  onScheduleInputsChanged(): void {
    this.resetCalculatedQuoteAndAvailability();
  }

  onRoomTypeSelected(): void {
    this.resetCalculatedQuoteAndAvailability();
  }

  private resetCalculatedQuoteAndAvailability(): void {
    this.quoteSub?.unsubscribe();
    this.availabilitySub?.unsubscribe();
    this.calculatedQuote.set(null);
    this.availableRooms.set([]);
    this.selectedRoomId.set(null);
    this.quoteError.set(null);
    this.verifiedScheduleKey.set(null);
    this.currentSubmissionKey = null;
    this.lastSubmittedFingerprint = null;
  }

  isMultiDayRentalType(rentalType: RentalType | number | null | undefined): boolean {
    return rentalType === RentalType.Overnight || rentalType === RentalType.Daily;
  }

  getRentalTypeLabel(rentalType: RentalType | number | null | undefined): string {
    if (rentalType === RentalType.Hourly) return RENTAL_TYPE_LABELS[RentalType.Hourly];
    if (rentalType === RentalType.Daily) return RENTAL_TYPE_LABELS[RentalType.Daily];
    return RENTAL_TYPE_LABELS[RentalType.Overnight];
  }

  getCurrentScheduleKey(): string {
    const form = this.createForm.value;
    const rentalType = form.rentalType as RentalType;
    const roomTypeId = form.roomTypeId;
    if (this.isMultiDayRentalType(rentalType)) {
      return `${rentalType}_${roomTypeId}_${form.checkInDate}_${form.checkInTime}_${form.checkOutDate}_${form.checkOutTime}`;
    } else {
      return `${rentalType}_${roomTypeId}_${form.hourlyDate}_${form.hourlyStartTime}_${form.hourlyEndTime}`;
    }
  }

  canCheckAvailability(): boolean {
    const roomTypeId = this.createForm.get('roomTypeId')?.value;
    if (!roomTypeId) return false;

    const rentalType = this.createForm.get('rentalType')?.value;
    if (this.isMultiDayRentalType(rentalType)) {
      const checkIn = this.createForm.get('checkInDate')?.value;
      const checkOut = this.createForm.get('checkOutDate')?.value;
      const inTime = this.createForm.get('checkInTime')?.value;
      const outTime = this.createForm.get('checkOutTime')?.value;
      return !!checkIn && !!checkOut && checkOut > checkIn && !!inTime && !!outTime;
    } else {
      const hDate = this.createForm.get('hourlyDate')?.value;
      const startT = this.createForm.get('hourlyStartTime')?.value;
      const endT = this.createForm.get('hourlyEndTime')?.value;
      return !!hDate && !!startT && !!endT && endT > startT;
    }
  }

  onCalculateQuoteAndAvailability(): void {
    const propId = this.activeProperty()?.id;
    if (!propId || !this.canCheckAvailability()) return;

    const form = this.createForm.value;
    const rentalType = form.rentalType as RentalType;
    const roomTypeId = form.roomTypeId;
    const currentScheduleKey = this.getCurrentScheduleKey();

    let startAtUtc: string;
    let endAtUtc: string;
    let checkInDate: string | undefined;
    let checkOutDate: string | undefined;

    if (this.isMultiDayRentalType(rentalType)) {
      checkInDate = form.checkInDate;
      checkOutDate = form.checkOutDate;
      const checkInTime = form.checkInTime;
      const checkOutTime = form.checkOutTime;
      if (!checkInTime || !checkOutTime) return;
      startAtUtc = new Date(`${checkInDate}T${checkInTime}:00+07:00`).toISOString();
      endAtUtc = new Date(`${checkOutDate}T${checkOutTime}:00+07:00`).toISOString();
    } else {
      checkInDate = form.hourlyDate;
      checkOutDate = form.hourlyDate;
      startAtUtc = new Date(`${form.hourlyDate}T${form.hourlyStartTime}:00+07:00`).toISOString();
      endAtUtc = new Date(`${form.hourlyDate}T${form.hourlyEndTime}:00+07:00`).toISOString();
    }

    this.quoteSub?.unsubscribe();
    this.availabilitySub?.unsubscribe();
    const reqId = ++this.quoteRequestId;

    this.isCalculatingQuote.set(true);
    this.quoteError.set(null);
    this.calculatedQuote.set(null);
    this.availableRooms.set([]);
    this.selectedRoomId.set(null);
    this.verifiedScheduleKey.set(null);

    this.quoteSub = this.reservationService
      .calculateQuote({
        propertyId: propId,
        roomTypeId: roomTypeId,
        rentalType: rentalType,
        startAtUtc: startAtUtc,
        endAtUtc: endAtUtc,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quote) => {
          if (
            reqId !== this.quoteRequestId ||
            this.activeProperty()?.id !== propId ||
            !this.isCreateModalOpen() ||
            this.getCurrentScheduleKey() !== currentScheduleKey
          ) {
            this.isCalculatingQuote.set(false);
            this.cdr?.markForCheck();
            return;
          }

          this.calculatedQuote.set(quote);

          this.availabilitySub = this.reservationService
            .getAvailability({
              propertyId: propId,
              rentalType: rentalType,
              startAtUtc: startAtUtc,
              endAtUtc: endAtUtc,
              roomTypeId: roomTypeId,
              checkInDate: checkInDate,
              checkOutDate: checkOutDate
            })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (rooms) => {
                if (
                  reqId !== this.quoteRequestId ||
                  this.activeProperty()?.id !== propId ||
                  !this.isCreateModalOpen() ||
                  this.getCurrentScheduleKey() !== currentScheduleKey
                ) {
                  this.isCalculatingQuote.set(false);
                  this.cdr?.markForCheck();
                  return;
                }

                this.availableRooms.set(rooms || []);
                this.verifiedScheduleKey.set(currentScheduleKey);
                this.isCalculatingQuote.set(false);

                const firstAvail = rooms.find(r => r.isAvailable);
                if (firstAvail) {
                  this.selectedRoomId.set(firstAvail.roomId);
                }
                this.cdr?.markForCheck();
              },
              error: (err) => {
                if (reqId !== this.quoteRequestId || this.activeProperty()?.id !== propId) return;
                this.isCalculatingQuote.set(false);
                this.quoteError.set(err?.error?.message || 'Không thể kiểm tra tình trạng phòng trống.');
                this.cdr?.markForCheck();
              }
            });
        },
        error: (err) => {
          if (reqId !== this.quoteRequestId || this.activeProperty()?.id !== propId) return;
          this.isCalculatingQuote.set(false);
          const validationErrors = err?.error?.errors as Record<string, string[]> | undefined;
          const validationMessage = validationErrors && Object.values(validationErrors).flat().find(Boolean);
          this.quoteError.set(validationMessage || err?.error?.message || 'Không thể tính giá đặt phòng theo chính sách hiện hành.');
          this.cdr?.markForCheck();
        }
      });
  }

  selectRoom(room: RoomAvailabilityDto): void {
    if (!room.isAvailable) return;
    this.selectedRoomId.set(room.roomId);
  }

  canSubmitCreate(): boolean {
    return (
      this.canCreate() &&
      !this.isSubmitting() &&
      this.isCreateModalOpen() &&
      this.modalTargetPropertyId() === this.activeProperty()?.id &&
      this.createForm.valid &&
      this.calculatedQuote() !== null &&
      this.verifiedScheduleKey() !== null &&
      this.verifiedScheduleKey() === this.getCurrentScheduleKey() &&
      this.selectedRoomId() !== null &&
      this.availableCount() > 0
    );
  }

  onSubmitCreate(): void {
    if (!this.canSubmitCreate()) return;

    const propId = this.activeProperty()?.id;
    const roomId = this.selectedRoomId();
    const quote = this.calculatedQuote();
    if (!propId || !roomId || !quote) return;

    const form = this.createForm.value;
    const rentalType = form.rentalType as RentalType;

    let startAtUtc: string;
    let endAtUtc: string;
    let checkInDate: string | undefined;
    let checkOutDate: string | undefined;

    if (this.isMultiDayRentalType(rentalType)) {
      checkInDate = form.checkInDate;
      checkOutDate = form.checkOutDate;
      const checkInTime = form.checkInTime;
      const checkOutTime = form.checkOutTime;
      if (!checkInTime || !checkOutTime) {
        this.alertService.toastError('Vui lòng nhập giờ nhận phòng và giờ trả phòng hợp lệ.');
        return;
      }
      startAtUtc = new Date(`${checkInDate}T${checkInTime}:00+07:00`).toISOString();
      endAtUtc = new Date(`${checkOutDate}T${checkOutTime}:00+07:00`).toISOString();
    } else {
      checkInDate = form.hourlyDate;
      checkOutDate = form.hourlyDate;
      startAtUtc = new Date(`${form.hourlyDate}T${form.hourlyStartTime}:00+07:00`).toISOString();
      endAtUtc = new Date(`${form.hourlyDate}T${form.hourlyEndTime}:00+07:00`).toISOString();
    }

    let notes = form.customerNotes?.trim() || '';
    const guestDetails: string[] = [];
    if (form.identityNumber?.trim()) {
      guestDetails.push(`CCCD/Passport: ${form.identityNumber.trim()}`);
    }
    if (form.nationality?.trim()) {
      guestDetails.push(`Quốc tịch: ${form.nationality.trim()}`);
    }
    if (form.provinceName || form.wardName || form.addressDetail?.trim()) {
      const addrParts = [form.addressDetail?.trim(), form.wardName, form.provinceName].filter(Boolean);
      if (addrParts.length > 0) {
        guestDetails.push(`Địa chỉ: ${addrParts.join(', ')}`);
      }
    }
    if (guestDetails.length > 0) {
      const guestHeader = `[${guestDetails.join(' | ')}]`;
      notes = notes ? `${guestHeader} ${notes}` : guestHeader;
    }

    const currentFingerprint = `${propId}_${roomId}_${rentalType}_${startAtUtc}_${endAtUtc}_${form.guestName.trim()}_${form.guestEmail.trim()}_${form.guestPhone?.trim() || ''}_${form.identityNumber?.trim() || ''}_${form.provinceCode || ''}_${form.wardCode || ''}_${form.numberOfGuests}_${notes}_${quote.totalAmount}`;
    if (!this.currentSubmissionKey || this.lastSubmittedFingerprint !== currentFingerprint) {
      this.currentSubmissionKey = 'IDEMP-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
      this.lastSubmittedFingerprint = currentFingerprint;
    }

    const payload: CreateReservationRequest = {
      propertyId: propId,
      roomId: roomId,
      rentalType: rentalType,
      startAtUtc: startAtUtc,
      endAtUtc: endAtUtc,
      checkInDate: checkInDate,
      checkOutDate: checkOutDate,
      guestName: form.guestName.trim(),
      guestEmail: form.guestEmail.trim(),
      guestPhone: form.guestPhone?.trim() || undefined,
      numberOfGuests: form.numberOfGuests,
      customerNotes: notes || undefined,
      expectedTotalAmount: quote.totalAmount,
      idempotencyKey: this.currentSubmissionKey
    };

    this.submitSub?.unsubscribe();
    this.isSubmitting.set(true);

    this.submitSub = this.reservationService
      .createReservation(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          if (this.activeProperty()?.id !== propId || !this.isCreateModalOpen()) {
            this.isSubmitting.set(false);
            this.cdr?.markForCheck();
            return;
          }

          this.currentSubmissionKey = null;
          this.lastSubmittedFingerprint = null;
          this.isSubmitting.set(false);
          this.closeCreateModal();
          this.alertService.toastSuccess(`Tạo đặt phòng thành công! Mã xác nhận: ${created.confirmationCode}`);
          this.loadReservations();
          if (this.viewMode() === 'timeline') {
            this.loadTimelineData();
          }
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (this.activeProperty()?.id !== propId || !this.isCreateModalOpen()) {
            this.isSubmitting.set(false);
            this.cdr?.markForCheck();
            return;
          }

          this.isSubmitting.set(false);
          const errMsg = err?.error?.message || 'Tạo đặt phòng thất bại. Vui lòng kiểm tra lại.';
          this.alertService.toastError(errMsg);
          this.cdr?.markForCheck();
        }
      });
  }

  private holdDeadline(res: ReservationDto): number {
    return res.holdDeadlineMs ?? Date.parse(res.holdExpiresAtUtc ?? '');
  }

  isExpiredHold(res: ReservationDto): boolean {
    if (res.status !== ReservationStatus.PendingPayment) return false;
    if (res.isHoldExpired) return true;
    if (res.holdExpiresAtUtc == null) return res.holdEvaluatedAtUtc != null;
    this.holdClock();
    const deadline = this.holdDeadline(res);
    return !Number.isFinite(deadline) || deadline <= Date.now();
  }

  isCheckInEligible(res: ReservationDto): boolean {
    // The API requires a confirmed deposit even before an online hold expires.
    return res.status === ReservationStatus.Confirmed ||
      (res.status === ReservationStatus.PendingPayment && !res.isHoldExpired &&
        res.holdExpiresAtUtc == null && res.holdEvaluatedAtUtc == null);
  }

  canCancelReservation(res: ReservationDto): boolean {
    return res.status === ReservationStatus.Confirmed ||
      (res.status === ReservationStatus.PendingPayment && !this.isExpiredHold(res));
  }

  // Stay Lifecycle Actions
  onCheckIn(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCheckInOut() || !this.isCheckInEligible(res) || this.isActionLoading() || this.actionReservationId() !== null) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) {
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.actionReservationId.set(res.id);
    this.isActionLoading.set(true);

    this.lifecycleSub?.unsubscribe();
    const checkInCall = this.checkInApplyEarlySurcharge()
      ? this.reservationService.checkIn(res.id, propId, { applyEarlySurcharge: true })
      : this.reservationService.checkIn(res.id, propId);
    this.lifecycleSub = checkInCall
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.alertService.toastSuccess(`Nhận phòng thành công cho đơn ${updated.confirmationCode}!`);
          if (this.selectedReservationDetail()?.id === res.id) {
            this.selectedReservationDetail.set(updated);
            if (updated.status === ReservationStatus.CheckedIn && this.canCheckInOut()) this.catalog.load();
          }
          // Notify Housekeeping Board via real-time signal
          this.roomService?.notifyRoomStatusChanged?.(res.roomId, RoomStatus.Occupied, res.roomNumber);
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          const errMsg = err?.error?.message || 'Nhận phòng thất bại. Vui lòng kiểm tra trạng thái phòng.';
          this.alertService.toastError(errMsg);
          this.cdr?.markForCheck();
        }
      });
  }

  onCheckOut(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCheckInOut() || this.isActionLoading() || this.actionReservationId() !== null) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) {
      return;
    }

    // Enforce POL-IO03: Settle outstanding balance before checkout
    const currentFolio = this.folio();
    if (currentFolio && currentFolio.reservationId === res.id && currentFolio.remainingBalance > 0) {
      this.alertService.toastError(`Đơn đặt phòng còn dư nợ ${this.vndPipe.transform(currentFolio.remainingBalance)}. Vui lòng thu đủ tiền trước khi trả phòng.`);
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.actionReservationId.set(res.id);
    this.isActionLoading.set(true);

    this.lifecycleSub?.unsubscribe();
    const applyLate = this.checkOutApplyLateSurcharge();
    const overrideAmt = this.checkOutOverrideLateSurcharge();
    const overrideReason = this.checkOutOverrideReason().trim();
    const checkOutCall = applyLate || overrideAmt !== null
      ? this.reservationService.checkOut(res.id, propId, {
          applyLateSurcharge: applyLate,
          overrideLateSurchargeAmount: overrideAmt,
          lateSurchargeOverrideReason: overrideReason || null
        })
      : this.reservationService.checkOut(res.id, propId);
    this.lifecycleSub = checkOutCall
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.checkOutApplyLateSurcharge.set(false);
          this.checkOutOverrideLateSurcharge.set(null);
          this.checkOutOverrideReason.set('');
          this.alertService.toastSuccess(`Trả phòng thành công cho đơn ${updated.confirmationCode}! Phòng đã chuyển sang trạng thái Cần dọn dẹp (Dirty).`);
          if (this.selectedReservationDetail()?.id === res.id) {
            this.resetPmsPinReveal();
            this.selectedReservationDetail.set(updated);
          }
          // Realtime notification to Housekeeping Board: Room transitions to Dirty automatically
          this.roomService?.notifyRoomStatusChanged?.(res.roomId, RoomStatus.Dirty, res.roomNumber);
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          const errMsg = err?.error?.message || 'Trả phòng thất bại.';
          this.alertService.toastError(errMsg);
          this.cdr?.markForCheck();
        }
      });
  }

  getMinimumDeposit30(totalAmount: number): number {
    return Math.round((totalAmount || 0) * 0.3);
  }

  openPrintInvoice(reservationId: string): void {
    if (!reservationId) return;
    if (this.invoicePrintModal) {
      this.invoicePrintModal.open(reservationId);
    } else if (this.router) {
      void this.router.navigate(['/print/invoice', reservationId]);
    }
  }

  openNoShowModal(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCheckInOut() || this.isActionLoading()) return;
    if (this.selectedReservationDetail()?.id === res.id) this.closeDetailModal();
    this.noShowModalReservation.set(res);
    this.noShowReasonInput.set('');
  }

  closeNoShowModal(): void {
    this.noShowModalReservation.set(null);
    this.noShowReasonInput.set('');
  }

  onNoShowReasonInput(event: Event): void {
    this.noShowReasonInput.set((event.target as HTMLTextAreaElement).value);
  }

  confirmNoShowModal(): void {
    const res = this.noShowModalReservation();
    if (!res) return;
    const reason = this.noShowReasonInput().trim() || undefined;
    this.closeNoShowModal();
    this.onMarkNoShow(res, reason);
  }

  onMarkNoShow(res: ReservationDto | ReservationDetailDto, reason?: string): void {
    if (!this.canCheckInOut() || this.isActionLoading() || this.actionReservationId() !== null) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) {
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.actionReservationId.set(res.id);
    this.isActionLoading.set(true);

    this.lifecycleSub?.unsubscribe();
    this.lifecycleSub = this.reservationService
      .markNoShow(res.id, propId, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.alertService.toastSuccess(`Đã đánh dấu vắng mặt (No-Show) cho đơn ${updated.confirmationCode}.`);
          if (this.selectedReservationDetail()?.id === res.id) {
            this.selectedReservationDetail.set(updated);
          }
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          const errMsg = err?.error?.message || 'Đánh dấu No-Show thất bại.';
          this.alertService.toastError(errMsg);
          this.cdr?.markForCheck();
        }
      });
  }

  togglePmsSmartLockPin(): void {
    const detail = this.selectedReservationDetail();
    if (
      !detail?.hasSmartLock ||
      detail.status !== ReservationStatus.CheckedIn ||
      detail.smartLockStatus !== 'Active' ||
      !detail.smartLockPin
    ) {
      this.resetPmsPinReveal();
      return;
    }

    if (this.isPmsPinRevealed()) {
      this.resetPmsPinReveal();
      this.cdr?.markForCheck();
      return;
    }

    this.clearPmsPinRevealTimer();
    this.isPmsPinRevealed.set(true);
    this.pmsPinRevealTimer = setTimeout(() => {
      this.pmsPinRevealTimer = null;
      this.isPmsPinRevealed.set(false);
      this.cdr?.markForCheck();
    }, 15_000);
    this.cdr?.markForCheck();
  }

  resetPmsPinReveal(): void {
    this.clearPmsPinRevealTimer();
    this.pmsCopyPinSessionId++;
    if (this.isPmsPinRevealed()) {
      this.isPmsPinRevealed.set(false);
    }
  }

  private clearPmsPinRevealTimer(): void {
    if (this.pmsPinRevealTimer !== null) {
      clearTimeout(this.pmsPinRevealTimer);
      this.pmsPinRevealTimer = null;
    }
  }

  copyPmsSmartLockPin(pin?: string | null): void {
    const detail = this.selectedReservationDetail();
    if (
      !pin ||
      this.isFallbackDestroyed ||
      !detail?.hasSmartLock ||
      detail.status !== ReservationStatus.CheckedIn ||
      detail.smartLockStatus !== 'Active' ||
      detail.smartLockPin !== pin
    ) {
      return;
    }

    const targetId = detail.id;
    const opId = ++this.pmsCopyPinSessionId;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(pin)
        .then(() => {
          if (this.isFallbackDestroyed || opId !== this.pmsCopyPinSessionId) return;
          const current = this.selectedReservationDetail();
          if (!current || current.id !== targetId || current.smartLockPin !== pin) return;
          this.alertService.toastSuccess('Đã sao chép mã PIN khóa thông minh.');
        })
        .catch(() => {
          if (this.isFallbackDestroyed || opId !== this.pmsCopyPinSessionId) return;
          const current = this.selectedReservationDetail();
          if (!current || current.id !== targetId || current.smartLockPin !== pin) return;
          this.alertService.toastWarning('Không thể tự động sao chép mã PIN. Vui lòng hiển thị mã PIN để đọc trực tiếp tại quầy.');
        });
    } else {
      this.alertService.toastWarning('Trình duyệt không hỗ trợ tự động sao chép mã PIN.');
    }
  }

  onRegenerateSmartLockPin(res: ReservationDto | ReservationDetailDto): void {
    if (
      !this.canCheckInOut() ||
      this.isActionLoading() ||
      this.actionReservationId() !== null ||
      !res.hasSmartLock ||
      res.status !== ReservationStatus.CheckedIn
    ) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) {
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.actionReservationId.set(res.id);
    this.isActionLoading.set(true);

    this.lifecycleSub?.unsubscribe();
    this.lifecycleSub = this.reservationService
      .regenerateSmartLockPin(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.resetPmsPinReveal();
          this.alertService.toastSuccess(`Đã cấp mới mã PIN Smart Lock cho đơn ${updated.confirmationCode}.`);
          if (this.selectedReservationDetail()?.id === res.id) {
            this.selectedReservationDetail.set(updated);
          }
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.alertService.toastError(err?.error?.message || 'Cấp mới mã PIN Smart Lock thất bại.');
          this.cdr?.markForCheck();
        }
      });
  }

  onRevokeSmartLockPin(res: ReservationDto | ReservationDetailDto): void {
    if (
      !this.canCheckInOut() ||
      this.isActionLoading() ||
      this.actionReservationId() !== null ||
      !res.hasSmartLock ||
      res.status !== ReservationStatus.CheckedIn
    ) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) {
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.actionReservationId.set(res.id);
    this.isActionLoading.set(true);

    this.lifecycleSub?.unsubscribe();
    this.lifecycleSub = this.reservationService
      .revokeSmartLockPin(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.resetPmsPinReveal();
          this.alertService.toastSuccess(`Đã thu hồi mã PIN Smart Lock cho đơn ${updated.confirmationCode}.`);
          if (this.selectedReservationDetail()?.id === res.id) {
            this.selectedReservationDetail.set(updated);
          }
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.actionReservationId.set(null);
          this.isActionLoading.set(false);
          this.alertService.toastError(err?.error?.message || 'Thu hồi mã PIN Smart Lock thất bại.');
          this.cdr?.markForCheck();
        }
      });
  }

  // Check-In Modal Handlers
  openCheckInModal(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCheckInOut() || !this.isCheckInEligible(res) || this.isActionLoading()) return;
    if (this.selectedReservationDetail()?.id === res.id) this.closeDetailModal();
    this.checkInModalReservation.set(res);
    this.isIdentityVerified.set(false);
    this.checkInNotesInput.set('');
    this.checkInApplyEarlySurcharge.set(false);
    this.checkInFolio.set(null);
    this.isCheckInModalOpen.set(true);

    const propId = this.activeProperty()?.id;
    if (propId && res.propertyId === propId) {
      this.paymentService
        .getFolio(res.id, propId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (folio) => {
            if (this.checkInModalReservation()?.id === res.id) {
              this.checkInFolio.set(folio);
              this.cdr?.markForCheck();
            }
          },
          error: () => {
            // Non-blocking warning: ignore if folio lookup unavailable
          }
        });
    }
  }

  closeCheckInModal(): void {
    this.isCheckInModalOpen.set(false);
    this.checkInModalReservation.set(null);
    this.isIdentityVerified.set(false);
    this.checkInNotesInput.set('');
    this.checkInApplyEarlySurcharge.set(false);
    this.checkInFolio.set(null);
  }

  toggleCheckInEarlySurcharge(): void {
    this.checkInApplyEarlySurcharge.update(v => !v);
  }

  toggleIdentityVerified(): void {
    this.isIdentityVerified.update((v) => !v);
  }

  onCheckInNotesInput(event: Event): void {
    this.checkInNotesInput.set((event.target as HTMLTextAreaElement).value);
  }

  confirmCheckInModal(): void {
    const res = this.checkInModalReservation();
    if (!res || !this.isIdentityVerified() || !this.isCheckInEligible(res)) return;
    this.closeCheckInModal();
    this.onCheckIn(res);
  }

  // Check-Out Modal Handlers
  openCheckOutModal(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCheckInOut() || this.isActionLoading()) return;
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) return;
    if (this.selectedReservationDetail()?.id === res.id) this.closeDetailModal();

    this.checkOutModalReservation.set(res);
    this.isCheckOutModalOpen.set(true);
    this.isLoadingCheckOutFolio.set(true);
    this.checkOutFolio.set(null);
    this.checkOutFolioError.set(null);
    this.checkOutApplyLateSurcharge.set(false);
    this.checkOutOverrideLateSurcharge.set(null);
    this.checkOutOverrideReason.set('');

    this.paymentService
      .getFolio(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (folio) => {
          if (this.checkOutModalReservation()?.id === res.id) {
            this.checkOutFolio.set(folio);
            this.checkOutFolioError.set(null);
            this.isLoadingCheckOutFolio.set(false);
            this.cdr?.markForCheck();
          }
        },
        error: (err) => {
          if (this.checkOutModalReservation()?.id === res.id) {
            this.isLoadingCheckOutFolio.set(false);
            this.checkOutFolioError.set(err?.error?.message || 'Không thể tải bảng kê công nợ Folio. Vui lòng kiểm tra lại kết nối mạng.');
            this.cdr?.markForCheck();
          }
        }
      });
  }

  retryCheckOutFolio(): void {
    const res = this.checkOutModalReservation();
    const propId = this.activeProperty()?.id;
    if (!res || !propId) return;

    this.isLoadingCheckOutFolio.set(true);
    this.checkOutFolioError.set(null);

    this.paymentService
      .getFolio(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (folio) => {
          if (this.checkOutModalReservation()?.id === res.id) {
            this.checkOutFolio.set(folio);
            this.checkOutFolioError.set(null);
            this.isLoadingCheckOutFolio.set(false);
            this.cdr?.markForCheck();
          }
        },
        error: (err) => {
          if (this.checkOutModalReservation()?.id === res.id) {
            this.isLoadingCheckOutFolio.set(false);
            this.checkOutFolioError.set(err?.error?.message || 'Không thể tải bảng kê công nợ Folio. Vui lòng kiểm tra lại kết nối mạng.');
            this.cdr?.markForCheck();
          }
        }
      });
  }

  closeCheckOutModal(): void {
    this.isCheckOutModalOpen.set(false);
    this.checkOutModalReservation.set(null);
    this.checkOutFolio.set(null);
    this.checkOutFolioError.set(null);
    this.checkOutApplyLateSurcharge.set(false);
    this.checkOutOverrideLateSurcharge.set(null);
    this.checkOutOverrideReason.set('');
  }

  toggleCheckOutLateSurcharge(): void {
    this.checkOutApplyLateSurcharge.update(v => !v);
  }

  onCheckOutOverrideAmountInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    if (!raw) {
      this.checkOutOverrideLateSurcharge.set(null);
      return;
    }
    const parsed = Number(raw);
    this.checkOutOverrideLateSurcharge.set(Number.isFinite(parsed) && parsed >= 0 ? parsed : null);
  }

  onCheckOutOverrideReasonInput(event: Event): void {
    this.checkOutOverrideReason.set((event.target as HTMLInputElement).value);
  }

  confirmCheckOutModal(): void {
    const res = this.checkOutModalReservation();
    if (!res) return;
    if (this.isLoadingCheckOutFolio()) return;
    const folio = this.checkOutFolio();
    if (!folio) {
      this.alertService.toastError('Chưa xác thực được công nợ Folio từ máy chủ. Vui lòng tải lại trước khi hoàn tất.');
      return;
    }
    if (folio.remainingBalance > 0) {
      this.alertService.toastError(`Đơn đặt phòng còn dư nợ ${this.vndPipe.transform(folio.remainingBalance)}. Vui lòng thu đủ tiền trước khi trả phòng.`);
      return;
    }
    this.isCheckOutModalOpen.set(false);
    this.checkOutModalReservation.set(null);
    this.checkOutFolio.set(null);
    this.checkOutFolioError.set(null);
    this.onCheckOut(res);
  }

  payAndCheckOut(res: ReservationDto | ReservationDetailDto, folio: FolioDto): void {
    if (!this.canCreatePayment() || !this.canCheckInOut() || this.isActionLoading() || this.isSubmittingPayment()) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId || folio.remainingBalance <= 0) {
      return;
    }

    this.isSubmittingPayment.set(true);
    const amount = folio.remainingBalance;
    const idemKey = this.getOrCreatePaymentIdempotencyKey(res.id, amount, PaymentMethod.Cash);

    this.paymentSub?.unsubscribe();
    this.paymentSub = this.paymentService
      .createPayment(
        {
          reservationId: res.id,
          amount,
          method: PaymentMethod.Cash,
          transactionRef: 'CHECKOUT-SETTLEMENT',
          idempotencyKey: idemKey
        },
        propId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (this.activeProperty()?.id !== propId) return;
          this.isSubmittingPayment.set(false);
          this.currentPaymentIdempotencyKey = null;
          this.lastPaymentFingerprint = null;
          this.alertService.toastSuccess(`Đã thu đủ ${this.vndPipe.transform(amount)}. Đang hoàn tất trả phòng...`);
          this.folio.set(null);
          this.checkOutFolio.set(null);
          this.isCheckOutModalOpen.set(false);
          this.checkOutModalReservation.set(null);
          this.checkOutFolioError.set(null);
          this.onCheckOut(res);
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (this.activeProperty()?.id !== propId) return;
          this.isSubmittingPayment.set(false);
          this.alertService.toastError(err?.error?.message || 'Không thể thu tiền quyết toán trước khi trả phòng.');
          this.cdr?.markForCheck();
        }
      });
  }

  addQuickMinibarToReservation(
    detail: ReservationDetailDto,
    item: ServiceCatalogItem
  ): void {
    const propId = this.activeProperty()?.id;
    if (!propId || detail.propertyId !== propId || this.isAddingQuickMinibar()) return;
    if (!this.catalog.items().includes(item) || this.selectedReservationDetail()?.id !== detail.id || !this.canCheckInOut()) return;
    if (typeof this.reservationService.addFolioItem !== 'function') return;

    this.isAddingQuickMinibar.set(true);
    this.minibarSub?.unsubscribe();
    this.minibarSub = this.reservationService
      .addFolioItem(detail.id, {
        propertyId: propId,
        itemCode: item.code,
        description: item.name,
        quantity: 1,
        unitPrice: item.unitPrice,
        category: item.category
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedFolio) => {
          this.isAddingQuickMinibar.set(false);
          if (this.activeProperty()?.id !== propId) return;
          if (this.selectedReservationDetail()?.id === detail.id) {
            this.catalog.load();
            this.folio.set(updatedFolio);
          }
          this.alertService.toastSuccess(`Đã thêm "${item.name}" (${this.vndPipe.transform(item.unitPrice)}) vào Folio.`);
          this.cdr?.markForCheck();
        },
        error: (err) => {
          this.isAddingQuickMinibar.set(false);
          this.alertService.toastError(err?.error?.message || 'Không thể thêm Minibar vào Folio.');
          this.cdr?.markForCheck();
        }
      });
  }

  openCancelModal(res: ReservationDto | ReservationDetailDto): void {
    if (!this.canCancel() || this.isActionLoading() || !this.canCancelReservation(res)) return;
    const propId = this.activeProperty()?.id;
    if (!propId || res.propertyId !== propId) return;
    if (this.selectedReservationDetail()?.id === res.id) this.closeDetailModal();

    this.cancelModalReservation.set(res);
    this.cancelModalTargetPropertyId.set(propId);
    this.initiatedByProperty.set(false);
    this.cancellationReasonInput.set('');
  }

  closeCancelModal(): void {
    this.cancelModalReservation.set(null);
    this.cancelModalTargetPropertyId.set(null);
    this.initiatedByProperty.set(false);
    this.cancellationReasonInput.set('');
  }

  onCancellationReasonInput(event: Event): void {
    this.cancellationReasonInput.set((event.target as HTMLTextAreaElement).value);
  }

  confirmCancelReservation(): void {
    if (!this.canCancel() || this.isActionLoading()) return;

    const target = this.cancelModalReservation();
    const propId = this.activeProperty()?.id;
    const modalPropId = this.cancelModalTargetPropertyId();

    if (!target || !this.canCancelReservation(target) || !propId || target.propertyId !== propId || modalPropId !== propId) {
      this.closeCancelModal();
      return;
    }

    const reqId = ++this.lifecycleRequestId;
    this.isActionLoading.set(true);
    const reason = this.cancellationReasonInput().trim() || undefined;

    this.lifecycleSub?.unsubscribe();
    this.lifecycleSub = this.reservationService
      .cancel(target.id, propId, reason, this.initiatedByProperty())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.isActionLoading.set(false);
          this.closeCancelModal();
          this.alertService.toastSuccess(`Hủy đơn đặt phòng ${updated.confirmationCode} thành công.`);
          if (this.selectedReservationDetail()?.id === target.id) {
            this.selectedReservationDetail.set(updated);
          }
          this.loadReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (reqId !== this.lifecycleRequestId || this.activeProperty()?.id !== propId) {
            return;
          }
          this.isActionLoading.set(false);
          const errMsg = err?.error?.message || 'Hủy đặt phòng thất bại.';
          this.alertService.toastError(errMsg);
          this.cdr?.markForCheck();
        }
      });
  }

  // Formatting helpers
  getStatusLabel(res: ReservationDto): string {
    if (this.isExpiredHold(res)) return 'Đã hết hạn giữ phòng';
    if (res.status === ReservationStatus.PendingPayment && res.holdExpiresAtUtc) return 'Chờ xác nhận cọc';
    return RESERVATION_STATUS_LABELS[res.status] || 'Không xác định';
  }

  getStatusBadgeClass(res: ReservationDto): string {
    if (this.isExpiredHold(res)) return RESERVATION_STATUS_BADGE_CLASSES[ReservationStatus.Cancelled];
    return RESERVATION_STATUS_BADGE_CLASSES[res.status] || 'bg-slate-100 text-slate-600 border-slate-200';
  }

  formatVietnamFullDateTime(utcDateStr?: string | null): string {
    if (!utcDateStr) return '';
    try {
      const d = new Date(utcDateStr);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return '';
    }
  }

  isSystemNote(note?: string | null): boolean {
    if (!note) return false;
    const n = note.toLowerCase();
    return n.includes('15-min hold') || n.includes('guest online reservation') || n.startsWith('{');
  }

  getFolioSettlementBadge(f: FolioDto, detail: ReservationDetailDto): { label: string; badgeClass: string; iconClass: string } {
    if (detail.status === ReservationStatus.Cancelled) {
      if (f.refundStatus === 'Refunded') {
        return { label: 'Đã hoàn tiền', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', iconClass: 'pi-check-circle' };
      }
      if (f.refundStatus === 'PendingApproval' || (f.refundableAmount ?? detail.refundableAmount ?? 0) > 0) {
        return { label: 'Chờ duyệt hoàn tiền', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', iconClass: 'pi-clock' };
      }
      if ((f.netCollectibleAmount ?? 0) > 0) {
        return { label: 'Còn phải thu phí hủy', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200', iconClass: 'pi-exclamation-triangle' };
      }
      return { label: 'Đã hủy — Không phát sinh nợ', badgeClass: 'bg-slate-100 text-slate-700 border-slate-300', iconClass: 'pi-check' };
    }

    if (f.isFullyPaid) {
      return { label: 'Đã thanh toán đủ', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', iconClass: 'pi-check-circle' };
    }
    return { label: 'Còn dư nợ', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', iconClass: 'pi-clock' };
  }

  formatUtcTime(utcDateStr: string): string {
    if (!utcDateStr) return '';
    try {
      const d = new Date(utcDateStr);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
    } catch {
      return '';
    }
  }

  getNightCount(checkIn: string, checkOut: string): number {
    try {
      const d1 = new Date(checkIn);
      const d2 = new Date(checkOut);
      const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24));
      return diff > 0 ? diff : 1;
    } catch {
      return 1;
    }
  }

  // Folio & Cashier Methods
  loadFolio(reservationId: string, propertyId: string): void {
    if (!this.canReadFolio()) {
      this.folio.set(null);
      this.isLoadingFolio.set(false);
      return;
    }
    this.folioSub?.unsubscribe();
    const reqId = ++this.folioRequestId;
    this.isLoadingFolio.set(true);

    this.folioSub = this.paymentService
      .getFolio(reservationId, propertyId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (folio) => {
          // Discard stale responses if branch changed, request ID changed, or user opened another reservation
          if (reqId !== this.folioRequestId ||
              this.activeProperty()?.id !== propertyId ||
              this.detailReservationId() !== reservationId ||
              (this.selectedReservationDetail() && this.selectedReservationDetail()!.id !== reservationId) ||
              folio.reservationId !== reservationId) {
            return;
          }
          this.folio.set(folio);
          this.isLoadingFolio.set(false);
          if (folio.remainingBalance > 0) {
            this.paymentForm.patchValue({
              amount: folio.remainingBalance,
              method: PaymentMethod.Cash,
              transactionRef: ''
            });
          }
          this.cdr?.markForCheck();
        },
        error: () => {
          if (reqId !== this.folioRequestId ||
              this.activeProperty()?.id !== propertyId ||
              this.detailReservationId() !== reservationId) {
            return;
          }
          this.isLoadingFolio.set(false);
          this.folio.set(null);
          this.cdr?.markForCheck();
        }
      });
  }

  fillFullRemaining(): void {
    const currentDetail = this.selectedReservationDetail();
    const folio = this.folio();
    if (!currentDetail || !folio || folio.reservationId !== currentDetail.id || this.detailReservationId() !== currentDetail.id) {
      return;
    }
    const rem = folio.remainingBalance;
    if (rem > 0) {
      this.paymentForm.patchValue({ amount: rem });
    }
  }

  getOrCreatePaymentIdempotencyKey(reservationId: string, amount: number, method: number): string {
    const fp = `${reservationId}_${amount}_${method}`;
    if (!this.currentPaymentIdempotencyKey || this.lastPaymentFingerprint !== fp) {
      this.currentPaymentIdempotencyKey = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      this.lastPaymentFingerprint = fp;
    }
    return this.currentPaymentIdempotencyKey;
  }

  onRecordPayment(detail: ReservationDetailDto): void {
    if (!this.canCreatePayment() || this.isExpiredHold(detail) || this.isSubmittingPayment() || this.paymentForm.invalid) {
      return;
    }
    const propId = this.activeProperty()?.id;
    if (!propId || detail.propertyId !== propId) {
      this.alertService.toastError('Không thể thực hiện thanh toán do sai lệch chi nhánh.');
      return;
    }

    if (this.selectedReservationDetail()?.id !== detail.id || this.detailReservationId() !== detail.id) {
      this.alertService.toastError('Đơn đặt phòng đang xem không khớp.');
      return;
    }

    const folio = this.folio();
    if (!folio || folio.reservationId !== detail.id || this.isLoadingFolio()) {
      this.alertService.toastError('Đang tải dữ liệu công nợ folio, vui lòng đợi trong giây lát.');
      return;
    }

    const formVal = this.paymentForm.value;
    const amount = Number(formVal.amount);
    const remaining = folio.remainingBalance;

    if (amount <= 0) {
      this.alertService.toastError('Số tiền thanh toán phải lớn hơn 0.');
      return;
    }

    if (amount > remaining) {
      this.alertService.toastError(`Số tiền thanh toán (${this.vndPipe.transform(amount)}) vượt quá dư nợ còn lại (${this.vndPipe.transform(remaining)}).`);
      return;
    }

    this.isSubmittingPayment.set(true);
    const idemKey = this.getOrCreatePaymentIdempotencyKey(detail.id, amount, Number(formVal.method));

    const payload: CreatePaymentDtoRequest = {
      reservationId: detail.id,
      amount: amount,
      method: Number(formVal.method),
      transactionRef: formVal.transactionRef?.trim() || undefined,
      idempotencyKey: idemKey
    };

    this.paymentSub?.unsubscribe();
    this.paymentSub = this.paymentService
      .createPayment(payload, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (payment) => {
          if (this.activeProperty()?.id !== propId) return;
          this.isSubmittingPayment.set(false);
          this.currentPaymentIdempotencyKey = null;
          this.lastPaymentFingerprint = null;
          this.alertService.toastSuccess(`Thu tiền thành công: ${this.vndPipe.transform(payment.amount)} (${payment.methodName}).`);

          if (this.selectedReservationDetail()?.id === detail.id) {
            this.loadFolio(detail.id, propId);
          }
          this.paymentSummary.set(null);
          this.loadReservations();
          if (detail.status === ReservationStatus.PendingPayment && this.selectedReservationDetail()?.id === detail.id) {
            this.viewDetails({ id: detail.id, propertyId: propId } as ReservationDto);
          }
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (this.activeProperty()?.id !== propId) return;
          this.isSubmittingPayment.set(false);
          // Idempotency key is retained on failure for reliable client retry
          const code = err?.error?.code;
          const msg = err?.error?.message;
          if (code === 'ERR_AMOUNT_EXCEEDS_BALANCE') {
            this.alertService.toastError('Số tiền thanh toán vượt quá số dư cần trả.');
          } else if (code === 'ERR_FOLIO_ALREADY_PAID') {
            this.alertService.toastError('Đơn đặt phòng đã được thanh toán đủ.');
          } else if (code === 'ERR_IDEMPOTENCY_PAYLOAD_MISMATCH') {
            this.alertService.toastError('Yêu cầu thanh toán xung đột với giao dịch trước đó.');
          } else {
            this.alertService.toastError(msg || 'Ghi nhận thanh toán thất bại.');
          }
          this.cdr?.markForCheck();
        }
      });
  }

  loadCashierSummary(): void {
    const propId = this.activeProperty()?.id;
    if (!propId) {
      this.alertService.toastError('Vui lòng chọn chi nhánh để xem báo cáo thu ngân.');
      return;
    }
    this.isLoadingSummary.set(true);
    this.summaryError.set(null);

    const todayVn = getTodayVnDateString();
    this.summarySub?.unsubscribe();
    this.summarySub = this.paymentService
      .getPaymentSummary(propId, todayVn)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sum) => {
          if (this.activeProperty()?.id !== propId) return;
          this.paymentSummary.set(sum);
          this.isLoadingSummary.set(false);
          this.cdr?.markForCheck();
        },
        error: (err) => {
          if (this.activeProperty()?.id !== propId) return;
          this.isLoadingSummary.set(false);
          const msg = err?.error?.message || 'Không thể tải báo cáo thu ngân.';
          this.summaryError.set(msg);
          this.alertService.toastError(msg);
          this.cdr?.markForCheck();
        }
      });
  }

  openSummaryModal(): void {
    const propId = this.activeProperty()?.id;
    if (!propId) {
      this.alertService.toastError('Vui lòng chọn chi nhánh để xem báo cáo thu ngân.');
      return;
    }
    this.isSummaryModalOpen.set(true);
    this.paymentSummary.set(null);
    this.loadCashierSummary();
  }

  retrySummary(): void {
    this.loadCashierSummary();
  }

  closeSummaryModal(): void {
    this.summarySub?.unsubscribe();
    this.isSummaryModalOpen.set(false);
    this.summaryError.set(null);
  }

  // ── View Mode & Timeline Methods ──────────────────────────────────────────

  setViewMode(mode: 'table' | 'timeline'): void {
    this.viewMode.set(mode);
    if (mode === 'timeline') {
      this.loadTimelineData();
    }
  }

  onRefreshCurrentView(): void {
    if (this.viewMode() === 'timeline') {
      this.loadTimelineData();
    } else {
      this.loadReservations();
    }
  }

  loadTimelineData(): void {
    const propId = this.activeProperty()?.id;
    if (!propId) {
      this.timelineRooms.set([]);
      this.timelineReservations.set([]);
      return;
    }

    this.isTimelineLoading.set(true);
    const startDate = this.timelineStartDate();
    const endDate = addDaysToDateString(startDate, this.timelineDaysCount() + 1);

    // 1. Load rooms for property
    this.timelineRoomsSub?.unsubscribe();
    if (this.roomService) {
      this.timelineRoomsSub = this.roomService
        .getRooms({ pageSize: 100 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            this.timelineRooms.set(res.items || []);
            this.cdr?.markForCheck();
          },
          error: () => {
            this.timelineRooms.set([]);
            this.cdr?.markForCheck();
          }
        });
    }

    // 2. Load reservations in timeline window
    this.timelineResSub?.unsubscribe();
    this.timelineResSub = this.reservationService
      .getTimelineReservations(propId, startDate, endDate)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.timelineReservations.set(items || []);
          this.isTimelineLoading.set(false);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.timelineReservations.set([]);
          this.isTimelineLoading.set(false);
          this.cdr?.markForCheck();
        }
      });
  }

  goToToday(): void {
    this.timelineStartDate.set(getTodayVnDateString());
    this.loadTimelineData();
  }

  goToPreviousDays(): void {
    const current = this.timelineStartDate();
    const count = this.timelineDaysCount();
    this.timelineStartDate.set(addDaysToDateString(current, -count));
    this.loadTimelineData();
  }

  goToNextDays(): void {
    const current = this.timelineStartDate();
    const count = this.timelineDaysCount();
    this.timelineStartDate.set(addDaysToDateString(current, count));
    this.loadTimelineData();
  }

  readonly timelineStartDateValue = computed(() => parseCalendarDate(this.timelineStartDate()));

  onTimelineStartDatePicked(val: Date | null): void {
    if (val) {
      this.timelineStartDate.set(formatCalendarDate(val));
      this.loadTimelineData();
    }
  }

  readonly createCheckInDateValue = computed(() => parseCalendarDate(this.createForm?.get('checkInDate')?.value));
  readonly createCheckOutDateValue = computed(() => parseCalendarDate(this.createForm?.get('checkOutDate')?.value));
  readonly createHourlyDateValue = computed(() => parseCalendarDate(this.createForm?.get('hourlyDate')?.value));

  onCreateCheckInDateChange(val: Date | null): void {
    if (val) {
      this.createForm.patchValue({ checkInDate: formatCalendarDate(val) });
      this.createForm.get('checkInDate')?.markAsDirty();
      this.onScheduleInputsChanged();
    }
  }

  onCreateCheckOutDateChange(val: Date | null): void {
    if (val) {
      this.createForm.patchValue({ checkOutDate: formatCalendarDate(val) });
      this.createForm.get('checkOutDate')?.markAsDirty();
      this.onScheduleInputsChanged();
    }
  }

  onCreateHourlyDateChange(val: Date | null): void {
    if (val) {
      this.createForm.patchValue({ hourlyDate: formatCalendarDate(val) });
      this.createForm.get('hourlyDate')?.markAsDirty();
      this.onScheduleInputsChanged();
    }
  }

  onTimelineStartDateChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    if (val) {
      this.timelineStartDate.set(val);
      this.loadTimelineData();
    }
  }

  setTimelineDaysCount(days: number): void {
    this.timelineDaysCount.set(days);
    this.loadTimelineData();
  }

  onTimelineFloorChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.timelineFloorFilter.set(val ? parseInt(val, 10) : null);
  }

  onTimelineRoomTypeChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.timelineRoomTypeFilter.set(val || null);
  }

  getRoomBookingsForDate(roomId: string, dateStr: string): ReservationDto[] {
    return this.timelineReservations().filter(res => {
      if (res.roomId !== roomId) return false;
      if (res.status === ReservationStatus.Cancelled || this.isExpiredHold(res)) return false;

      if (res.rentalType === RentalType.Hourly) {
        return res.checkInDate === dateStr;
      } else {
        // Overnight: checkInDate <= dateStr < checkOutDate
        return res.checkInDate <= dateStr && dateStr < res.checkOutDate;
      }
    });
  }

  getTimelineBookingBadgeClass(res: ReservationDto, dateStr: string): string {
    if (res.rentalType === RentalType.Hourly) {
      return 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200';
    }
    switch (res.status) {
      case ReservationStatus.Confirmed:
        return 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200';
      case ReservationStatus.CheckedIn:
        return 'bg-blue-100 text-blue-900 border border-blue-300 hover:bg-blue-200';
      case ReservationStatus.PendingPayment:
        return 'bg-yellow-100 text-yellow-900 border border-yellow-300 hover:bg-yellow-200';
      case ReservationStatus.CheckedOut:
        return 'bg-slate-200 text-slate-800 border border-slate-300 hover:bg-slate-300';
      default:
        return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  }

  getBookingTooltip(res: ReservationDto): string {
    const rentalTypeLabel =
      res.rentalType === RentalType.Hourly
        ? 'Theo giờ'
        : res.rentalType === RentalType.Daily
          ? 'Theo ngày'
          : 'Theo đêm';
    const statusLabel = this.getStatusLabel(res);
    return `${res.confirmationCode} - ${res.guestName}\n${rentalTypeLabel} | ${statusLabel}\nSĐT: ${res.guestPhone || 'Không có'}\nTổng tiền: ${this.vndPipe.transform(res.totalAmount)}`;
  }

  openCreateModalWithPrefill(room: RoomDto, dateStr: string): void {
    this.openCreateModal();
    const nextDay = addDaysToDateString(dateStr, 1);
    this.createForm.patchValue({
      rentalType: RentalType.Overnight,
      checkInDate: dateStr,
      checkOutDate: nextDay,
      roomTypeId: room.roomTypeId
    });
    this.onCalculateQuoteAndAvailability();
    this.selectedRoomId.set(room.id);
  }

  // ── Day-Use & Location (Administrative Divisions) Methods ──────────────────

  isDayUsePresetActive(): boolean {
    const val = this.createForm?.value;
    return (
      val?.rentalType === RentalType.Hourly &&
      val?.hourlyStartTime === '08:00' &&
      val?.hourlyEndTime === '18:00'
    );
  }

  applyDayUsePreset(): void {
    this.createForm.patchValue({
      rentalType: RentalType.Hourly,
      hourlyDate: this.createForm.get('checkInDate')?.value || getTodayVnDateString(),
      hourlyStartTime: '08:00',
      hourlyEndTime: '18:00'
    });
    this.onRentalTypeChanged();
  }

  loadProvinces(): void {
    if (this.provinces().length > 0 || this.isLoadingProvinces()) return;
    this.isLoadingProvinces.set(true);
    this.provincesSub?.unsubscribe();
    this.provincesSub = this.locationService
      ?.getProvinces()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.provinces.set(list || []);
          this.isLoadingProvinces.set(false);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.isLoadingProvinces.set(false);
          this.cdr?.markForCheck();
        }
      });
  }

  onProvinceChange(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    const selected = this.provinces().find(p => p.code === code);
    this.createForm.patchValue({
      provinceCode: code,
      provinceName: selected?.name || '',
      wardCode: '',
      wardName: ''
    });
    this.wards.set([]);

    if (!code) return;

    this.isLoadingWards.set(true);
    this.wardsSub?.unsubscribe();
    this.wardsSub = this.locationService
      ?.getWards(code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.wards.set(list || []);
          this.isLoadingWards.set(false);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.isLoadingWards.set(false);
          this.cdr?.markForCheck();
        }
      });
  }

  onWardChange(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    const selected = this.wards().find(w => w.code === code);
    this.createForm.patchValue({
      wardCode: code,
      wardName: selected?.name || ''
    });
  }
}
