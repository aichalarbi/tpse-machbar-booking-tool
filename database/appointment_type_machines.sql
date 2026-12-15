USE machbar_booking;
CREATE TABLE IF NOT EXISTS machbar_booking.appointment_type_machines (
    appointment_type_id INT NOT NULL,
    machine_id INT NOT NULL,

    PRIMARY KEY (appointment_type_id, machine_id),

    CONSTRAINT fk_atm_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES machbar_booking.appointment_types(appointment_type_id),

    CONSTRAINT fk_atm_machine
        FOREIGN KEY (machine_id)
        REFERENCES machbar_booking.machines(machine_id)
);
INSERT INTO machbar_booking.appointment_type_machines
    (appointment_type_id, machine_id)

SELECT a.appointment_type_id, m.machine_id

FROM machbar_booking.appointment_types a
CROSS JOIN machbar_booking.machines m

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
ON DUPLICATE KEY UPDATE
    appointment_type_machines.machine_id = m.machine_id;
INSERT INTO machbar_booking.appointment_type_machines
    (appointment_type_id, machine_id)

SELECT a.appointment_type_id, m.machine_id

FROM machbar_booking.appointment_types a
CROSS JOIN machbar_booking.machines m

WHERE a.slug = 'ready-set-make'
AND m.name IN (
    '3D-Drucker Bambu Lab X1C',
    'Lasercutter',
    'Lötstation'
)
ON DUPLICATE KEY UPDATE
    appointment_type_machines.machine_id = m.machine_id;