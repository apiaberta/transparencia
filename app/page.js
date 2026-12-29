import Link from "next/link";
import { Suspense } from "react";
import { CountBars, MonthlyChart } from "@/components/Charts.js";
import RankList from "@/components/RankList.js";
import SearchForm from "@/components/SearchForm.js";
import { ErrorState, PageSkeleton } from "@/components/States.js";
import { DISTRICTS, PROCEDURE_TYPES } from "@/lib/config.js";
import { formatDate, formatDateTime, formatEuro, formatInteger, formatPercent } from "@/lib/format.js";
import { parseObservatoryFilters } from "@/lib/observatory.js";
import { loadObservatoryDistricts, loadObservatorySample, loadObservatoryUniverse } from "@/lib/queries.js";

export const metadata = {
    title: "Observatório",
    description: "KPIs, evolução e cruzamentos dos contratos públicos portugueses.",
};

function Filters({ filters }) {
    return (
        <form className="grid gap-3 md:grid-cols-4" method="get">
            <label className="text-sm">
                Ano
                <select className="field mt-1" name="ano" defaultValue={String(filters.year)}>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                </select>
            </label>
            <label className="text-sm">
                Distrito
                <select className="field mt-1" name="distrito" defaultValue={filters.district}>
                    <option value="">Todos</option>
                    {DISTRICTS.map((district) => (
                        <option key={district} value={district}>{district}</option>
                    ))}
                </select>
            </label>
            <label className="text-sm">
                Procedimento
                <select className="field mt-1" name="procedimento" defaultValue={filters.procedure}>
                    <option value="">Todos</option>
                    {PROCEDURE_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>
            </label>
            <div className="flex items-end">
                <button className="btn btn-primary w-full" type="submit">Aplicar filtros</button>
            </div>
        </form>
    );
}

async function UniverseBlock({ filters }) {
    let data;
    try {
        data = await loadObservatoryUniverse(filters);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }
    const stats = data.meta?.stats || {};
    return (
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
    );
}

async function DistrictBlock({ year }) {
    let rows;
    try {
        rows = await loadObservatoryDistricts(year);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }
    return (
        <section className="card p-4">
            <h2 className="text-base font-semibold">Contratos por distrito em {year}</h2>
            <p className="muted mb-3 text-sm">Contagem da API com o filtro local. Não inclui contratos cujo local vem só como Portugal.</p>
            <CountBars rows={rows} labelKey="district" />
        </section>
    );
}

async function SampleBlock({ filters }) {
    let data;
    try {
        data = await loadObservatorySample(filters);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }
    const summary = data.summary;
    return (
        <section className="space-y-4">
            <p className="coverage">
                Valor, rankings, evolução mensal e sinais abaixo vêm dos {formatInteger(summary.count)} contratos mais recentes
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
                    {summary.monthly.length >= 2
                        ? ""
                        : " A janela recente cobre menos de dois meses, por isso a série é diária."}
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
                                {item.contractId ? (
                                    <a className="text-sm underline" href={`https://www.base.gov.pt/Base4/pt/detalhe/?type=contratos&id=${item.contractId}`} target="_blank" rel="noreferrer">
                                        Ficha oficial
                                    </a>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="muted">Nenhum sinal da fase 1 apareceu nesta janela.</p>
                )}
            </div>
        </section>
    );
}

async function Observatory({ searchParams }) {
    const filters = parseObservatoryFilters(await searchParams);
    return (
        <div className="shell space-y-6 py-8">
            <Filters filters={filters} />
            <Suspense fallback={<PageSkeleton />}>
                <UniverseBlock filters={filters} />
            </Suspense>
            {filters.district ? null : (
                <Suspense fallback={<div className="card p-4 muted">A contar contratos por distrito…</div>}>
                    <DistrictBlock year={filters.year} />
                </Suspense>
            )}
            <Suspense fallback={<div className="card p-4 muted">A ler a janela recente de contratos…</div>}>
                <SampleBlock filters={filters} />
            </Suspense>
        </div>
    );
}

export default function HomePage({ searchParams }) {
    return (
        <>
            <section className="hero">
                <div className="shell grid gap-6 py-10">
                    <div>
                        <p className="text-sm text-white/70">Observatório</p>
                        <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                            Para onde vai o dinheiro público
                        </h1>
                        <p className="mt-3 max-w-xl text-white/80">
                            Cruza entidades, fornecedores e procedimentos. Cada número diz de onde vem e que período cobre.
                        </p>
                    </div>
                    <SearchForm large id="pesquisa-observatorio" />
                </div>
            </section>
            <Suspense fallback={<PageSkeleton />}>
                <Observatory searchParams={searchParams} />
            </Suspense>
        </>
    );
}
