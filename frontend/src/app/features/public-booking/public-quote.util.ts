import type { PublicQuoteDto } from '../../core/models/public-booking.model';

// Preserve a real zero (for example a fully discounted stay). Missing prices must be retried.
export function hasQuoteTotal(quote: PublicQuoteDto | null | undefined): quote is PublicQuoteDto {
  return !!quote && Number.isFinite(quote.totalAmount) && quote.totalAmount >= 0;
}
