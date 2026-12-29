import { describe, expect, it } from '@jest/globals';

import {
  deriveIncomeCategorySnapshot,
  getIncomeCategoryOrigin,
  getIncomeOriginExportLabel,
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
