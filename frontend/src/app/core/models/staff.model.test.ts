import { expect, it } from 'vitest';
import { parseStaffRole, staffRoleCounts, StaffRole } from './staff.model';

it('normalizes role values from the staff list for counters and badges', () => {
  expect(['Owner', 'manager', 'RECEPTIONIST', 'Housekeeper'].map(parseStaffRole))
    .toEqual([StaffRole.Owner, StaffRole.Manager, StaffRole.Receptionist, StaffRole.Housekeeper]);
  expect([1, '2', 3, '4'].map(parseStaffRole)).toEqual([1, 2, 3, 4]);
  expect(parseStaffRole('Unknown')).toBeUndefined();
});

it('keeps full filtered totals even when the selected page is empty', () => {
  const totals = { managers: 5, receptionists: 17, housekeepers: 22 };
  expect(staffRoleCounts([], totals)).toEqual(totals);
  expect(staffRoleCounts([])).toEqual({ managers: 0, receptionists: 0, housekeepers: 0 });
});
