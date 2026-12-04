"use server";

import { requireAdmin } from "@/lib/auth";
import { createBookingTx } from "@/lib/bookings";
import { logActivity } from "@/lib/activity";
import { sendBookingReservedEmail } from "@/lib/email";

export async function createBooking(
  fd: FormData
): Promise<{ ok: true; bookingId: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();

  const guestName   = String(fd.get("guestName") ?? "").trim();
  const guestEmail  = String(fd.get("guestEmail") ?? "").trim() || undefined;
  const guestPhone  = String(fd.get("guestPhone") ?? "").trim() || undefined;
  const checkIn     = String(fd.get("checkIn") ?? "");
  const checkOut    = String(fd.get("checkOut") ?? "");
  const totalGuests = parseInt(String(fd.get("totalGuests") ?? "1"), 10);
  const roomIds     = fd.getAll("roomIds").map(String);
  const internalNotes = String(fd.get("internalNotes") ?? "").trim() || undefined;

  if (!guestName || !checkIn || !checkOut || checkIn >= checkOut) {
    return { ok: false, error: "Missing required fields." };
  }
  if (!roomIds.length) return { ok: false, error: "Select at least one room." };

  try {
    const booking = await createBookingTx({
      guestName,
      guestEmail,
      guestPhone,
      checkIn,
      checkOut,
      totalGuests,
      roomIds,
      internalNotes,
    });

    await logActivity(admin.id, "booking_created", `${booking.qb_ref}`, booking.id);
    await sendBookingReservedEmail(booking).catch(() => {});

    return { ok: true, bookingId: booking.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not create booking." };
  }
}
