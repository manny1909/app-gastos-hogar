import {
  HOUSEHOLD_COMPARISON_GROUPS,
  type Category,
  type ExpenseClassification,
  type HouseholdComparisonGroup,
} from '@features/expenses/types';

export type CategoryRuleInput = {
  nature?: string | null;
  classification?: string | null;
  incomeOrigin?: string | null;
  behavior?: string | null;
  comparisonGroup?: string | null;
  active?: boolean | null;
  systemKey?: string | null;
};

export type CategoryValidationResult =
  | { valid: true }
  | { valid: false; error: string };

const VALID_INCOME_BEHAVIORS = [
  'base',
  'additional',
  'family_contribution',
] as const;

const LOAN_BEHAVIORS = [
  'loan_lent',
  'loan_borrowed',
  'loan_recovery',
  'loan_repayment',
] as const;

const LOAN_INCOME_BEHAVIORS = ['loan_borrowed', 'loan_recovery'] as const;

const LOAN_EXPENSE_BEHAVIORS = ['loan_lent', 'loan_repayment'] as const;

export type CategoryValidationOptions = {
  requireActive?: boolean;
  allowLoanFlow?: boolean;
};

function invalid(error: string): CategoryValidationResult {
  return { valid: false, error };
}

function valid(): CategoryValidationResult {
  return { valid: true };
}

export function isValidIncomeBehaviorCombination(
  origin: string | null | undefined,
  behavior: string | null | undefined,
): boolean {
  if (origin === 'own') {
    return behavior === 'base' || behavior === 'additional';
  }

  if (origin === 'family') {
    return behavior === 'family_contribution' || behavior === 'additional';
  }

  return false;
}

export function isLoanIncomeBehavior(
  behavior: string | null | undefined,
): boolean {
  return (
    behavior === LOAN_INCOME_BEHAVIORS[0] ||
    behavior === LOAN_INCOME_BEHAVIORS[1]
  );
}

export function isLoanExpenseBehavior(
  behavior: string | null | undefined,
): boolean {
  return (
    behavior === LOAN_EXPENSE_BEHAVIORS[0] ||
    behavior === LOAN_EXPENSE_BEHAVIORS[1]
  );
}

/**
 * Valida la configuración intrínseca de una categoría (sin exigir que esté
 * activa). Es la única definición de las combinaciones válidas y la comparten
 * formularios, repositorios y lectura de movimientos.
 */
export function validateCategoryConfiguration(
  category: CategoryRuleInput | null | undefined,
): CategoryValidationResult {
  if (!category) {
    return invalid(
      'La categoría seleccionada ya no existe. Elige otra o créala en Categorías.',
    );
  }

  if (category.nature === 'special') {
    if (
      !category.behavior ||
      !(LOAN_BEHAVIORS as readonly string[]).includes(category.behavior)
    ) {
      return invalid(
        'La categoría especial de préstamo no tiene un comportamiento válido. Corrígela en Categorías.',
      );
    }

    return valid();
  }

  if (category.nature === 'expense') {
    if (
      category.classification !== 'personal' &&
      category.classification !== 'household'
    ) {
      return invalid(
        'La categoría de gasto no tiene una clasificación válida. Corrígela en Categorías.',
      );
    }

    if (
      category.comparisonGroup != null &&
      !(HOUSEHOLD_COMPARISON_GROUPS as readonly string[]).includes(
        category.comparisonGroup,
      )
    ) {
      return invalid(
        'La categoría de gasto tiene un grupo de comparación no válido. Corrígela en Categorías.',
      );
    }

    return valid();
  }

  if (category.nature === 'income') {
    if (category.incomeOrigin !== 'own' && category.incomeOrigin !== 'family') {
      return invalid(
        'La categoría de ingreso no tiene un origen válido. Corrígela en Categorías.',
      );
    }

    if (
      !category.behavior ||
      !(VALID_INCOME_BEHAVIORS as readonly string[]).includes(
        category.behavior,
      )
    ) {
      return invalid(
        'La categoría de ingreso no tiene un comportamiento válido. Corrígela en Categorías.',
      );
    }

    if (
      !isValidIncomeBehaviorCombination(
        category.incomeOrigin,
        category.behavior,
      )
    ) {
      if (category.incomeOrigin === 'own') {
        return invalid(
          'La categoría de ingreso tiene un comportamiento no válido: un ingreso propio no puede ser un aporte familiar. Corrígela en Categorías.',
        );
      }

      return invalid(
        'La categoría de ingreso tiene un comportamiento no válido: un aporte familiar no puede ser un ingreso base. Corrígela en Categorías.',
      );
    }

    return valid();
  }

  return invalid(
    'La categoría no tiene una naturaleza válida. Corrígela en Categorías.',
  );
}

export function validateCategoryForExpense(
  category: CategoryRuleInput | null | undefined,
  options: CategoryValidationOptions = {},
): CategoryValidationResult {
  if (!category) {
    return invalid(
      'La categoría seleccionada ya no existe. Elige otra o créala en Categorías.',
    );
  }

  if (category.nature === 'special') {
    if (!options.allowLoanFlow) {
      return invalid(
        'La categoría seleccionada es especial de préstamo y no se puede usar en un gasto normal.',
      );
    }

    const configuration = validateCategoryConfiguration(category);

    if (!configuration.valid) {
      return configuration;
    }

    if (!isLoanExpenseBehavior(category.behavior)) {
      return invalid(
        'La categoría seleccionada corresponde a un préstamo recibido o recuperación y no se puede usar en un gasto.',
      );
    }

    if (options.requireActive !== false && category.active === false) {
      return invalid(
        'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
      );
    }

    return valid();
  }

  if (category.nature !== 'expense') {
    return invalid(
      'La categoría seleccionada no es de gasto. Elige una categoría de gasto.',
    );
  }

  if (options.requireActive !== false && category.active === false) {
    return invalid(
      'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
    );
  }

  return validateCategoryConfiguration(category);
}

export function validateCategoryForIncome(
  category: CategoryRuleInput | null | undefined,
  options: CategoryValidationOptions = {},
): CategoryValidationResult {
  if (!category) {
    return invalid(
      'La categoría seleccionada ya no existe. Elige otra o créala en Categorías.',
    );
  }

  if (category.nature === 'special') {
    if (!options.allowLoanFlow) {
      return invalid(
        'La categoría seleccionada es especial de préstamo y no se puede usar en un ingreso normal.',
      );
    }

    const configuration = validateCategoryConfiguration(category);

    if (!configuration.valid) {
      return configuration;
    }

    if (!isLoanIncomeBehavior(category.behavior)) {
      return invalid(
        'La categoría seleccionada corresponde a un préstamo realizado o devolución y no se puede usar en un ingreso.',
      );
    }

    if (options.requireActive !== false && category.active === false) {
      return invalid(
        'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
      );
    }

    return valid();
  }

  if (category.nature !== 'income') {
    return invalid(
      'La categoría seleccionada no es de ingreso. Elige una categoría de ingreso.',
    );
  }

  if (options.requireActive !== false && category.active === false) {
    return invalid(
      'La categoría seleccionada está inactiva. Actívala en Categorías o elige otra.',
    );
  }

  return validateCategoryConfiguration(category);
}

export function validateSpecialLoanCategory(
  category: CategoryRuleInput | null | undefined,
  expectedBehavior?: string,
): CategoryValidationResult {
  if (!category) {
    return invalid(
      'No se encontró la categoría especial de préstamo. Vuelve a abrir la aplicación.',
    );
  }

  if (category.nature !== 'special') {
    return invalid(
      'La categoría seleccionada no es una categoría especial de préstamo.',
    );
  }

  if (
    !category.behavior ||
    !(LOAN_BEHAVIORS as readonly string[]).includes(category.behavior)
  ) {
    return invalid(
      'La categoría especial de préstamo no tiene un comportamiento válido. Vuelve a abrir la aplicación.',
    );
  }

  if (expectedBehavior && category.behavior !== expectedBehavior) {
    return invalid(
      'La categoría especial de préstamo no corresponde a esta operación. Vuelve a abrir la aplicación.',
    );
  }

  return valid();
}

/**
 * La clasificación de un gasto se deriva de su categoría. Las categorías
 * especiales de préstamo no prescriben clasificación (excepción D6/C3).
 */
export function deriveExpenseClassification(
  category?: Pick<Category, 'nature' | 'classification'> | null,
): ExpenseClassification | undefined {
  return category?.nature === 'expense' ? category.classification : undefined;
}

export function deriveExpenseComparisonGroup(
  category?: Pick<Category, 'nature' | 'comparisonGroup'> | null,
): HouseholdComparisonGroup | undefined {
  return category?.nature === 'expense' ? category.comparisonGroup : undefined;
}
