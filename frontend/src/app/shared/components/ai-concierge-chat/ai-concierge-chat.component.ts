import {
  Component,
  DestroyRef,
  Injector,
  inject,
  signal,
  ElementRef,
  viewChild,
  ChangeDetectionStrategy,
  afterNextRender
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AiChatLocation, AiChatMessage, AiChatResponse, SuggestedRoomCardDto } from '../../../core/models/ai.model';
import { AiSmartExtractedFiltersDto, RentalType } from '../../../core/models/public-booking.model';
import { readPublicStay } from '../../../core/models/public-stay-context';
import { AiService } from '../../../core/services/ai.service';
import { getStartOfNextDayUtc, resolveRoomThumbnail } from '../../../core/utils';
import { VndCurrencyPipe } from '../../pipes/vnd-currency.pipe';

interface ChatSubmission {
  message: string;
  history: AiChatMessage[];
  location?: AiChatLocation;
}

interface ChatThreadMessage extends AiChatMessage {
  id: number;
  timestamp: Date;
  markdown?: string;
  response?: AiChatResponse;
  retry?: ChatSubmission;
}

interface RoomBookingParams {
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  rentalType: RentalType;
}

const RENTAL_TYPE_BY_ID: Partial<Record<number, RentalType>> = { 1: 'Hourly', 2: 'Overnight', 3: 'Daily' };

/** Public booking assistant with inventory recommendations and retryable chat turns. */
@Component({
  selector: 'app-ai-concierge-chat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, A11yModule, RouterLink, VndCurrencyPipe],
  template: `
    <!-- Floating Trigger Button: compact 48x48 round FAB below 2xl (1536px) so it never overlaps
         max-w-7xl card CTAs/maps at 1440px; single-line label shown only from 2xl where side margins clear content.
         Pages with a sticky bottom CTA bar can raise it via the --ai-fab-offset CSS variable. -->
    <div
      data-testid="ai-fab-container"
      class="ai-fab-anchor fixed right-3 sm:right-4 2xl:right-6 z-50 flex flex-col items-end max-w-[calc(100vw-1.5rem)] pointer-events-none"
    >
      @if (!isOpen()) {
        <button
          #openButton
          type="button"
          (click)="open()"
          data-testid="ai-fab"
          class="pointer-events-auto group relative w-12 h-12 2xl:w-auto 2xl:h-auto min-h-11 min-w-11 flex items-center justify-center 2xl:justify-start gap-2 p-0 2xl:px-3.5 2xl:py-2.5 max-w-full bg-slate-900/95 hover:bg-slate-800 text-white rounded-full shadow-lg border border-slate-700/60 hover:shadow-xl motion-safe:hover:scale-105 motion-safe:transition-all duration-200 cursor-pointer"
          aria-label="Mở Trợ lý AI LuxeStay"
          title="Trợ lý AI LuxeStay"
          aria-haspopup="dialog"
        >
          <div class="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/15 shrink-0">
            <i class="pi pi-sparkles text-sm text-teal-300" aria-hidden="true"></i>
          </div>
          <span class="hidden 2xl:inline text-xs font-bold tracking-wide whitespace-nowrap pr-0.5" data-testid="ai-fab-label">
            Trợ lý AI LuxeStay
          </span>
        </button>
      }

      <!-- Chat Drawer / Modal Box -->
      @if (isOpen()) {
        <div
          cdkTrapFocus
          class="pointer-events-auto ai-dialog w-[calc(100vw-1.5rem)] max-w-[380px] sm:w-[400px] sm:max-w-[400px] h-[520px] sm:h-[560px] max-h-[85dvh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
          aria-label="Khung trò chuyện với Trợ lý AI LuxeStay"
          (keydown.escape)="closeOnEscape($event)"
        >
          <!-- Chat Header -->
          <div class="p-3.5 bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-900 text-white flex items-center justify-between gap-2 shadow-xs">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-inner shrink-0">
                <i class="pi pi-sparkles text-amber-300 text-base"></i>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 font-bold text-sm">
                  <span class="truncate">Trợ lý AI LuxeStay</span>
                </div>
                <div class="text-[11px] text-emerald-100 flex items-center gap-1 truncate">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0"></span>
                  <span class="truncate">Tích hợp Google Maps Data &amp; Đặt phòng</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="clearHistory()"
                [disabled]="loading()"
                class="min-h-11 min-w-11 flex items-center justify-center text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
              >
                <i class="pi pi-refresh text-xs"></i>
              </button>
              <button
                #closeButton
                type="button"
                (click)="close()"
                class="min-h-11 min-w-11 flex items-center justify-center text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Đóng khung chat"
                aria-label="Đóng khung chat"
              >
                <i class="pi pi-times text-sm"></i>
              </button>
            </div>
          </div>

          <!-- Quick Suggestion Chips & GPS Toggle -->
          <div class="px-3 py-2 bg-slate-50 border-b border-slate-100 space-y-1.5 min-w-0">
            <div class="flex items-center gap-1.5 overflow-x-auto max-w-full text-[11px]">
              <button
                type="button"
                (click)="toggleUserLocation()"
                [disabled]="locatingGps()"
                [ngClass]="userLocation()
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'"
                class="min-h-11 px-3 py-1.5 rounded-full border shrink-0 transition-colors font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                @if (locatingGps()) {
                  <i class="pi pi-spin pi-spinner spinner text-[11px]" aria-hidden="true"></i>
                  <span>Đang định vị...</span>
                } @else if (userLocation()) {
                  <i class="pi pi-map-marker text-[11px]"></i>
                  <span>Đã bật vị trí</span>
                } @else {
                  <i class="pi pi-map-marker text-[11px]"></i>
                  <span>Định vị gần tôi</span>
                }
              </button>
              <span class="text-slate-400 font-semibold shrink-0">Gợi ý:</span>
              @for (prompt of quickPrompts; track prompt) {
                <button
                  type="button"
                  (click)="sendQuickPrompt(prompt)"
                  [disabled]="loading()"
                  class="min-h-11 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200/90 hover:border-emerald-300 shrink-0 transition-colors font-medium cursor-pointer disabled:opacity-50"
                >
                  {{ prompt }}
                </button>
              }
            </div>
            @if (locationStatus()) {
              <div class="text-[10px] text-slate-500 px-1 flex items-center justify-between gap-2">
                <span>{{ locationStatus() }}</span>
                <button
                  type="button"
                  (click)="locationStatus.set(null)"
                  class="min-h-11 min-w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg"
                  aria-label="Đóng trạng thái định vị"
                >
                  <i class="pi pi-times text-[10px]"></i>
                </button>
              </div>
            }
          </div>

          <!-- Message Thread (Scrollable) -->
          <div
            #scrollContainer
            class="flex-1 p-3.5 space-y-3.5 overflow-y-auto bg-slate-50/50 text-xs"
            role="log"
            aria-live="polite"
            aria-label="Tin nhắn với Trợ lý AI"
          >
            @for (msg of messages(); track msg.id) {
              <div
                class="flex flex-col gap-1"
                [ngClass]="msg.role === 'user' ? 'items-end' : 'items-start'"
              >
                <div class="flex items-end gap-1.5 max-w-[88%] min-w-0">
                  @if (msg.role === 'assistant') {
                    <div class="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-[10px] shrink-0 mb-0.5">
                      <i class="pi pi-sparkles"></i>
                    </div>
                  }

                  <div
                    class="min-w-0 p-3 rounded-2xl leading-relaxed whitespace-pre-wrap break-words shadow-2xs"
                    [ngClass]="msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-2xs'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-2xs'"
                  >
                    @if (msg.markdown) {
                      <div class="[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5" [innerHTML]="msg.markdown"></div>
                    } @else {
                      {{ msg.content }}
                    }

                    @if (msg.retry; as submission) {
                      <button
                        type="button"
                        class="mt-2 min-h-11 px-3 rounded-lg border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-50 disabled:opacity-50"
                        [disabled]="loading()"
                        (click)="requestReply(submission, msg.id)"
                      >Thử lại</button>
                    }

                    @if (msg.response?.groundingChunks?.length) {
                      <div class="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                        <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                          <i class="pi pi-map-marker text-rose-500 text-[10px]"></i>
                          <span>Địa điểm trên Google Maps:</span>
                        </div>
                        <div class="flex flex-col gap-1">
                          @for (chunk of msg.response?.groundingChunks; track $index) {
                            @if (chunk.maps?.uri; as uri) {
                              <a
                                [href]="uri"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 underline hover:no-underline break-all"
                              >
                                <i class="pi pi-external-link text-[9px] shrink-0" aria-hidden="true"></i>
                                <span class="break-words">{{ chunk.maps?.title || 'Xem trên Google Maps' }}</span>
                              </a>
                            }
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>

                @if (msg.response; as response) {
                  @for (room of response.recommendedRooms; track room.roomTypeId; let index = $index) {
                    @let stay = bookingParams(room, response.extractedFilters);
                    @let nightlyPrice = room.nightlyPrice ?? room.basePriceNight;
                    <article class="min-w-0 w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-800">
                      <div class="flex items-start gap-3">
                        <div class="relative w-16 h-16 shrink-0 grid place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-500" aria-hidden="true">
                          <i class="pi pi-image"></i>
                          @if (resolveRoomThumbnail(room.roomTypeName, index, room.imageUrl); as thumbnail) {
                            <img #roomThumbnail [src]="thumbnail" alt="" loading="lazy" (error)="roomThumbnail.hidden = true" class="absolute inset-0 w-full h-full object-cover" />
                          }
                        </div>
                        <div class="min-w-0 grow">
                          <h3 class="text-sm font-bold break-words">{{ room.roomTypeName }}</h3>
                          <p class="text-slate-600 break-words">{{ room.propertyName }}</p>
                          @if (stay.rentalType !== 'Hourly' && nightlyPrice > 0) {
                            <p class="mt-1 font-semibold text-emerald-800">{{ nightlyPrice | vndCurrency }} / đêm</p>
                          } @else {
                            <p class="mt-1 text-slate-600">Xem giá khi giữ phòng</p>
                          }
                        </div>
                      </div>
                      <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                        @if (room.availableRooms != null) {
                          <span class="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">Còn {{ room.availableRooms }} phòng</span>
                        }
                        @if (room.bedType) { <span>{{ room.bedType }}</span> }
                        @if (room.squareMeters != null) { <span>{{ room.squareMeters }} m²</span> }
                      </div>
                      @if (room.estimatedPrice != null && room.availableRooms != null) {
                        <p class="mt-2 text-slate-700">Tổng ước tính <strong>{{ room.estimatedPrice | vndCurrency }}</strong></p>
                      }
                      @if (room.matchReason) { <p class="mt-2 break-words text-slate-700">{{ room.matchReason }}</p> }
                      <div class="mt-2 flex flex-wrap gap-2">
                        <a
                          [routerLink]="['/booking/properties', room.propertySlug]"
                          [queryParams]="stay"
                          [attr.aria-label]="'Xem chi tiết ' + room.roomTypeName + ' tại ' + room.propertyName"
                          (click)="close()"
                          class="inline-flex min-h-11 items-center justify-center rounded-lg border border-emerald-300 px-3 text-center font-semibold text-emerald-800 hover:bg-emerald-50"
                        >Xem chi tiết</a>
                        <a
                          routerLink="/booking/hold"
                          [queryParams]="{ ...stay, propertySlug: room.propertySlug }"
                          [attr.aria-label]="'Giữ phòng ngay: ' + room.roomTypeName + ' tại ' + room.propertyName"
                          (click)="close()"
                          class="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-3 text-center font-semibold text-white hover:bg-emerald-800"
                        >Giữ phòng ngay</a>
                      </div>
                    </article>
                  }
                }

                <span class="text-[9px] text-slate-400 px-1 tabular-nums">
                  {{ msg.timestamp | date:'HH:mm' }}
                </span>
              </div>
            }

            @if (loading()) {
              <div class="flex items-end gap-1.5 max-w-[85%] items-start">
                <div class="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-[10px] shrink-0">
                  <i class="pi pi-sparkles"></i>
                </div>
                <div class="p-3 rounded-2xl rounded-bl-2xs bg-white text-slate-500 border border-slate-200/80 flex items-center gap-2">
                  <i class="pi pi-spin pi-spinner spinner text-emerald-600 text-xs" aria-hidden="true"></i>
                  <span>Trợ lý AI đang tra cứu và soạn câu trả lời…</span>
                </div>
              </div>
            }
          </div>

          <!-- Input Footer -->
          <div class="p-3 bg-white border-t border-slate-200 flex items-start gap-2">
            <div class="flex-1 min-w-0">
              <textarea
                #draft
                [value]="userInput()"
                (input)="userInput.set(draft.value.slice(0, 500))"
                (keydown)="onInputKeydown($event)"
                placeholder="Ví dụ: Tìm phòng 2 khách ở Đà Lạt"
                aria-label="Nhập câu hỏi cho Trợ lý AI"
                aria-describedby="ai-chat-character-count"
                maxlength="500"
                rows="1"
                [disabled]="loading()"
                class="block w-full min-h-11 px-3 py-2 text-base rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none max-h-24 motion-safe:transition-colors"
              ></textarea>
              <div id="ai-chat-character-count" class="mt-1 text-right text-xs tabular-nums text-slate-600">{{ userInput().length }}/500 ký tự</div>
            </div>

            <button
              type="button"
              (click)="sendUserMessage()"
              [disabled]="loading() || !userInput().trim()"
              class="min-w-11 min-h-11 w-11 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              aria-label="Gửi tin nhắn"
            >
              <i class="pi pi-send text-xs"></i>
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    /* Safe bottom offset: clears the iOS home indicator and lets pages with a sticky bottom CTA
       raise the FAB by setting --ai-fab-offset on an ancestor (default 1rem, 1.25rem from sm). */
    .ai-fab-anchor {
      bottom: calc(var(--ai-fab-offset, 1rem) + env(safe-area-inset-bottom, 0px));
    }
    @media (min-width: 640px) {
      .ai-fab-anchor {
        bottom: calc(var(--ai-fab-offset, 1.25rem) + env(safe-area-inset-bottom, 0px));
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .ai-dialog, .ai-dialog * {
        animation: none;
        transition: none;
      }
    }
  `
})
export class AiConciergeChatComponent {
  private readonly aiService = inject(AiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');
  private readonly openButton = viewChild<ElementRef<HTMLButtonElement>>('openButton');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private nextMessageId = 1;

  protected readonly isOpen = signal(false);
  protected readonly loading = signal(false);
  protected readonly userLocation = signal<AiChatLocation | null>(null);
  protected readonly locatingGps = signal(false);
  protected readonly locationStatus = signal<string | null>(null);
  protected readonly userInput = signal('');
  protected readonly resolveRoomThumbnail = resolveRoomThumbnail;

  protected readonly quickPrompts = [
    'Tìm phòng 2 khách dưới 1 triệu ở Đà Lạt',
    'Khách sạn gần biển Đà Nẵng cuối tuần này',
    'Chính sách nhận / trả phòng?',
    'Phòng nghỉ theo giờ ở TP.HCM'
  ];

  protected readonly messages = signal<ChatThreadMessage[]>([
    {
      id: 0,
      role: 'assistant',
      content: 'Chào bạn! Tôi có thể giúp bạn tìm phòng, xem chính sách nhận trả phòng hoặc tìm địa điểm quanh khách sạn.',
      timestamp: new Date()
    }
  ]);

  /** Opens the dialog and moves focus to its close button after rendering. */
  protected open(): void {
    this.isOpen.set(true);
    afterNextRender({ write: () => this.closeButton()?.nativeElement.focus({ preventScroll: true }) }, {
      injector: this.injector,
    });
    this.scrollAfterRender();
  }

  /** Closes the dialog and restores focus once the opening button is rendered. */
  protected close(): void {
    this.isOpen.set(false);
    afterNextRender({ write: () => this.openButton()?.nativeElement.focus({ preventScroll: true }) }, {
      injector: this.injector,
    });
  }

  protected closeOnEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.close();
  }

  protected clearHistory(): void {
    this.messages.set([
      {
        id: 0,
        role: 'assistant',
        content: 'Đã làm mới cuộc trò chuyện. Bạn muốn tìm phòng hay hỏi thông tin về khách sạn?',
        timestamp: new Date()
      }
    ]);
  }

  protected toggleUserLocation(): void {
    if (this.userLocation()) {
      this.userLocation.set(null);
      this.locationStatus.set('Đã tắt định vị GPS.');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.locationStatus.set('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }

    this.locatingGps.set(true);
    this.locationStatus.set('Đang lấy tọa độ hiện tại...');

    const onSuccess = (pos: GeolocationPosition): void => {
      this.locatingGps.set(false);
      const latitude = Number(pos.coords.latitude.toFixed(6));
      const longitude = Number(pos.coords.longitude.toFixed(6));
      this.userLocation.set({ latitude, longitude });
      this.locationStatus.set(`Đã gắn GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) cho AI.`);
    };

    const onError = (err: GeolocationPositionError): void => {
      this.locatingGps.set(false);
      this.locationStatus.set(
        err.code === 1
          ? 'Bạn đã từ chối quyền định vị GPS.'
          : 'Không thể lấy vị trí hiện tại. Bạn vẫn có thể hỏi theo tên khu vực.'
      );
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err: GeolocationPositionError) => {
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(onSuccess, onError, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 300000
          });
        } else {
          onError(err);
        }
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
    );
  }

  protected sendQuickPrompt(prompt: string): void {
    this.userInput.set(prompt);
    this.sendUserMessage();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.sendUserMessage();
    }
  }

  /** Adds the guest bubble once and captures the request so retries use the same turn. */
  protected sendUserMessage(): void {
    const message = this.userInput().trim().slice(0, 500);
    if (!message || this.loading()) return;

    const history = this.messages()
      .filter(previous => previous.id !== 0 && !previous.retry)
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    this.messages.update(messages => [...messages, {
      id: this.nextMessageId++,
      role: 'user',
      content: message,
      timestamp: new Date()
    }]);
    this.userInput.set('');
    this.requestReply({ message, history, location: this.userLocation() ?? undefined }, this.nextMessageId++);
  }

  /** A retry replaces the assistant's error bubble at the original position. */
  protected requestReply(submission: ChatSubmission, replyId: number): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.scrollAfterRender();
    this.aiService.sendChatMessage(submission.message, submission.history, submission.location)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => this.finishReply({
          id: replyId,
          role: 'assistant',
          content: response.text,
          markdown: renderChatMarkdown(response.text),
          timestamp: new Date(),
          response,
        }),
        error: () => this.finishReply({
          id: replyId,
          role: 'assistant',
          content: 'Chưa thể nhận phản hồi từ Trợ lý AI. Bạn có thể gửi lại câu hỏi.',
          timestamp: new Date(),
          retry: submission,
        }),
      });
  }

  private finishReply(reply: ChatThreadMessage): void {
    this.messages.update(messages => messages.some(message => message.id === reply.id)
      ? messages.map(message => message.id === reply.id ? reply : message)
      : [...messages, reply]);
    this.loading.set(false);
    this.scrollAfterRender();
  }

  /** Waits for the thread or loading state to enter the DOM before measuring the scroll range. */
  private scrollAfterRender(): void {
    afterNextRender({
      earlyRead: () => {
        const thread = this.scrollContainer()?.nativeElement;
        return thread ? { thread, height: thread.scrollHeight } : null;
      },
      write: position => {
        if (position) position.thread.scrollTop = position.height;
      },
    }, { injector: this.injector });
  }

  /** Preserves the criteria used for inventory and fills in the remaining booking fields. */
  protected bookingParams(room: SuggestedRoomCardDto, filters: AiSmartExtractedFiltersDto): RoomBookingParams {
    const defaults = readPublicStay({});
    const rentalType = typeof filters.rentalType === 'number' ? RENTAL_TYPE_BY_ID[filters.rentalType] : filters.rentalType;
    return {
      roomTypeId: room.roomTypeId,
      checkInDate: filters.checkIn ?? defaults.checkInDate,
      checkOutDate: filters.checkOut ?? (filters.checkIn
        ? getStartOfNextDayUtc(filters.checkIn, 0).slice(0, 10)
        : defaults.checkOutDate),
      guests: filters.minGuests ?? Math.min(defaults.guests, room.maxOccupancy),
      // ConciergeInventory uses Overnight when the guest omits a booking mode.
      rentalType: rentalType ?? 'Overnight',
    };
  }
}

/** Escapes every untrusted character before emitting the small supported Markdown subset. */
function renderChatMarkdown(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const blocks: string[] = [];
  let list: 'ul' | 'ol' | undefined;

  for (const line of escaped.split(/\r?\n/)) {
    const formatted = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const item = /^\s*(?:(\d+)[.)]|[-*+])\s+(.+)$/.exec(formatted);
    const nextList = item ? (item[1] ? 'ol' : 'ul') : undefined;

    if (nextList !== list) {
      if (list) blocks.push(`</${list}>`);
      if (nextList) blocks.push(`<${nextList}>`);
      list = nextList;
    }
    blocks.push(item ? `<li>${item[2]}</li>` : formatted);
  }
  if (list) blocks.push(`</${list}>`);
  return blocks.join('\n');
}
