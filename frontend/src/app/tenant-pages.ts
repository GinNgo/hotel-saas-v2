import type { Route } from '@angular/router';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

/** Routes are application-owned. A permission code from the API is never an import path. */
export interface TenantPage {
  readonly path: string;
  readonly label: string;
  readonly title: string;
  readonly icon: string;
  readonly permission: string;
  readonly action: number;
  readonly catalog?: boolean;
  readonly hideWhenGranted?: string;
  readonly canDeactivate?: Route['canDeactivate'];
  readonly loadComponent: NonNullable<Route['loadComponent']>;
}

export const tenantPageGroups: readonly { label: string; pages: readonly TenantPage[] }[] = [
  {
    label: 'nav.groupDailyOps',
    pages: [
      {
        path: 'reservations', permission: 'RESERVATIONS', action: 1,
        label: 'nav.reservations', title: 'Quản lý đặt phòng — LuxeStay',
        icon: 'pi-calendar text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/reservations/reservations.page').then(m => m.ReservationsPage),
      },
      {
        path: 'rooms', permission: 'ROOMS', action: 1,
        label: 'nav.rooms', title: 'Sơ đồ và lịch phòng — LuxeStay',
        icon: 'pi-th-large text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/rooms/rooms.page').then(m => m.RoomsPage),
      },
      {
        path: 'housekeeping', permission: 'HOUSEKEEPING', action: 1,
        label: 'nav.housekeeping', title: 'Quản lý buồng phòng — LuxeStay',
        icon: 'pi-sparkles text-amber-600 dark:text-amber-400',
        loadComponent: () => import('./features/housekeeping/housekeeping.page').then(m => m.HousekeepingPage),
      },
      {
        path: 'payments', permission: 'PAYMENTS', action: 1,
        label: 'nav.payments', title: 'Thu ngân & Giao dịch — LuxeStay',
        icon: 'pi-wallet text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/payments/payments.page').then(m => m.PaymentsPage),
      },
    ],
  },
  {
    label: 'nav.groupPropertySetup',
    pages: [
      {
        path: 'properties', permission: 'PROPERTIES', action: 1,
        label: 'nav.properties', title: 'Cơ sở & Chi nhánh — LuxeStay',
        icon: 'pi-building text-emerald-700 dark:text-emerald-400',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/properties/properties.page').then(m => m.PropertiesPage),
      },
      {
        path: 'room-types', permission: 'ROOM_TYPES', action: 1,
        label: 'nav.roomTypes', title: 'Danh mục loại phòng — LuxeStay',
        icon: 'pi-tags text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/room-types/room-types.page').then(m => m.RoomTypesPage),
      },
      {
        path: 'rates', permission: 'ROOM_TYPES', action: 1,
        label: 'nav.rates', title: 'Bảng giá phòng & Lịch sử hiệu lực — LuxeStay',
        icon: 'pi-dollar text-emerald-700 dark:text-emerald-400',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/rates/rates.page').then(m => m.RatesPage),
      },
      {
        path: 'service-catalog', permission: 'PROPERTIES', action: 4, catalog: true,
        label: 'nav.serviceCatalog', title: 'Dịch vụ & Minibar — LuxeStay',
        icon: 'pi-box text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/service-catalog/service-catalog.page').then(m => m.ServiceCatalogPage),
      },
      {
        path: 'policies', permission: 'PROPERTIES', action: 1,
        label: 'nav.policies', title: 'Chính sách & Mẫu in — LuxeStay',
        icon: 'pi-sliders-h text-emerald-700 dark:text-emerald-400',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/policies/policies.page').then(m => m.PoliciesPage),
      },
    ],
  },
  {
    label: 'nav.groupSalesGuests',
    pages: [
      {
        path: 'guests', permission: 'GUESTS', action: 1,
        label: 'nav.guests', title: 'Quản lý khách hàng (CRM) — LuxeStay',
        icon: 'pi-id-card text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/guests/guests.page').then(m => m.GuestsPage),
      },
      {
        path: 'promotions', permission: 'PROMOTIONS', action: 1,
        label: 'nav.promotions', title: 'Khuyến mãi & Mã ưu đãi — LuxeStay',
        icon: 'pi-ticket text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/promotions/promotions.page').then(m => m.PromotionsPageComponent),
      },
      {
        path: 'reviews', permission: 'REVIEWS', action: 1,
        label: 'nav.reviews', title: 'Đánh giá khách hàng — LuxeStay',
        icon: 'pi-star text-amber-500',
        loadComponent: () => import('./features/reviews/reviews.page').then(m => m.ReviewsPage),
      },
      {
        path: 'reports', permission: 'REPORTS', action: 1,
        label: 'nav.reports', title: 'Báo cáo & Thống kê — LuxeStay',
        icon: 'pi-chart-bar text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/reports/reports.page').then(m => m.ReportsPage),
      },
    ],
  },
  {
    label: 'nav.groupAdminSecurity',
    pages: [
      {
        path: 'staff', permission: 'STAFF', action: 1,
        label: 'nav.staff', title: 'Nhân sự và phân quyền — LuxeStay',
        icon: 'pi-users text-indigo-700 dark:text-indigo-400',
        loadComponent: () => import('./features/staff/staff.page').then(m => m.StaffPage),
      },
      {
        path: 'roles', permission: 'ROLES', action: 1, hideWhenGranted: 'STAFF',
        label: 'nav.roles', title: 'Quản lý phân quyền — LuxeStay',
        icon: 'pi-users text-indigo-700 dark:text-indigo-400',
        loadComponent: () => import('./features/staff/roles-management.component').then(m => m.RolesManagementComponent),
      },
      {
        path: 'subscriptions', permission: 'SUBSCRIPTIONS', action: 1,
        label: 'nav.subscriptions', title: 'Gói dịch vụ — LuxeStay',
        icon: 'pi-box text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/subscriptions/subscriptions.page').then(m => m.SubscriptionsPage),
      },
      {
        path: 'support-grants', permission: 'SUBSCRIPTIONS', action: 1,
        label: 'nav.supportGrants', title: 'Ủy quyền hỗ trợ — LuxeStay',
        icon: 'pi-key text-indigo-700 dark:text-indigo-400',
        loadComponent: () => import('./features/support-grants/support-grants.page').then(m => m.SupportGrantsPage),
      },
      {
        path: 'audit-logs', permission: 'AUDIT_LOGS', action: 1,
        label: 'nav.auditLogs', title: 'Nhật ký hoạt động — LuxeStay',
        icon: 'pi-history text-emerald-700 dark:text-emerald-400',
        loadComponent: () => import('./features/audit-logs/audit-logs.page').then(m => m.AuditLogsPage),
      },
    ],
  },
];

export const tenantPages = tenantPageGroups.flatMap(group => group.pages);
