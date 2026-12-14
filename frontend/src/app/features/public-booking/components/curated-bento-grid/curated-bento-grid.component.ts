import { ChangeDetectionStrategy, Component, EventEmitter, Output } from '@angular/core';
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
    <section aria-label="Khám phá theo phong cách nghỉ dưỡng">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
            Khám Phá Theo Loại Hình Lưu Trú
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
            Chọn nhanh nhóm cơ sở phù hợp với lịch trình di chuyển và nhu cầu lưu trú của bạn.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        @for (item of lifestyles; track item.id) {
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
                <span>Xem danh sách cơ sở</span>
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
  @Output() selectCategory = new EventEmitter<string>();

  readonly lifestyles: TravelLifestyle[] = [
    {
      id: 'resort-beach',
      title: 'Resort & Khu Nghỉ Dưỡng',
      tagline: 'Xem danh sách resort, tiện nghi và chính sách giá thực tế theo ngày hoặc qua đêm.',
      filterType: 'Resort',
      destinationHint: 'Phú Quốc, Đà Nẵng, Nha Trang',
      imageUrl: '/images/riverside-garden-retreat.webp',
      colSpanClass: 'lg:col-span-7',
    },
    {
      id: 'homestay-getaway',
      title: 'Homestay Bản Địa',
      tagline: 'Không gian lưu trú gần gũi, dễ dàng kiểm tra phòng trống và giữ chỗ trực tuyến.',
      filterType: 'Homestay',
      destinationHint: 'Hội An, Huế, Ninh Bình',
      imageUrl: '/images/standard-twin-heritage.webp',
      colSpanClass: 'lg:col-span-5',
    },
    {
      id: 'city-hotel',
      title: 'Khách Sạn Trung Tâm',
      tagline: 'Xem tiện nghi, hình thức lưu trú theo giờ, qua đêm hoặc theo ngày tại từng cơ sở.',
      filterType: 'Hotel',
      destinationHint: 'TP. Hồ Chí Minh, Hà Nội, Đà Nẵng',
      imageUrl: '/images/executive-suite-river.webp',
      colSpanClass: 'lg:col-span-5',
    },
    {
      id: 'villa-group',
      title: 'Biệt Thự & Villa Nghỉ Dưỡng',
      tagline: 'Lựa chọn phù hợp cho gia đình và nhóm bạn với lịch phòng cập nhật từ cơ sở.',
      filterType: 'Villa',
      destinationHint: 'Vũng Tàu, Phú Quốc, Đà Nẵng',
      imageUrl: '/images/family-ocean-suite.webp',
      colSpanClass: 'lg:col-span-7',
    }
  ];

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
