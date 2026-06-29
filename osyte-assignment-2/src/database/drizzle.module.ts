import { Module, Global } from '@nestjs/common';
import { drizzle, SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import initSqlJs, { Database as SqlJsDB } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';
import * as schema from './schema';

export const DRIZZLE = Symbol('DRIZZLE');
export type DrizzleDB = any; // Using SqliteRemoteDatabase for sql.js

let sqlJs: any;
let dbInstance: SqlJsDB | null = null;

async function initializeDb(): Promise<SqlJsDB> {
  if (!sqlJs) {
    sqlJs = await initSqlJs();
  }

  if (dbInstance) return dbInstance;

  const dbPath = process.env.DATABASE_URL ?? path.join(process.cwd(), 'data', 'holdings.db');
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  try {
    const data = fs.readFileSync(dbPath);
    dbInstance = new sqlJs.Database(data);
  } catch (e) {
    dbInstance = new sqlJs.Database();
  }

  if(dbInstance){
  // Initialize tables
  dbInstance?.run(`
    CREATE TABLE IF NOT EXISTS portfolios (id TEXT PRIMARY KEY, name TEXT NOT NULL, currency TEXT DEFAULT 'USD');
    CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, name TEXT NOT NULL, asset_type TEXT NOT NULL, classification_path TEXT NOT NULL, internal_rating TEXT, currency TEXT DEFAULT 'USD');
    CREATE TABLE IF NOT EXISTS holdings (id TEXT PRIMARY KEY, portfolio_id TEXT NOT NULL, asset_id TEXT NOT NULL, quantity REAL NOT NULL, cost_basis REAL NOT NULL, weight REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS valuations (id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, nav REAL NOT NULL, valuation_date TEXT NOT NULL, created_at TEXT NOT NULL);
  `);
  }

  return dbInstance;
}

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE,
      useFactory: async () => {
        const db = await initializeDb();
        
        return drizzle(
          async (sql: string, params: any[]) => {
            try {
              if (sql.trim().toUpperCase().startsWith('SELECT')) {
                const stmt = db.prepare(sql);
                if (params && params.length > 0) {
                  stmt.bind(params);
                }
                const rows: any[] = [];
                while (stmt.step()) {
                  rows.push(stmt.getAsObject());
                }
                stmt.free();
                return { rows };
              } else {
                db.run(sql, params);
                // Save to file
                const dbPath = process.env.DATABASE_URL ?? path.join(process.cwd(), 'data', 'holdings.db');
                const data = db.export();
                const buffer = Buffer.from(data);
                fs.writeFileSync(dbPath, buffer);
                return { rows: [] };
              }
            } catch (error) {
              console.error('SQL Error:', error, 'SQL:', sql);
              throw error;
            }
          },
          { schema },
        );
      },
    },
  ],
  exports: [DRIZZLE],
})
export class DrizzleModule {}
