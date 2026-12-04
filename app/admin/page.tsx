import type { Metadata } from "next";
import Link from "next/link";
import { queryBookings } from "@/lib/bookings";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";
import { todayISO, addDaysISO } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const today = todayISO();
  const [pending, confirmed, checkedIn, arriving, departing] = await Promise.all([
    queryBookings({ status: "PENDING_POP", limit: 5 }),
    queryBookings({ status: "CONFIRMED", limit: 5 }),
    queryBookings({ status: "CHECKED_IN", limit: 10 }),
    queryBookings({ status: "CONFIRMED", checkInFrom: today, checkInTo: today }),
    queryBookings({ status: "CHECKED_IN", checkInTo: addDaysISO(today, 1) }),
  ]);

  const stats = [
    { label: "Pending payment", value: pending.length, href: "/admin/bookings?status=PENDING_POP", color: "text-[var(--warn)]" },
    { label: "Confirmed",       value: confirmed.length, href: "/admin/bookings?status=CONFIRMED", color: "text-[var(--ok)]" },
    { label: "Checked in",      value: checkedIn.length, href: "/admin/bookings?status=CHECKED_IN", color: "text-[var(--accent)]" },
    { label: "Arriving today",  value: arriving.length, href: `/admin/roster`, color: "text-[var(--fg)]" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, href, color }) => (
          <Link
            key={label}
            href={href}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition-colors"
          >
            <div className={`text-3xl font-bold ${color}`}>{value}</div>
            <div className="text-xs text-[var(--muted)] mt-1">{label}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <h2 className="font-semibold mb-3">Awaiting confirmation</h2>
          <BookingList bookings={pending} emptyText="No pending bookings" />
        </div>
        <div>
          <h2 className="font-semibold mb-3">Currently checked in</h2>
          <BookingList bookings={checkedIn} emptyText="Nobody checked in" />
        </div>
      </div>
    </div>
  );
}

function BookingList({
  bookings,
  emptyText,
}: {
  bookings: Awaited<ReturnType<typeof queryBookings>>;
  emptyText: string;
}) {
  if (!bookings.length) {
    return <p className="text-sm text-[var(--muted)]">{emptyText}</p>;
  }
  return (
    <ul className="space-y-2">
      {bookings.map((b) => (
        <li key={b.id}>
          <Link
            href={`/admin/bookings/${b.id}`}
            className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[var(--accent)] transition-colors text-sm"
          >
            <span className="font-medium">{b.guest_name}</span>
            <span className="text-[var(--muted)]">
              {b.check_in} → {b.check_out}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
