import { getDatabase } from '@database/sqlite';
import type { Category } from '@features/expenses/types';

type CategoryRow = {
  id: number;
  name: string;
};

export type CreateCategoryInput = {
  name: string;
};

export const CategoryRepository = {
  async create(input: CreateCategoryInput): Promise<Category> {
    const database = await getDatabase();
    const result = await database.runAsync(
      'INSERT INTO categories (name) VALUES (?);',
      [input.name],
    );

    return {
      id: result.lastInsertRowId,
      name: input.name,
    };
  },

  async findAll(): Promise<Category[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<CategoryRow>(
      'SELECT id, name FROM categories ORDER BY name ASC;',
    );

    return rows.map(mapCategoryRow);
  },
};

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
  };
}
