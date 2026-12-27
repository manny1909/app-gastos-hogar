import type { ExpenseClassification } from '@features/expenses/types';

export type ClassificationTotals = {
  personal: number;
  household: number;
  unclassified: number;
};

type ClassifiableExpense = {
  amount: number;
  classification?: ExpenseClassification;
};

export function summarizeByClassification(
  expenses: readonly ClassifiableExpense[],
): ClassificationTotals {
  return expenses.reduce<ClassificationTotals>(
    (totals, expense) => {
      if (expense.classification === 'personal') {
        totals.personal += expense.amount;
      } else if (expense.classification === 'household') {
        totals.household += expense.amount;
      } else {
        totals.unclassified += expense.amount;
      }

      return totals;
    },
    { personal: 0, household: 0, unclassified: 0 },
  );
}

export function getExpenseClassificationLabel(
  classification?: ExpenseClassification,
): string {
  if (classification === 'personal') {
    return 'Personal';
  }

  if (classification === 'household') {
    return 'Del hogar';
  }

  return 'Sin clasificar';
}

export function validateExpenseClassification(
  classification: ExpenseClassification | '',
  required: boolean,
): string | undefined {
  return required && !classification
    ? 'Selecciona Personal o Del hogar.'
    : undefined;
}
