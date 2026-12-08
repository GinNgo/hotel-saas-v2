import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VndCurrencyPipe } from '../../../../shared/pipes/vnd-currency.pipe';

/**
 * PROVISIONAL — PENDING WEEK 09 FOUNDATION (`GuestProfile` DB Entity).
 */
export type GuestIdDocumentType = '' | 'CCCD' | 'Passport' | 'CMND' | 'Other';

export interface GuestProfileFormModel {
  guestKey: string;
  fullName: string;
  phone: string;
  email: string;
  idType: GuestIdDocumentType;
  idNumber: string;
  nationality: string;
  dateOfBirth: string;
  isVip: boolean;
  isBlacklisted: boolean;
  notes: string;
  totalStays: number;
  totalSpentVnd: number;
}

/**
 * Reusable presentational GuestProfile CRM form component (CCCD/Passport, Nationality, DOB,
 * VIP/Blacklist, masked PII preview, validation, read-only & loading states).
 * Pure Signals + OnPush — does NOT invoke non-existent GuestProfile endpoints.
 */
@Component({
  selector: 'app-guest-profile-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, VndCurrencyPipe],
  template: `
    <section
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 shadow-2xs"
      aria-label="Hồ sơ Khách hàng GuestProfile"
    >
      @if (prototypeMode()) {
        <div
          data-testid="guest-profile-prototype-banner"
          class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300"
        >
          UI PROTOTYPE — NOT CONNECTED TO BACKEND (Chờ Foundation GuestProfile DB)
        </div>
      }

      @if (loading()) {
        <div data-testid="guest-profile-loading" class="text-xs text-slate-500 py-6 text-center">
          Đang tải hồ sơ khách hàng...
        </div>
      } @else if (!profile()) {
        <div data-testid="guest-profile-empty" class="text-xs text-slate-500 py-6 text-center">
          Chọn một khách hàng để xem hoặc cập nhật hồ sơ GuestProfile.
        </div>
      } @else {
        @if (isBlacklisted()) {
          <div
            role="alert"
            data-testid="blacklist-warning-banner"
            class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200 flex items-center gap-2"
          >
            <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
            <span>Cảnh báo lễ tân: Khách hàng này nằm trong danh sách Blacklist của chuỗi.</span>
          </div>
        }

        @if (errorMessage()) {
          <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {{ errorMessage() }}
          </div>
        }

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700">
            <div class="text-[11px] uppercase text-slate-500 font-semibold">Tổng lượt lưu trú</div>
            <div class="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {{ profile()!.totalStays }}
            </div>
          </div>
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700">
            <div class="text-[11px] uppercase text-slate-500 font-semibold">Tổng chi tiêu</div>
            <div class="text-lg font-extrabold text-emerald-800 dark:text-emerald-400 tabular-nums">
              {{ profile()!.totalSpentVnd | vndCurrency }}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="gp-fullname" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Họ và tên *
            </label>
            <input
              id="gp-fullname"
              data-testid="gp-fullname"
              type="text"
              [ngModel]="fullName()"
              (ngModelChange)="fullName.set($event)"
              [disabled]="readOnly() || saving()"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label for="gp-phone" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Số điện thoại (tùy chọn)
            </label>
            <input
              id="gp-phone"
              data-testid="gp-phone"
              type="tel"
              [ngModel]="phone()"
              (ngModelChange)="phone.set($event)"
              [disabled]="readOnly() || saving()"
              placeholder="Để trống nếu khách không có SĐT"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label for="gp-email" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              id="gp-email"
              data-testid="gp-email"
              type="email"
              [ngModel]="email()"
              (ngModelChange)="email.set($event)"
              [disabled]="readOnly() || saving()"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label for="gp-nationality" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Quốc tịch
            </label>
            <input
              id="gp-nationality"
              data-testid="gp-nationality"
              type="text"
              [ngModel]="nationality()"
              (ngModelChange)="nationality.set($event)"
              [disabled]="readOnly() || saving()"
              placeholder="VD: Việt Nam"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label for="gp-idtype" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Loại giấy tờ tùy thân
            </label>
            <select
              id="gp-idtype"
              data-testid="gp-idtype"
              [ngModel]="idType()"
              (ngModelChange)="idType.set($event)"
              [disabled]="readOnly() || saving()"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">-- Không khai báo --</option>
              <option value="CCCD">CCCD (12 số)</option>
              <option value="Passport">Hộ chiếu (Passport)</option>
              <option value="CMND">CMND</option>
              <option value="Other">Giấy tờ khác</option>
            </select>
          </div>

          <div>
            <label for="gp-idnumber" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Số CCCD / Hộ chiếu
              @if (maskedIdPreview()) {
                <span data-testid="gp-masked-id" class="ml-1 text-[11px] font-mono text-slate-500">
                  ({{ maskedIdPreview() }})
                </span>
              }
            </label>
            @if (readOnly() && !canViewFullIdDocument()) {
              <div
                data-testid="gp-redacted-id-box"
                class="w-full min-h-11 px-3 flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-sm font-mono text-slate-600 dark:text-slate-300"
              >
                {{ maskedIdPreview() ?? 'Chưa khai báo' }}
              </div>
            } @else {
              <input
                id="gp-idnumber"
                data-testid="gp-idnumber"
                type="text"
                [ngModel]="idNumber()"
                (ngModelChange)="idNumber.set($event)"
                [disabled]="readOnly() || saving()"
                placeholder="Nhập số CCCD hoặc Passport..."
                class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            }
          </div>

          <div>
            <label for="gp-dob" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Ngày sinh
            </label>
            <input
              id="gp-dob"
              data-testid="gp-dob"
              type="date"
              [ngModel]="dateOfBirth()"
              (ngModelChange)="dateOfBirth.set($event)"
              [disabled]="readOnly() || saving()"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div class="flex flex-wrap gap-4 pt-1">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              data-testid="gp-vip-checkbox"
              [ngModel]="isVip()"
              (ngModelChange)="isVip.set($event)"
              [disabled]="readOnly() || saving()"
            />
            <span>Khách VIP thủ công</span>
          </label>
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer">
            <input
              type="checkbox"
              data-testid="gp-blacklist-checkbox"
              [ngModel]="isBlacklisted()"
              (ngModelChange)="isBlacklisted.set($event)"
              [disabled]="readOnly() || saving()"
            />
            <span>Đánh dấu Blacklist</span>
          </label>
        </div>

        <div>
          <label for="gp-notes" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Ghi chú nội bộ
          </label>
          <textarea
            id="gp-notes"
            data-testid="gp-notes"
            rows="3"
            [ngModel]="notes()"
            (ngModelChange)="notes.set($event)"
            [disabled]="readOnly() || saving()"
            class="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
          ></textarea>
        </div>

        @if (validationError()) {
          <p data-testid="gp-validation-error" class="text-xs font-medium text-rose-600 dark:text-rose-400">
            {{ validationError() }}
          </p>
        }

        @if (!readOnly()) {
          <div class="flex justify-end gap-2">
            <button
              type="button"
              data-testid="gp-reset-btn"
              (click)="resetForm()"
              [disabled]="saving()"
              class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
            >
              Khôi phục
            </button>
            <button
              type="button"
              data-testid="gp-save-btn"
              (click)="submit()"
              [disabled]="saving() || !!validationError()"
              class="min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {{ saving() ? 'Đang lưu...' : 'Lưu hồ sơ GuestProfile' }}
            </button>
          </div>
        }
      }
    </section>
  `
})
export class GuestProfileFormComponent {
  readonly profile = input<GuestProfileFormModel | null>(null);
  readonly loading = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly readOnly = input<boolean>(false);
  readonly canViewFullIdDocument = input<boolean>(false);
  readonly prototypeMode = input<boolean>(true);
  readonly errorMessage = input<string | null>(null);

  readonly saveRequested = output<GuestProfileFormModel>();
  readonly cancelRequested = output<void>();

  readonly fullName = signal<string>('');
  readonly phone = signal<string>('');
  readonly email = signal<string>('');
  readonly idType = signal<GuestIdDocumentType>('');
  readonly idNumber = signal<string>('');
  readonly nationality = signal<string>('');
  readonly dateOfBirth = signal<string>('');
  readonly isVip = signal<boolean>(false);
  readonly isBlacklisted = signal<boolean>(false);
  readonly notes = signal<string>('');

  constructor() {
    effect(() => {
      const p = this.profile();
      if (!p) return;
      this.fullName.set(p.fullName);
      this.phone.set(p.phone);
      this.email.set(p.email);
      this.idType.set(p.idType);
      this.idNumber.set(p.idNumber);
      this.nationality.set(p.nationality);
      this.dateOfBirth.set(p.dateOfBirth);
      this.isVip.set(p.isVip);
      this.isBlacklisted.set(p.isBlacklisted);
      this.notes.set(p.notes);
    });
  }

  readonly maskedIdPreview = computed<string | null>(() => {
    const raw = this.idNumber().trim().toUpperCase();
    if (!raw) return null;
    if (raw.length <= 4) return '****';
    return '*'.repeat(raw.length - 4) + raw.slice(-4);
  });

  readonly validationError = computed<string | null>(() => {
    if (!this.fullName().trim()) {
      return 'Họ và tên khách hàng là bắt buộc.';
    }

    const emailVal = this.email().trim();
    if (emailVal && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailVal)) {
      return 'Địa chỉ email không đúng định dạng.';
    }

    const idTypeVal = this.idType();
    const idNumVal = this.idNumber().trim();
    if (idTypeVal === 'CCCD' && idNumVal && !/^\d{12}$/.test(idNumVal)) {
      return 'Số CCCD phải gồm đúng 12 chữ số.';
    }
    if (idNumVal && (idNumVal.length < 4 || idNumVal.length > 50)) {
      return 'Số giấy tờ tùy thân phải từ 4 đến 50 ký tự.';
    }

    const dobVal = this.dateOfBirth().trim();
    if (dobVal) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (dobVal > todayIso) {
        return 'Ngày sinh không được ở trong tương lai.';
      }
    }

    return null;
  });

  resetForm(): void {
    const p = this.profile();
    if (p) {
      this.fullName.set(p.fullName);
      this.phone.set(p.phone);
      this.email.set(p.email);
      this.idType.set(p.idType);
      this.idNumber.set(p.idNumber);
      this.nationality.set(p.nationality);
      this.dateOfBirth.set(p.dateOfBirth);
      this.isVip.set(p.isVip);
      this.isBlacklisted.set(p.isBlacklisted);
      this.notes.set(p.notes);
    }
    this.cancelRequested.emit();
  }

  submit(): void {
    const current = this.profile();
    if (!current || this.readOnly() || this.saving() || this.validationError()) {
      return;
    }

    this.saveRequested.emit({
      ...current,
      fullName: this.fullName().trim(),
      phone: this.phone().trim(),
      email: this.email().trim().toLowerCase(),
      idType: this.idType(),
      idNumber: this.idNumber().trim().toUpperCase(),
      nationality: this.nationality().trim(),
      dateOfBirth: this.dateOfBirth().trim(),
      isVip: this.isVip(),
      isBlacklisted: this.isBlacklisted(),
      notes: this.notes().trim()
    });
  }
}
