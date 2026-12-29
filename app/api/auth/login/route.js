import { getDb } from "@/lib/db.js";
import { startEmailChallenge } from "@/lib/community.js";
import { sendMail } from "@/lib/mail.js";
import { clientIp } from "@/lib/session.js";
import { takeRateLimit } from "@/lib/rate-limit.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    const limited = takeRateLimit(`login:${clientIp(request)}`, { limit: 8 });
    if (!limited.ok) {
        return Response.json({ error: "Demasiados pedidos. Tenta mais tarde." }, { status: 429 });
    }
    const body = await request.json();
    const user = await db.collection("users").findOne({ email: String(body.email || "").trim().toLowerCase() });
    if (!user?.emailVerified) {
        return Response.json({ error: "Confirma primeiro o email da conta." }, { status: 400 });
    }
    if (!user.passkeyRegistered) {
        const challenge = await startEmailChallenge(db, { email: user.email, purpose: "recuperar" });
        if (challenge.ok) {
            await sendMail({
                to: challenge.email,
                subject: "Código para concluir a conta · Transparência",
                text: `O teu código é ${challenge.code}. Expira em 15 minutos.`,
            });
        }
        return Response.json({ ok: true, precisaCodigo: true });
    }
    return Response.json({ ok: true, precisaPasskey: true });
}
