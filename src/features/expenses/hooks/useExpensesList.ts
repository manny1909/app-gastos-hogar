import { useCallback, useState } from 'react';

import { ExpenseRepository } from '@database/repositories';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';

export function useExpensesList() {
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const items = await ExpenseRepository.findAll();
      setExpenses(items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar los gastos',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteExpense = useCallback(async (id: number) => {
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
      setDeletingId(null);
    }
  }, [loadExpenses]);

  return {
    deletingId,
    deleteExpense,
    error,
    expenses,
    loadExpenses,
    loading,
  };
}
