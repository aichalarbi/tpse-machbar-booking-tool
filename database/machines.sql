USE machbar_booking;
CREATE TABLE IF NOT EXISTS machbar_booking.machines (
    machine_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO machbar_booking.machines (name)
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
SELECT * FROM machbar_booking.machines;