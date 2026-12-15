USE machbar_booking;

CREATE TABLE IF NOT EXISTS appointment_types (
    appointment_type_id INT AUTO_INCREMENT PRIMARY KEY,

    slug VARCHAR(100) NOT NULL UNIQUE,

    name VARCHAR(100) NOT NULL,

    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO appointment_types (slug, name)
VALUES
    ('freies-werkeln', 'Freies Werkeln'),
    ('ready-set-make', 'Ready, Set, Make');