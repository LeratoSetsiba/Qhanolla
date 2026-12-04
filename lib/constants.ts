import type { BookingStatus } from "./types";

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "PENDING_POP",
  "CONFIRMED",
  "CHECKED_IN",
];

export const TERMINAL_BOOKING_STATUSES: BookingStatus[] = [
  "CHECKED_OUT",
  "CANCELLED",
  "NO_SHOW",
];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING_POP:  "Pending payment",
  CONFIRMED:    "Confirmed",
  CHECKED_IN:   "Checked in",
  CHECKED_OUT:  "Checked out",
  CANCELLED:    "Cancelled",
  NO_SHOW:      "No show",
};

export const ACTIVITY_LABELS: Record<string, string> = {
  booking_created:   "Booking created",
  booking_confirmed: "Booking confirmed",
  booking_cancelled: "Booking cancelled",
  booking_updated:   "Booking updated",
  booking_checked_in:  "Checked in",
  booking_checked_out: "Checked out",
  booking_no_show:   "No show recorded",
  pop_attached:      "Proof of payment uploaded",
  payment_changed:   "Payment status changed",
  room_created:      "Room created",
  room_edited:       "Room edited",
  room_photo_added:  "Room photo added",
  room_photo_removed:"Room photo removed",
  cover_changed:     "Cover photo changed",
  admin_created:     "Admin user created",
};

export const SESSION_COOKIE = "qhanolla_session";
export const SESSION_TTL_DAYS = 7;
