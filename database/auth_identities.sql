CREATE TABLE IF NOT EXISTS machbar_booking.auth_identities (
    identity_id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,
    provider VARCHAR(50) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) DEFAULT NULL,

    CONSTRAINT unique_auth_identity
        UNIQUE (provider, provider_subject),

    CONSTRAINT fk_auth_user
        FOREIGN KEY (user_id)
        REFERENCES machbar_booking.users(user_id)
        ON DELETE CASCADE
);