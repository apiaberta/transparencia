import { connection } from "next/server";
import { loadFundsDashboard } from "@/lib/queries.js";

export async function GET() {
    await connection();
    try {
        const dashboard = await loadFundsDashboard();
        return Response.json(dashboard, { headers: { "cache-control": "no-store" } });
    } catch {
        return Response.json({ available: false }, { headers: { "cache-control": "no-store" } });
    }
}
