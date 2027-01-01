const { randomBytes, createHash } = require("node:crypto");

function newToken() {
    return randomBytes(32).toString("base64url");
}

function tokenHash(token) {
    return createHash("sha256").update(token).digest("hex");
}

function validToken(token) {
    return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

// machBAR operates in Germany. Compare appointment dates/times in local
// campus time, independently of the MySQL container's system timezone.
function campusNow(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Berlin", year: "numeric", month: "2-digit",
        day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(date);
    const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

function canAccess(user, allowedRoles) {
    return Boolean(user && allowedRoles.includes(user.role));
}

function cookieValue(req, name) {
    const cookies = (req.headers.cookie || "").split(";");
    const match = cookies.map(c => c.trim()).find(c => c.startsWith(name + "="));
    return match ? match.slice(name.length + 1) : undefined;
}

const sessionCookie = "machbar_session";
const cookieOptions = () => ({
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/"
});

function attachUser(db) {
    return async (req, res, next) => {
        const token = cookieValue(req, sessionCookie);
        if (!validToken(token)) return next();
        try {
            const [rows] = await db.query(
                `SELECT u.user_id AS id, u.first_name AS name, u.last_name AS nachname,
                        u.email, COALESCE(r.role, 'visitor') AS role
                 FROM app_sessions s JOIN users u ON u.user_id = s.user_id
                 LEFT JOIN app_user_roles r ON r.user_id = u.user_id
                 WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()
                   AND u.is_active = TRUE`, [tokenHash(token)]
            );
            req.user = rows[0];
            next();
        } catch (error) {
            next(error);
        }
    };
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: "Sign in first." });
        if (!canAccess(req.user, roles)) {
            return res.status(403).json({ message: "Insufficient permissions." });
        }
        next();
    };
}

async function createSession(connection, userId) {
    const token = newToken();
    await connection.query(
        `INSERT INTO app_sessions (token_hash, user_id, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 8 HOUR))`,
        [tokenHash(token), userId]
    );
    return token;
}

module.exports = {
    newToken, tokenHash, validToken, campusNow, canAccess, cookieValue,
    sessionCookie, cookieOptions, attachUser, requireRole, createSession
};
