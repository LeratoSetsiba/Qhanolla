"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bookRoom } from "./actions";

export default function BookPage() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await bookRoom(fd);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.push(`/confirmation/${result.qbRef}`);
      }
    });
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Book your stay</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Full name *</label>
          <input name="guestName" required className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input name="guestEmail" type="email" className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone *</label>
          <input name="guestPhone" required className="input w-full" />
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
          <label className="block text-sm font-medium mb-1">Number of guests *</label>
          <input name="totalGuests" type="number" min="1" defaultValue="1" required className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Special requests</label>
          <textarea name="specialRequests" rows={3} className="input w-full resize-none" />
        </div>

        {error && (
          <p className="text-sm text-[var(--bad)] bg-[var(--bad)]/10 rounded p-2">{error}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full py-2.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] font-medium disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Request booking"}
        </button>
      </form>

      <style>{`
        .input {
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--fg);
          border-radius: 6px;
          padding: 8px 10px;
          font-size: 14px;
        }
        .input:focus {
          outline: 2px solid var(--accent);
          outline-offset: 1px;
        }
      `}</style>
    </div>
  );
}
