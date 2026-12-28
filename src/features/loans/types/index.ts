export type LoanDirection = 'lent' | 'borrowed';
export type LoanPaymentType = 'recovery' | 'repayment';

export type Loan = {
  id: number;
  direction: LoanDirection;
  person: string;
  date: string;
  originalAmount: number;
  description?: string;
  expenseId?: number;
  incomeId?: number;
  paidAmount: number;
  balance: number;
  active: boolean;
  createdAt: string;
  payments: LoanPayment[];
};

export type LoanPayment = {
  id: number;
  loanId: number;
  type: LoanPaymentType;
  date: string;
  amount: number;
  description?: string;
  expenseId?: number;
  incomeId?: number;
  createdAt: string;
};

export type CreateLentLoanInput = {
  person: string;
  date: string;
  amount: number;
  description?: string;
  categoryId?: number;
  classification: 'personal' | 'household';
  operationKey: string;
};

export type CreateRecoveryInput = {
  loanId: number;
  date: string;
  amount: number;
  description?: string;
  observation?: string;
  category: 'salary' | 'family_contribution' | 'other';
  origin: 'own' | 'family';
  operationKey: string;
};

export type CreateBorrowedLoanInput = {
  person: string;
  date: string;
  amount: number;
  description?: string;
  category: 'salary' | 'family_contribution' | 'other';
  origin: 'own' | 'family';
  operationKey: string;
};

export type CreateRepaymentInput = {
  loanId: number;
  date: string;
  amount: number;
  description?: string;
  observation?: string;
  categoryId?: number;
  classification: 'personal' | 'household';
  operationKey: string;
};

export type MonthSpecialOperations = {
  lent: number;
  borrowed: number;
  recovered: number;
  repaid: number;
};

export type OutstandingTotals = {
  owedToUser: number;
  owedByUser: number;
};
