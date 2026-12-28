import type * as SQLite from 'expo-sqlite';

import { getDatabase } from '@database/sqlite';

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

async function getCurrentVersion(database: SQLite.SQLiteDatabase) {
  const row = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );

  return row?.user_version ?? 0;
}
