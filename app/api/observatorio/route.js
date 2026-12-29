import { connection } from "next/server";
import { parseObservatoryFilters } from "@/lib/observatory.js";
import { loadObservatoryDistricts, loadObservatorySample, loadObservatoryUniverse } from "@/lib/queries.js";

async function settle(task) {
    try {
        return { ok: true, data: await task() };
    } catch (error) {
        return { ok: false, error: "indisponível" };
    }
}

function withDeadline(promise, ms = 6000) {
    return Promise.race([
        promise,
        new Promise((resolve) => {
            setTimeout(() => resolve({ ok: false, error: "indisponível" }), ms);
        }),
    ]);
}

export async function GET(request) {
    await connection();
    const url = new URL(request.url);
    const filters = parseObservatoryFilters({
        ano: url.searchParams.get("ano") || "",
        distrito: url.searchParams.get("distrito") || "",
        procedimento: url.searchParams.get("procedimento") || "",
    });

    const [universe, districts, sample] = await Promise.all([
        withDeadline(settle(() => loadObservatoryUniverse(filters))),
        filters.district ? Promise.resolve({ ok: true, data: [] }) : withDeadline(settle(() => loadObservatoryDistricts(filters.year))),
        withDeadline(settle(async () => {
            const loaded = await loadObservatorySample(filters);
            return { summary: loaded.summary };
        })),
    ]);

    return Response.json(
        { filters, universe, districts, sample },
        { headers: { "cache-control": "no-store" } },
    );
}
