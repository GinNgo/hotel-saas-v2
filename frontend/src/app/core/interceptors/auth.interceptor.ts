import { HttpContextToken, HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TokenStorageService } from '../services/token-storage.service';

// Chỉ bỏ qua việc tự gắn chi nhánh đang chọn. Quyền truy cập vẫn do API kiểm tra.
export const SKIP_ACTIVE_PROPERTY_HEADER = new HttpContextToken<boolean>(() => false);

/**
 * Tự động gắn:
 * 1. Authorization: Bearer <accessToken> vào mọi request nếu có token.
 * 2. X-Property-Id: <activePropertyId> nếu người dùng đã chọn chi nhánh làm việc,
 *    giúp bảo đảm nhất quán giữa header và token claims theo TenantPropertyContextMiddleware.
 */
export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const tokenStorage = inject(TokenStorageService);
  const token = tokenStorage.getAccessToken();
  const activePropertyId = tokenStorage.getActivePropertyId();

  const headers: Record<string, string> = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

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
  const isAuthPublic = publicAuthPaths.some(path => req.url.includes(path));

  if (activePropertyId && !isAuthPublic && !req.context.get(SKIP_ACTIVE_PROPERTY_HEADER)) {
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
