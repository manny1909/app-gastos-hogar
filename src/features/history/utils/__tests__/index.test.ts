import { describe, expect, it } from '@jest/globals';

import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import type { Income } from '@features/incomes/types';
import { formatCurrency } from '@features/expenses/utils';

import {
  filterHistoryMovements,
  formatHistoryDateHeading,
  formatHistoryMovementAmount,
  getHistoryCategoryName,
  getHistoryMovementKey,
  getHistoryMovementTypeLabel,
  groupHistoryMovements,
  mergeHistoryMovements,
} from '../index';

function buildExpense(
  overrides: Partial<ExpenseWithCategory> = {},
): ExpenseWithCategory {
  return {
    id: 1,
    date: '2026-12-29',
    description: 'Almuerzo',
    amount: 65000,
    categoryId: 1,
    categoryName: 'Alimentación',
    classification: 'household',
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
    ...overrides,
  };
}

function buildIncome(overrides: Partial<Income> = {}): Income {
  return {
    id: 1,
    date: '2026-12-29',
    description: 'Salario',
    amount: 1800000,
    category: 'salary',
    origin: 'own',
    categoryId: 2,
    categoryName: 'Salario',
    behavior: 'base',
    createdAt: '2026-12-29T11:00:00.000Z',
    updatedAt: '2026-12-29T11:00:00.000Z',
    ...overrides,
  };
}

describe('mergeHistoryMovements', () => {
  it('mezcla gastos e ingresos en una sola lista', () => {
    const movements = mergeHistoryMovements(
      [buildExpense()],
      [buildIncome()],
    );

    expect(movements).toHaveLength(2);
    expect(movements.map((movement) => movement.kind).sort()).toEqual([
      'expense',
      'income',
    ]);
  });

  it('ordena por fecha descendente y desempata por creación', () => {
    const movements = mergeHistoryMovements(
      [
        buildExpense({
          id: 1,
          date: '2026-12-28',
          createdAt: '2026-12-28T09:00:00.000Z',
        }),
        buildExpense({
          id: 2,
          date: '2026-12-29',
          createdAt: '2026-12-29T09:00:00.000Z',
        }),
      ],
      [
        buildIncome({
          id: 1,
          date: '2026-12-29',
          createdAt: '2026-12-29T10:00:00.000Z',
        }),
      ],
    );

    expect(
      movements.map((movement) => `${movement.kind}-${movement.id}`),
    ).toEqual(['income-1', 'expense-2', 'expense-1']);
  });

  it('usa un desempate determinista cuando la fecha y la creación coinciden', () => {
    const sameCreation = '2026-12-29T10:00:00.000Z';
    const movements = mergeHistoryMovements(
      [
        buildExpense({ id: 1, createdAt: sameCreation }),
        buildExpense({ id: 2, createdAt: sameCreation }),
      ],
      [buildIncome({ id: 2, createdAt: sameCreation })],
    );

    expect(
      movements.map((movement) => `${movement.kind}-${movement.id}`),
    ).toEqual(['expense-2', 'expense-1', 'income-2']);
  });
});

describe('groupHistoryMovements', () => {
  it('agrupa gastos e ingresos de la misma fecha bajo un encabezado', () => {
    const movements = mergeHistoryMovements(
      [
        buildExpense(),
        buildExpense({
          id: 2,
          date: '2026-12-28',
          description: 'Bus',
          categoryName: 'Transporte',
          createdAt: '2026-12-28T08:00:00.000Z',
        }),
      ],
      [
        buildIncome(),
        buildIncome({
          id: 2,
          date: '2026-12-01',
          description: 'Aporte familiar',
          categoryName: 'Aporte familiar',
          createdAt: '2026-12-01T08:00:00.000Z',
        }),
      ],
    );
    const sections = groupHistoryMovements(movements, {
      today: '2026-12-29',
      yesterday: '2026-12-28',
    });

    expect(sections.map((section) => section.title)).toEqual([
      'Hoy',
      'Ayer',
      '1 de diciembre de 2026',
    ]);
    expect(sections[0].data).toHaveLength(2);
    expect(sections[0].data.map((movement) => movement.kind).sort()).toEqual([
      'expense',
      'income',
    ]);
  });

  it('trata las fechas inválidas sin romper la agrupación', () => {
    const movements = mergeHistoryMovements(
      [buildExpense({ date: 'fecha-invalida' })],
      [],
    );
    const sections = groupHistoryMovements(movements, {
      today: '2026-12-29',
      yesterday: '2026-12-28',
    });

    expect(sections).toEqual([
      {
        title: 'Fecha no válida · fecha-invalida',
        data: movements,
      },
    ]);
  });
});

describe('formatHistoryDateHeading', () => {
  it('etiqueta Hoy y Ayer con las fechas de referencia', () => {
    expect(
      formatHistoryDateHeading('2026-12-29', '2026-12-29', '2026-12-28'),
    ).toBe('Hoy');
    expect(
      formatHistoryDateHeading('2026-12-28', '2026-12-29', '2026-12-28'),
    ).toBe('Ayer');
  });

  it('formatea una fecha válida en español', () => {
    expect(
      formatHistoryDateHeading('2026-12-01', '2026-12-29', '2026-12-28'),
    ).toBe('1 de diciembre de 2026');
  });

  it('identifica fechas inválidas', () => {
    expect(
      formatHistoryDateHeading('2026-13-01', '2026-12-29', '2026-12-28'),
    ).toBe('Fecha no válida · 2026-13-01');
  });
});

describe('filterHistoryMovements', () => {
  const movements = mergeHistoryMovements(
    [buildExpense({ date: '2026-12-28' })],
    [buildIncome()],
  );

  it('devuelve todo cuando la búsqueda está vacía', () => {
    expect(filterHistoryMovements(movements, '   ')).toHaveLength(2);
  });

  it('busca por descripción y categoría', () => {
    expect(filterHistoryMovements(movements, 'almuerzo')).toHaveLength(1);
    expect(filterHistoryMovements(movements, 'alimentación')).toHaveLength(1);
    expect(filterHistoryMovements(movements, 'salario')).toHaveLength(1);
  });

  it('busca por tipo de movimiento', () => {
    expect(filterHistoryMovements(movements, 'gasto')).toHaveLength(1);
    expect(filterHistoryMovements(movements, 'ingreso')).toHaveLength(1);
  });

  it('busca por fecha y valor', () => {
    expect(filterHistoryMovements(movements, '2026-12-28')).toHaveLength(1);
    expect(filterHistoryMovements(movements, '65000')).toHaveLength(1);
    expect(filterHistoryMovements(movements, '1.800.000')).toHaveLength(1);
  });

  it('no devuelve coincidencias inexistentes', () => {
    expect(filterHistoryMovements(movements, 'zzbaseline_no_match')).toEqual(
      [],
    );
  });
});

describe('representación del movimiento', () => {
  const expense = mergeHistoryMovements([buildExpense()], [])[0];
  const income = mergeHistoryMovements([], [buildIncome()])[0];

  it('etiqueta el tipo con texto', () => {
    expect(getHistoryMovementTypeLabel(expense)).toBe('Gasto');
    expect(getHistoryMovementTypeLabel(income)).toBe('Ingreso');
  });

  it('usa signo negativo para gastos y positivo para ingresos', () => {
    expect(formatHistoryMovementAmount(expense)).toBe(
      `− ${formatCurrency(65000)}`,
    );
    expect(formatHistoryMovementAmount(income)).toBe(
      `+ ${formatCurrency(1800000)}`,
    );
  });

  it('usa un nombre comprensible cuando no hay categoría', () => {
    const uncategorized = mergeHistoryMovements(
      [buildExpense({ categoryName: undefined })],
      [],
    )[0];

    expect(getHistoryCategoryName(uncategorized)).toBe('Sin categoría');
  });

  it('genera una clave estable por tipo e identificador', () => {
    expect(getHistoryMovementKey(expense)).toBe('expense-1');
    expect(getHistoryMovementKey(income)).toBe('income-1');
  });
});
