import type { Booking, Room } from './types';
import { nightsBetween } from './dates';

export interface OverlapResult {
  clash: Booking | null;
}

/** Half-open interval overlap: checkout on the same day as check-in is allowed. */
export function datesOverlap(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && aOut > bIn;
}

export function findRoomClash(
  rooms: string[],
  checkIn: string,
  checkOut: string,
  confirmed: Booking[],
  excludeId?: string
): Booking | null {
  for (const b of confirmed) {
    if (excludeId && b.id === excludeId) continue;
    if (!datesOverlap(checkIn, checkOut, b.check_in, b.check_out)) continue;
    for (const rid of b.room_ids) {
      if (rooms.includes(rid)) return b;
    }
  }
  return null;
}

/** Night-by-night confirmed guest totals across [checkIn, checkOut). */
export function nightlyTotals(
  checkIn: string,
  checkOut: string,
  confirmed: Booking[],
  excludeId?: string
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const n of nightsBetween(checkIn, checkOut)) totals[n] = 0;
  for (const b of confirmed) {
    if (excludeId && b.id === excludeId) continue;
    for (const n of nightsBetween(b.check_in, b.check_out)) {
      if (n in totals) totals[n] += b.total_guests;
    }
  }
  return totals;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  clash?: Booking | null;
}

/**
 * The 3 strict validation rules for confirming, editing, or promoting:
 * 1. Bed capacity of selected rooms >= total guests.
 * 2. No room/date overlap with an existing confirmed booking.
 * 3. Nightly lodge-wide ceiling not exceeded on any night.
 */
export function validateBooking(params: {
  roomIds: string[];
  rooms: Room[];
  totalGuests: number;
  checkIn: string;
  checkOut: string;
  confirmed: Booking[];
  capacity: number;
  excludeId?: string;
}): ValidationResult {
  const { roomIds, rooms, totalGuests, checkIn, checkOut, confirmed, capacity, excludeId } = params;

  if (!roomIds.length) {
    return { ok: false, error: 'Please pick at least one room for this booking.' };
  }
  if (!(checkOut > checkIn)) {
    return { ok: false, error: 'The check-out date must be after the check-in date.' };
  }
  if (totalGuests < 1) {
    return { ok: false, error: 'Please enter how many guests are staying (at least 1).' };
  }

  const selectedCapacity = rooms
    .filter((r) => roomIds.includes(r.id))
    .reduce((sum, r) => sum + r.capacity, 0);
  if (selectedCapacity < totalGuests) {
    return {
      ok: false,
      error: `The rooms you picked only have ${selectedCapacity} bed${selectedCapacity === 1 ? '' : 's'}, but you need beds for ${totalGuests} guest${totalGuests === 1 ? '' : 's'}. Please pick more or bigger rooms.`,
    };
  }

  const clash = findRoomClash(roomIds, checkIn, checkOut, confirmed, excludeId);
  if (clash) {
    return {
      ok: false,
      clash,
      error: `Room clash: ${clash.guest_name} already has a booking from ${clash.check_in} to ${clash.check_out} that uses one of these rooms. Please pick a different room or change the dates.`,
    };
  }

  const totals = nightlyTotals(checkIn, checkOut, confirmed, excludeId);
  for (const [night, used] of Object.entries(totals)) {
    const spotsLeft = capacity - used;
    if (totalGuests > spotsLeft) {
      return {
        ok: false,
        error: `The lodge is full on the night of ${night}: only ${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left, but this booking needs ${totalGuests}. The lodge-wide limit is ${capacity} guests per night. Please add this group to the Waiting List instead.`,
      };
    }
  }

  return { ok: true, clash: null };
}
