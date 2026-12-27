import type { Income } from '@features/incomes/types';

export type IncomeSummary = {
  count: number;
  total: number;
  ownIncome: number;
  ownBaseIncome: number;
  additionalIncome: number;
  familyContribution: number;
};

export type MonthlyFlows = {
  ownResult: number;
  familyResult: number;
};

/**
 * Clasifica cada ingreso una sola vez:
 * - Aportes familiares: origen familiar.
 * - Ingresos adicionales: origen propio con categoría "Otros ingresos".
 * - Ingresos propios base: el resto de ingresos de origen propio.
 *
 * Así, ingresos propios = base + adicionales, sin duplicar montos.
 */
export function summarizeIncomes(incomes: readonly Income[]): IncomeSummary {
  let ownBaseIncome = 0;
  let additionalIncome = 0;
  let familyContribution = 0;
  let total = 0;

  for (const income of incomes) {
    total += income.amount;

    if (income.origin === 'family') {
      familyContribution += income.amount;
    } else if (income.category === 'other') {
      additionalIncome += income.amount;
    } else {
      ownBaseIncome += income.amount;
    }
  }

  return {
    count: incomes.length,
    total,
    ownIncome: ownBaseIncome + additionalIncome,
    ownBaseIncome,
    additionalIncome,
    familyContribution,
  };
}

/**
 * Flujos mensuales aprobados (DF-05):
 * 1. Ingresos propios base - gastos totales + ingresos adicionales.
 * 2. Resultado anterior + aportes familiares recibidos.
 *
 * Son indicadores informativos: no crean movimientos ni representan ahorro.
 */
export function calculateMonthlyFlows(
  summary: IncomeSummary,
  totalExpenses: number,
): MonthlyFlows {
  const ownResult =
    summary.ownBaseIncome - totalExpenses + summary.additionalIncome;

  return {
    ownResult,
    familyResult: ownResult + summary.familyContribution,
  };
}
