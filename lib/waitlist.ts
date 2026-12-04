import { pool } from "./db";
import type { WaitlistEntry } from "./types";

export async function addToWaitlist(data: {
  roomId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  checkIn: string;
  checkOut: string;
}): Promise<WaitlistEntry> {
  const { rows } = await pool.query<WaitlistEntry>(
    `INSERT INTO waitlist_entries
       (room_id, guest_name, guest_email, guest_phone, check_in, check_out)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [data.roomId, data.guestName, data.guestEmail, data.guestPhone ?? null, data.checkIn, data.checkOut]
  );
  return rows[0];
}

export async function getWaitlistForRoom(roomId: string): Promise<WaitlistEntry[]> {
  const { rows } = await pool.query<WaitlistEntry>(
    `SELECT * FROM waitlist_entries
     WHERE room_id = $1 AND status = 'WAITING'
     ORDER BY created_at`,
    [roomId]
  );
  return rows;
}

export async function notifyWaitlistForRoom(
  roomId: string,
  checkIn: string,
  checkOut: string
): Promise<WaitlistEntry[]> {
  const { rows } = await pool.query<WaitlistEntry>(
    `UPDATE waitlist_entries
     SET status = 'NOTIFIED'
     WHERE room_id = $1
       AND status = 'WAITING'
       AND check_in  <= $3
       AND check_out >= $2
     RETURNING *`,
    [roomId, checkIn, checkOut]
  );
  return rows;
}

export async function expireWaitlistEntry(id: string): Promise<void> {
  await pool.query(
    "UPDATE waitlist_entries SET status = 'EXPIRED' WHERE id = $1",
    [id]
  );
}
