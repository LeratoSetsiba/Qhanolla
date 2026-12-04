import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import type { Booking } from "@/lib/types";
import UploadPopForm from "./UploadPopForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking confirmation" };

async function getBookingByRef(qbRef: string): Promise<Booking | null> {
  const { rows } = await pool.query<Booking>(
    `SELECT b.*, g.name AS guest_name, g.email AS guest_email,
            ARRAY_AGG(r.name)::text[] AS room_names
     FROM bookings b
     JOIN guests g ON g.id = b.guest_id
     LEFT JOIN booking_rooms br ON br.booking_id = b.id
     LEFT JOIN rooms r ON r.id = br.room_id
     WHERE b.qb_ref = $1
     GROUP BY b.id, g.name, g.email`,
    [qbRef]
  );
  return rows[0] ?? null;
}

export default async function ConfirmationPage({ params }: { params: Promise<{ qbRef: string }> }) {
  const { qbRef } = await params;
  const booking = await getBookingByRef(qbRef);
  if (!booking) notFound();

  return (
    <div className="max-w-lg">
      <div className="mb-6 p-4 rounded-lg bg-[var(--ok)]/10 border border-[var(--ok)]/30">
        <h1 className="text-xl font-bold text-[var(--ok)] mb-1">Booking received!</h1>
        <p className="text-sm text-[var(--muted)]">Reference: <strong>{booking.qb_ref}</strong></p>
      </div>

      <table className="w-full text-sm mb-6">
        <tbody>
          {[
            ["Guest",     booking.guest_name],
            ["Check-in",  booking.check_in],
            ["Check-out", booking.check_out],
            ["Rooms",     (booking.room_names ?? []).join(", ")],
            ["Guests",    String(booking.total_guests)],
            ["Status",    booking.status],
          ].map(([label, value]) => (
            <tr key={label} className="border-b border-[var(--border)]">
              <td className="py-2 pr-4 text-[var(--muted)] font-medium w-28">{label}</td>
              <td className="py-2">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {booking.status === "PENDING_POP" && (
        <div>
          <h2 className="font-semibold mb-3">Upload proof of payment</h2>
          <UploadPopForm bookingId={booking.id} />
        </div>
      )}
    </div>
  );
}
