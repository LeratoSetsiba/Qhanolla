Qhanolla Lodge: Multi-PC Booking & Capacity System

A single-page booking board for Qhanolla Lodge (Lesotho). Every reception PC sees the same live data, double-booking is blocked, and a nightly guest limit is enforced with a first-come-first-served waiting list.

Status: working prototype / pilot. The multi-PC build runs as a published Claude artifact with a shared database. A standalone demo with sample data is included. A production backend (Postgres) is planned, see Roadmap.

Features
Live shared board: bookings made on one PC appear on all others within about a second.
Zero room clashes: a room cannot be confirmed for overlapping dates. Same-day check-out and check-in is allowed.
Nightly guest cap: confirmed guests per night can never exceed MAX_LODGE_CAPACITY (default 60).
Bed check: the chosen rooms must have enough beds for the guest count.
7-day occupancy board: nightly counter plus a colour-coded room matrix (green available, yellow deposit pending, red paid).
Waiting list (FIFO): re-checks automatically on every PC; "Space Open" appears when rooms or capacity free up, with a one-click Promote.
Payment status and QuickBooks reference on every booking; click the badge to toggle Reserved / Paid.
Booking lock: a short lease stops two PCs confirming the same room at the same moment.
Backup and restore: export all bookings to JSON; restore writes back to the shared system (with confirmation).
Light and dark mode, responsive layout, and escaped user input.
Repository contents
File	Purpose
qhanolla-multipc.html	The multi-PC app. Uses a shared document database (claude.use("db")), a short-lease lock and the downloads capability. Runs as a published Claude artifact.
qhanolla-demo.html	Interactive demo. Same screens and rules, backed by a mock database in the browser (localStorage plus cross-tab sync) with sample data. Works offline.
README.md	This file.
Quick start
Try the demo (no setup)
Open qhanolla-demo.html in any modern browser.
Open it in a second tab of the same browser to see live sync.
Things to try:
Confirm a booking onto a busy room (clash is refused).
Enter more guests than the chosen rooms can sleep (refused).
Cancel the conference group, then Promote the waiting-list group.
Press Simulate PC 2 booking to see a remote update arrive.
Reset demo restores the sample data.

Demo data stays in your browser only.

Run the multi-PC version

qhanolla-multipc.html is written for Claude's artifact hosting, whose db, downloads and user capabilities provide the shared storage.

Publish the file as an artifact (declare the db and downloads capabilities).
Share it with each staff member as Contributor or Editor. Viewers can see bookings but cannot change them.
Staff sign in to their Claude account and open the link on each PC.

The file will not sync outside that environment as-is. To self-host, replace the database calls with your own backend (see Architecture).

Rooms

16 rooms. Edit the ROOMS array at the top of the script to change names or capacity.

Category	Rooms	Beds / bathroom
Premium	Malefiloane, Tlhakoaneng, Phokeng	King or twin beds, closed bathroom with bath and shower
Family	Tloung	King or twin beds plus bunk beds (open plan), closed bathroom with shower
Family	Makhoakhoeng	King or twin beds plus a kids' bunk bed, closed bathroom with shower
Standard	Hololo, Khatleng, Kholokoe, Koeneng, Taung, Qalo, Tlokoeng, Nqoe, Ngoajane, Khukhune, Tebeleng	King or twin beds, closed bathroom with shower

Assumed capacities (please confirm): 2 per king/twin room, Tloung 6, Makhoakhoeng 4. These sum to about 38 beds, which is below the 60-guest cap. Set MAX_LODGE_CAPACITY to match the real limit (for example, if 60 covers extra accommodation, or lower it to the actual bed total).

Booking rules
Dates: nights are [check-in, check-out); check-out must be at least one day after check-in.
Beds: total beds in the selected rooms must be at least the guest count.
Room clash: a room cannot be in two confirmed bookings with overlapping nights.
Nightly cap: for every night of the stay, confirmed guests plus the new booking must be at most MAX_LODGE_CAPACITY.
Waiting list: only Waiting entries are queued (oldest first). They are promoted only if rules 1 to 4 pass at that moment.
Data model

Each booking is one document in the bookings collection:

json
{
  "id": "BK-M3X9A2KQ7",
  "guestName": "Maseru Edu Conference Group",
  "guestPhone": "+266 5800 1122",
  "guestCount": 26,
  "checkIn": "2026-12-04",
  "checkOut": "2026-12-07",
  "roomIds": ["Malefiloane", "Hololo"],
  "status": "Confirmed",
  "paymentStatus": "Paid",
  "qbRef": "INV-208",
  "createdAt": 1796000000000
}

status is Confirmed or Waiting; paymentStatus is Reserved or Paid.

Architecture
Reception PCs (browser)
        |
  claude-artifact page  ──  db (shared documents, live snapshots)
        |                    lease lock  (locks/booking)
        └── downloads (JSON backup)

The demo replaces the database with makeMockDb(), which exposes the same small interface:

collection(name).onSnapshot(cb)
collection(name).doc(id).set / update / delete
doc("locks/booking").acquire({ holder, ttlMs })

Swapping in a real backend means writing an adapter with this shape.

Configuration
Setting	Where	Default
MAX_LODGE_CAPACITY	top of script	60
ROOMS (id, name, type, cap, desc)	top of script	16 rooms above
Lock length	withLock / acquire ttlMs	4000 ms
Roadmap
[ ] Confirm bed counts and the nightly limit (bed limit or regulatory limit).
[ ] Move to managed PostgreSQL with staff logins and two roles (Reception, Manager).
[ ] Enforce rules in the database: an exclusion constraint on room and stay dates, and a confirm_booking() function for the nightly cap.
[ ] Audit log and soft-cancel (no hard deletes).
[ ] Scheduled offsite backup and a tested restore drill.
[ ] QuickBooks Online integration (estimates and invoices).
[ ] WhatsApp / SMS confirmations and an online booking-request form.
Known limitations
Validation runs in the browser; the lock reduces but does not eliminate races. Server-side enforcement is on the roadmap.
Restoring a very large backup writes one booking at a time.
No per-user audit trail yet.
Rates, meals, children and check-in times are not modelled.
Contributing

Issues and pull requests are welcome. Please describe the real lodge scenario a change is meant to support.

License

Add a license before publishing (for example MIT) and place it in LICENSE.
