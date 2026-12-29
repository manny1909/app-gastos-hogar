import type {
  Category,
  IncomeBehavior,
} from '@features/expenses/types';
import type { IncomeCategory, IncomeOrigin } from '../types';

export type IncomeCategorySnapshot = {
  origin: IncomeOrigin;
  behavior: IncomeBehavior;
  legacyCategory: IncomeCategory;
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

  const origin = category.incomeOrigin;

  if (origin !== 'own' && origin !== 'family') {
    throw new Error('La categoría de ingreso no tiene un origen válido.');
  }

  const behavior = resolveIncomeBehavior(origin, category.behavior);

  return {
    origin,
    behavior,
    legacyCategory: legacyCategoryForBehavior(behavior),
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

function resolveIncomeBehavior(
  origin: IncomeOrigin,
  behavior: Category['behavior'],
): IncomeBehavior {
  if (origin === 'own') {
    if (behavior === 'base' || behavior === 'additional') {
      return behavior;
    }

    if (behavior == null) {
      return 'base';
    }

    throw new Error(
      'La categoría de ingreso propio tiene un comportamiento no válido.',
    );
  }

  if (behavior === 'family_contribution' || behavior === 'additional') {
    return behavior;
  }

  if (behavior == null) {
    return 'family_contribution';
  }

  throw new Error(
    'La categoría de ingreso familiar tiene un comportamiento no válido.',
  );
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
