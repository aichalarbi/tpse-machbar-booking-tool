# machBAR – Database V2

## Implemented Changes

The existing MySQL database (`machbar_booking`) has been extended with the following tables:

| Table | Purpose |
|---|---|
| `appointment_types` | Stores Freies Werkeln and Ready, Set, Make |
| `machines` | Stores the 10 available machines |
| `appointment_type_machines` | Defines which machines are available for each appointment type |
| `appointment_type_slots` | Links appointment types to time slots |
| `booking_machines` | Supports multiple machines per booking |
| `users` | Stores user profiles |
| `auth_identities` | Prepares authentication and future TU-ID SSO integration |

The existing `bookings` table has also been extended with `appointment_type_id`, `user_id` and `created_at`. All previous bookings and time slots have been preserved.

## For the Backend Team

The new tables can now be used to:

- Retrieve appointment types and machines directly from the database.
- Filter time slots and machines by appointment type.
- Save bookings with multiple selected machines.
- Check machine availability and remaining slot capacity.
- Associate reservations with user accounts.

The existing database connection remains unchanged. Authentication and transactional machine conflict prevention still need to be implemented.

## For the Frontend Team

The hardcoded appointment types, machines and time slots can now be replaced with API responses once the backend endpoints are connected.

Use the appointment identifiers `freies-werkeln` and `ready-set-make`. Machine IDs should be retrieved dynamically from the backend.

## SQL Execution Order

For an existing V1 database, back it up and execute the files in this order:

1. `appointment_types.sql`
2. `machines.sql`
3. `appointment_type_machines.sql`
4. `users.sql`
5. `auth_identities.sql`
6. `update_bookings.sql`
7. `booking_machines.sql`
8. `appointment_type_slots.sql`

For a fresh installation, execute `schema.sql` first. Do not repeat the migration on an already upgraded database.

## Testing

All manual database tests passed, including complete reservations, multiple machine selections, availability calculation, foreign key constraints, duplicate protection and cascade deletion.

`test.sql` contains manual development tests, including intentionally failing queries and local test IDs. It should not be executed automatically.

The current time slots are for development purposes. Final scheduling rules and machine-sharing restrictions still need to be confirmed.
