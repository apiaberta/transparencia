import { Suspense } from "react";
import TimelineChart from "@/components/TimelineChart.js";
import ContractTable from "@/components/ContractTable.js";
import EuFundsBlock from "@/components/EuFundsBlock.js";
import IndicatorList from "@/components/IndicatorList.js";
import Pager from "@/components/Pager.js";
import RankList from "@/components/RankList.js";
import { CoverageNote, EmptyState, ErrorState, PageSkeleton } from "@/components/States.js";
import { formatEuro, formatInteger, formatPercent, plural } from "@/lib/format.js";
import { loadCompany, loadEuFundsBlock } from "@/lib/queries.js";

export async function generateMetadata({ params }) {
    const { nif } = await params;
    return {
        title: `Empresa ${nif}`,
        description: `Contratos públicos recebidos pelo NIF ${nif}.`,
    };
}

async function CompanyContent({ params, searchParams }) {
    const { nif } = await params;
    const query = await searchParams;
    const page = Number(Array.isArray(query.page) ? query.page[0] : query.page) || 1;

    let data;
    let funds;
    try {
        data = await loadCompany(nif, page);
        funds = await loadEuFundsBlock(nif);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }

    if (data.invalid) {
        return <EmptyState title="NIF inválido">O endereço precisa de um NIF com 9 dígitos.</EmptyState>;
    }

    if (!data.found && !funds?.available) {
        return (
            <EmptyState title="Sem contratos como adjudicatário">
                A API não devolveu contratos em que o NIF {nif} seja o adjudicatário. Pode ser uma entidade pública:{" "}
                <a className="underline" href={`/entidade/${nif}`}>
                    ver a ficha de entidade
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
                <p className="coverage">Este NIF não aparece como adjudicatário nos contratos carregados. Os fundos europeus abaixo vêm das listas oficiais.</p>
                <EuFundsBlock nif={nif} funds={funds} contracts={data} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <header>
                <p className="muted text-sm">Adjudicatário · NIF {data.nif}</p>
                <h1 className="text-3xl font-black tracking-tight">{data.name}</h1>
            </header>
            <CoverageNote>{data.coverageNote}</CoverageNote>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-4">
                    <dt className="muted text-sm">Total recebido</dt>
                    <dd className="mt-1 text-3xl font-black">{formatEuro(data.spend)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Contratos</dt>
                    <dd className="mt-1 text-3xl font-black">{formatInteger(data.contracts.length)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Contratos por ajuste direto</dt>
                    <dd className="mt-1 text-3xl font-black">{formatPercent((data.ajuste.countShare || 0) * 100)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Valor por ajuste direto</dt>
                    <dd className="mt-1 text-3xl font-black">{formatPercent((data.ajuste.valueShare || 0) * 100)}</dd>
                </div>
            </dl>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Evolução</h2>
                <p className="muted mb-4 text-sm">Valor recebido por mês, nos contratos analisados.</p>
                <TimelineChart points={data.timeline} />
            </section>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Entidades compradoras</h2>
                <div className="mt-4">
                    <RankList items={data.buyers} role="entity" empty="Sem entidades." />
                </div>
            </section>
            <EuFundsBlock nif={nif} funds={funds} contracts={data} />
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Indicadores</h2>
                <IndicatorList flags={data.concentration} />
            </section>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Contratos</h2>
                <p className="muted mb-4 text-sm">
                    {formatInteger(data.list.total)} {plural(data.list.total, "contrato", "contratos")} nesta ficha.
                </p>
                <ContractTable contracts={data.list.items} showAwarded={false} />
                <Pager page={data.list.page} pages={data.list.pages} hrefFor={(next) => `/empresa/${nif}?page=${next}`} />
            </section>
        </div>
    );
}

export default function CompanyPage({ params, searchParams }) {
    return (
        <div className="shell py-10">
            <Suspense fallback={<PageSkeleton />}>
                <CompanyContent params={params} searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
