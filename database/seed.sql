

USE machbar_booking;


-- 1. APPOINTMENT TYPES
-- =====================================================

INSERT INTO appointment_types (slug, name)
VALUES
    ('freies-werkeln', 'Freies Werkeln'),
    ('ready-set-make', 'Ready, Set, Make')
ON DUPLICATE KEY UPDATE slug = appointment_types.slug;


-- 2. MACHINES
-- =====================================================

INSERT INTO machines (name)
VALUES
    ('3D-Drucker Bambu Lab H2D'),
    ('3D-Drucker Bambu Lab X1C'),
    ('3D-Drucker Ultimaker S5'),
    ('Lasercutter'),
    ('Tischkreissäge'),
    ('Säulenbohrmaschine'),
    ('Schleifbock'),
    ('Oberfräse'),
    ('Lötstation'),
    ('Oszilloskop')
ON DUPLICATE KEY UPDATE name = machines.name;


-- 3. FREIES WERKELN MACHINE ASSIGNMENTS
-- =====================================================

INSERT INTO appointment_type_machines
    (appointment_type_id, machine_id)

SELECT a.appointment_type_id, m.machine_id
FROM appointment_types a
CROSS JOIN machines m

WHERE a.slug = 'freies-werkeln'
AND m.name IN (
    '3D-Drucker Bambu Lab H2D',
    '3D-Drucker Bambu Lab X1C',
    '3D-Drucker Ultimaker S5',
    'Lasercutter',
    'Tischkreissäge',
    'Säulenbohrmaschine',
    'Schleifbock',
    'Oberfräse',
    'Lötstation',
    'Oszilloskop'
)
ON DUPLICATE KEY UPDATE machine_id = m.machine_id;


-- 4. READY, SET, MAKE MACHINE ASSIGNMENTS
-- =====================================================

INSERT INTO appointment_type_machines
    (appointment_type_id, machine_id)

SELECT a.appointment_type_id, m.machine_id
FROM appointment_types a
CROSS JOIN machines m

WHERE a.slug = 'ready-set-make'
AND m.name IN (
    '3D-Drucker Bambu Lab X1C',
    'Lasercutter',
    'Lötstation'
)
ON DUPLICATE KEY UPDATE machine_id = m.machine_id;
