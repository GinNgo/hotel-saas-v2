import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { I18nService } from '../../core/i18n';
import { AlertService } from '../../core/services/alert.service';
import { PlatformGovernanceService, SupportAccessGrantDto } from '../../core/services/platform-governance.service';
import { SupportGrantsPage } from './support-grants.page';

describe('Support grant filters', () => {
  it('combines effective status and scope without affecting the support log', () => {
    const injector = Injector.create({ providers: [
      { provide: I18nService, useValue: { locale: () => 'vi' } },
      { provide: PlatformGovernanceService, useValue: {} },
      { provide: AlertService, useValue: {} },
    ] });
    const page = runInInjectionContext(injector, () => new SupportGrantsPage());
    const grant: SupportAccessGrantDto = {
      id: 'g1', tenantId: 't', tenantName: 'Khách sạn', grantedByUserId: 'owner', grantedByEmail: 'owner@example.com',
      targetSupportUserId: 'support', targetSupportEmail: 'support@example.com', targetSupportName: 'Ánh',
      scope: 'READ_ONLY', reason: 'Đối soát', expiresAtUtc: '2026-01-01T00:00:00Z', createdAtUtc: '2025-12-31T22:00:00Z',
      isCurrentlyActive: false, status: 'ACTIVE',
    };
    page.grants.set([
      grant, { ...grant, id: 'g2', isCurrentlyActive: true }, { ...grant, id: 'g3', status: 'REVOKED' },
      { ...grant, id: 'g4', scope: 'DIAGNOSTIC' },
    ]);
    page.auditLogs.set([{
      id: 'log', tenantId: 't', supportAccessGrantId: 'g1', actorUserId: 'actor-id', actorEmail: '',
      action: 'READ', resourcePath: '/admin', ipAddress: '192.0.2.1', createdAtUtc: grant.createdAtUtc,
    }]);
    page.auditList.search.set('actor-id');
    expect(page.auditList.rows()).toHaveLength(1);
    page.auditList.search.set('192.0.2.1');
    page.grantList.search.set('doi soat');
    page.grantStatus.set('EXPIRED');
    expect(page.grantList.rows()).toHaveLength(2);
    page.grantList.search.set('chi xem tong quan');
    expect(page.grantList.rows().map(row => row.id)).toEqual(['g1']);
    page.grantList.search.set('');
    page.grantScope.set('READ_ONLY');
    expect(page.grantList.rows().map(row => row.id)).toEqual(['g1']);
    expect(page.grantLabel(grant)).toBe('Đã hết hạn');
    page.grantStatus.set('REVOKED');
    expect(page.grantList.rows().map(row => row.id)).toEqual(['g3']);
    expect(page.activeCount()).toBe(1);
    expect(page.auditList.rows()).toHaveLength(1);
  });
});

describe('Support access duration', () => {
  it('offers a 15-minute grant and restores the two-hour default when reopened', async () => {
    TestBed.configureTestingModule({
      imports: [SupportGrantsPage],
      providers: [
        { provide: PlatformGovernanceService, useValue: {
          getTenantSupportGrants: () => of([]),
          getTenantSupportAuditLogs: () => of([]),
          getAvailableSupportUsers: () => of([]),
        } },
        { provide: AlertService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(SupportGrantsPage);
    const page = fixture.componentInstance;
    page.openCreateModal();
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const duration = root.querySelector<HTMLSelectElement>('#grant-duration')!;
    expect(Array.from(duration.options, item => item.textContent?.trim())).toEqual([
      '15 phút', '30 phút', '2 giờ', '8 giờ', '24 giờ', '72 giờ (tối đa)',
    ]);
    expect(duration.selectedIndex).toBe(2);
    duration.selectedIndex = 0;
    duration.dispatchEvent(new Event('change'));
    expect(page.durationMinutes).toBe(15);
    page.showCreateModal.set(false);
    page.openCreateModal();
    expect(page.durationMinutes).toBe(120);
  });
});
