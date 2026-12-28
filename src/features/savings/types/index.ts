export type SavingsMovementType =
  | 'contribution'
  | 'withdrawal'
  | 'monthly_result'
  | 'adjustment';

export type SavingsMovement = {
  id: number;
  type: SavingsMovementType;
  amount: number;
  effect: 1 | -1;
  date: string;
  description: string;
  correctionOfId?: number;
  sourceMonth?: string;
  sourceResult?: number;
  sourceFormula?: string;
  createdAt: string;
};

export type CreateManualSavingsMovementInput = {
  type: 'contribution' | 'withdrawal';
  amount: number;
  date: string;
  description: string;
};

export type IncorporateMonthlyResultInput = {
  sourceMonth: string;
  sourceResult: number;
  amount: number;
  date: string;
};
