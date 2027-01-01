import { describe, expect, it } from '@jest/globals';

import type { Category, Expense } from '@features/expenses/types';
import type { Loan } from '@features/loans/types';
import {
  parseExpenseForm,
  type ExpenseFormValues,
} from '@features/expenses/utils';

const expenseCategory: Category = {
  id: 1,
  name: 'Alimentación',
  nature: 'expense',
  classification: 'household',
  comparisonGroup: 'Alimentación',
  isSystem: true,
  active: true,
};

function values(overrides: Partial<ExpenseFormValues> = {}): ExpenseFormValues {
  return {
    amount: '25000',
    categoryId: '1',
    date: '2026-12-15',
    description: 'Mercado',
    observation: '  ',
    persona: '',
    loanId: '',
    ...overrides,
  };
}

function parse(
  formValues: ExpenseFormValues,
  categories: readonly Category[] = [expenseCategory],
  options: {
    selectedLoan?: Loan;
    hasLoanOptions?: boolean;
    isEditing?: boolean;
    expense?: Expense | null;
  } = {},
) {
  const selectedCategory = categories.find(
    (category) => String(category.id) === formValues.categoryId,
  );

  return parseExpenseForm(
    formValues,
    options.expense?.amount,
    options.isEditing ?? false,
    options.selectedLoan,
    options.hasLoanOptions ?? options.selectedLoan != null,
    selectedCategory,
    options.expense ?? null,
    categories,
  );
}

describe('expense form parsing', () => {
  it('acepta un gasto válido con categoría y deriva su clasificación', () => {
    const result = parse(values());

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      amount: 25000,
      categoryId: 1,
      classification: 'household',
      date: '2026-12-15',
      description: 'Mercado',
      observation: '',
    });
  });

  it('acepta un gasto normal sin categoría', () => {
    const result = parse(values({ categoryId: '' }));

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      amount: 25000,
      categoryId: undefined,
      classification: undefined,
      date: '2026-12-15',
      description: 'Mercado',
      observation: '',
    });
  });

  it('rechaza una categoría de gasto con configuración incompleta', () => {
    const result = parse(values(), [
      { ...expenseCategory, classification: undefined },
    ]);

    expect(result.payload).toBeNull();
    expect(result.errors.categoryId).toContain('clasificación válida');
  });

  it('rechaza una categoría de gasto inactiva', () => {
    const result = parse(values(), [{ ...expenseCategory, active: false }]);

    expect(result.payload).toBeNull();
    expect(result.errors.categoryId).toContain('inactiva');
  });

  it('rechaza una categoría de naturaleza incorrecta o de préstamo equivocado', () => {
    const wrongNature = parse(values(), [
      {
        id: 1,
        name: 'Salario',
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'base',
        isSystem: true,
        active: true,
      },
    ]);

    expect(wrongNature.payload).toBeNull();
    expect(wrongNature.errors.categoryId).toContain('no es de gasto');

    const wrongLoanFlow = parse(values(), [
      {
        id: 1,
        name: 'Préstamo recibido',
        nature: 'special',
        incomeOrigin: 'own',
        behavior: 'loan_borrowed',
        isSystem: true,
        active: true,
      },
    ]);

    expect(wrongLoanFlow.payload).toBeNull();
    expect(wrongLoanFlow.errors.categoryId).toContain('préstamo recibido');
  });

  it('acepta la categoría Préstamo realizado y genera el payload de préstamo', () => {
    const loanLent: Category = {
      id: 7,
      name: 'Préstamo realizado',
      nature: 'special',
      behavior: 'loan_lent',
      isSystem: true,
      active: true,
    };
    const result = parse(
      values({
        categoryId: '7',
        description: '   ',
        persona: '  Ana  ',
      }),
      [expenseCategory, loanLent],
    );

    expect(result.errors).toEqual({});
    expect(result.payload).toEqual({
      registro: 'loanMade',
      person: 'Ana',
      categoryId: 7,
      date: '2026-12-15',
      amount: 25000,
      description: undefined,
      classification: 'personal',
      observation: '',
    });
  });

  it('acepta la categoría Devolución de préstamo y exige el préstamo', () => {
    const loanRepayment: Category = {
      id: 8,
      name: 'Devolución de préstamo',
      nature: 'special',
      behavior: 'loan_repayment',
      isSystem: true,
      active: true,
    };
    const loan: Loan = {
      id: 3,
      direction: 'borrowed',
      person: 'Luis',
      date: '2026-12-01',
      originalAmount: 100000,
      paidAmount: 0,
      balance: 100000,
      active: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      payments: [],
    };

    const missingLoan = parse(
      values({ categoryId: '8', description: 'Cuota' }),
      [expenseCategory, loanRepayment],
    );

    expect(missingLoan.payload).toBeNull();
    expect(missingLoan.errors.loanId).toContain('préstamo');

    const valid = parse(
      values({ categoryId: '8', description: 'Cuota', loanId: '3' }),
      [expenseCategory, loanRepayment],
      { selectedLoan: loan },
    );

    expect(valid.errors).toEqual({});
    expect(valid.payload).toEqual({
      registro: 'loanRepayment',
      loanId: 3,
      categoryId: 8,
      date: '2026-12-15',
      amount: 25000,
      description: 'Cuota',
      classification: 'personal',
      observation: '',
    });
  });

  it('bloquea convertir un gasto existente en un movimiento de préstamo', () => {
    const loanLent: Category = {
      id: 7,
      name: 'Préstamo realizado',
      nature: 'special',
      behavior: 'loan_lent',
      isSystem: true,
      active: true,
    };
    const result = parse(
      values({ categoryId: '7', persona: 'Ana' }),
      [expenseCategory, loanLent],
      { isEditing: true },
    );

    expect(result.payload).toBeNull();
    expect(result.errors.categoryId).toContain('Préstamos');
  });

  it('rechaza una categoría inexistente', () => {
    const result = parse(values({ categoryId: '99' }));

    expect(result.payload).toBeNull();
    expect(result.errors.categoryId).toContain('ya no existe');
  });
});
