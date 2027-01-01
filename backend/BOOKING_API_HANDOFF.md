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

## Completion update — personal links and protected bookings

This section supersedes earlier statements about a public booking list.
The backend-only candidate supports V2 without new database tables and
keeps future staff routes disabled until the database and SSO are agreed.

- `POST /api/bookings` still returns the booking, `availableSpots`, and
  `message`. It also returns `confirmationEmail` (`preview`, `sent`,
  `not-configured` or `failed`) and `managementLinkIncluded` (boolean).
  A 201 means the booking is saved even if the email failed.
- `GET /api/bookings` returns 401 when unauthenticated. Do not fetch all
  other visitors' bookings to render "Meine Buchungen". Later, use the
  authenticated owner's bookings or the visitor's private link.
- The email link is `/buchung-verwalten#token=...`. The frontend owners
  need to implement this route. Read the token from the URL fragment,
  remove it from visible URL history, and send it only in JSON to the API.
  Do not persist it in localStorage or log it.
- `POST /api/bookings/manage` with `{"token":"..."}` views the booking;
  404 means the link is invalid, expired or cancelled.
- `POST /api/bookings/cancel` with the same token cancels it. 200 means
  success; 404 means invalid/expired; 409 means the appointment has begun.
  Ask for user confirmation before cancellation. Refresh available slots.
- `POST /api/bookings/resend-confirmation` with
  `{"bookingId":123,"email":"visitor@example.test"}` returns generic 202.
  Show a neutral confirmation rather than disclosing whether a booking exists.
- In the current default configuration, `/api/auth`, `/api/staff`,
  `/api/admin`, `/api/trainings` and `/api/privacy` return 503. They are
  **not** ready for frontend production integration. See COMPLETION_HANDOFF.md
  for the future API list and blockers. Do not simulate authorization using
  the frontend's role selection.

Use only synthetic bookings during development. Mail preview is not email
delivery. The production SMTP settings and university identity integration
remain pending.
