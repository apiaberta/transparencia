import {
    CONTRACT_LIST_PAGE_SIZE,
    DISTRICTS,
    HOME_SAMPLE_PAGES,
    OBSERVATORY_YEARS,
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
    getAggregation,
    getBaseMeta,
    getEuFunds,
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
import { filterSample, summarizeSample } from "./observatory.js";
import { loadUniverseDashboard } from "./aggregations.js";
import {
    MISSING_FUND_AGGREGATIONS,
    officialFundLinks,
    parseBeneficiary,
    parseFundsStats,
    parseParticipation,
    parseProject,
} from "./fundos.js";
import { buildCrossingSignals } from "./cruzamento.js";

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

function viewLookup(data) {
    if (!data) {
        return null;
    }
    return {
        ...data,
        description: decodeApiText(data.description),
        contractingEntity: decodeApiText(data.contractingEntity),
        awarded: decodeApiText(data.awarded),
        type: decodeApiText(data.type),
        contractType: decodeApiText(data.contractType),
        legalBasis: decodeApiText(data.legalBasis),
        primaryCpv: decodeApiText(data.primaryCpv),
    };
}

export async function loadContractPrimary(id) {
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

    return {
        found: true,
        id: contract.id,
        contract,
        lookup: viewLookup(lookup.data),
        lookupOk: lookup.ok,
    };
}

export async function loadContractIndicators(contract) {
    if (!contract?.entity?.nif) {
        return {
            indicators: evaluateContractIndicators(contract, contract ? [contract] : []),
            recurring: null,
        };
    }

    const entityPages = await fetchContractPages({ nif: contract.entity.nif, pages: PROFILE_MAX_PAGES });
    const related = filterByRole(entityPages.contracts, contract.entity.nif, "entity");
    return {
        indicators: evaluateContractIndicators(contract, related),
        recurring: evaluateRecurringSupplier(related),
    };
}

export async function loadContract(id) {
    const primary = await loadContractPrimary(id);
    if (!primary.found) {
        return primary;
    }
    const extra = await loadContractIndicators(primary.contract);
    return { ...primary, ...extra };
}

export async function loadObservatoryUniverse(filters) {
    const year = filters.year;
    const local = filters.district || undefined;
    const type = filters.procedure || undefined;
    const [meta, yearTotal, scopeTotal, filteredTotal, ajusteTotal, yearSeries] = await Promise.all([
        getBaseMeta(),
        countContracts({ year }),
        countContracts({ year, local }),
        countContracts({ year, local, type }),
        countContracts({ year, local, type: "Ajuste Direto Regime Geral" }),
        Promise.all(OBSERVATORY_YEARS.map(async (item) => ({ year: item, contracts: await countContracts({ year: item, local }) }))),
    ]);

    return {
        meta,
        year,
        yearTotal,
        scopeTotal,
        filteredTotal,
        ajusteTotal,
        ajusteShare: scopeTotal ? ajusteTotal / scopeTotal : null,
        yearSeries,
    };
}

export async function loadObservatoryDistricts(year) {
    const rows = await Promise.all(
        DISTRICTS.map(async (district) => ({
            district,
            contracts: await countContracts({ year, local: district }),
        })),
    );
    return rows.filter((row) => row.contracts > 0).sort((a, b) => b.contracts - a.contracts);
}

export async function loadObservatoryDashboard(filters) {
    const universe = await loadUniverseDashboard(filters, { getAggregation });
    let sample = null;
    try {
        const loaded = await loadObservatorySample(filters);
        sample = loaded.summary;
    } catch {
        sample = null;
    }
    if (universe) {
        return { mode: "universe", universe, sample };
    }
    return { mode: "sample", universe: null, sample };
}

export async function loadObservatorySample(filters) {
    const fetched = await fetchContractPages({
        pages: HOME_SAMPLE_PAGES,
        year: filters.year,
        local: filters.district || undefined,
        type: filters.procedure || undefined,
    });
    const contracts = filterSample(fetched.contracts, filters);
    return {
        fetched,
        contracts,
        summary: summarizeSample(contracts),
    };
}

export async function loadEuFundsBlock(nif) {
    const result = await getEuFunds(`/v1/fundos-eu/beneficiarios/${encodeURIComponent(nif)}`);
    if (result.missing) {
        return { available: false, missing: true, nif };
    }
    if (!result.available || !result.data?.data) {
        return { available: false, missing: false, nif };
    }
    const raw = result.data.data;
    const beneficiary = parseBeneficiary(raw);
    const projetos = (raw.projetos || []).map(parseProject);
    const participacoes = (raw.participacoes || []).map(parseParticipation);
    return {
        available: true,
        missing: false,
        nif,
        beneficiary,
        somas: beneficiary.somas,
        projetos,
        participacoes,
        fontes: result.data.fontes || [],
        fontesOficiais: officialFundLinks(result.data.fontes),
    };
}

export async function loadFundsDashboard() {
    const [stats, fontes, projetos] = await Promise.all([
        getEuFunds("/v1/fundos-eu/stats"),
        getEuFunds("/v1/fundos-eu/fontes"),
        getEuFunds("/v1/fundos-eu/projetos", { page: 1, limit: 8 }),
    ]);
    if (!stats.available || !stats.data?.data) {
        return { available: false };
    }
    return {
        available: true,
        stats: parseFundsStats(stats.data),
        fontes: fontes.available ? fontes.data.data || [] : [],
        fontesOficiais: officialFundLinks(stats.data.fontes || fontes.data?.fontes),
        projetos: projetos.available ? (projetos.data.data || []).map(parseProject) : [],
        projetosTotal: projetos.available ? Number(projetos.data.meta?.total) || 0 : 0,
        missing: MISSING_FUND_AGGREGATIONS,
        atualizado: stats.data.data.atualizado_em || null,
    };
}

export async function loadFundsSearch(filters) {
    const page = filters.page || 1;
    const beneficiaryParams = {
        page,
        limit: 20,
        nif: filters.nif || undefined,
        nome: filters.q && !filters.nif ? filters.q : undefined,
        fonte: filters.fonte || undefined,
        periodo: filters.periodo || undefined,
        tipo: filters.tipo || undefined,
    };
    const projectParams = {
        page,
        limit: 20,
        nif: filters.nif || undefined,
        fonte: filters.fonte || undefined,
        programa: filters.programa || undefined,
        concelho: filters.concelho || undefined,
    };
    const wantsProjects = Boolean(filters.nif || filters.fonte || filters.programa || filters.concelho);
    const [beneficiarios, projetos] = await Promise.all([
        getEuFunds("/v1/fundos-eu/beneficiarios", beneficiaryParams),
        wantsProjects
            ? getEuFunds("/v1/fundos-eu/projetos", projectParams)
            : Promise.resolve({ available: true, data: { data: [], meta: { total: 0, page: 1, pages: 1 } } }),
    ]);
    return {
        filters,
        beneficiarios: beneficiarios.available
            ? {
                items: (beneficiarios.data.data || []).map(parseBeneficiary),
                meta: beneficiarios.data.meta || {},
                fontes: beneficiarios.data.fontes || [],
            }
            : { items: [], meta: {}, fontes: [], unavailable: true },
        projetos: projetos.available
            ? {
                items: (projetos.data.data || []).map(parseProject),
                meta: projetos.data.meta || {},
                fontes: projetos.data.fontes || [],
            }
            : { items: [], meta: {}, fontes: [], unavailable: true },
    };
}

export async function loadFundProject(id) {
    const raw = String(id || "").trim();
    if (!raw) {
        return { found: false };
    }
    const result = await getEuFunds(`/v1/fundos-eu/projetos/${encodeURIComponent(raw)}`);
    if (!result.available || !result.data?.data) {
        return { found: false, missing: result.missing, id: raw };
    }
    return {
        found: true,
        project: parseProject(result.data.data),
        participacoes: (result.data.data.participacoes || []).map(parseParticipation),
        fontes: result.data.fontes || [],
        fontesOficiais: officialFundLinks(result.data.fontes),
    };
}

export async function loadCrossingSignals(contracts, limit = 8) {
    const suppliers = rankParties(contracts, "awarded", 8)
        .map((item) => item.nif)
        .filter(Boolean);
    const entities = rankParties(contracts, "entity", 6)
        .map((item) => item.nif)
        .filter(Boolean);
    const nifs = [...new Set([...suppliers, ...entities])];
    const fundsByNif = {};
    await Promise.all(nifs.map(async (nif) => {
        fundsByNif[nif] = await loadEuFundsBlock(nif);
    }));
    return {
        signals: buildCrossingSignals({ contracts, fundsByNif, limit }),
        consulted: nifs.length,
        fundsByNif,
    };
}
