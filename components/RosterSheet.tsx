"use client";

import { useState } from "react";
import type { Booking, Room } from "@/lib/types";
import { formatFriendlyDate, addDaysISO } from "@/lib/dates";

interface Props {
  date: string;
  bookings: Booking[];
  rooms: Room[];
}

export default function RosterSheet({ date, bookings, rooms }: Props) {
  const [printOpen, setPrintOpen] = useState(false);

  const staying = bookings.filter((b) => b.check_in <= date && b.check_out > date);
  const arrivals = bookings.filter((b) => b.check_in === date);
  const departures = bookings.filter((b) => b.check_out === addDaysISO(date, 0) && b.check_out === date);
  const nextDate = addDaysISO(date, 1);
  const checkouts = bookings.filter((b) => b.check_out === nextDate);

  const totalHeads = staying.reduce((s, b) => s + b.total_guests, 0);

  function openPrint() {
    setPrintOpen(true);
    setTimeout(() => {
      window.print();
      setPrintOpen(false);
    }, 150);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">{formatFriendlyDate(date)}</h2>
        <button
          onClick={openPrint}
          className="px-3 py-1.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-sm"
        >
          Print roster
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "In residence", value: staying.length },
          { label: "Total guests", value: totalHeads },
          { label: "Arrivals",     value: arrivals.length },
          { label: "Departures",   value: checkouts.length },
        ].map(({ label, value }) => (
          <div key={label} className="rounded border border-[var(--border)] p-3 bg-[var(--surface)]">
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-xs text-[var(--muted)]">{label}</div>
          </div>
        ))}
      </div>

      {/* Staying */}
      <section className="mb-6">
        <h3 className="text-sm font-semibold mb-2 text-[var(--muted)] uppercase tracking-wide">In residence</h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-[var(--muted)] text-xs border-b border-[var(--border)]">
              <th className="pb-1 pr-3">Guest</th>
              <th className="pb-1 pr-3">Rooms</th>
              <th className="pb-1 pr-3">Guests</th>
              <th className="pb-1">Check-out</th>
            </tr>
          </thead>
          <tbody>
            {staying.map((b) => (
              <tr key={b.id} className="border-b border-[var(--border)]">
                <td className="py-2 pr-3 font-medium">{b.guest_name}</td>
                <td className="py-2 pr-3 text-[var(--muted)]">{(b.room_names ?? []).join(", ")}</td>
                <td className="py-2 pr-3">{b.total_guests}</td>
                <td className="py-2 text-[var(--muted)]">{b.check_out}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Arrivals */}
      {arrivals.length > 0 && (
        <section className="mb-6">
          <h3 className="text-sm font-semibold mb-2 text-[var(--ok)] uppercase tracking-wide">Arrivals today</h3>
          <table className="w-full text-sm border-collapse">
            <tbody>
              {arrivals.map((b) => (
                <tr key={b.id} className="border-b border-[var(--border)]">
                  <td className="py-2 pr-3 font-medium">{b.guest_name}</td>
                  <td className="py-2 pr-3 text-[var(--muted)]">{(b.room_names ?? []).join(", ")}</td>
                  <td className="py-2">{b.total_guests} guests</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Departures */}
      {checkouts.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold mb-2 text-[var(--warn)] uppercase tracking-wide">Departures tomorrow</h3>
          <table className="w-full text-sm border-collapse">
            <tbody>
              {checkouts.map((b) => (
                <tr key={b.id} className="border-b border-[var(--border)]">
                  <td className="py-2 pr-3 font-medium">{b.guest_name}</td>
                  <td className="py-2 pr-3 text-[var(--muted)]">{(b.room_names ?? []).join(", ")}</td>
                  <td className="py-2">{b.total_guests} guests</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
