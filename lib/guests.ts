import { pool } from "./db";
import type { Guest } from "./types";

export async function findOrCreateGuest(data: {
  name: string;
  email?: string | null;
  phone?: string | null;
  id_number?: string | null;
}): Promise<Guest> {
  // Try to find by email first
  if (data.email) {
    const { rows } = await pool.query<Guest>(
      "SELECT * FROM guests WHERE email = $1 LIMIT 1",
      [data.email]
    );
    if (rows[0]) return rows[0];
  }

  const { rows } = await pool.query<Guest>(
    `INSERT INTO guests (name, email, phone, id_number)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [data.name, data.email ?? null, data.phone ?? null, data.id_number ?? null]
  );
  return rows[0];
}

export async function getGuestById(id: string): Promise<Guest | null> {
  const { rows } = await pool.query<Guest>("SELECT * FROM guests WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function searchGuests(q: string): Promise<Guest[]> {
  const { rows } = await pool.query<Guest>(
    `SELECT * FROM guests
     WHERE name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1
     ORDER BY name LIMIT 20`,
    [`%${q}%`]
  );
  return rows;
}
