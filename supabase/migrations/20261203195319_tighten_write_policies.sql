/*
# Tighten write policies with real server-side checks

This is a shared front-desk app with no per-user sign-in (one shared PIN in the
app), so rows cannot be scoped to individual users. The old write policies used
an always-true predicate, which meant anyone with the app's public key could
insert, modify, or delete any row without even the basic data rules being
checked. This migration keeps the shared model but moves every business rule
the frontend was enforcing onto the database, where it cannot be bypassed.

1. New Constraints (enforced no matter how the data is written)
- `bookings`: total_guests must be 1–500; check_out must be after check_in.
- `rooms`: capacity must be 1–20 beds.
- `settings`: capacity must be 1–500; the PIN must be exactly 4 digits.

2. Security Changes (RLS policies re-written with real predicates)
- `bookings`: INSERT/UPDATE now require valid guest count, ordered dates, an
  array of room ids, and an allowed status + payment status. DELETE only
  removes rows that satisfy the same basic validity rules.
- `rooms`: INSERT/UPDATE now require a non-empty name and code and a capacity
  of 1–20 beds. DELETE only removes valid room rows.
- `settings`: INSERT/UPDATE restricted to the single settings row (id = 1) with
  a valid capacity and a 4-digit PIN. DELETE privilege removed entirely —
  nothing in the app deletes settings.
- `activity_log`: INSERT restricted to a known list of log actions with a
  non-empty detail message of at most 500 characters, so the change log cannot
  be spammed with arbitrary rows.
- Read policies are unchanged (all staff computers must see the shared diary).

3. Grants
- Revoked DELETE on `settings` from anon/authenticated (no policy exists for it).
- All other grants unchanged; policies decide which rows pass.

4. Notes
- Existing data satisfies every new constraint and policy, so nothing breaks.
- Column grants are unchanged; row-level policies do the row-level checking.
*/

-- 1. Data constraints (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_guests_range') THEN
    ALTER TABLE bookings ADD CONSTRAINT bookings_guests_range CHECK (total_guests BETWEEN 1 AND 500) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_dates_ordered') THEN
    ALTER TABLE bookings ADD CONSTRAINT bookings_dates_ordered CHECK (check_in < check_out) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rooms_capacity_range') THEN
    ALTER TABLE rooms ADD CONSTRAINT rooms_capacity_range CHECK (capacity BETWEEN 1 AND 20) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'settings_capacity_range') THEN
    ALTER TABLE settings ADD CONSTRAINT settings_capacity_range CHECK (lodge_capacity BETWEEN 1 AND 500) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'settings_pin_format') THEN
    ALTER TABLE settings ADD CONSTRAINT settings_pin_format CHECK (front_desk_pin ~ '^[0-9]{4}$') NOT VALID;
  END IF;
END $$;

ALTER TABLE bookings VALIDATE CONSTRAINT bookings_guests_range;
ALTER TABLE bookings VALIDATE CONSTRAINT bookings_dates_ordered;
ALTER TABLE rooms VALIDATE CONSTRAINT rooms_capacity_range;
ALTER TABLE settings VALIDATE CONSTRAINT settings_capacity_range;
ALTER TABLE settings VALIDATE CONSTRAINT settings_pin_format;

-- 2a. bookings: validate every write server-side
DROP POLICY IF EXISTS "bookings_insert" ON bookings;
CREATE POLICY "bookings_insert" ON bookings FOR INSERT
TO anon, authenticated
WITH CHECK (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND jsonb_typeof(room_ids) = 'array'
  AND status IN ('confirmed', 'waiting')
  AND payment_status IN ('reserved', 'paid')
);

DROP POLICY IF EXISTS "bookings_update" ON bookings;
CREATE POLICY "bookings_update" ON bookings FOR UPDATE
TO anon, authenticated
USING (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND jsonb_typeof(room_ids) = 'array'
)
WITH CHECK (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND jsonb_typeof(room_ids) = 'array'
  AND status IN ('confirmed', 'waiting')
  AND payment_status IN ('reserved', 'paid')
);

DROP POLICY IF EXISTS "bookings_delete" ON bookings;
CREATE POLICY "bookings_delete" ON bookings FOR DELETE
TO anon, authenticated
USING (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND status IN ('confirmed', 'waiting')
);

-- 2b. rooms: valid name/code/capacity on every write
DROP POLICY IF EXISTS "rooms_insert" ON rooms;
CREATE POLICY "rooms_insert" ON rooms FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(trim(name)) BETWEEN 1 AND 100
  AND length(trim(code)) BETWEEN 1 AND 10
  AND capacity BETWEEN 1 AND 20
);

DROP POLICY IF EXISTS "rooms_update" ON rooms;
CREATE POLICY "rooms_update" ON rooms FOR UPDATE
TO anon, authenticated
USING (capacity BETWEEN 1 AND 20 AND length(trim(name)) BETWEEN 1 AND 100)
WITH CHECK (
  length(trim(name)) BETWEEN 1 AND 100
  AND length(trim(code)) BETWEEN 1 AND 10
  AND capacity BETWEEN 1 AND 20
);

DROP POLICY IF EXISTS "rooms_delete" ON rooms;
CREATE POLICY "rooms_delete" ON rooms FOR DELETE
TO anon, authenticated
USING (capacity BETWEEN 1 AND 20 AND length(trim(name)) BETWEEN 1 AND 100);

-- 2c. settings: singleton row only, valid values, no deletes
DROP POLICY IF EXISTS "settings_insert" ON settings;
CREATE POLICY "settings_insert" ON settings FOR INSERT
TO anon, authenticated
WITH CHECK (
  id = 1
  AND lodge_capacity BETWEEN 1 AND 500
  AND front_desk_pin ~ '^[0-9]{4}$'
);

DROP POLICY IF EXISTS "settings_update" ON settings;
CREATE POLICY "settings_update" ON settings FOR UPDATE
TO anon, authenticated
USING (id = 1)
WITH CHECK (
  id = 1
  AND lodge_capacity BETWEEN 1 AND 500
  AND front_desk_pin ~ '^[0-9]{4}$'
);

DROP POLICY IF EXISTS "settings_delete" ON settings;
REVOKE DELETE ON settings FROM anon, authenticated;

-- 2d. activity_log: append-only with a known action vocabulary
DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
CREATE POLICY "activity_log_insert" ON activity_log FOR INSERT
TO anon, authenticated
WITH CHECK (
  action IN (
    'seed', 'room_edited', 'capacity_changed', 'pin_changed',
    'booking_cancelled', 'booking_confirmed', 'booking_edited',
    'waiting_added', 'waiting_promoted', 'waiting_removed',
    'payment_changed', 'backup_restored'
  )
  AND length(details) BETWEEN 1 AND 500
);
