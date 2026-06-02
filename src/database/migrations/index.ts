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
