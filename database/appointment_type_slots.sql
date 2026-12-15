CREATE TABLE IF NOT EXISTS machbar_booking.appointment_type_slots (
    appointment_type_id INT NOT NULL,
    slot_id INT NOT NULL,

    PRIMARY KEY (appointment_type_id, slot_id),

    CONSTRAINT fk_ats_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES machbar_booking.appointment_types(appointment_type_id),

    CONSTRAINT fk_ats_slot
        FOREIGN KEY (slot_id)
        REFERENCES machbar_booking.time_slots(slot_id)
);
SELECT *
FROM machbar_booking.time_slots
ORDER BY slot_date, start_time;
INSERT INTO machbar_booking.time_slots
    (slot_date, start_time, end_time, capacity)
VALUES
    ('2027-01-05', '14:00:00', '15:00:00', 10),
    ('2027-01-05', '15:00:00', '16:00:00', 10),
    ('2027-01-05', '16:00:00', '17:00:00', 10),

    ('2027-01-06', '14:00:00', '15:00:00', 10),
    ('2027-01-06', '15:00:00', '16:00:00', 10),
    ('2027-01-06', '16:00:00', '17:00:00', 10),

    ('2027-01-07', '14:00:00', '15:00:00', 10),
    ('2027-01-07', '15:00:00', '16:00:00', 10),
    ('2027-01-07', '16:00:00', '17:00:00', 10)

ON DUPLICATE KEY UPDATE capacity = time_slots.capacity;
INSERT INTO machbar_booking.appointment_type_slots
    (appointment_type_id, slot_id)

SELECT a.appointment_type_id, s.slot_id

FROM machbar_booking.appointment_types a
CROSS JOIN machbar_booking.time_slots s

WHERE a.slug = 'ready-set-make'
AND s.slot_date = '2027-01-05'
AND s.start_time IN ('14:00:00', '15:00:00', '16:00:00')
AND s.end_time = ADDTIME(s.start_time, '01:00:00')

ON DUPLICATE KEY UPDATE
    appointment_type_slots.slot_id = s.slot_id;#
SELECT
    a.name AS appointment_type,
    s.slot_date,
    s.start_time,
    s.end_time,
    s.capacity

FROM machbar_booking.appointment_type_slots ats

JOIN machbar_booking.appointment_types a
    ON ats.appointment_type_id = a.appointment_type_id

JOIN machbar_booking.time_slots s
    ON ats.slot_id = s.slot_id

ORDER BY s.slot_date, s.start_time, a.name;
INSERT INTO machbar_booking.appointment_type_slots
    (appointment_type_id, slot_id)
SELECT a.appointment_type_id, s.slot_id
FROM machbar_booking.appointment_types a
CROSS JOIN machbar_booking.time_slots s
WHERE a.slug = 'freies-werkeln'
AND s.slot_date IN ('2027-01-05', '2027-01-07')
AND s.start_time IN ('14:00:00', '15:00:00', '16:00:00')
AND s.end_time = ADDTIME(s.start_time, '01:00:00')
ON DUPLICATE KEY UPDATE
    appointment_type_slots.slot_id = s.slot_id;
SELECT
    a.name AS appointment_type,
    COUNT(ats.slot_id) AS total_slots
FROM machbar_booking.appointment_types a
LEFT JOIN machbar_booking.appointment_type_slots ats
    ON a.appointment_type_id = ats.appointment_type_id
GROUP BY a.appointment_type_id, a.name;