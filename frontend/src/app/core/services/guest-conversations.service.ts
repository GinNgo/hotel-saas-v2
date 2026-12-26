import { streamChat } from './chat-stream';
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AiChatLocation, AiChatResponse, ConversationMessage, GuestConversation } from '../models/ai.model';
import { GuestBookingSummaryDto } from '../models/guest-account.model';
import { ApiResponse } from '../models/api-response.model';

function payload<T>(res: ApiResponse<T>): T {
  if (res.data == null || res.success === false) throw new Error('Invalid conversation response');
  return res.data;
}

/** Private endpoints derive ownership from the current guest session. Never cache across accounts. */
@Injectable({ providedIn: 'root' })
export class GuestConversationsService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/guest/conversations';

  list(): Observable<GuestConversation[]> {
    return this.http.get<ApiResponse<GuestConversation[]>>(this.base).pipe(map(payload));
  }

  create(clientRequestId: string): Observable<GuestConversation> {
    return this.http.post<ApiResponse<GuestConversation>>(this.base, { clientRequestId }).pipe(map(payload));
  }

  messages(id: string): Observable<ConversationMessage[]> {
    return this.http.get<ApiResponse<ConversationMessage[]>>(this.messageUrl(id)).pipe(map(payload));
  }

  send(id: string, clientMessageId: string, message: string, location?: AiChatLocation,
       onText?: (text: string) => void): Observable<AiChatResponse> {
    const body = { clientMessageId, message, location };
    if (onText) return streamChat(this.http, this.messageUrl(id), body, onText);
    return this.http.post<ApiResponse<AiChatResponse>>(this.messageUrl(id), body).pipe(map(payload));
  }

  booking(id: string): Observable<Pick<GuestBookingSummaryDto, 'property' | 'roomTypeName' | 'checkInDate' | 'checkOutDate' | 'status'>> {
    return this.http.get<ApiResponse<GuestBookingSummaryDto>>(
      environment.apiUrl + '/guest/bookings/' + encodeURIComponent(id)
    ).pipe(map(payload), map(({ property, roomTypeName, checkInDate, checkOutDate, status }) =>
      ({ property, roomTypeName, checkInDate, checkOutDate, status })));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.base + '/' + encodeURIComponent(id));
  }

  private messageUrl(id: string): string {
    return this.base + '/' + encodeURIComponent(id) + '/messages';
  }
}
