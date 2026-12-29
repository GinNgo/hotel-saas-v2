import type { ListOptions } from '../services/list-query.service';
export enum PaymentMethod {
  VNPay = 1,
  Cash = 2,
  BankTransfer = 3,
  CreditCard = 4
}

export const PAYMENT_METHOD_LABELS: Record<number, string> = {
  [PaymentMethod.VNPay]: 'VNPay',
  [PaymentMethod.Cash]: 'Tiền mặt',
  [PaymentMethod.BankTransfer]: 'Chuyển khoản',
  [PaymentMethod.CreditCard]: 'Thẻ tín dụng'
};

// Match the API enum for filters. Reconciliation builds also return Cancelled.
export enum PaymentStatus {
  Pending = 1,
  Completed = 2,
  Failed = 3,
  Refunded = 4,
  Expired = 5,
  Cancelled = 6
}

export const PAYMENT_STATUS_LABELS: Record<number, string> = {
  [PaymentStatus.Pending]: 'Chờ xử lý',
  [PaymentStatus.Expired]: 'Hết hạn',
  [PaymentStatus.Completed]: 'Thành công',
  [PaymentStatus.Failed]: 'Thất bại',
  [PaymentStatus.Cancelled]: 'Đã hủy',
  [PaymentStatus.Refunded]: 'Đã hoàn tiền'
};

export interface PaymentDto {
  id: string;
  reservationId?: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  methodName: string;
  status: PaymentStatus;
  statusName: string;
  transactionRef?: string;
  notes?: string;
  createdAtUtc: string;
}

import { QuoteBreakdownItemDto } from './reservation.model';

export interface FolioDto {
  lateCheckoutSurcharge?: number | null;
  reservationId: string;
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  roomId?: string;
  roomNumber?: string;
  roomTypeId?: string;
  roomTypeName?: string;
  status: number;
  statusName: string;
  rentalType: number;
  checkInDate: string;
  checkOutDate: string;
  startAtUtc: string;
  endAtUtc: string;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  isFullyPaid: boolean;
  payments: PaymentDto[];
  breakdown?: QuoteBreakdownItemDto[];
  baseRoomAmount?: number | null;
  surchargesAmount?: number | null;
  servicesAmount?: number | null;
  depositRequired?: number | null;
  depositPaid?: number | null;
  cancellationFee?: number | null;
  refundableAmount?: number | null;
  refundStatus?: string | null;
  netCollectibleAmount?: number | null;
  financialSettlementStatus?: string | null;
}

export interface AdjustFolioItemRequest {
  reason: string;
  void: boolean;
  discountAmount: number;
}

export interface AddFolioItemRequest {
  propertyId: string;
  itemCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  category?: string;
}

export interface CreatePaymentRequest {
  reservationId: string;
  propertyId?: string;
  amount: number;
  method: PaymentMethod;
  transactionRef?: string;
  idempotencyKey?: string;
  isDeposit?: boolean;
}

export interface PaymentSummaryDto {
  propertyId: string;
  date: string;
  totalCollected: number;
  cashCollected: number;
  bankTransferCollected: number;
  creditCardCollected: number;
  completedCount: number;
}

export enum ShiftType {
  Morning = 1,
  Afternoon = 2,
  Night = 3
}

export const SHIFT_TYPE_LABELS: Record<ShiftType, string> = {
  [ShiftType.Morning]: 'Ca 1 - Sáng (06:00 - 14:00)',
  [ShiftType.Afternoon]: 'Ca 2 - Chiều (14:00 - 22:00)',
  [ShiftType.Night]: 'Ca 3 - Đêm (22:00 - 06:00)'
};

export interface ShiftReportDto {
  propertyId: string;
  date: string;
  shiftType: ShiftType;
  shiftName: string;
  shiftStartUtc: string;
  shiftEndUtc: string;
  totalCollected: number;
  cashCollected: number;
  bankTransferCollected: number;
  creditCardCollected: number;
  completedCount: number;
  payments: PaymentDto[];
}


// =========================================================================
// REFUND APPROVAL MANAGEMENT MODELS (Decision D23)
// =========================================================================

export interface RefundRequestDto {
  paymentId: string;
  tenantId: string;
  propertyId: string;
  propertyName: string;
  reservationId: string;
  confirmationCode: string;
  guestName: string;
  guestEmail?: string | null;
  guestPhone?: string | null;
  totalAmount: number;
  paidAmount: number;
  cancellationFee: number;
  refundableAmount: number;
  method: string;
  status: 'PendingApproval' | 'Approved' | 'Completed' | 'Rejected' | string;
  statusName: string;
  transactionRef?: string | null;
  bankTransactionRef?: string | null;
  approvedByUserId?: string | null;
  approvedByUserName?: string | null;
  approvedAtUtc?: string | null;
  paidAtUtc?: string | null;
  rejectionReason?: string | null;
  notes?: string | null;
  createdAtUtc: string;
}

export interface RefundPaymentHistoryDto {
  id: string;
  amount: number;
  methodName: string;
  statusName: string;
  transactionRef?: string | null;
  paidAtUtc?: string | null;
  createdAtUtc: string;
}

export interface RefundAuditStepDto {
  stepTitle: string;
  description: string;
  performedBy?: string | null;
  timestampUtc?: string | null;
  state: 'completed' | 'current' | 'upcoming' | 'failed';
}

export interface RefundRequestDetailDto {
  paymentId: string;
  tenantId: string;
  propertyId: string;
  propertyName: string;
  reservationId: string;
  confirmationCode: string;
  guestName: string;
  guestEmail?: string | null;
  guestPhone?: string | null;
  roomTypeName: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  startAtUtc: string;
  endAtUtc: string;
  totalAmount: number;
  paidAmount: number;
  cancellationFee: number;
  refundableAmount: number;
  method: string;
  status: 'PendingApproval' | 'Approved' | 'Completed' | 'Rejected' | string;
  statusName: string;
  transactionRef?: string | null;
  bankTransactionRef?: string | null;
  policyDescription: string;
  isFreeCancellation: boolean;
  hoursUntilCheckIn: number;
  approvedByUserId?: string | null;
  approvedByUserName?: string | null;
  approvedAtUtc?: string | null;
  paidAtUtc?: string | null;
  rejectionReason?: string | null;
  notes?: string | null;
  createdAtUtc: string;
  canApprove: boolean;
  originalPayments: RefundPaymentHistoryDto[];
  auditTrail: RefundAuditStepDto[];
}

export interface GetRefundRequestsFilter extends ListOptions {
  propertyId: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

export interface ApproveRefundRequest {
  notes?: string;
}

export interface RejectRefundRequest {
  reason: string;
}

export interface ConfirmRefundPayoutRequest {
  payoutMethod: PaymentMethod;
  bankTransactionRef: string;
  notes?: string;
}

export interface VietQrGenerateRequest {
  amount: number;
  confirmationCode?: string;
  reservationId?: string;
  propertyId?: string;
  description?: string;
}

export interface VietQrResultDto {
  qrImageUrl: string;
  bankBin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  description: string;
  confirmationCode: string;
  quickPayDeepLink: string;
  targetAmount?: number | null;
  isDemoOverride?: boolean;
}
