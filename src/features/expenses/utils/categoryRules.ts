import type {
  Category,
  ExpenseClassification,
  HouseholdComparisonGroup,
} from '@features/expenses/types';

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
