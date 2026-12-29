import { DISTRICTS, PROCEDURE_TYPES } from "./config.js";
import { dailyTimeline, monthlyTimeline, procedureBreakdown, rankParties, samplePeriod, sumValues } from "./aggregate.js";
import { evaluateDirectConcentration, evaluateNearLegalLimit, evaluateRecurringSupplier } from "./indicators.js";

export function parseObservatoryFilters(searchParams = {}) {
    const yearRaw = Array.isArray(searchParams.ano) ? searchParams.ano[0] : searchParams.ano;
    const districtRaw = Array.isArray(searchParams.distrito) ? searchParams.distrito[0] : searchParams.distrito;
    const typeRaw = Array.isArray(searchParams.procedimento) ? searchParams.procedimento[0] : searchParams.procedimento;
    const year = Number(yearRaw);
    return {
        year: [2024, 2025, 2026].includes(year) ? year : 2026,
        district: DISTRICTS.includes(districtRaw) ? districtRaw : "",
        procedure: PROCEDURE_TYPES.includes(typeRaw) ? typeRaw : "",
    };
}

export function filterSample(contracts, filters) {
    return (contracts || []).filter((contract) => {
        if (filters.district && contract.local?.district !== filters.district && !String(contract.local?.raw || "").includes(filters.district)) {
            return false;
        }
        if (filters.procedure && contract.type !== filters.procedure) {
            return false;
        }
        return true;
    });
}

export function uniquePartyCount(contracts, side) {
    const keys = new Set();
    for (const contract of contracts || []) {
        const party = side === "entity" ? contract.entity : contract.awarded;
        keys.add(party?.nif || `sem-nif:${party?.name || "desconhecido"}`);
    }
    return keys.size;
}

export function districtCountsFromSample(contracts) {
    const totals = new Map();
    for (const contract of contracts || []) {
        const district = contract.local?.district || "Sem distrito";
        const current = totals.get(district) || { district, contracts: 0, value: 0 };
        current.contracts += 1;
        current.value += contract.value || 0;
        totals.set(district, current);
    }
    return [...totals.values()].sort((a, b) => b.value - a.value || b.contracts - a.contracts);
}

export function buildAnomalyFeed(contracts, limit = 12) {
    const flags = [];
    for (const contract of contracts || []) {
        const near = evaluateNearLegalLimit(contract);
        if (near) {
            flags.push({
                id: `${contract.id}-limite`,
                kind: near.name,
                title: contract.description,
                href: `/contrato/${contract.id}`,
                contractId: contract.id,
                detail: `${contract.entity?.name || "Entidade"} · ${contract.awarded?.name || "Adjudicatário"}`,
                value: contract.value,
                date: contract.date,
            });
        }
    }
    for (const flag of evaluateDirectConcentration(contracts).slice(0, 8)) {
        flags.push({
            id: `${flag.entityNif}-${flag.awardedNif}-ad`,
            kind: flag.name,
            title: `${flag.entityName} → ${flag.awardedName}`,
            href: `/entidade/${flag.entityNif}`,
            contractId: flag.detail.contractIds?.[0] || null,
            detail: `${flag.detail.count} ajustes diretos na janela de ${flag.detail.windowYears} anos`,
            value: flag.detail.total,
            date: flag.detail.endDate,
        });
    }
    const byEntity = new Map();
    for (const contract of contracts || []) {
        if (!contract.entity?.nif) {
            continue;
        }
        if (!byEntity.has(contract.entity.nif)) {
            byEntity.set(contract.entity.nif, []);
        }
        byEntity.get(contract.entity.nif).push(contract);
    }
    for (const [nif, rows] of byEntity) {
        const recurring = evaluateRecurringSupplier(rows);
        if (recurring) {
            flags.push({
                id: `${nif}-recorrente`,
                kind: recurring.name,
                title: rows[0].entity.name,
                href: `/entidade/${nif}`,
                contractId: null,
                detail: `Os ${recurring.detail.topCount} maiores fornecedores concentram o valor desta janela`,
                value: recurring.detail.topValue,
                date: rows[0].date,
            });
        }
    }
    return flags.slice(0, limit);
}

export function summarizeSample(contracts) {
    return {
        count: (contracts || []).length,
        value: sumValues(contracts),
        entities: uniquePartyCount(contracts, "entity"),
        suppliers: uniquePartyCount(contracts, "awarded"),
        period: samplePeriod(contracts),
        monthly: monthlyTimeline(contracts),
        daily: dailyTimeline(contracts),
        topEntities: rankParties(contracts, "entity", 8),
        topSuppliers: rankParties(contracts, "awarded", 8),
        procedures: procedureBreakdown(contracts).map((item) => ({ type: item.type, contracts: item.count })),
        districts: districtCountsFromSample(contracts).slice(0, 10),
        anomalies: buildAnomalyFeed(contracts),
    };
}
