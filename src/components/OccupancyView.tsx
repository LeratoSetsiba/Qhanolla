import { useState } from 'react';
import type { Booking, Room } from '../lib/types';
import { nightsBetween, todayISO } from '../lib/dates';
import { datesOverlap } from '../lib/validation';

interface CellInfo {
  booking: Booking | null;
}

export function OccupancyView({ rooms, confirmed, capacity }: { rooms: Room[]; confirmed: Booking[]; capacity: number }) {
  const [start, setStart] = useState(todayISO());
  const [days, setDays] = useState<7 | 14 | 30>(7);

  const dayList = Array.from({ length: days }, (_, i) => {
    const d = new Date(start + 'T12:00:00');
    d.setDate(d.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });

  const nightly = dayList.map((day) => {
    const total = confirmed
      .filter((b) => nightsBetween(b.check_in, b.check_out).includes(day))
      .reduce((s, b) => s + b.total_guests, 0);
    return { day, total, spotsLeft: capacity - total };
  });

  const cellFor = (room: Room, day: string): CellInfo => {
    const b = confirmed.find((bk) => bk.room_ids.includes(room.id) && datesOverlap(day, day, bk.check_in, bk.check_out));
    return { booking: b ?? null };
  };

  const label = (iso: string) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">Start date</label>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value || todayISO())} className="border-2 border-gray-300 rounded-xl px-3 py-2.5 text-base font-medium" />
        </div>
        <div>
          <span className="block text-sm font-bold text-gray-700 mb-1">Show ahead</span>
          <div className="flex gap-1 bg-gray-100 border-2 border-gray-300 rounded-xl p-1">
            {([7, 14, 30] as const).map((n) => (
              <button
                key={n}
                onClick={() => setDays(n)}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                  days === n ? 'bg-[#1e3a2f] text-white' : 'text-gray-700 hover:bg-gray-200'
                }`}
              >
                {n} days
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-bold text-[#1e3a2f] mb-2">Guests per night (limit {capacity})</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {nightly.map(({ day, total, spotsLeft }) => {
            const full = spotsLeft <= 0;
            const tight = !full && spotsLeft <= 6;
            return (
              <div
                key={day}
                className={`rounded-xl border-2 p-3 text-center ${
                  full
                    ? 'bg-red-600 border-red-800 text-white'
                    : tight
                      ? 'bg-yellow-100 border-yellow-500 text-yellow-900'
                      : 'bg-green-50 border-green-500 text-green-900'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wide">{label(day)}</div>
                <div className="text-xl font-extrabold mt-1">
                  {total} / {capacity}
                </div>
                <div className="text-xs font-semibold">{full ? 'FULL' : `${spotsLeft} spots left`}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="font-bold text-[#1e3a2f] mb-2">Room map for the next {days} days</h3>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#1e3a2f] text-white">
                <th className="sticky left-0 bg-[#1e3a2f] z-10 px-3 py-2 text-left font-bold">Room</th>
                {dayList.map((d) => (
                  <th key={d} className="px-2 py-2 font-bold whitespace-nowrap">
                    {label(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room, i) => (
                <tr key={room.id} className={i % 2 ? 'bg-gray-50' : 'bg-white'}>
                  <th className="sticky left-0 z-10 px-3 py-2 text-left font-bold text-gray-800 bg-inherit">
                    {room.code}
                    <span className="block font-normal text-gray-500">{room.capacity} bed</span>
                  </th>
                  {dayList.map((day) => {
                    const { booking } = cellFor(room, day);
                    if (!booking) {
                      return (
                        <td key={day} className="px-2 py-2 text-center font-semibold text-green-700 bg-green-50 whitespace-nowrap">
                          Available
                        </td>
                      );
                    }
                    const paid = booking.payment_status === 'paid';
                    return (
                      <td
                        key={day}
                        title={`${booking.guest_name} — ${paid ? 'Paid' : 'Reserved'} (${booking.total_guests} guests)`}
                        className={`px-2 py-2 text-center font-semibold whitespace-nowrap truncate max-w-32 ${
                          paid ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-900'
                        }`}
                      >
                        {booking.guest_name} ({booking.total_guests}p)
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
