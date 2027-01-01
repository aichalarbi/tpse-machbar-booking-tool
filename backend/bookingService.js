const { campusNow, tokenHash } = require("./security");

/**
 * Creates a booking and its related machine assignments atomically.
 * The slot row is locked first so concurrent requests cannot exceed
 * the slot's capacity.
 */
async function createBooking(db, booking) {
    let connection;
    let transactionStarted = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        async function reject(status, message) {
            await connection.rollback();
            transactionStarted = false;
            return { status, body: { message } };
        }

        const [slots] = await connection.query(
            `SELECT
                slot_id,
                capacity,
                TIME_FORMAT(start_time, '%H:%i') AS startTime,
                TIME_FORMAT(end_time, '%H:%i') AS endTime,
                DATE_FORMAT(slot_date, '%Y-%m-%d') AS slotDate
             FROM time_slots
             WHERE slot_id = ? AND slot_date = ?
             FOR UPDATE`,
            [booking.slotId, booking.date]
        );

        if (slots.length === 0) {
            return await reject(404, "The selected time slot was not found.");
        }

        if (booking.enforceFuture && `${booking.date} ${slots[0].startTime}:00` <= campusNow()) {
            return await reject(400, "The selected appointment has already started.");
        }

        let appointmentTypeId = null;

        if (booking.appointmentType !== undefined) {
            const [appointmentTypes] = await connection.query(
                `SELECT appointment_type_id AS id
                 FROM appointment_types
                 WHERE slug = ? AND is_active = TRUE`,
                [booking.appointmentType]
            );

            if (appointmentTypes.length === 0) {
                return await reject(400, "The selected appointment type is not available.");
            }

            appointmentTypeId = appointmentTypes[0].id;

            const [typeSlots] = await connection.query(
                `SELECT 1
                 FROM appointment_type_slots
                 WHERE appointment_type_id = ? AND slot_id = ?`,
                [appointmentTypeId, booking.slotId]
            );

            if (typeSlots.length === 0) {
                return await reject(400, "The selected time slot is not available for this appointment type.");
            }
        }

        // Optional rollout of the general safety prerequisite. A prior
        // Ready, Set, Make reservation permits planning only; staff must still
        // verify actual qualification before equipment use.
        if (booking.enforceTraining && booking.appointmentType === "freies-werkeln") {
            const [qualified] = await connection.query(
                `SELECT q.qualification_id FROM training_qualifications q
                 JOIN training_categories tc ON tc.category_id = q.category_id
                 WHERE q.email = ? AND tc.slug = 'hall-safety'
                   AND q.completed_on <= ? AND q.valid_until > ?`,
                [booking.email, booking.date, booking.date]
            );
            if (!qualified.length) {
                const [planned] = await connection.query(
                    `SELECT b.booking_id FROM bookings b
                     JOIN appointment_types a ON a.appointment_type_id = b.appointment_type_id
                     JOIN time_slots t ON t.slot_id = b.slot_id
                     JOIN time_slots selected ON selected.slot_id = ?
                     LEFT JOIN booking_attendance ba ON ba.booking_id = b.booking_id
                     WHERE b.email = ? AND a.slug = 'ready-set-make'
                       AND TIMESTAMP(t.slot_date, t.end_time) <= TIMESTAMP(selected.slot_date, selected.start_time)
                       AND TIMESTAMP(t.slot_date, t.end_time) > ?
                       AND ba.booking_id IS NULL LIMIT 1`,
                    [booking.slotId, booking.email, campusNow()]
                );
                if (!planned.length) return await reject(409, "Required safety training is missing.");
            }
        }

        const bookedSpots = await countBookings(connection, booking.slotId);
        const capacity = Number(slots[0].capacity);

        if (bookedSpots >= capacity) {
            return await reject(409, "Sorry, this time slot is fully booked.");
        }

        if (booking.machineIds.length > 0) {
            if (appointmentTypeId === null) {
                return await reject(400, "An appointment type is required when machines are selected.");
            }

            const placeholders = booking.machineIds.map(() => "?").join(", ");
            const [eligibleMachines] = await connection.query(
                `SELECT m.machine_id AS id${!booking.extendedDb ? "" : ", ml.capacity AS machineCapacity"}
                 FROM machines m
                 ${!booking.extendedDb ? "" : "LEFT JOIN machine_booking_limits ml ON ml.machine_id = m.machine_id"}
                 JOIN appointment_type_machines atm
                   ON atm.machine_id = m.machine_id
                 WHERE atm.appointment_type_id = ?
                   AND m.is_active = TRUE
                   AND m.machine_id IN (${placeholders})
                 ORDER BY m.machine_id FOR UPDATE`,
                [appointmentTypeId, ...booking.machineIds]
            );

            if (eligibleMachines.length !== booking.machineIds.length) {
                return await reject(400, "One or more selected machines are not available for this appointment type.");
            }

            // Serialize overlapping reservations for each configured machine.
            // No limit is assumed until an administrator configures one.
            for (const machine of eligibleMachines) {
                if (machine.machineCapacity == null) continue;
                const [occupied] = await connection.query(
                    `SELECT bm.booking_id
                     FROM booking_machines bm
                     JOIN bookings b ON b.booking_id = bm.booking_id
                     JOIN time_slots t ON t.slot_id = b.slot_id
                     JOIN time_slots selected ON selected.slot_id = ?
                     WHERE bm.machine_id = ? AND t.slot_date = selected.slot_date
                       AND t.start_time < selected.end_time
                       AND t.end_time > selected.start_time
                     FOR UPDATE`,
                    [booking.slotId, machine.id]
                );
                if (occupied.length >= Number(machine.machineCapacity)) {
                    return await reject(409, "A selected machine is fully booked.");
                }
            }

        }

        const [result] = await connection.query(
            `INSERT INTO bookings
                (first_name, last_name, email, slot_id, appointment_type_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
                booking.firstName,
                booking.lastName,
                booking.email,
                booking.slotId,
                appointmentTypeId
            ]
        );

        if (booking.userId) {
            await connection.query(
                "UPDATE bookings SET user_id = ?, created_at = UTC_TIMESTAMP() WHERE booking_id = ?",
                [booking.userId, result.insertId]
            );
        } else if (booking.managementToken || booking.stampCreatedAt) {
            await connection.query(
                "UPDATE bookings SET created_at = UTC_TIMESTAMP() WHERE booking_id = ?",
                [result.insertId]
            );
        }

        if (booking.managementToken) {
            await connection.query(
                "INSERT INTO booking_management (booking_id, token_hash) VALUES (?, ?)",
                [result.insertId, tokenHash(booking.managementToken)]
            );
        }

        if (booking.machineIds.length > 0) {
            const values = booking.machineIds.map(() => "(?, ?)").join(", ");
            const parameters = booking.machineIds.flatMap(machineId => [result.insertId, machineId]);

            await connection.query(
                `INSERT INTO booking_machines (booking_id, machine_id)
                 VALUES ${values}`,
                parameters
            );
        }

        await connection.commit();
        transactionStarted = false;

        return {
            status: 201,
            body: {
                message: "Appointment saved successfully!",
                booking: {
                    id: result.insertId,
                    name: booking.firstName,
                    nachname: booking.lastName,
                    email: booking.email,
                    datum: booking.date,
                    slotId: booking.slotId,
                    appointmentType: booking.appointmentType ?? null,
                    machineIds: booking.machineIds,
                    uhrzeit: slots[0].startTime,
                    endTime: slots[0].endTime
                },
                availableSpots: capacity - bookedSpots - 1
            }
        };
    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        throw error;
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

async function countBookings(connection, slotId) {
    const [counts] = await connection.query(
        `SELECT COUNT(*) AS booked
         FROM bookings
         WHERE slot_id = ?`,
        [slotId]
    );

    return Number(counts[0].booked);
}

async function listBookings(db, userId = null) {
    const filter = userId === null ? "" : "WHERE b.user_id = ?";
    const [bookings] = await db.query(`
        SELECT
            b.booking_id AS id,
            b.first_name AS name,
            b.last_name AS nachname,
            b.email,
            DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS datum,
            b.slot_id AS slotId,
            TIME_FORMAT(t.start_time, '%H:%i') AS uhrzeit,
            TIME_FORMAT(t.end_time, '%H:%i') AS endTime,
            a.slug AS appointmentType,
            a.name AS appointmentTypeName
        FROM bookings b
        JOIN time_slots t ON b.slot_id = t.slot_id
        LEFT JOIN appointment_types a
          ON a.appointment_type_id = b.appointment_type_id
        ${filter}
        ORDER BY t.slot_date, t.start_time, b.booking_id
    `, userId === null ? [] : [userId]);

    if (bookings.length === 0) {
        return [];
    }

    const placeholders = bookings.map(() => "?").join(", ");
    const bookingIds = bookings.map(booking => booking.id);
    const [machineRows] = await db.query(
        `SELECT
            bm.booking_id AS bookingId,
            m.machine_id AS id,
            m.name
         FROM booking_machines bm
         JOIN machines m ON m.machine_id = bm.machine_id
         WHERE bm.booking_id IN (${placeholders})
         ORDER BY bm.booking_id, m.name`,
        bookingIds
    );

    const machinesByBooking = new Map(bookingIds.map(id => [id, []]));

    for (const machine of machineRows) {
        machinesByBooking.get(machine.bookingId).push({
            id: machine.id,
            name: machine.name
        });
    }

    return bookings.map(booking => {
        const machines = machinesByBooking.get(booking.id);

        return {
            ...booking,
            machineIds: machines.map(machine => machine.id),
            machines
        };
    });
}

module.exports = { createBooking, listBookings };
