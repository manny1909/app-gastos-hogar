import { parseAmountInput, parseExpenseDate } from '@features/expenses/utils';
import type {
  IncomeCategory,
  IncomeOrigin,
} from '@features/incomes/types';

export type IncomeFormValues = {
  amount: string;
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description: string;
  observation: string;
};

export type IncomeFieldErrors = Partial<Record<keyof IncomeFormValues, string>>;

export type IncomeFormPayload = {
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description: string;
  observation?: string;
};

const INCOME_CATEGORIES: readonly IncomeCategory[] = [
  'salary',
  'family_contribution',
  'other',
];

const INCOME_ORIGINS: readonly IncomeOrigin[] = ['own', 'family'];

export function parseIncomeForm(
  values: IncomeFormValues,
  preservedAmount: number | undefined,
  isEditing: boolean,
): {
  errors: IncomeFieldErrors;
  payload: IncomeFormPayload | null;
} {
  const errors: IncomeFieldErrors = {};
  const dateResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();

  if (!dateResult.valid) {
    errors.date = dateResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  if (!description) {
    errors.description = 'La descripción es obligatoria.';
  }

  if (!INCOME_CATEGORIES.includes(values.category)) {
    errors.category = 'Selecciona una categoría de ingreso.';
  }

  if (!INCOME_ORIGINS.includes(values.origin)) {
    errors.origin = 'Selecciona si el ingreso es propio o familiar.';
  }

  if (
    !dateResult.valid ||
    !amountResult.valid ||
    !description ||
    errors.category ||
    errors.origin
  ) {
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      category: values.category,
      origin: values.origin,
      date: dateResult.date,
      description,
      observation: values.observation.trim() || undefined,
    },
  };
}

export function getIncomeCategoryLabel(category: IncomeCategory): string {
  if (category === 'salary') {
    return 'Salario';
  }

  if (category === 'family_contribution') {
    return 'Aporte familiar';
  }

  return 'Otros ingresos';
}

export function getIncomeOriginLabel(origin: IncomeOrigin): string {
  return origin === 'own' ? 'Propio' : 'Aportes familiares';
}
