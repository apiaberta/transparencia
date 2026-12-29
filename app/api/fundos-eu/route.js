import { connection } from "next/server";
import { loadFundsDashboard } from "@/lib/queries.js";

export async function GET(request) {
    await connection();
    const url = new URL(request.url);
    const tipo = url.searchParams.get("tipo") || "";
    try {
        const dashboard = await loadFundsDashboard({ tipo });
        return Response.json(dashboard, { headers: { "cache-control": "no-store" } });
    } catch {
        return Response.json({ available: false }, { headers: { "cache-control": "no-store" } });
    }
}
