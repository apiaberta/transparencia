import { connection } from "next/server";
import { loadHomePanel } from "@/lib/queries.js";

export async function GET() {
    await connection();
    try {
        const panel = await loadHomePanel();
        return Response.json(panel, { headers: { "cache-control": "no-store" } });
    } catch {
        return Response.json({ available: false }, { headers: { "cache-control": "no-store" } });
    }
}
