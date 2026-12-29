import nodemailer from "nodemailer";

const DEFAULT_FROM = "Transparência <nao-responder@apiaberta.pt>";

export function mailgunBaseUrl(region = process.env.MAILGUN_REGION || "eu") {
    return String(region).toLowerCase() === "us"
        ? "https://api.mailgun.net"
        : "https://api.eu.mailgun.net";
}

export function mailProvider() {
    if (process.env.MAILGUN_API_KEY) {
        return "mailgun";
    }
    if (process.env.SMTP_HOST) {
        return "smtp";
    }
    return "log";
}

async function sendWithMailgun({ to, subject, text }) {
    const domain = process.env.MAILGUN_DOMAIN || "apiaberta.pt";
    const endpoint = `${mailgunBaseUrl()}/v3/${domain}/messages`;
    const body = new URLSearchParams();
    body.set("from", process.env.MAILGUN_FROM || DEFAULT_FROM);
    body.set("to", to);
    body.set("subject", subject);
    body.set("text", text);

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            Authorization: `Basic ${Buffer.from(`api:${process.env.MAILGUN_API_KEY}`).toString("base64")}`,
        },
        body,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(payload.message || "O Mailgun recusou o envio do email.");
        error.status = response.status;
        throw error;
    }
    return { delivered: true, logged: false, provider: "mailgun", id: payload.id || null };
}

async function sendWithSmtp({ to, subject, text }) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
            : undefined,
    });
    await transporter.sendMail({
        from: process.env.SMTP_FROM || DEFAULT_FROM,
        to,
        subject,
        text,
    });
    return { delivered: true, logged: false, provider: "smtp" };
}

export async function sendMail({ to, subject, text }) {
    const provider = mailProvider();
    if (provider === "mailgun") {
        return sendWithMailgun({ to, subject, text });
    }
    if (provider === "smtp") {
        return sendWithSmtp({ to, subject, text });
    }
    console.log(`[email] para=${to} assunto=${subject}\n${text}`);
    return { delivered: false, logged: true, provider: "log" };
}
