const { createHmac, timingSafeEqual } = require("node:crypto");
const { campusNow } = require("./security");

// V2 already has a stable booking ID and creation timestamp. Signing those
// fields with a server-only key avoids creating a token table. No PII is placed
// in the URL. A changed/deleted booking invalidates its old link.
function linkKey(env = process.env) {
    const value = env.BOOKING_LINK_SECRET || "";
    return /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, "hex") : null;
}

function validId(id) {
    return /^[1-9]\d{0,14}$/.test(String(id)) && Number.isSafeInteger(Number(id));
}

function signBooking(booking, key) {
    if (!key || !validId(booking?.id) || !booking.createdAt) return null;
    const binding = JSON.stringify([
        "machbar-booking-v1", String(booking.id), String(booking.slotId),
        booking.email, booking.name, booking.nachname, booking.createdAt,
        booking.datum, booking.uhrzeit, booking.endTime
    ]);
    const signature = createHmac("sha256", key).update(binding).digest("base64url");
    return "v1." + booking.id + "." + signature;
}

function tokenId(token) {
    const match = typeof token === "string" && /^v1\.([1-9]\d{0,14})\.([A-Za-z0-9_-]{43})$/.exec(token);
    return match && validId(match[1]) ? Number(match[1]) : null;
}

function verifyBookingToken(booking, token, key, now = campusNow()) {
    if (!booking || tokenId(token) !== Number(booking.id) ||
        booking.datum + " " + booking.endTime + ":00" <= now) return false;
    const expected = signBooking(booking, key);
    if (!expected) return false;
    return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

async function getBooking(db, id, lock = false) {
    const [rows] = await db.query(
        `SELECT b.booking_id AS id, b.first_name AS name, b.last_name AS nachname,
             b.email, b.slot_id AS slotId,
             DATE_FORMAT(b.created_at, '%Y-%m-%d %H:%i:%s') AS createdAt,
             DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS datum,
             TIME_FORMAT(t.start_time, '%H:%i') AS uhrzeit,
             TIME_FORMAT(t.end_time, '%H:%i') AS endTime,
             a.slug AS appointmentType
         FROM bookings b JOIN time_slots t ON t.slot_id = b.slot_id
         LEFT JOIN appointment_types a ON a.appointment_type_id = b.appointment_type_id
         WHERE b.booking_id = ?` + (lock ? " FOR UPDATE" : ""), [id]
    );
    return rows[0] || null;
}

async function viewSignedBooking(db, token, key) {
    const id = tokenId(token);
    if (!key || !id) return null;
    const booking = await getBooking(db, id);
    if (!verifyBookingToken(booking, token, key)) return null;
    const [machines] = await db.query(
        `SELECT m.machine_id AS id, m.name FROM booking_machines bm
         JOIN machines m ON m.machine_id = bm.machine_id WHERE bm.booking_id = ?`, [id]);
    const { createdAt, ...publicBooking } = booking;
    return { ...publicBooking, machines, machineIds: machines.map(m => m.id) };
}

async function cancelSignedBooking(db, token, key) {
    const id = tokenId(token);
    const invalid = { status: 404, message: "Invalid or expired booking link." };
    if (!key || !id) return invalid;
    const booking = await getBooking(db, id);
    if (!verifyBookingToken(booking, token, key)) return invalid;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query("SELECT slot_id FROM time_slots WHERE slot_id = ? FOR UPDATE", [booking.slotId]);
        const current = await getBooking(connection, id, true);
        if (!verifyBookingToken(current, token, key)) {
            await connection.rollback();
            return invalid;
        }
        // Until attendance storage is integrated, cancellation after the
        // appointment begins could destroy an attendance record unknowingly.
        if (current.datum + " " + current.uhrzeit + ":00" <= campusNow()) {
            await connection.rollback();
            return { status: 409, message: "Please contact machBAR to cancel a started appointment." };
        }
        await connection.query("DELETE FROM bookings WHERE booking_id = ?", [id]);
        await connection.commit();
        return { status: 200, message: "Booking cancelled." };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { linkKey, signBooking, tokenId, verifyBookingToken, getBooking, viewSignedBooking, cancelSignedBooking };
