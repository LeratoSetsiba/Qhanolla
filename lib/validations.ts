import { z } from "zod";

export const BookingFormSchema = z.object({
  guestName:       z.string().min(2).max(200),
  guestEmail:      z.string().email().optional().or(z.literal("")),
  guestPhone:      z.string().min(7).max(30).optional().or(z.literal("")),
  guestIdNumber:   z.string().optional(),
  checkIn:         z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  totalGuests:     z.coerce.number().int().min(1).max(200),
  roomIds:         z.array(z.string().uuid()).min(1),
  specialRequests: z.string().max(2000).optional(),
  internalNotes:   z.string().max(2000).optional(),
});

export const LoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const RoomSchema = z.object({
  code:        z.string().min(1).max(10),
  name:        z.string().min(1).max(200),
  capacity:    z.coerce.number().int().min(1),
  description: z.string().max(2000).optional(),
  staff_notes: z.string().max(2000).optional(),
  sort_order:  z.coerce.number().int().min(0).optional(),
});
