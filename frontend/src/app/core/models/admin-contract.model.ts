export type TenantContractStatus = 'Draft' | 'PendingSignature' | 'PendingRenewal' | 'Active' | 'Expired' | 'Terminated';

export const contractCycles = ['Monthly', 'Quarterly', 'SemiAnnual', 'Annual', 'Biennial', 'Triennial'] as const;
export type ContractBillingCycle = typeof contractCycles[number];

export interface TenantContractDto {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantCode?: string;
  contractNumber: string;
  planCode: string;
  planName: string;
  contractType: string;
  representativeName: string;
  representativeEmail: string;
  representativePhone: string;
  startDate: string;
  endDate: string;
  billingCycle: string;
  contractValue: number;
  status: TenantContractStatus;
  slaCommitment?: string;
  signedAtUtc?: string;
  hasDigitalSignature?: boolean;
  digitalSignatureHash?: string;
  termsAndConditions?: string;
  notes?: string;
  createdAtUtc: string;
}

export interface CreateTenantContractRequest {
  tenantId: string;
  planCode: string;
  planName: string;
  contractType: string;
  representativeName: string;
  representativeEmail: string;
  representativePhone: string;
  startDate: string;
  endDate: string;
  billingCycle: ContractBillingCycle;
  contractValue: number;
  termsAndConditions?: string;
  notes?: string;
}

export interface UpdateContractStatusRequest {
  status: string;
  note?: string;
}
