"use client";

import { useState } from "react";
import type { OccupancyDay, Room } from "@/lib/types";
import { formatShortDate } from "@/lib/dates";

interface Props {
  rooms: Room[];
  days: OccupancyDay[];
  capacity: number;
}

export default function OccupancyGrid({ rooms, days, capacity }: Props) {
  function cellFor(room: Room, date: string) {
    const day = days.find((d) => d.date === date);
    return day?.bookings.find((b) => b.room_id === room.id) ?? null;
  }

  function cellColor(room: Room, date: string): string {
    const b = cellFor(room, date);
    if (!b) return "bg-[var(--ok)] opacity-30";
    const day = days.find((d) => d.date === date)!;
    if (day.spots_left === 0) return "bg-[var(--bad)] opacity-80";
    if (day.spots_left < 10) return "bg-[var(--warn)] opacity-70";
    return "bg-[var(--ok)] opacity-70";
  }

  return (
    <div className="overflow-x-auto">
      <table className="text-xs border-collapse min-w-full">
        <thead>
          <tr>
            <th className="sticky left-0 bg-[var(--surface)] p-2 text-left font-medium text-[var(--muted)] border border-[var(--border)] min-w-24">
              Room
            </th>
            {days.map((d) => (
              <th
                key={d.date}
                className="p-1 text-center font-normal text-[var(--muted)] border border-[var(--border)] min-w-14 whitespace-nowrap"
              >
                {formatShortDate(d.date)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => (
            <tr key={room.id}>
              <td className="sticky left-0 bg-[var(--surface)] p-2 font-medium border border-[var(--border)] whitespace-nowrap">
                <span className="text-[var(--muted)] mr-1">{room.code}</span>
                {room.name}
              </td>
              {days.map((d) => {
                const booking = cellFor(room, d.date);
                return (
                  <td
                    key={d.date}
                    className={`p-1 text-center border border-[var(--border)] ${cellColor(room, d.date)}`}
                    title={booking ? `${booking.guest_name} (${booking.total_guests}p)` : "Available"}
                  >
                    {booking ? (
                      <span className="text-[var(--fg)] font-medium">
                        {booking.total_guests}
                      </span>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="font-medium border-t-2 border-[var(--border)]">
            <td className="sticky left-0 bg-[var(--surface)] p-2 border border-[var(--border)] text-[var(--muted)]">
              Total / {capacity}
            </td>
            {days.map((d) => (
              <td
                key={d.date}
                className={`p-1 text-center border border-[var(--border)] text-xs font-semibold ${
                  d.spots_left === 0
                    ? "text-[var(--bad)]"
                    : d.spots_left < 10
                    ? "text-[var(--warn)]"
                    : "text-[var(--ok)]"
                }`}
              >
                {d.total_guests}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
