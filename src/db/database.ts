import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';

const DB_NAME = 'learnnow.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
let schemaVersion = 0;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      schemaVersion = await runMigrations(db);
      return db;
    })();
  }
  return databasePromise;
}

export function getSchemaVersion(): number {
  return schemaVersion;
}
