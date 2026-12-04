import { useState } from 'react';
import type { Room } from '../lib/types';
import { Button, Modal, inputClass } from './ui';

export function RoomNotesModal({
  rooms,
  onSaveNotes,
  onClose,
}: {
  rooms: Room[];
  onSaveNotes: (id: string, notes: string) => Promise<void>;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<Room>(rooms[0]);
  const [notes, setNotes] = useState<Record<string, string>>(Object.fromEntries(rooms.map((r) => [r.id, r.staff_notes ?? ''])));
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState('');

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await onSaveNotes(selected.id, notes[selected.id] ?? '');
      setSavedFlash('Note saved.');
      setTimeout(() => setSavedFlash(''), 2500);
    } catch {
      setSavedFlash('Could not save the note. Check the internet connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Staff Room Notes" onClose={onClose} wide>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1 max-h-[60vh] overflow-y-auto">
          {rooms.map((r) => {
            const hasNote = (notes[r.id] ?? '').trim().length > 0;
            return (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border-2 font-bold text-sm transition-colors ${
                  selected?.id === r.id ? 'bg-[#1e3a2f] text-white border-[#1e3a2f]' : 'bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-800'
                }`}
              >
                {r.code} — {r.name}
                {hasNote && <span className={`ml-2 text-xs font-extrabold ${selected?.id === r.id ? 'text-yellow-300' : 'text-yellow-600'}`}>•</span>}
              </button>
            );
          })}
        </div>
        <div className="sm:col-span-2 space-y-3">
          {selected && (
            <>
              <div>
                <h3 className="font-extrabold text-lg text-[#1e3a2f]">
                  {selected.code} — {selected.name}
                </h3>
                <p className="text-sm text-gray-600">{selected.description}</p>
              </div>
              <label className="block">
                <span className="block text-sm font-bold text-gray-700 mb-1">Staff note for this room</span>
                <textarea
                  className={`${inputClass} min-h-40 resize-y`}
                  value={notes[selected.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [selected.id]: e.target.value }))}
                  placeholder="e.g. Drip in the shower, plumber booked for Friday. Mrs. Mofoka prefers extra blankets."
                />
              </label>
              <div className="flex items-center gap-3">
                <Button color="green" onClick={save} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Note'}
                </Button>
                {savedFlash && <span className="text-sm font-bold text-green-700">{savedFlash}</span>}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
