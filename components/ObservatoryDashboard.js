"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CountBars, MonthlyChart } from "@/components/Charts.js";
import RankList from "@/components/RankList.js";
import { formatDate, formatDateTime, formatEuro, formatInteger, formatPercent } from "@/lib/format.js";

function Pending({ children }) {
    return <p className="card p-4 muted">{children || "A carregar"}</p>;
}

function Unavailable({ error }) {
    return <p className="card p-4">indisponível{error ? `: ${error}` : ""}</p>;
}

export default function ObservatoryDashboard({ filters }) {
    const [payload, setPayload] = useState(null);

    useEffect(() => {
        const params = new URLSearchParams();
        params.set("ano", String(filters.year));
        if (filters.district) {
            params.set("distrito", filters.district);
        }
        if (filters.procedure) {
            params.set("procedimento", filters.procedure);
        }
        let cancelled = false;
        fetch(`/api/observatorio?${params.toString()}`)
            .then((response) => response.json())
            .then((data) => {
                if (!cancelled) {
                    setPayload(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setPayload({
                        universe: { ok: false, error: "indisponível" },
                        districts: { ok: false, error: "indisponível" },
                        sample: { ok: false, error: "indisponível" },
                    });
                }
            });
        return () => {
            cancelled = true;
        };
    }, [filters.year, filters.district, filters.procedure]);

    if (!payload) {
        return (
            <div className="space-y-4">
                <Pending>A carregar contagens do universo…</Pending>
                <Pending>A carregar contratos por distrito…</Pending>
                <Pending>A carregar a janela recente…</Pending>
            </div>
        );
    }

    if (payload.mode === "universe" && payload.dashboard?.universe) {
        return <UniverseView filters={filters} dashboard={payload.dashboard} />;
    }

    const universe = payload.universe;
    const districts = payload.districts;
    const sample = payload.sample;
    const data = universe?.data;
    const stats = data?.meta?.stats || {};
    const summary = sample?.data?.summary;

    return (
        <div className="space-y-6">
            {universe?.ok ? (
                <section className="space-y-4">
                    <p className="coverage">
                        Contagens do universo BASE via API, ano {data.year}
                        {filters.district ? `, distrito ${filters.district}` : ""}
                        {filters.procedure ? `, procedimento ${filters.procedure}` : ""}.
                        Última sincronização: {formatDateTime(stats.last_sync)}.
                    </p>
                    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="card p-4">
                            <dt className="muted text-sm">Contratos no BASE</dt>
                            <dd className="kpi mt-2">{formatInteger(stats.contracts)}</dd>
                            <p className="muted mt-2 text-xs">Total sincronizado, todos os anos</p>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Contratos em {data.year}</dt>
                            <dd className="kpi mt-2">{formatInteger(data.filteredTotal)}</dd>
                            <p className="muted mt-2 text-xs">Filtro de ano{filters.district ? " e distrito" : ""}{filters.procedure ? " e procedimento" : ""}</p>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Ajuste direto, regime geral</dt>
                            <dd className="kpi mt-2">{formatPercent((data.ajusteShare || 0) * 100)}</dd>
                            <p className="muted mt-2 text-xs">{formatInteger(data.ajusteTotal)} de {formatInteger(data.scopeTotal)} contratos de {data.year}{filters.district ? ` em ${filters.district}` : ""}</p>
                        </div>
                    </dl>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Contratos por ano</h2>
                        <p className="muted mb-3 text-sm">Contagens da API, não valores.</p>
                        <CountBars rows={data.yearSeries} labelKey="year" />
                    </div>
                </section>
            ) : (
                <Unavailable error={universe?.error} />
            )}

            {filters.district ? null : districts?.ok ? (
                <section className="card p-4">
                    <h2 className="text-base font-semibold">Contratos por distrito em {filters.year}</h2>
                    <p className="muted mb-3 text-sm">Contagem da API com o filtro local. Não inclui contratos cujo local vem só como Portugal.</p>
                    <CountBars rows={districts.data} labelKey="district" />
                </section>
            ) : filters.district ? null : (
                <Unavailable error={districts?.error} />
            )}

            {payload.fallback ? (
                <p className="coverage">Os agregados do universo ainda não estão disponíveis. Os números abaixo vêm da janela recente, com a cobertura indicada.</p>
            ) : null}
            {sample?.ok && summary ? (
                <section className="space-y-4">
                    <p className="coverage">
                        Valor, rankings, evolução e sinais abaixo vêm dos {formatInteger(summary.count)} contratos mais recentes
                        desta seleção, de {formatDate(summary.period.from)} a {formatDate(summary.period.to)}.
                        A API não soma o valor do universo completo.
                    </p>
                    <dl className="grid gap-3 sm:grid-cols-3">
                        <div className="card p-4">
                            <dt className="muted text-sm">Valor na janela</dt>
                            <dd className="kpi mt-2">{formatEuro(summary.value)}</dd>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Entidades na janela</dt>
                            <dd className="kpi mt-2">{formatInteger(summary.entities)}</dd>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Fornecedores na janela</dt>
                            <dd className="kpi mt-2">{formatInteger(summary.suppliers)}</dd>
                        </div>
                    </dl>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">
                            {summary.monthly.length >= 2 ? "Evolução mensal na janela" : "Evolução diária na janela"}
                        </h2>
                        <p className="muted mb-3 text-sm">
                            Barras azuis: número de contratos. Barras douradas: valor contratual.
                            {summary.monthly.length >= 2 ? "" : " A janela recente cobre menos de dois meses, por isso a série é diária."}
                        </p>
                        <MonthlyChart points={summary.monthly.length >= 2 ? summary.monthly : summary.daily} />
                    </div>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Procedimentos na janela</h2>
                        <p className="muted mb-3 text-sm">Contagem dentro dos contratos lidos, não do universo.</p>
                        <CountBars rows={summary.procedures} labelKey="type" />
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="card p-4">
                            <h2 className="mb-3 text-base font-semibold">Top entidades na janela</h2>
                            <RankList items={summary.topEntities} role="entity" empty="Sem entidades nesta janela." />
                        </div>
                        <div className="card p-4">
                            <h2 className="mb-3 text-base font-semibold">Top fornecedores na janela</h2>
                            <RankList items={summary.topSuppliers} role="company" empty="Sem fornecedores nesta janela." />
                        </div>
                    </div>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Sinais de risco nesta janela</h2>
                        <p className="muted mb-3 text-sm">Mesmas regras da metodologia. Um sinal não é uma acusação.</p>
                        {summary.anomalies.length ? (
                            <ul className="space-y-3">
                                {summary.anomalies.map((item) => (
                                    <li key={item.id} className="border-b border-line pb-3">
                                        <span className="badge">{item.kind}</span>
                                        <div className="mt-1 font-medium">
                                            <Link href={item.href} className="hover:underline">{item.title}</Link>
                                        </div>
                                        <p className="muted text-sm">{item.detail}</p>
                                        <p className="text-sm">{formatEuro(item.value)} · {formatDate(item.date)}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="muted">Nenhum sinal da fase 1 apareceu nesta janela.</p>
                        )}
                    </div>
                </section>
            ) : (
                <Unavailable error={sample?.error} />
            )}
        </div>
    );
}

function UniverseView({ filters, dashboard }) {
    const universe = dashboard.universe;
    const sample = dashboard.sample;
    return (
        <div className="space-y-6">
            <p className="coverage">
                {universe.coverage}
                {universe.lastSync ? ` Última sincronização: ${formatDateTime(universe.lastSync)}.` : ""}
            </p>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="card p-4">
                    <dt className="muted text-sm">Contratos</dt>
                    <dd className="kpi mt-2">{formatInteger(universe.contracts)}</dd>
                    <p className="muted mt-2 text-xs">Universo do filtro atual</p>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Valor total</dt>
                    <dd className="kpi mt-2">{formatEuro(universe.value)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Entidades</dt>
                    <dd className="kpi mt-2">{formatInteger(universe.entities)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Fornecedores</dt>
                    <dd className="kpi mt-2">{formatInteger(universe.suppliers)}</dd>
                </div>
            </dl>
            <p className="muted text-sm">Ajuste direto: {formatPercent(universe.ajusteShare * 100)} ({formatInteger(universe.ajusteCount)} contratos).</p>
            <div className="card p-4">
                <h2 className="text-base font-semibold">Contratos por ano</h2>
                <CountBars rows={universe.yearSeries} labelKey="year" />
            </div>
            {universe.timelineReady ? (
                <div className="card p-4">
                    <h2 className="text-base font-semibold">
                        {universe.timelineGrain === "day" ? "Evolução diária do universo" : "Evolução mensal do universo"}
                    </h2>
                    <p className="muted mb-3 text-sm">Barras azuis: número de contratos. Barras douradas: valor contratual.</p>
                    <MonthlyChart points={universe.timeline} />
                </div>
            ) : (
                <Unavailable error="série temporal indisponível" />
            )}
            <div className="card p-4">
                <h2 className="text-base font-semibold">Procedimentos no universo</h2>
                <CountBars rows={universe.procedures} labelKey="type" />
            </div>
            {universe.placesReady ? (
                <div className="card p-4">
                    <h2 className="text-base font-semibold">
                        {universe.placeLevel === "municipality" ? `Concelhos em ${filters.district}` : `Contratos por distrito em ${filters.year}`}
                    </h2>
                    <CountBars rows={universe.places} labelKey="district" />
                </div>
            ) : (
                <Unavailable error="distritos indisponíveis" />
            )}
            {universe.rankingsReady ? (
                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">Top entidades no universo</h2>
                        <RankList items={universe.topEntities} role="entity" empty="Sem entidades neste filtro." />
                    </div>
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">Top fornecedores no universo</h2>
                        <RankList items={universe.topSuppliers} role="company" empty="Sem fornecedores neste filtro." />
                    </div>
                </div>
            ) : (
                <Unavailable error="rankings indisponíveis" />
            )}
            {sample ? (
                <div className="card p-4">
                    <h2 className="text-base font-semibold">Sinais de risco na janela recente</h2>
                    <p className="muted mb-3 text-sm">
                        Os sinais continuam a ser calculados nos {formatInteger(sample.count)} contratos mais recentes, de {formatDate(sample.period.from)} a {formatDate(sample.period.to)}. Um sinal não é uma acusação.
                    </p>
                    {sample.anomalies.length ? (
                        <ul className="space-y-3">
                            {sample.anomalies.map((item) => (
                                <li key={item.id} className="border-b border-line pb-3">
                                    <span className="badge">{item.kind}</span>
                                    <div className="mt-1 font-medium">
                                        <Link href={item.href} className="hover:underline">{item.title}</Link>
                                    </div>
                                    <p className="muted text-sm">{item.detail}</p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="muted">Nenhum sinal da fase 1 apareceu nesta janela.</p>
                    )}
                </div>
            ) : null}
        </div>
    );
}
