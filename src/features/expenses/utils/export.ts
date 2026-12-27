import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import type { Income } from '@features/incomes/types';
import { getExpenseClassificationLabel } from './classification';

const HEADERS = [
  'Fecha',
  'Descripción',
  'Valor COP',
  'Categoría',
  'Clasificación',
  'Tipo de movimiento',
  'Origen',
];

export function expensesAndIncomesToCsv(
  expenses: readonly ExpenseWithCategory[],
  incomes: readonly Income[],
): string {
  return formatCsv(HEADERS, [
    ...expenses.map((expense) => [
      expense.date,
      protectSpreadsheetText(expense.description),
      String(expense.amount),
      protectSpreadsheetText(expense.categoryName ?? 'Sin categoría'),
      getExpenseClassificationLabel(expense.classification),
      'Gasto',
      '',
    ]),
    ...incomes.map((income) => [
      income.date,
      protectSpreadsheetText(income.description),
      String(income.amount),
      getIncomeCategoryLabel(income.category),
      '',
      'Ingreso',
      income.origin === 'own' ? 'Propio' : 'Aporte familiar',
    ]),
  ]);
}

export function expensesToCsv(expenses: readonly ExpenseWithCategory[]): string {
  return formatCsv(
    HEADERS.slice(0, 5),
    expenses.map((expense) => [
      expense.date,
      protectSpreadsheetText(expense.description),
      String(expense.amount),
      protectSpreadsheetText(expense.categoryName ?? 'Sin categoría'),
      getExpenseClassificationLabel(expense.classification),
    ]),
  );
}

function formatCsv(headers: string[], dataRows: string[][]): string {
  return `\uFEFF${[headers, ...dataRows]
    .map((row) => row.map(escapeCsv).join(';'))
    .join('\r\n')}`;
}

function getIncomeCategoryLabel(category: Income['category']): string {
  if (category === 'salary') {
    return 'Salario';
  }

  if (category === 'family_contribution') {
    return 'Aporte familiar';
  }

  return 'Otros ingresos';
}

function protectSpreadsheetText(value: string): string {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
