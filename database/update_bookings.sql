ALTER TABLE machbar_booking.bookings

    ADD COLUMN appointment_type_id INT NULL,

    ADD COLUMN user_id INT NULL,

    ADD COLUMN created_at TIMESTAMP NULL DEFAULT NULL,

    ADD CONSTRAINT fk_bookings_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES machbar_booking.appointment_types(appointment_type_id),

    ADD CONSTRAINT fk_bookings_user
        FOREIGN KEY (user_id)
        REFERENCES machbar_booking.users(user_id);
