import { ListControlsComponent } from '../../shared/components/list-controls/list-controls.component';
import { ListQueryService } from '../../core/services/list-query.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StaffService, type StaffPageResult, type StaffSortField } from '../../core/services/staff.service';
import { PropertyManagementService } from '../../core/services/property-management.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import {
  parseStaffRole,
  staffRoleCounts,
  StaffMemberDto,
  AccessRoleDto,
  StaffRole,
  STAFF_ROLE_LABELS,
  STAFF_ROLE_BADGES,
  CreateStaffMemberRequest,
  UpdateStaffMemberRequest
} from '../../core/models/staff.model';
import { TenantPropertySummaryDto } from '../../core/models/public-booking.model';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { RolesManagementComponent } from './roles-management.component';

@Component({
  selector: 'app-staff',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListControlsComponent,
    CommonModule,
    FormsModule,
    A11yModule,
    PageHeaderComponent,
    EmptyStateComponent,
    PaginationComponent,
    RolesManagementComponent
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-6 pb-12">
      <!-- Page Header -->
      <app-page-header
        [title]="'Nhân sự và phân quyền'"
        subtitle="Tạo tài khoản nhân viên, chọn chi nhánh và cấp quyền xem, thêm, sửa hoặc xóa theo chức vụ."
        badgeLabel="Quyền theo chức vụ"
        badgeColor="indigo"
      >
        <div class="flex items-center gap-2.5">
          @if (activeTab() === 'staff') {
            <button
              type="button"
              (click)="loadStaff()"
              class="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              title="Làm mới danh sách"
            >
              <i class="pi pi-refresh text-xs" [class.animate-spin]="loading()" aria-hidden="true"></i>
              <span>Làm mới</span>
            </button>

            @if (canCreate()) {
              <button
                type="button"
                (click)="openCreateModal()"
                class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <i class="pi pi-user-plus text-xs" aria-hidden="true"></i>
                <span>Thêm nhân viên</span>
              </button>
            }
          }
        </div>
      </app-page-header>

      <!-- Navigation Tabs -->
      <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700" role="tablist" aria-label="Phân hệ nhân sự và phân quyền">
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'staff'"
          (click)="activeTab.set('staff')"
          class="min-h-11 flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer tabular-nums"
          [ngClass]="activeTab() === 'staff' ? 'border-emerald-600 text-emerald-800 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/40 rounded-t-lg' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
        >
          <i class="pi pi-users text-sm" aria-hidden="true"></i>
          <span>Nhân viên ({{ pageData()?.accountCount ?? totalCount() }})</span>
        </button>

        @if (canReadRoles()) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'roles'"
            (click)="activeTab.set('roles')"
            class="min-h-11 flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer tabular-nums"
            [ngClass]="activeTab() === 'roles' ? 'border-indigo-600 text-indigo-800 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/40 rounded-t-lg' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
          >
            <i class="pi pi-shield text-sm" aria-hidden="true"></i>
            <span>Chức vụ và quyền hạn ({{ allRoles().length }})</span>
          </button>
        }
      </div>

      <!-- Guide Banner: Quản lý tài khoản con & Cấp quyền chi nhánh -->
      <details class="group rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100">
        <summary class="flex items-center gap-2 min-h-11 px-3 py-2 cursor-pointer font-semibold text-sm">
          <i class="pi pi-shield" aria-hidden="true"></i>
          Quyền truy cập theo chi nhánh
          <i class="pi pi-chevron-down ml-auto group-open:rotate-180" aria-hidden="true"></i>
        </summary>
        <p class="px-3 pb-3 text-sm leading-relaxed">
          Mỗi tài khoản có thể có nhiều phân công. Phân công riêng tại chi nhánh được ưu tiên, kể cả khi bị khóa.
          Chọn chức vụ để cấp quyền xem, thêm, sửa và xóa cho từng phân hệ.
        </p>
      </details>

      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      <!-- TAB 1: DANH SÁCH NHÂN SỰ                                                -->
      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      @if (activeTab() === 'staff') {
        <!-- Filters Toolbar -->
        <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-2xs flex flex-col xl:flex-row gap-3 items-stretch">
          <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 xl:grid-cols-[minmax(16rem,1fr)_auto_minmax(11rem,14rem)_auto]">
            <div class="relative min-w-0 flex-1">
              <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" aria-hidden="true"></i>
              <label for="staff-search-input" class="sr-only">Tìm kiếm nhân sự theo tên, email, số điện thoại</label>
              <input
                id="staff-search-input"
                type="text"
                [(ngModel)]="searchKeyword"
                (keyup.enter)="onSearch()"
                placeholder="Tìm theo tên, email, số điện thoại..."
                class="w-full min-h-11 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors"
              />
            </div>

            <select
              [(ngModel)]="selectedRoleFilter"
              (change)="onFilterChange()"
              aria-label="Lọc theo chức danh nhân sự"
              class="min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option [ngValue]="null">Tất cả chức danh</option>
              <option [ngValue]="StaffRole.Owner">Chủ cơ sở (Owner)</option>
              <option [ngValue]="StaffRole.Manager">Quản lý (Manager)</option>
              <option [ngValue]="StaffRole.Receptionist">Lễ tân (Receptionist)</option>
              <option [ngValue]="StaffRole.Housekeeper">Buồng phòng (Housekeeper)</option>
            </select>

            <select
              [(ngModel)]="selectedPropertyFilter"
              (change)="onFilterChange()"
              aria-label="Lọc theo chi nhánh phân công"
              class="min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-w-0"
            >
              <option [ngValue]="null">Tất cả phạm vi</option>
              @if (canAssignTenantWide()) { <option value="hq">Toàn chuỗi (HQ)</option> }
              @for (p of properties(); track p.id) {
                <option [ngValue]="p.id">{{ p.name }}</option>
              }
            </select>

            <select
              [(ngModel)]="selectedActiveFilter"
              (change)="onFilterChange()"
              aria-label="Lọc theo trạng thái nhân sự"
              class="min-h-11 min-w-0 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option [ngValue]="null">Tất cả trạng thái</option>
              <option [ngValue]="true">Đang hoạt động</option>
              <option [ngValue]="false">Tạm khóa</option>
            </select>
          </div>

          <button
            type="button"
            (click)="onSearch()"
            class="min-h-11 px-4 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            Tìm kiếm
          </button>
        </div>

        <!-- Stat Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tài khoản nhân viên</div>
            <div class="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{{ pageData()?.accountCount ?? totalCount() }}</div>
            <div class="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">{{ totalCount() }} phân công theo bộ lọc</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Quản lý và chủ cơ sở</div>
            <div class="text-2xl font-extrabold text-indigo-900 dark:text-indigo-400 mt-1 tabular-nums">{{ roleCounts().managers }}</div>
            <div class="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5 font-medium">Cấp điều hành</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Lễ tân</div>
            <div class="text-2xl font-extrabold text-emerald-900 dark:text-emerald-400 mt-1 tabular-nums">{{ roleCounts().receptionists }}</div>
            <div class="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">Nhận phòng và thu ngân</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Buồng phòng</div>
            <div class="text-2xl font-extrabold text-amber-900 dark:text-amber-400 mt-1 tabular-nums">{{ roleCounts().housekeepers }}</div>
            <div class="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 font-medium">Dọn phòng</div>
          </div>
        </div>

        <!-- Staff Directory -->
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-xs overflow-hidden">
          <app-list-controls class="block md:hidden" [list]="list" (changed)="loadStaff()" />
          @if (loading()) {
            <div class="p-8 text-center text-slate-600 space-y-2">
              <i class="pi pi-spin pi-spinner text-2xl text-emerald-600" aria-hidden="true"></i>
              <div class="text-xs">Đang tải danh sách nhân sự...</div>
            </div>
          } @else if (staffList().length === 0) {
            <app-empty-state
              iconClass="pi pi-users"
              title="Chưa có nhân viên nào"
              description="Không tìm thấy nhân viên phù hợp với bộ lọc. Hãy thêm nhân viên mới để phân công quản lý chi nhánh."
            ></app-empty-state>
          } @else {
            <!-- Mobile Card View (< md) -->
            <div class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              @for (member of staffList(); track member.id) {
                <div class="p-4 space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center text-xs shrink-0">
                        {{ member.fullName.charAt(0).toUpperCase() }}
                      </div>
                      <div class="min-w-0">
                        <div class="font-bold text-slate-900 dark:text-slate-100 truncate">{{ member.fullName }}</div>
                        <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ member.email }}</div>
                        <div class="text-[11px] text-slate-600 tabular-nums">{{ member.phoneNumber || 'Chưa có SĐT' }}</div>
                      </div>
                    </div>
                    <span
                      class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0"
                      [ngClass]="getRoleBadgeClass(member.staffRole)"
                    >
                      {{ member.roleName || getRoleLabel(member.staffRole) }}
                    </span>
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    @if (member.isTenantWide) {
                      <span class="inline-flex items-center gap-1 text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 text-[11px]">
                        <i class="pi pi-globe text-[10px]" aria-hidden="true"></i> Toàn chuỗi (HQ)
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px]">
                        <i class="pi pi-building text-[10px] text-emerald-600" aria-hidden="true"></i>
                        {{ member.propertyName || 'Chi nhánh cụ thể' }}
                      </span>
                    }
                    @if (member.isActive) {
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span> Đang hoạt động
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-slate-400" aria-hidden="true"></span> Tạm khóa
                      </span>
                    }
                  </div>

                  <div class="flex items-center justify-end gap-2">
                    @if (canUpdate() && canManage(member)) {
                      <button
                        type="button"
                        (click)="openEditModal(member)"
                        [attr.aria-label]="'Chỉnh sửa phân công nhân viên ' + member.fullName"
                        class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                      >
                        <i class="pi pi-pencil text-xs" aria-hidden="true"></i>
                      </button>
                    }
                    @if (member.canRestoreInheritance && canUpdate() && canDelete() && canManage(member)) {
                      <button type="button" (click)="restoreInheritance(member)"
                        [attr.aria-label]="'Khôi phục quyền kế thừa cho ' + member.fullName"
                        class="min-h-11 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Khôi phục kế thừa
                      </button>
                    } @else if (canDelete() && canManage(member)) {
                      <button
                        type="button"
                        (click)="confirmDelete(member)"
                        [attr.aria-label]="'Thu hồi phân công nhân viên ' + member.fullName"
                        class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                      >
                        <i class="pi pi-trash text-xs" aria-hidden="true"></i>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Desktop Table (>= md) -->
            <div class="hidden md:block overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                <thead class="bg-slate-50 dark:bg-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th scope="col" class="px-5 py-3.5" [attr.aria-sort]="getAriaSort('fullName')">
                      <button
                        type="button"
                        (click)="toggleSort('fullName')"
                        class="min-h-11 inline-flex items-center gap-1.5 font-bold uppercase tracking-wider hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <span>Họ và tên</span>
                        <i class="pi text-[10px]" [ngClass]="getSortIcon('fullName')" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="px-5 py-3.5">Liên hệ</th>
                    <th scope="col" class="px-5 py-3.5" [attr.aria-sort]="getAriaSort('roleName')">
                      <button
                        type="button"
                        (click)="toggleSort('roleName')"
                        class="min-h-11 inline-flex items-center gap-1.5 font-bold uppercase tracking-wider hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <span>Chức danh / Vai trò</span>
                        <i class="pi text-[10px]" [ngClass]="getSortIcon('roleName')" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="px-5 py-3.5" [attr.aria-sort]="getAriaSort('propertyName')">
                      <button
                        type="button"
                        (click)="toggleSort('propertyName')"
                        class="min-h-11 inline-flex items-center gap-1.5 font-bold uppercase tracking-wider hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <span>Phân công cơ sở</span>
                        <i class="pi text-[10px]" [ngClass]="getSortIcon('propertyName')" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="px-5 py-3.5" [attr.aria-sort]="getAriaSort('isActive')">
                      <button
                        type="button"
                        (click)="toggleSort('isActive')"
                        class="min-h-11 inline-flex items-center gap-1.5 font-bold uppercase tracking-wider hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <span>Trạng thái</span>
                        <i class="pi text-[10px]" [ngClass]="getSortIcon('isActive')" aria-hidden="true"></i>
                      </button>
                    </th>
                    <th scope="col" class="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  @for (member of staffList(); track member.id) {
                    <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td class="px-5 py-3.5">
                        <div class="flex items-center gap-3">
                          <div class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center text-xs shrink-0">
                            {{ member.fullName.charAt(0).toUpperCase() }}
                          </div>
                          <div>
                            <div class="font-bold text-slate-900 dark:text-slate-100">{{ member.fullName }}</div>
                            <div class="text-[10px] text-slate-600 font-mono tabular-nums">ID: {{ member.id.slice(0, 8) }}</div>
                          </div>
                        </div>
                      </td>

                      <td class="px-5 py-3.5">
                        <div class="text-slate-800 dark:text-slate-200">{{ member.email }}</div>
                        <div class="text-[11px] text-slate-600 tabular-nums">{{ member.phoneNumber || 'Chưa có SĐT' }}</div>
                      </td>

                      <td class="px-5 py-3.5">
                        <span
                          class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                          [ngClass]="getRoleBadgeClass(member.staffRole)"
                        >
                          {{ member.roleName || getRoleLabel(member.staffRole) }}
                        </span>
                      </td>

                      <td class="px-5 py-3.5">
                        @if (member.isTenantWide) {
                          <span class="inline-flex items-center gap-1 text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 text-[11px]">
                            <i class="pi pi-globe text-[10px]" aria-hidden="true"></i> Toàn chuỗi (HQ)
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px]">
                            <i class="pi pi-building text-[10px] text-emerald-600" aria-hidden="true"></i>
                            {{ member.propertyName || 'Chi nhánh cụ thể' }}
                          </span>
                        }
                      </td>

                      <td class="px-5 py-3.5">
                        @if (member.isActive) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span> Đang hoạt động
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-slate-400" aria-hidden="true"></span> Tạm khóa
                          </span>
                        }
                      </td>

                      <td class="px-5 py-3.5 text-right space-x-1">
                        @if (canUpdate() && canManage(member)) {
                          <button
                            type="button"
                            (click)="openEditModal(member)"
                            [attr.aria-label]="'Chỉnh sửa phân công nhân viên ' + member.fullName"
                            class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                            title="Chỉnh sửa vai trò"
                          >
                            <i class="pi pi-pencil text-xs" aria-hidden="true"></i>
                          </button>
                        }
                        @if (member.canRestoreInheritance && canUpdate() && canDelete() && canManage(member)) {
                          <button type="button" (click)="restoreInheritance(member)"
                            [attr.aria-label]="'Khôi phục quyền kế thừa cho ' + member.fullName"
                            class="min-h-11 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                            Khôi phục kế thừa
                          </button>
                        } @else if (canDelete() && canManage(member)) {
                          <button
                            type="button"
                            (click)="confirmDelete(member)"
                            [attr.aria-label]="'Thu hồi phân công nhân viên ' + member.fullName"
                            class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                            title="Xóa phân công"
                          >
                            <i class="pi pi-trash text-xs" aria-hidden="true"></i>
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Pagination -->
            <div>
              <app-pagination
                [totalCount]="totalCount()"
                [pageSize]="pageSize()"
                [page]="currentPage()"
                (pageChange)="onPageChange($event)"
                (pageSizeChange)="onPageSizeChange($event)"
              ></app-pagination>
            </div>
          }
        </div>
      }

      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      <!-- TAB 2: QUẢN LÝ CHỨC VỤ & CẤP QUYỀN CRUD (RolesManagementComponent)     -->
      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      @if (activeTab() === 'roles' && canReadRoles()) {
        <app-roles-management
          [showHeader]="false"
          (rolesChanged)="loadRoleOptions()"
        ></app-roles-management>
      }

      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      <!-- MODAL: THÊM NHÂN VIÊN MỚI                                               -->
      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      @if (showCreateModal()) {
        <div
          class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-create-modal-title"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (click)="closeCreateModal()"
        >
          <div
            class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id="staff-create-modal-title" class="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <i class="pi pi-user-plus text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
                <span>Thêm nhân viên mới</span>
              </h2>
              <button
                type="button"
                (click)="closeCreateModal()"
                aria-label="Đóng cửa sổ thêm nhân viên"
                class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <i class="pi pi-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            <div class="space-y-3.5 text-xs">
              <div>
                <label for="staff-create-name" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Họ và tên *</label>
                <input
                  id="staff-create-name"
                  type="text"
                  [(ngModel)]="createForm.fullName"
                  placeholder="Ví dụ: Nguyễn Văn An"
                  class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label for="staff-create-email" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email đăng nhập *</label>
                <input
                  id="staff-create-email"
                  type="email"
                  [(ngModel)]="createForm.email"
                  placeholder="an.nguyen@hotel.com"
                  class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="staff-create-phone" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Số điện thoại</label>
                  <input
                    id="staff-create-phone"
                    type="text"
                    [(ngModel)]="createForm.phoneNumber"
                    placeholder="0912345678"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label for="staff-create-password" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Mật khẩu ban đầu (tùy chọn)</label>
                  <input
                    id="staff-create-password"
                    type="password"
                    [(ngModel)]="createForm.password"
                    placeholder="Bỏ trống để gửi email mời thiết lập"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Nếu bỏ trống, hệ thống sẽ tạo mật khẩu ngẫu nhiên an toàn và gửi liên kết kích hoạt qua email.
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="staff-create-role" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Chức vụ / Vai trò *</label>
                  <select
                    id="staff-create-role"
                    [(ngModel)]="selectedCreateRoleId"
                    (change)="onRoleSelectionChange()"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="" disabled>Chọn chức vụ</option>
                    @for (r of allRoles(); track r.id) {
                      <option [value]="r.id" [disabled]="r.isActive === false">{{ r.name }} ({{ r.code }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label for="staff-create-property" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Cơ sở phân công</label>
                  <select
                    id="staff-create-property"
                    [(ngModel)]="createForm.propertyId"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    @if (canAssignTenantWide()) { <option [ngValue]="null">Toàn chuỗi (HQ)</option> }
                    @for (p of properties(); track p.id) {
                      <option [ngValue]="p.id">{{ p.name }}</option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                (click)="submitCreate()"
                [disabled]="submitting()"
                class="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                @if (submitting()) {
                  <i class="pi pi-spin pi-spinner mr-1" aria-hidden="true"></i>
                }
                <span>Lưu thông tin</span>
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      <!-- MODAL: CHỈNH SỬA PHÂN CÔNG NHÂN VIÊN                                    -->
      <!-- ═══════════════════════════════════════════════════════════════════════ -->
      @if (showEditModal() && editingMember()) {
        <div
          class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-edit-modal-title"
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          (click)="closeEditModal()"
        >
          <div
            class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 id="staff-edit-modal-title" class="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <i class="pi pi-pencil text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
                <span>Chỉnh sửa thông tin nhân sự</span>
              </h2>
              <button
                type="button"
                (click)="closeEditModal()"
                aria-label="Đóng cửa sổ chỉnh sửa nhân sự"
                class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <i class="pi pi-times text-sm" aria-hidden="true"></i>
              </button>
            </div>

            <div class="space-y-3.5 text-xs">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700 space-y-1">
                <div class="font-bold text-slate-800 dark:text-slate-100 text-sm">{{ editingMember()!.fullName }}</div>
                <div class="text-slate-500 dark:text-slate-400 tabular-nums">{{ editingMember()!.email }} &bull; {{ editingMember()!.phoneNumber || 'Chưa có SĐT' }}</div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="staff-edit-role" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Chức danh / Vai trò</label>
                  <select
                    id="staff-edit-role"
                    [(ngModel)]="selectedEditRoleId"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    @for (r of allRoles(); track r.id) {
                      <option [value]="r.id" [disabled]="r.isActive === false">{{ r.name }} ({{ r.code }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label for="staff-edit-property" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Cơ sở phân công</label>
                  <select
                    id="staff-edit-property"
                    [(ngModel)]="editForm.propertyId"
                    class="w-full min-h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    @if (canAssignTenantWide()) { <option [ngValue]="null">Toàn chuỗi (HQ)</option> }
                    @for (p of properties(); track p.id) {
                      <option [ngValue]="p.id">{{ p.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="pt-2">
                <label class="min-h-11 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="editForm.isActive"
                    class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                  />
                  <span class="font-semibold text-slate-800 dark:text-slate-100">Kích hoạt phân công</span>
                </label>
                <p class="text-[11px] text-slate-600 mt-0.5 ml-6">
                  Khi bỏ chọn, quyền truy cập theo phân công này sẽ bị khóa.
                </p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                (click)="closeEditModal()"
                class="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                (click)="submitEdit()"
                [disabled]="submitting()"
                class="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                @if (submitting()) {
                  <i class="pi pi-spin pi-spinner mr-1" aria-hidden="true"></i>
                }
                <span>Cập nhật</span>
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class StaffPage implements OnInit {
  private readonly staffService = inject(StaffService);
  private readonly propertyService = inject(PropertyManagementService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly StaffRole = StaffRole;

  activeTab = signal<'staff' | 'roles'>('staff');

  staffList = signal<StaffMemberDto[]>([]);
  allRoles = signal<AccessRoleDto[]>([]);
  readonly canCreate = computed(() => this.authService.hasPermission('STAFF', 2));
  readonly canUpdate = computed(() => this.authService.hasPermission('STAFF', 4));
  readonly canDelete = computed(() => this.authService.hasPermission('STAFF', 8));
  readonly canReadRoles = computed(() => this.authService.hasPermission('ROLES', 1));
  private readonly availableProperties = signal<{ id: string; name: string }[]>([]);
  readonly pageData = signal<StaffPageResult | null>(null);
  readonly canAssignTenantWide = computed(() => this.pageData()?.canAssignTenantWide === true);
  readonly properties = computed(() => {
    const page = this.pageData();
    if (!page) return [];
    const allowed = this.availableProperties().filter(p => !page.excludedPropertyIds?.includes(p.id));
    if (page.canAssignTenantWide) return allowed;
    const id = page.branchId;
    if (!id || page.excludedPropertyIds?.includes(id)) return [];
    return [allowed.find(p => p.id === id) ?? { id, name: this.authService.activePropertyName() || 'Chi nhánh hiện tại' }];
  });

  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);

  totalCount = signal<number>(0);
  readonly list = new ListQueryService<StaffSortField>([
    { key: 'fullName', label: 'Họ tên' },
    { key: 'roleName', label: 'Vai trò' },
    { key: 'propertyName', label: 'Cơ sở' },
    { key: 'isActive', label: 'Trạng thái' },
  ], 'fullName', 'asc');
  readonly currentPage = this.list.page;
  readonly pageSize = this.list.pageSize;
  readonly sortField = this.list.sortBy;
  readonly sortDirection = this.list.direction;

  searchKeyword = '';
  selectedRoleFilter: StaffRole | null = null;
  selectedPropertyFilter: string | null = null;
  selectedActiveFilter: boolean | null = null;

  showCreateModal = signal<boolean>(false);
  showEditModal = signal<boolean>(false);

  editingMember = signal<StaffMemberDto | null>(null);

  selectedCreateRoleId = '';
  selectedEditRoleId = '';

  createForm: CreateStaffMemberRequest = {
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    propertyId: null,
    staffRole: StaffRole.Receptionist
  };

  editForm: UpdateStaffMemberRequest = {
    id: '',
    propertyId: null,
    staffRole: StaffRole.Receptionist,
    isActive: true
  };

  readonly roleCounts = signal(staffRoleCounts([]));

  ngOnInit(): void {
    this.loadProperties();
    this.loadRoleOptions();
    this.loadStaff();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.showEditModal() && !this.submitting()) {
      this.closeEditModal();
    } else if (this.showCreateModal() && !this.submitting()) {
      this.closeCreateModal();
    }
  }

  toggleSort(field: StaffSortField): void {
    this.list.sort(field, field === 'isActive' ? 'desc' : 'asc');
    this.loadStaff();
  }

  getAriaSort(field: StaffSortField): 'ascending' | 'descending' | 'none' {
    return this.list.ariaSort(field);
  }

  getSortIcon(field: StaffSortField): string {
    if (this.sortField() !== field) return 'pi-sort-alt text-slate-600';
    return this.sortDirection() === 'asc' ? 'pi-sort-amount-up text-emerald-600' : 'pi-sort-amount-down text-emerald-600';
  }

  loadProperties(): void {
    if (!this.authService.hasPermission('PROPERTIES', 1)) {
      this.availableProperties.set([]);
      return;
    }
    this.propertyService.getTenantProperties().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (props: TenantPropertySummaryDto[]) => this.availableProperties.set(props.map(p => ({ id: p.id, name: p.name }))),
      error: () => {}
    });
  }

  loadRoleOptions(): void {
    this.staffService.getRoles().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: roles => this.allRoles.set(roles),
      error: () => this.alertService.toastError('Không thể tải danh sách chức vụ.')
    });
  }

  loadStaff(): void {
    this.loading.set(true);
    this.list.latest(this.staffService
      .getStaffMembers({
        ...this.list.params(),
        sortBy: this.sortField() ?? undefined,
        search: this.searchKeyword.trim(),
        propertyId: this.selectedPropertyFilter === 'hq' ? undefined : this.selectedPropertyFilter || undefined,
        tenantWide: this.selectedPropertyFilter === 'hq' || undefined,
        staffRole: this.selectedRoleFilter ?? undefined,
        isActive: this.selectedActiveFilter ?? undefined
      }))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          if (this.currentPage() > 1 && !res.items.length) {
            const lastPage = Math.max(1, Math.ceil(res.totalCount / this.pageSize()));
            if (lastPage < this.currentPage()) {
              this.onPageChange(lastPage);
              return;
            }
          }
          this.pageData.set(res);
          this.staffList.set(res.items);
          this.roleCounts.set(staffRoleCounts(res.items, res.roleCounts));
          this.totalCount.set(res.totalCount ?? res.items?.length ?? 0);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.alertService.toastError('Không thể tải danh sách nhân viên.');
        }
      });
  }

  onSearch(): void {
    this.onPageChange(1);
  }

  onFilterChange(): void {
    this.onPageChange(1);
  }

  onPageSizeChange(size: number): void {
    this.list.resize(size);
    this.loadStaff();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadStaff();
  }

  getRoleLabel(role: StaffRole): string {
    return STAFF_ROLE_LABELS[role] || 'Nhân viên';
  }

  getRoleBadgeClass(role: StaffRole): string {
    return STAFF_ROLE_BADGES[role] || 'bg-slate-100 text-slate-800 border-slate-200';
  }

  private jobFor(role: AccessRoleDto, previous = StaffRole.Receptionist): StaffRole {
    if (role.isSystemRole) return parseStaffRole(role.code) ?? StaffRole.Receptionist;
    return previous === StaffRole.Owner ? StaffRole.Receptionist : previous;
  }

  onRoleSelectionChange(): void {
    const role = this.allRoles().find(r => r.id === this.selectedCreateRoleId);
    if (role) this.createForm.staffRole = this.jobFor(role);
  }

  canManage(member: StaffMemberDto): boolean {
    return member.userId !== this.authService.currentUser?.id &&
      (member.staffRole !== StaffRole.Owner || this.pageData()?.canManageOwners === true);
  }

  openCreateModal(): void {
    if (!this.canCreate() || !this.pageData()) return;
    this.selectedCreateRoleId = '';
    this.createForm = {
      fullName: '',
      email: '',
      phoneNumber: '',
      password: '',
      propertyId: this.pageData()?.branchId ?? this.authService.activePropertyId() ?? null,
      staffRole: StaffRole.Receptionist
    };
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreate(): void {
    if (!this.canCreate() || this.submitting()) return;
    if (!this.allRoles().some(role => role.id === this.selectedCreateRoleId && role.isActive !== false)) {
      this.alertService.toastError('Vui lòng chọn chức vụ đang hoạt động.');
      return;
    }
    this.onRoleSelectionChange();
    if (!this.createForm.fullName.trim() || !this.createForm.email.trim()) {
      this.alertService.toastError('Vui lòng điền họ tên và email hợp lệ.');
      return;
    }

    const trimmedPassword = (this.createForm.password || '').trim();
    if (trimmedPassword.length > 0 && trimmedPassword.length < 8) {
      this.alertService.toastError('Mật khẩu tùy chỉnh phải có ít nhất 8 ký tự.');
      return;
    }

    const payload: CreateStaffMemberRequest = {
      ...this.createForm,
      fullName: this.createForm.fullName.trim(),
      email: this.createForm.email.trim().toLowerCase(),
      phoneNumber: this.createForm.phoneNumber?.trim() || undefined,
      password: trimmedPassword || undefined,
      roleId: this.selectedCreateRoleId,
      confirmCustomerPromotion: false,
      appUrl: typeof window !== 'undefined' ? window.location.origin : undefined
    };

    this.dispatchCreateStaff(payload);
  }

  private dispatchCreateStaff(payload: CreateStaffMemberRequest): void {
    this.submitting.set(true);
    this.staffService.createStaffMember(payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: created => {
        this.submitting.set(false);
        this.closeCreateModal();
        const successMsg = created?.invitedViaEmail
          ? `Đã thêm nhân sự và gửi email mời thiết lập mật khẩu đến ${created.email}.`
          : 'Thêm nhân sự mới thành công.';
        this.alertService.toastSuccess(successMsg);
        this.loadStaff();
        this.loadRoleOptions();
      },
      error: err => {
        this.submitting.set(false);
        if (err.error?.errorCode === 'ERR_CUSTOMER_ACCOUNT_EXISTS' && !payload.confirmCustomerPromotion) {
          void this.confirmCustomerPromotion(payload, err.error?.message);
          return;
        }
        const msg = err.error?.message || 'Không thể tạo nhân viên mới.';
        this.alertService.toastError(msg);
      }
    });
  }

  private async confirmCustomerPromotion(
    payload: CreateStaffMemberRequest,
    serverMessage?: string
  ): Promise<void> {
    const confirmed = await this.alertService.confirmAction({
      title: 'Tài khoản Khách hàng đã tồn tại',
      text:
        serverMessage ||
        'Tài khoản email này đang là Khách hàng trên hệ thống. Bạn có chắc muốn nâng cấp thành Nhân sự PMS không?',
      confirmButtonText: 'Nâng cấp thành Nhân sự',
      cancelButtonText: 'Hủy bỏ',
      icon: 'warning'
    });

    if (confirmed) {
      this.dispatchCreateStaff({ ...payload, confirmCustomerPromotion: true });
    }
  }

  openEditModal(member: StaffMemberDto): void {
    if (!this.canUpdate() || !this.canManage(member)) return;
    this.editingMember.set(member);
    this.selectedEditRoleId = member.roleId;
    this.editForm = {
      id: member.id,
      propertyId: member.propertyId || null,
      roleId: member.roleId,
      isActive: member.isActive
    };
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
    this.editingMember.set(null);
  }

  submitEdit(): void {
    if (!this.canUpdate() || this.submitting() || !this.editForm.id) return;

    const member = this.editingMember();
    if (!member || !this.canManage(member)) return;
    const role = this.allRoles().find(r => r.id === this.selectedEditRoleId && r.isActive !== false);
    if (!role) {
      this.alertService.toastError('Vui lòng chọn chức vụ đang hoạt động.');
      return;
    }
    this.editForm.roleId = role.id;
    this.editForm.staffRole = this.jobFor(role, member.staffRole);
    const payload = {
      ...this.editForm,
      propertyId: this.editForm.propertyId ?? '00000000-0000-0000-0000-000000000000'
    };

    this.submitting.set(true);
    this.staffService.updateStaffMember(this.editForm.id, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submitting.set(false);
        this.closeEditModal();
        this.alertService.toastSuccess('Cập nhật nhân sự thành công.');
        this.loadStaff();
        this.loadRoleOptions();
      },
      error: err => {
        this.submitting.set(false);
        const msg = err.error?.message || 'Không thể cập nhật thông tin nhân viên.';
        this.alertService.toastError(msg);
      }
    });
  }

  async restoreInheritance(member: StaffMemberDto): Promise<void> {
    if (!this.canManage(member) || !member.canRestoreInheritance || !this.canUpdate() || !this.canDelete()) return;
    if (!await this.alertService.confirmAction({
      title: 'Khôi phục quyền kế thừa?',
      text: `${member.fullName} sẽ được dùng quyền toàn chuỗi tại ${member.propertyName}. Phân công đã khóa sẽ bị gỡ.`,
      confirmButtonText: 'Khôi phục kế thừa',
      cancelButtonText: 'Hủy',
      icon: 'warning'
    })) return;
    if (this.destroyRef.destroyed || !this.canUpdate() || !this.canDelete()) return;
    this.staffService.restoreInheritance(member.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.alertService.toastSuccess('Đã khôi phục quyền kế thừa.');
        this.loadStaff();
        this.loadRoleOptions();
      },
      error: err => this.alertService.toastError(err.error?.message || 'Không thể khôi phục quyền kế thừa.')
    });
  }

  async confirmDelete(member: StaffMemberDto): Promise<void> {
    if (!this.canDelete() || !this.canManage(member)) return;
    const confirmed = await this.alertService.confirmDelete({
      title: 'Thu hồi phân công nhân sự?',
      text: `Thu hồi phân công của "${member.fullName}"? Nếu có quyền toàn chuỗi, phân công riêng tại chi nhánh sẽ được giữ ở trạng thái khóa.`
    });
    if (confirmed && !this.destroyRef.destroyed && this.canDelete()) {
      this.staffService.deleteStaffMember(member.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.alertService.toastSuccess('Đã thu hồi phân công nhân sự.');
          this.loadStaff();
          this.loadRoleOptions();
        },
        error: err => {
          const msg = err.error?.message || 'Không thể xóa phân công nhân sự.';
          this.alertService.toastError(msg);
        }
      });
    }
  }
}
