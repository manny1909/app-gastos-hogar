import type {
  CategoryBehavior,
  CategoryIncomeOrigin,
  CategoryNature,
  ExpenseClassification,
  HouseholdComparisonGroup,
} from '@features/expenses/types';

export type SystemCategorySpec = {
  systemKey: string;
  name: string;
  nature: CategoryNature;
  classification?: ExpenseClassification;
  incomeOrigin?: CategoryIncomeOrigin;
  behavior?: CategoryBehavior;
  comparisonGroup?: HouseholdComparisonGroup;
};

export const INITIAL_EXPENSE_CATEGORY_SPECS: ReadonlyArray<{
  id: number;
  spec: SystemCategorySpec;
}> = [
  {
    id: 1,
    spec: {
      systemKey: 'expense_food',
      name: 'Alimentación',
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Alimentación',
    },
  },
  {
    id: 2,
    spec: {
      systemKey: 'expense_housing',
      name: 'Vivienda',
      nature: 'expense',
      classification: 'household',
    },
  },
  {
    id: 3,
    spec: {
      systemKey: 'expense_transport',
      name: 'Transporte',
      nature: 'expense',
      classification: 'personal',
    },
  },
  {
    id: 4,
    spec: {
      systemKey: 'expense_services',
      name: 'Servicios',
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Servicios',
    },
  },
  {
    id: 5,
    spec: {
      systemKey: 'expense_health',
      name: 'Salud',
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Salud',
    },
  },
  {
    id: 6,
    spec: {
      systemKey: 'expense_other',
      name: 'Otros',
      nature: 'expense',
      classification: 'household',
      comparisonGroup: 'Otros',
    },
  },
];

export const INCOME_CATEGORY_SPECS: readonly SystemCategorySpec[] = [
  {
    systemKey: 'income_salary',
    name: 'Salario',
    nature: 'income',
    incomeOrigin: 'own',
    behavior: 'base',
  },
  {
    systemKey: 'income_family_contribution',
    name: 'Aporte familiar',
    nature: 'income',
    incomeOrigin: 'family',
    behavior: 'family_contribution',
  },
  {
    systemKey: 'income_other',
    name: 'Otros ingresos',
    nature: 'income',
    incomeOrigin: 'own',
    behavior: 'additional',
  },
  {
    systemKey: 'income_other_family',
    name: 'Otros aportes familiares',
    nature: 'income',
    incomeOrigin: 'family',
    behavior: 'additional',
  },
];

export const LOAN_CATEGORY_SPECS: readonly SystemCategorySpec[] = [
  {
    systemKey: 'loan_lent',
    name: 'Préstamo realizado',
    nature: 'special',
    behavior: 'loan_lent',
  },
  {
    systemKey: 'loan_borrowed',
    name: 'Préstamo recibido',
    nature: 'special',
    incomeOrigin: 'own',
    behavior: 'loan_borrowed',
  },
  {
    systemKey: 'loan_recovery',
    name: 'Recuperación de préstamo',
    nature: 'special',
    incomeOrigin: 'own',
    behavior: 'loan_recovery',
  },
  {
    systemKey: 'loan_repayment',
    name: 'Devolución de préstamo',
    nature: 'special',
    behavior: 'loan_repayment',
  },
];

const CANONICAL_INCOME_BY_PAIR: Record<string, SystemCategorySpec> = {
  'salary:own': INCOME_CATEGORY_SPECS[0],
  'family_contribution:family': INCOME_CATEGORY_SPECS[1],
  'other:own': INCOME_CATEGORY_SPECS[2],
  'other:family': INCOME_CATEGORY_SPECS[3],
};

const LEGACY_CATEGORY_LABELS: Record<string, string> = {
  salary: 'Salario',
  family_contribution: 'Aporte familiar',
  other: 'Otros ingresos',
};

function legacyCategoryLabel(category: string): string {
  return LEGACY_CATEGORY_LABELS[category] ?? category;
}

function sanitizeKeyPart(value: string): string {
  const sanitized = value
    .trim()
    .toLocaleLowerCase('es-CO')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return sanitized || 'desconocido';
}

function normalizeOrigin(origin: string): CategoryIncomeOrigin {
  return origin.trim().toLocaleLowerCase('es-CO') === 'family'
    ? 'family'
    : 'own';
}

function behaviorForLegacyPair(
  category: string,
  origin: CategoryIncomeOrigin,
): CategoryBehavior {
  const normalized = category.trim().toLocaleLowerCase('es-CO');

  if (origin === 'family') {
    return normalized === 'family_contribution'
      ? 'family_contribution'
      : 'additional';
  }

  return normalized === 'other' ? 'additional' : 'base';
}

export function resolveLegacyIncomeCategory(
  category: string,
  origin: string,
): SystemCategorySpec {
  const normalizedCategory = category.trim().toLocaleLowerCase('es-CO');
  const normalizedOrigin = normalizeOrigin(origin);
  const pairKey = `${normalizedCategory}:${normalizedOrigin}`;
  const canonical = CANONICAL_INCOME_BY_PAIR[pairKey];

  if (canonical) {
    return canonical;
  }

  const baseLabel =
    LEGACY_CATEGORY_LABELS[normalizedCategory] ||
    category.trim() ||
    legacyCategoryLabel(normalizedCategory);
  const suffix = normalizedOrigin === 'family' ? '(familiar)' : '(propio)';

  return {
    systemKey: `income_legacy_${sanitizeKeyPart(normalizedCategory)}_${normalizedOrigin}`,
    name: `${baseLabel} ${suffix}`,
    nature: 'income',
    incomeOrigin: normalizedOrigin,
    behavior: behaviorForLegacyPair(normalizedCategory, normalizedOrigin),
  };
}

export function getLegacyIncomeCategoryCode(
  behavior?: CategoryBehavior | null,
): 'salary' | 'family_contribution' | 'other' {
  if (behavior === 'base') {
    return 'salary';
  }

  if (behavior === 'family_contribution') {
    return 'family_contribution';
  }

  return 'other';
}
