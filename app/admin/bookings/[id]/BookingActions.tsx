"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Booking } from "@/lib/types";
import { performAction } from "./actions";

const ACTIONS: Partial<Record<Booking["status"], { label: string; action: string; variant: string }[]>> = {
  PENDING_POP: [
    { label: "Confirm booking", action: "confirm",  variant: "ok" },
    { label: "Cancel",          action: "cancel",   variant: "bad" },
  ],
  CONFIRMED: [
    { label: "Check in",   action: "check_in",  variant: "ok" },
    { label: "No show",    action: "no_show",   variant: "warn" },
    { label: "Cancel",     action: "cancel",    variant: "bad" },
  ],
  CHECKED_IN: [
    { label: "Check out",  action: "check_out", variant: "ok" },
  ],
};

export default function BookingActions({ booking }: { booking: Booking }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const available = ACTIONS[booking.status] ?? [];
  if (!available.length) return null;

  function doAction(action: string) {
    startTransition(async () => {
      await performAction(booking.id, action);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {available.map(({ label, action, variant }) => (
        <button
          key={action}
          onClick={() => doAction(action)}
          disabled={pending}
          className={`px-3 py-1.5 rounded text-sm font-medium disabled:opacity-60 transition-colors
            ${variant === "ok"   ? "bg-[var(--ok)]   text-white"
            : variant === "bad"  ? "bg-[var(--bad)]  text-white"
            : variant === "warn" ? "bg-[var(--warn)] text-white"
            : "bg-[var(--accent)] text-[var(--accent-fg)]"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
