const { campusNow } = require("./security");

function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function addMonths(date, months) {
    if (!validDate(date) || !Number.isInteger(months)) throw new Error("Invalid date/months");
    const [y, m, d] = date.split("-").map(Number);
    const target = new Date(Date.UTC(y, m - 1 + months, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(d, last));
    return target.toISOString().slice(0, 10);
}

function addDays(date, days) {
    if (!validDate(date) || !Number.isInteger(days)) throw new Error("Invalid date/days");
    const d = new Date(date + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

function trainingStatus(qualifications, machineRules, machineIds, date) {
    if (!validDate(date)) throw new Error("Invalid training date");
    const required = new Set(["hall-safety"]);
    const unknownMachines = [];
    for (const id of machineIds) {
        const rule = machineRules.find(r => Number(r.machineId) === Number(id));
        if (!rule || !Array.isArray(rule.categories) || !rule.categories.length) unknownMachines.push(id);
        else for (const category of rule.categories) required.add(category);
    }
    const missing = [...required].filter(category => !qualifications.some(q =>
        q.category === category && validDate(q.completedOn) && validDate(q.validUntil) &&
        q.completedOn <= date && date < q.validUntil));
    return { qualified: missing.length === 0 && unknownMachines.length === 0, missing, unknownMachines };
}

// No attendance record is NOT proof of inactivity. An administrator must review
// legacy data / never-attended profiles before applying a deletion policy.
function retentionStatus({ lastAttended, hasFutureBooking, holdUntil }, today = campusNow().slice(0,10)) {
    if (!validDate(today)) throw new Error("Invalid review date");
    if (hasFutureBooking) return { status: "protected", deletionDue: null };
    if (!validDate(lastAttended) || lastAttended > today) return { status: "manual-review", deletionDue: null };
    const deletionDue = addMonths(lastAttended, 12);
    if (holdUntil && validDate(holdUntil) && holdUntil >= today) return { status: "on-hold", deletionDue };
    if (deletionDue <= today) return { status: "due-for-review", deletionDue };
    if (deletionDue <= addDays(today, 30)) return { status: "warning", deletionDue };
    return { status: "not-due", deletionDue };
}

// A repository adapter can persist these decisions later. No actual deletion
// or state mutation occurs in this function.
function retentionDecision(candidate, decision, today, { reason, holdUntil } = {}) {
    const status = retentionStatus(candidate, today);
    if (status.status !== "due-for-review" && status.status !== "warning") return { allowed: false, reason: "Not an eligible candidate" };
    if (decision === "approve" && status.status !== "due-for-review") return { allowed: false, reason: "Review deadline not reached" };
    if (decision === "postpone" && (!validDate(holdUntil) || holdUntil <= today || typeof reason !== "string" || !reason.trim())) {
        return { allowed: false, reason: "A future hold date and justification are required" };
    }
    if (!["approve", "postpone"].includes(decision)) return { allowed: false, reason: "Invalid decision" };
    return { allowed: true, decision, deletionDue: status.deletionDue, holdUntil: decision === "postpone" ? holdUntil : null };
}

function toMinutes(value) {
    if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error("Invalid opening time");
    const [h,m] = value.split(":").map(Number);
    return 60*h+m;
}
function clock(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2,"0") + ":" + String(minutes % 60).padStart(2,"0");
}

function previewSchedule({ from, to, openings, durationMinutes = 180, excludedDates = [] }) {
    if (!validDate(from) || !validDate(to) || to < from || to > addDays(from, 62) ||
        !Array.isArray(openings) || !Array.isArray(excludedDates) || excludedDates.some(d => !validDate(d)) ||
        !Number.isInteger(durationMinutes) || durationMinutes < 30 || durationMinutes > 720) throw new Error("Invalid schedule");
    const ranges = openings.map(o => {
        if (!Number.isInteger(o.weekday) || o.weekday < 1 || o.weekday > 7 ||
            !Number.isInteger(o.capacity) || o.capacity < 1 || o.capacity > 10000 ||
            !["freies-werkeln","ready-set-make"].includes(o.appointmentType)) throw new Error("Invalid opening rule");
        const start = toMinutes(o.startTime), end = toMinutes(o.endTime);
        if (end <= start || (end - start) % durationMinutes !== 0) throw new Error("Opening interval must fit complete appointment slots");
        return { ...o, start, end };
    });
    for (const first of ranges) for (const second of ranges) {
        if (first !== second && first.weekday === second.weekday && first.start < second.end && second.start < first.end) {
            throw new Error("Opening rules overlap");
        }
    }
    const slots = [];
    for (let d=from; d<=to; d=addDays(d,1)) {
        const weekday = new Date(d + "T00:00:00Z").getUTCDay() || 7;
        if (excludedDates.includes(d)) continue;
        for (const r of ranges.filter(o => o.weekday === weekday)) {
            for (let start=r.start; start<r.end; start+=durationMinutes) {
                slots.push({ date:d, startTime:clock(start), endTime:clock(start+durationMinutes),
                    capacity:r.capacity, appointmentType:r.appointmentType });
            }
        }
    }
    return slots.sort((a,b) => (a.date+a.startTime).localeCompare(b.date+b.startTime));
}
module.exports = { validDate, addMonths, addDays, trainingStatus, retentionStatus, retentionDecision, previewSchedule };
