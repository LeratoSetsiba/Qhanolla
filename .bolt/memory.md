# Project memory

## Product intent & audience

- Lodge booking/management app for a real lodge in Lesotho (Sesotho room names).
- Staff-facing: front-desk/booking staff manage room availability, bookings, waiting list, and nightly occupancy ceiling.
- Core features: room picker with tooltips, occupancy matrix, booking management, waiting list with promotion flow, Manage Rooms settings, JSON backup/restore.
- Auth model: no per-user logins; staff share a 4-digit PIN. Front-desk clients access Supabase with the public key, so DB-level constraints are the security backstop.

## Brand personality & voice

- Practical, clear, staff-tool tone — not guest-facing marketing.
- Lesotho identity preserved through real Sesotho room/place names.

## Visual design & UX direction

- React + Vite + Tailwind CSS + lucide-react icons; `@/` path alias for imports.
- Room picker buttons show descriptions as hover tooltips.
- Occupancy matrix header reflects current inventory/ceiling.
- Offline-capable: browser-cached room list; stale cache can be cleared or restored via JSON backup/restore.

## Decisions, constraints & rationale

- Real inventory: 16 named rooms replacing earlier 24 placeholder rooms.
  - Rooms (bath+shower): Malefiloane, Tlhakoaneng, Phokeng — 2 beds each.
  - Family Rooms: Tloung (king/twin + bunks, shower), Makhoakhoeng (king/twin + 1 bunk, shower) — 4 beds each.
  - Standard Rooms (shower): Hololo, Khatleng, Kholokoe, Koeneng, Taung, Qalo, Tlokoeng, Nqoe, Ngoajane, Khukhune, Tebeleng — 2 beds each.
- Total real beds = 42; nightly lodge ceiling adjustable in Manage Rooms.
- Supabase stores rooms, bookings, settings, activity_log; demo/seed data maintained in a data hook for fresh installs.
- Rooms table includes a description field (bed + bathroom details).
- Demo bookings rebalanced to fit 42-bed ceiling: Maseru Edu Conference Group (36 guests / 14 rooms), Lerato Nthabiseng in Phokeng, Butha-Buthe Sports Club (16 guests, waiting list) blocked by nightly ceiling to keep promotion demo working.
- Browser caches may retain old 24-room list offline; workaround: clear site data or use Restore JSON Backup.
- Security hardening (RLS): all write policies were `true`; replaced with server-side checks since no user accounts exist to scope rows by.
  - bookings: guest_count 1–500, check-out after check-in, validated room/status values.
  - rooms: required name + code, beds 1–20.
  - settings: singleton row only (delete blocked), capacity 1–500, PIN must be exactly 4 digits.
  - activity_log: allowlist of action types, capped message length (anti-flood).
  - App code unchanged; existing data passes the new constraints; security linter reports zero findings.

## Open questions & assumptions

- Assume king/twin rooms sleep 2; bunk-family rooms sleep 4 (2 main + 2 bunks).
- Assume nightly ceiling governs blocking reason for waiting-list demo (not per-room bed count).
- No confirmation whether per-room max-occupancy should be configurable beyond bed count.
- No confirmation whether descriptions should appear in guest-facing views (currently staff tooltips only).
- Shared-PIN auth means writes are only constrained by DB validation, not by user identity; acceptable until per-staff accounts are requested.