import { describe, expect, it } from '@jest/globals';

import { parseIncomeForm, type IncomeFormValues } from '@features/incomes/utils';

function values(overrides: Partial<IncomeFormValues> = {}): IncomeFormValues {
  return {
    amount: '150000',
    category: 'salary',
    origin: 'own',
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
      category: 'salary',
      origin: 'own',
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

  it('rechaza una categoría u origen no permitidos', () => {
    const result = parseIncomeForm(
      values({
        category: 'invalid' as IncomeFormValues['category'],
        origin: 'invalid' as IncomeFormValues['origin'],
      }),
      undefined,
      false,
    );

    expect(result.payload).toBeNull();
    expect(result.errors.category).toBe('Selecciona una categoría de ingreso.');
    expect(result.errors.origin).toBe(
      'Selecciona si el ingreso es propio o familiar.',
    );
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
      category: 'salary',
      origin: 'own',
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
      category: 'salary',
      origin: 'own',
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
