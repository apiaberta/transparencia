export const THRESHOLD_CHANGE_DATE = "2026-10-01";

export const INDICATOR_RULES = {
    directConcentration: {
        id: "concentracao-ajustes-diretos",
        name: "Concentração de ajustes diretos",
        windowYears: 3,
        minContracts: 3,
        compareWithThresholdSum: true,
    },
    recurringSupplier: {
        id: "fornecedor-recorrente",
        name: "Fornecedor recorrente",
        topCount: 3,
        shareThreshold: 0.7,
        minContracts: 10,
    },
    nearLegalLimit: {
        id: "perto-do-limite-legal",
        name: "Perto do limite legal",
        band: 0.1,
        contractKind: "goods-services",
    },
};

export const GOODS_SERVICES_THRESHOLDS = {
    before: {
        ajusteDireto: 20000,
        consultaPrevia: 75000,
    },
    after: {
        ajusteDireto: 75000,
        consultaPrevia: 130000,
    },
};

export function normalizeProcedure(type) {
    return String(type || "")
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .trim();
}

export function isAjusteDireto(type) {
    return normalizeProcedure(type).includes("ajuste direto");
}

export function isConsultaPrevia(type) {
    return normalizeProcedure(type).includes("consulta previa");
}

export function thresholdsForDate(date) {
    const day = String(date || "").slice(0, 10);
    if (day && day >= THRESHOLD_CHANGE_DATE) {
        return { period: "after", ...GOODS_SERVICES_THRESHOLDS.after };
    }
    return { period: "before", ...GOODS_SERVICES_THRESHOLDS.before };
}

export function applicableThreshold(type, date) {
    const limits = thresholdsForDate(date);
    if (isAjusteDireto(type)) {
        return {
            procedure: "ajuste-direto",
            amount: limits.ajusteDireto,
            period: limits.period,
        };
    }
    if (isConsultaPrevia(type)) {
        return {
            procedure: "consulta-previa",
            amount: limits.consultaPrevia,
            period: limits.period,
        };
    }
    return null;
}

function yearsBefore(date, years) {
    const day = String(date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        return null;
    }
    const [year, month, rest] = day.split("-");
    return `${Number(year) - years}-${month}-${rest}`;
}

function inWindow(contractDate, endDate, windowYears) {
    const start = yearsBefore(endDate, windowYears);
    if (!start || !contractDate) {
        return false;
    }
    return contractDate >= start && contractDate <= endDate;
}

export function evaluateNearLegalLimit(contract, rules = INDICATOR_RULES.nearLegalLimit) {
    if (!contract || contract.value === null || contract.value === undefined) {
        return null;
    }
    const threshold = applicableThreshold(contract.type, contract.date);
    if (!threshold) {
        return null;
    }
    const floor = threshold.amount * (1 - rules.band);
    if (contract.value >= floor && contract.value < threshold.amount) {
        return {
            id: rules.id,
            name: INDICATOR_RULES.nearLegalLimit.name,
            triggered: true,
            detail: {
                value: contract.value,
                threshold: threshold.amount,
                floor,
                procedure: threshold.procedure,
                period: threshold.period,
                band: rules.band,
                contractKind: rules.contractKind,
            },
        };
    }
    return null;
}

export function evaluateDirectConcentration(contracts, options = {}) {
    const rules = { ...INDICATOR_RULES.directConcentration, ...options };
    const groups = new Map();

    for (const contract of contracts || []) {
        if (!isAjusteDireto(contract.type)) {
            continue;
        }
        if (!contract.entity?.nif || !contract.awarded?.nif) {
            continue;
        }
        const key = `${contract.entity.nif}::${contract.awarded.nif}`;
        if (!groups.has(key)) {
            groups.set(key, []);
        }
        groups.get(key).push(contract);
    }

    const flags = [];
    for (const group of groups.values()) {
        const dated = group.filter((item) => item.date).sort((a, b) => a.date.localeCompare(b.date));
        if (!dated.length) {
            continue;
        }
        const endDate = dated[dated.length - 1].date;
        const windowed = dated.filter((item) => inWindow(item.date, endDate, rules.windowYears));
        const total = windowed.reduce((sum, item) => sum + (item.value || 0), 0);
        const threshold = thresholdsForDate(endDate).ajusteDireto;
        const byCount = windowed.length >= rules.minContracts;
        const bySum = rules.compareWithThresholdSum && total >= threshold;
        if (byCount || bySum) {
            flags.push({
                id: rules.id,
                name: rules.name,
                triggered: true,
                entityNif: windowed[0].entity.nif,
                entityName: windowed[0].entity.name,
                awardedNif: windowed[0].awarded.nif,
                awardedName: windowed[0].awarded.name,
                detail: {
                    count: windowed.length,
                    total,
                    windowYears: rules.windowYears,
                    minContracts: rules.minContracts,
                    threshold,
                    endDate,
                    reason: byCount && bySum ? "contagem-e-soma" : byCount ? "contagem" : "soma",
                    contractIds: windowed.map((item) => item.id),
                },
            });
        }
    }

    return flags.sort((a, b) => b.detail.count - a.detail.count || b.detail.total - a.detail.total);
}

export function evaluateRecurringSupplier(contracts, options = {}) {
    const rules = { ...INDICATOR_RULES.recurringSupplier, ...options };
    const list = (contracts || []).filter((item) => item.value !== null);
    if (list.length < rules.minContracts) {
        return null;
    }

    const totals = new Map();
    let spend = 0;
    for (const contract of list) {
        const key = contract.awarded?.nif || `sem-nif:${contract.awarded?.name || "desconhecido"}`;
        const current = totals.get(key) || {
            key,
            nif: contract.awarded?.nif || null,
            name: contract.awarded?.name || "Sem nome",
            value: 0,
            count: 0,
        };
        current.value += contract.value || 0;
        current.count += 1;
        totals.set(key, current);
        spend += contract.value || 0;
    }

    if (spend <= 0) {
        return null;
    }

    const ranked = [...totals.values()].sort((a, b) => b.value - a.value);
    const top = ranked.slice(0, rules.topCount);
    const topValue = top.reduce((sum, item) => sum + item.value, 0);
    const share = topValue / spend;

    if (share > rules.shareThreshold) {
        return {
            id: rules.id,
            name: rules.name,
            triggered: true,
            detail: {
                share,
                topCount: rules.topCount,
                shareThreshold: rules.shareThreshold,
                minContracts: rules.minContracts,
                contractCount: list.length,
                spend,
                topValue,
                suppliers: top,
            },
        };
    }

    return null;
}

export function topShare(contracts, count) {
    const list = (contracts || []).filter((item) => item.value !== null);
    const spend = list.reduce((sum, item) => sum + (item.value || 0), 0);
    if (spend <= 0) {
        return { share: null, spend: 0, topValue: 0 };
    }
    const totals = new Map();
    for (const contract of list) {
        const key = contract.awarded?.nif || `sem-nif:${contract.awarded?.name || "desconhecido"}`;
        totals.set(key, (totals.get(key) || 0) + (contract.value || 0));
    }
    const ranked = [...totals.values()].sort((a, b) => b - a);
    const topValue = ranked.slice(0, count).reduce((sum, item) => sum + item, 0);
    return { share: topValue / spend, spend, topValue };
}

export function evaluateContractIndicators(contract, relatedContracts = []) {
    const flags = [];
    const near = evaluateNearLegalLimit(contract);
    if (near) {
        flags.push(near);
    }

    if (contract?.entity?.nif && contract?.awarded?.nif) {
        const pair = (relatedContracts || []).filter(
            (item) => item.entity?.nif === contract.entity.nif && item.awarded?.nif === contract.awarded.nif,
        );
        const concentration = evaluateDirectConcentration(pair.length ? pair : [contract]);
        flags.push(...concentration);
    }

    return flags;
}
