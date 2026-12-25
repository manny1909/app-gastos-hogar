const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export type DateValidation =
  | { valid: true; date: string }
  | { valid: false; error: string };

export function parseExpenseDate(value: string): DateValidation {
  const trimmed = value.trim();

  if (!trimmed) {
    return { valid: false, error: 'La fecha es obligatoria.' };
  }

  const match = DATE_PATTERN.exec(trimmed);

  if (!match) {
    return { valid: false, error: 'Usa el formato AAAA-MM-DD.' };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month)
  ) {
    return { valid: false, error: 'La fecha no existe en el calendario.' };
  }

  return { valid: true, date: trimmed };
}

export function currentDate(): string {
  const now = new Date();

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function currentMonthKey(): string {
  return currentDate().slice(0, 7);
}

export function shiftMonthKey(month: string, offset: number): string {
  const match = MONTH_PATTERN.exec(month);

  if (!match || !Number.isInteger(offset)) {
    return month;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  if (year < 1 || monthIndex < 0 || monthIndex > 11) {
    return month;
  }

  const absoluteMonth = year * 12 + monthIndex + offset;
  const shiftedYear = Math.floor(absoluteMonth / 12);
  const shiftedMonth = absoluteMonth - shiftedYear * 12;

  if (shiftedYear < 1 || shiftedYear > 9999) {
    return month;
  }

  return `${String(shiftedYear).padStart(4, '0')}-${pad(shiftedMonth + 1)}`;
}

export function toMonthKey(date: string): string {
  return date.slice(0, 7);
}

export function formatMonthName(month: string): string {
  const match = MONTH_PATTERN.exec(month);

  if (!match) {
    return month;
  }

  const index = Number(match[2]) - 1;
  const monthName = MONTH_NAMES[index];

  return monthName ? `${monthName} ${match[1]}` : month;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}
