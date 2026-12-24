import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  Observable,
  Subject,
  Subscription,
  auditTime,
  finalize,
  fromEvent,
  interval,
  merge,
  takeUntil,
} from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthService } from '../../core/services/auth.service';
import { ExperienceFlagsService } from '../../core/services/experience-flags.service';
import {
  SupportInboxService,
  SupportMessage,
  SupportTicket,
} from '../../core/services/support-inbox.service';
import { SupportRealtimeService } from '../../core/services/support-realtime.service';

interface Draft {
  text: string;
  clientId?: string;
  failed?: boolean;
}

/** Ephemeral per-page state. Nothing from a support conversation goes into browser storage. */
@Injectable()
export class SupportInboxStore {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly api = inject(SupportInboxService);
  private readonly i18n = inject(I18nService);
  readonly realtime = inject(SupportRealtimeService);
  readonly flags = inject(ExperienceFlagsService);
  readonly user = toSignal(this.auth.currentUser$, { initialValue: this.auth.currentUser });
  readonly admin = computed(() => this.user()?.globalRole === 'SuperAdmin');
  readonly scope = computed(() => {
    const account = this.user();
    const property = this.auth.activePropertyId();
    return this.flags.support() && account && (this.admin() || property)
      ? [account.id, account.tenantId, account.globalRole, property].join('/')
      : null;
  });

  readonly tickets = signal<SupportTicket[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly active = computed(() => this.tickets().find((t) => t.id === this.selectedId()) ?? null);
  readonly messages = signal<SupportMessage[]>([]);
  readonly loading = signal(false);
  readonly opening = signal(false);
  readonly sending = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly draft = signal<Draft>({ text: '' });
  readonly changedContext = new Subject<void>();
  private readonly drafts = new Map<string, Draft>();
  private listRequest?: Subscription;
  private timelineRequest?: Subscription;
  private readRequest?: Subscription;
  private refreshQueued = false;
  private feedQueued = false;
  private readThrough: string | null = null;
  private readonly refreshEvents = new Subject<void>();

  constructor() {
    effect(() => {
      const scope = this.scope();
      untracked(() => {
        this.reset();
        if (scope) {
          this.refresh();
          void this.realtime.connect().catch(() => {
            /* HTTP fallback stays active. */
          });
        }
      });
    });
    this.destroyRef.onDestroy(() => this.reset());
    // Server invalidations must still revoke the former owner's view in a background tab.
    this.realtime.changed$.pipe(auditTime(150), takeUntilDestroyed()).subscribe(() => {
      if (this.scope()) this.refresh();
    });
    merge(
      this.refreshEvents,
      interval(15000),
      fromEvent(window, 'online'),
      fromEvent(document, 'visibilitychange'),
    )
      .pipe(auditTime(150), takeUntilDestroyed())
      .subscribe(() => {
        if (!this.scope() || document.hidden || navigator.onLine === false) return;
        if (this.realtime.state() === 'offline')
          void this.realtime.connect().catch(() => undefined);
        this.refresh();
      });
    fromEvent(window, 'offline')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.loadError.set(true));
  }

  private reset() {
    this.changedContext.next();
    this.drafts.clear();
    this.tickets.set([]);
    this.clearThread();
    this.error.set('');
    this.notice.set('');
    this.loadError.set(false);
    this.refreshQueued = false;
    void this.realtime.disconnect().catch(() => {
      /* The connection is already offline. */
    });
  }

  refresh() {
    if (!this.scope()) return;
    if (this.listRequest && !this.listRequest.closed) {
      this.refreshQueued = true;
      return;
    }
    this.loading.set(true);
    this.listRequest = this.api
      .tickets()
      .pipe(
        takeUntil(this.changedContext),
        finalize(() => {
          this.loading.set(false);
          if (this.refreshQueued) this.refreshEvents.next();
          this.refreshQueued = false;
        }),
      )
      .subscribe({
        next: (all) => {
          this.loadError.set(false);
          const allowed = all.filter((t) =>
            this.admin()
              ? !t.adminId || t.adminId === this.user()?.id
              : t.ownerId === this.user()?.id && t.propertyId === this.auth.activePropertyId(),
          );
          for (const id of this.drafts.keys())
            if (!allowed.some((t) => t.id === id)) this.drafts.delete(id);
          this.tickets.set(allowed);
          if (this.selectedId() && !this.active()) {
            this.clearThread();
            this.notice.set(
              this.i18n.pick(
                'Yêu cầu đã chuyển người phụ trách hoặc bạn không còn quyền xem.',
                'The ticket was reassigned or access has ended.',
              ),
            );
          }
          const ticket = this.active();
          if (ticket && this.canRead(ticket)) this.fetchMessages(ticket);
        },
        error: (err) => {
          this.loadError.set(true);
          if (this.accessError(err)) {
            this.tickets.set([]);
            this.drafts.clear();
            this.clearThread();
          }
        },
      });
  }

  canRead(ticket: SupportTicket) {
    return this.admin() ? ticket.adminId === this.user()?.id : ticket.ownerId === this.user()?.id;
  }

  select(ticket: SupportTicket | null) {
    if (this.sending() || this.saving() || this.selectedId() === (ticket?.id ?? null)) return;
    this.clearThread();
    this.error.set('');
    this.notice.set('');
    if (!ticket) return;
    this.selectedId.set(ticket.id);
    this.draft.set(this.drafts.get(ticket.id) ?? { text: '' });
    if (this.canRead(ticket)) this.fetchMessages(ticket);
  }

  private clearThread() {
    this.timelineRequest?.unsubscribe();
    this.readRequest?.unsubscribe();
    this.feedQueued = false;
    this.readThrough = null;
    this.messages.set([]);
    this.selectedId.set(null);
    this.draft.set({ text: '' });
  }

  private fetchMessages(ticket: SupportTicket) {
    if (this.timelineRequest && !this.timelineRequest.closed) {
      this.feedQueued = true;
      return;
    }
    const cursor = this.messages().at(-1)?.id;
    if (!cursor) this.opening.set(true);
    this.timelineRequest = this.api
      .messages(ticket.id, cursor)
      .pipe(
        takeUntil(this.changedContext),
        finalize(() => {
          this.opening.set(false);
          if (this.feedQueued) this.refreshEvents.next();
          this.feedQueued = false;
        }),
      )
      .subscribe({
        next: (rows) => {
          if (ticket.id !== this.selectedId()) return;
          const known = new Set(this.messages().map((m) => m.id));
          const added = rows.filter((m) => {
            if (m.ticketId !== ticket.id || known.has(m.id)) return false;
            known.add(m.id);
            return true;
          });
          if (added.length) this.messages.update((list) => [...list, ...added]);
          if (
            this.draft().failed &&
            added.some(
              (m) => m.clientMessageId === this.draft().clientId && m.senderId === this.user()?.id,
            )
          )
            this.setDraft('');
          const latest = this.messages().at(-1);
          if (
            latest &&
            !document.hidden &&
            this.readThrough !== latest.id &&
            (ticket.unreadCount > 0 || added.some((m) => m.senderId !== this.user()?.id))
          ) {
            this.markRead(ticket.id, latest.id);
          }
        },
        error: (err) => this.fail(err, ticket),
      });
  }

  private markRead(id: string, messageId: string) {
    this.readRequest?.unsubscribe();
    this.readThrough = messageId;
    this.readRequest = this.api
      .read(id, messageId)
      .pipe(takeUntil(this.changedContext))
      .subscribe({
        next: (r) =>
          this.tickets.update((rows) =>
            rows.map((t) => (t.id === id ? { ...t, unreadCount: r.unreadCount } : t)),
          ),
        error: (err) => {
          this.readThrough = null;
          if (this.accessError(err)) this.fail(err, this.active());
        },
      });
  }

  setDraft(text: string) {
    const id = this.selectedId();
    if (!id) return;
    this.draft.set({ text });
    if (text) this.drafts.set(id, { text });
    else this.drafts.delete(id);
  }

  send() {
    const ticket = this.active(),
      draft = this.draft(),
      content = draft.text.trim();
    if (
      !ticket ||
      !this.canRead(ticket) ||
      !content ||
      content.length > 2000 ||
      this.sending() ||
      this.saving()
    )
      return;
    const clientId = draft.clientId ?? crypto.randomUUID();
    this.error.set('');
    this.sending.set(true);
    this.api
      .send(ticket.id, content, clientId)
      .pipe(
        takeUntil(this.changedContext),
        finalize(() => this.sending.set(false)),
      )
      .subscribe({
        next: () => {
          if (ticket.id !== this.selectedId()) return;
          this.setDraft('');
          // Fetch from our previous cursor so a simultaneous incoming reply cannot be skipped.
          this.fetchMessages(ticket);
          this.refreshEvents.next();
        },
        error: (err) => {
          if (ticket.id !== this.selectedId()) return;
          const failed = { text: draft.text, clientId, failed: true };
          this.draft.set(failed);
          this.drafts.set(ticket.id, failed);
          this.fail(err, ticket);
        },
      });
  }

  mutate(request: Observable<SupportTicket>, onSuccess?: (ticket: SupportTicket) => void) {
    if (!this.scope() || this.saving() || this.sending()) return;
    const previous = this.active();
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    request
      .pipe(
        takeUntil(this.changedContext),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (ticket) => {
          this.saving.set(false);
          this.apply(ticket);
          if (previous?.id === ticket.id && !this.canRead(previous) && this.canRead(ticket)) {
            this.fetchMessages(ticket);
          }
          onSuccess?.(ticket);
          this.refreshEvents.next();
        },
        error: (err) => this.fail(err, previous),
      });
  }

  apply(ticket: SupportTicket) {
    // Ignore an older list response in flight while a mutation commits.
    this.listRequest?.unsubscribe();
    if (!this.canRead(ticket)) {
      this.drop(ticket.id);
      return;
    }
    this.tickets.update((rows) => {
      if (rows.some((t) => t.id === ticket.id && t.version > ticket.version)) return rows;
      return [ticket, ...rows.filter((t) => t.id !== ticket.id)];
    });
  }

  private drop(id: string) {
    this.drafts.delete(id);
    this.tickets.update((rows) => rows.filter((t) => t.id !== id));
    if (this.selectedId() === id) this.clearThread();
  }

  private accessError(err: unknown) {
    return err instanceof HttpErrorResponse && [401, 403, 404].includes(err.status);
  }

  fail(err: unknown, ticket: SupportTicket | null) {
    if (this.accessError(err)) {
      if (ticket) this.drop(ticket.id);
      this.error.set(
        this.i18n.pick(
          'Bạn không còn quyền xem yêu cầu này.',
          'You no longer have access to this ticket.',
        ),
      );
      return;
    }
    if (err instanceof HttpErrorResponse && err.status === 409) {
      this.error.set(
        this.i18n.pick(
          'Yêu cầu đã thay đổi. Kiểm tra lại người phụ trách và lịch hẹn trước khi thử lại.',
          'Ticket changed. Check the assignee and callback time before trying again.',
        ),
      );
      this.refresh();
    } else if (err instanceof HttpErrorResponse && err.status === 400) {
      this.error.set(
        this.i18n.pick(
          'Kiểm tra lại nội dung và thời gian đã chọn.',
          'Check your message and selected times.',
        ),
      );
    } else {
      this.error.set(
        this.i18n.pick(
          'Không thể kết nối. Hãy thử lại khi có mạng.',
          'Unable to connect. Try again when online.',
        ),
      );
    }
  }
}
