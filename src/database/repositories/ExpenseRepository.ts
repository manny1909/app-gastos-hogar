import { getDatabase } from '@database/sqlite';
import type { Expense, MonthlySummary } from '@features/expenses/types';

type ExpenseRow = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category_id: number | null;
  created_at: string;
  updated_at: string;
  category_name: string | null;
};

export type CreateExpenseInput = {
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
};

export type UpdateExpenseInput = {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
};

export type ExpenseWithCategory = Expense & {
  categoryName?: string;
};

export const ExpenseRepository = {
  async create(input: CreateExpenseInput): Promise<Expense> {
    const database = await getDatabase();
    const now = new Date().toISOString();
    const result = await database.runAsync(
      `
        INSERT INTO expenses (
          date,
          description,
          amount,
          category_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?);
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.categoryId ?? null,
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
          e.created_at,
          e.updated_at,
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

    await database.runAsync(
      `
        UPDATE expenses
        SET
          date = ?,
          description = ?,
          amount = ?,
          category_id = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        input.date,
        input.description,
        input.amount,
        input.categoryId ?? null,
        new Date().toISOString(),
        input.id,
      ],
    );
  },

  async remove(id: number): Promise<void> {
    const database = await getDatabase();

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
          e.created_at,
          e.updated_at,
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
          e.created_at,
          e.updated_at,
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

function mapExpenseRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    date: row.date,
    description: row.description,
    amount: row.amount,
    categoryId: row.category_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapExpenseWithCategoryRow(row: ExpenseRow): ExpenseWithCategory {
  return {
    ...mapExpenseRow(row),
    categoryName: row.category_name ?? undefined,
  };
}
