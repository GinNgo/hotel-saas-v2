import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { ChartCardComponent } from '../../shared/components/chart-card/chart-card.component';
import { I18nService } from '../../core/i18n/i18n.service';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n';
import { PlatformDashboardService } from '../../core/services/platform-dashboard.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SkeletonTableComponent } from '../../shared/components/skeleton-table/skeleton-table.component';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';

@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PlatformDashboardService],
  imports: [ChartCardComponent, RouterLink, DecimalPipe, TranslatePipe, VndCurrencyPipe, PageHeaderComponent,
    StatCardComponent, StatusBadgeComponent, EmptyStateComponent, SkeletonTableComponent],
  templateUrl: './platform-dashboard.component.html',
  styleUrl: './platform-dashboard.component.css'
})
export class PlatformDashboardComponent implements OnInit {
  readonly date = input.required<string>();
  readonly dashboard = inject(PlatformDashboardService);
  private readonly i18n = inject(I18nService);
  readonly revenueChart = computed(() => {
    const rows = this.dashboard.revenueByPlan();
    return {
      labels: rows.map(row => row.name),
      datasets: [{ label: 'MRR', data: rows.map(row => row.value), backgroundColor: '#3977bc', borderWidth: 0 }]
    };
  });
  readonly partnerChart = computed(() => {
    const rows = this.dashboard.partnersByPlan();
    return {
      labels: rows.map(row => row.name),
      datasets: rows.some(row => row.value > 0) ? [{
        label: this.i18n.t('dashboard.platform.partners'),
        data: rows.map(row => row.value),
        backgroundColor: ['#3977bc', '#129478', '#d99327', '#8765bd', '#cb577a', '#648598']
      }] : []
    };
  });

  readonly columns = [
    { field: 'contractNumber', key: 'adminContracts.contractCode' },
    { field: 'tenantName', key: 'platformTenants.tenantName' },
    { field: 'contractValue', key: 'adminContracts.contractValue' },
    { field: 'status', key: 'common.status' }
  ] as const;

  readonly order = this.dashboard.contractOrder;
  readonly contracts = computed(() => this.dashboard.contracts.data() ?? []);

  ngOnInit() {
    this.dashboard.refresh();
  }
}
