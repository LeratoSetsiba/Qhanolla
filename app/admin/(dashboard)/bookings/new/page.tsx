import type { Metadata } from "next";
import Link from "next/link";
import { getAllRooms } from "@/lib/rooms";
import NewBookingForm from "./NewBookingForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New booking" };

export default async function NewBookingPage() {
  const rooms = await getAllRooms();
  const available = rooms.filter((r) => r.in_service);

  return (
    <div className="max-w-lg">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/bookings" className="text-sm text-[var(--muted)] hover:text-[var(--fg)]">
          ← Bookings
        </Link>
        <h1 className="text-xl font-bold">New booking</h1>
      </div>
      <NewBookingForm rooms={available} />
    </div>
  );
}
