import type { Metadata } from "next";
import Link from "next/link";
import { queryBookings } from "@/lib/bookings";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";
import type { BookingStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bookings" };

const ALL_STATUSES: BookingStatus[] = [
  "PENDING_POP", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW",
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = ALL_STATUSES.includes(sp.status as BookingStatus)
    ? (sp.status as BookingStatus)
    : undefined;
  const page = Math.max(0, parseInt(sp.page ?? "0", 10));
  const limit = 25;

  const bookings = await queryBookings({
    status,
    search: sp.q,
    limit,
    offset: page * limit,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Bookings</h1>
        <Link
          href="/admin/bookings/new"
          className="px-3 py-1.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-sm"
        >
          + New booking
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Link
          href="/admin/bookings"
          className={`px-3 py-1 rounded text-sm border ${!status ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)]"}`}
        >
          All
        </Link>
        {ALL_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/bookings?status=${s}`}
            className={`px-3 py-1 rounded text-sm border ${status === s ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)]"}`}
          >
            {BOOKING_STATUS_LABELS[s]}
          </Link>
        ))}
      </div>

      {!bookings.length ? (
        <p className="text-[var(--muted)] text-sm">No bookings found.</p>
      ) : (
        <div className="space-y-2">
          {bookings.map((b) => (
            <Link
              key={b.id}
              href={`/admin/bookings/${b.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[var(--accent)] transition-colors"
            >
              <div>
                <span className="font-medium">{b.guest_name}</span>
                {b.qb_ref && (
                  <span className="ml-2 text-xs text-[var(--muted)]">{b.qb_ref}</span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
                <span>{b.check_in} → {b.check_out}</span>
                <span className="hidden sm:inline">{(b.room_names ?? []).join(", ")}</span>
                <span
                  className={`text-xs font-medium ${
                    b.status === "CONFIRMED"   ? "text-[var(--ok)]"
                    : b.status === "CHECKED_IN" ? "text-[var(--accent)]"
                    : b.status === "CANCELLED"  ? "text-[var(--bad)]"
                    : ""
                  }`}
                >
                  {BOOKING_STATUS_LABELS[b.status]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
