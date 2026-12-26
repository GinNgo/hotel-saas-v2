import { ChangeDetectionStrategy, Component, DestroyRef, Injector, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { TenantPropertySummaryDto } from '../../core/models/public-booking.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { PropertyArchiveService } from '../../core/services/property-archive.service';

@Component({
  standalone: true,
  selector: 'app-archive-property',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host { display: contents; }'],
  template: `
    @if (canArchive()) {
      <button type="button" class="py-2 text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300"
        [disabled]="busy()" [attr.aria-label]="'Ngừng hoạt động ' + property().name"
        (click)="confirmArchive()">Ngừng hoạt động</button>
    }
  `
})
export class ArchivePropertyComponent {
  readonly property = input.required<Pick<TenantPropertySummaryDto, 'id' | 'name' | 'code' | 'status'>>();
  readonly archived = output<void>();
  protected readonly busy = signal(false);
  private readonly archivedId = signal<string | null>(null);
  private readonly auth = inject(AuthService);
  private readonly alerts = inject(AlertService);
  private readonly destroy = inject(DestroyRef);

  private readonly injector = inject(Injector);

  protected canArchive(): boolean {
    const branch = this.property();
    return branch.id !== this.archivedId() && this.auth.activeStaffRole === 'Owner' && this.auth.isTenantWide &&
      !this.auth.activePropertyId() && this.auth.currentUser?.globalRole === 'TenantStaff' &&
      this.auth.hasPermission('PROPERTIES', 8) && branch.code.trim().toUpperCase() !== 'MAIN' &&
      ['1', 'active'].includes(String(branch.status).toLowerCase());
  }

  protected async confirmArchive(): Promise<void> {
    if (this.busy() || !this.canArchive()) return;
    const branch = this.property();
    this.busy.set(true);
    try {
      const confirmed = await this.alerts.confirmDelete({
        title: 'Ngừng hoạt động chi nhánh?',
        text: `${branch.name} sẽ ngừng nhận khách và được ẩn khỏi trang đặt phòng. Lịch sử vẫn được giữ và chi nhánh vẫn tính vào hạn mức gói. Bạn không thể tự mở lại tại đây.`,
        confirmButtonText: 'Ngừng hoạt động',
        cancelButtonText: 'Quay lại'
      });
      if (!confirmed || this.destroy.destroyed || !this.canArchive() || this.property().id !== branch.id) return;
      await firstValueFrom(this.injector.get(PropertyArchiveService).archive(branch.id));
      if (this.destroy.destroyed) return;
      this.archivedId.set(branch.id);
      this.alerts.toastSuccess(branch.name, 'Đã ngừng hoạt động');
      this.archived.emit();
    } catch (error: unknown) {
      const detail = (error as { error?: { message?: string } })?.error?.message;
      this.alerts.toastError(detail || 'Vui lòng tải lại danh sách và thử lại.', 'Chưa thể ngừng hoạt động');
    } finally {
      this.busy.set(false);
    }
  }
}
