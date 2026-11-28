import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { TokenStorageService } from '../services/token-storage.service';
import { NotificationService } from '../services/notification.service';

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

  if (!permission || !action) return true; // Không config → cho qua

  const isSuperAdmin = tokenStorage.getDecodedToken()?.globalRole === 'SuperAdmin';
  if (isSuperAdmin && permission !== 'AUDIT_LOGS') {
    notification.error('Trang này chỉ dành cho quản trị viên cơ sở lưu trú.');
    router.navigate(['/forbidden']);
    return false;
  }

  const canReadPlatformAudit = isSuperAdmin && permission === 'AUDIT_LOGS';
  const hasAccess = canReadPlatformAudit || tokenStorage.hasPermission(permission, action);

  if (hasAccess) {
    return true;
  }

  notification.error('Bạn không có quyền truy cập trang này.');
  router.navigate(['/forbidden']);
  return false;
};
