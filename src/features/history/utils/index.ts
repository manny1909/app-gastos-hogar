import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import type { Income } from '@features/incomes/types';
import {
  currentDate,
  formatCurrency,
  parseExpenseDate,
  UNCATEGORIZED_NAME,
} from '@features/expenses/utils';

import type {
  HistoryExpenseMovement,
  HistoryIncomeMovement,
  HistoryMovement,
  HistorySection,
} from '../types';

type GroupOptions = {
  today?: string;
  yesterday?: string | null;
};

export function mergeHistoryMovements(
  expenses: ExpenseWithCategory[],
  incomes: Income[],
): HistoryMovement[] {
  const movements: HistoryMovement[] = [
    ...expenses.map(
      (expense): HistoryExpenseMovement => ({ ...expense, kind: 'expense' }),
    ),
    ...incomes.map(
      (income): HistoryIncomeMovement => ({ ...income, kind: 'income' }),
    ),
  ];

  return movements.sort(compareHistoryMovements);
}

export function compareHistoryMovements(
  a: HistoryMovement,
  b: HistoryMovement,
): number {
  // Fecha descendente. Para la misma fecha, primero el registro creado más
  // recientemente. El tipo y el id completan un orden total y determinista.
  const dateComparison = b.date.localeCompare(a.date);

  if (dateComparison !== 0) {
    return dateComparison;
  }

  const createdComparison = (b.createdAt ?? '').localeCompare(
    a.createdAt ?? '',
  );

  if (createdComparison !== 0) {
    return createdComparison;
  }

  if (a.kind !== b.kind) {
    return a.kind === 'expense' ? -1 : 1;
  }

  return b.id - a.id;
}

export function groupHistoryMovements(
  movements: HistoryMovement[],
  options: GroupOptions = {},
): HistorySection[] {
  const today = options.today ?? currentDate();
  const yesterday =
    options.yesterday === undefined
      ? previousCivilDate(today)
      : options.yesterday;
  const sections = new Map<string, HistoryMovement[]>();

  for (const movement of movements) {
    const title = formatHistoryDateHeading(movement.date, today, yesterday);
    const items = sections.get(title);

    if (items) {
      items.push(movement);
    } else {
      sections.set(title, [movement]);
    }
  }

  return Array.from(sections, ([title, data]) => ({ title, data }));
}

export function formatHistoryDateHeading(
  value: string,
  today: string = currentDate(),
  yesterday: string | null = previousCivilDate(today),
): string {
  if (!parseExpenseDate(value).valid) {
    return `Fecha no válida · ${value.slice(0, 40)}`;
  }

  if (value === today) {
    return 'Hoy';
  }

  if (yesterday && value === yesterday) {
    return 'Ayer';
  }

  const [year, month, day] = value.split('-').map(Number);

  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function filterHistoryMovements(
  movements: HistoryMovement[],
  query: string,
): HistoryMovement[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('es-CO');

  if (!normalizedQuery) {
    return movements;
  }

  return movements.filter((movement) => {
    const searchableValues = [
      movement.description,
      getHistoryCategoryName(movement),
      getHistoryMovementTypeLabel(movement),
      movement.date,
      String(movement.amount),
      formatCurrency(movement.amount),
      formatHistoryMovementAmount(movement),
    ];

    return searchableValues.some((value) =>
      value.toLocaleLowerCase('es-CO').includes(normalizedQuery),
    );
  });
}

export function getHistoryCategoryName(movement: HistoryMovement): string {
  const categoryName = movement.categoryName?.trim();

  return categoryName ? categoryName : UNCATEGORIZED_NAME;
}

export function getHistoryMovementTypeLabel(
  movement: HistoryMovement,
): 'Gasto' | 'Ingreso' {
  return movement.kind === 'expense' ? 'Gasto' : 'Ingreso';
}

export function formatHistoryMovementAmount(movement: HistoryMovement): string {
  const sign = movement.kind === 'expense' ? '−' : '+';

  return `${sign} ${formatCurrency(movement.amount)}`;
}

export function getHistoryMovementKey(
  movement: Pick<HistoryMovement, 'kind' | 'id'>,
): string {
  return `${movement.kind}-${movement.id}`;
}

function previousCivilDate(value: string): string | null {
  if (!parseExpenseDate(value).valid) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);

  return `${String(date.getFullYear()).padStart(4, '0')}-${String(
    date.getMonth() + 1,
  ).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
