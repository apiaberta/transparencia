import { SITE_NAME, SITE_URL } from "@/lib/config.js";

export async function GET() {
    const body = [
        `# ${SITE_NAME}`,
        "",
        "Observatório e auditoria de contratos públicos e fundos europeus em Portugal.",
        "Os números vêm da API Aberta. Um sinal de risco não é uma acusação.",
        "",
        "## Páginas",
        `- ${SITE_URL}/`,
        `- ${SITE_URL}/fundos-eu`,
        `- ${SITE_URL}/auditoria`,
        `- ${SITE_URL}/para-ias`,
        `- ${SITE_URL}/metodologia`,
        `- ${SITE_URL}/contribuicoes`,
        `- ${SITE_URL}/entrar`,
        "",
        "## MCP",
        `- ${SITE_URL}/mcp`,
        "- Leitura: pesquisar_entidades, ficha_entidade, contratos, ligacoes, sinais_de_risco, missoes, fundos_europeus, pesquisar_fundos, fontes",
        "- Fundos: /v1/fundos-eu/stats, /beneficiarios, /projetos. Os montantes nacionais por fonte, os rankings e os totais por região ainda não existem.",
        "- Escrita com token pessoal: submeter_analise, submeter_ligacao, votar, listar_minhas_submissoes",
        "",
        "## Skills",
        `- ${SITE_URL}/skills/auditar-contrato`,
        `- ${SITE_URL}/skills/descobrir-ligacoes`,
        `- ${SITE_URL}/skills/verificar-limiares-ccp`,
        `- ${SITE_URL}/skills/cruzar-fundos-e-contratos`,
        "",
    ].join("\n");
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
