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
import { createSubmission, castVote, userFromMcpToken } from "./community.js";
import { getDb } from "./db.js";
import { lookupContract } from "./api.js";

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
    server.tool("fundos_europeus", "Consulta fundos europeus de um NIF, ou os totais nacionais se o NIF for omitido.", { nif: z.string().optional() }, async (args) => textResult(await handlers.fundos_europeus(args)));
    server.tool(
        "pesquisar_fundos",
        "Pesquisa beneficiários e projetos de fundos europeus com filtros.",
        {
            nif: z.string().optional(),
            nome: z.string().optional(),
            fonte: z.string().optional(),
            periodo: z.string().optional(),
            tipo: z.string().optional(),
            programa: z.string().optional(),
            concelho: z.string().optional(),
            limite: z.number().optional(),
        },
        async (args) => textResult(await handlers.pesquisar_fundos(args)),
    );
    server.tool("fontes", "Indica as fontes oficiais e os endereços deste portal.", {}, async () => textResult(await handlers.fontes()));

    async function writer(token) {
        const db = await getDb();
        if (!db) {
            return { error: "A escrita está indisponível porque MONGODB_URI não está definido." };
        }
        const user = await userFromMcpToken(db, token);
        if (!user) {
            return { error: "Token MCP inválido ou revogado." };
        }
        return { db, user };
    }

    server.tool(
        "submeter_analise",
        "Submete uma análise de missão. Exige token pessoal e fonte oficial do BASE.",
        {
            token: z.string(),
            contrato_id: z.string(),
            relatorio: z.string(),
            fonte_oficial: z.string(),
            titulo: z.string().optional(),
        },
        async (args) => {
            const auth = await writer(args.token);
            if (auth.error) {
                return textResult({ erro: auth.error });
            }
            const result = await createSubmission(auth.db, auth.user, {
                type: "analise",
                title: args.titulo || `Análise do contrato ${args.contrato_id}`,
                content: args.relatorio,
                officialUrl: args.fonte_oficial,
                contractId: args.contrato_id,
            }, { lookupContract });
            return textResult(result.ok ? { id: result.id, estado: "pendente" } : { erro: result.error });
        },
    );
    server.tool(
        "submeter_ligacao",
        "Submete uma ligação entre dois NIFs. Exige token pessoal e fonte oficial do BASE.",
        {
            token: z.string(),
            entidade_nif: z.string(),
            fornecedor_nif: z.string(),
            descricao: z.string(),
            fonte_oficial: z.string(),
        },
        async (args) => {
            const auth = await writer(args.token);
            if (auth.error) {
                return textResult({ erro: auth.error });
            }
            const result = await createSubmission(auth.db, auth.user, {
                type: "ligacao",
                title: `Ligação ${args.entidade_nif} e ${args.fornecedor_nif}`,
                content: args.descricao,
                officialUrl: args.fonte_oficial,
                targetNif: args.entidade_nif,
                relatedNif: args.fornecedor_nif,
            });
            return textResult(result.ok ? { id: result.id, estado: "pendente" } : { erro: result.error });
        },
    );
    server.tool(
        "votar",
        "Vota numa submissão. O voto negativo exige justificação com pelo menos 50 caracteres.",
        {
            token: z.string(),
            submissao_id: z.string(),
            voto: z.number(),
            justificacao: z.string().optional(),
        },
        async (args) => {
            const auth = await writer(args.token);
            if (auth.error) {
                return textResult({ erro: auth.error });
            }
            const result = await castVote(auth.db, auth.user, {
                submissionId: args.submissao_id,
                value: args.voto,
                justification: args.justificacao,
            });
            return textResult(result.ok ? { pontuacao: result.score } : { erro: result.error });
        },
    );
    server.tool(
        "listar_minhas_submissoes",
        "Lista as submissões da conta associada ao token.",
        { token: z.string() },
        async (args) => {
            const auth = await writer(args.token);
            if (auth.error) {
                return textResult({ erro: auth.error });
            }
            const items = await auth.db.collection("submissions").find({ userId: auth.user._id }).sort({ createdAt: -1 }).limit(50).toArray();
            return textResult({
                items: items.map((item) => ({
                    id: String(item._id),
                    tipo: item.type,
                    titulo: item.title,
                    estado: item.status,
                    contrato: item.contractId,
                    nif: item.targetNif,
                })),
            });
        },
    );

    return server;
}

export { TOOL_NAMES };
