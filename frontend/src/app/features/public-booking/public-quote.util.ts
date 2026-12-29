import type { PublicQuoteDto } from '../../core/models/public-booking.model';
import type { I18nService } from '../../core/i18n/i18n.service';
import type { publicStayInterval } from '../../core/models/public-stay-context';

export function cancellationLabel(
  interval: ReturnType<typeof publicStayInterval> | null,
  hours: number,
  i18n: I18nService
): string {
  if (!interval) {
    return i18n.pick(`Hủy miễn phí nếu báo sớm ít nhất ${hours} giờ`,
      `Free cancellation at least ${hours} hours before check-in`);
  }
  const deadline = new Date(Date.parse(interval.startAtUtc) - hours * 3600000);
  // The paid cancellation cutoff is inclusive. Unpaid holds have a separate policy.
  if (Date.now() > deadline.getTime()) {
    return i18n.pick('Đã qua hạn hủy miễn phí cho đơn đã thanh toán', 'Free cancellation has ended for paid bookings');
  }
  const time = deadline.toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const date = deadline.toLocaleDateString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' });
  return i18n.pick(`Hủy miễn phí đến ${time} ngày ${date}`, `Free cancellation until ${time} on ${date}`);
}

// Preserve a real zero (for example a fully discounted stay). Missing prices must be retried.
export function hasQuoteTotal(quote: PublicQuoteDto | null | undefined): quote is PublicQuoteDto {
  return !!quote && Number.isFinite(quote.totalAmount) && quote.totalAmount >= 0;
}
