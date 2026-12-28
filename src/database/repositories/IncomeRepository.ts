import { getDatabase } from '@database/sqlite';
import type { Income, IncomeCategory, IncomeOrigin } from '@features/incomes/types';

type IncomeRow = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
  origin: string;
  observation: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateIncomeInput = {
  date: string;
  description: string;
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  observation?: string;
};

export type UpdateIncomeInput = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: IncomeCategory;
  origin: IncomeOrigin;
  observation?: string;
};

export type MonthlyIncomeSummary = {
  month: string;
  ownIncome: number;
  familyContribution: number;
  total: number;
  count: number;
};

export const IncomeRepository = {
  async create(input: CreateIncomeInput): Promise<Income> {
    const database = await getDatabase();
    const now = new Date().toISOString();
    const result = await database.runAsync(
      `
        INSERT INTO incomes (
          date,
          description,
          amount,
          category,
          origin,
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
        input.category,
        input.origin,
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
      category: input.category,
      origin: input.origin,
      observation: input.observation,
      createdAt: now,
      updatedAt: now,
    };
  },

  async findByMonth(month: string): Promise<Income[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<IncomeRow>(
      `
        SELECT
          id,
          date,
          description,
          amount,
          category,
          origin,
          observation,
          created_at,
          updated_at
        FROM incomes
        WHERE strftime('%Y-%m', date) = ?
        ORDER BY date DESC, id DESC;
      `,
      [month],
    );

    return rows.map(mapIncomeRow);
  },

  async update(input: UpdateIncomeInput): Promise<void> {
    const database = await getDatabase();
    await ensureIncomeIsNotLoanLinked(input.id);

    await database.runAsync(
      `
        UPDATE incomes
        SET
          date = ?,
          description = ?,
          amount = ?,
          category = ?,
          origin = ?,
          observation = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.category,
        input.origin,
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
        SELECT
          id,
          date,
          description,
          amount,
          category,
          origin,
          observation,
          created_at,
          updated_at
        FROM incomes
        ORDER BY date DESC, id DESC;
      `,
    );

    return rows.map(mapIncomeRow);
  },

  async findById(id: number): Promise<Income | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<IncomeRow>(
      `
        SELECT
          id,
          date,
          description,
          amount,
          category,
          origin,
          observation,
          created_at,
          updated_at
        FROM incomes
        WHERE id = ?;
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
  return {
    id: row.id,
    date: row.date,
    description: row.description,
    amount: row.amount,
    category: row.category as IncomeCategory,
    origin: row.origin as IncomeOrigin,
    observation: row.observation ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
