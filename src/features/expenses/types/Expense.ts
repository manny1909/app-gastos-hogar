import type { HouseholdComparisonGroup } from './Category';

export type ExpenseClassification = 'personal' | 'household';

export interface Expense {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification;
  comparisonGroup?: HouseholdComparisonGroup;
  createdAt: string;
  updatedAt: string;
}
