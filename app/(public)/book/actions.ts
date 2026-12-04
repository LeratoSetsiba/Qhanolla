"use server";

import { createBookingTx } from "@/lib/bookings";
import { getAvailableRooms } from "@/lib/availability";
import { sendBookingReservedEmail } from "@/lib/email";

export async function bookRoom(
  fd: FormData
): Promise<{ ok: true; qbRef: string } | { ok: false; error: string }> {
  const guestName  = String(fd.get("guestName") ?? "").trim();
  const guestEmail = String(fd.get("guestEmail") ?? "").trim() || undefined;
  const guestPhone = String(fd.get("guestPhone") ?? "").trim() || undefined;
  const checkIn    = String(fd.get("checkIn") ?? "");
  const checkOut   = String(fd.get("checkOut") ?? "");
  const totalGuests= parseInt(String(fd.get("totalGuests") ?? "1"), 10);
  const specialRequests = String(fd.get("specialRequests") ?? "").trim() || undefined;

  if (!guestName || !checkIn || !checkOut || checkIn >= checkOut) {
    return { ok: false, error: "Please fill in all required fields with valid dates." };
  }
  if (!guestPhone) return { ok: false, error: "Phone number is required." };
  if (isNaN(totalGuests) || totalGuests < 1) return { ok: false, error: "Invalid guest count." };

  const available = await getAvailableRooms(checkIn, checkOut);
  if (!available.length) {
    return { ok: false, error: "No rooms are available for those dates. Please try different dates." };
  }

  // Auto-assign: pick first available room(s) that fit totalGuests
  const selected: string[] = [];
  let remaining = totalGuests;
  for (const room of available) {
    if (remaining <= 0) break;
    selected.push(room.id);
    remaining -= room.capacity;
  }

  try {
    const booking = await createBookingTx({
      guestName,
      guestEmail,
      guestPhone,
      checkIn,
      checkOut,
      totalGuests,
      roomIds: selected,
      specialRequests,
    });

    await sendBookingReservedEmail(booking).catch(() => {});

    return { ok: true, qbRef: booking.qb_ref! };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not create booking.";
    return { ok: false, error: msg };
  }
}
