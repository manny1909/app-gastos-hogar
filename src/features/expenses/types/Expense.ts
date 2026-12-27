export type ExpenseClassification = 'personal' | 'household';

export interface Expense {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification;
  createdAt: string;
  updatedAt: string;
}
