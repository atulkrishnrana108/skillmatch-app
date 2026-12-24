import { drizzle as pgDrizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as localDrizzle } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { readFile } from "node:fs/promises";
import path from "node:path";

type Store = { db: NodePgDatabase; ready: Promise<unknown> };
const globalForDb = globalThis as typeof globalThis & { __resumeStore?: Store };

function createStore(): Store {
  if (process.env.USE_LOCAL_DB === "1") {
    const client = new PGlite(process.env.LOCAL_DB_DIR || path.join(process.cwd(), ".local-db"));
    const ready = readFile(path.join(process.cwd(), "db", "init.sql"), "utf8").then(sql => client.exec(sql));
    return { db: localDrizzle(client) as unknown as NodePgDatabase, ready };
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return { db: pgDrizzle(pool), ready: Promise.resolve() };
}
const store = globalForDb.__resumeStore ?? createStore();
globalForDb.__resumeStore = store;
export const db = store.db;
export const dbReady = store.ready;
