import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { customPlanTemplate } from '../../core/models/subscription.model';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize, takeUntil } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  SupportInboxService,
  SupportStaff,
  SupportTicket,
} from '../../core/services/support-inbox.service';
import { SupportVoiceService } from '../../core/services/support-voice.service';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LocalListService } from '../../core/services/list-query.service';
import { ListControlsComponent } from '../../shared/components/list-controls/list-controls.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SupportInboxStore } from './support-inbox.store';
import { SupportCallStore } from './support-call.store';
import {
  callbackWindow,
  callbackLabel,
  canCallBack,
  inCall,
  ticketNumber,
  toVietnamInput,
} from './support-inbox.utils';

type Panel = 'create' | 'handover' | 'schedule' | 'cancel';

@Component({
  selector: 'app-support-inbox',
  standalone: true,
  imports: [FormsModule, ListControlsComponent, PaginationComponent, BusinessDateTimePipe, PageHeaderComponent, EmptyStateComponent],
  providers: [SupportInboxStore, SupportCallStore, SupportVoiceService],
  templateUrl: './support-inbox.page.html',
  styleUrl: './support-inbox.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportInboxPage {
  readonly s = inject(SupportInboxStore);
  readonly calls = inject(SupportCallStore);
  readonly voice = this.calls.voice;
  readonly api = inject(SupportInboxService);
  readonly i = inject(I18nService);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('modal');
  private readonly feed = viewChild<ElementRef<HTMLElement>>('feed');
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private staffRequest?: Subscription;
  private createKey?: { subject: string; content: string; id: string };
  readonly panel = signal<Panel | null>(null);
  readonly snapshot = signal<SupportTicket | null>(null);
  readonly peers = signal<SupportStaff[]>([]);
  readonly loadingPeers = signal(false);
  readonly recipient = signal('');
  readonly target = computed(() => this.peers().find((p) => p.id === this.recipient()));
  readonly filter = signal<'all' | 'unread' | 'waiting'>('all');
  readonly tickets = new LocalListService(
    computed(() => {
      const filter = this.filter();
      return this.s.tickets().filter(t => filter === 'all' ||
        (filter === 'unread' ? t.unreadCount > 0 : !t.adminId));
    }),
    [
      { key: 'updatedAt', label: 'Cập nhật', labelEn: 'Updated', value: t => Date.parse(t.updatedAt) },
      { key: 'unread', label: 'Chưa đọc', labelEn: 'Unread', value: t => t.unreadCount },
      { key: 'subject', label: 'Tiêu đề', labelEn: 'Subject', value: t => t.subject }
    ],
    t => [t.subject, t.propertyName, t.ownerName, t.adminName, ticketNumber(t)].join(' '),
    () => this.filter()
  );
  readonly query = this.tickets.search;
  readonly results = this.tickets.results;
  readonly disabled = computed(() => this.s.saving() || this.s.sending() || this.calls.busy());
  readonly stale = computed(
    () => this.panel() !== 'create' && this.snapshot()?.version !== this.s.active()?.version,
  );
  readonly ticketNumber = ticketNumber;
  readonly inCall = inCall;
  readonly callbackLabel = callbackLabel;
  readonly canCallBack = canCallBack;
  readonly starts = signal('');
  readonly ends = signal('');
  readonly range = computed(() => callbackWindow(this.starts(), this.ends(), this.calls.now()));
  readonly subject = signal('');
  readonly content = signal('');
  readonly eligible = computed(() => {
    if (this.disabled() || this.stale()) return false;
    switch (this.panel()) {
      case 'create':
        return !!(this.subject().trim() && this.content().trim());
      case 'handover':
        return !!this.target() && this.s.flags.handover();
      case 'schedule':
        return !!this.range() && this.s.flags.voice();
      case 'cancel':
        return this.s.flags.support();
      default:
        return false;
    }
  });
  readonly modalTitle = computed(() => {
    switch (this.panel()) {
      case 'create':
        return this.i.pick('Tạo yêu cầu hỗ trợ', 'New support ticket');
      case 'schedule':
        return this.i.pick('Hẹn gọi lại', 'Schedule a callback');
      case 'handover':
        return this.i.pick('Bàn giao ca', 'Shift handover');
      default:
        return this.i.pick('Hủy lịch hẹn', 'Cancel callback');
    }
  });

  constructor() {
    const route = inject(ActivatedRoute, { optional: true });
    // The store resets on the first render as well as every later branch change.
    let consultationScope = route?.snapshot.queryParamMap.get('topic') === 'custom-plan'
      ? this.s.scope() : null;
    this.s.changedContext.pipe(takeUntilDestroyed()).subscribe(() => {
      this.close();
      this.tickets.reset();
      this.filter.set('all');
      const initialScope = consultationScope;
      consultationScope = null;
      if (!initialScope || initialScope !== this.s.scope() || this.s.admin()) return;
      this.subject.set(this.i.pick('Tư vấn gói riêng cho toàn chuỗi', 'Custom plan for the entire chain'));
      this.content.set(this.i.pick(customPlanTemplate, 'Please quote a custom plan for our chain.\nProperties: …\nRooms: …\nStaff: …\nFeatures and timeline: …'));
      this.open('create');
    });
    effect(() => {
      if (this.panel() && this.panel() !== 'create' && this.snapshot()?.id !== this.s.active()?.id)
        this.close();
    });
    effect(() => {
      const list = this.s.messages();
      const feed = this.feed()?.nativeElement;
      if (!list.length || !feed) return;
      if (
        feed.scrollHeight - feed.clientHeight - feed.scrollTop < 80 ||
        list.at(-1)?.senderId === this.s.user()?.id
      ) {
        afterNextRender(() => (feed.scrollTop = feed.scrollHeight), { injector: this.injector });
      }
    });
  }

  select(ticket: SupportTicket | null) {
    this.s.select(ticket);
    if (ticket)
      afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), {
        injector: this.injector,
      });
  }

  submitMessage(event: Event) {
    if (!(event instanceof KeyboardEvent)) return;
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    this.s.send();
  }

  open(panel: Panel) {
    this.s.error.set('');
    this.snapshot.set(this.s.active());
    this.panel.set(panel);
    if (panel === 'schedule') {
      const next = Math.ceil((Date.now() + 600000) / 900000) * 900000;
      this.starts.set(toVietnamInput(next));
      this.ends.set(toVietnamInput(next + 3600000));
    }
    if (panel === 'handover' && this.snapshot()) {
      const ticket = this.snapshot()!;
      this.loadingPeers.set(true);
      this.staffRequest = this.api
        .staff(ticket.id)
        .pipe(
          takeUntil(this.s.changedContext),
          finalize(() => this.loadingPeers.set(false)),
        )
        .subscribe({
          next: (peers) => this.peers.set(peers.filter((p) => p.id !== ticket.ownerId)),
          error: (err) => this.s.fail(err, ticket),
        });
    }
    afterNextRender(() => this.dialog()?.nativeElement.showModal(), { injector: this.injector });
  }

  close() {
    this.staffRequest?.unsubscribe();
    this.dialog()?.nativeElement.close();
    this.panel.set(null);
    this.snapshot.set(null);
    this.recipient.set('');
    this.peers.set([]);
    this.subject.set('');
    this.content.set('');
    this.createKey = undefined;
  }

  confirm() {
    if (!this.eligible()) return;
    const ticket = this.snapshot();
    if (this.panel() === 'create') {
      const subject = this.subject().trim(),
        content = this.content().trim();
      if (this.createKey?.subject !== subject || this.createKey.content !== content)
        this.createKey = { subject, content, id: crypto.randomUUID() };
      this.s.mutate(this.api.create(subject, content, this.createKey.id), (created) => {
        this.close();
        this.filter.set('all');
        this.tickets.reset();
        this.select(created);
      });
    } else if (ticket) {
      const target = this.target(),
        range = this.range();
      if (this.panel() === 'handover' && target) {
        this.s.mutate(this.api.handover(ticket, target.id), () => {
          this.close();
          this.s.notice.set(this.i.pick('Đã bàn giao cho ', 'Handed over to ') + target.name + '.');
        });
      } else if (this.panel() === 'schedule' && range) {
        this.s.mutate(this.api.schedule(ticket, range.startsAt, range.endsAt), () => this.close());
      } else if (this.panel() === 'cancel') {
        this.s.mutate(this.api.callback(ticket, 'cancel'), () => this.close());
      }
    }
  }
}
