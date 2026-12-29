import { officialContractUrl } from "@/lib/config.js";
import { formatEuro, formatInteger, formatPercent } from "@/lib/format.js";

function explanation(flag) {
    if (flag.id === "perto-do-limite-legal") {
        return `O valor ${formatEuro(flag.detail.value)} fica nos 10 % imediatamente abaixo do limiar de ${formatEuro(flag.detail.threshold)} aplicável a bens e serviços na data do contrato. O BASE local não indica se o contrato é de bens, serviços ou empreitada.`;
    }
    if (flag.id === "concentracao-ajustes-diretos") {
        return `${formatInteger(flag.detail.count)} ajustes diretos entre ${flag.entityName} e ${flag.awardedName} numa janela de ${flag.detail.windowYears} anos, somando ${formatEuro(flag.detail.total)}. A regra dispara com ${flag.detail.minContracts} ou mais contratos, ou quando a soma atinge o limiar de ajuste direto em vigor.`;
    }
    if (flag.id === "fornecedor-recorrente") {
        return `Os ${flag.detail.topCount} maiores fornecedores concentram ${formatPercent(flag.detail.share * 100)} do valor analisado, acima do limiar de ${formatPercent(flag.detail.shareThreshold * 100)}, com ${formatInteger(flag.detail.contractCount)} contratos.`;
    }
    return "Indicador calculado a partir dos campos públicos do contrato.";
}

export default function IndicatorList({ flags, contractId }) {
    if (!flags?.length) {
        return (
            <p className="muted">
                Nenhum indicador da fase 1 foi ativado com os dados disponíveis. Isto não significa que o contrato esteja isento de verificação.
            </p>
        );
    }

    return (
        <ul className="space-y-3">
            {flags.map((flag, index) => (
                <li key={`${flag.id}-${index}`} className="rounded-2xl border border-line bg-amber-soft/60 p-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="badge badge-amber">Indicador de risco</span>
                        <strong>{flag.name}</strong>
                    </div>
                    <p className="text-sm">{explanation(flag)}</p>
                    {contractId ? (
                        <p className="mt-2 text-sm">
                            <a
                                className="text-primary-dark underline"
                                href={officialContractUrl(contractId)}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Ver a ficha oficial no BASE
                            </a>
                        </p>
                    ) : null}
                </li>
            ))}
        </ul>
    );
}
