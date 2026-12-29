import { officialContractUrl, SITE_URL } from "./config.js";
import { formatEuro } from "./format.js";
import { projectHref, sourceLabel } from "./fundos.js";

export const CROSS_RULES = {
    largeFundsAndDirectAwards: {
        id: "fundos-ajustes",
        name: "Fundos europeus e ajustes diretos repetidos",
        minFundsUe: 100000,
        minDirectAwards: 3,
    },
    beneficiaryAlsoSupplier: {
        id: "beneficiario-fornecedor",
        name: "Beneficiário que também fornece a entidade com fundos",
    },
    fundedConcentration: {
        id: "fundos-concentracao",
        name: "Empresa com fundos europeus e concentração de contratos",
        minFundsUe: 50000,
        minShare: 0.5,
        minContracts: 3,
    },
};

function fundsUe(funds) {
    return Number(funds?.somas?.ue) || 0;
}

function officialLinks(funds, contractId) {
    const links = [...(funds?.fontesOficiais || [])];
    if (contractId) {
        links.push(officialContractUrl(contractId));
    }
    links.push("https://www.base.gov.pt");
    return [...new Set(links)];
}

export function buildCrossingSignals({ contracts = [], fundsByNif = {}, limit = 8 } = {}) {
    const signals = [];
    const byPair = new Map();
    const bySupplier = new Map();

    for (const contract of contracts) {
        const supplierNif = contract.awarded?.nif;
        const entityNif = contract.entity?.nif;
        if (!supplierNif) {
            continue;
        }
        if (!bySupplier.has(supplierNif)) {
            bySupplier.set(supplierNif, []);
        }
        bySupplier.get(supplierNif).push(contract);

        if (entityNif && String(contract.type || "").startsWith("Ajuste Direto")) {
            const key = `${entityNif}:${supplierNif}`;
            if (!byPair.has(key)) {
                byPair.set(key, []);
            }
            byPair.get(key).push(contract);
        }
    }

    for (const [key, rows] of byPair) {
        const [entityNif, supplierNif] = key.split(":");
        const funds = fundsByNif[supplierNif];
        const rule = CROSS_RULES.largeFundsAndDirectAwards;
        if (!funds?.available || fundsUe(funds) < rule.minFundsUe || rows.length < rule.minDirectAwards) {
            continue;
        }
        const value = rows.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
        signals.push({
            id: `${rule.id}-${entityNif}-${supplierNif}`,
            kind: rule.name,
            title: `${rows[0].awarded.name} · ${rows[0].entity.name}`,
            href: `/empresa/${supplierNif}`,
            nif: supplierNif,
            entityNif,
            contractId: rows[0].id,
            detail: `Sinal a verificar: este NIF tem ${formatEuro(fundsUe(funds))} de fundo europeu nas listas oficiais e ${rows.length} ajustes diretos da mesma entidade na janela recente, no valor de ${formatEuro(value)}.`,
            value: fundsUe(funds),
            date: rows[0].date,
            fontes: officialLinks(funds, rows[0].id),
            funds,
        });
    }

    for (const contract of contracts) {
        const entityNif = contract.entity?.nif;
        const supplierNif = contract.awarded?.nif;
        const entityFunds = fundsByNif[entityNif];
        const supplierFunds = fundsByNif[supplierNif];
        const rule = CROSS_RULES.beneficiaryAlsoSupplier;
        if (!entityNif || !supplierNif || !entityFunds?.available || !supplierFunds?.available) {
            continue;
        }
        if (fundsUe(entityFunds) <= 0 || fundsUe(supplierFunds) <= 0) {
            continue;
        }
        const id = `${rule.id}-${entityNif}-${supplierNif}`;
        if (signals.some((item) => item.id === id)) {
            continue;
        }
        signals.push({
            id,
            kind: rule.name,
            title: `${contract.awarded.name} fornece ${contract.entity.name}`,
            href: `/entidade/${entityNif}`,
            nif: supplierNif,
            entityNif,
            contractId: contract.id,
            detail: `Sinal a verificar: a entidade ${contract.entity.name} tem ${formatEuro(fundsUe(entityFunds))} de fundo europeu e adjudicou pelo menos um contrato a ${contract.awarded.name}, que também figura como beneficiário com ${formatEuro(fundsUe(supplierFunds))}. A API de fundos não identifica a entidade gestora do apoio; o cruzamento usa o NIF da entidade adjudicante.`,
            value: fundsUe(supplierFunds),
            date: contract.date,
            fontes: officialLinks(supplierFunds, contract.id),
            funds: supplierFunds,
        });
    }

    for (const [supplierNif, rows] of bySupplier) {
        const funds = fundsByNif[supplierNif];
        const rule = CROSS_RULES.fundedConcentration;
        if (!funds?.available || fundsUe(funds) < rule.minFundsUe || rows.length < rule.minContracts) {
            continue;
        }
        const total = rows.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
        const byEntity = new Map();
        for (const row of rows) {
            const key = row.entity?.nif || row.entity?.name;
            byEntity.set(key, (byEntity.get(key) || 0) + (Number(row.value) || 0));
        }
        const top = [...byEntity.entries()].sort((a, b) => b[1] - a[1])[0];
        const share = total ? top[1] / total : 0;
        if (share < rule.minShare) {
            continue;
        }
        const entityName = rows.find((row) => (row.entity?.nif || row.entity?.name) === top[0])?.entity?.name || "uma entidade";
        signals.push({
            id: `${rule.id}-${supplierNif}`,
            kind: rule.name,
            title: rows[0].awarded.name,
            href: `/empresa/${supplierNif}`,
            nif: supplierNif,
            entityNif: rows[0].entity?.nif || null,
            contractId: rows[0].id,
            detail: `Sinal a verificar: este NIF tem ${formatEuro(fundsUe(funds))} de fundo europeu e, na janela recente, ${Math.round(share * 100)} % do valor contratado veio de ${entityName}.`,
            value: fundsUe(funds),
            date: rows[0].date,
            fontes: officialLinks(funds, rows[0].id),
            funds,
        });
    }

    return signals.slice(0, limit);
}

export function buildCrossingMission(signal) {
    const funds = signal.funds || {};
    const projetos = (funds.projetos || []).slice(0, 5);
    return [
        "És um auditor cívico independente. Usa só fontes oficiais e públicas.",
        "Não faças acusações nem atribuas intenções. Descreve factos verificáveis.",
        "",
        "SINAL A VERIFICAR",
        `- Tipo: ${signal.kind}`,
        `- Título: ${signal.title}`,
        `- Detalhe calculado pelo portal: ${signal.detail}`,
        `- Página do portal: ${SITE_URL}${signal.href || "/auditoria"}`,
        `- Fontes oficiais: ${(signal.fontes || []).join(" | ")}`,
        "",
        "FUNDOS EUROPEUS DESTE NIF",
        `- NIF: ${signal.nif}`,
        `- Fundo UE nas listas oficiais: ${formatEuro(funds.somas?.ue)}`,
        `- Montante aprovado: ${formatEuro(funds.somas?.aprovado)}`,
        `- Montante pago: ${formatEuro(funds.somas?.pago)}`,
        ...projetos.map((project) => `- Projeto ${project.id}: ${project.titulo} · ${sourceLabel(project.fonte)} · ${projectHref(project.id)}`),
        "",
        "PERGUNTA",
        "Este cruzamento confirma-se nas fontes oficiais do BASE e das listas de fundos europeus? Indica o que está em cada fonte, o que não conseguiste confirmar e os links usados.",
        "",
        "RESPOSTA",
        "- Factos confirmados, com link",
        "- Factos não confirmados",
        "- Limites desta verificação",
    ].join("\n");
}
