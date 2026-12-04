import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBookingById, getProofsForBooking } from "@/lib/bookings";
import { getActivityForEntity } from "@/lib/activity";
import { BOOKING_STATUS_LABELS, ACTIVITY_LABELS } from "@/lib/constants";
import { formatFriendlyDate } from "@/lib/dates";
import BookingActions from "./BookingActions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking" };

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [booking, proofs, log] = await Promise.all([
    getBookingById(id),
    getProofsForBooking(id),
    getActivityForEntity(id),
  ]);
  if (!booking) notFound();

  const rows = [
    ["Ref",          booking.qb_ref ?? "—"],
    ["Guest",        booking.guest_name ?? ""],
    ["Email",        booking.guest_email ?? "—"],
    ["Phone",        booking.guest_phone ?? "—"],
    ["Check-in",     formatFriendlyDate(booking.check_in)],
    ["Check-out",    formatFriendlyDate(booking.check_out)],
    ["Rooms",        (booking.room_names ?? []).join(", ")],
    ["Total guests", String(booking.total_guests)],
    ["Payment",      booking.payment_status],
    ["Status",       BOOKING_STATUS_LABELS[booking.status]],
    ["Special req.", booking.special_requests ?? "—"],
    ["Internal note",booking.internal_notes ?? "—"],
  ];

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/bookings" className="text-sm text-[var(--muted)] hover:text-[var(--fg)]">
          ← Bookings
        </Link>
        <h1 className="text-xl font-bold">Booking {booking.qb_ref}</h1>
      </div>

      <table className="w-full text-sm mb-6">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-b border-[var(--border)]">
              <td className="py-2 pr-4 text-[var(--muted)] font-medium w-32">{label}</td>
              <td className="py-2">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <BookingActions booking={booking} />

      {proofs.length > 0 && (
        <div className="mt-6">
          <h2 className="font-semibold mb-2 text-sm">Proofs of payment</h2>
          <ul className="space-y-1">
            {proofs.map((p) => (
              <li key={p.id}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[var(--accent)] hover:underline"
                >
                  {p.filename}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {log.length > 0 && (
        <div className="mt-6">
          <h2 className="font-semibold mb-2 text-sm">Activity</h2>
          <ul className="space-y-1 text-xs text-[var(--muted)]">
            {log.map((e) => (
              <li key={e.id} className="flex gap-2">
                <span className="shrink-0">{new Date(e.created_at).toLocaleString()}</span>
                <span className="font-medium text-[var(--fg)]">
                  {ACTIVITY_LABELS[e.action] ?? e.action}
                </span>
                {e.details && <span>{e.details}</span>}
                <span className="ml-auto shrink-0">by {e.admin_name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
