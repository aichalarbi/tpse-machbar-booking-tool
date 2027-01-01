const { requireRole, campusNow } = require("./security");
const { findManagedBooking } = require("./bookingManagement");
const { tokenId, linkKey, viewSignedBooking } = require("./signedBookingLinks");
const { retentionStatus } = require("./policies");

const staff = requireRole("hiwi", "admin");
const admin = requireRole("admin");
const signedIn = requireRole("visitor", "student", "hiwi", "admin");
const validId = n => Number.isSafeInteger(Number(n)) && /^[1-9]\d*$/.test(String(n));
const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const dateValid = value => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};
const timeValid = value => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

async function transaction(db, work) {
    const c = await db.getConnection();
    try {
        await c.beginTransaction();
        const result = await work(c);
        if (result.status >= 400) await c.rollback();
        else await c.commit();
        return result;
    } catch (error) {
        await c.rollback();
        throw error;
    } finally {
        c.release();
    }
}
const result = (status, message, data = {}) => ({ status, body: { message, ...data } });
const reply = (res, r) => res.status(r.status).json(r.body);

function validateSlot(body) {
    if (!body || !dateValid(body.date) || !timeValid(body.startTime) ||
        !timeValid(body.endTime) || body.startTime >= body.endTime ||
        !Number.isInteger(body.capacity) || body.capacity < 1 || body.capacity > 10000 ||
        !["freies-werkeln", "ready-set-make"].includes(body.appointmentType)) return false;
    return true;
}

async function saveSlot(db, body, slotId = null) {
    if (!validateSlot(body)) return result(400, "Invalid date, time, capacity or appointment type.");
    if (body.date + " " + body.startTime + ":00" <= campusNow()) return result(400, "Choose a future appointment.");
    return transaction(db, async c => {
        await c.query("SELECT id FROM schedule_lock WHERE id = 1 FOR UPDATE");
        const [types] = await c.query("SELECT appointment_type_id AS id FROM appointment_types WHERE slug = ? AND is_active = TRUE", [body.appointmentType]);
        if (!types.length) return result(400, "Appointment type unavailable.");
        if (slotId !== null) {
            const [existing] = await c.query("SELECT slot_id FROM time_slots WHERE slot_id = ? FOR UPDATE", [slotId]);
            if (!existing.length) return result(404, "Slot not found.");
            const [booked] = await c.query("SELECT booking_id FROM bookings WHERE slot_id = ? FOR UPDATE", [slotId]);
            if (booked.length) return result(409, "Existing bookings must be handled before changing this appointment.");
        }
        const [overlaps] = await c.query(
            `SELECT slot_id FROM time_slots WHERE slot_date = ?
             AND start_time < ? AND end_time > ? AND (? IS NULL OR slot_id <> ?) FOR UPDATE`,
            [body.date, body.endTime, body.startTime, slotId, slotId]
        );
        if (overlaps.length) return result(409, "An appointment already overlaps this time.");
        let id = slotId;
        if (id === null) {
            const [inserted] = await c.query(
                "INSERT INTO time_slots (slot_date, start_time, end_time, capacity) VALUES (?, ?, ?, ?)",
                [body.date, body.startTime, body.endTime, body.capacity]
            );
            id = inserted.insertId;
        } else {
            await c.query("UPDATE time_slots SET slot_date = ?, start_time = ?, end_time = ?, capacity = ? WHERE slot_id = ?",
                [body.date, body.startTime, body.endTime, body.capacity, id]);
            await c.query("DELETE FROM appointment_type_slots WHERE slot_id = ?", [id]);
        }
        await c.query("INSERT INTO appointment_type_slots (appointment_type_id, slot_id) VALUES (?, ?)", [types[0].id, id]);
        return result(slotId === null ? 201 : 200, "Appointment saved.", { slotId: id });
    });
}

async function getTrainings(db, email) {
    const [rows] = await db.query(
        `SELECT q.qualification_id AS id, c.slug AS category, c.name,
                DATE_FORMAT(q.completed_on, '%Y-%m-%d') AS abgeschlossenAm,
                DATE_FORMAT(q.valid_until, '%Y-%m-%d') AS gueltigBis,
                IF(q.valid_until > ?, 'Gültig', 'Abgelaufen') AS status
         FROM training_qualifications q JOIN training_categories c ON c.category_id = q.category_id
         WHERE q.email = ? ORDER BY c.name`, [campusNow().slice(0,10), email]
    );
    return rows;
}

function registerStaffRoutes(app, db) {
    app.get("/api/trainings", signedIn, async (req, res) => {
        res.json(await getTrainings(db, req.user.email));
    });
    app.get("/api/staff/training-categories", staff, async (req, res) => {
        const [rows] = await db.query("SELECT category_id AS id, slug, name FROM training_categories ORDER BY name");
        res.json(rows);
    });
    app.get("/api/staff/slots/:id/participants", staff, async (req, res) => {
        if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid slot ID." });
        const [rows] = await db.query(
            `SELECT b.booking_id AS id, b.first_name AS name, b.last_name AS nachname,
                    b.email, a.attended FROM bookings b
             LEFT JOIN booking_attendance a ON a.booking_id = b.booking_id
             WHERE b.slot_id = ? ORDER BY b.last_name, b.first_name`, [Number(req.params.id)]
        );
        // Small appointment capacity; include the machine selections and training status.
        for (const row of rows) {
            const [machines] = await db.query(
                `SELECT m.machine_id AS id, m.name FROM booking_machines bm
                 JOIN machines m ON m.machine_id = bm.machine_id WHERE bm.booking_id = ?`, [row.id]
            );
            row.machines = machines;
            row.trainings = await getTrainings(db, row.email);
        }
        res.json(rows);
    });
    app.put("/api/staff/bookings/:id/attendance", staff, async (req, res) => {
        if (!validId(req.params.id) || typeof req.body?.attended !== "boolean") {
            return res.status(400).json({ message: "Invalid attendance request." });
        }
        const r = await transaction(db, async c => {
            const [rows] = await c.query(
                `SELECT b.booking_id, DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS date,
                        TIME_FORMAT(t.start_time, '%H:%i:%s') AS startTime
                 FROM bookings b JOIN time_slots t ON t.slot_id = b.slot_id
                 WHERE b.booking_id = ? FOR UPDATE`, [Number(req.params.id)]
            );
            if (!rows.length) return result(404, "Booking not found.");
            if (rows[0].date + " " + rows[0].startTime > campusNow()) return result(409, "Appointment has not started.");
            await c.query(
                `INSERT INTO booking_attendance (booking_id, attended, marked_at, marked_by)
                 VALUES (?, ?, UTC_TIMESTAMP(), ?) ON DUPLICATE KEY UPDATE attended = ?,
                 marked_at = UTC_TIMESTAMP(), marked_by = ?`,
                [Number(req.params.id), req.body.attended, req.user.id, req.body.attended, req.user.id]
            );
            return result(200, "Attendance saved.");
        });
        reply(res, r);
    });
    app.post("/api/staff/bookings/:id/trainings", staff, async (req, res) => {
        if (!validId(req.params.id) || !validId(req.body?.categoryId)) return res.status(400).json({ message: "Invalid training request." });
        const r = await transaction(db, async c => {
            const [rows] = await c.query(
                `SELECT b.email, DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS completedOn
                 FROM bookings b JOIN booking_attendance ba ON ba.booking_id = b.booking_id
                 JOIN time_slots t ON t.slot_id = b.slot_id
                 WHERE b.booking_id = ? AND ba.attended = TRUE FOR UPDATE`, [Number(req.params.id)]
            );
            if (!rows.length) return result(409, "Attendance must be confirmed first.");
            const [category] = await c.query("SELECT category_id FROM training_categories WHERE category_id = ?", [Number(req.body.categoryId)]);
            if (!category.length) return result(404, "Training category not found.");
            await c.query(
                `INSERT INTO training_qualifications (email, category_id, completed_on, valid_until, confirmed_by)
                 VALUES (?, ?, ?, DATE_ADD(?, INTERVAL 12 MONTH), ?)
                 ON DUPLICATE KEY UPDATE
                   confirmed_by = IF(completed_on <= ?, ?, confirmed_by),
                   valid_until = GREATEST(valid_until, DATE_ADD(?, INTERVAL 12 MONTH)),
                   completed_on = GREATEST(completed_on, ?)`,
                [rows[0].email, Number(req.body.categoryId), rows[0].completedOn, rows[0].completedOn,
                    req.user.id, rows[0].completedOn, req.user.id, rows[0].completedOn, rows[0].completedOn]
            );
            return result(200, "Qualification saved.");
        });
        reply(res, r);
    });

    app.post("/api/admin/slots", admin, async (req, res) => reply(res, await saveSlot(db, req.body)));
    app.put("/api/admin/slots/:id", admin, async (req, res) => {
        if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid slot ID." });
        reply(res, await saveSlot(db, req.body, Number(req.params.id)));
    });
    app.delete("/api/admin/slots/:id", admin, async (req, res) => {
        if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid slot ID." });
        reply(res, await transaction(db, async c => {
            const id = Number(req.params.id);
            await c.query("SELECT id FROM schedule_lock WHERE id = 1 FOR UPDATE");
            const [rows] = await c.query("SELECT slot_id FROM time_slots WHERE slot_id = ? FOR UPDATE", [id]);
            if (!rows.length) return result(404, "Slot not found.");
            const [bookings] = await c.query("SELECT booking_id FROM bookings WHERE slot_id = ? FOR UPDATE", [id]);
            if (bookings.length) return result(409, "Cannot delete an appointment with bookings.");
            await c.query("DELETE FROM appointment_type_slots WHERE slot_id = ?", [id]);
            await c.query("DELETE FROM time_slots WHERE slot_id = ?", [id]);
            return result(200, "Appointment deleted.");
        }));
    });

    app.get("/api/admin/machines", admin, async (req, res) => {
        const [rows] = await db.query(
            `SELECT m.machine_id AS id, m.name, m.description, m.is_active AS active,
                    ml.capacity FROM machines m LEFT JOIN machine_booking_limits ml ON ml.machine_id = m.machine_id ORDER BY m.name`);
        res.json(rows);
    });
    async function saveMachine(req, res, id) {
        const { name, description = null, active = true, capacity = null, appointmentTypes } = req.body || {};
        if (!text(name, 150) || (description !== null && typeof description !== "string") ||
            typeof active !== "boolean" || (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)) ||
            !Array.isArray(appointmentTypes) || [...new Set(appointmentTypes)].length !== appointmentTypes.length ||
            appointmentTypes.some(t => !["freies-werkeln","ready-set-make"].includes(t))) {
            return res.status(400).json({ message: "Invalid machine details." });
        }
        reply(res, await transaction(db, async c => {
            let machineId = id;
            if (id === null) {
                const [r] = await c.query("INSERT INTO machines (name, description, is_active) VALUES (?, ?, ?)", [name.trim(), description, active]);
                machineId = r.insertId;
            } else {
                const [rows] = await c.query("SELECT machine_id FROM machines WHERE machine_id = ? FOR UPDATE", [id]);
                if (!rows.length) return result(404, "Machine not found.");
                await c.query("UPDATE machines SET name = ?, description = ?, is_active = ? WHERE machine_id = ?", [name.trim(), description, active, id]);
            }
            if (capacity === null) await c.query("DELETE FROM machine_booking_limits WHERE machine_id = ?", [machineId]);
            else await c.query(`INSERT INTO machine_booking_limits (machine_id, capacity) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE capacity = ?`, [machineId, capacity, capacity]);
            await c.query("DELETE FROM appointment_type_machines WHERE machine_id = ?", [machineId]);
            for (const type of appointmentTypes) {
                await c.query(`INSERT INTO appointment_type_machines (appointment_type_id, machine_id)
                    SELECT appointment_type_id, ? FROM appointment_types WHERE slug = ?`, [machineId, type]);
            }
            return result(id === null ? 201 : 200, "Machine saved.", { id: machineId });
        }));
    }
    app.post("/api/admin/machines", admin, (req, res) => saveMachine(req, res, null));
    app.put("/api/admin/machines/:id", admin, (req, res) => {
        if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid machine ID." });
        return saveMachine(req, res, Number(req.params.id));
    });
    app.get("/api/admin/users", admin, async (req, res) => {
        const [rows] = await db.query(`SELECT u.user_id AS id, u.first_name AS name, u.last_name AS nachname, u.email,
            COALESCE(r.role, 'visitor') AS role, u.is_active AS active
            FROM users u LEFT JOIN app_user_roles r ON r.user_id = u.user_id ORDER BY u.last_name`);
        res.json(rows);
    });
    app.put("/api/admin/users/:id/role", admin, async (req, res) => {
        const id = Number(req.params.id);
        const role = req.body?.role;
        if (!validId(req.params.id) || !["visitor","student","hiwi","admin"].includes(role) || id === req.user.id) {
            return res.status(400).json({ message: "Invalid role change; cannot change your own role." });
        }
        // Only university-authenticated identities can be granted staff roles.
        const [rows] = await db.query("SELECT user_id FROM auth_identities WHERE user_id = ? AND provider = 'tu-oidc'", [id]);
        if (!rows.length) return res.status(404).json({ message: "Verified university account not found." });
        await db.query("INSERT INTO app_user_roles (user_id, role) VALUES (?, ?) ON DUPLICATE KEY UPDATE role = ?", [id, role, role]);
        res.json({ message: "Role updated." });
    });

    app.get("/api/admin/statistics", admin, async (req, res) => {
        const [rows] = await db.query(`SELECT (SELECT COUNT(*) FROM users) AS users,
             (SELECT COUNT(*) FROM bookings) AS bookings,
             (SELECT COUNT(*) FROM time_slots) AS slots,
             (SELECT COUNT(*) FROM booking_attendance WHERE attended = TRUE) AS attended,
             (SELECT COUNT(*) FROM training_qualifications WHERE valid_until > ?) AS validTrainings,
             (SELECT COUNT(*) FROM booking_machines) AS machineReservations`, [campusNow().slice(0,10)]);
        res.json(rows[0]);
    });

    // A personal booking link or an authenticated account can request review.
    app.post("/api/privacy/requests", async (req, res) => {
        const managed = req.user ? null : tokenId(req.body?.token)
            ? await viewSignedBooking(db, req.body.token, linkKey())
            : await findManagedBooking(db, req.body?.token);
        const email = req.user?.email || managed?.email;
        if (!email) return res.status(401).json({ message: "Sign in or provide a valid booking link." });
        await db.query(`INSERT INTO privacy_requests (email)
            SELECT ? WHERE NOT EXISTS (SELECT 1 FROM privacy_requests WHERE email = ? AND resolved_at IS NULL)`, [email, email]);
        res.status(202).json({ message: "Deletion request submitted for administrator review." });
    });
    app.get("/api/admin/privacy-requests", admin, async (req, res) => {
        const [rows] = await db.query("SELECT request_id AS id, email, requested_at AS requestedAt FROM privacy_requests WHERE resolved_at IS NULL ORDER BY requested_at");
        res.json(rows);
    });
    app.post("/api/admin/privacy-requests/:id/resolve", admin, async (req, res) => {
        if (!validId(req.params.id) || !["delete", "reject"].includes(req.body?.decision)) {
            return res.status(400).json({ message: "Invalid privacy decision." });
        }
        reply(res, await transaction(db, async c => {
            const id = Number(req.params.id);
            const [requests] = await c.query(
                "SELECT email FROM privacy_requests WHERE request_id = ? AND resolved_at IS NULL FOR UPDATE", [id]
            );
            if (!requests.length) return result(404, "Open request not found.");
            const email = requests[0].email;
            if (req.body.decision === "delete") {
                const [users] = await c.query(
                    `SELECT u.user_id AS id, COALESCE(r.role, 'visitor') AS role FROM users u
                     LEFT JOIN app_user_roles r ON r.user_id = u.user_id WHERE u.email = ? FOR UPDATE`, [email]
                );
                if (users.some(u => ["admin", "hiwi"].includes(u.role))) {
                    return result(409, "Staff account deletion requires separate administrative review.");
                }
                // Review the request first. Booking, machine selection, link and
                // attendance records are deleted together through foreign keys.
                if (users.length) {
                    await c.query("DELETE FROM bookings WHERE email = ? OR user_id = ?", [email, users[0].id]);
                } else {
                    await c.query("DELETE FROM bookings WHERE email = ?", [email]);
                }
                await c.query("DELETE FROM training_qualifications WHERE email = ?", [email]);
                if (users.length) await c.query("DELETE FROM users WHERE user_id = ?", [users[0].id]);
                // Remove the address from all matching requests, including this one.
                await c.query(`UPDATE privacy_requests SET email = '', resolved_at = COALESCE(resolved_at, UTC_TIMESTAMP()),
                    resolution = 'deleted' WHERE email = ?`, [email]);
            } else {
                await c.query("UPDATE privacy_requests SET resolved_at = UTC_TIMESTAMP(), resolution = 'rejected' WHERE request_id = ?", [id]);
            }
            return result(200, "Request resolved.");
        }));
    });
    app.get("/api/admin/retention-candidates", admin, async (req, res) => {
        // A warning is based on actual attendance, never a mere booking.
        // No attendance history is treated as unknown, not automatically due.
        const today = campusNow().slice(0,10);
        const [rows] = await db.query(
            `SELECT b.email,
                   DATE_FORMAT(MAX(CASE WHEN ba.attended=TRUE THEN t.slot_date END),'%Y-%m-%d') AS lastAttended,
                   MAX(TIMESTAMP(t.slot_date,t.end_time)) > ? AS hasFutureBooking
             FROM bookings b JOIN time_slots t ON t.slot_id=b.slot_id
             LEFT JOIN booking_attendance ba ON ba.booking_id=b.booking_id GROUP BY b.email`, [campusNow()]);
        res.json(rows.map(r=>({...r,...retentionStatus({...r,hasFutureBooking:Boolean(r.hasFutureBooking)},today)}))
            .filter(r=>["warning","due-for-review","manual-review"].includes(r.status)));

    });
}

module.exports = { registerStaffRoutes, validateSlot, getTrainings, saveSlot };
