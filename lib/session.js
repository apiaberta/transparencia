import { cookies } from "next/headers";
import { getDb } from "./db.js";
import { readSession } from "./community.js";
import { hashSecret, safeEqual } from "./secrets.js";

export const SESSION_COOKIE = "transparencia_session";

export function sessionCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 14 * 24 * 60 * 60,
    };
}

export async function currentSession() {
    const db = await getDb();
    if (!db) {
        return { db: null, user: null, session: null, token: null };
    }
    const token = (await cookies()).get(SESSION_COOKIE)?.value || null;
    const found = await readSession(db, token);
    return { db, token, user: found?.user || null, session: found?.session || null };
}

export function csrfMatches(session, provided) {
    if (!session?.csrfHash || !provided) {
        return false;
    }
    if (session.csrf) {
        return safeEqual(session.csrf, provided);
    }
    return safeEqual(session.csrfHash, hashSecret(provided));
}

export function clientIp(request) {
    return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
