import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  SmartLockAccessLogDto,
  SmartLockDeviceDto,
  SmartLockDeviceListResponse,
  SmartLockTestResultDto,
  UpsertSmartLockDeviceRequest
} from '../models/smart-lock.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class SmartLockService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/smart-locks';

  getDevices(roomId?: string): Observable<SmartLockDeviceListResponse> {
    let params = new HttpParams();
    if (roomId) {
      params = params.set('roomId', roomId);
    }
    return this.http
      .get<ApiResponse<SmartLockDeviceListResponse>>(`${this.baseUrl}/devices`, { params })
      .pipe(map(res => res.data ?? { items: [], totalCount: 0 }));
  }

  upsertDevice(payload: UpsertSmartLockDeviceRequest): Observable<SmartLockDeviceDto> {
    return this.http
      .put<ApiResponse<SmartLockDeviceDto>>(`${this.baseUrl}/devices`, payload)
      .pipe(map(res => res.data!));
  }

  getAccessLogs(roomId?: string, limit = 50): Observable<SmartLockAccessLogDto[]> {
    let params = new HttpParams().set('limit', limit.toString());
    if (roomId) {
      params = params.set('roomId', roomId);
    }
    return this.http
      .get<ApiResponse<SmartLockAccessLogDto[]>>(`${this.baseUrl}/access-logs`, { params })
      .pipe(map(res => res.data ?? []));
  }

  triggerTestConnection(roomId: string): Observable<SmartLockTestResultDto> {
    return this.http
      .post<ApiResponse<SmartLockTestResultDto>>(`${this.baseUrl}/devices/${roomId}/test`, {})
      .pipe(map(res => res.data!));
  }
}
