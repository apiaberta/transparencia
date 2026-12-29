import Link from "next/link";
import { Suspense } from "react";
import ContractTable from "@/components/ContractTable.js";
import RankList from "@/components/RankList.js";
import SearchForm from "@/components/SearchForm.js";
import { CoverageNote, ErrorState, PageSkeleton } from "@/components/States.js";
import { formatDate, formatDateTime, formatInteger, formatPercent } from "@/lib/format.js";
import { loadHomeData } from "@/lib/queries.js";

export const metadata = {
    title: "Início",
    description: "Pesquisa contratos públicos e vê os números mais recentes do Portal BASE.",
};

async function HomeContent() {
    let data;
    try {
        data = await loadHomeData();
    } catch (error) {
        return (
            <div className="shell py-10">
                <ErrorState>{error.message}</ErrorState>
            </div>
        );
    }

    const stats = data.meta?.stats || {};

    return (
        <>
            <section className="hero">
                <div className="shell grid gap-8 py-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
                    <div>
                        <p className="mb-3 text-sm text-white/70">Portal BASE · dados públicos</p>
                        <h1 className="max-w-xl text-4xl font-black tracking-tight sm:text-5xl">
                            Para onde vai o dinheiro público
                        </h1>
                        <p className="mt-4 max-w-xl text-base text-white/80">
                            Pesquisa uma entidade, uma empresa ou um NIF. Cada número vem da API Aberta, com o período à vista.
                        </p>
                        <div className="mt-6 max-w-2xl">
                            <SearchForm large id="pesquisa-inicio" />
                        </div>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
                        <p className="text-sm text-white/70">Contratos no BASE</p>
                        <p className="mt-1 text-4xl font-black tracking-tight">{formatInteger(stats.contracts)}</p>
                        <p className="mt-2 text-sm text-white/70">
                            Última sincronização: {formatDateTime(stats.last_sync)}
                        </p>
                    </div>
                </div>
            </section>

            <div className="shell space-y-10 py-10">
                <CoverageNote>
                    Os totais de {data.year} vêm dos filtros da API. Os rankings e a lista abaixo usam os {formatInteger(data.period.count)} contratos
                    mais recentes, de {formatDate(data.period.from)} a {formatDate(data.period.to)}. Não são o universo completo.
                </CoverageNote>

                <section aria-labelledby="numeros">
                    <h2 id="numeros" className="text-xl font-semibold">
                        Números de {data.year}
                    </h2>
                    <p className="muted mt-1 text-sm">Contagens oficiais da API para o ano civil, até à última sincronização.</p>
                    <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="card p-4">
                            <dt className="muted text-sm">Contratos em {data.year}</dt>
                            <dd className="mt-1 text-3xl font-black">{formatInteger(data.yearTotal)}</dd>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Ajuste direto, regime geral</dt>
                            <dd className="mt-1 text-3xl font-black">{formatPercent((data.ajusteCountShare || 0) * 100)}</dd>
                            <p className="muted mt-1 text-xs">{formatInteger(data.ajusteTotal)} contratos</p>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Consulta prévia</dt>
                            <dd className="mt-1 text-3xl font-black">{formatInteger(data.consultaTotal)}</dd>
                        </div>
                        <div className="card p-4">
                            <dt className="muted text-sm">Concurso público</dt>
                            <dd className="mt-1 text-3xl font-black">{formatInteger(data.concursoTotal)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <div className="card p-5">
                        <h2 className="text-lg font-semibold">Maiores fornecedores na amostra</h2>
                        <p className="muted mt-1 mb-4 text-sm">Soma dos valores dos contratos mais recentes.</p>
                        <RankList items={data.topSuppliers} role="company" empty="A amostra não trouxe fornecedores." />
                    </div>
                    <div className="card p-5">
                        <h2 className="text-lg font-semibold">Maiores compradores públicos na amostra</h2>
                        <p className="muted mt-1 mb-4 text-sm">Entidades adjudicantes com mais valor na mesma janela.</p>
                        <RankList items={data.topBuyers} role="entity" empty="A amostra não trouxe entidades." />
                    </div>
                </section>

                <section className="card p-5">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">Contratos mais recentes</h2>
                            <p className="muted text-sm">Os últimos registos publicados no BASE e copiados pela API.</p>
                        </div>
                        <Link href="/pesquisa" className="text-sm font-medium text-primary-dark underline">
                            Abrir a pesquisa
                        </Link>
                    </div>
                    <ContractTable contracts={data.latest} />
                </section>
            </div>
        </>
    );
}

export default function HomePage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <HomeContent />
        </Suspense>
    );
}
