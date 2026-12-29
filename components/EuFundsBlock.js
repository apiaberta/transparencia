import Link from "next/link";
import { crossingSentence, sourceLabel } from "@/lib/fundos.js";
import InfoTip from "@/components/InfoTip.js";
import { formatEuro, formatEuroShort, formatInteger } from "@/lib/format.js";

export default function EuFundsBlock({ nif, funds, contracts }) {
    const fundsAvailable = Boolean(funds?.available);
    const sentence = crossingSentence({
        fundsUe: funds?.somas?.ue,
        fundsAvailable,
        contractsValue: contracts?.spend,
        ajusteShare: contracts?.ajuste?.countShare,
        ajusteCount: contracts?.ajuste?.count,
    });

    return (
        <section className="card p-5">
            <h2 className="text-lg font-semibold">
                Quanto recebeu em fundos e em contratos?
                <InfoTip text={`Fontes: dados.gov.pt e BASE. ${contracts?.coverageNote || ""}`} />
            </h2>
            <p className="mt-2 text-sm">{sentence}</p>
            {!fundsAvailable && funds?.missing ? (
                <p className="mt-4">Este NIF não aparece como beneficiário identificado nas listas de fundos europeus.</p>
            ) : null}
            {!fundsAvailable && !funds?.missing ? (
                <p className="mt-4">Os fundos europeus deste NIF estão indisponíveis nesta consulta.</p>
            ) : null}
            {fundsAvailable ? (
                <div className="mt-4 space-y-4">
                    <dl className="grid gap-3 sm:grid-cols-3">
                        <div>
                            <dt className="muted text-sm">Aprovado</dt>
                            <dd className="text-2xl font-semibold">{formatEuroShort(funds.somas.aprovado)}</dd>
                        </div>
                        <div>
                            <dt className="muted text-sm">Fundo UE</dt>
                            <dd className="text-2xl font-semibold">{formatEuroShort(funds.somas.ue)}</dd>
                        </div>
                        <div>
                            <dt className="muted text-sm">Pago</dt>
                            <dd className="text-2xl font-semibold">{formatEuroShort(funds.somas.pago)}</dd>
                        </div>
                    </dl>
                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th>Fonte</th>
                                    <th>Período</th>
                                    <th>Aprovado</th>
                                    <th>Fundo UE</th>
                                    <th>Pago</th>
                                    <th>Participações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.values(funds.beneficiary.totais || {}).map((row) => (
                                    <tr key={`${row.fonte}-${row.periodo}`}>
                                        <td>{sourceLabel(row.fonte)}</td>
                                        <td>{row.periodo === "prr" ? "PRR" : row.periodo}</td>
                                        <td>{formatEuro(row.montante_aprovado)}</td>
                                        <td>{formatEuro(row.montante_ue)}</td>
                                        <td>{formatEuro(row.montante_pago)}</td>
                                        <td>{formatInteger(row.participacoes)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {funds.beneficiary?.projetos ? (
                        <p className="text-sm">{formatInteger(funds.beneficiary.projetos)} projetos</p>
                    ) : null}
                    {funds.projetosIndisponiveis ? (
                        <p className="text-sm">A lista de projetos deste NIF não veio nesta consulta. Os totais acima são os da API.</p>
                    ) : (
                        <ul className="space-y-2">
                            {(funds.projetos || []).slice(0, 8).map((project) => (
                                <li key={project.id}>
                                    <Link className="underline" href={project.href}>{project.titulo}</Link>
                                    <span className="muted text-sm"> · {project.fonteLabel} · fundo UE {formatEuro(project.ue)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="text-sm">
                        <Link className="underline" href={`/fundos-eu?nif=${nif}`}>Ver a pesquisa deste NIF</Link>
                    </p>
                    {(funds.fontesOficiais || []).slice(0, 3).map((url) => (
                        <p key={url} className="text-sm">
                            <a className="underline" href={url} target="_blank" rel="noreferrer">Fonte oficial</a>
                        </p>
                    ))}
                </div>
            ) : null}
            <p className="muted mt-3 text-xs">
                NIF {nif}
                <InfoTip text="O montante é o da participação deste NIF, não o do consórcio inteiro quando a lista o distingue." />
            </p>
        </section>
    );
}
