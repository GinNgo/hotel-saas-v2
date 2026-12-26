import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { SKIP_OVERLAY_HEADER } from './loading-overlay.utils';

export interface SupportCallback {
  id: string;
  startsAt: string;
  endsAt: string;
  status: 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed' | 'Missed';
}

export interface SupportCall {
  id: string;
  ticketId: string;
  callerId: string;
  calleeId: string;
  status: 'Ringing' | 'Active' | 'Busy' | 'Cancelled' | 'Ended' | 'Missed';
  createdAt: string;
  answeredAt: string | null;
  endedAt: string | null;
  expiresAt: string;
  callbackId: string | null;
}

export interface SupportTicket {
  id: string;
  propertyId: string;
  propertyName: string;
  subject: string;
  ownerId: string;
  ownerName: string;
  adminId: string | null;
  adminName: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  unreadCount: number;
  callback: SupportCallback | null;
  call: SupportCall | null;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
  clientMessageId: string | null;
  kind: 'Text' | 'System';
}

export interface SupportStaff {
  id: string;
  name: string;
}

export type CallAction = 'answer' | 'busy' | 'cancel' | 'hangup' | 'timeout';

function payload<T>(response: ApiResponse<T>): T {
  if (!response.success || response.data == null) throw new Error('Missing support response');
  return response.data;
}

/** The server resolves the current property, staff and recipients from the authenticated session. */
@Injectable({ providedIn: 'root' })
export class SupportInboxService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/support/tickets';
  private readonly options = { headers: { [SKIP_OVERLAY_HEADER]: 'true' }, timeout: 15000 };

  tickets(): Observable<SupportTicket[]> {
    return this.get<SupportTicket[]>('');
  }

  attentionCount(): Observable<number> {
    return this.get<number>('/attention-count');
  }

  create(subject: string, content: string, clientMessageId: string) {
    return this.post<SupportTicket>('', { subject, content, clientMessageId });
  }

  messages(id: string, afterId?: string) {
    return this.get<SupportMessage[]>(
      '/' + id + '/messages' + (afterId ? '?afterId=' + encodeURIComponent(afterId) : ''),
    );
  }

  send(id: string, content: string, clientMessageId: string) {
    return this.post<SupportMessage>('/' + id + '/messages', { content, clientMessageId });
  }

  read(id: string, messageId: string) {
    return this.post<SupportTicket>('/' + id + '/read', { messageId });
  }

  staff(id: string) {
    return this.get<SupportStaff[]>('/' + id + '/staff');
  }

  claim(ticket: SupportTicket) {
    return this.change(ticket, 'claim');
  }

  handover(ticket: SupportTicket, toStaffId: string) {
    return this.change(ticket, 'handover', { toStaffId });
  }

  schedule(ticket: SupportTicket, startsAt: string, endsAt: string) {
    return this.change(ticket, 'callback', { startsAt, endsAt });
  }

  callback(ticket: SupportTicket, action: 'confirm' | 'cancel') {
    return this.change(ticket, 'callback/' + action);
  }

  dial(ticket: SupportTicket, deviceId: string, callbackId?: string) {
    return this.change(ticket, 'calls', callbackId ? { deviceId, callbackId } : { deviceId });
  }

  respond(ticket: SupportTicket, callId: string, action: CallAction, deviceId: string) {
    return this.change(ticket, 'calls/' + callId + '/' + action, { deviceId });
  }

  private change(ticket: SupportTicket, path: string, data: Record<string, string> = {}) {
    return this.post<SupportTicket>('/' + ticket.id + '/' + path, {
      expectedVersion: ticket.version,
      ...data,
    });
  }

  private get<T>(path: string) {
    return this.http.get<ApiResponse<T>>(this.url + path, this.options).pipe(map(payload<T>));
  }

  private post<T>(path: string, data: object) {
    return this.http
      .post<ApiResponse<T>>(this.url + path, data, this.options)
      .pipe(map(payload<T>));
  }
}
