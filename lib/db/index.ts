import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to initialize the database client.");
}

const globalForDb = globalThis as typeof globalThis & {
  __entrepreneurAgentPool?: Pool;
};

export const pool =
  globalForDb.__entrepreneurAgentPool ??
  new Pool({
    connectionString
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__entrepreneurAgentPool = pool;
}

export const db = drizzle({
  client: pool,
  schema
});

export type Database = typeof db;

export async function closeDbConnection() {
  await pool.end();

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__entrepreneurAgentPool = undefined;
  }
}
