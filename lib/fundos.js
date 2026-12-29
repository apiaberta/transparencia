import { decodeApiText, isNif } from "./parse.js";

export const FUND_SOURCES = [
    { id: "pt2020", label: "Portugal 2020", periodo: "2014-2020" },
    { id: "react-eu", label: "REACT-EU", periodo: "2014-2020" },
    { id: "mar2020", label: "MAR 2020", periodo: "2014-2020" },
    { id: "pt2030", label: "Portugal 2030", periodo: "2021-2027" },
    { id: "prr", label: "PRR", periodo: "PRR" },
];

const PUBLIC_NAME = /\b(I\.?\s*P\.?|E\.?\s*P\.?\s*E\.?|INSTITUTO|UNIVERSIDADE|MUNIC[IÍ]PIO|C[AÂ]MARA MUNICIPAL|DIRE[CÇ][AÃ]O(?:-GERAL)?|MINIST[EÉ]RIO)\b/i;

export function looksLikePublicBody(name) {
    return PUBLIC_NAME.test(String(name || ""));
}

export function rankingDisplayType(row) {
    const apiTipo = row?.tipo || null;
    const mismatch = apiTipo === "empresa" && looksLikePublicBody(row?.nome);
    return {
        apiTipo,
        mismatch,
        label: mismatch ? null : apiTipo === "organismo-publico" ? "Organismo público" : apiTipo === "empresa" ? "Empresa" : apiTipo,
    };
}

export function beneficiaryPageHref(nif, row) {
    if (!isNif(nif)) {
        return null;
    }
    const display = rankingDisplayType(row || { nif });
    if (display.mismatch || display.apiTipo === "organismo-publico" || String(nif).startsWith("6")) {
        return `/entidade/${nif}`;
    }
    return beneficiaryHref(nif);
}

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

export const FUND_PROJECT_SAMPLE_MAX = 5000;

export function shouldSampleFundProjects(projectCount) {
    const count = Number(projectCount) || 0;
    return count > 0 && count <= FUND_PROJECT_SAMPLE_MAX;
}

export function pickBeneficiaryRow(payload, nif) {
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return rows.find((row) => String(row?.nif) === String(nif)) || null;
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
    const amount = Number(value) || 0;
    const abs = Math.abs(amount);
    const one = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    if (abs >= 1e9) {
        return `${(amount / 1e9).toLocaleString("pt-PT", one)} mil M€`;
    }
    if (abs >= 1e6) {
        return `${(amount / 1e6).toLocaleString("pt-PT", one)} M€`;
    }
    return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(amount);
}

function formatPlainPercent(share) {
    return `${(Number(share) * 100).toLocaleString("pt-PT", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`;
}

export function parseResumo(payload) {
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    const byFonte = new Map();
    for (const row of rows) {
        const current = byFonte.get(row.fonte) || {
            fonte: row.fonte,
            label: sourceLabel(row.fonte),
            aprovado: 0,
            ue: 0,
            pago: 0,
            projetos: 0,
            beneficiarios: 0,
            empresas: 0,
        };
        current.aprovado += Number(row.montante_aprovado) || 0;
        current.ue += Number(row.montante_ue) || 0;
        current.pago += Number(row.montante_pago) || 0;
        current.projetos += Number(row.projetos) || 0;
        current.beneficiarios += Number(row.beneficiarios) || 0;
        current.empresas += Number(row.empresas) || 0;
        byFonte.set(row.fonte, current);
    }
    const totais = payload?.totais || {};
    return {
        aprovado: Number(totais.montante_aprovado) || 0,
        ue: Number(totais.montante_ue) || 0,
        pago: Number(totais.montante_pago) || 0,
        projetos: Number(totais.projetos) || 0,
        porFonte: FUND_SOURCES.map((source) => byFonte.get(source.id)).filter(Boolean),
        atualizado: payload?.ultima_atualizacao || null,
        cobertura: payload?.cobertura || null,
        regra: payload?.regra_dupla_contagem || null,
    };
}

export function parseRankingRow(row) {
    const nif = row?.nif ? String(row.nif) : null;
    const display = rankingDisplayType(row);
    return {
        nif,
        nome: decodeApiText(row?.nome) || (nif ? `NIF ${nif}` : "Sem nome"),
        tipoApi: display.apiTipo,
        tipoLabel: display.label,
        tipoMismatch: display.mismatch,
        aprovado: Number(row?.montante_aprovado) || 0,
        ue: Number(row?.montante_ue) || 0,
        pago: Number(row?.montante_pago) || 0,
        projetos: Number(row?.projetos) || 0,
        href: beneficiaryPageHref(nif, row),
        empresaHref: nif ? `/empresa/${nif}` : null,
        entidadeHref: nif ? `/entidade/${nif}` : null,
    };
}

export function parseRegiaoRow(row) {
    return {
        nivel: row?.nivel || null,
        nome: row?.regiao || "Sem nome",
        aprovado: Number(row?.montante_aprovado) || 0,
        ue: Number(row?.montante_ue) || 0,
        pago: Number(row?.montante_pago) || 0,
        projetos: Number(row?.projetos) || 0,
    };
}

export function parseProgramaRow(row) {
    return {
        fonte: row?.fonte || null,
        fonteLabel: sourceLabel(row?.fonte),
        programa: decodeApiText(row?.programa) || "Programa não indicado",
        fundo: row?.fundo || null,
        aprovado: Number(row?.montante_aprovado) || 0,
        ue: Number(row?.montante_ue) || 0,
        pago: Number(row?.montante_pago) || 0,
        projetos: Number(row?.projetos) || 0,
    };
}

export function parseSerieRow(row) {
    return {
        ano: String(row?.ano || ""),
        aprovado: Number(row?.montante_aprovado) || 0,
        ue: Number(row?.montante_ue) || 0,
        pago: Number(row?.montante_pago) || 0,
        projetos: Number(row?.projetos) || 0,
        month: String(row?.ano || ""),
        count: Number(row?.projetos) || 0,
        value: Number(row?.montante_ue) || 0,
    };
}

export function fonteLicenses(fontes = []) {
    const seen = new Map();
    for (const row of fontes || []) {
        const key = `${row.fonte}|${row.dataset_url}|${row.licenca}`;
        if (!seen.has(key)) {
            seen.set(key, {
                fonte: row.fonte,
                label: sourceLabel(row.fonte),
                entidade: row.entidade || null,
                licenca: row.licenca || "não especificada",
                licencaUrl: row.licenca_url || null,
                datasetUrl: row.dataset_url || null,
            });
        }
    }
    return [...seen.values()];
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
