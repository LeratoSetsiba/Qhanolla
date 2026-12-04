-- Qhanolla Lodge — initial schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enums ────────────────────────────────────────────────────────────────────

CREATE TYPE booking_status AS ENUM (
  'PENDING_POP', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW'
);

CREATE TYPE payment_status AS ENUM ('reserved', 'paid');

-- ── Rooms ────────────────────────────────────────────────────────────────────

CREATE TABLE rooms (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code             TEXT NOT NULL,
  name             TEXT NOT NULL,
  capacity         INT  NOT NULL DEFAULT 1,
  description      TEXT,
  staff_notes      TEXT,
  maintenance_note TEXT,
  sort_order       INT  NOT NULL DEFAULT 0,
  in_service       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX rooms_name_unique ON rooms (lower(name));
CREATE UNIQUE INDEX rooms_code_unique ON rooms (upper(code));

CREATE TABLE room_photos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id    UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  is_cover   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Guests ───────────────────────────────────────────────────────────────────

CREATE TABLE guests (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT,
  phone      TEXT,
  id_number  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX guests_email_idx ON guests (lower(email)) WHERE email IS NOT NULL;

-- ── Bookings ─────────────────────────────────────────────────────────────────

CREATE TABLE bookings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id         UUID NOT NULL REFERENCES guests(id),
  check_in         DATE NOT NULL,
  check_out        DATE NOT NULL,
  total_guests     INT  NOT NULL DEFAULT 1,
  status           booking_status NOT NULL DEFAULT 'PENDING_POP',
  payment_status   payment_status NOT NULL DEFAULT 'reserved',
  qb_ref           TEXT,
  special_requests TEXT,
  internal_notes   TEXT,
  checked_in_at    TIMESTAMPTZ,
  checked_out_at   TIMESTAMPTZ,
  version          INT NOT NULL DEFAULT 1,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX bookings_qb_ref_key ON bookings (qb_ref) WHERE qb_ref IS NOT NULL;

CREATE TABLE booking_rooms (
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  room_id    UUID NOT NULL REFERENCES rooms(id),
  PRIMARY KEY (booking_id, room_id)
);

CREATE TABLE proof_of_payment (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  filename   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Admin ────────────────────────────────────────────────────────────────────

CREATE TABLE admin_users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX admin_users_username_key ON admin_users (lower(username));

CREATE TABLE admin_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id   UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX admin_sessions_admin_id_idx ON admin_sessions (admin_id);

-- ── Audit log ────────────────────────────────────────────────────────────────

CREATE TABLE activity_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id   UUID NOT NULL REFERENCES admin_users(id),
  action     TEXT NOT NULL,
  details    TEXT,
  entity_id  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX activity_log_created_idx ON activity_log (created_at DESC);

-- ── Settings ─────────────────────────────────────────────────────────────────

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES ('lodge_capacity', '60');

-- ── Migration tracking ───────────────────────────────────────────────────────

CREATE TABLE schema_migrations (
  name       TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (name) VALUES ('001_init.sql');
