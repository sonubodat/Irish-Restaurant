# Database

Phase 1 has none. Requests go by email; content is in `src/data/*.json`.

## Phase 2 draft (Supabase PostgreSQL)

| Table | Key columns |
|---|---|
| dining_tables | id, label, seats, active |
| service_hours | weekday, opens, closes, slot_minutes |
| closures | date, reason |
| bookings | id, guest_name, email, phone, party_size, starts_at, ends_at, status, hold_expires_at, created_at |
| booking_tables | booking_id, table_id, during (tstzrange), active |
| payments | id, booking_id, stripe_session_id (unique), amount_cents, status |
| stripe_events | event_id (primary key) |
| admins | user_id, role |

Booking status: held, confirmed, cancelled, expired, completed, no_show.

## Integrity
- No double booking: an exclusion constraint on `booking_tables (table_id WITH =, during WITH &&) WHERE active` (needs `btree_gist`).
- Create a booking and its table rows in one transaction.
- Expired holds are released by a scheduled job.
- `stripe_events` stops a webhook being processed twice.
- Row Level Security on every table; the service key stays in the Worker.

## Decide before building
Table capacity, table combining, slot length, hours, what the payment is for (reservation deposit, event deposit or fee), cancellation and refund rules, admin duties, data retention.
