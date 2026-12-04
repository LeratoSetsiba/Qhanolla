import { pool } from "./db";
import type { Room, OccupancyDay } from "./types";
import { ACTIVE_BOOKING_STATUSES } from "./constants";
import { nightsInRange, addDaysISO } from "./dates";

const ACTIVE = ACTIVE_BOOKING_STATUSES.map((s) => `'${s}'`).join(",");

export async function getAvailableRooms(
  checkIn: string,
  checkOut: string
): Promise<Room[]> {
  const { rows } = await pool.query<Room>(
    `SELECT r.*
     FROM rooms r
     WHERE r.in_service = TRUE
       AND r.id NOT IN (
         SELECT br.room_id
         FROM booking_rooms br
         JOIN bookings b ON b.id = br.booking_id
         WHERE b.status IN (${ACTIVE})
           AND b.check_in  < $2
           AND b.check_out > $1
       )
     ORDER BY r.sort_order, r.name`,
    [checkIn, checkOut]
  );
  return rows;
}

export async function getRoomConflicts(
  roomIds: string[],
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string
): Promise<string[]> {
  if (!roomIds.length) return [];
  const { rows } = await pool.query<{ room_id: string }>(
    `SELECT br.room_id
     FROM booking_rooms br
     JOIN bookings b ON b.id = br.booking_id
     WHERE br.room_id = ANY($1::uuid[])
       AND b.status IN (${ACTIVE})
       AND b.check_in  < $3
       AND b.check_out > $2
       ${excludeBookingId ? "AND b.id <> $4" : ""}`,
    excludeBookingId
      ? [roomIds, checkIn, checkOut, excludeBookingId]
      : [roomIds, checkIn, checkOut]
  );
  return rows.map((r) => r.room_id);
}

export async function getOccupancy(
  start: string,
  end: string
): Promise<OccupancyDay[]> {
  const { rows: settingsRows } = await pool.query<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'lodge_capacity'"
  );
  const capacity = parseInt(settingsRows[0]?.value ?? "60", 10);

  const { rows } = await pool.query<{
    booking_id: string;
    room_id: string;
    room_name: string;
    guest_name: string;
    total_guests: number;
    check_in: string;
    check_out: string;
  }>(
    `SELECT b.id AS booking_id, r.id AS room_id, r.name AS room_name,
            g.name AS guest_name, b.total_guests, b.check_in, b.check_out
     FROM bookings b
     JOIN booking_rooms br ON br.booking_id = b.id
     JOIN rooms r ON r.id = br.room_id
     JOIN guests g ON g.id = b.guest_id
     WHERE b.status IN (${ACTIVE})
       AND b.check_in  < $2
       AND b.check_out > $1`,
    [start, end]
  );

  const nights = nightsInRange(start, end);
  return nights.map((date) => {
    const dayBookings = rows.filter((r) => r.check_in <= date && r.check_out > date);
    const total_guests = dayBookings.reduce((s, r) => s + r.total_guests, 0);
    return {
      date,
      total_guests,
      spots_left: Math.max(0, capacity - total_guests),
      bookings: dayBookings.map((r) => ({
        booking_id: r.booking_id,
        room_id: r.room_id,
        room_name: r.room_name,
        guest_name: r.guest_name,
        total_guests: r.total_guests,
      })),
    };
  });
}

export async function getBookedNights(
  start: string,
  end: string
): Promise<{ date: string; available: boolean }[]> {
  const { rows: settingsRows } = await pool.query<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'lodge_capacity'"
  );
  const capacity = parseInt(settingsRows[0]?.value ?? "60", 10);

  const { rows } = await pool.query<{ check_in: string; check_out: string; total_guests: number }>(
    `SELECT b.check_in, b.check_out, b.total_guests
     FROM bookings b
     WHERE b.status IN (${ACTIVE})
       AND b.check_in  < $2
       AND b.check_out > $1`,
    [start, end]
  );

  const nights = nightsInRange(start, end);
  return nights.map((date) => {
    const total = rows
      .filter((r) => r.check_in <= date && r.check_out > date)
      .reduce((s, r) => s + r.total_guests, 0);
    return { date, available: total < capacity };
  });
}

export async function getLodgeCapacity(): Promise<number> {
  const { rows } = await pool.query<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'lodge_capacity'"
  );
  return parseInt(rows[0]?.value ?? "60", 10);
}

export async function getNightlyGuestTotals(
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string
): Promise<Map<string, number>> {
  const { rows } = await pool.query<{ check_in: string; check_out: string; total_guests: number }>(
    `SELECT b.check_in, b.check_out, b.total_guests
     FROM bookings b
     WHERE b.status IN (${ACTIVE})
       AND b.check_in  < $2
       AND b.check_out > $1
       ${excludeBookingId ? "AND b.id <> $3" : ""}`,
    excludeBookingId ? [checkIn, checkOut, excludeBookingId] : [checkIn, checkOut]
  );

  const map = new Map<string, number>();
  const nights = nightsInRange(checkIn, checkOut);
  for (const date of nights) {
    const total = rows
      .filter((r) => r.check_in <= date && r.check_out > date)
      .reduce((s, r) => s + r.total_guests, 0);
    map.set(date, total);
  }
  return map;
}
