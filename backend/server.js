
// ============================================================
// 1. IMPORTS
// ============================================================

const express = require("express");
const cors = require("cors");
const db = require("./db");
const { createBooking, listBookings } = require("./bookingService");
const { attachUser, requireRole, newToken } = require("./security");
const { viewBooking, cancelBooking } = require("./bookingManagement");
const { sendConfirmation } = require("./mailer");
const { registerSso } = require("./sso");
const { registerStaffRoutes } = require("./staffRoutes");
const { featureFlags } = require("./features");
const { linkKey, tokenId, signBooking, getBooking, viewSignedBooking, cancelSignedBooking } = require("./signedBookingLinks");
const { createRateLimiter } = require("./rateLimit");
const { registerAdditionalStaffRoutes } = require("./additionalStaffRoutes");
const flags = featureFlags();
const allowResendIp = createRateLimiter({ limit: 10 });
const allowResendBooking = createRateLimiter({ limit: 2 });
const allowBooking = createRateLimiter({ limit: 20 });
const allowManagement = createRateLimiter({ limit: 60 });


// ============================================================
// 2. INITIALIZE THE EXPRESS APPLICATION
// ============================================================

const app = express();

const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
        .split(",").map(value => value.trim()).filter(Boolean)
);
if (process.env.PUBLIC_APP_URL) allowedOrigins.add(new URL(process.env.PUBLIC_APP_URL).origin);

app.use(cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
    credentials: true
}));
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("Referrer-Policy", "no-referrer");
    const origin = req.headers.origin;
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && origin && !allowedOrigins.has(origin)) {
        return res.status(403).json({ message: "Origin not allowed." });
    }
    next();
});
if (flags.extendedDb) app.use(attachUser(db));


// ============================================================
// 3. APPOINTMENT TYPES
// ============================================================

// Supported appointment types.
// These can later be retrieved from the database.

const APPOINTMENT_TYPES = [
    {
        id: "freies-werkeln",
        name: "Freies Werkeln"
    },
    {
        id: "ready-set-make",
        name: "Ready, Set, Make"
    }
];


// ============================================================
// 4. VALIDATION FUNCTIONS
// ============================================================

function isValidDate(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsedDate = new Date(date);

    return !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date;
}


function isValidEmail(email) {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}


function isValidSlotId(slotId) {
    return (
        typeof slotId === "number" ||
        (typeof slotId === "string" && /^\d+$/.test(slotId))
    ) &&
        Number.isSafeInteger(Number(slotId)) &&
        Number(slotId) > 0;
}


function isValidAppointmentType(type) {
    return APPOINTMENT_TYPES.some(
        appointmentType => appointmentType.id === type
    );
}


function isValidMachineIds(machineIds) {
    return Array.isArray(machineIds) && machineIds.length <= 100 &&
        machineIds.every(
            id => Number.isSafeInteger(id) && id > 0
        ) &&
        new Set(machineIds).size === machineIds.length;
}


// ============================================================
// 5. GET ROUTE: APPOINTMENT TYPES
// ============================================================

// GET /api/appointment-types
//
// Returns the appointment types supported by the application.

app.get("/api/appointment-types", async (req, res) => {
    const [types] = await db.query("SELECT slug AS id, name FROM appointment_types WHERE is_active = TRUE ORDER BY appointment_type_id");
    res.status(200).json(types);
});


// ============================================================
// 6. GET ROUTE: AVAILABLE TIME SLOTS
// ============================================================

// GET /api/slots
// Returns all stored time slots.
//
// GET /api/slots?date=2026-11-18
// Returns time slots for a specific date.
//
// GET /api/slots?appointmentType=freies-werkeln
// Returns slots assigned to the selected appointment type.

app.get("/api/slots", async (req, res) => {
    const { date, appointmentType } = req.query;

    if (date !== undefined && !isValidDate(date)) {
        return res.status(400).json({
            message: "Please provide a valid date (YYYY-MM-DD)."
        });
    }

    if (appointmentType !== undefined) {
        if (!isValidAppointmentType(appointmentType)) {
            return res.status(400).json({
                message: "Invalid appointment type."
            });
        }
    }

    try {
        let query = `
            SELECT
                sa.slot_id AS slotId,
                DATE_FORMAT(sa.slot_date, '%Y-%m-%d') AS date,
                TIME_FORMAT(sa.start_time, '%H:%i') AS startTime,
                TIME_FORMAT(sa.end_time, '%H:%i') AS endTime,
                sa.capacity,
                sa.booked_spots AS bookedSpots,
                sa.available_spots AS availableSpots
            FROM slot_availability sa
        `;

        const parameters = [];
        const filters = [];

        if (date !== undefined) {
            filters.push("sa.slot_date = ?");
            parameters.push(date);
        }

        if (appointmentType !== undefined) {
            filters.push(`EXISTS (
                SELECT 1
                FROM appointment_type_slots ats
                JOIN appointment_types a
                  ON a.appointment_type_id = ats.appointment_type_id
                WHERE ats.slot_id = sa.slot_id
                  AND a.slug = ?
                  AND a.is_active = TRUE
            )`);
            parameters.push(appointmentType);
        }

        if (filters.length > 0) {
            query += ` WHERE ${filters.join(" AND ")}`;
        }

        query += " ORDER BY sa.slot_date, sa.start_time";

        const [slots] = await db.query(query, parameters);

        res.status(200).json(slots);

    } catch (error) {
        console.error("Error retrieving time slots:", error.code || error.name);

        res.status(500).json({
            message: "Database error."
        });
    }
});


// ============================================================
// 7. GET ROUTE: MACHINES
// ============================================================

// GET /api/machines
//
// Optional parameters:
// appointmentType - selected appointment type
// slotId          - selected time slot
//
app.get("/api/machines", async (req, res) => {
    const { appointmentType, slotId } = req.query;

    if (
        appointmentType !== undefined &&
        !isValidAppointmentType(appointmentType)
    ) {
        return res.status(400).json({
            message: "Invalid appointment type."
        });
    }

    if (slotId !== undefined && !isValidSlotId(slotId)) {
        return res.status(400).json({
            message: "Invalid time slot ID."
        });
    }

    try {
        let query = `
            SELECT DISTINCT
                m.machine_id AS id,
                m.name,
                m.description${flags.extendedDb ? ", ml.capacity" : ""}
            FROM machines m
            ${flags.extendedDb ? "LEFT JOIN machine_booking_limits ml ON ml.machine_id = m.machine_id" : ""}
            JOIN appointment_type_machines atm
              ON atm.machine_id = m.machine_id
            JOIN appointment_types a
              ON a.appointment_type_id = atm.appointment_type_id
            WHERE m.is_active = TRUE
              AND a.is_active = TRUE
        `;

        const parameters = [];

        if (appointmentType !== undefined) {
            query += " AND a.slug = ?";
            parameters.push(appointmentType);
        }

        if (slotId !== undefined) {
            query += `
              AND EXISTS (
                  SELECT 1
                  FROM appointment_type_slots ats
                  WHERE ats.appointment_type_id = a.appointment_type_id
                    AND ats.slot_id = ?
              )`;
            parameters.push(Number(slotId));
        }

        query += " ORDER BY m.name";

        const [machines] = await db.query(query, parameters);
        if (slotId !== undefined && flags.extendedDb) {
            for (const machine of machines) {
                if (machine.capacity == null) {
                    machine.availableSpots = null;
                    continue;
                }
                const [counts] = await db.query(
                    `SELECT COUNT(*) AS booked FROM booking_machines bm
                     JOIN bookings b ON b.booking_id = bm.booking_id
                     JOIN time_slots t ON t.slot_id = b.slot_id
                     JOIN time_slots selected ON selected.slot_id = ?
                     WHERE bm.machine_id = ? AND t.slot_date = selected.slot_date
                     AND t.start_time < selected.end_time AND t.end_time > selected.start_time`,
                    [Number(slotId), machine.id]
                );
                machine.availableSpots = Math.max(0, Number(machine.capacity) - Number(counts[0].booked));
            }
        }
        res.status(200).json(machines);
    } catch (error) {
        console.error("Error retrieving machines:", error.code || error.name);

        res.status(500).json({
            message: "Database error."
        });
    }
});


// ============================================================
// 8. GET ROUTE: DISPLAY BOOKINGS
// ============================================================

// GET /api/bookings
//
// Staff can see all bookings; other authenticated users see their own.
// The old unauthenticated list is available only through explicit loopback
// synthetic-data testing mode. Never expose real visitor data this way.
//
app.get("/api/bookings", async (req, res) => {
    try {
        const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
        if (!req.user && !(flags.allowLocalBookingList && loopback)) {
            return res.status(401).json({ message: "Sign in first." });
        }
        const all = !req.user || ["hiwi", "admin"].includes(req.user.role);
        const bookings = await listBookings(db, all ? null : req.user.id);
        res.status(200).json(bookings);

    } catch (error) {
        console.error("Error retrieving bookings:", error.code || error.name);

        res.status(500).json({
            message: "Database error."
        });
    }
});


// ============================================================
// 9. POST ROUTE: CREATE A NEW BOOKING
// ============================================================

// POST /api/bookings
//
// Existing required fields:
//
// {
//     "name": "Max",
//     "nachname": "Mustermann",
//     "email": "max@example.com",
//     "datum": "2026-11-18",
//     "slotId": 1
// }
//
// Optional V2 fields supported by this endpoint:
//
// "appointmentType": "freies-werkeln",
// "machineIds": [1, 2, 3]
//
// Machine IDs must be active and configured for the appointment type.

app.post("/api/bookings", async (req, res) => {
    if (flags.production && !flags.extendedDb) return res.status(503).json({ message: "Production booking requires completed safety and database integration." });
    if (!allowBooking(req.ip)) return res.status(429).json({ message: "Too many booking attempts." });
    const {
        name,
        nachname,
        email,
        datum,
        slotId,
        appointmentType,
        machineIds
    } = req.body || {};

    // Validate required fields.

    if (
        typeof name !== "string" || !name.trim() ||
        typeof nachname !== "string" || !nachname.trim() ||
        typeof email !== "string" || !email.trim() ||
        name.trim().length > 100 || nachname.trim().length > 100 || email.trim().length > 254 ||
        !datum ||
        slotId == null
    ) {
        return res.status(400).json({
            message: "Please fill in all required fields."
        });
    }

    // Validate email address.

    if (!isValidEmail(email)) {
        return res.status(400).json({
            message: "Please provide a valid email address."
        });
    }

    // Validate appointment date.

    if (!isValidDate(datum)) {
        return res.status(400).json({
            message: "Please provide a valid appointment date."
        });
    }

    // Validate time slot ID.

    if (!isValidSlotId(slotId)) {
        return res.status(400).json({
            message: "Please provide a valid time slot ID."
        });
    }

    // Validate appointment type if provided.

    if (
        appointmentType !== undefined &&
        !isValidAppointmentType(appointmentType)
    ) {
        return res.status(400).json({
            message: "Invalid appointment type."
        });
    }

    // Validate multiple machine selections if provided.

    if (
        machineIds !== undefined &&
        !isValidMachineIds(machineIds)
    ) {
        return res.status(400).json({
            message: "Machine IDs must be unique positive integers."
        });
    }

    const enforceTraining = flags.enforceTraining;
    if (enforceTraining && !appointmentType) {
        return res.status(400).json({ message: "Appointment type is required." });
    }
    if (req.user && req.user.email.toLowerCase() !== email.trim().toLowerCase()) {
        return res.status(400).json({ message: "Use the email from your signed-in account." });
    }

    try {
        const key = linkKey();
        const managementToken = flags.extendedDb && !key ? newToken() : undefined;
        const result = await createBooking(db, {
            firstName: name.trim(),
            lastName: nachname.trim(),
            email: email.trim().toLowerCase(),
            date: datum,
            slotId: Number(slotId),
            appointmentType,
            machineIds: machineIds || [],
            userId: req.user?.id,
            managementToken,
            stampCreatedAt: true,
            extendedDb: flags.extendedDb,
            enforceFuture: true,
            enforceTraining
        });

        if (result.status === 201) {
            // The booking has committed. Failure to send an email must not
            // report a failed booking (which could prompt a duplicate).
            try {
                let token = managementToken;
                if (key) token = signBooking(await getBooking(db, result.body.booking.id), key);
                result.body.confirmationEmail = await sendConfirmation(result.body.booking, token);
                result.body.managementLinkIncluded = Boolean(token) && ["sent", "preview"].includes(result.body.confirmationEmail);
            } catch (error) {
                console.error("Could not prepare booking confirmation:", error.code || error.name);
                result.body.confirmationEmail = "failed";
                result.body.managementLinkIncluded = false;
            }
        }
        res.status(result.status).json(result.body);
    } catch (error) {
        console.error("Error creating booking:", error.code || error.name);

        res.status(500).json({
            message: "Database error."
        });
    }
});


// ============================================================
// 10. GET ROUTE: SERVER HEALTH CHECK
// ============================================================

// GET /api/health
//
// Checks whether the backend and database are available.

app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");
        await db.query("SELECT created_at, appointment_type_id FROM bookings LIMIT 0");
        await db.query("SELECT 1 FROM appointment_type_slots LIMIT 0");
        await db.query("SELECT 1 FROM booking_machines LIMIT 0");
        if (flags.extendedDb) {
            for (const table of ["booking_management", "machine_booking_limits", "appointment_type_slots",
                "app_sessions", "training_qualifications"]) {
                await db.query(`SELECT 1 FROM ${table} LIMIT 1`);
            }
        }

        res.status(200).json({
            server: "running",
            database: "connected"
        });

    } catch (error) {
        console.error("Database connection error:", error.code || error.name);

        res.status(503).json({
            server: "running",
            database: "unavailable"
        });
    }
});


// ============================================================
// 11. PERSONAL BOOKING MANAGEMENT, SSO AND STAFF ROUTES
// ============================================================

// Tokens travel in JSON, never query strings. GET requests cannot cancel a booking.
app.post("/api/bookings/manage", async (req, res) => {
    if (!allowManagement(req.ip)) return res.status(429).json({ message: "Too many attempts." });
    const token = req.body?.token;
    const booking = tokenId(token)
        ? await viewSignedBooking(db, token, linkKey())
        : flags.extendedDb ? await viewBooking(db, token) : null;
    if (!booking) return res.status(404).json({ message: "Invalid or expired booking link." });
    res.json(booking);
});

app.post("/api/bookings/cancel", async (req, res) => {
    if (!allowManagement(req.ip)) return res.status(429).json({ message: "Too many attempts." });
    const token = req.body?.token;
    const result = tokenId(token)
        ? await cancelSignedBooking(db, token, linkKey())
        : flags.extendedDb ? await cancelBooking(db, token)
            : { status: 404, message: "Invalid or expired booking link." };
    res.status(result.status).json({ message: result.message });
});

// Recovery of the signed V2 link requires no new columns or tables.
// Always email the stored address, and never disclose whether it exists.
app.post("/api/bookings/resend-confirmation", async (req, res) => {
    const { bookingId, email } = req.body || {};
    const response = { message: "If the information matches, a confirmation will be sent if available." };
    if (!allowResendIp(req.ip)) return res.status(429).json({ message: "Too many attempts." });
    if (!isValidSlotId(bookingId) || !isValidEmail(email) || email.length > 254) return res.status(202).json(response);
    if (!allowResendBooking(String(bookingId))) return res.status(202).json(response);
    try {
        const booking = await getBooking(db, Number(bookingId));
        const key = linkKey();
        if (booking && booking.email.toLowerCase() === email.trim().toLowerCase() &&
            booking.datum + " " + booking.endTime + ":00" > require("./security").campusNow()) {
            await sendConfirmation(booking, signBooking(booking, key));
        }
    } catch (error) {
        console.error("Confirmation recovery failed:", error.code || error.name);
    }
    res.status(202).json(response);
});

if (flags.extendedDb) {
    registerSso(app, db);
    registerStaffRoutes(app, db);
    registerAdditionalStaffRoutes(app, db);
} else {
    // Explicitly unavailable, rather than issuing SQL against tables that
    // Aicha has not added. No public privilege bypass or mock login.
    app.use(["/api/auth", "/api/staff", "/api/admin", "/api/trainings", "/api/privacy"], (req, res) => {
        res.status(503).json({ message: "This feature requires the agreed database extension." });
    });
}

// Do not return error stacks, database values or secrets to clients.
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error("API error:", error.code || error.name);
    if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON." });
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Request too large." });
    res.status(500).json({ message: "Server error." });
});

// ============================================================
// 12. START THE SERVER
// ============================================================

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";

app.listen(PORT, HOST, () => {
    console.log(`machBAR server is running on port ${PORT}`);
});
