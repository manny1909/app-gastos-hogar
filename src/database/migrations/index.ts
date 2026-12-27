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
