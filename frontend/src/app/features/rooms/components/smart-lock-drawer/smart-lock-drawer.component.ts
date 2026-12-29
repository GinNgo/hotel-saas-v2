import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LocalListService } from '../../../../core/services/list-query.service';
import { ListControlsComponent } from '../../../../shared/components/list-controls/list-controls.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import {
  SmartLockAccessLogDto,
  SmartLockDeviceDto,
  SmartLockProvider,
  SmartLockTestResultDto,
  UpsertSmartLockDeviceRequest
} from '../../../../core/models/smart-lock.model';

/**
 * Reusable presentational SmartLock management drawer (Device assignment, Battery/Online badges,
 * Simulated TestConnection trigger, and MaskedPin-only AccessLog list).
 * Pure Signals + OnPush — does NOT invoke non-existent SmartLock HTTP endpoints.
 */
@Component({
  selector: 'app-smart-lock-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ListControlsComponent, PaginationComponent],
  template: `
    <section
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-5 shadow-2xs"
      aria-label="Quản lý Khóa thông minh SmartLock"
    >
      @if (prototypeMode()) {
        <div
          data-testid="smart-lock-prototype-banner"
          class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300"
        >
          UI PROTOTYPE — NOT CONNECTED TO BACKEND (Chờ Foundation SmartLockDevice &amp; AccessLog)
        </div>
      }

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
            SmartLock — Phòng {{ roomNumber() }}
          </h2>
          <p class="text-xs text-slate-500">Quản trị thiết bị khóa cửa thông minh &amp; nhật ký vòng đời PIN đã che.</p>
        </div>

        @if (!device()) {
          <span
            data-testid="sl-status-badge"
            class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Chưa gán thiết bị
          </span>
        } @else {
          <div class="flex items-center gap-2 flex-wrap">
            <span
              data-testid="sl-status-badge"
              class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold"
              [class.bg-emerald-100]="device()!.isOnline"
              [class.text-emerald-800]="device()!.isOnline"
              [class.bg-rose-100]="!device()!.isOnline"
              [class.text-rose-800]="!device()!.isOnline"
            >
              {{ device()!.isOnline ? 'Online' : 'Offline' }}
            </span>

            @if (isLowBattery()) {
              <span
                data-testid="sl-low-battery-badge"
                class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900"
              >
                Pin yếu ({{ device()!.batteryPercent }}%)
              </span>
            }
          </div>
        }
      </div>

      @if (!canManage()) {
        <div
          role="alert"
          data-testid="sl-no-permission"
          class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
        >
          Bạn không có quyền quản trị thiết bị SmartLock (yêu cầu quyền ROOMS).
        </div>
      } @else if (loading()) {
        <div data-testid="sl-loading" class="text-xs text-slate-500 py-6 text-center">
          Đang tải thông tin khóa SmartLock...
        </div>
      } @else {
        @if (errorMessage()) {
          <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {{ errorMessage() }}
          </div>
        }

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="sl-device-code" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mã thiết bị (DeviceCode) *
            </label>
            <input
              id="sl-device-code"
              data-testid="sl-device-code"
              type="text"
              [ngModel]="deviceCode()"
              (ngModelChange)="deviceCode.set($event)"
              placeholder="VD: TTLOCK-RM101"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label for="sl-provider" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nhà cung cấp
            </label>
            <select
              id="sl-provider"
              data-testid="sl-provider"
              [ngModel]="provider()"
              (ngModelChange)="provider.set($event)"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="MockVirtual">MockVirtual (Mô phỏng)</option>
              <option value="TTLock">TTLock</option>
              <option value="Yale">Yale</option>
              <option value="GenericWebhook">GenericWebhook</option>
            </select>
          </div>

          <div>
            <label for="sl-battery" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mức pin (0–100%)
            </label>
            <input
              id="sl-battery"
              data-testid="sl-battery"
              type="number"
              min="0"
              max="100"
              [ngModel]="batteryPercent()"
              (ngModelChange)="onBatteryChange($event)"
              class="w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div class="flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                data-testid="sl-online-checkbox"
                [ngModel]="isOnline()"
                (ngModelChange)="isOnline.set($event)"
              />
              <span>Thiết bị đang trực tuyến (Online)</span>
            </label>
          </div>
        </div>

        @if (validationError()) {
          <p data-testid="sl-validation-error" class="text-xs font-medium text-rose-600 dark:text-rose-400">
            {{ validationError() }}
          </p>
        }

        <div class="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            data-testid="sl-test-btn"
            (click)="triggerTest()"
            [disabled]="!device() || saving() || testingConnection()"
            class="min-h-11 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-50"
          >
            {{ testingConnection() ? 'Đang kiểm tra kết nối...' : 'Kiểm tra kết nối (TestConnection)' }}
          </button>
          <button
            type="button"
            data-testid="sl-save-btn"
            (click)="submitUpsert()"
            [disabled]="saving() || testingConnection() || !!validationError()"
            class="min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {{ saving() ? 'Đang lưu...' : 'Lưu thiết bị khóa' }}
          </button>
        </div>

        @if (testErrorMessage()) {
          <div
            role="alert"
            data-testid="sl-test-error"
            class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700"
          >
            {{ testErrorMessage() }}
          </div>
        }

        @if (lastTestResult(); as testRes) {
          <div
            data-testid="sl-test-result"
            class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <span>{{ testRes.message }} ({{ testRes.latencyMs }}ms)</span>
            @if (testRes.isSimulated) {
              <span
                data-testid="sl-simulated-badge"
                class="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold text-[11px]"
              >
                SIMULATED
              </span>
            }
          </div>
        }

        <!-- ACCESS LOG TABLE (MASKED PIN ONLY) -->
        <div class="space-y-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">
            Nhật ký truy cập
          </h3>

          @if (accessLogs().length === 0) {
            <p class="text-xs text-slate-500 py-2">Chưa có sự kiện SmartLock nào.</p>
          } @else {
            <p class="text-xs text-slate-500">Tìm trong {{ accessLogs().length }} sự kiện gần nhất của phòng. Mã PIN đã được che.</p>
            <app-list-controls [list]="events" [live]="true" placeholder="Tìm sự kiện hoặc người thực hiện" />
            <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table class="min-w-full text-xs text-left" data-testid="sl-access-log-table">
                <thead class="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th class="px-3 py-2 font-semibold">Sự kiện</th>
                    <th class="px-3 py-2 font-semibold">Mã PIN (Đã che)</th>
                    <th class="px-3 py-2 font-semibold">Người thực hiện</th>
                    <th class="px-3 py-2 font-semibold">Thời gian</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                  @for (log of events.rows(); track log.id) {
                    <tr>
                      <td class="px-3 py-2 font-semibold">{{ log.action }}</td>
                      <td class="px-3 py-2 font-mono text-slate-900 dark:text-slate-100">{{ sanitizeMaskedPin(log.maskedPin) }}</td>
                      <td class="px-3 py-2">{{ log.actorName }}</td>
                      <td class="px-3 py-2 tabular-nums">{{ log.createdAtUtc }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="px-3 py-4 text-center" role="status">Không có sự kiện phù hợp.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            @if (events.count() > 10) {
              <app-pagination [page]="events.current()" [totalCount]="events.count()" [pageSize]="events.pageSize()"
                unitLabel="sự kiện" (pageChange)="events.page.set($event)" (pageSizeChange)="events.resize($event)" />
            }
          }
        </div>
      }
    </section>
  `
})
export class SmartLockDrawerComponent {
  readonly roomId = input.required<string>();
  readonly roomNumber = input<string>('—');
  readonly device = input<SmartLockDeviceDto | null>(null);
  readonly accessLogs = input<readonly SmartLockAccessLogDto[]>([]);
  readonly events = new LocalListService(
    this.accessLogs,
    [
      { key: 'time', label: 'Thời gian', labelEn: 'Time', value: log => Date.parse(log.createdAtUtc) },
      { key: 'action', label: 'Sự kiện', labelEn: 'Event', value: log => log.action },
      { key: 'actor', label: 'Người thực hiện', labelEn: 'Actor', value: log => log.actorName }
    ],
    log => [log.action, log.actorName].join(' '),
    () => this.roomId()
  );
  readonly lastTestResult = input<SmartLockTestResultDto | null>(null);
  readonly loading = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly testingConnection = input<boolean>(false);
  readonly canManage = input<boolean>(true);
  readonly prototypeMode = input<boolean>(true);
  readonly errorMessage = input<string | null>(null);
  readonly testErrorMessage = input<string | null>(null);

  readonly upsertRequested = output<UpsertSmartLockDeviceRequest>();
  readonly testConnectionRequested = output<string>();

  readonly deviceCode = signal<string>('');
  readonly provider = signal<SmartLockProvider>('MockVirtual');
  readonly batteryPercent = signal<number>(100);
  readonly isOnline = signal<boolean>(true);

  constructor() {
    effect(() => {
      this.roomId();
      this.events.reset();
    });
    effect(() => {
      const dev = this.device();
      if (!dev) return;
      this.deviceCode.set(dev.deviceCode);
      this.provider.set(dev.provider);
      this.batteryPercent.set(dev.batteryPercent);
      this.isOnline.set(dev.isOnline);
    });
  }

  readonly isLowBattery = computed<boolean>(() => {
    const dev = this.device();
    return dev !== null && dev.batteryPercent <= 20;
  });

  readonly validationError = computed<string | null>(() => {
    const code = this.deviceCode().trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9\-_]{1,62}[A-Za-z0-9]$/.test(code)) {
      return 'DeviceCode phải dài 3–64 ký tự (chữ, số, dấu - hoặc _).';
    }
    const bat = this.batteryPercent();
    if (!Number.isInteger(bat) || bat < 0 || bat > 100) {
      return 'Mức pin phải là số nguyên từ 0 đến 100.';
    }
    return null;
  });

  onBatteryChange(value: number | string): void {
    this.batteryPercent.set(typeof value === 'number' ? value : Number(value));
  }

  /** Defense-in-depth UI sanitizer ensuring a raw 6-digit PIN is never displayed even if passed by mistake. */
  sanitizeMaskedPin(value: string | null | undefined): string {
    if (!value) return '******';
    const trimmed = value.trim();
    if (/^\d{5,}$/.test(trimmed)) {
      return '*'.repeat(trimmed.length - 2) + trimmed.slice(-2);
    }
    return trimmed;
  }

  submitUpsert(): void {
    if (!this.canManage() || this.saving() || this.validationError()) {
      return;
    }
    this.upsertRequested.emit({
      roomId: this.roomId(),
      deviceCode: this.deviceCode().trim(),
      provider: this.provider(),
      batteryPercent: this.batteryPercent(),
      isOnline: this.isOnline()
    });
  }

  triggerTest(): void {
    if (!this.canManage() || !this.device() || this.saving() || this.testingConnection()) {
      return;
    }
    this.testConnectionRequested.emit(this.roomId());
  }
}
