import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { AlertService } from '../../core/services/alert.service';
import { PlatformGovernanceService, SupportAccessGrantDto } from '../../core/services/platform-governance.service';
import { SupportGrantsPage } from './support-grants.page';

describe('Support grant filters', () => {
  it('combines effective status and scope without affecting the support log', () => {
    const injector = Injector.create({ providers: [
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
    page.grantScope.set('READ_ONLY');
    expect(page.grantList.rows().map(row => row.id)).toEqual(['g1']);
    expect(page.grantLabel(grant)).toBe('Đã hết hạn');
    page.grantStatus.set('REVOKED');
    expect(page.grantList.rows().map(row => row.id)).toEqual(['g3']);
    expect(page.activeCount()).toBe(1);
    expect(page.auditList.rows()).toHaveLength(1);
  });
});
