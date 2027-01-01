import { describe, expect, it } from '@jest/globals';

import type { Category } from '@features/expenses/types';
import { parseIncomeForm, type IncomeFormValues } from '@features/incomes/utils';

const incomeCategory: Category = {
  id: 1,
  name: 'Salario',
  nature: 'income',
  incomeOrigin: 'own',
  behavior: 'base',
  isSystem: true,
  active: true,
};

function values(overrides: Partial<IncomeFormValues> = {}): IncomeFormValues {
  return {
    amount: '150000',
    categoryId: '1',
    date: '2026-12-15',
    description: 'Salario mensual',
    observation: '  ',
    tipoDeRegistro: 'normal',
    persona: '',
    loanId: '',
    ...overrides,
  };
}

describe('income form parsing', () => {
  it('acepta un ingreso válido y limpia la observación vacía', () => {
    const result = parseIncomeForm(values(), undefined, false);

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      amount: 150000,
      categoryId: 1,
      date: '2026-12-15',
      description: 'Salario mensual',
      observation: undefined,
    });
  });

  it('exige descripción, valor positivo y fecha válida', () => {
    const result = parseIncomeForm(
      values({
        amount: '0',
        date: '2026-02-30',
        description: '   ',
      }),
      undefined,
      false,
    );

    expect(result.payload).toBeNull();
    expect(result.errors.description).toBe('La descripción es obligatoria.');
    expect(result.errors.amount).toBeDefined();
    expect(result.errors.date).toBeDefined();
  });

  it('conserva el importe fraccionario existente si no se modifica', () => {
    const result = parseIncomeForm(
      values({ amount: '150000.5' }),
      150000.5,
      true,
    );

    expect(result.payload?.amount).toBe(150000.5);
  });

  it('rechaza una categoría ausente o inválida', () => {
    const empty = parseIncomeForm(values({ categoryId: '' }), undefined, false);

    expect(empty.payload).toBeNull();
    expect(empty.errors.categoryId).toBe(
      'Selecciona una categoría de ingreso.',
    );

    const invalid = parseIncomeForm(
      values({ categoryId: 'abc' }),
      undefined,
      false,
    );

    expect(invalid.payload).toBeNull();
    expect(invalid.errors.categoryId).toBe(
      'Selecciona una categoría de ingreso.',
    );
  });

  it('valida la categoría contra el catálogo de ingresos', () => {
    const wrongNature = parseIncomeForm(values(), undefined, false, {
      categories: [{ ...incomeCategory, nature: 'expense' }],
    });

    expect(wrongNature.payload).toBeNull();
    expect(wrongNature.errors.categoryId).toBe(
      'La categoría seleccionada no es de ingreso. Elige una categoría de ingreso.',
    );

    const missing = parseIncomeForm(values(), undefined, false, {
      categories: [],
    });

    expect(missing.payload).toBeNull();
    expect(missing.errors.categoryId).toContain('ya no existe');

    const valid = parseIncomeForm(values(), undefined, false, {
      categories: [incomeCategory],
    });

    expect(valid.errors).toEqual({});
    expect(valid.payload).toMatchObject({ categoryId: 1 });

    const inactiveOnCreate = parseIncomeForm(
      values(),
      undefined,
      false,
      { categories: [{ ...incomeCategory, active: false }] },
    );

    expect(inactiveOnCreate.payload).toBeNull();
    expect(inactiveOnCreate.errors.categoryId).toBe(
      'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
    );

    const inactiveOnEdit = parseIncomeForm(
      values(),
      undefined,
      true,
      { categories: [{ ...incomeCategory, active: false }] },
    );

    expect(inactiveOnEdit.payload).toBeNull();
    expect(inactiveOnEdit.errors.categoryId).toBe(
      'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
    );
  });

  it('rechaza una categoría de ingreso con configuración inválida', () => {
    const invalidCombination = parseIncomeForm(values(), undefined, false, {
      categories: [
        {
          ...incomeCategory,
          incomeOrigin: 'own',
          behavior: 'family_contribution',
        },
      ],
    });

    expect(invalidCombination.payload).toBeNull();
    expect(invalidCombination.errors.categoryId).toContain(
      'comportamiento no válido',
    );

    const missingOrigin = parseIncomeForm(values(), undefined, false, {
      categories: [
        {
          ...incomeCategory,
          incomeOrigin: undefined,
        },
      ],
    });

    expect(missingOrigin.payload).toBeNull();
    expect(missingOrigin.errors.categoryId).toContain('origen válido');

    const wrongLoanFlow = parseIncomeForm(
      values({ categoryId: '2' }),
      undefined,
      false,
      {
        categories: [
          {
            id: 2,
            name: 'Préstamo realizado',
            nature: 'special',
            behavior: 'loan_lent',
            isSystem: true,
            active: true,
          },
        ],
      },
    );

    expect(wrongLoanFlow.payload).toBeNull();
    expect(wrongLoanFlow.errors.categoryId).toContain('préstamo realizado');
  });

  it('acepta la categoría Préstamo recibido y genera el payload de préstamo', () => {
    const loanBorrowed: Category = {
      id: 2,
      name: 'Préstamo recibido',
      nature: 'special',
      incomeOrigin: 'own',
      behavior: 'loan_borrowed',
      isSystem: true,
      active: true,
    };
    const result = parseIncomeForm(
      values({
        categoryId: '2',
        description: '   ',
        persona: '  Ana  ',
      }),
      undefined,
      false,
      { categories: [incomeCategory, loanBorrowed] },
    );

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      tipoDeRegistro: 'borrowed',
      person: 'Ana',
      amount: 150000,
      date: '2026-12-15',
      description: undefined,
      observation: undefined,
    });
  });

  it('acepta la categoría Recuperación de préstamo y valida el saldo', () => {
    const loanRecovery: Category = {
      id: 3,
      name: 'Recuperación de préstamo',
      nature: 'special',
      incomeOrigin: 'own',
      behavior: 'loan_recovery',
      isSystem: true,
      active: true,
    };
    const base = values({
      categoryId: '3',
      loanId: '7',
      description: '',
    });
    const categories = [incomeCategory, loanRecovery];

    expect(
      parseIncomeForm(base, undefined, false, {
        categories,
        loanBalance: 150000,
      }).payload,
    ).toEqual({
      tipoDeRegistro: 'recovery',
      loanId: 7,
      amount: 150000,
      date: '2026-12-15',
      description: undefined,
      observation: undefined,
    });

    const missingLoan = parseIncomeForm(
      values({ categoryId: '3', loanId: '' }),
      undefined,
      false,
      { categories },
    );

    expect(missingLoan.payload).toBeNull();
    expect(missingLoan.errors.loanId).toContain('préstamo');

    const excessive = parseIncomeForm(base, undefined, false, {
      categories,
      loanBalance: 100000,
    });

    expect(excessive.payload).toBeNull();
    expect(excessive.errors.amount).toContain('superior');
  });

  it('bloquea convertir un ingreso existente en un movimiento de préstamo', () => {
    const loanBorrowed: Category = {
      id: 2,
      name: 'Préstamo recibido',
      nature: 'special',
      incomeOrigin: 'own',
      behavior: 'loan_borrowed',
      isSystem: true,
      active: true,
    };
    const result = parseIncomeForm(
      values({ categoryId: '2', persona: 'Ana' }),
      undefined,
      true,
      { categories: [incomeCategory, loanBorrowed] },
    );

    expect(result.payload).toBeNull();
    expect(result.errors.categoryId).toContain('Préstamos');
  });

  it('valida un préstamo recibido con persona y descripción opcional', () => {
    const result = parseIncomeForm(
      values({
        tipoDeRegistro: 'borrowed',
        persona: '  Ana  ',
        description: '   ',
      }),
      undefined,
      false,
    );

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      tipoDeRegistro: 'borrowed',
      person: 'Ana',
      amount: 150000,
      date: '2026-12-15',
      description: undefined,
      observation: undefined,
    });
  });

  it('exige persona en un préstamo recibido', () => {
    const result = parseIncomeForm(
      values({ tipoDeRegistro: 'borrowed', persona: '   ' }),
      undefined,
      false,
    );

    expect(result.payload).toBeNull();
    expect(result.errors.persona).toBeDefined();
  });

  it('valida una recuperación contra el saldo pendiente', () => {
    const base = values({
      tipoDeRegistro: 'recovery',
      loanId: '7',
      description: '',
    });

    expect(
      parseIncomeForm(base, undefined, false, { loanBalance: 150000 }).payload,
    ).toEqual({
      tipoDeRegistro: 'recovery',
      loanId: 7,
      amount: 150000,
      date: '2026-12-15',
      description: undefined,
      observation: undefined,
    });

    const excessive = parseIncomeForm(base, undefined, false, {
      loanBalance: 100000,
    });

    expect(excessive.payload).toBeNull();
    expect(excessive.errors.amount).toContain('superior');
  });

  it('exige seleccionar préstamo en una recuperación', () => {
    const result = parseIncomeForm(
      values({ tipoDeRegistro: 'recovery', loanId: '' }),
      undefined,
      false,
    );

    expect(result.payload).toBeNull();
    expect(result.errors.loanId).toBeDefined();
  });
});
