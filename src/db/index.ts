import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';
import { createMockDb } from './mock-db.ts';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.SQL_HOST || 'localhost',
  user: process.env.SQL_USER || 'postgres',
  password: process.env.SQL_PASSWORD || '',
  database: process.env.SQL_DB_NAME || 'farmgain',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

const realDb = drizzle(pool, { schema });
let mockDb: ReturnType<typeof createMockDb> | null = null;
let dbMode: 'postgres' | 'memory' | 'unknown' = 'unknown';

let initPromise: Promise<'postgres' | 'memory'> | null = null;

export function initDatabase(): Promise<'postgres' | 'memory'> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        await pool.query('SELECT 1');
        dbMode = 'postgres';
      } catch {
        console.warn('[AI Studio] PostgreSQL not connected — using seeded in-memory fallback store');
        mockDb = createMockDb();
        dbMode = 'memory';
      }
      return dbMode;
    })();
  }
  return initPromise;
}

export type AppDb = typeof realDb;

export const db: AppDb = new Proxy(realDb, {
  get(target, prop, receiver) {
    if (prop === 'select' || prop === 'insert' || prop === 'update' || prop === 'delete' || prop === 'transaction') {
      return (...args: unknown[]) => {
        if (dbMode === 'memory' && mockDb) {
          return (mockDb[prop] as (...a: unknown[]) => unknown)(...args);
        }
        return (target[prop] as (...a: unknown[]) => unknown)(...args);
      };
    }
    return Reflect.get(target, prop, receiver);
  },
});

export function isUsingMemoryDb(): boolean {
  return dbMode === 'memory';
}

