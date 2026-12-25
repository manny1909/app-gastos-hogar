import { describe, expect, it } from '@jest/globals';

import {
  formatMonthName,
  parseExpenseDate,
  shiftMonthKey,
  toMonthKey,
} from '../date';

describe('parseExpenseDate', () => {
  it.each([
    '2026-11-22',
    '2024-02-29',
    '2000-02-29',
    '2023-02-28',
    '2026-12-31',
    '2026-01-01',
    '1999-12-31',
  ])('acepta la fecha civil %s', (value) => {
    expect(parseExpenseDate(value)).toEqual({ valid: true, date: value });
  });

  it('recorta espacios exteriores sin cambiar el día declarado', () => {
    expect(parseExpenseDate('  2026-11-22  ')).toEqual({
      valid: true,
      date: '2026-11-22',
    });
  });

  it.each([
    ['', 'La fecha es obligatoria.'],
    ['   ', 'La fecha es obligatoria.'],
    ['2026-2-3', 'Usa el formato AAAA-MM-DD.'],
    ['22-11-2026', 'Usa el formato AAAA-MM-DD.'],
    ['2026-11-22T00:00:00', 'Usa el formato AAAA-MM-DD.'],
    ['2026-13-01', 'La fecha no existe en el calendario.'],
    ['2026-00-10', 'La fecha no existe en el calendario.'],
    ['2026-04-31', 'La fecha no existe en el calendario.'],
    ['2023-02-29', 'La fecha no existe en el calendario.'],
    ['1900-02-29', 'La fecha no existe en el calendario.'],
    ['0000-01-01', 'La fecha no existe en el calendario.'],
  ])('rechaza %s', (value, error) => {
    expect(parseExpenseDate(value)).toEqual({ valid: false, error });
  });
});

describe('toMonthKey', () => {
  it('extrae el período mensual sin convertir la fecha', () => {
    expect(toMonthKey('2024-02-29')).toBe('2024-02');
    expect(toMonthKey('2026-12-31')).toBe('2026-12');
  });
});

describe('formatMonthName', () => {
  it('presenta el mes en español', () => {
    expect(formatMonthName('2026-11')).toBe('Noviembre 2026');
    expect(formatMonthName('2026-01')).toBe('Enero 2026');
  });

  it('devuelve el valor original si el período no es válido', () => {
    expect(formatMonthName('2026-13')).toBe('2026-13');
    expect(formatMonthName('noviembre')).toBe('noviembre');
  });
});

describe('shiftMonthKey', () => {
  it('moves month boundaries without changing the civil-day format', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
  });

  it('returns an invalid key unchanged', () => {
    expect(shiftMonthKey('2026-13', 1)).toBe('2026-13');
  });
});
