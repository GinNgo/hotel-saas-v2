import { SupportCallback, SupportTicket } from '../../core/services/support-inbox.service';
import {
  BUSINESS_TIMEZONE_OFFSET_HOURS,
  formatBusinessDateTime,
  parseDateParts,
} from '../../core/utils/date-time.util';

export function toVietnamInput(instant: number) {
  return new Date(instant + BUSINESS_TIMEZONE_OFFSET_HOURS * 3600000).toISOString().slice(0, 16);
}

export function callbackWindow(start: string, end: string, now: number) {
  const parse = (input: string) =>
    /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(input) && parseDateParts(input.slice(0, 10))
      ? Date.parse(input + '+07:00')
      : NaN;
  const from = parse(start),
    to = parse(end);
  if (!(from > now && to - from >= 60_000 && to - from <= 86_400_000)) return null;
  return { startsAt: new Date(from).toISOString(), endsAt: new Date(to).toISOString() };
}

export function callbackLabel(callback: SupportCallback) {
  const start = formatBusinessDateTime(callback.startsAt),
    end = formatBusinessDateTime(callback.endsAt);
  return start + ' – ' + (start.slice(0, 10) === end.slice(0, 10) ? end.slice(11) : end);
}

export function canCallBack(callback: SupportCallback | null, now: number) {
  return (
    !!callback &&
    callback.status === 'Confirmed' &&
    Date.parse(callback.startsAt) <= now &&
    now < Date.parse(callback.endsAt)
  );
}

export function inCall(ticket: SupportTicket) {
  return ticket.call?.status === 'Active' || ticket.call?.status === 'Ringing';
}

export function ticketNumber(ticket: SupportTicket) {
  return '#' + ticket.id.slice(0, 8).toUpperCase();
}
