import { describe, expect, it } from '@jest/globals';

import { expensesToCsv } from '../export';

describe('expensesToCsv', () => {
  it('exports headers and expenses using a spreadsheet-friendly separator', () => {
    const csv = expensesToCsv([
      {
        id: 1,
        date: '2026-12-24',
        description: 'Compra, mercado',
        amount: 12500,
        categoryId: 1,
        classification: 'personal',
        categoryName: 'Alimentación',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 2,
        date: '2026-12-25',
        description: 'Leche',
        amount: 5000,
        categoryId: 1,
        classification: 'household',
        categoryName: 'Alimentación',
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toBe(
      '\uFEFF"Fecha";"Descripción";"Valor COP";"Categoría";"Clasificación"\r\n' +
        '"2026-12-24";"Compra, mercado";"12500";"Alimentación";"Personal"\r\n' +
        '"2026-12-25";"Leche";"5000";"Alimentación";"Del hogar"',
    );
  });

  it('escapes quotes and protects text that could be a spreadsheet formula', () => {
    const csv = expensesToCsv([
      {
        id: 1,
        date: '2026-12-24',
        description: '=HYPERLINK("https://example.invalid")',
        amount: 500,
        categoryId: undefined,
        categoryName: undefined,
        createdAt: '',
        updatedAt: '',
      },
    ]);

    expect(csv).toContain(`"'=HYPERLINK(""https://example.invalid"")"`);
    expect(csv).toContain('"Sin categoría"');
    expect(csv).toContain('"Sin clasificar"');
  });
});
