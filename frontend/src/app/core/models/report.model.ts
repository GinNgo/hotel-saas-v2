export interface RevenueSummaryDto {
  tenantId: string;
  fromDate: string;
  toDate: string;
  totalRevenue: number;
  totalBookings: number;
  averageBookingValue: number;
  paymentBreakdown: PaymentMethodBreakdownDto[];
  dailySeries: DailyRevenuePointDto[];
}

/** Recorded PMS metrics for a single report period. */
export interface AiRevenueMetricsDto {
  revenue: number;
  occupancy: number;
  adr: number;
  revPar: number;
  bookings: number;
  cancellationRate: number;
}

/** Previous values and percentage changes, with null indicating no comparison baseline. */
export interface AiRevenueComparisonDto {
  previousPeriod: AiRevenueMetricsDto;
  percentageChange: { [Metric in keyof AiRevenueMetricsDto]?: number | null };
}

/** Vietnamese analysis generated from report-period data. */
export interface AiRevenueSummaryDto {
  summary: string;
  highlights: string[];
  recommendations: string[];
  metrics: AiRevenueMetricsDto;
  comparison: AiRevenueComparisonDto;
  modelUsed: string;
  isFallback: boolean;
}

export interface PaymentMethodBreakdownDto {
  method: string;
  amount: number;
  count: number;
}

export interface DailyRevenuePointDto {
  date: string;
  displayDate: string;
  revenue: number;
  bookingsCount: number;
}

export interface PmsKpiDto {
  roomRevenue?: number;
  nonRoomRevenue?: number;
  hourlyRoomRevenue?: number;
  hourlyBookings?: number;
  fromDate: string;
  toDate: string;
  totalRooms: number;
  totalAvailableNights: number;
  totalSoldNights: number;
  occupancyRate: number;
  averageDailyRate?: number | null;
  revPAR?: number | null;
  totalRevenue: number;
  totalGuests: number;
  totalBookings: number;
  cancelledBookings: number;
  cancellationRate: number;
}

export interface GroupAnalyticsDto {
  tenantId: string;
  fromDate: string;
  toDate: string;
  totalProperties: number;
  totalRooms: number;
  totalAvailableNights: number;
  totalSoldNights: number;
  totalRevenue: number;
  averageOccupancyRate: number;
  portfolioAdr?: number | null;
  portfolioRevPar?: number | null;
  totalBookings: number;
  totalGuests: number;
  cancelledBookings: number;
  cancellationRate: number;
  properties: PropertyPerformanceDto[];
  dailyTrends: GroupDailyRevenueDto[];
  channelDistribution: GroupChannelDistributionDto[];
  paymentDistribution: GroupPaymentDistributionDto[];
}

export interface PropertyPerformanceDto {
  propertyId: string;
  propertyName: string;
  propertyCode: string;
  city: string;
  starRating: number;
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  totalSoldNights: number;
  revenue: number;
  occupancyRate: number;
  adr?: number | null;
  revPar?: number | null;
  bookingsCount: number;
  revenueContributionPercent: number;
  performanceRank: string;
  performanceBadge: string;
}

export interface GroupDailyRevenueDto {
  date: string;
  displayDate: string;
  totalRevenue: number;
  revenueByProperty: Record<string, number>;
}

export interface GroupChannelDistributionDto {
  channel: string;
  bookingsCount: number;
  revenue: number;
  percentage: number;
}

export interface GroupPaymentDistributionDto {
  method: string;
  count: number;
  amount: number;
  percentage: number;
}
