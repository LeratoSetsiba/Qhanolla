"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Room } from "@/lib/types";
import { createBooking } from "./actions";

export default function NewBookingForm({ rooms }: { rooms: Room[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);

  function toggleRoom(id: string) {
    setSelectedRooms((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!selectedRooms.length) {
      setError("Select at least one room.");
      return;
    }
    const fd = new FormData(e.currentTarget);
    for (const id of selectedRooms) fd.append("roomIds", id);

    startTransition(async () => {
      const result = await createBooking(fd);
      if (!result.ok) setError(result.error);
      else router.push(`/admin/bookings/${result.bookingId}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Guest name *</label>
        <input name="guestName" required className="input w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input name="guestEmail" type="email" className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input name="guestPhone" className="input w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Check-in *</label>
          <input name="checkIn" type="date" required className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Check-out *</label>
          <input name="checkOut" type="date" required className="input w-full" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Total guests *</label>
        <input name="totalGuests" type="number" min="1" defaultValue="1" required className="input w-full" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-2">Rooms *</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {rooms.map((room) => (
            <label
              key={room.id}
              className={`flex items-center gap-2 rounded border p-2 cursor-pointer text-sm ${
                selectedRooms.includes(room.id)
                  ? "border-[var(--accent)] bg-[var(--accent)]/10"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <input
                type="checkbox"
                checked={selectedRooms.includes(room.id)}
                onChange={() => toggleRoom(room.id)}
                className="sr-only"
              />
              <span className="text-xs text-[var(--muted)]">{room.code}</span>
              {room.name}
            </label>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">QB Ref</label>
        <input name="qbRef" placeholder="auto-generated if blank" className="input w-full" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Internal notes</label>
        <textarea name="internalNotes" rows={2} className="input w-full resize-none" />
      </div>

      {error && <p className="text-sm text-[var(--bad)]">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full py-2.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] font-medium disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create booking"}
      </button>

      <style>{`
        .input { border: 1px solid var(--border); background: var(--surface); color: var(--fg);
                 border-radius: 6px; padding: 8px 10px; font-size: 14px; }
        .input:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
      `}</style>
    </form>
  );
}
