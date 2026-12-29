import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed, DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { InvoiceLedgerComponent } from './components/invoice-ledger/invoice-ledger.component';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportsPage } from './reports.page';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ReportService } from '../../core/services/report.service';
import { InvoiceService } from '../../core/services/invoice.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import {
  AiRevenueSummaryDto,
  GroupAnalyticsDto,
  PmsKpiDto,
  RevenueSummaryDto
} from '../../core/models/report.model';

describe('ReportsPage (Multi-Property Group Analytics & Branch Reports)', () => {
  let fixture: ComponentFixture<ReportsPage>;
  let component: ReportsPage;

  let mockReportService: {
    getGroupAnalytics: ReturnType<typeof vi.fn>;
    getPmsKpi: ReturnType<typeof vi.fn>;
    getRevenueSummary: ReturnType<typeof vi.fn>;
    getAiRevenueSummary: ReturnType<typeof vi.fn>;
    getRoomTypes: ReturnType<typeof vi.fn>;
    exportCsv: ReturnType<typeof vi.fn>;
    exportExcel: ReturnType<typeof vi.fn>;
    exportPdf: ReturnType<typeof vi.fn>;
  };

  let mockInvoiceService: {
    getInvoices: ReturnType<typeof vi.fn>;
    getMonthlyArSummary: ReturnType<typeof vi.fn>;
    getInvoiceById: ReturnType<typeof vi.fn>;
    downloadInvoicePdf: ReturnType<typeof vi.fn>;
  };

  let mockAlertService: {
    toastSuccess: ReturnType<typeof vi.fn>;
    toastError: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    success: ReturnType<typeof vi.fn>;
  };

  let mockAuthService: {
    hasPermission: ReturnType<typeof vi.fn>;
    isTenantWide: boolean;
    activePropertyId: ReturnType<typeof signal<string | null>>;
    activePropertyName: ReturnType<typeof signal<string | null>>;
  };

  const sampleGroupAnalytics: GroupAnalyticsDto = {
    tenantId: 'tenant-test-123',
    fromDate: '2026-09-25',
    toDate: '2026-10-25',
    totalProperties: 2,
    totalRooms: 50,
    totalAvailableNights: 1500,
    totalSoldNights: 1100,
    totalRevenue: 880000000,
    averageOccupancyRate: 73.3,
    portfolioAdr: 800000,
    portfolioRevPar: 586667,
    totalBookings: 550,
    totalGuests: 1200,
    cancelledBookings: 20,
    cancellationRate: 3.5,
    properties: [
      {
        propertyId: 'p1',
        propertyName: 'Khách Sạn Sài Gòn Central',
        propertyCode: 'SG-CENTRAL',
        city: 'TP. Hồ Chí Minh',
        starRating: 4,
        totalRooms: 30,
        availableRooms: 8,
        occupiedRooms: 22,
        totalSoldNights: 700,
        revenue: 560000000,
        occupancyRate: 77.8,
        adr: 800000,
        revPar: 622222,
        bookingsCount: 350,
        revenueContributionPercent: 63.6,
        performanceRank: 'Top Performer',
        performanceBadge: 'Dẫn đầu doanh thu'
      },
      {
        propertyId: 'p2',
        propertyName: 'Khách Sạn Đà Lạt Riverside',
        propertyCode: 'DL-RIVER',
        city: 'Đà Lạt',
        starRating: 3,
        totalRooms: 20,
        availableRooms: 7,
        occupiedRooms: 13,
        totalSoldNights: 400,
        revenue: 320000000,
        occupancyRate: 66.7,
        adr: 800000,
        revPar: 533333,
        bookingsCount: 200,
        revenueContributionPercent: 36.4,
        performanceRank: 'Standard',
        performanceBadge: 'Đạt chuẩn'
      }
    ],
    dailyTrends: [
      {
        date: '2026-10-24',
        displayDate: '24/10',
        totalRevenue: 28000000,
        revenueByProperty: {
          'Khách Sạn Sài Gòn Central': 18000000,
          'Khách Sạn Đà Lạt Riverside': 10000000
        }
      },
      {
        date: '2026-10-25',
        displayDate: '25/10',
        totalRevenue: 32000000,
        revenueByProperty: {
          'Khách Sạn Sài Gòn Central': 20000000,
          'Khách Sạn Đà Lạt Riverside': 12000000
        }
      }
    ],
    channelDistribution: [
      { channel: 'Trực tuyến (Website B2C / Portal)', bookingsCount: 350, revenue: 560000000, percentage: 63.6 },
      { channel: 'Doanh nghiệp / Hợp đồng', bookingsCount: 120, revenue: 200000000, percentage: 22.7 },
      { channel: 'Khách vãng lai / Lễ tân Walk-In', bookingsCount: 80, revenue: 120000000, percentage: 13.6 }
    ],
    paymentDistribution: [
      { method: 'VNPay QR / Thẻ nội địa', count: 280, amount: 440000000, percentage: 50.0 },
      { method: 'Chuyển khoản (VietQR / Napas)', count: 180, amount: 308000000, percentage: 35.0 },
      { method: 'Tiền mặt tại quầy (Cash)', count: 90, amount: 132000000, percentage: 15.0 }
    ]
  };

  const samplePmsKpi: PmsKpiDto = {
    fromDate: '2026-09-25',
    toDate: '2026-10-25',
    totalRooms: 30,
    totalAvailableNights: 900,
    totalSoldNights: 700,
    occupancyRate: 77.8,
    averageDailyRate: 800000,
    revPAR: 622222,
    totalRevenue: 560000000,
    totalGuests: 750,
    totalBookings: 350,
    cancelledBookings: 12,
    cancellationRate: 3.3
  };

  const sampleRevenueSummary: RevenueSummaryDto = {
    tenantId: 'tenant-test-123',
    fromDate: '2026-09-25',
    toDate: '2026-10-25',
    totalRevenue: 560000000,
    totalBookings: 350,
    averageBookingValue: 1600000,
    paymentBreakdown: [
      { method: 'VNPay', amount: 280000000, count: 175 }
    ],
    dailySeries: [
      { date: '2026-10-25', displayDate: '25/10', revenue: 20000000, bookingsCount: 12 }
    ]
  };

  const sampleAiSummary: AiRevenueSummaryDto = {
    summary: 'Doanh thu kỳ này đạt 880.000.000 ₫, tăng 12,5% so với kỳ trước liền kề.',
    highlights: ['Công suất bình quân đạt 73,3%, tăng 4,2 điểm phần trăm.'],
    recommendations: ['Duy trì giá bán cuối tuần cho hạng phòng Deluxe.'],
    metrics: {
      revenue: 880000000,
      occupancy: 73.3,
      adr: 800000,
      revPar: 586667,
      bookings: 550,
      cancellationRate: 3.5
    },
    comparison: {
      previousPeriod: {
        revenue: 782222222,
        occupancy: 69.1,
        adr: 775000,
        revPar: 535525,
        bookings: 495,
        cancellationRate: 4.1
      },
      percentageChange: {
        revenue: 12.5,
        occupancy: 6.1,
        adr: 3.2,
        revPar: 9.6,
        bookings: 11.1,
        cancellationRate: -14.6
      }
    },
    modelUsed: 'rule-fallback',
    isFallback: true
  };

  beforeEach(() => {
    TestBed.resetTestingModule();

    mockReportService = {
      getGroupAnalytics: vi.fn().mockReturnValue(of(sampleGroupAnalytics)),
      getPmsKpi: vi.fn().mockReturnValue(of(samplePmsKpi)),
      getRevenueSummary: vi.fn().mockReturnValue(of(sampleRevenueSummary)),
      getAiRevenueSummary: vi.fn().mockReturnValue(of(sampleAiSummary)),
      getRoomTypes: vi.fn().mockReturnValue(of([])),
      exportCsv: vi.fn().mockReturnValue(of(new Blob(['test-csv'], { type: 'text/csv' }))),
      exportExcel: vi.fn().mockReturnValue(of(new Blob(['test-xlsx']))),
      exportPdf: vi.fn().mockReturnValue(of(new Blob(['test-pdf'])))
    };

    mockInvoiceService = {
      getInvoices: vi.fn().mockReturnValue(
        of({
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 10,
          totalPages: 0,
          hasPreviousPage: false,
          hasNextPage: false
        })
      ),
      getMonthlyArSummary: vi.fn().mockReturnValue(
        of({
          year: 2026,
          month: 11,
          totalInvoicedAmount: 0,
          totalCollectedAmount: 0,
          totalOutstandingBalance: 0,
          unpaidInvoicesCount: 0,
          issuedInvoicesCount: 0,
          voidedInvoicesCount: 0
        })
      ),
      getInvoiceById: vi.fn(),
      downloadInvoicePdf: vi.fn()
    };

    mockAlertService = {
      toastSuccess: vi.fn(),
      toastError: vi.fn(),
      error: vi.fn(),
      success: vi.fn()
    };

    mockAuthService = {
      hasPermission: vi.fn().mockReturnValue(true),
      isTenantWide: true,
      activePropertyId: signal<string | null>(null),
      activePropertyName: signal<string | null>(null)
    };

    TestBed.configureTestingModule({
      imports: [ReportsPage],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: ReportService, useValue: mockReportService },
        { provide: SubscriptionService, useValue: {
          getFeatures: vi.fn().mockReturnValue(of({ hasAdvancedReports: true, hasInventory: false }))
        } },
        { provide: InvoiceService, useValue: mockInvoiceService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AlertService, useValue: mockAlertService }
      ]
    });

    fixture = TestBed.createComponent(ReportsPage);
    component = fixture.componentInstance;
  });

  it('restricts report search to the property table and sorting to visible metrics', () => {
    component.groupAnalytics.set(sampleGroupAnalytics);
    component.propertyList.search.set('sg-central');
    expect(component.propertyList.rows().map(row => row.propertyId)).toEqual(['p1']);
    component.propertyList.search.set('ho chi minh');
    expect(component.propertyList.rows().map(row => row.propertyId)).toEqual(['p1']);
    expect(component.overview()?.totalRevenue).toBe(sampleGroupAnalytics.totalRevenue);
    component.togglePropertySort('adr');
    expect(component.propertySortField()).toBe('revenue');
    component.advancedReports.set(true);
    component.togglePropertySort('adr');
    expect(component.propertySortField()).toBe('adr');
  });

  it('keeps every branch in the charts when the table is paged, sorted or filtered', () => {
    const properties = Array.from({ length: 23 }, (_, i) => ({
      ...sampleGroupAnalytics.properties[0], propertyId: String(i), revenue: (i + 1) * 1000,
      propertyName: i === 0 ? 'Đà Nẵng' : 'Cơ sở ' + (i + 1),
    }));
    component.groupAnalytics.set({ ...sampleGroupAnalytics, totalProperties: 23, properties });
    const table = component.propertyList;
    expect(table.rows()).toHaveLength(10);
    expect(table.rows()[0].revenue).toBe(23000);
    table.page.set(3);
    expect(table.rows()).toHaveLength(3);
    component.togglePropertySort('revenue');
    expect(table.current()).toBe(1);
    expect(table.rows()[0].revenue).toBe(1000);
    table.page.set(2);
    table.setSearch('da nang');
    expect(table.current()).toBe(1);
    expect(table.rows().map(row => row.propertyName)).toEqual(['Đà Nẵng']);
    expect(component.groupPerformanceLabels()).toHaveLength(23);
    expect(component.groupPerformanceRevenue()).toEqual(properties.map(row => row.revenue));
    expect(component.groupPerformanceOccupancy()).toHaveLength(23);
  });

  it('1. should mount with default activeTab as "group" and 30 selected days', () => {
    expect(component.activeTab()).toBe('group');
    expect(component.selectedDays()).toBe(30);
  });

  it('2. should fetch and bind group analytics on initial mount', () => {
    fixture.detectChanges();

    expect(mockReportService.getGroupAnalytics).toHaveBeenCalled();
    expect(component.groupAnalytics()).toEqual(sampleGroupAnalytics);
    expect(component.groupAnalytics()?.totalProperties).toBe(2);
    expect(component.groupAnalytics()?.totalRevenue).toBe(880000000);
    expect(component.groupPerformanceLabels()).toEqual(['Khách Sạn Sài Gòn Central', 'Khách Sạn Đà Lạt Riverside']);
    expect(component.groupPerformanceRevenue()).toEqual([560000000, 320000000]);
    expect(component.groupPerformanceOccupancy()).toEqual([77.8, 66.7]);
    expect(component.groupPaymentLabels()).toEqual(sampleGroupAnalytics.paymentDistribution.map(item => item.method));
    expect(component.groupPaymentValues()).toEqual([440000000, 308000000, 132000000]);
    expect(component.groupSourceLabels()).toEqual(sampleGroupAnalytics.channelDistribution.map(item => item.channel));
    expect(component.groupSourceValues()).toEqual([350, 120, 80]);
  });

  it('3. should switch tabs to "branch" and load branch PMS KPIs and revenue summary', () => {
    component.switchTab('branch');

    expect(component.activeTab()).toBe('branch');
    expect(mockReportService.getPmsKpi).toHaveBeenCalled();
    expect(mockReportService.getRevenueSummary).toHaveBeenCalled();
    expect(component.kpi()).toEqual(samplePmsKpi);
    expect(component.revenueSummary()).toEqual(sampleRevenueSummary);
    expect(component.branchPaymentLabels()).toEqual(['VNPay']);
    expect(component.branchPaymentValues()).toEqual([280000000]);
  });

  it('4. should recalculate date ranges on quick period change (7, 14, 30 days)', () => {
    component.selectQuickPeriod(7);
    expect(component.selectedDays()).toBe(7);
    expect(mockReportService.getGroupAnalytics).toHaveBeenCalled();

    component.selectQuickPeriod(14);
    expect(component.selectedDays()).toBe(14);
  });

  it('5. should update dates on custom date range filter change', () => {
    component.onReportDateFilterChange({
      mode: 'range',
      fromDate: '2026-10-01',
      toDate: '2026-10-20',
      startUtc: '2026-10-01T00:00:00Z',
      endExclusiveUtc: '2026-10-21T00:00:00Z'
    });

    expect(component.fromDate).toBe('2026-10-01');
    expect(component.toDate).toBe('2026-10-20');
    expect(component.selectedDays()).toBe(0);
    expect(mockReportService.getGroupAnalytics).toHaveBeenCalledWith('2026-10-01', '2026-10-20');
  });

  it('6. should calculate max group daily revenue correctly for bar visualization', () => {
    component.groupAnalytics.set(sampleGroupAnalytics);
    const maxRev = component.getMaxGroupDailyRevenue();
    expect(maxRev).toBe(32000000);
  });

  it('7. should clear groupAnalytics, show loadError, and allow retry when getGroupAnalytics returns error', () => {
    fixture.detectChanges();
    mockReportService.getGroupAnalytics.mockReturnValueOnce(throwError(() => new Error('Server error')));

    component.loadData();
    fixture.detectChanges();

    expect(component.groupAnalytics()).toBeNull();
    expect(component.loadError()).toBe(
      'Không thể tải dữ liệu báo cáo. Vui lòng kiểm tra kết nối hoặc quyền truy cập rồi thử lại.'
    );
    expect(component.isLoading()).toBe(false);

    const retryBtn = fixture.nativeElement.querySelector('[role="alert"] button') as HTMLButtonElement | null;
    expect(retryBtn).not.toBeNull();
    expect(retryBtn?.textContent).toContain('Thử lại');

    mockReportService.getGroupAnalytics.mockReturnValueOnce(of(sampleGroupAnalytics));
    retryBtn?.click();
    fixture.detectChanges();

    expect(component.loadError()).toBeNull();
    expect(component.groupAnalytics()).toEqual(sampleGroupAnalytics);
    expect(component.isLoading()).toBe(false);
  });

  it('7b. should clear branch kpi/revenueSummary and set loadError without fake fallback when branch APIs error', () => {
    component.activeTab.set('branch');
    mockReportService.getPmsKpi.mockReturnValueOnce(throwError(() => new Error('KPI error')));
    mockReportService.getRevenueSummary.mockReturnValueOnce(throwError(() => new Error('Summary error')));

    component.loadData();

    expect(component.kpi()).toBeNull();
    expect(component.revenueSummary()).toBeNull();
    expect(component.loadError()).toBe(
      'Không thể tải dữ liệu báo cáo. Vui lòng kiểm tra kết nối hoặc quyền truy cập rồi thử lại.'
    );
    expect(component.isLoading()).toBe(false);
  });

  it('8. should call exportCsv and display success toast on download', () => {
    // Spy on DOM methods for file download
    const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
    const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
    const createUrlSpy = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:http://localhost/blob-id');
    const revokeUrlSpy = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {});

    component.exportCsv();

    expect(mockReportService.exportCsv).toHaveBeenCalled();
    expect(mockAlertService.toastSuccess).toHaveBeenCalledWith(
      'File CSV (UTF-8 BOM) đã được tải về máy tính, sẵn sàng mở bằng Excel.',
      'Xuất file thành công'
    );

    appendSpy.mockRestore();
    removeSpy.mockRestore();
    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
  });

  it('only downloads once during a pending export and restores the buttons on failure', () => {
    const response = new Subject<Blob>();
    mockReportService.exportPdf.mockReturnValueOnce(response);
    component.exportPdf();
    component.exportPdf();
    expect(mockReportService.exportPdf).toHaveBeenCalledTimes(1);
    expect(component.isExporting()).toBe(true);

    response.error(new Error('offline'));

    expect(component.isExporting()).toBe(false);
    expect(mockAlertService.toastError).toHaveBeenCalled();
    expect(mockAlertService.toastSuccess).not.toHaveBeenCalled();
  });

  it('9. should default to "branch", hide "group" tab, and send propertyId when user is single-branch staff', () => {
    mockAuthService.isTenantWide = false;
    mockAuthService.activePropertyId.set('prop-branch-01');

    const branchFixture = TestBed.createComponent(ReportsPage);
    const branchComponent = branchFixture.componentInstance;
    branchFixture.detectChanges();

    expect(branchComponent.activeTab()).toBe('branch');
    expect(branchFixture.nativeElement.querySelector('.scope').textContent).not.toContain('Toàn chuỗi');
    expect(mockReportService.getGroupAnalytics).not.toHaveBeenCalled();
    expect(mockReportService.getPmsKpi).toHaveBeenCalledWith(
      branchComponent.fromDate,
      branchComponent.toDate,
      'prop-branch-01',
      ''
    );
    expect(mockReportService.getRevenueSummary).toHaveBeenCalledWith(
      branchComponent.fromDate,
      branchComponent.toDate,
      'prop-branch-01',
      ''
    );

    branchComponent.switchTab('group');
    expect(branchComponent.activeTab()).toBe('branch');
    expect(mockReportService.getGroupAnalytics).not.toHaveBeenCalled();
  });

  it('10. should default to "branch" while keeping "group" tab accessible when tenant-wide user has an active property', () => {
    mockAuthService.isTenantWide = true;
    mockAuthService.activePropertyId.set('prop-branch-02');

    const scopedFixture = TestBed.createComponent(ReportsPage);
    const scopedComponent = scopedFixture.componentInstance;
    scopedFixture.detectChanges();

    expect(scopedComponent.activeTab()).toBe('branch');
    expect(scopedFixture.nativeElement.querySelector('.scope').textContent).toContain('Toàn chuỗi');
    expect(mockReportService.getPmsKpi).toHaveBeenCalledWith(
      scopedComponent.fromDate,
      scopedComponent.toDate,
      'prop-branch-02',
      ''
    );

    const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as any);
    const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as any);
    const createUrlSpy = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:http://localhost/blob-id');
    const revokeUrlSpy = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {});

    scopedComponent.exportExcel();
    expect(mockReportService.exportExcel).toHaveBeenCalledWith(
      scopedComponent.fromDate,
      scopedComponent.toDate,
      'prop-branch-02',
      undefined
    );

    appendSpy.mockRestore();
    removeSpy.mockRestore();
    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();

    scopedComponent.switchTab('group');
    expect(scopedComponent.activeTab()).toBe('group');
    expect(mockReportService.getGroupAnalytics).toHaveBeenCalled();
  });

  it('passes the selected room type to each branch export and drops it in group mode', () => {
    mockAuthService.isTenantWide = true;
    mockAuthService.activePropertyId.set('first-property');
    fixture.detectChanges();
    component.switchTab('branch');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const create = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:local');
    const revoke = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {});
    try {
      for (const roomType of ['type-a', 'type-b', '']) {
        component.onRoomTypeChange(roomType);
        for (const action of ['exportCsv', 'exportExcel', 'exportPdf'] as const) {
          component[action]();
          expect(mockReportService[action]).toHaveBeenLastCalledWith(
            component.fromDate, component.toDate, 'first-property', roomType || undefined
          );
        }
      }
      component.onRoomTypeChange('type-a');
      component.switchTab('group');
      component.exportExcel();
      expect(mockReportService.exportExcel).toHaveBeenLastCalledWith(
        component.fromDate, component.toDate, undefined, undefined
      );
    } finally {
      click.mockRestore();
      create.mockRestore();
      revoke.mockRestore();
    }
  });

  it('11. should render AI period comparison summary and handle independent AI retry on error', () => {
    fixture.detectChanges();

    expect(mockReportService.getAiRevenueSummary).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.analysis summary').textContent).toContain('Nhận xét và đề xuất');
    expect(fixture.nativeElement.textContent).toContain(sampleAiSummary.summary);
    expect(fixture.nativeElement.textContent).toContain(sampleAiSummary.highlights[0]);
    expect(fixture.nativeElement.textContent).toContain(sampleAiSummary.recommendations[0]);

    mockReportService.getAiRevenueSummary.mockReturnValueOnce(throwError(() => new Error('AI unavailable')));
    component.loadAiSummary();
    fixture.detectChanges();

    expect(component.aiSummary()).toBeNull();
    expect(component.aiSummaryError()).toContain('Không thể tải phân tích');

    mockReportService.getAiRevenueSummary.mockReturnValueOnce(of(sampleAiSummary));
    component.loadAiSummary();
    fixture.detectChanges();

    expect(component.aiSummaryError()).toBeNull();
    expect(component.aiSummary()).toEqual(sampleAiSummary);
  });

  it('keeps basic metrics without requesting AI for a Starter subscription', () => {
    vi.mocked(TestBed.inject(SubscriptionService).getFeatures)
      .mockReturnValue(of({ hasAdvancedReports: false, hasInventory: false }));
    fixture.detectChanges();
    component.loadAiSummary();
    component.loadAiSummary(true);
    expect(mockReportService.getAiRevenueSummary).not.toHaveBeenCalled();
    expect(component.canPrioritize()).toBe(false);
    expect(fixture.nativeElement.querySelector('.analysis')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.comparison tbody tr')).toHaveLength(4);
    expect(component.comparisonRows().map(row => row.key)).toEqual(['revenue', 'occupancy', 'bookings', 'cancellationRate']);
    expect(component.columns()).toEqual(['propertyName', 'totalRooms', 'revenue', 'occupancyRate']);
    expect(fixture.nativeElement.textContent).not.toMatch(/ADR|RevPAR/);
  });

  it('shows hourly room revenue within room charges and separates extras', () => {
    fixture.detectChanges();
    mockReportService.getPmsKpi.mockReturnValue(of({
      ...samplePmsKpi, totalRevenue: 790000, roomRevenue: 650000, nonRoomRevenue: 140000,
      hourlyRoomRevenue: 150000, hourlyBookings: 1
    }));
    component.switchTab('branch');
    fixture.detectChanges();
    const amounts = Array.from(fixture.nativeElement.querySelectorAll('dl.totals dd') as NodeListOf<HTMLElement>,
      cell => cell.innerText?.replace(/\D/g, '') ?? cell.textContent?.replace(/\D/g, ''));
    expect(amounts).toContain('790000');
    expect(amounts.slice(-4)).toEqual(['650000', '140000', '150000', '1']);
  });

  it('renders every PMS metric when the API omits null percentage changes', () => {
    mockReportService.getAiRevenueSummary.mockReturnValue(of({
      ...sampleAiSummary,
      metrics: { ...sampleAiSummary.metrics, occupancy: 99 },
      comparison: {
        previousPeriod: { revenue: 0, occupancy: 0, adr: 0, revPar: 0, bookings: 0, cancellationRate: 0 },
        percentageChange: {}
      }
    }));
    fixture.detectChanges();
    const rows: NodeListOf<HTMLTableRowElement> = fixture.nativeElement.querySelectorAll('.comparison tbody tr');
    expect(rows).toHaveLength(6);
    rows.forEach(row => expect(row.cells[3].textContent).toContain('Kỳ trước bằng 0'));
    expect(fixture.nativeElement.querySelector('.totals .delta').textContent).toContain('Kỳ trước bằng 0');
    expect(component.comparisonRows()[1].current).toBe(component.overview()?.occupancyRate);
  });

  it('keeps valid zero changes distinct from missing and non-finite changes', () => {
    expect(component.formatDeltaPercent(0)).toBe('0%');
    for (const value of [undefined, null, NaN, Infinity, -Infinity]) {
      expect(component.formatDeltaPercent(value)).toBe('Chưa thể so sánh');
      expect(component.formatDeltaPercent(value, 12)).toBe('Chưa thể so sánh');
      expect(component.getDeltaClass(value)).toBe(component.getDeltaClass(0));
    }
  });

  it('shows six KPIs and keeps the report usable when optional prioritization fails', () => {
    mockReportService.getAiRevenueSummary.mockReturnValue(of({
      ...sampleAiSummary, recommendations: ['Kiểm tra giá', 'So sánh công suất'],
    }));
    fixture.detectChanges();
    const card: HTMLDetailsElement = fixture.nativeElement.querySelector('details.analysis');
    card.open = true;
    const rows = fixture.nativeElement.querySelectorAll('.comparison tbody tr');
    expect(rows).toHaveLength(6);
    expect(rows[5].lastElementChild.className).toContain('emerald');
    expect(mockReportService.getAiRevenueSummary.mock.lastCall?.at(-1)).toBe(false);
    mockReportService.getAiRevenueSummary.mockReturnValueOnce(throwError(() => new Error('429')));
    card.querySelector('button')!.click();
    fixture.detectChanges();
    expect(mockReportService.getAiRevenueSummary.mock.lastCall?.at(-1)).toBe(true);
    expect(card.textContent).toContain('Không thể chọn ưu tiên');
    expect(card.textContent).toContain(sampleAiSummary.summary);
    mockReportService.getAiRevenueSummary.mockReturnValueOnce(of({ ...sampleAiSummary, modelUsed: 'gemini-test', isFallback: false }));
    card.querySelector('button')!.click();
    fixture.detectChanges();
    expect(card.textContent).toContain('Ưu tiên bởi gemini-test');
    expect(card.querySelector('button')).toBeNull();
  });

  it('keeps all six metrics but prevents a model request for a reports-only reader', () => {
    mockAuthService.hasPermission.mockReturnValue(false);
    mockReportService.getAiRevenueSummary.mockReturnValue(of({
      ...sampleAiSummary, recommendations: ['Kiểm tra giá', 'So sánh công suất'],
    }));
    fixture.detectChanges();
    expect(mockAuthService.hasPermission).toHaveBeenCalledWith('AI_FEATURES', 1);
    expect(fixture.nativeElement.querySelectorAll('.comparison tbody tr')).toHaveLength(6);
    expect(fixture.nativeElement.querySelector('.analysis button')).toBeNull();
    component.loadAiSummary(true);
    expect(mockReportService.getAiRevenueSummary).toHaveBeenCalledTimes(1);
    expect(component.prioritizing()).toBe(false);
  });

  it('keeps the original order when the server cannot get a valid selection', () => {
    const fallback = { ...sampleAiSummary, recommendations: ['Kiểm tra giá', 'So sánh công suất'] };
    mockReportService.getAiRevenueSummary.mockReturnValue(of(fallback));
    fixture.detectChanges();
    component.loadAiSummary(true);
    fixture.detectChanges();
    expect(component.aiSummary()?.recommendations).toEqual(fallback.recommendations);
    expect(fixture.nativeElement.querySelector('.analysis [role="status"]').textContent)
      .toContain('AI chưa chọn được ưu tiên');
    expect(fixture.nativeElement.querySelector('.analysis button').disabled).toBe(false);
  });

  it('discards a delayed model selection after switching periods', () => {
    fixture.detectChanges();
    const stale = new Subject<AiRevenueSummaryDto>();
    mockReportService.getAiRevenueSummary.mockReturnValueOnce(stale);
    component.loadAiSummary(true);
    expect(component.prioritizing()).toBe(true);
    component.loadAiSummary(true);
    expect(mockReportService.getAiRevenueSummary).toHaveBeenCalledTimes(2);
    component.selectQuickPeriod(7);
    stale.next({ ...sampleAiSummary, summary: 'stale' });
    expect(stale.observed).toBe(false);
    expect(component.prioritizing()).toBe(false);
    expect(component.aiSummary()?.summary).toBe(sampleAiSummary.summary);
  });

  it('12. should switch to "invoices" tab, render InvoiceLedgerComponent, and skip KPI queries', async () => {
    fixture.detectChanges();
    mockReportService.getGroupAnalytics.mockClear();
    mockReportService.getPmsKpi.mockClear();

    component.switchTab('invoices');
    fixture.detectChanges();

    const [ledger] = await fixture.getDeferBlocks();
    await ledger.render(DeferBlockState.Complete);
    fixture.detectChanges();
    expect(component.activeTab()).toBe('invoices');
    expect(mockReportService.getGroupAnalytics).not.toHaveBeenCalled();
    expect(mockReportService.getPmsKpi).not.toHaveBeenCalled();
    expect(mockInvoiceService.getInvoices).toHaveBeenCalled();
    expect(mockInvoiceService.getMonthlyArSummary).toHaveBeenCalled();
    expect(fixture.debugElement.query(By.directive(InvoiceLedgerComponent))).not.toBeNull();
  });

  it('loads each branch source once and ignores the initial date-picker echo', () => {
    mockAuthService.activePropertyId.set('prop-branch-01');
    fixture.detectChanges();
    component.onReportDateFilterChange({
      fromDate: component.fromDate, toDate: component.toDate,
      startUtc: '', endExclusiveUtc: '', mode: 'range'
    });
    expect(mockReportService.getRoomTypes).toHaveBeenCalledWith('prop-branch-01');
    expect(mockReportService.getPmsKpi).toHaveBeenCalledTimes(1);
    expect(mockReportService.getRevenueSummary).toHaveBeenCalledTimes(1);
    expect(mockReportService.getAiRevenueSummary).toHaveBeenCalledTimes(1);
    expect(component.selectedDays()).toBe(30);
    expect(component.payments().amount).toBe(280000000);
    expect(component.overview()?.totalRevenue).toBe(samplePmsKpi.totalRevenue);
  });

  it('keeps the latest period when an earlier report and comparison finish late', () => {
    const old = new Subject<GroupAnalyticsDto>();
    const oldComparison = new Subject<AiRevenueSummaryDto>();
    mockReportService.getGroupAnalytics.mockReturnValueOnce(old);
    mockReportService.getAiRevenueSummary.mockReturnValueOnce(oldComparison);
    fixture.detectChanges();
    expect(mockReportService.getRoomTypes).not.toHaveBeenCalled();
    component.selectQuickPeriod(7);
    old.next({ ...sampleGroupAnalytics, totalRevenue: 1 });
    oldComparison.next({ ...sampleAiSummary, summary: 'stale' });
    expect(component.overview()?.totalRevenue).toBe(sampleGroupAnalytics.totalRevenue);
    expect(component.aiSummary()?.summary).toBe(sampleAiSummary.summary);
    expect(component.payments().amount).toBe(880000000);
    expect(component.payments().rows[0].share).toBe(50);
  });

  it('accounts for every day in a leap year for both scopes, including January', () => {
    const dailySeries = Array.from({ length: 366 }, (_, i) => ({
      date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
      displayDate: '', revenue: i === 0 ? 1000 : 1, bookingsCount: 1
    }));
    component.revenueSummary.set({ ...sampleRevenueSummary, dailySeries });
    expect(component.trend().labels).toHaveLength(12);
    expect(component.trend().datasets[0].data.slice(0, 2)).toEqual([1030, 29]);
    expect(component.trend().datasets[0].data.reduce((sum, n) => sum + n, 0)).toBe(1365);
    component.groupAnalytics.set({
      ...sampleGroupAnalytics,
      dailyTrends: dailySeries.map(day => ({
        date: day.date, displayDate: '', totalRevenue: day.revenue * 2, revenueByProperty: {}
      }))
    });
    expect(component.trend().datasets[0].data.reduce((sum, n) => sum + n, 0)).toBe(2730);
    component.groupAnalytics.set(null);
    component.revenueSummary.set({ ...sampleRevenueSummary, dailySeries: dailySeries.slice(0, 92) });
    expect(component.trend().labels).toHaveLength(92);
  });

  it('labels a zero baseline and computes the previous inclusive range across New Year', () => {
    component.fromDate = '2026-01-01';
    component.toDate = '2026-01-07';
    expect(component.previousRange()).toBe('25/12/2025 – 31/12/2025');
    expect(component.formatDeltaPercent(null, 0)).toBe('Kỳ trước bằng 0');
  });

  it('resets room type and old data when the active property changes in place', () => {
    mockAuthService.activePropertyId.set('prop-a');
    fixture.detectChanges();
    component.onRoomTypeChange('suite-a');
    const pending = new Subject<PmsKpiDto>();
    mockReportService.getPmsKpi.mockReturnValueOnce(pending);
    mockAuthService.activePropertyId.set('prop-b');
    fixture.detectChanges();
    expect(component.selectedRoomTypeId()).toBe('');
    expect(component.overview()).toBeNull();
    expect(mockReportService.getRoomTypes).toHaveBeenLastCalledWith('prop-b');
    expect(mockReportService.getRevenueSummary).toHaveBeenLastCalledWith(
      component.fromDate, component.toDate, 'prop-b', ''
    );
    pending.complete();
  });
});
