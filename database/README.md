# machBAR – Database V2

MySQL database for managing appointments, reservations, machines,
user profiles and time slot availability.

## Installation

**Requirement:** MySQL 8.4

For a fresh installation, execute the following files in order:

1. `schema.sql` – Creates the complete V2 database structure.
2. `seed.sql` – Populates appointment types and machines.
3. `seed_dev.sql` – Adds sample time slots for local development (optional).

The database name is `machbar_booking`.

Do not execute the fresh-install schema on an existing database.

## Database Structure

| Table | Purpose |
|---|---|
| `time_slots` | Available dates, times and capacities |
| `bookings` | Reservations |
| `appointment_types` | Appointment categories |
| `machines` | Machine catalogue |
| `appointment_type_machines` | Machines available per appointment type |
| `appointment_type_slots` | Slots available per appointment type |
| `booking_machines` | Selected machines per reservation |
| `users` | User profiles |
| `auth_identities` | Authentication identities and future TU-ID SSO support |

The `slot_availability` view calculates booked and remaining spots.

## Backend Configuration

Configure the backend `.env` file using your local MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=machbar_booking
DB_USER=your_database_user
DB_PASSWORD=your_database_password
```

Each developer can run their own local database instance.
Never commit database credentials to GitHub.

## Backend and Frontend Integration

The database supports:

- Appointment type and machine retrieval
- Time slot availability and capacity calculation
- Multiple machine selections per booking
- Appointment-specific machine and slot assignments
- User-linked reservations
- Automatic booking timestamps

Supported appointment identifiers:

- `freies-werkeln`
- `ready-set-make`

Machine and slot IDs should be retrieved dynamically through the backend.

## Testing

The consolidated schema and seed scripts were manually tested
in a separate MySQL database.

Verified development data:

| Object | Count |
|---|---:|
| Tables | 9 |
| Views | 1 |
| Appointment types | 2 |
| Machines | 10 |
| Machine assignments | 13 |
| Development slots | 6 |
| Slot assignments | 9 |

Reservation creation, multiple machine assignments and availability
calculation were tested directly in MySQL.

The existing `test.sql` contains legacy manual tests and intentionally
failing statements. Do not execute it automatically or on production data.

## Legacy SQL Files

Previous V2 SQL files are retained for reference and existing-database
migration purposes. They are not required for fresh installations.

Back up existing databases and review legacy scripts before migration,
as some contain development data and older column defaults.

## Pending Development

- Confirmation of actual booking schedules
- Live backend integration testing
- Training and qualification data model
- Machine conflict prevention
- TU-ID SSO integration
- Shared database hosting, if required

The January 5 and 7, 2027 time slots are development samples
and do not represent confirmed opening hours.
