import { useCallback, useState } from 'react';

import { ExpenseRepository } from '@database/repositories';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';

export function useMonthDetail(month: string) {
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMonthExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const items = await ExpenseRepository.findByMonth(month);
      setExpenses(items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar los gastos del mes',
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  return {
    error,
    expenses,
    loading,
    loadMonthExpenses,
  };
}
