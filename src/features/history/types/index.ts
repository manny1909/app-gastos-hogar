import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import type { Income } from '@features/incomes/types';

export type HistoryExpenseMovement = ExpenseWithCategory & {
  kind: 'expense';
};

export type HistoryIncomeMovement = Income & {
  kind: 'income';
};

export type HistoryMovement = HistoryExpenseMovement | HistoryIncomeMovement;

export type HistorySection = {
  title: string;
  data: HistoryMovement[];
};
