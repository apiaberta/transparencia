import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildAnomalyFeed } from "./observatory.js";
import {
    fetchContractPages,
    getEuFunds,
    listContracts,
    searchContracts,
} from "./api.js";
import { createToolHandlers, TOOL_NAMES } from "./mcp-tools.js";
import { SITE_NAME } from "./config.js";

function textResult(payload) {
    return {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    };
}

export function createTransparenciaMcpServer(deps) {
    const handlers = createToolHandlers(
        deps || {
            searchContracts,
            fetchContractPages,
            listContracts,
            getEuFunds,
            buildAnomalyFeed,
        },
    );

    const server = new McpServer({
        name: "transparencia",
        version: "0.2.0",
        title: SITE_NAME,
    });

    server.tool("pesquisar_entidades", "Pesquisa entidades e fornecedores pelo nome ou NIF.", { q: z.string() }, async (args) => textResult(await handlers.pesquisar_entidades(args)));
    server.tool("ficha_entidade", "Resume os contratos de um NIF como entidade e como fornecedor.", { nif: z.string() }, async (args) => textResult(await handlers.ficha_entidade(args)));
    server.tool(
        "contratos",
        "Lista contratos com filtros opcionais.",
        {
            nif: z.string().optional(),
            ano: z.number().optional(),
            tipo: z.string().optional(),
            distrito: z.string().optional(),
            limite: z.number().optional(),
        },
        async (args) => textResult(await handlers.contratos(args)),
    );
    server.tool("ligacoes", "Cruza um NIF com fornecedores e entidades, com valores e número de contratos.", { nif: z.string() }, async (args) => textResult(await handlers.ligacoes(args)));
    server.tool(
        "sinais_de_risco",
        "Lista sinais de risco calculados com as regras públicas da metodologia.",
        { nif: z.string().optional(), ano: z.number().optional() },
        async (args) => textResult(await handlers.sinais_de_risco(args)),
    );
    server.tool("missoes", "Gera missões de auditoria a partir de sinais reais.", {}, async () => textResult(await handlers.missoes()));
    server.tool("fundos_europeus", "Consulta fundos europeus de um NIF. Devolve indisponível enquanto a API não existir.", { nif: z.string().optional() }, async (args) => textResult(await handlers.fundos_europeus(args)));
    server.tool("fontes", "Indica as fontes oficiais e os endereços deste portal.", {}, async () => textResult(await handlers.fontes()));

    return server;
}

export { TOOL_NAMES };
