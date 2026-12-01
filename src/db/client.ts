import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

/**
 * Neon over WebSockets (Pool) so that interactive transactions work —
 * quote creation, approvals and order updates must be atomic. The neon-http
 * driver does not support `db.transaction()`.
 */
neonConfig.webSocketConstructor = ws;

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and add your Neon connection string.");
  }
  const pool = new Pool({ connectionString });
  return drizzle({ client: pool, schema });
}

export type Db = ReturnType<typeof createDb>;
/** A transaction handle; repositories accept either so services can compose transactions. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbOrTx = Db | Tx;

// Reuse the pool across hot reloads in development.
const globalForDb = globalThis as unknown as { __db?: Db };

export function getDb(): Db {
  if (!globalForDb.__db) globalForDb.__db = createDb();
  return globalForDb.__db;
}

/**
 * Lazily-initialised database handle. Connecting on first use (rather than at
 * import time) keeps `next build` working without a DATABASE_URL.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
