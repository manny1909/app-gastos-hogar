import { describe, expect, it } from '@jest/globals';

import { summarizeByCategory, UNCATEGORIZED_NAME } from '../category';

describe('summarizeByCategory', () => {
  it('agrupa, ordena y calcula participación', () => {
    const breakdown = summarizeByCategory([
      { amount: 500, categoryName: 'Transporte' },
      { amount: 1000, categoryName: 'Comida' },
      { amount: 500 },
    ]);

    expect(breakdown).toEqual([
      { name: 'Comida', total: 1000, percentage: 50 },
      { name: UNCATEGORIZED_NAME, total: 500, percentage: 25 },
      { name: 'Transporte', total: 500, percentage: 25 },
    ]);
  });

  it('incluye el total sin categoría para conciliar', () => {
    const breakdown = summarizeByCategory([
      { amount: 700, categoryName: 'Comida' },
      { amount: 300, categoryName: '   ' },
    ]);
    const total = breakdown.reduce((sum, item) => sum + item.total, 0);

    expect(total).toBe(1000);
    expect(
      breakdown.find((item) => item.name === UNCATEGORIZED_NAME)?.total,
    ).toBe(300);
  });

  it('no divide por cero cuando no hay importes', () => {
    expect(summarizeByCategory([])).toEqual([]);
    expect(
      summarizeByCategory([{ amount: 0, categoryName: 'Comida' }]),
    ).toEqual([{ name: 'Comida', total: 0, percentage: 0 }]);
  });
});
