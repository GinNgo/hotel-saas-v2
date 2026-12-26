import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SystemReadinessResponse {
  status?: string;
  database?: string;
  timestamp?: string;
}

export interface SystemReadinessResult {
  status: 'ready' | 'degraded' | 'unknown';
  database: 'connected' | 'unreachable' | 'unknown';
  timestamp: string;
  latencyMs: number;
  httpStatus: number;
  issue?: 'database' | 'invalid-response' | 'unavailable';
}

export interface ObservabilitySettingsDto {
  minimumLogLevel: string;
  metricsExportEnabled: boolean;
  structuredRequestLoggingEnabled: boolean;
  payloadLoggingEnabled: boolean;
  updatedAtUtc?: string | null;
  updatedByUserId?: string | null;
  lokiConfigured: boolean;
  prometheusConfigured: boolean;
  grafanaConfigured: boolean;
}

export interface UpdateObservabilitySettingsRequest {
  minimumLogLevel: string;
  metricsExportEnabled: boolean;
  structuredRequestLoggingEnabled: boolean;
  payloadLoggingEnabled: boolean;
}

export interface ObservabilityServiceStatusDto {
  name: string;
  status: string;
  latencyMs: number;
  details: string;
  version?: string | null;
}

export interface ObservabilityStackStatusDto {
  checkedAtUtc: string;
  settings: ObservabilitySettingsDto;
  services: ObservabilityServiceStatusDto[];
  prometheusScrapeHealth?: string | null;
  prometheusScrapeError?: string | null;
  lokiLabels: string[];
}

export interface LokiLogEntryDto {
  timestampUtc: string;
  level: string;
  container: string;
  tenantId: string;
  propertyId: string;
  userId: string;
  correlationId: string;
  statusCode?: number | null;
  elapsedMs?: number | null;
  errorCode?: string | null;
  message: string;
  requestPayload?: string | null;
  responsePayload?: string | null;
}

export interface LokiLogQueryResultDto {
  available: boolean;
  errorMessage?: string | null;
  query: string;
  windowMinutes: number;
  totalReturned: number;
  entries: LokiLogEntryDto[];
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Service kiểm tra sức khỏe trực tiếp của backend API & PostgreSQL qua GET /health/ready,
 * đồng thời kết nối SuperAdmin Platform Observability API (/api/platform/observability).
 */
@Injectable({ providedIn: 'root' })
export class SystemHealthService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiUrl.replace(/\/$/, '');
  private readonly readinessUrl = `${this.apiBase.replace(/\/api$/, '')}/health/ready`;
  private readonly observabilityUrl = `${this.apiBase}/platform/observability`;

  checkReadiness(): Observable<SystemReadinessResult> {
    const startedAt = nowMs();

    // Match the two HTTP/body pairs returned by WebApi. A proxy page or a
    // network error does not provide any evidence about database connectivity.
    const result = (httpStatus: number, body: SystemReadinessResponse | null): SystemReadinessResult => {
      const timing = {
        httpStatus,
        latencyMs: Math.max(0, Math.round(nowMs() - startedAt)),
        timestamp: typeof body?.timestamp === 'string' && Number.isFinite(Date.parse(body.timestamp))
          ? body.timestamp
          : new Date().toISOString()
      };
      if (httpStatus === 200 && body?.status === 'ready' && body.database === 'connected') {
        return { ...timing, status: 'ready', database: 'connected' };
      }
      if (httpStatus === 503 && body?.status === 'degraded' && body.database === 'unreachable') {
        return { ...timing, status: 'degraded', database: 'unreachable', issue: 'database' };
      }
      return {
        ...timing,
        status: 'unknown',
        database: 'unknown',
        issue: httpStatus === 200 || httpStatus === 503 ? 'invalid-response' : 'unavailable'
      };
    };

    return this.http.get<SystemReadinessResponse>(this.readinessUrl, { observe: 'response', timeout: 10000 }).pipe(
      map(res => result(res.status, res.body)),
      // Angular also reports invalid JSON on HTTP 200 through the error channel.
      catchError((err: HttpErrorResponse) => of(result(err.status || 0, err.status === 503 ? err.error : null)))
    );
  }

  getObservabilityStatus(): Observable<ObservabilityStackStatusDto> {
    return this.http.get<ObservabilityStackStatusDto>(`${this.observabilityUrl}/status`);
  }

  updateObservabilitySettings(
    request: UpdateObservabilitySettingsRequest
  ): Observable<ObservabilitySettingsDto> {
    return this.http.put<ObservabilitySettingsDto>(`${this.observabilityUrl}/settings`, request);
  }

  queryLokiLogs(params: {
    level?: string;
    search?: string;
    minutes?: number;
    limit?: number;
  }): Observable<LokiLogQueryResultDto> {
    let httpParams = new HttpParams();
    if (params.level && params.level !== 'ALL') {
      httpParams = httpParams.set('level', params.level);
    }
    if (params.search && params.search.trim().length > 0) {
      httpParams = httpParams.set('search', params.search.trim());
    }
    if (params.minutes !== undefined) {
      httpParams = httpParams.set('minutes', String(params.minutes));
    }
    if (params.limit !== undefined) {
      httpParams = httpParams.set('limit', String(params.limit));
    }

    return this.http.get<LokiLogQueryResultDto>(`${this.observabilityUrl}/logs`, {
      params: httpParams
    });
  }
}
