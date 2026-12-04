import { useState } from 'react';
import type { Booking, PaymentStatus, Room } from '../lib/types';
import { formatFriendlyDate } from '../lib/dates';
import { Button, Field, MessageBanner, Modal, PaymentBadge, inputClass } from './ui';

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface EditState {
  booking: Booking;
  guestName: string;
  phone: string;
  guests: string;
  checkIn: string;
  checkOut: string;
  payment: PaymentStatus;
  qbRef: string;
  roomIds: string[];
}
function EditBookingModal({
  state,
  rooms,
  onSave,
  onClose,
}: {
  state: EditState;
  rooms: Room[];
  onSave: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [s, setS] = useState(state);
  const [msg, setMsg] = useState<{ text: string; kind: 'error' | 'success' } | null>(null);

  const pickedCapacity = rooms.filter((r) => s.roomIds.includes(r.id)).reduce((sum, r) => sum + r.capacity, 0);

  return (
    <Modal title="Edit Booking" onClose={onClose} wide>
      <div className="space-y-4">
        <MessageBanner message={msg?.text ?? ''} kind={msg?.kind ?? 'error'} onClose={() => setMsg(null)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Guest or Group Leader Name">
            <input className={inputClass} value={s.guestName} onChange={(e) => setS({ ...s, guestName: e.target.value })} />
          </Field>
          <Field label="Phone / WhatsApp">
            <input className={inputClass} value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} />
          </Field>
          <Field label="Total Guests">
            <input className={inputClass} type="number" min={1} max={60} value={s.guests} onChange={(e) => setS({ ...s, guests: e.target.value })} />
          </Field>
          <Field label="Payment Status">
            <select className={inputClass} value={s.payment} onChange={(e) => setS({ ...s, payment: e.target.value as PaymentStatus })}>
              <option value="reserved">Yellow — Deposit Pending</option>
              <option value="paid">Red — Deposit/Full Paid</option>
            </select>
          </Field>
          <Field label="Check-In Date">
            <input className={inputClass} type="date" value={s.checkIn} onChange={(e) => setS({ ...s, checkIn: e.target.value })} />
          </Field>
          <Field label="Check-Out Date">
            <input className={inputClass} type="date" value={s.checkOut} onChange={(e) => setS({ ...s, checkOut: e.target.value })} />
          </Field>
          <Field label="QuickBooks Ref #">
            <input className={inputClass} value={s.qbRef} onChange={(e) => setS({ ...s, qbRef: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <div className={`w-full rounded-xl px-4 py-3 border-2 text-sm font-bold ${pickedCapacity >= parseInt(s.guests, 10) && s.roomIds.length > 0 ? 'bg-green-50 border-green-500 text-green-800' : 'bg-red-50 border-red-400 text-red-800'}`}>
              Picked beds: {pickedCapacity} of {parseInt(s.guests, 10) || '?'} needed
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-[#1e3a2f] mb-2">Assigned Rooms (tap to add or remove)</h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {rooms.map((r) => {
              const isPicked = s.roomIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  onClick={() =>
                    setS((prev) => ({
                      ...prev,
                      roomIds: isPicked ? prev.roomIds.filter((id) => id !== r.id) : [...prev.roomIds, r.id],
                    }))
                  }
                  className={`border-2 rounded-lg px-2 py-2 text-xs font-bold transition-all active:scale-95 ${
                    isPicked ? 'bg-green-600 border-green-800 text-white' : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {r.code} · {r.capacity}b
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3">
          <Button color="green" className="flex-1 py-4 text-base" onClick={() => { void onSave(); }}>
            Save Changes
          </Button>
          <Button color="gray" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CheckModal({
  booking,
  kind,
  onSave,
  onClose,
}: {
  booking: Booking;
  kind: 'in' | 'out';
  onSave: (timestamp: string | null) => void;
  onClose: () => void;
}) {
  const existing = kind === 'in' ? booking.checked_in_at : booking.checked_out_at;
  const [when, setWhen] = useState(toLocalInput(existing));
  const verb = kind === 'in' ? 'check-in' : 'check-out';

  return (
    <Modal title={existing ? `Edit ${verb} time` : `Record ${verb} time`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm font-semibold text-gray-700">
          {booking.guest_name} — booked {booking.check_in} → {booking.check_out}. Record the actual date and time of {verb}.
        </p>
        <Field label={kind === 'in' ? 'Actual check-in date & time' : 'Actual check-out date & time'}>
          <input className={inputClass} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </Field>
        <div className="flex gap-3">
          <Button
            color="green"
            className="flex-1 py-4 text-base"
            onClick={() => {
              if (!when) return;
              onSave(new Date(when).toISOString());
            }}
            disabled={!when}
          >
            Save {verb} time
          </Button>
          {existing && (
            <Button color="red" onClick={() => onSave(null)}>
              Clear
            </Button>
          )}
          <Button color="gray" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function PrintRoster({ booking, rooms }: { booking: Booking; rooms: Room[] }) {
  const roomRows = rooms.filter((r) => booking.room_ids.includes(r.id));
  return (
    <div id="print-root" className="bg-white">
      <div className="p-8 max-w-3xl mx-auto text-black" style={{ fontFamily: 'Arial, sans-serif' }}>
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-bold tracking-wide">QHANOLLA LODGE</h1>
          <h2 className="text-lg font-bold mt-1">GROUP CHECK-IN SHEET</h2>
        </div>

        <table className="w-full text-sm mb-6 border-collapse">
          <tbody>
            <tr>
              <td className="font-bold border border-black px-3 py-2 w-1/3">Group Name</td>
              <td className="border border-black px-3 py-2">{booking.guest_name}</td>
            </tr>
            <tr>
              <td className="font-bold border border-black px-3 py-2">Group Leader Phone</td>
              <td className="border border-black px-3 py-2">{booking.phone || '—'}</td>
            </tr>
            <tr>
              <td className="font-bold border border-black px-3 py-2">Dates</td>
              <td className="border border-black px-3 py-2">
                {formatFriendlyDate(booking.check_in)} → {formatFriendlyDate(booking.check_out)}
              </td>
            </tr>
            <tr>
              <td className="font-bold border border-black px-3 py-2">QuickBooks Ref #</td>
              <td className="border border-black px-3 py-2">{booking.qb_ref || '—'}</td>
            </tr>
            <tr>
              <td className="font-bold border border-black px-3 py-2">Assigned Rooms</td>
              <td className="border border-black px-3 py-2">{roomRows.map((r) => r.code).join(', ') || '—'}</td>
            </tr>
            <tr>
              <td className="font-bold border border-black px-3 py-2">Total Guests</td>
              <td className="border border-black px-3 py-2">{booking.total_guests}</td>
            </tr>
          </tbody>
        </table>

        <table className="w-full text-sm border-collapse mb-6">
          <thead>
            <tr>
              <th className="border border-black px-3 py-2 text-left">Room</th>
              <th className="border border-black px-3 py-2 text-left">Guest Name (please write clearly)</th>
            </tr>
          </thead>
          <tbody>
            {roomRows.flatMap((room) =>
              Array.from({ length: room.capacity }, (_, i) => (
                <tr key={`${room.id}-${i}`}>
                  {i === 0 ? (
                    <td className="border border-black px-3 py-2 font-bold align-top" rowSpan={room.capacity}>
                      {room.code} — {room.name}
                    </td>
                  ) : null}
                  <td className="border border-black px-3 py-2">&nbsp;</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="border-2 border-black p-4">
            <div className="font-bold text-sm mb-6">DINNER — Number present: ______</div>
            <div className="font-bold text-sm">Checked by: ____________</div>
          </div>
          <div className="border-2 border-black p-4">
            <div className="font-bold text-sm mb-6">BREAKFAST — Number present: ______</div>
            <div className="font-bold text-sm">Checked by: ____________</div>
          </div>
        </div>

        <div className="flex justify-between items-end mt-16">
          <div className="text-sm">Group Leader Signature: ____________________________</div>
          <div className="text-sm">Date: ____________________</div>
        </div>
      </div>
    </div>
  );
}

export function BookingsTable({
  bookings,
  rooms,
  onEdit,
  onCancel,
  onTogglePayment,
  onRecordCheck,
}: {
  bookings: Booking[];
  rooms: Room[];
  onEdit: (b: Booking) => Promise<boolean>;
  onCancel: (b: Booking) => void;
  onTogglePayment: (b: Booking) => void;
  onRecordCheck: (b: Booking, kind: 'in' | 'out', timestamp: string | null) => void;
}) {
  const [editing, setEditing] = useState<EditState | null>(null);
  const [printing, setPrinting] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [checking, setChecking] = useState<{ booking: Booking; kind: 'in' | 'out' } | null>(null);

  const sorted = [...bookings].sort((a, b) => a.check_in.localeCompare(b.check_in) || a.created_at.localeCompare(b.created_at));

  const startEdit = (b: Booking) => {
    setEditing({
      booking: b,
      guestName: b.guest_name,
      phone: b.phone,
      guests: String(b.total_guests),
      checkIn: b.check_in,
      checkOut: b.check_out,
      payment: b.payment_status,
      qbRef: b.qb_ref,
      roomIds: [...b.room_ids],
    });
  };

  const saveEdit = async (): Promise<boolean> => {
    if (!editing) return false;
    const guests = parseInt(editing.guests, 10);
    if (!editing.guestName.trim() || isNaN(guests) || guests < 1 || editing.checkOut <= editing.checkIn) {
      // The main handler validates fully and shows a toast; keep the modal open.
      return false;
    }
    const ok = await onEdit({
      ...editing.booking,
      guest_name: editing.guestName.trim(),
      phone: editing.phone.trim(),
      total_guests: guests,
      check_in: editing.checkIn,
      check_out: editing.checkOut,
      payment_status: editing.payment,
      qb_ref: editing.qbRef.trim(),
      room_ids: editing.roomIds,
    });
    if (ok) setEditing(null);
    return ok;
  };

  const doPrint = (b: Booking) => {
    setPrinting(b);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#1e3a2f] text-white">
              <th className="px-3 py-3 text-left font-bold">Guest / Group</th>
              <th className="px-3 py-3 text-left font-bold">Dates</th>
              <th className="px-3 py-3 text-center font-bold">Guests</th>
              <th className="px-3 py-3 text-left font-bold">Rooms</th>
              <th className="px-3 py-3 text-left font-bold">Payment</th>
              <th className="px-3 py-3 text-left font-bold">QB Ref</th>
              <th className="px-3 py-3 text-left font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((b, i) => {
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
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {b.checked_in_at ? (
                        <button
                          onClick={() => setChecking({ booking: b, kind: 'in' })}
                          className="px-2 py-0.5 rounded-md bg-green-100 border border-green-500 text-green-800 text-xs font-bold hover:bg-green-200 transition-colors"
                          title="Tap to edit the actual check-in time"
                        >
                          In: {new Date(b.checked_in_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </button>
                      ) : (
                        <button
                          onClick={() => setChecking({ booking: b, kind: 'in' })}
                          className="px-2 py-0.5 rounded-md bg-gray-100 border border-gray-300 text-gray-600 text-xs font-bold hover:bg-gray-200 transition-colors"
                          title="Record the actual check-in date & time"
                        >
                          + Check-In
                        </button>
                      )}
                      {b.checked_out_at ? (
                        <button
                          onClick={() => setChecking({ booking: b, kind: 'out' })}
                          className="px-2 py-0.5 rounded-md bg-gray-200 border border-gray-500 text-gray-800 text-xs font-bold hover:bg-gray-300 transition-colors"
                          title="Tap to edit the actual check-out time"
                        >
                          Out: {new Date(b.checked_out_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </button>
                      ) : (
                        <button
                          onClick={() => setChecking({ booking: b, kind: 'out' })}
                          className="px-2 py-0.5 rounded-md bg-gray-100 border border-gray-300 text-gray-600 text-xs font-bold hover:bg-gray-200 transition-colors"
                          title="Record the actual check-out date & time"
                        >
                          + Check-Out
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center font-bold text-base">{b.total_guests}</td>
                  <td className="px-3 py-3 font-medium">{roomLabels || '—'}</td>
                  <td className="px-3 py-3">
                    <PaymentBadge status={b.payment_status} onClick={() => onTogglePayment(b)} />
                  </td>
                  <td className="px-3 py-3 font-mono font-semibold">{b.qb_ref || '—'}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => startEdit(b)} className="px-3 py-2 rounded-lg bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 transition-colors">
                        Edit
                      </button>
                      {b.total_guests >= 5 && (
                        <button onClick={() => doPrint(b)} className="px-3 py-2 rounded-lg bg-gray-700 text-white text-xs font-bold hover:bg-gray-800 transition-colors">
                          Print Roster
                        </button>
                      )}
                      <button onClick={() => setCancelling(b)} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-gray-500 font-medium">
                  No confirmed bookings yet. Use the form to make the first booking.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditBookingModal
          state={editing}
          rooms={rooms}
          onSave={saveEdit}
          onClose={() => setEditing(null)}
        />
      )}

      {printing && (
        <Modal title="Group Check-In Sheet (Print Preview)" onClose={() => setPrinting(null)} wide>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 font-medium">
              Use your browser's print box to print or save this sheet. It prints in black and white.
            </p>
            <div className="max-h-[55vh] overflow-y-auto border-2 border-gray-300 rounded-xl">
              <PrintRoster booking={printing} rooms={rooms} />
            </div>
            <Button color="green" className="w-full py-4 text-base" onClick={() => window.print()}>
              Print This Sheet
            </Button>
          </div>
        </Modal>
      )}

      {checking && (
        <CheckModal
          booking={checking.booking}
          kind={checking.kind}
          onSave={(timestamp) => {
            onRecordCheck(checking.booking, checking.kind, timestamp);
            setChecking(null);
          }}
          onClose={() => setChecking(null)}
        />
      )}

      {cancelling && (
        <Modal title="Cancel This Booking?" onClose={() => setCancelling(null)}>
          <div className="space-y-4">
            <p className="text-base font-semibold text-gray-800">
              Are you sure you want to cancel the booking for <span className="font-bold">{cancelling.guest_name}</span> ({cancelling.total_guests} guests, {cancelling.check_in} → {cancelling.check_out})? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                color="red"
                className="flex-1 py-4 text-base"
                onClick={() => {
                  onCancel(cancelling);
                  setCancelling(null);
                }}
              >
                Yes, Cancel Booking
              </Button>
              <Button color="gray" onClick={() => setCancelling(null)}>
                Keep Booking
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
