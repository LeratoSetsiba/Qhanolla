import { Pool, types } from "pg";

// Return DATE columns as strings, not JS Date objects, to avoid timezone shifts.
types.setTypeParser(types.builtins.DATE, (v: string) => v);

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

export const pool: Pool =
  global.__pgPool ??
  (global.__pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
  }));
