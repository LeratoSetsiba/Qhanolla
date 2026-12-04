"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Room } from "@/lib/types";
import { updateRoomAction } from "./actions";

export default function RoomEditForm({ room }: { room: Room }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateRoomAction(room.id, fd);
      if (!result.ok) setError(result.error);
      else { setSaved(true); router.refresh(); }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Code</label>
          <input name="code" defaultValue={room.code} required className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Capacity</label>
          <input name="capacity" type="number" min="1" defaultValue={room.capacity} required className="input w-full" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Name</label>
        <input name="name" defaultValue={room.name} required className="input w-full" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description (public)</label>
        <textarea name="description" rows={2} defaultValue={room.description ?? ""} className="input w-full resize-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Staff notes (private)</label>
        <textarea name="staff_notes" rows={2} defaultValue={room.staff_notes ?? ""} className="input w-full resize-none" />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="px-4 py-2 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-medium disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {saved && <span className="text-sm text-[var(--ok)]">Saved</span>}
        {error && <span className="text-sm text-[var(--bad)]">{error}</span>}
      </div>
      <style>{`
        .input { border: 1px solid var(--border); background: var(--surface); color: var(--fg);
                 border-radius: 6px; padding: 8px 10px; font-size: 14px; }
        .input:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
      `}</style>
    </form>
  );
}
