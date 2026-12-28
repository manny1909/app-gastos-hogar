import { useCallback, useState } from 'react';

import { SavingsRepository } from '@database/repositories';
import type {
  CreateManualSavingsMovementInput,
  IncorporateMonthlyResultInput,
  SavingsMovement,
} from '../types';

export function useSavings() {
  const [movements, setMovements] = useState<SavingsMovement[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [data, currentBalance] = await Promise.all([
        SavingsRepository.findAll(),
        SavingsRepository.getBalance(),
      ]);

      setMovements(data);
      setBalance(currentBalance);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar el ahorro.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const createManual = useCallback(
    async (
      input: CreateManualSavingsMovementInput,
    ): Promise<SavingsMovement | null> => {
      setSaving(true);
      setError(null);

      try {
        const movement = await SavingsRepository.createManual(input);
        await refresh();
        return movement;
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'No se pudo registrar el movimiento.',
        );
        return null;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const incorporate = useCallback(
    async (
      input: IncorporateMonthlyResultInput,
    ): Promise<SavingsMovement | null> => {
      setSaving(true);
      setError(null);

      try {
        const movement =
          await SavingsRepository.incorporateMonthlyResult(input);
        await refresh();
        return movement;
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'No se pudo incorporar el resultado del mes.',
        );
        return null;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const correct = useCallback(
    async (
      movement: SavingsMovement,
      description: string,
      date: string,
    ): Promise<boolean> => {
      setSaving(true);
      setError(null);

      try {
        await SavingsRepository.createCorrection(movement, description, date);
        await refresh();
        return true;
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'No se pudo registrar la corrección.',
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  return {
    balance,
    clearError,
    correct,
    createManual,
    error,
    incorporate,
    loading,
    movements,
    refresh,
    saving,
  };
}
