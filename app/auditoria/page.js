import CopyMission from "@/components/CopyMission.js";
import SubmissionForm from "@/components/SubmissionForm.js";
import { parseObservatoryFilters, buildAnomalyFeed } from "@/lib/observatory.js";
import { buildSignalMission } from "@/lib/missions.js";
import { loadCrossingSignals, loadObservatorySample } from "@/lib/queries.js";
import { buildCrossingMission } from "@/lib/cruzamento.js";
import { formatDate, formatEuro } from "@/lib/format.js";
import { officialContractUrl } from "@/lib/config.js";

export const metadata = {
    title: "Auditoria",
    description: "Missões geradas a partir de sinais de risco reais dos contratos públicos.",
};

export default async function AuditPage() {
    const filters = parseObservatoryFilters({});
    let signals = [];
    let crossing = [];
    let error = null;
    try {
        const sample = await loadObservatorySample(filters);
        signals = buildAnomalyFeed(sample.contracts, 8);
        const crossed = await loadCrossingSignals(sample.contracts, 8);
        crossing = crossed.signals;
    } catch (err) {
        error = err.message;
    }

    return (
        <div className="shell space-y-6 py-8">
            <header>
                <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Auditoria</h1>
                <p className="muted mt-2 max-w-2xl">
                    Missões geradas a partir de sinais reais da janela recente e do cruzamento com fundos europeus. Copia o texto para a IA que usas. Depois podes submeter a análise como sinal a verificar.
                </p>
            </header>
            {error ? <p className="card p-4">{error}</p> : null}
            {!error && !signals.length && !crossing.length ? <p className="card p-4">Nenhum sinal apareceu na janela atual.</p> : null}
            {crossing.map((signal) => (
                <article key={signal.id} className="card space-y-3 p-5">
                    <span className="badge">{signal.kind}</span>
                    <h2 className="text-xl font-semibold">{signal.title}</h2>
                    <p className="muted text-sm">{signal.detail}</p>
                    <p className="text-sm">{formatEuro(signal.value)} · {formatDate(signal.date)}</p>
                    {(signal.fontes || []).slice(0, 3).map((url) => (
                        <a key={url} className="block text-sm underline" href={url} target="_blank" rel="noreferrer">
                            Fonte oficial
                        </a>
                    ))}
                    <CopyMission text={buildCrossingMission(signal)} id={`missao-${signal.id}`} />
                </article>
            ))}
            {signals.map((signal) => (
                <article key={signal.id} className="card space-y-3 p-5">
                    <span className="badge">{signal.kind}</span>
                    <h2 className="text-xl font-semibold">{signal.title}</h2>
                    <p className="muted text-sm">{signal.detail}</p>
                    <p className="text-sm">{formatEuro(signal.value)} · {formatDate(signal.date)}</p>
                    {signal.contractId ? (
                        <a className="text-sm underline" href={officialContractUrl(signal.contractId)} target="_blank" rel="noreferrer">
                            Ficha oficial no BASE
                        </a>
                    ) : null}
                    <CopyMission text={buildSignalMission(signal)} id={`missao-${signal.id}`} />
                </article>
            ))}
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Submeter uma análise</h2>
                <SubmissionForm defaults={{ type: "analise" }} />
            </section>
        </div>
    );
}
