import { requestCorrection } from "@/lib/community.js";
import { getDb } from "@/lib/db.js";
import { clientIp } from "@/lib/session.js";
import { takeRateLimit } from "@/lib/rate-limit.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "O canal de correção está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    if (!takeRateLimit(`contacto:${clientIp(request)}`, { limit: 5 }).ok) {
        return Response.json({ error: "Demasiados pedidos. Tenta mais tarde." }, { status: 429 });
    }
    const result = await requestCorrection(db, await request.json());
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json({ ok: true });
}
