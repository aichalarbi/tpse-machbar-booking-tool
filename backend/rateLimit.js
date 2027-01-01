// A bounded, process-local development guard. Shared deployment needs an
// infrastructure-level limiter before public email endpoints are exposed.
function createRateLimiter({ limit = 5, windowMs = 15 * 60 * 1000, maxKeys = 10000 } = {}) {
    const entries = new Map();
    return (key, now = Date.now()) => {
        for (const [k, entry] of entries) {
            if (entry.until <= now) entries.delete(k);
        }
        let entry = entries.get(key);
        if (!entry) {
            if (entries.size >= maxKeys) return false;
            entry = { count: 0, until: now + windowMs };
            entries.set(key, entry);
        }
        if (entry.count >= limit) return false;
        entry.count++;
        return true;
    };
}

module.exports = { createRateLimiter };
