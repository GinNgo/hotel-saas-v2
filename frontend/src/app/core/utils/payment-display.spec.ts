import { describe, expect, it } from 'vitest';
import { PaymentMethod, PaymentStatus } from '../models/payment.model';
import { businessReference, methodCode, statusCode, parseTransactionRef } from './payment-display';

describe('Payment values on the wire', () => {
  it('accepts strings emitted by WebApi and the numeric filter values', () => {
    expect(methodCode('Cash')).toBe(PaymentMethod.Cash);
    expect(methodCode('3')).toBe(PaymentMethod.BankTransfer);
    expect(statusCode('Pending')).toBe(1);
    expect(statusCode('Completed')).toBe(2);
    expect(statusCode(3)).toBe(PaymentStatus.Failed);
    expect(statusCode('Refunded')).toBe(4);
    expect(statusCode('Expired')).toBe(5);
    expect(statusCode('Cancelled')).toBe(6);
    expect(statusCode('other')).toBeUndefined();
    expect(statusCode('constructor')).toBeUndefined();
  });

  it('keeps a customer reference and never substitutes an internal identifier', () => {
    const ref = '[PURPOSE:DEPOSIT][IK:retry][BY:operator] FT-42';
    expect(businessReference(ref)).toBe('FT-42');
    expect(businessReference('[IK:retry][BY:operator]')).toBeNull();
    expect(businessReference('  ')).toBeNull();
    expect(businessReference('REFUND-2026')).toBe('REFUND-2026');
    expect(parseTransactionRef(ref)).toMatchObject({
      isDeposit: true, actorUserId: 'operator', idempotencyKey: 'retry', raw: ref
    });
  });
});
