"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CountBars } from "@/components/Charts.js";
import { formatDateTime, formatEuro, formatInteger } from "@/lib/format.js";

function Pending({ children }) {
    return <p className="card p-4 muted">{children || "A carregar"}</p>;
}

export default function EuFundsDashboard({ compact = false }) {
    const [payload, setPayload] = useState(null);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/fundos-eu")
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
        return <Pending>A carregar fundos europeus…</Pending>;
    }
    if (!payload.available) {
        return <p className="card p-4">Os totais de fundos europeus estão indisponíveis nesta consulta.</p>;
    }

    const stats = payload.stats;
    return (
        <div className="space-y-4">
            <p className="coverage">
                Universo das listas oficiais de fundos europeus via API Aberta.
                {stats.atualizado ? ` Actualizado em ${formatDateTime(stats.atualizado)}.` : ""}
                {" "}Os montantes nacionais por fonte ainda não vêm no endpoint de totais; aparecem na ficha de cada beneficiário e de cada projeto.
            </p>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="card p-4">
                    <dt className="muted text-sm">Projetos</dt>
                    <dd className="kpi mt-2">{formatInteger(stats.projetos)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Beneficiários com NIF</dt>
                    <dd className="kpi mt-2">{formatInteger(stats.nifs)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Empresas</dt>
                    <dd className="kpi mt-2">{formatInteger(stats.empresas)}</dd>
                </div>
                <div className="card p-4">
                    <dt className="muted text-sm">Organismos públicos</dt>
                    <dd className="kpi mt-2">{formatInteger(stats.organismos)}</dd>
                </div>
            </dl>
            <div className="card p-4">
                <h2 className="text-base font-semibold">Projetos por fonte</h2>
                <p className="muted mb-3 text-sm">Contagens do universo. PT2020, REACT-EU, MAR 2020, PT2030 e PRR.</p>
                <CountBars rows={stats.porFonte} labelKey="label" valueKey="projetos" />
            </div>
            {compact ? (
                <p>
                    <Link className="btn btn-primary" href="/fundos-eu">Abrir o observatório dos fundos europeus</Link>
                </p>
            ) : (
                <>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Maiores beneficiários</h2>
                        <p className="muted text-sm">
                            A API ainda não ordena beneficiários por montante. Pesquisa por nome ou NIF para ver os valores reais de cada um. A lista abaixo não é um ranking.
                        </p>
                    </div>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Região e concelho</h2>
                        <p className="muted text-sm">
                            Não há totais por região. O concelho aparece sobretudo nos projetos do PRR. Podes filtrar a lista de projetos por concelho.
                        </p>
                    </div>
                    <div className="card p-4">
                        <h2 className="mb-3 text-base font-semibold">Projetos recentes na lista da API</h2>
                        <p className="muted mb-3 text-sm">Primeira página da API, ordenada por fonte e código. Não é uma lista dos maiores montantes.</p>
                        <ul className="space-y-3">
                            {(payload.projetos || []).map((project) => (
                                <li key={project.id} className="border-b border-line pb-3">
                                    <Link className="font-medium underline" href={project.href}>{project.titulo}</Link>
                                    <p className="muted text-sm">{project.fonteLabel} · {project.programa || "programa não indicado"} · fundo UE {formatEuro(project.ue)}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="card p-4">
                        <h2 className="text-base font-semibold">Agregações em falta na API</h2>
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
                            {(payload.missing || []).map((item) => (
                                <li key={item.path}>
                                    <code>{item.method} {item.path}</code>
                                    {item.params ? ` (${item.params})` : ""}: {item.missing}. {item.reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                </>
            )}
        </div>
    );
}
