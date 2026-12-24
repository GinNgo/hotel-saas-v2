import type { ContractBillingCycle } from '../models/admin-contract.model';
import type { PlanDiscounts } from '../models/admin-plan.model';

export const contractMonths: Record<ContractBillingCycle, number> = {
  Monthly: 1, Quarterly: 3, SemiAnnual: 6, Annual: 12, Biennial: 24, Triennial: 36
};

export const discountFields = {
  Quarterly: 'quarterlyDiscountPercent',
  SemiAnnual: 'semiAnnualDiscountPercent',
  Biennial: 'biennialDiscountPercent',
  Triennial: 'triennialDiscountPercent'
} as const;

export function planDiscounts(plan?: Partial<PlanDiscounts>): PlanDiscounts {
  return {
    quarterlyDiscountPercent: plan?.quarterlyDiscountPercent ?? 5,
    semiAnnualDiscountPercent: plan?.semiAnnualDiscountPercent ?? 10,
    biennialDiscountPercent: plan?.biennialDiscountPercent ?? 25,
    triennialDiscountPercent: plan?.triennialDiscountPercent ?? 30
  };
}

export function termPrice(monthly: number, months: number, discount: number): number {
  // Calculate with integer basis points so a half đồng always rounds up.
  return Math.round(monthly * months * (10000 - Math.round(discount * 100)) / 10000);
}
