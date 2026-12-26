import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, Signal, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, auditTime, catchError, filter, fromEvent, interval, merge, startWith, switchMap, tap } from 'rxjs';
import { I18nService } from '../i18n/i18n.service';
import { REALTIME_TOAST_DURATION_MS } from '../../shared/components/notification-bell/notification-bell.model';
import { AuthService } from './auth.service';
import { ExperienceFlagsService } from './experience-flags.service';
import { NotificationService } from './notification.service';
import { SupportInboxService } from './support-inbox.service';
import { SupportRealtimeService } from './support-realtime.service';

/** One support connection per signed-in layout. Conversations stay in the inbox page. */
@Injectable()
export class SupportNotificationsService {
  private readonly auth = inject(AuthService);
  private readonly api = inject(SupportInboxService);
  private readonly notifications = inject(NotificationService);
  private readonly i18n = inject(I18nService);
  readonly realtime = inject(SupportRealtimeService);
  readonly flags = inject(ExperienceFlagsService);
  readonly user = toSignal(this.auth.currentUser$, { initialValue: this.auth.currentUser });
  readonly admin = computed(() => this.user()?.globalRole === 'SuperAdmin');
  readonly scope = computed(() => {
    const account = this.user();
    const property = this.auth.activePropertyId();
    if (!this.flags.support() || !account?.id) return null;
    if (!this.admin() && (account.globalRole !== 'TenantStaff' || !account.tenantId || !property))
      return null;
    return [account.id, account.tenantId, account.globalRole, property].join('/');
  });

  private readonly inboxCount = signal<Signal<number | null> | null>(null);
  private readonly snapshot = signal<{ scope: string; count: number } | null>(null);
  readonly count = computed(() => {
    const value = this.snapshot();
    return value && value.scope === this.scope() ? value.count : 0;
  });

  constructor() {
    effect(() => {
      const scope = this.scope();
      this.snapshot.set(null);
      if (scope) void this.realtime.connect();
      else void this.realtime.disconnect();
    });

    effect((onCleanup) => {
      const scope = this.scope();
      if (!scope) return;
      const inbox = this.inboxCount();
      if (inbox) {
        const count = inbox();
        if (count !== null) untracked(() => this.update(scope, count));
        return;
      }

      const retry = merge(
        interval(30000),
        fromEvent(window, 'online'),
        fromEvent(document, 'visibilitychange'),
      ).pipe(
        filter(() => !document.hidden && navigator.onLine !== false),
        tap(() => {
          if (this.realtime.state() === 'offline') void this.realtime.connect();
        }),
      );
      const request = merge(this.realtime.changed$, retry)
        .pipe(
          auditTime(150),
          startWith(undefined),
          switchMap(() =>
            this.api.attentionCount().pipe(
              catchError((err: unknown) => {
                if (err instanceof HttpErrorResponse && [401, 403, 404].includes(err.status))
                  this.snapshot.set(null);
                return EMPTY;
              }),
            ),
          ),
        )
        .subscribe((count) => this.update(scope, count));
      onCleanup(() => request.unsubscribe());
    });
  }

  /** Use the loaded, access-filtered list while the page is open, including local read receipts. */
  useInbox(count: Signal<number | null>, owner: DestroyRef) {
    this.inboxCount.set(count);
    owner.onDestroy(() => this.inboxCount.set(null));
  }

  private update(scope: string, count: number) {
    if (scope !== this.scope() || !Number.isSafeInteger(count) || count < 0) return;
    const previous = this.snapshot();
    this.snapshot.set({ scope, count });
    if (previous?.scope !== scope || count <= previous.count) return;
    this.notifications.info(
      this.i18n.pick('Có yêu cầu hỗ trợ mới hoặc tin nhắn chưa đọc.', 'New support ticket or unread message.'),
      this.i18n.pick('Hộp thư hỗ trợ', 'Support inbox'),
      REALTIME_TOAST_DURATION_MS,
    );
    this.notifications.playNotificationSound();
  }
}
