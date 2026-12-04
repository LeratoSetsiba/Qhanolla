import { useMemo, useState } from 'react';
import type { Booking, Room } from '../lib/types';
import { addDaysISO, formatFriendlyDate, todayISO } from '../lib/dates';
import { nightsBetween } from '../lib/dates';
import { Button, Modal } from './ui';

/**
 * Printable daily planning sheet: housekeeping roster (every room, tick box when
 * cleaned) and kitchen headcounts (breakfast / lunch / dinner per night).
 */
export function RosterView({ rooms, confirmed }: { rooms: Room[]; confirmed: Booking[] }) {
  const [date, setDate] = useState(todayISO());
  const [open, setOpen] = useState(false);

  const nightGuests = useMemo(
    () =>
      confirmed
        .filter((b) => nightsBetween(b.check_in, b.check_out).includes(date))
        .sort((a, b) => a.guest_name.localeCompare(b.guest_name)),
    [confirmed, date]
  );

  const heads = nightGuests.reduce((s, b) => s + b.total_guests, 0);

  const arrivals = nightGuests.filter((b) => b.check_in === date);
  const departures = confirmed.filter((b) => b.check_out === date);

  const openPrint = () => {
    setOpen(true);
    setTimeout(() => window.print(), 150);
  };

  const roomRows = rooms.map((room) => {
    const guest = nightGuests.find((b) => b.room_ids.includes(room.id));
    return { room, guest: guest ?? null };
  });

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="block text-sm font-bold text-gray-700 mb-1">Planning date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value || todayISO())}
            className="border-2 border-gray-300 rounded-xl px-3 py-2.5 text-base font-medium"
          />
        </label>
        <Button color="green" onClick={openPrint}>
          Print Cleaning &amp; Kitchen Roster
        </Button>
      </div>

      {open && (
        <Modal title="Daily Roster (Print Preview)" onClose={() => setOpen(false)} wide>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 font-medium">
              One page per day: housekeeping ticks each room when cleaned, kitchen sees how many mouths to cook for.
            </p>
            <div className="max-h-[55vh] overflow-y-auto border-2 border-gray-300 rounded-xl">
              <div id="print-root" className="bg-white text-black" style={{ fontFamily: 'Arial, sans-serif' }}>
                <div className="p-8 max-w-3xl mx-auto">
                  <div className="text-center border-b-2 border-black pb-3 mb-5">
                    <h1 className="text-2xl font-bold tracking-wide">QHANOLLA LODGE</h1>
                    <h2 className="text-base font-bold mt-1">CLEANING &amp; KITCHEN ROSTER</h2>
                    <p className="text-sm mt-1">{formatFriendlyDate(date)}</p>
                  </div>

                  <h3 className="font-bold text-base mb-2">KITCHEN PLAN — {heads} guest{heads === 1 ? '' : 's'} in house</h3>
                  <table className="w-full text-sm border-collapse mb-6">
                    <thead>
                      <tr>
                        <th className="border border-black px-3 py-2 text-left">Meal</th>
                        <th className="border border-black px-3 py-2 text-left">Guests / Group</th>
                        <th className="border border-black px-3 py-2 text-left">Planned Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-black px-3 py-2 font-bold">Breakfast</td>
                        <td className="border border-black px-3 py-2">{nightGuests.map((b) => `${b.guest_name} (${b.total_guests})`).join(', ') || '—'}</td>
                        <td className="border border-black px-3 py-2">____ of {heads}</td>
                      </tr>
                      <tr>
                        <td className="border border-black px-3 py-2 font-bold">Lunch</td>
                        <td className="border border-black px-3 py-2">{nightGuests.map((b) => `${b.guest_name} (${b.total_guests})`).join(', ') || '—'}</td>
                        <td className="border border-black px-3 py-2">____ of {heads}</td>
                      </tr>
                      <tr>
                        <td className="border border-black px-3 py-2 font-bold">Dinner</td>
                        <td className="border border-black px-3 py-2">{nightGuests.map((b) => `${b.guest_name} (${b.total_guests})`).join(', ') || '—'}</td>
                        <td className="border border-black px-3 py-2">____ of {heads}</td>
                      </tr>
                    </tbody>
                  </table>

                  <h3 className="font-bold text-base mb-2">
                    ARRIVALS ({arrivals.length}) &amp; DEPARTURES ({departures.length})
                  </h3>
                  <table className="w-full text-sm border-collapse mb-6">
                    <thead>
                      <tr>
                        <th className="border border-black px-3 py-2 text-left">Arrivals Today</th>
                        <th className="border border-black px-3 py-2 text-left">Departures Today (rooms to clean)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-black px-3 py-2 align-top">
                          {arrivals.length ? arrivals.map((b) => `${b.guest_name} (${b.total_guests}p)`).join(', ') : '—'}
                        </td>
                        <td className="border border-black px-3 py-2 align-top">
                          {departures.length
                            ? departures
                                .flatMap((b) => b.room_ids.map((id) => rooms.find((r) => r.id === id)?.code ?? '?'))
                                .sort()
                                .join(', ') || '—'
                            : '—'}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <h3 className="font-bold text-base mb-2">HOUSEKEEPING — tick each room when done</h3>
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr>
                        <th className="border border-black px-3 py-2 text-left">Room</th>
                        <th className="border border-black px-3 py-2 text-left">Occupant</th>
                        <th className="border border-black px-3 py-2 text-left">Status</th>
                        <th className="border border-black px-3 py-2 text-left">Cleaned (initial)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roomRows.map(({ room, guest }) => (
                        <tr key={room.id}>
                          <td className="border border-black px-3 py-2 font-bold">
                            {room.code} — {room.name}
                          </td>
                          <td className="border border-black px-3 py-2">
                            {guest ? `${guest.guest_name} (${guest.total_guests}p)` : 'Empty'}
                          </td>
                          <td className="border border-black px-3 py-2">{guest ? (guest.payment_status === 'paid' ? 'Paid' : 'Reserved') : '—'}</td>
                          <td className="border border-black px-3 py-2">&nbsp;</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <p className="text-xs mt-6">
                    Sheet generated {new Date().toLocaleString('en-GB')} · next planning date: {formatFriendlyDate(addDaysISO(date, 1))}
                  </p>
                </div>
              </div>
            </div>
            <Button color="green" className="w-full py-4 text-base" onClick={() => window.print()}>
              Print This Roster
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
