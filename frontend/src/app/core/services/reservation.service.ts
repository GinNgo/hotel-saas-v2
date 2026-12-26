import { loadAllPages } from '../utils/load-all-pages';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiEnvelope, ApiResponse, PagedResult, unwrapApiEnvelope } from '../models/api-response.model';
import {
  ReservationDto,
  ReservationDetailDto,
  RoomAvailabilityDto,
  CreateReservationRequest,
  QuoteDto,
  RentalType,
  ReservationStatus
} from '../models/reservation.model';
import { FolioDto, AdjustFolioItemRequest, AddFolioItemRequest, PaymentMethod } from '../models/payment.model';

function normalizeReservation<T extends ReservationDto>(reservation: T): T {
  const status = typeof reservation.status === 'string'
    ? ReservationStatus[reservation.status as keyof typeof ReservationStatus]
    : reservation.status;
  const rentalType = typeof reservation.rentalType === 'string'
    ? RentalType[reservation.rentalType as keyof typeof RentalType]
    : reservation.rentalType;
  const normalized = { ...reservation, status, rentalType };
  if (status === ReservationStatus.PendingPayment && reservation.holdExpiresAtUtc && reservation.holdEvaluatedAtUtc) {
    const remaining = Date.parse(reservation.holdExpiresAtUtc) - Date.parse(reservation.holdEvaluatedAtUtc);
    normalized.holdDeadlineMs = Date.now() + remaining;
  }
  return normalized;
}

export interface GetReservationsFilter {
  propertyId: string;
  status?: number;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CheckInOptionsRequest {
  applyEarlySurcharge?: boolean;
  checkInNotes?: string;
}

export interface CheckOutOptionsRequest {
  applyLateSurcharge?: boolean;
  overrideLateSurchargeAmount?: number | null;
  lateSurchargeOverrideReason?: string | null;
}

export interface GetAvailabilityFilter {
  propertyId: string;
  rentalType: RentalType;
  startAtUtc: string;
  endAtUtc: string;
  roomTypeId?: string;
  checkInDate?: string;
  checkOutDate?: string;
}

export interface CalculateQuoteRequest {
  propertyId: string;
  roomTypeId: string;
  rentalType: RentalType;
  startAtUtc: string;
  endAtUtc: string;
  checkInDate?: string;
  checkOutDate?: string;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/reservations`;
  private readonly quotesApiUrl = `${environment.apiUrl}/quotes`;

  /**
   * Retrieves a paginated list of reservations for the given property.
   */
  getReservations(filter: GetReservationsFilter): Observable<PagedResult<ReservationDto>> {
    let params = new HttpParams()
      .set('propertyId', filter.propertyId)
      .set('page', (filter.page ?? 1).toString())
      .set('pageSize', (filter.pageSize ?? 20).toString());

    if (filter.status !== undefined && filter.status !== null) {
      params = params.set('status', filter.status.toString());
    }
    if (filter.from) {
      params = params.set('from', filter.from);
    }
    if (filter.to) {
      params = params.set('to', filter.to);
    }
    if (filter.search && filter.search.trim()) {
      params = params.set('search', filter.search.trim());
    }

    return this.http
      .get<ApiEnvelope<PagedResult<ReservationDto>> | PagedResult<ReservationDto>>(this.apiUrl, { params })
      .pipe(
        map(res => {
          const result = unwrapApiEnvelope(res);
          return { ...result, items: (result.items ?? []).map(normalizeReservation) };
        })
      );
  }

  /**
   * Retrieves full details and immutable breakdown snapshot of a reservation.
   */
  getReservationById(id: string, propertyId: string): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    return this.http
      .get<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}`, { params })
      .pipe(map(res => normalizeReservation(unwrapApiEnvelope(res))));
  }

  /**
   * Creates a new internal booking with atomic locking and quote verification.
   */
  createReservation(request: CreateReservationRequest): Observable<ReservationDetailDto> {
    const headers: Record<string, string> = {};
    if (request.idempotencyKey) {
      headers['Idempotency-Key'] = request.idempotencyKey;
    }
    return this.http
      .post<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(this.apiUrl, request, { headers })
      .pipe(
        map(res => normalizeReservation(unwrapApiEnvelope(res))),
        tap(detail => this.broadcastLiveReservationPing('create', detail?.id, request.propertyId))
      );
  }

  /**
   * Checks room availability across physical rooms for a time interval with turnover buffer.
   */
  getAvailability(filter: GetAvailabilityFilter): Observable<RoomAvailabilityDto[]> {
    let params = new HttpParams()
      .set('propertyId', filter.propertyId)
      .set('rentalType', filter.rentalType.toString())
      .set('startAtUtc', filter.startAtUtc)
      .set('endAtUtc', filter.endAtUtc);

    if (filter.roomTypeId) {
      params = params.set('roomTypeId', filter.roomTypeId);
    }
    if (filter.checkInDate) {
      params = params.set('checkInDate', filter.checkInDate);
    }
    if (filter.checkOutDate) {
      params = params.set('checkOutDate', filter.checkOutDate);
    }

    return this.http
      .get<ApiEnvelope<RoomAvailabilityDto[]> | RoomAvailabilityDto[]>(`${this.apiUrl}/availability`, { params })
      .pipe(map(unwrapApiEnvelope));
  }

  /**
   * Computes authoritative price breakdown via Quote Engine.
   */
  calculateQuote(request: CalculateQuoteRequest): Observable<QuoteDto> {
    return this.http.post<ApiResponse<QuoteDto>>(`${this.quotesApiUrl}/calculate`, request).pipe(
      map(res => res.data as QuoteDto)
    );
  }

  /**
   * Check in a confirmed reservation. Transitions room to Occupied.
   */
  checkIn(id: string, propertyId: string, options?: CheckInOptionsRequest): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    const body = options?.applyEarlySurcharge || options?.checkInNotes ? options : null;
    return this.http
      .post<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}/check-in`, body, { params })
      .pipe(map(res => normalizeReservation(unwrapApiEnvelope(res))));
  }

  /**
   * Check out a checked-in reservation. Transitions room to Dirty, generates HousekeepingTask and Invoice.
   */
  settleAndCheckOut(id: string, propertyId: string,
    body: CheckOutOptionsRequest & { total: number; amount: number; method: PaymentMethod }
  ): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    return this.http
      .post<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}/settle-and-check-out`, body, { params })
      .pipe(
        map(res => normalizeReservation(unwrapApiEnvelope(res))),
        tap(() => this.broadcastLiveReservationPing('check-out', id, propertyId))
      );
  }

  checkOut(id: string, propertyId: string, options?: CheckOutOptionsRequest): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    const body = options && (options.applyLateSurcharge !== undefined || options.overrideLateSurchargeAmount !== undefined)
      ? options
      : null;
    return this.http
      .post<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}/check-out`, body, { params })
      .pipe(
        map(res => normalizeReservation(unwrapApiEnvelope(res))),
        tap(() => this.broadcastLiveReservationPing('check-out', id, propertyId))
      );
  }

  /**
   * Marks a confirmed reservation as No-Show, revoking SmartLock access.
   */
  markNoShow(id: string, propertyId: string, reason?: string): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    const body = reason ? { reason, propertyId } : null;
    return this.http.post<ApiResponse<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}/no-show`, body, { params }).pipe(
      map(res => {
        const dto = 'data' in res && res.data ? res.data : (res as ReservationDetailDto);
        return normalizeReservation(dto);
      }),
      tap(() => this.broadcastLiveReservationPing('no-show', id, propertyId))
    );
  }

  /**
   * Cancel a confirmed or pending reservation.
   */
  cancel(id: string, propertyId: string, reason?: string, initiatedByProperty = false): Observable<ReservationDetailDto> {
    const params = new HttpParams().set('propertyId', propertyId);
    const body = initiatedByProperty ? { reason, initiatedByProperty } : reason ? { reason } : {};
    return this.http
      .post<ApiEnvelope<ReservationDetailDto> | ReservationDetailDto>(`${this.apiUrl}/${id}/cancel`, body, { params })
      .pipe(
        map(res => normalizeReservation(unwrapApiEnvelope(res))),
        tap(() => this.broadcastLiveReservationPing('cancel', id, propertyId))
      );
  }

  /**
   * Retrieves reservations within a specific date window for Room Timeline / Gantt grid.
   */
  getTimelineReservations(propertyId: string, fromDate: string, toDate: string): Observable<ReservationDto[]> {
    return loadAllPages((page, pageSize) => this.getReservations({
      propertyId, from: fromDate, to: toDate, page, pageSize
    }));
  }

  adjustFolioItem(reservationId: string, lineId: string, request: AdjustFolioItemRequest): Observable<FolioDto> {
    return this.http
      .post<ApiEnvelope<FolioDto> | FolioDto>(this.apiUrl + '/' + reservationId + '/folio/items/' + lineId + '/adjustments', request)
      .pipe(map(unwrapApiEnvelope));
  }

  /**
   * Adds an incidental / minibar / service charge to the reservation folio.
   */
  addFolioItem(reservationId: string, request: AddFolioItemRequest): Observable<FolioDto> {
    let params = new HttpParams();
    if (request.propertyId) {
      params = params.set('propertyId', request.propertyId);
    }
    return this.http
      .post<ApiEnvelope<FolioDto> | FolioDto>(`${this.apiUrl}/${reservationId}/folio/items`, request, { params })
      .pipe(map(unwrapApiEnvelope));
  }

  /**
   * Cấp mới mã PIN Smart Lock 6 số cho đơn Confirmed / CheckedIn (G0-03).
   */
  regenerateSmartLockPin(id: string, propertyId: string, reason?: string): Observable<ReservationDetailDto> {
    let params = new HttpParams().set('propertyId', propertyId);
    if (reason?.trim()) {
      params = params.set('reason', reason.trim());
    }
    return this.http.post<ApiResponse<ReservationDetailDto> | ReservationDetailDto>(
      `${this.apiUrl}/${id}/smart-lock/regenerate`,
      null,
      { params }
    ).pipe(
      map(res => {
        const dto = 'data' in res && res.data ? res.data : (res as ReservationDetailDto);
        return normalizeReservation(dto);
      })
    );
  }

  /**
   * Thu hồi mã PIN Smart Lock hiện tại nhưng vẫn giữ lịch sử kiểm toán (G0-03).
   */
  revokeSmartLockPin(id: string, propertyId: string, reason?: string): Observable<ReservationDetailDto> {
    let params = new HttpParams().set('propertyId', propertyId);
    if (reason?.trim()) {
      params = params.set('reason', reason.trim());
    }
    return this.http.post<ApiResponse<ReservationDetailDto> | ReservationDetailDto>(
      `${this.apiUrl}/${id}/smart-lock/revoke`,
      null,
      { params }
    ).pipe(
      map(res => {
        const dto = 'data' in res && res.data ? res.data : (res as ReservationDetailDto);
        return normalizeReservation(dto);
      })
    );
  }

  private broadcastLiveReservationPing(action: string, reservationId?: string, propertyId?: string): void {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('hotelsaas-live-notifications');
        channel.postMessage({ action, reservationId, propertyId, timestamp: Date.now() });
        channel.close();
      }
    } catch {
      // Bỏ qua nếu môi trường không hỗ trợ BroadcastChannel
    }
  }
}
