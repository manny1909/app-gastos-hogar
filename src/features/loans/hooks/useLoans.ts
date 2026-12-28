import { useCallback, useState } from 'react';

import { LoanRepository } from '@database/repositories';
import type { Loan, LoanDirection } from '../types';

export function useLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await LoanRepository.findAll();
      setLoans(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar los préstamos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    error,
    loading,
    loans,
    refresh,
  };
}

export function useLoansByDirection(direction: LoanDirection) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await LoanRepository.findActiveByDirection(direction);
      setLoans(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar los préstamos.',
      );
    } finally {
      setLoading(false);
    }
  }, [direction]);

  return {
    error,
    loading,
    loans,
    refresh,
  };
}
