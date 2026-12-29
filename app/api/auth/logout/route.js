import { cookies } from "next/headers";
import { destroySession } from "@/lib/community.js";
import { currentSession, SESSION_COOKIE } from "@/lib/session.js";

export async function POST() {
    const { db, token } = await currentSession();
    if (db) {
        await destroySession(db, token);
    }
    (await cookies()).delete(SESSION_COOKIE);
    return Response.json({ ok: true });
}
