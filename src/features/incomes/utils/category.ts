import type {
  Category,
  CategoryBehavior,
  IncomeBehavior,
} from '@features/expenses/types';
import {
  isLoanIncomeBehavior,
  isValidIncomeBehaviorCombination,
  validateCategoryConfiguration,
  validateCategoryForIncome,
  type CategoryRuleInput,
} from '@features/expenses/utils/categoryRules';
import type { IncomeCategory, IncomeOrigin } from '../types';

export type IncomeCategorySnapshot = {
  origin: IncomeOrigin;
  behavior: IncomeBehavior;
  legacyCategory: IncomeCategory;
};

export type IncomeClassification = {
  origin: IncomeOrigin;
  behavior: CategoryBehavior;
  legacyCategory: IncomeCategory;
};

export type IncomeClassificationSource = {
  category?: CategoryRuleInput | null;
  storedBehavior?: string | null;
};

/**
 * Deriva el origen y el comportamiento del ingreso a partir de la categoría.
 * Estos valores se guardan como instantánea en el movimiento (D2/D5).
 */
export function deriveIncomeCategorySnapshot(
  category: Pick<Category, 'nature' | 'incomeOrigin' | 'behavior'>,
): IncomeCategorySnapshot {
  if (category.nature !== 'income') {
    throw new Error('La categoría seleccionada no es de ingreso.');
  }

  const validation = validateCategoryConfiguration(category);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const origin = category.incomeOrigin as IncomeOrigin;
  const behavior = category.behavior as IncomeBehavior;

  return {
    origin,
    behavior,
    legacyCategory: legacyCategoryForBehavior(behavior),
  };
}

/**
 * Clasifica un ingreso leído de la base de datos usando la categoría actual
 * (de donde se deriva el origen) y el comportamiento guardado como instantánea
 * cuando sigue siendo válido para ese origen.
 */
export function resolveIncomeClassification(
  source: IncomeClassificationSource,
): IncomeClassification {
  const category = source.category;

  if (!category) {
    throw new Error(
      'El ingreso no tiene una categoría válida. Corrígela en Categorías.',
    );
  }

  if (category.nature === 'special') {
    return resolveSpecialLoanIncomeClassification(category, source.storedBehavior);
  }

  const validation = validateCategoryForIncome(category, {
    requireActive: false,
  });

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const origin = category.incomeOrigin as IncomeOrigin;
  const configuredBehavior = category.behavior as IncomeBehavior;
  const storedBehavior = mapStoredIncomeBehavior(source.storedBehavior);
  const behavior =
    storedBehavior &&
    isValidIncomeBehaviorCombination(origin, storedBehavior)
      ? storedBehavior
      : configuredBehavior;

  return {
    origin,
    behavior,
    legacyCategory: legacyCategoryForBehavior(behavior),
  };
}

function resolveSpecialLoanIncomeClassification(
  category: CategoryRuleInput,
  storedBehavior: string | null | undefined,
): IncomeClassification {
  const origin =
    category.incomeOrigin === 'own' || category.incomeOrigin === 'family'
      ? category.incomeOrigin
      : undefined;

  const configuredBehavior = isLoanIncomeBehavior(category.behavior)
    ? category.behavior
    : undefined;
  const stored = isLoanIncomeBehavior(storedBehavior)
    ? storedBehavior
    : undefined;
  const behavior = stored ?? configuredBehavior;

  if (!origin || !behavior) {
    throw new Error(
      'La categoría especial de préstamo del ingreso no es válida. Corrígela en Categorías.',
    );
  }

  return {
    origin,
    behavior: behavior as CategoryBehavior,
    legacyCategory: 'other',
  };
}

export function getIncomeCategoryOrigin(
  category?: Pick<Category, 'nature' | 'incomeOrigin'> | null,
): IncomeOrigin | undefined {
  if (category?.nature !== 'income') {
    return undefined;
  }

  return category.incomeOrigin === 'own' || category.incomeOrigin === 'family'
    ? category.incomeOrigin
    : undefined;
}

function mapStoredIncomeBehavior(
  value: string | null | undefined,
): IncomeBehavior | undefined {
  if (
    value === 'base' ||
    value === 'additional' ||
    value === 'family_contribution'
  ) {
    return value;
  }

  return undefined;
}

function legacyCategoryForBehavior(
  behavior: IncomeBehavior,
): IncomeCategory {
  if (behavior === 'base') {
    return 'salary';
  }

  if (behavior === 'family_contribution') {
    return 'family_contribution';
  }

  return 'other';
}
