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
import { loadUniverseDashboard, mapRankingRows, overviewReady } from "./aggregations.js";
import {
    officialFundLinks,
    fonteLicenses,
    parseBeneficiary,
    parseParticipation,
    parseProgramaRow,
    parseProject,
    parseRankingRow,
    parseRegiaoRow,
    parseResumo,
    parseSerieRow,
    FUND_PROJECT_SAMPLE_MAX,
    pickBeneficiaryRow,
    shouldSampleFundProjects,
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

function fundsBlockFromRow(nif, raw, fontes, projetos, projetosIndisponiveis) {
    const beneficiary = parseBeneficiary(raw);
    return {
        available: true,
        missing: false,
        nif,
        beneficiary,
        somas: beneficiary.somas,
        projetos,
        participacoes: [],
        fontes: fontes || [],
        fontesOficiais: officialFundLinks(fontes),
        projetosIndisponiveis: Boolean(projetosIndisponiveis),
    };
}

export async function loadEuFundsBlock(nif, { projects = true } = {}) {
    const listed = await getEuFunds("/v1/fundos-eu/beneficiarios", { nif, limit: 1 });
    const listedRow = listed.available ? pickBeneficiaryRow(listed.data, nif) : null;
    if (listedRow) {
        const projectCount = Number(listedRow.projetos) || 0;
        let projetos = [];
        let projetosIndisponiveis = false;
        if (projects && shouldSampleFundProjects(projectCount)) {
            const sample = await getEuFunds("/v1/fundos-eu/projetos", { nif, page: 1, limit: 8 });
            if (sample.available) {
                projetos = (sample.data.data || []).map(parseProject);
            } else {
                projetosIndisponiveis = true;
            }
        } else if (projects && projectCount > 0) {
            projetosIndisponiveis = true;
        }
        return fundsBlockFromRow(nif, listedRow, listed.data.fontes, projetos, projetosIndisponiveis);
    }
    if (listed.available) {
        return { available: false, missing: true, nif };
    }

    const result = await getEuFunds(`/v1/fundos-eu/beneficiarios/${encodeURIComponent(nif)}`);
    if (result.missing) {
        return { available: false, missing: true, nif };
    }
    if (!result.available || !result.data?.data) {
        return { available: false, missing: false, nif };
    }
    const raw = result.data.data;
    const projetos = Array.isArray(raw.projetos) ? raw.projetos.slice(0, 8).map(parseProject) : [];
    return fundsBlockFromRow(nif, raw, result.data.fontes, projetos, false);
}

export async function loadFundsDashboard({ tipo = "" } = {}) {
    const rankingTipo = tipo === "empresa" || tipo === "organismo-publico" ? tipo : "";
    const [resumo, stats, ranking, regioes, concelhos, programas, serie, fontes] = await Promise.all([
        getEuFunds("/v1/fundos-eu/agregados/resumo"),
        getEuFunds("/v1/fundos-eu/stats"),
        getEuFunds("/v1/fundos-eu/agregados/ranking", {
            por: "beneficiario",
            tipo: rankingTipo || undefined,
            limit: rankingTipo === "empresa" ? 40 : 12,
        }),
        getEuFunds("/v1/fundos-eu/agregados/regioes", { nivel: "nuts2" }),
        getEuFunds("/v1/fundos-eu/agregados/regioes", { nivel: "concelho" }),
        getEuFunds("/v1/fundos-eu/agregados/programas"),
        getEuFunds("/v1/fundos-eu/agregados/serie", { granularidade: "ano" }),
        getEuFunds("/v1/fundos-eu/fontes"),
    ]);

    if (!resumo.available || !resumo.data?.totais) {
        return { available: false };
    }

    const parsed = parseResumo(resumo.data);
    let rankingRows = ranking.available ? (ranking.data.data || []).map(parseRankingRow) : [];
    const mismatches = rankingRows.filter((row) => row.tipoMismatch);
    if (rankingTipo === "empresa") {
        rankingRows = rankingRows.filter((row) => !row.tipoMismatch).slice(0, 12);
    } else {
        rankingRows = rankingRows.slice(0, 12);
    }

    return {
        available: true,
        resumo: parsed,
        beneficiarios: stats.available ? Number(stats.data.data?.nifs_distintos) || 0 : 0,
        ranking: rankingRows,
        rankingTipo,
        tipoMismatches: mismatches.map((row) => ({ nif: row.nif, nome: row.nome, tipoApi: row.tipoApi })),
        regioes: regioes.available ? (regioes.data.data || []).map(parseRegiaoRow) : [],
        concelhos: concelhos.available ? (concelhos.data.data || []).slice(0, 15).map(parseRegiaoRow) : [],
        programas: programas.available ? (programas.data.data || []).slice(0, 12).map(parseProgramaRow) : [],
        serie: serie.available ? (serie.data.data || []).map(parseSerieRow) : [],
        regra: parsed.regra || ranking.data?.regra_dupla_contagem || null,
        cobertura: parsed.cobertura || ranking.data?.cobertura || null,
        licencas: fonteLicenses(resumo.data.fontes || fontes.data?.data || []),
        atualizado: parsed.atualizado,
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
    const beneficiarios = await getEuFunds("/v1/fundos-eu/beneficiarios", beneficiaryParams);
    const listedCount = filters.nif && beneficiarios.available
        ? Number(pickBeneficiaryRow(beneficiarios.data, filters.nif)?.projetos) || 0
        : 0;
    const skipHeavyNif = Boolean(filters.nif) && listedCount > FUND_PROJECT_SAMPLE_MAX;
    const projetos = !wantsProjects
        ? { available: true, data: { data: [], meta: { total: 0, page: 1, pages: 1 } } }
        : skipHeavyNif
            ? { available: false, data: null }
            : await getEuFunds("/v1/fundos-eu/projetos", projectParams);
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
        fundsByNif[nif] = await loadEuFundsBlock(nif, { projects: false });
    }));
    return {
        signals: buildCrossingSignals({ contracts, fundsByNif, limit }),
        consulted: nifs.length,
        fundsByNif,
    };
}

export async function loadHomePanel() {
    const year = 2026;
    const [all, current, suppliers, entities, districts, funds, years] = await Promise.all([
        getAggregation("/v1/base/aggregations/overview"),
        getAggregation("/v1/base/aggregations/overview", { year }),
        getAggregation("/v1/base/aggregations/rankings", { by: "supplier", limit: 10 }),
        getAggregation("/v1/base/aggregations/rankings", { by: "entity", limit: 10 }),
        getAggregation("/v1/base/aggregations/districts", { year, level: "district" }),
        loadFundsDashboard(),
        Promise.all(OBSERVATORY_YEARS.map(async (item) => {
            const result = await getAggregation("/v1/base/aggregations/overview", { year: item });
            return {
                year: item,
                contracts: result.available ? Number(result.data.total_contracts) || 0 : 0,
                value: result.available ? Number(result.data.total_value) || 0 : 0,
            };
        })),
    ]);

    const ranking = funds.available ? funds.ranking.slice(0, 10) : [];
    const rankingPool = await getEuFunds("/v1/fundos-eu/agregados/ranking", { por: "beneficiario", limit: 40 });
    const crossingCandidates = rankingPool.available
        ? (rankingPool.data.data || []).map(parseRankingRow).filter((row) => row.nif && !row.tipoMismatch && row.tipoApi === "empresa").slice(0, 15)
        : [];
    const crossing = [];
    await Promise.all(crossingCandidates.map(async (row) => {
        if (!row.nif) {
            return;
        }
        try {
            const contracts = await listContracts({ nif: row.nif, page: 1, limit: 1 });
            if (contracts.total > 0) {
                crossing.push({
                    key: row.nif,
                    nif: row.nif,
                    name: row.nome,
                    value: row.aprovado,
                    count: contracts.total,
                    href: row.empresaHref || `/empresa/${row.nif}`,
                });
            }
        } catch {
            // Sem contratos legíveis para este NIF.
        }
    }));
    crossing.sort((a, b) => b.value - a.value);

    return {
        available: overviewReady(current.data) || funds.available,
        year,
        contractsYear: current.available ? Number(current.data.total_contracts) || 0 : null,
        valueYear: current.available ? Number(current.data.total_value) || 0 : null,
        ajusteShare: current.available ? Number(current.data.ajuste_direto?.count_share) || 0 : null,
        contractsAll: all.available && overviewReady(all.data) ? Number(all.data.total_contracts) || 0 : null,
        valueAll: all.available && overviewReady(all.data) ? Number(all.data.total_value) || 0 : null,
        fundsApproved: funds.available ? funds.resumo.aprovado : null,
        fundsProjects: funds.available ? funds.resumo.projetos : null,
        beneficiaries: funds.available ? funds.beneficiarios : null,
        fundsRanking: ranking.map((row) => ({
            key: row.nif,
            nif: row.nif,
            name: row.nome,
            value: row.aprovado,
            count: row.projetos,
            href: row.href,
        })),
        suppliers: suppliers.available ? mapRankingRows(suppliers.data.by_value) : [],
        entities: entities.available ? mapRankingRows(entities.data.by_value) : [],
        districts: districts.available
            ? (districts.data.data || []).map((row) => ({
                district: row.district || row.name,
                contracts: Number(row.count) || 0,
                value: Number(row.value) || 0,
            }))
            : [],
        years,
        crossing: crossing.slice(0, 10),
        fundsRule: funds.regra || null,
    };
}
