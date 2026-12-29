import { describe, expect, it } from '@jest/globals';

import {
  deriveExpenseClassification,
  deriveExpenseComparisonGroup,
  describeCategoryAttributes,
} from '../index';

describe('derivación de atributos del gasto desde la categoría', () => {
  it('deriva clasificación y grupo solo de categorías de gasto', () => {
    const food = {
      nature: 'expense' as const,
      classification: 'household' as const,
      comparisonGroup: 'Alimentación' as const,
    };

    expect(deriveExpenseClassification(food)).toBe('household');
    expect(deriveExpenseComparisonGroup(food)).toBe('Alimentación');

    const transport = {
      nature: 'expense' as const,
      classification: 'personal' as const,
      comparisonGroup: undefined,
    };

    expect(deriveExpenseClassification(transport)).toBe('personal');
    expect(deriveExpenseComparisonGroup(transport)).toBeUndefined();
  });

  it('no prescribe clasificación para categorías especiales ni ingresos', () => {
    expect(
      deriveExpenseClassification({
        nature: 'special',
        classification: undefined,
      }),
    ).toBeUndefined();
    expect(
      deriveExpenseClassification({
        nature: 'income',
        classification: undefined,
      }),
    ).toBeUndefined();
    expect(
      deriveExpenseComparisonGroup({
        nature: 'special',
        comparisonGroup: undefined,
      }),
    ).toBeUndefined();
    expect(deriveExpenseClassification(null)).toBeUndefined();
    expect(deriveExpenseComparisonGroup(undefined)).toBeUndefined();
  });

  it('describe los atributos visibles de cada naturaleza', () => {
    expect(
      describeCategoryAttributes({
        id: 1,
        name: 'Alimentación',
        nature: 'expense',
        classification: 'household',
        comparisonGroup: 'Alimentación',
        isSystem: true,
        active: true,
      }),
    ).toBe('Del hogar · Comparación: Alimentación');

    expect(
      describeCategoryAttributes({
        id: 2,
        name: 'Salario',
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'base',
        isSystem: true,
        active: true,
      }),
    ).toBe('Propio · Ingreso base');

    expect(
      describeCategoryAttributes({
        id: 3,
        name: 'Préstamo recibido',
        nature: 'special',
        behavior: 'loan_borrowed',
        isSystem: true,
        active: true,
      }),
    ).toBe('Préstamo recibido');
  });
});
