import nodemailer from "nodemailer";

export async function sendMail({ to, subject, text }) {
    const host = process.env.SMTP_HOST;
    if (!host) {
        console.log(`[email] para=${to} assunto=${subject}\n${text}`);
        return { delivered: false, logged: true };
    }
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
            : undefined,
    });
    await transporter.sendMail({
        from: process.env.SMTP_FROM || "Transparência <noreply@transparencia.apiaberta.pt>",
        to,
        subject,
        text,
    });
    return { delivered: true, logged: false };
}
