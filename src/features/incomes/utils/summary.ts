import type { CategoryBehavior } from '@features/expenses/types';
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
 * Clasifica cada ingreso una sola vez usando los datos guardados en el
 * movimiento (instantánea):
 * - Aportes familiares: origen familiar (incluye aportes familiares adicionales).
 * - Ingresos adicionales: origen propio con comportamiento adicional o
 *   provenientes de préstamos (recuperaciones y préstamos recibidos).
 * - Ingresos propios base: el resto de ingresos de origen propio.
 * Así, ingresos propios = base + adicionales, sin duplicar montos.
 */
export function summarizeIncomes(incomes: readonly Income[]): IncomeSummary {
  let ownBaseIncome = 0;
  let additionalIncome = 0;
  let familyContribution = 0;
  let total = 0;

  for (const income of incomes) {
    total += income.amount;
    const behavior = resolveIncomeBehavior(income);

    if (income.origin === 'family') {
      familyContribution += income.amount;
    } else if (
      behavior === 'additional' ||
      behavior === 'loan_borrowed' ||
      behavior === 'loan_recovery'
    ) {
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

function resolveIncomeBehavior(income: Income): CategoryBehavior {
  if (income.behavior) {
    return income.behavior;
  }

  if (income.category === 'other') {
    return 'additional';
  }

  if (income.category === 'family_contribution') {
    return 'family_contribution';
  }

  return 'base';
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
