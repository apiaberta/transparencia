import Link from "next/link";
import { Suspense } from "react";
import ContractTable from "@/components/ContractTable.js";
import Pager from "@/components/Pager.js";
import SearchForm from "@/components/SearchForm.js";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/States.js";
import { formatInteger, plural } from "@/lib/format.js";
import { loadSearch } from "@/lib/queries.js";

export const metadata = {
    title: "Pesquisa",
    description: "Pesquisa contratos públicos por nome, entidade, empresa ou NIF.",
};

async function SearchContent({ searchParams }) {
    const params = await searchParams;
    const q = Array.isArray(params.q) ? params.q[0] : params.q;
    const page = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;

    let data;
    try {
        data = await loadSearch({ q, page });
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }

    return (
        <div className="space-y-6">
            <SearchForm defaultValue={data.query} />
            {data.nif ? (
                <p className="text-sm">
                    Este NIF pode ser{" "}
                    <Link className="text-primary-dark underline" href={`/entidade/${data.nif}`}>
                        entidade
                    </Link>{" "}
                    ou{" "}
                    <Link className="text-primary-dark underline" href={`/empresa/${data.nif}`}>
                        empresa
                    </Link>
                    .
                </p>
            ) : null}
            {data.empty ? (
                <EmptyState title="Escreve o que procuras">
                    Usa o nome de uma câmara, de uma empresa ou um NIF com 9 dígitos.
                </EmptyState>
            ) : null}
            {!data.empty && data.result?.total === 0 ? (
                <EmptyState title="Sem resultados">
                    Não encontrámos contratos para «{data.query}». Tenta outro nome ou o NIF.
                </EmptyState>
            ) : null}
            {!data.empty && data.result?.total > 0 ? (
                <div className="card p-5">
                    <h2 className="text-lg font-semibold">
                        {formatInteger(data.result.total)} {plural(data.result.total, "resultado", "resultados")}
                    </h2>
                    <p className="muted mb-4 text-sm">Pesquisa na API por «{data.query}».</p>
                    <ContractTable contracts={data.result.contracts} />
                    <Pager
                        page={data.result.page}
                        pages={data.result.pages}
                        hrefFor={(next) => `/pesquisa?q=${encodeURIComponent(data.query)}&page=${next}`}
                    />
                </div>
            ) : null}
        </div>
    );
}

export default function SearchPage({ searchParams }) {
    return (
        <div className="shell py-10">
            <h1 className="text-3xl font-black tracking-tight">Pesquisa</h1>
            <p className="muted mt-2 mb-6">Encontra contratos por nome ou NIF. Os resultados vêm da API, página a página.</p>
            <Suspense fallback={<PageSkeleton />}>
                <SearchContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
