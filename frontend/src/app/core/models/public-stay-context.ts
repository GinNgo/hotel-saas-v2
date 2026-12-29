import { PublicPropertyDto, RentalType } from './public-booking.model';

export interface PublicStayContext {
  rentalType: RentalType;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  durationHours: number;
  guests: number;
}

const VN_TZ = 'Asia/Ho_Chi_Minh';
const HOURLY_BUFFER_MS = 15 * 60 * 1000;
const SAME_DAY_BUFFER_MS = 5 * 60 * 1000;

export function formatVnIsoDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ }).format(date);
}

function addUtcDaysIso(isoDate: string, days: number): string {
  const next = new Date(`${isoDate}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/**
 * Resolves the next bookable hourly slot (`07:00`..`23:00`) in `Asia/Ho_Chi_Minh` timezone
 * with a 15-minute lead buffer:
 * - Past `22:45` Vietnam time (`now + 15 min > 23:00`): rolls `checkInDate` to tomorrow at `'08:00'`.
 * - Before `07:00` (`now + 15 min <= 07:00`): returns today at `'07:00'`.
 * - Otherwise snaps to the next integer hour slot (`'07:00'`..`'23:00'`) `>= now + 15 min`.
 */
export function resolveNextValidHourlySlot(now: Date = new Date()): {
  checkInDate: string;
  checkInTime: string;
} {
  const todayVn = formatVnIsoDate(now);
  const tomorrowVn = addUtcDaysIso(todayVn, 1);
  const targetMs = now.getTime() + HOURLY_BUFFER_MS;

  for (let hour = 7; hour <= 23; hour++) {
    const slot = `${String(hour).padStart(2, '0')}:00`;
    const slotMs = Date.parse(`${todayVn}T${slot}:00+07:00`);
    if (slotMs >= targetMs) {
      return { checkInDate: todayVn, checkInTime: slot };
    }
  }

  return { checkInDate: tomorrowVn, checkInTime: '08:00' };
}

/**
 * True when an hourly `HH:mm` slot on `checkInDate` (`Asia/Ho_Chi_Minh`) is already in the past
 * or within the 15-minute lead buffer (`slotStart < now + 15 min`).
 */
export function isElapsedHourlySlot(
  checkInDate: string,
  checkInTime: string,
  now: Date = new Date()
): boolean {
  const todayVn = formatVnIsoDate(now);
  if (!checkInDate || checkInDate > todayVn) return false;
  if (checkInDate < todayVn) return true;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(checkInTime)) return false;
  const slotMs = Date.parse(`${checkInDate}T${checkInTime}:00+07:00`);
  if (!Number.isFinite(slotMs)) return false;
  return slotMs < now.getTime() + HOURLY_BUFFER_MS;
}

export function readPublicStay(params: Record<string, unknown>): PublicStayContext {
  const now = new Date();
  const today = formatVnIsoDate(now);
  const pickNonEmpty = (val: unknown): unknown =>
    val != null && String(val).trim() !== '' ? val : undefined;
  const rawMode =
    pickNonEmpty(params['rentalType']) ??
    pickNonEmpty(params['stayMode']) ??
    pickNonEmpty(params['mode']) ??
    'Daily';
  const normalizedMode = String(rawMode).trim().toLowerCase();
  const rentalType: RentalType | null =
    normalizedMode === 'hourly'
      ? 'Hourly'
      : normalizedMode === 'overnight'
        ? 'Overnight'
        : normalizedMode === 'daily'
          ? 'Daily'
          : null;
  if (Number(params['roomsCount'] ?? 1) !== 1) throw new Error('Hiện mỗi lượt đặt hỗ trợ một phòng.');
  if (!rentalType) throw new Error('Hình thức thuê không hợp lệ.');

  const hasCheckInDate = params['checkInDate'] != null && String(params['checkInDate']).trim() !== '';
  const hasCheckOutDate = params['checkOutDate'] != null && String(params['checkOutDate']).trim() !== '';
  const hasCheckInTime = params['checkInTime'] != null && String(params['checkInTime']).trim() !== '';

  const nextHourly = rentalType === 'Hourly' && !hasCheckInTime ? resolveNextValidHourlySlot(now) : null;
  // A same-day arrival needs five minutes on the same Vietnam calendar day.
  // Only advance an implicit stay. Never move dates supplied by the guest.
  const defaultDate = rentalType !== 'Hourly' && !hasCheckInDate && !hasCheckOutDate
    ? formatVnIsoDate(new Date(now.getTime() + SAME_DAY_BUFFER_MS))
    : today;
  const resolvedCheckInDate = hasCheckInDate
    ? String(params['checkInDate'])
    : (nextHourly?.checkInDate ?? defaultDate);
  const defaultCheckOutBase = /^\d{4}-\d{2}-\d{2}$/.test(resolvedCheckInDate) ? resolvedCheckInDate : today;
  const resolvedCheckOutDate = hasCheckOutDate
    ? String(params['checkOutDate'])
    : rentalType === 'Hourly' && nextHourly
      ? resolvedCheckInDate
      : addUtcDaysIso(defaultCheckOutBase, 1);
  const resolvedCheckInTime = hasCheckInTime
    ? String(params['checkInTime'])
    : (nextHourly?.checkInTime ?? '14:00');

  const stay: PublicStayContext = {
    rentalType: rentalType as RentalType,
    checkInDate: resolvedCheckInDate,
    checkOutDate: resolvedCheckOutDate,
    checkInTime: resolvedCheckInTime,
    durationHours: Number(params['durationHours'] ?? params['hours'] ?? 2),
    guests: Number(params['guests'] ?? 2),
  };
  for (const date of [stay.checkInDate, stay.checkOutDate]) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('Ngày lưu trú không hợp lệ.');
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(stay.checkInTime)) throw new Error('Giờ nhận phòng không hợp lệ.');
  if (!Number.isInteger(stay.guests) || stay.guests < 1 || stay.guests > 20) throw new Error('Số khách phải từ 1 đến 20.');
  if (!Number.isInteger(stay.durationHours) || stay.durationHours < 1 || stay.durationHours > 24) throw new Error('Số giờ thuê không hợp lệ.');
  if (stay.rentalType !== 'Hourly' && stay.checkOutDate <= stay.checkInDate) throw new Error('Ngày trả phòng phải sau ngày nhận phòng.');
  if (stay.checkInDate < today) throw new Error('Ngày nhận phòng không được ở quá khứ.');
  return stay;
}

export type PublicStayPropertyTiming = Omit<
  PublicPropertyDto,
  'overnightCheckInTime' | 'overnightCheckOutTime'
> & {
  overnightCheckInTime?: string | null;
  overnightCheckOutTime?: string | null;
};

export function publicStayInterval(stay: PublicStayContext, property: PublicStayPropertyTiming) {
  const supported = property.allowedRentalTypes?.includes(stay.rentalType) ??
    (stay.rentalType === 'Hourly' ? property.allowHourlyBooking : stay.rentalType === 'Overnight' ? property.allowOvernightBooking : property.allowDailyBooking);
  if (!supported) throw new Error('Cơ sở không hỗ trợ hình thức thuê này.');
  const startClock =
    stay.rentalType === 'Hourly'
      ? stay.checkInTime
      : stay.rentalType === 'Overnight'
        ? (property.overnightCheckInTime?.trim().slice(0, 5) || '21:00')
        : property.checkInTime?.slice(0, 5);
  const endClock =
    stay.rentalType === 'Overnight'
      ? (property.overnightCheckOutTime?.trim().slice(0, 5) || '10:00')
      : property.checkOutTime?.slice(0, 5);
  if (!startClock || (stay.rentalType !== 'Hourly' && !endClock)) throw new Error('Cơ sở chưa công bố giờ nhận/trả phòng.');
  let start = new Date(`${stay.checkInDate}T${startClock}:00+07:00`);
  let end = stay.rentalType === 'Hourly'
    ? new Date(start.getTime() + stay.durationHours * 3600000)
    : new Date(`${stay.checkOutDate}T${endClock}:00+07:00`);
  const now = new Date();
  const todayVn = formatVnIsoDate(now);
  if (stay.rentalType === 'Hourly' && Number.isFinite(start.getTime()) && stay.checkInDate === todayVn && start <= now) {
    const shiftedStart = new Date(now.getTime() + HOURLY_BUFFER_MS);
    if (formatVnIsoDate(shiftedStart) === todayVn) {
      start = shiftedStart;
      end = new Date(start.getTime() + stay.durationHours * 3600000);
    }
  } else if (stay.rentalType !== 'Hourly' && Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && start <= now && now < end) {
    const immediateStart = new Date(now.getTime() + SAME_DAY_BUFFER_MS);
    const immediateDateVn = formatVnIsoDate(immediateStart);
    if (stay.checkInDate === todayVn && immediateDateVn === stay.checkInDate && immediateStart < end) {
      start = immediateStart;
    }
  }
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || start <= now) throw new Error('Khoảng thời gian lưu trú không hợp lệ hoặc đã qua.');
  return { rentalType: stay.rentalType === 'Hourly' ? 1 : stay.rentalType === 'Overnight' ? 2 : 3,
    startAtUtc: start.toISOString(), endAtUtc: end.toISOString(),
    checkInDate: stay.checkInDate, checkOutDate: stay.checkOutDate };
}
