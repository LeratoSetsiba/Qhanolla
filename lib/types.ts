export type BookingStatus =
  | "PENDING_POP"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentStatus = "reserved" | "paid";

export type WaitlistStatus = "WAITING" | "NOTIFIED" | "EXPIRED" | "BOOKED";

export interface Room {
  id: string;
  code: string;
  name: string;
  capacity: number;
  description: string | null;
  staff_notes: string | null;
  sort_order: number;
  in_service: boolean;
  maintenance_note: string | null;
  created_at: string;
}

export interface RoomPhoto {
  id: string;
  room_id: string;
  url: string;
  is_cover: boolean;
  created_at: string;
}

export interface Guest {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  id_number: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  guest_id: string;
  check_in: string;
  check_out: string;
  total_guests: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  qb_ref: string | null;
  special_requests: string | null;
  internal_notes: string | null;
  checked_in_at: string | null;
  checked_out_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
  // joined fields
  guest_name?: string;
  guest_email?: string | null;
  guest_phone?: string | null;
  room_ids?: string[];
  room_names?: string[];
}

export interface ProofOfPayment {
  id: string;
  booking_id: string;
  url: string;
  filename: string;
  created_at: string;
}

export interface WaitlistEntry {
  id: string;
  room_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  check_in: string;
  check_out: string;
  status: WaitlistStatus;
  created_at: string;
}

export interface AdminUser {
  id: string;
  username: string;
  display_name: string;
  created_at: string;
}

export interface ActivityEntry {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  details: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface Settings {
  lodge_capacity: number;
}

export interface OccupancyDay {
  date: string;
  total_guests: number;
  spots_left: number;
  bookings: { booking_id: string; room_id: string; room_name: string; guest_name: string; total_guests: number }[];
}
