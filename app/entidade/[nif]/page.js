import { Suspense } from "react";
import TimelineChart from "@/components/TimelineChart.js";
import ContractTable from "@/components/ContractTable.js";
import EuFundsBlock from "@/components/EuFundsBlock.js";
import IndicatorList from "@/components/IndicatorList.js";
import Pager from "@/components/Pager.js";
import RankList from "@/components/RankList.js";
import { CoverageNote, EmptyState, ErrorState, PageSkeleton } from "@/components/States.js";
import { formatEuro, formatInteger, formatPercent, plural } from "@/lib/format.js";
import { loadEntity, loadEuFundsBlock } from "@/lib/queries.js";

export async function generateMetadata({ params }) {
    const { nif } = await params;
    return {
        title: `Entidade ${nif}`,
        description: `Contratos públicos da entidade com NIF ${nif}.`,
    };
}

async function EntityContent({ params, searchParams }) {
    const { nif } = await params;
    const query = await searchParams;
    const page = Number(Array.isArray(query.page) ? query.page[0] : query.page) || 1;

    let data;
    let funds;
    try {
        data = await loadEntity(nif, page);
        funds = await loadEuFundsBlock(nif);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }

    if (data.invalid) {
        return (
            <EmptyState title="NIF inválido">
                O endereço precisa de um NIF com 9 dígitos.
            </EmptyState>
        );
    }

    if (!data.found && !funds?.available) {
        return (
            <EmptyState title="Sem contratos como entidade">
                A API não devolveu contratos em que o NIF {nif} seja a entidade adjudicante. Pode ser só um adjudicatário:{" "}
                <a className="underline" href={`/empresa/${nif}`}>
                    ver a ficha de empresa
                </a>
                .
            </EmptyState>
        );
    }

    if (!data.found && funds?.available) {
        return (
            <div className="space-y-6">
                <header>
                    <p className="muted text-sm">Beneficiário · NIF {nif}</p>
                    <h1 className="text-3xl font-black tracking-tight">{funds.beneficiary.nome}</h1>
                </header>
                <p className="coverage">Este NIF não aparece como entidade adjudicante nos contratos carregados. Os fundos europeus abaixo vêm das listas oficiais.</p>
                <EuFundsBlock nif={nif} funds={funds} contracts={data} />
            </div>
        );
    }

    const flags = [...(data.recurring ? [data.recurring] : []), ...data.concentration];

    return (
        <div className="space-y-6">
            <header>
                <p className="muted text-sm">Entidade adjudicante · NIF {data.nif}</p>
                <h1 className="text-3xl font-black tracking-tight">{data.name}</h1>
            </header>
            <CoverageNote>{data.coverageNote}</CoverageNote>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-4">
                    <dt className="muted text-sm">Total gasto</dt>
                    <dd className="mt-1 text-3xl font-black">{formatEuro(data.spend)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Contratos</dt>
                    <dd className="mt-1 text-3xl font-black">{formatInteger(data.contracts.length)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Valor no maior fornecedor</dt>
                    <dd className="mt-1 text-3xl font-black">{formatPercent((data.top1.share || 0) * 100)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Valor nos 3 maiores</dt>
                    <dd className="mt-1 text-3xl font-black">{formatPercent((data.top3.share || 0) * 100)}</dd>
                </div>
            </dl>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Evolução</h2>
                <p className="muted mb-4 text-sm">Valor contratado por mês, nos contratos analisados.</p>
                <TimelineChart points={data.timeline} />
            </section>
            <section className="grid gap-6 lg:grid-cols-2">
                <div className="card p-5">
                    <h2 className="text-lg font-semibold">Tipo de procedimento</h2>
                    <ul className="mt-4 space-y-3">
                        {data.procedures.map((item) => (
                            <li key={item.type}>
                                <div className="mb-1 flex justify-between gap-3 text-sm">
                                    <span>{item.type}</span>
                                    <span className="muted">
                                        {formatInteger(item.count)} · {formatPercent(item.countShare * 100)}
                                    </span>
                                </div>
                                <div className="bar" aria-hidden="true">
                                    <span style={{ width: `${Math.round(item.countShare * 100)}%` }} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="card p-5">
                    <h2 className="text-lg font-semibold">Principais fornecedores</h2>
                    <div className="mt-4">
                        <RankList items={data.suppliers} role="company" empty="Sem fornecedores." />
                    </div>
                </div>
            </section>
            <EuFundsBlock nif={nif} funds={funds} contracts={data} />
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Indicadores</h2>
                <IndicatorList flags={flags} />
            </section>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Contratos</h2>
                <p className="muted mb-4 text-sm">
                    {formatInteger(data.list.total)} {plural(data.list.total, "contrato", "contratos")} nesta ficha.
                </p>
                <ContractTable contracts={data.list.items} showEntity={false} />
                <Pager page={data.list.page} pages={data.list.pages} hrefFor={(next) => `/entidade/${nif}?page=${next}`} />
            </section>
        </div>
    );
}

export default function EntityPage({ params, searchParams }) {
    return (
        <div className="shell py-10">
            <Suspense fallback={<PageSkeleton />}>
                <EntityContent params={params} searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
