import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { TokenStorageService } from '../services/token-storage.service';
import { NotificationService } from '../services/notification.service';

/** The room grid loads room types and reservations on entry. */
export const isCatalogManager = (role?: string | null): boolean => role === 'Owner' || role === 'Manager';

export const ROOM_GRID_READ_PERMISSIONS = ['ROOMS', 'ROOM_TYPES', 'RESERVATIONS'] as const;

/**
 * Enforces the action mask configured in route data. SuperAdmin can enter the shared audit page
 * because it uses the separate platform audit API for that role. Tenant audit list and detail
 * require the dedicated AUDIT_LOGS grant, so the guard uses the same bitmask as the API.
 * @param route Route snapshot containing the required permission code and action mask.
 * @returns Whether navigation may proceed. Denied navigation is redirected to the forbidden page.
 */
export const permissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const tokenStorage = inject(TokenStorageService);
  const notification = inject(NotificationService);
  const router = inject(Router);

  const permission = route.data['permission'] as string;
  const action = route.data['action'] as number;

  if (typeof permission !== 'string' || !permission.trim() || !Number.isSafeInteger(action) || action <= 0) {
    notification.error('Trang chưa được cấu hình quyền truy cập.');
    return router.createUrlTree(['/forbidden']);
  }

  const isSuperAdmin = tokenStorage.getDecodedToken()?.globalRole === 'SuperAdmin';
  if (isSuperAdmin && permission !== 'AUDIT_LOGS') {
    notification.error('Trang này chỉ dành cho quản trị viên cơ sở lưu trú.');
    router.navigate(['/forbidden']);
    return false;
  }

  const canReadPlatformAudit = isSuperAdmin && permission === 'AUDIT_LOGS';
  const canManageCatalog = route.data['catalog'] !== true ||
    (isCatalogManager(tokenStorage.getDecodedToken()?.staffRole) && tokenStorage.hasPermission('RESERVATIONS', 1));
  const hasAccess = canManageCatalog && (canReadPlatformAudit || (permission === 'ROOMS'
    ? ROOM_GRID_READ_PERMISSIONS.every(code => tokenStorage.hasPermission(code, action))
    : tokenStorage.hasPermission(permission, action)));

  if (hasAccess) {
    return true;
  }

  notification.error('Bạn không có quyền truy cập trang này.');
  router.navigate(['/forbidden']);
  return false;
};
