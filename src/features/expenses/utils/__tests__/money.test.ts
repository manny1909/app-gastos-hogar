import { describe, expect, it } from '@jest/globals';

import { formatCurrency, formatPercentage, parseAmountInput } from '../money';

describe('parseAmountInput', () => {
  it.each([
    ['12500', 12500],
    [' 12500 ', 12500],
    ['1.234', 1234],
    ['1.234.567', 1234567],
    ['000123', 123],
  ])('acepta %s como %d', (value, amount) => {
    expect(parseAmountInput(value)).toEqual({ valid: true, amount });
  });

  it('preserva un importe fraccionario existente si no se modifica', () => {
    expect(parseAmountInput('1234.5', 1234.5)).toEqual({
      valid: true,
      amount: 1234.5,
    });
    expect(parseAmountInput('1234.6', 1234.5).valid).toBe(false);
    expect(parseAmountInput('1234.5').valid).toBe(false);
  });

  it.each([
    ['', 'El valor es obligatorio.'],
    ['   ', 'El valor es obligatorio.'],
    ['0', 'El valor debe ser mayor a cero.'],
    ['-5', 'El valor debe ser mayor a cero.'],
    ['1,5', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['1.23', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['0.001', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['1234.567', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['1e3', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['0x10', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['Infinity', 'Escribe un valor en pesos enteros, sin decimales.'],
    ['999999999999999999999', 'El valor es demasiado grande.'],
  ])('rechaza %s', (value, error) => {
    expect(parseAmountInput(value)).toEqual({ valid: false, error });
  });
});

describe('formatCurrency', () => {
  it('muestra pesos enteros sin decimales', () => {
    const formatted = formatCurrency(12500);

    expect(formatted).toContain('12.500');
    expect(formatted).not.toContain(',00');
  });

  it('no oculta fracciones existentes', () => {
    expect(formatCurrency(1234.5)).toContain('1.234,5');
    expect(formatCurrency(1234.567)).toContain('1.234,567');
    expect(formatCurrency(0.0000001)).toContain('0,0000001');
  });

  it('no presenta valores no finitos como importes', () => {
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatCurrency(Number.NaN)).toBe('—');
  });
});

describe('formatPercentage', () => {
  it('usa coma decimal y el símbolo de porcentaje', () => {
    expect(formatPercentage(33.333)).toBe('33,3 %');
    expect(formatPercentage(0)).toBe('0 %');
  });
});
