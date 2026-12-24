import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { SupportRealtimeService, SupportSignal } from './support-realtime.service';

const unavailable = 'Không kết nối được cuộc gọi. Bạn vẫn có thể nhắn tin hoặc hẹn gọi lại.';
const microphone = 'Không mở được micro. Hãy kiểm tra quyền micro hoặc tiếp tục nhắn tin.';

interface Session {
  id: string;
  ticketId: string;
  caller: boolean;
  peer?: RTCPeerConnection;
  retry?: ReturnType<typeof setTimeout>;
  deadline?: ReturnType<typeof setTimeout>;
  heartbeat?: ReturnType<typeof setTimeout>;
  disconnectTimeout?: ReturnType<typeof setTimeout>;
  candidates: RTCIceCandidateInit[];
  offered: boolean;
  incoming: Promise<void>;
}

/** One ephemeral endpoint per inbox instance. Device identity never enters browser storage. */
@Injectable()
export class SupportVoiceService implements OnDestroy {
  private readonly realtime = inject(SupportRealtimeService);
  private readonly failures = new Subject<void>();
  readonly failed$ = this.failures.asObservable();
  readonly deviceId = globalThis.crypto?.randomUUID?.() ?? '';
  readonly phase = signal<'idle' | 'requesting' | 'ready' | 'connecting' | 'connected'>('idle');
  readonly error = signal<string | null>(null);
  readonly muted = signal(false);
  readonly playbackBlocked = signal(false);
  private generation = 0;
  private stream?: MediaStream;
  private audio?: HTMLAudioElement;
  private session?: Session;
  private readonly onPageHide = () => this.stop();

  constructor() {
    this.realtime.lost$.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.phase() !== 'idle') this.fail();
    });
    this.realtime.signals$.pipe(takeUntilDestroyed()).subscribe(({ callId, signal }) => {
      const current = this.session;
      if (!current || current.id !== callId || !current.peer) return;
      // Serialize remote descriptions and trickled ICE, even during async SDP negotiation.
      current.incoming = current.incoming
        .then(() => this.receive(current, signal))
        .catch(() => this.fail(current));
    });
    globalThis.addEventListener?.('pagehide', this.onPageHide);
  }

  async prepare(): Promise<boolean> {
    if (this.phase() !== 'idle') return false;
    this.error.set(null);
    if (!this.deviceId || this.realtime.state() !== 'connected' ||
        typeof RTCPeerConnection === 'undefined' || !globalThis.navigator?.mediaDevices?.getUserMedia) {
      this.error.set('Cần kết nối bảo mật và trình duyệt hỗ trợ gọi thoại. Bạn vẫn có thể nhắn tin.');
      return false;
    }
    const generation = ++this.generation;
    this.phase.set('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (generation !== this.generation) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      this.stream = stream;
      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState === 'ended') throw new Error('NoMicrophone');
      track.onended = () => {
        if (generation === this.generation) this.fail(this.session, microphone);
      };
      this.phase.set('ready');
      return true;
    } catch {
      if (generation === this.generation) {
        this.stop();
        this.error.set(microphone);
      }
      return false;
    }
  }

  async join(callId: string, caller: boolean, ticketId: string): Promise<boolean> {
    if (!this.stream || this.phase() !== 'ready' || !callId || !ticketId) {
      if (this.phase() === 'ready') this.stop();
      return false;
    }
    this.phase.set('connecting');
    const current: Session = {
      id: callId, ticketId, caller, candidates: [], offered: false, incoming: Promise.resolve(),
    };
    this.session = current;
    current.deadline = setTimeout(() => this.fail(current), 50000);
    void this.negotiate(current).catch(() => this.fail(current));
    return true;
  }

  private async negotiate(current: Session): Promise<void> {
    const config = await this.realtime.join(current.ticketId, current.id, this.deviceId);
    if (this.session !== current || !this.stream) return;
    if (!config) {
      // Caller may be ringing. The server only authorizes signaling after a successful answer.
      if (!current.caller) return this.fail(current);
      current.retry = setTimeout(() => {
        if (this.session === current) void this.negotiate(current).catch(() => this.fail(current));
      }, 1500);
      return;
    }

    clearTimeout(current.deadline);
    current.deadline = setTimeout(() => this.fail(current), 25000);
    const peer = new RTCPeerConnection(config);
    current.peer = peer;
    peer.onicecandidate = event => {
      if (this.session === current && event.candidate) {
        void this.realtime.send(current.id, {
          kind: 'candidate', value: JSON.stringify(event.candidate.toJSON()),
        }).catch(() => this.fail(current));
      }
    };
    peer.ontrack = event => {
      if (this.session !== current || event.track.kind !== 'audio') return;
      const audio = this.audio ??= new Audio();
      audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      void this.resumePlayback();
    };
    peer.onconnectionstatechange = () => {
      if (this.session !== current) return;
      clearTimeout(current.disconnectTimeout);
      switch (peer.connectionState) {
        case 'connected':
          clearTimeout(current.deadline);
          this.phase.set('connected');
          break;
        case 'disconnected':
          current.disconnectTimeout = setTimeout(() => this.fail(current), 6000);
          break;
        case 'closed':
        case 'failed':
          this.fail(current);
          break;
      }
    };
    this.stream.getAudioTracks().forEach(track => peer.addTrack(track, this.stream!));
    this.scheduleCheck(current);
    await this.realtime.send(current.id, { kind: 'ready' });
  }

  private scheduleCheck(current: Session): void {
    current.heartbeat = setTimeout(async () => {
      if (this.session !== current) return;
      try {
        const active = await this.realtime.check(current.id);
        if (this.session !== current) return;
        if (!active) return this.fail(current);
        this.scheduleCheck(current);
      } catch {
        this.fail(current);
      }
    }, 10000);
  }

  private async receive(current: Session, message: SupportSignal): Promise<void> {
    const peer = current.peer;
    if (!peer || this.session !== current) return;
    if (message.kind === 'ready') {
      // Either endpoint may join first. Only the caller offers; the callee echoes readiness.
      if (!current.caller) {
        await this.realtime.send(current.id, { kind: 'ready' });
      } else if (!current.offered) {
        current.offered = true;
        await this.describe(current, peer, await peer.createOffer());
      }
      return;
    }
    if (!message.value) return;
    if (message.kind === 'candidate') {
      const candidate: RTCIceCandidateInit = JSON.parse(message.value);
      if (peer.remoteDescription) await peer.addIceCandidate(candidate);
      else if (current.candidates.length < 128) current.candidates.push(candidate);
      return;
    }
    if (message.kind !== (current.caller ? 'answer' : 'offer') || peer.remoteDescription) return;
    await peer.setRemoteDescription({ type: message.kind, sdp: message.value });
    for (const candidate of current.candidates.splice(0)) await peer.addIceCandidate(candidate);
    if (!current.caller) await this.describe(current, peer, await peer.createAnswer());
  }

  private async describe(current: Session, peer: RTCPeerConnection, description: RTCSessionDescriptionInit): Promise<void> {
    if (this.session !== current || (description.type !== 'offer' && description.type !== 'answer')) return;
    await peer.setLocalDescription(description);
    if (this.session === current) {
      await this.realtime.send(current.id, { kind: description.type, value: description.sdp });
    }
  }

  async resumePlayback(): Promise<void> {
    const audio = this.audio;
    if (!audio) return;
    try {
      await audio.play();
      if (this.audio === audio) this.playbackBlocked.set(false);
    } catch {
      if (this.audio === audio) this.playbackBlocked.set(true);
    }
  }

  toggleMute(): void {
    if (!this.stream) return;
    this.muted.update(value => !value);
    this.stream.getAudioTracks().forEach(track => { track.enabled = !this.muted(); });
  }

  private fail(current?: Session, message = unavailable): void {
    if (current && current !== this.session) return;
    this.error.set(message);
    this.stop();
    this.failures.next();
  }

  stop(): void {
    this.generation++;
    const current = this.session;
    this.session = undefined;
    this.stream?.getTracks().forEach(track => {
      track.onended = null;
      track.stop();
    });
    this.stream = undefined;
    if (current) {
      clearTimeout(current.retry);
      clearTimeout(current.deadline);
      clearTimeout(current.heartbeat);
      clearTimeout(current.disconnectTimeout);
      current.peer?.close();
      void this.realtime.leave().catch(() => undefined);
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.srcObject = null;
      this.audio = undefined;
    }
    this.playbackBlocked.set(false);
    this.muted.set(false);
    this.phase.set('idle');
  }

  ngOnDestroy(): void {
    globalThis.removeEventListener?.('pagehide', this.onPageHide);
    this.stop();
    this.failures.complete();
  }
}
