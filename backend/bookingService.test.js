const test = require("node:test");
const assert = require("node:assert/strict");
const { createBooking, listBookings } = require("./bookingService");

const slot = {
    slot_id: 1,
    capacity: 3,
    startTime: "14:00",
    endTime: "15:00"
};

function makeConnection(results) {
    const calls = [];
    const state = {
        began: 0,
        committed: 0,
        rolledBack: 0,
        released: 0
    };

    const connection = {
        async beginTransaction() {
            state.began += 1;
        },
        async query(sql, parameters) {
            calls.push({ sql, parameters });
            assert.ok(results.length > 0, "unexpected database query");
            return results.shift();
        },
        async commit() {
            state.committed += 1;
        },
        async rollback() {
            state.rolledBack += 1;
        },
        release() {
            state.released += 1;
        }
    };

    return {
        calls,
        state,
        db: {
            async getConnection() {
                return connection;
            }
        }
    };
}

function makeBooking(overrides = {}) {
    return {
        firstName: "Backend",
        lastName: "Test",
        email: "test@example.com",
        date: "2027-01-05",
        slotId: 1,
        machineIds: [],
        ...overrides
    };
}

test("creates a booking and commits the transaction", async () => {
    const context = makeConnection([
        [[slot], []],
        [[{ booked: 1 }], []],
        [{ insertId: 42 }, []]
    ]);

    const result = await createBooking(context.db, makeBooking());

    assert.equal(result.status, 201);
    assert.equal(result.body.booking.id, 42);
    assert.equal(result.body.availableSpots, 1);
    assert.deepEqual(result.body.booking.machineIds, []);
    assert.equal(context.state.began, 1);
    assert.equal(context.state.committed, 1);
    assert.equal(context.state.rolledBack, 0);
    assert.equal(context.state.released, 1);
    assert.equal(context.calls.length, 3);
});

test("saves appointment type and machine assignments in the same transaction", async () => {
    const context = makeConnection([
        [[slot], []],
        [[{ id: 8 }], []],
        [[{ available: 1 }], []],
        [[{ booked: 0 }], []],
        [[{ id: 2 }, { id: 4 }], []],
        [{ insertId: 43 }, []],
        [{ affectedRows: 2 }, []]
    ]);

    const result = await createBooking(context.db, makeBooking({
        appointmentType: "freies-werkeln",
        machineIds: [2, 4]
    }));

    assert.equal(result.status, 201);
    assert.equal(result.body.booking.appointmentType, "freies-werkeln");
    assert.deepEqual(result.body.booking.machineIds, [2, 4]);
    assert.match(context.calls[5].sql, /appointment_type_id/);
    assert.match(context.calls[6].sql, /booking_machines/);
    assert.deepEqual(context.calls[6].parameters, [43, 2, 43, 4]);
    assert.equal(context.state.committed, 1);
    assert.equal(context.state.rolledBack, 0);
    assert.equal(context.state.released, 1);
});

test("rejects a missing slot and rolls back", async () => {
    const context = makeConnection([ [[], []] ]);

    const result = await createBooking(context.db, makeBooking());

    assert.equal(result.status, 404);
    assert.equal(context.state.committed, 0);
    assert.equal(context.state.rolledBack, 1);
    assert.equal(context.state.released, 1);
    assert.equal(context.calls.length, 1);
});

test("rejects a full slot and rolls back", async () => {
    const context = makeConnection([
        [[slot], []],
        [[{ booked: 3 }], []]
    ]);

    const result = await createBooking(context.db, makeBooking());

    assert.equal(result.status, 409);
    assert.equal(context.state.committed, 0);
    assert.equal(context.state.rolledBack, 1);
    assert.equal(context.state.released, 1);
    assert.equal(context.calls.length, 2);
});

test("rejects a machine not configured for the appointment type", async () => {
    const context = makeConnection([
        [[slot], []],
        [[{ id: 8 }], []],
        [[{ available: 1 }], []],
        [[{ booked: 0 }], []],
        [[], []]
    ]);

    const result = await createBooking(context.db, makeBooking({
        appointmentType: "freies-werkeln",
        machineIds: [999]
    }));

    assert.equal(result.status, 400);
    assert.equal(context.state.committed, 0);
    assert.equal(context.state.rolledBack, 1);
    assert.equal(context.state.released, 1);
});

test("returns appointment type and selected machine details for bookings", async () => {
    const bookings = [
        { id: 10, appointmentType: "freies-werkeln", appointmentTypeName: "Freies Werkeln" },
        { id: 11, appointmentType: null, appointmentTypeName: null }
    ];
    const machineRows = [
        { bookingId: 10, id: 2, name: "Lasercutter" },
        { bookingId: 10, id: 4, name: "Lötstation" }
    ];
    const calls = [];
    const db = {
        async query(sql, parameters) {
            calls.push({ sql, parameters });
            return calls.length === 1
                ? [bookings, []]
                : [machineRows, []];
        }
    };

    const result = await listBookings(db);

    assert.deepEqual(result[0].machineIds, [2, 4]);
    assert.deepEqual(result[0].machines, [
        { id: 2, name: "Lasercutter" },
        { id: 4, name: "Lötstation" }
    ]);
    assert.equal(result[1].appointmentType, null);
    assert.deepEqual(result[1].machineIds, []);
    assert.deepEqual(calls[1].parameters, [10, 11]);
});

test("returns an empty booking list without querying machine assignments", async () => {
    let queryCount = 0;
    const db = {
        async query() {
            queryCount += 1;
            return [[], []];
        }
    };

    const result = await listBookings(db);

    assert.deepEqual(result, []);
    assert.equal(queryCount, 1);
});
