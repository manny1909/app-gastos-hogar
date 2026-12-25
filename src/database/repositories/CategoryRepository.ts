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
    const name = normalizeName(input.name);
    await assertNameAvailable(database, name);
    const result = await database.runAsync(
      'INSERT INTO categories (name) VALUES (?);',
      [name],
    );

    return {
      id: result.lastInsertRowId,
      name,
    };
  },

  async update(id: number, input: CreateCategoryInput): Promise<Category> {
    const database = await getDatabase();
    const name = normalizeName(input.name);

    const category = await database.getFirstAsync<{ id: number }>(
      'SELECT id FROM categories WHERE id = ?;',
      [id],
    );

    if (!category) {
      throw new Error('La categoría ya no existe.');
    }

    await assertNameAvailable(database, name, id);
    await database.runAsync('UPDATE categories SET name = ? WHERE id = ?;', [
      name,
      id,
    ]);

    return { id, name };
  },

  async remove(id: number): Promise<void> {
    const database = await getDatabase();
    const category = await database.getFirstAsync<CategoryRow>(
      'SELECT id, name FROM categories WHERE id = ?;',
      [id],
    );

    if (!category) {
      throw new Error('La categoría ya no existe.');
    }

    const usage = await database.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM expenses WHERE category_id = ?;',
      [id],
    );

    if ((usage?.count ?? 0) > 0) {
      throw new Error(
        `No se puede eliminar “${category.name}” porque tiene gastos asociados. Cambia la categoría de esos gastos primero.`,
      );
    }

    await database.runAsync('DELETE FROM categories WHERE id = ?;', [id]);
  },

  async findAll(): Promise<Category[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<CategoryRow>(
      'SELECT id, name FROM categories ORDER BY name ASC;',
    );

    return rows.map(mapCategoryRow);
  },
};

function normalizeName(rawName: string): string {
  const name = rawName.trim();

  if (!name) {
    throw new Error('Escribe un nombre para la categoría.');
  }

  if (name.length > 40) {
    throw new Error('El nombre no puede tener más de 40 caracteres.');
  }

  return name;
}

async function assertNameAvailable(
  database: Awaited<ReturnType<typeof getDatabase>>,
  name: string,
  exceptId?: number,
) {
  const existing = await database.getFirstAsync<{ id: number }>(
    `
      SELECT id
      FROM categories
      WHERE lower(trim(name)) = lower(trim(?))
        AND (? IS NULL OR id <> ?)
      LIMIT 1;
    `,
    [name, exceptId ?? null, exceptId ?? null],
  );

  if (existing) {
    throw new Error('Ya existe una categoría con ese nombre.');
  }
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
  };
}
