
// ============================================================
// 1. IMPORTS
// ============================================================

const express = require("express");
const cors = require("cors");
const db = require("./db");
const { createBooking, listBookings } = require("./bookingService");


// ============================================================
// 2. INITIALIZE THE EXPRESS APPLICATION
// ============================================================

const app = express();

app.use(cors());
app.use(express.json());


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
    return Array.isArray(machineIds) &&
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

app.get("/api/appointment-types", (req, res) => {
    res.status(200).json(APPOINTMENT_TYPES);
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
        console.error("Error retrieving time slots:", error);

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
                m.description
            FROM machines m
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
        res.status(200).json(machines);
    } catch (error) {
        console.error("Error retrieving machines:", error);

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
// Returns all bookings permanently stored in MySQL.
//
// Development and testing only:
// Authentication and access restrictions are still pending.
//
app.get("/api/bookings", async (req, res) => {
    try {
        const bookings = await listBookings(db);
        res.status(200).json(bookings);

    } catch (error) {
        console.error("Error retrieving bookings:", error);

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

    try {
        const result = await createBooking(db, {
            firstName: name.trim(),
            lastName: nachname.trim(),
            email: email.trim(),
            date: datum,
            slotId: Number(slotId),
            appointmentType,
            machineIds: machineIds || []
        });

        res.status(result.status).json(result.body);
    } catch (error) {
        console.error("Error creating booking:", error);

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

        res.status(200).json({
            server: "running",
            database: "connected"
        });

    } catch (error) {
        console.error("Database connection error:", error);

        res.status(503).json({
            server: "running",
            database: "unavailable"
        });
    }
});


// ============================================================
// 11. START THE SERVER
// ============================================================

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`machBAR server is running on port ${PORT}`);
});
