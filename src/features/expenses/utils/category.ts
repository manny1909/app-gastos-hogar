export const UNCATEGORIZED_NAME = 'Sin categoría';

export type CategorizedExpense = {
  amount: number;
  categoryName?: string;
};

export type CategoryBreakdown = {
  name: string;
  total: number;
  percentage: number;
};

export function summarizeByCategory(
  expenses: CategorizedExpense[],
): CategoryBreakdown[] {
  const totals = new Map<string, number>();

  for (const expense of expenses) {
    const name = expense.categoryName?.trim() || UNCATEGORIZED_NAME;
    totals.set(name, (totals.get(name) ?? 0) + expense.amount);
  }

  const total = Array.from(totals.values()).reduce(
    (sum, subtotal) => sum + subtotal,
    0,
  );

  return Array.from(totals.entries())
    .map(([name, subtotal]) => ({
      name,
      total: subtotal,
      percentage: total > 0 ? (subtotal / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}
