import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HttpTransportType, LogLevel } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { TokenStorageService } from './token-storage.service';

export interface SupportSignal {
  kind: 'ready' | 'offer' | 'answer' | 'candidate';
  value?: string;
}

@Injectable()
export class SupportRealtimeService implements OnDestroy {
  private readonly tokens = inject(TokenStorageService);
  private connection?: HubConnection;
  private generation = 0;
  private readonly changes = new Subject<void>();
  private readonly signals = new Subject<{ callId: string; signal: SupportSignal }>();
  private readonly losses = new Subject<void>();
  readonly changed$ = this.changes.asObservable();
  readonly signals$ = this.signals.asObservable();
  readonly lost$ = this.losses.asObservable();
  readonly state = signal<'offline' | 'connecting' | 'connected' | 'reconnecting'>('offline');
  readonly connectionId = signal<string | null>(null);

  async connect(): Promise<void> {
    const generation = ++this.generation;
    await this.close();
    if (generation !== this.generation || !this.tokens.getAccessToken()) return;
    const hub = new HubConnectionBuilder()
      .withUrl('/hubs/support', {
        accessTokenFactory: () => this.tokens.getAccessToken() ?? '',
        transport: HttpTransportType.WebSockets | HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([1000, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.None)
      .build();
    this.connection = hub;
    this.state.set('connecting');
    const connected = () => {
      if (this.connection !== hub) return;
      this.connectionId.set(hub.connectionId);
      this.state.set('connected');
      this.changes.next();
    };
    hub.on('SupportChanged', () => {
      if (this.connection === hub) this.changes.next();
    });
    hub.on('SupportSignal', (callId: string, signal: SupportSignal) => {
      if (this.connection === hub) this.signals.next({ callId, signal });
    });
    hub.onreconnecting(() => {
      if (this.connection === hub) this.lost('reconnecting');
    });
    hub.onreconnected(connected);
    hub.onclose(() => {
      if (this.connection === hub) this.lost('offline');
    });
    try {
      await hub.start();
      connected();
    } catch {
      if (this.connection === hub) this.lost('offline');
    }
  }

  join(ticketId: string, callId: string, deviceId: string): Promise<RTCConfiguration | null> {
    return this.active().invoke('JoinCall', ticketId, callId, deviceId);
  }

  send(callId: string, signal: SupportSignal): Promise<void> {
    return this.active().invoke('Signal', callId, signal);
  }

  check(callId: string): Promise<boolean> {
    return this.active().invoke('CheckCall', callId);
  }

  async leave(): Promise<void> {
    if (this.state() === 'connected') await this.connection?.invoke('LeaveCall');
  }

  private active(): HubConnection {
    if (!this.connection || this.state() !== 'connected') throw new Error('SupportOffline');
    return this.connection;
  }

  private lost(state: 'offline' | 'reconnecting'): void {
    this.connectionId.set(null);
    this.state.set(state);
    this.losses.next();
  }

  async disconnect(): Promise<void> {
    this.generation++;
    await this.close();
  }

  private async close(): Promise<void> {
    const hub = this.connection;
    this.connection = undefined;
    this.lost('offline');
    if (hub) await hub.stop().catch(() => undefined);
  }

  ngOnDestroy(): void {
    void this.disconnect();
    this.changes.complete();
    this.signals.complete();
    this.losses.complete();
  }
}
