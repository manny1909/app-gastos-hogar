import { useEffect, useRef, useState } from 'react';

import { IncomeRepository } from '@database/repositories';
import type { Income, IncomeCategory, IncomeOrigin } from '@features/incomes/types';
import { currentDate, parseAmountInput, parseExpenseDate } from '@features/expenses/utils';

export type IncomeFormValues = {
  amount: string;
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description: string;
  observation: string;
};

type FieldErrors = Partial<Record<keyof IncomeFormValues, string>>;

type SavePayload = {
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  date: string;
  description: string;
  observation?: string;
};

function createEmptyValues(): IncomeFormValues {
  return {
    amount: '',
    category: 'other',
    origin: 'own',
    date: currentDate(),
    description: '',
    observation: '',
  };
}

export function useIncomeForm(incomeId?: number) {
  const [values, setValues] = useState<IncomeFormValues>(createEmptyValues);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [income, setIncome] = useState<Income | null>(null);
  const busyRef = useRef(false);

  const isEditing = typeof incomeId === 'number';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);
      setLoadError(null);

      try {
        if (isEditing && incomeId != null) {
          const incomeResult = await IncomeRepository.findById(incomeId);

          if (!isMounted) {
            return;
          }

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
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    if (busyRef.current) {
      return null;
    }

    const { errors, payload } = parseForm(values, income?.amount, isEditing);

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
        await IncomeRepository.update({
          ...payload,
          id: incomeId,
        });

        return await IncomeRepository.findById(incomeId);
      }

      return await IncomeRepository.create(payload);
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
    remove,
    save,
    saving,
    setField,
    values,
  };
}

function parseForm(
  values: IncomeFormValues,
  preservedAmount: number | undefined,
  isEditing: boolean,
): {
  errors: FieldErrors;
  payload: SavePayload | null;
} {
  const errors: FieldErrors = {};
  const dateResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();

  if (!dateResult.valid) {
    errors.date = dateResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  if (!description) {
    errors.description = 'La descripción es obligatoria.';
  }

  if (
    !dateResult.valid ||
    !amountResult.valid ||
    !description
  ) {
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      category: values.category,
      origin: values.origin,
      date: dateResult.date,
      description,
      observation: values.observation || undefined,
    },
  };
}
