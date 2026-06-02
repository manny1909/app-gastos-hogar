export interface Expense {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  createdAt: string;
  updatedAt: string;
}
