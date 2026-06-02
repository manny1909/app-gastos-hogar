import { useCallback, useState } from 'react';

import { ExpenseRepository } from '@database/repositories';
import type { MonthlySummary } from '@features/expenses/types';

export function useMonthlyHistory() {
  const [summaries, setSummaries] = useState<MonthlySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMonthlySummaries = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const items = await ExpenseRepository.getMonthlySummaries();
      setSummaries(items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudo cargar el histórico mensual',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    error,
    loading,
    summaries,
    loadMonthlySummaries,
  };
}
