import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SmartLockDrawerComponent } from './smart-lock-drawer.component';
import {
  SmartLockAccessLogDto,
  SmartLockDeviceDto,
  SmartLockTestResultDto,
  UpsertSmartLockDeviceRequest
} from '../../../../core/models/smart-lock.model';

const DEVICE_FIXTURE: SmartLockDeviceDto = {
  id: 'lock-01',
  roomId: 'room-101',
  roomNumber: '101',
  deviceCode: 'TTLOCK-RM101',
  provider: 'MockVirtual',
  batteryPercent: 18,
  isOnline: true
};

const ACCESS_LOGS_FIXTURE: SmartLockAccessLogDto[] = [
  {
    id: 'log-1',
    roomId: 'room-101',
    action: 'Regenerated',
    maskedPin: '****70',
    actorName: 'Lễ tân Ca Sáng',
    createdAtUtc: '2026-12-05T08:30:00Z'
  },
  {
    id: 'log-2',
    roomId: 'room-101',
    action: 'TestConnection',
    maskedPin: '******',
    actorName: 'Quản lý',
    createdAtUtc: '2026-12-05T08:45:00Z'
  }
];

const TEST_RESULT_FIXTURE: SmartLockTestResultDto = {
  roomId: 'room-101',
  deviceCode: 'TTLOCK-RM101',
  isReachable: true,
  isSimulated: true,
  latencyMs: 12,
  message: 'Kết nối mô phỏng MockVirtual phản hồi thành công.',
  testedAtUtc: '2026-12-05T08:45:00Z'
};

describe('SmartLockDrawerComponent (UI Prototype — Presentational)', () => {
  const createComponent = async (): Promise<ComponentFixture<SmartLockDrawerComponent>> => {
    await TestBed.configureTestingModule({
      imports: [SmartLockDrawerComponent]
    }).compileComponents();
    const fixture = TestBed.createComponent(SmartLockDrawerComponent);
    fixture.componentRef.setInput('roomId', 'room-101');
    fixture.componentRef.setInput('roomNumber', '101');
    return fixture;
  };

  it('renders unassigned state, validates DeviceCode & BatteryPercent, and emits upsertRequested', async () => {
    const fixture = await createComponent();
    const upserts: UpsertSmartLockDeviceRequest[] = [];
    fixture.componentInstance.upsertRequested.subscribe((req) => upserts.push(req));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="smart-lock-prototype-banner"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="sl-status-badge"]').textContent).toContain('Chưa gán');

    fixture.componentInstance.deviceCode.set('AB');
    fixture.detectChanges();
    expect(fixture.componentInstance.validationError()).toContain('DeviceCode');

    fixture.componentInstance.deviceCode.set('TTLOCK-RM101');
    fixture.componentInstance.onBatteryChange(120);
    fixture.detectChanges();
    expect(fixture.componentInstance.validationError()).toContain('0 đến 100');

    fixture.componentInstance.onBatteryChange(88);
    fixture.detectChanges();
    fixture.componentInstance.submitUpsert();
    expect(upserts).toEqual([
      {
        roomId: 'room-101',
        deviceCode: 'TTLOCK-RM101',
        provider: 'MockVirtual',
        batteryPercent: 88,
        isOnline: true
      }
    ]);
  });

  it('renders low-battery warning, SIMULATED test badge, MaskedPin-only logs, and sanitizes raw PINs', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('device', DEVICE_FIXTURE);
    fixture.componentRef.setInput('accessLogs', [
      ...ACCESS_LOGS_FIXTURE,
      {
        id: 'log-3',
        roomId: 'room-101',
        action: 'Issued',
        maskedPin: '588770', // Verify defense-in-depth masking if raw PIN ever reached UI
        actorName: 'System',
        createdAtUtc: '2026-12-05T08:00:00Z'
      }
    ]);
    fixture.componentRef.setInput('lastTestResult', TEST_RESULT_FIXTURE);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="sl-low-battery-badge"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="sl-simulated-badge"]').textContent).toContain('SIMULATED');

    const tableText: string = fixture.nativeElement.querySelector('[data-testid="sl-access-log-table"]').textContent;
    expect(tableText).toContain('****70');
    expect(tableText).not.toContain('588770');
  });

  it('pages by room, searches only the event and actor, and never matches a PIN', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('device', DEVICE_FIXTURE);
    fixture.componentRef.setInput('accessLogs', Array.from({ length: 12 }, (_, index) => ({
      id: String(index), roomId: 'room-101', action: 'Regenerated', maskedPin: '****54',
      actorName: index === 11 ? 'Đỗ An' : 'Hà', createdAtUtc: new Date(2026, 0, index + 1).toISOString()
    })));
    fixture.detectChanges();
    const { events } = fixture.componentInstance;
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('tbody tr')).toHaveLength(10);
    events.page.set(2);
    expect(events.rows()).toHaveLength(2);
    events.search.set('do an');
    expect(events.current()).toBe(1);
    expect(events.rows().map(item => item.id)).toEqual(['11']);
    events.search.set('54');
    expect(events.count()).toBe(0);
    events.search.set('');
    events.setSort('time', 'desc');
    expect(events.rows()[0].id).toBe('11');
    events.search.set('regenerated');
    fixture.componentRef.setInput('roomId', 'room-102');
    fixture.componentRef.setInput('accessLogs', []);
    fixture.detectChanges();
    expect(events.search()).toBe('');
    expect(events.sortBy()).toBeNull();
    expect(element.querySelector('[data-testid="sl-access-log-table"]')).toBeNull();
  });

  it('blocks controls when canManage is false', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('canManage', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="sl-no-permission"]')).not.toBeNull();
  });

  it('handles offline status, prevents double-trigger during testingConnection, and displays testErrorMessage', async () => {
    const fixture = await createComponent();
    const triggered: string[] = [];
    fixture.componentInstance.testConnectionRequested.subscribe((id) => triggered.push(id));

    fixture.componentRef.setInput('device', { ...DEVICE_FIXTURE, isOnline: false, batteryPercent: 65 });
    fixture.componentRef.setInput('testingConnection', true);
    fixture.componentRef.setInput('testErrorMessage', 'Thiết bị đang ngoại tuyến (Offline).');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="sl-status-badge"]').textContent).toContain('Offline');
    expect(fixture.nativeElement.querySelector('[data-testid="sl-low-battery-badge"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="sl-test-error"]').textContent).toContain('Offline');

    fixture.componentInstance.triggerTest();
    expect(triggered.length).toBe(0);

    fixture.componentRef.setInput('testingConnection', false);
    fixture.detectChanges();
    fixture.componentInstance.triggerTest();
    expect(triggered).toEqual(['room-101']);
  });
});
