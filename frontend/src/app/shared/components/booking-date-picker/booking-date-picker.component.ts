import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { DatePicker } from 'primeng/datepicker';
import { RentalType } from '../../../core/models/public-booking.model';
import {
  formatVnIsoDate,
  isElapsedHourlySlot,
  resolveNextValidHourlySlot,
} from '../../../core/models/public-stay-context';

export interface BookingDateRange {
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  nightCount: number;
}

@Component({
  selector: 'app-booking-date-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="booking-date-picker-root font-sans">
      <!-- 1. CHẾ ĐỘ THUÊ THEO NGÀY (DAILY) -->
      @if (normalizedRentalType() === 'Daily') {
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
          <!-- Cột Từ ngày (Check-in) -->
          <div class="relative flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="checkInInputId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Nhận phòng', 'Check-in') }}
              </label>
              <span aria-hidden="true" class="text-xs text-[var(--text-muted)] font-medium select-none">·</span>
              <span class="text-xs text-[var(--brand-primary)] font-medium shrink-0 tabular-nums">{{ i18n.pick('Từ', 'From') }} {{ checkInTimeHint() }}</span>
            </div>
            <div class="relative">
              <p-datepicker
                [inputId]="checkInInputId"
                name="bookingCheckInDate"
                [ngModel]="inDateObject()"
                (ngModelChange)="onInDateChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="false"
                [minDate]="minDate"
                [touchUI]="isMobileViewport()"
                appendTo="body"
                [panelStyleClass]="'luxestay-datepicker-panel'"
                (onShow)="onDatePickerShow($event)"
                (onMonthChange)="onDatePickerNavigate()"
                (onYearChange)="onDatePickerNavigate()"
                [firstDayOfWeek]="1"
                placeholder="dd/mm/yyyy"
                [ariaLabel]="i18n.pick('Ngày nhận phòng', 'Check-in date')"
                styleClass="w-full"
                [inputStyle]="{ paddingInlineStart: '2.5rem', paddingInlineEnd: '0.875rem' }"
                inputStyleClass="w-full min-h-11 h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] transition-colors cursor-pointer shadow-2xs tabular-nums"
              />
              <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4 tabular-nums"
              >
                {{ getFormattedDayOfWeek(inDateObject()) }}
              </p>
            }
          </div>

          <!-- Cột Đến ngày (Check-out) -->
          <div class="relative flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="checkOutInputId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Trả phòng', 'Check-out') }}
              </label>
              <span aria-hidden="true" class="text-xs text-[var(--text-muted)] font-medium select-none">·</span>
              <span class="text-xs text-[var(--brand-primary)] font-medium shrink-0 tabular-nums">{{ i18n.pick('Trước', 'By') }} {{ checkOutTimeHint() }}</span>
            </div>
            <div class="relative">
              <p-datepicker
                [inputId]="checkOutInputId"
                name="bookingCheckOutDate"
                [ngModel]="outDateObject()"
                (ngModelChange)="onOutDateChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="false"
                [minDate]="minCheckOutDate()"
                [touchUI]="isMobileViewport()"
                appendTo="body"
                [panelStyleClass]="'luxestay-datepicker-panel'"
                (onShow)="onDatePickerShow($event)"
                (onMonthChange)="onDatePickerNavigate()"
                (onYearChange)="onDatePickerNavigate()"
                [firstDayOfWeek]="1"
                placeholder="dd/mm/yyyy"
                [ariaLabel]="i18n.pick('Ngày trả phòng', 'Check-out date')"
                styleClass="w-full"
                [inputStyle]="{ paddingInlineStart: '2.5rem', paddingInlineEnd: '0.875rem' }"
                inputStyleClass="w-full min-h-11 h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] transition-colors cursor-pointer shadow-2xs tabular-nums"
              />
              <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4 tabular-nums"
              >
                {{ getFormattedDayOfWeek(outDateObject()) }}
              </p>
            }
          </div>
        </div>
      }

      <!-- 2. CHẾ ĐỘ THUÊ THEO GIỜ (HOURLY) -->
      @else if (normalizedRentalType() === 'Hourly') {
        <div class="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr_1fr] gap-2 sm:gap-2.5 items-start">
          <!-- Ngày sử dụng -->
          <div class="flex flex-col min-w-0">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="hourlyDateInputId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Ngày sử dụng', 'Stay date') }}
              </label>
            </div>
            <div class="relative">
              <p-datepicker
                [inputId]="hourlyDateInputId"
                name="bookingHourlyDate"
                [ngModel]="inDateObject()"
                (ngModelChange)="onInDateChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="false"
                [minDate]="minDate"
                [touchUI]="isMobileViewport()"
                appendTo="body"
                [panelStyleClass]="'luxestay-datepicker-panel'"
                (onShow)="onDatePickerShow($event)"
                (onMonthChange)="onDatePickerNavigate()"
                (onYearChange)="onDatePickerNavigate()"
                [firstDayOfWeek]="1"
                placeholder="dd/mm/yyyy"
                [ariaLabel]="i18n.pick('Ngày nhận phòng theo giờ', 'Check-in date for hourly stay')"
                styleClass="w-full"
                [inputStyle]="{ paddingInlineStart: '2.25rem', paddingInlineEnd: '0.625rem' }"
                inputStyleClass="w-full min-h-11 h-11 pl-9 pr-2.5 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] transition-colors cursor-pointer shadow-2xs tabular-nums"
              />
              <i class="pi pi-calendar absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4 tabular-nums"
              >
                {{ getFormattedDayOfWeek(inDateObject()) }}
              </p>
            }
          </div>

          <!-- Giờ nhận phòng -->
          <div class="flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="checkInTimeSelectId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Giờ nhận', 'Arrival time') }}
              </label>
            </div>
            <div class="relative">
              <select
                [id]="checkInTimeSelectId"
                name="bookingCheckInTime"
                [ngModel]="checkInTime()"
                (ngModelChange)="onCheckInTimeChange($event)"
                [attr.aria-label]="i18n.pick('Giờ nhận phòng', 'Check-in time')"
                class="w-full min-h-11 h-11 pl-8 pr-7 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] cursor-pointer appearance-none shadow-2xs transition-colors tabular-nums"
              >
                @for (group of hourlyTimeSlotGroups; track group.label) {
                  <optgroup [label]="i18n.pick(group.label, group.labelEn)">
                    @for (slot of group.slots; track slot) {
                      <option [value]="slot" [disabled]="isPastHourSlot(slot)">{{ slot }}</option>
                    }
                  </optgroup>
                }
              </select>
              <i class="pi pi-clock absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
              <i class="pi pi-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none text-xs z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4"
              >{{ i18n.pick('Khung giờ nhận phòng', 'Check-in time slot') }}</p>
            }
          </div>

          <!-- Số giờ sử dụng -->
          <div class="flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="durationHoursSelectId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Thời lượng', 'Duration') }}
              </label>
            </div>
            <div class="relative">
              <select
                [id]="durationHoursSelectId"
                name="bookingDurationHours"
                [ngModel]="durationHours()"
                (ngModelChange)="onDurationHoursChange($event)"
                [attr.aria-label]="i18n.pick('Thời lượng lưu trú theo giờ', 'Duration in hours')"
                class="w-full min-h-11 h-11 pl-8 pr-7 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] cursor-pointer appearance-none shadow-2xs transition-colors tabular-nums"
              >
                @for (group of durationOptionGroups; track group.label) {
                  <optgroup [label]="i18n.pick(group.label, group.labelEn)">
                    @for (h of group.hours; track h) {
                      <option [value]="h">{{ h }} {{ i18n.pick('giờ', h === 1 ? 'hour' : 'hours') }}</option>
                    }
                  </optgroup>
                }
              </select>
              <i class="pi pi-hourglass absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
              <i class="pi pi-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none text-xs z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4"
              >{{ i18n.pick('Thời gian lưu trú', 'Length of stay') }}</p>
            }
          </div>
        </div>
      }

      <!-- 3. CHẾ ĐỘ THUÊ QUA ĐÊM (OVERNIGHT) -->
      @else if (normalizedRentalType() === 'Overnight') {
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
          <!-- Đêm nhận phòng -->
          <div class="flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="overnightDateInputId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Đêm nhận phòng', 'Check-in date') }}
              </label>
              <span aria-hidden="true" class="text-xs text-[var(--text-muted)] font-medium select-none">·</span>
              <span class="text-xs text-[var(--brand-primary)] font-medium shrink-0 tabular-nums">{{ overnightWindowHint() }}</span>
            </div>
            <div class="relative">
              <p-datepicker
                [inputId]="overnightDateInputId"
                name="bookingOvernightDate"
                [ngModel]="inDateObject()"
                (ngModelChange)="onInDateChange($event)"
                dateFormat="dd/mm/yy"
                [showIcon]="false"
                [minDate]="minDate"
                [touchUI]="isMobileViewport()"
                appendTo="body"
                [panelStyleClass]="'luxestay-datepicker-panel'"
                (onShow)="onDatePickerShow($event)"
                (onMonthChange)="onDatePickerNavigate()"
                (onYearChange)="onDatePickerNavigate()"
                [firstDayOfWeek]="1"
                placeholder="dd/mm/yyyy"
                [ariaLabel]="i18n.pick('Đêm nhận phòng qua đêm', 'Check-in date for overnight stay')"
                styleClass="w-full"
                [inputStyle]="{ paddingInlineStart: '2.5rem', paddingInlineEnd: '0.875rem' }"
                inputStyleClass="w-full min-h-11 h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:border-[var(--brand-primary)] cursor-pointer shadow-2xs transition-colors tabular-nums"
              />
              <i class="pi pi-moon absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] pointer-events-none text-sm z-10" aria-hidden="true"></i>
            </div>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4 tabular-nums"
              >
                {{ getFormattedDayOfWeek(inDateObject()) }}
              </p>
            }
          </div>

          <!-- Trả phòng sáng hôm sau -->
          <div class="flex flex-col">
            <div
              class="flex items-baseline justify-start gap-1.5"
              [class.min-h-6]="compact()"
              [class.mb-1]="compact()"
              [class.min-h-11]="!compact()"
              [class.mb-1.5]="!compact()"
            >
              <label
                [for]="overnightCheckOutId"
                class="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-normal py-0.5 whitespace-nowrap"
              >
                {{ i18n.pick('Trả phòng sáng hôm sau', 'Check-out next morning') }}
              </label>
              <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] shrink-0 tabular-nums">
                {{ i18n.pick('1 Đêm', '1 night') }}
              </span>
            </div>
            <output
              [id]="overnightCheckOutId"
              [attr.for]="overnightDateInputId"
              class="w-full min-h-11 h-11 px-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--text-primary)] flex items-center justify-between shadow-2xs tabular-nums"
            >
              <span class="flex items-center gap-2 truncate">
                <i class="pi pi-sun text-[var(--brand-gold-500)]" aria-hidden="true"></i>
                <span class="truncate">{{ overnightCheckOutDateStr() }}</span>
              </span>
              <span class="text-xs text-[var(--text-secondary)] shrink-0 tabular-nums">{{ i18n.pick('Trước', 'By') }} {{ checkOutTimeHint() }}</span>
            </output>
            @if (showCaptions()) {
              <p
                [class.hidden]="compact()"
                [class.sm:block]="compact()"
                class="text-xs text-[var(--text-secondary)] mt-1 truncate h-4"
              >
                {{ i18n.pick('Khung giờ trả phòng tiêu chuẩn qua đêm', 'Standard overnight check-out time') }}
              </p>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class BookingDatePickerComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private static nextInstanceId = 0;
  private readonly uid = ++BookingDatePickerComponent.nextInstanceId;
  private readonly destroyRef = inject(DestroyRef);

  readonly checkInInputId = `booking-checkin-date-${this.uid}`;
  readonly checkOutInputId = `booking-checkout-date-${this.uid}`;
  readonly hourlyDateInputId = `booking-hourly-date-${this.uid}`;
  readonly checkInTimeSelectId = `booking-checkin-time-${this.uid}`;
  readonly durationHoursSelectId = `booking-duration-hours-${this.uid}`;
  readonly overnightDateInputId = `booking-overnight-date-${this.uid}`;
  readonly overnightCheckOutId = `booking-overnight-checkout-${this.uid}`;

  readonly rentalType = input<RentalType | string | number>('Daily');
  readonly compact = input<boolean>(false);
  readonly showCaptions = input<boolean>(true);
  readonly checkInDate = input<string>('');
  readonly checkOutDate = input<string>('');
  readonly checkInTime = input<string>('14:00');
  readonly durationHours = input<number>(2);
  readonly checkInTimeHint = input<string>('14:00');
  readonly checkOutTimeHint = input<string>('12:00');
  readonly overnightWindowHint = input<string>('21:00 - 10:00');

  readonly checkInDateChange = output<string>();
  readonly checkOutDateChange = output<string>();
  readonly checkInTimeChange = output<string>();
  readonly durationHoursChange = output<number>();
  readonly rangeChange = output<BookingDateRange>();

  readonly minDate: Date = new Date();

  // Internal reactive Date objects for PrimeNG DatePicker
  readonly inDateObject = signal<Date | null>(null);
  readonly outDateObject = signal<Date | null>(null);
  readonly isMobileViewport = signal<boolean>(this.detectMobileViewport());

  readonly hourlyTimeSlots: readonly string[] = [
    '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
    '19:00', '20:00', '21:00', '22:00', '23:00'
  ];

  readonly hourlyTimeSlotGroups: ReadonlyArray<{ label: string; labelEn: string; slots: readonly string[] }> = [
    { label: 'Buổi sáng', labelEn: 'Morning', slots: ['07:00', '08:00', '09:00', '10:00', '11:00'] },
    { label: 'Buổi chiều', labelEn: 'Afternoon', slots: ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00'] },
    { label: 'Buổi tối', labelEn: 'Evening', slots: ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'] },
  ];

  readonly durationOptions: readonly number[] = [1, 2, 3, 4, 5, 6, 8, 12];

  readonly durationOptionGroups: ReadonlyArray<{ label: string; labelEn: string; hours: readonly number[] }> = [
    { label: 'Gói phổ biến (1–4 giờ)', labelEn: 'Popular stays (1–4 hours)', hours: [1, 2, 3, 4] },
    { label: 'Lưu trú dài hơn (5–12 giờ)', labelEn: 'Longer stays (5–12 hours)', hours: [5, 6, 8, 12] },
  ];

  readonly normalizedRentalType = computed<'Daily' | 'Hourly' | 'Overnight'>(() => {
    const val = this.rentalType();
    if (val === 'Hourly' || val === 1) return 'Hourly';
    if (val === 'Overnight' || val === 2) return 'Overnight';
    return 'Daily';
  });

  readonly minCheckOutDate = computed<Date>(() => {
    const inDate = this.inDateObject();
    if (!inDate) return new Date();
    const nextDay = new Date(inDate.getTime());
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay;
  });

  readonly computedNights = computed<number>(() => {
    const inD = this.inDateObject();
    const outD = this.outDateObject();
    if (!inD || !outD) return 1;
    const diffTime = outD.getTime() - inD.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  });

  readonly overnightCheckOutDateStr = computed<string>(() => {
    const inD = this.inDateObject();
    if (!inD) return '';
    const nextD = new Date(inD.getTime());
    nextD.setDate(nextD.getDate() + 1);
    const day = String(nextD.getDate()).padStart(2, '0');
    const month = String(nextD.getMonth() + 1).padStart(2, '0');
    const year = nextD.getFullYear();
    return `${day}/${month}/${year}`;
  });

  constructor() {
    this.registerViewportListeners();

    effect(() => {
      const inStr = this.checkInDate();
      if (inStr) {
        const currentIn = untracked(() => this.inDateObject());
        if (!currentIn || this.formatDateString(currentIn) !== inStr) {
          const parsed = this.parseDateString(inStr);
          if (parsed) {
            this.inDateObject.set(parsed);
          }
        }
      }
    });

    effect(() => {
      const outStr = this.checkOutDate();
      if (outStr) {
        const currentOut = untracked(() => this.outDateObject());
        if (!currentOut || this.formatDateString(currentOut) !== outStr) {
          const parsed = this.parseDateString(outStr);
          if (parsed) {
            this.outDateObject.set(parsed);
          }
        }
      }
    });

    effect(() => {
      const mode = this.normalizedRentalType();
      const inStr =
        this.checkInDate() ||
        (this.inDateObject() ? this.formatDateString(this.inDateObject()!) : '');
      const timeStr = this.checkInTime();
      if (mode !== 'Hourly' || !inStr) return;

      const todayVn = formatVnIsoDate();
      if (inStr === todayVn && isElapsedHourlySlot(inStr, timeStr)) {
        const nextSlot = resolveNextValidHourlySlot();
        if (nextSlot.checkInDate !== inStr) {
          const nextDateObj = this.parseDateString(nextSlot.checkInDate);
          if (nextDateObj) {
            untracked(() => this.inDateObject.set(nextDateObj));
            untracked(() => this.outDateObject.set(nextDateObj));
          }
          this.checkInDateChange.emit(nextSlot.checkInDate);
          this.checkOutDateChange.emit(nextSlot.checkInDate);
        }
        if (nextSlot.checkInTime !== timeStr) {
          this.checkInTimeChange.emit(nextSlot.checkInTime);
        }
      }
    });
  }

  isPastHourSlot(slot: string): boolean {
    if (this.normalizedRentalType() !== 'Hourly') return false;
    const activeDate =
      this.checkInDate() ||
      (this.inDateObject() ? this.formatDateString(this.inDateObject()!) : '');
    return isElapsedHourlySlot(activeDate, slot);
  }

  ngOnInit(): void {
    this.syncInitialDates();
  }

  onDatePickerShow(panelEl?: unknown): void {
    this.applyDatePickerPanelA11y(panelEl instanceof HTMLElement ? panelEl : undefined);
  }

  onDatePickerNavigate(): void {
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(() => this.applyDatePickerPanelA11y());
    } else {
      this.applyDatePickerPanelA11y();
    }
  }

  private applyDatePickerPanelA11y(targetPanel?: HTMLElement): void {
    if (typeof document === 'undefined' || !document.body) {
      return;
    }
    const panels = new Set<HTMLElement>();
    if (targetPanel) {
      panels.add(targetPanel);
    }
    document.body
      .querySelectorAll<HTMLElement>('.luxestay-datepicker-panel, .p-datepicker-panel')
      .forEach((el) => panels.add(el));

    for (const panel of panels) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', this.i18n.pick('Chọn ngày lưu trú', 'Select stay dates'));
      panel
        .querySelectorAll<HTMLElement>('.p-disabled, [data-p-disabled="true"]')
        .forEach((disabledEl) => disabledEl.setAttribute('aria-disabled', 'true'));
    }
  }

  private detectMobileViewport(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches;
    }
    return window.innerWidth < 768;
  }

  private registerViewportListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(max-width: 767px)');
      const handleMediaChange = (event: MediaQueryListEvent) => {
        this.isMobileViewport.set(event.matches);
      };
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
        this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', handleMediaChange));
      }
    }
    const handleResize = () => {
      this.isMobileViewport.set(this.detectMobileViewport());
    };
    window.addEventListener('resize', handleResize, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('resize', handleResize));
  }

  private syncInitialDates(): void {
    const now = new Date();
    const initialIn = this.checkInDate();
    const initialOut = this.checkOutDate();

    if (initialIn) {
      const parsed = this.parseDateString(initialIn);
      this.inDateObject.set(parsed || now);
    } else {
      this.inDateObject.set(now);
      this.checkInDateChange.emit(this.formatDateString(now));
    }

    if (initialOut) {
      const parsedOut = this.parseDateString(initialOut);
      this.outDateObject.set(parsedOut || this.calculateDefaultCheckOut(this.inDateObject() || now));
    } else {
      const defaultOut = this.calculateDefaultCheckOut(this.inDateObject() || now);
      this.outDateObject.set(defaultOut);
      this.checkOutDateChange.emit(this.formatDateString(defaultOut));
    }
  }

  private calculateDefaultCheckOut(inDate: Date): Date {
    const out = new Date(inDate.getTime());
    out.setDate(out.getDate() + 1);
    return out;
  }

  onInDateChange(date: Date | null): void {
    if (!date) return;
    let effectiveDate = date;
    let inStr = this.formatDateString(effectiveDate);

    if (
      this.normalizedRentalType() === 'Hourly' &&
      inStr === formatVnIsoDate() &&
      isElapsedHourlySlot(inStr, this.checkInTime())
    ) {
      const nextSlot = resolveNextValidHourlySlot();
      if (nextSlot.checkInDate !== inStr) {
        const rolled = this.parseDateString(nextSlot.checkInDate);
        if (rolled) {
          effectiveDate = rolled;
          inStr = nextSlot.checkInDate;
        }
      }
      if (nextSlot.checkInTime !== this.checkInTime()) {
        this.checkInTimeChange.emit(nextSlot.checkInTime);
      }
    }

    this.inDateObject.set(effectiveDate);
    this.checkInDateChange.emit(inStr);

    if (this.normalizedRentalType() === 'Hourly') {
      this.outDateObject.set(effectiveDate);
      this.checkOutDateChange.emit(inStr);
    } else {
      // If checkOut is before or equal to checkIn, advance checkOut by 1 day
      const curOut = this.outDateObject();
      if (!curOut || curOut.getTime() <= effectiveDate.getTime()) {
        const newOut = this.calculateDefaultCheckOut(effectiveDate);
        this.outDateObject.set(newOut);
        const outStr = this.formatDateString(newOut);
        this.checkOutDateChange.emit(outStr);
      }
    }

    this.emitRange();
  }

  onOutDateChange(date: Date | null): void {
    if (!date) return;
    const curIn = this.inDateObject();
    if (curIn && date.getTime() <= curIn.getTime()) {
      // Must be at least 1 day after check-in
      const fixedOut = this.calculateDefaultCheckOut(curIn);
      this.outDateObject.set(fixedOut);
      const outStr = this.formatDateString(fixedOut);
      this.checkOutDateChange.emit(outStr);
    } else {
      this.outDateObject.set(date);
      const outStr = this.formatDateString(date);
      this.checkOutDateChange.emit(outStr);
    }

    this.emitRange();
  }

  onCheckInTimeChange(time: string): void {
    this.checkInTimeChange.emit(time);
  }

  onDurationHoursChange(hours: number | string): void {
    const parsed = Number(hours);
    if (!Number.isNaN(parsed)) {
      this.durationHoursChange.emit(parsed);
    }
  }

  private emitRange(): void {
    const inD = this.inDateObject();
    const outD = this.outDateObject();
    if (!inD || !outD) return;

    this.rangeChange.emit({
      checkInDate: this.formatDateString(inD),
      checkOutDate: this.formatDateString(outD),
      nightCount: this.computedNights()
    });
  }

  getFormattedDayOfWeek(date: Date | null): string {
    if (!date) return '';
    const dayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
    const d = date.getDate();
    const m = date.getMonth() + 1;
    const y = date.getFullYear();
    const dayName = this.i18n.isEnglish() ? date.toLocaleDateString('en-GB', { weekday: 'long' }) : dayNames[date.getDay()];
    return `${dayName}, ${d}/${m}/${y}`;
  }

  private formatDateString(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseDateString(s: string): Date | null {
    if (!s) return null;
    const parts = s.split('-');
    if (parts.length !== 3) return null;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const res = new Date(y, m, d);
    return isNaN(res.getTime()) ? null : res;
  }
}
