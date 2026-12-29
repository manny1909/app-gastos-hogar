import type { ExpenseClassification } from './Expense';

export const CATEGORY_NATURES = ['expense', 'income', 'special'] as const;

export type CategoryNature = (typeof CATEGORY_NATURES)[number];

export type CategoryIncomeOrigin = 'own' | 'family';

export const CATEGORY_BEHAVIORS = [
  'normal',
  'base',
  'additional',
  'family_contribution',
  'loan_lent',
  'loan_borrowed',
  'loan_recovery',
  'loan_repayment',
] as const;

export type CategoryBehavior = (typeof CATEGORY_BEHAVIORS)[number];

export const INCOME_BEHAVIORS = [
  'base',
  'additional',
  'family_contribution',
] as const;

export type IncomeBehavior = (typeof INCOME_BEHAVIORS)[number];

export const HOUSEHOLD_COMPARISON_GROUPS = [
  'Alimentación',
  'Servicios',
  'Salud',
  'Otros',
] as const;

export type HouseholdComparisonGroup =
  (typeof HOUSEHOLD_COMPARISON_GROUPS)[number];

export interface Category {
  id: number;
  name: string;
  nature: CategoryNature;
  classification?: ExpenseClassification;
  incomeOrigin?: CategoryIncomeOrigin;
  behavior?: CategoryBehavior;
  comparisonGroup?: HouseholdComparisonGroup;
  isSystem: boolean;
  active: boolean;
  systemKey?: string;
}
