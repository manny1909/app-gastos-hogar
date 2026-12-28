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
  parseAmountInput,
  parseExpenseDate,
  validateExpenseClassification,
} from '../utils';

export type ExpenseRegistro = 'normal' | 'loanMade' | 'loanRepayment';

export type ExpenseFormValues = {
  amount: string;
  categoryId: string;
  classification: ExpenseClassification | '';
  date: string;
  description: string;
  registro: ExpenseRegistro;
  persona: string;
  loanId: string;
};

type FieldErrors = Partial<Record<keyof ExpenseFormValues, string>>;

type SavePayload = {
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification;
  date: string;
  description: string;
};

type LoanMadePayload = {
  registro: 'loanMade';
  person: string;
  date: string;
  amount: number;
  description?: string;
  categoryId?: number;
  classification: ExpenseClassification;
};

type LoanRepaymentPayload = {
  registro: 'loanRepayment';
  loanId: number;
  date: string;
  amount: number;
  description?: string;
  categoryId?: number;
  classification: ExpenseClassification;
};

type SavePayloadResult = SavePayload | LoanMadePayload | LoanRepaymentPayload;

const EXPENSE_REGISTROS: readonly ExpenseRegistro[] = [
  'normal',
  'loanMade',
  'loanRepayment',
];

function createEmptyValues(): ExpenseFormValues {
  return {
    amount: '',
    categoryId: '',
    classification: '',
    date: currentDate(),
    description: '',
    registro: 'normal',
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
            classification: expenseResult.classification ?? '',
            date: expenseResult.date,
            description: expenseResult.description,
            registro: 'normal',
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

  function setField<K extends keyof ExpenseFormValues>(
    field: K,
    value: ExpenseFormValues[K],
  ) {
    operationKeyRef.current = null;
    setValues((current) => {
      if (field === 'registro') {
        return {
          ...current,
          [field]: value,
          persona: '',
          loanId: '',
        };
      }

      return { ...current, [field]: value };
    });
    if (field === 'registro') {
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
      ? {
          ...values,
          registro: 'normal' as const,
          persona: '',
          loanId: '',
        }
      : values;
    const selectedLoan = loanOptions.find(
      (loan) => String(loan.id) === formValues.loanId,
    );
    const { errors, payload } = parseForm(
      formValues,
      expense?.amount,
      isEditing,
      selectedLoan,
      loanOptions.length > 0,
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
            categoryId: payload.categoryId,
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
          categoryId: payload.categoryId,
          classification: payload.classification,
          operationKey,
        });

        operationKeyRef.current = null;
        return loan;
      }

      if (!payload.classification) {
        setFieldErrors({
          classification: validateExpenseClassification('', true),
        });
        return null;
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
    deleting,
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
): {
  errors: FieldErrors;
  payload: SavePayloadResult | null;
} {
  const errors: FieldErrors = {};
  const fechaResult = parseExpenseDate(values.date);
  const amountResult = parseAmountInput(values.amount, preservedAmount);
  const description = values.description.trim();
  const persona = values.persona.trim();
  const registro = values.registro ?? 'normal';

  if (!EXPENSE_REGISTROS.includes(registro)) {
    errors.registro = 'Selecciona un tipo de registro válido.';
  }

  if (!fechaResult.valid) {
    errors.date = fechaResult.error;
  }

  if (!amountResult.valid) {
    errors.amount = amountResult.error;
  }

  if (registro === 'normal' && !description) {
    errors.description = 'La descripción es obligatoria.';
  }

  if (registro === 'loanMade' && !persona) {
    errors.persona = 'Escribe el nombre de la persona o entidad.';
  }

  let loanId: number | null = null;

  if (registro === 'loanRepayment') {
    loanId = parsePositiveLoanId(values.loanId);

    if (loanId == null) {
      errors.loanId = hasLoanOptions
        ? 'Selecciona el préstamo que vas a devolver.'
        : 'No tienes préstamos recibidos activos para devolver.';
    } else if (!selectedLoan) {
      errors.loanId = 'El préstamo seleccionado ya no está activo.';
    } else if (amountResult.valid && amountResult.amount > selectedLoan.balance) {
      errors.amount = 'El monto no puede ser superior al saldo pendiente.';
    }
  }

  const classificationError = validateExpenseClassification(
    values.classification,
    !isEditing,
  );

  if (classificationError) {
    errors.classification = classificationError;
  }

  if (
    !fechaResult.valid ||
    !amountResult.valid ||
    errors.registro ||
    errors.description ||
    errors.persona ||
    errors.loanId ||
    errors.amount ||
    classificationError
  ) {
    return { errors, payload: null };
  }

  const categoryId = values.categoryId ? Number(values.categoryId) : undefined;
  const normalizedCategoryId =
    categoryId != null && Number.isInteger(categoryId) && categoryId > 0
      ? categoryId
      : undefined;

  if (registro === 'loanMade' && values.classification) {
    return {
      errors,
      payload: {
        registro: 'loanMade',
        person: persona,
        date: fechaResult.date,
        amount: amountResult.amount,
        description: description || undefined,
        categoryId: normalizedCategoryId,
        classification: values.classification,
      },
    };
  }

  if (registro === 'loanRepayment' && loanId != null && values.classification) {
    return {
      errors,
      payload: {
        registro: 'loanRepayment',
        loanId,
        date: fechaResult.date,
        amount: amountResult.amount,
        description: description || undefined,
        categoryId: normalizedCategoryId,
        classification: values.classification,
      },
    };
  }

  return {
    errors,
    payload: {
      amount: amountResult.amount,
      categoryId: normalizedCategoryId,
      classification: values.classification || undefined,
      date: fechaResult.date,
      description,
    },
  };
}
