import { useEffect, useRef, useState } from 'react';

import { IncomeRepository, LoanRepository } from '@database/repositories';
import type { Loan } from '@features/loans/types';
import { createOperationKey } from '@features/loans/utils';
import type { Income } from '@features/incomes/types';
import {
  parseIncomeForm,
  type IncomeFieldErrors,
  type IncomeFormValues,
} from '@features/incomes/utils';
import { currentDate } from '@features/expenses/utils';

export type { IncomeFormValues } from '@features/incomes/utils';

function createEmptyValues(): IncomeFormValues {
  return {
    amount: '',
    category: 'other',
    origin: 'own',
    date: currentDate(),
    description: '',
    observation: '',
    tipoDeRegistro: 'normal',
    persona: '',
    loanId: '',
  };
}

export function useIncomeForm(incomeId?: number) {
  const [values, setValues] = useState<IncomeFormValues>(createEmptyValues);
  const [loanOptions, setLoanOptions] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<IncomeFieldErrors>({});
  const [income, setIncome] = useState<Income | null>(null);
  const busyRef = useRef(false);
  const operationKeyRef = useRef<string | null>(null);

  const isEditing = typeof incomeId === 'number';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);
      setLoadError(null);

      try {
        const [loansResult, incomeResult] = await Promise.all([
          !isEditing
            ? LoanRepository.findActiveByDirection('lent')
            : Promise.resolve<Loan[]>([]),
          isEditing && incomeId != null
            ? IncomeRepository.findById(incomeId)
            : Promise.resolve(null),
        ]);

        if (!isMounted) {
          return;
        }

        setLoanOptions(loansResult);

        if (isEditing && incomeId != null) {
          if (!incomeResult) {
            setLoadError('El ingreso solicitado no existe.');
            setLoading(false);
            return;
          }

          setIncome(incomeResult);
          setValues({
            amount: String(incomeResult.amount),
            category: incomeResult.category,
            origin: incomeResult.origin,
            date: incomeResult.date,
            description: incomeResult.description,
            observation: incomeResult.observation ?? '',
            tipoDeRegistro: 'normal',
            persona: '',
            loanId: '',
          });
        } else {
          setIncome(null);
          setValues(createEmptyValues());
        }
      } catch (loadError) {
        if (isMounted) {
          setLoadError(
            loadError instanceof Error
              ? loadError.message
              : 'No se pudo cargar el formulario',
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [incomeId, isEditing]);

  function setField<K extends keyof IncomeFormValues>(
    field: K,
    value: IncomeFormValues[K],
  ) {
    operationKeyRef.current = null;
    setValues((current) => {
      if (field === 'tipoDeRegistro') {
        return {
          ...current,
          [field]: value,
          persona: '',
          loanId: '',
        };
      }

      return { ...current, [field]: value };
    });
    if (field === 'tipoDeRegistro') {
      setFieldErrors({});
      return;
    }

    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    if (busyRef.current) {
      return null;
    }

    const formValues = isEditing
      ? { ...values, tipoDeRegistro: 'normal' as const, persona: '', loanId: '' }
      : values;
    const selectedLoan = loanOptions.find(
      (loan) => String(loan.id) === formValues.loanId,
    );
    const { errors, payload } = parseIncomeForm(
      formValues,
      income?.amount,
      isEditing,
      {
        loanBalance: selectedLoan?.balance,
        loanExists: selectedLoan != null,
      },
    );

    if (!payload) {
      setFieldErrors(errors);
      return null;
    }

    busyRef.current = true;
    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      if (isEditing && incomeId != null) {
        if ('tipoDeRegistro' in payload) {
          throw new Error('No se puede editar este tipo de registro.');
        }

        await IncomeRepository.update({
          ...payload,
          id: incomeId,
        });

        return await IncomeRepository.findById(incomeId);
      }

      if ('tipoDeRegistro' in payload) {
        const operationKey = operationKeyRef.current ?? createOperationKey();
        operationKeyRef.current = operationKey;

        if (payload.tipoDeRegistro === 'recovery') {
          const loan = await LoanRepository.createRecovery({
            loanId: payload.loanId,
            date: payload.date,
            amount: payload.amount,
            description: payload.description,
            observation: payload.observation,
            category: payload.category,
            origin: payload.origin,
            operationKey,
          });

          operationKeyRef.current = null;
          return loan;
        }

        const loan = await LoanRepository.createBorrowed({
          person: payload.person,
          date: payload.date,
          amount: payload.amount,
          description: payload.description,
          category: payload.category,
          origin: payload.origin,
          operationKey,
        });

        operationKeyRef.current = null;
        return loan;
      }

      const created = await IncomeRepository.create(payload);
      operationKeyRef.current = null;
      return created;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo guardar el ingreso',
      );
      return null;
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function remove(): Promise<boolean> {
    if (!isEditing || incomeId == null || busyRef.current) {
      return false;
    }

    busyRef.current = true;
    setDeleting(true);
    setError(null);

    try {
      await IncomeRepository.remove(incomeId);
      return true;
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar el ingreso',
      );
      return false;
    } finally {
      busyRef.current = false;
      setDeleting(false);
    }
  }

  return {
    deleting,
    error,
    income,
    fieldErrors,
    isEditing,
    loadError,
    loading,
    loanOptions,
    remove,
    save,
    saving,
    setField,
    values,
  };
}
