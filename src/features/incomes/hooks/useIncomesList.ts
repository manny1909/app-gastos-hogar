import { useCallback, useState } from 'react';

import { IncomeRepository } from '@database/repositories';
import type { Income } from '@features/incomes/types';
import { currentMonthKey } from '@features/expenses/utils';

export function useIncomesList(month?: string) {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadIncomes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const monthKey = month ?? currentMonthKey();
      const items = await IncomeRepository.findByMonth(monthKey);

      setIncomes(items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar los ingresos',
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  const deleteIncome = useCallback(async (id: number): Promise<boolean> => {
    setDeletingId(id);
    setError(null);

    try {
      await IncomeRepository.remove(id);
      setIncomes((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar el ingreso',
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }, []);

  return {
    incomes,
    loading,
    error,
    loadIncomes,
    deletingId,
    deleteIncome,
  };
}
