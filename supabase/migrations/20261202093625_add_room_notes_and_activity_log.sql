/*
# Room notes and activity log

1. Modified Tables
- `rooms`: new `staff_notes` column (text, default '') so front-desk staff can keep
  a short note under each room (maintenance issues, preferences, etc.).

2. New Tables
- `activity_log`: an append-only record of important front-desk actions.
  - `id` (uuid, primary key)
  - `action` (text) - short type, e.g. 'room_edited', 'capacity_changed', 'booking_cancelled', 'pin_changed'
  - `details` (text) - plain-English description of what changed
  - `created_at` (timestamptz, default now())

3. Security
- Enable RLS on `activity_log`.
- Grant SELECT/INSERT to anon + authenticated (append-only from the app; no update/delete grants).
- Policies: read and insert for anon + authenticated (shared front-desk PIN app, no sign-in).
- Add `activity_log` to the supabase_realtime publication so all computers see new log entries live.
*/

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS staff_notes text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  details text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON activity_log TO anon, authenticated;

DROP POLICY IF EXISTS "activity_log_read" ON activity_log;
CREATE POLICY "activity_log_read" ON activity_log FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
CREATE POLICY "activity_log_insert" ON activity_log FOR INSERT TO anon, authenticated WITH CHECK (true);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'activity_log') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE activity_log;
  END IF;
END $$;
