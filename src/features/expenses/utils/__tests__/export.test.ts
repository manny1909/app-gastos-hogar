import { describe, expect, it } from '@jest/globals';

import { expensesAndIncomesToCsv, expensesToCsv } from '../export';

describe('expensesToCsv', () => {
  it('exports headers and expenses using a spreadsheet-friendly separator', () => {
    const csv = expensesToCsv([
      {
        id: 1,
        date: '2026-12-24',
        description: 'Compra, mercado',
        amount: 12500,
        categoryId: 1,
        classification: 'personal',
        categoryName: 'Alimentación',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 2,
        date: '2026-12-25',
        description: 'Leche',
        amount: 5000,
        categoryId: 1,
        classification: 'household',
        categoryName: 'Alimentación',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toBe(
      '\uFEFF"Fecha";"Descripción";"Valor COP";"Categoría";"Clasificación"\r\n' +
        '"2026-12-24";"Compra, mercado";"12500";"Alimentación";"Personal"\r\n' +
        '"2026-12-25";"Leche";"5000";"Alimentación";"Del hogar"',
    );
  });

  it('keeps the previous five-column format for existing expense-only exports', () => {
    const csv = expensesToCsv([
      {
        id: 3,
        date: '2026-12-26',
        description: 'Transporte',
        amount: 2400,
        categoryId: 2,
        classification: 'household',
        categoryName: 'Otros',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toBe(
      '\uFEFF"Fecha";"Descripción";"Valor COP";"Categoría";"Clasificación"\r\n' +
        '"2026-12-26";"Transporte";"2400";"Otros";"Del hogar"',
    );
  });

  it('exports incomes and expenses with explicit movement type and origin', () => {
    const csv = expensesAndIncomesToCsv(
      [
        {
          id: 1,
          date: '2026-12-24',
          description: 'Mercado',
          amount: 12500,
          categoryId: 1,
          classification: 'household',
          categoryName: 'Alimentación',
          createdAt: '',
          updatedAt: '',
        },
      ],
      [
        {
          id: 2,
          date: '2026-12-25',
          description: 'Pago',
          amount: 900000,
          category: 'salary',
          origin: 'own',
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 3,
          date: '2026-12-26',
          description: 'Apoyo',
          amount: 200000,
          category: 'family_contribution',
          origin: 'family',
          createdAt: '',
          updatedAt: '',
        },
      ],
    );

    expect(csv).toBe(
      '\uFEFF"Fecha";"Descripción";"Valor COP";"Categoría";"Clasificación";"Tipo de movimiento";"Origen"\r\n' +
        '"2026-12-24";"Mercado";"12500";"Alimentación";"Del hogar";"Gasto";""\r\n' +
        '"2026-12-25";"Pago";"900000";"Salario";"";"Ingreso";"Propio"\r\n' +
        '"2026-12-26";"Apoyo";"200000";"Aporte familiar";"";"Ingreso";"Aporte familiar"',
    );
  });

  it('supports income-only exports without adding savings or calculated totals', () => {
    const csv = expensesAndIncomesToCsv([], [
      {
        id: 4,
        date: '2026-12-27',
        description: 'Ingreso extra',
        amount: 50000,
        category: 'other',
        origin: 'own',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toContain('"Ingreso extra";"50000";"Otros ingresos";"";"Ingreso";"Propio"');
    expect(csv).not.toMatch(/ahorro|saldo|disponible/i);
  });

  it('usa la categoría guardada en el movimiento para ingresos especiales', () => {
    const csv = expensesAndIncomesToCsv([], [
      {
        id: 5,
        date: '2026-12-28',
        description: 'Recuperación',
        amount: 250000,
        category: 'other',
        origin: 'own',
        categoryId: 12,
        categoryName: 'Recuperación de préstamo',
        behavior: 'loan_recovery',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toContain(
      '"2026-12-28";"Recuperación";"250000";"Recuperación de préstamo";"";"Ingreso";"Propio"',
    );
  });

  it('escapes quotes and protects text that could be a spreadsheet formula', () => {
    const csv = expensesToCsv([
      {
        id: 1,
        date: '2026-12-24',
        description: '=HYPERLINK("https://example.invalid")',
        amount: 500,
        categoryId: undefined,
        categoryName: undefined,
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toContain(`"'=HYPERLINK(""https://example.invalid"")"`);
    expect(csv).toContain('"Sin categoría"');
    expect(csv).toContain('"Sin clasificar"');
  });

  it('protege el nombre de categoría de ingreso contra fórmulas de hoja de cálculo', () => {
    const csv = expensesAndIncomesToCsv([], [
      {
        id: 6,
        date: '2026-12-28',
        description: 'Ingreso',
        amount: 1000,
        category: 'other',
        origin: 'own',
        categoryId: 20,
        categoryName: '=SUMA(A1:A2)',
        behavior: 'additional',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toContain(
      '"Ingreso";"1000";"\'=SUMA(A1:A2)";"";"Ingreso";"Propio"',
    );
  });
});
