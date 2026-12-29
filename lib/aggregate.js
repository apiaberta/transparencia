import { isAjusteDireto } from "./indicators.js";

function partyKey(party) {
    if (party?.nif) {
        return party.nif;
    }
    return `sem-nif:${party?.name || "desconhecido"}`;
}

export function sumValues(contracts) {
    return (contracts || []).reduce((sum, item) => sum + (item.value || 0), 0);
}

export function rankParties(contracts, side, limit = 8) {
    const totals = new Map();
    for (const contract of contracts || []) {
        const party = side === "entity" ? contract.entity : contract.awarded;
        const key = partyKey(party);
        const current = totals.get(key) || {
            key,
            nif: party?.nif || null,
            name: party?.name || "Sem nome",
            hasNif: Boolean(party?.nif),
            isIndividual: Boolean(party?.isIndividual),
            value: 0,
            count: 0,
        };
        current.value += contract.value || 0;
        current.count += 1;
        totals.set(key, current);
    }
    return [...totals.values()].sort((a, b) => b.value - a.value || b.count - a.count).slice(0, limit);
}

export function procedureBreakdown(contracts) {
    const totals = new Map();
    let count = 0;
    let value = 0;
    for (const contract of contracts || []) {
        const key = contract.type || "Tipo não indicado";
        const current = totals.get(key) || { type: key, count: 0, value: 0 };
        current.count += 1;
        current.value += contract.value || 0;
        totals.set(key, current);
        count += 1;
        value += contract.value || 0;
    }
    return [...totals.values()]
        .sort((a, b) => b.count - a.count)
        .map((item) => ({
            ...item,
            countShare: count ? item.count / count : 0,
            valueShare: value ? item.value / value : 0,
        }));
}

function timelineBy(contracts, size) {
    const totals = new Map();
    for (const contract of contracts || []) {
        if (!contract.date) {
            continue;
        }
        const key = contract.date.slice(0, size);
        const current = totals.get(key) || { month: key, count: 0, value: 0 };
        current.count += 1;
        current.value += contract.value || 0;
        totals.set(key, current);
    }
    return [...totals.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function monthlyTimeline(contracts) {
    return timelineBy(contracts, 7);
}

export function dailyTimeline(contracts) {
    return timelineBy(contracts, 10);
}

export function ajusteDiretoShare(contracts) {
    const list = contracts || [];
    if (!list.length) {
        return { countShare: null, valueShare: null, count: 0, value: 0, totalCount: 0, totalValue: 0 };
    }
    let count = 0;
    let value = 0;
    let totalValue = 0;
    for (const contract of list) {
        totalValue += contract.value || 0;
        if (isAjusteDireto(contract.type)) {
            count += 1;
            value += contract.value || 0;
        }
    }
    return {
        countShare: count / list.length,
        valueShare: totalValue ? value / totalValue : null,
        count,
        value,
        totalCount: list.length,
        totalValue,
    };
}

export function samplePeriod(contracts) {
    const dates = (contracts || []).map((item) => item.date).filter(Boolean).sort();
    return {
        from: dates[0] || null,
        to: dates[dates.length - 1] || null,
        count: (contracts || []).length,
    };
}

export function filterByRole(contracts, nif, role) {
    return (contracts || []).filter((contract) => {
        if (role === "entity") {
            return contract.entity?.nif === nif;
        }
        if (role === "company") {
            return contract.awarded?.nif === nif;
        }
        return contract.entity?.nif === nif || contract.awarded?.nif === nif;
    });
}

export function paginate(list, page, pageSize) {
    const total = (list || []).length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, Number(page) || 1), pages);
    const start = (current - 1) * pageSize;
    return {
        page: current,
        pages,
        total,
        items: (list || []).slice(start, start + pageSize),
    };
}
