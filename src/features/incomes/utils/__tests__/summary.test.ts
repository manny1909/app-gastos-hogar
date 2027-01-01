import { describe, expect, it } from '@jest/globals';

import type { Income } from '@features/incomes/types';
import {
  calculateMonthlyFlows,
  getIncomeCategoryLabel,
  getIncomeOriginLabel,
  summarizeIncomes,
} from '@features/incomes/utils';

function makeIncome(
  overrides: Partial<Income> & Pick<Income, 'amount' | 'category' | 'origin'>,
): Income {
  return {
    id: 1,
    date: '2026-12-10',
    description: 'Ingreso',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
    ...overrides,
  };
}

describe('income summary', () => {
  it('clasifica cada ingreso una sola vez sin duplicar montos', () => {
    const incomes: Income[] = [
      makeIncome({ id: 1, amount: 2000000, category: 'salary', origin: 'own' }),
      makeIncome({ id: 2, amount: 300000, category: 'other', origin: 'own' }),
      makeIncome({
        id: 3,
        amount: 500000,
        category: 'family_contribution',
        origin: 'family',
      }),
      makeIncome({ id: 4, amount: 100000, category: 'other', origin: 'family' }),
    ];

    const summary = summarizeIncomes(incomes);

    expect(summary).toEqual({
      count: 4,
      total: 2900000,
      ownIncome: 2300000,
      ownBaseIncome: 2000000,
      additionalIncome: 300000,
      familyContribution: 600000,
    });
    expect(
      summary.ownBaseIncome +
        summary.additionalIncome +
        summary.familyContribution,
    ).toBe(summary.total);
  });

  it('calcula los dos flujos aprobados DF-05', () => {
    const summary = summarizeIncomes([
      makeIncome({ amount: 2000000, category: 'salary', origin: 'own' }),
      makeIncome({ amount: 300000, category: 'other', origin: 'own' }),
      makeIncome({
        amount: 500000,
        category: 'family_contribution',
        origin: 'family',
      }),
    ]);

    const flows = calculateMonthlyFlows(summary, 1500000);

    expect(flows.ownResult).toBe(800000);
    expect(flows.familyResult).toBe(1300000);
    expect(flows.familyResult).toBe(summary.total - 1500000);
  });

  it('muestra resultados negativos sin ocultarlos y admite mes vacío', () => {
    const empty = summarizeIncomes([]);
    expect(empty).toEqual({
      count: 0,
      total: 0,
      ownIncome: 0,
      ownBaseIncome: 0,
      additionalIncome: 0,
      familyContribution: 0,
    });

    const flows = calculateMonthlyFlows(
      summarizeIncomes([
        makeIncome({ amount: 100000, category: 'salary', origin: 'own' }),
      ]),
      250000,
    );

    expect(flows).toEqual({ ownResult: -150000, familyResult: -150000 });
  });

  it('prioriza el comportamiento guardado en cada movimiento sobre la categoría antigua', () => {
    const summary = summarizeIncomes([
      makeIncome({
        id: 1,
        amount: 100000,
        category: 'salary',
        origin: 'own',
        behavior: 'additional',
      }),
      makeIncome({
        id: 2,
        amount: 200000,
        category: 'other',
        origin: 'own',
        behavior: 'base',
      }),
      makeIncome({
        id: 3,
        amount: 300000,
        category: 'other',
        origin: 'family',
        behavior: 'additional',
      }),
    ]);

    expect(summary).toMatchObject({
      total: 600000,
      ownIncome: 300000,
      ownBaseIncome: 200000,
      additionalIncome: 100000,
      familyContribution: 300000,
    });
  });

  it('cuenta los movimientos de préstamo una sola vez en total y flujos', () => {
    const summary = summarizeIncomes([
      makeIncome({
        amount: 1000000,
        category: 'salary',
        origin: 'own',
        behavior: 'base',
      }),
      makeIncome({
        amount: 500000,
        category: 'other',
        origin: 'own',
        behavior: 'loan_recovery',
      }),
      makeIncome({
        amount: 400000,
        category: 'family_contribution',
        origin: 'family',
        behavior: 'family_contribution',
      }),
    ]);

    expect(summary).toMatchObject({
      total: 1900000,
      ownIncome: 1500000,
      additionalIncome: 500000,
      familyContribution: 400000,
    });

    const flows = calculateMonthlyFlows(summary, 800000);
    expect(flows).toEqual({ ownResult: 700000, familyResult: 1100000 });
    expect(flows.familyResult).toBe(summary.total - 800000);
  });

  it('separa Salario, aporte familiar, aporte familiar adicional y propio adicional', () => {
    const summary = summarizeIncomes([
      makeIncome({
        id: 1,
        amount: 2000000,
        category: 'salary',
        origin: 'own',
        behavior: 'base',
      }),
      makeIncome({
        id: 2,
        amount: 500000,
        category: 'family_contribution',
        origin: 'family',
        behavior: 'family_contribution',
      }),
      makeIncome({
        id: 3,
        amount: 150000,
        category: 'other',
        origin: 'family',
        behavior: 'additional',
      }),
      makeIncome({
        id: 4,
        amount: 250000,
        category: 'other',
        origin: 'own',
        behavior: 'additional',
      }),
    ]);

    expect(summary).toEqual({
      count: 4,
      total: 2900000,
      ownIncome: 2250000,
      ownBaseIncome: 2000000,
      additionalIncome: 250000,
      familyContribution: 650000,
    });

    const flows = calculateMonthlyFlows(summary, 1000000);
    expect(flows).toEqual({ ownResult: 1250000, familyResult: 1900000 });
  });

  it('usa etiquetas claras para categorías y orígenes', () => {
    expect(getIncomeCategoryLabel('salary')).toBe('Salario');
    expect(getIncomeCategoryLabel('family_contribution')).toBe('Aporte familiar');
    expect(getIncomeCategoryLabel('other')).toBe('Otros ingresos');
    expect(getIncomeCategoryLabel('other', 'Otros aportes familiares')).toBe(
      'Otros aportes familiares',
    );
    expect(getIncomeOriginLabel('own')).toBe('Propio');
    expect(getIncomeOriginLabel('family')).toBe('Aportes familiares');
  });
});
