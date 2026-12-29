import type {
  ExpenseClassification,
  HouseholdComparisonGroup,
} from '@features/expenses/types';
import {
  HOUSEHOLD_COMPARISON_GROUPS,
} from '@features/expenses/types';

export const HOUSEHOLD_COMPARISON_CATEGORIES = HOUSEHOLD_COMPARISON_GROUPS;

export type HouseholdComparisonCategory = HouseholdComparisonGroup;

export type HouseholdCategoryTotal = {
  category: HouseholdComparisonCategory;
  count: number;
  total: number;
};

export type HouseholdSpendingSummary = {
  categories: HouseholdCategoryTotal[];
  count: number;
  total: number;
};

export type FamilyComparison = {
  difference: number;
  familyContributions: number;
  householdSpending: number;
  status: 'contributions_exceed' | 'equal' | 'spending_exceeds';
  statusLabel: string;
};

type HouseholdExpense = {
  amount: number;
  comparisonGroup?: HouseholdComparisonGroup;
  classification?: ExpenseClassification;
};

const GROUP_BY_NORMALIZED_NAME: Record<string, HouseholdComparisonCategory> =
  {
    alimentacion: 'Alimentación',
    servicios: 'Servicios',
    salud: 'Salud',
    otros: 'Otros',
  };

function normalizeGroupName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase('es-CO')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function getHouseholdComparisonCategory(
  value?: string,
): HouseholdComparisonCategory | null {
  if (!value) {
    return null;
  }

  return GROUP_BY_NORMALIZED_NAME[normalizeGroupName(value)] ?? null;
}

/**
 * Gasto real del hogar (RF-06):
 * - Solo gastos clasificados explícitamente como "Del hogar".
 * - Solo gastos cuya instantánea tenga uno de los grupos aprobados (DF-02).
 * - Cada gasto se cuenta una sola vez.
 * - Los gastos sin clasificar no se suman.
 * - No depende del nombre visible de la categoría.
 */
export function summarizeHouseholdRealSpending(
  expenses: readonly HouseholdExpense[],
): HouseholdSpendingSummary {
  const totals = new Map<HouseholdComparisonCategory, HouseholdCategoryTotal>(
    HOUSEHOLD_COMPARISON_CATEGORIES.map((category) => [
      category,
      { category, count: 0, total: 0 },
    ]),
  );

  for (const expense of expenses) {
    if (expense.classification !== 'household') {
      continue;
    }

    const category = expense.comparisonGroup
      ? getHouseholdComparisonCategory(expense.comparisonGroup)
      : null;

    if (!category) {
      continue;
    }

    const row = totals.get(category);

    if (row) {
      row.count += 1;
      row.total += expense.amount;
    }
  }

  const categories = HOUSEHOLD_COMPARISON_CATEGORIES.map((category) => {
    const row = totals.get(category);
    return row ?? { category, count: 0, total: 0 };
  });

  return {
    categories,
    count: categories.reduce((sum, row) => sum + row.count, 0),
    total: categories.reduce((sum, row) => sum + row.total, 0),
  };
}

/**
 * Comparación informativa entre aportes familiares recibidos y gasto real
 * del hogar en las categorías aplicables. No crea movimientos ni ahorro.
 */
export function compareFamilyContributions(
  familyContributions: number,
  householdSpending: number,
): FamilyComparison {
  const difference = familyContributions - householdSpending;

  if (difference > 0) {
    return {
      difference,
      familyContributions,
      householdSpending,
      status: 'contributions_exceed',
      statusLabel: 'Los aportes superan el gasto del hogar',
    };
  }

  if (difference < 0) {
    return {
      difference,
      familyContributions,
      householdSpending,
      status: 'spending_exceeds',
      statusLabel: 'El gasto del hogar supera los aportes',
    };
  }

  return {
    difference,
    familyContributions,
    householdSpending,
    status: 'equal',
    statusLabel: 'Los aportes cubren exactamente el gasto del hogar',
  };
}
