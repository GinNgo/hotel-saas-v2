import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, firstValueFrom, interval, takeUntil } from 'rxjs';
import {
  CallAction,
  SupportInboxService,
  SupportTicket,
} from '../../core/services/support-inbox.service';
import { SupportVoiceService } from '../../core/services/support-voice.service';
import { SupportInboxStore } from './support-inbox.store';
import { canCallBack, inCall } from './support-inbox.utils';

/** Voice participation is local to the tab that won the dial or answer mutation. */
@Injectable()
export class SupportCallStore {
  readonly voice = inject(SupportVoiceService);
  private readonly inbox = inject(SupportInboxStore);
  private readonly api = inject(SupportInboxService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly localId = signal<string | null>(null);
  readonly busy = signal(false);
  readonly now = signal(Date.now());
  readonly available = computed(
    () => this.inbox.flags.voice() && this.inbox.realtime.state() === 'connected',
  );
  readonly line = computed(() =>
    this.inbox.tickets().find((t) => t.call?.id === this.localId() && inCall(t)),
  );
  readonly incoming = computed(() =>
    this.inbox
      .tickets()
      .find((t) => t.call?.status === 'Ringing' && t.call.calleeId === this.inbox.user()?.id),
  );
  readonly visible = computed(() => this.line() ?? this.incoming());
  private generation = 0;
  private timedOutId?: string;

  constructor() {
    this.voice.failed$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.busy.set(false);
      this.end();
    });
    this.inbox.changedContext.pipe(takeUntilDestroyed()).subscribe(() => this.stop());
    this.destroyRef.onDestroy(() => this.stop());
    effect(() => {
      if (this.localId() && (!this.line() || !this.inbox.flags.voice()))
        untracked(() => this.stop());
    });
    interval(1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        const now = Date.now();
        this.now.set(now);
        const row = this.visible();
        if (
          row?.call?.status === 'Ringing' &&
          now >= Date.parse(row.call.expiresAt) &&
          !this.busy() &&
          row.call.id !== this.timedOutId
        ) {
          this.timedOutId = row.call.id;
          this.respond(row, 'timeout');
        }
      });
  }

  async start(ticket: SupportTicket, answer = false) {
    const call = ticket.call,
      admin = this.inbox.admin();
    if (
      !this.available() ||
      this.busy() ||
      this.line() ||
      !ticket.adminId ||
      !this.inbox.canRead(ticket)
    )
      return;
    if (answer) {
      if (!call || call.status !== 'Ringing' || call.calleeId !== this.inbox.user()?.id) return;
    } else if (
      inCall(ticket) ||
      this.incoming() ||
      (admin && !canCallBack(ticket.callback, Date.now()))
    )
      return;
    this.inbox.error.set('');
    this.busy.set(true);
    const generation = ++this.generation;
    try {
      if (!(await this.voice.prepare()) || generation !== this.generation) return;
      // A permission prompt can outlive an assignment, callback, or login.
      const fresh = this.inbox.tickets().find((t) => t.id === ticket.id);
      if (!this.available() || fresh?.version !== ticket.version) {
        this.voice.stop();
        this.inbox.refresh();
        return;
      }
      const operation = answer
        ? this.api.respond(ticket, call!.id, 'answer', this.voice.deviceId)
        : this.api.dial(ticket, this.voice.deviceId, admin ? ticket.callback!.id : undefined);
      const result = await firstValueFrom(
        operation.pipe(takeUntil(this.inbox.changedContext), takeUntilDestroyed(this.destroyRef)),
      );
      if (generation !== this.generation) return;
      this.inbox.apply(result);
      if (!result.call || !inCall(result)) {
        this.voice.stop();
        return;
      }
      this.localId.set(result.call.id);
      if (
        !(await this.voice.join(result.call.id, !answer, ticket.id)) &&
        generation === this.generation
      ) {
        this.busy.set(false);
        this.end();
      }
    } catch (err) {
      if (generation === this.generation) {
        this.stop();
        this.inbox.fail(err, ticket);
      }
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }

  end() {
    const row = this.line();
    if (row) this.respond(row, row.call?.status === 'Ringing' ? 'cancel' : 'hangup');
    else this.stop();
  }

  respond(ticket: SupportTicket, action: Exclude<CallAction, 'answer'>) {
    if (!ticket.call || this.busy()) return;
    // Release the microphone immediately, but retain the endpoint identity on transport
    // failure so the user can retry ending this call without joining a second time.
    const local = this.localId() === ticket.call.id;
    if (local) this.voice.stop();
    this.busy.set(true);
    this.api
      .respond(ticket, ticket.call.id, action, this.voice.deviceId)
      .pipe(
        takeUntil(this.inbox.changedContext),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (t) => {
          if (local) this.stop();
          this.inbox.apply(t);
        },
        error: (err) => {
          this.inbox.fail(err, ticket);
          this.inbox.refresh();
        },
      });
  }

  private stop() {
    this.generation++;
    this.voice.stop();
    this.localId.set(null);
    this.busy.set(false);
  }
}
