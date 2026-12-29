import Link from "next/link";
import { Suspense } from "react";
import EuFundsDashboard from "@/components/EuFundsDashboard.js";
import FundsSearchForm from "@/components/FundsSearchForm.js";
import Pager from "@/components/Pager.js";
import { EmptyState, PageSkeleton } from "@/components/States.js";
import { parseFundsFilters } from "@/lib/fundos.js";
import { formatEuro, formatInteger, plural } from "@/lib/format.js";
import { extractNifFromQuery } from "@/lib/parse.js";
import { loadFundsSearch } from "@/lib/queries.js";

export const metadata = {
    title: "Fundos europeus",
    description: "Para onde vão os fundos europeus em Portugal: projetos, beneficiários e cruzamento com contratos públicos.",
};

function hrefFor(filters, page) {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.nif) params.set("nif", filters.nif);
    if (filters.fonte) params.set("fonte", filters.fonte);
    if (filters.programa) params.set("programa", filters.programa);
    if (filters.concelho) params.set("concelho", filters.concelho);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    return query ? `/fundos-eu?${query}` : "/fundos-eu";
}

async function FundsResults({ searchParams }) {
    const raw = await searchParams;
    const filters = parseFundsFilters(raw);
    const nif = extractNifFromQuery(filters.q) || (filters.nif || null);
    const query = { ...filters, nif: nif || "", q: nif ? "" : filters.q };
    const hasSearch = Boolean(query.q || query.nif || query.fonte || query.programa || query.concelho);
    const hasProjectFilter = Boolean(query.nif || query.fonte || query.programa || query.concelho);

    if (!hasSearch) {
        return <EuFundsDashboard />;
    }

    let data;
    try {
        data = await loadFundsSearch(query);
    } catch (error) {
        return <p className="card p-4">{error.message}</p>;
    }

    return (
        <div className="space-y-6">
            <p className="coverage">Os totais nacionais continuam no observatório dos fundos. A pesquisa abaixo usa só os filtros desta consulta.</p>
            {nif ? (
                <p className="text-sm">
                    Este NIF pode ser{" "}
                    <Link className="underline" href={`/empresa/${nif}`}>empresa</Link>
                    {" "}ou{" "}
                    <Link className="underline" href={`/entidade/${nif}`}>entidade</Link>.
                </p>
            ) : null}
            <section className="card p-5">
                <h2 className="text-lg font-semibold">
                    {formatInteger(data.beneficiarios.meta.total || 0)} {plural(data.beneficiarios.meta.total || 0, "beneficiário", "beneficiários")}
                </h2>
                <p className="muted mb-4 text-sm">Lista da API, ordenada por nome. Os montantes são os deste NIF.</p>
                {data.beneficiarios.unavailable ? <p>Beneficiários indisponíveis nesta consulta.</p> : null}
                {!data.beneficiarios.unavailable && !data.beneficiarios.items.length ? (
                    <EmptyState title="Sem beneficiários">Não há beneficiários identificados para esta pesquisa.</EmptyState>
                ) : (
                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th>Nome</th>
                                    <th>NIF</th>
                                    <th>Fundo UE</th>
                                    <th>Aprovado</th>
                                    <th>Projetos</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.beneficiarios.items.map((item) => (
                                    <tr key={item.nif || item.nome}>
                                        <td>
                                            {item.href ? <Link className="underline" href={item.href}>{item.nome}</Link> : item.nome}
                                        </td>
                                        <td>{item.nif || "—"}</td>
                                        <td>{formatEuro(item.somas.ue)}</td>
                                        <td>{formatEuro(item.somas.aprovado)}</td>
                                        <td>{formatInteger(item.projetos)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pager
                    page={data.beneficiarios.meta.page || 1}
                    pages={data.beneficiarios.meta.pages || 1}
                    hrefFor={(page) => hrefFor(filters, page)}
                />
            </section>
            {hasProjectFilter ? (
                <section className="card p-5">
                    <h2 className="text-lg font-semibold">
                        {formatInteger(data.projetos.meta.total || 0)} {plural(data.projetos.meta.total || 0, "projeto", "projetos")}
                    </h2>
                    <p className="muted mb-4 text-sm">Lista da API com os filtros de fonte, programa, concelho ou NIF.</p>
                    {data.projetos.unavailable ? <p>Projetos indisponíveis nesta consulta.</p> : null}
                    <ul className="space-y-3">
                        {data.projetos.items.map((project) => (
                            <li key={project.id} className="border-b border-line pb-3">
                                <Link className="font-medium underline" href={project.href}>{project.titulo}</Link>
                                <p className="muted text-sm">
                                    {project.fonteLabel}
                                    {project.programa ? ` · ${project.programa}` : ""}
                                    {project.concelho ? ` · ${project.concelho}` : ""}
                                    {` · fundo UE ${formatEuro(project.ue)}`}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <Pager
                        page={data.projetos.meta.page || 1}
                        pages={data.projetos.meta.pages || 1}
                        hrefFor={(page) => hrefFor(filters, page)}
                    />
                </section>
            ) : (
                <p className="coverage">A pesquisa por nome lista beneficiários. Para ver projetos, abre a ficha do NIF ou filtra por fonte, programa ou concelho.</p>
            )}
        </div>
    );
}

export default function FundsPage({ searchParams }) {
    return (
        <>
            <section className="hero">
                <div className="shell grid gap-4 py-10">
                    <p className="text-sm text-white/70">Fundos europeus</p>
                    <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                        Para onde vão os fundos europeus em Portugal?
                    </h1>
                    <p className="max-w-2xl text-white/80">
                        PT2020, REACT-EU, MAR 2020, PT2030 e PRR. Cada número diz a fonte. Os montantes nacionais por fonte ainda não vêm agregados na API.
                    </p>
                </div>
            </section>
            <div className="shell space-y-6 py-8">
                <Suspense fallback={<PageSkeleton />}>
                    <FundsFilters searchParams={searchParams} />
                </Suspense>
                <Suspense fallback={<PageSkeleton />}>
                    <FundsResults searchParams={searchParams} />
                </Suspense>
            </div>
        </>
    );
}

async function FundsFilters({ searchParams }) {
    const filters = parseFundsFilters(await searchParams);
    return <FundsSearchForm filters={filters} />;
}
