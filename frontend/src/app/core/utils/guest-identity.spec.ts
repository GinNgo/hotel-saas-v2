import { describe, expect, it } from 'vitest';
import { guestDisplayName, guestInitials, highestGuestTier } from './guest-identity';

describe('Guest profile names and VIP tiers', () => {
  it('keeps phone digits out of names and initials', () => {
    for (const value of ['Khách 9888', ' Guest 1234 ', '+84 912 345 678', '0901234567', 'phone_0901@phone.hotelsaas.local']) {
      expect(guestDisplayName(value)).toBe('');
      expect(guestInitials(value)).toBe('');
    }
    expect(guestDisplayName(' Nguyễn  Tú (+84912345678)')).toBe('Nguyễn Tú');
    expect(guestInitials('Đào Ngọc Ánh')).toBe('ĐÁ');
    expect(guestInitials('Lê')).toBe('LÊ');
  });
  it('selects a real tier independently from membership order, ignoring unknown values', () => {
    expect(highestGuestTier()).toBeNull();
    expect(highestGuestTier([{ tier: 'unknown' }])).toBeNull();
    expect(highestGuestTier([{ tier: 'Silver' }])).toBe('Silver');
    expect(highestGuestTier([{ tier: 'Gold' }, { tier: 'Silver' }])).toBe('Gold');
    expect(highestGuestTier([{ tier: 'Silver' }, { tier: 'Diamond' }, { tier: 'Gold' }])).toBe('Diamond');
  });
});
