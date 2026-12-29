import { currentSession, csrfMatches } from "@/lib/session.js";
import { storedCredential, verifyRegistration } from "@/lib/webauthn.js";

export async function POST(request) {
    const { db, user, session } = await currentSession();
    if (!db || !user?.emailVerified) {
        return Response.json({ error: "Sessão inválida." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const body = await request.json();
    const challenge = await db.collection("challenges").findOne({
        userId: user._id,
        type: "registo",
        expiresAt: { $gt: new Date() },
    });
    if (!challenge) {
        return Response.json({ error: "O desafio da passkey expirou." }, { status: 400 });
    }
    const verification = await verifyRegistration(body, challenge.challenge);
    if (!verification.verified) {
        return Response.json({ error: "A passkey não foi aceite." }, { status: 400 });
    }
    const stored = storedCredential(verification.registrationInfo, body.response?.transports);
    await db.collection("passkeys").insertOne({
        userId: user._id,
        ...stored,
        createdAt: new Date(),
    });
    await db.collection("users").updateOne({ _id: user._id }, { $set: { passkeyRegistered: true } });
    await db.collection("challenges").deleteMany({ userId: user._id, type: "registo" });
    return Response.json({ ok: true });
}
