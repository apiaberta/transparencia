import { connection } from "next/server";
import { lookupContract } from "@/lib/api.js";
import { createSubmission, listPublicSubmissions } from "@/lib/community.js";
import { getDb, isDatabaseConfigured } from "@/lib/db.js";
import { csrfMatches, currentSession } from "@/lib/session.js";
import { takeRateLimit } from "@/lib/rate-limit.js";

export async function GET(request) {
    await connection();
    if (!isDatabaseConfigured()) {
        return Response.json({ disponivel: false, items: [] });
    }
    const db = await getDb();
    const url = new URL(request.url);
    const items = await listPublicSubmissions(db, {
        nif: url.searchParams.get("nif") || "",
        contractId: url.searchParams.get("contrato") || "",
    });
    return Response.json({
        disponivel: true,
        items: items.map((item) => ({
            id: String(item._id),
            type: item.type,
            title: item.title,
            targetNif: item.targetNif,
            relatedNif: item.relatedNif,
            contractId: item.contractId,
            officialUrl: item.officialUrl,
            status: item.status,
            score: item.score,
            version: item.version,
            createdAt: item.createdAt,
        })),
    });
}

export async function POST(request) {
    const { db, user, session } = await currentSession();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    if (!user) {
        return Response.json({ error: "Inicia sessão para submeter." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    if (!takeRateLimit(`submeter:${user._id}`, { limit: 20, windowMs: 60 * 60 * 1000 }).ok) {
        return Response.json({ error: "Atingiste o limite de submissões desta hora." }, { status: 429 });
    }
    const body = await request.json();
    const result = await createSubmission(db, user, body, { lookupContract });
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json({ ok: true, id: result.id });
}
