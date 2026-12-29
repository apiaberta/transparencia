import { OBSERVATORY_YEARS } from "./config.js";
import { decodeApiText } from "./parse.js";

export function aggregationFilters(filters) {
    const params = { year: filters.year };
    if (filters.district) {
        params.district = filters.district;
    }
    if (filters.procedure) {
        params.type = filters.procedure;
    }
    return params;
}

export function overviewReady(payload) {
    return Boolean(
        payload
        && Number.isFinite(Number(payload.total_contracts))
        && payload.coverage
        && !payload.error,
    );
}

export function mapRankingRows(rows) {
    return (rows || []).map((row) => ({
        key: row.nif || row.name,
        nif: row.nif || null,
        name: decodeApiText(row.name) || "Sem nome",
        value: Number(row.value) || 0,
        count: Number(row.count) || 0,
        hasNif: Boolean(row.nif),
    }));
}

export function mapTimeline(rows) {
    return (rows || []).map((row) => ({
        month: row.period,
        count: Number(row.count) || 0,
        value: Number(row.value) || 0,
    }));
}

export function mapDistrictRows(rows, level = "district") {
    return (rows || []).map((row) => ({
        district: level === "municipality" ? (row.municipality || row.district) : row.district,
        contracts: Number(row.count) || 0,
        value: Number(row.value) || 0,
    })).filter((row) => row.district);
}

export function coverageText(payload, fallback) {
    if (!payload?.coverage) {
        return fallback;
    }
    const coverage = payload.coverage;
    const source = coverage.source === "precomputed" ? "agregados pré-calculados" : "agregação em direto";
    const span = coverage.from && coverage.to ? `, de ${coverage.from} a ${coverage.to}` : "";
    return `Universo completo via API${span}. ${coverage.contracts} contratos neste filtro. Fonte: ${source}.`;
}

export async function loadUniverseDashboard(filters, api) {
    const params = aggregationFilters(filters);
    const overview = await api.getAggregation("/v1/base/aggregations/overview", params);
    if (!overview.available || !overviewReady(overview.data)) {
        return null;
    }

    const [timelineMonth, entities, suppliers, districts, yearSeries] = await Promise.all([
        api.getAggregation("/v1/base/aggregations/timeline", { ...params, granularity: "month" }),
        api.getAggregation("/v1/base/aggregations/rankings", { ...params, by: "entity", limit: 8 }),
        api.getAggregation("/v1/base/aggregations/rankings", { ...params, by: "supplier", limit: 8 }),
        filters.district
            ? api.getAggregation("/v1/base/aggregations/districts", { ...params, level: "municipality" })
            : api.getAggregation("/v1/base/aggregations/districts", { ...params, level: "district" }),
        Promise.all(OBSERVATORY_YEARS.map(async (year) => {
            const result = await api.getAggregation("/v1/base/aggregations/overview", {
                ...params,
                year,
            });
            return {
                year,
                contracts: result.available ? Number(result.data.total_contracts) || 0 : 0,
            };
        })),
    ]);

    let timeline = timelineMonth.available ? mapTimeline(timelineMonth.data.data) : [];
    if (timeline.length < 2) {
        const daily = await api.getAggregation("/v1/base/aggregations/timeline", { ...params, granularity: "day" });
        if (daily.available) {
            timeline = mapTimeline(daily.data.data);
        }
    }

    const data = overview.data;
    return {
        mode: "universe",
        lastSync: data.last_sync || null,
        coverage: coverageText(data, "Universo completo via API."),
        contracts: Number(data.total_contracts) || 0,
        value: Number(data.total_value) || 0,
        entities: Number(data.distinct_entities) || 0,
        suppliers: Number(data.distinct_suppliers) || 0,
        ajusteShare: Number(data.ajuste_direto?.count_share) || 0,
        ajusteCount: Number(data.ajuste_direto?.count) || 0,
        yearSeries,
        timeline,
        timelineGrain: timeline[0]?.month?.length === 10 ? "day" : "month",
        procedures: (data.by_procedure || []).map((row) => ({
            type: row.type,
            contracts: Number(row.count) || 0,
            value: Number(row.value) || 0,
        })),
        places: districts.available ? mapDistrictRows(districts.data.data, districts.data.level) : [],
        placeLevel: filters.district ? "municipality" : "district",
        topEntities: entities.available ? mapRankingRows(entities.data.by_value) : [],
        topSuppliers: suppliers.available ? mapRankingRows(suppliers.data.by_value) : [],
        rankingsReady: entities.available && suppliers.available,
        timelineReady: timeline.length > 0,
        placesReady: districts.available,
    };
}
