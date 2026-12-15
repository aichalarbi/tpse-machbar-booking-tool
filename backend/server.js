
// ============================================================
// 1. IMPORTS
// ============================================================

const express = require("express");
const cors = require("cors");
const db = require("./db");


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
// Future extension:
// Filter appointments by appointment type once the database
// supports the relationship between slots and appointment types.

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

        return res.status(501).json({
            message: "Filtering by appointment type is not available yet."
        });
    }

    try {
        let query = `
            SELECT
                slot_id AS slotId,
                DATE_FORMAT(slot_date, '%Y-%m-%d') AS date,
                TIME_FORMAT(start_time, '%H:%i') AS startTime,
                TIME_FORMAT(end_time, '%H:%i') AS endTime,
                capacity,
                booked_spots AS bookedSpots,
                available_spots AS availableSpots
            FROM slot_availability
        `;

        const parameters = [];

        if (date !== undefined) {
            query += " WHERE slot_date = ?";
            parameters.push(date);
        }

        query += " ORDER BY slot_date, start_time";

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
// TODO:
// Retrieve machines from the database once the corresponding
// tables and relationships have been implemented.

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

    // Machine retrieval requires the new database structure.

    return res.status(501).json({
        message: "Machine retrieval is not available yet."
    });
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
// Future extension:
// Include appointment types and selected machines.

app.get("/api/bookings", async (req, res) => {
    try {
        const [bookings] = await db.query(`
            SELECT
                b.booking_id AS id,
                b.first_name AS name,
                b.last_name AS nachname,
                b.email,
                DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS datum,
                b.slot_id AS slotId,
                TIME_FORMAT(t.start_time, '%H:%i') AS uhrzeit,
                TIME_FORMAT(t.end_time, '%H:%i') AS endTime
            FROM bookings b
            JOIN time_slots t ON b.slot_id = t.slot_id
            ORDER BY t.slot_date, t.start_time
        `);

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
// Prepared fields for the new booking page:
//
// "appointmentType": "freies-werkeln",
// "machineIds": [1, 2, 3]
//
// Appointment types and machine selections cannot be saved
// until the corresponding database structure is available.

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

    // Prevent incomplete bookings.
    // The new fields cannot be permanently saved yet.

    if (
        appointmentType !== undefined ||
        (machineIds !== undefined && machineIds.length > 0)
    ) {
        return res.status(501).json({
            message: "Saving appointment types and selected machines is not available yet."
        });
    }

    let connection;
    let transactionStarted = false;

    try {
        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Lock the selected time slot to prevent overbooking.

        const [slots] = await connection.query(
            `SELECT
                slot_id,
                capacity,
                TIME_FORMAT(start_time, '%H:%i') AS startTime,
                TIME_FORMAT(end_time, '%H:%i') AS endTime
             FROM time_slots
             WHERE slot_id = ? AND slot_date = ?
             FOR UPDATE`,
            [Number(slotId), datum]
        );

        // Check whether the appointment exists.

        if (slots.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: "The selected time slot was not found."
            });
        }

        // Count existing bookings.

        const [counts] = await connection.query(
            `SELECT COUNT(*) AS booked
             FROM bookings
             WHERE slot_id = ?`,
            [Number(slotId)]
        );

        const bookedSpots = Number(counts[0].booked);
        const capacity = Number(slots[0].capacity);

        // Prevent overbooking.

        if (bookedSpots >= capacity) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                message: "Sorry, this time slot is fully booked."
            });
        }

        // Save the booking permanently in MySQL.

        const [result] = await connection.query(
            `INSERT INTO bookings
             (first_name, last_name, email, slot_id)
             VALUES (?, ?, ?, ?)`,
            [
                name.trim(),
                nachname.trim(),
                email.trim(),
                Number(slotId)
            ]
        );

        // TODO:
        // Save selected machines and appointment information
        // using the new database structure.
        //
        // Machine assignments must be saved within the same
        // transaction as the booking.

        await connection.commit();
        transactionStarted = false;

        // Return the saved booking and updated availability.

        res.status(201).json({
            message: "Appointment saved successfully!",
            booking: {
                id: result.insertId,
                name: name.trim(),
                nachname: nachname.trim(),
                email: email.trim(),
                datum,
                slotId: Number(slotId),
                uhrzeit: slots[0].startTime,
                endTime: slots[0].endTime
            },
            availableSpots: capacity - bookedSpots - 1
        });

    } catch (error) {

        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        console.error("Error creating booking:", error);

        res.status(500).json({
            message: "Database error."
        });

    } finally {
        if (connection) {
            connection.release();
        }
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
