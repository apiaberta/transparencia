"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CountBars } from "@/components/Charts.js";
import InfoTip from "@/components/InfoTip.js";
import RankList from "@/components/RankList.js";
import { formatEuroShort, formatInteger, formatPercent } from "@/lib/format.js";

function Pending() {
    return <p className="card p-4 muted">A carregar</p>;
}

function Kpi({ label, value, hint }) {
    return (
        <div className="card p-4">
            <dt className="muted text-sm">{label}</dt>
            <dd className="kpi mt-2">{value}</dd>
            {hint ? <p className="muted mt-2 text-xs">{hint}</p> : null}
        </div>
    );
}

export default function HomeDashboard() {
    const [payload, setPayload] = useState(null);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/painel")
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
    }, []);

    if (!payload) {
        return <Pending />;
    }
    if (!payload.available) {
        return <p className="card p-4">indisponível</p>;
    }

    return (
        <div className="space-y-6">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Kpi label={`Contratos ${payload.year}`} value={formatEuroShort(payload.valueYear)} hint={`${formatInteger(payload.contractsYear)} contratos`} />
                <Kpi label="Contratos, total" value={formatEuroShort(payload.valueAll)} hint={`${formatInteger(payload.contractsAll)} contratos`} />
                <Kpi label="Fundos europeus" value={formatEuroShort(payload.fundsApproved)} hint={`${formatInteger(payload.fundsProjects)} projetos`} />
                <Kpi label="Ajuste direto" value={formatPercent((payload.ajusteShare || 0) * 100)} hint={`contratos de ${payload.year}`} />
                <Kpi label="Beneficiários de fundos" value={formatInteger(payload.beneficiaries)} />
            </dl>

            <section className="card p-4">
                <h2 className="mb-3 text-lg font-semibold">
                    Quem recebe mais fundos europeus?
                    <InfoTip text={payload.fundsRule || "Ranking da API de fundos europeus."} />
                </h2>
                <RankList
                    items={payload.fundsRanking}
                    role="company"
                    empty="Sem ranking."
                    countLabel="projetos"
                />
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
                <section className="card p-4">
                    <h2 className="mb-3 text-lg font-semibold">Quem ganha mais contratos?</h2>
                    <RankList items={payload.suppliers} role="company" empty="Sem fornecedores." />
                </section>
                <section className="card p-4">
                    <h2 className="mb-3 text-lg font-semibold">Que entidades gastam mais?</h2>
                    <RankList items={payload.entities} role="entity" empty="Sem entidades." />
                </section>
            </div>

            <section className="card p-4">
                <h2 className="mb-3 text-lg font-semibold">Evolução por ano</h2>
                <CountBars rows={payload.years} labelKey="year" valueKey="value" money />
            </section>

            <section className="card p-4">
                <h2 className="mb-3 text-lg font-semibold">Por distrito</h2>
                <CountBars rows={payload.districts} labelKey="district" valueKey="value" money />
            </section>

            <section className="card p-4">
                <h2 className="mb-3 text-lg font-semibold">Que empresas recebem fundos e ganham contratos?</h2>
                {payload.crossing?.length ? (
                    <ol className="space-y-3">
                        {payload.crossing.map((item, index) => (
                            <li key={item.nif}>
                                <div className="flex items-baseline justify-between gap-3">
                                    <div>
                                        <span className="muted mr-2 text-xs">{index + 1}</span>
                                        <Link href={item.href || `/empresa/${item.nif}`} className="font-medium hover:underline">{item.name}</Link>
                                    </div>
                                    <div className="text-right text-sm">
                                        <div className="font-semibold">{formatEuroShort(item.value)}</div>
                                        <div className="muted text-xs">{formatInteger(item.count)} contratos</div>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="muted">Sem cruzamento nesta consulta.</p>
                )}
            </section>
        </div>
    );
}
