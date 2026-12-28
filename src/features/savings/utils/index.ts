import { parseExpenseDate } from '@features/expenses/utils/date';
import type {
  CreateManualSavingsMovementInput,
  IncorporateMonthlyResultInput,
  SavingsMovement,
} from '../types';

export type SavingsValidation =
  | { valid: true; input: CreateManualSavingsMovementInput }
  | { valid: false; error: string };

export function validateManualSavingsMovement(
  input: CreateManualSavingsMovementInput,
  currentBalance: number,
): SavingsValidation {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Escribe un monto positivo en pesos enteros.' };
  }

  const date = parseExpenseDate(input.date);
  if (!date.valid) {
    return { valid: false, error: date.error };
  }

  const description = input.description.trim();
  if (!description) {
    return { valid: false, error: 'La descripción es obligatoria.' };
  }

  if (input.type === 'withdrawal' && input.amount > currentBalance) {
    return { valid: false, error: 'El retiro no puede ser superior al saldo de ahorro.' };
  }

  return {
    valid: true,
    input: { ...input, date: date.date, description },
  };
}

export function calculateSavingsBalance(movements: SavingsMovement[]): number {
  return movements.reduce(
    (balance, movement) => balance + movement.amount * movement.effect,
    0,
  );
}

export function validateMonthlyResultIncorporation(
  input: IncorporateMonthlyResultInput,
): { valid: true } | { valid: false; error: string } {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.sourceMonth)) {
    return { valid: false, error: 'Selecciona un mes de origen válido.' };
  }
  if (!Number.isSafeInteger(input.sourceResult) || input.sourceResult <= 0) {
    return { valid: false, error: 'Solo se puede incorporar un resultado positivo.' };
  }
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Escribe un monto positivo en pesos enteros.' };
  }
  if (input.amount > input.sourceResult) {
    return { valid: false, error: 'El monto no puede superar el resultado del mes.' };
  }
  const date = parseExpenseDate(input.date);
  return date.valid ? { valid: true } : { valid: false, error: date.error };
}
