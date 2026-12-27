import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import { getExpenseClassificationLabel } from './classification';

export function expensesToCsv(expenses: ExpenseWithCategory[]): string {
  const rows = [
    ['Fecha', 'Descripción', 'Valor COP', 'Categoría', 'Clasificación'],
    ...expenses.map((expense) => [
      expense.date,
      protectSpreadsheetText(expense.description),
      String(expense.amount),
      protectSpreadsheetText(expense.categoryName ?? 'Sin categoría'),
      getExpenseClassificationLabel(expense.classification),
    ]),
  ];

  return `\uFEFF${rows.map((row) => row.map(escapeCsv).join(';')).join('\r\n')}`;
}

function protectSpreadsheetText(value: string): string {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
