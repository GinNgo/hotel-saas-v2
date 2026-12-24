import {
  Component,
  DestroyRef,
  Injector,
  Input,
  OnChanges,
  SimpleChanges,
  computed,
  inject,
  signal,
  ElementRef,
  viewChild,
  ChangeDetectionStrategy,
  afterNextRender
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, of, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { GuestBookingSummaryDto } from '../../../core/models/guest-account.model';
import { GuestConversationsService } from '../../../core/services/guest-conversations.service';
import { GuestConversation, AiChatLocation, AiChatMessage, AiChatResponse, SuggestedRoomCardDto } from '../../../core/models/ai.model';
import { AiSmartExtractedFiltersDto, RentalType } from '../../../core/models/public-booking.model';
import { readPublicStay } from '../../../core/models/public-stay-context';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AiService } from '../../../core/services/ai.service';
import { getStartOfNextDayUtc, resolveRoomThumbnail } from '../../../core/utils';
import { VndCurrencyPipe } from '../../pipes/vnd-currency.pipe';

interface ChatSubmission {
  clientMessageId: string;
  message: string;
  history: AiChatMessage[];
  location?: AiChatLocation;
}

interface ChatThreadMessage extends AiChatMessage {
  id: number;
  timestamp: Date;
  markdown?: string;
  localEnglishText?: string;
  response?: AiChatResponse;
  retry?: ChatSubmission;
  restored?: boolean;
}

interface RoomBookingParams {
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  durationHours?: number;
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
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 bg-[var(--surface-overlay)]" aria-hidden="true" (click)="close()"></div>
    }
    @if (showFloatingTrigger || isOpen()) {
      <div
        data-testid="ai-fab-container" [style.z-index]="isOpen() ? 1001 : null"
        class="fixed flex flex-col items-end max-w-[calc(100vw-1.5rem)] pointer-events-none"
        [ngClass]="isOpen()
          ? 'bottom-3 right-3 sm:bottom-3 sm:right-6 z-50'
          : 'right-3 sm:right-4 xl:right-6 ai-fab-anchor z-30'"
      >
        @if (!isOpen() && showFloatingTrigger) {
          <button
            #openButton
            type="button"
            (click)="open()"
            data-testid="ai-fab"
            [class.explore]="isExploreRoute()"
            [attr.aria-expanded]="false"
            class="flex pointer-events-auto group relative w-12 h-12 xl:w-auto xl:h-auto min-h-11 min-w-11 items-center justify-center xl:justify-start gap-2 p-0 xl:px-3.5 xl:py-2.5 max-w-full bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] rounded-full shadow-lg border border-[var(--brand-primary-hover)] hover:shadow-xl motion-safe:hover:scale-105 motion-safe:transition-all duration-200 cursor-pointer"
            [attr.aria-label]="i18n.pick('Mở Trợ lý AI LuxeStay', 'Open LuxeStay AI assistant')"
            [title]="i18n.pick('Trợ lý AI LuxeStay', 'LuxeStay AI assistant')"
            aria-haspopup="dialog"
          >
            <svg viewBox="0 0 50 54" class="ai-lantern w-10 h-10 shrink-0" aria-hidden="true" fill="none">
              <path stroke="currentColor" stroke-width="2" d="M20 10a5 5 0 0 1 10 0M25 40v9"/>
              <path fill="#F59E0B" d="M25 43l-4 9h8z"/>
              <rect x="5" y="10" width="40" height="31" rx="15.5" fill="#F59E0B"/>
              <ellipse cx="25" cy="25" rx="13" ry="16" fill="#FBBF24"/>
              <path d="M17 11h16m-16 29h16" stroke="#0D2E28" stroke-width="4" stroke-linecap="round"/>
              <path d="M18 23v2m14-2v2m-10 4q3 4 6 0" stroke="#0D2E28" stroke-width="2.8" stroke-linecap="round"/>
              <path fill="currentColor" d="M42 3l1.7 5 5.3 2-5.3 2-1.7 5-1.8-5-5.2-2 5.2-2z"/>
            </svg>
            <span class="hidden xl:inline text-xs font-bold tracking-wide whitespace-nowrap pr-0.5" data-testid="ai-fab-label">
              {{ i18n.pick('Trợ lý AI', 'AI assistant') }}
            </span>
          </button>
        }

      <!-- Chat Drawer / Modal Box -->
      @if (isOpen()) {
        <div
          cdkTrapFocus
          class="pointer-events-auto ai-dialog w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] sm:w-[400px] sm:max-w-[400px] bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl shadow-2xl border border-[var(--border-subtle)] flex flex-col overflow-hidden "
          data-testid="ai-chat-panel"
          [class.sheet]="showFloatingTrigger"
          [style.--visible-height]="viewportHeight()"
          [style.--keyboard-inset]="keyboardInset()"
          [style.height]="showFloatingTrigger ? null : (messages().length > 1 || loading() ? 'min(520px, 80dvh)' : 'auto')"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="i18n.pick('Khung trò chuyện với Trợ lý AI LuxeStay', 'Chat with the LuxeStay AI assistant')"
          (keydown.escape)="closeOnEscape($event)"
        >
          <div class="flex flex-col min-h-0 flex-auto" [attr.inert]="preview() ? '' : null">
          <!-- Chat Header -->
          <div data-testid="ai-chat-header" class="shrink-0 px-2.5 py-1.5 sm:px-3 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-between gap-1.5 shadow-xs">
            <div class="flex items-center gap-2 min-w-0">
              <div class="w-8 h-8 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shadow-inner shrink-0">
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
                  <path d="M20 3v4"/>
                  <path d="M22 5h-4"/>
                  <path d="M4 17v2"/>
                  <path d="M5 18H3"/>
                </svg>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 font-bold text-sm leading-tight">
                  <span class="truncate">{{ i18n.pick('Trợ lý AI LuxeStay', 'LuxeStay AI assistant') }}</span>
                </div>
                <div class="text-xs leading-tight text-[var(--brand-primary-fg)] opacity-90 flex items-center gap-1 truncate tabular-nums">
                  <span class="w-1.5 h-1.5 rounded-full bg-[var(--brand-primary-fg)] shrink-0"></span>
                  <span class="truncate">{{ i18n.pick('Phòng & điểm đến', 'Rooms & places') }}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-0.5 shrink-0">
              @if (saveHistory && accountKey) {
                <button type="button" data-testid="ai-history" (click)="toggleHistory()"
                  [attr.aria-expanded]="historyOpen()" [disabled]="historyBusy()"
                  class="grid place-items-center min-h-11 min-w-11 rounded-lg hover:bg-black/10"
                  [attr.aria-label]="i18n.pick('Lịch sử trò chuyện', 'Chat history')" [title]="i18n.pick('Lịch sử trò chuyện', 'Chat history')">
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4 0v5l3 1"/>
                  </svg>
                </button>
              }
              <button
                type="button" data-testid="ai-chat-new"
                (click)="clearHistory()"
                [disabled]="loading()"
                class="min-h-11 min-w-11 flex items-center justify-center text-[var(--brand-primary-fg)] hover:opacity-80 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
                [title]="i18n.pick('Trò chuyện mới', 'Start a new chat')"
                [attr.aria-label]="i18n.pick('Trò chuyện mới', 'Start a new chat')"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3v18M3 12h18"/>
                </svg>
              </button>
              <button
                #closeButton
                type="button"
                (click)="close()"
                class="min-h-11 min-w-11 flex items-center justify-center text-[var(--brand-primary-fg)] hover:opacity-80 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
                [title]="i18n.pick('Đóng khung chat', 'Close chat')"
                [attr.aria-label]="i18n.pick('Đóng khung chat', 'Close chat')"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18"/>
                  <path d="m6 6 12 12"/>
                </svg>
              </button>
            </div>
          </div>

          @if (historyOpen()) {
            <section class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 text-sm" data-testid="ai-history-panel">
              <button type="button" class="min-h-11 font-semibold text-[var(--brand-primary)]" (click)="toggleHistory()">
                ← {{ i18n.pick('Quay lại', 'Back to chat') }}
              </button>
              <h2 class="text-lg font-bold">{{ i18n.pick('Lịch sử trò chuyện', 'Chat history') }}</h2>
              <p class="mb-3 text-xs text-[var(--text-secondary)]">{{ i18n.pick('Mỗi cuộc trò chuyện tự xóa sau 90 ngày kể từ tin cuối.', 'Each chat expires 90 days after its last message.') }}</p>
              @if (historyBusy()) { <p role="status">{{ i18n.pick('Đang tải…', 'Loading…') }}</p> }
              @if (historyError()) {
                <p role="alert">{{ i18n.pick('Không thể cập nhật lịch sử.', 'Could not update chat history.') }}</p>
                <button type="button" (click)="loadHistory()" class="min-h-11 text-[var(--brand-primary)]">{{ i18n.pick('Thử lại', 'Retry') }}</button>
              }
              @for (item of conversations(); track item.id) {
                <div class="py-2 border-t border-[var(--border-subtle)]">
                  <div class="flex gap-2 items-center">
                    <button type="button" class="min-w-0 grow text-left min-h-11" data-testid="ai-chat-resume"
                      [disabled]="historyBusy() || loading()" (click)="resume(item)">
                      <span class="block truncate font-semibold">{{ item.title || i18n.pick('Trò chuyện mới', 'New chat') }}</span>
                      <span class="block text-xs text-[var(--text-muted)]">
                        {{ i18n.pick('Tự xóa ngày', 'Expires') }} {{ item.expiresAt | date:'dd/MM/yyyy HH:mm' }}
                      </span>
                    </button>
                    <button type="button" class="min-h-11 px-2 font-medium text-[var(--status-danger-fg)]" data-testid="ai-chat-delete"
                      [disabled]="historyBusy()" (click)="confirmId.set(item.id)" [attr.aria-label]="i18n.pick('Xóa cuộc trò chuyện ', 'Delete chat ') + item.title">
                      {{ i18n.pick('Xóa', 'Delete') }}
                    </button>
                  </div>
                  @if (confirmId() === item.id) {
                    <div class="rounded-lg px-3 py-2 bg-[var(--surface-subtle)]">
                      <p>{{ i18n.pick('Xóa vĩnh viễn cuộc trò chuyện này?', 'Permanently delete this chat?') }}</p>
                      <button type="button" class="min-h-11 mr-4 font-bold text-[var(--status-danger-fg)]"
                        [disabled]="historyBusy()" (click)="removeConversation(item.id)">{{ i18n.pick('Xác nhận xóa', 'Confirm deletion') }}</button>
                      <button type="button" class="min-h-11" (click)="confirmId.set(null)">{{ i18n.pick('Hủy', 'Cancel') }}</button>
                    </div>
                  }
                </div>
              } @empty {
                @if (!historyBusy() && !historyError()) { <p>{{ i18n.pick('Chưa có cuộc trò chuyện nào.', 'No saved chats yet.') }}</p> }
              }
            </section>
          } @else {
          <!-- Message Thread (Scrollable) -->
          <div
            #scrollContainer
            class="overflow-y-auto overscroll-contain bg-[var(--surface-canvas)] text-sm flex-auto min-h-0 p-3 space-y-3"
            role="log"
            aria-live="polite"
            [attr.aria-label]="i18n.pick('Tin nhắn với Trợ lý AI', 'AI assistant messages')"
          >
            @for (msg of messages(); track msg.id) {
              <div
                class="flex flex-col gap-1"
                [ngClass]="msg.role === 'user' ? 'items-end' : 'items-start'"
              >
                <div class="flex items-end gap-1.5 max-w-[88%] min-w-0">
                  @if (msg.role === 'assistant') {
                    <div class="w-6 h-6 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center text-xs shrink-0 mb-0.5">
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
                      </svg>
                    </div>
                  }

                  <div
                    class="min-w-0 p-3 rounded-2xl leading-snug whitespace-pre-wrap break-words shadow-2xs"
                    [ngClass]="msg.role === 'user'
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] rounded-br-2xs'
                      : 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-2xs'"
                  >
                    @if (msg.markdown) {
                      <div class="[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5" [innerHTML]="msg.markdown"></div>
                    } @else {
                      {{ msg.localEnglishText ? i18n.pick(msg.content, msg.localEnglishText) : msg.content }}
                    }

                    @if (msg.retry; as submission) {
                      <button
                        type="button"
                        class="mt-2 min-h-11 px-3 rounded-lg border border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                        [disabled]="loading()"
                        (click)="requestReply(submission, msg.id)"
                      >{{ i18n.pick('Thử lại', 'Try again') }}</button>
                    }

                    @if (msg.response?.groundingChunks?.length) {
                      <div class="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1">
                        <div class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
                          <svg class="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                            <circle cx="12" cy="10" r="3"/>
                          </svg>
                          <span>{{ i18n.pick('Địa điểm trên Google Maps:', 'Places on Google Maps:') }}</span>
                        </div>
                        <div class="flex flex-col gap-1">
                          @for (chunk of msg.response?.groundingChunks; track $index) {
                            @if (chunk.maps?.uri; as uri) {
                              <a
                                [href]="uri"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:opacity-80 underline hover:no-underline break-all"
                              >
                                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                  <path d="M15 3h6v6"/>
                                  <path d="M10 14 21 3"/>
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                </svg>
                                <span class="break-words">{{ chunk.maps?.title || i18n.pick('Xem trên Google Maps', 'View on Google Maps') }}</span>
                              </a>
                            }
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>

                @if (msg.response; as response) {
                  @if (!accountKey && response.modelUsed === 'sign-in-required') {
                    <a routerLink="/auth/login" [queryParams]="{ portal: 'guest', returnUrl: loginReturnUrl() }"
                      (click)="close()" data-testid="ai-login"
                      class="inline-flex items-center min-h-11 px-3 text-sm font-bold underline text-[var(--brand-primary)]">
                      {{ i18n.pick('Đăng nhập để xem lịch sử', 'Sign in to see your history') }}
                    </a>
                  }
                  @if (accountKey && saveHistory && response.modelUsed === 'account-history' && response.guestBookingId; as id) {
                    <button type="button" data-testid="ai-booking" (click)="showBooking(msg.id, id)"
                      [attr.aria-expanded]="bookingMessage() === msg.id"
                      class="inline-flex items-center min-h-11 px-3 text-sm font-bold underline text-[var(--brand-primary)]">
                      {{ bookingMessage() === msg.id ? i18n.pick('Thu gọn', 'Collapse') : i18n.pick('Xem chi tiết đơn', 'View booking details') }}
                    </button>
                    @if (bookingMessage() === msg.id) {
                      <div class="rounded-xl bg-[var(--surface-subtle)] p-3 text-sm break-words" role="status">
                        @if (bookingDetail(); as booking) {
                          <h3 class="font-bold">{{ booking.property.name }}</h3>
                          <p>{{ booking.roomTypeName }}</p>
                          <p>{{ booking.checkInDate | date:'dd/MM/yyyy' }} – {{ booking.checkOutDate | date:'dd/MM/yyyy' }}</p>
                          <p>{{ bookingStatus(booking.status) }}</p>
                        } @else if (bookingError()) {
                          {{ i18n.pick('Chưa thể xem đơn. Vui lòng thử lại.', 'Booking unavailable. Please try again.') }}
                        } @else {
                          {{ i18n.pick('Đang kiểm tra đơn…', 'Checking booking…') }}
                        }
                      </div>
                    }
                  }
                  @if (showImages) {
                    @for (image of response.destinationImages; track image.url) {
                      @if (isCatalogImage(image.url)) {
                        <figure #photo class="w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
                          <button #zoom type="button" class="block w-full cursor-zoom-in" data-testid="ai-destination-image"
                            [attr.aria-label]="i18n.pick('Phóng to ', 'Enlarge ') + image.alt"
                            (click)="openPreview(zoom, image.url, image.alt, image.source, image.illustrative)">
                            <img [src]="image.url" [alt]="image.alt" (error)="photo.hidden = true" class="aspect-video object-cover w-full" />
                          </button>
                          <figcaption class="px-3 py-2 text-xs text-[var(--text-secondary)] break-words">
                            {{ image.alt }} · {{ image.illustrative ? i18n.pick('Ảnh minh họa · ', 'Illustration · ') : '' }}{{ image.source }}
                          </figcaption>
                        </figure>
                      }
                    }
                  }
                  @for (room of response.recommendedRooms; track room.roomTypeId; let index = $index) {
                    @let stay = bookingParams(room, response.extractedFilters);
                    @let nightlyPrice = room.nightlyPrice ?? room.basePriceNight;
                    @let canHold = !msg.restored && stay.rentalType !== 'Hourly' && response.extractedFilters?.checkIn &&
                      response.extractedFilters?.checkOut && (room.availableRooms ?? 0) > 0 && (room.estimatedPrice ?? 0) > 0;
                    <article class="min-w-0 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-[var(--text-primary)]">
                      <div class="flex items-start gap-3">
                        <div class="relative w-16 h-16 shrink-0 grid place-items-center overflow-hidden rounded-lg bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                          <svg class="w-5 h-5 pi-image" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                            <circle cx="9" cy="9" r="2"/>
                            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
                          </svg>
                          @if (showImages && room.imageUrl && isCatalogImage(room.imageUrl) && resolveRoomThumbnail(room.roomTypeName, index, room.imageUrl); as thumbnail) {
                            <button #roomPhoto type="button" class="absolute inset-0 cursor-zoom-in"
                              [attr.aria-label]="i18n.pick('Xem ảnh ', 'View photo of ') + room.roomTypeName + ' · ' + room.propertyName"
                              (click)="openPreview(roomPhoto, thumbnail, room.roomTypeName, room.propertyName)">
                              <img [src]="thumbnail" [alt]="room.roomTypeName + ' · ' + room.propertyName" loading="lazy" (error)="roomPhoto.hidden = true" class="w-full h-full object-cover" />
                            </button>
                          }
                        </div>
                        <div class="min-w-0 grow">
                          <h3 class="text-sm font-bold break-words text-[var(--text-primary)]">{{ room.roomTypeName }}</h3>
                          <p class="text-[var(--text-secondary)] break-words">{{ room.propertyName }}</p>
                          @if (stay.rentalType === 'Hourly' && room.hourlyPackage; as rate) {
                            <p class="mt-1 font-semibold text-[var(--brand-primary)] tabular-nums">{{ rate.firstHoursPrice | vndCurrency }} / {{ i18n.pick(rate.firstHours + ' giờ đầu', 'first ' + rate.firstHours + (rate.firstHours === 1 ? ' hour' : ' hours')) }}</p>
                            <p class="text-[var(--text-secondary)] tabular-nums">{{ rate.additionalHourPrice | vndCurrency }} / {{ i18n.pick('giờ tiếp theo', 'additional hour') }}</p>
                            @if (room.nightlyPrice != null && room.nightlyPrice > 0) {
                              <p class="mt-1 font-semibold tabular-nums">{{ room.nightlyPrice | vndCurrency }} {{ i18n.pick('/ đêm tham khảo', '/ night (indicative)') }}</p>
                            }
                            <p class="mt-1 text-[var(--text-secondary)]">{{ i18n.pick('Bảng giá ngày', 'Rates for') }} {{ rate.rateDate | date:'dd/MM/yyyy' }}</p>
                          } @else if (stay.rentalType !== 'Hourly' && nightlyPrice > 0) {
                            <p class="mt-1 font-semibold text-[var(--brand-primary)] tabular-nums">{{ nightlyPrice | vndCurrency }} {{ canHold ? i18n.pick('/ đêm đầu', '/ first night') : i18n.pick('/ đêm tham khảo', '/ night (indicative)') }}</p>
                          } @else {
                            <p class="mt-1 text-[var(--text-muted)]">{{ i18n.pick('Chọn thời gian để xem giá', 'Select a time to see prices') }}</p>
                          }
                        </div>
                      </div>
                      <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--text-secondary)]">
                        @if (!msg.restored && room.availableRooms != null && room.availableRooms > 0 && stay.rentalType !== 'Hourly') {
                          <span class="rounded-md bg-[var(--status-success-bg)] border border-[var(--status-success-border)] px-2 py-1 font-semibold text-[var(--status-success-fg)] tabular-nums">{{ i18n.pick('Còn ' + room.availableRooms + ' phòng', room.availableRooms + (room.availableRooms === 1 ? ' room left' : ' rooms left')) }}</span>
                        }
                        @if (room.distanceFormatted) { <span>{{ room.distanceFormatted }}</span> }
                        @if (room.bedType) { <span>{{ room.bedType }}</span> }
                        @if (room.squareMeters != null) { <span class="tabular-nums">{{ room.squareMeters }} m²</span> }
                      </div>
                      @if (canHold) {
                        <p class="mt-2 text-[var(--text-secondary)] tabular-nums">{{ i18n.pick('Tổng ước tính', 'Estimated total') }} <strong class="text-[var(--text-primary)]">{{ room.estimatedPrice | vndCurrency }}</strong></p>
                      } @else {
                        <p class="mt-2 text-[var(--text-secondary)]">{{ stay.rentalType === 'Hourly' ? i18n.pick('Chọn giờ nhận và thời lượng để kiểm tra phòng trống.', 'Select a check-in time and duration to check availability.') : i18n.pick('Kiểm tra ngày ở và tổng tiền trước khi giữ phòng.', 'Check your dates and total before holding a room.') }}</p>
                      }
                      @if (room.matchReason) { <p class="mt-2 break-words text-[var(--text-secondary)]">{{ room.matchReason }}</p> }
                      <div class="mt-2 flex flex-wrap gap-2">
                        <a
                          [routerLink]="['/booking/properties', room.propertySlug]"
                          [queryParams]="stay"
                          [attr.aria-label]="(canHold ? i18n.pick('Xem chi tiết ', 'View details for ') : i18n.pick('Kiểm tra phòng trống ', 'Check availability for ')) + room.roomTypeName + i18n.pick(' tại ', ' at ') + room.propertyName"
                          (click)="close()"
                          class="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--brand-primary)] px-3 text-center font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)]"
                        >{{ canHold ? i18n.pick('Xem chi tiết', 'View details') : i18n.pick('Kiểm tra phòng trống', 'Check availability') }}</a>
                        @if (canHold) {
                          <a
                            routerLink="/booking/hold"
                            [queryParams]="{ ...stay, propertySlug: room.propertySlug }"
                            [attr.aria-label]="i18n.pick('Giữ phòng ngay: ', 'Hold room now: ') + room.roomTypeName + i18n.pick(' tại ', ' at ') + room.propertyName"
                            (click)="close()"
                            class="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--brand-primary)] px-3 text-center font-semibold text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)]"
                          >{{ i18n.pick('Giữ phòng ngay', 'Hold room now') }}</a>
                        }
                      </div>
                    </article>
                  }
                }

                <span
                  data-testid="ai-msg-timestamp"
                  [class.sr-only]="messages().length <= 1 && !loading()"
                  class="text-xs text-[var(--text-muted)] px-1 tabular-nums"
                >
                  {{ msg.timestamp | date:'HH:mm' }}
                </span>
              </div>
            }

          <!-- Quick Suggestion Chips & GPS Toggle -->
          @if (messages()[0]?.id === 0 && messages().length === 1 || locationStatus()) {
            <div class="py-1.5 space-y-1 min-w-0">
              @if (messages()[0]?.id === 0 && messages().length === 1) {
                <div
                  data-testid="ai-quick-prompts"
                  class="flex flex-wrap items-center gap-1.5 max-w-full text-xs"
                >
                  <button
                    type="button"
                    (click)="toggleUserLocation()"
                    [disabled]="locatingGps()"
                    [ngClass]="userLocation()
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                      : 'bg-[var(--surface-card)] text-[var(--brand-primary)] border-[var(--border-strong)] hover:border-[var(--brand-primary)]'"
                    class="min-h-11 px-2.5 py-1.5 rounded-full border transition-colors font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    @if (locatingGps()) {
                      <svg class="w-3.5 h-3.5 shrink-0 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                      <span>{{ i18n.pick('Đang định vị...', 'Finding location...') }}</span>
                    } @else if (userLocation()) {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                      <span>{{ i18n.pick('Đã bật vị trí', 'Location on') }}</span>
                    } @else {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                      <span>{{ i18n.pick('Định vị gần tôi', 'Near me') }}</span>
                    }
                  </button>
                  @for (prompt of quickPrompts(); track prompt) {
                    <button
                      type="button"
                      (click)="sendQuickPrompt(prompt)"
                      [disabled]="loading()"
                      class="min-h-11 max-w-full px-2.5 py-1.5 rounded-full bg-[var(--surface-card)] hover:bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] text-left transition-colors font-medium cursor-pointer disabled:opacity-50"
                    >
                      {{ prompt }}
                    </button>
                  }
                </div>
              }
              @if (locationStatus(); as status) {
                <div class="text-xs text-[var(--text-secondary)] px-1 flex items-center justify-between gap-2">
                  <span>{{ i18n.pick(status[0], status[1]) }}</span>
                  <button
                    type="button"
                    (click)="locationStatus.set(null)"
                    class="min-h-11 min-w-11 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer rounded-lg"
                    [attr.aria-label]="i18n.pick('Đóng trạng thái định vị', 'Dismiss location message')"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M18 6 6 18"/>
                      <path d="m6 6 12 12"/>
                    </svg>
                  </button>
                </div>
              }
            </div>
          }

            @if (saveHistory && accountKey && messages().length === 1 && messages()[0]?.id === 0) {
              <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Tin nhắn được lưu trong tài khoản và tự xóa sau 90 ngày kể từ tin cuối.', 'Chats are saved to your account and expire 90 days after the last message.') }}</p>
            }
            @if (loading()) {
              <div class="flex items-end gap-1.5 max-w-[85%] items-start">
                <div class="w-6 h-6 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center text-xs shrink-0">
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
                  </svg>
                </div>
                <div class="p-3 rounded-2xl rounded-bl-2xs bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] flex items-center gap-2">
                  <svg class="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                  <span>{{ i18n.pick('Trợ lý AI đang tra cứu và soạn câu trả lời…', 'The AI assistant is looking up your request…') }}</span>
                </div>
              </div>
            }
          </div>

          <!-- Input Footer -->
          <div class="shrink-0 px-2.5 py-1.5 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] flex items-start gap-2">
            <div class="flex-1 min-w-0">
              <textarea
                #draft data-testid="ai-chat-input"
                [value]="userInput()"
                (input)="userInput.set(draft.value.slice(0, 500))"
                (keydown)="onInputKeydown($event)"
                [placeholder]="i18n.pick('Hỏi về điểm đến, phòng…', 'Ask about places or rooms…')"
                [attr.aria-label]="i18n.pick('Nhập câu hỏi cho Trợ lý AI', 'Ask the AI assistant')"
                aria-describedby="ai-chat-character-count"
                maxlength="500"
                rows="1"
                [ngClass]="userInput().includes('\n') || userInput().length > 36 ? 'overflow-y-auto' : 'overflow-y-hidden h-11'"
                class="block w-full min-h-11 px-3 py-2 text-base rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--brand-primary)] resize-none max-h-24 motion-safe:transition-colors"
              ></textarea>
              <div
                id="ai-chat-character-count"
                [class.sr-only]="!userInput().length"
                [class.mt-1]="userInput().length > 0"
                class="text-right text-xs tabular-nums text-[var(--text-muted)]"
              >{{ userInput().length }}/500 {{ i18n.pick('ký tự', 'characters') }}</div>
            </div>

            <button
              type="button"
              (click)="sendUserMessage()"
              [disabled]="loading() || !userInput().trim()"
              class="min-w-11 min-h-11 w-11 h-11 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] flex items-center justify-center shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              [attr.aria-label]="i18n.pick('Gửi tin nhắn', 'Send message')"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/>
                <path d="m21.854 2.147-10.94 10.939"/>
              </svg>
            </button>
          </div>
          }
          </div>
          @if (preview(); as image) {
            <figure class="absolute inset-0 flex flex-col bg-[var(--surface-card)] p-3" data-testid="ai-image-preview">
              <button #closePreviewButton class="min-h-11 px-2 self-end font-semibold text-[var(--brand-primary)]" type="button" (click)="closePreview()">
                {{ i18n.pick('Đóng ảnh', 'Close image') }} ×
              </button>
              <img class="flex-1 min-h-0 w-full object-contain" [src]="image.url" [alt]="image.alt" (error)="closePreview()" />
              <figcaption class="py-3 text-sm break-words">{{ image.alt }} · {{ image.illustrative ? i18n.pick('Ảnh minh họa · ', 'Illustration · ') : '' }}{{ image.source }}</figcaption>
            </figure>
          }
        </div>
      }
      </div>
    }
  `,
  styles: `
    :host textarea::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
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
    .ai-dialog { position: relative; max-height: calc(100dvh - 1.5rem); }
    .ai-dialog.sheet {
      height: calc(var(--visible-height, 100dvh) * 0.85);
      margin-bottom: var(--keyboard-inset, 0px);
    }
    @media (max-width: 1023px) {
      .explore { margin-bottom: 4.5rem; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .ai-lantern { transform-origin: center top; animation: sway 4s ease-in-out infinite; }
      .sheet { animation: reveal 200ms ease-out; }
    }
    @keyframes sway { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
    @keyframes reveal { from { transform: translateY(32px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .ai-dialog, .ai-dialog * {
        animation: none;
        transition: none;
      }
    }
  `
})
export class AiConciergeChatComponent implements OnChanges {
  readonly i18n = inject(I18nService);
  private readonly aiService = inject(AiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');
  private readonly openButton = viewChild<ElementRef<HTMLButtonElement>>('openButton');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private nextMessageId = 1;
  private triggerElement?: HTMLElement;

  @Input() showFloatingTrigger: boolean = true;

  @Input() accountKey: string | null = null;
  @Input() saveHistory = false;
  @Input() showImages = true;

  private readonly cancelTurn = new Subject<void>();
  private readonly cancelHistory = new Subject<void>();
  private readonly closePreviewButton = viewChild<ElementRef<HTMLButtonElement>>('closePreviewButton');
  private readonly draft = viewChild<ElementRef<HTMLTextAreaElement>>('draft');
  private previewOpener?: HTMLButtonElement;
  private selection?: [number, number];
  private savedScroll?: number;
  private generation = 0;
  private conversationId?: string;
  private createKey?: string;
  private expiryTimer?: ReturnType<typeof setTimeout>;
  protected readonly preview = signal<{url: string; alt: string; source: string; illustrative: boolean} | null>(null);
  protected readonly viewportHeight = signal<string | null>(null);
  protected readonly keyboardInset = signal<string | null>(null);
  protected readonly historyOpen = signal(false);
  protected readonly historyBusy = signal(false);
  protected readonly historyError = signal(false);
  protected readonly confirmId = signal<string | null>(null);
  protected readonly conversations = signal<GuestConversation[]>([]);

  private get api(): GuestConversationsService {
    return this.injector.get(GuestConversationsService);
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopViewport();
      clearTimeout(this.expiryTimer);
      this.generation++;
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['accountKey'] || changes['saveHistory']) {
      this.clearHistory();
      this.conversations.set([]);
    }
    if (!this.showImages && this.preview()) this.closePreview();
  }

  private readonly measure = (): void => {
    const vp = window.visualViewport;
    this.viewportHeight.set(vp ? vp.height + 'px' : null);
    this.keyboardInset.set(vp ? Math.max(0, window.innerHeight - vp.height - vp.offsetTop) + 'px' : null);
  };

  private stopViewport(): void {
    if (typeof window === 'undefined') return;
    window.visualViewport?.removeEventListener('resize', this.measure);
    window.visualViewport?.removeEventListener('scroll', this.measure);
    window.removeEventListener('resize', this.measure);
  }

  private readonly cancelBooking = new Subject<void>();
  protected readonly bookingMessage = signal<number | null>(null);
  protected readonly bookingError = signal(false);
  protected readonly bookingDetail = signal<Pick<GuestBookingSummaryDto,
    'property' | 'roomTypeName' | 'checkInDate' | 'checkOutDate' | 'status'> | null>(null);

  protected loginReturnUrl(): string {
    const path = this.currentUrl().split(/[?#]/)[0];
    return ['/booking', '/booking/explore', '/booking/lookup'].includes(path) ? path : '/booking';
  }

  protected bookingStatus(status: string): string {
    switch (status) {
      case 'Confirmed': return this.i18n.pick('Đã xác nhận', 'Confirmed');
      case 'CheckedIn': return this.i18n.pick('Đang lưu trú', 'Checked in');
      case 'CheckedOut': return this.i18n.pick('Đã trả phòng', 'Checked out');
      case 'Cancelled': return this.i18n.pick('Đã hủy', 'Cancelled');
      case 'NoShow': return this.i18n.pick('Không đến', 'No show');
      case 'PendingPayment': return this.i18n.pick('Chờ thanh toán', 'Pending payment');
      default: return status;
    }
  }

  private clearBooking(): void {
    this.cancelBooking.next();
    this.bookingMessage.set(null);
    this.bookingDetail.set(null);
    this.bookingError.set(false);
  }

  protected showBooking(messageId: number, id: string): void {
    const collapse = this.bookingMessage() === messageId;
    this.clearBooking();
    if (!this.accountKey || !this.saveHistory || collapse) return;
    this.bookingMessage.set(messageId);
    this.api.booking(id).pipe(takeUntil(this.cancelBooking), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        this.bookingDetail.set(data);
        this.scrollAfterRender();
      },
      error: () => this.bookingError.set(true),
    });
  }

  protected isCatalogImage(url: string): boolean {
    return /^\/images\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|png|jpe?g|avif)$/i.test(url);
  }

  protected openPreview(opener: HTMLButtonElement, url: string, alt: string, source: string, illustrative = false): void {
    this.previewOpener = opener;
    this.preview.set({ url, alt, source, illustrative });
    afterNextRender(() => this.closePreviewButton()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected closePreview(): void {
    this.preview.set(null);
    const opener = this.previewOpener;
    this.previewOpener = undefined;
    afterNextRender(() => opener?.focus({ preventScroll: true }), { injector: this.injector });
  }

  protected toggleHistory(): void {
    this.historyOpen.update(value => !value);
    if (this.historyOpen()) {
      this.savedScroll = this.scrollContainer()?.nativeElement.scrollTop;
      this.loadHistory();
    } else {
      this.cancelHistory.next();
      this.historyBusy.set(false);
      this.restorePosition();
    }
  }

  protected loadHistory(): void {
    if (!this.accountKey || !this.saveHistory) return;
    this.cancelHistory.next();
    this.historyBusy.set(true);
    this.historyError.set(false);
    this.confirmId.set(null);
    this.conversations.set([]);
    this.api.list().pipe(takeUntil(this.cancelHistory), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: rows => {
        this.conversations.set(rows.filter(row => Date.parse(row.expiresAt) > Date.now()));
        this.historyBusy.set(false);
      },
      error: () => this.historyFailed(),
    });
  }

  private historyFailed(): void {
    this.historyBusy.set(false);
    this.historyError.set(true);
  }

  protected resume(item: GuestConversation): void {
    if (this.historyBusy() || this.loading()) return;
    this.historyBusy.set(true);
    this.historyError.set(false);
    this.api.messages(item.id).pipe(takeUntil(this.cancelHistory), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: rows => {
        this.clearHistory();
        if (Date.parse(item.expiresAt) <= Date.now()) return;
        this.conversationId = item.id;
        this.watchExpiry(Date.parse(item.expiresAt));
        if (rows.length) this.messages.set(rows.map(row => ({
          role: row.role, content: row.content, timestamp: new Date(row.createdAt), id: this.nextMessageId++,
          response: row.response ?? undefined, restored: true,
          markdown: row.role === 'assistant' ? renderChatMarkdown(row.content) : undefined,
        })));
        this.scrollAfterRender();
      },
      error: () => this.historyFailed(),
    });
  }

  protected removeConversation(id: string): void {
    if (this.historyBusy() || this.confirmId() !== id) return;
    this.historyBusy.set(true);
    this.historyError.set(false);
    if (id === this.conversationId) this.resetThread();
    this.api.delete(id).pipe(takeUntil(this.cancelHistory), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.conversations.update(items => items.filter(item => item.id !== id));
        this.confirmId.set(null);
        this.historyBusy.set(false);
      },
      error: () => this.historyFailed(),
    });
  }

  // Cap the interval well below the browser's 32-bit timer limit.
  private watchExpiry(deadline: number): void {
    clearTimeout(this.expiryTimer);
    const remaining = deadline - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) {
      this.clearHistory();
      return;
    }
    this.expiryTimer = setTimeout(() => this.watchExpiry(deadline), Math.min(remaining, 86_400_000));
  }

  private restorePosition(): void {
    if (this.savedScroll === undefined) this.scrollAfterRender();
    afterNextRender(() => {
      const thread = this.scrollContainer()?.nativeElement;
      if (thread && this.savedScroll !== undefined) thread.scrollTop = this.savedScroll;
      const draft = this.draft()?.nativeElement;
      if (draft && this.selection) draft.setSelectionRange(...this.selection);
    }, { injector: this.injector });
  }

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  protected readonly isExploreRoute = computed<boolean>(() => {
    const path = (this.currentUrl() || '').split(/[?#]/)[0].replace(/\/+$/, '');
    return path === '/booking/explore';
  });

  readonly isOpen = signal(false);
  protected readonly loading = signal(false);
  protected readonly userLocation = signal<AiChatLocation | null>(null);
  protected readonly locatingGps = signal(false);
  protected readonly locationStatus = signal<readonly [string, string] | null>(null);
  protected readonly userInput = signal('');
  protected readonly resolveRoomThumbnail = resolveRoomThumbnail;

  protected readonly quickPrompts = computed(() => [
    this.i18n.pick('Đà Lạt dưới 1 triệu', 'Da Lat under VND 1 million'),
    this.i18n.pick('Đà Nẵng gần biển', 'Near the beach in Da Nang'),
    this.i18n.pick('Phòng theo giờ TP.HCM', 'Hourly rooms in Ho Chi Minh City')
  ]);

  protected readonly messages = signal<ChatThreadMessage[]>([this.greeting()]);

  private greeting(): ChatThreadMessage {
    return {
      id: 0, role: 'assistant', timestamp: new Date(),
      content: 'Chào bạn! Bạn muốn khám phá nơi nào hay tìm phòng cho chuyến đi?',
      localEnglishText: 'Hi! Would you like to explore a destination or find a room?',
    };
  }

  /** Opens the dialog and moves focus to its close button after rendering. */
  open(triggerEl?: HTMLElement): void {
    this.triggerElement = triggerEl ?? this.openButton()?.nativeElement;
    this.measure();
    window.visualViewport?.addEventListener('resize', this.measure);
    window.visualViewport?.addEventListener('scroll', this.measure);
    window.addEventListener('resize', this.measure);
    this.isOpen.set(true);
    afterNextRender({ write: () => this.closeButton()?.nativeElement.focus({ preventScroll: true }) }, {
      injector: this.injector,
    });
    if (this.historyOpen()) this.loadHistory();
    this.restorePosition();
  }

  /** Toggles the AI concierge dialog from an external trigger such as the docked header button. */
  toggle(triggerEl?: HTMLElement): void {
    if (this.isOpen()) {
      this.close();
      return;
    }
    this.open(triggerEl);
  }

  /** Closes the dialog and restores focus once the opening button is rendered. */
  protected close(): void {
    this.clearBooking();
    const target = this.triggerElement;
    this.stopViewport();
    this.savedScroll = this.scrollContainer()?.nativeElement.scrollTop ?? this.savedScroll;
    const draft = this.draft()?.nativeElement;
    if (draft) this.selection = [draft.selectionStart, draft.selectionEnd];
    this.preview.set(null);
    this.previewOpener = undefined;
    this.isOpen.set(false);
    afterNextRender({
      write: () => {
        const restoreEl = target?.isConnected ? target : this.openButton()?.nativeElement;
        restoreEl?.focus({ preventScroll: true });
      },
    }, {
      injector: this.injector,
    });
  }

  protected closeOnEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.preview()) this.closePreview();
    else if (this.historyOpen()) this.toggleHistory();
    else this.close();
  }

  protected clearHistory(): void {
    this.cancelHistory.next();
    this.historyOpen.set(false);
    this.historyBusy.set(false);
    this.historyError.set(false);
    this.confirmId.set(null);
    this.resetThread();
  }

  private resetThread(): void {
    this.clearBooking();
    this.cancelTurn.next();
    clearTimeout(this.expiryTimer);
    this.generation++;
    this.loading.set(false);
    this.userInput.set('');
    this.selection = undefined;
    this.savedScroll = undefined;
    this.preview.set(null);
    this.previewOpener = undefined;
    this.conversationId = undefined;
    this.createKey = undefined;
    this.userLocation.set(null);
    this.locatingGps.set(false);
    this.locationStatus.set(null);
    this.messages.set([this.greeting()]);
  }

  protected toggleUserLocation(): void {
    if (this.userLocation()) {
      this.userLocation.set(null);
      this.locationStatus.set(['Đã tắt định vị GPS.', 'GPS location turned off.']);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.locationStatus.set(['Trình duyệt không hỗ trợ định vị GPS.', 'Your browser does not support GPS.']);
      return;
    }

    const generation = this.generation;
    this.locatingGps.set(true);
    this.locationStatus.set(['Đang lấy tọa độ hiện tại...', 'Getting your current location...']);

    const onSuccess = (pos: GeolocationPosition): void => {
      if (generation !== this.generation) return;
      this.locatingGps.set(false);
      const latitude = Number(pos.coords.latitude.toFixed(6));
      const longitude = Number(pos.coords.longitude.toFixed(6));
      this.userLocation.set({ latitude, longitude });
      this.locationStatus.set([
        `Đã gắn GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) cho AI.`,
        `GPS location added for AI (${latitude.toFixed(4)}, ${longitude.toFixed(4)}).`,
      ]);
    };

    const onError = (err: GeolocationPositionError): void => {
      if (generation !== this.generation) return;
      this.locatingGps.set(false);
      this.locationStatus.set(
        err.code === 1
          ? ['Bạn đã từ chối quyền định vị GPS.', 'You denied access to your location.']
          : ['Không thể lấy vị trí hiện tại. Bạn vẫn có thể hỏi theo tên khu vực.', 'Location unavailable. You can still ask about an area by name.']
      );
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err: GeolocationPositionError) => {
        if (generation !== this.generation) return;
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
    this.requestReply({ clientMessageId: crypto.randomUUID(), message, history, location: this.userLocation() ?? undefined }, this.nextMessageId++);
  }

  /** A retry replaces the assistant's error bubble at the original position. */
  protected requestReply(submission: ChatSubmission, replyId: number): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.scrollAfterRender();
    const privateChat = !!this.accountKey && this.saveHistory;
    const result = privateChat
      ? (this.conversationId ? of({ id: this.conversationId }) : this.api.create(this.createKey ??= crypto.randomUUID())).pipe(
          switchMap(({ id }) => {
            this.conversationId = id;
            return this.api.send(id, submission.clientMessageId, submission.message, submission.location);
          }),
        )
      : this.aiService.sendChatMessage(submission.message, submission.history, submission.location);
    result.pipe(takeUntil(this.cancelTurn), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          if (privateChat) {
            const expiresAt = Date.parse(response.conversationExpiresAt ?? '');
            this.watchExpiry(Number.isFinite(expiresAt) ? expiresAt : Date.now() + 90 * 86_400_000);
          }
          this.finishReply({
            id: replyId,
            role: 'assistant',
            content: response.text,
            markdown: renderChatMarkdown(response.text),
            timestamp: new Date(),
            response,
          });
        },
        error: (error: { status?: number }) => {
          if (privateChat && [401, 403, 404, 410].includes(error.status ?? 0)) {
            this.clearHistory();
            this.conversations.set([]);
            this.messages.set([{
              id: 0, role: 'assistant', timestamp: new Date(),
              content: 'Cuộc trò chuyện hoặc phiên đăng nhập đã hết hạn. Vui lòng mở cuộc trò chuyện mới.',
              localEnglishText: 'This chat or session has expired. Start a new chat.',
            }]);
            return;
          }
          this.finishReply({
            id: replyId,
            role: 'assistant',
            content: 'Chưa thể nhận phản hồi từ Trợ lý AI. Bạn có thể gửi lại câu hỏi.',
            localEnglishText: 'The AI assistant could not respond. Please try sending your question again.',
            timestamp: new Date(),
            retry: submission,
          });
        },
      });
  }

  private finishReply(reply: ChatThreadMessage): void {
    this.savedScroll = undefined;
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
  protected bookingParams(room: SuggestedRoomCardDto, filters?: AiSmartExtractedFiltersDto | null): RoomBookingParams {
    const rawRentalType = filters?.rentalType;
    const rentalType = (typeof rawRentalType === 'number' ? RENTAL_TYPE_BY_ID[rawRentalType] : rawRentalType) || 'Overnight';
    const defaults = readPublicStay({ rentalType });
    const checkInDate = filters?.checkIn ?? defaults.checkInDate;
    return {
      roomTypeId: room.roomTypeId,
      checkInDate,
      checkOutDate: rentalType === 'Hourly' ? checkInDate :
        (filters?.checkOut ?? getStartOfNextDayUtc(checkInDate, 0).slice(0, 10)),
      durationHours: rentalType === 'Hourly' ? room.hourlyPackage?.firstHours : undefined,
      guests: filters?.minGuests ?? Math.min(defaults.guests, room.maxOccupancy),
      rentalType,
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
