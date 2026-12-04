/*
# Add "completed" booking status

1. Modified Tables
- `bookings`: the status check now also allows 'completed' — a stay that has
  both an actual check-in and check-out recorded and is archived from the
  active bookings list. Existing rows are unchanged.

2. Security
- INSERT/UPDATE/DELETE policies updated to accept the new status value under
  the same validation rules as before. Read policy unchanged.
*/

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_allowed;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_allowed
  CHECK (status IN ('confirmed', 'waiting', 'completed'));

DROP POLICY IF EXISTS "bookings_insert" ON bookings;
CREATE POLICY "bookings_insert" ON bookings FOR INSERT
TO anon, authenticated
WITH CHECK (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND jsonb_typeof(room_ids) = 'array'
  AND status IN ('confirmed', 'waiting', 'completed')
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
  AND status IN ('confirmed', 'waiting', 'completed')
  AND payment_status IN ('reserved', 'paid')
);

DROP POLICY IF EXISTS "bookings_delete" ON bookings;
CREATE POLICY "bookings_delete" ON bookings FOR DELETE
TO anon, authenticated
USING (
  total_guests BETWEEN 1 AND 500
  AND check_in < check_out
  AND status IN ('confirmed', 'waiting', 'completed')
);
