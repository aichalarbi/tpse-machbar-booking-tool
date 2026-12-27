-- =====================================================
-- machBAR Booking System - Development Seed Data
-- WARNING: Sample slots for development only
-- =====================================================

USE machbar_booking;


-- 1. DEVELOPMENT TIME SLOTS
-- =====================================================

INSERT INTO time_slots
    (slot_date, start_time, end_time, capacity)
VALUES
    ('2027-01-05', '14:00:00', '15:00:00', 10),
    ('2027-01-05', '15:00:00', '16:00:00', 10),
    ('2027-01-05', '16:00:00', '17:00:00', 10),

    ('2027-01-07', '14:00:00', '15:00:00', 10),
    ('2027-01-07', '15:00:00', '16:00:00', 10),
    ('2027-01-07', '16:00:00', '17:00:00', 10)

ON DUPLICATE KEY UPDATE capacity = time_slots.capacity;


-- 2. FREIES WERKELN SLOTS
-- =====================================================

INSERT INTO appointment_type_slots
    (appointment_type_id, slot_id)

SELECT a.appointment_type_id, s.slot_id
FROM appointment_types a
CROSS JOIN time_slots s

WHERE a.slug = 'freies-werkeln'
AND s.slot_date IN ('2027-01-05', '2027-01-07')
AND s.start_time IN ('14:00:00', '15:00:00', '16:00:00')
AND s.end_time = ADDTIME(s.start_time, '01:00:00')

ON DUPLICATE KEY UPDATE slot_id = s.slot_id;


-- 3. READY, SET, MAKE SLOTS
-- =====================================================

INSERT INTO appointment_type_slots
    (appointment_type_id, slot_id)

SELECT a.appointment_type_id, s.slot_id
FROM appointment_types a
CROSS JOIN time_slots s

WHERE a.slug = 'ready-set-make'
AND s.slot_date = '2027-01-05'
AND s.start_time IN ('14:00:00', '15:00:00', '16:00:00')
AND s.end_time = ADDTIME(s.start_time, '01:00:00')

ON DUPLICATE KEY UPDATE slot_id = s.slot_id;