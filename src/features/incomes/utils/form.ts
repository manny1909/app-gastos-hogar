import type { Category } from '@features/expenses/types';
import { parseAmountInput, parseExpenseDate } from '@features/expenses/utils';

export type IncomeRegistro = 'normal' | 'recovery' | 'borrowed';

export type IncomeFormValues = {
  amount: string;
  categoryId: string;
  date: string;
  description: string;
  observation: string;
  tipoDeRegistro: IncomeRegistro;
  persona: string;
  loanId: string;
};

export type IncomeFieldErrors = Partial<Record<keyof IncomeFormValues, string>>;

export type IncomeFormPayload = {
  amount: number;
  categoryId: number;
  date: string;
  description: string;
  observation?: string;
};

export type BorrowedLoanPayload = {
  tipoDeRegistro: 'borrowed';
  person: string;
  amount: number;
  date: string;
  description?: string;
  observation?: string;
};

export type RecoveryLoanPayload = {
  tipoDeRegistro: 'recovery';
  loanId: number;
  amount: number;
  date: string;
  description?: string;
  observation?: string;
};

export type IncomeFormPayloadResult =
  | IncomeFormPayload
  | BorrowedLoanPayload
  | RecoveryLoanPayload;

export type IncomeFormParseContext = {
  loanBalance?: number;
  loanExists?: boolean;
  categories?: readonly Category[];
};

const INCOME_REGISTROS: readonly IncomeRegistro[] = [
  'normal',
  'recovery',
  'borrowed',
];

function parsePositiveCategoryId(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function parsePositiveLoanId(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseIncomeForm(
  values: IncomeFormValues,
  preservedAmount: number | undefined,
  isEditing: boolean,
  context: IncomeFormParseContext = {},
): {
  errors: IncomeFieldErrors;
  payload: IncomeFormPayloadResult | null;
} {
  const errors: IncomeFieldErrors = {};
  const tipoDeRegistro = values.tipoDeRegistro ?? 'normal';
  const dateResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();
  const persona = values.persona.trim();
  const categoryId = parsePositiveCategoryId(values.categoryId);
  const selectedCategory = context.categories?.find(
    (category) => category.id === categoryId,
  );

  if (!INCOME_REGISTROS.includes(tipoDeRegistro)) {
    errors.tipoDeRegistro = 'Selecciona un tipo de registro válido.';
  }

  if (!dateResult.valid) {
    errors.date = dateResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  if (tipoDeRegistro === 'normal') {
    if (
      categoryId == null ||
      (context.categories &&
        (!selectedCategory || selectedCategory.nature !== 'income'))
    ) {
      errors.categoryId = 'Selecciona una categoría de ingreso.';
    } else if (
      !isEditing &&
      selectedCategory &&
      selectedCategory.active === false
    ) {
      errors.categoryId = 'La categoría seleccionada no está disponible.';
    }
  }

  if (tipoDeRegistro === 'normal' && !description) {
    errors.description = 'La descripción es obligatoria.';
  }

  if (tipoDeRegistro === 'borrowed' && !persona) {
    errors.persona = 'Escribe el nombre de la persona o entidad.';
  }

  let loanId: number | null = null;

  if (tipoDeRegistro === 'recovery') {
    loanId = parsePositiveLoanId(values.loanId);

    if (loanId == null) {
      errors.loanId = 'Selecciona el préstamo que vas a recuperar.';
    } else if (context.loanExists === false) {
      errors.loanId = 'El préstamo seleccionado ya no está activo.';
    }

    if (
      loanId != null &&
      amountResult.valid &&
      context.loanBalance != null &&
      amountResult.amount > context.loanBalance
    ) {
      errors.amount = 'El monto no puede ser superior al saldo pendiente.';
    }
  }

  if (
    !dateResult.valid ||
    !amountResult.valid ||
    errors.tipoDeRegistro ||
    errors.categoryId ||
    errors.description ||
    errors.persona ||
    errors.loanId ||
    errors.amount
  ) {
    return { errors, payload: null };
  }

  const observation = values.observation.trim() || undefined;

  if (tipoDeRegistro === 'recovery' && loanId != null) {
    return {
      errors,
      payload: {
        tipoDeRegistro: 'recovery',
        loanId,
        amount: amountResult.amount,
        date: dateResult.date,
        description: description || undefined,
        observation,
      },
    };
  }

  if (tipoDeRegistro === 'borrowed') {
    return {
      errors,
      payload: {
        tipoDeRegistro: 'borrowed',
        person: persona,
        amount: amountResult.amount,
        date: dateResult.date,
        description: description || undefined,
        observation,
      },
    };
  }

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      categoryId: categoryId as number,
      date: dateResult.date,
      description,
      observation,
    },
  };
}
