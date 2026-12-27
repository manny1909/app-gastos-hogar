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
});
