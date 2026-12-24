import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ReportService } from './report.service';

describe('ReportService downloads', () => {
  it('sends only the selected filters for each file format', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ReportService);
    const http = TestBed.inject(HttpTestingController);
    for (const [method, format] of [
      ['exportCsv', 'csv'], ['exportExcel', 'excel'], ['exportPdf', 'pdf']
    ] as const) {
      for (const type of ['type-a', 'type-b', undefined]) {
        service[method]('2026-12-01', '2026-12-25', 'branch', type).subscribe();
        const req = http.expectOne(r => r.url.endsWith('/reports/export-' + format));
        expect(req.request.responseType).toBe('blob');
        expect(req.request.params.get('roomTypeId')).toBe(type ?? null);
        expect(req.request.params.get('propertyId')).toBe('branch');
        expect(req.request.params.get('fromDate')).toBe('2026-12-01');
        expect(req.request.params.get('toDate')).toBe('2026-12-25');
        req.flush(new Blob());
      }
    }
    http.verify();
  });
});
