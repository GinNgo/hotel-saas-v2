import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PublicBookingService } from '../../core/services/public-booking.service';
import {
  PropertyType,
  PublicPropertyDto,
  TenantBrandDto,
} from '../../core/models/public-booking.model';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import {
  formatDedupedAddress,
  isSyntheticLoadTestListing,
  normalizePublicDisplayName,
} from './public-booking-display.util';

interface BrandPropertyTypeFilterOption {
  value: PropertyType | 'ALL';
  label: string;
}

@Component({
  selector: 'app-tenant-brand',
  standalone: true,
  imports: [CommonModule, RouterLink, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-slate-50 py-6 sm:py-8 font-sans">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <!-- 1. BREADCRUMB -->
        <nav class="flex items-center gap-2 text-xs text-slate-500">
          <a routerLink="/booking" class="hover:text-teal-700 transition-colors">Trang chủ</a>
          <span>/</span>
          @if (currentSlug()) {
            <a routerLink="/booking/brands" class="hover:text-teal-700 transition-colors">Thương hiệu &amp; Đối tác</a>
            <span>/</span>
            <span class="text-slate-800 font-semibold truncate">{{ activeBrand()?.name || 'Hồ sơ đối tác' }}</span>
          } @else {
            <span class="text-slate-800 font-semibold">Thương hiệu &amp; Hệ thống lưu trú đối tác</span>
          }
        </nav>

        @if (isLoading()) {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (skeleton of [1, 2, 3]; track skeleton) {
              <div class="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 animate-pulse">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-2xl bg-slate-200"></div>
                  <div class="space-y-2 flex-1">
                    <div class="h-4 bg-slate-200 rounded w-2/3"></div>
                    <div class="h-3 bg-slate-200 rounded w-1/3"></div>
                  </div>
                </div>
                <div class="h-12 bg-slate-200 rounded"></div>
                <div class="h-8 bg-slate-200 rounded w-1/2"></div>
              </div>
            }
          </div>
        } @else {
          <!-- 2. NẾU KHÔNG CÓ SLUG: DANH SÁCH THƯƠNG HIỆU & ĐỐI TÁC -->
          @if (!currentSlug()) {
            <div class="relative rounded-3xl overflow-hidden bg-slate-900 text-white p-7 sm:p-10 shadow-md">
              <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div class="max-w-2xl space-y-3">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-600/90 text-white uppercase tracking-wider">
                    <i class="pi pi-verified text-xs"></i>
                    Hệ Sinh Thái Đối Tác Lưu Trú
                  </span>
                  <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">
                    Chuỗi Thương Hiệu &amp; Cơ Sở Đối Tác Toàn Quốc
                  </h1>
                  <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Khám phá các chuỗi khách sạn đa chi nhánh lẫn cơ sở lưu trú độc lập mới gia nhập — đồng bộ phòng trống trực tiếp và hỗ trợ đặt phòng linh hoạt theo giờ, qua đêm hoặc theo ngày.
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    routerLink="/auth/partner-register"
                    class="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors"
                  >
                    <i class="pi pi-plus-circle text-sm"></i>
                    <span>Đăng ký thương hiệu / cơ sở lưu trú mới</span>
                  </a>
                </div>
              </div>
            </div>

            <!-- Bộ lọc loại hình trên trang thương hiệu -->
            <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1.5">
                  <i class="pi pi-filter text-teal-700 text-xs"></i>
                  Lọc theo loại hình:
                </span>
                @for (opt of propertyTypeFilterOptions(); track opt.value) {
                  <button
                    type="button"
                    (click)="selectedListPropertyType.set(opt.value)"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer"
                    [class]="selectedListPropertyType() === opt.value
                      ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300'"
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>
              <span class="text-xs text-slate-500 font-medium">
                Đang hiển thị <strong class="text-slate-900">{{ filteredBrands().length }}</strong> thương hiệu đối tác
              </span>
            </div>

            <!-- Danh sách thương hiệu -->
            @if (filteredBrands().length > 0) {
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @for (brand of filteredBrands(); track brand.slug || brand.tenantId) {
                  <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between p-6 space-y-5">
                    <div class="space-y-4">
                      <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-teal-700 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                          @if (brand.logoUrl) {
                            <img
                              [src]="brand.logoUrl"
                              [alt]="brand.name"
                              width="96"
                              height="96"
                              decoding="async"
                              class="w-full h-full object-cover"
                            />
                          } @else {
                            {{ brand.name.charAt(0).toUpperCase() }}
                          }
                        </div>
                        <div class="min-w-0">
                          <h2 class="font-bold text-base text-slate-900 leading-snug truncate">{{ brand.name }}</h2>
                          <div class="flex flex-wrap items-center gap-2 mt-0.5">
                            <span class="text-xs text-teal-700 font-semibold">
                              {{ brand.totalProperties === 1 ? '1 cơ sở lưu trú' : brand.totalProperties + ' chi nhánh đang hoạt động' }}
                            </span>
                            @if (brand.totalProperties === 1) {
                              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Đối tác độc lập
                              </span>
                            }
                          </div>
                        </div>
                      </div>

                      <p class="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {{ brand.description }}
                      </p>

                      @if (brand.propertyTypes && brand.propertyTypes.length > 0) {
                        <div class="flex flex-wrap gap-1.5">
                          @for (pt of brand.propertyTypes; track pt) {
                            <span class="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100 text-[10px] font-bold">
                              {{ getPropertyTypeLabel(pt) }}
                            </span>
                          }
                        </div>
                      }

                      @if (brand.provinces.length > 0) {
                        <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                          <span class="text-[10px] font-semibold text-slate-400 block w-full mb-1">Khu vực có mặt:</span>
                          @for (prov of brand.provinces; track prov) {
                            <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium inline-flex items-center gap-1">
                              <i class="pi pi-map-marker text-[10px] text-teal-700"></i>
                              <span>{{ prov }}</span>
                            </span>
                          }
                        </div>
                      }
                    </div>

                    <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div class="flex items-center gap-1.5 text-xs">
                        @if (brand.reviewCount > 0 && brand.ratingAverage > 0) {
                          <span class="inline-flex items-center gap-1 font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums">
                            <i class="pi pi-star-fill text-amber-500 text-[10px]"></i>
                            <span>{{ brand.ratingAverage | number:'1.1-1' }}</span>
                          </span>
                          <span class="text-slate-500 tabular-nums">({{ brand.reviewCount }} đánh giá)</span>
                        } @else {
                          <span class="text-slate-500 italic">Chưa có đánh giá</span>
                        }
                      </div>

                      <a
                        [routerLink]="['/booking/brands', brand.slug || brand.tenantId]"
                        class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white shadow-xs transition-colors shrink-0 inline-flex items-center gap-1.5"
                      >
                        <span>{{ brand.totalProperties === 1 ? 'Xem cơ sở' : 'Xem ' + brand.totalProperties + ' chi nhánh' }}</span>
                        <i class="pi pi-arrow-right text-[10px]"></i>
                      </a>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
                <i class="pi pi-building text-3xl text-slate-300"></i>
                <p class="text-sm font-semibold text-slate-700">Chưa có thương hiệu phù hợp với bộ lọc loại hình đang chọn.</p>
                <button
                  type="button"
                  (click)="selectedListPropertyType.set('ALL')"
                  class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Hiển thị tất cả thương hiệu
                </button>
              </div>
            }
          }

          <!-- 3. NẾU CÓ SLUG: PROFILE CHUỖI / ĐỐI TÁC & DANH SÁCH CƠ SỞ -->
          @if (currentSlug() && activeBrand()) {
            <!-- HEADER PROFILE THƯƠNG HIỆU -->
            <div class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div class="flex items-center gap-4">
                  <div class="w-16 h-16 rounded-3xl bg-teal-700 text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-md overflow-hidden">
                    @if (activeBrand()?.logoUrl; as logoUrl) {
                      <img
                        [src]="logoUrl"
                        [alt]="activeBrand()?.name ?? ''"
                        width="128"
                        height="128"
                        decoding="async"
                        class="w-full h-full object-cover"
                      />
                    } @else {
                      {{ activeBrand()?.name?.charAt(0)?.toUpperCase() }}
                    }
                  </div>
                  <div>
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {{ (activeBrand()?.totalProperties ?? 0) === 1 ? 'Cơ sở đối tác xác thực' : 'Chuỗi thương hiệu xác thực' }}
                      </span>
                      @if ((activeBrand()?.reviewCount ?? 0) > 0 && (activeBrand()?.ratingAverage ?? 0) > 0) {
                        <span class="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-bold flex items-center gap-1">
                          <i class="pi pi-star-fill text-amber-500 text-[10px]"></i>
                          <span>{{ activeBrand()?.ratingAverage | number:'1.1-1' }}</span>
                          <span class="text-slate-500 font-medium">({{ activeBrand()?.reviewCount }} đánh giá)</span>
                        </span>
                      } @else {
                        <span class="text-xs text-slate-500 italic px-2 py-0.5">Chưa có đánh giá</span>
                      }
                      @for (pt of activeBrand()?.propertyTypes ?? []; track pt) {
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-100">
                          {{ getPropertyTypeLabel(pt) }}
                        </span>
                      }
                    </div>
                    <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      {{ activeBrand()?.name }}
                    </h1>
                    <p class="text-xs sm:text-sm text-slate-600 mt-1">
                      {{ activeBrand()?.description }}
                    </p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    routerLink="/auth/partner-register"
                    class="min-h-11 inline-flex items-center px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition-colors"
                  >
                    + Đăng ký đối tác mới
                  </a>
                  <a routerLink="/booking/brands" class="min-h-11 inline-flex items-center gap-1.5 text-xs text-teal-700 hover:underline font-bold">
                    <i class="pi pi-arrow-left text-[10px]"></i>
                    <span>Danh sách thương hiệu</span>
                  </a>
                </div>
              </div>

              <!-- BỘ LỌC TỈNH THÀNH & LOẠI HÌNH -->
              <div class="pt-4 border-t border-slate-100 space-y-3">
                @if ((activeBrand()?.provinces?.length ?? 0) > 0) {
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-slate-700 mr-2">Lọc theo Tỉnh/Thành:</span>
                    <button
                      type="button"
                      (click)="selectedProvince.set(null)"
                      class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border"
                      [class]="selectedProvince() === null
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'"
                    >
                      Tất cả (<span class="tabular-nums">{{ activeBrand()?.totalProperties }}</span>)
                    </button>

                    @for (prov of activeBrand()?.provinces ?? []; track prov) {
                      <button
                        type="button"
                        (click)="selectedProvince.set(prov)"
                        class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border inline-flex items-center gap-1.5"
                        [class]="selectedProvince() === prov
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'"
                      >
                        <i class="pi pi-map-marker text-[11px]"></i>
                        <span>{{ prov }}</span>
                      </button>
                    }
                  </div>
                }

                @if ((activeBrand()?.propertyTypes?.length ?? 0) > 1) {
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-slate-700 mr-2">Loại hình lưu trú:</span>
                    <button
                      type="button"
                      (click)="selectedDetailPropertyType.set('ALL')"
                      class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border"
                      [class]="selectedDetailPropertyType() === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'"
                    >
                      Tất cả loại hình
                    </button>
                    @for (pt of activeBrand()?.propertyTypes ?? []; track pt) {
                      <button
                        type="button"
                        (click)="selectedDetailPropertyType.set(pt)"
                        class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border"
                        [class]="selectedDetailPropertyType() === pt
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'"
                      >
                        {{ getPropertyTypeLabel(pt) }}
                      </button>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- DANH SÁCH CƠ SỞ THUỘC THƯƠNG HIỆU -->
            <div class="space-y-4">
              <h2 class="text-base font-bold text-slate-900">
                Danh sách cơ sở thuộc thương hiệu (<span class="tabular-nums">{{ filteredProperties().length }}</span> cơ sở):
              </h2>

              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @for (prop of filteredProperties(); track prop.propertyId || prop.id || prop.slug) {
                  <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col">
                    <div class="h-48 overflow-hidden relative bg-slate-100">
                      @if (prop.thumbnailUrl || prop.imageUrl) {
                        <img
                          [src]="prop.thumbnailUrl || prop.imageUrl"
                          [alt]="prop.name"
                          width="400"
                          height="192"
                          loading="lazy"
                          class="w-full h-full object-cover"
                        />
                      } @else {
                        <div class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                          <i class="pi pi-building text-3xl mb-1.5"></i>
                          <span class="text-xs font-medium text-slate-500">Chưa có ảnh đại diện</span>
                        </div>
                      }
                      <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-900/80 backdrop-blur-xs text-white">
                          {{ prop.propertyTypeName || getPropertyTypeLabel(prop.propertyType) }}
                        </span>
                        @if (prop.touristZoneName) {
                          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-700/90 text-white">
                            {{ prop.touristZoneName }}
                          </span>
                        }
                      </div>
                    </div>

                    <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 class="font-bold text-slate-900 text-sm hover:text-teal-700 transition-colors line-clamp-1">
                          <a [routerLink]="['/booking/properties', prop.slug]">{{ prop.name }}</a>
                        </h3>
                        <p class="text-xs text-slate-500 mt-1 line-clamp-1">
                          {{ formatPropertyAddress(prop) }}
                        </p>
                      </div>

                      @if (prop.nearbyLandmarks && prop.nearbyLandmarks.length > 0) {
                        <div class="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center gap-1.5">
                          <i class="pi pi-map-marker text-[11px] text-teal-700 shrink-0"></i>
                          <span class="truncate">Gần <b>{{ prop.nearbyLandmarks[0].landmarkName || prop.nearbyLandmarks[0].name }}</b> ({{ prop.nearbyLandmarks[0].distanceFormatted || formatDistance(prop.nearbyLandmarks[0].distanceMeters) }})</span>
                        </div>
                      }

                      <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <span class="text-[10px] text-slate-400 block">Giá từ</span>
                          @if (getStartingPrice(prop) > 0) {
                            <span class="text-base font-extrabold text-teal-700 tabular-nums whitespace-nowrap">
                              {{ getStartingPrice(prop) | vndCurrency }}
                            </span>
                          } @else {
                            <span class="text-xs text-slate-500 italic">Liên hệ xem phòng</span>
                          }
                        </div>

                        <a
                          [routerLink]="['/booking/properties', prop.slug]"
                          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white shadow-xs transition-colors shrink-0 inline-flex items-center gap-1.5"
                        >
                          <span>Đặt phòng</span>
                          <i class="pi pi-arrow-right text-[10px]"></i>
                        </a>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          } @else if (currentSlug() && !activeBrand()) {
            <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
              <i class="pi pi-exclamation-circle text-3xl text-amber-500"></i>
              <h2 class="text-base font-bold text-slate-900">Không tìm thấy thông tin thương hiệu</h2>
              <p class="text-xs text-slate-500">Thương hiệu bạn đang tìm có thể đã đổi tên hoặc chưa có cơ sở hoạt động công khai.</p>
              <a
                routerLink="/booking/brands"
                class="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800"
              >
                <i class="pi pi-arrow-left text-[10px]"></i>
                <span>Quay lại danh sách thương hiệu</span>
              </a>
            </div>
          }
        }

      </div>
    </div>
  `,
})
export class TenantBrandPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBookingService = inject(PublicBookingService);

  readonly isLoading = signal<boolean>(true);
  readonly currentSlug = signal<string | null>(null);
  readonly brands = signal<TenantBrandDto[]>([]);
  readonly selectedProvince = signal<string | null>(null);
  readonly selectedListPropertyType = signal<PropertyType | 'ALL'>('ALL');
  readonly selectedDetailPropertyType = signal<PropertyType | 'ALL'>('ALL');

  readonly propertyTypeFilterOptions = computed<BrandPropertyTypeFilterOption[]>(() => {
    const presentTypes = new Set<PropertyType>();
    for (const brand of this.brands()) {
      for (const pt of brand.propertyTypes ?? []) {
        presentTypes.add(pt);
      }
    }
    const ordered: PropertyType[] = [
      'Hotel',
      'Resort',
      'Homestay',
      'Villa',
      'Apartment',
      'Motel',
      'Hostel',
      'BedAndBreakfast',
    ];
    return [
      { value: 'ALL', label: 'Tất cả' },
      ...ordered
        .filter(type => presentTypes.has(type))
        .map(type => ({ value: type, label: this.getPropertyTypeLabel(type) })),
    ];
  });

  readonly filteredBrands = computed<TenantBrandDto[]>(() => {
    const selectedType = this.selectedListPropertyType();
    if (selectedType === 'ALL') return this.brands();
    return this.brands().filter(brand => (brand.propertyTypes ?? []).includes(selectedType));
  });

  readonly activeBrand = computed<TenantBrandDto | null>(() => {
    const slug = this.currentSlug();
    if (!slug) return null;
    return this.brands().find(b => b.slug === slug || b.tenantId === slug) ?? null;
  });

  readonly filteredProperties = computed<PublicPropertyDto[]>(() => {
    const brand = this.activeBrand();
    if (!brand) return [];
    const prov = this.selectedProvince();
    const pt = this.selectedDetailPropertyType();
    return brand.properties.filter(p => {
      if (prov && p.provinceName !== prov && p.city !== prov) return false;
      if (pt !== 'ALL' && p.propertyType !== pt) return false;
      return true;
    });
  });

  ngOnInit(): void {
    const brands$ = this.publicBookingService.getPublicBrands
      ? this.publicBookingService.getPublicBrands()
      : this.publicBookingService.getTenantBrands();

    brands$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          const cleaned = (list ?? [])
            .filter(b => !isSyntheticLoadTestListing({ name: b.name, slug: b.slug, tenantSlug: b.slug }))
            .map(b => ({
              ...b,
              name: normalizePublicDisplayName(b.name),
              properties: (b.properties ?? [])
                .filter(p => !isSyntheticLoadTestListing(p))
                .map(p => ({
                  ...p,
                  name: normalizePublicDisplayName(p.name),
                  tenantBrandName: normalizePublicDisplayName(p.tenantBrandName),
                })),
            }));
          this.brands.set(cleaned);
          this.isLoading.set(false);
        },
        error: () => {
          this.brands.set([]);
          this.isLoading.set(false);
        },
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const slug = params.get('tenantSlug');
        this.currentSlug.set(slug);
        this.selectedProvince.set(null);
        this.selectedDetailPropertyType.set('ALL');
      });
  }

  getPropertyTypeLabel(type: PropertyType): string {
    switch (type) {
      case 'Hotel':
        return 'Khách sạn';
      case 'Resort':
        return 'Resort';
      case 'Homestay':
        return 'Homestay';
      case 'Villa':
        return 'Biệt thự (Villa)';
      case 'Apartment':
        return 'Căn hộ dịch vụ';
      case 'Motel':
      case 'Guesthouse':
        return 'Nhà nghỉ / Motel';
      case 'Hostel':
        return 'Hostel';
      case 'BedAndBreakfast':
        return 'Bed & Breakfast';
      default:
        return 'Cơ sở lưu trú';
    }
  }

  getStartingPrice(prop: PublicPropertyDto): number {
    return (
      prop.startingPriceForSelectedMode ||
      prop.dailyStartingPrice ||
      prop.overnightStartingPrice ||
      prop.hourlyStartingPrice ||
      prop.startingPrice ||
      0
    );
  }

  formatPropertyAddress(prop: PublicPropertyDto): string {
    return (
      formatDedupedAddress([prop.addressLine || prop.address, prop.wardName, prop.provinceName || prop.city]) ||
      'Chưa công bố địa chỉ'
    );
  }

  formatDistance(meters?: number): string {
    if (!meters || meters <= 0) return 'Gần đây';
    if (meters < 1000) return `${meters} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  }
}
