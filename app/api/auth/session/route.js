import { connection } from "next/server";
import { currentSession } from "@/lib/session.js";
import { isDatabaseConfigured } from "@/lib/db.js";

export async function GET() {
    await connection();
    if (!isDatabaseConfigured()) {
        return Response.json({ disponivel: false, user: null });
    }
    const { user, session } = await currentSession();
    if (!user || !session) {
        return Response.json({ disponivel: true, user: null });
    }
    return Response.json({
        disponivel: true,
        csrf: session.csrf,
        user: {
            id: String(user._id),
            publicName: user.publicName,
            emailVerified: user.emailVerified,
            passkeyRegistered: user.passkeyRegistered,
            reputationPoints: user.reputationPoints,
            tier: user.tier,
        },
    });
}
