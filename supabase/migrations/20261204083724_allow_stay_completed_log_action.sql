/*
# Allow "stay_completed" entries in the activity log

1. Modified Objects
- `activity_log` INSERT policy: the action allowlist now includes
  'stay_completed', written automatically when a confirmed booking has both an
  actual check-in and check-out recorded.

2. Security
- Same append-only pattern; only the allowed action list grew by one value.
*/

DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
CREATE POLICY "activity_log_insert" ON activity_log FOR INSERT
TO anon, authenticated
WITH CHECK (
  action IN (
    'seed', 'room_edited', 'capacity_changed', 'pin_changed',
    'booking_cancelled', 'booking_confirmed', 'booking_edited',
    'waiting_added', 'waiting_promoted', 'waiting_removed',
    'payment_changed', 'backup_restored', 'stay_completed'
  )
  AND length(details) BETWEEN 1 AND 500
);
