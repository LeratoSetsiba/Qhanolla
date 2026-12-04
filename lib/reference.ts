import { pool } from "./db";

/** Generates a short QB reference like QB-2412-A3F. */
export async function generateQBRef(): Promise<string> {
  const now = new Date();
  const yymm = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const candidate = `QB-${yymm}-${suffix}`;

  const { rowCount } = await pool.query(
    "SELECT 1 FROM bookings WHERE qb_ref = $1",
    [candidate]
  );
  if (!rowCount) return candidate;

  // Collision — recurse
  return generateQBRef();
}
