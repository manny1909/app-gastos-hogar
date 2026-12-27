import { describe, expect, it } from '@jest/globals';

import {
  getExpenseClassificationLabel,
  summarizeByClassification,
  validateExpenseClassification,
} from '../classification';

describe('expense classification', () => {
  it('uses clear labels and keeps historical expenses explicitly unclassified', () => {
    expect(getExpenseClassificationLabel('personal')).toBe('Personal');
    expect(getExpenseClassificationLabel('household')).toBe('Del hogar');
    expect(getExpenseClassificationLabel(undefined)).toBe('Sin clasificar');
  });

  it('requires a classification for new expenses', () => {
    expect(validateExpenseClassification('', true)).toBe(
      'Selecciona Personal o Del hogar.',
    );
    expect(validateExpenseClassification('personal', true)).toBeUndefined();
    expect(validateExpenseClassification('household', true)).toBeUndefined();
  });

  it('totals each classification and keeps historical amounts visible separately', () => {
    const totals = summarizeByClassification([
      { amount: 120, classification: 'personal' },
      { amount: 80, classification: 'household' },
      { amount: 30 },
    ]);

    expect(totals).toEqual({ personal: 120, household: 80, unclassified: 30 });
    expect(totals.personal + totals.household + totals.unclassified).toBe(230);
  });

  it('allows an existing historical expense to remain unclassified', () => {
    expect(validateExpenseClassification('', false)).toBeUndefined();
  });
});
