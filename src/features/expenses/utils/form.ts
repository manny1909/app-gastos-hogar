import type {
  Category,
  Expense,
  ExpenseClassification,
} from '@features/expenses/types';
import type { Loan } from '@features/loans/types';

import {
  deriveExpenseClassification,
  validateCategoryForExpense,
} from './categoryRules';
import { validateExpenseClassification } from './classification';
import { parseExpenseDate } from './date';
import { parseAmountInput } from './money';

export type ExpenseFormValues = {
  amount: string;
  categoryId: string;
  date: string;
  description: string;
  observation?: string;
  persona: string; // Para préstamos realizados
  loanId: string; // Para préstamos recibidos
};

export type ExpenseFieldErrors = Partial<
  Record<keyof ExpenseFormValues, string>
> & {
  classification?: string;
};

export type ExpenseSavePayload = {
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification;
  date: string;
  description: string;
  observation?: string;
};

export type LoanMadePayload = {
  registro: 'loanMade';
  person: string;
  categoryId: number;
  date: string;
  amount: number;
  description?: string;
  classification: ExpenseClassification;
};

export type LoanRepaymentPayload = {
  registro: 'loanRepayment';
  loanId: number;
  date: string;
  amount: number;
  description?: string;
  classification: ExpenseClassification;
};

export type ExpenseSavePayloadResult =
  | ExpenseSavePayload
  | LoanMadePayload
  | LoanRepaymentPayload;

export type ExpenseClassificationState = {
  mode: 'derived' | 'snapshot' | 'manual';
  value: ExpenseClassification | '';
};

function parsePositiveLoanId(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function resolveExpenseClassificationState(
  selectedCategory: Category | undefined,
  expense: Expense | null,
  isEditing: boolean,
): ExpenseClassificationState {
  // Para gastos normales, la clasificación se deriva de la categoría.
  if (selectedCategory?.nature === 'expense') {
    const validation = validateCategoryForExpense(selectedCategory, {
      requireActive: false,
    });

    if (!validation.valid) {
      return { mode: 'manual', value: '' };
    }

    if (isEditing && expense?.categoryId === selectedCategory.id) {
      // Preservar la clasificación existente (snapshot).
      return {
        mode: 'snapshot',
        value:
          expense.classification ??
          deriveExpenseClassification(selectedCategory) ??
          '',
      };
    }

    const derived = deriveExpenseClassification(selectedCategory);

    if (derived) {
      return { mode: 'derived', value: derived };
    }
  }

  return { mode: 'manual', value: '' };
}

export function parseExpenseForm(
  values: ExpenseFormValues,
  preservedAmount: number | undefined,
  isEditing: boolean,
  selectedLoan: Loan | undefined,
  hasLoanOptions: boolean,
  selectedCategory: Category | undefined,
  expense: Expense | null,
  categories: readonly Category[],
): {
  errors: ExpenseFieldErrors;
  payload: ExpenseSavePayloadResult | null;
} {
  const errors: ExpenseFieldErrors = {};
  const fechaResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();
  const persona = values.persona.trim();
  const loanId = values.loanId.trim();
  const observation = values.observation?.trim();
  const rawCategoryId = values.categoryId.trim();
  let normalizedCategoryId: number | undefined;

  if (rawCategoryId) {
    const parsedCategoryId = Number(rawCategoryId);

    if (
      Number.isInteger(parsedCategoryId) &&
      parsedCategoryId > 0
    ) {
      normalizedCategoryId = parsedCategoryId;
    } else {
      errors.categoryId = 'Selecciona una categoría válida.';
    }
  }

  if (!fechaResult.valid) {
    errors.date = fechaResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  const category =
    normalizedCategoryId != null
      ? categories.find((item) => item.id === normalizedCategoryId)
      : undefined;

  if (normalizedCategoryId != null) {
    if (isEditing && category?.nature === 'special') {
      errors.categoryId =
        'Los movimientos de préstamo se administran desde la sección Préstamos.';
    } else {
      const validation = validateCategoryForExpense(category, {
        requireActive: true,
        allowLoanFlow: true,
      });

      if (!validation.valid) {
        errors.categoryId = validation.error;
      }
    }
  }

  const isLoanLent =
    category?.nature === 'special' && category.behavior === 'loan_lent';
  const isLoanRepayment =
    category?.nature === 'special' && category.behavior === 'loan_repayment';

  // Validación de descripción para gastos normales con categoría.
  if (category?.nature === 'expense' && normalizedCategoryId != null) {
    if (!description) {
      errors.description = 'La descripción es obligatoria.';
    }
  }

  // Validación de persona para préstamos realizados.
  if (isLoanLent && !persona) {
    errors.persona = 'Escribe el nombre de la persona o entidad.';
  }

  if (isLoanRepayment && !loanId) {
    errors.loanId = hasLoanOptions
      ? 'Selecciona el préstamo que vas a devolver.'
      : 'No tienes préstamos recibidos activos para devolver.';
  }

  // Validación de préstamo a devolver.
  let parsedLoanId: number | null = null;

  if (normalizedCategoryId != null && isLoanRepayment) {
    parsedLoanId = parsePositiveLoanId(loanId);

    if (parsedLoanId == null) {
      errors.loanId = hasLoanOptions
        ? 'Selecciona el préstamo que vas a devolver.'
        : 'No tienes préstamos recibidos activos para devolver.';
    } else if (!selectedLoan) {
      errors.loanId = 'El préstamo seleccionado ya no está activo.';
    } else if (
      amountResult.valid &&
      amountResult.amount > selectedLoan.balance
    ) {
      errors.amount = 'El monto no puede ser superior al saldo pendiente.';
    }
  }

  const classificationState = resolveExpenseClassificationState(
    category ?? selectedCategory,
    expense,
    isEditing,
  );

  if (
    normalizedCategoryId != null &&
    category?.nature === 'expense' &&
    !classificationState.value
  ) {
    errors.classification = validateExpenseClassification('', true);
  }

  if (
    !fechaResult.valid ||
    !amountResult.valid ||
    errors.description ||
    errors.persona ||
    errors.loanId ||
    errors.amount ||
    errors.categoryId ||
    errors.classification
  ) {
    return { errors, payload: null };
  }

  // Crear payload para préstamos realizados.
  if (normalizedCategoryId != null && isLoanLent) {
    return {
      errors,
      payload: {
        registro: 'loanMade',
        person: persona,
        categoryId: normalizedCategoryId,
        date: fechaResult.date,
        amount: amountResult.amount,
        description: description || undefined,
        classification: classificationState.value || 'personal',
        observation,
      },
    };
  }

  // Crear payload para devoluciones de préstamo.
  if (normalizedCategoryId != null && isLoanRepayment) {
    return {
      errors,
      payload: {
        registro: 'loanRepayment',
        loanId: parsedLoanId!,
        categoryId: normalizedCategoryId,
        date: fechaResult.date,
        amount: amountResult.amount,
        description: description || undefined,
        classification: classificationState.value || 'personal',
        observation,
      },
    };
  }

  // Crear payload para gastos normales (con o sin categoría).
  return {
    errors,
    payload: {
      amount: amountResult.amount,
      categoryId: normalizedCategoryId,
      classification: classificationState.value || undefined,
      date: fechaResult.date,
      description,
      observation,
    },
  };
}
