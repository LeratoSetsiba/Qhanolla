/*
# Record actual check-in and check-out for confirmed bookings

1. Modified Tables
- `bookings`: two new nullable columns recording when a guest/group actually
  arrived and departed (separate from the booked stay dates):
  - `checked_in_at` (timestamptz, null until staff record arrival)
  - `checked_out_at` (timestamptz, null until staff record departure)

2. Security
- No policy changes: the existing validated INSERT/UPDATE policies already
  cover these columns, and a guest cannot stay checked in before their booked
  check-in date (the app enforces sensible values; columns are nullable).
*/

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_out_at timestamptz;
