import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CatalogInput {
  code: string;
  name: string;
  unit: string;
  category: string;
  unitPrice: number;
  unitCost: number | null;
  imageUrl: string | null;
  isActive: boolean;
  trackStock: boolean;
}

export interface ServiceCatalogItem extends CatalogInput {
  id: string;
  stockQuantity: number;
  version: string;
  updatedAtUtc: string;
}

export interface ServiceSale {
  code: string;
  name: string;
  quantity: number;
  revenue: number;
  cost: number | null;
  grossProfit: number | null;
}

export interface StockMovement {
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  createdAtUtc: string;
}

interface ResponseData<T> { data: T }

@Injectable({ providedIn: 'root' })
export class ServiceCatalogService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/service-catalog';

  list(includeInactive = false): Observable<ServiceCatalogItem[]> {
    return this.http.get<ResponseData<ServiceCatalogItem[]>>(this.url, {
      params: { includeInactive }
    }).pipe(map(response => response.data));
  }

  save(input: CatalogInput, item?: ServiceCatalogItem) {
    const request = item
      ? this.http.put<ResponseData<ServiceCatalogItem>>(this.url + '/' + item.id, { ...input, version: item.version })
      : this.http.post<ResponseData<ServiceCatalogItem>>(this.url, input);
    return request.pipe(map(response => response.data));
  }

  sales(from: string, to: string): Observable<ServiceSale[]> {
    return this.http.get<ResponseData<ServiceSale[]>>(this.url + '/sales', { params: { from, to } })
      .pipe(map(response => response.data));
  }

  history(id: string) {
    return this.http.get<ResponseData<StockMovement[]>>(this.url + '/' + id + '/stock')
      .pipe(map(response => response.data));
  }

  adjust(item: ServiceCatalogItem, quantityDelta: number, reason: string) {
    return this.http.post<ResponseData<ServiceCatalogItem>>(this.url + '/' + item.id + '/stock', {
      quantityDelta, reason, version: item.version
    }).pipe(map(response => response.data));
  }
}
