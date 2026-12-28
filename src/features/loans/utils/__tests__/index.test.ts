import { describe, expect, it } from '@jest/globals';

import { validateLoanInput, deriveLoanBalance, validateLoanPayment } from '../index';
import type { LoanPaymentType } from '../../types';

describe('loan validation', () => {
  it('requires a positive integer amount, valid civil date and description', () => {
    const base = { person: 'Juan', date: '2026-12-01', amount: 1000, description: 'Préstamo' };

    expect(validateLoanInput(base).valid).toBe(true);
    expect(validateLoanInput({ ...base, amount: 0 }).valid).toBe(false);
    expect(validateLoanInput({ ...base, amount: -100 }).valid).toBe(false);
    expect(validateLoanInput({ ...base, date: '2026-02-30' }).valid).toBe(false);
    expect(validateLoanInput({ ...base, person: '' }).valid).toBe(false);
    expect(validateLoanInput({ ...base, description: '' }).valid).toBe(false);
  });

  it('trims the person name', () => {
    const result = validateLoanInput({
      person: '  Juan  ',
      date: '2026-12-01',
      amount: 1000,
      description: 'Préstamo',
    });

    expect(result.valid).toBe(true);

    if (!result.valid) {
      throw new Error('Expected valid loan input');
    }

    expect(result.date).toBe('2026-12-01');
    expect(result.person).toBe('Juan');
  });
});

describe('loan balance derivation', () => {
  it('calculates correct balance for no payments', () => {
    const { paidAmount, balance, active } = deriveLoanBalance(1000, []);
    expect(paidAmount).toBe(0);
    expect(balance).toBe(1000);
    expect(active).toBe(true);
  });

  it('calculates correct balance for partial payment', () => {
    const { paidAmount, balance, active } = deriveLoanBalance(1000, [300]);
    expect(paidAmount).toBe(300);
    expect(balance).toBe(700);
    expect(active).toBe(true);
  });

  it('calculates correct balance for full payment', () => {
    const { paidAmount, balance, active } = deriveLoanBalance(1000, [1000]);
    expect(paidAmount).toBe(1000);
    expect(balance).toBe(0);
    expect(active).toBe(false);
  });

  it('calculates correct balance for overpayment', () => {
    const { paidAmount, balance, active, overpaid } = deriveLoanBalance(1000, [1200]);
    expect(paidAmount).toBe(1200);
    expect(balance).toBe(0);
    expect(active).toBe(false);
    expect(overpaid).toBe(true);
  });

  it('calculates correct balance for multiple payments', () => {
    const { paidAmount, balance, active } = deriveLoanBalance(1000, [200, 300, 400]);
    expect(paidAmount).toBe(900);
    expect(balance).toBe(100);
    expect(active).toBe(true);
  });
});

describe('loan payment validation', () => {
  it('requires a positive integer amount, valid civil date and operation key', () => {
    const balance = 1000;
    const base = { date: '2026-12-01', amount: 300, operationKey: 'test-key' };

    expect(validateLoanPayment(base, balance).valid).toBe(true);
    expect(validateLoanPayment({ ...base, amount: 0 }, balance).valid).toBe(false);
    expect(validateLoanPayment({ ...base, amount: -100 }, balance).valid).toBe(false);
    expect(validateLoanPayment({ ...base, date: '2026-02-30' }, balance).valid).toBe(false);
    expect(validateLoanPayment({ ...base, operationKey: '' }, balance).valid).toBe(false);
  });

  it('rejects payments that exceed the balance', () => {
    const balance = 300;
    const result = validateLoanPayment(
      { date: '2026-12-01', amount: 500, operationKey: 'test-key' },
      balance,
    );

    expect(result.valid).toBe(false);

    if (result.valid) {
      throw new Error('Expected invalid payment');
    }

    expect(result.error).toContain('superior');
  });

  it('allows payments equal to the balance', () => {
    const balance = 300;
    const result = validateLoanPayment(
      { date: '2026-12-01', amount: 300, operationKey: 'test-key' },
      balance,
    );

    expect(result.valid).toBe(true);
  });

  it('trims the operation key', () => {
    const balance = 1000;
    const result = validateLoanPayment(
      { date: '2026-12-01', amount: 300, operationKey: '  test-key  ' },
      balance,
    );

    expect(result.valid).toBe(true);
  });
});
