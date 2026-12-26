import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadBlob } from './download-blob';

describe('downloadBlob', () => {
  const create = vi.fn();
  const revoke = vi.fn();

  beforeEach(() => {
    create.mockReset();
    revoke.mockReset();
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = create;
      static override revokeObjectURL = revoke;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('connects the named link for the click and releases it and the URL once', () => {
    const file = new Blob(['rows'], { type: 'text/csv' });
    create.mockReturnValue('blob:report');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.isConnected).toBe(true);
      expect(this.href).toBe('blob:report');
      expect(this.download).toBe('Báo cáo.csv');
      expect(revoke).not.toHaveBeenCalled();
    });

    downloadBlob(file, 'Báo cáo.csv');

    expect(create).toHaveBeenCalledWith(file);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[href="blob:report"]')).toBeNull();
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:report');
  });

  it('allows delayed cleanup for PDF receipts without retaining the DOM node', () => {
    vi.useFakeTimers();
    create.mockReturnValue('blob:receipt');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadBlob(new Blob(['pdf']), 'LuxeStay-123.pdf', 1000);
    expect(document.querySelector('a[href="blob:receipt"]')).toBeNull();
    vi.advanceTimersByTime(999);
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:receipt');
  });

  it('cleans up immediately if the browser refuses the click and reports the failure', () => {
    create.mockReturnValue('blob:failed');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { throw new Error('blocked'); });

    expect(() => downloadBlob(new Blob(['pdf']), 'invoice.pdf', 1000)).toThrow('blocked');
    expect(document.querySelector('a[href="blob:failed"]')).toBeNull();
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:failed');
  });
});
