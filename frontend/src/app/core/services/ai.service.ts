import { streamChat } from './chat-stream';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  AiChatLocation,
  AiChatMessage,
  AiChatRequest,
  AiChatResponse,
  AiConciergeRequest,
  AiConciergeResponse,
  AiUsageStatusDto
} from '../models/ai.model';
import { AiSmartSearchResponseDto } from '../models/public-booking.model';
import { RoomTypeRateDto } from '../models/rate.model';

const CHAT_MESSAGE_LIMIT = 500;
const CHAT_HISTORY_LIMIT = 6;

/** Bounds a turn without leaving an unmatched high surrogate at the end. */
function limitChatContent(content: string): string {
  return content.trim().slice(0, CHAT_MESSAGE_LIMIT).replace(/[\uD800-\uDBFF]$/u, '');
}

export interface RoomTypePricingRecommendationDto {
  roomTypeId: string;
  roomTypeName: string;
  totalRooms: number;
  bookedRooms: number;
  occupancyRate: number;
  basePrice: number;
  recommendedPrice: number;
  surgeMultiplier: number;
  strategy: string;
  rationale: string;
}

export interface DynamicPricingSummaryDto {
  propertyId: string;
  propertyName: string;
  targetDate: string;
  overallOccupancyRate: number;
  marketDemandLevel: string;
  recommendations: RoomTypePricingRecommendationDto[];
  message?: string;
}

export interface ApplyDynamicPricingRequest {
  roomTypeId: string;
  nightlyPrice: number;
  propertyId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  firstHours?: number | null;
  firstHoursPrice?: number | null;
  additionalHourPrice?: number | null;
  currency?: string | null;
  changeReason?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/ai`;

  /**
   * Queries the AI Concierge for advice, natural language inquiries, and room recommendations.
   */
  askConcierge(message: string, propertySlug?: string): Observable<AiConciergeResponse> {
    const body: AiConciergeRequest = { message, propertySlug };
    return this.http.post<AiConciergeResponse | { data: AiConciergeResponse }>(`${this.apiUrl}/concierge`, body).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }

  /**
   * Sends the latest chat turn with up to six prior turns of at most 500 characters each.
   * @param message The guest's latest message.
   * @param history Prior turns in chronological order.
   * @param location Optional guest coordinates.
   * @param onText Receives the reply so far while streaming.
   * @returns The grounded reply. HTTP errors propagate so the caller can retry.
   */
  sendChatMessage(
    message: string,
    history: readonly AiChatMessage[] = [],
    location?: AiChatLocation,
    onText?: (text: string) => void
  ): Observable<AiChatResponse> {
    const body: AiChatRequest = {
      message: limitChatContent(message),
      messages: history.slice(-CHAT_HISTORY_LIMIT).map(({ role, content }) => ({
        role,
        content: limitChatContent(content)
      })),
      location
    };
    if (onText) return streamChat(this.http, this.apiUrl + '/chat', body, onText);
    return this.http.post<AiChatResponse | { data: AiChatResponse }>(`${this.apiUrl}/chat`, body).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }

  /**
   * Queries AI Smart Search: parses natural language, searches verified properties,
   * and returns suggested smart filter chips with zero hallucinations.
   */
  smartSearch(query: string, userLatitude?: number | null, userLongitude?: number | null): Observable<AiSmartSearchResponseDto> {
    const body = { query, userLatitude, userLongitude };
    return this.http.post<AiSmartSearchResponseDto | { data: AiSmartSearchResponseDto }>(`${this.apiUrl}/smart-search`, body).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }

  /**
   * Checks current tenant AI consumption and remaining monthly quota.
   */
  getUsageStatus(): Observable<AiUsageStatusDto> {
    return this.http.get<AiUsageStatusDto | { data: AiUsageStatusDto }>(`${this.apiUrl}/usage-status`).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }

  /**
   * Fetches AI Dynamic Pricing recommendations for a property and target date.
   */
  getDynamicPricingRecommendations(
    propertyId?: string | null,
    date?: string | null
  ): Observable<DynamicPricingSummaryDto> {
    let params = new HttpParams();
    if (propertyId && propertyId.trim().length > 0) {
      params = params.set('propertyId', propertyId.trim());
    }
    if (date && date.trim().length > 0) {
      params = params.set('date', date.trim());
    }

    return this.http.get<DynamicPricingSummaryDto | { data: DynamicPricingSummaryDto }>(
      `${this.apiUrl}/dynamic-pricing/recommendations`,
      { params }
    ).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }

  /**
   * Applies an AI Dynamic Pricing recommendation to create or interval-split a rate schedule.
   */
  applyDynamicPricing(request: ApplyDynamicPricingRequest): Observable<RoomTypeRateDto> {
    return this.http.post<RoomTypeRateDto | { data: RoomTypeRateDto }>(
      `${this.apiUrl}/dynamic-pricing/apply`,
      request
    ).pipe(
      map(res => ('data' in res ? res.data : res))
    );
  }
}
