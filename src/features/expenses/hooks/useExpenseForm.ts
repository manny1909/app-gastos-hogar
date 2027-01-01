import { useEffect, useRef, useState } from 'react';

import {
  CategoryRepository,
  ExpenseRepository,
  LoanRepository,
} from '@database/repositories';
import type { Category, Expense } from '@features/expenses/types';
import type { Loan } from '@features/loans/types';
import { createOperationKey } from '@features/loans/utils';
import {
  currentDate,
  parseExpenseForm,
  resolveExpenseClassificationState,
  type ExpenseFieldErrors,
  type ExpenseFormValues,
} from '../utils';

export type { ExpenseFormValues } from '../utils';

function createEmptyValues(): ExpenseFormValues {
  return {
    amount: '',
    categoryId: '',
    date: currentDate(),
    description: '',
    observation: '',
    persona: '',
    loanId: '',
  };
}

export function useExpenseForm(expenseId?: number) {
  const [values, setValues] = useState<ExpenseFormValues>(createEmptyValues);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loanOptions, setLoanOptions] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ExpenseFieldErrors>({});
  const [expense, setExpense] = useState<Expense | null>(null);
  const busyRef = useRef(false);
  const operationKeyRef = useRef<string | null>(null);

  const isEditing = typeof expenseId === 'number';

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);
      setLoadError(null);

      try {
        const [categoriesResult, expenseResult, loansResult] =
          await Promise.all([
            CategoryRepository.findAll(),
            isEditing && expenseId != null
              ? ExpenseRepository.findById(expenseId)
              : Promise.resolve(null),
            !isEditing
              ? LoanRepository.findActiveByDirection('borrowed')
              : Promise.resolve<Loan[]>([]),
          ]);

        if (!isMounted) {
          return;
        }

        setCategories(categoriesResult);
        setLoanOptions(loansResult);

        if (isEditing && !expenseResult) {
          setLoadError('El gasto solicitado no existe.');
          setLoading(false);
          return;
        }

        if (expenseResult) {
          setExpense(expenseResult);
          setValues({
            amount: String(expenseResult.amount),
            categoryId: expenseResult.categoryId
              ? String(expenseResult.categoryId)
              : '',
            date: expenseResult.date,
            description: expenseResult.description,
            observation: expenseResult.observation,
            persona: '',
            loanId: '',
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

  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const classificationState = resolveExpenseClassificationState(
    selectedCategory,
    expense,
    isEditing,
  );

  function setField<K extends keyof ExpenseFormValues>(
    field: K,
    value: ExpenseFormValues[K],
  ) {
    operationKeyRef.current = null;
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    if (busyRef.current) {
      return null;
    }

    const selectedLoan = loanOptions.find(
      (loan) => String(loan.id) === values.loanId,
    );
    const formSelectedCategory = categories.find(
      (category) => String(category.id) === values.categoryId,
    );
    const { errors, payload } = parseExpenseForm(
      values,
      expense?.amount,
      isEditing,
      selectedLoan,
      loanOptions.length > 0,
      formSelectedCategory,
      expense,
      categories,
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
      if (isEditing && expenseId != null) {
        if ('registro' in payload) {
          throw new Error('No se puede editar este tipo de registro.');
        }

        await ExpenseRepository.update({
          ...payload,
          classification: payload.classification ?? null,
          id: expenseId,
        });

        return await ExpenseRepository.findById(expenseId);
      }

      if ('registro' in payload) {
        const operationKey = operationKeyRef.current ?? createOperationKey();
        operationKeyRef.current = operationKey;

        if (payload.registro === 'loanMade') {
          const loan = await LoanRepository.createLent({
            person: payload.person,
            date: payload.date,
            amount: payload.amount,
            description: payload.description,
            classification: payload.classification,
            operationKey,
          });

          operationKeyRef.current = null;
          return loan;
        }

        const loan = await LoanRepository.createRepayment({
          loanId: payload.loanId,
          date: payload.date,
          amount: payload.amount,
          description: payload.description,
          classification: payload.classification,
          operationKey,
        });

        operationKeyRef.current = null;
        return loan;
      }

      const created = await ExpenseRepository.create({
        ...payload,
        classification: payload.classification,
      });
      operationKeyRef.current = null;
      return created;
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
    classificationMode: classificationState.mode,
    deleting,
    effectiveClassification: classificationState.value,
    error,
    expense,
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
