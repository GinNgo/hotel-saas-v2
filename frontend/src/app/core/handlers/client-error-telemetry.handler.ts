import { HttpBackend, HttpErrorResponse, HttpHeaders, HttpRequest } from '@angular/common/http';
import { ErrorHandler, Inject, Injectable, Injector, Optional } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from '../services/token-storage.service';

export const CORRELATION_ID_HEADER = 'X-Correlation-Id';
export const CLIENT_ERROR_TELEMETRY_PATH = '/platform/monitoring/client-errors';

const MAX_MESSAGE_LENGTH = 500;
const MAX_ROUTE_LENGTH = 200;
const MAX_ERROR_CODE_LENGTH = 64;
const MAX_CORRELATION_ID_LENGTH = 64;
const BURST_DEDUP_WINDOW_MS = 5_000;
const MAX_DEDUP_ENTRIES = 128;

export interface ClientErrorTelemetryPayload {
  correlationId: string;
  route: string;
  errorCode: string;
  httpStatus: number | null;
  message: string;
  clientTimestampUtc: string;
}

export interface ClientErrorReportInput {
  correlationId?: string | null;
  route?: string | null;
  errorCode?: string | null;
  httpStatus?: number | null;
  message: string;
  requestUrl?: string | null;
  clientTimestampUtc?: string;
}

/**
 * Generates a unique client correlation ID matching `cli-<timestamp36>-<random>`.
 */
export function generateClientCorrelationId(): string {
  const timestampPart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `cli-${timestampPart}-${randomPart}`.slice(0, MAX_CORRELATION_ID_LENGTH);
}

/**
 * Returns true for telemetry or health-probe URLs that must never generate telemetry loops or noise.
 */
export function isExcludedTelemetryUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  const normalized = url.trim().toLowerCase();
  return normalized.includes(CLIENT_ERROR_TELEMETRY_PATH) || normalized.includes('/health');
}

/**
 * Redacts PII and secrets (emails, VN phone numbers, Bearer/Apikey tokens, JWTs,
 * bank/card numbers, and lookupToken/PIN query params or fields) before leaving the browser.
 */
export function scrubTelemetryText(input: string | null | undefined): string {
  if (!input) {
    return '';
  }

  let sanitized = input;

  // 1. Bearer / Apikey authorization headers or strings
  sanitized = sanitized.replace(
    /\b(Bearer|Apikey)\s+[A-Za-z0-9\-._~+/]+=*/gi,
    '$1 [REDACTED]'
  );

  // 2. JWT tokens (eyJ...)
  sanitized = sanitized.replace(
    /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){1,2}\b/g,
    '[REDACTED]'
  );

  // 3. Query params & booking lookup routes containing lookupToken / PIN / tokens / secrets
  sanitized = sanitized.replace(
    /([?&](?:lookupToken|pin|access_token|refresh_token|token|password|secret|apiKey)=)[^&#\s]+/gi,
    '$1[REDACTED]'
  );
  sanitized = sanitized.replace(
    /(\/booking\/(?:status|hold)\/)[^/?#\s]+/gi,
    '$1[REDACTED]'
  );
  sanitized = sanitized.replace(
    /\b(lookupToken|pin|password|secret|accessToken|refreshToken|apiKey)\b(\s*[:=]\s*["']?)[^"',\s}&]+(["']?)/gi,
    '$1$2[REDACTED]$3'
  );

  // 4. Emails
  sanitized = sanitized.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    '***@***'
  );

  // 5. Vietnamese phone numbers (+84 / 84 / 0 followed by 3/5/7/8/9 and 8 digits)
  sanitized = sanitized.replace(
    /(^|[^A-Za-z0-9])((?:\+?84[ .-]?|0)(?:3|5|7|8|9)(?:[ .-]?\d){8})\b/g,
    '$1[REDACTED]'
  );

  // 6. Bank account / card numbers (labeled, spaced/dashed groups, or 9-19 consecutive digits)
  sanitized = sanitized.replace(
    /\b(accountNumber|bankAccount|stk|soTaiKhoan|cardNumber)\b(\s*[:=]\s*["']?)[0-9][0-9 -]{5,22}[0-9](["']?)/gi,
    '$1$2[REDACTED]$3'
  );
  sanitized = sanitized.replace(/\b\d{4}(?:[ -]\d{4}){2,4}\b/g, '[REDACTED]');
  sanitized = sanitized.replace(/(?<![0-9a-fA-F-])\d{9,19}(?![0-9a-fA-F-])/g, '[REDACTED]');

  return sanitized;
}

export function extractCorrelationIdFromHttpError(error: HttpErrorResponse): string | null {
  const fromHeader = error.headers?.get(CORRELATION_ID_HEADER)?.trim();
  if (fromHeader) {
    return fromHeader;
  }

  const body: unknown = error.error;
  if (body && typeof body === 'object' && 'correlationId' in body) {
    const raw = (body as { correlationId?: unknown }).correlationId;
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }
  }

  return null;
}

export function extractHttpErrorCode(error: HttpErrorResponse): string {
  const body: unknown = error.error;
  if (body && typeof body === 'object' && 'errorCode' in body) {
    const raw = (body as { errorCode?: unknown }).errorCode;
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }
  }
  return error.status === 0 ? 'HTTP_NETWORK_ERROR' : `HTTP_${error.status}`;
}

export function extractHttpErrorMessage(error: HttpErrorResponse): string {
  const body: unknown = error.error;
  if (body && typeof body === 'object' && 'message' in body) {
    const raw = (body as { message?: unknown }).message;
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }
  }
  if (typeof body === 'string' && body.trim()) {
    return body.trim();
  }
  if (error.message && error.message.trim()) {
    return error.message.trim();
  }
  return error.status === 0
    ? 'Network or CORS connection failure'
    : `HTTP ${error.status} ${error.statusText || 'Server Error'}`.trim();
}

function clampString(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

function unwrapError(error: unknown): unknown {
  if (error && typeof error === 'object' && 'rejection' in error) {
    const rejection = (error as { rejection?: unknown }).rejection;
    if (rejection !== undefined) {
      return rejection;
    }
  }
  return error;
}

function extractUnhandledErrorDetails(error: unknown): {
  errorCode: string;
  httpStatus: number | null;
  message: string;
  correlationId: string | null;
  requestUrl: string | null;
} {
  const unwrapped = unwrapError(error);

  if (unwrapped instanceof HttpErrorResponse) {
    return {
      errorCode: extractHttpErrorCode(unwrapped),
      httpStatus: unwrapped.status,
      message: extractHttpErrorMessage(unwrapped),
      correlationId: extractCorrelationIdFromHttpError(unwrapped),
      requestUrl: unwrapped.url
    };
  }

  if (unwrapped instanceof Error) {
    return {
      errorCode: unwrapped.name?.trim() || 'ANGULAR_UNHANDLED_ERROR',
      httpStatus: null,
      message: unwrapped.message?.trim() || unwrapped.name || 'Unhandled client error',
      correlationId: null,
      requestUrl: null
    };
  }

  if (typeof unwrapped === 'string') {
    return {
      errorCode: 'ANGULAR_UNHANDLED_ERROR',
      httpStatus: null,
      message: unwrapped.trim() || 'Unhandled client error',
      correlationId: null,
      requestUrl: null
    };
  }

  if (unwrapped && typeof unwrapped === 'object') {
    const record = unwrapped as Record<string, unknown>;
    const rawMsg = typeof record['message'] === 'string' ? record['message'] : '';
    const rawCode = typeof record['errorCode'] === 'string' ? record['errorCode'] : '';
    return {
      errorCode: rawCode.trim() || 'ANGULAR_UNHANDLED_ERROR',
      httpStatus: typeof record['status'] === 'number' ? record['status'] : null,
      message: rawMsg.trim() || 'Unhandled client error',
      correlationId: null,
      requestUrl: null
    };
  }

  return {
    errorCode: 'ANGULAR_UNHANDLED_ERROR',
    httpStatus: null,
    message: String(unwrapped || 'Unhandled client error'),
    correlationId: null,
    requestUrl: null
  };
}

/**
 * Tier-1 telemetry reporter sending sanitized client error events directly via HttpBackend
 * (bypassing all HttpInterceptors so failed telemetry never triggers toasts or recursion).
 */
@Injectable({ providedIn: 'root' })
export class ClientTelemetryReporter {
  private readonly recentErrorTimestamps = new Map<string, number>();

  constructor(@Optional() @Inject(Injector) private readonly injector?: Injector) {}

  report(input: ClientErrorReportInput): boolean {
    if (isExcludedTelemetryUrl(input.requestUrl) || isExcludedTelemetryUrl(input.route)) {
      return false;
    }

    const tokenStorage = this.resolveOptional(TokenStorageService);
    const accessToken = tokenStorage?.getAccessToken()?.trim() ?? '';
    if (!accessToken) {
      return false;
    }

    const httpBackend = this.resolveOptional(HttpBackend);
    if (!httpBackend) {
      return false;
    }

    const router = this.resolveOptional(Router);
    const rawRoute =
      input.route?.trim() ||
      router?.url?.trim() ||
      (typeof window !== 'undefined' ? window.location.pathname : '/') ||
      '/';

    const route = clampString(scrubTelemetryText(rawRoute) || '/', MAX_ROUTE_LENGTH);
    const message = clampString(
      scrubTelemetryText(input.message).trim() || 'Unhandled client error',
      MAX_MESSAGE_LENGTH
    );
    const errorCode = clampString(
      scrubTelemetryText(input.errorCode).trim() || 'CLIENT_ERROR',
      MAX_ERROR_CODE_LENGTH
    );
    const httpStatus =
      typeof input.httpStatus === 'number' && Number.isFinite(input.httpStatus)
        ? input.httpStatus
        : null;

    const now = Date.now();
    const dedupKey = `${errorCode}|${httpStatus ?? 'none'}|${route}|${message}`;
    const lastSentAt = this.recentErrorTimestamps.get(dedupKey);
    if (lastSentAt !== undefined && now - lastSentAt < BURST_DEDUP_WINDOW_MS) {
      return false;
    }

    this.pruneDedupMap(now);
    this.recentErrorTimestamps.set(dedupKey, now);

    const rawCorrelationId = input.correlationId?.trim();
    const correlationId = clampString(
      rawCorrelationId ? scrubTelemetryText(rawCorrelationId) : generateClientCorrelationId(),
      MAX_CORRELATION_ID_LENGTH
    );

    const payload: ClientErrorTelemetryPayload = {
      correlationId,
      route,
      errorCode,
      httpStatus,
      message,
      clientTimestampUtc: input.clientTimestampUtc ?? new Date().toISOString()
    };

    const apiBase = environment.apiUrl.replace(/\/$/, '');
    const endpoint = `${apiBase}${CLIENT_ERROR_TELEMETRY_PATH}`;
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      [CORRELATION_ID_HEADER]: correlationId
    });

    const req = new HttpRequest<ClientErrorTelemetryPayload>('POST', endpoint, payload, { headers });
    try {
      httpBackend.handle(req).subscribe({
        error: () => {
          // Swallow telemetry transport failures to prevent feedback loops.
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  private resolveOptional<T>(token: abstract new (...args: never[]) => T): T | null {
    if (!this.injector) {
      return null;
    }
    try {
      return this.injector.get(token, null);
    } catch {
      return null;
    }
  }

  private pruneDedupMap(now: number): void {
    if (this.recentErrorTimestamps.size < MAX_DEDUP_ENTRIES) {
      return;
    }
    for (const [key, timestamp] of this.recentErrorTimestamps.entries()) {
      if (now - timestamp >= BURST_DEDUP_WINDOW_MS) {
        this.recentErrorTimestamps.delete(key);
      }
    }
    while (this.recentErrorTimestamps.size >= MAX_DEDUP_ENTRIES) {
      const oldestKey = this.recentErrorTimestamps.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      this.recentErrorTimestamps.delete(oldestKey);
    }
  }
}

/**
 * Global Angular ErrorHandler forwarding unhandled Tier-1 frontend exceptions
 * to ClientTelemetryReporter without crashing in minimal test beds.
 */
@Injectable()
export class ClientErrorTelemetryHandler implements ErrorHandler {
  constructor(@Optional() @Inject(Injector) private readonly injector?: Injector) {}

  handleError(error: unknown): void {
    console.error(error);

    try {
      const reporter = this.resolveReporter();
      if (!reporter) {
        return;
      }

      const details = extractUnhandledErrorDetails(error);
      if (isExcludedTelemetryUrl(details.requestUrl)) {
        return;
      }

      reporter.report({
        correlationId: details.correlationId,
        errorCode: details.errorCode,
        httpStatus: details.httpStatus,
        message: details.message,
        requestUrl: details.requestUrl
      });
    } catch {
      // Telemetry must never break Angular's ErrorHandler boundary.
    }
  }

  private resolveReporter(): ClientTelemetryReporter | null {
    if (!this.injector) {
      return null;
    }
    try {
      return this.injector.get(ClientTelemetryReporter, null);
    } catch {
      return null;
    }
  }
}
