import { Suspense } from "react";
import CopyMission from "@/components/CopyMission.js";
import IndicatorList from "@/components/IndicatorList.js";
import PartyLink from "@/components/PartyLink.js";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/States.js";
import { officialContractUrl } from "@/lib/config.js";
import { formatDate, formatEuro } from "@/lib/format.js";
import { buildAuditMission } from "@/lib/mission.js";
import { loadContractIndicators, loadContractPrimary } from "@/lib/queries.js";

export async function generateMetadata({ params }) {
    const { id } = await params;
    return {
        title: `Contrato ${id}`,
        description: `Ficha do contrato público ${id} no Portal BASE.`,
    };
}

function Field({ label, children }) {
    return (
        <div>
            <dt className="muted text-sm">{label}</dt>
            <dd className="mt-1 font-medium">{children}</dd>
        </div>
    );
}

async function ContractSecondary({ contract, lookup }) {
    let extra;
    try {
        extra = await loadContractIndicators(contract);
    } catch (error) {
        return <ErrorState title="Os indicadores não carregaram">{error.message}</ErrorState>;
    }

    const flags = [...extra.indicators, ...(extra.recurring ? [extra.recurring] : [])];
    const mission = buildAuditMission({ contract, lookup, indicators: flags });

    return (
        <>
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Indicadores</h2>
                <IndicatorList flags={flags} contractId={contract.id} />
            </section>
            <section className="card p-5">
                <h2 className="text-lg font-semibold">Auditar com IA</h2>
                <p className="muted mt-2 mb-4 text-sm">
                    Copia a missão e cola-a na IA que usas. Este portal não envia nada para nenhum modelo. A análise pode ser submetida em Contribuições, com a fonte oficial.
                </p>
                <CopyMission text={mission} />
            </section>
        </>
    );
}

async function ContractContent({ params }) {
    const { id } = await params;
    let data;
    try {
        data = await loadContractPrimary(id);
    } catch (error) {
        return <ErrorState>{error.message}</ErrorState>;
    }

    if (!data.found) {
        return (
            <EmptyState title="Contrato não encontrado">
                A API não devolveu a ficha oficial do contrato {id}. Confirma o identificador no BASE.
            </EmptyState>
        );
    }

    const { contract, lookup } = data;

    return (
        <div className="space-y-6">
            <header>
                <p className="muted text-sm">Contrato BASE {contract.id}</p>
                <h1 className="text-3xl font-black tracking-tight">{contract.description}</h1>
                <p className="mt-3">
                    <a
                        className="btn btn-secondary"
                        href={officialContractUrl(contract.id)}
                        target="_blank"
                        rel="noreferrer"
                    >
                        Abrir ficha oficial no BASE
                    </a>
                </p>
            </header>
            <dl className="card grid gap-5 p-5 sm:grid-cols-2">
                <Field label="Entidade adjudicante">
                    <PartyLink party={contract.entity} role="entity" />
                    {contract.entity.nif ? <div className="muted text-sm">NIF {contract.entity.nif}</div> : null}
                </Field>
                <Field label="Adjudicatário">
                    <PartyLink party={contract.awarded} role="company" />
                    {contract.awarded.nif ? (
                        <div className="muted text-sm">NIF {contract.awarded.nif}</div>
                    ) : (
                        <div className="muted text-sm">Sem NIF nos dados públicos</div>
                    )}
                </Field>
                <Field label="Preço contratual">{formatEuro(contract.value)}</Field>
                <Field label="Data">{formatDate(contract.date)}</Field>
                <Field label="Tipo de procedimento">{contract.type}</Field>
                <Field label="Local">{contract.local.label}</Field>
                <Field label="Tipo de contrato">{lookup?.contractType || "Não disponível na lista local"}</Field>
                <Field label="Fundamentação legal">{lookup?.legalBasis || "Não disponível nesta consulta"}</Field>
                <Field label="Preço base">{lookup?.basePrice != null ? formatEuro(lookup.basePrice) : "—"}</Field>
                <Field label="Data de adjudicação">{lookup?.awardDate ? formatDate(lookup.awardDate) : "—"}</Field>
                <Field label="Prazo de execução">
                    {lookup?.executionDays != null ? `${lookup.executionDays} dias` : "—"}
                </Field>
                <Field label="CPV">{lookup?.primaryCpv || "—"}</Field>
            </dl>
            <Suspense
                fallback={(
                    <section className="card p-5" aria-busy="true">
                        <h2 className="text-lg font-semibold">Indicadores</h2>
                        <p className="muted mt-2 text-sm">A calcular os indicadores com os contratos desta entidade…</p>
                    </section>
                )}
            >
                <ContractSecondary contract={contract} lookup={lookup} />
            </Suspense>
        </div>
    );
}

export default function ContractPage({ params }) {
    return (
        <div className="shell py-10">
            <Suspense fallback={<PageSkeleton />}>
                <ContractContent params={params} />
            </Suspense>
        </div>
    );
}
