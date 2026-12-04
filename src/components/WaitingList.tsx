import type { Booking, Room } from '../lib/types';
import { Button } from './ui';

export interface PromotionCheck {
  ok: boolean;
  reason?: string;
}

export function WaitingList({
  waitlist,
  rooms,
  checks,
  onPromote,
  onRemove,
}: {
  waitlist: Booking[];
  rooms: Room[];
  checks: Record<string, PromotionCheck>;
  onPromote: (b: Booking) => void;
  onRemove: (b: Booking) => void;
}) {
  const queue = [...waitlist].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <div className="space-y-3">
      {queue.length === 0 && (
        <p className="text-gray-500 font-medium text-center py-8">
          The waiting list is empty. When the lodge is full, use "Add to Waiting List" on the booking form.
        </p>
      )}
      {queue.map((b, i) => {
        const check = checks[b.id] ?? { ok: false, reason: 'Checking...' };
        const roomLabels = b.room_ids
          .map((id) => rooms.find((r) => r.id === id)?.code ?? '?')
          .sort()
          .join(', ');
        return (
          <div
            key={b.id}
            className={`rounded-xl border-2 p-4 ${
              check.ok ? 'border-green-500 bg-green-50' : 'border-blue-400 bg-blue-50'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1 min-w-48">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-white ${check.ok ? 'bg-green-600' : 'bg-blue-600'}`}>
                    #{i + 1}
                  </span>
                  <span className="font-bold text-gray-900 text-base">{b.guest_name}</span>
                  {check.ok ? (
                    <span className="px-2.5 py-1 rounded-full bg-green-600 text-white text-xs font-extrabold uppercase">Space Open!</span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-xs font-extrabold uppercase">Blocked</span>
                  )}
                </div>
                <div className="text-sm text-gray-700 mt-1.5 font-medium">
                  {b.total_guests} guests · {b.check_in} → {b.check_out} · Rooms: {roomLabels || 'not picked'} · Ref {b.qb_ref || '—'}
                </div>
                {!check.ok && check.reason && <div className="text-sm text-blue-900 mt-1.5 font-semibold">{check.reason}</div>}
              </div>
              <div className="flex gap-2">
                {check.ok && (
                  <Button color="green" onClick={() => onPromote(b)}>
                    Promote
                  </Button>
                )}
                <Button color="red" onClick={() => onRemove(b)}>
                  Remove
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
