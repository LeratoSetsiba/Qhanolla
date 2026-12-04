import { addDays, format, parseISO, differenceInCalendarDays } from "date-fns";

export function toISO(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function addDaysISO(iso: string, n: number): string {
  return toISO(addDays(parseISO(iso), n));
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn));
}

export function formatFriendlyDate(iso: string): string {
  return format(parseISO(iso), "EEE d MMM yyyy");
}

export function formatShortDate(iso: string): string {
  return format(parseISO(iso), "d MMM");
}

/** Returns an array of ISO date strings for every night of the range (check-in inclusive, check-out exclusive). */
export function nightsInRange(checkIn: string, checkOut: string): string[] {
  const nights: string[] = [];
  let cur = checkIn;
  while (cur < checkOut) {
    nights.push(cur);
    cur = addDaysISO(cur, 1);
  }
  return nights;
}

export function todayISO(): string {
  return toISO(new Date());
}
