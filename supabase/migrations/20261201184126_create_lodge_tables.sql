/*
# Create Qhanolla Lodge tables

1. New Tables
- `rooms`: the lodge's physical room inventory.
  - `id` (uuid, primary key)
  - `code` (text, unique, e.g. "R101") - the room's short code
  - `name` (text) - display name, renamable by managers
  - `capacity` (integer) - number of beds in the room
  - `sort_order` (integer) - ordering used in grids and tables
- `bookings`: confirmed bookings AND waiting-list entries.
  - `id` (uuid, primary key)
  - `guest_name` (text) - guest or group leader name
  - `phone` (text) - phone / WhatsApp number
  - `total_guests` (integer)
  - `check_in` (date), `check_out` (date) - half-open stay interval
  - `payment_status` (text: 'reserved' = Yellow deposit pending, 'paid' = Red paid & locked)
  - `qb_ref` (text) - manual QuickBooks reference e.g. EST-1042
  - `status` (text: 'confirmed' or 'waiting')
  - `room_ids` (jsonb array of room uuids) - assigned/requested rooms
  - `created_at` (timestamptz) - used for FIFO waiting-list ordering
- `settings`: single-row lodge-wide configuration.
  - `id` (integer, primary key, always 1)
  - `front_desk_pin` (text, default '1234')
  - `lodge_capacity` (integer, default 60) - hard nightly guest ceiling

2. Security
- Enable RLS on all three tables.
- This is a shared single-tenant front-desk app with no user sign-in (shared PIN lock),
  so policies allow `anon` + `authenticated` full CRUD; the PIN gate lives in the app.
- Grant SELECT/INSERT/UPDATE/DELETE on all tables to anon + authenticated (+ service_role).

3. Realtime
- Add rooms, bookings and settings to the supabase_realtime publication so the
  5 front-desk computers stay in sync live.
*/

CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  capacity integer NOT NULL DEFAULT 2,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  total_guests integer NOT NULL DEFAULT 1,
  check_in date NOT NULL,
  check_out date NOT NULL,
  payment_status text NOT NULL DEFAULT 'reserved' CHECK (payment_status IN ('reserved', 'paid')),
  qb_ref text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'waiting')),
  room_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  id integer PRIMARY KEY DEFAULT 1,
  front_desk_pin text NOT NULL DEFAULT '1234',
  lodge_capacity integer NOT NULL DEFAULT 60,
  CONSTRAINT settings_singleton CHECK (id = 1)
);

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON rooms TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bookings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON rooms TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON bookings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON settings TO service_role;

DROP POLICY IF EXISTS "rooms_read" ON rooms;
CREATE POLICY "rooms_read" ON rooms FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "rooms_insert" ON rooms;
CREATE POLICY "rooms_insert" ON rooms FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "rooms_update" ON rooms;
CREATE POLICY "rooms_update" ON rooms FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "rooms_delete" ON rooms;
CREATE POLICY "rooms_delete" ON rooms FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "bookings_read" ON bookings;
CREATE POLICY "bookings_read" ON bookings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "bookings_insert" ON bookings;
CREATE POLICY "bookings_insert" ON bookings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "bookings_update" ON bookings;
CREATE POLICY "bookings_update" ON bookings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "bookings_delete" ON bookings;
CREATE POLICY "bookings_delete" ON bookings FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_read" ON settings;
CREATE POLICY "settings_read" ON settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "settings_insert" ON settings;
CREATE POLICY "settings_insert" ON settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "settings_update" ON settings;
CREATE POLICY "settings_update" ON settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "settings_delete" ON settings;
CREATE POLICY "settings_delete" ON settings FOR DELETE TO anon, authenticated USING (true);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'rooms') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'bookings') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE bookings;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'settings') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE settings;
  END IF;
END $$;
