import type { Metadata } from "next";
import Link from "next/link";
import { listRoomsWithCover } from "@/lib/rooms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Qhanolla Lodge" };

export default async function HomePage() {
  const rooms = await listRoomsWithCover();
  const available = rooms.filter((r) => r.in_service);

  return (
    <div>
      <section className="mb-10">
        <h1 className="text-3xl font-bold mb-2">Welcome to Qhanolla Lodge</h1>
        <p className="text-[var(--muted)] mb-6">
          Nestled in the highlands of Lesotho. Book your stay below.
        </p>
        <Link
          href="/book"
          className="inline-block px-5 py-2.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] font-medium hover:opacity-90 transition-opacity"
        >
          Book a room
        </Link>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Our rooms</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {available.map((room) => (
            <div
              key={room.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            >
              {room.cover_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={room.cover_url}
                  alt={room.name}
                  className="w-full h-40 object-cover"
                />
              )}
              <div className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold">{room.name}</h3>
                  <span className="text-xs text-[var(--muted)]">
                    Up to {room.capacity} guests
                  </span>
                </div>
                {room.description && (
                  <p className="text-sm text-[var(--muted)]">{room.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
