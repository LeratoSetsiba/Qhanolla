import { pool } from "./db";
import { findOrCreateGuest } from "./guests";
import { generateQBRef } from "./reference";
import { getRoomConflicts, getLodgeCapacity, getNightlyGuestTotals } from "./availability";
import type { Booking, ProofOfPayment, BookingStatus } from "./types";
import { ACTIVE_BOOKING_STATUSES } from "./constants";
import { nightsInRange } from "./dates";

const SELECT_BOOKING = `
  SELECT b.*,
         g.name  AS guest_name,
         g.email AS guest_email,
         g.phone AS guest_phone,
         ARRAY_AGG(br.room_id ORDER BY br.room_id)::text[]  AS room_ids,
         ARRAY_AGG(r.name    ORDER BY br.room_id)::text[]   AS room_names
  FROM bookings b
  JOIN guests g ON g.id = b.guest_id
  LEFT JOIN booking_rooms br ON br.booking_id = b.id
  LEFT JOIN rooms r ON r.id = br.room_id
`;

const GROUP_BY = "GROUP BY b.id, g.name, g.email, g.phone";

export async function getBookingById(id: string): Promise<Booking | null> {
  const { rows } = await pool.query<Booking>(
    `${SELECT_BOOKING} WHERE b.id = $1 ${GROUP_BY}`,
    [id]
  );
  return rows[0] ?? null;
}

export async function queryBookings(opts: {
  status?: BookingStatus | BookingStatus[];
  search?: string;
  checkInFrom?: string;
  checkInTo?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<Booking[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts.status) {
    const statuses = Array.isArray(opts.status) ? opts.status : [opts.status];
    params.push(statuses);
    conditions.push(`b.status = ANY($${params.length}::booking_status[])`);
  }
  if (opts.search) {
    params.push(`%${opts.search}%`);
    const n = params.length;
    conditions.push(`(g.name ILIKE $${n} OR b.qb_ref ILIKE $${n} OR g.email ILIKE $${n})`);
  }
  if (opts.checkInFrom) {
    params.push(opts.checkInFrom);
    conditions.push(`b.check_in >= $${params.length}`);
  }
  if (opts.checkInTo) {
    params.push(opts.checkInTo);
    conditions.push(`b.check_in <= $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  params.push(opts.limit ?? 50);
  params.push(opts.offset ?? 0);

  const { rows } = await pool.query<Booking>(
    `${SELECT_BOOKING} ${where} ${GROUP_BY}
     ORDER BY b.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

export interface CreateBookingInput {
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  guestIdNumber?: string;
  checkIn: string;
  checkOut: string;
  totalGuests: number;
  roomIds: string[];
  specialRequests?: string;
  internalNotes?: string;
}

export async function createBookingTx(input: CreateBookingInput): Promise<Booking> {
  const capacity = await getLodgeCapacity();

  // Validate nightly capacity ceiling
  const nightlyMap = await getNightlyGuestTotals(input.checkIn, input.checkOut);
  for (const [date, existing] of nightlyMap) {
    if (existing + input.totalGuests > capacity) {
      throw new Error(`Lodge is fully booked on ${date} (capacity ${capacity})`);
    }
  }

  // Check room conflicts
  const conflicts = await getRoomConflicts(input.roomIds, input.checkIn, input.checkOut);
  if (conflicts.length) {
    throw new Error(`Room conflict on selected dates`);
  }

  const guest = await findOrCreateGuest({
    name: input.guestName,
    email: input.guestEmail,
    phone: input.guestPhone,
    id_number: input.guestIdNumber,
  });

  const qbRef = await generateQBRef();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query<Booking>(
      `INSERT INTO bookings
         (guest_id, check_in, check_out, total_guests, qb_ref, special_requests, internal_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        guest.id,
        input.checkIn,
        input.checkOut,
        input.totalGuests,
        qbRef,
        input.specialRequests ?? null,
        input.internalNotes ?? null,
      ]
    );
    const booking = rows[0];

    for (const roomId of input.roomIds) {
      await client.query(
        "INSERT INTO booking_rooms (booking_id, room_id) VALUES ($1, $2)",
        [booking.id, roomId]
      );
    }

    await client.query("COMMIT");
    return (await getBookingById(booking.id))!;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateBooking(
  id: string,
  adminId: string,
  data: Partial<{
    checkIn: string;
    checkOut: string;
    totalGuests: number;
    roomIds: string[];
    specialRequests: string;
    internalNotes: string;
    paymentStatus: "reserved" | "paid";
    qbRef: string;
  }>
): Promise<Booking> {
  const current = await getBookingById(id);
  if (!current) throw new Error("Booking not found");

  const checkIn    = data.checkIn    ?? current.check_in;
  const checkOut   = data.checkOut   ?? current.check_out;
  const totalGuests= data.totalGuests ?? current.total_guests;
  const roomIds    = data.roomIds    ?? (current.room_ids ?? []);

  if (data.checkIn || data.checkOut || data.roomIds) {
    const conflicts = await getRoomConflicts(roomIds, checkIn, checkOut, id);
    if (conflicts.length) throw new Error("Room conflict on selected dates");

    const capacity = await getLodgeCapacity();
    const nightlyMap = await getNightlyGuestTotals(checkIn, checkOut, id);
    for (const [date, existing] of nightlyMap) {
      if (existing + totalGuests > capacity) {
        throw new Error(`Lodge is fully booked on ${date}`);
      }
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const setClauses: string[] = [];
    const params: unknown[] = [id];

    const addField = (col: string, val: unknown) => {
      params.push(val);
      setClauses.push(`${col} = $${params.length}`);
    };

    if (data.checkIn)        addField("check_in",        data.checkIn);
    if (data.checkOut)       addField("check_out",       data.checkOut);
    if (data.totalGuests)    addField("total_guests",    data.totalGuests);
    if (data.specialRequests !== undefined) addField("special_requests", data.specialRequests);
    if (data.internalNotes  !== undefined) addField("internal_notes",  data.internalNotes);
    if (data.paymentStatus)  addField("payment_status",  data.paymentStatus);
    if (data.qbRef !== undefined) addField("qb_ref", data.qbRef);

    addField("updated_at", "NOW()");
    addField("version", current.version + 1);

    if (setClauses.length) {
      await client.query(
        `UPDATE bookings SET ${setClauses.join(", ")} WHERE id = $1 AND version = $${params.indexOf(current.version + 1) + 1 - 1}`,
        params
      );
    }

    if (data.roomIds) {
      await client.query("DELETE FROM booking_rooms WHERE booking_id = $1", [id]);
      for (const roomId of data.roomIds) {
        await client.query(
          "INSERT INTO booking_rooms (booking_id, room_id) VALUES ($1, $2)",
          [id, roomId]
        );
      }
    }

    await client.query("COMMIT");
    return (await getBookingById(id))!;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function transitionStatus(
  id: string,
  from: BookingStatus[],
  to: BookingStatus,
  extra?: Record<string, unknown>
): Promise<Booking> {
  const setClauses = ["status = $3", "updated_at = NOW()", "version = version + 1"];
  const params: unknown[] = [id, from, to];

  if (extra) {
    for (const [col, val] of Object.entries(extra)) {
      params.push(val);
      setClauses.push(`${col} = $${params.length}`);
    }
  }

  const { rowCount } = await pool.query(
    `UPDATE bookings
     SET ${setClauses.join(", ")}
     WHERE id = $1 AND status = ANY($2::booking_status[])`,
    params
  );
  if (!rowCount) throw new Error(`Cannot transition booking to ${to}`);
  return (await getBookingById(id))!;
}

export async function confirmBooking(id: string): Promise<Booking> {
  return transitionStatus(id, ["PENDING_POP"], "CONFIRMED");
}

export async function cancelBooking(id: string): Promise<Booking> {
  return transitionStatus(id, ["PENDING_POP", "CONFIRMED"], "CANCELLED");
}

export async function checkInBooking(id: string): Promise<Booking> {
  return transitionStatus(id, ["CONFIRMED"], "CHECKED_IN", { checked_in_at: new Date() });
}

export async function checkOutBooking(id: string): Promise<Booking> {
  return transitionStatus(id, ["CHECKED_IN"], "CHECKED_OUT", { checked_out_at: new Date() });
}

export async function markNoShow(id: string): Promise<Booking> {
  return transitionStatus(id, ["CONFIRMED"], "NO_SHOW");
}

export async function attachProofOfPayment(
  bookingId: string,
  url: string,
  filename: string
): Promise<ProofOfPayment> {
  const { rows } = await pool.query<ProofOfPayment>(
    `INSERT INTO proofs_of_payment (booking_id, url, filename)
     VALUES ($1, $2, $3) RETURNING *`,
    [bookingId, url, filename]
  );
  return rows[0];
}

export async function getProofsForBooking(bookingId: string): Promise<ProofOfPayment[]> {
  const { rows } = await pool.query<ProofOfPayment>(
    "SELECT * FROM proofs_of_payment WHERE booking_id = $1 ORDER BY created_at",
    [bookingId]
  );
  return rows;
}
