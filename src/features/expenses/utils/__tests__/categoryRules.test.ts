import { describe, expect, it } from '@jest/globals';

import {
  deriveExpenseClassification,
  deriveExpenseComparisonGroup,
  describeCategoryAttributes,
  isValidIncomeBehaviorCombination,
  validateCategoryConfiguration,
  validateCategoryForExpense,
  validateCategoryForIncome,
  validateSpecialLoanCategory,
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

describe('validación única de categorías', () => {
  it('valida categorías de gasto activas y su configuración', () => {
    const validExpense = {
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Alimentación',
      active: true,
    };

    expect(validateCategoryForExpense(validExpense)).toEqual({ valid: true });
    expect(validateCategoryConfiguration(validExpense)).toEqual({
      valid: true,
    });

    const inactive = validateCategoryForExpense({
      ...validExpense,
      active: false,
    });

    expect(inactive.valid).toBe(false);
    if (!inactive.valid) {
      expect(inactive.error).toContain('inactiva');
    }

    expect(
      validateCategoryForExpense({
        ...validExpense,
        classification: undefined,
      }).valid,
    ).toBe(false);

    expect(
      validateCategoryForExpense({
        ...validExpense,
        comparisonGroup: 'Otro grupo',
      }).valid,
    ).toBe(false);

    expect(
      validateCategoryForExpense({
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'base',
        active: true,
      }).valid,
    ).toBe(false);

    expect(
      validateCategoryForExpense({
        nature: 'special',
        behavior: 'loan_lent',
        active: true,
      }).valid,
    ).toBe(false);
  });

  it('valida categorías de ingreso y las combinaciones origen/comportamiento', () => {
    expect(isValidIncomeBehaviorCombination('own', 'base')).toBe(true);
    expect(isValidIncomeBehaviorCombination('own', 'additional')).toBe(true);
    expect(isValidIncomeBehaviorCombination('own', 'family_contribution')).toBe(
      false,
    );
    expect(isValidIncomeBehaviorCombination('family', 'family_contribution')).toBe(
      true,
    );
    expect(isValidIncomeBehaviorCombination('family', 'additional')).toBe(true);
    expect(isValidIncomeBehaviorCombination('family', 'base')).toBe(false);
    expect(isValidIncomeBehaviorCombination(undefined, 'base')).toBe(false);

    const validIncome = {
      nature: 'income',
      incomeOrigin: 'own',
      behavior: 'base',
      active: true,
    };

    expect(validateCategoryForIncome(validIncome)).toEqual({ valid: true });
    expect(
      validateCategoryForIncome({ ...validIncome, active: false }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        ...validIncome,
        incomeOrigin: 'own',
        behavior: 'family_contribution',
      }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        ...validIncome,
        incomeOrigin: 'family',
        behavior: 'base',
      }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        ...validIncome,
        incomeOrigin: undefined,
      }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        ...validIncome,
        behavior: undefined,
      }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        ...validIncome,
        nature: 'expense',
        classification: 'personal',
      }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({
        nature: 'special',
        behavior: 'loan_recovery',
        incomeOrigin: 'own',
        active: true,
      }).valid,
    ).toBe(false);
  });

  it('habilita las categorías especiales solo en el flujo de formulario que corresponde', () => {
    const loanLent = {
      nature: 'special',
      behavior: 'loan_lent',
      active: true,
    };
    const loanRepayment = {
      nature: 'special',
      behavior: 'loan_repayment',
      active: true,
    };
    const loanBorrowed = {
      nature: 'special',
      behavior: 'loan_borrowed',
      incomeOrigin: 'own',
      active: true,
    };
    const loanRecovery = {
      nature: 'special',
      behavior: 'loan_recovery',
      incomeOrigin: 'own',
      active: true,
    };

    expect(
      validateCategoryForExpense(loanLent, { allowLoanFlow: true }),
    ).toEqual({ valid: true });
    expect(
      validateCategoryForExpense(loanRepayment, { allowLoanFlow: true }),
    ).toEqual({ valid: true });
    expect(
      validateCategoryForExpense(loanBorrowed, { allowLoanFlow: true }).valid,
    ).toBe(false);
    expect(
      validateCategoryForExpense(loanRecovery, { allowLoanFlow: true }).valid,
    ).toBe(false);
    expect(
      validateCategoryForExpense({ ...loanLent, active: false }, {
        allowLoanFlow: true,
      }).valid,
    ).toBe(false);

    expect(
      validateCategoryForIncome(loanBorrowed, { allowLoanFlow: true }),
    ).toEqual({ valid: true });
    expect(
      validateCategoryForIncome(loanRecovery, { allowLoanFlow: true }),
    ).toEqual({ valid: true });
    expect(
      validateCategoryForIncome(loanLent, { allowLoanFlow: true }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome(loanRepayment, { allowLoanFlow: true }).valid,
    ).toBe(false);
    expect(
      validateCategoryForIncome({ ...loanBorrowed, active: false }, {
        allowLoanFlow: true,
      }).valid,
    ).toBe(false);
  });

  it('valida las categorías especiales solo para los flujos de préstamo', () => {
    expect(
      validateSpecialLoanCategory(
        { nature: 'special', behavior: 'loan_lent' },
        'loan_lent',
      ),
    ).toEqual({ valid: true });
    expect(
      validateSpecialLoanCategory(
        { nature: 'special', behavior: 'loan_lent' },
        'loan_repayment',
      ).valid,
    ).toBe(false);
    expect(
      validateSpecialLoanCategory({ nature: 'expense', behavior: 'loan_lent' })
        .valid,
    ).toBe(false);
    expect(
      validateSpecialLoanCategory({ nature: 'special', behavior: 'base' }).valid,
    ).toBe(false);
    expect(validateSpecialLoanCategory(null).valid).toBe(false);
  });
});
