import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ConfirmSubscriptionPaymentResultDto } from '../models/subscription.model';
import { ObservabilityStackStatusDto } from './system-health.service';

export type MonitoringServiceHealthStatus =
  | 'healthy'
  | 'degraded'
  | 'down'
  | 'unconfigured'
  | string;

export interface PlatformServiceHealthItemDto {
  key: 'postgres' | 'cache' | 'firebase' | 'smtp' | 'sepay' | string;
  name: string;
  status: MonitoringServiceHealthStatus;
  latencyMs: number;
  details: string;
}

export interface PlatformMonitoringHealthDto {
  checkedAtUtc: string;
  overallStatus: 'healthy' | 'degraded' | 'down' | string;
  services: PlatformServiceHealthItemDto[];
  observabilityStack: ObservabilityStackStatusDto;
}

export interface TierTraceEventDto {
  timestampUtc: string;
  level: string;
  source: string;
  errorCode?: string | null;
  message: string;
  statusCode?: number | null;
  elapsedMs?: number | null;
}

export interface CleanArchTierTraceDto {
  tierNumber: 1 | 2 | 3 | 4 | number;
  tierKey: 'client' | 'controller' | 'service' | 'data' | string;
  tierLabel: string;
  status: 'idle' | 'ok' | 'warn' | 'error' | string;
  eventCount: number;
  events: TierTraceEventDto[];
}

export interface PlatformTraceSummaryDto {
  correlationId: string;
  startedAtUtc: string;
  lastEventAtUtc: string;
  httpMethod: string;
  path: string;
  statusCode?: number | null;
  elapsedMs?: number | null;
  highestLevel: string;
  failedTier?: number | null;
  failedTierLabel?: string | null;
  vietnameseDiagnosis: string;
  suggestedAction: string;
  tiers: CleanArchTierTraceDto[];
}

export interface PlatformMonitoringTraceResultDto {
  checkedAtUtc: string;
  lokiAvailable: boolean;
  lokiError?: string | null;
  windowMinutes: number;
  totalTraces: number;
  traces: PlatformTraceSummaryDto[];
}

export interface TraceQueryParams {
  correlationId?: string;
  level?: 'ALL' | 'Error' | 'Warning' | string;
  minutes?: number;
  limit?: number;
}

export interface HttpTrafficSummaryDto {
  totalRequests: number;
  count2xx: number;
  count4xx: number;
  count429: number;
  count5xx: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
}

export interface SepayTransactionSnapshotDto {
  paymentId: string;
  confirmationCode: string;
  amountVnd: number;
  maskedReference: string;
  paidAtUtc: string;
}

export interface SepayReconciliationSummaryDto {
  recent24hCount: number;
  totalAmount24hVnd: number;
  recentTransactions: SepayTransactionSnapshotDto[];
}

export interface AiUsageLogSnapshotDto {
  id: string;
  feature: string;
  modelUsed: string;
  tokens: number;
  durationMs: number;
  isFallback: boolean;
  createdAtUtc: string;
}

export interface AiQuotaSummaryDto {
  modelName: string;
  calls24h: number;
  totalTokens24h: number;
  fallbackCount24h: number;
  recentLogs: AiUsageLogSnapshotDto[];
}

export interface PendingSubscriptionPaymentItemDto {
  paymentId: string;
  tenantId: string;
  tenantName: string;
  targetTier: number;
  targetTierName: string;
  amountVnd: number;
  referenceCode: string;
  createdAtUtc: string;
  status: string;
}

export interface SecurityAuditLogSnapshotDto {
  id: string;
  action: string;
  entityName: string;
  createdAtUtc: string;
}

export interface PlatformMonitoringOverviewDto {
  checkedAtUtc: string;
  windowMinutes: number;
  httpSummary: HttpTrafficSummaryDto;
  sepaySummary: SepayReconciliationSummaryDto;
  aiSummary: AiQuotaSummaryDto;
  pendingSubscriptionPayments: PendingSubscriptionPaymentItemDto[];
  recentSecurityAuditLogs: SecurityAuditLogSnapshotDto[];
}

interface ApiEnvelope<T> {
  data?: T;
}

function unwrapPayload<T>(res: ApiEnvelope<T> | T): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data;
  }
  return res as T;
}

/**
 * Service kết nối Trung tâm Giám sát 4 Tầng Clean Architecture (/api/platform/monitoring/*)
 * và thao tác duyệt nhanh gói SaaS cho SuperAdmin.
 */
@Injectable({ providedIn: 'root' })
export class PlatformMonitoringService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiUrl.replace(/\/$/, '');
  private readonly monitoringUrl = `${this.apiBase}/platform/monitoring`;

  getHealth(): Observable<PlatformMonitoringHealthDto> {
    return this.http
      .get<ApiEnvelope<PlatformMonitoringHealthDto> | PlatformMonitoringHealthDto>(
        `${this.monitoringUrl}/health`
      )
      .pipe(map(res => unwrapPayload(res)));
  }

  /** Request a new server-generated ID. Never send user input or an actual exception. */
  sendDemoEvent(): Observable<{ accepted: boolean; correlationId: string }> {
    return this.http.post<{ accepted: boolean; correlationId: string }>(
      this.monitoringUrl + '/client-errors',
      {
        route: '/booking/lookup',
        errorCode: 'DEMO_BOOKING_LOOKUP',
        message: '[DEMO] Minh họa lỗi hiển thị kết quả tra cứu đặt phòng. Không có giao dịch thật.'
      }
    );
  }

  getTraces(query: TraceQueryParams = {}): Observable<PlatformMonitoringTraceResultDto> {
    let params = new HttpParams();
    params = params.set('correlationId', (query.correlationId ?? '').trim());
    const normalizedLevel = query.level && query.level !== 'ALL' ? query.level : '';
    params = params.set('level', normalizedLevel);
    params = params.set('minutes', String(query.minutes ?? 120));
    params = params.set('limit', String(query.limit ?? 50));

    return this.http
      .get<ApiEnvelope<PlatformMonitoringTraceResultDto> | PlatformMonitoringTraceResultDto>(
        `${this.monitoringUrl}/traces`,
        { params }
      )
      .pipe(map(res => unwrapPayload(res)));
  }

  getOverview(minutes = 60): Observable<PlatformMonitoringOverviewDto> {
    const params = new HttpParams().set('minutes', String(minutes));
    return this.http
      .get<ApiEnvelope<PlatformMonitoringOverviewDto> | PlatformMonitoringOverviewDto>(
        `${this.monitoringUrl}/overview`,
        { params }
      )
      .pipe(map(res => unwrapPayload(res)));
  }

  confirmPendingSubscriptionPayment(
    paymentId: string,
    gatewayTransactionNo?: string | null
  ): Observable<ConfirmSubscriptionPaymentResultDto> {
    return this.http
      .post<ApiEnvelope<ConfirmSubscriptionPaymentResultDto> | ConfirmSubscriptionPaymentResultDto>(
        `${this.apiBase}/platform/subscriptions/payments/${encodeURIComponent(paymentId)}/confirm`,
        { gatewayTransactionNo: gatewayTransactionNo ?? null }
      )
      .pipe(map(res => unwrapPayload(res)));
  }
}
