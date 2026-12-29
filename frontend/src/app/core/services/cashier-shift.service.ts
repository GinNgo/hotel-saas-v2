import { ListQueryService, ListOptions, DEFAULT_PAGE_SIZE } from './list-query.service';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  CashierShiftDto,
  CashierShiftHistoryResponse,
  CloseCashierShiftRequest,
  CurrentCashierShiftResponse,
  OpenCashierShiftRequest
} from '../models/cashier-shift.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class CashierShiftService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/cashier-shifts';

  getCurrentShift(): Observable<CurrentCashierShiftResponse> {
    return this.http
      .get<ApiResponse<CurrentCashierShiftResponse>>(`${this.baseUrl}/current`)
      .pipe(map(res => res.data ?? { hasActiveShift: false, shift: null }));
  }

  getHistory(pageNumber = 1, pageSize = DEFAULT_PAGE_SIZE, options: ListOptions = {}): Observable<CashierShiftHistoryResponse> {
    const params = ListQueryService.params({ ...options, page: pageNumber, pageSize }, 'pageNumber');

    return this.http
      .get<ApiResponse<CashierShiftHistoryResponse>>(`${this.baseUrl}/history`, { params })
      .pipe(map(res => res.data ?? { items: [], totalCount: 0, pageNumber, pageSize }));
  }

  openShift(payload: OpenCashierShiftRequest): Observable<CashierShiftDto> {
    return this.http
      .post<ApiResponse<CashierShiftDto>>(`${this.baseUrl}/open`, payload)
      .pipe(map(res => res.data!));
  }

  closeShift(shiftId: string, payload: CloseCashierShiftRequest): Observable<CashierShiftDto> {
    return this.http
      .post<ApiResponse<CashierShiftDto>>(`${this.baseUrl}/${shiftId}/close`, payload)
      .pipe(map(res => res.data!));
  }
}
