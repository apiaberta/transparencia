import { reviseSubmission } from "@/lib/community.js";
import { csrfMatches, currentSession } from "@/lib/session.js";

export async function POST(request, { params }) {
    const { db, user, session } = await currentSession();
    if (!db || !user) {
        return Response.json({ error: "Inicia sessão para corrigir." }, { status: 401 });
    }
    if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
        return Response.json({ error: "Pedido sem proteção CSRF." }, { status: 403 });
    }
    const { id } = await params;
    const result = await reviseSubmission(db, user, id, await request.json());
    if (!result.ok) {
        return Response.json({ error: result.error }, { status: 400 });
    }
    return Response.json(result);
}
