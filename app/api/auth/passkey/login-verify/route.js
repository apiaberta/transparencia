import { cookies } from "next/headers";
import { getDb } from "@/lib/db.js";
import { createSession } from "@/lib/community.js";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session.js";
import { verifyAuthentication } from "@/lib/webauthn.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    const body = await request.json();
    const user = await db.collection("users").findOne({ email: String(body.email || "").trim().toLowerCase() });
    if (!user) {
        return Response.json({ error: "Conta não encontrada." }, { status: 400 });
    }
    const challenge = await db.collection("challenges").findOne({
        userId: user._id,
        type: "login",
        expiresAt: { $gt: new Date() },
    });
    const passkey = await db.collection("passkeys").findOne({
        userId: user._id,
        credentialId: body.response?.id,
    });
    if (!challenge || !passkey) {
        return Response.json({ error: "Não foi possível validar a passkey." }, { status: 400 });
    }
    const verification = await verifyAuthentication(body.response, challenge.challenge, passkey);
    if (!verification.verified) {
        return Response.json({ error: "A passkey não foi aceite." }, { status: 400 });
    }
    await db.collection("passkeys").updateOne(
        { _id: passkey._id },
        { $set: { counter: verification.authenticationInfo.newCounter } },
    );
    await db.collection("challenges").deleteMany({ userId: user._id, type: "login" });
    const session = await createSession(db, user._id);
    (await cookies()).set(SESSION_COOKIE, session.token, sessionCookieOptions());
    return Response.json({ ok: true, csrf: session.csrf });
}
