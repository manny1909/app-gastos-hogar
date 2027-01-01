import { useEffect, useRef, useState } from 'react';

import {
  CategoryRepository,
  IncomeRepository,
  LoanRepository,
  type IncomeEditRecord,
} from '@database/repositories';
import type { Category } from '@features/expenses/types';
import { validateCategoryForIncome } from '@features/expenses/utils/categoryRules';
import type { Loan } from '@features/loans/types';
import { createOperationKey } from '@features/loans/utils';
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
    categoryId: '',
    date: currentDate(),
    description: '',
    observation: '',
    tipoDeRegistro: 'normal',
    persona: '',
    loanId: '',
  };
}

function getDefaultIncomeCategoryId(categories: readonly Category[]): string {
  const selectable = categories.filter(
    (category) =>
      validateCategoryForIncome(category, { allowLoanFlow: true }).valid,
  );
  const preferred =
    selectable.find((category) => category.systemKey === 'income_other') ??
    selectable.find((category) => category.nature === 'income');

  return preferred ? String(preferred.id) : '';
}

function resolveIncomeCategoryId(
  income: IncomeEditRecord,
  categories: readonly Category[],
): string {
  if (
    income.categoryId != null &&
    categories.some((category) => category.id === income.categoryId)
  ) {
    return String(income.categoryId);
  }

  return '';
}

export function useIncomeForm(incomeId?: number) {
  const [values, setValues] = useState<IncomeFormValues>(createEmptyValues);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loanOptions, setLoanOptions] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<IncomeFieldErrors>({});
  const [income, setIncome] = useState<IncomeEditRecord | null>(null);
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
        const [categoriesResult, loansResult, incomeResult] =
          await Promise.all([
            CategoryRepository.findAll(),
            !isEditing
              ? LoanRepository.findActiveByDirection('lent')
              : Promise.resolve<Loan[]>([]),
            isEditing && incomeId != null
              ? IncomeRepository.findByIdForEdit(incomeId)
              : Promise.resolve(null),
          ]);

        if (!isMounted) {
          return;
        }

        setCategories(categoriesResult);
        setLoanOptions(loansResult);

        if (isEditing && incomeId != null) {
          if (!incomeResult) {
            setLoadError('El ingreso solicitado no existe.');
            setLoading(false);
            return;
          }

          const resolvedCategoryId = resolveIncomeCategoryId(
            incomeResult,
            categoriesResult,
          );
          setIncome(incomeResult);
          setValues({
            amount: String(incomeResult.amount),
            categoryId: resolvedCategoryId,
            date: incomeResult.date,
            description: incomeResult.description,
            observation: incomeResult.observation ?? '',
            tipoDeRegistro: 'normal',
            persona: '',
            loanId: '',
          });

          if (incomeResult.categoryId != null && !resolvedCategoryId) {
            setFieldErrors({
              categoryId:
                'La categoría guardada no es válida. Selecciona una categoría de ingreso válida.',
            });
          }
        } else {
          setIncome(null);
          setValues({
            ...createEmptyValues(),
            categoryId: getDefaultIncomeCategoryId(categoriesResult),
          });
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

  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );

  function setField<K extends keyof IncomeFormValues>(
    field: K,
    value: IncomeFormValues[K],
  ) {
    operationKeyRef.current = null;
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function save() {
    if (busyRef.current) {
      return null;
    }

    const formValues = values;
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
        categories,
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
    categories,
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
    selectedCategory,
    setField,
    values,
  };
}
