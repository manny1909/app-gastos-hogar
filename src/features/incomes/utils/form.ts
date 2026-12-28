import { parseAmountInput, parseExpenseDate } from '@features/expenses/utils';
import type {
  IncomeCategory,
  IncomeOrigin,
} from '@features/incomes/types';

export type IncomeRegistro = 'normal' | 'recovery' | 'borrowed';

export type IncomeFormValues = {
  amount: string;
  category: IncomeCategory;
  origin: IncomeOrigin;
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
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description: string;
  observation?: string;
};

export type BorrowedLoanPayload = {
  tipoDeRegistro: 'borrowed';
  person: string;
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description?: string;
  observation?: string;
};

export type RecoveryLoanPayload = {
  tipoDeRegistro: 'recovery';
  loanId: number;
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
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
};

const INCOME_CATEGORIES: readonly IncomeCategory[] = [
  'salary',
  'family_contribution',
  'other',
];

const INCOME_ORIGINS: readonly IncomeOrigin[] = ['own', 'family'];

const INCOME_REGISTROS: readonly IncomeRegistro[] = [
  'normal',
  'recovery',
  'borrowed',
];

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

  if (!INCOME_REGISTROS.includes(tipoDeRegistro)) {
    errors.tipoDeRegistro = 'Selecciona un tipo de registro válido.';
  }

  if (!dateResult.valid) {
    errors.date = dateResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  if (!INCOME_CATEGORIES.includes(values.category)) {
    errors.category = 'Selecciona una categoría de ingreso.';
  }

  if (!INCOME_ORIGINS.includes(values.origin)) {
    errors.origin = 'Selecciona si el ingreso es propio o familiar.';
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
    errors.category ||
    errors.origin ||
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
        category: values.category,
        origin: values.origin,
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
        category: values.category,
        origin: values.origin,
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
      category: values.category,
      origin: values.origin,
      date: dateResult.date,
      description,
      observation,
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
