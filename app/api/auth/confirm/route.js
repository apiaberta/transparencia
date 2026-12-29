import { cookies } from "next/headers";
import { getDb } from "@/lib/db.js";
import { confirmEmailCode, createSession } from "@/lib/community.js";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session.js";

export async function POST(request) {
    const db = await getDb();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    const body = await request.json();
    const result = await confirmEmailCode(db, body);
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    const session = await createSession(db, result.user._id);
    (await cookies()).set(SESSION_COOKIE, session.token, sessionCookieOptions());
    return Response.json({
        ok: true,
        csrf: session.csrf,
        precisaPasskey: !result.user.passkeyRegistered,
    });
}
