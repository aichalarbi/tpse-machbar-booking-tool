# machBAR backend-only handoff — development candidate

Based on the uploaded team snapshot fcc731d (27 December 2026). This update
supersedes the previous backend + database proposal. It changes **only backend/**
and does not include, run, or require a new migration for default V2 operation.
Database V2 itself must already be initialized. The latest main branch schema
has not been downloaded in this workspace; compatibility with the actual team
database must be verified locally before merging.

## Local setup (no schema changes)

1. Keep your existing private .env. Set EXTENDED_DB_ENABLED=false (default).
2. In backend/, run bun install (updates bun.lock for Nodemailer, openid-client,
   and JSZip). Do not use --frozen-lockfile with the old lockfile.
3. For synthetic test data only, set MAIL_MODE=preview and PUBLIC_APP_URL to
   the local frontend URL. No email will be sent in preview mode.
4. Generate a private random 32-byte signing key once:
   bun -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   Put it in .env as BOOKING_LINK_SECRET=<generated hex>. Do not paste the key
   into a message, share it with the frontend, or commit it. Changing the key
   invalidates signed links. Leave blank for plain confirmation without a link.
5. Start your current test V2 database, then bun run start. Default host is
   127.0.0.1. In a separate terminal, bun test and bun run smoke.
6. Do not copy .env.example over existing credentials. No actual user data
   should be used for development. Do not commit the mail-preview directory.

## Features that use the existing V2 database

- Existing appointment types, slots, machine lists, bookings and multi-machine
  selections. The service transaction still locks the slot and protects slot
  capacity. Actual machine-sharing limits require the agreed database table.
- Booking date and input validation, parameterized SQL, restricted CORS,
  bounded input, no error stacks/PII in API error logs.
- Confirmation email after commit. If mail fails, the booking remains saved.
  With no key, a plain receipt invites the visitor to contact machBAR.
- Signed personal booking links use HMAC-SHA256 with a private server key and
  booking id, creation time, contact and slot details. No new token table or
  personal information in the URL. The link can view until appointment end;
  cancellation is allowed before the appointment begins (conservative choice
  until staff attendance data is available). Replays after deleting the booking
  fail; changes to bound details or signing key invalidate the link. Bookings
  lacking a creation timestamp cannot get a signed link.
- Resend confirmation by booking ID and email. Generic response prevents
  direct account enumeration; mail goes only to the stored email, never the
  address supplied by the caller. A process-local rate limiter reduces abuse.
  Production needs shared rate limits, delivery monitoring and an approved
  recovery policy. Older hash-only tokens cannot be reconstructed; a configured
  signing key can issue a new signed link for a booking with its creation time.
- The booking list is no longer public. For local, synthetic-data testing only,
  explicitly set ALLOW_LOCAL_BOOKING_LIST=true with a loopback connection. This
  is refused in NODE_ENV=production. Existing frontend booking-list calls
  therefore return 401 by default until the team integrates real auth.

### Existing-schema API

| Method | Route | Request / response |
|---|---|---|
| GET | /api/health | checks representative V2 tables and columns |
| GET | /api/appointment-types | active types from MySQL |
| GET | /api/slots | optional date and appointmentType query |
| GET | /api/machines | optional slotId and appointmentType query |
| POST | /api/bookings | existing JSON payload; 201 adds confirmationEmail and managementLinkIncluded |
| POST | /api/bookings/manage | JSON { token }; private booking view |
| POST | /api/bookings/cancel | JSON { token }; removes a future reservation atomically |
| POST | /api/bookings/resend-confirmation | JSON { bookingId, email }; generic 202 |
| GET | /api/bookings | authorized only; development-only opt-in as described above |

Email preview files contain personal links. Use synthetic data, do not share
previews, and remove test preview files when finished. The link points to
/buchung-verwalten#token=...; the frontend route does not exist yet. Test with
the manage/cancel API directly, not the current frontend. No frontend files
have been changed.

## Prepared backend features — disabled while database unchanged

With EXTENDED_DB_ENABLED=false, /api/auth, /api/admin, /api/staff,
/api/trainings and /api/privacy return 503. They do not attempt SQL against
missing tables. Do not set true yet. After the database owner approves and
provisions matching tables and HRZ integration is confirmed, test the
following individually with a disposable V2 database. This is not permission
to run DDL or enable automatic deletion.

- Conditional OpenID Connect (openid-client v6), state, nonce, PKCE, verified
  email and issuer/subject identity, expiring server-side sessions. HRZ must
  confirm protocol, issuer, client registration and claim mapping. If SAML
  rather than OIDC is used, replace the adapter. No frontend role selection
  provides real authorization, and no dummy public staff login is shipped.
- Student/visitor own booking list, HiWi participants and attendance, admin
  account/role management. Staff roles assigned only to known verified
  university identities; first admin requires trusted provisioning.
- Staff attendance and qualifying training records, twelve-month expiry,
  renewal, optional hall prerequisite and prior-planned training for booking
  only. Machine-category mapping endpoints and staff eligibility checks reject
  expired, missing and unknown categories. Physical identity and actual safety
  qualification must be verified by staff; this does not establish a completed
  independent-use workflow, especially for guests.
- Admin slot and machine CRUD, configurable machine capacities, statistics.
  Overlaps prevented for newly generated slots. Existing sample slot dates and
  durations unchanged. Schedule preview and confirmed batch creation use a
  three-hour default and configurable weekly rules, with atomic generation.
  Persisted recurring opening-hour templates still require database support.
- Actual XLSX workbook export, using existing V2 booking rows and a date range.
  The HTTP route requires admin session, so it remains disabled in V2-only
  mode. All visitor input is literal text, never an Excel formula.
- Staff approval email service takes an already verified user ID and requested
  hiwi/admin role; sends only to a configured STAFF_APPROVAL_EMAIL. No public
  mail trigger. Actual approval-request persistence and notification trigger
  must be agreed and connected.
- Deletion requests and explicit administrator review (future tables).
  Retention evaluation uses twelve months since actual attendance; warns at
  30 days. Future bookings protected; unknown attendance history goes to
  manual review. Pure approval/postponement validation is prepared, but needs
  a durable decision/hold store and approved workflow. NO scheduler deletes
  inactive users automatically. Do not turn on the destructive review route
  with real data until the AG's deletion policy, backups, staff-account
  handling, proof of identity, race handling and paper-record rules are agreed.

### Additional API route contracts (disabled by default)

- GET /api/admin/bookings/export?from=YYYY-MM-DD&to=YYYY-MM-DD -> XLSX (admin).
- POST /api/admin/schedule/preview -> slots; POST /api/admin/schedule/generate
  requires confirm:true, uses transaction/schedule lock.
  Example body:
  {"from":"2027-01-05","to":"2027-02-05","durationMinutes":180,
  "openings":[{"weekday":2,"startTime":"14:00","endTime":"17:00",
  "capacity":10,"appointmentType":"freies-werkeln"}],"excludedDates":[]}
  Monday=1, Sunday=7. No assumed real opening hours, types or capacities.
- GET/PUT /api/admin/machines/:id/training-categories (admin)
  PUT body {"categoryIds":[1,2]}; a machine requiring only hall safety must
  explicitly have that category configured. Unknown mapping never grants access.
- GET /api/staff/bookings/:id/eligibility (HiWi/admin) -> missing categories,
  unknown machines, qualified, staffVerificationRequired.
- GET /api/trainings (signed-in); GET /api/staff/training-categories (staff);
  POST /api/staff/bookings/:id/trainings {categoryId};
  PUT /api/staff/bookings/:id/attendance {attended};
  GET /api/staff/slots/:id/participants.
- POST/PUT/DELETE /api/admin/slots, POST/PUT /api/admin/machines;
  GET /api/admin/machines, /api/admin/users, /api/admin/statistics;
  PUT /api/admin/users/:id/role.
- GET /api/auth/sso, /api/auth/callback, /api/auth/me; POST /api/auth/logout.
- POST /api/privacy/requests; GET /api/admin/privacy-requests;
  POST /api/admin/privacy-requests/:id/resolve; GET /api/admin/retention-candidates.

## Database handoff for Aicha — conceptual requirements, no migration included

Please agree on existing V2 table/column compatibility and these additional
data needs in the database branch. The candidate code anticipates names from
the previous optional proposal; adjust the backend to Aicha's agreed schema.
This is not a request for the backend branch to create tables.

1. app_user_roles (user_id, role); app_sessions (token_hash, user_id, expires_at);
   oidc_login_attempts (state_hash, browser_hash, verifier, nonce, expires_at).
2. Optional booking_management (booking_id, token_hash, created_at), for the
   earlier random link design. Signed V2 links need no new table; choose one
   final strategy with the team.
3. machine_booking_limits (machine_id, capacity); actual capacities from AG.
4. booking_attendance (booking_id, attended, marked_at, marked_by);
   training_categories (category_id, slug, name);
   machine_training_categories (machine_id, category_id);
   training_qualifications (qualification_id, email or agreed stable person ID,
   category_id, completed_on, valid_until, confirmed_by).
   Confirm guest identity and qualification rules, including how no-show and
   expired general training affect planned bookings.
5. schedule_lock to serialize concurrent slot edits; persistent weekly opening
   hours/exception templates if the AG wants them saved.
6. privacy_requests, plus a retention decision/hold model to store due date,
   notice date, admin decision, reason, hold date, and audit/appropriate purge
   behavior; staff approval requests with resolved status and notified state.
   Agree on a safe deletion/review workflow, not just automatic SQL deletion.
7. For robust production email recovery, delivery/retry tracking, abuse
   prevention across instances and an agreed link recovery policy.

## Tests and next steps

Verification in the workspace: Node syntax checks, 35 unit tests passed (7
original booking tests + prior additions + 14 backend-only tests). Actual XLSX
was opened using openpyxl, including a formula-like string that stayed text.
Bun, Express/MySQL integration, Docker, real SMTP and HRZ were not available
for execution here. Run bun install, bun test and the read-only API smoke
script on your computer. New dependencies need the locally regenerated lockfile.

On a test database, manually create an appointment in the future, check
availability, make a synthetic booking with multiple machines, confirm the
mail preview, view with its token, request resend, cancel and verify capacity
and repeated cancellation failure. Ensure unauthenticated admin/bookings
requests are rejected. The database test uses ordinary booking INSERT/DELETE
only — no schema changes. The future-table tests are mock/unit tests, not
evidence of a real DB migration.

Next week: obtain HRZ/SMTP info and agreed database schema; integrate & run
real role/attendance/training/concurrency/retention tests; wire persistent
opening-hours and approval workflow; hand over endpoints to frontend owners.
Do not deploy the candidate outside local development until these are resolved.

### One-command local verification

`bun run verify:local` starts an isolated temporary backend on a free loopback
port using your existing local V2 database configuration, tests database
health, availability, validation and access controls, and stops its own
server. It does not write bookings. On a disposable local database only,
`bun run verify:local -- --booking-test` additionally creates one uniquely
identified synthetic reservation, verifies two machine selections, email
preview, management link, resend, cancellation and restored availability,
then attempts cleanup of that reservation if an assertion fails. It never
sends a real email, executes schema migrations or alters frontend files.
It needs a future available slot with two configured machines; otherwise the
booking portion reports a blocker. The script was syntax-checked, not run
against MySQL in the preparation workspace.
