export type PaymentStatus = 'reserved' | 'paid';
export type BookingStatus = 'confirmed' | 'waiting' | 'completed';

export interface Room {
  id: string;
  code: string;
  name: string;
  capacity: number;
  description: string;
  staff_notes: string;
  sort_order: number;
}

export interface Booking {
  id: string;
  guest_name: string;
  phone: string;
  total_guests: number;
  check_in: string;
  check_out: string;
  payment_status: PaymentStatus;
  qb_ref: string;
  status: BookingStatus;
  room_ids: string[];
  checked_in_at: string | null;
  checked_out_at: string | null;
  created_at: string;
}

export type BookingInput = Omit<Booking, 'id' | 'created_at' | 'checked_in_at' | 'checked_out_at'> & {
  status: BookingStatus;
};

export interface Settings {
  front_desk_pin: string;
  lodge_capacity: number;
}

export interface BackupPayload {
  app: string;
  exported_at: string;
  rooms: Room[];
  bookings: Booking[];
  settings: Settings;
}
