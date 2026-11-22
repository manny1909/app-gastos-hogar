const INTEGER_PATTERN = /^\d+$/;
const GROUPED_PATTERN = /^[1-9]\d{0,2}(\.\d{3})+$/;

export type AmountValidation =
  | { valid: true; amount: number }
  | { valid: false; error: string };

export function parseAmountInput(
  value: string,
  preservedAmount?: number,
): AmountValidation {
  const trimmed = value.trim();

  if (!trimmed) {
    return { valid: false, error: 'El valor es obligatorio.' };
  }

  if (trimmed.startsWith('-')) {
    return { valid: false, error: 'El valor debe ser mayor a cero.' };
  }

  if (
    preservedAmount != null &&
    Number.isFinite(preservedAmount) &&
    preservedAmount > 0 &&
    trimmed === String(preservedAmount)
  ) {
    return { valid: true, amount: preservedAmount };
  }

  if (!INTEGER_PATTERN.test(trimmed) && !GROUPED_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Escribe un valor en pesos enteros, sin decimales.',
    };
  }

  const amount = Number(trimmed.replace(/\./g, ''));

  if (!Number.isSafeInteger(amount)) {
    return { valid: false, error: 'El valor es demasiado grande.' };
  }

  if (amount <= 0) {
    return { valid: false, error: 'El valor debe ser mayor a cero.' };
  }

  return { valid: true, amount };
}

const CURRENCY_FORMATTERS = Array.from(
  { length: 21 },
  (_, fractionDigits) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: fractionDigits,
    }),
);

const PERCENTAGE_FORMATTER = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 1,
});

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return CURRENCY_FORMATTERS[decimalPlaces(value)].format(value);
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return `${PERCENTAGE_FORMATTER.format(value)} %`;
}

function decimalPlaces(value: number): number {
  const [coefficient, exponentText] = String(value).split('e');
  const fractionDigits = coefficient.split('.')[1]?.length ?? 0;
  const exponent = exponentText ? Number(exponentText) : 0;

  return Math.max(0, Math.min(fractionDigits - exponent, 20));
}
