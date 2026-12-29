import { currentSession, csrfMatches } from "@/lib/session.js";
import { registrationOptions } from "@/lib/webauthn.js";

export async function POST(request) {
    const { db, user, session } = await currentSession();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    if (!user?.emailVerified) {
        return Response.json({ error: "Confirma o email antes de registar a passkey." }, { status: 401 });
    }
    const csrf = request.headers.get("x-csrf-token");
    if (!csrfMatches(session, csrf)) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const passkeys = await db.collection("passkeys").find({ userId: user._id }).toArray();
    const options = await registrationOptions(user, passkeys);
    await db.collection("challenges").insertOne({
        userId: user._id,
        type: "registo",
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    return Response.json(options);
}
