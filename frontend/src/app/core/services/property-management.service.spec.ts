import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { PropertyManagementService } from './property-management.service';
import { TokenStorageService } from './token-storage.service';

describe('PropertyManagementService branch context', () => {
  it.each([null, 'old-property'])('creates for the tenant with selected property %s', async activeId => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: TokenStorageService,
          useValue: {
            sessionChangedInAnotherTab: () => false,
            getAccessToken: () => 'test-access',
            getActivePropertyId: () => activeId
          }
        }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(PropertyManagementService);
    const url = environment.apiUrl + '/properties';
    const body = {
      code: 'NEW', name: 'New branch', slug: 'new-branch',
      address: '12 Main', provinceCode: '79', propertyType: 1
    };

    const created = firstValueFrom(service.createProperty(body));
    const create = http.expectOne({ method: 'POST', url });
    expect(create.request.headers.get('Authorization')).toBe('Bearer test-access');
    expect(create.request.headers.has('X-Property-Id')).toBe(false);
    expect(create.request.body).toEqual(body);
    create.flush({ data: { id: 'new-property' } }, { status: 201, statusText: 'Created' });
    expect(await created).toEqual({ id: 'new-property' });

    const listing = firstValueFrom(service.getTenantProperties());
    const list = http.expectOne({ method: 'GET', url });
    expect(list.request.headers.get('X-Property-Id')).toBe(activeId);
    list.flush([]);
    await listing;

    const updated = firstValueFrom(service.updateProperty('old-property', body));
    const update = http.expectOne({ method: 'PUT', url: url + '/old-property' });
    expect(update.request.headers.get('X-Property-Id')).toBe(activeId);
    update.flush({});
    await updated;
    const publication = firstValueFrom(service.changePublication('old-property', 'submit'));
    const post = http.expectOne({ method: 'POST', url: url + '/old-property/publication' });
    expect(post.request.body).toEqual({ action: 'submit' });
    expect(post.request.headers.get('X-Property-Id')).toBe(activeId);
    post.flush({ success: true, data: { reviewStatus: 'Pending' } });
    await publication;
    http.verify();
  });
});
