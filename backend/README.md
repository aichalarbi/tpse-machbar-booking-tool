# machBAR backend

Express API for slot availability and bookings. Booking and availability data
are stored in MySQL through the `mysql2` connection pool in `db.js`.

## Run locally

From this directory, install dependencies and start the API with Bun:

```bash
bun install
```

Create a local `.env` file with the database connection values used by `db.js`:

```dotenv
DB_HOST=localhost
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=machbar_booking
DB_PORT=3306
```

Start the API:

```bash
bun run start
```

The API listens on `http://localhost:3000`.

## Endpoints

### `GET /api/health`

Checks that the API can query the database.

### `GET /api/appointment-types`

Returns the currently supported appointment type slugs and names.

### `GET /api/slots`

Returns slot ID, date, time range, capacity, booked count, and remaining
capacity. Optional query parameters:

- `date=YYYY-MM-DD`
- `appointmentType=freies-werkeln` or `appointmentType=ready-set-make`

Both filters can be used together.

### `GET /api/machines`

Returns active machines with `id`, `name`, and `description`. Optional query
parameters `appointmentType` and `slotId` restrict the results.

### `GET /api/bookings`

Returns bookings with appointment type and machine selections. This endpoint
currently has no user-level access control and should be treated as a
development API.

### `POST /api/bookings`

Creates a booking. Required JSON fields are `name`, `nachname`, `email`,
`datum` (`YYYY-MM-DD`), and `slotId`. Optional fields are `appointmentType`
(the slug) and `machineIds` (unique positive integer IDs).

Example:

```json
{
  "name": "Nourhen",
  "nachname": "Abid",
  "email": "test@example.com",
  "datum": "2027-01-05",
  "slotId": 1,
  "appointmentType": "freies-werkeln",
  "machineIds": [1, 4]
}
```

The API checks slot capacity and saves the booking and machine assignments in
one database transaction. A selected machine must be active and configured for
the appointment type. The API does not yet enforce a machine-sharing rule
between bookings; that policy still needs to be decided.

## Database setup

The backend requires the V2 tables and columns described in
`../database/README.md`; it has no V1 compatibility path. The current
`../database/schema.sql` does not create the complete V2 structure for a fresh
installation. The database owners need to provision the V2 schema before this
backend can connect.

## Current gaps

- The frontend still needs to submit booking requests and use the machine API
  response instead of its hardcoded machine list.
- There is no `/api/trainings` route or training data model yet.
- Authentication, authorization, booking cancellation, and email confirmations
  are not implemented.
- Machine conflict rules between bookings have not been defined.
- Unit tests use Node's built-in test runner and mock the database. Run them
  with `bun test`; they do not require MySQL or a running API server.

## Backend-only development candidate

See [COMPLETION_HANDOFF.md](COMPLETION_HANDOFF.md) for the updated setup,
feature flags, API contracts and database handoff. No new migration is needed
for the default V2 mode. The descriptions in the original README above
refer to the original API; the new handoff supersedes outdated limitations.
