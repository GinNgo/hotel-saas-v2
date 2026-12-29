import { ListQueryService, DEFAULT_PAGE_SIZE } from './list-query.service';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { SKIP_OVERLAY_HEADER } from './loading-overlay.utils';
import { ApiResponse } from '../models/api-response.model';
import {
  GetPmsReviewsFilter,
  PmsGuestReviewItemDto,
  PmsReviewsPagedResultDto,
  PmsReviewsSummaryDto,
  ReplyGuestReviewRequest,
  ToggleReviewVisibilityRequest
} from '../models/review.model';

const EMPTY_SUMMARY: PmsReviewsSummaryDto = {
  averageRating: 0,
  totalCount: 0,
  publishedCount: 0,
  hiddenCount: 0,
  unansweredCount: 0,
  repliedCount: 0,
  cleanlinessAverage: 0,
  locationAverage: 0,
  serviceAverage: 0,
  valueAverage: 0,
  ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
};

const EMPTY_RESULT: PmsReviewsPagedResultDto = {
  items: [],
  totalCount: 0,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
  summary: EMPTY_SUMMARY
};

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/reviews`;

  getReviews(filter?: GetPmsReviewsFilter): Observable<PmsReviewsPagedResultDto> {
    let params = ListQueryService.params(filter);

    if (filter?.propertyId) {
      params = params.set('propertyId', filter.propertyId);
    }
    if (filter?.rating !== undefined && filter?.rating !== null) {
      params = params.set('rating', filter.rating.toString());
    }
    if (filter?.hasReply !== undefined && filter?.hasReply !== null) {
      params = params.set('hasReply', String(filter.hasReply));
    }
    if (filter?.isPublished !== undefined && filter?.isPublished !== null) {
      params = params.set('isPublished', String(filter.isPublished));
    }

    return this.http
      .get<ApiResponse<PmsReviewsPagedResultDto>>(this.apiUrl, { params })
      .pipe(map(res => res.data ?? EMPTY_RESULT));
  }

  getPhoto(photoId: string, thumbnail = false): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/photos/${encodeURIComponent(photoId)}`, {
      responseType: 'blob',
      headers: { [SKIP_OVERLAY_HEADER]: 'true' },
      params: thumbnail ? { thumbnail: true } : {}
    });
  }

  replyReview(reviewId: string, reply: string): Observable<PmsGuestReviewItemDto> {
    const body: ReplyGuestReviewRequest = { reply };
    return this.http
      .post<ApiResponse<PmsGuestReviewItemDto>>(`${this.apiUrl}/${encodeURIComponent(reviewId)}/reply`, body)
      .pipe(map(res => res.data!));
  }

  toggleVisibility(reviewId: string, isPublished: boolean): Observable<PmsGuestReviewItemDto> {
    const body: ToggleReviewVisibilityRequest = { isPublished };
    return this.http
      .patch<ApiResponse<PmsGuestReviewItemDto>>(`${this.apiUrl}/${encodeURIComponent(reviewId)}/visibility`, body)
      .pipe(map(res => res.data!));
  }
}
