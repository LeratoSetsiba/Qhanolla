-- Qhanolla merged schema migration
-- Adds Project B columns to existing Project A tables and creates new tables.
-- All statements are idempotent.

-- ── rooms: add code, sort_order, staff_notes; rename is_active → in_service ──

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS code       TEXT;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS staff_notes TEXT;

-- Backfill code from name so NOT NULL can be added
UPDATE rooms SET code = upper(left(regexp_replace(name, '[^a-zA-Z0-9]', '', 'g'), 6))
  WHERE code IS NULL;

-- Drop the old is_active column and add in_service if needed
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name='rooms' AND column_name='is_active') THEN
    ALTER TABLE rooms RENAME COLUMN is_active TO in_service;
  END IF;
END$$;

ALTER TABLE rooms ALTER COLUMN code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS rooms_code_unique ON rooms (code);

-- ── bookings: add missing columns; rename reference → qb_ref ─────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name='bookings' AND column_name='reference') THEN
    ALTER TABLE bookings RENAME COLUMN reference TO qb_ref;
  END IF;
END$$;

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS total_guests    INT  NOT NULL DEFAULT 1;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status  TEXT NOT NULL DEFAULT 'reserved';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS special_requests TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS internal_notes  TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in_at   TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_out_at  TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS version         INT  NOT NULL DEFAULT 1;

-- Drop the old unique constraint on reference if it exists under the old name
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints
             WHERE constraint_name='bookings_reference_key') THEN
    ALTER TABLE bookings DROP CONSTRAINT bookings_reference_key;
  END IF;
END$$;

CREATE UNIQUE INDEX IF NOT EXISTS bookings_qb_ref_idx ON bookings (qb_ref) WHERE qb_ref IS NOT NULL;

-- Add payment_status enum type (use text column with CHECK instead of enum to stay additive)
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_payment_status_check
  CHECK (payment_status IN ('reserved', 'paid'));

-- ── settings table ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES ('lodge_capacity', '60')
  ON CONFLICT (key) DO NOTHING;

-- ── activity_log table ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS activity_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id   UUID NOT NULL REFERENCES admin_users(id),
  action     TEXT NOT NULL,
  details    TEXT,
  entity_id  UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS activity_log_admin_idx  ON activity_log (admin_id);
CREATE INDEX IF NOT EXISTS activity_log_time_idx   ON activity_log (created_at DESC);
CREATE INDEX IF NOT EXISTS activity_log_entity_idx ON activity_log (entity_id) WHERE entity_id IS NOT NULL;

-- ── guests: add id_number if missing ─────────────────────────────────────────

ALTER TABLE guests ADD COLUMN IF NOT EXISTS id_number TEXT;

-- ── admin_users: rename email → username, name → display_name ───────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name='admin_users' AND column_name='email') THEN
    ALTER TABLE admin_users RENAME COLUMN email TO username;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name='admin_users' AND column_name='name') THEN
    ALTER TABLE admin_users RENAME COLUMN name TO display_name;
  END IF;
END$$;

-- Drop old unique constraint if it was on email
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints
             WHERE constraint_name='admin_users_email_key') THEN
    ALTER TABLE admin_users DROP CONSTRAINT admin_users_email_key;
  END IF;
END$$;

ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS display_name TEXT;
UPDATE admin_users SET display_name = username WHERE display_name IS NULL;
ALTER TABLE admin_users ALTER COLUMN display_name SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS admin_users_username_key ON admin_users (username);
