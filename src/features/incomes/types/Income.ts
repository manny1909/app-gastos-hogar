export type IncomeOrigin = 'own' | 'family';

export type IncomeCategory = 'salary' | 'family_contribution' | 'other';

export interface Income {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  observation?: string;
  createdAt: string;
  updatedAt: string;
}
