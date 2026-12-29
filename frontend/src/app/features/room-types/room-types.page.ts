import { Subscription } from 'rxjs';
import { loadAllPages } from '../../core/utils/load-all-pages';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { LocalListService, listText } from '../../core/services/list-query.service';
import {
  Component,
  OnInit,
  OnDestroy,
  DestroyRef,
  ChangeDetectorRef,
  inject,
  signal,
  computed,
  effect,
  untracked,
  ChangeDetectionStrategy,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RoomTypeService } from '../../core/services/room-type.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { RoomTypeDto, CreateRoomTypeRequest, UpdateRoomTypeRequest } from '../../core/models/room-type.model';
import {
  PageHeaderComponent,
  StatCardComponent,
  DialogActionsComponent,
  EmptyStateComponent,
  LoadingSpinnerComponent,
  VndCurrencyPipe
} from '../../shared';
import { ContextSelectorDialogComponent } from '../auth/context-selector/context-selector.dialog';
import { RoomPhotoDirective } from './room-photo.directive';
import { TranslatePipe } from '../../core/i18n';

interface RoomTypeWithProperty extends RoomTypeDto {
  propertyId?: string;
  propertyName?: string | null;
}

interface RoomPhotoDraft {
  url: string;
  file?: File;
  failed?: boolean;
}

interface PresetRoomImage {
  readonly label: string;
  readonly url: string;
}

/**
 * Màn hình Quản lý Loại phòng (Room Types Catalog)
 * - Kết nối trực tiếp tới Backend API: GET / POST / PUT / DELETE /api/room-types
 * - Hỗ trợ tìm kiếm, chuyển chế độ xem Lưới Thẻ (Cards) & Bảng (Table)
 * - Thêm mới, chỉnh sửa cấu hình hạng phòng (Mã, Tên, Giá cơ bản, Sức chứa, Loại giường, Diện tích m², Ảnh đại diện)
 * - Bảo vệ toàn vẹn dữ liệu: Không cho phép xóa hạng phòng đang có phòng vật lý gán vào (roomCount > 0)
 */
@Component({
  selector: 'app-room-types',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RoomPhotoDirective,
    ListSortHeaderComponent,
    PaginationComponent,
    ListControlsComponent,
    CommonModule,
    A11yModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatCardComponent,
    DialogActionsComponent,
    EmptyStateComponent,
    LoadingSpinnerComponent,
    ContextSelectorDialogComponent,
    VndCurrencyPipe,
    TranslatePipe
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-6 pb-12">
      <!-- 1. PAGE HEADER -->
      <app-page-header
        [title]="'roomTypes.title' | t"
        [subtitle]="'roomTypes.subtitle' | t"
      >
        <div class="flex items-center gap-2.5 flex-wrap">
          <!-- View Mode Switcher -->
          <div role="group" [attr.aria-label]="'roomTypes.viewModeAria' | t" class="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              (click)="viewMode.set('grid')"
              [attr.aria-pressed]="viewMode() === 'grid'"
              [ngClass]="viewMode() === 'grid' ? 'bg-white shadow-2xs text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'"
              class="min-h-11 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <i class="pi pi-th-large text-xs"></i>
              <span>{{ 'roomTypes.viewMode.grid' | t }}</span>
            </button>
            <button
              type="button"
              (click)="viewMode.set('table')"
              [attr.aria-pressed]="viewMode() === 'table'"
              [ngClass]="viewMode() === 'table' ? 'bg-white shadow-2xs text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'"
              class="min-h-11 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <i class="pi pi-list text-xs"></i>
              <span>{{ 'roomTypes.viewMode.table' | t }}</span>
            </button>
          </div>

          <a
            routerLink="/rates"
            class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm shadow-2xs transition-colors"
          >
            <i class="pi pi-dollar text-xs text-emerald-600"></i>
            <span>{{ 'roomTypes.ratesLink' | t }}</span>
          </a>

          @if (canCreate()) {
            <button
              type="button"
              (click)="openCreateModal()"
              class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
            >
              <i class="pi pi-plus text-xs"></i>
              <span>{{ 'roomTypes.addButton' | t }}</span>
            </button>
          }
        </div>
      </app-page-header>

      <!-- Chain HQ Banner -->
      @if (!authService.activePropertyId()) {
        <div class="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-2.5 text-xs text-indigo-950">
            <i class="pi pi-building text-indigo-600 text-base mt-0.5 shrink-0"></i>
            <div>
              <div class="font-bold">{{ 'roomTypes.hqBanner.title' | t }}</div>
              <p class="text-indigo-800/90 mt-0.5">
                {{ 'roomTypes.hqBanner.description' | t }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="openContextSelector()"
            class="min-h-11 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
          >
            <i class="pi pi-building text-xs"></i>
            <span>{{ 'roomTypes.hqBanner.selectBranch' | t }}</span>
          </button>
        </div>
      }

      <!-- 2. KPI SUMMARY STRIP -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <app-stat-card
          [title]="'roomTypes.kpi.totalTypes' | t"
          [value]="roomTypes().length"
          [subtitle]="'roomTypes.kpi.totalTypesSub' | t"
          variant="emerald"
        >
          <i icon class="pi pi-tags text-lg"></i>
        </app-stat-card>
        <app-stat-card
          [title]="'roomTypes.kpi.totalRooms' | t"
          [value]="totalPhysicalRooms()"
          [subtitle]="'roomTypes.kpi.totalRoomsSub' | t"
          variant="indigo"
        >
          <i icon class="pi pi-building text-lg"></i>
        </app-stat-card>
        <app-stat-card
          title="Giá niêm yết TB / Đêm"
          [value]="averageBasePrice() | vndCurrency"
          subtitle="Trung bình các hạng phòng"
          variant="amber"
        >
          <i icon class="pi pi-wallet text-lg"></i>
        </app-stat-card>
        <app-stat-card
          title="Sức chứa lớn nhất"
          [value]="maxCapacity() + ' khách'"
          subtitle="Hạng phòng lớn nhất"
          variant="slate"
        >
          <i icon class="pi pi-users text-lg"></i>
        </app-stat-card>
      </div>

      <!-- 3. SEARCH & FILTER BAR -->
      <div class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-md">
          <i class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" aria-hidden="true"></i>
          <label for="room-type-search" class="sr-only">Tìm theo tên, mã hoặc mô tả hạng phòng</label>
          <input
            id="room-type-search"
            type="search"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            (keyup.enter)="typeList.page.set(1)"
            placeholder="Tìm theo tên, mã hoặc mô tả hạng phòng"
            class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 transition-all"
          />
        </div>

        <div class="flex items-center gap-2">
          <span class="text-xs text-slate-500 font-medium">
            Hiển thị <strong class="text-slate-800 font-mono tabular-nums">{{ filteredRoomTypes().length }}</strong> / <span class="tabular-nums">{{ roomTypes().length }}</span> hạng phòng
          </span>
          <button
            type="button"
            (click)="loadRoomTypes()"
            [disabled]="loading()"
            class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <i class="pi pi-refresh text-xs text-emerald-600" [class.pi-spin]="loading()"></i>
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      <!-- 4. ERROR BANNER -->
      @if (errorMessage()) {
        <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <i class="pi pi-exclamation-triangle text-rose-600 text-base"></i>
            <span>{{ errorMessage() }}</span>
          </div>
          <button
            type="button"
            (click)="loadRoomTypes()"
            class="min-h-11 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      }

      <!-- 5. MAIN CONTENT -->
      <app-list-controls [list]="typeList" />
      @if (loading()) {
        <div class="py-16 flex flex-col items-center justify-center">
          <app-loading-spinner size="lg" message="Đang tải danh mục loại phòng của chi nhánh..." />
        </div>
      } @else if (!filteredRoomTypes().length && searchQuery().trim()) {
        <app-empty-state iconClass="pi pi-search" title="Không có hạng phòng phù hợp"
          description="Thử từ khóa khác hoặc xóa bộ lọc để xem tất cả hạng phòng."
          actionLabel="Xóa bộ lọc" (actionClick)="searchQuery.set('')" />
      } @else if (filteredRoomTypes().length === 0) {
        <div class="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-2xs">
          <app-empty-state
            iconClass="pi pi-tags"
            title="Chưa có loại phòng nào phù hợp"
            description="Hãy tạo loại phòng đầu tiên (Standard, Superior, Deluxe, Suite...) để bắt đầu thiết lập sơ đồ phòng và bảng giá."
          />
          @if (canCreate()) {
            <div class="mt-4 flex justify-center">
              <button
                type="button"
                (click)="openCreateModal()"
                class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-sm transition-colors cursor-pointer"
              >
                <i class="pi pi-plus text-xs"></i>
                <span>Tạo loại phòng đầu tiên</span>
              </button>
            </div>
          }
        </div>
      } @else if (viewMode() === 'grid') {
        <!-- CARD GRID VIEW -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (rt of typeList.rows(); track rt.id) {
            <div class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group">
              <div>
                <!-- Room Type Preview Banner -->
                <div class="relative h-44 bg-slate-800 overflow-hidden border-b border-slate-100">
                  @if (rt.imageUrl?.trim(); as imageUrl) {
                    <img
                      #roomImage
                      [roomPhotoSrc]="imageUrl"
                      [alt]="rt.name"
                      width="400"
                      height="176"
                      loading="lazy"
                      class="peer w-full h-full object-cover"
                      (error)="roomImage.hidden = true"
                      (load)="roomImage.hidden = false"
                    />
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent"></div>
                    <span class="absolute inset-0 hidden peer-[[hidden]]:grid place-items-center text-sm text-white">Không tải được ảnh</span>
                  } @else {
                    <span class="absolute inset-0 grid place-items-center text-sm text-white">Chưa có ảnh</span>
                  }

                  <!-- Code Badge Top Left -->
                  <div class="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap pr-3">
                    <span class="px-2.5 py-1 rounded-lg bg-slate-900/85 backdrop-blur-xs text-white font-mono font-bold text-xs border border-white/15">
                      {{ rt.code }}
                    </span>
                    <span class="px-2.5 py-1 rounded-lg bg-emerald-800/90 backdrop-blur-xs text-white font-bold text-xs shadow-xs">
                      {{ rt.roomCount }} phòng
                    </span>
                    @if (!authService.activePropertyId() && getPropertyName(rt); as propName) {
                      <span class="px-2.5 py-1 rounded-lg bg-indigo-600/90 backdrop-blur-xs text-white font-semibold text-[11px] shadow-xs inline-flex items-center gap-1">
                        <i class="pi pi-building text-[10px]"></i>
                        <span>{{ propName }}</span>
                      </span>
                    }
                  </div>

                  <!-- Price Bottom Left -->
                  <div class="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                    <div>
                      <h3 class="text-base font-bold leading-snug drop-shadow-xs">{{ rt.name }}</h3>
                      <div class="text-[11px] text-slate-200 flex items-center gap-2 mt-0.5">
                        <span><i class="pi pi-users text-[10px] mr-1"></i>Tối đa {{ rt.maxOccupancy }} khách</span>
                        @if (rt.squareMeters) {
                          <span>• {{ rt.squareMeters }}m²</span>
                        }
                      </div>
                    </div>
                    <div class="text-right">
                      <span class="block text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Giá cơ bản</span>
                      <span class="text-lg font-extrabold font-mono text-white tabular-nums">{{ rt.basePrice | vndCurrency }}</span>
                    </div>
                  </div>
                </div>

                <!-- Card Details Body -->
                <div class="p-4 space-y-3">
                  <div class="flex items-center flex-wrap gap-2 text-xs text-slate-600">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      <i class="pi pi-inbox text-emerald-600 text-xs"></i>
                      <span>{{ rt.bedType || '1 Giường Đôi King' }}</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium tabular-nums">
                      <i class="pi pi-arrows-alt text-indigo-600 text-xs"></i>
                      <span>{{ rt.squareMeters || 28 }} m²</span>
                    </span>
                  </div>

                  <p class="text-xs text-slate-500 line-clamp-2 min-h-[32px]">
                    {{ rt.description || 'Hạng phòng tiêu chuẩn đầy đủ tiện nghi cao cấp: điều hòa, Smart TV, minibar, phòng tắm riêng.' }}
                  </p>
                </div>
              </div>

              <!-- Card Footer Actions -->
              <div class="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                <a
                  routerLink="/rooms"
                  class="min-h-11 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 tabular-nums"
                >
                  <span>Xem {{ rt.roomCount }} phòng</span>
                  <i class="pi pi-arrow-right text-[10px]"></i>
                </a>

                <div class="flex items-center gap-1.5">
                  @if (canUpdate()) {
                    <button
                      type="button"
                      (click)="openEditModal(rt)"
                      [attr.aria-label]="'Chỉnh sửa hạng phòng ' + rt.name"
                      class="min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                      title="Chỉnh sửa hạng phòng"
                    >
                      <i class="pi pi-pencil text-[11px] text-emerald-600"></i>
                      <span>Sửa</span>
                    </button>
                  }
                  @if (canDelete()) {
                    <button
                      type="button"
                      (click)="confirmDelete(rt)"
                      [attr.aria-label]="'Xóa hạng phòng ' + rt.name"
                      class="min-h-11 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                      title="Xóa hạng phòng"
                    >
                      <i class="pi pi-trash text-[11px]"></i>
                      <span>Xóa</span>
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- TABLE VIEW -->
        <div class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
          <!-- Mobile Stacked Cards (<768px) -->
          <div class="md:hidden divide-y divide-slate-100" data-testid="room-types-mobile-cards">
            @for (rt of typeList.rows(); track rt.id) {
              <article class="p-4 space-y-3 text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0 space-y-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-bold text-xs border border-slate-200">
                        {{ rt.code }}
                      </span>
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                        {{ rt.roomCount }} phòng
                      </span>
                    </div>
                    <div class="font-bold text-slate-900 text-sm">{{ rt.name }}</div>
                    @if (!authService.activePropertyId() && getPropertyName(rt); as propName) {
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-xs font-semibold">
                        <i class="pi pi-building text-xs" aria-hidden="true"></i>
                        <span>{{ propName }}</span>
                      </span>
                    }
                  </div>
                  <div class="text-right shrink-0">
                    <span class="block text-xs text-slate-500">Giá cơ bản</span>
                    <span class="font-mono font-bold text-emerald-700 text-sm tabular-nums">
                      {{ rt.basePrice | vndCurrency }}
                    </span>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-2 tabular-nums">
                  <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span class="text-slate-500 block">Giường &amp; Diện tích</span>
                    <strong class="text-slate-800 block truncate">{{ rt.bedType || '1 Giường Đôi King' }}</strong>
                    <span class="text-slate-500 font-mono">{{ rt.squareMeters || 28 }} m²</span>
                  </div>
                  <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span class="text-slate-500 block">Sức chứa tối đa</span>
                    <strong class="font-mono text-slate-800">{{ rt.maxOccupancy }} người</strong>
                  </div>
                </div>

                @if (rt.description) {
                  <p class="text-xs text-slate-600 line-clamp-2">{{ rt.description }}</p>
                }

                @if (canUpdate() || canDelete()) {
                  <div class="flex items-center justify-end gap-2 pt-1">
                    @if (canUpdate()) {
                      <button
                        type="button"
                        (click)="openEditModal(rt)"
                        [attr.aria-label]="'Chỉnh sửa hạng phòng ' + rt.name"
                        class="min-h-11 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <i class="pi pi-pencil text-xs text-emerald-600" aria-hidden="true"></i>
                        <span>Sửa</span>
                      </button>
                    }
                    @if (canDelete()) {
                      <button
                        type="button"
                        (click)="confirmDelete(rt)"
                        [attr.aria-label]="'Xóa hạng phòng ' + rt.name"
                        class="min-h-11 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <i class="pi pi-trash text-xs" aria-hidden="true"></i>
                        <span>Xóa</span>
                      </button>
                    }
                  </div>
                }
              </article>
            }
          </div>

          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th [appListSort]="typeList" field="code" class="py-0 px-4">Mã</th>
                  <th [appListSort]="typeList" field="name" class="py-0 px-4">Tên hạng phòng</th>
                  <th class="py-3.5 px-4">Loại giường & Diện tích</th>
                  <th [appListSort]="typeList" field="maxOccupancy" class="py-0 px-4 text-center">Sức chứa</th>
                  <th [appListSort]="typeList" field="basePrice" class="py-0 px-4 text-right">Giá cơ bản / Đêm</th>
                  <th [appListSort]="typeList" field="roomCount" class="py-0 px-4 text-center">Số phòng</th>
                  <th class="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (rt of typeList.rows(); track rt.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="py-3.5 px-4">
                      <span class="px-2 py-1 rounded-md bg-slate-100 text-slate-800 font-mono font-bold text-xs border border-slate-200">
                        {{ rt.code }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4">
                      <div class="font-bold text-slate-900 text-sm">{{ rt.name }}</div>
                      @if (!authService.activePropertyId() && getPropertyName(rt); as propName) {
                        <span class="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-semibold">
                          <i class="pi pi-building text-[9px]"></i>
                          <span>{{ propName }}</span>
                        </span>
                      }
                      @if (rt.description) {
                        <div class="text-[11px] text-slate-500 truncate max-w-xs">{{ rt.description }}</div>
                      }
                    </td>
                    <td class="py-3.5 px-4 text-slate-700">
                      <div class="font-medium">{{ rt.bedType || '1 Giường Đôi King' }}</div>
                      <div class="text-[11px] text-slate-600 font-mono tabular-nums">{{ rt.squareMeters || 28 }} m²</div>
                    </td>
                    <td class="py-3.5 px-4 text-center font-mono font-semibold text-slate-800 tabular-nums">
                      {{ rt.maxOccupancy }} người
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 text-sm tabular-nums">
                      {{ rt.basePrice | vndCurrency }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                        {{ rt.roomCount }} phòng
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        @if (canUpdate()) {
                          <button
                            type="button"
                            (click)="openEditModal(rt)"
                            [attr.aria-label]="'Chỉnh sửa hạng phòng ' + rt.name"
                            class="min-h-11 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                          >
                            <i class="pi pi-pencil text-xs text-emerald-600 mr-1"></i>Sửa
                          </button>
                        }
                        @if (canDelete()) {
                          <button
                            type="button"
                            (click)="confirmDelete(rt)"
                            [attr.aria-label]="'Xóa hạng phòng ' + rt.name"
                            class="min-h-11 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors cursor-pointer"
                          >
                            <i class="pi pi-trash text-xs mr-1"></i>Xóa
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
      }
      <app-pagination [page]="typeList.current()" [pageSize]="typeList.pageSize()" [totalCount]="typeList.count()"
          (pageChange)="typeList.page.set($event)" (pageSizeChange)="typeList.resize($event)" />
    </div>

    <!-- 6. MODAL THÊM / SỬA LOẠI PHÒNG -->
    @if (isModalOpen()) {
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="editingRoomType() ? 'Chỉnh sửa Loại phòng' : 'Thêm Loại phòng mới'"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="closeModal()"
        class="fixed inset-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
        (click)="closeModal()"
      >
        <div
          (click)="$event.stopPropagation()"
          class="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-150"
        >
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                <i class="pi pi-tags text-base"></i>
              </div>
              <div>
                <h2 class="text-base sm:text-lg font-bold text-slate-900">
                  {{ editingRoomType() ? 'Chỉnh sửa Loại phòng' : 'Thêm Loại phòng mới' }}
                </h2>
                <p class="text-xs text-slate-500">
                  Cấu hình thông tin hạng phòng, sức chứa và mức giá cơ bản niêm yết
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeModal()"
              [disabled]="isSubmitting()"
              aria-label="Đóng hộp thoại loại phòng"
              class="min-h-11 min-w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <i class="pi pi-times text-sm"></i>
            </button>
          </div>

          <form [formGroup]="roomTypeForm" (ngSubmit)="submitRoomType()" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <!-- Mã hạng phòng -->
              <div class="space-y-1.5">
                <label for="room-type-code" class="block text-xs font-bold text-slate-700">
                  Mã hạng phòng <span class="text-rose-500">*</span>
                </label>
                @let codeInvalid = showError('code');
                <input
                  id="room-type-code"
                  [attr.aria-invalid]="codeInvalid"
                  [attr.aria-describedby]="codeInvalid ? 'room-type-code-error' : null"
                  type="text"
                  formControlName="code"
                  placeholder="VD: DLX, SUP, STD"
                  class="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono uppercase focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
                />
                @if (codeInvalid) {
                  <p id="room-type-code-error" role="alert" class="text-xs text-rose-700">Dùng tối đa 20 ký tự gồm chữ cái A–Z, số và dấu gạch dưới. Có thể nối các nhóm bằng dấu gạch nối.</p>
                }
              </div>

              <!-- Tên hạng phòng -->
              <div class="sm:col-span-2 space-y-1.5">
                <label for="room-type-name" class="block text-xs font-bold text-slate-700">
                  Tên hạng phòng <span class="text-rose-500">*</span>
                </label>
                @let nameInvalid = showError('name');
                <input
                  id="room-type-name"
                  [attr.aria-invalid]="nameInvalid"
                  [attr.aria-describedby]="nameInvalid ? 'room-type-name-error' : null"
                  type="text"
                  formControlName="name"
                  placeholder="VD: Deluxe Double Hướng Biển"
                  class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
                />
                @if (nameInvalid) {
                  <p id="room-type-name-error" role="alert" class="text-xs text-rose-700">Nhập tên hạng phòng từ 1 đến 100 ký tự.</p>
                }
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <!-- Giá cơ bản -->
              <div class="space-y-1.5">
                <label for="room-type-base-price" class="block text-xs font-bold text-slate-700">
                  Giá cơ bản / Đêm (VND) <span class="text-rose-500">*</span>
                </label>
                <input
                  id="room-type-base-price"
                  type="number"
                  min="50000"
                  step="50000"
                  formControlName="basePrice"
                  placeholder="850000"
                  class="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono font-bold text-emerald-700 focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
                />
              </div>

              <!-- Sức chứa tối đa -->
              <div class="space-y-1.5">
                <label for="room-type-max-occupancy" class="block text-xs font-bold text-slate-700">
                  Sức chứa tối đa (khách) <span class="text-rose-500">*</span>
                </label>
                @let occupancyInvalid = showError('maxOccupancy');
                <input
                  id="room-type-max-occupancy"
                  [attr.aria-invalid]="occupancyInvalid"
                  [attr.aria-describedby]="occupancyInvalid ? 'room-type-max-occupancy-error' : null"
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  formControlName="maxOccupancy"
                  class="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
                />
                @if (occupancyInvalid) {
                  <p id="room-type-max-occupancy-error" role="alert" class="text-xs text-rose-700">Nhập số khách là số nguyên từ 1 đến 20.</p>
                }
              </div>

              <!-- Diện tích -->
              <div class="space-y-1.5">
                <label for="room-type-square-meters" class="block text-xs font-bold text-slate-700">
                  Diện tích (m²)
                </label>
                <input
                  id="room-type-square-meters"
                  type="number"
                  min="10"
                  max="500"
                  formControlName="squareMeters"
                  placeholder="32"
                  class="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
                />
              </div>
            </div>

            <!-- Cấu hình Giường -->
            <div class="space-y-1.5">
              <label for="room-type-bed-type" class="block text-xs font-bold text-slate-700">Loại giường tiêu chuẩn</label>
              <div class="flex flex-wrap gap-1.5 mb-1.5">
                @for (preset of bedTypePresets; track preset) {
                  <button
                    type="button"
                    (click)="roomTypeForm.patchValue({ bedType: preset })"
                    [attr.aria-pressed]="roomTypeForm.get('bedType')?.value === preset"
                    [ngClass]="roomTypeForm.get('bedType')?.value === preset ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
                    class="min-h-11 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    {{ preset }}
                  </button>
                }
              </div>
              @let bedTypeInvalid = showError('bedType');
              <input
                id="room-type-bed-type"
                [attr.aria-invalid]="bedTypeInvalid"
                [attr.aria-describedby]="bedTypeInvalid ? 'room-type-bed-type-error' : null"
                type="text"
                formControlName="bedType"
                placeholder="VD: 1 Giường Đôi King (1m8 x 2m)"
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
              />
              @if (bedTypeInvalid) {
                <p id="room-type-bed-type-error" role="alert" class="text-xs text-rose-700">Loại giường tối đa 50 ký tự.</p>
              }
            </div>

            <fieldset [disabled]="isSubmitting()" class="space-y-3 min-w-0" data-testid="room-gallery-editor">
              <legend class="w-full flex justify-between items-center text-sm font-bold text-slate-800">
                Ảnh hạng phòng
                <span class="text-xs font-semibold text-slate-600" aria-live="polite">{{ photos().length }} / 5 ảnh</span>
              </legend>
              <p class="text-xs leading-5 text-slate-600">Ảnh đầu tiên là ảnh bìa. Chọn tối đa 5 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 4 MB.</p>
              @if (photos().length) {
                <ol class="space-y-2">
                  @for (photo of photos(); track photo.url; let i = $index) {
                    <li class="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 p-2" [class.border-emerald-500]="i === 0">
                      <div class="flex items-center gap-3 grow min-w-0 basis-36">
                        <img [roomPhotoSrc]="photo.url" [alt]="'Ảnh hạng phòng ' + (i + 1)" width="84" height="56"
                          [hidden]="!!photo.failed" (error)="markBroken(photo)"
                          class="w-20 h-14 rounded-lg object-cover bg-slate-100 shrink-0" />
                        <div class="min-w-0 space-y-1">
                          @if (i === 0) {
                            <span class="inline-block rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">Ảnh bìa</span>
                          } @else {
                            <button type="button" (click)="movePhoto(i, 0)" class="text-xs text-emerald-800 font-bold hover:underline py-1.5">Đặt làm bìa</button>
                          }
                          @if (photo.failed) {
                            <p role="status" class="text-xs text-red-700">Không tải được ảnh xem trước.</p>
                          } @else {
                            <p class="truncate text-xs text-slate-600">{{ photo.file?.name || photo.url.split('/').pop() }}</p>
                          }
                        </div>
                      </div>
                      <div class="flex items-center ml-auto">
                        <button type="button" [disabled]="i === 0" [attr.aria-label]="'Đưa ảnh ' + (i + 1) + ' lên'" (click)="movePhoto(i, i - 1)"
                          class="size-11 text-slate-700 rounded-lg hover:bg-slate-100 disabled:opacity-30"><i class="pi pi-arrow-up"></i></button>
                        <button type="button" [disabled]="$last" [attr.aria-label]="'Đưa ảnh ' + (i + 1) + ' xuống'" (click)="movePhoto(i, i + 1)"
                          class="size-11 text-slate-700 rounded-lg hover:bg-slate-100 disabled:opacity-30"><i class="pi pi-arrow-down"></i></button>
                        <button type="button" [attr.aria-label]="'Xóa ảnh ' + (i + 1)" (click)="removePhoto(i)"
                          class="size-11 text-red-700 rounded-lg hover:bg-red-50"><i class="pi pi-trash"></i></button>
                      </div>
                    </li>
                  }
                </ol>
              }
              @if (photos().length < 5) {
                <input hidden #files type="file" multiple accept="image/jpeg,image/png,image/webp"
                  (change)="addFiles(files.files); files.value = ''" />
                <button type="button" (click)="files.click()"
                  class="w-full min-h-12 rounded-xl border border-dashed border-emerald-600 bg-emerald-50 text-sm font-bold text-emerald-800 hover:bg-emerald-100">
                  <i class="pi pi-images mr-1.5"></i> Chọn ảnh từ thiết bị
                </button>
                <div class="flex gap-2">
                  <input id="room-type-image-url" type="text" formControlName="imageUrl" aria-label="Đường dẫn ảnh" maxlength="2048"
                    (keydown.enter)="$event.preventDefault(); addLink()" placeholder="https://… hoặc /images/…"
                    class="w-full min-w-0 h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white" />
                  <button type="button" (click)="addLink()" class="px-3 shrink-0 text-sm font-semibold text-slate-700 rounded-xl border border-slate-300">Thêm ảnh</button>
                </div>
                <details>
                  <summary class="cursor-pointer py-2 text-xs font-semibold text-slate-700">Chọn ảnh minh họa có sẵn</summary>
                  <div class="flex flex-wrap gap-1.5">
                    @for (preset of presetRoomImages; track preset.url) {
                      <button type="button" (click)="addLink(preset.url)" [disabled]="hasPhoto(preset.url)"
                        class="min-h-11 px-2.5 py-1 rounded-lg border text-xs font-semibold bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 disabled:opacity-40">
                        {{ preset.label }}
                      </button>
                    }
                  </div>
                </details>
              }
              @if (photoError()) { <p role="alert" class="text-xs text-red-700">{{ photoError() }}</p> }
            </fieldset>

            <!-- Mô tả tiện nghi -->
            <div class="space-y-1.5">
              <label for="room-type-description" class="block text-xs font-bold text-slate-700">Mô tả tiện nghi & đặc điểm</label>
              @let descriptionInvalid = showError('description');
              <textarea
                id="room-type-description"
                [attr.aria-invalid]="descriptionInvalid"
                [attr.aria-describedby]="descriptionInvalid ? 'room-type-description-error' : null"
                rows="3"
                formControlName="description"
                placeholder="Mô tả tầm nhìn, nội thất, bồn tắm nằm, ban công, minibar..."
                class="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-emerald-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 bg-white"
              ></textarea>
              @if (descriptionInvalid) {
                <p id="room-type-description-error" role="alert" class="text-xs text-rose-700">Mô tả tối đa 500 ký tự.</p>
              }
            </div>

            <app-dialog-actions
              [submitLabel]="editingRoomType() ? 'Lưu cập nhật' : 'Tạo loại phòng'"
              cancelLabel="Hủy bỏ"
              [submitDisabled]="roomTypeForm.invalid"
              [saving]="isSubmitting()"
              (cancelled)="closeModal()"
            />
          </form>
        </div>
      </div>
    }

    <!-- 7. MODAL XÁC NHẬN XÓA LOẠI PHÒNG -->
    @if (deletingRoomType(); as target) {
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xác nhận xóa hạng phòng"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="deletingRoomType.set(null)"
        class="fixed inset-0 z-[100] !m-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        (click)="deletingRoomType.set(null)"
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
              <h3 class="text-base font-bold text-slate-900">Xác nhận xóa hạng phòng</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">
                Bạn có chắc chắn muốn xóa hạng phòng <strong class="text-slate-900">{{ target.name }} ({{ target.code }})</strong>?
              </p>
              @if (target.roomCount > 0) {
                <div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <i class="pi pi-info-circle mr-1 text-amber-600"></i>
                  Hạng phòng này đang có <strong class="tabular-nums">{{ target.roomCount }} phòng vật lý</strong>. Bạn cần chuyển hoặc xóa các phòng thuộc hạng này trước khi xóa danh mục.
                </div>
              }
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              (click)="deletingRoomType.set(null)"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              [disabled]="isSubmitting() || target.roomCount > 0"
              (click)="executeDelete()"
              class="min-h-11 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              @if (isSubmitting()) {
                <i class="pi pi-spin pi-spinner text-xs"></i>
              }
              <span>Xác nhận xóa</span>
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
export class RoomTypesPage implements OnInit, OnDestroy {
  readonly photos = signal<RoomPhotoDraft[]>([]);
  readonly photoError = signal('');

  hasPhoto(url: string): boolean {
    return this.photos().some(p => p.url === url);
  }

  addLink(preset?: string): boolean {
    const value = String(preset ?? this.roomTypeForm.value.imageUrl ?? '').trim();
    const local = /^\/(images|uploads)\/[^%?#]+$/.test(value) && !value.includes('..');
    let secure = false;
    try {
      const parsed = new URL(value);
      secure = parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch { /* Local assets are validated separately. */ }
    if ((!local && !secure) || value.includes('\\') || value.length > 2048) {
      this.photoError.set('Hãy nhập đường dẫn HTTPS, /images/ hoặc /uploads/ hợp lệ.');
      return false;
    }
    if (this.hasPhoto(value) || this.photos().length >= 5) {
      this.photoError.set('Ảnh đã có trong bộ sưu tập hoặc đã đủ 5 ảnh.');
      return false;
    }
    this.photos.update(list => [...list, { url: value }]);
    this.photoError.set('');
    if (!preset || this.photos().length === 5) this.roomTypeForm.patchValue({ imageUrl: '' });
    return true;
  }

  addFiles(files: FileList | null): void {
    if (!files?.length) return;
    const batch = Array.from(files);
    if (this.photos().length + batch.length > 5) {
      this.photoError.set('Mỗi hạng phòng có tối đa 5 ảnh. Hãy chọn ít tệp hơn.');
      return;
    }
    if (batch.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        !file.size || file.size > 4 * 1024 * 1024)) {
      this.photoError.set('Chỉ nhận ảnh JPG, PNG hoặc WebP tối đa 4 MB mỗi tệp.');
      return;
    }
    const picked = [...this.photos().flatMap(p => p.file ? [p.file] : []), ...batch];
    if (new Set(picked.map(file => JSON.stringify([file.name, file.size, file.lastModified]))).size !== picked.length) {
      this.photoError.set('Bạn đã chọn trùng tệp ảnh.');
      return;
    }
    this.photoError.set('');
    this.photos.update(list => [...list, ...batch.map(file => ({ file, url: URL.createObjectURL(file) }))]);
    if (this.photos().length === 5) this.roomTypeForm.patchValue({ imageUrl: '' });
  }

  movePhoto(index: number, target: number): void {
    const list = [...this.photos()];
    if (!list[index] || !list[target]) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    this.photos.set(list);
  }

  removePhoto(index: number): void {
    const photo = this.photos()[index];
    if (photo?.file) URL.revokeObjectURL(photo.url);
    this.photos.update(list => list.filter((_, i) => i !== index));
    this.photoError.set('');
  }

  markBroken(photo: RoomPhotoDraft): void {
    this.photos.update(list => list.map(p => p === photo ? { ...p, failed: true } : p));
  }

  private resetPhotos(room?: RoomTypeDto): void {
    for (const photo of this.photos()) if (photo.file) URL.revokeObjectURL(photo.url);
    const urls = [room?.imageUrl, ...(room?.images ?? [])].map(url => url?.trim()).filter((url): url is string => !!url);
    this.photos.set(Array.from(new Set(urls), url => ({ url })));
    this.photoError.set('');
  }
  private readonly roomTypeService = inject(RoomTypeService);
  readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef, { optional: true });

  private fallbackDestroyCallbacks: Array<() => void> = [];
  private isFallbackDestroyed = false;
  private readonly destroyRef = inject(DestroyRef, { optional: true }) ?? this.createFallbackDestroyRef();

  readonly showContextSelector = signal<boolean>(false);

  openContextSelector(): void {
    this.showContextSelector.set(true);
  }

  getPropertyName(rt: RoomTypeDto): string | null {
    const extended = rt as RoomTypeWithProperty;
    if (extended.propertyName) return extended.propertyName;
    const propId = extended.propertyId;
    if (!propId) return null;
    const authSvc = this.authService as unknown as {
      memberships?: Array<{ propertyId?: string | null; propertyName?: string | null }>;
    };
    const matched = (authSvc.memberships || []).find(
      m => m.propertyId?.toLowerCase() === propId.toLowerCase()
    );
    return matched?.propertyName || null;
  }

  readonly roomTypes = signal<RoomTypeDto[]>([]);
  readonly loading = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchQuery = signal<string>('');
  readonly viewMode = signal<'grid' | 'table'>('grid');

  readonly isModalOpen = signal<boolean>(false);
  readonly editingRoomType = signal<RoomTypeDto | null>(null);
  readonly deletingRoomType = signal<RoomTypeDto | null>(null);

  readonly canCreate = computed(() => this.authService.hasPermission('ROOM_TYPES', 2) || this.authService.hasPermission('ROOM_TYPES', 1));
  readonly canUpdate = computed(() => this.authService.hasPermission('ROOM_TYPES', 4) || this.authService.hasPermission('ROOM_TYPES', 1));
  readonly canDelete = computed(() => this.authService.hasPermission('ROOM_TYPES', 8) || this.authService.hasPermission('ROOM_TYPES', 1));

  readonly bedTypePresets = [
    '1 Giường Đôi King',
    '1 Giường Đôi Queen',
    '2 Giường Đơn Twin',
    '1 Đôi + 1 Đơn Family',
    'Suite Luxury King'
  ];

  readonly presetRoomImages: ReadonlyArray<PresetRoomImage> = [
    { label: 'Deluxe Rừng Thông', url: '/images/deluxe-double-pine.png' },
    { label: 'Suite Hướng Sông', url: '/images/executive-suite-river.png' },
    { label: 'Family Hướng Biển', url: '/images/family-ocean-suite.png' },
    { label: 'Penthouse Tổng Thống', url: '/images/presidential-penthouse.png' },
    { label: 'Twin Phố Cổ', url: '/images/standard-twin-heritage.png' },
    { label: 'Resort Biển', url: '/images/danang-ocean-suites.png' }
  ];

  readonly filteredRoomTypes = computed(() => {
    const q = listText(this.searchQuery());
    const list = this.roomTypes();
    if (!q) return list;
    return list.filter(
      rt =>
        listText(rt.name).includes(q) ||
        listText(rt.code).includes(q) ||
        (rt.description && listText(rt.description).includes(q))
    );
  });
  readonly typeList = new LocalListService(this.filteredRoomTypes, [
    { key: 'name', label: 'Tên loại phòng', value: row => row.name },
    { key: 'code', label: 'Mã loại phòng', value: row => row.code },
    { key: 'basePrice', label: 'Giá cơ bản', value: row => row.basePrice },
    { key: 'maxOccupancy', label: 'Sức chứa', value: row => row.maxOccupancy },
    { key: 'roomCount', label: 'Số phòng', value: row => row.roomCount },
  ],
    undefined, () => [this.searchQuery()]);

  readonly totalPhysicalRooms = computed(() =>
    this.roomTypes().reduce((sum, rt) => sum + (rt.roomCount || 0), 0)
  );

  readonly averageBasePrice = computed(() => {
    const list = this.roomTypes();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, rt) => acc + (rt.basePrice || 0), 0);
    return Math.round(sum / list.length);
  });

  readonly maxCapacity = computed(() => {
    const list = this.roomTypes();
    if (list.length === 0) return 0;
    return Math.max(...list.map(rt => rt.maxOccupancy || 2));
  });

  readonly roomTypeForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^\s*[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*\s*$/)]],
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    basePrice: [800000, [Validators.required, Validators.min(10000)]],
    maxOccupancy: [2, [Validators.required, Validators.min(1), Validators.max(20), Validators.pattern(/^\d+$/)]],
    squareMeters: [28],
    bedType: ['1 Giường Đôi King', Validators.maxLength(50)],
    imageUrl: [''],
    description: ['', Validators.maxLength(500)]
  });

  constructor() {
    let previousProperty = this.authService.activePropertyId();
    effect(() => {
      const property = this.authService.activePropertyId();
      if (property === previousProperty) return;
      previousProperty = property;
      untracked(() => {
        this.closeModal();
        this.deletingRoomType.set(null);
        this.roomTypes.set([]);
        this.typeList.page.set(1);
        this.loadRoomTypes();
      });
    });
  }

  ngOnInit(): void {
    this.loadRoomTypes();
  }

  ngOnDestroy(): void {
    this.resetPhotos();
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

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.deletingRoomType()) {
      this.deletingRoomType.set(null);
      return;
    }
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  private roomTypesRequest?: Subscription;

  loadRoomTypes(): void {
    this.roomTypesRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set(null);

    this.roomTypesRequest = loadAllPages((page, size) => this.roomTypeService.getRoomTypes(undefined, page, size))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          this.roomTypes.set(items);
          this.loading.set(false);
          this.cdr?.markForCheck();
        },
        error: err => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.message || 'Không thể tải danh sách loại phòng. Vui lòng kiểm tra chi nhánh đang chọn.');
          this.cdr?.markForCheck();
        }
      });
  }

  openCreateModal(): void {
    if (!this.authService.activePropertyId()) {
      this.alertService.toastWarning('Vui lòng chọn chi nhánh làm việc trước khi tạo loại phòng mới.', 'Chế độ Toàn chuỗi');
      this.openContextSelector();
      return;
    }
    this.resetPhotos();
    this.editingRoomType.set(null);
    this.roomTypeForm.reset({
      code: '',
      name: '',
      basePrice: 850000,
      maxOccupancy: 2,
      squareMeters: 30,
      bedType: '1 Giường Đôi King',
      imageUrl: '',
      description: 'Phòng tiêu chuẩn đầy đủ tiện nghi: điều hòa 2 chiều, Smart TV 55 inch, minibar, bàn làm việc và phòng tắm riêng.'
    });
    this.isModalOpen.set(true);
  }

  openEditModal(rt: RoomTypeDto): void {
    this.resetPhotos(rt);
    this.editingRoomType.set(rt);
    this.roomTypeForm.reset({
      code: rt.code,
      name: rt.name,
      basePrice: rt.basePrice,
      maxOccupancy: rt.maxOccupancy,
      squareMeters: rt.squareMeters ?? 30,
      bedType: rt.bedType || '1 Giường Đôi King',
      imageUrl: '',
      description: rt.description || ''
    });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSubmitting()) return;
    this.resetPhotos();
    this.isModalOpen.set(false);
    this.editingRoomType.set(null);
  }

  protected showError(field: string): boolean {
    const control = this.roomTypeForm.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  submitRoomType(): void {
    if (this.roomTypeForm.invalid || this.isSubmitting()) return;

    const raw = this.roomTypeForm.getRawValue();
    if (String(raw.imageUrl || '').trim() && !this.addLink()) return;
    if (this.photos().some(photo => photo.failed && photo.file)) {
      this.photoError.set('Hãy xóa tệp ảnh không thể hiển thị trước khi lưu.');
      return;
    }
    const uploads: File[] = [];
    const images = this.photos().map(photo => photo.file ? 'upload:' + (uploads.push(photo.file) - 1) : photo.url);
    const payload: CreateRoomTypeRequest = {
      code: String(raw.code || '').trim().toUpperCase(),
      name: String(raw.name || '').trim(),
      basePrice: Number(raw.basePrice),
      maxOccupancy: Number(raw.maxOccupancy),
      squareMeters: raw.squareMeters ? Number(raw.squareMeters) : undefined,
      bedType: raw.bedType ? String(raw.bedType).trim() : undefined,
      images,
      imageUrl: this.photos()[0]?.file ? undefined : images[0],
      ...(uploads.length ? { uploads } : {}),
      description: raw.description ? String(raw.description).trim() : undefined
    };

    this.isSubmitting.set(true);
    const editing = this.editingRoomType();

    if (editing) {
      const updatePayload: UpdateRoomTypeRequest = { ...payload };
      this.roomTypeService
        .updateRoomType(editing.id, updatePayload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.closeModal();
            this.alertService.toastSuccess(`Đã cập nhật hạng phòng "${payload.name}".`, 'Thành công');
            this.loadRoomTypes();
            this.cdr?.markForCheck();
          },
          error: err => {
            this.isSubmitting.set(false);
            this.alertService.toastError(err?.error?.message || 'Không thể cập nhật loại phòng.', 'Lỗi');
            this.cdr?.markForCheck();
          }
        });
    } else {
      this.roomTypeService
        .createRoomType(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.closeModal();
            this.alertService.toastSuccess(`Đã tạo hạng phòng "${payload.name}" (${payload.code}).`, 'Thành công');
            this.loadRoomTypes();
            this.cdr?.markForCheck();
          },
          error: err => {
            this.isSubmitting.set(false);
            this.alertService.toastError(err?.error?.message || 'Không thể tạo loại phòng mới.', 'Lỗi');
            this.cdr?.markForCheck();
          }
        });
    }
  }

  confirmDelete(rt: RoomTypeDto): void {
    this.deletingRoomType.set(rt);
  }

  executeDelete(): void {
    const target = this.deletingRoomType();
    if (!target || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.roomTypeService
      .deleteRoomType(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.deletingRoomType.set(null);
          this.alertService.toastSuccess(`Đã xóa hạng phòng "${target.name}".`, 'Đã xóa');
          this.loadRoomTypes();
          this.cdr?.markForCheck();
        },
        error: err => {
          this.isSubmitting.set(false);
          this.alertService.toastError(err?.error?.message || 'Không thể xóa hạng phòng này.', 'Lỗi');
          this.cdr?.markForCheck();
        }
      });
  }

}
