import { connection } from "next/server";
import { parseObservatoryFilters } from "@/lib/observatory.js";
import { loadObservatoryDashboard, loadObservatoryDistricts, loadObservatorySample, loadObservatoryUniverse } from "@/lib/queries.js";

async function settle(task) {
    try {
        return { ok: true, data: await task() };
    } catch {
        return { ok: false, error: "indisponível" };
    }
}

function withDeadline(promise, ms = 14000) {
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

    const dashboard = await withDeadline(settle(() => loadObservatoryDashboard(filters)));
    if (dashboard.ok && dashboard.data.mode === "universe") {
        return Response.json(
            { filters, mode: "universe", dashboard: dashboard.data },
            { headers: { "cache-control": "no-store" } },
        );
    }

    const [universe, districts, sample] = await Promise.all([
        withDeadline(settle(() => loadObservatoryUniverse(filters))),
        filters.district ? Promise.resolve({ ok: true, data: [] }) : withDeadline(settle(() => loadObservatoryDistricts(filters.year))),
        dashboard.ok && dashboard.data.sample
            ? Promise.resolve({ ok: true, data: { summary: dashboard.data.sample } })
            : withDeadline(settle(async () => {
                const loaded = await loadObservatorySample(filters);
                return { summary: loaded.summary };
            })),
    ]);

    return Response.json(
        {
            filters,
            mode: "sample",
            fallback: true,
            universe,
            districts,
            sample,
        },
        { headers: { "cache-control": "no-store" } },
    );
}
