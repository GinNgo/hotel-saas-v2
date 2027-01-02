import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { LocalListService, listText } from '../../core/services/list-query.service';
import { loadAllPages } from '../../core/utils/load-all-pages';
import { TranslatePipe } from '../../core/i18n';
import { Component, OnInit, OnDestroy, DestroyRef, ChangeDetectorRef, HostListener, Injector, inject, signal, computed, effect, untracked, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { DatePicker } from 'primeng/datepicker';
import { parseCalendarDate, formatCalendarDate } from '../../core/utils/date-time.util';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, FormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RoomService } from '../../core/services/room.service';
import { ReservationService } from '../../core/services/reservation.service';
import { InvoicePrintModalService } from '../../core/services/invoice-print-modal.service';
import { RoomTypeService } from '../../core/services/room-type.service';
import { PaymentService } from '../../core/services/payment.service';
import { NotificationService } from '../../core/services/notification.service';
import { FolioCatalog } from '../payments/folio-catalog';
import type { ServiceCatalogItem } from '../../core/services/service-catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { RoomDto, CreateRoomRequest, UpdateRoomRequest } from '../../core/models/room.model';
import { RoomStatus, ROOM_STATUS_LABELS } from '../../core/models/enums';
import { ReservationDto, CreateReservationRequest, RentalType } from '../../core/models/reservation.model';
import { RoomTypeDto } from '../../core/models/room-type.model';
import { FolioDto, AddFolioItemRequest } from '../../core/models/payment.model';
import {
  PageHeaderComponent,
  StatusBadgeComponent,
  EmptyStateComponent,
  LoadingSpinnerComponent,
  VndCurrencyPipe
} from '../../shared';
import { ContextSelectorDialogComponent } from '../auth/context-selector/context-selector.dialog';
import { SmartLockDrawerComponent } from './components/smart-lock-drawer/smart-lock-drawer.component';
import { SmartLockService } from '../../core/services/smart-lock.service';
import {
  SmartLockAccessLogDto,
  SmartLockDeviceDto,
  SmartLockTestResultDto,
  UpsertSmartLockDeviceRequest
} from '../../core/models/smart-lock.model';

function optionalTrimmedEmailValidator(control: AbstractControl): ValidationErrors | null {
  const raw = typeof control.value === 'string' ? control.value.trim() : '';
  if (!raw) {
    return null;
  }
  return Validators.email({ value: raw } as AbstractControl);
}

export interface ExtendedRoomDto extends RoomDto {
  activeReservation?: ReservationDto;
  rentalTypeDisplay?: 'Hourly' | 'Overnight' | 'Daily';
}

export interface TimelineDateCol {
  dateStr: string;
  dayOfWeek: string;
  dateFormatted: string;
  isToday: boolean;
  isWeekend: boolean;
}



@Component({
  selector: 'app-rooms',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListSortHeaderComponent,
    PaginationComponent,
    ListControlsComponent,
    CommonModule,
    A11yModule,
    ReactiveFormsModule,
    FormsModule,
    PageHeaderComponent,
    TranslatePipe,
    StatusBadgeComponent,
    EmptyStateComponent,
    LoadingSpinnerComponent,
    DatePicker,
    ContextSelectorDialogComponent,
    SmartLockDrawerComponent,
    VndCurrencyPipe
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-3 pb-12">
      <!-- Page Header -->
      <app-page-header [title]="'rooms.mapTitle' | t">
        <div class="flex items-center gap-2 flex-wrap">
          <!-- View Mode Toggle Button -->
          <div class="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              (click)="viewMode.set('rack')"
              [attr.aria-pressed]="viewMode() === 'rack'"
              [ngClass]="viewMode() === 'rack' ? 'bg-white shadow-2xs text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'"
              class="min-h-11 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <i class="pi pi-th-large text-xs"></i>
              <span>{{ 'rooms.byFloor' | t }}</span>
            </button>
            <button
              type="button"
              (click)="viewMode.set('timeline')"
              [attr.aria-pressed]="viewMode() === 'timeline'"
              [ngClass]="viewMode() === 'timeline' ? 'bg-white shadow-2xs text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900'"
              class="min-h-11 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <i class="pi pi-calendar text-xs"></i>
              <span>{{ 'rooms.roomCalendar' | t }}</span>
            </button>
            <button
              type="button"
              (click)="viewMode.set('table')"
              [attr.aria-pressed]="viewMode() === 'table'"
              [ngClass]="viewMode() === 'table' ? 'bg-white shadow-2xs text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'"
              class="min-h-11 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <i class="pi pi-list text-xs"></i>
              <span>{{ 'rooms.tableView' | t }}</span>
            </button>
          </div>

          <!-- Add Physical Room Button -->
          <button
            type="button"
            (click)="openCreateRoomModal()"
            class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm shadow-2xs transition-colors cursor-pointer"
          >
            <i class="pi pi-plus text-xs text-emerald-600"></i>
            <span>Thêm phòng</span>
          </button>

          <!-- Quick Walk-in Button -->
          <button
            type="button"
            (click)="openQuickWalkinModal()"
            class="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
          >
            <i class="pi pi-user-plus text-xs"></i>
            <span>Khách tại quầy</span>
          </button>
        </div>
      </app-page-header>

      @if (!isLoading() && !roomLoadFailed() && rooms().length) {
        <div role="group" aria-label="Lọc nhanh theo trạng thái phòng" class="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
          @for (filter of roomStatusOptions(); track filter.status) {
            <button type="button" (click)="selectedStatus.set(filter.status)"
              [attr.aria-pressed]="selectedStatus() === filter.status"
              [attr.data-testid]="'room-filter-' + filter.status"
              class="inline-flex items-center justify-center gap-1.5 min-h-11 px-2 sm:px-3 rounded-xl border font-semibold text-xs focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              [ngClass]="selectedStatus() === filter.status
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'">
              <span>{{ filter.label }}</span>
              <strong class="tabular-nums">{{ filter.count }}</strong>
            </button>
          }
        </div>
        @if (occupiedHourlyCount() + occupiedDailyOvernightCount()) {
          <p class="text-xs text-[var(--text-muted)]" [class.max-sm:hidden]="selectedStatus() !== 'Occupied'">
            Phòng có khách · Theo giờ {{ occupiedHourlyCount() }} · Qua đêm hoặc theo ngày {{ occupiedDailyOvernightCount() }}
          </p>
        }
      }

      <!-- Chain HQ Info Banner -->
      @if (!authService.activePropertyId()) {
        <div class="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-2.5 text-xs text-indigo-950">
            <i class="pi pi-building text-indigo-600 text-base mt-0.5 shrink-0"></i>
            <div>
              <div class="font-bold">Phòng của tất cả chi nhánh</div>
              <p class="text-indigo-800/90 mt-0.5">
                Chọn chi nhánh để thêm phòng hoặc tiếp khách tại quầy.
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="openContextSelector()"
            class="min-h-11 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
          >
            <i class="pi pi-building text-xs"></i>
            <span>Chọn chi nhánh làm việc</span>
          </button>
        </div>
      }

      <!-- Filters & Search Bar -->
      <div class="space-y-1">
        <div class="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-3 gap-2">
          <!-- Search Room Number -->
          <div class="relative">
            <i class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
            <input
              type="search" aria-label="Tìm số phòng hoặc hạng phòng"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              placeholder="Số, hạng phòng"
              class="w-full min-h-11 pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50 placeholder:text-slate-600 placeholder:opacity-100 focus:bg-white focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <button type="button" data-testid="room-more-filters" aria-controls="room-more-filters"
            [attr.aria-expanded]="showRoomFilters()" (click)="showRoomFilters.set(!showRoomFilters())"
            class="sm:hidden inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
            <i class="pi pi-filter" aria-hidden="true"></i>
            Tầng, hạng
            @if (extraFilterCount()) { <span>({{ extraFilterCount() }})</span> }
          </button>
          <div id="room-more-filters" class="col-span-2 grid-cols-2 gap-2 sm:grid"
            [class.grid]="showRoomFilters()" [class.hidden]="!showRoomFilters()">
          <!-- Floor Filter -->
          <div>
            <select
              aria-label="Lọc theo tầng"
              [ngModel]="selectedFloor()"
              (ngModelChange)="selectedFloor.set($event)"
              class="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-500"
            >
              <option value="ALL">Tất cả các tầng</option>
              @for (floor of availableFloors(); track floor) {
                <option [value]="floor">Tầng {{ floor }}</option>
              }
            </select>
          </div>

          <!-- Room Type Filter -->
          <div>
            <select
              aria-label="Lọc theo hạng phòng"
              [ngModel]="selectedRoomTypeId()"
              (ngModelChange)="selectedRoomTypeId.set($event)"
              class="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-500"
            >
              <option value="ALL">Tất cả hạng phòng</option>
              @for (rt of roomTypes(); track rt.id) {
                <option [value]="rt.id">{{ rt.name }}</option>
              }
            </select>
          </div>
          </div>

        </div>
        @if (hasRoomFilters() && !roomLoadFailed() && !isLoading()) {
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span role="status">Hiển thị {{ filteredRooms().length }} / {{ rooms().length }} phòng đã tải</span>
            <button type="button" class="min-h-11 text-[var(--brand-primary)] font-semibold"
              (click)="resetRoomFilters()">Xóa bộ lọc</button>
          </div>
        }
      </div>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="py-16 flex flex-col items-center justify-center gap-3">
          <app-loading-spinner size="lg" message="Đang tải sơ đồ phòng…" />
        </div>
      } @else if (roomLoadFailed()) {
        <div role="alert">
          <app-empty-state iconClass="pi pi-exclamation-circle" title="Không thể tải sơ đồ phòng"
            description="Kiểm tra kết nối rồi thử lại." actionLabel="Thử lại" (actionClick)="loadData()" />
        </div>
      } @else if (filteredRooms().length === 0) {
        <app-empty-state iconClass="pi pi-home"
          [title]="hasRoomFilters() ? 'Không có phòng phù hợp' : 'Chưa có phòng'"
          [description]="hasRoomFilters() ? 'Thử chọn tầng hoặc trạng thái khác.' : 'Danh sách phòng sẽ hiển thị tại đây khi có dữ liệu.'"
          [actionLabel]="hasRoomFilters() ? 'Xóa bộ lọc' : 'Làm mới'"
          (actionClick)="hasRoomFilters() ? resetRoomFilters() : loadData()" />
      } @else if (viewMode() === 'rack') {
        <!-- FLOOR BY FLOOR ROOM RACK GRID -->
        <div class="space-y-6">
          @for (group of roomsByFloor(); track group.floor) {
            <div class="bg-white rounded-2xl border border-slate-200/90 p-3 sm:p-4 shadow-2xs space-y-3">
              <!-- Floor Header Banner -->
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <h3 class="text-sm font-bold text-slate-800">
                  Tầng {{ group.floor }}
                  <span class="text-xs font-normal text-slate-600">· {{ group.rooms.length }} phòng</span>
                </h3>

                <!-- Floor quick stats chips -->
                <div class="hidden sm:flex flex-wrap items-center gap-1.5 text-xs">
                  <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                    {{ group.cleanCount }} sẵn sàng
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-semibold border border-sky-200">
                    {{ group.occupiedCount }} có khách
                  </span>
                  @if (group.dirtyCount > 0) {
                    <span class="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                      {{ group.dirtyCount }} cần dọn
                    </span>
                  }
                </div>
              </div>

              <!-- Rooms Grid on this floor -->
              <div
                data-testid="rooms-rack-grid"
                class="grid grid-cols-1 min-[350px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2 sm:gap-3 items-start"
              >
                @for (room of group.rooms; track room.id) {
                  <div
                    [ngClass]="getRoomCardClasses(room)"
                    [class.col-span-full]="roomUpdateErrors().has(room.id)"
                    data-testid="room-rack-card"
                    class="rounded-xl border p-2 sm:p-3 flex flex-col justify-between gap-1 sm:gap-2 hover:shadow-md relative group select-none sm:min-h-[136px] min-w-0 overflow-hidden"
                  >
                    <!-- Top: Room Primary Click Target (Full Width, Never Crowded by Action Controls) -->
                    <button
                      type="button"
                      (click)="toggleRoomActions(room.id)"
                      [attr.aria-expanded]="expandedRoomId() === room.id"
                      class="w-full min-w-0 text-left cursor-pointer rounded-lg p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <span class="sr-only">Xem thao tác phòng </span>
                      <div class="flex flex-wrap items-center justify-between gap-1 min-w-0">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <span class="text-base font-extrabold text-slate-900 font-mono tabular-nums tracking-tight [overflow-wrap:anywhere] group-hover:text-emerald-700">
                            {{ room.roomNumber }}
                          </span>
                          <span
                            class="w-2.5 h-2.5 rounded-full shrink-0"
                            [ngClass]="getRoomDotClass(room)"
                            [title]="getRoomStatusLabel(room)"
                          ></span>
                        </div>
                        <span [ngClass]="getRoomStatusBadgeTextClass(room)" class="text-[11px] font-bold inline-flex items-center gap-1">
                          <i [class]="getRoomRentalOrStatusIcon(room) + ' text-[10px]'" aria-hidden="true"></i>
                          <span>{{ getRoomRentalOrStatusLabel(room) }}</span>
                        </span>
                      </div>

                      <!-- Middle: Room Type & Pricing / Guest Info -->
                      <div class="mt-1 space-y-0.5 min-w-0">
                        @if (!authService.activePropertyId() && getRoomPropertyName(room); as propName) {
                          <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-semibold truncate max-w-full">
                            <i class="pi pi-building text-[9px] shrink-0" aria-hidden="true"></i>
                            <span class="truncate">{{ propName }}</span>
                          </span>
                        }
                        <span class="block text-xs font-semibold text-slate-700" [class.truncate]="expandedRoomId() !== room.id" [class.break-all]="expandedRoomId() === room.id">
                          {{ room.roomTypeName }}
                        </span>

                        @if (room.status === 'Occupied' && room.activeReservation) {
                          <div class="text-xs text-slate-700 truncate flex items-center gap-1 min-w-0">
                            <i class="pi pi-user text-[9px] text-slate-400 shrink-0" aria-hidden="true"></i>
                            <span class="font-medium" [class.truncate]="expandedRoomId() !== room.id" [class.break-all]="expandedRoomId() === room.id">{{ room.activeReservation.guestName }}</span>
                          </div>
                        } @else if (room.basePrice != null) {
                          <span class="block text-[13px] font-semibold text-slate-800 tabular-nums [overflow-wrap:anywhere]">
                            {{ room.basePrice | vndCurrency }}
                          </span>
                        } @else {
                          <span class="block text-xs text-slate-600">Chưa có giá</span>
                        }
                      </div>
                      <span class="flex items-center gap-1 justify-between mt-1 text-xs font-semibold text-emerald-800">
                        {{ expandedRoomId() === room.id ? 'Thu gọn' : 'Thao tác' }}
                        <i class="pi text-[10px]" [ngClass]="expandedRoomId() === room.id ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
                      </span>
                    </button>

                    @if (updatingRooms().has(room.id)) {
                      <span role="status" class="text-xs text-slate-700">Đang cập nhật…</span>
                    } @else if (roomUpdateErrors().get(room.id); as error) {
                      <span role="alert" class="text-xs text-rose-800">{{ error }}</span>
                      <button type="button" class="min-h-11 px-3 py-2 rounded-lg text-xs bg-emerald-800 text-white font-bold hover:bg-emerald-900 focus-visible:outline-2" (click)="loadData()">Làm mới sơ đồ</button>
                    }
                    <!-- Bottom: Contextual Action + SmartLock & Edit Controls (44x44px WCAG Touch Targets, Wrap-Safe) -->
                    <div [class.hidden]="expandedRoomId() !== room.id" [class.flex]="expandedRoomId() === room.id"
                      class="pt-1 border-t border-slate-200 flex-wrap items-center justify-between gap-1 text-xs min-w-0">
                      <div class="flex items-center min-w-0">
                        @if (isReady(room)) {
                          <button
                            type="button"
                            (click)="onRoomCardClicked(room)"
                            [attr.aria-label]="'Khách tại quầy, phòng ' + room.roomNumber"
                            class="min-h-11 px-1 font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Khách tại quầy</span>
                            <i class="pi pi-arrow-right text-[10px]" aria-hidden="true"></i>
                          </button>
                        } @else if (room.status === 'Occupied' && room.activeReservation) {
                          <button
                            type="button"
                            (click)="openFolioModalForRoom(room)"
                            [attr.aria-label]="'Thêm Minibar và dịch vụ phòng ' + room.roomNumber"
                            class="min-h-11 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                            title="Thêm Minibar & Dịch vụ"
                          >
                            <i class="pi pi-plus text-[9px]" aria-hidden="true"></i>
                            <span>Minibar</span>
                          </button>
                        } @else if (room.status === 'Dirty') {
                          @if (canUpdateHousekeeping()) {
                            <button
                              type="button"
                              (click)="changeRoomStatus(room, RoomStatus.Cleaning)"
                              [attr.aria-label]="'Bắt đầu dọn phòng ' + room.roomNumber"
                              data-testid="rack-start-cleaning-btn" [disabled]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [class.opacity-50]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [style.cursor]="roomUpdateErrors().has(room.id) ? 'not-allowed' : null"
                              class="min-h-11 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold border border-amber-200 transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <i class="pi pi-play text-[9px]" aria-hidden="true"></i>
                              <span>Bắt đầu dọn</span>
                            </button>
                          } @else {
                            <span class="text-[10px] font-semibold text-rose-700">Dọn dẹp</span>
                          }
                        } @else if (room.status === 'Cleaning') {
                          @if (canUpdateHousekeeping()) {
                            <button
                              type="button"
                              (click)="changeRoomStatus(room, RoomStatus.Clean)"
                              [attr.aria-label]="'Xác nhận sẵn sàng cho phòng ' + room.roomNumber"
                              data-testid="rack-complete-cleaning-btn" [disabled]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [class.opacity-50]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [style.cursor]="roomUpdateErrors().has(room.id) ? 'not-allowed' : null"
                              class="min-h-11 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <i class="pi pi-check text-[9px]" aria-hidden="true"></i>
                              <span>Xác nhận sẵn sàng</span>
                            </button>
                          } @else {
                            <span class="text-[10px] font-semibold text-amber-800">Đang dọn</span>
                          }
                        }
                      </div>

                      <div class="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          data-testid="room-smartlock-btn"
                          (click)="openSmartLockDrawer(room)"
                          class="min-h-11 min-w-11 px-1 shrink-0 rounded-xl bg-white/95 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200/90 flex items-center justify-center transition-colors cursor-pointer"
                          title="Quản lý khóa thông minh SmartLock"
                          [attr.aria-label]="'Khóa thông minh phòng ' + room.roomNumber"
                        >
                          <i class="pi pi-key text-xs" aria-hidden="true"></i><span class="ml-1">Khóa</span>
                        </button>
                        <button
                          type="button"
                          (click)="openEditRoomModal(room)"
                          class="min-h-11 min-w-11 px-1 shrink-0 rounded-xl bg-white/95 hover:bg-white text-slate-600 hover:text-emerald-700 border border-slate-200/90 flex items-center justify-center transition-colors cursor-pointer"
                          title="Chỉnh sửa thông tin phòng"
                          [attr.aria-label]="'Chỉnh sửa phòng ' + room.roomNumber"
                        >
                          <i class="pi pi-pencil text-xs" aria-hidden="true"></i><span class="ml-1">Sửa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      } @else if (viewMode() === 'table') {
        <app-list-controls class="block md:hidden" [list]="tableList" />
        <!-- TABLE VIEW -->
        <div class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th [appListSort]="tableList" field="roomNumber" class="py-0 px-4">Số phòng</th>
                  <th [appListSort]="tableList" field="floor" class="py-0 px-4">Tầng</th>
                  <th [appListSort]="tableList" field="roomTypeName" class="py-0 px-4">Hạng phòng</th>
                  <th [appListSort]="tableList" field="basePrice" class="py-0 px-4">Giá cơ bản</th>
                  <th [appListSort]="tableList" field="status" class="py-0 px-4">Trạng thái</th>
                  <th class="py-3 px-4">Hình thức / Khách ở</th>
                  <th class="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (room of tableList.rows(); track room.id) {
                  <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="py-3 px-4 font-mono font-bold text-slate-900 text-sm">
                      <div>{{ room.roomNumber }}</div>
                      @if (!authService.activePropertyId() && getRoomPropertyName(room); as propName) {
                        <span class="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-sans text-[10px] font-semibold">
                          <i class="pi pi-building text-[9px]"></i>
                          <span>{{ propName }}</span>
                        </span>
                      }
                    </td>
                    <td class="py-3 px-4 text-slate-700">Tầng {{ room.floor }}</td>
                    <td class="py-3 px-4 font-semibold text-slate-800">{{ room.roomTypeName }}</td>
                    <td class="py-3 px-4 font-mono tabular-nums text-slate-700">{{ room.basePrice == null ? 'Chưa có giá' : (room.basePrice | vndCurrency) }}</td>
                    <td class="py-3 px-4">
                      @if (isWaiting(room)) {
                              <span class="font-semibold text-amber-800 dark:text-amber-300">{{ getRoomStatusLabel(room) }}</span>
                            } @else {
                              <app-status-badge
                        [status]="room.status"
                        type="room"
                      />
                            }
                    </td>
                    <td class="py-3 px-4">
                      @if (room.status === 'Occupied' && room.activeReservation) {
                        <div class="space-y-0.5">
                          <span class="font-bold text-slate-800">{{ room.activeReservation.guestName }}</span>
                          <div class="text-[10px] text-slate-500">
                            {{ getRentalTypeBadgeLabel(room.activeReservation.rentalType) }}
                          </div>
                        </div>
                      } @else {
                        <span class="text-slate-400">—</span>
                      }
                    </td>
                    <td class="py-3 px-4 text-right whitespace-nowrap">
                      @if (updatingRooms().has(room.id)) {
                        <span role="status">Đang cập nhật…</span>
                      } @else if (roomUpdateErrors().get(room.id); as error) {
                        <span role="alert" class="block whitespace-normal max-w-56 text-xs text-rose-800">{{ error }}</span>
                        <button type="button" class="min-h-11 px-3 py-2 rounded-lg text-xs bg-emerald-800 text-white font-bold hover:bg-emerald-900 focus-visible:outline-2" (click)="loadData()">Làm mới sơ đồ</button>
                      }
                      <div class="inline-flex items-center justify-end gap-1.5">
                        @if (isReady(room)) {
                          <button
                            type="button"
                            (click)="openQuickWalkinForRoom(room)"
                            class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs transition-colors cursor-pointer"
                          >
                            Khách tại quầy
                          </button>
                        } @else if (room.status === 'Occupied') {
                          <button
                            type="button"
                            (click)="openFolioModalForRoom(room)"
                            class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs border border-indigo-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <i class="pi pi-plus text-[10px]"></i>
                            <span>Minibar</span>
                          </button>
                        } @else if (room.status === 'Dirty') {
                          @if (canUpdateHousekeeping()) {
                            <button
                              type="button"
                              (click)="changeRoomStatus(room, RoomStatus.Cleaning)"
                              data-testid="table-start-cleaning-btn" [disabled]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [class.opacity-50]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [style.cursor]="roomUpdateErrors().has(room.id) ? 'not-allowed' : null"
                              class="min-h-11 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-xs transition-colors cursor-pointer"
                            >
                              Bắt đầu dọn
                            </button>
                          }
                        } @else if (room.status === 'Cleaning') {
                          @if (canUpdateHousekeeping()) {
                            <button
                              type="button"
                              (click)="changeRoomStatus(room, RoomStatus.Clean)"
                              data-testid="table-complete-cleaning-btn" [disabled]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [class.opacity-50]="updatingRooms().has(room.id) || roomUpdateErrors().has(room.id)"
                          [style.cursor]="roomUpdateErrors().has(room.id) ? 'not-allowed' : null"
                              class="min-h-11 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs transition-colors cursor-pointer"
                            >
                              Xác nhận sẵn sàng
                            </button>
                          }
                        }
                        <button
                          type="button"
                          (click)="openEditRoomModal(room)"
                          [attr.aria-label]="'Chỉnh sửa phòng ' + room.roomNumber"
                          class="min-h-11 min-w-11 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center"
                          title="Chỉnh sửa phòng"
                        >
                          <i class="pi pi-pencil text-xs"></i>
                        </button>
                        @if (room.status !== 'Occupied') {
                          <button
                            type="button"
                            (click)="confirmDeleteRoom(room)"
                            [attr.aria-label]="'Xóa phòng ' + room.roomNumber"
                            class="min-h-11 min-w-11 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="Xóa phòng"
                          >
                            <i class="pi pi-trash text-xs"></i>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <app-pagination [page]="tableList.current()" [pageSize]="tableList.pageSize()" [totalCount]="tableList.count()"
          (pageChange)="tableList.page.set($event)" (pageSizeChange)="tableList.resize($event)" />
      } @else if (viewMode() === 'timeline') {
        <!-- TIMELINE TAPE CHART (GANTT VIEW) -->
        <div class="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden space-y-4 p-5">
          <!-- Timeline Controls -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <h3 class="text-sm font-bold text-slate-800">Lịch phòng</h3>
              <span class="text-xs text-slate-500 hidden sm:inline">
                (Khoảng thời gian lưu trú theo từng ngày thực tế)
              </span>
            </div>

            <!-- Date range navigation & Zoom buttons -->
            <div class="flex items-center gap-2 flex-wrap">
              <div class="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs">
                <button
                  type="button"
                  (click)="prevTimeline()"
                  aria-label="Lùi khoảng thời gian trên dòng thời gian"
                  class="min-h-11 min-w-11 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer flex items-center justify-center"
                  title="Lùi lại"
                >
                  <i class="pi pi-chevron-left text-xs"></i>
                </button>
                <button
                  type="button"
                  (click)="todayTimeline()"
                  class="min-h-11 px-3 py-1.5 rounded-lg font-semibold text-slate-700 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  (click)="nextTimeline()"
                  aria-label="Tiến tới khoảng thời gian tiếp theo trên dòng thời gian"
                  class="min-h-11 min-w-11 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer flex items-center justify-center"
                  title="Tiếp theo"
                >
                  <i class="pi pi-chevron-right text-xs"></i>
                </button>
              </div>

              <!-- Days Selector: 7 or 14 days -->
              <div class="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs">
                <button
                  type="button"
                  (click)="setTimelineDays(7)"
                  [ngClass]="timelineDaysCount() === 7 ? 'bg-white shadow-2xs text-emerald-700 font-bold' : 'text-slate-600 hover:text-slate-900'"
                  class="min-h-11 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  7 ngày
                </button>
                <button
                  type="button"
                  (click)="setTimelineDays(14)"
                  [ngClass]="timelineDaysCount() === 14 ? 'bg-white shadow-2xs text-emerald-700 font-bold' : 'text-slate-600 hover:text-slate-900'"
                  class="min-h-11 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  14 ngày
                </button>
              </div>
            </div>
          </div>

          @if (timelineState() === 'loading') {
            <p role="status" class="p-4">Đang tải lịch đặt phòng…</p>
          } @else if (timelineState() === 'error') {
            <div role="alert" class="p-4">
              Không thể tải lịch đặt phòng.
              <button type="button" (click)="loadTimelineReservations()" class="min-h-11 px-3 underline">Thử lại</button>
            </div>
          } @else if (timelineState() === 'idle') {
            <p role="status" class="p-4">Chọn chi nhánh để xem lịch đặt phòng.</p>
          } @else {
            <!-- Timeline Grid Container -->
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full border-collapse text-xs select-none min-w-[700px]">
                <!-- Timeline Table Header -->
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200">
                    <!-- Sticky Left Header: Room Information -->
                    <th class="sticky left-0 z-20 bg-slate-50 p-3 text-left font-bold text-slate-700 min-w-[160px] border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      Phòng / Tầng
                    </th>
                    <!-- Date Headers -->
                    @for (col of timelineDates(); track col.dateStr) {
                      <th
                        [ngClass]="{
                          'bg-emerald-50/80 text-emerald-900 border-b-2 border-b-emerald-500': col.isToday,
                          'bg-slate-100/50 text-slate-600': col.isWeekend && !col.isToday,
                          'text-slate-700': !col.isWeekend && !col.isToday
                        }"
                        class="p-2 text-center border-r border-slate-200 min-w-[120px]"
                      >
                        <div class="font-bold text-xs uppercase">{{ col.dayOfWeek }}</div>
                        <div class="text-[11px] font-semibold">{{ col.dateFormatted }}</div>
                        @if (col.isToday) {
                          <span class="inline-block px-1.5 py-0.2 rounded-full bg-emerald-700 text-white text-[9px] font-bold mt-0.5">
                            Hôm nay
                          </span>
                        }
                      </th>
                    }
                  </tr>
                </thead>

                <!-- Timeline Table Body: Room Rows -->
                <tbody>
                  @for (room of filteredRooms(); track room.id) {
                    <tr class="border-b border-slate-200/80 hover:bg-slate-50/40 transition-colors">
                      <!-- Sticky Left Column: Room info -->
                      <td class="sticky left-0 z-10 bg-white p-2.5 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        <div class="flex items-center gap-2">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" [ngClass]="getRoomDotClass(room)"></span>
                          <div>
                            <div class="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              <span>Phòng {{ room.roomNumber }}</span>
                              <span class="text-[10px] text-slate-500 font-normal">T{{ room.floor }}</span>
                            </div>
                            <div class="text-[10px] text-slate-500 truncate max-w-[120px]" [title]="room.roomTypeName">
                              {{ room.roomTypeName }}
                            </div>
                            @if (!authService.activePropertyId() && getRoomPropertyName(room); as propName) {
                              <div class="text-[9px] font-semibold text-indigo-700 truncate max-w-[120px]" [title]="propName">
                                {{ propName }}
                              </div>
                            }
                          </div>
                        </div>
                      </td>

                      <!-- Date Cells -->
                      @for (col of timelineDates(); track col.dateStr) {
                        <td
                          [ngClass]="{
                            'bg-emerald-50/20': col.isToday,
                            'bg-slate-50/30': col.isWeekend && !col.isToday
                          }"
                          class="p-1 border-r border-slate-200/80 h-16 align-middle relative text-center"
                        >
                          @if (getCellBooking(room, col.dateStr); as booking) {
                            <!-- Booking chip -->
                            <div
                              [ngClass]="getBookingChipClass(booking)"
                              class="rounded-lg p-1.5 text-left shadow-2xs border transition-all relative overflow-hidden group/chip space-y-1"
                            >
                              <button
                                type="button"
                                (click)="onTimelineBookingClick(booking, room)"
                                [attr.aria-label]="'Xem đặt phòng ' + booking.confirmationCode + ' của ' + booking.guestName"
                                class="w-full text-left min-h-11 rounded px-1 py-0.5 cursor-pointer hover:bg-black/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                              >
                                <div class="flex items-center justify-between text-[10px] font-bold truncate">
                                  <span class="truncate">{{ booking.guestName }}</span>
                                  <span class="text-[9px] opacity-80 uppercase">{{ getBookingStatusShort(booking.status) }}</span>
                                </div>
                                <div class="text-[9px] font-mono tabular-nums opacity-90 truncate">
                                  {{ booking.totalAmount | vndCurrency }}
                                </div>
                              </button>
                              <!-- Mini button in chip -->
                              <div class="flex items-center justify-between pt-1 border-t border-black/10 text-[9px] gap-1">
                                <span class="truncate text-[8px] font-mono">{{ booking.confirmationCode }}</span>
                                <button
                                  type="button"
                                  (click)="openFolioModalForReservation(booking, room)"
                                  [attr.aria-label]="'Thêm Minibar cho đặt phòng ' + booking.confirmationCode"
                                  class="min-h-11 px-2 py-0.5 rounded bg-white/95 hover:bg-white text-indigo-700 font-bold border border-indigo-200 text-[9px] cursor-pointer shrink-0"
                                  title="Thêm Minibar & Dịch vụ"
                                >
                                  + Minibar
                                </button>
                              </div>
                            </div>
                          } @else {
                            <!-- Empty Room Cell: Click to Walk-in on that date -->
                            <button
                              type="button"
                              (click)="openQuickWalkinForRoomOnDate(room, col.dateStr)"
                              [attr.aria-label]="'Nhận phòng nhanh cho phòng ' + room.roomNumber + ' ngày ' + col.dateFormatted"
                              class="w-full min-h-11 h-full rounded-md opacity-60 hover:opacity-100 focus-visible:opacity-100 hover:bg-emerald-50 text-emerald-700 text-[10px] font-semibold flex items-center justify-center gap-1 transition-opacity cursor-pointer border border-dashed border-emerald-300"
                            >
                              <i class="pi pi-plus text-[9px]"></i>
                              <span>Nhận</span>
                            </button>
                          }
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>

    <!-- Quick Walk-in Modal Dialog -->
    @if (isWalkinModalOpen()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Khách tại quầy"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeWalkinModal()"
        (click)="closeWalkinModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
      >
        <div (click)="$event.stopPropagation()" class="bg-white rounded-2xl shadow-2xl border border-slate-200/80 max-w-xl w-full p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-150">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 class="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <i class="pi pi-user-plus text-sm"></i>
                </div>
                <span>Khách tại quầy</span>
              </h2>
              <p class="text-xs text-slate-500 mt-1">
                Nhận phòng trực tiếp tại quầy lễ tân với đầy đủ chế độ thuê theo giờ, qua đêm hoặc theo ngày.
              </p>
            </div>
            <button
              type="button"
              (click)="closeWalkinModal()"
              aria-label="Đóng hộp thoại tiếp khách nhanh"
              class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <i class="pi pi-times text-sm"></i>
            </button>
          </div>

          <form [formGroup]="walkinForm" (ngSubmit)="submitWalkin()" class="space-y-4">
            <!-- Room Selection -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">Phòng tiếp nhận <span class="text-rose-500">*</span></label>
              <select
                formControlName="roomId"
                (change)="onWalkinRoomSelected()"
                class="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white transition"
              >
                <option value="">-- Chọn phòng sẵn sàng --</option>
                @for (r of cleanRoomsList(); track r.id) {
                  <option [value]="r.id">Phòng {{ r.roomNumber }} - Tầng {{ r.floor }} ({{ r.roomTypeName }} - {{ r.basePrice == null ? 'Chưa có giá' : (r.basePrice | vndCurrency) }})</option>
                }
              </select>
            </div>

            <!-- Rental Mode 3 Tabs -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">Chế độ thuê phòng <span class="text-rose-500">*</span></label>
              <div class="grid grid-cols-3 gap-2 p-1.5 bg-slate-100/80 rounded-xl border border-slate-200/60">
                <button
                  type="button"
                  (click)="setWalkinRentalType(1)"
                  [ngClass]="walkinForm.get('rentalType')?.value === 1 ? 'bg-white text-emerald-700 font-bold shadow-xs border border-slate-200/80' : 'text-slate-600 hover:text-slate-900 font-medium'"
                  class="min-h-11 py-2.5 rounded-lg text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <i class="pi pi-clock text-xs"></i>
                  <span>Theo Giờ</span>
                </button>
                <button
                  type="button"
                  (click)="setWalkinRentalType(2)"
                  [ngClass]="walkinForm.get('rentalType')?.value === 2 ? 'bg-white text-purple-700 font-bold shadow-xs border border-slate-200/80' : 'text-slate-600 hover:text-slate-900 font-medium'"
                  class="min-h-11 py-2.5 rounded-lg text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <i class="pi pi-moon text-xs"></i>
                  <span>Qua Đêm</span>
                </button>
                <button
                  type="button"
                  (click)="setWalkinRentalType(3)"
                  [ngClass]="walkinForm.get('rentalType')?.value === 3 ? 'bg-white text-blue-700 font-bold shadow-xs border border-slate-200/80' : 'text-slate-600 hover:text-slate-900 font-medium'"
                  class="min-h-11 py-2.5 rounded-lg text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <i class="pi pi-calendar text-xs"></i>
                  <span>Theo Ngày</span>
                </button>
              </div>
            </div>

            <!-- Rental Duration Details -->
            @if (walkinForm.get('rentalType')?.value === 1) {
              <!-- Hourly: duration hours -->
              <div class="p-3.5 bg-sky-50/80 rounded-xl border border-sky-200 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-sky-900">Thời lượng thuê theo giờ:</span>
                  <span class="text-xs font-mono tabular-nums font-bold text-sky-900 px-2 py-0.5 bg-sky-100 rounded-md border border-sky-200">{{ walkinForm.get('hourlyHours')?.value }} tiếng</span>
                </div>
                <div class="flex items-center gap-2">
                  @for (hrs of [1, 2, 3, 4, 6]; track hrs) {
                    <button
                      type="button"
                      (click)="walkinForm.patchValue({ hourlyHours: hrs })"
                      [ngClass]="walkinForm.get('hourlyHours')?.value === hrs ? 'bg-sky-600 text-white font-bold shadow-xs border-sky-600' : 'bg-white text-sky-800 hover:bg-sky-100 border-sky-200'"
                      class="flex-1 min-h-11 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer tabular-nums"
                    >
                      {{ hrs }}h
                    </button>
                  }
                </div>
              </div>
            } @else if (walkinForm.get('rentalType')?.value === 2) {
              <!-- Overnight notice -->
              <div class="p-3.5 bg-purple-50/80 rounded-xl border border-purple-200 text-xs text-purple-900 space-y-1">
                <div class="font-bold flex items-center gap-1.5">
                  <i class="pi pi-info-circle text-purple-600 text-xs"></i>
                  <span>Chế độ Qua đêm tiêu chuẩn</span>
                </div>
                <p class="text-[11px] text-purple-700">
                  Nhận phòng ngay bây giờ và trả phòng vào 12:00 trưa ngày mai.
                </p>
              </div>
            } @else {
              <!-- Daily: nights count -->
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">Ngày nhận phòng</label>
                  <p-datepicker
                    [ngModel]="walkinCheckInDateValue()"
                    (ngModelChange)="onWalkinCheckInDateChange($event)"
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
                    inputStyleClass="w-full h-10 px-3.5 pr-10 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs font-medium"
                  />
                </div>
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">Ngày trả phòng</label>
                  <p-datepicker
                    [ngModel]="walkinCheckOutDateValue()"
                    (ngModelChange)="onWalkinCheckOutDateChange($event)"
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
                    inputStyleClass="w-full h-10 px-3.5 pr-10 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs font-medium"
                  />
                </div>
              </div>
            }

            <!-- Guest Info -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">Tên khách hàng <span class="text-rose-500">*</span></label>
                <input
                  type="text"
                  formControlName="guestName"
                  placeholder="Ví dụ: Nguyễn Văn An"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white"
                />
              </div>

              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">Số điện thoại</label>
                <input
                  type="tel"
                  formControlName="guestPhone"
                  placeholder="0912 345 678"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white"
                />
              </div>

              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">Email <span class="text-slate-400 font-normal">(tùy chọn)</span></label>
                <input
                  type="email"
                  formControlName="guestEmail"
                  placeholder="khachhang@example.com"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white"
                />
              </div>
            </div>

            <!-- Row: Guest Count & Customer Notes -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">Số người ở</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  formControlName="numberOfGuests"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white font-medium"
                />
              </div>

              <div class="sm:col-span-2 space-y-1.5">
                <label class="block text-xs font-bold text-slate-700">Ghi chú lễ tân / Khách yêu cầu</label>
                <input
                  type="text"
                  formControlName="notes"
                  placeholder="Thanh toán tiền mặt, lấy thêm chăn gối..."
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs focus:outline-hidden bg-white"
                />
              </div>
            </div>

            <!-- Form Actions -->
            <div class="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="closeWalkinModal()"
                class="min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                [disabled]="walkinForm.invalid || isSubmittingWalkin()"
                class="min-h-11 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-emerald-600/30 transition-all cursor-pointer flex items-center gap-2"
              >
                @if (isSubmittingWalkin()) {
                  <i class="pi pi-spin pi-spinner text-xs"></i>
                }
                <span>Nhận phòng ngay</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Folio Minibar & Incidental Services Modal Dialog -->
    @if (isFolioModalOpen()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Phụ phí Minibar và dịch vụ phụ trợ"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeFolioModal()"
        (click)="closeFolioModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
      >
        <div (click)="$event.stopPropagation()" class="bg-white rounded-2xl shadow-2xl border border-slate-200/80 max-w-2xl w-full p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-150">
          <!-- Modal Header -->
          <div class="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <i class="pi pi-receipt text-sm"></i>
                </div>
                <h2 class="text-base sm:text-lg font-bold text-slate-900">
                  Phụ phí minibar và dịch vụ
                </h2>
              </div>
              <p class="text-xs text-slate-500 mt-1">
                Phòng <strong class="text-slate-800 font-bold">Phòng {{ selectedFolioRoom()?.roomNumber }}</strong>
                @if (activeFolioReservation()) {
                  <span> — Khách: <strong class="text-slate-800 font-semibold">{{ activeFolioReservation()?.guestName }}</strong></span>
                  <span class="font-mono text-indigo-600 font-bold ml-1"> ({{ activeFolioReservation()?.confirmationCode }})</span>
                }
              </p>
            </div>
            <button
              type="button"
              (click)="closeFolioModal()"
              aria-label="Đóng hộp thoại phụ phí Minibar"
              class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <i class="pi pi-times text-sm"></i>
            </button>
          </div>

          <!-- Quick PMS Actions for Active Reservation (GAP-B21) -->
          @if (activeFolioReservation(); as activeRes) {
            <div class="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/90">
              <div class="text-xs text-slate-600">
                <span class="font-semibold text-slate-800">Thao tác nhanh lưu trú:</span>
                @if (activeRes.confirmationCode) {
                  <span class="font-mono font-bold text-indigo-700 ml-1">{{ activeRes.confirmationCode }}</span>
                }
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <a
                  [href]="getReservationSearchUrl(activeRes)"
                  (click)="navigateToReservation($event, activeRes)"
                  data-testid="room-drawer-reservations-link"
                  class="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <i class="pi pi-sign-out text-xs" aria-hidden="true"></i>
                  <span>Trả phòng / Chi tiết đơn</span>
                </a>

                @if (activeRes.id) {
                  <a
                    [href]="'/print/invoice/' + activeRes.id"
                    (click)="navigateToPrintInvoice($event, activeRes.id)"
                    data-testid="room-drawer-print-invoice-link"
                    class="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <i class="pi pi-print text-xs" aria-hidden="true"></i>
                    <span>In hóa đơn</span>
                  </a>
                }
              </div>
            </div>
          }

          <!-- Folio Financial Balance Card -->
          @if (currentFolio(); as folio) {
            <div class="bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4.5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
              <div>
                <span class="text-[10px] uppercase font-bold tracking-wider text-slate-300">Tổng hóa đơn hiện tại</span>
                <div class="text-2xl sm:text-3xl font-black text-amber-300 mt-0.5 font-mono tabular-nums">
                  {{ folio.totalAmount | vndCurrency }}
                </div>
                <div class="text-xs text-slate-300 flex items-center gap-3 mt-1.5 font-medium tabular-nums">
                  <span>Tiền phòng: {{ (folio.baseRoomAmount || folio.totalAmount) | vndCurrency }}</span>
                  <span>•</span>
                  <span>Phụ phí: {{ (folio.surchargesAmount || 0) | vndCurrency }}</span>
                </div>
              </div>
              <div class="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-white/10 w-full sm:w-auto">
                <span class="text-[10px] uppercase font-bold tracking-wider text-slate-300">Đã thanh toán / Còn lại</span>
                <div class="text-sm font-semibold mt-1">
                  Đã trả: <span class="font-mono tabular-nums text-emerald-300 font-bold">{{ folio.paidAmount | vndCurrency }}</span>
                </div>
                <div class="text-xs font-bold mt-1" [ngClass]="folio.remainingBalance > 0 ? 'text-rose-300' : 'text-emerald-300'">
                  Còn lại: <span class="font-mono tabular-nums text-lg font-black">{{ folio.remainingBalance | vndCurrency }}</span>
                </div>
              </div>
            </div>
          }

          <!-- Quick Minibar Grid Catalog -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <i class="pi pi-bolt text-indigo-600 text-xs"></i>
                Danh mục Minibar & Dịch vụ phổ biến (Bấm để thêm ngay)
              </span>
              @if (isAddingFolioItem()) {
                <span class="text-xs text-indigo-600 font-semibold flex items-center gap-1">
                  <i class="pi pi-spin pi-spinner text-xs"></i> Đang ghi sổ...
                </span>
              }
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              @if (catalog.message()) { <span role="status">{{ catalog.message() }}</span> }
              @for (item of catalog.items(); track item.code) {
                <button
                  type="button"
                  [disabled]="isAddingFolioItem()"
                  (click)="addQuickMinibarItem(item)"
                  class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/80 hover:border-indigo-300 text-left transition-all cursor-pointer group disabled:opacity-50 shadow-2xs hover:shadow-xs"
                >
                  <div class="flex items-center justify-between">
                    <div class="w-6 h-6 rounded-lg bg-white flex items-center justify-center border border-slate-200/80">
                      <i class="pi pi-shopping-bag text-indigo-600 text-xs"></i>
                    </div>
                    <span class="text-[10px] font-bold text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">+ Thêm</span>
                  </div>
                  <div class="font-bold text-xs text-slate-800 mt-2 line-clamp-1" [title]="item.name">
                    {{ item.name }}
                  </div>
                  <div class="text-[11px] font-mono text-emerald-700 font-bold mt-0.5 tabular-nums">
                    {{ item.unitPrice | vndCurrency }} / {{ item.unit }}
                  </div>
                </button>
              }
            </div>
          </div>

          @if (catalog.canEnterFee()) {
          <div class="bg-slate-50/90 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <span class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <i class="pi pi-plus-circle text-slate-500 text-xs"></i>
              Thêm khoản phụ phí tùy chỉnh (Hỏng hóc, giặt ủi đặc biệt, đền bù)
            </span>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div class="sm:col-span-2">
                <input
                  type="text"
                  [ngModel]="customItemName()"
                  (ngModelChange)="customItemName.set($event)"
                  placeholder="Tên khoản phí / Dịch vụ..."
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-2xs"
                />
              </div>
              <div>
                <input
                  type="number"
                  [ngModel]="customItemPrice()"
                  (ngModelChange)="customItemPrice.set($event)"
                  placeholder="Đơn giá (VND)"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-2xs font-mono font-medium"
                />
              </div>
              <div>
                <button
                  type="button"
                  [disabled]="!customItemName().trim() || !customItemPrice() || isAddingFolioItem()"
                  (click)="submitCustomFolioItem()"
                  class="w-full min-h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-600/20"
                >
                  <i class="pi pi-check text-xs"></i>
                  <span>Ghi vào hóa đơn</span>
                </button>
              </div>
            </div>
          </div>

          }
          <!-- Existing Breakdown Items in Folio -->
          @if (currentFolio()?.breakdown && currentFolio()!.breakdown!.length > 0) {
            <div class="space-y-1.5">
              <span class="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Chi tiết các khoản trong hóa đơn:
              </span>
              <div class="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs bg-white shadow-2xs">
                @for (b of currentFolio()!.breakdown!; track b.description) {
                  <div class="px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-50/60 transition">
                    <div>
                      <span class="font-medium text-slate-800">{{ b.description }}</span>
                      @if (b.category) {
                        <span class="text-[10px] text-slate-400 block">{{ b.category }}</span>
                      }
                    </div>
                    <div class="text-right">
                      <span class="font-bold text-slate-900 font-mono tabular-nums">{{ b.amount | vndCurrency }}</span>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Footer Actions -->
          <div class="pt-3.5 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              (click)="closeFolioModal()"
              class="min-h-11 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Đóng cửa sổ
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Physical Room Create / Edit Modal Dialog -->
    @if (isRoomCrudModalOpen()) {
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="editingRoom() ? 'Chỉnh sửa Phòng ' + editingRoom()!.roomNumber : 'Thêm Phòng Vật Lý Mới'"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeRoomCrudModal()"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
        (click)="closeRoomCrudModal()"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-white rounded-2xl shadow-2xl border border-slate-200/80 max-w-lg w-full p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-150"
        >
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                <i class="pi pi-building text-sm"></i>
              </div>
              <div>
                <h2 class="text-base sm:text-lg font-bold text-slate-900">
                  {{ editingRoom() ? 'Chỉnh sửa Phòng ' + editingRoom()!.roomNumber : 'Thêm Phòng Vật Lý Mới' }}
                </h2>
                <p class="text-xs text-slate-500">
                  Thiết lập số phòng, tầng, loại phòng và ghi chú kỹ thuật
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeRoomCrudModal()"
              aria-label="Đóng hộp thoại thông tin phòng"
              class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <i class="pi pi-times text-sm"></i>
            </button>
          </div>

          <form [formGroup]="roomCrudForm" (ngSubmit)="submitRoomCrud()" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <!-- Số phòng -->
              <div class="space-y-1.5">
                <label for="room-crud-number" class="block text-xs font-bold text-slate-700">
                  Số phòng / Mã phòng <span class="text-rose-500">*</span>
                </label>
                @let numberInvalid = showRoomError('roomNumber');
                <input
                  id="room-crud-number"
                  [attr.aria-invalid]="numberInvalid"
                  [attr.aria-describedby]="numberInvalid ? 'room-crud-number-error' : null"
                  type="text"
                  formControlName="roomNumber"
                  placeholder="VD: 101, 205, V01..."
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono font-bold focus:border-emerald-600 focus:outline-hidden bg-white"
                />
                @if (numberInvalid) {
                  <p id="room-crud-number-error" role="alert" class="text-xs text-rose-700">Nhập số phòng từ 1 đến 20 ký tự, không để trống.</p>
                }
              </div>

              <!-- Tầng -->
              <div class="space-y-1.5">
                <label for="room-crud-floor" class="block text-xs font-bold text-slate-700">
                  Tầng <span class="text-rose-500">*</span>
                </label>
                @let floorInvalid = showRoomError('floor');
                <input
                  id="room-crud-floor"
                  [attr.aria-invalid]="floorInvalid"
                  [attr.aria-describedby]="floorInvalid ? 'room-crud-floor-error' : null"
                  type="number"
                  min="0"
                  max="2147483647"
                  step="1"
                  formControlName="floor"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-600 focus:outline-hidden bg-white"
                />
                @if (floorInvalid) {
                  <p id="room-crud-floor-error" role="alert" class="text-xs text-rose-700">Nhập số tầng là số nguyên không âm, tối đa 2.147.483.647.</p>
                }
              </div>
            </div>

            <!-- Hạng phòng -->
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">
                Loại phòng <span class="text-rose-500">*</span>
              </label>
              <select
                formControlName="roomTypeId"
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 focus:border-emerald-600 focus:outline-hidden bg-white"
              >
                <option value="">-- Chọn hạng phòng --</option>
                @for (rt of roomTypes(); track rt.id) {
                  <option [value]="rt.id">{{ rt.name }} ({{ rt.code }} - {{ rt.basePrice | vndCurrency }})</option>
                }
              </select>
            </div>

            <!-- Ghi chú kỹ thuật -->
            <div class="space-y-1.5">
              <label for="room-crud-notes" class="block text-xs font-bold text-slate-700">Ghi chú phòng (Hướng nhìn, đặc điểm)</label>
              @let notesInvalid = showRoomError('notes');
              <input
                id="room-crud-notes"
                [attr.aria-invalid]="notesInvalid"
                [attr.aria-describedby]="notesInvalid ? 'room-crud-notes-error' : null"
                type="text"
                formControlName="notes"
                placeholder="VD: Phòng góc có ban công hướng sông, gần thang máy..."
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:outline-hidden bg-white"
              />
              @if (notesInvalid) {
                <p id="room-crud-notes-error" role="alert" class="text-xs text-rose-700">Ghi chú phòng tối đa 500 ký tự.</p>
              }
            </div>

            @if (editingRoom()) {
              <div class="pt-1 flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div>
                  <span class="block text-xs font-bold text-slate-800">Trạng thái kinh doanh</span>
                  <span class="text-[11px] text-slate-500">Cho phép nhận khách và hiển thị trên sơ đồ</span>
                </div>
                <input
                  type="checkbox"
                  formControlName="isActive"
                  class="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </div>
            }

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              @if (editingRoom() && editingRoom()!.status !== 'Occupied') {
                <button
                  type="button"
                  (click)="confirmDeleteRoom(editingRoom()!)"
                  class="min-h-11 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <i class="pi pi-trash text-xs"></i>
                  <span>Xóa phòng</span>
                </button>
              } @else {
                <span></span>
              }

              <div class="flex items-center gap-2.5">
                <button
                  type="button"
                  (click)="closeRoomCrudModal()"
                  class="min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  [disabled]="roomCrudForm.invalid || isSubmittingRoomCrud()"
                  class="min-h-11 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  @if (isSubmittingRoomCrud()) {
                    <i class="pi pi-spin pi-spinner text-xs"></i>
                  }
                  <span>{{ editingRoom() ? 'Lưu cập nhật' : 'Tạo phòng mới' }}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Delete Physical Room Confirmation Dialog -->
    @if (deletingRoom(); as targetRoom) {
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'Xác nhận xóa phòng ' + targetRoom.roomNumber"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="deletingRoom.set(null)"
        class="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[110] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        (click)="deletingRoom.set(null)"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150"
        >
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
              <i class="pi pi-exclamation-triangle text-lg"></i>
            </div>
            <div>
              <h3 class="text-base font-bold text-slate-900">Xác nhận xóa phòng {{ targetRoom.roomNumber }}</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">
                Bạn có chắc chắn muốn xóa phòng <strong class="text-slate-900">Phòng {{ targetRoom.roomNumber }} (Tầng {{ targetRoom.floor }} - {{ targetRoom.roomTypeName }})</strong> khỏi sơ đồ chi nhánh?
              </p>
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              (click)="deletingRoom.set(null)"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              [disabled]="isSubmittingRoomCrud()"
              (click)="executeDeleteRoom()"
              class="min-h-11 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              @if (isSubmittingRoomCrud()) {
                <i class="pi pi-spin pi-spinner text-xs"></i>
              }
              <span>Xác nhận xóa phòng</span>
            </button>
          </div>
        </div>
      </div>
    }

    @if (showSmartLockDrawer() && smartLockRoom(); as slRoom) {
      <div
        class="fixed inset-0 z-[70] flex items-center justify-end bg-slate-900/50 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'SmartLock phòng ' + slRoom.roomNumber"
        data-testid="smart-lock-drawer-overlay"
        (click)="closeSmartLockDrawer()"
      >
        <div
          class="bg-white dark:bg-slate-900 w-full max-w-xl h-full overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
            <span class="text-xs font-bold uppercase tracking-wider text-slate-500">SmartLock IoT &amp; AccessLog</span>
            <button
              type="button"
              data-testid="close-smart-lock-drawer-btn"
              (click)="closeSmartLockDrawer()"
              aria-label="Đóng bảng SmartLock"
              class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <i class="pi pi-times text-sm" aria-hidden="true"></i>
            </button>
          </div>

          <app-smart-lock-drawer
            [roomId]="slRoom.id"
            [roomNumber]="slRoom.roomNumber"
            [device]="smartLockDevice()"
            [accessLogs]="smartLockAccessLogs()"
            [lastTestResult]="smartLockTestResult()"
            [loading]="isLoadingSmartLock()"
            [saving]="isSavingSmartLock()"
            [testingConnection]="isTestingSmartLock()"
            [canManage]="canManageSmartLock()"
            [prototypeMode]="false"
            [errorMessage]="smartLockError()"
            [testErrorMessage]="smartLockTestError()"
            (upsertRequested)="onUpsertSmartLockDevice($event)"
            (testConnectionRequested)="onTestSmartLockConnection($event)"
          />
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
export class RoomsPage implements OnInit, OnDestroy {
  private readonly roomService = inject(RoomService);
  private readonly reservationService = inject(ReservationService);
  private readonly roomTypeService = inject(RoomTypeService);
  private readonly paymentService = inject(PaymentService);
  readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly invoicePrintModal = inject(InvoicePrintModalService, { optional: true });
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });
  private readonly injector = inject(Injector, { optional: true });

  // SmartLock Drawer State (Week 9)
  readonly showSmartLockDrawer = signal<boolean>(false);
  readonly smartLockRoom = signal<ExtendedRoomDto | null>(null);
  readonly smartLockDevice = signal<SmartLockDeviceDto | null>(null);
  readonly smartLockAccessLogs = signal<SmartLockAccessLogDto[]>([]);
  readonly smartLockTestResult = signal<SmartLockTestResultDto | null>(null);
  readonly isLoadingSmartLock = signal<boolean>(false);
  readonly isSavingSmartLock = signal<boolean>(false);
  readonly isTestingSmartLock = signal<boolean>(false);
  readonly smartLockError = signal<string | null>(null);
  readonly smartLockTestError = signal<string | null>(null);
  readonly canManageSmartLock = computed(() =>
    typeof this.authService.hasPermission === 'function'
      ? this.authService.hasPermission('ROOMS', 4)
      : true
  );

  private fallbackDestroyCallbacks: Array<() => void> = [];
  private isFallbackDestroyed = false;
  private readonly destroyRef = inject(DestroyRef, { optional: true }) ?? this.createFallbackDestroyRef();
  readonly catalog = new FolioCatalog(this.destroyRef);
  readonly RoomStatus = RoomStatus;
  readonly isMobile = signal<boolean>(typeof window !== 'undefined' && window.innerWidth < 768);
  private readonly vndPipe = new VndCurrencyPipe();

  readonly canUpdateHousekeeping = computed(() =>
    typeof this.authService.hasPermission === 'function'
      ? (this.authService.hasPermission('HOUSEKEEPING', 4) || this.authService.hasPermission('ROOMS', 4))
      : false
  );

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined') {
      this.isMobile.set(window.innerWidth < 768);
    }
  }

  showContextSelector = signal<boolean>(false);

  constructor() {
    try {
      // Wake only at the next turnover boundary. This never changes a housekeeping status.
      effect(onCleanup => {
        this.turnoverTick();
        const now = Date.now();
        const next = this.rooms().reduce((earliest, room) => {
          const end = Date.parse(room.turnoverEndsAtUtc ?? '');
          return end > now ? Math.min(earliest, end) : earliest;
        }, Infinity);
        if (Number.isFinite(next)) {
          const timer = setTimeout(() => this.turnoverTick.update(n => n + 1), Math.min(next - now, 2147483647));
          onCleanup(() => clearTimeout(timer));
        }
      });
      let previousProperty = this.authService.activePropertyId();
      effect(() => {
        const property = this.authService.activePropertyId();
        if (property === previousProperty) return;
        previousProperty = property;
        untracked(() => {
          this.rooms.set([]);
          this.roomTypes.set([]);
          this.resetRoomFilters();
          this.tableList.page.set(1);
          this.closeWalkinModal();
          this.closeFolioModal();
          this.closeRoomCrudModal();
          this.closeSmartLockDrawer();
          this.deletingRoom.set(null);
          this.expandedRoomId.set(null);
          this.loadData();
        });
      });
    } catch {
      // Ignore in isolated DI tests without injection effect scheduler
    }
  }

  openContextSelector(): void {
    this.showContextSelector.set(true);
  }

  private resolveSmartLockService(): SmartLockService | null {
    try {
      return this.injector?.get(SmartLockService, null) ?? null;
    } catch {
      return null;
    }
  }

  private smartLockRead?: Subscription;

  openSmartLockDrawer(room: ExtendedRoomDto): void {
    this.smartLockRoom.set(room);
    this.smartLockDevice.set(null);
    this.smartLockAccessLogs.set([]);
    this.smartLockTestResult.set(null);
    this.smartLockError.set(null);
    this.smartLockTestError.set(null);
    this.showSmartLockDrawer.set(true);
    this.loadSmartLockForRoom(room.id);
  }

  closeSmartLockDrawer(): void {
    this.smartLockRead?.unsubscribe();
    this.smartLockAccessLogs.set([]);
    this.showSmartLockDrawer.set(false);
    this.smartLockRoom.set(null);
  }

  loadSmartLockForRoom(roomId: string): void {
    if (this.smartLockRoom()?.id !== roomId) return;
    this.smartLockRead?.unsubscribe();
    const request = this.smartLockRead = new Subscription();
    const svc = this.resolveSmartLockService();
    if (!svc) return;

    this.isLoadingSmartLock.set(true);
    this.smartLockError.set(null);

    request.add(svc.getDevices(roomId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.smartLockDevice.set(res.items.find(d => d.roomId === roomId) ?? null);
          this.isLoadingSmartLock.set(false);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.isLoadingSmartLock.set(false);
          this.smartLockError.set('Không thể tải thông tin thiết bị SmartLock.');
          this.cdr?.markForCheck();
        }
      }));

    request.add(svc.getAccessLogs(roomId, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: logs => {
          this.smartLockAccessLogs.set(logs);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.smartLockAccessLogs.set([]);
        }
      }));
  }

  onUpsertSmartLockDevice(payload: UpsertSmartLockDeviceRequest): void {
    const svc = this.resolveSmartLockService();
    if (!svc || this.isSavingSmartLock()) return;

    this.isSavingSmartLock.set(true);
    this.smartLockError.set(null);

    svc.upsertDevice(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: saved => {
          this.isSavingSmartLock.set(false);
          if (this.smartLockRoom()?.id !== payload.roomId) return;
          this.smartLockDevice.set(saved);
          this.alertService.toastSuccess('Đã lưu thiết bị SmartLock thành công.');
          this.loadSmartLockForRoom(payload.roomId);
          this.cdr?.markForCheck();
        },
        error: err => {
          this.isSavingSmartLock.set(false);
          if (this.smartLockRoom()?.id !== payload.roomId) return;
          this.smartLockError.set(err?.error?.message || 'Không thể lưu thiết bị SmartLock.');
          this.cdr?.markForCheck();
        }
      });
  }

  onTestSmartLockConnection(roomId: string): void {
    const svc = this.resolveSmartLockService();
    if (!svc || this.isTestingSmartLock()) return;

    this.isTestingSmartLock.set(true);
    this.smartLockTestError.set(null);

    svc.triggerTestConnection(roomId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.isTestingSmartLock.set(false);
          if (this.smartLockRoom()?.id !== roomId) return;
          this.smartLockTestResult.set(result);
          this.loadSmartLockForRoom(roomId);
          this.cdr?.markForCheck();
        },
        error: err => {
          this.isTestingSmartLock.set(false);
          if (this.smartLockRoom()?.id !== roomId) return;
          this.smartLockTestError.set(err?.error?.message || 'Không thể kiểm tra kết nối SmartLock.');
          this.cdr?.markForCheck();
        }
      });
  }

  getRoomPropertyName(room: ExtendedRoomDto): string | null {
    if (room.propertyName) return room.propertyName;
    if (!room.propertyId) return null;
    const authSvc = this.authService as unknown as {
      memberships?: Array<{ propertyId?: string | null; propertyName?: string | null }>;
    };
    const matched = (authSvc.memberships || []).find(
      m => m.propertyId?.toLowerCase() === room.propertyId?.toLowerCase()
    );
    return matched?.propertyName || null;
  }

  rooms = signal<ExtendedRoomDto[]>([]);
  roomTypes = signal<RoomTypeDto[]>([]);
  isLoading = signal<boolean>(false);
  readonly updatingRooms = signal<ReadonlySet<string>>(new Set());
  readonly roomUpdateErrors = signal<ReadonlyMap<string, string>>(new Map());
  isSubmittingWalkin = signal<boolean>(false);

  viewMode = signal<'rack' | 'table' | 'timeline'>('rack');
  searchQuery = signal<string>('');
  selectedFloor = signal<number | 'ALL'>('ALL');
  readonly showRoomFilters = signal(false);
  readonly expandedRoomId = signal<string | null>(null);

  toggleRoomActions(id: string): void {
    this.expandedRoomId.update(current => current === id ? null : id);
  }
  readonly extraFilterCount = computed(() =>
    Number(this.selectedFloor() !== 'ALL') + Number(this.selectedRoomTypeId() !== 'ALL')
  );
  selectedRoomTypeId = signal<string | 'ALL'>('ALL');
  selectedStatus = signal<string | 'ALL'>('ALL');
  readonly roomLoadFailed = signal(false);
  readonly hasRoomFilters = computed(() =>
    !!this.searchQuery().trim() || this.selectedStatus() !== 'ALL' ||
    this.selectedFloor() !== 'ALL' || this.selectedRoomTypeId() !== 'ALL'
  );
  readonly roomStatusOptions = computed(() => [
    { status: 'ALL', label: 'Tất cả', count: this.rooms().length },
    { status: 'Clean', label: 'Sẵn sàng', count: this.cleanRoomsCount() },
      ...(this.waitingCount() ? [{ status: 'Turnover', label: 'Chờ hết đệm', count: this.waitingCount() }] : []),
    { status: 'Occupied', label: 'Có khách', count: this.occupiedHourlyCount() + this.occupiedDailyOvernightCount() },
    { status: 'Dirty', label: 'Cần dọn', count: this.dirtyRoomsCount() },
    { status: 'Cleaning', label: 'Đang dọn', count: this.cleaningRoomsCount() },
    { status: 'OutOfService', label: 'Bảo trì', count: this.outOfServiceCount() },
  ]);

  resetRoomFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('ALL');
    this.selectedFloor.set('ALL');
    this.selectedRoomTypeId.set('ALL');
  }

  isWalkinModalOpen = signal<boolean>(false);
  isFolioModalOpen = signal<boolean>(false);
  selectedFolioRoom = signal<ExtendedRoomDto | null>(null);
  activeFolioReservation = signal<ReservationDto | null>(null);
  currentFolio = signal<FolioDto | null>(null);
  isAddingFolioItem = signal<boolean>(false);

  // Physical Room CRUD state
  isRoomCrudModalOpen = signal<boolean>(false);
  editingRoom = signal<ExtendedRoomDto | null>(null);
  deletingRoom = signal<ExtendedRoomDto | null>(null);
  isSubmittingRoomCrud = signal<boolean>(false);

  roomCrudForm: FormGroup = this.fb.group({
    roomNumber: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/\S/)]],
    floor: [1, [Validators.required, Validators.min(0), Validators.max(2147483647), Validators.pattern(/^\d+$/)]],
    roomTypeId: ['', [Validators.required]],
    notes: ['', Validators.maxLength(500)],
    isActive: [true]
  });

  customItemName = signal<string>('');
  customItemPrice = signal<number | null>(null);
  customItemCategory = signal<string>('Surcharge');

  timelineStartDate = signal<string>(this.getTodayVnDate());
  timelineDaysCount = signal<number>(7);
  allTimelineReservations = signal<ReservationDto[]>([]);
  readonly timelineState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  private readonly bookingsByRoom = computed(() => {
    const index = new Map<string, ReservationDto[]>();
    for (const booking of this.allTimelineReservations()) {
      if (!booking.roomId) continue;
      const bookings = index.get(booking.roomId) ?? [];
      bookings.push(booking);
      index.set(booking.roomId, bookings);
    }
    return index;
  });



  readonly walkinCheckInDateValue = computed(() => parseCalendarDate(this.walkinForm?.get('checkInDate')?.value));
  readonly walkinCheckOutDateValue = computed(() => parseCalendarDate(this.walkinForm?.get('checkOutDate')?.value));

  onWalkinCheckInDateChange(val: Date | null): void {
    if (val) {
      this.walkinForm.patchValue({ checkInDate: formatCalendarDate(val) });
      this.walkinForm.get('checkInDate')?.markAsDirty();
    }
  }

  onWalkinCheckOutDateChange(val: Date | null): void {
    if (val) {
      this.walkinForm.patchValue({ checkOutDate: formatCalendarDate(val) });
      this.walkinForm.get('checkOutDate')?.markAsDirty();
    }
  }

  walkinForm: FormGroup = this.fb.group({
    roomId: ['', Validators.required],
    rentalType: [1, Validators.required], // 1: Hourly, 2: Overnight, 3: Daily
    hourlyHours: [2],
    checkInDate: [this.getTodayVnDate()],
    checkOutDate: [this.addDays(this.getTodayVnDate(), 1)],
    guestName: ['', Validators.required],
    guestPhone: [''],
    guestEmail: ['', optionalTrimmedEmailValidator],
    numberOfGuests: [2, [Validators.required, Validators.min(1)]],
    notes: ['Khách tại quầy']
  });

  // KPI Computeds
  private readonly turnoverTick = signal(0);
  readonly waitingCount = computed(() => this.rooms().filter(room => this.isWaiting(room)).length);

  isWaiting(room: RoomDto): boolean {
    this.turnoverTick();
    return room.isActive && room.status === RoomStatus.Clean && !!room.turnoverEndsAtUtc &&
      Date.parse(room.turnoverEndsAtUtc) > Date.now();
  }

  isReady(room: RoomDto): boolean {
    return room.isActive && room.status === RoomStatus.Clean && !this.isWaiting(room);
  }

  cleanRoomsCount = computed(() => this.rooms().filter(r => this.isReady(r)).length);
  dirtyRoomsCount = computed(() => this.rooms().filter(r => r.status === 'Dirty').length);
  cleaningRoomsCount = computed(() => this.rooms().filter(r => r.status === 'Cleaning').length);
  outOfServiceCount = computed(() => this.rooms().filter(r => r.status === 'OutOfService').length);

  occupiedHourlyCount = computed(() =>
    this.rooms().filter(r => r.status === 'Occupied' && (r.rentalTypeDisplay === 'Hourly' || r.activeReservation?.rentalType === 1)).length
  );

  occupiedDailyOvernightCount = computed(() =>
    this.rooms().filter(r => r.status === 'Occupied' && (r.rentalTypeDisplay !== 'Hourly' && r.activeReservation?.rentalType !== 1)).length
  );

  cleanRoomsList = computed(() => this.rooms().filter(r => this.isReady(r)));

  availableFloors = computed(() => {
    const floors = new Set<number>();
    this.rooms().forEach(r => floors.add(r.floor));
    return Array.from(floors).sort((a, b) => a - b);
  });

  filteredRooms = computed(() => {
    const query = listText(this.searchQuery());
    const floor = this.selectedFloor();
    const rtId = this.selectedRoomTypeId();
    const status = this.selectedStatus();

    let list = this.rooms();

    if (floor !== 'ALL') {
      list = list.filter(r => r.floor === Number(floor));
    }
    if (rtId !== 'ALL') {
      list = list.filter(r => r.roomTypeId === rtId);
    }
    if (status !== 'ALL') {
      list = list.filter(r => status === 'Clean' ? this.isReady(r) : status === 'Turnover' ? this.isWaiting(r) : r.status === status);
    }
    if (query) {
      list = list.filter(r =>
        listText(r.roomNumber).includes(query) ||
        listText(r.roomTypeName).includes(query) ||
        listText(r.roomTypeCode).includes(query)
      );
    }

    return list;
  });
  readonly tableList = new LocalListService(this.filteredRooms, [
    { key: 'roomNumber', label: 'Số phòng', value: row => row.roomNumber },
    { key: 'floor', label: 'Tầng', value: row => row.floor },
    { key: 'roomTypeName', label: 'Hạng phòng', value: row => row.roomTypeName },
    { key: 'basePrice', label: 'Giá phòng', value: row => row.basePrice },
    { key: 'status', label: 'Trạng thái', value: row => this.getRoomStatusLabel(row) },
  ],
    undefined, () => [this.searchQuery(), this.selectedFloor(), this.selectedRoomTypeId(), this.selectedStatus()]);

  roomsByFloor = computed(() => {
    const rooms = this.filteredRooms();
    const grouped = new Map<number, ExtendedRoomDto[]>();

    rooms.forEach(r => {
      if (!grouped.has(r.floor)) {
        grouped.set(r.floor, []);
      }
      grouped.get(r.floor)!.push(r);
    });

    const result: { floor: number; rooms: ExtendedRoomDto[]; cleanCount: number; occupiedCount: number; dirtyCount: number }[] = [];
    const sortedFloors = Array.from(grouped.keys()).sort((a, b) => a - b);

    sortedFloors.forEach(f => {
      const fRooms = grouped.get(f)!;
      result.push({
        floor: f,
        rooms: fRooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
        cleanCount: fRooms.filter(r => this.isReady(r)).length,
        occupiedCount: fRooms.filter(r => r.status === 'Occupied').length,
        dirtyCount: fRooms.filter(r => r.status === 'Dirty').length
      });
    });

    return result;
  });

  timelineDates = computed<TimelineDateCol[]>(() => {
    const startStr = this.timelineStartDate();
    const count = this.timelineDaysCount();
    const todayStr = this.getTodayVnDate();
    const cols: TimelineDateCol[] = [];

    const parts = startStr.split('-').map(p => parseInt(p, 10));
    if (parts.length !== 3) return [];

    const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    for (let i = 0; i < count; i++) {
      const cur = new Date(parts[0], parts[1] - 1, parts[2] + i);
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      const dayOfWeek = daysOfWeek[cur.getDay()];
      const isWeekend = cur.getDay() === 0 || cur.getDay() === 6;

      cols.push({
        dateStr,
        dayOfWeek,
        dateFormatted: `${d}/${m}`,
        isToday: dateStr === todayStr,
        isWeekend
      });
    }

    return cols;
  });

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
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

  private inventoryRequest?: Subscription;
  private timelineRequest?: Subscription;

  loadData(): void {
    this.inventoryRequest?.unsubscribe();
    const inventory = new Subscription();
    this.inventoryRequest = inventory;
    this.isLoading.set(true);
    this.roomLoadFailed.set(false);
    const previousErrors = this.roomUpdateErrors();
    const propId = this.authService.activePropertyId();

    inventory.add(loadAllPages((page, size) => this.roomTypeService.getRoomTypes(undefined, page, size))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          if (this.authService.activePropertyId() !== propId) return;
          this.roomTypes.set(items);
          this.cdr?.markForCheck();
        },
        error: () => this.roomTypes.set([])
      }));

    this.loadTimelineReservations();

    inventory.add(loadAllPages((page, pageSize) => this.roomService.getRooms({ page, pageSize }))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          if (this.authService.activePropertyId() !== propId) return;
          // Clear only errors that predate this successful refresh.
          this.roomUpdateErrors.update(current => {
            if (current === previousErrors) return new Map();
            const remaining = new Map(current);
            previousErrors.forEach((message, id) => {
              if (remaining.get(id) === message) remaining.delete(id);
            });
            return remaining;
          });
          const rawRooms: ExtendedRoomDto[] = items.map(room => ({
            ...room,
            floor: Number(room.floor),
          }));

          // If active property, load active reservations to enrich occupied rooms
          if (propId) {
            inventory.add(loadAllPages((page, pageSize) => this.reservationService.getReservations({
              propertyId: propId, status: 3, page, pageSize
            }))
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: reservations => {
                  if (this.authService.activePropertyId() !== propId) return;
                  const byRoom = new Map(reservations.map(res => [res.roomId, res]));
                  const enriched: ExtendedRoomDto[] = rawRooms.map(r => {
                    const active = byRoom.get(r.id);
                    if (active) {
                      const display: 'Hourly' | 'Overnight' | 'Daily' = active.rentalType === 1 ? 'Hourly' : (active.rentalType === 2 ? 'Overnight' : 'Daily');
                      return {
                        ...r,
                        activeReservation: active,
                        rentalTypeDisplay: display
                      };
                    }
                    return r;
                  });
                  this.rooms.set(enriched);
                  this.isLoading.set(false);
                  this.cdr?.markForCheck();
                },
                error: () => {
                  this.rooms.set(rawRooms);
                  this.isLoading.set(false);
                  this.cdr?.markForCheck();
                }
              }));
          } else {
            this.rooms.set(rawRooms);
            this.isLoading.set(false);
            this.cdr?.markForCheck();
          }
        },
        error: () => {
          this.roomLoadFailed.set(true);
          this.isLoading.set(false);
          this.alertService.toastError('Không thể tải danh sách phòng.', 'Lỗi');
          this.cdr?.markForCheck();
        }
      }));
  }

  getRoomCardClasses(room: ExtendedRoomDto): string {
    switch (room.status) {
      case 'Clean':
        return 'border-emerald-300 bg-emerald-50/40 hover:border-emerald-500 hover:bg-emerald-50';
      case 'Occupied':
        if (room.rentalTypeDisplay === 'Hourly' || room.activeReservation?.rentalType === 1) {
          return 'border-sky-300 bg-sky-50/50 hover:border-sky-500 hover:bg-sky-50';
        }
        if (room.rentalTypeDisplay === 'Overnight' || room.activeReservation?.rentalType === 2) {
          return 'border-purple-300 bg-purple-50/50 hover:border-purple-500 hover:bg-purple-50';
        }
        return 'border-blue-300 bg-blue-50/50 hover:border-blue-500 hover:bg-blue-50';
      case 'Dirty':
        return 'border-rose-300 bg-rose-50/40 hover:border-rose-400 hover:bg-rose-50';
      case 'Cleaning':
        return 'border-amber-300 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50';
      case 'OutOfService':
      default:
        return 'border-slate-300 bg-slate-100 hover:border-slate-400';
    }
  }

  getRoomDotClass(room: ExtendedRoomDto): string {
    switch (room.status) {
      case 'Clean': return 'bg-emerald-500';
      case 'Occupied':
        if (room.rentalTypeDisplay === 'Hourly' || room.activeReservation?.rentalType === 1) {
          return 'bg-sky-500';
        }
        if (room.rentalTypeDisplay === 'Overnight' || room.activeReservation?.rentalType === 2) {
          return 'bg-purple-500';
        }
        return 'bg-blue-500';
      case 'Dirty': return 'bg-rose-500';
      case 'Cleaning': return 'bg-amber-500';
      default: return 'bg-slate-400';
    }
  }

  getRoomStatusBadgeTextClass(room: ExtendedRoomDto): string {
    switch (room.status) {
      case 'Clean': return 'text-emerald-700';
      case 'Occupied':
        if (room.rentalTypeDisplay === 'Hourly' || room.activeReservation?.rentalType === 1) {
          return 'text-sky-700';
        }
        if (room.rentalTypeDisplay === 'Overnight' || room.activeReservation?.rentalType === 2) {
          return 'text-purple-700';
        }
        return 'text-blue-700';
      case 'Dirty': return 'text-rose-700';
      case 'Cleaning': return 'text-amber-700';
      default: return 'text-slate-600';
    }
  }

  getRoomRentalOrStatusIcon(room: ExtendedRoomDto): string {
    if (this.isWaiting(room)) return 'pi pi-clock';
    if (room.status === 'Clean') return 'pi pi-check-circle';
    if (room.status === 'Occupied') {
      if (room.rentalTypeDisplay === 'Hourly' || room.activeReservation?.rentalType === 1) {
        return 'pi pi-bolt';
      }
      if (room.rentalTypeDisplay === 'Overnight' || room.activeReservation?.rentalType === 2) {
        return 'pi pi-moon';
      }
      return 'pi pi-calendar';
    }
    if (room.status === 'Dirty') return 'pi pi-exclamation-circle';
    if (room.status === 'Cleaning') return 'pi pi-sync';
    return 'pi pi-ban';
  }

  getRoomRentalOrStatusLabel(room: ExtendedRoomDto): string {
    if (room.status === 'Clean') return this.getRoomStatusLabel(room);
    if (room.status === 'Occupied') {
      if (room.rentalTypeDisplay === 'Hourly' || room.activeReservation?.rentalType === 1) {
        return 'Theo giờ';
      }
      if (room.rentalTypeDisplay === 'Overnight' || room.activeReservation?.rentalType === 2) {
        return 'Qua đêm';
      }
      return 'Theo ngày';
    }
    if (room.status === 'Dirty') return 'Cần dọn';
    if (room.status === 'Cleaning') return 'Đang dọn';
    return 'Bảo trì';
  }

  getRoomStatusLabel(room: ExtendedRoomDto): string {
    if (this.isWaiting(room)) {
      return 'Chờ đến ' + new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit',
      }).format(new Date(room.turnoverEndsAtUtc!));
    }
    return this.statusLabel(room.status);
  }

  private statusLabel(status: RoomStatus): string {
    return status === RoomStatus.Clean ? 'Sẵn sàng' : ROOM_STATUS_LABELS[status] || status;
  }

  getRentalTypeBadgeLabel(type: number): string {
    if (type === 1) return 'Thuê theo giờ';
    if (type === 2) return 'Thuê qua đêm';
    return 'Thuê theo ngày';
  }

  onRoomCardClicked(room: ExtendedRoomDto): void {
    if (this.isReady(room)) {
      this.openQuickWalkinForRoom(room);
    } else if (room.status === 'Dirty') {
      if (this.canUpdateHousekeeping()) {
        this.changeRoomStatus(room, RoomStatus.Cleaning);
      }
    } else if (room.status === 'Cleaning') {
      if (this.canUpdateHousekeeping()) {
        this.changeRoomStatus(room, RoomStatus.Clean);
      }
    } else if (room.status === 'Occupied') {
      const activeRes =
        room.activeReservation ||
        this.allTimelineReservations().find(r => r.roomId === room.id && r.status === 3);
      if (activeRes) {
        this.openFolioModalForReservation(activeRes, room);
        return;
      }
      const guest = room.activeReservation?.guestName || 'Khách đang ở';
      this.alertService.toastInfo(`Đang có khách lưu trú: ${guest}`, `Phòng ${room.roomNumber}`);
    }
  }

  changeRoomStatus(room: ExtendedRoomDto, newStatus: RoomStatus): void {
    if (!this.canUpdateHousekeeping() || this.isLoading() || this.updatingRooms().has(room.id) || this.roomUpdateErrors().has(room.id)) return;

    this.updatingRooms.update(ids => new Set(ids).add(room.id));
    const oldStatus = room.status;
    this.roomService
      .updateRoomStatus(room.id, newStatus, oldStatus)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.updatingRooms.update(ids => {
          const remaining = new Set(ids);
          remaining.delete(room.id);
          return remaining;
        }))
      )
      .subscribe({
        next: () => {
          this.alertService.toastSuccess(`Phòng ${room.roomNumber} chuyển sang: ${this.statusLabel(newStatus)}`, 'Cập nhật trạng thái');
          this.loadData();
          this.cdr?.markForCheck();
        },
        error: (error: { status?: number } | null) => {
          const reason = error?.status === 409
            ? 'Trạng thái đã thay đổi. Làm mới sơ đồ và kiểm tra lại trước khi tiếp tục.'
            : error?.status === 403
              ? 'Bạn không có quyền đổi trạng thái. Liên hệ quản lý ca.'
              : 'Làm mới sơ đồ để kiểm tra trạng thái trước khi thử lại.';
          const message = `Phòng ${room.roomNumber} chưa cập nhật. ${reason}`;
          this.roomUpdateErrors.update(errors => new Map(errors).set(room.id, message));
          this.cdr?.markForCheck();
        }
      });
  }

  openQuickWalkinModal(): void {
    if (!this.authService.activePropertyId()) {
      this.alertService.toastWarning('Vui lòng chọn chi nhánh làm việc trước khi tiếp khách tại quầy.', 'Chế độ Toàn chuỗi');
      this.openContextSelector();
      return;
    }
    const firstClean = this.cleanRoomsList()[0];
    this.walkinForm.reset({
      roomId: firstClean ? firstClean.id : '',
      rentalType: 1,
      hourlyHours: 2,
      checkInDate: this.getTodayVnDate(),
      checkOutDate: this.addDays(this.getTodayVnDate(), 1),
      guestName: '',
      guestPhone: '',
      guestEmail: '',
      numberOfGuests: 2,
      notes: 'Khách tại quầy'
    });
    this.isWalkinModalOpen.set(true);
  }

  openQuickWalkinForRoom(room: ExtendedRoomDto): void {
    if (!this.isReady(room)) return;
    if (!this.authService.activePropertyId()) {
      this.alertService.toastWarning('Vui lòng chọn chi nhánh làm việc trước khi đặt phòng tại quầy.', 'Chế độ Toàn chuỗi');
      this.openContextSelector();
      return;
    }
    this.walkinForm.reset({
      roomId: room.id,
      rentalType: 1,
      hourlyHours: 2,
      checkInDate: this.getTodayVnDate(),
      checkOutDate: this.addDays(this.getTodayVnDate(), 1),
      guestName: '',
      guestPhone: '',
      guestEmail: '',
      numberOfGuests: 2,
      notes: 'Khách tại quầy'
    });
    this.isWalkinModalOpen.set(true);
  }

  closeWalkinModal(): void {
    this.isWalkinModalOpen.set(false);
  }

  onWalkinRoomSelected(): void {
    // Room selected change logic if needed
  }

  setWalkinRentalType(type: number): void {
    this.walkinForm.patchValue({ rentalType: type });
  }

  submitWalkin(): void {
    if (this.walkinForm.invalid) {
      return;
    }

    const propId = this.authService.activePropertyId();
    if (!propId) {
      this.alertService.toastError('Vui lòng chọn chi nhánh làm việc trước khi tiếp nhận khách.', 'Lỗi');
      return;
    }

    this.isSubmittingWalkin.set(true);
    const formVal = this.walkinForm.value;
    const selectedRoom = this.rooms().find(r => r.id === formVal.roomId);
    if (!selectedRoom) {
      this.isSubmittingWalkin.set(false);
      return;
    }

    const now = new Date();
    let startAt = now.toISOString();
    let endAt = new Date(now.getTime() + (formVal.hourlyHours || 2) * 3600000).toISOString();
    let checkInDateStr = formVal.checkInDate;
    let checkOutDateStr = formVal.checkOutDate;

    if (formVal.rentalType === 2) {
      // Overnight: now until tomorrow 12:00
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(12, 0, 0, 0);
      endAt = tomorrow.toISOString();
    } else if (formVal.rentalType === 3) {
      // Daily:
      const outD = new Date(formVal.checkOutDate);
      outD.setHours(12, 0, 0, 0);
      endAt = outD.toISOString();
    }

    const trimmedEmail = typeof formVal.guestEmail === 'string' ? formVal.guestEmail.trim() : '';

    const req: CreateReservationRequest = {
      propertyId: propId,
      roomId: selectedRoom.id,
      rentalType: formVal.rentalType,
      startAtUtc: startAt,
      endAtUtc: endAt,
      checkInDate: checkInDateStr,
      checkOutDate: checkOutDateStr,
      guestName: formVal.guestName,
      guestEmail: trimmedEmail || undefined,
      guestPhone: formVal.guestPhone || undefined,
      numberOfGuests: formVal.numberOfGuests,
      customerNotes: formVal.notes,
      idempotencyKey: crypto.randomUUID(),
      immediateCheckIn: true
    };

    this.reservationService
      .createReservation(req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSubmittingWalkin.set(false);
          this.isWalkinModalOpen.set(false);
          this.alertService.toastSuccess(
            `Đã nhận phòng theo mã ${res.confirmationCode} cho khách ${formVal.guestName} tại phòng ${selectedRoom.roomNumber}.`,
            'Nhận phòng thành công!'
          );
          this.loadData();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          this.isSubmittingWalkin.set(false);
          this.alertService.toastError(
            err?.error?.message || 'Không thể tạo đặt phòng nhận ngay. Vui lòng thử lại.',
            'Lỗi'
          );
          this.cdr?.markForCheck();
        }
      });
  }

  // --- Timeline (Gantt Tape Chart) Methods ---
  prevTimeline(): void {
    this.timelineStartDate.set(this.addDays(this.timelineStartDate(), -this.timelineDaysCount()));
    this.loadTimelineReservations();
  }

  nextTimeline(): void {
    this.timelineStartDate.set(this.addDays(this.timelineStartDate(), this.timelineDaysCount()));
    this.loadTimelineReservations();
  }

  todayTimeline(): void {
    this.timelineStartDate.set(this.getTodayVnDate());
    this.loadTimelineReservations();
  }

  getCellBooking(room: ExtendedRoomDto, dateStr: string): ReservationDto | null {
    const list = this.bookingsByRoom().get(room.id) ?? [];
    const found = list.find(res => {
      // Exclude Cancelled (4) or Rejected (6)
      if (res.status === 4 || res.status === 6) return false;

      if (res.checkInDate && res.checkOutDate) {
        if (res.checkInDate === res.checkOutDate) {
          return dateStr === res.checkInDate;
        }
        return dateStr >= res.checkInDate && dateStr < res.checkOutDate;
      }
      return false;
    });
    return found || null;
  }

  getBookingChipClass(booking: ReservationDto): string {
    switch (booking.status) {
      case 3: // CheckedIn
        return 'bg-emerald-100/90 text-emerald-950 border-emerald-300';
      case 1: // Confirmed
        return 'bg-sky-100/90 text-sky-950 border-sky-300';
      case 5: // Completed / CheckedOut
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-amber-100 text-amber-900 border-amber-300';
    }
  }

  getBookingStatusShort(status: number): string {
    switch (status) {
      case 0: return 'Chờ';
      case 1: return 'Đã xác nhận';
      case 2: return 'Đã thanh toán';
      case 3: return 'Đang ở';
      case 5: return 'Đã trả';
      default: return 'Khác';
    }
  }

  onTimelineBookingClick(booking: ReservationDto, room: ExtendedRoomDto): void {
    this.openFolioModalForReservation(booking, room);
  }

  openQuickWalkinForRoomOnDate(room: ExtendedRoomDto, dateStr: string): void {
    this.walkinForm.reset({
      roomId: room.id,
      rentalType: 3, // Daily by default on timeline
      hourlyHours: 2,
      checkInDate: dateStr,
      checkOutDate: this.addDays(dateStr, 1),
      guestName: '',
      guestPhone: '',
      guestEmail: '',
      numberOfGuests: 2,
      notes: 'Đặt phòng từ lịch phòng'
    });
    this.isWalkinModalOpen.set(true);
  }

  // --- Folio & Minibar Methods ---
  openFolioModalForRoom(room: ExtendedRoomDto): void {
    const propId = this.authService.activePropertyId();
    if (!propId) {
      this.alertService.toastError('Vui lòng chọn chi nhánh khách sạn trước.', 'Lỗi');
      return;
    }

    let activeRes = room.activeReservation;
    if (!activeRes) {
      activeRes = this.allTimelineReservations().find(r => r.roomId === room.id && r.status === 3);
    }

    if (!activeRes) {
      this.alertService.toastInfo(`Phòng ${room.roomNumber} chưa có đặt phòng đang lưu trú để ghi nhận Minibar.`, 'Thông báo');
      return;
    }
    this.openFolioModalForReservation(activeRes, room);
  }

  openFolioModalForReservation(res: ReservationDto, room?: ExtendedRoomDto): void {
    const propId = this.authService.activePropertyId();
    if (!propId) return;

    if (res.propertyId !== propId) return;
    this.currentFolio.set(null);
    this.catalog.load();
    this.activeFolioReservation.set(res);
    const matchedRoom = room || this.rooms().find(r => r.id === res.roomId) || null;
    this.selectedFolioRoom.set(matchedRoom);
    this.customItemName.set('');
    this.customItemPrice.set(null);
    this.isFolioModalOpen.set(true);

    this.paymentService
      .getFolio(res.id, propId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (folio) => {
          if (this.activeFolioReservation()?.id !== res.id || this.authService.activePropertyId() !== propId) return;
          this.currentFolio.set(folio);
          this.cdr?.markForCheck();
        },
        error: () => {
          this.alertService.toastError('Không thể tải chi tiết hóa đơn.', 'Lỗi');
          this.cdr?.markForCheck();
        }
      });
  }

  closeFolioModal(): void {
    this.isFolioModalOpen.set(false);
    this.selectedFolioRoom.set(null);
    this.activeFolioReservation.set(null);
    this.currentFolio.set(null);
  }

  getReservationQueryParams(res: ReservationDto): { search: string; code?: string; reservationId?: string } {
    const searchTerm = res.confirmationCode || res.roomNumber || this.selectedFolioRoom()?.roomNumber || '';
    return {
      search: searchTerm,
      ...(res.confirmationCode ? { code: res.confirmationCode } : {}),
      ...(res.id ? { reservationId: res.id } : {})
    };
  }

  getReservationSearchUrl(res: ReservationDto): string {
    const params = this.getReservationQueryParams(res);
    const searchParams = new URLSearchParams();
    if (params.search) searchParams.set('search', params.search);
    if (params.code) searchParams.set('code', params.code);
    if (params.reservationId) searchParams.set('reservationId', params.reservationId);
    const qs = searchParams.toString();
    return qs ? `/reservations?${qs}` : '/reservations';
  }

  navigateToReservation(event: Event, res: ReservationDto): void {
    event.preventDefault();
    const queryParams = this.getReservationQueryParams(res);
    this.closeFolioModal();
    if (this.router) {
      void this.router.navigate(['/reservations'], { queryParams });
    } else if (typeof window !== 'undefined') {
      window.location.assign(this.getReservationSearchUrl(res));
    }
  }

  navigateToPrintInvoice(event: Event, reservationId: string): void {
    event.preventDefault();
    if (!reservationId) return;
    this.closeFolioModal();
    if (this.invoicePrintModal) {
      this.invoicePrintModal.open(reservationId);
    } else if (this.router) {
      void this.router.navigate(['/print/invoice', reservationId]);
    }
  }

  addQuickMinibarItem(item: ServiceCatalogItem): void {
    const res = this.activeFolioReservation();
    const propId = this.authService.activePropertyId();
    if (!res || !propId || res.propertyId !== propId || !this.catalog.items().includes(item) || this.isAddingFolioItem()) return;

    this.isAddingFolioItem.set(true);
    const req: AddFolioItemRequest = {
      propertyId: propId,
      itemCode: item.code,
      description: item.name,
      quantity: 1,
      unitPrice: item.unitPrice,
      category: item.category
    };

    this.reservationService
      .addFolioItem(res.id, req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedFolio) => {
          this.isAddingFolioItem.set(false);
          if (this.activeFolioReservation()?.id !== res.id || this.authService.activePropertyId() !== propId) return;
          this.currentFolio.set(updatedFolio);
          this.alertService.toastSuccess(
            `Đã thêm "${item.name}" (${this.vndPipe.transform(item.unitPrice)}) vào hóa đơn phòng ${this.selectedFolioRoom()?.roomNumber || ''}.`,
            'Thêm phụ phí thành công!'
          );
          this.catalog.load();
          this.loadTimelineReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          this.isAddingFolioItem.set(false);
          const msg = err?.error?.message || 'Không thể thêm khoản phí vào hóa đơn.';
          this.alertService.toastError(msg, 'Lỗi');
          this.cdr?.markForCheck();
        }
      });
  }

  submitCustomFolioItem(): void {
    if (!this.catalog.canEnterFee() || this.isAddingFolioItem()) return;
    const res = this.activeFolioReservation();
    const propId = this.authService.activePropertyId();
    const name = this.customItemName().trim();
    const price = this.customItemPrice();

    if (!res || !propId || !name || !price || price <= 0) {
      this.alertService.toastError('Vui lòng nhập tên khoản phí và giá hợp lệ.', 'Thông báo');
      return;
    }

    this.isAddingFolioItem.set(true);
    const req: AddFolioItemRequest = {
      propertyId: propId,
      itemCode: 'CUSTOM-INCIDENTAL',
      description: name,
      quantity: 1,
      unitPrice: price,
      category: this.customItemCategory()
    };

    this.reservationService
      .addFolioItem(res.id, req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedFolio) => {
          this.isAddingFolioItem.set(false);
          if (this.activeFolioReservation()?.id !== res.id || this.authService.activePropertyId() !== propId) return;
          this.currentFolio.set(updatedFolio);
          this.customItemName.set('');
          this.customItemPrice.set(null);
          this.alertService.toastSuccess(
            `Đã thêm "${name}" (${this.vndPipe.transform(price)}) vào hóa đơn.`,
            'Thêm thành công!'
          );
          this.catalog.load();
          this.loadTimelineReservations();
          this.cdr?.markForCheck();
        },
        error: (err) => {
          this.isAddingFolioItem.set(false);
          const msg = err?.error?.message || 'Không thể thêm khoản phí tùy chỉnh.';
          this.alertService.toastError(msg, 'Lỗi');
          this.cdr?.markForCheck();
        }
      });
  }

  setTimelineDays(days: 7 | 14): void {
    if (this.timelineDaysCount() === days) return;
    this.timelineDaysCount.set(days);
    this.loadTimelineReservations();
  }

  loadTimelineReservations(): void {
    this.timelineRequest?.unsubscribe();
    this.allTimelineReservations.set([]);
    this.timelineState.set('idle');
    const propertyId = this.authService.activePropertyId();
    if (!propertyId) return;

    const from = this.timelineStartDate();
    const to = this.addDays(from, this.timelineDaysCount() - 1);
    this.timelineState.set('loading');
    this.timelineRequest = this.reservationService.getTimelineReservations(propertyId, from, to)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: reservations => {
          if (this.authService.activePropertyId() !== propertyId) return;
          this.allTimelineReservations.set(reservations);
          this.timelineState.set('ready');
          this.cdr?.markForCheck();
        },
        error: () => this.timelineState.set('error')
      });
  }

  private getTodayVnDate(): string {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const vnDate = new Date(utc + (7 * 3600000));
    const y = vnDate.getFullYear();
    const m = String(vnDate.getMonth() + 1).padStart(2, '0');
    const d = String(vnDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private addDays(dateStr: string, days: number): string {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // --- Physical Room CRUD Methods ---
  openCreateRoomModal(): void {
    if (!this.authService.activePropertyId()) {
      this.alertService.toastWarning('Vui lòng chọn chi nhánh làm việc trước khi thêm phòng mới.', 'Chế độ Toàn chuỗi');
      this.openContextSelector();
      return;
    }
    this.editingRoom.set(null);
    const defaultRt = this.roomTypes()[0]?.id || '';
    this.roomCrudForm.reset({
      roomNumber: '',
      floor: 1,
      roomTypeId: defaultRt,
      notes: '',
      isActive: true
    });
    this.isRoomCrudModalOpen.set(true);
  }

  openEditRoomModal(room: ExtendedRoomDto): void {
    this.editingRoom.set(room);
    this.roomCrudForm.reset({
      roomNumber: room.roomNumber,
      floor: room.floor,
      roomTypeId: room.roomTypeId,
      notes: room.notes || '',
      isActive: room.isActive ?? true
    });
    this.isRoomCrudModalOpen.set(true);
  }

  closeRoomCrudModal(): void {
    this.isRoomCrudModalOpen.set(false);
    this.editingRoom.set(null);
  }

  protected showRoomError(field: 'roomNumber' | 'floor' | 'notes'): boolean {
    const control = this.roomCrudForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submitRoomCrud(): void {
    if (this.roomCrudForm.invalid || this.isSubmittingRoomCrud()) return;

    const val = this.roomCrudForm.getRawValue();
    this.isSubmittingRoomCrud.set(true);
    const editing = this.editingRoom();

    if (editing) {
      const req: UpdateRoomRequest = {
        roomNumber: String(val.roomNumber || '').trim(),
        floor: Number(val.floor),
        roomTypeId: String(val.roomTypeId),
        notes: val.notes ? String(val.notes).trim() : undefined,
        isActive: Boolean(val.isActive)
      };
      this.roomService
        .updateRoom(editing.id, req)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSubmittingRoomCrud.set(false);
            this.closeRoomCrudModal();
            this.alertService.toastSuccess(`Đã cập nhật thông tin phòng ${req.roomNumber}.`, 'Thành công');
            this.loadData();
            this.cdr?.markForCheck();
          },
          error: err => {
            this.isSubmittingRoomCrud.set(false);
            this.alertService.toastError(err?.error?.message || 'Không thể cập nhật thông tin phòng.', 'Lỗi');
            this.cdr?.markForCheck();
          }
        });
    } else {
      const req: CreateRoomRequest = {
        roomNumber: String(val.roomNumber || '').trim(),
        floor: Number(val.floor),
        roomTypeId: String(val.roomTypeId),
        notes: val.notes ? String(val.notes).trim() : undefined
      };
      this.roomService
        .createRoom(req)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSubmittingRoomCrud.set(false);
            this.closeRoomCrudModal();
            this.alertService.toastSuccess(`Đã thêm phòng ${req.roomNumber} (Tầng ${req.floor}) vào sơ đồ.`, 'Thành công');
            this.loadData();
            this.cdr?.markForCheck();
          },
          error: err => {
            this.isSubmittingRoomCrud.set(false);
            this.alertService.toastError(err?.error?.message || 'Không thể thêm phòng mới. Kiểm tra trùng số phòng.', 'Lỗi');
            this.cdr?.markForCheck();
          }
        });
    }
  }

  confirmDeleteRoom(room: ExtendedRoomDto): void {
    this.isRoomCrudModalOpen.set(false);
    this.deletingRoom.set(room);
  }

  executeDeleteRoom(): void {
    const target = this.deletingRoom();
    if (!target || this.isSubmittingRoomCrud()) return;

    this.isSubmittingRoomCrud.set(true);
    this.roomService
      .deleteRoom(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmittingRoomCrud.set(false);
          this.deletingRoom.set(null);
          this.alertService.toastSuccess(`Đã xóa phòng ${target.roomNumber} khỏi sơ đồ chi nhánh.`, 'Đã xóa');
          this.loadData();
          this.cdr?.markForCheck();
        },
        error: err => {
          this.isSubmittingRoomCrud.set(false);
          this.alertService.toastError(err?.error?.message || 'Không thể xóa phòng này (có thể phòng đã phát sinh lịch sử đặt phòng).', 'Lỗi');
          this.cdr?.markForCheck();
        }
      });
  }
}
