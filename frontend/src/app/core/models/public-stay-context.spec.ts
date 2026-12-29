import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicPropertyDto } from './public-booking.model';
import {
  isElapsedHourlySlot,
  publicStayInterval,
  readPublicStay,
  resolveNextValidHourlySlot,
} from './public-stay-context';

describe('Public stay contract', () => {
  afterEach(() => vi.useRealTimers());
  const property = {
    allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
    checkInTime: '14:00:00',
    checkOutTime: '12:00:00',
  } as PublicPropertyDto;

  function params() {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-18T00:00:00Z'));
    return { checkInDate: '2026-10-20', checkOutDate: '2026-10-22', guests: '4' };
  }

  it('uses Vietnam property hours and preserves a multi-night stay', () => {
    expect(publicStayInterval(readPublicStay(params()), property)).toEqual({
      rentalType: 3,
      startAtUtc: '2026-10-20T07:00:00.000Z',
      endAtUtc: '2026-10-22T05:00:00.000Z',
      checkInDate: '2026-10-20',
      checkOutDate: '2026-10-22',
    });
  });

  it.each(['Daily', 'Overnight'])('advances an implicit %s stay when the five-minute lead crosses midnight in Vietnam', rentalType => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T23:55:00+07:00'));
    const stay = readPublicStay({ rentalType });
    expect(stay.checkInDate).toBe('2027-01-01');
    expect(stay.checkOutDate).toBe('2027-01-02');
    expect(publicStayInterval(stay, property).startAtUtc).toBe(
      rentalType === 'Daily' ? '2027-01-01T07:00:00.000Z' : '2027-01-01T14:00:00.000Z'
    );
  });

  it('keeps the last eligible same-day arrival before the Vietnam midnight cutoff', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T23:54:59+07:00'));
    const stay = readPublicStay({});
    expect(stay.checkInDate).toBe('2026-12-29');
    expect(publicStayInterval(stay, property).startAtUtc).toBe('2026-12-29T16:59:59.000Z');
  });

  it('keeps explicit dates at 23:58 and rejects an expired arrival instead of silently moving it', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T23:58:00+07:00'));
    expect(readPublicStay({}).checkInDate).toBe('2026-12-30');
    const explicit = readPublicStay({ checkInDate: '2026-12-29', checkOutDate: '2026-12-30' });
    expect(explicit.checkInDate).toBe('2026-12-29');
    expect(() => publicStayInterval(explicit, property)).toThrow(/đã qua/);
    expect(readPublicStay({ checkInDate: '2027-02-12' }).checkInDate).toBe('2027-02-12');
  });

  it('normalizes legacy hours and crosses midnight correctly', () => {
    const stay = readPublicStay({ ...params(), rentalType: 'Hourly', hours: '4', checkInTime: '23:00' });
    expect(stay.guests).toBe(4);
    expect(publicStayInterval(stay, property).endAtUtc).toBe('2026-10-20T20:00:00.000Z');
  });

  it('rejects invalid dates, occupancy and unsupported modes', () => {
    expect(() => readPublicStay({ ...params(), checkInDate: '2026-02-30' })).toThrow();
    expect(() => readPublicStay({ ...params(), guests: 0 })).toThrow();
    expect(() =>
      publicStayInterval(readPublicStay(params()), { ...property, allowedRentalTypes: ['Hourly'] })
    ).toThrow();
  });

  it('snaps same-day afternoon 16:30 Hourly defaults to 17:00, auto-shifts stale same-day Hourly start, and rolls past 22:45 to tomorrow 08:00 (F1)', () => {
    vi.useFakeTimers();
    // 16:30 Vietnam time (09:30 UTC) on 2026-10-18
    vi.setSystemTime(new Date('2026-10-18T16:30:00+07:00'));

    expect(resolveNextValidHourlySlot()).toEqual({
      checkInDate: '2026-10-18',
      checkInTime: '17:00',
    });
    expect(isElapsedHourlySlot('2026-10-18', '14:00')).toBe(true);
    expect(isElapsedHourlySlot('2026-10-18', '16:00')).toBe(true);
    expect(isElapsedHourlySlot('2026-10-18', '17:00')).toBe(false);

    // Default readPublicStay without checkInTime snaps to 17:00 today
    const afternoonDefaultStay = readPublicStay({ rentalType: 'Hourly', durationHours: '2' });
    expect(afternoonDefaultStay.checkInDate).toBe('2026-10-18');
    expect(afternoonDefaultStay.checkInTime).toBe('17:00');
    expect(publicStayInterval(afternoonDefaultStay, property)).toEqual({
      rentalType: 1,
      startAtUtc: '2026-10-18T10:00:00.000Z',
      endAtUtc: '2026-10-18T12:00:00.000Z',
      checkInDate: '2026-10-18',
      checkOutDate: '2026-10-18',
    });

    // Stale 14:00 checkInTime on same-day Hourly auto-shifts to now + 15 min (16:45 VN = 09:45Z) instead of throwing
    const staleAfternoonStay = readPublicStay({
      rentalType: 'Hourly',
      checkInDate: '2026-10-18',
      checkOutDate: '2026-10-18',
      checkInTime: '14:00',
      durationHours: '2',
    });
    expect(publicStayInterval(staleAfternoonStay, property)).toEqual({
      rentalType: 1,
      startAtUtc: '2026-10-18T09:45:00.000Z',
      endAtUtc: '2026-10-18T11:45:00.000Z',
      checkInDate: '2026-10-18',
      checkOutDate: '2026-10-18',
    });

    // Early morning before 07:00 VN -> snaps to 07:00 today
    vi.setSystemTime(new Date('2026-10-18T06:10:00+07:00'));
    expect(resolveNextValidHourlySlot()).toEqual({
      checkInDate: '2026-10-18',
      checkInTime: '07:00',
    });

    // Late night past 22:45 VN -> rolls checkInDate to tomorrow at 08:00
    vi.setSystemTime(new Date('2026-10-18T22:50:00+07:00'));
    expect(resolveNextValidHourlySlot()).toEqual({
      checkInDate: '2026-10-19',
      checkInTime: '08:00',
    });
  });

  it('resolves ?stayMode=Hourly and ?mode=Hourly aliases case-insensitively (F17)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-18T09:00:00+07:00'));

    expect(readPublicStay({ stayMode: 'Hourly' }).rentalType).toBe('Hourly');
    expect(readPublicStay({ stayMode: 'hourly' }).rentalType).toBe('Hourly');
    expect(readPublicStay({ mode: 'Hourly' }).rentalType).toBe('Hourly');
    expect(readPublicStay({ mode: 'OVERNIGHT' }).rentalType).toBe('Overnight');
    expect(readPublicStay({ stayMode: 'daily' }).rentalType).toBe('Daily');
    expect(readPublicStay({ rentalType: '', stayMode: 'hourly' }).rentalType).toBe('Hourly');
    expect(() => readPublicStay({ stayMode: 'weekly' })).toThrow('Hình thức thuê không hợp lệ.');
  });

  it('computes Overnight stay intervals from overnightCheckInTime / overnightCheckOutTime with 21:00 -> 10:00 fallbacks (Run-13 F1)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-18T09:00:00+07:00'));

    const overnightStay = readPublicStay({
      rentalType: 'Overnight',
      checkInDate: '2026-10-20',
      checkOutDate: '2026-10-21',
      guests: '2',
    });

    // Fallback when overnightCheckInTime / overnightCheckOutTime are absent or null: 21:00 VN (14:00Z) -> 10:00 VN (03:00Z)
    expect(publicStayInterval(overnightStay, property)).toEqual({
      rentalType: 2,
      startAtUtc: '2026-10-20T14:00:00.000Z',
      endAtUtc: '2026-10-21T03:00:00.000Z',
      checkInDate: '2026-10-20',
      checkOutDate: '2026-10-21',
    });

    expect(
      publicStayInterval(overnightStay, {
        ...property,
        overnightCheckInTime: null,
        overnightCheckOutTime: '',
      })
    ).toEqual({
      rentalType: 2,
      startAtUtc: '2026-10-20T14:00:00.000Z',
      endAtUtc: '2026-10-21T03:00:00.000Z',
      checkInDate: '2026-10-20',
      checkOutDate: '2026-10-21',
    });

    // Explicit property overnight hours (HH:mm:ss)
    expect(
      publicStayInterval(overnightStay, {
        ...property,
        overnightCheckInTime: '22:00:00',
        overnightCheckOutTime: '09:30:00',
      })
    ).toEqual({
      rentalType: 2,
      startAtUtc: '2026-10-20T15:00:00.000Z',
      endAtUtc: '2026-10-21T02:30:00.000Z',
      checkInDate: '2026-10-20',
      checkOutDate: '2026-10-21',
    });

    // Same-night walk-in after 21:00 VN shifts start to now + 5 min while preserving 10:00 next-morning checkout
    vi.setSystemTime(new Date('2026-10-18T22:00:00+07:00'));
    const sameNightStay = readPublicStay({
      rentalType: 'Overnight',
      checkInDate: '2026-10-18',
      checkOutDate: '2026-10-19',
    });
    expect(publicStayInterval(sameNightStay, property)).toEqual({
      rentalType: 2,
      startAtUtc: '2026-10-18T15:05:00.000Z',
      endAtUtc: '2026-10-19T03:00:00.000Z',
      checkInDate: '2026-10-18',
      checkOutDate: '2026-10-19',
    });
  });
});
