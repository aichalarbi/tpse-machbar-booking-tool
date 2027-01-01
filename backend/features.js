// The default mode supports the uploaded V2 schema. No DDL or migrations run.
function featureFlags(env = process.env) {
    const extendedDb = env.EXTENDED_DB_ENABLED === "true";
    const production = env.NODE_ENV === "production";
    return {
        extendedDb,
        production,
        // Existing development UI lists all bookings. Only explicitly enable
        // this for a local, synthetic-data test. Never enable it in production.
        allowLocalBookingList: !production && env.ALLOW_LOCAL_BOOKING_LIST === "true",
        enforceTraining: extendedDb && (production || env.ENFORCE_HALL_TRAINING === "true")
    };
}

module.exports = { featureFlags };
