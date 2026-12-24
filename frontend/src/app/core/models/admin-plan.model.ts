export interface PlanDiscounts {
  quarterlyDiscountPercent: number;
  semiAnnualDiscountPercent: number;
  biennialDiscountPercent: number;
  triennialDiscountPercent: number;
}

export interface AdminSubscriptionPlanDto extends Partial<PlanDiscounts> {
  id: string;
  code: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description?: string;
  maxRooms: number;
  maxProperties: number;
  maxStaff: number;
  featuresJson?: string;
  features: string[];
  isPopular: boolean;
  sortOrder: number;
  hasVnPay: boolean;
  hasAdvancedReports: boolean;
  isActive: boolean;
  activeTenantsCount?: number;
  estimatedMonthlyRevenue?: number;
  createdAtUtc?: string;
}

export interface CreateSubscriptionPlanRequest extends Partial<PlanDiscounts> {
  code: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description?: string;
  maxRooms: number;
  maxProperties: number;
  maxStaff: number;
  features: string[];
  isPopular: boolean;
  sortOrder: number;
  hasVnPay: boolean;
  hasAdvancedReports: boolean;
  isActive: boolean;
}

export interface UpdateSubscriptionPlanRequest extends Partial<PlanDiscounts> {
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description?: string;
  maxRooms: number;
  maxProperties: number;
  maxStaff: number;
  features: string[];
  isPopular: boolean;
  sortOrder: number;
  hasVnPay: boolean;
  hasAdvancedReports: boolean;
  isActive: boolean;
}
