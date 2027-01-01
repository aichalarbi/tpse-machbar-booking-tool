const test = require("node:test");
const assert = require("node:assert/strict");
const { newToken, tokenHash, validToken, campusNow, requireRole } = require("./security");
const { createBooking, listBookings } = require("./bookingService");
const { viewBooking, cancelBooking } = require("./bookingManagement");
const { confirmationMessage } = require("./mailer");
const { validClaims, defaultRole } = require("./sso");
const { validateSlot } = require("./staffRoutes");

function fakeDb(results) {
    const calls = [];
    let committed = 0, rolledBack = 0, released = 0;
    async function query(sql, params) {
        calls.push({ sql, params });
        assert.ok(results.length > 0, "Unexpected query: " + sql);
        return results.shift();
    }
    const connection = {
        query, async beginTransaction() {},
        async commit() { committed++; }, async rollback() { rolledBack++; },
        release() { released++; }
    };
    return {
        db: { query, async getConnection() { return connection; } }, calls,
        get state() { return { committed, rolledBack, released }; }
    };
}

const slot = { slot_id: 1, capacity: 10, startTime: "14:00", endTime: "17:00" };
const input = {
    firstName: "Example", lastName: "Visitor", email: "example@example.test",
    date: "2099-01-05", slotId: 1, machineIds: []
};

test("management token is random and its stored SHA-256 hash differs from the secret", () => {
    const first = newToken(), second = newToken();
    assert.ok(validToken(first));
    assert.notEqual(first, second);
    assert.match(tokenHash(first), /^[0-9a-f]{64}$/);
    assert.notEqual(first, tokenHash(first));
    assert.equal(validToken("bad"), false);
});

test("campus timestamps use the Europe/Berlin time zone in winter and summer", () => {
    assert.equal(campusNow(new Date("2027-01-01T12:00:00Z")), "2027-01-01 13:00:00");
    assert.equal(campusNow(new Date("2027-07-01T12:00:00Z")), "2027-07-01 14:00:00");
});

test("booking stores only the management token hash in the transaction", async () => {
    const token = newToken();
    const context = fakeDb([[[slot], []], [[{ booked: 1 }], []],
        [{ insertId: 99 }, []], [{ affectedRows: 1 }, []], [{ affectedRows: 1 }, []]]);
    const response = await createBooking(context.db, { ...input, managementToken: token });
    assert.equal(response.status, 201);
    assert.deepEqual(context.calls[4].params, [99, tokenHash(token)]);
    assert.ok(!JSON.stringify(response).includes(token));
    assert.deepEqual(context.state, { committed: 1, rolledBack: 0, released: 1 });
});

test("configured machine capacity is enforced before insertion", async () => {
    const context = fakeDb([[[slot], []], [[{ id: 2 }], []], [[{ available: 1 }], []],
        [[{ booked: 1 }], []], [[{ id: 5, machineCapacity: 1 }], []], [[{ booking_id: 70 }], []]]);
    const response = await createBooking(context.db, { ...input, appointmentType: "freies-werkeln", machineIds: [5], extendedDb: true });
    assert.equal(response.status, 409);
    assert.match(context.calls[5].sql, /t.start_time < selected.end_time/);
    assert.equal(context.state.rolledBack, 1);
    assert.equal(context.state.committed, 0);
});

test("hall prerequisite rejects booking without qualification or preceding training", async () => {
    const context = fakeDb([[[slot], []], [[{ id: 2 }], []], [[{ available: 1 }], []], [[], []], [[], []]]);
    const response = await createBooking(context.db, { ...input, appointmentType: "freies-werkeln", enforceTraining: true });
    assert.equal(response.status, 409);
    assert.match(response.body.message, /safety training/);
    assert.equal(context.state.rolledBack, 1);
});

test("invalid management token is rejected without querying the database", async () => {
    const context = fakeDb([]);
    assert.equal(await viewBooking(context.db, "invalid"), null);
    assert.equal((await cancelBooking(context.db, "invalid")).status, 404);
    assert.equal(context.calls.length, 0);
});

test("guest authorization checks token hash and slot end time", async () => {
    const token = newToken();
    const context = fakeDb([[[], []]]);
    assert.equal(await viewBooking(context.db, token), null);
    assert.equal(context.calls[0].params[0], tokenHash(token));
    assert.match(context.calls[0].sql, /TIMESTAMP\(t.slot_date, t.end_time\) > \?/);
});

test("cancelling locks and deletes the booking, then commits", async () => {
    const token = newToken(), booking = { id: 2, slotId: 1, attended: 0 };
    const context = fakeDb([[[booking], []], [[{ slot_id: 1 }], []], [[booking], []], [{ affectedRows: 1 }, []]]);
    const response = await cancelBooking(context.db, token);
    assert.equal(response.status, 200);
    assert.match(context.calls[1].sql, /FOR UPDATE/);
    assert.match(context.calls[3].sql, /DELETE FROM bookings/);
    assert.deepEqual(context.state, { committed: 1, rolledBack: 0, released: 1 });
});

test("attended bookings cannot be cancelled", async () => {
    const booking = { id: 2, slotId: 1, attended: 1 };
    const context = fakeDb([[[booking], []], [[{ slot_id: 1 }], []], [[booking], []]]);
    assert.equal((await cancelBooking(context.db, newToken())).status, 409);
    assert.equal(context.state.rolledBack, 1);
});

test("authenticated student booking reads are scoped by user ID", async () => {
    const context = fakeDb([[[], []]]);
    assert.deepEqual(await listBookings(context.db, 17), []);
    assert.match(context.calls[0].sql, /WHERE b.user_id = \?/);
    assert.deepEqual(context.calls[0].params, [17]);
});

test("role middleware rejects unauthenticated and unauthorized callers", () => {
    const guard = requireRole("admin");
    let status, passed = false;
    const res = { status(n) { status = n; return this; }, json() {} };
    guard({}, res, () => { passed = true; });
    assert.equal(status, 401);
    guard({ user: { role: "student" } }, res, () => { passed = true; });
    assert.equal(status, 403);
    assert.equal(passed, false);
    guard({ user: { role: "admin" } }, res, () => { passed = true; });
    assert.equal(passed, true);
});

test("unverified SSO email and self-declared role cannot create a privileged identity", () => {
    const claims = { iss: "https://id.example.test", sub: "example", email: "user@example.test" };
    assert.equal(validClaims(claims), false);
    assert.equal(validClaims({ ...claims, email_verified: true }), true);
    assert.equal(defaultRole({ role: "admin" }), "visitor");
});

test("email management link places the token in a fragment, not a query", () => {
    const token = newToken();
    const msg = confirmationMessage({ email: input.email, datum: input.date,
        uhrzeit: slot.startTime, endTime: slot.endTime }, token);
    const link = new URL(msg.text.split("\n")[2]);
    assert.equal(link.pathname, "/buchung-verwalten");
    assert.equal(link.search, "");
    assert.equal(new URLSearchParams(link.hash.slice(1)).get("token"), token);
});

test("slot validation rejects invalid dates, reversed intervals and nonpositive capacity", () => {
    const sample = { date: "2099-01-05", startTime: "14:00", endTime: "17:00", capacity: 10, appointmentType: "freies-werkeln" };
    assert.equal(validateSlot(sample), true);
    assert.equal(validateSlot({ ...sample, date: "2027-02-31" }), false);
    assert.equal(validateSlot({ ...sample, endTime: "13:00" }), false);
    assert.equal(validateSlot({ ...sample, capacity: 0 }), false);
});
