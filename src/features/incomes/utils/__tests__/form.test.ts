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
      'Selecciona una categoría de ingreso.',
    );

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
      'La categoría seleccionada no está disponible.',
    );

    const inactiveOnEdit = parseIncomeForm(
      values(),
      undefined,
      true,
      { categories: [{ ...incomeCategory, active: false }] },
    );

    expect(inactiveOnEdit.errors).toEqual({});
    expect(inactiveOnEdit.payload).toMatchObject({ categoryId: 1 });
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
