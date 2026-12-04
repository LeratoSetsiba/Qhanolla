/*
# Add room descriptions

1. Modified Tables
- `rooms`: new nullable `description` column holding the physical room's bed and
  bathroom description (e.g. "King size bed or twin beds, closed bathroom with a
  bath and shower") so front-desk staff can see room details when picking rooms.

2. Security
- No policy changes; the table-wide grants already cover the new column.
*/

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
