import { useCallback, useRef, useState } from 'react';

import { ExpenseRepository, IncomeRepository } from '@database/repositories';

import type { HistoryMovement } from '../types';
import {
  getHistoryMovementKey,
  mergeHistoryMovements,
} from '../utils';

export function useMovementHistory() {
  const [movements, setMovements] = useState<HistoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const deletingRef = useRef(false);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);

    try {
      const [expenses, incomes] = await Promise.all([
        ExpenseRepository.findAll(),
        IncomeRepository.findAll(),
      ]);
      setMovements(mergeHistoryMovements(expenses, incomes));
    } catch (loadError) {
      setMovements([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudo cargar el histórico',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteMovement = useCallback(
    async (movement: HistoryMovement): Promise<boolean> => {
      if (deletingRef.current) {
        return false;
      }

      deletingRef.current = true;
      const key = getHistoryMovementKey(movement);
      setDeletingKey(key);
      setActionError(null);

      try {
        if (movement.kind === 'expense') {
          await ExpenseRepository.remove(movement.id);
        } else {
          await IncomeRepository.remove(movement.id);
        }

        setMovements((current) =>
          current.filter((item) => getHistoryMovementKey(item) !== key),
        );

        return true;
      } catch (deleteError) {
        setActionError(
          deleteError instanceof Error
            ? deleteError.message
            : 'No se pudo eliminar el movimiento',
        );

        return false;
      } finally {
        deletingRef.current = false;
        setDeletingKey(null);
      }
    },
    [],
  );

  return {
    actionError,
    deleteMovement,
    deletingKey,
    error,
    loadMovements,
    loading,
    movements,
  };
}
