import { useEffect, useState } from 'react';

import { CategoryRepository, ExpenseRepository } from '@database/repositories';
import type { Category, Expense } from '@features/expenses/types';

export type ExpenseFormValues = {
  amount: string;
  categoryId: string;
  date: string;
  description: string;
};

type FieldErrors = Partial<Record<keyof ExpenseFormValues, string>>;

const EMPTY_VALUES: ExpenseFormValues = {
  amount: '',
  categoryId: '',
  date: currentDate(),
  description: '',
};

export function useExpenseForm(expenseId?: number) {
  const [values, setValues] = useState<ExpenseFormValues>(EMPTY_VALUES);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [expense, setExpense] = useState<Expense | null>(null);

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
          setValues(EMPTY_VALUES);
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
    const validationErrors = validate(values);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return null;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        amount: Number(values.amount.replace(',', '.')),
        categoryId: values.categoryId ? Number(values.categoryId) : undefined,
        date: values.date.trim(),
        description: values.description.trim(),
      };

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
      setSaving(false);
    }
  }

  async function remove() {
    if (!isEditing || expenseId == null) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await ExpenseRepository.remove(expenseId);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar el gasto',
      );
      throw deleteError;
    } finally {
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

function validate(values: ExpenseFormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.date.trim()) {
    errors.date = 'La fecha es obligatoria.';
  }

  if (!values.description.trim()) {
    errors.description = 'La descripcion es obligatoria.';
  }

  const amount = Number(values.amount.replace(',', '.'));

  if (!values.amount.trim()) {
    errors.amount = 'El valor es obligatorio.';
  } else if (Number.isNaN(amount) || amount <= 0) {
    errors.amount = 'El valor debe ser mayor a cero.';
  }

  return errors;
}

function currentDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
