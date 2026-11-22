import { useEffect, useRef, useState } from 'react';

import { CategoryRepository, ExpenseRepository } from '@database/repositories';
import type { Category, Expense } from '@features/expenses/types';
import { currentDate, parseAmountInput, parseExpenseDate } from '../utils';

export type ExpenseFormValues = {
  amount: string;
  categoryId: string;
  date: string;
  description: string;
};

type FieldErrors = Partial<Record<keyof ExpenseFormValues, string>>;

type SavePayload = {
  amount: number;
  categoryId?: number;
  date: string;
  description: string;
};

function createEmptyValues(): ExpenseFormValues {
  return {
    amount: '',
    categoryId: '',
    date: currentDate(),
    description: '',
  };
}

export function useExpenseForm(expenseId?: number) {
  const [values, setValues] = useState<ExpenseFormValues>(createEmptyValues);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [expense, setExpense] = useState<Expense | null>(null);
  const busyRef = useRef(false);

  const isEditing = typeof expenseId === 'number';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);
      setLoadError(null);

      try {
        const [categoriesResult, expenseResult] = await Promise.all([
          CategoryRepository.findAll(),
          isEditing && expenseId != null
            ? ExpenseRepository.findById(expenseId)
            : Promise.resolve(null),
        ]);

        if (!isMounted) {
          return;
        }

        setCategories(categoriesResult);

        if (isEditing && !expenseResult) {
          setLoadError('El gasto solicitado no existe.');
          setLoading(false);
          return;
        }

        if (expenseResult) {
          setExpense(expenseResult);
          setValues({
            amount: String(expenseResult.amount),
            categoryId: expenseResult.categoryId ? String(expenseResult.categoryId) : '',
            date: expenseResult.date,
            description: expenseResult.description,
          });
        } else {
          setExpense(null);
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
  }, [expenseId, isEditing]);

  function setField<K extends keyof ExpenseFormValues>(
    field: K,
    value: ExpenseFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    if (busyRef.current) {
      return null;
    }

    const { errors, payload } = parseForm(values, expense?.amount);

    if (!payload) {
      setFieldErrors(errors);
      return null;
    }

    busyRef.current = true;
    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      if (isEditing && expenseId != null) {
        await ExpenseRepository.update({
          ...payload,
          id: expenseId,
        });

        return await ExpenseRepository.findById(expenseId);
      }

      return await ExpenseRepository.create(payload);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo guardar el gasto',
      );
      return null;
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function remove(): Promise<boolean> {
    if (!isEditing || expenseId == null || busyRef.current) {
      return false;
    }

    busyRef.current = true;
    setDeleting(true);
    setError(null);

    try {
      await ExpenseRepository.remove(expenseId);
      return true;
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar el gasto',
      );
      return false;
    } finally {
      busyRef.current = false;
      setDeleting(false);
    }
  }

  return {
    categories,
    deleting,
    error,
    expense,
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

function parseForm(values: ExpenseFormValues, preservedAmount?: number): {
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

  if (!dateResult.valid || !amountResult.valid || !description) {
    return { errors, payload: null };
  }

  const categoryId = values.categoryId ? Number(values.categoryId) : undefined;

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      categoryId:
        categoryId != null && Number.isInteger(categoryId) && categoryId > 0
          ? categoryId
          : undefined,
      date: dateResult.date,
      description,
    },
  };
}
