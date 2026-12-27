-- =====================================================
-- machBAR Booking System - Database V2
-- Database: machbar_booking
-- Purpose: Fresh database installation
-- =====================================================


-- 1. DATABASE SETUP
-- =====================================================

CREATE DATABASE IF NOT EXISTS machbar_booking
CHARACTER SET utf8mb4;

USE machbar_booking;


-- 2. TIME SLOTS
-- =====================================================
-- Stores available dates, time intervals and capacities.

CREATE TABLE time_slots (
    slot_id INT AUTO_INCREMENT PRIMARY KEY,
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity INT NOT NULL DEFAULT 10,

    CONSTRAINT unique_slot
        UNIQUE (slot_date, start_time, end_time),

    CONSTRAINT valid_time
        CHECK (end_time > start_time),

    CONSTRAINT valid_capacity
        CHECK (capacity > 0)

) ENGINE=InnoDB;


-- 3. APPOINTMENT TYPES
-- =====================================================
-- Stores the available appointment categories.

CREATE TABLE appointment_types (
    appointment_type_id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE

) ENGINE=InnoDB;


-- 4. MACHINES
-- =====================================================
-- Stores available machines and their active status.

CREATE TABLE machines (
    machine_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE

) ENGINE=InnoDB;


-- 5. USERS
-- =====================================================
-- Stores user profiles.

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

) ENGINE=InnoDB;


-- 6. AUTHENTICATION IDENTITIES
-- =====================================================
-- Supports authentication and future TU-ID SSO integration.

CREATE TABLE auth_identities (
    identity_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    provider VARCHAR(50) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) DEFAULT NULL,

    CONSTRAINT unique_auth_identity
        UNIQUE (provider, provider_subject),

    CONSTRAINT fk_auth_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE

) ENGINE=InnoDB;


-- 7. BOOKINGS
-- =====================================================
-- Stores reservations and their associated users,
-- appointment types and time slots.

CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    slot_id INT NULL,
    appointment_type_id INT NULL,
    user_id INT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bookings_slot
        FOREIGN KEY (slot_id)
        REFERENCES time_slots(slot_id),

    CONSTRAINT fk_bookings_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES appointment_types(appointment_type_id),

    CONSTRAINT fk_bookings_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)

) ENGINE=InnoDB;


-- 8. APPOINTMENT TYPE - MACHINE RELATIONSHIP
-- =====================================================
-- Defines which machines are available for each
-- appointment type.

CREATE TABLE appointment_type_machines (
    appointment_type_id INT NOT NULL,
    machine_id INT NOT NULL,

    PRIMARY KEY (appointment_type_id, machine_id),

    CONSTRAINT fk_atm_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES appointment_types(appointment_type_id),

    CONSTRAINT fk_atm_machine
        FOREIGN KEY (machine_id)
        REFERENCES machines(machine_id)

) ENGINE=InnoDB;


-- 9. APPOINTMENT TYPE - SLOT RELATIONSHIP
-- =====================================================
-- Defines which time slots are available for each
-- appointment type.

CREATE TABLE appointment_type_slots (
    appointment_type_id INT NOT NULL,
    slot_id INT NOT NULL,

    PRIMARY KEY (appointment_type_id, slot_id),

    CONSTRAINT fk_ats_appointment_type
        FOREIGN KEY (appointment_type_id)
        REFERENCES appointment_types(appointment_type_id),

    CONSTRAINT fk_ats_slot
        FOREIGN KEY (slot_id)
        REFERENCES time_slots(slot_id)

) ENGINE=InnoDB;


-- 10. BOOKING - MACHINE RELATIONSHIP
-- =====================================================
-- Supports multiple machine selections per reservation.

CREATE TABLE booking_machines (
    booking_id INT NOT NULL,
    machine_id INT NOT NULL,

    PRIMARY KEY (booking_id, machine_id),

    CONSTRAINT fk_bm_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(booking_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_bm_machine
        FOREIGN KEY (machine_id)
        REFERENCES machines(machine_id)

) ENGINE=InnoDB;


-- 11. TIME SLOT AVAILABILITY
-- =====================================================
-- Automatically calculates booked and remaining spots
-- based on existing reservations.

CREATE VIEW slot_availability AS
SELECT
    s.slot_id,
    s.slot_date,
    s.start_time,
    s.end_time,
    s.capacity,
    COUNT(b.booking_id) AS booked_spots,
    s.capacity - COUNT(b.booking_id) AS available_spots

FROM time_slots s

LEFT JOIN bookings b
    ON s.slot_id = b.slot_id

GROUP BY
    s.slot_id,
    s.slot_date,
    s.start_time,
    s.end_time,
    s.capacity;

