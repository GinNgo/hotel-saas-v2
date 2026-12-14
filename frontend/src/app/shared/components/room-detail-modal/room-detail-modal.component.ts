import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { PublicRoomTypeAvailabilityDto } from '../../../core/models/public-booking.model';
import { RoomPhoto, RoomAmenityItem } from '../../../core/services/room-gallery.service';
import { VndCurrencyPipe } from '../../pipes/vnd-currency.pipe';

@Component({
  selector: 'app-room-detail-modal',
  standalone: true,
  imports: [CommonModule, A11yModule, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen && roomType) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-md animate-fadeIn"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="roomType.roomTypeName || roomType.name"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (keydown.escape)="$event.stopPropagation(); closeModal()"
        (click)="onBackdropClick($event)">

        <div
          class="relative w-full max-w-3xl bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl shadow-2xl border border-[var(--border-subtle)] overflow-hidden max-h-[90vh] flex flex-col"
          (click)="$event.stopPropagation()">

          <!-- Header / Hero Media Area -->
          <div class="relative h-56 sm:h-72 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-800 shrink-0 overflow-hidden">
            @if (heroImageUrl) {
              <img
                [src]="heroImageUrl"
                [alt]="roomType.roomTypeName || roomType.name"
                width="800"
                height="450"
                loading="lazy"
                class="w-full h-full object-cover"
              />
            } @else {
              <div class="w-full h-full flex flex-col items-center justify-center text-white/70 p-6 text-center space-y-1.5">
                <div class="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white text-2xl border border-white/15">
                  <i class="pi pi-image"></i>
                </div>
                <span class="text-xs font-semibold text-slate-200">Chưa công bố ảnh phòng</span>
                <p class="text-xs text-slate-200">Kiểm tra lịch trống ở bước đặt phòng</p>
              </div>
            }

            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent"></div>

            <!-- Close Button -->
            <button
              type="button"
              (click)="closeModal()"
              cdkFocusInitial
              class="absolute top-4 right-4 z-10 min-w-11 min-h-11 w-11 h-11 rounded-full bg-slate-900/60 hover:bg-slate-900/90 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
              aria-label="Đóng chi tiết phòng">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>

            <!-- Top Badge: Property & Status -->
            <div class="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
              @if (propertyName) {
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs">
                  {{ propertyName }}
                </span>
              }
              @if (roomType.availableRoomsCount > 0) {
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center gap-1">
                  <i class="pi pi-check-circle text-xs"></i> Còn {{ roomType.availableRoomsCount }} phòng
                </span>
              }
            </div>

            <!-- Hero Bottom Title & Gallery Trigger -->
            <div class="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4 text-white">
              <div>
                <h2 class="font-display text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                  {{ roomType.roomTypeName || roomType.name }}
                </h2>
                <p class="text-xs text-slate-200 mt-1 line-clamp-1">
                  {{ roomType.description || 'Thông tin mô tả chi tiết đang được cơ sở cập nhật.' }}
                </p>
              </div>

              @if (photos.length > 0) {
                <button
                  type="button"
                  (click)="openGalleryModal()"
                  class="shrink-0 min-h-11 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  <span>Xem {{ photos.length }} ảnh</span>
                </button>
              }
            </div>
          </div>

        <!-- Scrollable Modal Content Body -->
        <div class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">

          <!-- Key Specifications Bar (Bento Tiles) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[var(--surface-subtle)] p-4 rounded-2xl border border-[var(--border-subtle)]">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <i class="pi pi-users text-sm"></i>
              </div>
              <div class="min-w-0">
                <span class="text-xs uppercase font-bold text-[var(--text-muted)] block">Sức chứa</span>
                <strong class="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{{ (roomType.maxOccupancy || roomType.maxGuests) ? (roomType.maxOccupancy || roomType.maxGuests) + ' khách' : 'Chưa công bố' }}</strong>
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <i class="pi pi-home text-sm"></i>
              </div>
              <div class="min-w-0">
                <span class="text-xs uppercase font-bold text-[var(--text-muted)] block">Loại giường</span>
                <strong class="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate block">{{ roomType.bedType || roomType.bedConfiguration || 'Chưa công bố' }}</strong>
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <i class="pi pi-expand text-sm"></i>
              </div>
              <div class="min-w-0">
                <span class="text-xs uppercase font-bold text-[var(--text-muted)] block">Diện tích</span>
                <strong class="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{{ (roomType.squareMeters || roomType.areaSqm) ? (roomType.squareMeters || roomType.areaSqm) + ' m²' : 'Chưa công bố' }}</strong>
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <i class="pi pi-info-circle text-sm"></i>
              </div>
              <div class="min-w-0">
                <span class="text-xs uppercase font-bold text-[var(--text-muted)] block">Tình trạng</span>
                <strong class="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate block">{{ roomType.availableRoomsCount > 0 ? 'Còn ' + roomType.availableRoomsCount + ' phòng' : 'Chưa công bố' }}</strong>
              </div>
            </div>
          </div>

          <!-- Room Amenities Section -->
          <div>
            <h4 class="text-sm font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <span class="w-1.5 h-4 rounded-full bg-[var(--brand-primary)]"></span>
              <span>Trang thiết bị &amp; Tiện nghi hạng phòng</span>
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              @if (amenities.length > 0) {
                @for (item of amenities; track item.name) {
                  <div class="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    <i [class]="item.icon" class="text-[var(--brand-primary)] text-sm"></i>
                    <span class="font-medium">{{ item.name }}</span>
                  </div>
                }
              } @else if (roomType.amenities.length > 0) {
                @for (amenity of roomType.amenities; track $index) {
                  <div class="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    <i class="pi pi-check text-[var(--status-success-fg)] text-sm"></i>
                    <span class="font-medium">{{ amenity }}</span>
                  </div>
                }
              } @else {
                <div class="col-span-2 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] flex items-center gap-2">
                  <i class="pi pi-info-circle text-[var(--brand-primary)]"></i>
                  <span>Cơ sở chưa liệt kê chi tiết tiện nghi cho hạng phòng này.</span>
                </div>
              }
            </div>
          </div>

          <!-- Policies and Stay Terms -->
          <div class="bg-[var(--brand-primary-50)] rounded-2xl p-4 sm:p-5 border border-[var(--border-subtle)] space-y-2.5 text-xs">
            <h4 class="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <i class="pi pi-shield text-[var(--brand-primary)]"></i>
              <span>Chính sách lưu trú &amp; Cam kết nhận phòng</span>
            </h4>
            <ul class="space-y-1.5 text-[var(--text-secondary)] pl-4 list-disc marker:text-[var(--brand-primary)]">
              <li>Thông tin giữ phòng và mã xác nhận được cấp sau khi hoàn tất bước đặt giữ chỗ.</li>
              <li>Giá và phòng trống được đối soát trực tiếp theo thời gian thực từ cơ sở lưu trú.</li>
              <li>Vui lòng kiểm tra lịch nhận/trả phòng và điều kiện hủy ở bước báo giá trước khi đặt.</li>
            </ul>
          </div>

        </div>

        <!-- Sticky Footer CTA Bar -->
        <footer class="p-4 sm:p-5 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div>
            <span class="text-xs uppercase font-bold text-[var(--text-muted)] block">Giá dự kiến:</span>
            @if (displayPrice > 0) {
              <div class="flex items-baseline gap-1">
                <strong class="text-xl sm:text-2xl font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                  {{ displayPrice | vndCurrency }}
                </strong>
                <span class="text-xs text-[var(--text-muted)]">theo biểu giá cơ sở</span>
              </div>
            } @else {
              <p class="text-sm font-semibold text-[var(--brand-primary)]">Giá tính theo lịch đã chọn</p>
            }
          </div>

          <div class="flex items-center justify-end gap-2.5">
            <button
              type="button"
              (click)="closeModal()"
              class="min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer">
              Đóng
            </button>
            <button
              type="button"
              (click)="selectRoom()"
              [disabled]="!roomType.roomTypeId"
              class="min-h-11 px-6 py-2.5 rounded-xl text-xs font-bold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer">
              <span>Tiếp tục đặt phòng</span>
              <i class="pi pi-arrow-right text-xs"></i>
            </button>
          </div>
        </footer>

      </div>
    </div>
    }
  `
})
export class RoomDetailModalComponent {
  @Input() isOpen = false;
  @Input() roomType: PublicRoomTypeAvailabilityDto | null = null;
  @Input() propertyName = '';
  @Input() photos: RoomPhoto[] = [];
  @Input() amenities: RoomAmenityItem[] = [];
  @Input() displayPrice = 0;

  @Output() close = new EventEmitter<void>();
  @Output() select = new EventEmitter<PublicRoomTypeAvailabilityDto>();
  @Output() viewGallery = new EventEmitter<number>();

  get heroImageUrl(): string {
    if (this.photos && this.photos.length > 0) {
      return this.photos[0].url;
    }
    return this.roomType?.imageUrl || this.roomType?.images?.[0] || '';
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('fixed')) {
      this.closeModal();
    }
  }

  closeModal(): void {
    if (this.isOpen) this.close.emit();
  }

  selectRoom(): void {
    if (this.isOpen && this.roomType?.roomTypeId) {
      this.select.emit(this.roomType);
      this.closeModal();
    }
  }

  openGalleryModal(): void {
    if (this.isOpen && this.photos.length) this.viewGallery.emit(0);
  }
}
