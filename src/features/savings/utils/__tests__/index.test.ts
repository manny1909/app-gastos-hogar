import { describe, expect, it } from '@jest/globals';

import {
  calculateSavingsBalance,
  validateMonthlyResultIncorporation,
  validateManualSavingsMovement,
} from '../index';
import type { SavingsMovement } from '../../types';

function contribution(amount: number): SavingsMovement {
  return {
    id: 1,
    type: 'contribution',
    amount,
    effect: 1,
    date: '2026-12-01',
    description: 'Aporte',
    createdAt: '',
  };
}

describe('savings rules', () => {
  it('derives the balance from explicit signed movements', () => {
    const movements: SavingsMovement[] = [
      contribution(100000),
      {
        id: 2,
        type: 'withdrawal',
        amount: 25000,
        effect: -1,
        date: '2026-12-02',
        description: 'Retiro',
        createdAt: '',
      },
    ];

    expect(calculateSavingsBalance(movements)).toBe(75000);
    expect(calculateSavingsBalance([])).toBe(0);
  });

  it('requires a positive integer amount, valid civil date and description', () => {
    const base = {
      type: 'contribution' as const,
      amount: 1000,
      date: '2026-12-01',
      description: 'Aporte',
    };

    const result = validateManualSavingsMovement(base, 0);
    expect(result.valid).toBe(true);

    if (!result.valid) {
      throw new Error('Expected valid manual movement');
    }

    expect(result.input.amount).toBe(1000);
    expect(result.input.date).toBe('2026-12-01');
    expect(result.input.description).toBe('Aporte');
  });

  it('validates withdrawal amount does not exceed balance', () => {
    const movements: SavingsMovement[] = [contribution(1000)];

    const result = validateManualSavingsMovement(
      {
        type: 'withdrawal',
        amount: 1500,
        date: '2026-12-02',
        description: 'Retiro',
      },
      calculateSavingsBalance(movements),
    );

    expect(result.valid).toBe(false);

    if (result.valid) {
      throw new Error('Expected invalid withdrawal');
    }

    expect(result.error).toContain('superior');
  });

  it('validates monthly result incorporation', () => {
    const base = {
      sourceMonth: '2026-12',
      sourceResult: 50000,
      amount: 30000,
      date: '2026-12-31',
    };

    const result = validateMonthlyResultIncorporation(base);
    expect(result.valid).toBe(true);
    expect(result).toEqual({ valid: true });

    expect(
      validateMonthlyResultIncorporation({ ...base, sourceMonth: '2026-13' })
        .valid,
    ).toBe(false);
    expect(
      validateMonthlyResultIncorporation({ ...base, sourceResult: 0 }).valid,
    ).toBe(false);
    expect(
      validateMonthlyResultIncorporation({ ...base, amount: 60000 }).valid,
    ).toBe(false);
  });

  it('trims the description', () => {
    const base = {
      type: 'contribution' as const,
      amount: 1000,
      date: '2026-12-01',
      description: '  Aporte  ',
    };
    const result = validateManualSavingsMovement(base, 0);

    expect(result.valid).toBe(true);

    if (!result.valid) {
      throw new Error('Expected valid manual movement');
    }

    expect(result.input.description).toBe('Aporte');
  });
});
