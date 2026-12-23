import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  AiSmartSearchResponseDto,
  PropertyType,
  PublicBookingSearchFilter,
  RentalType,
  SuggestedFilterChipDto,
} from '../../../core/models/public-booking.model';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AiService } from '../../../core/services/ai.service';
import { VndCurrencyPipe } from '../../pipes/vnd-currency.pipe';

const RENTAL_TYPES = [null, 'Hourly', 'Overnight', 'Daily'] as const;
const RENTAL_LABELS: Record<RentalType, string> = {
  Hourly: 'Theo giờ',
  Overnight: 'Qua đêm',
  Daily: 'Theo ngày',
};
const PROPERTY_TYPES = [null, 'Hotel', 'Resort', 'Hostel', 'BedAndBreakfast', 'Villa', 'Apartment', 'Motel', 'Homestay'] as const;
const PROPERTY_LABELS: Record<PropertyType, string> = {
  Hotel: 'Khách sạn',
  Resort: 'Khu nghỉ dưỡng',
  Hostel: 'Nhà trọ',
  BedAndBreakfast: 'Nhà nghỉ có bữa sáng',
  Villa: 'Biệt thự',
  Apartment: 'Căn hộ',
  Motel: 'Nhà nghỉ',
  Guesthouse: 'Nhà nghỉ',
  Homestay: 'Homestay',
};

/** Overrides for the booking search URL, normalized from the AI response. */
export type AiSmartSearchFilterSelection = Partial<Pick<PublicBookingSearchFilter,
  'destinationKeyword' | 'provinceCode' | 'touristZoneSlug' | 'landmarkSlug' |
  'rentalType' | 'propertyTypes' | 'guests' | 'minPrice' | 'maxPrice' |
  'checkInDate' | 'checkOutDate' | 'maxDistanceMeters'
>> & { minStarRating?: number };

/** Turns a natural-language query into a reviewable set of discovery filters. */
@Component({
  selector: 'app-ai-smart-search-bar',
  standalone: true,
  imports: [VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; }
    .pill {
      border: 1px solid var(--border-subtle);
      border-radius: 9999px;
      background: var(--surface-card);
      padding: 0.375rem 0.625rem;
    }
    .filter-action {
      min-height: 44px;
      border: 1px solid var(--border-strong);
      border-radius: 0.75rem;
      background: var(--surface-card);
      color: var(--brand-primary);
      cursor: pointer;
      padding: 0.5rem 0.75rem;
      font-size: 0.875rem;
    }
    .filter-action:hover { border-color: var(--brand-primary); }
    .filter-action:focus-visible {
      outline: 2px solid var(--brand-primary);
      outline-offset: 2px;
    }
  `],
  template: `
    <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-[var(--text-primary)]">
      <form (submit)="search($event)" [attr.aria-busy]="loading()" [attr.aria-label]="i18n.pick('Tìm kiếm bằng AI', 'AI search')">
        <label for="ai-smart-search-query" class="mb-2 inline-flex items-center gap-2 text-sm font-semibold">
          <i class="pi pi-sparkles text-[var(--brand-primary)]" aria-hidden="true"></i>
          {{ i18n.pick('Tìm kiếm bằng AI', 'AI search') }}
        </label>
        <div class="flex flex-col gap-2 sm:flex-row">
          <input
            id="ai-smart-search-query"
            type="search"
            maxlength="500"
            [placeholder]="i18n.pick('Phòng cho 2 khách dưới 1 triệu ở Đà Lạt', 'Room for 2 in Da Lat under VND 1 million')"
            [value]="query()"
            [readOnly]="loading()"
            (input)="updateQuery($event)"
            class="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-base placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
          />
          <button type="submit" [disabled]="loading() || !query().trim()"
            class="min-h-11 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)] disabled:opacity-60">
            {{ i18n.pick('Tìm bằng AI', 'Search with AI') }}
          </button>
        </div>
      </form>

      <div class="text-sm text-[var(--text-secondary)]" role="status">
        @if (loading()) {
          <p class="mt-3">{{ i18n.pick('Đang phân tích yêu cầu…', 'Analyzing your request…') }}</p>
        } @else if (result(); as searchResult) {
          <p class="mt-3">{{ searchResult.summaryMessage }}</p>
        }
      </div>
      @if (searchFailed()) {
        <p role="alert" class="mt-3 text-sm text-[var(--status-danger-fg)]">{{ i18n.pick('Không thể tìm kiếm bằng AI. Vui lòng thử lại.', 'AI search failed. Please try again.') }}</p>
      }
      @if (result(); as searchResult) {
        @let criteria = searchResult.extractedFilters;
        @let selected = filters();
        <ul [attr.aria-label]="i18n.pick('Tiêu chí tìm kiếm đã nhận diện', 'Detected search criteria')" class="mt-3 flex list-none flex-wrap gap-2 text-xs">
          @if (criteria.destinationName || criteria.destinationKeyword || criteria.landmarkName) {
            <li class="pill">{{ criteria.destinationName || criteria.landmarkName || criteria.destinationKeyword }}</li>
          }
          @if (criteria.district && criteria.district !== (criteria.destinationName || criteria.landmarkName || criteria.destinationKeyword)) {
            <li class="pill">{{ criteria.district }}</li>
          }
          @if (selected.rentalType; as mode) {
            <li class="pill">{{ i18n.pick(rentalLabels[mode], rentalLabelsEn[mode]) }}</li>
          }
          @if (selected.guests; as guests) {
            <li class="pill">{{ guests }} {{ i18n.pick('khách', guests === 1 ? 'guest' : 'guests') }}</li>
          }
          @if (selected.checkInDate; as date) {
            <li class="pill">{{ i18n.pick('Nhận phòng', 'Check-in') }} {{ date }}</li>
          }
          @if (selected.checkOutDate; as date) {
            <li class="pill">{{ i18n.pick('Trả phòng', 'Check-out') }} {{ date }}</li>
          }
          @if (selected.minPrice != null) {
            <li class="pill">{{ i18n.pick('Từ', 'From') }} {{ selected.minPrice | vndCurrency }}</li>
          }
          @if (selected.maxPrice != null) {
            <li class="pill">{{ i18n.pick('Tối đa', 'Up to') }} {{ selected.maxPrice | vndCurrency }}</li>
          }
          @if (selected.maxDistanceMeters != null) {
            <li class="pill">{{ i18n.pick('Trong', 'Within') }} {{ selected.maxDistanceMeters / 1000 }} km</li>
          }
          @for (type of selected.propertyTypes || []; track type) {
            <li class="pill">{{ i18n.pick(propertyLabels[type], type === 'BedAndBreakfast' ? 'Bed and breakfast' : type) }}</li>
          }
          @for (amenity of criteria.amenities || []; track $index) {
            <li class="pill">{{ amenity }}</li>
          }
        </ul>

        @if (hasApplicableFilters() || searchResult.suggestedFilterChips.length) {
          <div class="mt-3 flex flex-wrap gap-2" role="group" [attr.aria-label]="i18n.pick('Áp dụng tiêu chí và gợi ý bộ lọc', 'Apply criteria and suggested filters')">
            @if (hasApplicableFilters()) {
              <button type="button" class="filter-action font-semibold" (click)="applyFilters()">
                {{ i18n.pick('Áp dụng bộ lọc', 'Apply filters') }}
              </button>
            }
            @for (chip of searchResult.suggestedFilterChips; track chip.id) {
              @if (chip.filterKey === 'amenity') {
                <span class="pill text-xs">{{ chip.label }}</span>
              } @else {
                <button type="button" class="filter-action" (click)="applyFilters(chip)">
                  {{ chip.label }}
                  @if (chip.count != null) { ({{ chip.count }}) }
                </button>
              }
            }
          </div>
        }
      }
    </div>
  `,
})
export class AiSmartSearchBarComponent {
  readonly i18n = inject(I18nService);
  private readonly ai = inject(AiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Optional latitude of the active discovery location. */
  readonly userLatitude = input<number | null>(null);
  /** Optional longitude of the active discovery location. */
  readonly userLongitude = input<number | null>(null);
  /** Emits the selected filter overrides for the host page's search URL. */
  readonly filtersApply = output<AiSmartSearchFilterSelection>();

  protected readonly query = signal('');
  protected readonly result = signal<AiSmartSearchResponseDto | null>(null);
  protected readonly searchFailed = signal(false);
  protected readonly loading = signal(false);
  protected readonly rentalLabels = RENTAL_LABELS;
  protected readonly rentalLabelsEn: Record<RentalType, string> = {
    Hourly: 'Hourly', Overnight: 'Overnight', Daily: 'Daily',
  };
  protected readonly propertyLabels = PROPERTY_LABELS;

  protected readonly filters = computed<AiSmartSearchFilterSelection>(() => {
    const criteria = this.result()?.extractedFilters;
    if (!criteria) return {};

    const filters: AiSmartSearchFilterSelection = {};
    const structured = criteria.provinceCode || criteria.landmarkSlug || criteria.touristZoneSlug;
    if (structured || criteria.destinationKeyword) {
      filters.destinationKeyword = structured ? '' : criteria.destinationKeyword ?? '';
      filters.provinceCode = criteria.provinceCode ?? null;
      filters.touristZoneSlug = criteria.landmarkSlug ? null : criteria.touristZoneSlug ?? null;
      filters.landmarkSlug = criteria.landmarkSlug ?? null;
    }
    const mode = typeof criteria.rentalType === 'number' ? RENTAL_TYPES[criteria.rentalType] : criteria.rentalType;
    if (mode) filters.rentalType = mode;
    const types = (criteria.propertyTypes ?? [])
      .map(type => typeof type === 'number' ? PROPERTY_TYPES[type] : type === 'Guesthouse' ? 'Motel' : type)
      .filter(type => type != null);
    if (types.length) filters.propertyTypes = [...new Set(types)];
    if (criteria.minGuests != null) filters.guests = criteria.minGuests;
    if (criteria.checkIn) filters.checkInDate = criteria.checkIn;
    if (criteria.checkOut) filters.checkOutDate = criteria.checkOut;
    if (criteria.minPrice != null || criteria.maxPrice != null) {
      filters.minPrice = criteria.minPrice ?? null;
      filters.maxPrice = criteria.maxPrice ?? null;
    }
    if (criteria.maxDistanceMeters != null) filters.maxDistanceMeters = criteria.maxDistanceMeters;
    return filters;
  });
  protected readonly hasApplicableFilters = computed(() => Object.keys(this.filters()).length > 0);

  /** Clears suggestions as soon as the user edits the query they came from. */
  protected updateQuery(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.query.set(event.target.value);
    this.result.set(null);
    this.searchFailed.set(false);
  }

  /** Requests grounded suggestions for the current query and optional GPS location. */
  protected search(event: SubmitEvent): void {
    event.preventDefault();
    const query = this.query().trim().slice(0, 500);
    if (!query || this.loading()) return;

    this.result.set(null);
    this.searchFailed.set(false);
    this.loading.set(true);
    const latitude = this.userLatitude();
    const longitude = this.userLongitude();
    const request = latitude !== null && longitude !== null
      ? this.ai.smartSearch(query, latitude, longitude)
      : this.ai.smartSearch(query);
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: result => this.result.set(result),
      error: () => this.searchFailed.set(true),
    });
  }

  /** Applies the extracted filters with an optional suggested refinement. */
  protected applyFilters(chip?: SuggestedFilterChipDto): void {
    const filters = { ...this.filters() };
    switch (chip?.filterKey) {
      case 'destinationKeyword':
        filters.destinationKeyword = chip.filterValue;
        filters.touristZoneSlug = null;
        filters.landmarkSlug = null;
        break;
      case 'maxPrice':
        filters.maxPrice = chip.filterValue;
        if (filters.minPrice == null || filters.minPrice > chip.filterValue) filters.minPrice = null;
        break;
      case 'maxDistanceMeters':
        filters.maxDistanceMeters = chip.filterValue;
        break;
      case 'minStarRating':
        filters.minStarRating = chip.filterValue;
        break;
      case 'rentalType':
        filters.rentalType = chip.filterValue;
        break;
    }
    this.filtersApply.emit(filters);
  }
}
