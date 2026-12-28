import { useCallback, useState } from 'react';

import { LoanRepository } from '@database/repositories';
import type {
  MonthSpecialOperations,
  OutstandingTotals,
} from '../types';

const EMPTY_OPERATIONS: MonthSpecialOperations = {
  lent: 0,
  borrowed: 0,
  recovered: 0,
  repaid: 0,
};

const EMPTY_OUTSTANDING: OutstandingTotals = {
  owedToUser: 0,
  owedByUser: 0,
};

export function useLoansSummary(month: string) {
  const [operations, setOperations] =
    useState<MonthSpecialOperations>(EMPTY_OPERATIONS);
  const [outstanding, setOutstanding] =
    useState<OutstandingTotals>(EMPTY_OUTSTANDING);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [operationsResult, outstandingResult] = await Promise.all([
        LoanRepository.getMonthSpecialOperations(month),
        LoanRepository.getOutstandingTotals(),
      ]);

      setOperations(operationsResult);
      setOutstanding(outstandingResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el resumen de préstamos.',
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  return {
    error,
    loading,
    operations,
    outstanding,
    refresh,
  };
}
