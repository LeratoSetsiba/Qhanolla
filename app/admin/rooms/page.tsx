import type { Metadata } from "next";
import Link from "next/link";
import { listRoomsWithCover } from "@/lib/rooms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rooms" };

export default async function RoomsPage() {
  const rooms = await listRoomsWithCover();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Rooms</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/admin/rooms/${room.id}`}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden hover:border-[var(--accent)] transition-colors"
          >
            {room.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={room.cover_url} alt={room.name} className="w-full h-32 object-cover" />
            )}
            <div className="p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{room.name}</span>
                <span className="text-xs text-[var(--muted)]">{room.code}</span>
              </div>
              <div className="text-xs text-[var(--muted)] mt-0.5">
                Capacity: {room.capacity}
                {!room.in_service && (
                  <span className="ml-2 text-[var(--warn)]">Out of service</span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
