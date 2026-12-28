import { HttpContextToken, HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { TokenStorageService } from '../services/token-storage.service';
import { environment } from '../../../environments/environment';

// Chỉ bỏ qua việc tự gắn chi nhánh đang chọn. Quyền truy cập vẫn do API kiểm tra.
export const SKIP_ACTIVE_PROPERTY_HEADER = new HttpContextToken<boolean>(() => false);

/**
 * Tự động gắn:
 * 1. Authorization: Bearer <accessToken> cho yêu cầu ngoài nhóm xác thực công khai.
 * 2. X-Property-Id: <activePropertyId> nếu người dùng đã chọn chi nhánh làm việc,
 *    giúp bảo đảm nhất quán giữa header và token claims theo TenantPropertyContextMiddleware.
 */
export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const tokenStorage = inject(TokenStorageService);
  const token = tokenStorage.getAccessToken();
  const activePropertyId = tokenStorage.getActivePropertyId();

  const headers: Record<string, string> = {};

  // Không gắn X-Property-Id cho các endpoint auth công khai
  const publicAuthPaths = [
    '/auth/login',
    '/auth/register',
    '/auth/partner-register',
    '/auth/refresh-token',
    '/auth/social-login',
    '/auth/google-login',
    '/auth/verify-phone-firebase',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/reset-password-phone',
    '/auth/confirm-email',
    '/auth/resend-confirmation'
  ];
  const isAuthPublic = publicAuthPaths.some(path => req.url.split(/[?#]/)[0].endsWith(path));
  // A background read or refresh must not adopt the newer tab's account or branch either.
  const isRefresh = req.url.split(/[?#]/)[0].endsWith('/auth/refresh-token');
  if ((!isAuthPublic || isRefresh) && tokenStorage.sessionChangedInAnotherTab()) {
    return throwError(() => new Error('Phiên đã thay đổi ở thẻ khác. Hãy tải lại trang trước khi tiếp tục.'));
  }

  // The booking assistant has no platform-admin scope. Keep the tab check above,
  // and leave staff membership checks and private customer history authenticated.
  const publicAdminChat = req.method === 'POST' && req.url === `${environment.apiUrl}/ai/chat`
    && tokenStorage.getDecodedToken()?.globalRole === 'SuperAdmin';

  if (token && !isAuthPublic && !publicAdminChat) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (activePropertyId && !isAuthPublic && !publicAdminChat && !req.context.get(SKIP_ACTIVE_PROPERTY_HEADER)) {
    headers['X-Property-Id'] = activePropertyId;
  }

  // Khi chạy trên môi trường preview Cloud Run (*.run.app) hoặc dev port 3000,
  // tự động chuyển tiếp qua proxy '/api' của Angular dev-server để tránh lỗi chặn CORS từ trình duyệt.
  let targetUrl = req.url;
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname.endsWith('.run.app') || window.location.port === '3000') &&
    targetUrl.startsWith('https://luxustay.duckdns.org/api')
  ) {
    targetUrl = targetUrl.replace('https://luxustay.duckdns.org/api', '/api');
  }

  if (Object.keys(headers).length > 0 || targetUrl !== req.url) {
    req = req.clone({ url: targetUrl, setHeaders: headers });
  }

  return next(req);
};
