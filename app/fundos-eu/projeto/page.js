import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/States.js";
import { formatDate, formatEuro } from "@/lib/format.js";
import { loadFundProject } from "@/lib/queries.js";

export const metadata = {
    title: "Projeto de fundos europeus",
    description: "Ficha de um projeto financiado por fundos europeus, com fonte oficial.",
};

async function ProjectContent({ searchParams }) {
    const params = await searchParams;
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    let data;
    try {
        data = await loadFundProject(id);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }

    if (!data.found) {
        return (
            <EmptyState title="Projeto não encontrado">
                A API não devolveu o projeto {id || "sem identificador"}.
            </EmptyState>
        );
    }

    const project = data.project;
    return (
        <div className="space-y-6">
            <header>
                <p className="muted text-sm">{project.fonteLabel} · {project.codigo}</p>
                <h1 className="text-3xl font-black tracking-tight">{project.titulo}</h1>
            </header>
            <dl className="grid gap-4 sm:grid-cols-3">
                <div className="card p-4">
                    <dt className="muted text-sm">Aprovado</dt>
                    <dd className="mt-1 text-2xl font-semibold">{formatEuro(project.aprovado)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Fundo UE</dt>
                    <dd className="mt-1 text-2xl font-semibold">{formatEuro(project.ue)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Pago</dt>
                    <dd className="mt-1 text-2xl font-semibold">{formatEuro(project.pago)}</dd>
                </div>
            </dl>
            <section className="card space-y-2 p-5">
                <p><strong>Programa:</strong> {project.programa || "não indicado"}</p>
                <p><strong>Fundo:</strong> {project.fundo || "não indicado"}</p>
                <p><strong>Estado:</strong> {project.estado || "não indicado"}</p>
                <p><strong>Período:</strong> {project.periodo || "não indicado"}</p>
                <p><strong>Datas:</strong> {formatDate(project.inicio)} — {formatDate(project.fim)}</p>
                <p><strong>Concelho:</strong> {project.concelho || (project.concelhos || []).join(", ") || "não indicado na fonte"}</p>
                <p><strong>Região:</strong> {project.regiao || "não indicada na fonte"}</p>
                {project.resumo ? <p>{project.resumo}</p> : null}
            </section>
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Participantes</h2>
                <ul className="space-y-2">
                    {data.participacoes.map((row) => (
                        <li key={`${row.nif}-${row.papel}`}>
                            {row.href ? <Link className="underline" href={row.href}>{row.nome}</Link> : row.nome}
                            <span className="muted text-sm"> · {row.papel || "papel não indicado"} · fundo UE {formatEuro(row.ue)}</span>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">Fontes oficiais</h2>
                {(data.fontesOficiais || []).map((url) => (
                    <p key={url}>
                        <a className="underline" href={url} target="_blank" rel="noreferrer">{url}</a>
                    </p>
                ))}
                <p className="muted text-sm">Os montantes desta ficha são os da operação na lista oficial. Quando há vários participantes, a ficha do NIF mostra a parte desse beneficiário.</p>
            </section>
        </div>
    );
}

export default function FundProjectPage({ searchParams }) {
    return (
        <div className="shell py-10">
            <Suspense fallback={<PageSkeleton />}>
                <ProjectContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}
