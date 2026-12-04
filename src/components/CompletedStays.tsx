import type { Booking, Room } from '../lib/types';

function fmt(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function CompletedStays({ stays, rooms }: { stays: Booking[]; rooms: Room[] }) {
  if (stays.length === 0) {
    return (
      <p className="text-gray-500 font-medium text-center py-6">
        No completed stays yet. When a booking has both its actual check-in and check-out recorded, it moves here automatically.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-[#1e3a2f] text-white">
            <th className="px-3 py-3 text-left font-bold">Guest / Group</th>
            <th className="px-3 py-3 text-left font-bold">Booked Dates</th>
            <th className="px-3 py-3 text-center font-bold">Guests</th>
            <th className="px-3 py-3 text-left font-bold">Rooms</th>
            <th className="px-3 py-3 text-left font-bold">Actual Check-In</th>
            <th className="px-3 py-3 text-left font-bold">Actual Check-Out</th>
            <th className="px-3 py-3 text-left font-bold">QB Ref</th>
          </tr>
        </thead>
        <tbody>
          {stays.map((b, i) => {
            const roomLabels = b.room_ids
              .map((id) => rooms.find((r) => r.id === id)?.code ?? '?')
              .sort()
              .join(', ');
            return (
              <tr key={b.id} className={i % 2 ? 'bg-gray-50' : 'bg-white'}>
                <td className="px-3 py-3">
                  <div className="font-bold text-gray-900">{b.guest_name}</div>
                  <div className="text-gray-600">{b.phone || '—'}</div>
                </td>
                <td className="px-3 py-3 whitespace-nowrap font-medium">
                  {b.check_in} → {b.check_out}
                </td>
                <td className="px-3 py-3 text-center font-bold text-base">{b.total_guests}</td>
                <td className="px-3 py-3 font-medium">{roomLabels || '—'}</td>
                <td className="px-3 py-3 whitespace-nowrap font-semibold text-green-800">{fmt(b.checked_in_at)}</td>
                <td className="px-3 py-3 whitespace-nowrap font-semibold text-gray-800">{fmt(b.checked_out_at)}</td>
                <td className="px-3 py-3 font-mono font-semibold">{b.qb_ref || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
