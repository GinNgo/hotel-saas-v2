import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ApiEnvelope } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class PropertyArchiveService {
  private readonly http = inject(HttpClient);

  archive(id: string) {
    return this.http.post<ApiEnvelope<null>>(`${environment.apiUrl}/properties/${id}/archive`, {});
  }
}
