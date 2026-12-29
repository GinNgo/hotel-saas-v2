import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../core/i18n';
import { GetPmsReviewsFilter, PmsReviewsPagedResultDto } from '../../core/models/review.model';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/auth.service';
import { PropertyManagementService } from '../../core/services/property-management.service';
import { ReviewService } from '../../core/services/review.service';
import { ReviewsPage } from './reviews.page';

describe('ReviewsPage rating states', () => {
  let fixture: ComponentFixture<ReviewsPage>;
  let host: HTMLElement;
  let responses: Subject<PmsReviewsPagedResultDto>;
  let empty: PmsReviewsPagedResultDto;
  const getReviews = vi.fn((_filter?: GetPmsReviewsFilter) => responses);
  const average = () => host.querySelector('app-stat-card .stat-value');

  beforeEach(() => {
    responses = new Subject<PmsReviewsPagedResultDto>();
    getReviews.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: {
          isTenantWide: false, activePropertyName: () => 'Hotel', hasPermission: () => false,
        } },
        { provide: ReviewService, useValue: { getReviews } },
        { provide: PropertyManagementService, useValue: {} },
        { provide: AlertService, useValue: {} },
      ],
    });
    TestBed.inject(I18nService).setLocale('vi');
    fixture = TestBed.createComponent(ReviewsPage);
    host = fixture.nativeElement;
    empty = {
      items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0,
      hasPreviousPage: false, hasNextPage: false, summary: fixture.componentInstance.summary(),
    };
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    TestBed.inject(I18nService).setLocale('vi');
  });

  it('only announces no reviews after an empty response and never shows zero stars', () => {
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    expect(host.querySelector('app-empty-state')).toBeNull();
    expect(average()).toBeNull();
    responses.next(empty);
    fixture.detectChanges();
    expect(host.querySelector('app-empty-state h3')?.textContent).toContain('Chưa có đánh giá');
    expect(host.textContent).not.toMatch(/0[.,]0/);
    expect(host.querySelector('[aria-pressed]')).toBeNull();

    TestBed.inject(I18nService).setLocale('en');
    fixture.detectChanges();
    expect(host.querySelector('app-empty-state h3')?.textContent).toContain('No reviews yet');
  });

  it('retains the property summary when filters match no reviews and allows clearing them', () => {
    fixture.componentInstance.onRatingSelectChange('1');
    responses.next({
      ...empty, summary: {
        ...empty.summary, totalCount: 2, averageRating: 4.5,
        cleanlinessAverage: 4.5, locationAverage: 5, serviceAverage: 4, valueAverage: 4,
        ratingDistribution: { 4: 1, 5: 1 },
      },
    });
    fixture.detectChanges();
    expect(average()?.textContent).toContain('4.5');
    expect(host.querySelector('app-empty-state h3')?.textContent).toContain('Không có đánh giá phù hợp');
    host.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    expect(fixture.componentInstance.selectedRating()).toBeNull();
    expect(getReviews).toHaveBeenLastCalledWith(expect.objectContaining({ rating: null }));
  });

  it('offers retry after a failed request without showing a rating or an empty result', () => {
    responses.error({ status: 500 });
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    expect(host.querySelector('app-empty-state')).toBeNull();
    expect(average()).toBeNull();
    responses = new Subject<PmsReviewsPagedResultDto>();
    host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    responses.next(empty);
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('app-empty-state')).not.toBeNull();
  });

  it('applies the draft search before paging and preserves explicit false filters and order', () => {
    const page = fixture.componentInstance;
    page.onReplyFilterChange('unanswered');
    page.onVisibilityFilterChange('hidden');
    page.onRatingSelectChange('2');
    page.list.setSort('rating', 'desc');
    page.searchKeyword.set('  Hoi An  ');
    page.onPageChange(4);
    expect(getReviews).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, rating: 2, hasReply: false, isPublished: false, search: 'Hoi An',
      sortBy: 'rating', sortDirection: 'desc',
    }));
    page.onPageChange(2);
    expect(getReviews).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    page.resetFilters();
    const last = getReviews.mock.calls.at(-1)![0];
    expect(last).toMatchObject({ page: 1, propertyId: null, rating: null, hasReply: null, isPublished: null });
    expect(last?.search).toBeUndefined();
  });

  it('uses the last valid page after the last matching review leaves a filter', () => {
    const page = fixture.componentInstance;
    page.onReplyFilterChange('unanswered');
    page.onPageChange(3);
    responses.next({ ...empty, page: 3, pageSize: 10, totalCount: 20 });
    expect(getReviews).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, hasReply: false }));
    expect(page.loading()).toBe(true);
    responses.next({ ...empty, page: 2, pageSize: 10 });
    expect(page.page()).toBe(1);
    expect(page.loading()).toBe(false);
  });
});
