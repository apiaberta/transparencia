import { getDb } from "@/lib/db.js";
import { authenticationOptions } from "@/lib/webauthn.js";
import { clientIp } from "@/lib/session.js";
import { takeRateLimit } from "@/lib/rate-limit.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    if (!takeRateLimit(`passkey:${clientIp(request)}`, { limit: 12 }).ok) {
        return Response.json({ error: "Demasiados pedidos. Tenta mais tarde." }, { status: 429 });
    }
    const body = await request.json();
    const user = await db.collection("users").findOne({ email: String(body.email || "").trim().toLowerCase() });
    if (!user?.emailVerified || !user.passkeyRegistered) {
        return Response.json({ error: "Esta conta ainda não tem passkey." }, { status: 400 });
    }
    const passkeys = await db.collection("passkeys").find({ userId: user._id }).toArray();
    const options = await authenticationOptions(passkeys);
    await db.collection("challenges").insertOne({
        userId: user._id,
        type: "login",
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    return Response.json(options);
}
