import { officialContractUrl, SITE_URL } from "./config.js";
import { formatDate, formatEuro } from "./format.js";

export function buildSignalMission(signal) {
    const source = signal.contractId
        ? officialContractUrl(signal.contractId)
        : `${SITE_URL}${signal.href || "/metodologia"}`;

    return [
        "És um auditor cívico independente. Usa só fontes oficiais e públicas.",
        "Não faças acusações nem atribuas intenções. Descreve factos verificáveis.",
        "",
        "SINAL A VERIFICAR",
        `- Tipo: ${signal.kind}`,
        `- Título: ${signal.title}`,
        `- Detalhe calculado pelo portal: ${signal.detail}`,
        `- Valor associado: ${formatEuro(signal.value)}`,
        `- Data: ${formatDate(signal.date)}`,
        `- Página do portal: ${SITE_URL}${signal.href || "/auditoria"}`,
        `- Fonte oficial: ${source}`,
        "",
        "PERGUNTA",
        "Este sinal confirma-se na fonte oficial? Indica o que está na ficha do BASE, o que não conseguiste confirmar e os links usados.",
        "",
        "RESPOSTA",
        "- Factos confirmados, com link",
        "- Factos não confirmados",
        "- Limites desta verificação",
    ].join("\n");
}
