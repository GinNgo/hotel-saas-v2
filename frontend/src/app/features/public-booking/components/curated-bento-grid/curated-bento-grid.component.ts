import { ChangeDetectionStrategy, Component, computed, inject, EventEmitter, Output } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';

export interface TravelLifestyle {
  id: string;
  title: string;
  tagline: string;
  filterType: string;
  destinationHint: string;
  imageUrl: string;
  colSpanClass: string;
}

@Component({
  selector: 'app-curated-bento-grid',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section [attr.aria-label]="i18n.pick('Khám phá theo phong cách nghỉ dưỡng', 'Explore stays by style')">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
            {{ i18n.pick('Khám Phá Theo Loại Hình Lưu Trú', 'Find your kind of stay') }}
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
            {{ i18n.pick('Chọn nhanh nhóm cơ sở phù hợp với lịch trình di chuyển và nhu cầu lưu trú của bạn.', 'Choose accommodation that suits your plans.') }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        @for (item of lifestyles(); track item.id) {
          <button
            type="button"
            [attr.data-testid]="'bento-card-' + item.filterType.toLowerCase()"
            (click)="onSelect(item)"
            [class]="item.colSpanClass"
            class="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] shadow-2xs hover:shadow-lg transition-all duration-300 cursor-pointer text-left min-h-[240px] sm:min-h-[270px] flex flex-col justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] bg-[var(--surface-subtle)]"
          >
            <img
              [src]="item.imageUrl"
              alt=""
              aria-hidden="true"
              width="720"
              height="420"
              loading="eager"
              decoding="sync"
              (error)="onBentoImageError($event)"
              class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div
              class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/15 pointer-events-none"
              aria-hidden="true"
            ></div>

            <div class="relative z-10 p-5 sm:p-6 flex flex-col gap-1.5 text-white">
              <p class="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                <span>{{ item.destinationHint }}</span>
              </p>
              <h3 class="font-display text-lg sm:text-xl font-bold text-white tracking-tight leading-snug text-balance">
                {{ item.title }}
              </h3>
              <p class="text-xs sm:text-sm text-slate-200 line-clamp-2 leading-relaxed text-pretty max-w-xl">
                {{ item.tagline }}
              </p>
              <div class="pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <span>{{ i18n.pick('Xem danh sách cơ sở', 'Browse properties') }}</span>
                <i class="pi pi-arrow-right text-xs group-hover:translate-x-1 transition-transform" aria-hidden="true"></i>
              </div>
            </div>
          </button>
        }
      </div>
    </section>
  `
})
export class CuratedBentoGridComponent {
  readonly i18n = inject(I18nService);

  @Output() selectCategory = new EventEmitter<string>();

  readonly lifestyles = computed<TravelLifestyle[]>(() => [
    {
      id: 'resort-beach',
      title: this.i18n.pick('Resort & Khu Nghỉ Dưỡng', 'Resorts and retreats'),
      tagline: this.i18n.pick('Xem danh sách resort, tiện nghi và chính sách giá thực tế theo ngày hoặc qua đêm.', 'Compare resort amenities and rates for daily and overnight stays.'),
      filterType: 'Resort',
      destinationHint: 'Phú Quốc, Đà Nẵng, Nha Trang',
      imageUrl: '/images/riverside-garden-retreat.webp',
      colSpanClass: 'lg:col-span-7',
    },
    {
      id: 'homestay-getaway',
      title: this.i18n.pick('Homestay Bản Địa', 'Local homestays'),
      tagline: this.i18n.pick('Không gian lưu trú gần gũi, dễ dàng kiểm tra phòng trống và giữ chỗ trực tuyến.', 'Find a welcoming home, check availability and hold a room online.'),
      filterType: 'Homestay',
      destinationHint: 'Hội An, Huế, Ninh Bình',
      imageUrl: '/images/standard-twin-heritage.webp',
      colSpanClass: 'lg:col-span-5',
    },
    {
      id: 'city-hotel',
      title: this.i18n.pick('Khách Sạn Trung Tâm', 'City centre hotels'),
      tagline: this.i18n.pick('Xem tiện nghi, hình thức lưu trú theo giờ, qua đêm hoặc theo ngày tại từng cơ sở.', 'Compare amenities and options for hourly, overnight or daily stays.'),
      filterType: 'Hotel',
      destinationHint: this.i18n.pick('TP. Hồ Chí Minh, Hà Nội, Đà Nẵng', 'Ho Chi Minh City, Hà Nội, Đà Nẵng'),
      imageUrl: '/images/executive-suite-river.webp',
      colSpanClass: 'lg:col-span-5',
    },
    {
      id: 'villa-group',
      title: this.i18n.pick('Biệt Thự & Villa Nghỉ Dưỡng', 'Holiday villas'),
      tagline: this.i18n.pick('Lựa chọn phù hợp cho gia đình và nhóm bạn với lịch phòng cập nhật từ cơ sở.', 'Find space for family and friends with availability updated by each property.'),
      filterType: 'Villa',
      destinationHint: 'Vũng Tàu, Phú Quốc, Đà Nẵng',
      imageUrl: '/images/family-ocean-suite.webp',
      colSpanClass: 'lg:col-span-7',
    }
  ]);

  onSelect(item: TravelLifestyle): void {
    this.selectCategory.emit(item.filterType);
  }

  onBentoImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    const fallback = '/images/riverside-garden-retreat.webp';
    if (img.dataset['fallbackApplied'] === 'true' || img.getAttribute('src') === fallback) {
      return;
    }
    img.dataset['fallbackApplied'] = 'true';
    img.src = fallback;
  }
}
