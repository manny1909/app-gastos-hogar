import { describe, expect, it } from '@jest/globals';

import {
  deriveIncomeCategorySnapshot,
  getIncomeCategoryOrigin,
  getIncomeOriginExportLabel,
  resolveIncomeClassification,
} from '../index';

describe('categorías de ingreso y su instantánea', () => {
  it('deriva origen, comportamiento y código anterior para cada categoría canónica', () => {
    expect(
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'base',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'base',
      legacyCategory: 'salary',
    });

    expect(
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'family',
        behavior: 'family_contribution',
      }),
    ).toEqual({
      origin: 'family',
      behavior: 'family_contribution',
      legacyCategory: 'family_contribution',
    });

    expect(
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'additional',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'additional',
      legacyCategory: 'other',
    });

    expect(
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'family',
        behavior: 'additional',
      }),
    ).toEqual({
      origin: 'family',
      behavior: 'additional',
      legacyCategory: 'other',
    });
  });

  it('rechaza categorías que no son de ingreso o combinaciones inválidas', () => {
    expect(() =>
      deriveIncomeCategorySnapshot({
        nature: 'expense',
        incomeOrigin: 'own',
        behavior: 'base',
      }),
    ).toThrow('no es de ingreso');

    expect(() =>
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: undefined,
        behavior: 'base',
      }),
    ).toThrow('origen válido');

    expect(() =>
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'own',
        behavior: 'family_contribution',
      }),
    ).toThrow('comportamiento no válido');

    expect(() =>
      deriveIncomeCategorySnapshot({
        nature: 'income',
        incomeOrigin: 'family',
        behavior: 'base',
      }),
    ).toThrow('comportamiento no válido');
  });

  it('solo obtiene origen de categorías de ingreso', () => {
    expect(
      getIncomeCategoryOrigin({ nature: 'income', incomeOrigin: 'family' }),
    ).toBe('family');
    expect(
      getIncomeCategoryOrigin({ nature: 'expense', incomeOrigin: 'own' }),
    ).toBeUndefined();
    expect(getIncomeCategoryOrigin(null)).toBeUndefined();
  });

  it('mantiene la etiqueta de origen para exportación', () => {
    expect(getIncomeOriginExportLabel('own')).toBe('Propio');
    expect(getIncomeOriginExportLabel('family')).toBe('Aporte familiar');
  });
});

describe('clasificación de ingresos leídos de la base de datos', () => {
  it('clasifica Salario como propio base y no como aporte familiar', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'base',
          active: true,
        },
        storedBehavior: 'base',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'base',
      legacyCategory: 'salary',
    });
  });

  it('clasifica aporte familiar y aporte familiar adicional como familiares', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'family',
          behavior: 'family_contribution',
          active: true,
        },
        storedBehavior: 'family_contribution',
      }),
    ).toEqual({
      origin: 'family',
      behavior: 'family_contribution',
      legacyCategory: 'family_contribution',
    });

    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'family',
          behavior: 'additional',
          active: true,
        },
        storedBehavior: 'additional',
      }),
    ).toEqual({
      origin: 'family',
      behavior: 'additional',
      legacyCategory: 'other',
    });
  });

  it('clasifica ingresos propios adicionales como propios adicionales', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'additional',
          active: true,
        },
        storedBehavior: 'additional',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'additional',
      legacyCategory: 'other',
    });
  });

  it('conserva el comportamiento guardado solo si es válido para el origen actual', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'base',
          active: true,
        },
        storedBehavior: 'additional',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'additional',
      legacyCategory: 'other',
    });

    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'family',
          behavior: 'family_contribution',
          active: true,
        },
        storedBehavior: 'base',
      }),
    ).toEqual({
      origin: 'family',
      behavior: 'family_contribution',
      legacyCategory: 'family_contribution',
    });
  });

  it('permite leer categorías inactivas pero rechaza configuraciones inválidas o inexistentes', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'base',
          active: false,
        },
        storedBehavior: 'base',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'base',
      legacyCategory: 'salary',
    });

    expect(() =>
      resolveIncomeClassification({
        category: {
          nature: 'income',
          incomeOrigin: 'own',
          behavior: 'family_contribution',
          active: true,
        },
        storedBehavior: 'family_contribution',
      }),
    ).toThrow('comportamiento no válido');

    expect(() =>
      resolveIncomeClassification({
        category: {
          nature: 'expense',
          classification: 'personal',
          active: true,
        },
        storedBehavior: 'base',
      }),
    ).toThrow('no es de ingreso');

    expect(() =>
      resolveIncomeClassification({
        category: null,
        storedBehavior: 'base',
      }),
    ).toThrow('categoría válida');
  });

  it('mantiene las categorías especiales de préstamo para ingresos vinculados', () => {
    expect(
      resolveIncomeClassification({
        category: {
          nature: 'special',
          incomeOrigin: 'own',
          behavior: 'loan_recovery',
          active: true,
        },
        storedBehavior: 'loan_recovery',
      }),
    ).toEqual({
      origin: 'own',
      behavior: 'loan_recovery',
      legacyCategory: 'other',
    });

    expect(() =>
      resolveIncomeClassification({
        category: {
          nature: 'special',
          incomeOrigin: 'own',
          behavior: 'loan_lent',
          active: true,
        },
        storedBehavior: 'loan_lent',
      }),
    ).toThrow('especial de préstamo');
  });
});
