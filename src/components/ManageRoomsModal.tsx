import { useState } from 'react';
import type { Room, Settings } from '../lib/types';
import { logActivity } from '../lib/useLodgeData';
import { Modal, Field, Button, inputClass, MessageBanner } from './ui';

export function ManageRoomsModal({
  rooms,
  settings,
  onSaveRoom,
  onSaveSettings,
  onClose,
}: {
  rooms: Room[];
  settings: Settings;
  onSaveRoom: (id: string, changes: { name?: string; capacity?: number }) => Promise<void>;
  onSaveSettings: (changes: { front_desk_pin?: string; lodge_capacity?: number }) => Promise<void>;
  onClose: () => void;
}) {
  const [override, setOverride] = useState(false);
  const [roomEdits, setRoomEdits] = useState<Record<string, { name: string; capacity: string }>>(
    Object.fromEntries(rooms.map((r) => [r.id, { name: r.name, capacity: String(r.capacity) }]))
  );
  const [capacity, setCapacity] = useState(String(settings.lodge_capacity));
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [msg, setMsg] = useState<{ text: string; kind: 'error' | 'success' } | null>(null);
  const [saving, setSaving] = useState(false);

  const saveRoom = async (id: string) => {
    const edit = roomEdits[id];
    const cap = parseInt(edit.capacity, 10);
    if (!edit.name.trim()) {
      setMsg({ text: 'Please give the room a name before saving.', kind: 'error' });
      return;
    }
    if (isNaN(cap) || cap < 1 || cap > 20) {
      setMsg({ text: 'Beds must be a number from 1 to 20.', kind: 'error' });
      return;
    }
    const before = rooms.find((r) => r.id === id);
    setSaving(true);
    try {
      await onSaveRoom(id, { name: edit.name.trim(), capacity: cap });
      setMsg({ text: 'Room saved.', kind: 'success' });
      const changes: string[] = [];
      if (before && before.name !== edit.name.trim()) changes.push(`renamed from "${before.name}" to "${edit.name.trim()}"`);
      if (before && before.capacity !== cap) changes.push(`beds changed from ${before.capacity} to ${cap}`);
      if (changes.length) {
        await logActivity('room_edited', `${edit.name.trim()} (${before?.code ?? ''}): ${changes.join('; ')}.`);
      }
    } catch {
      setMsg({ text: 'Could not save the room. Check the internet connection and try again.', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const saveCapacity = async () => {
    const cap = parseInt(capacity, 10);
    if (isNaN(cap) || cap < 1 || cap > 500) {
      setMsg({ text: 'The lodge capacity must be a number from 1 to 500.', kind: 'error' });
      return;
    }
    setSaving(true);
    try {
      await onSaveSettings({ lodge_capacity: cap });
      setMsg({ text: 'Lodge capacity saved.', kind: 'success' });
      await logActivity('capacity_changed', `Nightly lodge capacity changed from ${settings.lodge_capacity} to ${cap} guests.`);
    } catch {
      setMsg({ text: 'Could not save the capacity. Check the internet connection and try again.', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const savePin = async () => {
    if (!/^\d{4}$/.test(pin1)) {
      setMsg({ text: 'The PIN must be exactly 4 digits.', kind: 'error' });
      return;
    }
    if (pin1 !== pin2) {
      setMsg({ text: 'The two PINs do not match. Please type them again.', kind: 'error' });
      return;
    }
    setSaving(true);
    try {
      await onSaveSettings({ front_desk_pin: pin1 });
      setPin1('');
      setPin2('');
      setMsg({ text: 'Front-desk PIN changed. All computers will use this new PIN.', kind: 'success' });
      await logActivity('pin_changed', 'The 4-digit front-desk PIN was changed by a manager.');
    } catch {
      setMsg({ text: 'Could not change the PIN. Check the internet connection and try again.', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Manage Rooms & Settings" onClose={onClose} wide>
      <div className="mb-5 rounded-xl border-2 border-yellow-400 bg-yellow-50 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={override}
            onChange={(e) => setOverride(e.target.checked)}
            className="mt-1 w-6 h-6 accent-[#1e3a2f]"
          />
          <span>
            <span className="block font-bold text-yellow-900">Manager override</span>
            <span className="block text-sm text-yellow-900">
              Tick this box to unlock editing. Only a manager should change room names, bed counts, the lodge limit, or the PIN.
            </span>
          </span>
        </label>
      </div>

      {msg && (
        <div className="mb-4">
          <MessageBanner message={msg.text} kind={msg.kind} onClose={() => setMsg(null)} />
        </div>
      )}

      <fieldset disabled={!override} className={override ? '' : 'opacity-50 pointer-events-none select-none'}>
        <h3 className="font-bold text-[#1e3a2f] text-lg mb-2">Lodge-wide nightly guest limit</h3>
        <div className="flex items-end gap-3 mb-6">
          <Field label="Maximum guests per night">
            <input className={`${inputClass} w-40`} type="number" min={1} max={500} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </Field>
          <Button color="green" onClick={saveCapacity} disabled={saving}>
            Save Limit
          </Button>
        </div>

        <h3 className="font-bold text-[#1e3a2f] text-lg mb-2">Rooms ({rooms.length})</h3>
        <div className="space-y-2 mb-6 max-h-72 overflow-y-auto pr-1">
          {rooms.map((r) => {
            const edit = roomEdits[r.id];
            if (!edit) return null;
            return (
              <div key={r.id} className="flex items-end gap-2 border border-gray-200 rounded-xl p-3 bg-gray-50">
                <span className="w-16 text-sm font-bold text-gray-500 pb-3">{r.code}</span>
                <Field label="Room name">
                  <input
                    className={`${inputClass} flex-1`}
                    value={edit.name}
                    onChange={(e) => setRoomEdits((prev) => ({ ...prev, [r.id]: { ...edit, name: e.target.value } }))}
                  />
                </Field>
                <Field label="Beds">
                  <input
                    className={`${inputClass} w-20`}
                    type="number"
                    min={1}
                    max={20}
                    value={edit.capacity}
                    onChange={(e) => setRoomEdits((prev) => ({ ...prev, [r.id]: { ...edit, capacity: e.target.value } }))}
                  />
                </Field>
                <Button color="green" onClick={() => saveRoom(r.id)} disabled={saving}>
                  Save
                </Button>
              </div>
            );
          })}
        </div>

        <h3 className="font-bold text-[#1e3a2f] text-lg mb-2">Change the 4-digit front-desk PIN</h3>
        <div className="flex items-end gap-3 flex-wrap">
          <Field label="New PIN (4 digits)">
            <input
              className={`${inputClass} w-32 text-2xl tracking-[0.4em]`}
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin1}
              onChange={(e) => setPin1(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="Repeat new PIN">
            <input
              className={`${inputClass} w-32 text-2xl tracking-[0.4em]`}
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Button color="red" onClick={savePin} disabled={saving}>
            Change PIN
          </Button>
        </div>
      </fieldset>
    </Modal>
  );
}
