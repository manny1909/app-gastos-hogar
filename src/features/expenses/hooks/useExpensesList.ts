import { useCallback, useRef, useState } from 'react';

import { ExpenseRepository } from '@database/repositories';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';

export function useExpensesList(month?: string) {
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState<
    ExpenseWithCategory[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const deletingRef = useRef(false);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [items, monthItems] = await Promise.all([
        ExpenseRepository.findAll(),
        month ? ExpenseRepository.findByMonth(month) : Promise.resolve([]),
      ]);
      setExpenses(items);
      setMonthlyExpenses(monthItems);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar los gastos',
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  const deleteExpense = useCallback(
    async (id: number) => {
      if (deletingRef.current) {
        return;
      }

      deletingRef.current = true;
      setDeletingId(id);
      setError(null);

      try {
        await ExpenseRepository.remove(id);
        await loadExpenses();
      } catch (deleteError) {
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : 'No se pudo eliminar el gasto',
        );
      } finally {
        deletingRef.current = false;
        setDeletingId(null);
      }
    },
    [loadExpenses],
  );

  return {
    deletingId,
    deleteExpense,
    error,
    expenses,
    loadExpenses,
    loading,
    monthlyExpenses,
  };
}
