export type CashierShiftStatus = 'Open' | 'Closed';

export interface CashierShiftDto {
  id: string;
  tenantId: string;
  propertyId: string;
  propertyName?: string;
  cashierUserId: string;
  cashierName: string;
  shiftCode: string;
  status: CashierShiftStatus;
  openedAtUtc: string;
  closedAtUtc?: string | null;
  openingFloatVnd: number;
  cashRevenueVnd: number;
  transferRevenueVnd: number;
  refundPayoutVnd: number;
  cashRefundPayoutVnd?: number;
  unattributedCashExcludedCount?: number;
  expectedCashVnd: number;
  actualCountedCashVnd?: number | null;
  varianceVnd?: number | null;
  handoverNotes?: string | null;
}

export interface OpenCashierShiftRequest {
  openingFloatVnd: number;
  handoverNotes?: string | null;
}

export interface CloseCashierShiftRequest {
  actualCountedCashVnd: number;
  handoverNotes?: string | null;
}

export interface CurrentCashierShiftResponse {
  hasActiveShift: boolean;
  shift: CashierShiftDto | null;
}

export interface CashierShiftHistoryResponse {
  items: CashierShiftDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
