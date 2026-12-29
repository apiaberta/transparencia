import { createMcpToken, revokeMcpToken } from "@/lib/community.js";
import { csrfMatches, currentSession } from "@/lib/session.js";

export async function GET() {
    const { db, user } = await currentSession();
    if (!db || !user) {
        return Response.json({ error: "Inicia sessão." }, { status: 401 });
    }
    const items = await db.collection("mcpTokens").find({ userId: user._id }).sort({ createdAt: -1 }).toArray();
    return Response.json({
        items: items.map((item) => ({
            id: String(item._id),
            label: item.label,
            createdAt: item.createdAt,
            revokedAt: item.revokedAt,
        })),
    });
}

export async function POST(request) {
    const { db, user, session } = await currentSession();
    if (!db || !user) {
        return Response.json({ error: "Inicia sessão." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const body = await request.json();
    if (body.revoke) {
        await revokeMcpToken(db, user, body.revoke);
        return Response.json({ ok: true });
    }
    const result = await createMcpToken(db, user, body.label);
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json(result);
}
