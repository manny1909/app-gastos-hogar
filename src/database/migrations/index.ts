import type * as SQLite from 'expo-sqlite';

import { getDatabase } from '@database/sqlite';

import {
  INITIAL_EXPENSE_CATEGORY_SPECS,
  INCOME_CATEGORY_SPECS,
  LOAN_CATEGORY_SPECS,
  resolveLegacyIncomeCategory,
  type SystemCategorySpec,
} from './categoriesV10';

type Migration = {
  version: number;
  up: (database: SQLite.SQLiteDatabase) => Promise<void>;
};

const migrations: Migration[] = [
  {
    version: 1,
    up: async (database) => {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS expenses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          description TEXT NOT NULL,
          amount REAL NOT NULL,
          category_id INTEGER NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (category_id) REFERENCES categories (id)
            ON UPDATE CASCADE
            ON DELETE SET NULL
        );
      `);
    },
  },
  {
    version: 2,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        const existing = await database.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) AS count FROM categories;',
        );

        if ((existing?.count ?? 0) === 0) {
          await database.execAsync(`
            INSERT INTO categories (name) VALUES
              ('Alimentación'),
              ('Vivienda'),
              ('Transporte'),
              ('Servicios'),
              ('Salud'),
              ('Otros');
          `);
        }

        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 3,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        const table = await database.getFirstAsync<{ sql: string | null }>(
          "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'expenses';",
        );

        if (!table) {
          throw new Error('La tabla expenses no existe.');
        }

        const columns = await database.getAllAsync<{ name: string }>(
          'PRAGMA table_info(expenses);',
        );

        if (!columns.some((column) => column.name === 'classification')) {
          await database.execAsync(
            'ALTER TABLE expenses ADD COLUMN classification TEXT NULL;',
          );
        }

        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 4,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS incomes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            description TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            origin TEXT NOT NULL,
            observation TEXT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);

        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 5,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS savings_movements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL CHECK (type IN ('contribution', 'withdrawal', 'monthly_result', 'adjustment')),
            amount INTEGER NOT NULL CHECK (amount > 0),
            effect INTEGER NOT NULL CHECK (effect IN (-1, 1)),
            date TEXT NOT NULL,
            description TEXT NOT NULL CHECK (length(trim(description)) > 0),
            correction_of_id INTEGER NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (correction_of_id) REFERENCES savings_movements (id)
              ON UPDATE CASCADE
              ON DELETE RESTRICT,
            UNIQUE (correction_of_id)
          );

          CREATE INDEX IF NOT EXISTS idx_savings_movements_date
            ON savings_movements (date DESC, id DESC);
        `);

        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 6,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');
      try {
        await database.execAsync(`
          ALTER TABLE savings_movements ADD COLUMN source_month TEXT NULL;
          ALTER TABLE savings_movements ADD COLUMN source_result INTEGER NULL;
          ALTER TABLE savings_movements ADD COLUMN source_formula TEXT NULL;
          CREATE UNIQUE INDEX IF NOT EXISTS idx_savings_month_source_unique
            ON savings_movements (source_month)
            WHERE type = 'monthly_result';
        `);
        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 7,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');
      try {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS loans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            direction TEXT NOT NULL CHECK (direction IN ('lent', 'borrowed')),
            person TEXT NOT NULL CHECK (length(trim(person)) > 0),
            date TEXT NOT NULL,
            original_amount INTEGER NOT NULL CHECK (original_amount > 0),
            description TEXT NULL,
            expense_id INTEGER NULL UNIQUE,
            income_id INTEGER NULL UNIQUE,
            created_at TEXT NOT NULL,
            CHECK (
              (direction = 'lent' AND expense_id IS NOT NULL AND income_id IS NULL) OR
              (direction = 'borrowed' AND income_id IS NOT NULL AND expense_id IS NULL)
            ),
            FOREIGN KEY (expense_id) REFERENCES expenses (id)
              ON UPDATE CASCADE ON DELETE RESTRICT,
            FOREIGN KEY (income_id) REFERENCES incomes (id)
              ON UPDATE CASCADE ON DELETE RESTRICT
          );

          CREATE TABLE IF NOT EXISTS loan_payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            loan_id INTEGER NOT NULL,
            type TEXT NOT NULL CHECK (type IN ('recovery', 'repayment')),
            date TEXT NOT NULL,
            amount INTEGER NOT NULL CHECK (amount > 0),
            description TEXT NULL,
            expense_id INTEGER NULL UNIQUE,
            income_id INTEGER NULL UNIQUE,
            created_at TEXT NOT NULL,
            CHECK (
              (type = 'recovery' AND income_id IS NOT NULL AND expense_id IS NULL) OR
              (type = 'repayment' AND expense_id IS NOT NULL AND income_id IS NULL)
            ),
            FOREIGN KEY (loan_id) REFERENCES loans (id)
              ON UPDATE CASCADE ON DELETE RESTRICT,
            FOREIGN KEY (expense_id) REFERENCES expenses (id)
              ON UPDATE CASCADE ON DELETE RESTRICT,
            FOREIGN KEY (income_id) REFERENCES incomes (id)
              ON UPDATE CASCADE ON DELETE RESTRICT
          );

          CREATE INDEX IF NOT EXISTS idx_loans_direction_date
            ON loans (direction, date DESC, id DESC);
          CREATE INDEX IF NOT EXISTS idx_loan_payments_loan_date
            ON loan_payments (loan_id, date DESC, id DESC);
        `);
        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 8,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');
      try {
        await database.execAsync(`
          ALTER TABLE loan_payments ADD COLUMN operation_key TEXT NULL;
          CREATE UNIQUE INDEX IF NOT EXISTS idx_loan_payment_operation_key
            ON loan_payments (operation_key)
            WHERE operation_key IS NOT NULL;
        `);
        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 9,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');
      try {
        await database.execAsync(`
          ALTER TABLE loans ADD COLUMN operation_key TEXT NULL;
          CREATE UNIQUE INDEX IF NOT EXISTS idx_loan_operation_key
            ON loans (operation_key)
            WHERE operation_key IS NOT NULL;
        `);
        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 10,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        await addColumnIfMissing(
          database,
          'categories',
          'nature',
          "TEXT NOT NULL DEFAULT 'expense'",
        );
        await addColumnIfMissing(
          database,
          'categories',
          'classification',
          'TEXT NULL',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'income_origin',
          'TEXT NULL',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'behavior',
          'TEXT NULL',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'comparison_group',
          'TEXT NULL',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'is_system',
          'INTEGER NOT NULL DEFAULT 0',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'active',
          'INTEGER NOT NULL DEFAULT 1',
        );
        await addColumnIfMissing(
          database,
          'categories',
          'system_key',
          'TEXT NULL',
        );

        const comparisonGroupColumnAdded = await addColumnIfMissing(
          database,
          'expenses',
          'comparison_group',
          'TEXT NULL',
        );
        await addColumnIfMissing(
          database,
          'incomes',
          'category_id',
          'INTEGER NULL REFERENCES categories (id) ON UPDATE CASCADE ON DELETE SET NULL',
        );
        await addColumnIfMissing(
          database,
          'incomes',
          'behavior',
          'TEXT NULL',
        );

        await database.execAsync(`
          CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_system_key
            ON categories (system_key)
            WHERE system_key IS NOT NULL;
          CREATE INDEX IF NOT EXISTS idx_incomes_category_id
            ON incomes (category_id);
        `);

        // Configura las seis categorías iniciales por ID (no por nombre si fue renombrado).
        for (const { id, spec } of INITIAL_EXPENSE_CATEGORY_SPECS) {
          const existing = await database.getFirstAsync<{
            id: number;
            system_key: string | null;
          }>('SELECT id, system_key FROM categories WHERE id = ?;', [id]);

          if (!existing || existing.system_key != null) {
            continue;
          }

          await database.runAsync(
            `
              UPDATE categories
              SET
                nature = 'expense',
                classification = ?,
                income_origin = NULL,
                behavior = NULL,
                comparison_group = ?,
                is_system = 1,
                active = 1,
                system_key = ?
              WHERE id = ? AND system_key IS NULL;
            `,
            [
              spec.classification ?? null,
              spec.comparisonGroup ?? null,
              spec.systemKey,
              id,
            ],
          );
        }

        for (const spec of INCOME_CATEGORY_SPECS) {
          await ensureSystemCategory(database, spec);
        }

        for (const spec of LOAN_CATEGORY_SPECS) {
          await ensureSystemCategory(database, spec);
        }

        // Migra cada par (category, origin) existente a una categoría de ingreso.
        const legacyPairs = await database.getAllAsync<{
          category: string | null;
          origin: string | null;
        }>(
          `
            SELECT DISTINCT category, origin
            FROM incomes
            WHERE category_id IS NULL;
          `,
        );

        for (const pair of legacyPairs) {
          const spec = resolveLegacyIncomeCategory(
            pair.category ?? '',
            pair.origin ?? '',
          );
          const categoryId = await ensureSystemCategory(database, spec);

          await database.runAsync(
            `
              UPDATE incomes
              SET category_id = ?, behavior = ?, origin = COALESCE(?, origin)
              WHERE category_id IS NULL
                AND lower(trim(COALESCE(category, ''))) = lower(trim(?))
                AND lower(trim(COALESCE(origin, ''))) = lower(trim(?));
            `,
            [
              categoryId,
              spec.behavior ?? null,
              spec.incomeOrigin ?? null,
              pair.category ?? '',
              pair.origin ?? '',
            ],
          );
        }

        // Guarda el grupo de comparación vigente como instantánea antes de
        // reasignar los gastos vinculados a préstamos. Solo se ejecuta al
        // agregar la columna para no sobrescribir instantáneas en una
        // reejecución de la migración.
        if (comparisonGroupColumnAdded) {
          await database.execAsync(`
            UPDATE expenses
            SET comparison_group = (
              SELECT c.comparison_group
              FROM categories c
              WHERE c.id = expenses.category_id
            )
            WHERE category_id IS NOT NULL
              AND category_id NOT IN (
                SELECT id FROM categories WHERE nature = 'special'
              );
          `);
        }

        const loanLentId = await findSystemCategoryId(
          database,
          'loan_lent',
        );
        const loanBorrowedId = await findSystemCategoryId(
          database,
          'loan_borrowed',
        );
        const loanRecoveryId = await findSystemCategoryId(
          database,
          'loan_recovery',
        );
        const loanRepaymentId = await findSystemCategoryId(
          database,
          'loan_repayment',
        );

        // Backfill determinista de movimientos ya vinculados usando las
        // tablas estructuradas de préstamos, nunca por nombre de categoría.
        await database.runAsync(
          `
            UPDATE expenses
            SET category_id = ?, comparison_group = NULL
            WHERE id IN (
              SELECT expense_id FROM loans WHERE expense_id IS NOT NULL
            );
          `,
          [loanLentId],
        );
        await database.runAsync(
          `
            UPDATE expenses
            SET category_id = ?, comparison_group = NULL
            WHERE id IN (
              SELECT expense_id FROM loan_payments
              WHERE expense_id IS NOT NULL AND type = 'repayment'
            );
          `,
          [loanRepaymentId],
        );
        await database.runAsync(
          `
            UPDATE incomes
            SET category_id = ?, origin = 'own', behavior = 'loan_borrowed'
            WHERE id IN (
              SELECT income_id FROM loans WHERE income_id IS NOT NULL
            );
          `,
          [loanBorrowedId],
        );
        await database.runAsync(
          `
            UPDATE incomes
            SET category_id = ?, origin = 'own', behavior = 'loan_recovery'
            WHERE id IN (
              SELECT income_id FROM loan_payments
              WHERE income_id IS NOT NULL AND type = 'recovery'
            );
          `,
          [loanRecoveryId],
        );

        await database.execAsync('COMMIT;');
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
  {
    version: 11,
    up: async (database) => {
      await database.execAsync('BEGIN IMMEDIATE;');

      try {
        // Eliminar expenses.classification (se usa la instantánea comparison_group)
        await database.execAsync('ALTER TABLE expenses DROP COLUMN classification;');

        // Eliminar incomes.category y incomes.origin (se usan las instantáneas)
        await database.execAsync('ALTER TABLE incomes DROP COLUMN category;');
        await database.execAsync('ALTER TABLE incomes DROP COLUMN origin;');

        await database.execAsync('COMMIT;');
        await database.execAsync(`PRAGMA user_version = 11;`);
      } catch (error) {
        await database.execAsync('ROLLBACK;');
        throw error;
      }
    },
  },
];

export async function runMigrations() {
  const database = await getDatabase();
  const currentVersion = await getCurrentVersion(database);

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      await migration.up(database);
      await database.execAsync(`PRAGMA user_version = ${migration.version};`);
    }
  }
}

async function addColumnIfMissing(
  database: SQLite.SQLiteDatabase,
  table: string,
  column: string,
  definition: string,
): Promise<boolean> {
  const columns = await database.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table});`,
  );

  if (!columns.some((item) => item.name === column)) {
    await database.execAsync(
      `ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`,
    );
    return true;
  }

  return false;
}

async function ensureSystemCategory(
  database: SQLite.SQLiteDatabase,
  spec: SystemCategorySpec,
): Promise<number> {
  const byKey = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM categories WHERE system_key = ?;',
    [spec.systemKey],
  );

  if (byKey) {
    return byKey.id;
  }

  // Crea la categoría de sistema sin reutilizar ni modificar una categoría
  // personalizada del usuario que casualmente tenga el mismo nombre.
  const result = await database.runAsync(
    `
      INSERT INTO categories (
        name,
        nature,
        classification,
        income_origin,
        behavior,
        comparison_group,
        is_system,
        active,
        system_key
      )
      VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?);
    `,
    [
      spec.name,
      spec.nature,
      spec.classification ?? null,
      spec.incomeOrigin ?? null,
      spec.behavior ?? null,
      spec.comparisonGroup ?? null,
      spec.systemKey,
    ],
  );

  return result.lastInsertRowId;
}

async function findSystemCategoryId(
  database: SQLite.SQLiteDatabase,
  systemKey: string,
): Promise<number> {
  const row = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM categories WHERE system_key = ?;',
    [systemKey],
  );

  if (!row) {
    throw new Error(`No se encontró la categoría de sistema ${systemKey}.`);
  }

  return row.id;
}

async function getCurrentVersion(database: SQLite.SQLiteDatabase) {
  const row = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );

  return row?.user_version ?? 0;
}
