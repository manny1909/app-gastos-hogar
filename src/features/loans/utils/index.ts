import { parseExpenseDate } from '@features/expenses/utils/date';

export type LoanValidation =
  | {
      valid: true;
      date: string;
      person: string;
      description?: string;
    }
  | { valid: false; error: string };

export type LoanPaymentValidation =
  | { valid: true; date: string; operationKey: string }
  | { valid: false; error: string };

export function validateLoanInput(input: {
  person: string;
  date: string;
  amount: number;
  description?: string;
}): LoanValidation {
  const person = input.person.trim();

  if (!person) {
    return { valid: false, error: 'Escribe el nombre de la persona o entidad.' };
  }

  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Escribe un monto positivo en pesos enteros.' };
  }

  let description: string | undefined;

  if (input.description !== undefined) {
    const trimmedDescription = input.description.trim();

    if (!trimmedDescription) {
      return {
        valid: false,
        error: 'La descripción no puede estar vacía.',
      };
    }

    description = trimmedDescription;
  }

  const date = parseExpenseDate(input.date);

  if (!date.valid) {
    return { valid: false, error: date.error };
  }

  return {
    valid: true,
    date: date.date,
    person,
    description,
  };
}

export function deriveLoanBalance(originalAmount: number, payments: number[]) {
  const paidAmount = payments.reduce((total, amount) => total + amount, 0);

  return {
    paidAmount,
    balance: Math.max(0, originalAmount - paidAmount),
    active: paidAmount < originalAmount,
    overpaid: paidAmount > originalAmount,
  };
}

export function validateLoanPayment(
  input: { date: string; amount: number; operationKey: string },
  balance: number,
): LoanPaymentValidation {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Escribe un monto positivo en pesos enteros.' };
  }

  if (input.amount > balance) {
    return {
      valid: false,
      error: 'El pago no puede ser superior al saldo pendiente.',
    };
  }

  const operationKey = input.operationKey.trim();

  if (!operationKey) {
    return {
      valid: false,
      error: 'No se pudo identificar el intento de pago.',
    };
  }

  const date = parseExpenseDate(input.date);

  return date.valid
    ? { valid: true, date: date.date, operationKey }
    : { valid: false, error: date.error };
}

export function createOperationKey(): string {
  return `operation-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
