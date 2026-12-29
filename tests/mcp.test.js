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
});
