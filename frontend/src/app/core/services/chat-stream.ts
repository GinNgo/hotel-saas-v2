import { HttpClient, HttpEventType } from '@angular/common/http';
import { defer, filter, map } from 'rxjs';
import { AiChatResponse } from '../models/ai.model';

function readReply(data: string): AiChatResponse {
  const value = JSON.parse(data);
  const reply = value?.data ?? value;
  if (value?.success === false || typeof reply?.text !== 'string' || !reply.text.trim()) {
    throw new Error('Invalid chat response');
  }
  return reply;
}

/** Angular exposes cumulative partialText. Consume only complete frames, once per subscription. */
export function streamChat(http: HttpClient, url: string, body: object, onText: (text: string) => void) {
  return defer(() => {
    let offset = 0;
    let text = '';
    let reply: AiChatResponse | undefined;
    return http.post(url, body, {
      headers: { Accept: 'text/event-stream, application/json' },
      observe: 'events',
      responseType: 'text',
      reportDownloadProgress: true,
    }).pipe(
      map(event => {
        if (event.type !== HttpEventType.DownloadProgress && event.type !== HttpEventType.Response) return;
        const final = event.type === HttpEventType.Response;
        const raw = (final ? event.body : event.partialText) ?? '';
        // Allow a JSON-only server during a rolling upgrade without retrying the POST.
        if (raw.trimStart().startsWith('{')) return final ? readReply(raw) : undefined;

        const frames = raw.slice(offset).split(/\r?\n\r?\n/);
        const tail = frames.pop() ?? '';
        offset = raw.length - tail.length;
        for (const frame of frames) {
          const lines = frame.split(/\r?\n/);
          const name = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
          const data = lines.filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n');
          if (name === 'delta' && !reply) {
            const part: unknown = JSON.parse(data);
            if (typeof part !== 'string') throw new Error('Invalid chat delta');
            text += part;
            onText(text);
          } else if (name === 'done') {
            reply = readReply(data);
          }
        }
        if (!final) return;
        if (!reply) throw new Error('Incomplete chat stream');
        return reply;
      }),
      filter((reply): reply is AiChatResponse => !!reply),
    );
  });
}
