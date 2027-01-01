const { tokenHash, validToken, campusNow } = require("./security");

const select = `
    SELECT b.booking_id AS id, b.first_name AS name, b.last_name AS nachname,
           b.email, b.slot_id AS slotId, DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS datum,
           TIME_FORMAT(t.start_time, '%H:%i') AS uhrzeit,
           TIME_FORMAT(t.end_time, '%H:%i') AS endTime, a.slug AS appointmentType,
           EXISTS(SELECT 1 FROM booking_attendance ba WHERE ba.booking_id = b.booking_id
                  AND ba.attended = TRUE) AS attended
    FROM booking_management bm
    JOIN bookings b ON b.booking_id = bm.booking_id
    JOIN time_slots t ON t.slot_id = b.slot_id
    LEFT JOIN appointment_types a ON a.appointment_type_id = b.appointment_type_id
    WHERE bm.token_hash = ? AND TIMESTAMP(t.slot_date, t.end_time) > ?
`;

async function findManagedBooking(db, token, lock = false) {
    if (!validToken(token)) return null;
    const [rows] = await db.query(select + (lock ? " FOR UPDATE" : ""), [
        tokenHash(token), campusNow()
    ]);
    return rows[0] || null;
}

async function viewBooking(db, token) {
    const booking = await findManagedBooking(db, token);
    if (!booking) return null;
    const [machines] = await db.query(
        `SELECT m.machine_id AS id, m.name FROM booking_machines bm
         JOIN machines m ON m.machine_id = bm.machine_id WHERE bm.booking_id = ?`, [booking.id]
    );
    return { ...booking, machines, machineIds: machines.map(m => m.id) };
}

async function cancelBooking(db, token) {
    const booking = await findManagedBooking(db, token);
    if (!booking) return { status: 404, message: "Invalid or expired booking link." };
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        // Follow the same slot-first lock ordering as booking creation.
        await connection.query("SELECT slot_id FROM time_slots WHERE slot_id = ? FOR UPDATE", [booking.slotId]);
        const current = await findManagedBooking(connection, token, true);
        if (!current) {
            await connection.rollback();
            return { status: 404, message: "Invalid or expired booking link." };
        }
        if (current.attended) {
            await connection.rollback();
            return { status: 409, message: "An attended appointment cannot be cancelled." };
        }
        // Cascades remove machine assignments and the management token.
        await connection.query("DELETE FROM bookings WHERE booking_id = ?", [current.id]);
        await connection.commit();
        return { status: 200, message: "Booking cancelled." };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { findManagedBooking, viewBooking, cancelBooking };
