import { castVote } from "@/lib/community.js";
import { csrfMatches, currentSession } from "@/lib/session.js";

export async function POST(request, { params }) {
    const { db, user, session } = await currentSession();
    if (!db) {
        return Response.json({ error: "A comunidade está indisponível: falta MONGODB_URI." }, { status: 503 });
    }
    if (!user) {
        return Response.json({ error: "Inicia sessão para votar." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json();
    const result = await castVote(db, user, {
        submissionId: id,
        value: body.value,
        justification: body.justification,
    });
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json(result);
}
