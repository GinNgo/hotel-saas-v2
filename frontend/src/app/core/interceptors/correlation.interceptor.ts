import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CORRELATION_ID_HEADER,
  ClientTelemetryReporter,
  extractCorrelationIdFromHttpError,
  extractHttpErrorCode,
  extractHttpErrorMessage,
  generateClientCorrelationId,
  isExcludedTelemetryUrl
} from '../handlers/client-error-telemetry.handler';

function isApiRequest(url: string): boolean {
  const apiBase = environment.apiUrl.replace(/\/$/, '');
  if (apiBase && (url === apiBase || url.startsWith(`${apiBase}/`) || url.startsWith(`${apiBase}?`))) {
    return true;
  }

  const isAbsoluteHttp = /^https?:\/\//i.test(url);
  try {
    const parsed = new URL(url, 'http://localhost');
    if (isAbsoluteHttp) {
      const apiBaseOrigin = /^https?:\/\//i.test(apiBase) ? new URL(apiBase).origin : null;
      const sameOrigin =
        typeof window !== 'undefined' &&
        Boolean(window.location?.origin) &&
        parsed.origin === window.location.origin;
      if (parsed.origin !== apiBaseOrigin && !sameOrigin) {
        return false;
      }
    }
    return parsed.pathname === '/api' || parsed.pathname.startsWith('/api/');
  } catch {
    return !isAbsoluteHttp && (url === '/api' || url.startsWith('/api/'));
  }
}

/**
 * Attaches X-Correlation-Id on outgoing API requests when missing and forwards
 * HTTP 5xx / network (status 0) errors to ClientTelemetryReporter transparently.
 */
export const correlationInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const reporter = inject(ClientTelemetryReporter, { optional: true });
  const apiRequest = isApiRequest(req.url);
  const existingCorrelationId = req.headers.get(CORRELATION_ID_HEADER)?.trim();
  const correlationId = existingCorrelationId || (apiRequest ? generateClientCorrelationId() : '');

  const correlatedReq =
    apiRequest && !existingCorrelationId
      ? req.clone({ setHeaders: { [CORRELATION_ID_HEADER]: correlationId } })
      : req;

  return next(correlatedReq).pipe(
    catchError((err: unknown) => {
      if (
        err instanceof HttpErrorResponse &&
        (err.status >= 500 || err.status === 0) &&
        !isExcludedTelemetryUrl(correlatedReq.url)
      ) {
        const resolvedCorrelationId =
          extractCorrelationIdFromHttpError(err) ?? (correlationId || null);

        try {
          reporter?.report({
            correlationId: resolvedCorrelationId,
            errorCode: extractHttpErrorCode(err),
            httpStatus: err.status,
            message: extractHttpErrorMessage(err),
            requestUrl: correlatedReq.url
          });
        } catch {
          // Telemetry failures must never disrupt errorInterceptor or caller streams.
        }
      }

      return throwError(() => err);
    })
  );
};
