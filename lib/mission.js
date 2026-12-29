import { formatDate, formatEuro } from "./format.js";
import { officialContractUrl } from "./config.js";

function field(value, fallback = "não disponível nesta fase") {
    if (value === null || value === undefined || value === "") {
        return fallback;
    }
    return String(value);
}

export function buildAuditMission({ contract, lookup, indicators }) {
    const entity = contract.entity || {};
    const awarded = contract.awarded || {};
    const lookupData = lookup || {};
    const indicatorLines = (indicators || []).length
        ? indicators.map((item) => `- ${item.name}`).join("\n")
        : "- Nenhum indicador automático da fase 1 foi ativado com os dados disponíveis.";

    const effective = lookupData.effectivePrice;
    const effectiveText = effective && Number(effective) > 0 ? `${effective} €` : "não disponível nesta fase";

    return [
        "És um auditor cívico independente. Analisa este contrato público português usando apenas fontes oficiais e públicas.",
        "",
        "CONTRATO",
        `- ID BASE: ${field(contract.id)}`,
        `- Objeto: ${field(contract.description)}`,
        `- Entidade adjudicante: ${field(entity.name)} (NIF ${field(entity.nif, "sem NIF")})`,
        `- Adjudicatário: ${field(awarded.name)} (NIF ${field(awarded.nif, "sem NIF")})`,
        `- Tipo de procedimento: ${field(contract.type)}`,
        `- Tipo de contrato: ${field(lookupData.contractType)}`,
        `- Preço contratual: ${contract.value === null ? "não disponível nesta fase" : `${contract.value} €`}`,
        `- Preço total efetivo: ${effectiveText}`,
        `- Data: ${field(contract.date)}`,
        `- Fundamentação legal: ${field(lookupData.legalBasis)}`,
        `- Ficha oficial: ${officialContractUrl(contract.id)}`,
        "",
        "INDICADORES AUTOMÁTICOS JÁ DETETADOS",
        indicatorLines,
        "",
        "TAREFA",
        "1. Confirma na ficha oficial do BASE os dados acima.",
        "2. Verifica se há sinais objetivos que mereçam atenção: fracionamento, repetição de ajustes diretos ao mesmo adjudicatário, aumentos de preço, prazos invulgares, ligações entre entidades.",
        "3. Para cada sinal, indica o facto, a fonte oficial (link) e o que NÃO conseguiste confirmar.",
        "4. Não faças acusações nem atribuas intenções. Descreve factos verificáveis.",
        "",
        "RESPOSTA (em JSON)",
        "{",
        '  "conclusao": "sem_sinais" | "sinais_a_verificar" | "dados_insuficientes",',
        '  "sinais": [{ "facto": "", "fonte": "", "confianca": "baixa|media|alta" }],',
        '  "nao_confirmado": [""],',
        '  "resumo": ""',
        "}",
        "",
        `Nota: o preço contratual formatado neste portal é ${formatEuro(contract.value)}; a data é ${formatDate(contract.date)}.`,
    ].join("\n");
}
