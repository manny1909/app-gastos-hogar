import { getDatabase } from '@database/sqlite';
import type { CategoryBehavior } from '@features/expenses/types';
import type {
  Income,
  IncomeCategory,
  IncomeOrigin,
} from '@features/incomes/types';
import { deriveIncomeCategorySnapshot } from '@features/incomes/utils/category';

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
};

type IncomeCategoryRow = {
  id: number;
  name: string;
  nature: string | null;
  income_origin: string | null;
  behavior: string | null;
  active: number | null;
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
    c.name AS category_name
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
    const existing = await database.getFirstAsync<{
      id: number;
      category_id: number | null;
      behavior: string | null;
    }>(
      `
        SELECT id, category_id, behavior
        FROM incomes
        WHERE id = ?;
      `,
      [input.id],
    );

    if (!existing) {
      throw new Error('El ingreso ya no existe.');
    }

    let snapshot: IncomeSnapshot;

    if (existing.category_id === input.categoryId && existing.category_id != null) {
      // Si el category_id no cambia, preservar el snapshot actual de la base de datos
      const category = await loadIncomeCategory(database, existing.category_id);
      snapshot = deriveIncomeSnapshot(category);
    } else {
      // Si el category_id cambia, crear un nuevo snapshot
      const category = await loadIncomeCategory(database, input.categoryId);
      snapshot = deriveIncomeSnapshot(category);
    }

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

  async getMonthlySummaries(): Promise<MonthlyIncomeSummary[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{
      month: string;
      own_income: number;
      family_contribution: number;
      total: number;
      count: number;
    }>(
      `
        SELECT
          strftime('%Y-%m', date) AS month,
          SUM(CASE WHEN origin = 'own' THEN amount ELSE 0 END) AS own_income,
          SUM(CASE WHEN origin = 'family' THEN amount ELSE 0 END) AS family_contribution,
          SUM(amount) AS total,
          COUNT(*) AS count
        FROM incomes
        GROUP BY strftime('%Y-%m', date)
        ORDER BY month DESC;
      `,
    );

    return rows.map((row) => ({
      month: row.month,
      ownIncome: row.own_income,
      familyContribution: row.family_contribution,
      total: row.total,
      count: row.count,
    }));
  },
};

type IncomeSnapshot = {
  legacyCategory: IncomeCategory;
  origin: IncomeOrigin;
  behavior: CategoryBehavior;
};

async function loadIncomeCategory(
  database: Awaited<ReturnType<typeof getDatabase>>,
  categoryId: number,
): Promise<IncomeCategoryRow> {
  const category = await database.getFirstAsync<IncomeCategoryRow>(
    `
      SELECT id, name, nature, income_origin, behavior, active
      FROM categories
      WHERE id = ?;
    `,
    [categoryId],
  );

  if (!category) {
    throw new Error('La categoría seleccionada ya no existe.');
  }

  if (category.nature !== 'income') {
    throw new Error('La categoría seleccionada no es de ingreso.');
  }

  if (category.active === 0) {
    throw new Error('La categoría seleccionada no está disponible.');
  }

  return category;
}

function deriveIncomeSnapshot(category: IncomeCategoryRow): IncomeSnapshot {
  const snapshot = deriveIncomeCategorySnapshot({
    nature: 'income',
    incomeOrigin: mapIncomeOrigin(category.income_origin),
    behavior: mapBehavior(category.behavior),
  });

  return {
    legacyCategory: snapshot.legacyCategory,
    origin: snapshot.origin,
    behavior: snapshot.behavior,
  };
}

function defaultBehaviorForLegacy(
  category: IncomeCategory | undefined,
  origin: IncomeOrigin | undefined,
): CategoryBehavior {
  if (origin === 'family') {
    return 'family_contribution';
  }

  if (category === 'other') {
    return 'additional';
  }

  return 'base';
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
  const behavior = mapBehavior(row.behavior) ?? 'base';
  // Derivar legacyCategory y origin a partir de behavior
  const legacyCategory = getLegacyCategoryCode(behavior) ?? 'other';
  const origin = behavior === 'family_contribution' || behavior === 'additional' ? 'own' : 'family';

  return {
    id: row.id,
    date: row.date,
    description: row.description,
    amount: row.amount,
    category: legacyCategory,
    origin,
    categoryId: row.category_id ?? undefined,
    categoryName: row.category_name ?? undefined,
    behavior,
    observation: row.observation ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLegacyCategory(value: string): IncomeCategory | undefined {
  return value === 'salary' ||
    value === 'family_contribution' ||
    value === 'other'
    ? value
    : undefined;
}

function getLegacyCategoryCode(behavior?: CategoryBehavior | null): 'salary' | 'family_contribution' | 'other' | undefined {
  if (behavior === 'base') {
    return 'salary';
  }

  if (behavior === 'family_contribution') {
    return 'family_contribution';
  }

  return 'other';
}

function mapIncomeOrigin(
  value: string | null | undefined,
): IncomeOrigin | undefined {
  return value === 'own' || value === 'family' ? value : undefined;
}

function mapBehavior(value: string | null): CategoryBehavior | undefined {
  if (
    value === 'normal' ||
    value === 'base' ||
    value === 'additional' ||
    value === 'family_contribution' ||
    value === 'loan_lent' ||
    value === 'loan_borrowed' ||
    value === 'loan_recovery' ||
    value === 'loan_repayment'
  ) {
    return value;
  }

  return undefined;
}
