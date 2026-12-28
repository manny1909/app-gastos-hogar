import { useCallback, useState } from 'react';

import { LoanRepository } from '@database/repositories';
import type { ExpenseClassification } from '@features/expenses/types';
import type { Loan } from '../types';

export type AddLoanPaymentInput = {
  date: string;
  amount: number;
  description?: string;
  classification: ExpenseClassification;
  operationKey: string;
};

export function useLoanDetail(loanId: number | undefined) {
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (loanId == null) {
      setLoan(null);
      setLoading(false);
      return;
    }

    try {
      const data = await LoanRepository.findById(loanId);
      setLoan(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar el préstamo.',
      );
    } finally {
      setLoading(false);
    }
  }, [loanId]);

  async function reloadLoan(id: number): Promise<void> {
    const updated = await LoanRepository.findById(id);
    setLoan(updated);
  }

  async function addPayment(input: AddLoanPaymentInput): Promise<boolean> {
    if (loanId == null) {
      setError('El préstamo no existe.');
      return false;
    }

    setSaving(true);
    setError(null);

    try {
      const current = await LoanRepository.findById(loanId);

      if (!current) {
        throw new Error('El préstamo no existe.');
      }

      if (!current.active) {
        throw new Error('El préstamo ya está finalizado.');
      }

      if (current.direction === 'lent') {
        await LoanRepository.createRecovery({
          loanId,
          date: input.date,
          amount: input.amount,
          description: input.description,
          category: 'other',
          origin: 'own',
          operationKey: input.operationKey,
        });
      } else {
        await LoanRepository.createRepayment({
          loanId,
          date: input.date,
          amount: input.amount,
          description: input.description,
          classification: input.classification,
          categoryId: undefined,
          operationKey: input.operationKey,
        });
      }

      await reloadLoan(loanId);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo registrar el pago.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function removePayment(paymentId: number): Promise<boolean> {
    if (loanId == null) {
      setError('El préstamo no existe.');
      return false;
    }

    setSaving(true);
    setError(null);

    try {
      await LoanRepository.removePaymentWithLinkedMovement(paymentId);
      await reloadLoan(loanId);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el pago.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function removeLoan(): Promise<boolean> {
    if (loanId == null) {
      setError('El préstamo no existe.');
      return false;
    }

    setSaving(true);
    setError(null);

    try {
      await LoanRepository.removeLoanWithoutPayments(loanId);
      setLoan(null);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el préstamo.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    addPayment,
    error,
    loading,
    loan,
    refresh,
    removeLoan,
    removePayment,
    saving,
  };
}
