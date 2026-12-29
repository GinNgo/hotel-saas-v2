import { ListQueryService, ListOptions, DEFAULT_PAGE_SIZE } from './list-query.service';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/api-response.model';
import { RoomTypeDto, CreateRoomTypeRequest, UpdateRoomTypeRequest } from '../models/room-type.model';

@Injectable({ providedIn: 'root' })
export class RoomTypeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/room-types`;

  getRoomTypes(search?: string, page = 1, pageSize = DEFAULT_PAGE_SIZE, options: ListOptions = {}): Observable<PagedResult<RoomTypeDto>> {
    const params = ListQueryService.params({ ...options, search: search ?? options.search, page, pageSize });

    return this.http.get<PagedResult<RoomTypeDto>>(this.apiUrl, { params });
  }

  getRoomTypeById(id: string): Observable<RoomTypeDto> {
    return this.http.get<RoomTypeDto>(`${this.apiUrl}/${id}`);
  }

  createRoomType(data: CreateRoomTypeRequest): Observable<RoomTypeDto> {
    const body = this.requestBody(data);
    return this.http.post<RoomTypeDto>(this.apiUrl + body.suffix, body.payload);
  }

  updateRoomType(id: string, data: UpdateRoomTypeRequest): Observable<RoomTypeDto> {
    const body = this.requestBody({ ...data, id });
    return this.http.put<RoomTypeDto>(this.apiUrl + '/' + id + body.suffix, body.payload);
  }

  getPhoto(id: string): Observable<Blob> {
    return this.http.get(this.apiUrl + '/photos/' + encodeURIComponent(id), { responseType: 'blob' });
  }

  private requestBody({ uploads, ...room }: CreateRoomTypeRequest & { id?: string }) {
    if (!uploads?.length) return { suffix: '', payload: room };
    const payload = new FormData();
    payload.set('room', JSON.stringify(room));
    for (const file of uploads) payload.append('photos', file, file.name);
    return { suffix: '/with-photos', payload };
  }

  deleteRoomType(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
