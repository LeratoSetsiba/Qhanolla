import { useCallback, useMemo, useState } from 'react';
import {
  CalendarRange, CheckCheck, Download, History, LogOut, NotebookPen, Printer, RefreshCw, Settings2, Upload, UserCheck, Users, ClipboardList, Hourglass, CloudOff,
} from 'lucide-react';
import { useLodgeData, logActivity } from './lib/useLodgeData';
import type { BackupPayload, Booking, BookingInput } from './lib/types';
import { signOutStaff, type StaffSession } from './lib/auth';
import { validateBooking } from './lib/validation';
import { PinLock } from './components/PinLock';
import { NewBookingForm } from './components/NewBookingForm';
import { OccupancyView } from './components/OccupancyView';
import { BookingsTable } from './components/BookingsTable';
import { WaitingList, type PromotionCheck } from './components/WaitingList';
import { ManageRoomsModal } from './components/ManageRoomsModal';
import { RoomNotesModal } from './components/RoomNotesModal';
import { RosterView } from './components/RosterView';
import { CompletedStays } from './components/CompletedStays';
import { ActivityLogView } from './components/ActivityLogView';
import { ToastStack, useToasts } from './components/Toasts';
import { Button, MessageBanner, Modal } from './components/ui';

const PIN_KEY = 'qhanolla_unlocked_v1';

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-5">
      <h2 className="text-lg font-extrabold text-[#1e3a2f] flex items-center gap-2 mb-4">
        {icon}
        {title}
      </h2>
      {children}
    </div>
  );
}

function App() {
  const lodge = useLodgeData();
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(PIN_KEY) === 'yes');
  const [staff, setStaff] = useState<StaffSession | null>(null);
  const [showManage, setShowManage] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [globalMsg, setGlobalMsg] = useState<{ text: string; kind: 'error' | 'success' } | null>(null);
  const { toasts, push: pushToast, dismiss: dismissToast } = useToasts();
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [syncError, setSyncError] = useState('');

  const { rooms, bookings, settings } = lodge;
  const capacity = settings.lodge_capacity;

  const confirmed = useMemo(() => bookings.filter((b) => b.status === 'confirmed'), [bookings]);
  const waitlist = useMemo(() => bookings.filter((b) => b.status === 'waiting'), [bookings]);
  const completed = useMemo(
    () => bookings.filter((b) => b.status === 'completed').sort((a, b) => (b.checked_out_at ?? '').localeCompare(a.checked_out_at ?? '')),
    [bookings]
  );

  const runChecks = useCallback(
    (excludeId?: string): Record<string, PromotionCheck> => {
      const result: Record<string, PromotionCheck> = {};
      for (const w of waitlist) {
        const v = validateBooking({
          roomIds: w.room_ids,
          rooms,
          totalGuests: w.total_guests,
          checkIn: w.check_in,
          checkOut: w.check_out,
          confirmed,
          capacity,
          excludeId,
        });
        result[w.id] = v.ok ? { ok: true } : { ok: false, reason: v.error };
      }
      return result;
    },
    [waitlist, rooms, confirmed, capacity]
  );

  // Re-run automatic space-open checks whenever anything changes
  // (cancellations, edits, promotions, or live updates from another computer).
  const checks = useMemo(() => runChecks(), [runChecks]);

  const flash = (text: string, kind: 'error' | 'success') => setGlobalMsg({ text, kind });

  const toast = (text: string, kind: 'success' | 'error' = 'success') => {
    pushToast(text, kind);
    if (kind === 'error') setGlobalMsg({ text, kind });
  };

  const log = (action: string, details: string) => {
    logActivity(action, details).catch(() => {
      // Logging is best-effort; never block the front-desk action itself.
    });
  };

  const handleError = (err: unknown, fallback: string) => {
    flash(friendlyError(err, fallback), 'error');
  };

  function friendlyError(err: unknown, fallback: string): string {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Failed to fetch') || msg.includes('network')) {
      return 'Could not reach the lodge database. Check the internet connection and try again.';
    }
    return fallback;
  }

  const handleConfirm = async (data: Omit<BookingInput, 'status'>) => {
    const v = validateBooking({
      roomIds: data.room_ids,
      rooms,
      totalGuests: data.total_guests,
      checkIn: data.check_in,
      checkOut: data.check_out,
      confirmed,
      capacity,
    });
    if (!v.ok) {
      flash(v.error!, 'error');
      return;
    }
    try {
      await lodge.createBooking({ ...data, status: 'confirmed' });
      toast(`Booking confirmed for ${data.guest_name}.`);
      log('booking_confirmed', `${data.guest_name} — ${data.total_guests} guests, ${data.check_in} to ${data.check_out}, ref ${data.qb_ref || 'none'}.`);
    } catch (err) {
      handleError(err, 'Could not save the booking. Please try again.');
    }
  };

  const handleAddToWaiting = async (data: Omit<BookingInput, 'status'>) => {
    try {
      await lodge.createBooking({ ...data, status: 'waiting' });
      toast(`${data.guest_name} was added to the Waiting List.`);
      log('waiting_added', `${data.guest_name} — ${data.total_guests} guests, ${data.check_in} to ${data.check_out}, ref ${data.qb_ref || 'none'}.`);
    } catch (err) {
      handleError(err, 'Could not add to the Waiting List. Please try again.');
    }
  };

  const handleEdit = async (updated: Booking): Promise<boolean> => {
    const v = validateBooking({
      roomIds: updated.room_ids,
      rooms,
      totalGuests: updated.total_guests,
      checkIn: updated.check_in,
      checkOut: updated.check_out,
      confirmed,
      capacity,
      excludeId: updated.id,
    });
    if (!v.ok) {
      flash(v.error!, 'error');
      return false;
    }
    try {
      await lodge.updateBooking(updated.id, {
        guest_name: updated.guest_name,
        phone: updated.phone,
        total_guests: updated.total_guests,
        check_in: updated.check_in,
        check_out: updated.check_out,
        payment_status: updated.payment_status,
        qb_ref: updated.qb_ref,
        room_ids: updated.room_ids,
      });
      toast(`Booking for ${updated.guest_name} updated.`);
      log('booking_edited', `${updated.guest_name} — now ${updated.total_guests} guests, ${updated.check_in} to ${updated.check_out}, ref ${updated.qb_ref || 'none'}.`);
      return true;
    } catch (err) {
      handleError(err, 'Could not save the changes. Please try again.');
      return false;
    }
  };

  const handleTogglePayment = async (b: Booking) => {
    try {
      const next = b.payment_status === 'paid' ? 'reserved' : 'paid';
      await lodge.updateBooking(b.id, { payment_status: next });
      log('payment_changed', `${b.guest_name} marked ${next === 'paid' ? 'Paid (Red)' : 'Reserved / Deposit Pending (Yellow)'}.`);
    } catch (err) {
      handleError(err, 'Could not change the payment status. Please try again.');
    }
  };

  const handleRecordCheck = async (b: Booking, kind: 'in' | 'out', timestamp: string | null) => {
    try {
      const next: Partial<Booking> = kind === 'in' ? { checked_in_at: timestamp } : { checked_out_at: timestamp };
      // A stay with both actual times recorded is complete: archive it and log it.
      const willHaveIn = kind === 'in' ? timestamp : b.checked_in_at;
      const willHaveOut = kind === 'out' ? timestamp : b.checked_out_at;
      const nowComplete = Boolean(willHaveIn && willHaveOut) && b.status !== 'completed';
      if (nowComplete) next.status = 'completed';
      await lodge.updateBooking(b.id, next);
      const label = kind === 'in' ? 'check-in' : 'check-out';
      if (timestamp) {
        toast(`${label === 'check-in' ? 'Check-in' : 'Check-out'} recorded for ${b.guest_name}: ${new Date(timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.`);
        log('booking_edited', `${b.guest_name} — actual ${label} recorded: ${new Date(timestamp).toLocaleString('en-GB')}.`);
      } else {
        toast(`The recorded ${label} time for ${b.guest_name} was cleared.`);
        log('booking_edited', `${b.guest_name} — actual ${label} time cleared.`);
      }
      if (nowComplete) {
        toast(`${b.guest_name}'s stay is complete and was moved to Completed Stays.`);
        log('stay_completed', `${b.guest_name} — ${b.total_guests} guests, ${b.check_in} to ${b.check_out}, ref ${b.qb_ref || 'none'} — stay completed (checked in ${willHaveIn ? new Date(willHaveIn).toLocaleString('en-GB') : '—'}, checked out ${willHaveOut ? new Date(willHaveOut).toLocaleString('en-GB') : '—'}).`);
      }
    } catch (err) {
      handleError(err, 'Could not save the check-in/check-out time. Please try again.');
    }
  };

  const handleCancel = async (b: Booking) => {
    try {
      await lodge.deleteBooking(b.id);
      toast(`Booking for ${b.guest_name} was cancelled. The waiting list has been re-checked.`);
      log('booking_cancelled', `${b.guest_name} — ${b.total_guests} guests, ${b.check_in} to ${b.check_out}, ref ${b.qb_ref || 'none'} — was cancelled.`);
    } catch (err) {
      handleError(err, 'Could not cancel the booking. Please try again.');
    }
  };

  const handlePromote = async (w: Booking) => {
    const v = validateBooking({
      roomIds: w.room_ids,
      rooms,
      totalGuests: w.total_guests,
      checkIn: w.check_in,
      checkOut: w.check_out,
      confirmed,
      capacity,
    });
    if (!v.ok) {
      flash(v.error!, 'error');
      return;
    }
    try {
      await lodge.updateBooking(w.id, { status: 'confirmed' });
      toast(`${w.guest_name} was promoted from the Waiting List to a confirmed booking.`);
      log('waiting_promoted', `${w.guest_name} — ${w.total_guests} guests, ${w.check_in} to ${w.check_out} — promoted from the waiting list.`);
    } catch (err) {
      handleError(err, 'Could not promote this booking. Please try again.');
    }
  };

  const handleRemoveWaiting = async (w: Booking) => {
    try {
      await lodge.deleteBooking(w.id);
      toast(`${w.guest_name} was removed from the Waiting List.`);
      log('waiting_removed', `${w.guest_name} — ${w.total_guests} guests, ${w.check_in} to ${w.check_out} — removed from the waiting list.`);
    } catch (err) {
      handleError(err, 'Could not remove this entry. Please try again.');
    }
  };

  const handleRestoreFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoreFile(file);
    setShowRestoreConfirm(true);
  };

  const doRestore = async () => {
    if (!restoreFile) return;
    try {
      const text = await restoreFile.text();
      const payload = JSON.parse(text) as BackupPayload;
      await lodge.restoreBackup(payload);
      toast('Backup restored. All bookings, rooms and settings now match the backup file.');
      log('backup_restored', `A JSON backup taken ${payload.exported_at ? new Date(payload.exported_at).toLocaleString('en-GB') : 'earlier'} was restored.`);
    } catch {
      flash('That file could not be restored. Please make sure you picked a Qhanolla Lodge backup file.', 'error');
    } finally {
      setShowRestoreConfirm(false);
      setRestoreFile(null);
    }
  };

  if (!lodge.loading && !unlocked && !staff) {
    return (
      <PinLock
        expectedPin={settings.front_desk_pin}
        lodgeName="Qhanolla Lodge"
        onUnlock={() => {
          sessionStorage.setItem(PIN_KEY, 'yes');
          setUnlocked(true);
        }}
        onStaffSignIn={(session) => setStaff(session)}
      />
    );
  }

  if (lodge.loading) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] flex items-center justify-center">
        <div className="text-center">
          <RefreshCw size={40} className="animate-spin mx-auto text-[#1e3a2f]" />
          <p className="mt-4 font-bold text-[#1e3a2f] text-lg">Loading the lodge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <header className="bg-[#1e3a2f] text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-4 py-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 mr-auto">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <CalendarRange size={26} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold leading-tight">Qhanolla Lodge</h1>
              <p className="text-xs text-white/75 font-medium">Reception Desk — Rooms, Groups & Capacity</p>
            </div>
          </div>
          {staff && (
            <span className="flex items-center gap-2 bg-white/10 border-2 border-white/25 px-3 py-2 rounded-xl text-xs font-extrabold">
              <UserCheck size={16} /> {staff.email}
            </span>
          )}
          {lodge.offline && (
            <span className="flex items-center gap-2 bg-yellow-400 text-yellow-950 px-3 py-2 rounded-xl text-xs font-extrabold">
              <CloudOff size={16} /> Offline — bookings saved on this PC
            </span>
          )}
          <label className="px-4 py-3 rounded-xl text-sm font-bold border-2 border-white/30 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer flex items-center gap-2">
            <Upload size={18} /> Restore JSON Backup
            <input type="file" accept=".json,application/json" className="hidden" onChange={handleRestoreFilePick} />
          </label>
          <Button color="yellow" onClick={lodge.exportBackup} className="flex items-center gap-2">
            <Download size={18} /> Export JSON Backup
          </Button>
          <Button color="gray" onClick={() => setShowNotes(true)} className="flex items-center gap-2">
            <NotebookPen size={18} /> Room Notes
          </Button>
          <Button color="gray" onClick={() => setShowManage(true)} className="flex items-center gap-2">
            <Settings2 size={18} /> Manage Rooms
          </Button>
          <Button
            color="gray"
            onClick={() => {
              if (staff) {
                void signOutStaff();
                setStaff(null);
              } else {
                sessionStorage.removeItem(PIN_KEY);
                setUnlocked(false);
              }
            }}
            className="flex items-center gap-2"
          >
            <LogOut size={18} /> {staff ? 'Sign Out' : 'Lock'}
          </Button>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 space-y-4">
        {globalMsg && (
          <MessageBanner message={globalMsg.text} kind={globalMsg.kind} onClose={() => setGlobalMsg(null)} />
        )}
        {syncError && (
          <MessageBanner message={syncError} kind="error" onClose={() => setSyncError('')} />
        )}

        <Card title="Cleaning & Kitchen Roster" icon={<Printer size={20} />}>
          <RosterView rooms={rooms} confirmed={confirmed} />
        </Card>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card title="New Booking / Group Request" icon={<ClipboardList size={20} />}>
            <NewBookingForm
              rooms={rooms}
              confirmed={confirmed}
              capacity={capacity}
              onConfirm={handleConfirm}
              onAddToWaiting={handleAddToWaiting}
            />
          </Card>

          <Card title="7-Day Nightly Occupancy & Room Grid" icon={<CalendarRange size={20} />}>
            <OccupancyView rooms={rooms} confirmed={confirmed} capacity={capacity} />
          </Card>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card title="Confirmed Bookings" icon={<Users size={20} />}>
            <BookingsTable
              bookings={confirmed}
              rooms={rooms}
              onEdit={handleEdit}
              onCancel={handleCancel}
              onTogglePayment={handleTogglePayment}
              onRecordCheck={handleRecordCheck}
            />
          </Card>

          <Card title="Waiting List — First In, First Out" icon={<Hourglass size={20} />}>
            <WaitingList
              waitlist={waitlist}
              rooms={rooms}
              checks={checks}
              onPromote={handlePromote}
              onRemove={handleRemoveWaiting}
            />
          </Card>
        </div>

        <Card title="Completed Stays (moved here once checked in AND checked out)" icon={<CheckCheck size={20} />}>
          <CompletedStays stays={completed} rooms={rooms} />
        </Card>

        <Card title="Change Log — Room, Capacity & Cancellation History" icon={<History size={20} />}>
          <ActivityLogView activity={lodge.activity} />
        </Card>

        <p className="text-center text-xs text-gray-500 font-medium py-4">
          Color key: <span className="font-bold text-green-700">GREEN = Available / Space Open</span> ·{' '}
          <span className="font-bold text-yellow-600">YELLOW = Reserved (Deposit Pending)</span> ·{' '}
          <span className="font-bold text-red-700">RED = Paid &amp; Locked / Room Busy</span> ·{' '}
          <span className="font-bold text-blue-700">BLUE = Waiting List</span>
        </p>
      </main>

      {showNotes && (
        <RoomNotesModal rooms={rooms} onSaveNotes={lodge.saveRoomNotes} onClose={() => setShowNotes(false)} />
      )}

      {showManage && (
        <ManageRoomsModal
          rooms={rooms}
          settings={settings}
          onSaveRoom={lodge.updateRoom}
          onSaveSettings={lodge.updateSettings}
          onClose={() => setShowManage(false)}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {showRestoreConfirm && (
        <Modal title="Restore From Backup?" onClose={() => { setShowRestoreConfirm(false); setRestoreFile(null); }}>
          <div className="space-y-4">
            <p className="text-base font-semibold text-gray-800">
              This will replace ALL current bookings, rooms and settings with the contents of the backup file. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button color="red" className="flex-1 py-4 text-base" onClick={doRestore}>
                Yes, Restore Backup
              </Button>
              <Button color="gray" onClick={() => { setShowRestoreConfirm(false); setRestoreFile(null); }}>
                Keep Current Data
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default App;
