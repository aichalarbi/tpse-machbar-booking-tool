INSERT INTO machbar_booking.users
    (first_name, last_name, email)
VALUES
    ('Test', 'Student', 'test.student@example.com')
ON DUPLICATE KEY UPDATE user_id = users.user_id;
SELECT * FROM machbar_booking.users;
INSERT INTO machbar_booking.bookings (
    first_name,
    last_name,
    email,
    slot_id,
    appointment_type_id,
    user_id,
    created_at
)
SELECT
    u.first_name,
    u.last_name,
    u.email,
    s.slot_id,
    a.appointment_type_id,
    u.user_id,
    CURRENT_TIMESTAMP
FROM machbar_booking.users u
CROSS JOIN machbar_booking.appointment_types a
JOIN machbar_booking.appointment_type_slots ats
    ON ats.appointment_type_id = a.appointment_type_id
JOIN machbar_booking.time_slots s
    ON s.slot_id = ats.slot_id
WHERE u.email = 'test.student@example.com'
AND a.slug = 'freies-werkeln'
AND s.slot_date = '2027-01-05'
AND s.start_time = '14:00:00'
AND s.end_time = '15:00:00'
AND NOT EXISTS (
    SELECT 1
    FROM machbar_booking.bookings b
    WHERE b.user_id = u.user_id
    AND b.slot_id = s.slot_id
    AND b.appointment_type_id = a.appointment_type_id
);
INSERT INTO machbar_booking.booking_machines
    (booking_id, machine_id)
SELECT b.booking_id, m.machine_id
FROM machbar_booking.bookings b
JOIN machbar_booking.users u
    ON b.user_id = u.user_id
JOIN machbar_booking.time_slots s
    ON b.slot_id = s.slot_id
JOIN machbar_booking.appointment_type_machines atm
    ON b.appointment_type_id = atm.appointment_type_id
JOIN machbar_booking.machines m
    ON atm.machine_id = m.machine_id
WHERE u.email = 'test.student@example.com'
AND s.slot_date = '2027-01-05'
AND s.start_time = '14:00:00'
AND s.end_time = '15:00:00'
AND m.name IN (
    '3D-Drucker Bambu Lab H2D',
    'Lasercutter'
)
ON DUPLICATE KEY UPDATE
    booking_machines.machine_id = m.machine_id;
SELECT
    b.booking_id,
    u.first_name,
    u.last_name,
    u.email,
    a.name AS appointment_type,
    s.slot_date,
    s.start_time,
    s.end_time,
    GROUP_CONCAT(
        m.name ORDER BY m.name SEPARATOR ', '
    ) AS selected_machines
FROM machbar_booking.bookings b
JOIN machbar_booking.users u
    ON b.user_id = u.user_id
JOIN machbar_booking.appointment_types a
    ON b.appointment_type_id = a.appointment_type_id
JOIN machbar_booking.time_slots s
    ON b.slot_id = s.slot_id
JOIN machbar_booking.appointment_type_slots ats
    ON ats.slot_id = s.slot_id
    AND ats.appointment_type_id = a.appointment_type_id
JOIN machbar_booking.booking_machines bm
    ON b.booking_id = bm.booking_id
JOIN machbar_booking.machines m
    ON bm.machine_id = m.machine_id
WHERE u.email = 'test.student@example.com'
GROUP BY
    b.booking_id,
    u.first_name,
    u.last_name,
    u.email,
    a.name,
    s.slot_date,
    s.start_time,
    s.end_time;
SELECT *
FROM machbar_booking.slot_availability
WHERE slot_date = '2027-01-05'
AND start_time = '14:00:00';
SELECT
    m.machine_id,
    m.name AS machine_name,

    CASE
        WHEN EXISTS (
            SELECT 1
            FROM machbar_booking.booking_machines bm
            JOIN machbar_booking.bookings b
                ON bm.booking_id = b.booking_id
            JOIN machbar_booking.time_slots s
                ON b.slot_id = s.slot_id
            WHERE bm.machine_id = m.machine_id
            AND s.slot_date = '2027-01-05'
            AND s.start_time < '15:00:00'
            AND s.end_time > '14:00:00'
        )
        THEN 'Booked'
        ELSE 'Available'
    END AS availability

FROM machbar_booking.machines m
WHERE m.is_active = TRUE
ORDER BY m.machine_id;
INSERT INTO machbar_booking.booking_machines
    (booking_id, machine_id)
VALUES
    (4, -1);
INSERT INTO machbar_booking.booking_machines
    (booking_id, machine_id)
SELECT 4, machine_id
FROM machbar_booking.machines
WHERE name = 'Lasercutter';
DELETE FROM machbar_booking.bookings
WHERE booking_id = 4
AND email = 'test.student@example.com';
SELECT *
FROM machbar_booking.booking_machines
WHERE booking_id = 4;
DELETE FROM machbar_booking.users
WHERE email = 'test.student@example.com';
SELECT COUNT(*) AS total_bookings
FROM machbar_booking.bookings;
SELECT *
FROM machbar_booking.slot_availability
WHERE slot_id = 5;
