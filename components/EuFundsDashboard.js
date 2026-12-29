"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CountBars } from "@/components/Charts.js";
import InfoTip from "@/components/InfoTip.js";
import { formatEuroShort, formatInteger } from "@/lib/format.js";

function Pending() {
    return <p className="card p-4 muted">A carregar</p>;
}

export default function EuFundsDashboard({ compact = false, tipo = "" }) {
    const [payload, setPayload] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const params = new URLSearchParams();
        if (tipo) {
            params.set("tipo", tipo);
        }
        fetch(`/api/fundos-eu${params.toString() ? `?${params}` : ""}`)
            .then((response) => response.json())
            .then((data) => {
                if (!cancelled) {
                    setPayload(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setPayload({ available: false });
                }
            });
        return () => {
            cancelled = true;
        };
    }, [tipo]);

    if (!payload) {
        return <Pending />;
    }
    if (!payload.available) {
        return <p className="card p-4">indisponível</p>;
    }

    const resumo = payload.resumo;
    return (
        <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="card p-4">
                    <dt className="muted text-sm">Aprovado</dt>
                    <dd className="kpi mt-2">{formatEuroShort(resumo.aprovado)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Fundo UE</dt>
                    <dd className="kpi mt-2">{formatEuroShort(resumo.ue)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Pago</dt>
                    <dd className="kpi mt-2">{formatEuroShort(resumo.pago)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Projetos</dt>
                    <dd className="kpi mt-2">{formatInteger(resumo.projetos)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Beneficiários</dt>
                    <dd className="kpi mt-2">{formatInteger(payload.beneficiarios)}</dd>
                </div>
            </dl>
            <div className="card p-4">
                <h2 className="text-base font-semibold">
                    Quanto vai para cada fonte?
                    <InfoTip text={payload.regra || "Totais das operações, sem dupla contagem."} />
                </h2>
                <CountBars rows={resumo.porFonte} labelKey="label" valueKey="ue" money />
            </div>
            {compact ? (
                <p>
                    <Link className="btn btn-primary" href="/fundos-eu">Ver fundos europeus</Link>
                </p>
            ) : (
                <>
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">Como evoluiu por ano?</h2>
                        <CountBars
                            rows={(payload.serie || []).filter((row) => /^\d{4}$/.test(row.ano))}
                            labelKey="ano"
                            valueKey="ue"
                            money
                        />
                    </div>
                    <div className="card p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-base font-semibold">
                                Quem recebe mais fundos europeus?
                                <InfoTip text="Alguns institutos públicos vêm da API como empresa. O portal não os mostra como empresa." />
                            </h2>
                            <p className="flex flex-wrap gap-2 text-sm">
                                <Link className={`btn ${!tipo ? "btn-primary" : "btn-secondary"}`} href="/fundos-eu">Todos</Link>
                                <Link className={`btn ${tipo === "empresa" ? "btn-primary" : "btn-secondary"}`} href="/fundos-eu?tipo=empresa">Empresas</Link>
                                <Link className={`btn ${tipo === "organismo-publico" ? "btn-primary" : "btn-secondary"}`} href="/fundos-eu?tipo=organismo-publico">Públicos</Link>
                            </p>
                        </div>
                        <ol className="space-y-3">
                            {(payload.ranking || []).slice(0, 10).map((row, index) => (
                                <li key={row.nif}>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <div className="min-w-0">
                                            <span className="muted mr-2 text-xs">{index + 1}</span>
                                            <Link href={row.href} className="font-medium hover:underline">{row.nome}</Link>
                                        </div>
                                        <div className="shrink-0 text-right text-sm">
                                            <div className="font-semibold">{formatEuroShort(row.aprovado)}</div>
                                            <div className="muted text-xs">{row.tipoMismatch ? "Público" : (row.tipoLabel || "")}</div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">
                            Onde ficam os fundos?
                            <InfoTip text={payload.cobertura?.nota_regiao || "NUTS II e concelhos da API."} />
                        </h2>
                        <CountBars rows={payload.regioes} labelKey="nome" valueKey="ue" money />
                    </div>
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">Que programas pesam mais?</h2>
                        <ol className="space-y-3">
                            {(payload.programas || []).slice(0, 10).map((row) => (
                                <li key={`${row.fonte}-${row.programa}`} className="flex items-baseline justify-between gap-3">
                                    <span>{row.programa}</span>
                                    <span className="shrink-0 text-sm font-semibold">{formatEuroShort(row.ue)}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <p className="muted text-sm">
                        Fontes e licenças
                        <InfoTip text={(payload.licencas || []).map((row) => `${row.label}: ${row.licenca}`).join(" · ")} />
                        {" · "}
                        <Link className="underline" href="/metodologia">Metodologia</Link>
                    </p>
                </>
            )}
        </div>
    );
}
