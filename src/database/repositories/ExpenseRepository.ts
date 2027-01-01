import { getDatabase } from '@database/sqlite';
import type {
  Expense,
  ExpenseClassification,
  HouseholdComparisonGroup,
  MonthlySummary,
} from '@features/expenses/types';
import {
  deriveExpenseClassification,
  deriveExpenseComparisonGroup,
  validateCategoryForExpense,
} from '@features/expenses/utils/categoryRules';

type ExpenseRow = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category_id: number | null;
  comparison_group: string | null;
  created_at: string;
  updated_at: string;
  category_name: string | null;
  classification: string | null;
};

type CategorySnapshotRow = {
  id: number;
  name: string;
  nature: string | null;
  classification: string | null;
  comparison_group: string | null;
  active: number | null;
};

export type CreateExpenseInput = {
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification | null;
};

export type UpdateExpenseInput = {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  classification?: ExpenseClassification | null;
};

export type ExpenseWithCategory = Expense & {
  categoryName?: string;
  observation?: string;
};

export const ExpenseRepository = {
  async create(input: CreateExpenseInput): Promise<Expense> {
    const database = await getDatabase();
    const now = new Date().toISOString();
    const category = input.categoryId
      ? await loadCategoryForMovement(database, input.categoryId)
      : null;
    const snapshot = resolveCreateSnapshot(category, input.classification);
    const result = await database.runAsync(
      `
        INSERT INTO expenses (
          date,
          description,
          amount,
          category_id,
          comparison_group,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?);
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.categoryId ?? null,
        snapshot.comparisonGroup,
        now,
        now,
      ],
    );

    return {
      id: result.lastInsertRowId,
      date: input.date,
      description: input.description,
      amount: input.amount,
      categoryId: input.categoryId,
      classification: snapshot.classification,
      comparisonGroup: snapshot.comparisonGroup ?? undefined,
      createdAt: now,
      updatedAt: now,
    };
  },

  async findByMonth(month: string): Promise<ExpenseWithCategory[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<ExpenseRow>(
      `
        SELECT
          e.id,
          e.date,
          e.description,
          e.amount,
          e.category_id,
          e.comparison_group,
          e.created_at,
          e.updated_at,
          c.classification AS classification,
          c.name AS category_name
        FROM expenses e
        LEFT JOIN categories c ON c.id = e.category_id
        WHERE strftime('%Y-%m', e.date) = ?
        ORDER BY e.date DESC, e.id DESC;
      `,
      [month],
    );

    return rows.map(mapExpenseWithCategoryRow);
  },

  async update(input: UpdateExpenseInput): Promise<void> {
    const database = await getDatabase();
    await ensureExpenseIsNotLoanLinked(input.id);
    const existing = await database.getFirstAsync<{
      id: number;
      category_id: number | null;
      comparison_group: string | null;
    }>(
      `
        SELECT id, category_id, comparison_group
        FROM expenses
        WHERE id = ?;
      `,
      [input.id],
    );

    if (!existing) {
      throw new Error('El gasto ya no existe.');
    }

    const snapshot = await resolveUpdateSnapshot(
      database,
      input.categoryId ?? null,
      input.classification ?? null,
    );

    await database.runAsync(
      `
        UPDATE expenses
        SET
          date = ?,
          description = ?,
          amount = ?,
          category_id = ?,
          comparison_group = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.categoryId ?? null,
        snapshot.comparisonGroup,
        new Date().toISOString(),
        input.id,
      ],
    );
  },

  async remove(id: number): Promise<void> {
    const database = await getDatabase();
    await ensureExpenseIsNotLoanLinked(id);

    await database.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
  },

  async findAll(): Promise<ExpenseWithCategory[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<ExpenseRow>(
      `
        SELECT
          e.id,
          e.date,
          e.description,
          e.amount,
          e.category_id,
          e.comparison_group,
          e.created_at,
          e.updated_at,
          c.classification AS classification,
          c.name AS category_name
        FROM expenses e
        LEFT JOIN categories c ON c.id = e.category_id
        ORDER BY e.date DESC, e.id DESC;
      `,
    );

    return rows.map(mapExpenseWithCategoryRow);
  },

  async findById(id: number): Promise<ExpenseWithCategory | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<ExpenseRow>(
      `
        SELECT
          e.id,
          e.date,
          e.description,
          e.amount,
          e.category_id,
          e.comparison_group,
          e.created_at,
          e.updated_at,
          c.classification AS classification,
          c.name AS category_name
        FROM expenses e
        LEFT JOIN categories c ON c.id = e.category_id
        WHERE e.id = ?;
      `,
      [id],
    );

    return row ? mapExpenseWithCategoryRow(row) : null;
  },

  async getMonthlySummaries(): Promise<MonthlySummary[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{
      month: string;
      total: number;
      count: number;
    }>(
      `
        SELECT
          strftime('%Y-%m', date) AS month,
          SUM(amount) AS total,
          COUNT(*) AS count
        FROM expenses
        GROUP BY strftime('%Y-%m', date)
        ORDER BY month DESC;
      `,
    );

    return rows;
  },
};

async function ensureExpenseIsNotLoanLinked(id: number) {
  const database = await getDatabase();
  const linked = await database.getFirstAsync<{ id: number }>(
    `SELECT id FROM loans WHERE expense_id = ?
     UNION ALL
     SELECT id FROM loan_payments WHERE expense_id = ?
     LIMIT 1;`,
    [id, id],
  );
  if (linked) {
    throw new Error(
      'Este gasto está vinculado a un préstamo. Adminístralo desde el historial del préstamo para conservar los saldos.',
    );
  }
}

async function loadCategoryForMovement(
  database: Awaited<ReturnType<typeof getDatabase>>,
  categoryId: number,
): Promise<CategorySnapshotRow> {
  const category = await database.getFirstAsync<CategorySnapshotRow>(
    `
      SELECT id, name, nature, classification, comparison_group, active
      FROM categories
      WHERE id = ?;
    `,
    [categoryId],
  );

  if (!category) {
    throw new Error(
      'La categoría seleccionada ya no existe. Elige otra o créala en Categorías.',
    );
  }

  const validation = validateCategoryForExpense(
    {
      nature: category.nature,
      classification: category.classification,
      comparisonGroup: category.comparison_group,
      active: category.active == null ? null : Boolean(category.active),
    },
    { requireActive: true },
  );

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return category;
}

function resolveCategoryDerivation(category: CategorySnapshotRow): {
  classification: ExpenseClassification;
  comparisonGroup: HouseholdComparisonGroup | null;
} {
  const categoryForDerivation = {
    nature: 'expense' as const,
    classification: mapClassification(category.classification),
    comparisonGroup: mapComparisonGroup(category.comparison_group),
  };
  const classification = deriveExpenseClassification(categoryForDerivation);

  if (!classification) {
    throw new Error(
      'La categoría de gasto no tiene una clasificación válida. Corrígela en Categorías.',
    );
  }

  return {
    classification,
    comparisonGroup:
      deriveExpenseComparisonGroup(categoryForDerivation) ?? null,
  };
}

function resolveCreateSnapshot(
  category: CategorySnapshotRow | null,
  inputClassification: ExpenseClassification | null | undefined,
): {
  classification: ExpenseClassification | undefined;
  comparisonGroup: HouseholdComparisonGroup | null;
} {
  if (category) {
    return resolveCategoryDerivation(category);
  }

  return {
    classification: normalizeOptionalClassification(inputClassification) ?? undefined,
    comparisonGroup: null,
  };
}

async function resolveUpdateSnapshot(
  database: Awaited<ReturnType<typeof getDatabase>>,
  newCategoryId: number | null,
  inputClassification: ExpenseClassification | null,
): Promise<{
  classification: ExpenseClassification | null;
  comparisonGroup: HouseholdComparisonGroup | null;
}> {
  if (newCategoryId != null) {
    const category = await loadCategoryForMovement(database, newCategoryId);
    return resolveCategoryDerivation(category);
  }

  return {
    classification: normalizeOptionalClassification(inputClassification),
    comparisonGroup: null,
  };
}

function normalizeOptionalClassification(
  value: ExpenseClassification | null | undefined,
): ExpenseClassification | null {
  if (value == null) {
    return null;
  }

  if (value === 'personal' || value === 'household') {
    return value;
  }

  throw new Error('La clasificación del gasto no es válida.');
}

function mapExpenseRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    date: row.date,
    description: row.description,
    amount: row.amount,
    categoryId: row.category_id ?? undefined,
    classification: mapClassification(row.classification),
    comparisonGroup: mapComparisonGroup(row.comparison_group),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapClassification(
  value: string | null,
): ExpenseClassification | undefined {
  if (value === 'personal' || value === 'household') {
    return value;
  }

  return undefined;
}

function mapComparisonGroup(
  value: string | null,
): HouseholdComparisonGroup | undefined {
  return value === 'Alimentación' ||
    value === 'Servicios' ||
    value === 'Salud' ||
    value === 'Otros'
    ? value
    : undefined;
}

function mapExpenseWithCategoryRow(row: ExpenseRow): ExpenseWithCategory {
  return {
    ...mapExpenseRow(row),
    categoryName: row.category_name ?? undefined,
  };
}
