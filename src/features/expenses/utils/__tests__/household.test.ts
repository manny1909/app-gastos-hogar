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

  it('cuenta una sola vez los gastos del hogar usando el grupo de comparación guardado', () => {
    const summary = summarizeHouseholdRealSpending([
      {
        amount: 500000,
        classification: 'household',
        comparisonGroup: 'Alimentación',
      },
      {
        amount: 200000,
        classification: 'household',
        comparisonGroup: 'Servicios',
      },
      {
        amount: 150000,
        classification: 'household',
        comparisonGroup: 'Salud',
      },
      {
        amount: 100000,
        classification: 'household',
        comparisonGroup: 'Otros',
      },
      // Categoría fuera de la comparación aprobada (Vivienda no tiene grupo).
      {
        amount: 700000,
        classification: 'household',
      },
      // Gasto personal: no es gasto del hogar aunque tenga grupo.
      {
        amount: 90000,
        classification: 'personal',
        comparisonGroup: 'Alimentación',
      },
      // Histórico sin clasificar: no se suma automáticamente.
      {
        amount: 80000,
        comparisonGroup: 'Alimentación',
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

  it('no depende del nombre visible de la categoría', () => {
    const summary = summarizeHouseholdRealSpending([
      {
        amount: 120000,
        classification: 'household',
        comparisonGroup: 'Alimentación',
      },
      {
        amount: 30000,
        classification: 'household',
        comparisonGroup: 'Otros',
      },
    ]);

    expect(summary.total).toBe(150000);
    expect(
      summary.categories.find((row) => row.category === 'Alimentación')?.total,
    ).toBe(120000);
    expect(
      summary.categories.find((row) => row.category === 'Otros')?.total,
    ).toBe(30000);
  });

  it('incluye gastos del hogar aunque no haya datos de pagador (DF-01)', () => {
    const summary = summarizeHouseholdRealSpending([
      {
        amount: 400000,
        classification: 'household',
        comparisonGroup: 'Alimentación',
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
