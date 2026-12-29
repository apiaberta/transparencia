import { SITE_NAME, SITE_URL, officialContractUrl } from "./config.js";
import { rankParties, sumValues } from "./aggregate.js";
import { buildSignalMission } from "./missions.js";
import { isNif } from "./parse.js";

export const TOOL_NAMES = [
    "pesquisar_entidades",
    "ficha_entidade",
    "contratos",
    "ligacoes",
    "sinais_de_risco",
    "missoes",
    "fundos_europeus",
    "pesquisar_fundos",
    "fontes",
    "submeter_analise",
    "submeter_ligacao",
    "votar",
    "listar_minhas_submissoes",
];

function sourceLinks(extra = []) {
    return [
        "https://api.apiaberta.pt/v1/base/meta",
        "https://www.base.gov.pt",
        ...extra,
    ];
}

export function createToolHandlers(deps) {
    return {
        async pesquisar_entidades({ q }) {
            const query = String(q || "").trim();
            if (!query) {
                return { erro: "Indica um nome ou NIF.", fontes: sourceLinks() };
            }
            const result = await deps.searchContracts({ q: query, page: 1, limit: 20 });
            const seen = new Map();
            for (const contract of result.contracts) {
                for (const party of [contract.entity, contract.awarded]) {
                    const key = party.nif || party.name;
                    if (!seen.has(key)) {
                        seen.set(key, {
                            nif: party.nif,
                            nome: party.name,
                            fonte: party.nif ? `${SITE_URL}/entidade/${party.nif}` : null,
                        });
                    }
                }
            }
            return {
                consulta: query,
                total_contratos: result.total,
                entidades: [...seen.values()].slice(0, 12),
                fontes: sourceLinks(),
            };
        },

        async ficha_entidade({ nif }) {
            if (!isNif(nif)) {
                return { erro: "O NIF tem de ter 9 dígitos.", fontes: sourceLinks() };
            }
            const fetched = await deps.fetchContractPages({ nif, pages: 5 });
            const asEntity = fetched.contracts.filter((item) => item.entity?.nif === nif);
            const asSupplier = fetched.contracts.filter((item) => item.awarded?.nif === nif);
            const name = asEntity[0]?.entity?.name || asSupplier[0]?.awarded?.name || null;
            return {
                nif,
                nome: name,
                contratos_como_entidade: asEntity.length,
                valor_adjudicado: sumValues(asEntity),
                contratos_como_fornecedor: asSupplier.length,
                valor_recebido: sumValues(asSupplier),
                cobertura: fetched.truncated
                    ? `Janela dos ${fetched.contracts.length} contratos mais recentes deste NIF, de ${fetched.total} na API.`
                    : `Todos os ${fetched.contracts.length} contratos devolvidos pela API para este NIF.`,
                pagina: `${SITE_URL}/entidade/${nif}`,
                fontes: sourceLinks([`${SITE_URL}/empresa/${nif}`]),
            };
        },

        async contratos({ nif, ano, tipo, distrito, limite }) {
            const limit = Math.min(Number(limite) || 10, 25);
            const result = nif
                ? await deps.listContracts({ nif, year: ano, type: tipo, local: distrito, page: 1, limit })
                : await deps.listContracts({ year: ano, type: tipo, local: distrito, page: 1, limit });
            return {
                total: result.total,
                contratos: result.contracts.map((contract) => ({
                    id: contract.id,
                    objeto: contract.description,
                    entidade: contract.entity,
                    fornecedor: contract.awarded,
                    valor: contract.value,
                    data: contract.date,
                    procedimento: contract.type,
                    local: contract.local.label,
                    fonte_oficial: officialContractUrl(contract.id),
                    pagina: `${SITE_URL}/contrato/${contract.id}`,
                })),
                fontes: sourceLinks(),
            };
        },

        async ligacoes({ nif }) {
            if (!isNif(nif)) {
                return { erro: "O NIF tem de ter 9 dígitos.", fontes: sourceLinks() };
            }
            const fetched = await deps.fetchContractPages({ nif, pages: 5 });
            const asEntity = fetched.contracts.filter((item) => item.entity?.nif === nif);
            const asSupplier = fetched.contracts.filter((item) => item.awarded?.nif === nif);
            return {
                nif,
                fornecedores: rankParties(asEntity, "awarded", 15).map((item) => ({
                    ...item,
                    fonte: item.nif ? `${SITE_URL}/empresa/${item.nif}` : null,
                })),
                entidades: rankParties(asSupplier, "entity", 15).map((item) => ({
                    ...item,
                    fonte: item.nif ? `${SITE_URL}/entidade/${item.nif}` : null,
                })),
                cobertura: `Calculado sobre ${fetched.contracts.length} contratos devolvidos pela API para este NIF.`,
                fontes: sourceLinks(),
            };
        },

        async sinais_de_risco({ nif, ano }) {
            const filters = { year: ano || 2026 };
            const fetched = nif && isNif(nif)
                ? await deps.fetchContractPages({ nif, pages: 5 })
                : await deps.fetchContractPages({ pages: 4, year: filters.year });
            const signals = deps.buildAnomalyFeed(fetched.contracts, 12).map((signal) => ({
                ...signal,
                fonte_oficial: signal.contractId ? officialContractUrl(signal.contractId) : "https://www.base.gov.pt",
            }));
            return {
                sinais: signals,
                cobertura: `Sinais calculados sobre ${fetched.contracts.length} contratos reais desta consulta.`,
                metodologia: `${SITE_URL}/metodologia`,
                fontes: sourceLinks(),
            };
        },

        async missoes() {
            const fetched = await deps.fetchContractPages({ pages: 4, year: 2026 });
            const signals = deps.buildAnomalyFeed(fetched.contracts, 8);
            return {
                missoes: signals.map((signal) => ({
                    id: signal.id,
                    titulo: signal.title,
                    tipo: signal.kind,
                    prompt: buildSignalMission(signal),
                    fonte_oficial: signal.contractId ? officialContractUrl(signal.contractId) : `${SITE_URL}/metodologia`,
                })),
                submissao: "em breve (contas com email + passkey)",
                fontes: sourceLinks(),
            };
        },

        async fundos_europeus({ nif }) {
            if (nif && !isNif(nif)) {
                return { estado: "indisponivel", motivo: "O NIF tem de ter 9 dígitos.", fontes: sourceLinks() };
            }
            if (!nif) {
                const stats = await deps.getEuFunds("/v1/fundos-eu/stats");
                if (!stats?.available) {
                    return {
                        estado: "indisponivel",
                        motivo: "A API /v1/fundos-eu não respondeu. Não há valores de fundos europeus para mostrar.",
                        fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats"]),
                    };
                }
                return {
                    estado: "disponivel",
                    dados: stats.data,
                    nota: "Os totais nacionais em euros vêm de /v1/fundos-eu/agregados/resumo. Na ficha do NIF, os totais são os desse beneficiário.",
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats", "https://dados.gov.pt"]),
                };
            }
            const listed = await deps.getEuFunds("/v1/fundos-eu/beneficiarios", { nif, limit: 1 });
            const row = listed?.available
                ? (listed.data?.data || []).find((item) => String(item.nif) === String(nif))
                : null;
            if (row) {
                return {
                    estado: "disponivel",
                    dados: { data: row, fontes: listed.data.fontes || [] },
                    nota: "Os totais nacionais em euros vêm de /v1/fundos-eu/agregados/resumo. Na ficha do NIF, os totais são os desse beneficiário.",
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats", "https://dados.gov.pt"]),
                };
            }
            if (listed?.available) {
                return {
                    estado: "sem_registo",
                    motivo: "Este NIF não aparece como beneficiário identificado nas listas oficiais.",
                    nif,
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats"]),
                };
            }
            const result = await deps.getEuFunds(`/v1/fundos-eu/beneficiarios/${encodeURIComponent(nif)}`);
            if (result?.missing) {
                return {
                    estado: "sem_registo",
                    motivo: "Este NIF não aparece como beneficiário identificado nas listas oficiais.",
                    nif,
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats"]),
                };
            }
            if (!result?.available) {
                return {
                    estado: "indisponivel",
                    motivo: "A API /v1/fundos-eu não respondeu. Não há valores de fundos europeus para mostrar.",
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats"]),
                };
            }
            return {
                estado: "disponivel",
                dados: result.data,
                nota: "Os totais nacionais em euros vêm de /v1/fundos-eu/agregados/resumo. Na ficha do NIF, os totais são os desse beneficiário.",
                fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats", "https://dados.gov.pt"]),
            };
        },

        async pesquisar_fundos({ nif, nome, fonte, periodo, tipo, programa, concelho, limite }) {
            const limit = Math.min(Number(limite) || 10, 25);
            const [beneficiarios, projetos] = await Promise.all([
                deps.getEuFunds("/v1/fundos-eu/beneficiarios", { nif, nome, fonte, periodo, tipo, page: 1, limit }),
                deps.getEuFunds("/v1/fundos-eu/projetos", { nif, fonte, programa, concelho, page: 1, limit }),
            ]);
            if (!beneficiarios?.available && !projetos?.available) {
                return {
                    estado: "indisponivel",
                    motivo: "A API /v1/fundos-eu não respondeu.",
                    fontes: sourceLinks(["https://api.apiaberta.pt/v1/fundos-eu/stats"]),
                };
            }
            return {
                estado: "disponivel",
                beneficiarios: beneficiarios?.available ? beneficiarios.data : null,
                projetos: projetos?.available ? projetos.data : null,
                nota: "A lista de beneficiários vem ordenada por nome. A API não tem ranking por montante.",
                fontes: sourceLinks(["https://dados.gov.pt"]),
            };
        },

        async fontes() {
            return {
                portal: SITE_NAME,
                url: SITE_URL,
                api: "https://api.apiaberta.pt",
                base: "https://www.base.gov.pt",
                mcp: `${SITE_URL}/mcp`,
                skills: `${SITE_URL}/skills`,
                llms: `${SITE_URL}/llms.txt`,
                nota: "Os números vêm da API Aberta. Um sinal de risco não é uma acusação.",
                fontes: sourceLinks(),
            };
        },
    };
}
