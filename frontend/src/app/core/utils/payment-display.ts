import type { I18nService } from '../i18n/i18n.service';
import { PaymentMethod, PaymentStatus, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '../models/payment.model';

type Translator = Pick<I18nService, 't'> | null;

// WebApi serializes enum names, while filter parameters and local form values use numbers.
function enumCode<T extends number>(values: Record<string, string | T>, value: string | number): T | undefined {
  if (!Object.hasOwn(values, value)) return undefined;
  const code = values[value];
  return typeof code === 'number' ? code : Number(value) as T;
}

export const methodCode = (value: string | number) => enumCode<PaymentMethod>(PaymentMethod, value);
export const statusCode = (value: string | number) => enumCode<PaymentStatus>(PaymentStatus, value);

export function methodLabel(value: string | number, i18n: Translator): string {
  const code = methodCode(value);
  if (!code) return i18n?.t('payments.method.other') ?? 'Khác';
  return i18n?.t('payments.method.' + PaymentMethod[code]) ?? PAYMENT_METHOD_LABELS[code];
}

export function statusLabel(value: string | number, i18n: Translator): string {
  const code = statusCode(value);
  if (!code) return i18n?.t('payments.status.unknown') ?? 'Không xác định';
  return i18n?.t('payments.status.' + PaymentStatus[code]) ?? PAYMENT_STATUS_LABELS[code];
}

export function businessReference(raw?: string | null): string | null {
  return raw?.replace(/\[(?:PURPOSE:DEPOSIT|(?:IK|BY):[^\]]*)\]/gi, '').trim() || null;
}

export interface ParsedTransactionRef {
  businessRef: string | null;
  idempotencyKey: string | null;
  actorUserId: string | null;
  isDeposit: boolean;
  raw: string;
}

export function parseTransactionRef(raw: string | null | undefined): ParsedTransactionRef {
  if (!raw || !raw.trim()) {
    return { businessRef: null, idempotencyKey: null, actorUserId: null, isDeposit: false, raw: '' };
  }

  const str = raw.trim();
  const isDeposit = str.includes('[PURPOSE:DEPOSIT]');

  const ikMatch = str.match(/\[IK:([^\]]+)\]/);
  const idempotencyKey = ikMatch ? ikMatch[1] : null;

  const byMatch = str.match(/\[BY:([^\]]+)\]/);
  const actorUserId = byMatch ? byMatch[1] : null;

  return {
    businessRef: businessReference(str),
    idempotencyKey,
    actorUserId,
    isDeposit,
    raw: str
  };
}
