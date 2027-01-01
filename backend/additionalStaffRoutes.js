const { requireRole, campusNow } = require("./security");
const { trainingStatus, previewSchedule } = require("./policies");
const { bookingExport, validRange } = require("./exportService");

function registerAdditionalStaffRoutes(app, db) {
    const admin = requireRole("admin"), staff = requireRole("hiwi","admin");
    app.get("/api/admin/bookings/export", admin, async (req,res) => {
        const { from, to } = req.query;
        if (!validRange(from,to)) return res.status(400).json({message:"Specify a date range of at most 366 days."});
        const file = await bookingExport(db,from,to);
        res.set("Content-Type","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.set("Content-Disposition",`attachment; filename="machbar-bookings-${from}-${to}.xlsx"`);
        res.send(file);
    });

    app.post("/api/admin/schedule/preview", admin, (req,res) => {
        try {
            res.json({ slots: previewSchedule(req.body || {}), persisted: false });
        } catch (error) {
            res.status(400).json({message:error.message});
        }
    });

    // Create generated slots as one transaction, after explicit confirmation.
    // Weekly rules are supplied here; persistent opening-hours settings still
    // require the database owner's new configuration table.
    app.post("/api/admin/schedule/generate", admin, async (req,res) => {
        if (req.body?.confirm !== true) return res.status(400).json({message:"Preview the schedule, then confirm creation."});
        let slots;
        try { slots = previewSchedule(req.body); }
        catch (error) { return res.status(400).json({message:error.message}); }
        if (!slots.length || slots.some(s=>s.date+" "+s.startTime+":00"<=campusNow())) {
            return res.status(400).json({message:"Choose future appointments."});
        }
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();
            const [lock] = await connection.query("SELECT id FROM schedule_lock WHERE id=1 FOR UPDATE");
            if (!lock.length) throw new Error("Schedule lock not provisioned");
            const [types] = await connection.query("SELECT appointment_type_id AS id, slug FROM appointment_types WHERE is_active=TRUE");
            const ids = new Map(types.map(t=>[t.slug,t.id]));
            const [existing] = await connection.query(
                `SELECT DATE_FORMAT(slot_date,'%Y-%m-%d') AS date,
                  TIME_FORMAT(start_time,'%H:%i') AS startTime,TIME_FORMAT(end_time,'%H:%i') AS endTime
                 FROM time_slots WHERE slot_date BETWEEN ? AND ? FOR UPDATE`, [slots[0].date,slots.at(-1).date]);
            if (slots.some(s=>!ids.has(s.appointmentType) || existing.some(e=>e.date===s.date && e.startTime<s.endTime && e.endTime>s.startTime))) {
                await connection.rollback();
                return res.status(409).json({message:"Some appointments overlap existing slots or have an inactive type. Nothing created."});
            }
            for (const slot of slots) {
                const [inserted] = await connection.query(
                    "INSERT INTO time_slots (slot_date,start_time,end_time,capacity) VALUES (?,?,?,?)",
                    [slot.date,slot.startTime,slot.endTime,slot.capacity]);
                await connection.query("INSERT INTO appointment_type_slots (appointment_type_id,slot_id) VALUES (?,?)",
                    [ids.get(slot.appointmentType),inserted.insertId]);
            }
            await connection.commit();
            res.status(201).json({created:slots.length});
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally { connection.release(); }
    });

    app.get("/api/admin/machines/:id/training-categories", admin, async (req,res) => {
        if (!/^[1-9]\d{0,14}$/.test(req.params.id)) return res.status(400).json({message:"Invalid machine ID."});
        const [rows] = await db.query(
            `SELECT tc.category_id AS id, tc.slug, tc.name FROM machine_training_categories mtc
             JOIN training_categories tc ON tc.category_id=mtc.category_id WHERE mtc.machine_id=?`,
            [Number(req.params.id)]);
        res.json(rows);
    });

    app.put("/api/admin/machines/:id/training-categories", admin, async (req,res) => {
        const ids = req.body?.categoryIds;
        if (!/^[1-9]\d{0,14}$/.test(req.params.id) || !Array.isArray(ids) || !ids.length || ids.length>100 ||
            ids.some(id=>!Number.isSafeInteger(id)||id<1) || new Set(ids).size!==ids.length) {
            return res.status(400).json({message:"Specify valid distinct category IDs. Include hall safety for machines with no additional qualification."});
        }
        const c = await db.getConnection();
        try {
            await c.beginTransaction();
            const id=Number(req.params.id);
            const [machines]=await c.query("SELECT machine_id FROM machines WHERE machine_id=? FOR UPDATE",[id]);
            const [categories]=await c.query(`SELECT category_id FROM training_categories WHERE category_id IN (${ids.map(()=>"?").join(",")})`,ids);
            if (!machines.length || categories.length!==ids.length) {
                await c.rollback();
                return res.status(404).json({message:"Unknown machine or training category."});
            }
            await c.query("DELETE FROM machine_training_categories WHERE machine_id=?",[id]);
            await c.query(`INSERT INTO machine_training_categories (machine_id,category_id) VALUES ${ids.map(()=>"(?,?)").join(",")}`,ids.flatMap(category=>[id,category]));
            await c.commit();
            res.json({message:"Training requirements saved."});
        } catch(error) {
            await c.rollback(); throw error;
        } finally { c.release(); }
    });

    // Staff may check readiness at the actual appointment; a future planned
    // training is not a qualification and missing mappings fail closed.
    app.get("/api/staff/bookings/:id/eligibility", staff, async (req,res) => {
        if (!/^[1-9]\d{0,14}$/.test(req.params.id)) return res.status(400).json({message:"Invalid booking ID."});
        const [bookings] = await db.query(
            `SELECT b.email, DATE_FORMAT(t.slot_date,'%Y-%m-%d') AS date
             FROM bookings b JOIN time_slots t ON t.slot_id=b.slot_id WHERE b.booking_id=?`,
            [Number(req.params.id)]);
        if (!bookings.length) return res.status(404).json({message:"Booking not found."});
        const [machines] = await db.query(
            `SELECT bm.machine_id AS machineId, tc.slug AS category
             FROM booking_machines bm
             LEFT JOIN machine_training_categories mtc ON bm.machine_id=mtc.machine_id
             LEFT JOIN training_categories tc ON tc.category_id=mtc.category_id
             WHERE bm.booking_id=?`,[Number(req.params.id)]);
        const [qualifications] = await db.query(
            `SELECT tc.slug AS category, DATE_FORMAT(q.completed_on,'%Y-%m-%d') AS completedOn,
              DATE_FORMAT(q.valid_until,'%Y-%m-%d') AS validUntil FROM training_qualifications q
              JOIN training_categories tc ON q.category_id=tc.category_id WHERE q.email=?`,
            [bookings[0].email]);
        const machineIds = [...new Set(machines.map(m=>m.machineId))];
        const rules = machineIds.map(machineId=>({machineId,categories:machines.filter(m=>m.machineId===machineId && m.category).map(m=>m.category)}));
        const today = campusNow().slice(0,10);
        // No physical identity or safe-use check is automated by this route.
        res.json({...trainingStatus(qualifications,rules,machineIds,bookings[0].date >= today ? bookings[0].date : today), staffVerificationRequired:true});
    });
}
module.exports = { registerAdditionalStaffRoutes };
