import { describe, expect, it } from '@jest/globals';

import {
  getLegacyIncomeCategoryCode,
  INITIAL_EXPENSE_CATEGORY_SPECS,
  INCOME_CATEGORY_SPECS,
  LOAN_CATEGORY_SPECS,
  resolveLegacyIncomeCategory,
} from '../categoriesV10';

describe('catálogo de categorías de la migración v10', () => {
  it('mapea las seis categorías iniciales según D7', () => {
    const byName = Object.fromEntries(
      INITIAL_EXPENSE_CATEGORY_SPECS.map(({ spec }) => [spec.name, spec]),
    );

    expect(byName['Alimentación']).toMatchObject({
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Alimentación',
    });
    expect(byName['Servicios']).toMatchObject({
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Servicios',
    });
    expect(byName['Salud']).toMatchObject({
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Salud',
    });
    expect(byName['Otros']).toMatchObject({
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Otros',
    });
    expect(byName['Vivienda']).toMatchObject({
      nature: 'expense',
      classification: 'household',
    });
    expect(byName['Vivienda'].comparisonGroup).toBeUndefined();
    expect(byName['Transporte']).toMatchObject({
      nature: 'expense',
      classification: 'personal',
    });
    expect(byName['Transporte'].comparisonGroup).toBeUndefined();
  });

  it('define las cuatro categorías de ingreso separadas por origen', () => {
    expect(INCOME_CATEGORY_SPECS).toHaveLength(4);
    expect(INCOME_CATEGORY_SPECS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          systemKey: 'income_salary',
          name: 'Salario',
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'base',
        }),
        expect.objectContaining({
          systemKey: 'income_family_contribution',
          name: 'Aporte familiar',
          nature: 'income',
          incomeOrigin: 'family',
          behavior: 'family_contribution',
        }),
        expect.objectContaining({
          systemKey: 'income_other',
          name: 'Otros ingresos',
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'additional',
        }),
        expect.objectContaining({
          systemKey: 'income_other_family',
          name: 'Otros aportes familiares',
          nature: 'income',
          incomeOrigin: 'family',
          behavior: 'additional',
        }),
      ]),
    );
  });

  it('define las cuatro categorías especiales de préstamo', () => {
    expect(LOAN_CATEGORY_SPECS).toHaveLength(4);
    expect(LOAN_CATEGORY_SPECS.every((spec) => spec.nature === 'special')).toBe(
      true,
    );
    expect(LOAN_CATEGORY_SPECS.map((spec) => spec.behavior)).toEqual([
      'loan_lent',
      'loan_borrowed',
      'loan_recovery',
      'loan_repayment',
    ]);
    expect(
      LOAN_CATEGORY_SPECS.every((spec) => spec.classification == null),
    ).toBe(true);
  });
});

describe('mapeo de pares (category, origin) existentes', () => {
  it.each([
    ['salary', 'own', 'income_salary'],
    ['family_contribution', 'family', 'income_family_contribution'],
    ['other', 'own', 'income_other'],
    ['other', 'family', 'income_other_family'],
  ])('mapea (%s, %s) a %s', (category, origin, systemKey) => {
    expect(resolveLegacyIncomeCategory(category, origin).systemKey).toBe(
      systemKey,
    );
  });

  it('crea categorías específicas para pares no canónicos sin perder origen', () => {
    const salaryFamily = resolveLegacyIncomeCategory('salary', 'family');

    expect(salaryFamily).toMatchObject({
      systemKey: 'income_legacy_salary_family',
      name: 'Salario (familiar)',
      nature: 'income',
      incomeOrigin: 'family',
    });
    expect(['family_contribution', 'additional']).toContain(
      salaryFamily.behavior,
    );

    const familyOwn = resolveLegacyIncomeCategory(
      'family_contribution',
      'own',
    );

    expect(familyOwn).toMatchObject({
      systemKey: 'income_legacy_family_contribution_own',
      name: 'Aporte familiar (propio)',
      nature: 'income',
      incomeOrigin: 'own',
      behavior: 'base',
    });

    const unknown = resolveLegacyIncomeCategory('Bono', 'own');

    expect(unknown).toMatchObject({
      systemKey: 'income_legacy_bono_own',
      name: 'Bono (propio)',
      incomeOrigin: 'own',
      behavior: 'base',
    });
  });

  it('normaliza origen y categoría para el mapeo', () => {
    expect(
      resolveLegacyIncomeCategory('  OTHER  ', ' OWN ').systemKey,
    ).toBe('income_other');
    expect(
      resolveLegacyIncomeCategory('salary', 'Family').systemKey,
    ).toBe('income_legacy_salary_family');
  });
});

describe('código anterior de categoría de ingreso', () => {
  it('conserva la compatibilidad de columnas anteriores', () => {
    expect(getLegacyIncomeCategoryCode('base')).toBe('salary');
    expect(getLegacyIncomeCategoryCode('family_contribution')).toBe(
      'family_contribution',
    );
    expect(getLegacyIncomeCategoryCode('additional')).toBe('other');
    expect(getLegacyIncomeCategoryCode('loan_recovery')).toBe('other');
    expect(getLegacyIncomeCategoryCode(undefined)).toBe('other');
  });
});
