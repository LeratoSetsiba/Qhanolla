import type { Metadata } from "next";
import { getAllRooms } from "@/lib/rooms";
import { getOccupancy, getLodgeCapacity } from "@/lib/availability";
import OccupancyGrid from "@/components/OccupancyGrid";
import { todayISO, addDaysISO } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Occupancy" };

export default async function OccupancyPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; days?: string }>;
}) {
  const sp = await searchParams;
  const start = sp.start ?? todayISO();
  const daysCount = Math.min(30, Math.max(7, parseInt(sp.days ?? "14", 10)));
  const end = addDaysISO(start, daysCount);

  const [rooms, occupancy, capacity] = await Promise.all([
    getAllRooms(),
    getOccupancy(start, end),
    getLodgeCapacity(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Occupancy grid</h1>
      <OccupancyGrid
        rooms={rooms.filter((r) => r.in_service)}
        days={occupancy}
        capacity={capacity}
      />
    </div>
  );
}
