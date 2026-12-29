import { hideSubmission, reviewSubmission } from "@/lib/community.js";
import { csrfMatches, currentSession } from "@/lib/session.js";

export async function POST(request, { params }) {
    const { db, user, session } = await currentSession();
    if (!db || !user) {
        return Response.json({ error: "Inicia sessão para rever." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json();
    const result = body.ocultar
        ? await hideSubmission(db, user, id)
        : await reviewSubmission(db, user, { submissionId: id, decision: body.decision });
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json(result);
}
