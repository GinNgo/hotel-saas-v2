import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of, throwError } from 'rxjs';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { PropertyArchiveService } from '../../core/services/property-archive.service';
import { ArchivePropertyComponent } from './archive-property.component';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node
  });
}

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch { /* Test environment already initialized. */ }

describe('Ngừng hoạt động chi nhánh', () => {
  afterEach(() => TestBed.resetTestingModule());

  function setup({ role = 'Owner', selected = false, allowed = true, code = 'B02', status = 1 } = {}) {
    const archive = vi.fn().mockReturnValue(of({ success: true }));
    const alerts = { confirmDelete: vi.fn().mockResolvedValue(true), toastSuccess: vi.fn(), toastError: vi.fn() };
    const auth = {
      activeStaffRole: role, isTenantWide: true, currentUser: { globalRole: 'TenantStaff' },
      activePropertyId: () => selected ? 'another-branch' : null,
      hasPermission: (resource: string, bit: number) => allowed && resource === 'PROPERTIES' && bit === 8
    };
    TestBed.configureTestingModule({
      imports: [ArchivePropertyComponent],
      providers: [
        { provide: AlertService, useValue: alerts },
        { provide: AuthService, useValue: auth },
        { provide: PropertyArchiveService, useValue: { archive } }
      ]
    });
    const fixture = TestBed.createComponent(ArchivePropertyComponent);
    // Vitest uses TypeScript without the Angular input transform for signal inputs.
    const branch = { id: 'branch-id', name: 'Quận 3', code, status };
    Object.defineProperty(fixture.componentInstance, 'property', { value: () => branch });
    const archived = vi.fn();
    fixture.componentInstance.archived.subscribe(archived);
    fixture.detectChanges();
    return { archive, alerts, archived, button: fixture.nativeElement.querySelector('button') as HTMLButtonElement };
  }

  it.each([{ role: 'Manager' }, { selected: true }, { allowed: false }, { code: 'MAIN' }, { status: 0 }])(
    'Ẩn nút khi không đủ điều kiện %o', options => {
      expect(setup(options).button).toBeNull();
    }
  );

  it('Hủy xác nhận không gửi yêu cầu', async () => {
    const { button, alerts, archive } = setup();
    alerts.confirmDelete.mockResolvedValue(false);
    button.click();
    await Promise.resolve();
    expect(alerts.confirmDelete.mock.calls[0][0].text).toContain('vẫn tính vào hạn mức');
    expect(archive).not.toHaveBeenCalled();
  });

  it('Chỉ gửi một lần và tải lại danh sách khi thành công', async () => {
    const { button, archive, archived } = setup();
    button.click();
    button.click();
    await vi.waitFor(() => expect(archived).toHaveBeenCalledTimes(1));
    expect(archive).toHaveBeenCalledExactlyOnceWith('branch-id');
  });

  it('Giữ trạng thái khi còn giao dịch', async () => {
    const { button, archive, archived, alerts } = setup();
    archive.mockReturnValue(throwError(() => ({ error: { message: 'Còn khoản hoàn tiền.' } })));
    button.click();
    await vi.waitFor(() => expect(alerts.toastError).toHaveBeenCalledWith('Còn khoản hoàn tiền.', expect.any(String)));
    expect(archived).not.toHaveBeenCalled();
  });
});
