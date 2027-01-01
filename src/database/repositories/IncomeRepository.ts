import { getDatabase } from '@database/sqlite';
import type { CategoryBehavior, IncomeBehavior } from '@features/expenses/types';
import type { CategoryRuleInput } from '@features/expenses/utils/categoryRules';
import { validateCategoryForIncome } from '@features/expenses/utils/categoryRules';
import type {
  Income,
  IncomeCategory,
  IncomeOrigin,
} from '@features/incomes/types';
import {
  deriveIncomeCategorySnapshot,
  resolveIncomeClassification,
} from '@features/incomes/utils/category';
import { summarizeIncomes } from '@features/incomes/utils/summary';

type IncomeRow = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category_id: number | null;
  behavior: string | null;
  observation: string | null;
  created_at: string;
  updated_at: string;
  category_name: string | null;
  category_nature: string | null;
  category_income_origin: string | null;
  category_behavior: string | null;
  category_active: number | null;
  category_system_key: string | null;
};

type IncomeEditRow = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category_id: number | null;
  observation: string | null;
  created_at: string;
  updated_at: string;
  category_name: string | null;
};

type IncomeCategoryRow = {
  id: number;
  name: string;
  nature: string | null;
  classification: string | null;
  income_origin: string | null;
  behavior: string | null;
  comparison_group: string | null;
  active: number | null;
  system_key: string | null;
};

export type CreateIncomeInput = {
  date: string;
  description: string;
  amount: number;
  categoryId: number;
  observation?: string;
};

export type UpdateIncomeInput = {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId: number;
  observation?: string;
};

export type IncomeEditRecord = {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  categoryName?: string;
  observation?: string;
  createdAt: string;
  updatedAt: string;
};

export type MonthlyIncomeSummary = {
  month: string;
  ownIncome: number;
  familyContribution: number;
  total: number;
  count: number;
};

const INCOME_SELECT = `
  SELECT
    i.id,
    i.date,
    i.description,
    i.amount,
    i.category_id,
    i.behavior,
    i.observation,
    i.created_at,
    i.updated_at,
    c.name AS category_name,
    c.nature AS category_nature,
    c.income_origin AS category_income_origin,
    c.behavior AS category_behavior,
    c.active AS category_active,
    c.system_key AS category_system_key
  FROM incomes i
  LEFT JOIN categories c ON c.id = i.category_id
`;

export const IncomeRepository = {
  async create(input: CreateIncomeInput): Promise<Income> {
    const database = await getDatabase();
    const category = await loadIncomeCategory(database, input.categoryId);
    const snapshot = deriveIncomeSnapshot(category);
    const now = new Date().toISOString();
    const result = await database.runAsync(
      `
        INSERT INTO incomes (
          date,
          description,
          amount,
          category_id,
          behavior,
          observation,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?);
      `,
      [
        input.date,
        input.description,
        input.amount,
        category.id,
        snapshot.behavior,
        input.observation ?? null,
        now,
        now,
      ],
    );

    return {
      id: result.lastInsertRowId,
      date: input.date,
      description: input.description,
      amount: input.amount,
      category: snapshot.legacyCategory,
      origin: snapshot.origin,
      categoryId: category.id,
      categoryName: category.name,
      behavior: snapshot.behavior,
      observation: input.observation,
      createdAt: now,
      updatedAt: now,
    };
  },

  async findByMonth(month: string): Promise<Income[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<IncomeRow>(
      `
        ${INCOME_SELECT}
        WHERE strftime('%Y-%m', i.date) = ?
        ORDER BY i.date DESC, i.id DESC;
      `,
      [month],
    );

    return rows.map(mapIncomeRow);
  },

  async update(input: UpdateIncomeInput): Promise<void> {
    const database = await getDatabase();
    await ensureIncomeIsNotLoanLinked(input.id);
    const existing = await database.getFirstAsync<{ id: number }>(
      `
        SELECT id
        FROM incomes
        WHERE id = ?;
      `,
      [input.id],
    );

    if (!existing) {
      throw new Error('El ingreso ya no existe.');
    }

    const category = await loadIncomeCategory(database, input.categoryId);
    const snapshot = deriveIncomeSnapshot(category);

    await database.runAsync(
      `
        UPDATE incomes
        SET
          date = ?,
          description = ?,
          amount = ?,
          category_id = ?,
          behavior = ?,
          observation = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.categoryId,
        snapshot.behavior,
        input.observation ?? null,
        new Date().toISOString(),
        input.id,
      ],
    );
  },

  async remove(id: number): Promise<void> {
    const database = await getDatabase();
    await ensureIncomeIsNotLoanLinked(id);

    await database.runAsync('DELETE FROM incomes WHERE id = ?;', [id]);
  },

  async findAll(): Promise<Income[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<IncomeRow>(
      `
        ${INCOME_SELECT}
        ORDER BY i.date DESC, i.id DESC;
      `,
    );

    return rows.map(mapIncomeRow);
  },

  async findById(id: number): Promise<Income | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<IncomeRow>(
      `
        ${INCOME_SELECT}
        WHERE i.id = ?;
      `,
      [id],
    );

    return row ? mapIncomeRow(row) : null;
  },

  async findByIdForEdit(id: number): Promise<IncomeEditRecord | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<IncomeEditRow>(
      `
        SELECT
          i.id,
          i.date,
          i.description,
          i.amount,
          i.category_id,
          i.observation,
          i.created_at,
          i.updated_at,
          c.name AS category_name
        FROM incomes i
        LEFT JOIN categories c ON c.id = i.category_id
        WHERE i.id = ?;
      `,
      [id],
    );

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      date: row.date,
      description: row.description,
      amount: row.amount,
      categoryId: row.category_id ?? undefined,
      categoryName: row.category_name ?? undefined,
      observation: row.observation ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async getMonthlySummaries(): Promise<MonthlyIncomeSummary[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<IncomeRow>(
      `
        ${INCOME_SELECT}
        ORDER BY i.date DESC, i.id DESC;
      `,
    );
    const incomes = rows.map(mapIncomeRow);
    const incomesByMonth = new Map<string, Income[]>();

    for (const income of incomes) {
      const month = income.date.slice(0, 7);
      const items = incomesByMonth.get(month);

      if (items) {
        items.push(income);
      } else {
        incomesByMonth.set(month, [income]);
      }
    }

    return Array.from(incomesByMonth.entries())
      .map(([month, items]) => {
        const summary = summarizeIncomes(items);

        return {
          month,
          ownIncome: summary.ownIncome,
          familyContribution: summary.familyContribution,
          total: summary.total,
          count: summary.count,
        };
      })
      .sort((a, b) => b.month.localeCompare(a.month));
  },
};

type IncomeSnapshot = {
  legacyCategory: IncomeCategory;
  origin: IncomeOrigin;
  behavior: IncomeBehavior;
};

async function loadIncomeCategory(
  database: Awaited<ReturnType<typeof getDatabase>>,
  categoryId: number,
): Promise<IncomeCategoryRow> {
  const category = await database.getFirstAsync<IncomeCategoryRow>(
    `
      SELECT
        id,
        name,
        nature,
        classification,
        income_origin,
        behavior,
        comparison_group,
        active,
        system_key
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

  const validation = validateCategoryForIncome(
    {
      nature: category.nature,
      classification: category.classification,
      incomeOrigin: category.income_origin,
      behavior: category.behavior,
      comparisonGroup: category.comparison_group,
      active: category.active == null ? null : Boolean(category.active),
      systemKey: category.system_key,
    },
    { requireActive: true },
  );

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return category;
}

function deriveIncomeSnapshot(category: IncomeCategoryRow): IncomeSnapshot {
  const snapshot = deriveIncomeCategorySnapshot({
    nature: 'income',
    incomeOrigin: category.income_origin as IncomeOrigin,
    behavior: category.behavior as CategoryBehavior,
  });

  return {
    legacyCategory: snapshot.legacyCategory,
    origin: snapshot.origin,
    behavior: snapshot.behavior,
  };
}

async function ensureIncomeIsNotLoanLinked(id: number) {
  const database = await getDatabase();
  const linked = await database.getFirstAsync<{ id: number }>(
    `SELECT id FROM loans WHERE income_id = ?
     UNION ALL
     SELECT id FROM loan_payments WHERE income_id = ?
     LIMIT 1;`,
    [id, id],
  );
  if (linked) {
    throw new Error(
      'Este ingreso está vinculado a un préstamo. Adminístralo desde el historial del préstamo para conservar los saldos.',
    );
  }
}

function mapIncomeRow(row: IncomeRow): Income {
  const category = buildCategoryRuleInput(row);

  let classification: ReturnType<typeof resolveIncomeClassification>;

  try {
    classification = resolveIncomeClassification({
      category,
      storedBehavior: row.behavior,
    });
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : 'La categoría no es válida.';

    throw new Error(
      `No se pudo clasificar el ingreso "${row.description}" (${row.date}): ${detail}`,
    );
  }

  return {
    id: row.id,
    date: row.date,
    description: row.description,
    amount: row.amount,
    category: classification.legacyCategory,
    origin: classification.origin,
    categoryId: row.category_id ?? undefined,
    categoryName: row.category_name ?? undefined,
    behavior: classification.behavior,
    observation: row.observation ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildCategoryRuleInput(row: IncomeRow): CategoryRuleInput | null {
  if (row.category_id == null || row.category_name == null) {
    return null;
  }

  return {
    nature: row.category_nature,
    incomeOrigin: row.category_income_origin,
    behavior: row.category_behavior,
    active: row.category_active == null ? null : Boolean(row.category_active),
    systemKey: row.category_system_key,
  };
}
