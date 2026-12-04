import { useMemo, useState } from 'react';
import type { Booking, PaymentStatus, Room } from '../lib/types';
import { datesOverlap } from '../lib/validation';
import { addDaysISO, todayISO } from '../lib/dates';
import { Button, Field, MessageBanner, inputClass } from './ui';

interface Props {
  rooms: Room[];
  confirmed: Booking[];
  capacity: number;
  onConfirm: (data: {
    guest_name: string;
    phone: string;
    total_guests: number;
    check_in: string;
    check_out: string;
    payment_status: PaymentStatus;
    qb_ref: string;
    room_ids: string[];
  }) => void;
  onAddToWaiting: (data: {
    guest_name: string;
    phone: string;
    total_guests: number;
    check_in: string;
    check_out: string;
    payment_status: PaymentStatus;
    qb_ref: string;
    room_ids: string[];
  }) => void;
}

export function NewBookingForm({ rooms, confirmed, onConfirm, onAddToWaiting }: Props) {
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState('1');
  const [checkIn, setCheckIn] = useState(todayISO());
  const [checkOut, setCheckOut] = useState(addDaysISO(todayISO(), 1));
  const [payment, setPayment] = useState<PaymentStatus>('reserved');
  const [qbRef, setQbRef] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ text: string; kind: 'error' | 'success' } | null>(null);

  const guestCount = parseInt(guests, 10) || 0;

  const pickedCapacity = useMemo(
    () => rooms.filter((r) => picked.includes(r.id)).reduce((s, r) => s + r.capacity, 0),
    [rooms, picked]
  );

  const roomBusy = (roomId: string): Booking | null => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return null;
    const clash = confirmed.find(
      (b) => b.room_ids.includes(roomId) && datesOverlap(checkIn, checkOut, b.check_in, b.check_out)
    );
    return clash ?? null;
  };

  const toggleRoom = (roomId: string) => {
    setPicked((prev) => (prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]));
  };

  const buildData = () => ({
    guest_name: guestName.trim(),
    phone: phone.trim(),
    total_guests: guestCount,
    check_in: checkIn,
    check_out: checkOut,
    payment_status: payment,
    qb_ref: qbRef.trim(),
    room_ids: picked,
  });

  const validateForm = (): string | null => {
    if (!guestName.trim()) return 'Please type the guest or group leader name.';
    if (guestCount < 1 || guestCount > 60) return 'Total guests must be a number from 1 to 60.';
    if (!checkIn || !checkOut) return 'Please choose both check-in and check-out dates.';
    if (checkOut <= checkIn) return 'The check-out date must be after the check-in date.';
    return null;
  };

  const handleConfirm = () => {
    const formError = validateForm();
    if (formError) {
      setMsg({ text: formError, kind: 'error' });
      return;
    }
    onConfirm(buildData());
  };

  const handleWaitlist = () => {
    const formError = validateForm();
    if (formError) {
      setMsg({ text: formError, kind: 'error' });
      return;
    }
    onAddToWaiting(buildData());
  };

  return (
    <div className="space-y-4">
      <MessageBanner message={msg?.text ?? ''} kind={msg?.kind ?? 'error'} onClose={() => setMsg(null)} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Guest or Group Leader Name">
          <input className={inputClass} value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="e.g. Maseru Edu Conference" />
        </Field>
        <Field label="Phone / WhatsApp">
          <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +266 5888 1234" />
        </Field>
        <Field label="Total Guests (1–60)">
          <input className={inputClass} type="number" min={1} max={60} value={guests} onChange={(e) => setGuests(e.target.value)} />
        </Field>
        <Field label="Payment Status">
          <select className={inputClass} value={payment} onChange={(e) => setPayment(e.target.value as PaymentStatus)}>
            <option value="reserved">Yellow — Deposit Pending</option>
            <option value="paid">Red — Deposit/Full Paid</option>
          </select>
        </Field>
        <Field label="Check-In Date">
          <input className={inputClass} type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </Field>
        <Field label="Check-Out Date">
          <input className={inputClass} type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </Field>
        <Field label="QuickBooks Ref #" hint="Your own reference, e.g. EST-1042 or INV-208">
          <input className={inputClass} value={qbRef} onChange={(e) => setQbRef(e.target.value)} placeholder="EST-1042" />
        </Field>
        <div className="flex items-end">
          <div className={`w-full rounded-xl px-4 py-3 border-2 text-sm font-bold ${pickedCapacity >= guestCount && picked.length > 0 ? 'bg-green-50 border-green-500 text-green-800' : 'bg-gray-100 border-gray-300 text-gray-700'}`}>
            Picked beds: {pickedCapacity} of {guestCount || '?'} needed
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-[#1e3a2f]">Pick Rooms <span className="text-sm font-normal text-gray-500">(tap a room to select it)</span></h3>
          {picked.length > 0 && (
            <button onClick={() => setPicked([])} className="text-sm font-bold text-red-700 underline">
              Clear selection
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {rooms.map((r) => {
            const busy = roomBusy(r.id);
            const isPicked = picked.includes(r.id);
            const bg = busy ? 'bg-red-100 border-red-500' : isPicked ? 'bg-green-600 border-green-800 text-white' : 'bg-green-50 border-green-400';
            return (
              <button
                key={r.id}
                onClick={() => toggleRoom(r.id)}
                title={busy ? `Busy: ${busy.guest_name}, ${busy.check_in} to ${busy.check_out}` : r.description || 'Available for these dates'}
                className={`border-2 rounded-xl px-3 py-2.5 text-left transition-all active:scale-95 ${bg} ${busy ? 'cursor-not-allowed' : 'hover:shadow-md'}`}
              >
                <div className="font-bold text-sm">{r.code}</div>
                <div className="text-xs truncate" title={r.description}>{r.name}</div>
                <div className="text-xs font-semibold mt-0.5">
                  {busy ? `BUSY — ${busy.guest_name}` : `${r.capacity} bed${r.capacity === 1 ? '' : 's'}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button color="green" onClick={handleConfirm} className="flex-1 text-base py-4">
          Confirm Booking
        </Button>
        <Button color="blue" onClick={handleWaitlist} className="flex-1 text-base py-4">
          Add to Waiting List
        </Button>
      </div>
    </div>
  );
}
