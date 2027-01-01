const {
    newToken, tokenHash, validToken, cookieValue, cookieOptions, sessionCookie, createSession
} = require("./security");

// Conditional OpenID Connect adapter. The university must confirm OIDC
// support and provide real client registration details. No fake login route.
function ssoConfigured() {
    return Boolean(process.env.OIDC_ISSUER && process.env.OIDC_CLIENT_ID &&
        process.env.OIDC_CLIENT_SECRET && process.env.OIDC_CALLBACK_URL &&
        process.env.PUBLIC_APP_URL);
}

function validClaims(claims) {
    return claims && typeof claims.iss === "string" && typeof claims.sub === "string" &&
        typeof claims.email === "string" && claims.email.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email) && claims.email_verified === true;
}

function defaultRole(claims) {
    const claim = claims[process.env.OIDC_AFFILIATION_CLAIM || "eduPersonAffiliation"];
    const affiliations = Array.isArray(claim) ? claim : [claim];
    return affiliations.includes(process.env.OIDC_STUDENT_VALUE || "student") ? "student" : "visitor";
}

async function provisionVerifiedIdentity(db, claims) {
    if (!validClaims(claims)) throw new Error("Missing verified OIDC identity");
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        // An issuer + subject pair is stable; email alone is not an identity.
        const subject = tokenHash(JSON.stringify([claims.iss, claims.sub]));
        const [identities] = await connection.query(
            `SELECT u.user_id AS id, u.is_active AS active
             FROM auth_identities i JOIN users u ON u.user_id = i.user_id
             WHERE i.provider = 'tu-oidc' AND i.provider_subject = ? FOR UPDATE`, [subject]
        );
        let userId;
        if (identities.length) {
            if (!identities[0].active) throw new Error("Inactive account");
            userId = identities[0].id;
            // Do not silently link or change accounts based on email.
            const [users] = await connection.query("SELECT email FROM users WHERE user_id = ?", [userId]);
            if (users[0].email.toLowerCase() !== claims.email.toLowerCase()) {
                throw new Error("Email change requires account administrator review");
            }
        } else {
            const [users] = await connection.query("SELECT user_id FROM users WHERE email = ?", [claims.email]);
            if (users.length) throw new Error("Account linking requires administrator review");
            const [result] = await connection.query(
                "INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?)",
                [String(claims.given_name || "TU user").slice(0,100),
                    String(claims.family_name || "").slice(0,100), claims.email.toLowerCase()]
            );
            userId = result.insertId;
            await connection.query(
                "INSERT INTO auth_identities (user_id, provider, provider_subject) VALUES (?, 'tu-oidc', ?)",
                [userId, subject]
            );
            await connection.query("INSERT INTO app_user_roles (user_id, role) VALUES (?, ?)",
                [userId, defaultRole(claims)]);
        }
        const token = await createSession(connection, userId);
        await connection.commit();
        return token;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

function registerSso(app, db) {
    let discovery;
    async function getClient() {
        if (!discovery) {
            discovery = (async () => {
                const client = await import("openid-client");
                const issuer = new URL(process.env.OIDC_ISSUER);
                const callback = new URL(process.env.OIDC_CALLBACK_URL);
                const frontend = new URL(process.env.PUBLIC_APP_URL);
                if (issuer.protocol !== "https:" ||
                    (process.env.NODE_ENV === "production" &&
                        (callback.protocol !== "https:" || frontend.protocol !== "https:"))) {
                    throw new Error("Invalid OIDC URL configuration");
                }
                const config = await client.discovery(issuer,
                    process.env.OIDC_CLIENT_ID, process.env.OIDC_CLIENT_SECRET);
                return { client, config };
            })().catch(error => {
                discovery = null;
                throw error;
            });
        }
        return discovery;
    }

    app.get("/api/auth/sso", async (req, res) => {
        if (!ssoConfigured()) return res.status(503).json({ message: "University SSO not configured." });
        const { client, config } = await getClient();
        const state = newToken(), nonce = newToken(), browser = newToken();
        const verifier = client.randomPKCECodeVerifier();
        const challenge = await client.calculatePKCECodeChallenge(verifier);
        await db.query("DELETE FROM oidc_login_attempts WHERE expires_at <= UTC_TIMESTAMP()");
        await db.query(
            `INSERT INTO oidc_login_attempts (state_hash, browser_hash, verifier, nonce, expires_at)
             VALUES (?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
            [tokenHash(state), tokenHash(browser), verifier, nonce]
        );
        res.cookie("machbar_oidc", browser, { ...cookieOptions(), maxAge: 600000 });
        res.redirect(client.buildAuthorizationUrl(config, {
            redirect_uri: process.env.OIDC_CALLBACK_URL, scope: "openid profile email",
            state, nonce, code_challenge: challenge, code_challenge_method: "S256"
        }).toString());
    });

    app.get("/api/auth/callback", async (req, res) => {
        if (!ssoConfigured()) return res.status(503).json({ message: "University SSO not configured." });
        const state = req.query.state;
        const browser = cookieValue(req, "machbar_oidc");
        if (!validToken(state) || !validToken(browser)) {
            return res.status(400).json({ message: "Invalid login attempt." });
        }
        const [rows] = await db.query(
            `SELECT verifier, nonce FROM oidc_login_attempts WHERE state_hash = ?
             AND browser_hash = ? AND expires_at > UTC_TIMESTAMP()`,
            [tokenHash(state), tokenHash(browser)]
        );
        if (!rows.length) return res.status(400).json({ message: "Invalid login attempt." });
        const [used] = await db.query(
            `DELETE FROM oidc_login_attempts WHERE state_hash = ? AND browser_hash = ?
             AND expires_at > UTC_TIMESTAMP()`, [tokenHash(state), tokenHash(browser)]
        );
        if (used.affectedRows !== 1) return res.status(400).json({ message: "Invalid login attempt." });
        res.clearCookie("machbar_oidc", cookieOptions());
        try {
            const { client, config } = await getClient();
            // The configured redirect URI, not an untrusted Host header.
            const url = new URL(process.env.OIDC_CALLBACK_URL);
            url.search = new URL(req.originalUrl, url.origin).search;
            const tokens = await client.authorizationCodeGrant(config, url, {
                pkceCodeVerifier: rows[0].verifier,
                expectedState: state,
                expectedNonce: rows[0].nonce,
                idTokenExpected: true
            });
            const token = await provisionVerifiedIdentity(db, tokens.claims());
            const previous = cookieValue(req, sessionCookie);
            if (validToken(previous)) await db.query("DELETE FROM app_sessions WHERE token_hash = ?", [tokenHash(previous)]);
            res.cookie(sessionCookie, token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 });
            res.redirect(new URL("/dashboard", process.env.PUBLIC_APP_URL).toString());
        } catch (error) {
            console.error("SSO callback failed:", error.code || error.name);
            res.status(401).json({ message: "Sign-in failed. Contact the account administrator." });
        }
    });

    app.get("/api/auth/me", (req, res) => {
        if (!req.user) return res.status(401).json({ message: "Sign in first." });
        res.json(req.user);
    });

    app.post("/api/auth/logout", async (req, res) => {
        const token = cookieValue(req, sessionCookie);
        if (validToken(token)) await db.query("DELETE FROM app_sessions WHERE token_hash = ?", [tokenHash(token)]);
        res.clearCookie(sessionCookie, cookieOptions());
        res.status(204).end();
    });
}

module.exports = { registerSso, validClaims, defaultRole, provisionVerifiedIdentity, ssoConfigured };
