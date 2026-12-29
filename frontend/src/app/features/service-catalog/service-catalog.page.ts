import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, Subject, forkJoin, takeUntil } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ServiceCatalogItem, ServiceCatalogService } from '../../core/services/service-catalog.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { LocalListService } from '../../core/services/list-query.service';
import { ListControlsComponent, ListSortHeaderComponent } from '../../shared/components/list-controls/list-controls.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BusinessDateTimePipe } from '../../shared/pipes/business-date.pipe';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';


@Component({
  selector: 'app-service-catalog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ListControlsComponent, ListSortHeaderComponent, PaginationComponent, PageHeaderComponent, EmptyStateComponent, BusinessDateTimePipe, VndCurrencyPipe],
  templateUrl: './service-catalog.page.html',
  styleUrls: ['../management.css'],
  styles: [`
    .fields { display:grid; gap:1rem; grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr)); margin-bottom:1rem }
    label { display:grid; gap:.375rem; align-content:start; min-width:0 }
    input:not([type=checkbox]), select { padding:.625rem; border:1px solid var(--border-subtle); border-radius:.625rem; background:var(--surface-card); width:100%; min-width:0 }
    input[type=checkbox] { width:1.125rem; height:1.125rem }
    .actions label { display:flex; align-items:center; min-height:44px }
    .ng-touched.ng-invalid:not(form) { border-color:var(--status-danger-fg) }
    img { width:3.5rem; height:3.5rem; border-radius:.5rem; object-fit:cover }
  `]
})
export class ServiceCatalogPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ServiceCatalogService);
  private readonly subscriptions = inject(SubscriptionService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly destroy = inject(DestroyRef);
  private readonly cancel = new Subject<void>();
  readonly branch = computed(() => this.auth.activePropertyId() || undefined);
  readonly catalog = rxResource({
    params: this.branch,
    stream: () => forkJoin({ items: this.api.list(true), plan: this.subscriptions.getFeatures() })
  });
  readonly pro = computed(() => this.catalog.hasValue() && this.catalog.value()?.plan?.hasInventory === true);
  readonly mode = signal<'list' | 'edit' | 'stock'>('list');
  readonly selected = signal<ServiceCatalogItem | undefined>(undefined);
  readonly history = rxResource({
    params: () => this.mode() === 'stock' && this.pro() ? this.selected()?.id : undefined,
    stream: ({ params }) => this.api.history(params)
  });
  private readonly today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  readonly period = this.fb.group({
    from: [this.today.slice(0, 8) + '01', Validators.required],
    to: [this.today, Validators.required]
  });
  readonly mayReport = computed(() => this.pro() && this.auth.hasPermission('REPORTS', 1));
  readonly salesQuery = signal<{ property: string; from: string; to: string } | undefined>(undefined);
  readonly sales = rxResource({
    params: () => {
      const q = this.salesQuery();
      return q && q.property === this.branch() && this.mayReport() ? q : undefined;
    },
    stream: ({ params }) => this.api.sales(params.from, params.to)
  });

  showSales() {
    const property = this.branch();
    if (!property || !this.mayReport()) return;
    const { from, to } = this.period.getRawValue();
    const days = (Date.parse(to) - Date.parse(from)) / 86400000;
    this.error.set('');
    if (this.period.invalid || !Number.isFinite(days) || days < 0 || days >= 366) {
      this.salesQuery.set(undefined);
      this.error.set('Chọn khoảng báo cáo từ 1 đến 366 ngày.');
      return;
    }
    this.salesQuery.set({ property, from, to });
  }

  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly categoryFilter = signal('');
  readonly availability = signal('');
  readonly services = new LocalListService(
    computed(() => {
      if (!this.catalog.hasValue()) return [];
      const category = this.categoryFilter();
      const status = this.availability();
      return (this.catalog.value()?.items ?? []).filter(item =>
        (!category || item.category === category) &&
        (!status || (status === 'active' && item.isActive) || (status === 'inactive' && !item.isActive) ||
          (status === 'empty' && this.pro() && item.trackStock && item.stockQuantity < 1)));
    }),
    [
      { key: 'name', label: 'Tên dịch vụ', value: item => item.name },
      { key: 'code', label: 'Mã dịch vụ', value: item => item.code },
      { key: 'price', label: 'Đơn giá', value: item => item.unitPrice },
      { key: 'updated', label: 'Cập nhật', value: item => Date.parse(item.updatedAtUtc) }
    ],
    item => [item.name, item.code, this.categoryLabel(item.category), item.category].join(' '),
    () => [this.categoryFilter(), this.availability(), this.branch()]
  );
  readonly salesList = new LocalListService(
    computed(() => this.sales.hasValue() ? this.sales.value() ?? [] : []),
    [
      { key: 'name', label: 'Dịch vụ', value: row => row.name },
      { key: 'quantity', label: 'Số lượng', value: row => row.quantity },
      { key: 'revenue', label: 'Doanh thu', value: row => row.revenue },
      { key: 'cost', label: 'Giá vốn', value: row => row.cost },
      { key: 'grossProfit', label: 'Lãi gộp', value: row => row.grossProfit }
    ],
    row => [row.name, row.code].join(' '),
    () => this.salesQuery()
  );
  readonly stockList = new LocalListService(
    computed(() => this.history.hasValue() ? this.history.value() ?? [] : []),
    [
      { key: 'date', label: 'Thời gian', value: row => Date.parse(row.createdAtUtc) },
      { key: 'change', label: 'Biến động', value: row => row.quantityDelta },
      { key: 'stock', label: 'Tồn sau giao dịch', value: row => row.balanceAfter }
    ],
    row => row.reason,
    () => this.selected()?.id
  );

  clearFilters(): void {
    this.categoryFilter.set('');
    this.availability.set('');
    this.services.reset();
  }

  readonly categories = [
    ['Minibar', 'Minibar'], ['Service', 'Dịch vụ'], ['FoodBeverage', 'Ăn uống'], ['Surcharge', 'Phụ thu']
  ];
  categoryLabel(category: string) {
    return this.categories.find(pair => pair[0] === category)?.[1] ?? category;
  }
  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    name: ['', [Validators.required, Validators.pattern(/\S/)]], unit: ['', [Validators.required, Validators.pattern(/\S/)]],
    category: 'Minibar', unitPrice: [0, [Validators.required, Validators.min(0)]],
    unitCost: this.fb.control<number | null>(null, Validators.min(0)),
    imageUrl: ['', Validators.pattern(/^(https:\/\/|\/uploads\/)[^\s]+$/i)],
    isActive: true, trackStock: false
  });
  readonly stock = this.fb.group({
    kind: 'Nhập kho', quantity: [1, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    reason: ['', [Validators.required, Validators.pattern(/\S/)]]
  });

  constructor() {
    effect(() => {
      this.branch();
      this.cancel.next();
      this.saving.set(false);
      this.clearFilters();
      this.close();
    });
  }

  close() {
    this.salesQuery.set(undefined);
    this.salesList.reset();
    this.stockList.reset();
    this.mode.set('list');
    this.selected.set(undefined);
    this.notice.set('');
    this.error.set('');
  }

  edit(item?: ServiceCatalogItem) {
    this.close();
    this.selected.set(item);
    this.form.reset(item ? { ...item, imageUrl: item.imageUrl ?? '' } : {});
    this.mode.set('edit');
  }

  openStock(item: ServiceCatalogItem) {
    if (!this.pro() || !item.trackStock) return;
    this.close();
    this.stock.reset();
    this.selected.set(item);
    this.mode.set('stock');
  }

  save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.mode() !== 'edit') return;
    const input = this.form.getRawValue();
    this.write(this.api.save({
      ...input, name: input.name.trim(), unit: input.unit.trim(), imageUrl: input.imageUrl || null,
      unitCost: this.pro() ? input.unitCost : null, trackStock: this.pro() && input.trackStock
    }, this.selected()));
  }

  adjust() {
    this.stock.markAllAsTouched();
    const item = this.selected();
    if (!this.pro() || !item?.trackStock || this.stock.invalid || this.mode() !== 'stock') return;
    const { kind, quantity, reason } = this.stock.getRawValue();
    const delta = kind === 'Xuất kho' ? -quantity : quantity;
    if (item.stockQuantity + delta < 0) {
      this.error.set('Số lượng xuất vượt quá số lượng tồn kho.');
      return;
    }
    this.write(this.api.adjust(item, delta, kind + ' — ' + reason.trim()));
  }

  private write(request: Observable<ServiceCatalogItem>) {
    if (this.saving() || !this.branch()) return;
    this.error.set('');
    this.saving.set(true);
    request.pipe(takeUntil(this.cancel), takeUntilDestroyed(this.destroy)).subscribe({
      next: item => {
        this.saving.set(false);
        this.close();
        this.notice.set('Đã cập nhật ' + item.name + '.');
        this.catalog.reload();
      },
      error: err => {
        this.saving.set(false);
        this.error.set(err.status === 409 ? 'Dữ liệu đã thay đổi hoặc mã bị trùng. Đóng biểu mẫu và tải lại danh mục.'
          : err.error?.message || 'Không lưu được. Vui lòng kiểm tra thông tin và thử lại.');
      }
    });
  }
}
