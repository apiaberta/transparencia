import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createToolHandlers, TOOL_NAMES } from "../lib/mcp-tools.js";

describe("MCP só de leitura", () => {
    it("expõe a lista de ferramentas pedida", () => {
        assert.deepEqual(TOOL_NAMES, [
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
        ]);
    });

    it("pesquisa entidades com uma API simulada e inclui a fonte", async () => {
        const handlers = createToolHandlers({
            async searchContracts() {
                return {
                    total: 1,
                    contracts: [
                        {
                            entity: { nif: "501206639", name: "Município de Mourão" },
                            awarded: { nif: "507046030", name: "L.J.AUDIO" },
                        },
                    ],
                };
            },
        });
        const result = await handlers.pesquisar_entidades({ q: "Mourão" });
        assert.equal(result.entidades[0].nif, "501206639");
        assert.ok(result.fontes.includes("https://www.base.gov.pt"));
    });

    it("não inventa fundos europeus quando a API não responde", async () => {
        const handlers = createToolHandlers({
            async getEuFunds() {
                return { available: false, data: null };
            },
        });
        const result = await handlers.fundos_europeus({ nif: "501206639" });
        assert.equal(result.estado, "indisponivel");
        assert.equal(result.dados, undefined);
    });

    it("devolve fundos reais quando a API responde", async () => {
        const handlers = createToolHandlers({
            async getEuFunds(path) {
                if (path === "/v1/fundos-eu/beneficiarios") {
                    return {
                        available: true,
                        data: { data: [{ nif: "501206639", totais: { "prr|prr": { montante_ue: 10 } } }], fontes: [] },
                    };
                }
                return { available: false, data: null };
            },
        });
        const result = await handlers.fundos_europeus({ nif: "501206639" });
        assert.equal(result.estado, "disponivel");
        assert.equal(result.dados.data.nif, "501206639");
    });

    it("usa a lista por NIF quando a ficha completa do beneficiário falha", async () => {
        const handlers = createToolHandlers({
            async getEuFunds(path) {
                if (path === "/v1/fundos-eu/beneficiarios") {
                    return {
                        available: true,
                        data: {
                            data: [{ nif: "501442600", nome: "IEFP", projetos: 139822, totais: { "prr|prr": { montante_ue: 8 } } }],
                            fontes: [],
                        },
                    };
                }
                return { available: false, data: null, status: 500 };
            },
        });
        const result = await handlers.fundos_europeus({ nif: "501442600" });
        assert.equal(result.estado, "disponivel");
        assert.equal(result.dados.data.projetos, 139822);
    });

    it("pesquisa fundos com filtros e não inventa ranking", async () => {
        const handlers = createToolHandlers({
            async getEuFunds(path) {
                if (path.includes("beneficiarios")) {
                    return { available: true, data: { data: [{ nif: "500697370", nome: "PETROGAL, S.A." }], meta: { total: 1 } } };
                }
                return { available: true, data: { data: [{ id: "prr:1", titulo: "CRECHE" }], meta: { total: 1 } } };
            },
        });
        const result = await handlers.pesquisar_fundos({ nome: "Petrogal", limite: 5 });
        assert.equal(result.estado, "disponivel");
        assert.equal(result.beneficiarios.data[0].nif, "500697370");
        assert.match(result.nota, /não tem ranking/);
    });
});
