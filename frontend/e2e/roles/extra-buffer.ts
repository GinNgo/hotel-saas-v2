import { expect, test, type APIResponse, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import {
  RentalType,
  type CreateReservationRequest,
  type ReservationDetailDto,
  type RoomAvailabilityDto,
} from '../../src/app/core/models/reservation.model';
import { activeSessionItem, allowMutation, buildWalkInSchedule, fixture, token } from '../support';
import { detailShot, probe, roleStep } from './evidence';

type Stay = { id: string; code: string; room: string };
type RunTurnover = (beforeCleaning: () => Promise<void>) => Promise<void>;
const caseId = 'UAT-HK-07';

async function tryDirtyRoom(page: Page, booking: ReservationDetailDto) {
  await page.goto('/reservations');
  await page.locator('#reservationSearchInput').fill(booking.confirmationCode);
  const row = page.locator('tbody tr').filter({
    has: page.getByText(booking.confirmationCode, { exact: true }),
  });
  await expect(row).toContainText(booking.guestEmail);
  await expect(row).toContainText('Đã xác nhận');
  await row.getByRole('button', { name: /Nhận phòng/i }).click();
  await page.getByRole('checkbox', { name: /đối chiếu trực tiếp giấy tờ tùy thân/i }).check();
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' &&
        new URL(r.url()).pathname === '/api/reservations/' + booking.id + '/check-in',
    ),
    page.getByRole('button', { name: 'Xác nhận nhận phòng' }).click(),
  ]);
  expect(response.status()).toBe(409);
  expect(await response.json()).toMatchObject({
    errorCode: 'ERR_ROOM_NOT_CLEAN',
    message: expect.stringContaining('Dirty'),
  });
  await expect(
    page.getByText(/Cần hoàn thành dọn phòng trước khi nhận phòng/i).first(),
  ).toBeVisible();
  await expect(row).toContainText('Đã xác nhận');
  await detailShot(page, caseId);
}

// A checked-out stay is no longer blocking. Create one unpaid reservation on that same room
// while dirty, then use its actual end time as the anchor once housekeeping has completed.
export async function verifyTurnoverBuffer(page: Page, stay: Stay, runTurnover: RunTurnover) {
  await roleStep(page, caseId, async () => {
    allowMutation();
    const propertyId = fixture('E2E_PROPERTY_ID');
    expect(await activeSessionItem(page, 'hotel_saas_active_property_id')).toBe(propertyId);
    expect(stay.room).toBe(fixture('E2E_ROOM_NUMBER'));
    const headers = { Authorization: 'Bearer ' + (await token(page)), 'X-Property-Id': propertyId };
    const options = { headers, params: { propertyId }, maxRedirects: 0 };
    const root = '/api/reservations';
    const guestEmail = 'baotram.' + randomUUID() + '@example.test';
    const log: Record<string, string | boolean | number> = { room: stay.room };
    const checked = async <T>(
      response: APIResponse,
      method: 'GET' | 'POST' = 'GET',
    ): Promise<T> => {
      probe(page, response, method);
      expect(response.status()).toBe(method === 'POST' ? 201 : 200);
      return response.json();
    };
    const read = async (id: string) =>
      checked<ReservationDetailDto>(await page.request.get(root + '/' + id, options));
    let booking: ReservationDetailDto | undefined;
    let dirtyError: unknown;

    async function beforeCleaning() {
      expect(booking).toBeUndefined();
      const previous = await read(stay.id);
      expect(previous).toMatchObject({
        id: stay.id,
        propertyId,
        confirmationCode: stay.code,
        roomNumber: stay.room,
        status: 'CheckedOut',
        guestEmail: expect.stringMatching(/@example\.test$/i),
      });
      const roomId = previous.roomId;
      const room = await checked<{ status: string }>(
        await page.request.get('/api/rooms/' + roomId, { headers, maxRedirects: 0 }),
      );
      expect(room).toMatchObject({ propertyId, roomNumber: stay.room, status: 'Dirty' });
      const schedule = buildWalkInSchedule();
      const data: CreateReservationRequest = {
        propertyId,
        roomId,
        rentalType: RentalType.Overnight,
        checkInDate: schedule.checkInDateIso,
        checkOutDate: schedule.checkOutDateIso,
        startAtUtc: schedule.startAtUtc,
        endAtUtc: schedule.endAtUtc,
        guestName: 'Trần Bảo Trâm',
        guestEmail,
        numberOfGuests: 1,
        immediateCheckIn: false,
        idempotencyKey: randomUUID(),
      };
      const created = await checked<ReservationDetailDto>(
        await page.request.post(root, { headers, data, maxRedirects: 0 }),
        'POST',
      );
      expect(created).toMatchObject({ propertyId, roomId, guestEmail, status: 'Confirmed' });
      expect(created.id).toMatch(/^[a-f0-9-]{36}$/i);
      booking = created;
      log['reservation'] = created.confirmationCode;
      await tryDirtyRoom(page, created);
      expect(await read(created.id)).toMatchObject({ status: 'Confirmed', roomId, guestEmail });
      log['dirtyCheckIn'] = '409 ERR_ROOM_NOT_CLEAN';
    }

    async function availability(anchor: ReservationDetailDto, gap: number) {
      const start = Date.parse(anchor.endAtUtc) + gap * 60_000;
      const params = {
        propertyId,
        roomTypeId: anchor.roomTypeId,
        rentalType: RentalType.Hourly,
        startAtUtc: new Date(start).toISOString(),
        endAtUtc: new Date(start + 60 * 60_000).toISOString(),
      };
      const rooms = await checked<RoomAvailabilityDto[]>(
        await page.request.get(root + '/availability', { ...options, params }),
      );
      const selected = rooms.filter((r) => r.roomId === anchor.roomId);
      expect(selected).toHaveLength(1);
      expect(selected[0]).toMatchObject({ roomNumber: stay.room, housekeepingStatus: 'Clean' });
      return selected[0];
    }

    async function cancelFixture(anchor: ReservationDetailDto) {
      const path = root + '/' + anchor.id;
      const preview = await checked<unknown>(
        await page.request.get(path + '/cancellation-preview', options),
      );
      expect(preview).toMatchObject({
        reservationId: anchor.id,
        confirmationCode: anchor.confirmationCode,
        status: 'Confirmed',
        canCancel: true,
        paidAmount: 0,
        hasPendingPayment: false,
        cancellationFee: 0,
        refundableAmount: 0,
      });
      const response = await page.request.post(path + '/cancel', {
        ...options,
        data: { reason: 'Hoàn thành kiểm tra khoảng đệm dọn phòng', initiatedByProperty: true },
      });
      probe(page, response, 'POST');
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({
        id: anchor.id,
        status: 'Cancelled',
        cancellationFee: 0,
        refundableAmount: 0,
      });
      log['cancelledWithoutCharge'] = true;
    }

    try {
      // Allow the board to complete the room even if the negative check fails.
      await runTurnover(async () => {
        try {
          await beforeCleaning();
        } catch (error) {
          dirtyError = error;
        }
      });
      if (!booking) throw dirtyError ?? new Error('Missing dirty-room check before cleaning');
      log['bufferMinutes'] = booking.appliedPolicies.bufferMinutes;
      log['anchorEndUtc'] = booking.endAtUtc;
      expect(booking.appliedPolicies.bufferMinutes).toBe(30);
      const at29 = await availability(booking, 29);
      const at30 = await availability(booking, 30);
      log['availableAt29'] = at29.isAvailable;
      log['availableAt30'] = at30.isAvailable;
      expect(at29.isAvailable).toBe(false);
      expect(at29.conflictReason).toContain('#' + booking.confirmationCode);
      expect(at29.conflictReason).toContain('30 phút');
      expect(at30.isAvailable).toBe(true);
      expect(at30.conflictReason).toBeFalsy();
      if (dirtyError) throw dirtyError;
    } finally {
      try {
        if (booking) await cancelFixture(booking);
      } finally {
        await test.info().attach('HK-07.json', {
          body: JSON.stringify(log),
          contentType: 'application/json',
        });
      }
    }
  });
}
