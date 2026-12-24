import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Subject } from 'rxjs';
import { SupportRealtimeService, SupportSignal } from './support-realtime.service';
import { SupportVoiceService } from './support-voice.service';

describe('SupportVoiceService', () => {
  const makeHub = () => ({
    state: signal('connected'),
    lost$: new Subject<void>(),
    signals$: new Subject<{ callId: string; signal: SupportSignal }>(),
    join: vi.fn().mockResolvedValue({ iceServers: [] }),
    send: vi.fn().mockResolvedValue(undefined),
    check: vi.fn().mockResolvedValue(true),
    leave: vi.fn().mockResolvedValue(undefined),
  });
  let hub: ReturnType<typeof makeHub>;
  let voice: SupportVoiceService;
  let track: { stop: ReturnType<typeof vi.fn>; enabled: boolean };
  let request: ReturnType<typeof vi.fn>;
  let peer: Peer;
  class Peer {
    constructor() { peer = this; }
    connectionState = 'new';
    onconnectionstatechange?: () => void;
    ontrack?: (event: unknown) => void;
    addTrack = vi.fn();
    close = vi.fn();
    createOffer = vi.fn().mockResolvedValue({ type: 'offer', sdp: 'offer' });
    createAnswer = vi.fn().mockResolvedValue({ type: 'answer', sdp: 'answer' });
    addIceCandidate = vi.fn();
    setLocalDescription = vi.fn();
    setRemoteDescription = vi.fn();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    hub = makeHub();
    track = { stop: vi.fn(), enabled: true };
    request = vi.fn().mockResolvedValue({ getTracks: () => [track], getAudioTracks: () => [track] });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: request } });
    vi.stubGlobal('RTCPeerConnection', Peer);
    TestBed.configureTestingModule({
      providers: [SupportVoiceService, { provide: SupportRealtimeService, useValue: hub }],
    });
    voice = TestBed.inject(SupportVoiceService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('requests audio only and keeps messaging available when permission is denied', async () => {
    request.mockRejectedValueOnce(new Error('denied'));
    expect(request).not.toHaveBeenCalled();
    expect(await voice.prepare()).toBe(false);
    expect(request).toHaveBeenCalledWith({ audio: true, video: false });
    expect(voice.error()).toContain('micro');
    expect(voice.phase()).toBe('idle');
    expect(hub.join).not.toHaveBeenCalled();
  });

  it('discards late microphone access after navigation', async () => {
    const pending = voice.prepare();
    voice.stop();
    expect(await pending).toBe(false);
    expect(track.stop).toHaveBeenCalledOnce();
    expect(voice.phase()).toBe('idle');
  });

  it('waits for the winning device and sends one offer for duplicate readiness', async () => {
    hub.join.mockResolvedValueOnce(null);
    await voice.prepare();
    await voice.join('a', true, 't');
    expect(hub.join).toHaveBeenCalledWith('t', 'a', voice.deviceId);
    expect(hub.send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    expect(hub.send).toHaveBeenCalledWith('a', { kind: 'ready' });
    for (const callId of ['another', 'a', 'a']) hub.signals$.next({ callId, signal: { kind: 'ready' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(peer.createOffer).toHaveBeenCalledOnce();
    expect(hub.send).toHaveBeenCalledTimes(2);
    expect(hub.send).toHaveBeenCalledWith('a', { kind: 'offer', value: 'offer' });
    peer.connectionState = 'connected';
    peer.onconnectionstatechange?.();
    expect(voice.phase()).toBe('connected');
    voice.toggleMute();
    expect(track.enabled).toBe(false);
    hub.lost$.next();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(peer.close).toHaveBeenCalledOnce();
    expect(voice.phase()).toBe('idle');
  });

  it('buffers early ICE and answers only its own call', async () => {
    await voice.prepare();
    await voice.join('a', false, 't');
    hub.signals$.next({ callId: 'a', signal: { kind: 'candidate', value: '{"candidate":"ice"}' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(peer.addIceCandidate).not.toHaveBeenCalled();
    hub.signals$.next({ callId: 'a', signal: { kind: 'offer', value: 'offer' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(peer.addIceCandidate).toHaveBeenCalledWith({ candidate: 'ice' });
    expect(hub.send).toHaveBeenCalledWith('a', { kind: 'answer', value: 'answer' });
  });

  it('stops the microphone on revoked call access and emits a single hangup', async () => {
    const failure = vi.fn();
    voice.failed$.subscribe(failure);
    hub.check.mockResolvedValueOnce(false);
    await voice.prepare();
    await voice.join('a', false, 't');
    await vi.advanceTimersByTimeAsync(30000);
    expect(failure).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(hub.leave).toHaveBeenCalledOnce();
  });

  it('never retries a cancelled call and releases microphone on timeout', async () => {
    hub.join.mockResolvedValue(null);
    await voice.prepare();
    await voice.join('a', true, 't');
    voice.stop();
    await vi.advanceTimersByTimeAsync(50000);
    expect(hub.join).toHaveBeenCalledOnce();
    await voice.prepare();
    await voice.join('b', true, 't');
    await vi.advanceTimersByTimeAsync(50000);
    expect(track.stop).toHaveBeenCalledTimes(2);
    expect(voice.phase()).toBe('idle');
  });
});
