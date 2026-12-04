import type { Metadata } from "next";
import { queryBookings } from "@/lib/bookings";
import { getAllRooms } from "@/lib/rooms";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/constants";
import { todayISO, addDaysISO } from "@/lib/dates";
import RosterSheet from "@/components/RosterSheet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Daily roster" };

export default async function RosterPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const sp = await searchParams;
  const date = sp.date ?? todayISO();

  const [rooms, bookings] = await Promise.all([
    getAllRooms(),
    queryBookings({
      status: ACTIVE_BOOKING_STATUSES,
      checkInFrom: addDaysISO(date, -30),
      checkInTo: addDaysISO(date, 1),
      limit: 200,
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Daily roster</h1>
      <RosterSheet date={date} bookings={bookings} rooms={rooms} />
    </div>
  );
}
