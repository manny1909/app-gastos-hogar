import type {
  Category,
  CategoryBehavior,
  CategoryIncomeOrigin,
  CategoryNature,
  ExpenseClassification,
} from '@features/expenses/types';

export function getCategoryNatureLabel(nature: CategoryNature): string {
  if (nature === 'income') {
    return 'Ingreso';
  }

  if (nature === 'special') {
    return 'Especial de préstamo';
  }

  return 'Gasto';
}

export function getCategoryClassificationLabel(
  classification?: ExpenseClassification,
): string {
  if (classification === 'personal') {
    return 'Personal';
  }

  if (classification === 'household') {
    return 'Del hogar';
  }

  return 'Sin clasificación';
}

export function getCategoryIncomeOriginLabel(
  origin?: CategoryIncomeOrigin,
): string {
  if (origin === 'family') {
    return 'Familiar';
  }

  if (origin === 'own') {
    return 'Propio';
  }

  return 'Sin origen';
}

export function getCategoryBehaviorLabel(
  behavior?: CategoryBehavior,
): string {
  switch (behavior) {
    case 'base':
      return 'Ingreso base';
    case 'additional':
      return 'Ingreso adicional';
    case 'family_contribution':
      return 'Aporte familiar';
    case 'normal':
      return 'Gasto normal';
    case 'loan_lent':
      return 'Préstamo realizado';
    case 'loan_borrowed':
      return 'Préstamo recibido';
    case 'loan_recovery':
      return 'Recuperación de préstamo';
    case 'loan_repayment':
      return 'Devolución de préstamo';
    default:
      return 'Sin comportamiento';
  }
}

export function describeCategoryAttributes(category: Category): string {
  if (category.nature === 'expense') {
    const base = getCategoryClassificationLabel(category.classification);
    return category.comparisonGroup
      ? `${base} · Comparación: ${category.comparisonGroup}`
      : base;
  }

  if (category.nature === 'income') {
    return `${getCategoryIncomeOriginLabel(
      category.incomeOrigin,
    )} · ${getCategoryBehaviorLabel(category.behavior)}`;
  }

  return getCategoryBehaviorLabel(category.behavior);
}
