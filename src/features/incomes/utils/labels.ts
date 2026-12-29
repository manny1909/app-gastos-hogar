import type { IncomeCategory, IncomeOrigin } from '../types';

export function getIncomeCategoryLabel(
  category: IncomeCategory,
  categoryName?: string,
): string {
  const name = categoryName?.trim();

  if (name) {
    return name;
  }

  if (category === 'salary') {
    return 'Salario';
  }

  if (category === 'family_contribution') {
    return 'Aporte familiar';
  }

  return 'Otros ingresos';
}

export function getIncomeOriginLabel(origin: IncomeOrigin): string {
  return origin === 'own' ? 'Propio' : 'Aportes familiares';
}

export function getIncomeOriginExportLabel(origin: IncomeOrigin): string {
  return origin === 'own' ? 'Propio' : 'Aporte familiar';
}
