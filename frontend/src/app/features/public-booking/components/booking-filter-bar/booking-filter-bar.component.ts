import { GuestIconComponent, type GuestIconName } from '../../../../shared/components/guest-icon/guest-icon.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  Input,
  input,
  output,
  signal,
  untracked,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  formatVnIsoDate,
  isElapsedHourlySlot,
  readPublicStay,
  resolveNextValidHourlySlot,
} from '../../../../core/models/public-stay-context';
import {
  DestinationSuggestionDto,
  PropertyType,
  PublicBookingSearchFilter,
  RentalType,
} from '../../../../core/models/public-booking.model';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocationService } from '../../../../core/services/location.service';
import { BookingDatePickerComponent } from '../../../../shared';

interface RentalModeTab {
  type: RentalType;
  label: string;
  subLabel: string;
  icon: GuestIconName;
}

interface PropertyTypeChip {
  type: PropertyType;
  label: string;
  icon: GuestIconName;
}


export interface BookingFilterCriteria {
  rentalType: number;
  propertyType: number | 'ALL';
  priceRange: 'ALL' | 'UNDER_800K' | '800K_1500K' | '1500K_3000K' | 'ABOVE_3000K';
  bedType: 'ALL' | 'SINGLE' | 'DOUBLE' | 'TWIN' | 'FAMILY';
  amenities: string[];
  sortBy: 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC' | 'CAPACITY_DESC';
  checkInHour?: string;
  durationHours?: number;
}

export interface DestinationSelection {
  category: 'city' | 'touristZone' | 'landmark' | 'property';
  displayName: string;
  searchTerm: string;
  slug?: string;
}

export interface RecentSearchItem {
  id: string;
  keyword: string;
  label: string;
  type?: DestinationSuggestionDto['type'] | 'Keyword';
  provinceName?: string;
  timestamp: number;
}

const SEARCH_ERRORS_EN: Readonly<Record<string, string>> = {
  'Hiện mỗi lượt đặt hỗ trợ một phòng.': 'Book one room at a time.',
  'Hình thức thuê không hợp lệ.': 'Select a valid stay type.',
  'Ngày lưu trú không hợp lệ.': 'Please check your stay dates.',
  'Giờ nhận phòng không hợp lệ.': 'Choose a valid check-in time.',
  'Số khách phải từ 1 đến 20.': 'Select between 1 and 20 guests.',
  'Số giờ thuê không hợp lệ.': 'Choose a stay of 1 to 24 hours.',
  'Ngày trả phòng phải sau ngày nhận phòng.': 'Check-out must be after check-in.',
  'Ngày nhận phòng không được ở quá khứ.': 'Check-in cannot be in the past.',
  'Trình duyệt của bạn không hỗ trợ hoặc chưa bật định vị GPS.': 'Your browser does not support location services or they are turned off.',
  'Bạn đã từ chối quyền định vị. Vui lòng cho phép truy cập vị trí trên trình duyệt hoặc nhập điểm đến thủ công.': 'Location access was denied. Allow location access in your browser or enter a destination.',
  'Hết thời gian định vị GPS. Vui lòng thử lại hoặc nhập tên thành phố, địa danh.': 'Location request timed out. Try again or enter a city or landmark.',
  'Không thể xác định vị trí hiện tại. Vui lòng kiểm tra GPS/mạng hoặc nhập điểm đến.': 'Could not find your location. Check your GPS and network connection or enter a destination.',
};

@Component({
  selector: 'app-booking-filter-bar',
  standalone: true,
  imports: [GuestIconComponent, CommonModule, FormsModule, BookingDatePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; min-width: 0; }
    .search-fields > div { min-width: 0; }
    .stay-modes button[aria-pressed="true"] {
      background-color: var(--brand-primary);
      color: var(--brand-primary-fg);
    }
    .stay-modes button:focus-visible, .search-fields button:focus-visible {
      outline: 2px solid var(--focus-ring);
      outline-offset: 2px;
    }
    .search-fields label, :host ::ng-deep .booking-date-picker-root label {
      text-transform: none;
      letter-spacing: normal;
      color: var(--text-primary);
    }
    /* Only the embedded compact picker uses the two-column phone layout.
       PrimeNG appends its calendar to body, outside this scoped selector. */
    :host ::ng-deep .booking-date-picker-root .grid > div,
    :host ::ng-deep .booking-date-picker-root .p-datepicker-input { min-width: 0; }
    :host ::ng-deep .booking-date-picker-root .items-baseline > span { display: none; }
    :host ::ng-deep .overnight .booking-date-picker-root output > span:last-child { display: none; }
    :host ::ng-deep .overnight .booking-date-picker-root label { white-space: normal; }
    :host ::ng-deep .overnight .booking-date-picker-root .grid { align-items: end; }
    @media (max-width: 639px) {
      :host ::ng-deep .booking-date-picker-root .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: .5rem;
      }
      :host ::ng-deep .hourly .booking-date-picker-root .grid > div:first-child { grid-column: 1 / -1; }
      :host ::ng-deep .booking-date-picker-root .p-datepicker-input {
        padding-inline: 1.875rem .25rem !important;
        font-size: .875rem;
      }
      :host ::ng-deep .booking-date-picker-root p-datepicker + i { left: .5rem; }
      :host ::ng-deep .overnight .booking-date-picker-root output { padding-inline: .5rem; }
      .search-fields { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
    }
    @media (max-width: 359px) {
      .search-fields { grid-template-columns: 1fr; }
      .search-fields > div { grid-column: 1 / -1; }
      .search-action > div { display: none; }
      :host ::ng-deep .booking-date-picker-root .grid { grid-template-columns: 1fr; }
    }
    @media (min-width: 1024px) and (max-width: 1160px) {
      .search-fields { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.35fr) 10rem 8.5rem; }
      .search-fields > div { grid-column: auto; }
      .near-label { display: none; }
      :host ::ng-deep .booking-date-picker-root .p-datepicker-input { padding-inline-end: .25rem !important; }
    }
  `],
  template: `
    <section
      [class.compact-filter-bar]="!showSecondaryChips"
      class="bg-[var(--surface-card)] rounded-2xl shadow-card border border-[var(--border-subtle)] p-2.5 sm:p-3 md:px-4 md:py-3"
      [attr.aria-label]="i18n.pick('Bộ lọc tìm kiếm đặt phòng', 'Booking search filters')"
    >
      <!-- 1. TABS CHỌN HÌNH THỨC LƯU TRÚ (THEO NGÀY / THEO GIỜ / QUA ĐÊM) -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border-subtle)]"
      >
        <div class="w-full md:w-auto">
          <div
            class="stay-modes grid grid-cols-3 sm:inline-flex gap-1 w-full sm:w-auto"
            role="group"
            [attr.aria-label]="i18n.pick('Chọn hình thức lưu trú', 'Choose a stay type')"
          >
            @for (tab of rentalModeTabs(); track tab.type) {
              <button
                type="button"
                [attr.aria-pressed]="rentalType() === tab.type"
                (click)="selectRentalType(tab.type)"
                class="min-w-0 min-h-11 flex items-center justify-center gap-2 px-1 sm:px-4 py-1 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                [class.bg-[var(--brand-primary)]]="rentalType() === tab.type"
                [class.text-[var(--brand-primary-fg)]]="rentalType() === tab.type"
                [class.shadow-sm]="rentalType() === tab.type"
                [class.text-[var(--text-primary)]]="rentalType() !== tab.type"
                [class.hover:bg-[var(--surface-card)]]="rentalType() !== tab.type"
              >
                <app-guest-icon class="hidden sm:inline-flex" [name]="tab.icon" />
                <span>{{ tab.label }}</span>
                <span class="sr-only">{{ tab.subLabel }}</span>
              </button>
            }
          </div>
          <p
            data-testid="filter-mobile-mode-window-hint"
            class="md:hidden text-center text-xs text-[var(--text-secondary)] mt-1.5 px-1" aria-live="polite"
          >
            {{ mobileModeWindowHint() }}
          </p>
        </div>

        <!-- Tóm tắt khung giờ nhận - trả phòng tự động -->
        <div
          data-testid="filter-stay-summary"
          class="hidden md:flex items-center gap-1.5 text-xs text-[var(--text-secondary)]" aria-live="polite"
        >
          <i class="pi pi-clock text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
          <span class="tabular-nums">{{ rentalType() === 'Hourly' ? computedStaySummary() : mobileModeWindowHint() }}</span>
        </div>
      </div>

      <!-- 2. LƯỚI INPUT TÌM KIẾM CHÍNH -->
      <div class="search-fields grid sm:grid-cols-2 lg:grid-cols-12 gap-2 sm:gap-2.5 items-start">
        <!-- Cột 1: Điểm đến / Địa danh / Khu du lịch / Tên cơ sở (3 cột khi Hourly, 4 cột khi Daily/Overnight trên lg) -->
        <div
          #destinationGroup
          class="col-span-2 relative flex flex-col"
          [ngClass]="rentalType() === 'Hourly' ? 'lg:col-span-3' : 'lg:col-span-4'"
        >
          <div class="flex items-center justify-between mb-1 min-h-6">
            <label for="booking-destination" class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap">
              {{ i18n.pick('Điểm đến hoặc tên chỗ nghỉ', 'Destination or property name') }}
            </label>
          </div>
          <div class="flex items-center gap-1.5">
            <div class="relative flex-1 min-w-0">
              <app-guest-icon name="pin" [size]="19" class="absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none" />
              <input
                id="booking-destination"
                name="destinationKeyword"
                type="text"
                [ngModel]="displayedDestination()"
                (ngModelChange)="onDestinationInput($event)"
                (focus)="showSuggestionsDropdown.set(true)"
                (keydown)="onDestinationKeydown($event)"
                role="combobox"
                [attr.aria-label]="i18n.pick('Điểm đến, địa danh hoặc cơ sở', 'Destination, landmark or property')"
                aria-autocomplete="list"
                [attr.aria-expanded]="showSuggestionsDropdown() && filteredSuggestions().length > 0"
                [attr.aria-controls]="showSuggestionsDropdown() && filteredSuggestions().length > 0 ? 'destination-options' : null"
                [attr.aria-activedescendant]="showSuggestionsDropdown() && activeSuggestion() >= 0 ? 'destination-option-' + activeSuggestion() : null"
                [placeholder]="i18n.pick('Bạn muốn đi đâu?', 'Where are you going?')"
                enterkeyhint="search"
                autocomplete="off"
                [class.pr-11]="!!destinationKeyword()"
                [class.pr-3]="!destinationKeyword()"
                class="w-full h-11 pl-9 sm:pl-10 rounded-xl border border-[var(--border-strong)] text-base sm:text-sm font-medium text-[var(--text-primary)] bg-[var(--surface-card)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 hover:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--brand-primary)] shadow-2xs transition-colors"
              />
              @if (destinationKeyword()) {
                <button
                  type="button"
                  (click)="clearDestination()"
                  [attr.aria-label]="i18n.pick('Xóa địa điểm đã nhập', 'Clear destination input')"
                  class="min-w-11 min-h-11 flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  [title]="i18n.pick('Xóa địa điểm', 'Clear destination')"
                >
                  <i class="pi pi-times-circle" aria-hidden="true"></i>
                </button>
              }
            </div>
            <button
              type="button"
              data-testid="locate-near-me-btn"
              (click)="useCurrentLocation()"
              [disabled]="isLocating()"
              [attr.aria-busy]="isLocating()"
              [attr.aria-label]="isLocating() ? i18n.pick('Đang định vị... vị trí của bạn', 'Finding your location…') : i18n.pick('Gần tôi — Tìm cơ sở lưu trú gần vị trí của bạn', 'Near me — Find stays near you')"
              class="min-w-11 min-h-11 h-11 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] text-xs text-[var(--brand-primary)] hover:underline font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0"
              [title]="i18n.pick('Tìm cơ sở lưu trú gần vị trí của tôi', 'Find places to stay near me')"
            >
              <app-guest-icon [name]="isLocating() ? 'explore' : 'crosshair'" [size]="17" [class.animate-spin]="isLocating()" />
              <span class="near-label sr-only min-[380px]:not-sr-only sm:not-sr-only">{{ i18n.pick('Gần tôi', 'Near me') }}</span>
            </button>
          </div>

          <!-- Dropdown Gợi ý Phân nhóm & Lịch sử tìm kiếm -->
          @if (showSuggestionsDropdown() && (filteredSuggestions().length > 0 || (!destinationKeyword().trim() && recentSearches().length > 0))) {
            <div
              class="absolute z-40 left-0 right-0 top-full mt-1.5 bg-[var(--surface-card)] rounded-2xl shadow-2xl border border-[var(--border-subtle)] max-h-[min(24rem,48dvh)] overflow-y-auto overscroll-contain divide-y divide-[var(--border-subtle)]"
            >
              <!-- 1. LỊCH SỬ TÌM KIẾM GẦN ĐÂY -->
              @if (!destinationKeyword().trim() && recentSearches().length > 0) {
                <div class="px-3.5 py-1.5 bg-[var(--surface-subtle)] flex items-center justify-between text-xs">
                  <span class="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                    <i class="pi pi-history text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Lịch sử tìm kiếm gần đây', 'Recent searches') }}</span>
                  </span>
                  <button
                    type="button"
                    (click)="clearAllRecentSearches($event)"
                    class="min-h-11 px-2 text-xs text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] rounded-lg hover:underline font-medium cursor-pointer transition-colors"
                  >
                    {{ i18n.pick('Xóa tất cả', 'Clear all') }}
                  </button>
                </div>
                <div class="divide-y divide-[var(--border-subtle)] max-h-44 overflow-y-auto">
                  @for (recent of recentSearches(); track recent.id) {
                    <div class="w-full px-2 py-1 hover:bg-[var(--surface-subtle)] flex items-center justify-between gap-2 transition-colors group">
                      <button
                        type="button"
                        (click)="selectRecentSearch(recent)"
                        class="flex-1 min-w-0 min-h-11 px-2 py-1.5 text-left flex items-center gap-3 cursor-pointer rounded-lg"
                      >
                        <span class="w-7 h-7 rounded-lg bg-[var(--surface-subtle)] text-[var(--brand-primary)] flex items-center justify-center shrink-0 text-xs">
                          <i class="pi pi-clock" aria-hidden="true"></i>
                        </span>
                        <div class="truncate">
                          <p class="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--brand-primary)]">
                            {{ recent.label || recent.keyword }}
                          </p>
                          @if (recent.provinceName) {
                            <p class="text-xs text-[var(--text-secondary)] truncate">{{ recent.provinceName }}</p>
                          }
                        </div>
                      </button>
                      <button
                        type="button"
                        (click)="removeRecentSearch(recent, $event)"
                        [attr.aria-label]="i18n.pick('Xóa tìm kiếm gần đây', 'Remove recent search')"
                        class="min-w-11 min-h-11 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)] rounded-lg transition-colors cursor-pointer shrink-0"
                        [title]="i18n.pick('Xóa mục này', 'Remove this item')"
                      >
                        <i class="pi pi-times text-xs" aria-hidden="true"></i>
                      </button>
                    </div>
                  }
                </div>
              }

              <!-- 2. GỢI Ý ĐỊA DANH / KHU DU LỊCH / THÀNH PHỐ / CƠ SỞ -->
              @if (filteredSuggestions().length > 0) {
                <div
                  class="px-3.5 py-1 bg-[var(--surface-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]"
                >
                  <span>{{ destinationKeyword().trim() ? i18n.pick('Gợi ý tìm kiếm', 'Search suggestions') : i18n.pick('Điểm đến thịnh hành (34 tỉnh thành)', 'Trending destinations across Vietnam') }}</span>
                  <button
                    type="button"
                    (click)="dismissDestination()"
                    class="min-h-11 px-3 inline-flex items-center text-[var(--brand-primary)] font-semibold hover:underline cursor-pointer"
                  >
                    {{ i18n.pick('Đóng', 'Close') }}
                  </button>
                </div>

                <div id="destination-options" role="listbox" [attr.aria-label]="i18n.pick('Gợi ý điểm đến', 'Suggested destinations')">
                @for (item of filteredSuggestions(); track item.id; let index = $index) {
                  <button
                    [id]="'destination-option-' + index"
                    role="option"
                    tabindex="-1"
                    [attr.aria-selected]="activeSuggestion() === index"
                    [class.bg-[var(--surface-subtle)]]="activeSuggestion() === index"
                    type="button"
                    (click)="selectSuggestion(item)"
                    class="w-full px-4 py-2.5 text-left hover:bg-[var(--surface-subtle)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <span
                        class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm"
                        [ngClass]="getSuggestionIconBadgeClass(item.type)"
                      >
                        <i [class]="getSuggestionIcon(item.type)" aria-hidden="true"></i>
                      </span>
                      <div class="truncate">
                        <p class="text-sm font-medium text-[var(--text-primary)] truncate">
                          {{ item.name }}
                        </p>
                        <p class="text-xs text-[var(--text-secondary)] truncate">
                          <span>{{ getSuggestionSubtitle(item) }}</span>
                          @if (item.distanceLabel) {
                            <span class="text-[var(--brand-primary)] font-medium">
                              • {{ item.distanceLabel }}
                            </span>
                          }
                        </p>
                      </div>
                    </div>

                    <span
                      class="sr-only sm:not-sr-only sm:text-xs sm:font-semibold sm:px-2 sm:py-0.5 sm:rounded-full shrink-0"
                      [ngClass]="getSuggestionTypePillClass(item.type)"
                    >
                      {{ getSuggestionTypeLabel(item.type) }}
                    </span>
                  </button>
                }
                </div>
              }
            </div>
          }
          @if (showSecondaryChips) {
            <p class="hidden sm:block text-xs text-[var(--text-secondary)] mt-1 truncate h-4">{{ i18n.pick('Thành phố, địa danh hoặc tên cơ sở', 'City, landmark or property name') }}</p>
          }
        </div>

        <!-- Cột 2: Bộ chọn Ngày / Giờ linh hoạt theo Chế độ Lưu trú (5 cột khi Hourly, 4 cột khi Daily/Overnight trên lg) -->
        <div
          class="col-span-2"
          [class.hourly]="rentalType() === 'Hourly'"
          [class.overnight]="rentalType() === 'Overnight'"
          [ngClass]="rentalType() === 'Hourly' ? 'lg:col-span-5' : 'lg:col-span-4'"
          (pointerdown)="showSuggestionsDropdown.set(false)"
          (mousedown)="showSuggestionsDropdown.set(false)"
          (click)="showSuggestionsDropdown.set(false)"
          (focusin)="showSuggestionsDropdown.set(false)"
        >
          <app-booking-date-picker
            [compact]="true"
            [showCaptions]="showSecondaryChips"
            [checkOutTimeHint]="rentalType() === 'Overnight' ? '10:00' : '12:00'"
            [rentalType]="rentalType()"
            [checkInDate]="checkInDate()"
            [checkOutDate]="checkOutDate()"
            [checkInTime]="checkInTime()"
            [durationHours]="durationHours()"
            (checkInDateChange)="onCheckInDateChange($event)"
            (checkOutDateChange)="onCheckOutDateChange($event)"
            (checkInTimeChange)="checkInTime.set($event)"
            (durationHoursChange)="durationHours.set($event)"
          />
        </div>

        <!-- Cột 3: Số khách (2 cột trên lg) -->
        <div class="sm:col-span-1 lg:col-span-2 flex flex-col">
          <div class="flex items-center justify-between mb-1 min-h-6">
            <label
              for="booking-guests-value"
              class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
            >
              {{ i18n.pick('Số khách', 'Guests') }}
            </label>
            <span class="hidden sm:inline text-xs text-[var(--text-secondary)] shrink-0">{{ i18n.pick('1 phòng', '1 room') }}</span>
          </div>
          <div class="flex items-center border border-[var(--border-strong)] rounded-xl h-11 bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] transition-colors" role="group" [attr.aria-label]="i18n.pick('Số khách, một phòng', 'Guests, one room')">
            <button
              type="button"
              (click)="adjustGuests(-1)"
              [disabled]="guests() <= 1"
              [attr.aria-label]="i18n.pick('Giảm số khách', 'Decrease guest count')"
              class="min-w-11 min-h-11 w-11 h-11 rounded-lg hover:bg-[var(--border-subtle)] text-[var(--brand-primary)] font-bold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              -
            </button>
            <output id="booking-guests-value" class="flex-1 text-center text-xs font-semibold text-[var(--text-primary)] tabular-nums" aria-live="polite" aria-atomic="true">
              {{ guests() }} {{ i18n.pick('khách', guests() === 1 ? 'guest' : 'guests') }}
            </output>
            <button
              type="button"
              (click)="adjustGuests(1)"
              [disabled]="guests() >= 20"
              [attr.aria-label]="i18n.pick('Tăng số khách', 'Increase guest count')"
              class="min-w-11 min-h-11 w-11 h-11 rounded-lg hover:bg-[var(--border-subtle)] text-[var(--brand-primary)] font-bold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>
          @if (showSecondaryChips) {
            <p class="hidden sm:block mt-1 h-4" aria-hidden="true"></p>
          }
        </div>

        <!-- Cột 4: Nút Tìm kiếm (2 cột trên lg) -->
        <div class="search-action sm:col-span-1 lg:col-span-2 flex flex-col">
          <div class="flex items-center mb-1 min-h-6 invisible" aria-hidden="true">
            <span class="block text-xs font-semibold uppercase leading-normal py-0.5">{{ i18n.pick('Tìm kiếm', 'Search') }}</span>
          </div>
          <button
            type="button"
            (click)="emitSearch()"
            class="w-full min-h-11 px-1 sm:px-2 text-sm bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-cta-fg,#FFFFFF)] font-bold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <app-guest-icon name="search" [size]="19" />
            <span>{{ i18n.pick('Tìm phòng', 'Find a room') }}</span>
          </button>
          @if (showSecondaryChips) {
            <p class="hidden sm:block mt-1 h-4" aria-hidden="true"></p>
          }
        </div>
      </div>

      @if (searchError()) { <p role="alert" class="mt-2.5 px-3 py-2 rounded-xl text-sm font-medium bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)]">{{ searchError() }}</p> }

      @if (showSecondaryChips) {
        <p class="mt-3 text-xs text-[var(--text-secondary)]">{{ i18n.pick('Kết quả khám phá cơ sở; phòng trống và báo giá theo lịch được kiểm tra tại trang chi tiết. Mỗi lượt đặt một phòng.', 'Select a property to check room availability and prices for your dates. Book one room at a time.') }}</p>
        <div
          data-testid="booking-filter-secondary-chips"
          class="mt-3 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-[var(--text-secondary)] mr-1">
              {{ i18n.pick('Loại hình cơ sở:', 'Property type') }}
            </span>

            <button
              type="button"
              (click)="clearPropertyTypes()"
              class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer"
              [class.bg-[var(--text-primary)]]="selectedPropertyTypes().length === 0"
              [class.text-[var(--surface-card)]]="selectedPropertyTypes().length === 0"
              [class.border-[var(--text-primary)]]="selectedPropertyTypes().length === 0"
              [class.bg-[var(--surface-card)]]="selectedPropertyTypes().length > 0"
              [class.text-[var(--text-secondary)]]="selectedPropertyTypes().length > 0"
              [class.border-[var(--border-strong)]]="selectedPropertyTypes().length > 0"
            >
              {{ i18n.pick('Tất cả loại hình', 'All types') }}
            </button>

            @for (chip of propertyTypeChips; track chip.type) {
              <button
                type="button"
                (click)="togglePropertyType(chip.type)"
                class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer"
                [class.bg-[var(--brand-primary)]]="isPropertyTypeSelected(chip.type)"
                [class.text-[var(--brand-primary-fg)]]="isPropertyTypeSelected(chip.type)"
                [class.border-[var(--brand-primary)]]="isPropertyTypeSelected(chip.type)"
                [class.bg-[var(--surface-card)]]="!isPropertyTypeSelected(chip.type)"
                [class.text-[var(--text-secondary)]]="!isPropertyTypeSelected(chip.type)"
                [class.border-[var(--border-strong)]]="!isPropertyTypeSelected(chip.type)"
                [class.hover:border-[var(--brand-primary)]]="!isPropertyTypeSelected(chip.type)"
              >
                <app-guest-icon [name]="chip.icon" [size]="17" />
                <span>{{ chip.label }}</span>
              </button>
            }
          </div>

          <!-- Gợi ý Địa danh Hot có thể bấm 1 chạm -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="text-[var(--text-secondary)]">{{ i18n.pick('Địa danh phổ biến:', 'Popular landmarks') }}</span>
            @for (quickSpot of quickLandmarkPicks; track quickSpot.slug) {
              <button
                type="button"
                (click)="selectQuickLandmark(quickSpot)"
                class="min-h-11 inline-flex items-center text-[var(--brand-primary)] hover:underline font-medium px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] cursor-pointer"
              >
                #{{ i18n.pick(quickSpot.name, quickSpot.nameEn) }}
              </button>
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class BookingFilterBarComponent {
  readonly i18n = inject(I18nService);
  private readonly locationService = inject(LocationService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  readonly activeSuggestion = signal(-1);
  private readonly searchErrorMessage = signal('');
  readonly searchError = computed(() => {
    const message = this.searchErrorMessage();
    if (!message || this.i18n.isVietnamese()) return message;
    return SEARCH_ERRORS_EN[message] ?? 'Please check your search details.';
  });
  readonly recentSearches = signal<RecentSearchItem[]>([]);
  readonly gpsDisplayLabel = signal<string>('');

  onDestinationKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    const suggestions = this.filteredSuggestions();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.showSuggestionsDropdown.set(true);
      if (suggestions.length) {
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        this.activeSuggestion.set(this.activeSuggestion() < 0
          ? (direction === 1 ? 0 : suggestions.length - 1)
          : (this.activeSuggestion() + direction + suggestions.length) % suggestions.length);
        const option = this.destinationGroup?.nativeElement.querySelector<HTMLElement>(
          '#destination-option-' + this.activeSuggestion()
        );
        option?.scrollIntoView?.({ block: 'nearest' });
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = this.showSuggestionsDropdown() ? suggestions[this.activeSuggestion()] : undefined;
      if (selected) this.selectSuggestion(selected);
      else this.emitSearch();
    }
  }
  @ViewChild('destinationGroup') private destinationGroup?: ElementRef<HTMLElement>;

  @HostListener('document:pointerdown', ['$event'])
  @HostListener('document:mousedown', ['$event'])
  @HostListener('document:click', ['$event'])
  @HostListener('document:focusin', ['$event'])
  dismissOutsideDestination(event: Event): void {
    const target = event.target as Node | null;
    if (!target || (typeof document !== 'undefined' && !document.contains(target))) {
      return;
    }
    if (!this.destinationGroup?.nativeElement.contains(target)) {
      this.dismissDestination();
    }
  }

  @HostListener('keydown.escape')
  dismissDestination(): void {
    this.activeSuggestion.set(-1);
    this.showSuggestionsDropdown.set(false);
  }

  /** Input nhận trạng thái bộ lọc ban đầu từ trang cha */
  readonly initialFilter = input<Partial<PublicBookingSearchFilter> | null>(null);

  /** Danh sách gợi ý địa danh, khu du lịch, tỉnh/thành truyền từ trang cha hoặc LocationService */
  readonly suggestions = input<DestinationSuggestionDto[]>([]);

  /** Có tự động phát filterChange khi người dùng chuyển tab/chip hay chỉ phát draftFilterChange */
  readonly autoEmitOnToggle = input<boolean>(true);

  /** Có hiển thị hàng chip loại hình cơ sở và địa danh phổ biến hay giữ thanh gọn */
  @Input() showSecondaryChips = false;

  /** Output phát sự kiện mỗi khi người dùng bấm Tìm phòng hoặc đổi chế độ thuê (khi autoEmitOnToggle=true) */
  readonly filterChange = output<PublicBookingSearchFilter>();

  /** Output phát nháp bộ lọc khi người dùng đổi tab/chip lúc autoEmitOnToggle=false */
  readonly draftFilterChange = output<PublicBookingSearchFilter>();

  // --- CẤU HÌNH CÁC TAB & CHIPS ---
  readonly rentalModeTabs = computed<RentalModeTab[]>(() => [
    {
      type: 'Daily',
      label: this.i18n.pick('Theo ngày', 'Daily'),
      subLabel: this.i18n.pick('Khách sạn, Resort, Homestay', 'Hotels, resorts & homestays'),
      icon: 'calendar',
    },
    {
      type: 'Hourly',
      label: this.i18n.pick('Theo giờ', 'Hourly'),
      subLabel: this.i18n.pick('Linh hoạt theo giờ (theo khung giờ từng cơ sở)', 'Flexible hours set by each property'),
      icon: 'time',
    },
    {
      type: 'Overnight',
      label: this.i18n.pick('Qua đêm', 'Overnight'),
      subLabel: this.i18n.pick('Giờ nhận/trả theo từng cơ sở', 'Check-in and check-out times vary'),
      icon: 'night',
    },
  ]);

  private readonly localizedPropertyTypeChips = computed<PropertyTypeChip[]>(() => [
    { type: 'Hotel', label: this.i18n.pick('Khách sạn (Hotel)', 'Hotel'), icon: 'hotel' },
    { type: 'Motel', label: this.i18n.pick('Nhà nghỉ / Motel', 'Motel'), icon: 'house' },
    { type: 'Homestay', label: 'Homestay', icon: 'heart' },
    { type: 'Resort', label: 'Resort / Villa', icon: 'day' },
  ]);

  get propertyTypeChips(): PropertyTypeChip[] {
    return this.localizedPropertyTypeChips();
  }

  readonly hourlyTimeSlots: string[] = [
    '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
    '19:00', '20:00', '21:00', '22:00', '23:00',
  ];

  readonly hourlyDurationOptions: number[] = [1, 2, 3, 4, 5, 6, 8, 12];

  readonly quickLandmarkPicks: Array<{
    nameEn: string;
    name: string;
    slug: string;
    provinceCode: string;
    latitude?: number;
    longitude?: number;
  }> = [
    { name: 'Chợ Bến Thành', nameEn: 'Bến Thành Market', slug: 'cho-ben-thanh', provinceCode: '79', latitude: 10.7725, longitude: 106.6980 },
    { name: 'Sân bay Tân Sơn Nhất', nameEn: 'Tân Sơn Nhất Airport', slug: 'san-bay-tan-son-nhat', provinceCode: '79', latitude: 10.8185, longitude: 106.6588 },
    { name: 'Bãi Sau Vũng Tàu', nameEn: 'Back Beach, Vũng Tàu', slug: 'bai-sau-vung-tau', provinceCode: '79', latitude: 10.3392, longitude: 107.0877 },
    { name: 'Chợ đêm Đà Lạt', nameEn: 'Đà Lạt Night Market', slug: 'cho-dem-da-lat', provinceCode: '68', latitude: 11.9424, longitude: 108.4373 },
  ];

  // --- SIGNALS QUẢN LÝ TRẠNG THÁI FORM ---
  readonly rentalType = signal<RentalType>('Daily');
  readonly destinationKeyword = signal<string>('');
  // Keep the query and search history independent of translated GPS hints.
  readonly displayedDestination = computed(() => {
    const value = this.destinationKeyword();
    return this.userCoords() && value === 'Gần vị trí của tôi'
      ? this.i18n.pick(value, 'Near my location')
      : value;
  });
  readonly selectedProvinceCode = signal<string | null>(null);
  readonly selectedTouristZoneSlug = signal<string | null>(null);
  readonly selectedLandmarkSlug = signal<string | null>(null);
  readonly selectedPropertyTypes = signal<PropertyType[]>([]);

  readonly checkInDate = signal<string>(this.getTodayIsoDate());
  readonly checkOutDate = signal<string>(this.getTomorrowIsoDate());
  readonly checkInTime = signal<string>('14:00');
  readonly durationHours = signal<number>(2);
  readonly guests = signal<number>(2);
  readonly roomsCount = signal<number>(1);
  readonly showSuggestionsDropdown = signal<boolean>(false);
  readonly isLocating = signal<boolean>(false);
  readonly userCoords = signal<{ lat: number; lng: number } | null>(null);
  readonly gpsAccuracyMeters = signal<number | null>(null);

  // --- COMPUTED SIGNALS ---
  readonly nightCount = computed<number>(() => {
    const start = new Date(this.checkInDate());
    const end = new Date(this.checkOutDate());
    const diffMs = end.getTime() - start.getTime();
    const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights : 1;
  });

  readonly mobileModeWindowHint = computed<string>(() => {
    const mode = this.rentalType();
    if (mode === 'Hourly') {
      return this.computedStaySummary();
    }
    if (mode === 'Overnight') {
      return this.i18n.pick('Nhận từ 21:00 · Trả trước 10:00 hôm sau', 'Check in from 21:00 · Check out before 10:00 the next day');
    }
    return this.i18n.pick(`Nhận từ 14:00 · Trả trước 12:00 · ${this.nightCount()} đêm`, `Check in from 14:00 · Check out before 12:00 · ${this.nightCount()} ${this.nightCount() === 1 ? 'night' : 'nights'}`);
  });

  readonly computedStaySummary = computed<string>(() => {
    const mode = this.rentalType();
    if (mode === 'Hourly') {
      const [h, m] = this.checkInTime().split(':').map(Number);
      const endHour = (h + this.durationHours()) % 24;
      const nextDaySuffix = h + this.durationHours() >= 24 ? this.i18n.pick(' (hôm sau)', ' (next day)') : '';
      const formattedEnd = `${String(endHour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      if (this.i18n.isEnglish()) {
        const unit = this.durationHours() === 1 ? 'hour' : 'hours';
        return `Check in ${this.formatVnDate(this.checkInDate())} at ${this.checkInTime()} → Check out ${formattedEnd}${nextDaySuffix} (${this.durationHours()} ${unit})`;
      }
      return `Nhận ${this.formatVnDate(this.checkInDate())} lúc ${this.checkInTime()} → Trả ${formattedEnd}${nextDaySuffix} (${this.durationHours()} giờ)`;
    }
    if (mode === 'Overnight') {
      return `${this.formatVnDate(this.checkInDate())} → ${this.formatVnDate(this.checkOutDate())} • ${this.i18n.pick('Qua đêm', 'Overnight')}`;
    }
    return `${this.formatVnDate(this.checkInDate())} → ${this.formatVnDate(this.checkOutDate())} • ${this.nightCount()} ${this.i18n.pick('đêm', this.nightCount() === 1 ? 'night' : 'nights')}`;
  });

  readonly filteredSuggestions = computed<DestinationSuggestionDto[]>(() => {
    const rawInputTrimmed = this.destinationKeyword().trim();
    const rawInputLower = rawInputTrimmed.toLocaleLowerCase('vi-VN').normalize('NFC');
    const hasRawDiacritics = rawInputLower.length > 0 && /[^\u0000-\u007f]/.test(rawInputLower);
    const rawKeyword = this.normalizeVietnamese(rawInputTrimmed);
    const isGpsPlaceholder =
      !rawKeyword ||
      rawKeyword.includes('gps') ||
      rawKeyword.includes('vi tri hien tai') ||
      rawKeyword.includes('gan toi');

    const all = this.suggestions();
    const coords = this.userCoords();

    // Map all suggestions, normalize defensive category types, and compute haversine distance if coords are present
    const mappedList = all.map((item) => {
      let dist = item.distanceMeters ?? null;
      let label = item.distanceLabel;

      if (coords && item.latitude != null && item.longitude != null) {
        dist = Math.round(
          this.calcHaversineDistance(
            coords.lat,
            coords.lng,
            item.latitude,
            item.longitude
          )
        );
        const distance = dist < 1000 ? `${dist}m` : `${(dist / 1000).toFixed(1)}km`;
        label = this.i18n.pick(`Cách ${distance}`, `${distance} away`);
      }

      return {
        ...item,
        type: this.resolveSuggestionType(item),
        distanceMeters: dist ?? undefined,
        distanceLabel: label,
      };
    });

    const provinceCoreNames = new Set<string>(
      mappedList
        .filter((entry) => entry.type === 'Province')
        .map((entry) => this.normalizeCoreDestinationName(entry.name))
        .filter(Boolean)
    );
    const list = mappedList.filter((entry) => {
      if (entry.type === 'TouristZone') {
        const core = this.normalizeCoreDestinationName(entry.name);
        if (core && provinceCoreNames.has(core)) {
          return false;
        }
      }
      return true;
    });

    if (isGpsPlaceholder) {
      if (coords) {
        // When GPS mode is on, filter suggestions within 50km and sort closest first
        const within50Km = list
          .filter((x) => x.distanceMeters != null && x.distanceMeters <= 50000)
          .sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999));

        if (within50Km.length > 0) {
          return within50Km.slice(0, 6);
        }
        return list
          .sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999))
          .slice(0, 6);
      }
      return list.slice(0, 6);
    }

    // Diacritic-aware, tier-boosted fuzzy typo-tolerant matching
    const qTokens = rawKeyword.split(/\s+/).filter(Boolean);
    const qCondensed = rawKeyword.replace(/[^a-z0-9]/g, '');
    const escapedRaw = rawInputLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rawWordStartRegex = hasRawDiacritics
      ? new RegExp(`(^|[\\s.,/\\-(])${escapedRaw}`, 'iu')
      : null;

    const scoredMatches: Array<{
      item: DestinationSuggestionDto;
      score: number;
      diacriticBonus: number;
    }> = [];

    for (const item of list) {
      const itemNameTrimmed = (item.name || '').trim();
      const itemNameLower = itemNameTrimmed.toLocaleLowerCase('vi-VN').normalize('NFC');
      const coreNameLower = itemNameLower.replace(/^(tp\.?\s+|thành\s+phố\s+|tỉnh\s+)/iu, '');
      const provNameLower = (item.provinceName || '').trim().toLocaleLowerCase('vi-VN').normalize('NFC');
      const coreProvLower = provNameLower.replace(/^(tp\.?\s+|thành\s+phố\s+|tỉnh\s+)/iu, '');

      const nameNorm = this.normalizeVietnamese(item.name);
      const coreNameNorm = this.normalizeVietnamese(coreNameLower);
      const provNorm = this.normalizeVietnamese(item.provinceName || '');
      const coreProvNorm = this.normalizeVietnamese(coreProvLower);
      const zoneNorm = this.normalizeVietnamese(item.touristZoneName || '');
      const fullHaystack = `${nameNorm} ${provNorm} ${zoneNorm}`;
      const nameCondensed = coreNameNorm.replace(/[^a-z0-9]/g, '');
      const fCondensed = fullHaystack.replace(/[^a-z0-9]/g, '');

      let baseScore = 0;

      // 1. Exact or startsWith match (including core destination name without TP./Tỉnh prefix)
      if (
        nameNorm === rawKeyword ||
        coreNameNorm === rawKeyword ||
        provNorm === rawKeyword ||
        coreProvNorm === rawKeyword
      ) {
        baseScore = 100;
      } else if (qCondensed.length >= 2 && nameCondensed === qCondensed) {
        baseScore = 96;
      } else if (
        nameNorm.startsWith(rawKeyword) ||
        coreNameNorm.startsWith(rawKeyword) ||
        provNorm.startsWith(rawKeyword) ||
        coreProvNorm.startsWith(rawKeyword)
      ) {
        baseScore = 90;
      } else if (fullHaystack.includes(rawKeyword)) {
        baseScore = 80;
      }
      // 2. Condensed match (e.g. "sapa" matches "Sa Pa", "dalat" matches "Đà Lạt", "phuquoc" matches "Phú Quốc")
      else if (qCondensed.length >= 2 && fCondensed.includes(qCondensed)) {
        baseScore = 75;
      }
      // 3. Common regional abbreviations
      else if ((qCondensed === 'hcm' || qCondensed === 'saigon') && (fCondensed.includes('hochiminh') || fCondensed.includes('saigon'))) {
        baseScore = 85;
      } else if (qCondensed === 'hn' && fCondensed.includes('hanoi')) {
        baseScore = 85;
      } else if (qCondensed === 'dn' && fCondensed.includes('danang')) {
        baseScore = 85;
      } else if (qCondensed === 'vt' && fCondensed.includes('vungtau')) {
        baseScore = 85;
      } else if (qCondensed === 'pq' && fCondensed.includes('phuquoc')) {
        baseScore = 85;
      } else if (qCondensed === 'dl' && fCondensed.includes('dalat')) {
        baseScore = 85;
      }
      // 4. All tokens match
      else if (qTokens.length > 1 && qTokens.every(tok => fullHaystack.includes(tok))) {
        baseScore = 70;
      }
      // 5. Subsequence fuzzy match or typo tolerance (Levenshtein distance <= 1 for single token >= 4 chars)
      else if (qTokens.length === 1 && qCondensed.length >= 4) {
        const itemTokens = fullHaystack.split(/\s+/).filter(Boolean);
        for (const it of itemTokens) {
          if (it.length >= 3 && this.levenshteinDistance(qCondensed, it.replace(/[^a-z0-9]/g, '')) <= 1) {
            baseScore = 60;
            break;
          }
        }
      }

      if (baseScore > 0) {
        let diacriticBonus = 0;
        if (hasRawDiacritics) {
          if (itemNameLower.startsWith(rawInputLower) || coreNameLower.startsWith(rawInputLower)) {
            diacriticBonus = 35;
          } else if (
            rawWordStartRegex?.test(itemNameLower) ||
            itemNameLower.includes(rawInputLower) ||
            rawWordStartRegex?.test(provNameLower)
          ) {
            diacriticBonus = 20;
          }
        }

        const tierBonus = this.getSuggestionTierPriority(item.type);
        scoredMatches.push({
          item,
          score: baseScore + diacriticBonus + tierBonus,
          diacriticBonus,
        });
      }
    }

    scoredMatches.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.diacriticBonus !== a.diacriticBonus) return b.diacriticBonus - a.diacriticBonus;
      if (coords) return (a.item.distanceMeters ?? 999999) - (b.item.distanceMeters ?? 999999);
      return 0;
    });

    return scoredMatches.map((m) => m.item).slice(0, 6);
  });

  constructor() {
    this.loadRecentSearches();
    effect(() => {
      const init = this.initialFilter();
      if (!init) return;
      // Rehydrate only when the parent changes the search, never on local edits.
      untracked(() => this.applyInitialFilter(init));
    });
  }

  private applyInitialFilter(init: Partial<PublicBookingSearchFilter>): void {
    if (init.rentalType) this.rentalType.set(init.rentalType);
    const hasCoords = init.userLatitude != null && init.userLongitude != null;
    this.userCoords.set(
      hasCoords ? { lat: init.userLatitude!, lng: init.userLongitude! } : null
    );
    if (!hasCoords) {
      this.gpsAccuracyMeters.set(null);
    } else if (init.gpsAccuracyMeters !== undefined) {
      this.gpsAccuracyMeters.set(init.gpsAccuracyMeters ?? null);
    }
    if (init.destinationKeyword !== undefined) {
      if (hasCoords && !init.destinationKeyword) {
        this.destinationKeyword.set(this.gpsDisplayLabel() || 'Gần vị trí của tôi');
      } else {
        this.destinationKeyword.set(init.destinationKeyword);
        if (!hasCoords) {
          this.gpsDisplayLabel.set('');
        }
      }
    } else if (hasCoords && !this.destinationKeyword()) {
      this.destinationKeyword.set(this.gpsDisplayLabel() || 'Gần vị trí của tôi');
    }
    if (init.provinceCode !== undefined)
      this.selectedProvinceCode.set(init.provinceCode);
    if (init.touristZoneSlug !== undefined)
      this.selectedTouristZoneSlug.set(init.touristZoneSlug);
    if (init.landmarkSlug !== undefined)
      this.selectedLandmarkSlug.set(init.landmarkSlug);
    if (init.propertyTypes)
      this.selectedPropertyTypes.set(
        Array.from(
          new Set(
            init.propertyTypes.map((pt) => (pt === 'Guesthouse' ? 'Motel' : pt))
          )
        )
      );
    if (init.checkInDate) this.checkInDate.set(init.checkInDate);
    if (init.checkOutDate) this.checkOutDate.set(init.checkOutDate);
    if (init.checkInTime) this.checkInTime.set(init.checkInTime);
    if (init.durationHours) this.durationHours.set(init.durationHours);
    if (init.guests) this.guests.set(init.guests);
    if (
      this.rentalType() === 'Hourly' &&
      isElapsedHourlySlot(this.checkInDate(), this.checkInTime())
    ) {
      const nextSlot = resolveNextValidHourlySlot();
      this.checkInDate.set(nextSlot.checkInDate);
      this.checkOutDate.set(nextSlot.checkInDate);
      this.checkInTime.set(nextSlot.checkInTime);
    }
  }

  // --- HANDLERS ---
  selectRentalType(type: RentalType): void {
    const prevType = this.rentalType();
    this.rentalType.set(type);
    if (type === 'Hourly') {
      const todayVn = formatVnIsoDate();
      if (this.checkInDate() <= todayVn) {
        const nextSlot = resolveNextValidHourlySlot();
        this.checkInDate.set(nextSlot.checkInDate);
        this.checkOutDate.set(nextSlot.checkInDate);
        this.checkInTime.set(nextSlot.checkInTime);
      } else {
        if (prevType === 'Overnight' && this.checkInTime() === '21:00') {
          this.checkInTime.set('14:00');
        }
        this.checkOutDate.set(this.checkInDate());
      }
    } else if (type === 'Overnight') {
      this.checkInTime.set('21:00');
      this.checkOutDate.set(this.addDays(this.checkInDate(), 1));
    } else {
      this.checkInTime.set('14:00');
      if (this.checkOutDate() <= this.checkInDate()) {
        this.checkOutDate.set(this.addDays(this.checkInDate(), 1));
      }
    }
    this.notifyToggleChange();
  }

  onDestinationInput(value: string): void {
    this.cancelLocationRequest();
    this.searchErrorMessage.set('');
    this.activeSuggestion.set(-1);
    if (!value.trim()) {
      this.userCoords.set(null);
      this.gpsAccuracyMeters.set(null);
      this.gpsDisplayLabel.set('');
    }
    this.destinationKeyword.set(value);
    this.selectedProvinceCode.set(null);
    this.selectedTouristZoneSlug.set(null);
    this.selectedLandmarkSlug.set(null);
    this.showSuggestionsDropdown.set(true);
  }

  clearDestination(): void {
    this.cancelLocationRequest();
    this.searchErrorMessage.set('');
    this.userCoords.set(null);
    this.gpsAccuracyMeters.set(null);
    this.gpsDisplayLabel.set('');
    this.activeSuggestion.set(-1);
    this.destinationKeyword.set('');
    this.selectedProvinceCode.set(null);
    this.selectedTouristZoneSlug.set(null);
    this.selectedLandmarkSlug.set(null);
    this.notifyToggleChange();
  }

  private loadRecentSearches(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('hotel_saas_recent_searches');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.recentSearches.set(parsed);
        }
      }
    } catch (e) {
      console.warn('Could not read recent searches from localStorage', e);
    }
  }

  saveSearchToHistory(keyword: string, label?: string, type?: DestinationSuggestionDto['type'], provinceName?: string): void {
    const trimmed = keyword.trim();
    const lower = trimmed.toLowerCase();
    const activeGps = this.gpsDisplayLabel().trim().toLowerCase();
    if (
      !trimmed ||
      (activeGps.length > 0 && lower === activeGps) ||
      lower.includes('gps') ||
      lower.includes('vị trí hiện tại') ||
      lower.includes('gần vị trí')
    ) {
      return;
    }
    if (typeof localStorage === 'undefined') return;

    try {
      const current = this.recentSearches().filter(
        (s: RecentSearchItem) => s.keyword.toLowerCase() !== trimmed.toLowerCase()
      );
      const newItem: RecentSearchItem = {
        id: `search-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        keyword: trimmed,
        label: label || trimmed,
        type: type || 'Keyword',
        provinceName,
        timestamp: Date.now(),
      };
      const updated = [newItem, ...current].slice(0, 8);
      this.recentSearches.set(updated);
      localStorage.setItem('hotel_saas_recent_searches', JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not save recent search to localStorage', e);
    }
  }

  removeRecentSearch(item: RecentSearchItem, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    const updated = this.recentSearches().filter((s: RecentSearchItem) => s.id !== item.id);
    this.recentSearches.set(updated);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('hotel_saas_recent_searches', JSON.stringify(updated));
    }
  }

  clearAllRecentSearches(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.recentSearches.set([]);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('hotel_saas_recent_searches');
    }
  }

  selectRecentSearch(item: RecentSearchItem): void {
    this.onDestinationInput(item.keyword);
    this.userCoords.set(null);
    this.gpsAccuracyMeters.set(null);
    this.gpsDisplayLabel.set('');
    this.showSuggestionsDropdown.set(false);
    const suggestionType = item.type && item.type !== 'Keyword' ? item.type : undefined;
    this.saveSearchToHistory(item.keyword, item.label, suggestionType, item.provinceName);
    this.emitSearch();
  }

  private levenshteinDistance(a: string, b: string): number {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const v0 = new Int32Array(b.length + 1);
    const v1 = new Int32Array(b.length + 1);
    for (let i = 0; i <= b.length; i++) v0[i] = i;
    for (let i = 0; i < a.length; i++) {
      v1[0] = i + 1;
      for (let j = 0; j < b.length; j++) {
        const cost = a[i] === b[j] ? 0 : 1;
        v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
      }
      for (let j = 0; j <= b.length; j++) v0[j] = v1[j];
    }
    return v0[b.length];
  }

  selectSuggestion(item: DestinationSuggestionDto): void {
    // Destination coordinates describe the map, not the guest's device.
    this.userCoords.set(null);
    this.gpsAccuracyMeters.set(null);
    this.gpsDisplayLabel.set('');
    this.destinationKeyword.set(item.name);
    this.selectedProvinceCode.set(item.provinceCode);
    this.selectedTouristZoneSlug.set(
      item.type === 'TouristZone' ? item.slug : null
    );
    this.selectedLandmarkSlug.set(item.type === 'Landmark' ? item.slug : null);
    this.saveSearchToHistory(item.name, item.name, item.type, item.provinceName);
    this.showSuggestionsDropdown.set(false);
    this.emitSearch();
  }

  selectQuickLandmark(spot: {
    name: string;
    slug: string;
    provinceCode: string;
    latitude?: number;
    longitude?: number;
  }): void {
    // Destination coordinates describe the map, not the guest's device.
    this.userCoords.set(null);
    this.gpsAccuracyMeters.set(null);
    this.gpsDisplayLabel.set('');
    this.destinationKeyword.set(spot.name);
    this.selectedProvinceCode.set(spot.provinceCode);
    this.selectedLandmarkSlug.set(spot.slug);
    this.selectedTouristZoneSlug.set(null);
    this.saveSearchToHistory(spot.name, spot.name, 'Landmark');
    this.showSuggestionsDropdown.set(false);
    this.emitSearch();
  }

  onCheckInDateChange(newDate: string): void {
    let effectiveDate = newDate;
    if (
      this.rentalType() === 'Hourly' &&
      newDate === formatVnIsoDate() &&
      isElapsedHourlySlot(newDate, this.checkInTime())
    ) {
      const nextSlot = resolveNextValidHourlySlot();
      effectiveDate = nextSlot.checkInDate;
      this.checkInTime.set(nextSlot.checkInTime);
    }
    this.checkInDate.set(effectiveDate);
    if (this.rentalType() === 'Hourly') {
      this.checkOutDate.set(effectiveDate);
    } else if (
      this.rentalType() === 'Overnight' ||
      this.checkOutDate() <= effectiveDate
    ) {
      this.checkOutDate.set(this.addDays(effectiveDate, 1));
    }
  }

  onCheckOutDateChange(newDate: string): void {
    this.checkOutDate.set(newDate);
  }

  adjustGuests(delta: number): void {
    const next = this.guests() + delta;
    if (next >= 1 && next <= 20) {
      this.guests.set(next);
    }
  }

  isPropertyTypeSelected(type: PropertyType): boolean {
    return this.selectedPropertyTypes().includes(type);
  }

  togglePropertyType(type: PropertyType): void {
    const cur = this.selectedPropertyTypes();
    if (cur.includes(type)) {
      this.selectedPropertyTypes.set(cur.filter((t) => t !== type));
    } else {
      this.selectedPropertyTypes.set([...cur, type]);
    }
    this.notifyToggleChange();
  }

  clearPropertyTypes(): void {
    this.selectedPropertyTypes.set([]);
    this.notifyToggleChange();
  }

  // A late browser callback must not replace a destination the guest has since edited.
  private locationRequest = 0;

  private cancelLocationRequest(): void {
    this.locationRequest++;
    this.isLocating.set(false);
  }

  useCurrentLocation(): void {
    if (this.isLocating()) return;
    this.dismissDestination();
    this.searchErrorMessage.set('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.searchErrorMessage.set('Trình duyệt của bạn không hỗ trợ hoặc chưa bật định vị GPS.');
      return;
    }

    this.isLocating.set(true);
    const request = ++this.locationRequest;
    const isCurrent = () => !this.destroyRef.destroyed && request === this.locationRequest;

    const onSuccess = (pos: GeolocationPosition): void => {
      if (!isCurrent()) return;
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const acc = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null;
      const defaultLabel = 'Gần vị trí của tôi';

      this.isLocating.set(false);
      this.userCoords.set({ lat, lng });
      this.gpsAccuracyMeters.set(acc);
      this.gpsDisplayLabel.set(defaultLabel);
      this.destinationKeyword.set(defaultLabel);
      this.selectedProvinceCode.set(null);
      this.selectedTouristZoneSlug.set(null);
      this.selectedLandmarkSlug.set(null);
      this.showSuggestionsDropdown.set(false);
      this.submitFilter();

      if (!isCurrent()) return;
      this.locationService
        ?.reverseGeocode(lat, lng)
        ?.pipe(takeUntilDestroyed(this.destroyRef))
        ?.subscribe((info) => {
          const current = this.userCoords();
          if (!isCurrent() || !current || current.lat !== lat || current.lng !== lng ||
              this.destinationKeyword() !== this.gpsDisplayLabel()) return;
          if (info?.displayLabel) {
            const enriched = info.displayLabel.trim();
            this.gpsDisplayLabel.set(enriched);
            this.destinationKeyword.set(enriched);
          }
        });
    };

    const onFinalError = (err: GeolocationPositionError): void => {
      if (!isCurrent()) return;
      this.isLocating.set(false);
      console.warn('Geolocation error:', err);
      if (err.code === 1) {
        this.searchErrorMessage.set(
          'Bạn đã từ chối quyền định vị. Vui lòng cho phép truy cập vị trí trên trình duyệt hoặc nhập điểm đến thủ công.'
        );
      } else if (err.code === 3) {
        this.searchErrorMessage.set(
          'Hết thời gian định vị GPS. Vui lòng thử lại hoặc nhập tên thành phố, địa danh.'
        );
      } else {
        this.searchErrorMessage.set(
          'Không thể xác định vị trí hiện tại. Vui lòng kiểm tra GPS/mạng hoặc nhập điểm đến.'
        );
      }
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (stage1Err) => {
        if (!isCurrent()) return;
        if (stage1Err.code === 2 || stage1Err.code === 3) {
          navigator.geolocation.getCurrentPosition(onSuccess, onFinalError, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 60000,
          });
          return;
        }
        onFinalError(stage1Err);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  private buildFilterPayload(): PublicBookingSearchFilter {
    const rawKw = this.destinationKeyword().trim();
    const activeGpsLabel = this.gpsDisplayLabel().trim();
    const isGpsText =
      this.userCoords() !== null &&
      ((activeGpsLabel.length > 0 && rawKw === activeGpsLabel) ||
        rawKw.includes('GPS') ||
        rawKw.includes('Vị trí hiện tại') ||
        rawKw.includes('Gần vị trí') ||
        rawKw.startsWith('Gần '));
    const effectiveKw = isGpsText ? '' : rawKw;

    return {
      rentalType: this.rentalType(),
      destinationKeyword: effectiveKw,
      provinceCode: this.selectedProvinceCode(),
      touristZoneSlug: this.selectedTouristZoneSlug(),
      landmarkSlug: this.selectedLandmarkSlug(),
      tenantSlug: null,
      propertyTypes: this.selectedPropertyTypes(),
      checkInDate: this.checkInDate(),
      checkOutDate: this.checkOutDate(),
      checkInTime: this.checkInTime(),
      durationHours: this.durationHours(),
      guests: this.guests(),
      roomsCount: this.roomsCount(),
      maxDistanceMeters: null,
      userLatitude: this.userCoords()?.lat ?? null,
      userLongitude: this.userCoords()?.lng ?? null,
      gpsAccuracyMeters: this.gpsAccuracyMeters(),
      minPrice: null,
      maxPrice: null,
      sortBy: this.userCoords() ? 'distance_asc' : 'recommended',
      page: 1,
      pageSize: 10,
    };
  }

  private notifyToggleChange(): void {
    if (this.autoEmitOnToggle()) {
      this.emitSearch();
      return;
    }
    this.dismissDestination();
    this.draftFilterChange.emit(this.buildFilterPayload());
  }

  emitSearch(): void {
    this.cancelLocationRequest();
    this.submitFilter();
  }

  private submitFilter(): void {
    this.dismissDestination();
    try {
      readPublicStay({
        rentalType: this.rentalType(),
        checkInDate: this.checkInDate(),
        checkOutDate: this.checkOutDate(),
        checkInTime: this.checkInTime(),
        durationHours: this.durationHours(),
        guests: this.guests(),
        roomsCount: this.roomsCount(),
      });
      this.searchErrorMessage.set('');
    } catch (error) {
      this.searchErrorMessage.set(error instanceof Error ? error.message : 'Thông tin tìm kiếm không hợp lệ.');
      return;
    }
    const payload = this.buildFilterPayload();
    if (payload.destinationKeyword) {
      this.saveSearchToHistory(payload.destinationKeyword);
    }
    this.filterChange.emit(payload);
  }

  // --- UI HELPERS CHO AUTOCOMPLETE ---
  private normalizeCoreDestinationName(value: string): string {
    const trimmed = (value || '').trim().toLocaleLowerCase('vi-VN').normalize('NFC');
    const stripped = trimmed.replace(/^(tp\.?\s+|thành\s+phố\s+|tỉnh\s+|khu\s+du\s+lịch\s+)/iu, '');
    return this.normalizeVietnamese(stripped).replace(/[^a-z0-9]+/g, ' ').trim();
  }

  getSuggestionSubtitle(item: DestinationSuggestionDto): string {
    const parts: string[] = [];
    const nameCore = this.normalizeCoreDestinationName(item.name);
    const prov = (item.provinceName || '').trim();
    const zone = (item.touristZoneName || '').trim();

    if (prov) {
      parts.push(prov);
    }
    if (
      zone &&
      this.normalizeCoreDestinationName(zone) !== nameCore &&
      (!prov || this.normalizeCoreDestinationName(zone) !== this.normalizeCoreDestinationName(prov))
    ) {
      parts.push(zone);
    }
    if (parts.length === 0) {
      parts.push(
        item.type === 'Province'
          ? this.i18n.pick('Việt Nam', 'Vietnam')
          : item.type === 'TouristZone'
            ? this.i18n.pick('Điểm đến du lịch', 'Tourist destination')
            : item.type === 'Landmark'
              ? this.i18n.pick('Địa danh nổi bật', 'Popular landmark')
              : this.i18n.pick('Cơ sở lưu trú', 'Property')
      );
    }
    return parts.join(' • ');
  }

  private resolveSuggestionType(item: Pick<DestinationSuggestionDto, 'name' | 'type'>): DestinationSuggestionDto['type'] {
    const trimmedName = (item.name || '').trim();
    if (item.type === 'Province') {
      if (/^(đặc khu|đảo|quần đảo)\b/iu.test(trimmedName)) {
        return 'TouristZone';
      }
      if (/^(vịnh|danh thắng)\b/iu.test(trimmedName)) {
        return 'Landmark';
      }
    }
    return item.type;
  }

  private getSuggestionTierPriority(type: DestinationSuggestionDto['type']): number {
    switch (type) {
      case 'Province':
        return 14;
      case 'TouristZone':
        return 9;
      case 'Landmark':
        return 4;
      case 'Property':
        return 0;
    }
  }

  getSuggestionIcon(type: DestinationSuggestionDto['type']): string {
    switch (type) {
      case 'Province':
        return 'pi pi-map';
      case 'TouristZone':
        return 'pi pi-compass';
      case 'Landmark':
        return 'pi pi-flag-fill';
      case 'Property':
        return 'pi pi-building';
    }
  }

  getSuggestionIconBadgeClass(type: DestinationSuggestionDto['type']): string {
    switch (type) {
      case 'Province':
        return 'bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)]';
      case 'TouristZone':
        return 'bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)]';
      case 'Landmark':
        return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]';
      case 'Property':
        return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';
    }
  }

  getSuggestionTypeLabel(type: DestinationSuggestionDto['type']): string {
    switch (type) {
      case 'Province':
        return this.i18n.pick('Tỉnh / Thành phố', 'Province / City');
      case 'TouristZone':
        return this.i18n.pick('Khu du lịch', 'Tourist area');
      case 'Landmark':
        return this.i18n.pick('Địa danh', 'Landmark');
      case 'Property':
        return this.i18n.pick('Cơ sở lưu trú', 'Property');
    }
  }

  getSuggestionTypePillClass(type: DestinationSuggestionDto['type']): string {
    switch (type) {
      case 'Province':
        return 'bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)]';
      case 'TouristZone':
        return 'bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)]';
      case 'Landmark':
        return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]';
      case 'Property':
        return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';
    }
  }

  private normalizeVietnamese(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  private getTodayIsoDate(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  }

  private getTomorrowIsoDate(): string {
    return this.addDays(this.getTodayIsoDate(), 1);
  }

  private addDays(isoDate: string, days: number): string {
    const d = new Date(`${isoDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  private formatVnDate(isoDate: string): string {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoDate;
  }

  private calcHaversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371e3;
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) *
        Math.cos(phi2) *
        Math.sin(deltaLambda / 2) *
        Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }
}
