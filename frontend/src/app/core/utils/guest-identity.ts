import type { I18nService } from '../i18n/i18n.service';
import type { GuestLoyaltyMembershipDto } from '../models/guest-account.model';

/** A phone login can carry a generated "Khách 1234" name, even in an older session token. */
export function guestDisplayName(raw?: string | null): string {
  const name = (raw ?? '').trim().replace(/\s+/g, ' ')
    .replace(/\s*\(\s*\+?[\d .-]+\s*\)$/, '').trim();
  if (!name || /@phone\.hotelsaas\.local$/i.test(name)) return '';
  if (/^(?:(?:khách(?: hàng)?|guest)\s*)?[\d\s+().-]+$/iu.test(name)) return '';
  return name.replace(/\s+\+?\d[\d .-]{6,}\d$/, '').trim();
}

export function guestInitials(name: string): string {
  const parts = guestDisplayName(name).split(' ').filter(part => /\p{L}/u.test(part));
  if (!parts.length) return '';
  const letters = (part: string) => part.normalize('NFC').match(/\p{L}/gu) ?? [];
  const first = letters(parts[0]);
  const second = parts.length > 1 ? letters(parts[parts.length - 1])[0] : first[1];
  return (first[0] + (second ?? '')).toUpperCase();
}

export const loyaltyTiers = ['Silver', 'Gold', 'Diamond'] as const;
export type LoyaltyTier = (typeof loyaltyTiers)[number];

export function guestTierLabel(tier: LoyaltyTier, i18n: I18nService): string {
  return i18n.pick({ Silver: 'Bạc', Gold: 'Vàng', Diamond: 'Kim Cương' }[tier], tier);
}

/** Display only. The API evaluates benefits separately for each hotel brand. */
export function highestGuestTier(memberships?: readonly Pick<GuestLoyaltyMembershipDto, 'tier'>[] | null): LoyaltyTier | null {
  return [...loyaltyTiers].reverse().find(tier => memberships?.some(m => m.tier === tier)) ?? null;
}
