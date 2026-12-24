import { computed, inject, Injector, signal, type DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ServiceCatalogItem, ServiceCatalogService } from '../../core/services/service-catalog.service';

export class FolioCatalog {
  private readonly injector = inject(Injector);
  private readonly auth = inject(AuthService);
  private readonly branch = signal<string | null>(null);
  private readonly entries = signal<ServiceCatalogItem[]>([]);
  private request?: Subscription;
  readonly message = signal('');
  readonly isCurrent = computed(() => !!this.branch() && this.branch() === this.auth.activePropertyId());
  readonly items = computed(() => this.isCurrent() ? this.entries() : []);
  readonly canEnterFee = computed(() =>
    this.isCurrent() && this.auth.hasPermission('RESERVATIONS', 4) && this.auth.hasPermission('PAYMENTS', 2)
  );

  constructor(private readonly destroyRef: DestroyRef) {}

  load(): void {
    this.request?.unsubscribe();
    this.entries.set([]);
    const branch = this.auth.activePropertyId();
    this.branch.set(branch);
    if (!branch) return;
    this.message.set('Đang tải dịch vụ…');
    this.request = this.injector.get(ServiceCatalogService).list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: rows => {
          const available = rows.filter(row => row.isActive && (!row.trackStock || row.stockQuantity >= 1));
          this.entries.set(available);
          this.message.set(available.length ? '' : 'Cơ sở chưa có dịch vụ sẵn bán.');
        },
        error: () => this.message.set('Không tải được danh mục. Vui lòng mở lại để thử lại.')
      });
  }
}
