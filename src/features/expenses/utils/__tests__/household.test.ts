import { describe, expect, it } from '@jest/globals';

import {
  compareFamilyContributions,
  getHouseholdComparisonCategory,
  HOUSEHOLD_COMPARISON_CATEGORIES,
  summarizeHouseholdRealSpending,
} from '../household';

describe('gasto real del hogar', () => {
  it('usa las categorías aprobadas DF-02', () => {
    expect(HOUSEHOLD_COMPARISON_CATEGORIES).toEqual([
      'Alimentación',
      'Servicios',
      'Salud',
      'Otros',
    ]);
  });

  it('reconoce las categorías aplicables aunque cambien mayúsculas o tildes', () => {
    expect(getHouseholdComparisonCategory('Alimentación')).toBe('Alimentación');
    expect(getHouseholdComparisonCategory(' alimentacion ')).toBe('Alimentación');
    expect(getHouseholdComparisonCategory('Servicios')).toBe('Servicios');
    expect(getHouseholdComparisonCategory('Salud')).toBe('Salud');
    expect(getHouseholdComparisonCategory('Otros')).toBe('Otros');
    expect(getHouseholdComparisonCategory('Vivienda')).toBeNull();
    expect(getHouseholdComparisonCategory('Transporte')).toBeNull();
    expect(getHouseholdComparisonCategory(undefined)).toBeNull();
  });

  it('cuenta una sola vez los gastos del hogar de las categorías aplicables', () => {
    const summary = summarizeHouseholdRealSpending([
      {
        amount: 500000,
        classification: 'household',
        categoryName: 'Alimentación',
      },
      {
        amount: 200000,
        classification: 'household',
        categoryName: 'Servicios',
      },
      {
        amount: 150000,
        classification: 'household',
        categoryName: 'Salud',
      },
      {
        amount: 100000,
        classification: 'household',
        categoryName: 'Otros',
      },
      // Categoría fuera de la comparación aprobada.
      {
        amount: 700000,
        classification: 'household',
        categoryName: 'Vivienda',
      },
      // Gasto personal: no es gasto del hogar.
      {
        amount: 90000,
        classification: 'personal',
        categoryName: 'Alimentación',
      },
      // Histórico sin clasificar: no se suma automáticamente.
      {
        amount: 80000,
        categoryName: 'Alimentación',
      },
    ]);

    expect(summary.categories).toEqual([
      { category: 'Alimentación', count: 1, total: 500000 },
      { category: 'Servicios', count: 1, total: 200000 },
      { category: 'Salud', count: 1, total: 150000 },
      { category: 'Otros', count: 1, total: 100000 },
    ]);
    expect(summary.count).toBe(4);
    expect(summary.total).toBe(950000);
  });

  it('incluye gastos del hogar aunque no haya datos de pagador (DF-01)', () => {
    const summary = summarizeHouseholdRealSpending([
      {
        amount: 400000,
        classification: 'household',
        categoryName: 'Alimentación',
      },
    ]);

    expect(summary.total).toBe(400000);
  });

  it('compara aportes y gasto del hogar en los tres escenarios sin crear movimientos', () => {
    const lower = compareFamilyContributions(1000000, 1250000);
    expect(lower).toMatchObject({
      difference: -250000,
      status: 'spending_exceeds',
      statusLabel: 'El gasto del hogar supera los aportes',
    });

    const equal = compareFamilyContributions(1000000, 1000000);
    expect(equal).toMatchObject({
      difference: 0,
      status: 'equal',
      statusLabel: 'Los aportes cubren exactamente el gasto del hogar',
    });

    const higher = compareFamilyContributions(1300000, 1000000);
    expect(higher).toMatchObject({
      difference: 300000,
      status: 'contributions_exceed',
      statusLabel: 'Los aportes superan el gasto del hogar',
    });
  });
});
