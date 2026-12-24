export const billingCycles = [
  { id: 0, name: 'Monthly', months: 1 },
  { id: 2, name: 'Quarterly', months: 3 },
  { id: 3, name: 'SemiAnnual', months: 6 },
  { id: 1, name: 'Annual', months: 12 },
  { id: 4, name: 'Biennial', months: 24 },
  { id: 5, name: 'Triennial', months: 36 }
] as const;

export type BillingCycleId = typeof billingCycles[number]['id'];

export function billingCycleLabel(value: string | number | null | undefined): string {
  const key = String(value).trim().toLowerCase();
  const term = billingCycles.find(c => c.name.toLowerCase() === key || String(c.id) === key);
  return term ? `${term.months} tháng` : '—';
}
