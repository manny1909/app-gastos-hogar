import { useEffect, useRef, useState } from 'react';

import {
  CategoryRepository,
  ExpenseRepository,
  LoanRepository,
} from '@database/repositories';
import type {
  Category,
  Expense,
  ExpenseClassification,
} from '@features/expenses/types';
import type { Loan } from '@features/loans/types';
import { createOperationKey } from '@features/loans/utils';
import {
  currentDate,
  deriveExpenseClassification,
  parseAmountInput,
  parseExpenseDate,
  validateExpenseClassification,
} from '../utils';

export type ExpenseFormValues = {
  amount: string;
  categoryId: string;
  date: string;
  description: string;
  observation?: string;
  persona: string; // Para préstamos realizados
  loanId: string; // Para préstamos recibidos
};

type FieldErrors = Partial<Record<keyof ExpenseFormValues, string>> & {
  classification?: string;
};

type SavePayload = {
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification;
  date: string;
  description: string;
  observation?: string;
};

type LoanMadePayload = {
  registro: 'loanMade';
  person: string;
  categoryId: number;
  date: string;
  amount: number;
  description?: string;
  classification: ExpenseClassification;
};

type LoanRepaymentPayload = {
  registro: 'loanRepayment';
  loanId: number;
  date: string;
  amount: number;
  description?: string;
  classification: ExpenseClassification;
};

type SavePayloadResult = SavePayload | LoanMadePayload | LoanRepaymentPayload;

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

function parsePositiveLoanId(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function resolveClassificationState(
  values: ExpenseFormValues,
  selectedCategory: Category | undefined,
  expense: Expense | null,
  isEditing: boolean,
): {
  mode: 'derived' | 'snapshot' | 'manual';
  value: ExpenseClassification | '';
} {
  // Para gastos normales, la clasificación se deriva de la categoría
  if (selectedCategory?.nature === 'expense') {
    if (isEditing && expense?.categoryId === selectedCategory.id) {
      // Preservar la clasificación existente (snapshot)
      return { mode: 'snapshot', value: expense.classification ?? '' };
    }

    const derived = deriveExpenseClassification(selectedCategory);

    if (derived) {
      return { mode: 'derived', value: derived };
    }

    // Categorías personalizadas anteriores a v10 sin clasificación
    // configurada: se pide manualmente hasta que la persona la configure.
    return { mode: 'manual', value: '' };
  }

  return { mode: 'manual', value: '' };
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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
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
  const classificationState = resolveClassificationState(
    values,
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
    const { errors, payload } = parseForm(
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

function parseForm(
  values: ExpenseFormValues,
  preservedAmount: number | undefined,
  isEditing: boolean,
  selectedLoan: Loan | undefined,
  hasLoanOptions: boolean,
  selectedCategory: Category | undefined,
  expense: Expense | null,
  categories: readonly Category[],
): {
  errors: FieldErrors;
  payload: SavePayloadResult | null;
} {
  const errors: FieldErrors = {};
  const fechaResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();
  const persona = values.persona.trim();
  const loanId = values.loanId.trim();
  const observation = values.observation?.trim();
  const categoryId = values.categoryId.trim()
    ? Number(values.categoryId)
    : undefined;
  const normalizedCategoryId =
    categoryId != null && Number.isInteger(categoryId) && categoryId > 0
      ? categoryId
      : undefined;

  if (!fechaResult.valid) {
    errors.date = fechaResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  // Validación de descripción solo para gastos normales
  if (values.categoryId && normalizedCategoryId != null) {
    if (!description) {
      errors.description = 'La descripción es obligatoria.';
    }
  }

  // Validación de persona para préstamos realizados
  if (normalizedCategoryId != null) {
    const category = categories.find((c) => c.id === normalizedCategoryId);
    if (category?.nature === 'expense') {
      // Validar si es un préstamo realizado
      const isLoanMade = category.systemKey === 'loan_made' ||
                         category.systemKey === 'loan_repayment';
      if (isLoanMade && !persona) {
        errors.persona = 'Escribe el nombre de la persona o entidad.';
      }

      // Validar si es una devolución de préstamo
      const isLoanRepayment = category.systemKey === 'loan_repayment';
      if (isLoanRepayment && !loanId) {
        errors.loanId = hasLoanOptions
          ? 'Selecciona el préstamo que vas a devolver.'
          : 'No tienes préstamos recibidos activos para devolver.';
      }
    }
  }

  // Validación de préstamo a devolver
  let parsedLoanId: number | null = null;
  if (values.categoryId && normalizedCategoryId != null) {
    const category = categories.find((c) => c.id === normalizedCategoryId);
    if (category?.nature === 'expense' && category.systemKey === 'loan_repayment') {
      parsedLoanId = parsePositiveLoanId(loanId);
      if (parsedLoanId == null) {
        errors.loanId = hasLoanOptions
          ? 'Selecciona el préstamo que vas a devolver.'
          : 'No tienes préstamos recibidos activos para devolver.';
      } else if (!selectedLoan) {
        errors.loanId = 'El préstamo seleccionado ya no está activo.';
      } else if (amountResult.valid && amountResult.amount > selectedLoan.balance) {
        errors.amount = 'El monto no puede ser superior al saldo pendiente.';
      }
    }
  }

  // Validación de categoría para préstamos recibidos
  if (!values.categoryId || normalizedCategoryId == null) {
    errors.categoryId = 'Selecciona una categoría válida.';
  } else {
    const category = categories.find((c) => c.id === normalizedCategoryId);
    if (category?.nature !== 'income') {
      errors.categoryId = 'La categoría debe ser de ingreso.';
    }
  }

  const classificationState = resolveClassificationState(
    values,
    selectedCategory,
    expense,
    isEditing,
  );

  const classificationError = validateExpenseClassification(
    classificationState.value,
    !isEditing,
  );

  if (
    !fechaResult.valid ||
    !amountResult.valid ||
    errors.description ||
    errors.persona ||
    errors.loanId ||
    errors.amount ||
    errors.categoryId ||
    classificationError
  ) {
    return { errors, payload: null };
  }

  // Crear payload para préstamos realizados
  if (normalizedCategoryId != null) {
    const category = categories.find((c) => c.id === normalizedCategoryId);
    if (category?.nature === 'expense' && category.systemKey === 'loan_made') {
      if (!classificationState.value) {
        errors.classification = validateExpenseClassification('', true);
        return { errors, payload: null };
      }

      return {
        errors,
        payload: {
          registro: 'loanMade',
          person: persona,
          categoryId: normalizedCategoryId,
          date: fechaResult.date,
          amount: amountResult.amount,
          description: description || undefined,
          classification: classificationState.value,
          observation,
        },
      };
    }

    // Crear payload para devoluciones de préstamo
    if (category?.nature === 'expense' && category.systemKey === 'loan_repayment') {
      if (!classificationState.value) {
        errors.classification = validateExpenseClassification('', true);
        return { errors, payload: null };
      }

      return {
        errors,
        payload: {
          registro: 'loanRepayment',
          loanId: parsedLoanId!,
          categoryId: normalizedCategoryId,
          date: fechaResult.date,
          amount: amountResult.amount,
          description: description || undefined,
          classification: classificationState.value,
          observation,
        },
      };
    }
  }

  // Crear payload para gastos normales
  if (!classificationState.value) {
    errors.classification = validateExpenseClassification('', true);
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      categoryId: normalizedCategoryId,
      classification: classificationState.value || undefined,
      date: fechaResult.date,
      description,
      observation,
    },
  };
}
