import { describe, test, expect } from "bun:test";

const BASE_URL = "http://localhost:3000";

// Valid example data used for validation tests.
// No actual booking is created by these tests.

const validBooking = {
    name: "Backend",
    nachname: "Test",
    email: "test@example.com",
    datum: "2026-11-18",
    slotId: 1
};

async function postBooking(data) {
    return fetch(`${BASE_URL}/api/bookings`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
}


// ============================================================
// 1. SERVER AND DATABASE CONNECTION
// ============================================================

describe("Server and database connection", () => {

    test("Server and database are available", async () => {
        const response = await fetch(`${BASE_URL}/api/health`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.server).toBe("running");
        expect(data.database).toBe("connected");
    });

});


// ============================================================
// 2. APPOINTMENT TYPES
// ============================================================

describe("Appointment types", () => {

    test("Returns supported appointment types", async () => {
        const response = await fetch(
            `${BASE_URL}/api/appointment-types`
        );

        const data = await response.json();

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);

        expect(data).toContainEqual({
            id: "freies-werkeln",
            name: "Freies Werkeln"
        });

        expect(data).toContainEqual({
            id: "ready-set-make",
            name: "Ready, Set, Make"
        });
    });

});


// ============================================================
// 3. APPOINTMENT RETRIEVAL
// ============================================================

describe("Appointment retrieval", () => {

    test("Returns available time slots", async () => {
        const response = await fetch(`${BASE_URL}/api/slots`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);
    });

    test("Returns correct appointment information", async () => {
        const response = await fetch(`${BASE_URL}/api/slots`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.length).toBeGreaterThan(0);

        for (const slot of data) {
            expect(slot).toHaveProperty("slotId");
            expect(slot).toHaveProperty("date");
            expect(slot).toHaveProperty("startTime");
            expect(slot).toHaveProperty("endTime");
            expect(slot).toHaveProperty("capacity");
            expect(slot).toHaveProperty("bookedSpots");
            expect(slot).toHaveProperty("availableSpots");
        }
    });

    test("Calculates appointment availability correctly", async () => {
        const response = await fetch(`${BASE_URL}/api/slots`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.length).toBeGreaterThan(0);

        for (const slot of data) {
            expect(Number(slot.availableSpots)).toBe(
                Number(slot.capacity) - Number(slot.bookedSpots)
            );

            expect(Number(slot.availableSpots))
                .toBeGreaterThanOrEqual(0);
        }
    });

    test("Filters appointments by date", async () => {
        const response = await fetch(`${BASE_URL}/api/slots`);
        const slots = await response.json();

        expect(response.status).toBe(200);
        expect(slots.length).toBeGreaterThan(0);

        const date = slots[0].date;

        const filteredResponse = await fetch(
            `${BASE_URL}/api/slots?date=${date}`
        );

        const filteredSlots = await filteredResponse.json();

        expect(filteredResponse.status).toBe(200);
        expect(filteredSlots.length).toBeGreaterThan(0);

        for (const slot of filteredSlots) {
            expect(slot.date).toBe(date);
        }
    });

    test("Rejects invalid date filters", async () => {
        const response = await fetch(
            `${BASE_URL}/api/slots?date=invalid-date`
        );

        expect(response.status).toBe(400);
    });

    test("Rejects invalid appointment types", async () => {
        const response = await fetch(
            `${BASE_URL}/api/slots?appointmentType=invalid`
        );

        expect(response.status).toBe(400);
    });

});


// ============================================================
// 4. BOOKING RETRIEVAL
// ============================================================

describe("Booking retrieval", () => {

    test("Returns existing bookings", async () => {
        const response = await fetch(`${BASE_URL}/api/bookings`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);
    });

    test("Returns correct booking information", async () => {
        const response = await fetch(`${BASE_URL}/api/bookings`);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.length).toBeGreaterThan(0);

        for (const booking of data) {
            expect(booking).toHaveProperty("id");
            expect(booking).toHaveProperty("name");
            expect(booking).toHaveProperty("nachname");
            expect(booking).toHaveProperty("email");
            expect(booking).toHaveProperty("datum");
            expect(booking).toHaveProperty("slotId");
            expect(booking).toHaveProperty("uhrzeit");
            expect(booking).toHaveProperty("endTime");
        }
    });

});


// ============================================================
// 5. BOOKING VALIDATION
// ============================================================

describe("Booking validation", () => {

    test("Rejects missing required fields", async () => {
        const response = await postBooking({});
        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Please fill in all required fields."
        );
    });

    test("Rejects invalid email addresses", async () => {
        const response = await postBooking({
            ...validBooking,
            email: "invalid-email"
        });

        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Please provide a valid email address."
        );
    });

    test("Rejects invalid appointment dates", async () => {
        const response = await postBooking({
            ...validBooking,
            datum: "2026-02-30"
        });

        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Please provide a valid appointment date."
        );
    });

    test("Rejects invalid time slot IDs", async () => {
        const response = await postBooking({
            ...validBooking,
            slotId: -1
        });

        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Please provide a valid time slot ID."
        );
    });

    test("Rejects invalid appointment types", async () => {
        const response = await postBooking({
            ...validBooking,
            appointmentType: "invalid-type"
        });

        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Invalid appointment type."
        );
    });

    test("Rejects duplicate machine IDs", async () => {
        const response = await postBooking({
            ...validBooking,
            machineIds: [1, 1]
        });

        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.message).toBe(
            "Machine IDs must be unique positive integers."
        );
    });

    test("Rejects invalid machine IDs", async () => {
        const response = await postBooking({
            ...validBooking,
            machineIds: [-1, 2]
        });

        expect(response.status).toBe(400);
    });

});


// ============================================================
// 6. MACHINE REQUEST VALIDATION
// ============================================================

describe("Machine request validation", () => {

    test("Rejects invalid appointment types", async () => {
        const response = await fetch(
            `${BASE_URL}/api/machines?appointmentType=invalid`
        );

        expect(response.status).toBe(400);
    });

    test("Rejects invalid time slot IDs", async () => {
        const response = await fetch(
            `${BASE_URL}/api/machines?slotId=-1`
        );

        expect(response.status).toBe(400);
    });

});