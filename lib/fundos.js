import { decodeApiText, isNif } from "./parse.js";

export const FUND_SOURCES = [
    { id: "pt2020", label: "Portugal 2020", periodo: "2014-2020" },
    { id: "react-eu", label: "REACT-EU", periodo: "2014-2020" },
    { id: "mar2020", label: "MAR 2020", periodo: "2014-2020" },
    { id: "pt2030", label: "Portugal 2030", periodo: "2021-2027" },
    { id: "prr", label: "PRR", periodo: "PRR" },
];

export const MISSING_FUND_AGGREGATIONS = [
    {
        method: "GET",
        path: "/v1/fundos-eu/stats",
        params: "fonte opcional",
        missing: "montante_aprovado, montante_ue e montante_pago, no total e em por_fonte",
        reason: "O endpoint actual só devolve contagens de projetos, NIFs e empresas.",
    },
    {
        method: "GET",
        path: "/v1/fundos-eu/rankings",
        params: "by=beneficiario|empresa, fonte, periodo, limit",
        missing: "maiores beneficiários por montante aprovado, fundo UE ou pago",
        reason: "GET /beneficiarios ordena por nome e ignora sort.",
    },
    {
        method: "GET",
        path: "/v1/fundos-eu/agregacoes/programas",
        params: "fonte, periodo",
        missing: "totais por programa, com projetos e montantes",
        reason: "A lista de projetos filtra por programa, mas não agrega o universo.",
    },
    {
        method: "GET",
        path: "/v1/fundos-eu/agregacoes/regioes",
        params: "nivel=regiao|concelho, fonte, periodo",
        missing: "totais por região e concelho",
        reason: "O concelho só existe sobretudo no PRR; PT2020 e PT2030 desta fase não o trazem. Não há agregação geográfica.",
    },
];

export function sourceLabel(id) {
    return FUND_SOURCES.find((item) => item.id === id)?.label || id || "Fonte não indicada";
}

export function projectHref(id) {
    return `/fundos-eu/projeto?id=${encodeURIComponent(id || "")}`;
}

export function beneficiaryHref(nif) {
    if (!isNif(nif)) {
        return null;
    }
    return nif.startsWith("5") ? `/empresa/${nif}` : `/entidade/${nif}`;
}

export function officialFundLinks(fontes = []) {
    const links = [];
    for (const row of fontes || []) {
        if (row?.dataset_url) {
            links.push(row.dataset_url);
        }
        if (row?.source_url) {
            links.push(row.source_url);
        }
    }
    return [...new Set(links)];
}

function money(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount : 0;
}

export function sumBeneficiaryTotals(totais) {
    const rows = Object.values(totais || {});
    return rows.reduce(
        (acc, row) => ({
            aprovado: acc.aprovado + money(row.montante_aprovado),
            ue: acc.ue + money(row.montante_ue),
            pago: acc.pago + money(row.montante_pago),
            participacoes: acc.participacoes + (Number(row.participacoes) || 0),
        }),
        { aprovado: 0, ue: 0, pago: 0, participacoes: 0 },
    );
}

export function mapSourceStats(stats) {
    return (stats?.por_fonte || []).map((row) => ({
        fonte: row.fonte,
        label: sourceLabel(row.fonte),
        projetos: Number(row.projetos) || 0,
        participacoes: Number(row.participacoes) || 0,
        nifs: Number(row.nifs_distintos) || 0,
        empresas: Number(row.empresas) || 0,
        atualizado: row.ultima_atualizacao || row.last_modified || null,
    }));
}

export function parseFundsStats(payload) {
    const data = payload?.data || payload || {};
    return {
        projetos: Number(data.projetos) || 0,
        entidades: Number(data.entidades) || 0,
        nifs: Number(data.nifs_distintos) || 0,
        empresas: Number(data.empresas) || 0,
        organismos: Number(data.organismos_publicos) || 0,
        atualizado: data.atualizado_em || null,
        porFonte: mapSourceStats(data),
        montantesDisponiveis: false,
    };
}

export function parseBeneficiary(row) {
    if (!row) {
        return null;
    }
    const nif = row.nif ? String(row.nif) : null;
    return {
        nif,
        nome: decodeApiText(row.nome) || (nif ? `NIF ${nif}` : "Sem nome"),
        tipo: row.tipo || null,
        fontes: row.fontes || [],
        periodos: row.periodos || [],
        projetos: Number(row.projetos) || (Array.isArray(row.projetos) ? row.projetos.length : 0),
        totais: row.totais || {},
        somas: sumBeneficiaryTotals(row.totais),
        href: beneficiaryHref(nif),
    };
}

export function parseProject(row) {
    if (!row) {
        return null;
    }
    return {
        id: row.id || `${row.fonte}:${row.codigo_operacao}`,
        fonte: row.fonte || null,
        fonteLabel: sourceLabel(row.fonte),
        periodo: row.periodo || null,
        programa: decodeApiText(row.programa) || null,
        codigo: row.codigo_operacao || null,
        titulo: decodeApiText(row.titulo) || "Sem título",
        resumo: decodeApiText(row.resumo) || null,
        fundo: row.fundo || null,
        estado: row.estado || null,
        aprovado: row.montante_aprovado ?? null,
        ue: row.montante_ue ?? null,
        pago: row.montante_pago ?? null,
        inicio: row.data_inicio || null,
        fim: row.data_fim || null,
        conclusao: row.data_conclusao || null,
        regiao: row.regiao || null,
        concelho: row.concelho || null,
        concelhos: row.concelhos || [],
        nifPrincipal: row.nif_principal || null,
        href: projectHref(row.id || `${row.fonte}:${row.codigo_operacao}`),
    };
}

export function parseParticipation(row) {
    if (!row) {
        return null;
    }
    const nif = row.nif ? String(row.nif) : null;
    return {
        nif,
        nome: decodeApiText(row.nome) || (nif ? `NIF ${nif}` : "Participante anonimizado"),
        papel: row.papel || null,
        principal: Boolean(row.principal),
        aprovado: row.montante_aprovado ?? null,
        ue: row.montante_ue ?? null,
        pago: row.montante_pago ?? null,
        concelho: row.concelho || null,
        programa: decodeApiText(row.programa) || null,
        href: beneficiaryHref(nif),
    };
}

export function crossingSentence({ fundsUe, fundsAvailable, contractsValue, ajusteShare, ajusteCount }) {
    const fundsText = fundsAvailable
        ? `${formatPlainEuro(fundsUe)} de fundo europeu`
        : "fundos europeus indisponíveis nesta consulta";
    const contractsText = Number.isFinite(Number(contractsValue))
        ? `${formatPlainEuro(contractsValue)} em contratos públicos`
        : "sem contratos públicos nesta ficha";
    const ajusteText = Number.isFinite(Number(ajusteShare))
        ? `${formatPlainPercent(ajusteShare)} por ajuste direto${Number.isFinite(Number(ajusteCount)) ? ` (${ajusteCount} contratos)` : ""}`
        : "ajuste direto não calculado";
    return `Este NIF recebeu ${fundsText} e ${contractsText}, ${ajusteText}.`;
}

function formatPlainEuro(value) {
    return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(Number(value) || 0);
}

function formatPlainPercent(share) {
    return `${(Number(share) * 100).toLocaleString("pt-PT", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`;
}

export function parseFundsFilters(searchParams = {}) {
    const read = (key) => {
        const value = Array.isArray(searchParams[key]) ? searchParams[key][0] : searchParams[key];
        return String(value || "").trim();
    };
    const fonte = read("fonte");
    return {
        q: read("q") || read("nome"),
        nif: read("nif"),
        fonte: FUND_SOURCES.some((item) => item.id === fonte) ? fonte : "",
        periodo: read("periodo"),
        tipo: read("tipo"),
        programa: read("programa"),
        concelho: read("concelho"),
        page: Math.max(1, Number(read("page")) || 1),
    };
}
