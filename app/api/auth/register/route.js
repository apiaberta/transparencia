import { ensureIndexes, getDb } from "@/lib/db.js";
import { startEmailChallenge } from "@/lib/community.js";
import { sendMail } from "@/lib/mail.js";
import { clientIp } from "@/lib/session.js";
import { takeRateLimit } from "@/lib/rate-limit.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    const limited = takeRateLimit(`registo:${clientIp(request)}`, { limit: 8 });
    if (!limited.ok) {
        return Response.json({ error: "Demasiados pedidos. Tenta mais tarde." }, { status: 429 });
    }
    await ensureIndexes(db);
    const body = await request.json();
    const result = await startEmailChallenge(db, {
        email: body.email,
        publicName: body.publicName,
        purpose: "registo",
    });
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    await sendMail({
        to: result.email,
        subject: "Código de confirmação · Transparência",
        text: `O teu código de confirmação é ${result.code}. Expira em 15 minutos.`,
    });
    return Response.json({ ok: true });
}
