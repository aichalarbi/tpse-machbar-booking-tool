USE machbar_booking;
CREATE TABLE IF NOT EXISTS machbar_booking.booking_machines (
    booking_id INT NOT NULL,
    machine_id INT NOT NULL,

    PRIMARY KEY (booking_id, machine_id),

    CONSTRAINT fk_bm_booking
        FOREIGN KEY (booking_id)
        REFERENCES machbar_booking.bookings(booking_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_bm_machine
        FOREIGN KEY (machine_id)
        REFERENCES machbar_booking.machines(machine_id)
);