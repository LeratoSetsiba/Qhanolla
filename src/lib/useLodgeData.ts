import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import type { BackupPayload, Booking, BookingInput, Room, Settings } from './types';

export interface ActivityEntry {
  id: string;
  action: string;
  details: string;
  created_at: string;
}

export async function logActivity(action: string, details: string) {
  const { error } = await supabase.from('activity_log').insert({ action, details });
  if (error) throw error;
}
import { DEFAULT_ROOMS } from './rooms';
import { addDaysISO, todayISO } from './dates';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

const LS_KEY = 'qhanolla_lodge_cache_v1';

interface LodgeData {
  rooms: Room[];
  bookings: Booking[];
  settings: Settings;
}

function defaultSettings(): Settings {
  return { front_desk_pin: '1234', lodge_capacity: 42 };
}

function readLocal(): LodgeData | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LodgeData;
    if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.bookings)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocal(data: LodgeData) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // storage full or blocked - cache is best-effort only
  }
}

export function useLodgeData() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const bootedRef = useRef(false);

  const applyData = useCallback((data: LodgeData) => {
    setRooms(data.rooms);
    setBookings(data.bookings);
    if (data.settings) setSettings({ ...defaultSettings(), ...data.settings });
  }, []);

  const seedIfEmpty = useCallback(async () => {
    const { data: roomRows } = await supabase.from('rooms').select('id');
    const empty = !roomRows || roomRows.length === 0;

    if (empty) {
      const { data: insertedRooms } = await supabase.from('rooms').insert(DEFAULT_ROOMS).select();
      const allRooms: Room[] = insertedRooms ?? [];
      const idOf = (code: string) => allRooms.find((r) => r.code === code)?.id ?? '';
      const roomIds = (codes: string[]) => codes.map(idOf).filter(Boolean);
      const today = todayISO();
      const tomorrow = addDaysISO(today, 1);

      const seedBookings: Omit<Booking, 'id' | 'checked_in_at' | 'checked_out_at'>[] = [
        {
          guest_name: 'Maseru Edu Conference Group',
          phone: '+266 5888 1234',
          total_guests: 36,
          check_in: today,
          check_out: addDaysISO(today, 3),
          payment_status: 'paid',
          qb_ref: 'INV-208',
          status: 'confirmed',
          room_ids: roomIds(['MAL', 'TLH', 'TLO', 'MKH', 'HOL', 'KHA', 'KHO', 'KOE', 'TAU', 'QAL', 'TKG', 'NQE', 'NGJ', 'KHU']),
          created_at: new Date().toISOString(),
        },
        {
          guest_name: 'Lerato Nthabiseng',
          phone: '+266 5744 9921',
          total_guests: 4,
          check_in: tomorrow,
          check_out: addDaysISO(tomorrow, 3),
          payment_status: 'reserved',
          qb_ref: 'EST-311',
          status: 'confirmed',
          room_ids: roomIds(['PHO']),
          created_at: new Date().toISOString(),
        },
        {
          guest_name: 'Butha-Buthe Sports Club',
          phone: '+266 6312 4478',
          total_guests: 16,
          check_in: tomorrow,
          check_out: addDaysISO(tomorrow, 2),
          payment_status: 'reserved',
          qb_ref: 'EST-315',
          status: 'waiting',
          room_ids: roomIds(['PHO', 'TEB', 'HOL', 'KHA', 'KHO', 'KOE', 'TAU', 'QAL']),
          created_at: new Date().toISOString(),
        },
      ];

      const inserted = await supabase.from('bookings').insert(seedBookings).select();
      await supabase.from('activity_log').insert({
        action: 'seed',
        details: 'Lodge opened for the first time: 16 rooms loaded with 3 demo bookings.',
      });
      const { data: settingsRow } = await supabase
        .from('settings')
        .upsert({ id: 1, front_desk_pin: '1234', lodge_capacity: 42 })
        .select()
        .maybeSingle();

      return {
        rooms: allRooms,
        bookings: (inserted.data as Booking[]) ?? [],
        settings: settingsRow
          ? { front_desk_pin: settingsRow.front_desk_pin, lodge_capacity: settingsRow.lodge_capacity }
          : defaultSettings(),
      } as LodgeData;
    }

    // Tables already have data: load it, backfilling anything missing.
    const [roomsRes, bookingsRes, settingsRes, logRes] = await Promise.all([
      supabase.from('rooms').select('*').order('sort_order'),
      supabase.from('bookings').select('*').order('created_at'),
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    if (logRes.data) setActivity(logRes.data as ActivityEntry[]);

    let currentSettings: Settings = settingsRes.data
      ? {
          front_desk_pin: settingsRes.data.front_desk_pin,
          lodge_capacity: settingsRes.data.lodge_capacity,
        }
      : defaultSettings();

    if (!settingsRes.data) {
      const { data: created } = await supabase
        .from('settings')
        .upsert({ id: 1, ...currentSettings })
        .select()
        .maybeSingle();
      if (created) currentSettings = { front_desk_pin: created.front_desk_pin, lodge_capacity: created.lodge_capacity };
    }

    return {
      rooms: (roomsRes.data as Room[]) ?? [],
      bookings: (bookingsRes.data as Booking[]) ?? [],
      settings: currentSettings,
    } as LodgeData;
  }, []);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    (async () => {
      let data: LodgeData | null = null;
      try {
        data = await seedIfEmpty();
        setOffline(false);
      } catch {
        const local = readLocal();
        if (local) {
          data = local;
        }
        setOffline(true);
      }
      if (data) applyData(data);
      else setOffline(true);
      setLoading(false);
    })();
  }, [applyData, seedIfEmpty]);

  // Cache locally after every change so reception can keep working offline.
  useEffect(() => {
    if (loading) return;
    writeLocal({ rooms, bookings, settings });
  }, [rooms, bookings, settings, loading]);

  // Realtime sync across all front-desk computers.
  useEffect(() => {
    const handle = (payload: RealtimePostgresChangesPayload<Booking>) => {
      const newRow = payload.new as Booking | undefined;
      const oldRow = payload.old as Booking | undefined;
      setBookings((prev) => {
        switch (payload.eventType) {
          case 'INSERT':
            return prev.some((b) => b.id === newRow?.id) ? prev : [...prev, newRow!];
          case 'UPDATE':
            return prev.map((b) => (b.id === newRow?.id ? newRow! : b));
          case 'DELETE':
            return prev.filter((b) => b.id !== oldRow?.id);
          default:
            return prev;
        }
      });
    };

    const roomsHandle = (payload: RealtimePostgresChangesPayload<Room>) => {
      const newRow = payload.new as Room | undefined;
      const oldRow = payload.old as Room | undefined;
      setRooms((prev) => {
        switch (payload.eventType) {
          case 'INSERT':
            return prev.some((r) => r.id === newRow?.id) ? prev : [...prev, newRow!].sort((a, b) => a.sort_order - b.sort_order);
          case 'UPDATE':
            return prev.map((r) => (r.id === newRow?.id ? newRow! : r));
          case 'DELETE':
            return prev.filter((r) => r.id !== oldRow?.id);
          default:
            return prev;
        }
      });
    };

    const settingsHandle = (payload: RealtimePostgresChangesPayload<Settings>) => {
      const newRow = payload.new as unknown as Settings | undefined;
      if (newRow) setSettings({ front_desk_pin: newRow.front_desk_pin, lodge_capacity: newRow.lodge_capacity });
    };

    const logHandle = (payload: RealtimePostgresChangesPayload<ActivityEntry>) => {
      const newRow = payload.new as ActivityEntry | undefined;
      if (payload.eventType === 'INSERT' && newRow) {
        setActivity((prev) => (prev.some((e) => e.id === newRow.id) ? prev : [newRow, ...prev]));
      }
    };

    const ch1 = supabase.channel('lodge-bookings').on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, handle).subscribe();
    const ch2 = supabase.channel('lodge-rooms').on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, roomsHandle).subscribe();
    const ch3 = supabase.channel('lodge-settings').on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, settingsHandle).subscribe();
    const ch4 = supabase.channel('lodge-log').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, logHandle).subscribe();

    return () => {
      supabase.removeChannel(ch1);
      supabase.removeChannel(ch2);
      supabase.removeChannel(ch3);
      supabase.removeChannel(ch4);
    };
  }, []);

  const createBooking = useCallback(async (b: BookingInput) => {
    const { data, error } = await supabase.from('bookings').insert(b).select().maybeSingle();
    if (error) throw error;
    if (data) setBookings((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data as Booking]));
    return data as Booking;
  }, []);

  const updateBooking = useCallback(async (id: string, changes: Partial<Booking>) => {
    const { data, error } = await supabase.from('bookings').update(changes).eq('id', id).select().maybeSingle();
    if (error) throw error;
    if (data) setBookings((prev) => prev.map((b) => (b.id === id ? (data as Booking) : b)));
  }, []);

  const deleteBooking = useCallback(async (id: string) => {
    const { error } = await supabase.from('bookings').delete().eq('id', id);
    if (error) throw error;
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const updateRoom = useCallback(async (id: string, changes: Partial<Pick<Room, 'name' | 'capacity' | 'staff_notes'>>) => {
    const { data, error } = await supabase.from('rooms').update(changes).eq('id', id).select().maybeSingle();
    if (error) throw error;
    if (data) setRooms((prev) => prev.map((r) => (r.id === id ? (data as Room) : r)));
  }, []);

  const saveRoomNotes = useCallback(async (id: string, notes: string) => {
    await updateRoom(id, { staff_notes: notes });
  }, [updateRoom]);

  const updateSettings = useCallback(async (changes: Partial<Settings>) => {
    const { data, error } = await supabase.from('settings').update(changes).eq('id', 1).select().maybeSingle();
    if (error) throw error;
    if (data) setSettings({ front_desk_pin: data.front_desk_pin, lodge_capacity: data.lodge_capacity });
  }, []);

  const exportBackup = useCallback(() => {
    const payload: BackupPayload = {
      app: 'Qhanolla Lodge',
      exported_at: new Date().toISOString(),
      rooms,
      bookings,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const now = new Date();
    a.href = url;
    a.download = `qhanolla-backup-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [rooms, bookings, settings]);

  const restoreBackup = useCallback(async (payload: BackupPayload) => {
    if (!payload || !Array.isArray(payload.rooms) || !Array.isArray(payload.bookings)) {
      throw new Error('That file does not look like a Qhanolla Lodge backup. Please check the file and try again.');
    }

    // Simplest safe restore: replace all rows with the backup contents.
    const { error: delErr } = await supabase.from('bookings').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (delErr) throw delErr;
    const { error: delRoomsErr } = await supabase.from('rooms').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (delRoomsErr) throw delRoomsErr;

    if (payload.rooms.length) {
      const { error } = await supabase.from('rooms').insert(
        payload.rooms.map((room) => ({ ...room, id: undefined }))
      );
      if (error) throw error;
    }
    if (payload.bookings.length) {
      const { error } = await supabase.from('bookings').insert(
        payload.bookings.map((booking) => ({ ...booking, id: undefined }))
      );
      if (error) throw error;
    }
    if (payload.settings) {
      await supabase.from('settings').update({
        front_desk_pin: payload.settings.front_desk_pin,
        lodge_capacity: payload.settings.lodge_capacity,
      }).eq('id', 1);
    }

    const [roomsRes, bookingsRes, settingsRes] = await Promise.all([
      supabase.from('rooms').select('*').order('sort_order'),
      supabase.from('bookings').select('*').order('created_at'),
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    applyData({
      rooms: (roomsRes.data as Room[]) ?? [],
      bookings: (bookingsRes.data as Booking[]) ?? [],
      settings: settingsRes.data
        ? { front_desk_pin: settingsRes.data.front_desk_pin, lodge_capacity: settingsRes.data.lodge_capacity }
        : defaultSettings(),
    });
  }, [applyData]);

  return {
    rooms, bookings, settings, loading, offline, activity,
    createBooking, updateBooking, deleteBooking, updateSettings, updateRoom, saveRoomNotes,
    exportBackup, restoreBackup,
  };
}
