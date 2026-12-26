import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiService } from './ai.service';
import { GuestConversationsService } from './guest-conversations.service';
import { shouldBypassGlobalOverlay } from './loading-overlay.utils';

describe('Chat SSE', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('delivers complete frames once, including split CRLF and multiple events per read', () => {
    const partial = vi.fn();
    const done = vi.fn();
    TestBed.inject(AiService).sendChatMessage('Bạn là ai?', [], undefined, partial).subscribe(done);
    const req = TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/ai/chat'));
    expect(req.request.headers.get('Accept')).toContain('text/event-stream');
    expect(req.request.reportDownloadProgress).toBe(true);
    expect(shouldBypassGlobalOverlay('/api/ai/chat')).toBe(true);
    const read = (partialText: string) =>
      req.event({ type: HttpEventType.DownloadProgress, loaded: partialText.length, partialText });
    const start = 'event: delta\r\ndata: "Mình "\r\n\r';
    read(start);
    expect(partial).not.toHaveBeenCalled();
    const next = start + '\nevent: delta\ndata: "là "\n\nevent: delta\ndata: "AI"\n\n';
    read(next);
    read(next);
    expect(partial.mock.calls).toEqual([['Mình '], ['Mình là '], ['Mình là AI']]);
    expect(done).not.toHaveBeenCalled();
    const reply = { text: 'Mình là AI', recommendedRooms: [] };
    req.flush(next + 'event: done\ndata: ' + JSON.stringify(reply) + '\n\n');
    expect(done).toHaveBeenCalledExactlyOnceWith(reply);
    expect(partial).toHaveBeenCalledTimes(3);
  });

  it('rejects a truncated answer so the guest can retry', () => {
    const error = vi.fn();
    TestBed.inject(AiService).sendChatMessage('Hi', [], undefined, vi.fn()).subscribe({ error });
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/ai/chat'))
      .flush('event: delta\ndata: "Chào"\n\n');
    expect(error).toHaveBeenCalledOnce();
  });

  it('keeps a saved turn idempotent with a JSON-only server', () => {
    const done = vi.fn();
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(GuestConversationsService).send('c', 'turn', 'Hi', undefined, vi.fn()).subscribe(done);
    const req = http.expectOne(r => r.url.endsWith('/guest/conversations/c/messages'));
    expect(req.request.body.clientMessageId).toBe('turn');
    expect(req.request.headers.get('Accept')).toContain('text/event-stream');
    req.flush(JSON.stringify({ success: true, data: { text: 'Chào' } }));
    expect(done).toHaveBeenCalledExactlyOnceWith({ text: 'Chào' });
    http.verify();
  });
});
