import type { ActivityEntry } from '../lib/useLodgeData';

const ACTION_LABELS: Record<string, string> = {
  room_edited: 'Room edited',
  capacity_changed: 'Capacity changed',
  pin_changed: 'PIN changed',
  booking_cancelled: 'Booking cancelled',
  booking_confirmed: 'Booking confirmed',
  booking_edited: 'Booking edited',
  waiting_promoted: 'Promoted from waiting list',
  waiting_removed: 'Removed from waiting list',
  payment_changed: 'Payment status changed',
  backup_restored: 'Backup restored',
  seed: 'First-time setup',
};

export function ActivityLogView({ activity }: { activity: ActivityEntry[] }) {
  return (
    <div className="max-h-80 overflow-y-auto pr-1">
      {activity.length === 0 && (
        <p className="text-gray-500 font-medium text-center py-6">No activity yet. Changes to rooms, capacity and bookings will appear here.</p>
      )}
      <ul className="space-y-2">
        {activity.map((e) => (
          <li key={e.id} className="border border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-sm text-[#1e3a2f]">{ACTION_LABELS[e.action] ?? e.action}</span>
              <span className="text-xs font-semibold text-gray-500">
                {new Date(e.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <p className="text-sm text-gray-800 mt-1">{e.details}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
