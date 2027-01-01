const fs = require("node:fs/promises");
const path = require("node:path");
const { newToken } = require("./security");

function confirmationMessage(booking, token) {
    const lines = [
        `Your booking / Ihre Buchung: ${booking.datum}, ${booking.uhrzeit}–${booking.endTime}`
    ];
    if (token) {
        const base = new URL(process.env.PUBLIC_APP_URL || "http://localhost:5173");
        if (process.env.NODE_ENV === "production" && base.protocol !== "https:") {
            throw new Error("PUBLIC_APP_URL must use HTTPS in production.");
        }
        const url = new URL("/buchung-verwalten", base);
        // Keep the secret out of the web server's access logs.
        url.hash = new URLSearchParams({ token }).toString();
        lines.push("View or cancel / Buchung ansehen oder stornieren:", url.toString(),
            "Keep this link private. You can view the booking until the appointment ends.");
        if (token.startsWith("v1.")) lines.push("Online cancellation is available before the appointment starts.");
    } else {
        lines.push("Please contact machBAR to manage your appointment.");
    }
    return { to: booking.email, subject: "machBAR booking confirmation / Buchungsbestätigung", text: lines.join("\n") };
}

async function sendMail(message) {
    const mode = process.env.MAIL_MODE || "disabled";
    if (mode === "disabled") return "not-configured";

    try {
        if (mode === "preview" && process.env.NODE_ENV !== "production") {
            // Local test only. Never return the link in the booking API.
            const dir = process.env.MAIL_PREVIEW_DIR || path.join(__dirname, "mail-preview");
            await fs.mkdir(dir, { recursive: true, mode: 0o700 });
            await fs.writeFile(path.join(dir, newToken() + ".txt"),
                `To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`,
                { mode: 0o600, flag: "wx" });
            return "preview";
        }
        if (mode !== "smtp" || !process.env.SMTP_HOST || !process.env.SMTP_FROM) {
            return "not-configured";
        }

        // Load only when SMTP is configured; development unit tests can run offline.
        const nodemailer = require("nodemailer");
        const port = Number(process.env.SMTP_PORT || 587);
        const transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            requireTLS: port !== 465,
            ...(process.env.SMTP_USER ? {
                auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
            } : {}),
            connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
        });
        try {
            await transport.sendMail({ from: process.env.SMTP_FROM, ...message });
            return "sent";
        } finally {
            transport.close();
        }
    } catch (error) {
        // Do not log recipients, credentials or management tokens.
        console.error("Booking email could not be sent:", error.code || error.name);
        return "failed";
    }
}

async function sendConfirmation(booking, token) {
    try {
        return await sendMail(confirmationMessage(booking, token));
    } catch (error) {
        console.error("Could not prepare confirmation:", error.code || error.name);
        return "failed";
    }
}

// Call only after a verified request is stored by the future approval workflow.
function approvalMessage(request, recipient = process.env.STAFF_APPROVAL_EMAIL) {
    if (typeof recipient !== "string" || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(recipient)) return null;
    if (!Number.isSafeInteger(request?.userId) || request.userId < 1 ||
        !["hiwi", "admin"].includes(request.role)) throw new Error("Invalid approval request");
    return {
        to: recipient,
        subject: "machBAR: staff permission approval requested",
        text: `A verified account (user ID ${request.userId}) requested the role ${request.role}. Review this request in the authenticated administration interface. Do not approve permissions directly by email.`
    };
}

async function sendStaffApprovalNotification(request) {
    const message = approvalMessage(request);
    return message ? sendMail(message) : "not-configured";
}

module.exports = { confirmationMessage, sendConfirmation, sendMail, approvalMessage, sendStaffApprovalNotification };
