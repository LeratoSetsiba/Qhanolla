"use client";

import { useState, useTransition } from "react";
import { uploadPop } from "./actions";

export default function UploadPopForm({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("bookingId", bookingId);

    startTransition(async () => {
      const result = await uploadPop(fd);
      if (!result.ok) setError(result.error);
      else setDone(true);
    });
  }

  if (done) {
    return (
      <p className="text-sm text-[var(--ok)] bg-[var(--ok)]/10 rounded p-3">
        Proof of payment uploaded. We will confirm your booking shortly.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        name="file"
        type="file"
        required
        accept="image/*,.pdf"
        className="block w-full text-sm text-[var(--fg)]"
      />
      {error && <p className="text-sm text-[var(--bad)]">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="px-4 py-2 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-sm disabled:opacity-60"
      >
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
