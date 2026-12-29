import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import type { Income } from '@features/incomes/types';
import {
  getIncomeCategoryLabel,
  getIncomeOriginExportLabel,
} from '@features/incomes/utils/labels';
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
      protectSpreadsheetText(
        getIncomeCategoryLabel(income.category, income.categoryName),
      ),
      '',
      'Ingreso',
      getIncomeOriginExportLabel(income.origin),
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

function protectSpreadsheetText(value: string): string {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
