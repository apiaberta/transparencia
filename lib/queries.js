import {
    CONTRACT_LIST_PAGE_SIZE,
    HOME_LATEST_COUNT,
    HOME_SAMPLE_PAGES,
    PROFILE_MAX_PAGES,
    SEARCH_PAGE_SIZE,
} from "./config.js";
import {
    ajusteDiretoShare,
    filterByRole,
    monthlyTimeline,
    paginate,
    procedureBreakdown,
    rankParties,
    samplePeriod,
    sumValues,
} from "./aggregate.js";
import {
    countContracts,
    fetchContractPages,
    getBaseMeta,
    listContracts,
    lookupContract,
    searchContracts,
} from "./api.js";
import {
    evaluateContractIndicators,
    evaluateDirectConcentration,
    evaluateRecurringSupplier,
    topShare,
} from "./indicators.js";
import { decodeApiText, extractNifFromQuery, isNif, normalizeQuery, parseContract } from "./parse.js";

const HOME_YEAR = 2026;
const AJUSTE_DIRETO_TYPE = "Ajuste Direto Regime Geral";
const CONSULTA_PREVIA_TYPE = "Consulta Prévia";
const CONCURSO_TYPE = "Concurso público";

export async function loadHomeData() {
    const [meta, yearTotal, ajusteTotal, consultaTotal, concursoTotal, sample] = await Promise.all([
        getBaseMeta(),
        countContracts({ year: HOME_YEAR }),
        countContracts({ year: HOME_YEAR, type: AJUSTE_DIRETO_TYPE }),
        countContracts({ year: HOME_YEAR, type: CONSULTA_PREVIA_TYPE }),
        countContracts({ year: HOME_YEAR, type: CONCURSO_TYPE }),
        fetchContractPages({ pages: HOME_SAMPLE_PAGES }),
    ]);

    const period = samplePeriod(sample.contracts);
    const sampleShare = ajusteDiretoShare(sample.contracts);

    return {
        meta,
        year: HOME_YEAR,
        yearTotal,
        ajusteTotal,
        consultaTotal,
        concursoTotal,
        ajusteCountShare: yearTotal ? ajusteTotal / yearTotal : null,
        latest: sample.contracts.slice(0, HOME_LATEST_COUNT),
        sample: sample.contracts,
        period,
        sampleShare,
        topSuppliers: rankParties(sample.contracts, "awarded", 8),
        topBuyers: rankParties(sample.contracts, "entity", 8),
        procedures: procedureBreakdown(sample.contracts).slice(0, 6),
    };
}

export async function loadSearch({ q, page = 1 }) {
    const query = normalizeQuery(q);
    if (!query) {
        return { query, empty: true, result: null, nif: null };
    }

    const nif = extractNifFromQuery(query);
    const result = nif
        ? await searchContracts({ nif, page, limit: SEARCH_PAGE_SIZE })
        : await searchContracts({ q: query, page, limit: SEARCH_PAGE_SIZE });

    return { query, empty: false, result, nif };
}

async function loadProfile(nif, role) {
    const fetched = await fetchContractPages({ nif, pages: PROFILE_MAX_PAGES });
    const contracts = filterByRole(fetched.contracts, nif, role).sort((a, b) => {
        return String(b.date || "").localeCompare(String(a.date || ""));
    });

    const nameSource = contracts[0]
        ? role === "entity"
            ? contracts[0].entity
            : contracts[0].awarded
        : null;

    return {
        nif,
        name: nameSource?.name || `NIF ${nif}`,
        found: contracts.length > 0,
        fetched,
        contracts,
        spend: sumValues(contracts),
        timeline: monthlyTimeline(contracts),
        procedures: procedureBreakdown(contracts),
        ajuste: ajusteDiretoShare(contracts),
    };
}

export async function loadEntity(nif, page = 1) {
    if (!isNif(nif)) {
        return { invalid: true, nif };
    }
    const profile = await loadProfile(nif, "entity");
    const suppliers = rankParties(profile.contracts, "awarded", 10);
    const top1 = topShare(profile.contracts, 1);
    const top3 = topShare(profile.contracts, 3);
    const recurring = evaluateRecurringSupplier(profile.contracts);
    const concentration = evaluateDirectConcentration(profile.contracts);

    return {
        invalid: false,
        ...profile,
        suppliers,
        top1,
        top3,
        recurring,
        concentration,
        list: paginate(profile.contracts, page, CONTRACT_LIST_PAGE_SIZE),
        coverageNote: profile.fetched.truncated
            ? `Esta ficha usa os ${profile.fetched.contracts.length} contratos mais recentes devolvidos pela API, de um total de ${profile.fetched.total} associados a este NIF.`
            : `Esta ficha usa os ${profile.contracts.length} contratos em que este NIF aparece como entidade adjudicante.`,
    };
}

export async function loadCompany(nif, page = 1) {
    if (!isNif(nif)) {
        return { invalid: true, nif };
    }
    const profile = await loadProfile(nif, "company");
    const buyers = rankParties(profile.contracts, "entity", 10);
    const concentration = evaluateDirectConcentration(profile.contracts);

    return {
        invalid: false,
        ...profile,
        buyers,
        concentration,
        list: paginate(profile.contracts, page, CONTRACT_LIST_PAGE_SIZE),
        coverageNote: profile.fetched.truncated
            ? `Esta ficha usa os ${profile.fetched.contracts.length} contratos mais recentes devolvidos pela API, de um total de ${profile.fetched.total} associados a este NIF.`
            : `Esta ficha usa os ${profile.contracts.length} contratos em que este NIF aparece como adjudicatário.`,
    };
}

export async function loadContract(id) {
    const lookup = await lookupContract(id);
    let contract = null;

    if (lookup.ok && lookup.data) {
        contract = parseContract({
            id: lookup.data.id || id,
            description: lookup.data.description,
            contractingEntity: lookup.data.contractingEntity,
            awarded: lookup.data.awarded,
            value: lookup.data.value,
            date: lookup.data.date || lookup.data.publicationDate,
            type: lookup.data.type,
            local: Array.isArray(lookup.data.executionPlace)
                ? lookup.data.executionPlace[0]
                : lookup.data.local,
            synced_at: lookup.data.synced_at,
        });
    }

    if (!contract || !contract.id) {
        return { found: false, id, lookup };
    }

    const lookupView = lookup.data
        ? {
            ...lookup.data,
            description: decodeApiText(lookup.data.description),
            contractingEntity: decodeApiText(lookup.data.contractingEntity),
            awarded: decodeApiText(lookup.data.awarded),
            type: decodeApiText(lookup.data.type),
            contractType: decodeApiText(lookup.data.contractType),
            legalBasis: decodeApiText(lookup.data.legalBasis),
            primaryCpv: decodeApiText(lookup.data.primaryCpv),
        }
        : null;

    let related = [];
    if (contract.entity.nif) {
        const entityPages = await fetchContractPages({ nif: contract.entity.nif, pages: PROFILE_MAX_PAGES });
        related = related.concat(filterByRole(entityPages.contracts, contract.entity.nif, "entity"));
    }
    if (contract.awarded.nif) {
        const companyPages = await fetchContractPages({ nif: contract.awarded.nif, pages: 3 });
        related = related.concat(filterByRole(companyPages.contracts, contract.awarded.nif, "company"));
    }

    const unique = [];
    const seen = new Set();
    for (const item of related) {
        if (!seen.has(item.id)) {
            seen.add(item.id);
            unique.push(item);
        }
    }

    const indicators = evaluateContractIndicators(contract, unique);
    const recurring = contract.entity.nif
        ? evaluateRecurringSupplier(unique.filter((item) => item.entity?.nif === contract.entity.nif))
        : null;

    return {
        found: true,
        id: contract.id,
        contract,
        lookup: lookupView,
        lookupOk: lookup.ok,
        indicators,
        recurring,
    };
}
