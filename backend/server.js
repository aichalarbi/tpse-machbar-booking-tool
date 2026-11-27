
// ============================================================
// 1. IMPORTS
// ============================================================

// Express is used to create our backend server and API routes.
const express = require("express");

// CORS allows our React frontend to communicate with this backend,
// even when the frontend and backend run on different ports.
const cors = require("cors");

// randomUUID generates a unique ID for every new booking.
const { randomUUID } = require("crypto");

const db = require("./db");

// ============================================================
// 2. INITIALIZE THE EXPRESS APPLICATION
// ============================================================

const app = express();

// Enable communication between frontend and backend.
app.use(cors());

// Allow the backend to receive and understand JSON data
// sent by the frontend in a POST request.
app.use(express.json());


// ============================================================
// 3. TEMPORARY TIME SLOT DATA
// ============================================================

// For our demonstration, we use one fixed date.
// Later, these values will come from our MySQL database.

const DEMO_DATE = "2026-11-18";

// Each object represents one bookable time slot.
//
// slotId:        Unique identifier of the time slot.
// date:          Date of the appointment.
// startTime:     Beginning of the appointment.
// endTime:       End of the appointment.
// capacity:      Maximum number of people allowed.
// bookedSpots:   Number of places already reserved.
// availableSpots: Number of places still available.

let timeSlots = [
    {
        slotId: 1,
        date: DEMO_DATE,
        startTime: "08:00",
        endTime: "10:00",
        capacity: 10,
        bookedSpots: 1
    },
    {
        slotId: 2,
        date: DEMO_DATE,
        startTime: "10:00",
        endTime: "12:00",
        capacity: 10,
        bookedSpots: 0
    },
    {
        slotId: 3,
        date: DEMO_DATE,
        startTime: "12:00",
        endTime: "14:00",
        capacity: 10,
        bookedSpots: 0
    }
];


// ============================================================
// 4. TEMPORARY BOOKING STORAGE
// ============================================================

// This array stores the bookings created during the demonstration.
//
// IMPORTANT:
// This is temporary storage in the computer's memory.
// All new bookings disappear when the server is restarted.
//
// The initial booking already represented in slot 1 is counted
// in bookedSpots, but is not stored as an individual booking here.

let bookings = [];


// ============================================================
// 5. HELPER FUNCTION: CALCULATE AVAILABLE PLACES
// ============================================================

// We calculate the remaining places whenever we send slot
// information to the frontend.
//
// Example:
// Capacity = 10
// Booked = 1
// Available = 10 - 1 = 9

function getAvailableSpots(slot) {
    return slot.capacity - slot.bookedSpots;
}


// ============================================================
// 6. GET ROUTE: DISPLAY AVAILABLE TIME SLOTS
// ============================================================

// HTTP GET /api/slots?date=2026-11-18
//
// The frontend uses this route to retrieve all time slots
// for the selected date.
//
// The date is sent as a query parameter in the URL.
//
// Example:
// /api/slots?date=2026-11-18

app.get("/api/slots", async (req, res) => {
    const selectedDate = req.query.date;

    if (!selectedDate) {
        return res.status(400).json({
            message: "Please provide a date."
        });
    }

    try {
        const [slots] = await db.query(
            `SELECT
                slot_id AS slotId,
                DATE_FORMAT(slot_date, '%Y-%m-%d') AS date,
                TIME_FORMAT(start_time, '%H:%i') AS startTime,
                TIME_FORMAT(end_time, '%H:%i') AS endTime,
                capacity,
                booked_spots AS bookedSpots,
                available_spots AS availableSpots
            FROM slot_availability
            WHERE slot_date = ?
            ORDER BY start_time`,
            [selectedDate]
        );

        res.status(200).json(slots);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error."
        });
    }
});

// ============================================================
// 7. GET ROUTE: DISPLAY BOOKINGS
// ============================================================

// HTTP GET /api/bookings
//
// This route is useful for testing with Thunder Client.
// It returns all bookings created since the server started.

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
                TIME_FORMAT(t.start_time, '%H:%i') AS uhrzeit
            FROM bookings b
            JOIN time_slots t ON b.slot_id = t.slot_id
        `);

        res.status(200).json(bookings);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error."
        });
    }
});

// ============================================================
// 8. POST ROUTE: CREATE A NEW BOOKING
// ============================================================

// HTTP POST /api/bookings
//
// The frontend sends the student's information and selected
// time slot to this route.
//
// Expected JSON data:
//
// {
//     "name": "Nourhen",
//     "nachname": "Abid",
//     "email": "example@email.com",
//     "datum": "2026-11-18",
//     "slotId": 1
// }

app.post("/api/bookings", async (req, res) => {
    const { name, nachname, email, datum, slotId } = req.body;

    if (!name?.trim() || !nachname?.trim() ||
        !email?.trim() || !datum || slotId == null) {
        return res.status(400).json({
            message: "Please fill in all fields."
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [slots] = await connection.query(
            `SELECT * FROM time_slots
             WHERE slot_id = ? AND slot_date = ?
             FOR UPDATE`,
            [slotId, datum]
        );

        if (slots.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "The selected time slot was not found."
            });
        }

        const [counts] = await connection.query(
            "SELECT COUNT(*) AS booked FROM bookings WHERE slot_id = ?",
            [slotId]
        );

        if (counts[0].booked >= slots[0].capacity) {
            await connection.rollback();
            return res.status(409).json({
                message: "Sorry, this time slot is fully booked."
            });
        }

        const [result] = await connection.query(
            `INSERT INTO bookings
             (first_name, last_name, email, slot_id)
             VALUES (?, ?, ?, ?)`,
            [name.trim(), nachname.trim(), email.trim(), slotId]
        );

        await connection.commit();

        res.status(201).json({
            message: "Appointment saved successfully!",
            booking: {
                id: result.insertId,
                name,
                nachname,
                email,
                datum,
                slotId: Number(slotId)
            },
            availableSpots: slots[0].capacity - counts[0].booked - 1
        });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: "Database error." });
    } finally {
        connection.release();
    }
});


// ============================================================
// 9. START THE SERVER
// ============================================================

// The backend will listen for requests on port 3000.
//
// Our frontend can communicate with it using:
// http://localhost:3000

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`machBAR server is running on port ${PORT}`);
})
