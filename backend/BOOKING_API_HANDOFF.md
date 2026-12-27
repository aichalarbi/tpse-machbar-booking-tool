# Booking API handoff for the frontend team

The backend `POST /api/bookings` endpoint now accepts appointment type and
machine selections. Frontend submission is still a separate task; no frontend
files were changed as part of this backend work.

## Request

Send JSON to `POST http://localhost:3000/api/bookings`:

```json
{
  "name": "Max",
  "nachname": "Mustermann",
  "email": "max@example.com",
  "datum": "2027-01-05",
  "slotId": 1,
  "appointmentType": "freies-werkeln",
  "machineIds": [1, 4]
}
```

`name`, `nachname`, `email`, `datum`, and `slotId` are required. The date must
use `YYYY-MM-DD`. `appointmentType` is one of `freies-werkeln` or
`ready-set-make`; `machineIds` is an optional array of unique positive integer
IDs. Machine IDs should come from `GET /api/machines`. If machines are
selected, an appointment type is required.

## Available slots

`GET /api/slots` returns all stored slots. It accepts optional `date` and
`appointmentType` filters; the date format is `YYYY-MM-DD` and the appointment
type is a slug. When both are given, both filters apply. The response fields
remain `slotId`, `date`, `startTime`, `endTime`, `capacity`, `bookedSpots`,
and `availableSpots`.

Example: `GET /api/slots?date=2027-01-05&appointmentType=freies-werkeln`

## Available machines

`GET /api/machines` returns active machines configured for at least one active
appointment type. The response is an array of objects with `id`, `name`, and
`description` fields. It accepts optional filters:

- `appointmentType`: restrict to one appointment type slug.
- `slotId`: restrict to machines for appointment types that offer this slot.

Example: `GET /api/machines?appointmentType=freies-werkeln&slotId=1`

The current frontend still loads machines without filters and renders its own
hardcoded list. Its owners should switch the UI to the API response and pass
the selected machine `id` values to `POST /api/bookings` when implementing
submission.

## Booking list

`GET /api/bookings` returns the existing booking fields plus:

- `appointmentType`: the appointment type slug, or `null` for older bookings.
- `appointmentTypeName`: the display name, or `null` for older bookings.
- `machineIds`: selected machine IDs.
- `machines`: selected machine objects with `id` and `name`.

This lets the frontend display appointment type and machine selections without
making one request per booking.

## Responses

- `201`: booking saved; response includes the booking and remaining slot capacity.
- `400`: invalid data, inactive/unavailable appointment type, slot/type mismatch,
  or selected machine not allowed for that appointment type.
- `404`: the slot ID and date do not identify a stored slot.
- `409`: the time slot has reached its capacity.

The API currently stores machine selections but does not reject a machine that
another booking selected for the same time. The machine-sharing rule still
needs a product decision before the backend can enforce it.
