"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { login } from "./actions";

export default function LoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await login(fd);
      if (!result.ok) setError(result.error);
      else router.push("/admin");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Username</label>
        <input name="username" required autoComplete="username" className="input w-full" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Password</label>
        <input name="password" type="password" required autoComplete="current-password" className="input w-full" />
      </div>
      {error && (
        <p className="text-sm text-[var(--bad)] bg-[var(--bad)]/10 rounded p-2">{error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full py-2.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] font-medium disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <style>{`
        .input { border: 1px solid var(--border); background: var(--surface); color: var(--fg);
                 border-radius: 6px; padding: 8px 10px; font-size: 14px; width: 100%; }
        .input:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
      `}</style>
    </form>
  );
}
