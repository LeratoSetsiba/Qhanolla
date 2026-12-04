"use server";

import { requireAdmin } from "@/lib/auth";
import {
  confirmBooking,
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  markNoShow,
} from "@/lib/bookings";
import { logActivity } from "@/lib/activity";
import { sendBookingConfirmedEmail, sendBookingCancelledEmail } from "@/lib/email";
import { getBookingById } from "@/lib/bookings";

export async function performAction(bookingId: string, action: string) {
  const admin = await requireAdmin();

  let booking;
  switch (action) {
    case "confirm":
      booking = await confirmBooking(bookingId);
      await sendBookingConfirmedEmail(booking).catch(() => {});
      await logActivity(admin.id, "booking_confirmed", undefined, bookingId);
      break;
    case "cancel":
      booking = await cancelBooking(bookingId);
      await sendBookingCancelledEmail(booking).catch(() => {});
      await logActivity(admin.id, "booking_cancelled", undefined, bookingId);
      break;
    case "check_in":
      await checkInBooking(bookingId);
      await logActivity(admin.id, "booking_checked_in", undefined, bookingId);
      break;
    case "check_out":
      await checkOutBooking(bookingId);
      await logActivity(admin.id, "booking_checked_out", undefined, bookingId);
      break;
    case "no_show":
      await markNoShow(bookingId);
      await logActivity(admin.id, "booking_no_show", undefined, bookingId);
      break;
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
